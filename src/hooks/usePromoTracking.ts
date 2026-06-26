"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { trackEvent } from "@/components/GoogleAnalytics";

/**
 * Hook to track promo engagement:
 * - `promo_impression`: fires when promo section scrolls into view (once per visit per promo)
 * - `promo_view_duration`: fires when promo scrolls out of view (or page hidden), with duration_ms
 * - `promo_click`: fires when user clicks a promo card/button
 *
 * Usage:
 *   const ref = useRef<HTMLElement>(null);
 *   usePromoTracking({ ref, promoId: "promo_1", promoName: "Weekend Special" });
 *
 * Then onClick on the promo: trackPromoClick("promo_1", "Weekend Special", "card");
 */

interface PromoTrackingOptions {
  ref: React.RefObject<HTMLElement | null>;
  promoId: string;
  promoName: string;
  promoPosition?: number; // position in carousel (1-indexed)
}

export function usePromoTracking({ ref, promoId, promoName, promoPosition }: PromoTrackingOptions) {
  const impressionStartTime = useRef<number | null>(null);
  const hasFiredImpression = useRef<boolean>(false);
  const totalDuration = useRef<number>(0);

  // Track impression start when promo scrolls into view
  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
            // Promo is at least 50% visible — start timing
            if (impressionStartTime.current === null) {
              impressionStartTime.current = Date.now();

              // Fire impression event only once per visit
              if (!hasFiredImpression.current) {
                hasFiredImpression.current = true;
                trackEvent("promo_impression", {
                  promo_id: promoId,
                  promo_name: promoName,
                  promo_position: promoPosition,
                  engagement_time_msec: 100,
                });
              }
            }
          } else {
            // Promo scrolled out of view — accumulate duration
            if (impressionStartTime.current !== null) {
              const elapsed = Date.now() - impressionStartTime.current;
              totalDuration.current += elapsed;
              impressionStartTime.current = null;
            }
          }
        }
      },
      { threshold: [0.5] }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, promoId, promoName, promoPosition]);

  // Fire duration event when page is hidden or unloaded
  useEffect(() => {
    const fireDuration = () => {
      if (impressionStartTime.current !== null) {
        const elapsed = Date.now() - impressionStartTime.current;
        totalDuration.current += elapsed;
        impressionStartTime.current = null;
      }
      if (totalDuration.current > 0) {
        trackEvent("promo_view_duration", {
          promo_id: promoId,
          promo_name: promoName,
          promo_position: promoPosition,
          duration_ms: totalDuration.current,
        });
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) fireDuration();
    };
    const handleBeforeUnload = () => fireDuration();

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("beforeunload", handleBeforeUnload);
      fireDuration(); // also fire on unmount (e.g., SPA navigation)
    };
  }, [promoId, promoName, promoPosition]);

  // Expose click tracker
  const trackClick = useCallback(
    (clickSource: string = "card") => {
      trackEvent("promo_click", {
        promo_id: promoId,
        promo_name: promoName,
        promo_position: promoPosition,
        click_source: clickSource,
      });
    },
    [promoId, promoName, promoPosition]
  );

  return { trackClick };
}

/**
 * Helper to track promo popup engagement separately.
 * Promo popup is the modal that appears 1.5s after page load.
 */
export function trackPromoPopup(action: "shown" | "closed" | "click_view_promos" | "click_whatsapp", durationMs?: number) {
  trackEvent("promo_popup", {
    action,
    duration_ms: durationMs,
  });
}
