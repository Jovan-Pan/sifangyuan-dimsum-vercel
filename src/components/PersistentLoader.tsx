"use client";

import { useEffect, useState } from "react";

/**
 * Persistent loading overlay for first page load.
 *
 * The loader markup is INLINED here (not dynamically imported) so that it
 * renders on the very first paint — BEFORE the homepage's heavy 3D / image
 * content loads. This guarantees the user always sees the loading screen
 * immediately on first visit, with no flash of homepage content.
 *
 * - Renders immediately on first SSR paint (z-index 99999 covers everything)
 * - Locks body scroll (overflow hidden + height 100vh)
 * - Prevents wheel, keyboard, touch scroll while visible
 * - Dismisses when window 'load' event fires (or 6s fallback)
 * - Min display: 4s (so the dimsum animation gets a fair showing)
 * - Smooth 0.6s fade out
 */
export default function PersistentLoader() {
  // Start visible by default. This is SSR-safe: the server renders the
  // loader, the client hydrates it visible, and only dismisses it after
  // the page finishes loading.
  const [visible, setVisible] = useState(true);
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    // Lock scroll immediately on mount
    const originalOverflow = document.body.style.overflow;
    const originalHeight = document.body.style.height;

    document.body.style.overflow = "hidden";
    document.body.style.height = "100vh";

    // Force scroll to top on page load (fix browser restoring scroll position)
    if ("scrollRestoration" in history) {
      history.scrollRestoration = "manual";
    }
    window.scrollTo(0, 0);

    const startTime = Date.now();
    const minDuration = 4000;

    const dismiss = () => {
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, minDuration - elapsed);

      setTimeout(() => {
        setFadeOut(true);
        // After fade-out animation (600ms), unmount + restore scroll.
        // NOTE: do NOT scroll to top here — user may have scrolled during loader.
        setTimeout(() => {
          document.body.style.overflow = originalOverflow;
          document.body.style.height = originalHeight;
          setVisible(false);
        }, 600);
      }, remaining);
    };

    // If the page is already fully loaded (e.g. cached navigation), dismiss
    // after the min-duration. Otherwise wait for the 'load' event.
    if (document.readyState === "complete") {
      dismiss();
      return;
    }

    const onLoad = () => dismiss();
    window.addEventListener("load", onLoad, { once: true });
    // Fallback in case 'load' never fires (e.g. blocked resource)
    const fallback = setTimeout(dismiss, 6000);

    return () => {
      window.removeEventListener("load", onLoad);
      clearTimeout(fallback);
      document.body.style.overflow = originalOverflow;
      document.body.style.height = originalHeight;
    };
  }, []);

  // Prevent keyboard scroll while loader is visible
  useEffect(() => {
    if (!visible) return;
    const preventScroll = (e: KeyboardEvent) => {
      const blocked = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "PageUp", "PageDown", "Home", "End", " "];
      if (blocked.includes(e.key)) {
        e.preventDefault();
        return false;
      }
    };
    window.addEventListener("keydown", preventScroll, { passive: false });
    return () => window.removeEventListener("keydown", preventScroll);
  }, [visible]);

  // Prevent wheel scroll while loader is visible
  useEffect(() => {
    if (!visible) return;
    const preventWheel = (e: WheelEvent) => {
      e.preventDefault();
      return false;
    };
    window.addEventListener("wheel", preventWheel, { passive: false });
    return () => window.removeEventListener("wheel", preventWheel);
  }, [visible]);

  // Prevent touch scroll (except pinch zoom for accessibility)
  useEffect(() => {
    if (!visible) return;
    const preventTouch = (e: TouchEvent) => {
      if (e.touches.length > 1) return;
      e.preventDefault();
      return false;
    };
    document.addEventListener("touchmove", preventTouch, { passive: false });
    return () => document.removeEventListener("touchmove", preventTouch);
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 99999,
        // Opaque dark green background so the homepage content underneath
        // is completely hidden during the loading phase — no flash.
        background: "#0F3D25",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        opacity: fadeOut ? 0 : 1,
        transition: "opacity 0.6s ease-out",
        pointerEvents: fadeOut ? "none" : "auto",
      }}
    >
      {/* 3 dimsums pop-in looping, each with staggered delay (0s, 0.4s, 0.8s) */}
      <div
        style={{
          display: "flex",
          gap: "12px",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: "32px",
          position: "relative",
          zIndex: 2,
        }}
      >
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="dimsum-item"
            style={{
              width: "min(90px, 22vw)",
              height: "min(90px, 22vw)",
              // Pop-in looping infinite with staggered delay
              animation: `dimsum-pop 1.6s ease-in-out ${i * 0.4}s infinite`,
            }}
          >
            <img
              src="/images/dimsum-loader.webp"
              alt={`Dimsum ${i + 1}`}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "contain",
                display: "block",
                filter: "drop-shadow(0 8px 20px rgba(0,0,0,0.5))",
              }}
            />
          </div>
        ))}
      </div>

      {/* Brand */}
      <div
        style={{
          textAlign: "center",
          color: "#F6E5BF",
          fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
          zIndex: 2,
          position: "relative",
        }}
      >
        <h1
          style={{
            fontSize: "1.4rem",
            fontWeight: 900,
            marginBottom: "4px",
            color: "#C9A84C",
            letterSpacing: "0.05em",
            textShadow: "0 2px 8px rgba(0,0,0,0.7), 0 0 2px rgba(0,0,0,0.9)",
          }}
        >
          Si Fang Yuan
        </h1>
        <p
          style={{
            fontSize: "0.75rem",
            opacity: 0.85,
            fontStyle: "italic",
            color: "#F6E5BF",
            textShadow: "0 2px 6px rgba(0,0,0,0.7)",
          }}
        >
          四方缘点心
        </p>
      </div>

      <style>{`
        @keyframes dimsum-pop {
          0% {
            transform: scale(0) rotate(-45deg);
            opacity: 0;
          }
          15% {
            transform: scale(1.15) rotate(8deg);
            opacity: 1;
          }
          25% {
            transform: scale(1) rotate(0deg);
            opacity: 1;
          }
          75% {
            transform: scale(1) rotate(0deg);
            opacity: 1;
          }
          90% {
            transform: scale(0.8) rotate(15deg);
            opacity: 0.5;
          }
          100% {
            transform: scale(0) rotate(45deg);
            opacity: 0;
          }
        }
      `}</style>
    </div>
  );
}
