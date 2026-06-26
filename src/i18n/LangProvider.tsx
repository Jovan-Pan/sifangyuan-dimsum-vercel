"use client";

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react";
import type { Lang } from "./translations";

type LangContextType = {
  lang: Lang;
  setLang: (l: Lang) => void;
  hydrated: boolean;
};

const LangContext = createContext<LangContextType>({
  lang: "en",
  setLang: () => {},
  hydrated: false,
});

const VALID_LANGS: Lang[] = ["id", "en", "cn"];

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function loadLang() {
      try {
        const saved = localStorage.getItem("sfy-lang") as Lang | null;
        if (saved && VALID_LANGS.includes(saved)) {
          if (mounted) { setLangState(saved); setHydrated(true); }
          await fetch("/api/lang", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ lang: saved }),
          }).catch(() => {});
          return;
        }
      } catch {}
      try {
        const res = await fetch("/api/lang");
        const data = await res.json();
        const cookieLang = data.lang as Lang;
        if (cookieLang && VALID_LANGS.includes(cookieLang)) {
          if (mounted) { setLangState(cookieLang); setHydrated(true); }
          try { localStorage.setItem("sfy-lang", cookieLang); } catch {}
          return;
        }
      } catch {}
      if (mounted) { setLangState("en"); setHydrated(true); }
    }
    loadLang();
    return () => { mounted = false; };
  }, []);

  const setLang = useCallback((l: Lang) => {
    if (!VALID_LANGS.includes(l)) return;
    setLangState(l);
    try { localStorage.setItem("sfy-lang", l); } catch {}
    fetch("/api/lang", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lang: l }),
    }).catch(() => {});
  }, []);

  return (
    <LangContext.Provider value={{ lang, setLang, hydrated }}>
      {children}
    </LangContext.Provider>
  );
}

export function useLang() {
  return useContext(LangContext);
}
