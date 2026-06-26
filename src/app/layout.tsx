import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { LangProvider } from "@/i18n/LangProvider";
import PersistentLoader from "@/components/PersistentLoader";
import { GoogleAnalytics } from "@/components/GoogleAnalytics";
import { CookieConsentBanner } from "@/components/CookieConsentBanner";
import { ConsentProvider } from "@/hooks/useCookieConsent";

// Use system fonts (Google Fonts can't be fetched in sandbox build)
const geistSans = { variable: "--font-geist-sans" };

export const metadata: Metadata = {
  metadataBase: new URL("https://preview-cd2c6956.space-z.ai"),
  title: "Si Fang Yuan Dimsum 四方缘点心 | Dim Sum Hongkong Terenak di Batam",
  description:
    "Si Fang Yuan Dimsum 四方缘点心 - Restoran Dim Sum Hongkong terpopuler di Batam. Hakau Treasure, Siu Mai, Doraemon Pao, dan lebih dari 100 menu dim sum autentik. Non-Halal.",
  keywords: [
    "Si Fang Yuan",
    "四方缘点心",
    "dim sum",
    "Batam",
    "Hongkong dim sum",
    "restaurant",
    "Doraemon Pao",
    "Hakau",
    "Siu Mai",
  ],
  icons: {
    icon: "/images/logo_full.webp",
  },
  openGraph: {
    title: "Si Fang Yuan Dimsum 四方缘点心",
    description: "Dim Sum Hongkong Terenak di Batam",
    type: "website",
    images: ["/images/logo_full.webp"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className="scroll-smooth">
      <body
        className={`${geistSans.variable} antialiased custom-scrollbar`}
        style={{ backgroundColor: "#F5EFE6" }}
      >
        <LangProvider>
          <ConsentProvider>
            <PersistentLoader />
            {children}
            <CookieConsentBanner />
            <GoogleAnalytics />
          </ConsentProvider>
        </LangProvider>
        <Toaster />
      </body>
    </html>
  );
}
