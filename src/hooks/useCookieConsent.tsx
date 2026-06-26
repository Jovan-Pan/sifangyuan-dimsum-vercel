"use client";

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react";

type ConsentValue = "accepted" | "declined" | null;

type ConsentContextType = {
  consent: ConsentValue;
  hasConsented: boolean;
  showBanner: boolean;
  setConsent: (value: "accepted" | "declined") => void;
  hydrated: boolean;
};

const ConsentContext = createContext<ConsentContextType>({
  consent: null,
  hasConsented: false,
  showBanner: false,
  setConsent: () => {},
  hydrated: false,
});

/**
 * localStorage key for storing the user's cookie consent choice.
 *
 * Why localStorage instead of cookie:
 *   - HF Spaces subdomains (*.hf.space) have issues with secure cookies
 *     in modern browsers (Chrome SameSite enforcement).
 *   - localStorage persists across refreshes and sessions reliably.
 *   - For cookie consent, localStorage is just as valid as a cookie
 *     (it's the user's choice recorded on their device).
 */
const STORAGE_KEY = "sfy_consent";

export function ConsentProvider({ children }: { children: ReactNode }) {
  const [consent, setConsentState] = useState<ConsentValue>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "accepted" || saved === "declined") {
        setConsentState(saved);
      }
    } catch {}
    setHydrated(true);
  }, []);

  const setConsent = useCallback((value: "accepted" | "declined") => {
    setConsentState(value);
    try {
      localStorage.setItem(STORAGE_KEY, value);
    } catch {}
    // Also notify server (best-effort, for analytics dashboard if needed).
    // Server sets a cookie too, but localStorage is the source of truth on the client.
    fetch("/api/consent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ consent: value }),
    }).catch(() => {});
  }, []);

  return (
    <ConsentContext.Provider
      value={{
        consent,
        hasConsented: consent === "accepted",
        // Show banner only after hydration (so SSR doesn't flash it) AND only
        // if the user hasn't made a choice yet (consent === null).
        showBanner: hydrated && consent === null,
        setConsent,
        hydrated,
      }}
    >
      {children}
    </ConsentContext.Provider>
  );
}

export function useCookieConsent() {
  return useContext(ConsentContext);
}
