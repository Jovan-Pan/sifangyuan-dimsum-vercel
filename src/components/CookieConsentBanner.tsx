"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Cookie, Check } from "lucide-react";
import { useCookieConsent } from "@/hooks/useCookieConsent";
import { useLang } from "@/i18n/LangProvider";

/**
 * Cookie consent banner.
 *
 * User requested:
 * - Single button labeled "We are ok" (per language)
 * - Text: "We use cookies to ensure you get the best experience on our website.
 *         By continuing to use this site, we assume you are happy with it."
 * - 3 languages (EN / CN / ID)
 *
 * Clicking the single button = accept (same as before, no decline option).
 */
const CONTENT = {
  en: {
    desc:
      "We use cookies to ensure you get the best experience on our website. By continuing to use this site, we assume you are happy with it.",
    accept: "We are ok",
  },
  cn: {
    desc:
      "我们使用 cookies 以确保您在本网站获得最佳体验。继续使用本站点，即表示您对此感到满意。",
    accept: "我同意",
  },
  id: {
    desc:
      "Kami menggunakan cookies untuk memastikan Anda mendapatkan pengalaman terbaik di situs web kami. Dengan terus menggunakan situs ini, kami anggap Anda setuju dengan hal tersebut.",
    accept: "Saya setuju",
  },
} as const;

export function CookieConsentBanner() {
  const { showBanner, setConsent, hydrated } = useCookieConsent();
  const { lang } = useLang();
  const [closing, setClosing] = useState(false);

  if (!hydrated || !showBanner) return null;

  const text = CONTENT[lang] || CONTENT.en;

  const handleAccept = () => {
    setClosing(true);
    setTimeout(() => setConsent("accepted"), 200);
  };

  return (
    <AnimatePresence>
      {!closing && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="fixed bottom-0 left-0 right-0 z-[9998] p-3 sm:p-4"
          style={{ pointerEvents: "auto" }}
        >
          <div
            className="max-w-5xl mx-auto rounded-2xl shadow-2xl border"
            style={{
              background: "linear-gradient(135deg, #2C1810 0%, #1B0F08 100%)",
              borderColor: "rgba(201, 168, 76, 0.3)",
              backdropFilter: "blur(12px)",
            }}
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 p-4 sm:p-5">
              <div
                className="flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center"
                style={{ background: "rgba(201, 168, 76, 0.15)" }}
              >
                <Cookie className="w-5 h-5 text-[#C9A84C]" />
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-xs sm:text-sm leading-relaxed" style={{ color: "rgba(246, 229, 191, 0.85)" }}>
                  {text.desc}
                </p>
              </div>

              <div className="flex gap-2 flex-shrink-0 w-full sm:w-auto">
                <button
                  onClick={handleAccept}
                  className="flex-1 sm:flex-none px-5 py-2 rounded-lg text-xs font-bold transition-all hover:opacity-90 flex items-center justify-center gap-1.5"
                  style={{
                    background: "linear-gradient(135deg, #C9A84C 0%, #8B6914 100%)",
                    color: "#1A0F08",
                    boxShadow: "0 4px 12px rgba(201, 168, 76, 0.3)",
                  }}
                >
                  <Check className="w-3 h-3" />
                  {text.accept}
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
