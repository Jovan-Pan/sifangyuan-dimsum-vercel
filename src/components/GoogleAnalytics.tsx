"use client";

import { useEffect } from "react";
import Script from "next/script";
import { useCookieConsent } from "@/hooks/useCookieConsent";

const GA4_ID = process.env.NEXT_PUBLIC_GA4_ID;

declare global {
  interface Window {
    gtag: (...args: any[]) => void;
    dataLayer: any[];
  }
}

export function GoogleAnalytics() {
  const { hasConsented, hydrated } = useCookieConsent();

  useEffect(() => {
    if (!hydrated || !GA4_ID) return;
    if (typeof window.gtag === "function") {
      window.gtag("consent", "update", {
        analytics_storage: hasConsented ? "granted" : "denied",
        ad_storage: "denied",
        functionality_storage: "granted",
        security_storage: "granted",
      });
    }
  }, [hasConsented, hydrated]);

  if (!GA4_ID || !hasConsented) return null;

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${GA4_ID}`}
        strategy="afterInteractive"
      />
      <Script id="ga4-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          window.gtag = gtag;
          gtag('js', new Date());
          gtag('config', '${GA4_ID}', {
            page_title: document.title,
            send_page_view: true,
            anonymize_ip: true,
            cookie_flags: 'SameSite=None;Secure'
          });
          gtag('consent', 'update', {
            analytics_storage: 'granted',
            ad_storage: 'denied',
            functionality_storage: 'granted',
            security_storage: 'granted'
          });
        `}
      </Script>
    </>
  );
}

export function trackEvent(eventName: string, params?: Record<string, any>) {
  if (typeof window !== "undefined" && typeof window.gtag === "function") {
    window.gtag("event", eventName, params);
  }
}

export function trackPageView(path: string) {
  if (typeof window !== "undefined" && typeof window.gtag === "function") {
    window.gtag("config", GA4_ID as string, { page_path: path });
  }
}
