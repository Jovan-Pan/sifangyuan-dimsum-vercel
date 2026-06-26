"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import dynamic from "next/dynamic";
import { motion, AnimatePresence } from "framer-motion";
import {
  Phone,
  MapPin,
  Clock,
  Menu as MenuIcon,
  X,
  ExternalLink,
  MessageCircle,
  Instagram,
  Facebook,
  ArrowUp,
  Home,
  UtensilsCrossed,
  Sparkles,
  Timer,
  Crown,
  Leaf,
  Flame,
  Soup,
  Cake,
  CupSoda,
  Heart,
  Volume2,
  VolumeX,
  Wheat,
  Cherry,
  ChevronDown,
  Navigation,
  Images,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import Image from "next/image";
import { useLang } from "@/i18n/LangProvider";
import { getTranslation, getMenuItemName, getMenuCategoryLabel, type Lang } from "@/i18n/translations";
import translationsJson from "@/data/translations.json";
const translationsData = translationsJson;
import { trackEvent } from "@/components/GoogleAnalytics";
import { usePromoTracking, trackPromoPopup } from "@/hooks/usePromoTracking";

/* ─── Admin Panel (lazy loaded, SSR disabled) ─────── */
const AdminPanel = dynamic(() => import("@/components/AdminPanel").then(m => ({ default: m.AdminPanel })), {
  ssr: false,
  loading: () => (
    <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: "#0F3D25" }}>
      <div className="text-center">
        <div className="w-28 h-20 mx-auto mb-4 animate-pulse bg-white/10 rounded" />
        <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin mx-auto" />
      </div>
    </div>
  ),
});

import {
  ParallaxSection,
  TiltOnScroll,
  Entrance3D,
  DepthLayer,
  PerspectiveEntrance,
} from "@/components/3d/ParallaxWrapper";

/* ─── Menu Data ────────────────────────────────────── */
import { menuData as rawMenuData, type MenuItem, type MenuCategoryData } from "@/data/menuData";

/* Category icons mapped by id */
const categoryIcons: Record<string, React.ReactNode> = {
  kukus: <Soup className="w-4 h-4" />,
  pao: <Cake className="w-4 h-4" />,
  goreng: <Flame className="w-4 h-4" />,
  cheongfun: <Leaf className="w-4 h-4" />,
  dessert: <Cherry className="w-4 h-4" />,
  bbq: <Crown className="w-4 h-4" />,
  lamian: <Wheat className="w-4 h-4" />,
  maincourse: <UtensilsCrossed className="w-4 h-4" />,
  congee: <Soup className="w-4 h-4" />,
  vegetables: <Leaf className="w-4 h-4" />,
  vegetarian: <Leaf className="w-4 h-4" />,
  minuman: <CupSoda className="w-4 h-4" />,
};

type MenuCategory = MenuCategoryData & { icon: React.ReactNode };

/* ─── Menu Item Card Component ──────────────────────── */

/* ─── Gallery Images ────────────────────────────────── */
const galleryImages = [
  { src: "/images/gallery/dim1.webp", alt: "Dim Sum Gallery 1", span: true },
  { src: "/images/gallery/dim2.webp", alt: "Dim Sum Gallery 2", span: false },
  { src: "/images/gallery/dim3.webp", alt: "Dim Sum Gallery 3", span: true },
  { src: "/images/gallery/dim4.webp", alt: "Dim Sum Gallery 4", span: false },
  { src: "/images/gallery/dim5.webp", alt: "Dim Sum Gallery 5", span: false },
  { src: "/images/gallery/dim6.webp", alt: "Dim Sum Gallery 6", span: true },
  { src: "/images/gallery/dim7.webp", alt: "Dim Sum Gallery 7", span: false },
  { src: "/images/gallery/dim8.webp", alt: "Dim Sum Gallery 8", span: false },
  { src: "/images/gallery/dim9.webp", alt: "Dim Sum Gallery 9", span: true },
  { src: "/images/gallery/dim10.webp", alt: "Dim Sum Gallery 10", span: false },
];

/* ─── Runtime gallery type ─── */
interface RuntimeGalleryItem {
  id: string;
  src: string;
  alt: string;
  span: boolean;
  visible: boolean;
  order: number;
}

/* ─── Google Maps Reviews ───────────────────────────── */
interface GoogleReview {
  name: string;
  initials: string;
  color: string;
  stars: number;
  text: string;
  date: string;
  localGuide?: boolean;
}

interface RuntimeReviewItem extends GoogleReview { id: string; visible: boolean; order: number; }

const googleReviews: GoogleReview[] = [
  { name: "David T", initials: "DT", color: "#1B5E3B", stars: 5, date: "Dec 2025", text: "Forget JB, Batam is the new JB! Anything dim-sum I'm in 100%. Dishes were served quickly and piping hot. We even bought their chilli oil to bring home. The bill came to around SG 46 for inclusive tea. Highly recommended!", localGuide: true },
  { name: "Audrey S", initials: "AS", color: "#C3272B", stars: 4, date: "Jan 2026", text: "Price is worth. Food is fantastic especially the har kao, chicken feet n XO fried carrot cake. The char siew soh filling was good. Fried broccoli was well done. Service was prompt on first orders." },
  { name: "Jeffrey N", initials: "JN", color: "#C9A84C", stars: 5, date: "Jan 2026", text: "Si Fang Yuan strikes a beautiful balance between traditional Chinese charm and a modern, vibrant atmosphere. The Hakau were plump and fresh, and the Chicken Feet in Black Pepper Sauce offered a great spicy kick. Xiao Long Bao was expertly folded with intact broth!", localGuide: true },
  { name: "Margareta P", initials: "MP", color: "#1B5E3B", stars: 5, date: "Oct 2025", text: "Suasana klasik untuk menikmati dim sum. Wajib coba Lobak XO & nasi goreng Yang chou. Sangat recommended!" },
  { name: "Febriyanti C", initials: "FC", color: "#C3272B", stars: 5, date: "Jun 2025", text: "Tempatnya nyaman makanannya enak bakal balik lagi! Dim sum terbaik di Batam." },
  { name: "Peter T", initials: "PT", color: "#C9A84C", stars: 5, date: "Feb 2025", text: "Tempat bagus, pelayanan bagus, harga oke, makanan enak. Pasti datang lagi!" },
  { name: "Mika S", initials: "MS", color: "#1B5E3B", stars: 5, date: "Dec 2024", text: "Dimsum enak, khususnya mie siam udang kari tuh enak! Kari nya manis. Karena ramai lebih baik pesan tempat, tapi karena makanannya enak jadi tidak mengecewakan." },
  { name: "Paula Tan", initials: "PT", color: "#C3272B", stars: 5, date: "Mar 2025", text: "Every item was good, but the ones we'll remember: tri-coloured treasure har kow — voted amazing! The XO chee cheong fun with crisp sear & crunchy topping, and the cute Doraemon bao. 5 stars from us!", localGuide: true },
  { name: "Tiffany", initials: "TF", color: "#C9A84C", stars: 5, date: "Apr 2025", text: "The food is really good! Must try: Chee Cheong Fun — so damn good! Mushroom Bun — surprisingly a deep fried Char Siew Bao, SO DAMN GOOD. Xiao Long Bao — shiok! Worth the 1 hour wait!" },
  { name: "Amanda K", initials: "AK", color: "#1B5E3B", stars: 5, date: "Nov 2024", text: "Must-order: Doraemon Pao, Prawn Dumplings, XO Carrot Cake. Generally all quite good! Wait about 10 mins. Even my Hongkong friend approved! I'd go back if I'm craving dimsum in Batam 🔥" },
  { name: "ohheyyanqi", initials: "OY", color: "#C3272B", stars: 5, date: "May 2025", text: "S$8.50 per pax for a full dimsum meal! Afternoon tea break (3-5:30pm) got 35% discount! Both of us finished everything clean, that's how good it is! Would recommend the Chee Cheong Fun." },
  { name: "Bibipew", initials: "BP", color: "#C9A84C", stars: 5, date: "Jul 2024", text: "BATAM MOST POPULAR DIMSUM! Rainbow steamed shrimp dumplings, special siewmai, Doraemon bun. At just around RP360,000 for a satisfying feast — both value and quality, a favorite among locals and tourists." },
  { name: "Zhi Ling", initials: "ZL", color: "#1B5E3B", stars: 4, date: "Apr 2024", text: "Generally not bad and cost close to SGD 30 for 2 pax. Would go again! It's near Grand Batam Mall and quite convenient. The regular dim sum items are solid." },
  { name: "Cavin Teo", initials: "CT", color: "#C3272B", stars: 4, date: "Jun 2025", text: "Crystal Har Gow surprisingly not bad — most taken in by the strong, sweet taste of prawns! Black Pepper Chicken Feet tender and flavor well-soaked. Worth a try if you are craving for dim sum in Batam." },
  { name: "Katherine", initials: "KT", color: "#C9A84C", stars: 4, date: "Aug 2025", text: "Salted Egg Bun was the standout — filling flowed out! Har Gow, Siu Mai, Xiao Long Bao are solid dim sum classics done right. Service was pretty good, dishes served fairly quickly. Recommend coming!" },
  { name: "Melati R", initials: "MR", color: "#1B5E3B", stars: 5, date: "Sep 2025", text: "Pertama kali coba dan langsung jatuh cinta! Hakau kristal nya juara, cheong fun XO wajib pesan. Suasana restoran nya juga enak, nuansa Hongkong klasik tapi modern." },
  { name: "Ricky W", initials: "RW", color: "#C3272B", stars: 5, date: "Nov 2025", text: "Best dim sum in Batam hands down! The BBQ combination platter was impressive. Roast duck and char siew were perfectly cooked. Will definitely be back every time I visit Batam." },
  { name: "Siti N", initials: "SN", color: "#C9A84C", stars: 5, date: "Aug 2025", text: "Anak-anak suka banget sama Doraemon Pao nya! Makanan lain juga enak-enak. Pelayanan cepat meskipun ramai. Harga masih affordable untuk kualitas begini." },
  { name: "James L", initials: "JL", color: "#1B5E3B", stars: 5, date: "Oct 2025", text: "Came with a group of 8 and everyone was impressed. The lamian was excellent, congee was comforting, and the BBQ items were top notch. Great value for money. A must-visit in Batam!", localGuide: true },
  { name: "Dewi A", initials: "DA", color: "#C3272B", stars: 4, date: "Dec 2025", text: "Makanannya enak dan porsi lumayan. Xiao Long Bao favorit keluarga kami. Tempat nyaman, bersih, dan parkir luas. Pas buat makan besar keluarga." },
];

/* ─── Google Review Card Component ──────────────────── */
function GoogleReviewCard({ review }: { review: GoogleReview }) {
  return (
    <div className="flex-shrink-0 w-[320px] sm:w-[360px] bg-white rounded-2xl border border-[#C9A84C]/10 shadow-sm hover:shadow-lg hover:border-[#C9A84C]/25 transition-all duration-300 p-5">
      {/* Header: Avatar + Name + Date */}
      <div className="flex items-center gap-3 mb-3">
        <div
          className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0"
          style={{ backgroundColor: review.color }}
        >
          {review.initials}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="font-bold text-[#2C1810] text-sm truncate">{review.name}</p>
            {review.localGuide && (
              <span className="flex-shrink-0 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#1B5E3B]/10 text-[#1B5E3B] text-[9px] font-bold">
                <svg className="w-2.5 h-2.5" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg>
                Guide
              </span>
            )}
          </div>
          <p className="text-[#3D2B1F]/30 text-[11px]">{review.date}</p>
        </div>
        {/* Google icon */}
        <svg className="w-5 h-5 flex-shrink-0 opacity-30" viewBox="0 0 24 24">
          <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
          <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
          <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
          <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
        </svg>
      </div>
      {/* Stars */}
      <div className="flex gap-0.5 mb-2.5">
        {[1,2,3,4,5].map((s) => (
          <svg
            key={s}
            className={`w-4 h-4 ${s <= review.stars ? "text-[#C9A84C]" : "text-[#C9A84C]/20"}`}
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
        ))}
      </div>
      {/* Review text */}
      <p className="text-[#2C1810]/80 text-[13px] leading-relaxed line-clamp-4">
        {review.text}
      </p>
    </div>
  );
}

/* ─── Promo Card with engagement tracking ─── */
function PromoCard({ promoIndex, setName }: { promoIndex: number; setName: string }) {
  const promoRef = useRef<HTMLDivElement>(null);
  const { trackClick } = usePromoTracking({
    ref: promoRef,
    promoId: `promo_${promoIndex}`,
    promoName: `Promo ${promoIndex}`,
    promoPosition: promoIndex,
  });

  return (
    <div
      ref={promoRef}
      onClick={() => trackClick("carousel_card")}
      className="flex-shrink-0 w-[280px] sm:w-[320px] rounded-2xl overflow-hidden border border-[#C9A84C]/30 shadow-lg hover:shadow-2xl hover:border-[#C9A84C]/60 transition-all duration-500 group cursor-pointer bg-[#1a0f09]"
      style={{ WebkitTouchCallout: 'none', userSelect: 'none' }}
    >
      <div className="relative h-[320px] sm:h-[380px] overflow-hidden">
        <Image
          src={`/promo/promo${promoIndex}.${promoIndex === 3 ? 'webp' : 'jpg'}`}
          alt={`Promo ${promoIndex}`}
          fill
          className="object-contain group-hover:scale-105 transition-transform duration-700 pointer-events-none"
          sizes="320px"
          unoptimized
        />
      </div>
    </div>
  );
}

/* ─── Multi-price label translation ───
 * Translates the label part of multi-price strings based on language.
 * Format: "LABEL: AMOUNT" → translate LABEL, keep AMOUNT as-is.
 *
 * Supported labels (case-insensitive):
 *   "1 ekor"   → ID: "1 ekor"   EN: "1 whole"   CN: "1只"
 *   "½ ekor"   → ID: "½ ekor"   EN: "½ whole"   CN: "½只"
 *   "BIG"      → ID: "Besar"    EN: "Big"       CN: "大"
 *   "SMALL"    → ID: "Kecil"    EN: "Small"     CN: "小"
 */
function translatePriceLine(priceLine: string, lang: Lang): string {
  const trimmed = priceLine.trim();
  // Match "LABEL: AMOUNT" pattern (case-insensitive label)
  const match = trimmed.match(/^([^:]+):\s*(.+)$/);
  if (!match) return trimmed;

  const [, rawLabel, amount] = match;
  const label = rawLabel.trim().toLowerCase();

  const LABEL_MAP: Record<string, { id: string; en: string; cn: string }> = {
    "1 ekor": { id: "1 ekor", en: "1 whole", cn: "1只" },
    "½ ekor": { id: "½ ekor", en: "½ whole", cn: "½只" },
    "1/2 ekor": { id: "½ ekor", en: "½ whole", cn: "½只" },
    "big": { id: "Besar", en: "Big", cn: "大" },
    "small": { id: "Kecil", en: "Small", cn: "小" },
  };

  const translation = LABEL_MAP[label];
  if (!translation) return trimmed;

  return `${translation[lang]}: ${amount.trim()}`;
}

function RuntimePromoCard({ src, alt, promoId, position }: { src: string; alt: string; promoId: string; position: number }) {
  const promoRef = useRef<HTMLDivElement>(null);
  const { trackClick } = usePromoTracking({ ref: promoRef, promoId, promoName: alt, promoPosition: position });
  return (
    <div
      ref={promoRef}
      onClick={() => trackClick("carousel_card")}
      className="flex-shrink-0 w-[280px] sm:w-[320px] rounded-2xl overflow-hidden border border-[#C9A84C]/30 shadow-lg hover:shadow-2xl hover:border-[#C9A84C]/60 transition-all duration-500 group cursor-pointer bg-[#1a0f09]"
      style={{ WebkitTouchCallout: 'none', userSelect: 'none' }}
    >
      <div className="relative h-[320px] sm:h-[380px] overflow-hidden">
        <Image src={src} alt={alt} fill className="object-contain group-hover:scale-105 transition-transform duration-700 pointer-events-none" sizes="320px" unoptimized />
      </div>
    </div>
  );
}

function MenuItemCard({ item, lang, index = 0 }: { item: MenuItem; lang: Lang; index?: number }) {
  const [imgError, setImgError] = useState(false);
  const [imgReady, setImgReady] = useState(false);
  const displayName = getMenuItemName(item, lang);

  useEffect(() => {
    if (imgReady && item.img) {
      trackEvent("view_dish", {
        dish_name: displayName,
        dish_img_key: item.img,
      });
    }
  }, [imgReady, item.img, displayName]);

  return (
    <motion.article
      className="group relative overflow-hidden rounded-2xl select-none cursor-default"
      style={{ minHeight: "380px" }}
      initial={{ opacity: 0, y: 20, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.5, delay: Math.min(index * 0.05, 0.6), ease: [0.25, 0.46, 0.45, 0.94] }}
    >
      {/* ── Background Image (FIT + hover zoom effect) ── */}
      <div className="absolute inset-0 z-0 overflow-hidden" style={{ background: "#F2E8CD" }}>
        {item.img && !imgError ? (
          <Image
            src={`/images/menu/${item.img}.webp`}
            alt={displayName}
            fill
            priority={index < 3}
            className="object-contain group-hover:scale-110 transition-transform duration-700 ease-out"
            style={{ opacity: imgReady ? 1 : 0, transition: "opacity 0.6s ease, transform 0.7s cubic-bezier(0.25, 0.46, 0.45, 0.94)" }}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            onError={() => setImgError(true)}
            onLoad={() => setImgReady(true)}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <UtensilsCrossed className="w-10 h-10 text-[#C9A84C]/40" />
          </div>
        )}
        {/* Skeleton shimmer while image loading */}
        {item.img && !imgError && !imgReady && (
          <div className="absolute inset-0 overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-[#F2E8CD] via-[#E8DDB8] to-[#F2E8CD] animate-[shimmer_2s_ease-in-out_infinite]" />
          </div>
        )}
      </div>

      {/* ── Subtle bottom gradient for text readability (only bottom 35%, transparent elsewhere) ── */}
      <div
        className="absolute inset-0 z-[1] pointer-events-none"
        style={{
          background:
            "linear-gradient(to top, rgba(44, 24, 16, 0.75) 0%, rgba(44, 24, 16, 0.35) 25%, transparent 45%, transparent 100%)",
        }}
      />

      {/* ── Border glow on hover ── */}
      <div
        className="absolute inset-0 z-[2] rounded-2xl transition-shadow duration-500 shadow-[inset_0_0_0_0px_transparent] group-hover:shadow-[inset_0_0_0_2px_rgba(201,168,76,0.3)]"
      />

      {/* ── Content ── */}
      <div className="relative z-[3] flex flex-col justify-between h-full p-5 sm:p-6" style={{ minHeight: "380px" }}>
        {/* Top area: empty (zoom icon removed) */}

        {/* Bottom area: dish name (h3) + price */}
        <div className="mt-auto">
          <h3
            className="text-white leading-tight group-hover:underline group-hover:underline-offset-4 group-hover:decoration-[#C9A84C]/70"
            style={{
              fontSize: "1.75rem",
              fontWeight: 900,
              transition: "all 0.5s cubic-bezier(0.25, 0.46, 0.45, 0.94)",
              textShadow: "0 2px 8px rgba(0,0,0,0.6), 0 0 2px rgba(0,0,0,0.8)",
            }}
          >
            {displayName}
          </h3>
          {/* Price - supports multi-price (1 ekor / ½ ekor / BIG / SMALL) with i18n */}
          {item.price.includes("|") ? (
            <div className="mt-2 flex flex-col gap-0.5">
              {item.price.split("|").map((priceLine, i) => (
                <span
                  key={i}
                  className="block"
                  style={{
                    fontSize: "1.1rem",
                    fontWeight: 700,
                    color: "#fff",
                    transition: "all 0.5s ease",
                    textShadow: "0 2px 6px rgba(0,0,0,0.6)",
                  }}
                >
                  {translatePriceLine(priceLine, lang)}
                </span>
              ))}
            </div>
          ) : (
            <span
              className="block mt-2"
              style={{
                fontSize: "1.5rem",
                fontWeight: 900,
                color: "#fff",
                transition: "all 0.5s ease",
                textShadow: "0 2px 8px rgba(0,0,0,0.6), 0 0 2px rgba(0,0,0,0.8)",
              }}
            >
              {item.price}
            </span>
          )}
        </div>
      </div>

      {/* ── Gold accent line at bottom ── */}
      <div
        className="absolute bottom-0 left-0 right-0 h-[2px] z-[4] origin-center scale-x-0 group-hover:scale-x-100 transition-transform duration-700 ease-out"
        style={{
          background: "linear-gradient(90deg, transparent, rgba(201, 168, 76, 0.8), transparent)",
        }}
      />
    </motion.article>
  );
}

/* ─── Branches & Settings (from JSON data) ──────────── */
import branchesJson from "@/data/branches.json";
import settingsJson from "@/data/settings.json";

interface BranchData {
  name: string;
  nameCn: string;
  address: string;
  phone: string;
  waLink: string;
  mapsLink: string;
  mapEmbed: string;
}

interface SiteSettings {
  operatingHours: { open: string; close: string; lastOrder: string; timezone: string; days: string };
  socialLinks: { instagram: string; facebook: string; whatsapp: string; whatsappDisplay: string; instagramHandle: string; facebookName: string };
  heroSection: { heroLine1A: string; heroNonHalal: string; heroLine2A: string; heroBatam: string };
  contactInfo: { location: string; type: string };
}

const branches: BranchData[] = branchesJson as BranchData[];
const siteSettings: SiteSettings = settingsJson as SiteSettings;

/* ─── Component ──────────────────────────────────────── */

export default function SFYHomePage() {
  const { lang, setLang } = useLang();
  const [runtimeTranslations, setRuntimeTranslations] = useState<typeof translationsData | null>(null);
  const t = useCallback((key: Parameters<typeof getTranslation>[0]) => {
    if (runtimeTranslations && runtimeTranslations[key]) {
      const val = runtimeTranslations[key];
      if (typeof val === "object" && val !== null && lang in val) {
        return (val as Record<string, string>)[lang];
      }
    }
    return getTranslation(key, lang);
  }, [lang, runtimeTranslations]);

  /* ── Runtime menu data (fetch from API so admin changes reflect without rebuild) ── */
  const [menuData, setMenuData] = useState<MenuCategory[]>(() => {
    // Initialize with static build-time data (instant render, no flash)
    return rawMenuData.map((cat) => ({
      ...cat,
      icon: categoryIcons[cat.id] || <UtensilsCrossed className="w-4 h-4" />,
    }));
  });

  useEffect(() => {
    // Fetch runtime menu data from API (reflects admin panel changes)
    fetch("/api/menu", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data.data && Array.isArray(data.data)) {
          const mapped = data.data.map((cat: MenuCategoryData) => ({
            ...cat,
            icon: categoryIcons[cat.id] || <UtensilsCrossed className="w-4 h-4" />,
          }));
          setMenuData(mapped);
        }
      })
      .catch(() => {
        // Silent fail - keep using static data
      });

    // Fetch runtime promos data
    fetch("/api/promos", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data.data && Array.isArray(data.data) && data.data.length > 0) {
          setRuntimePromos(data.data);
        }
      })
      .catch(() => {});

    // Fetch runtime reviews data
    fetch("/api/reviews", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data.data && Array.isArray(data.data) && data.data.length > 0) {
          setRuntimeReviews(data.data);
        }
      })
      .catch(() => {});

    // Fetch runtime settings
    fetch("/api/settings", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => { if (data.data) setRuntimeSettings(data.data); })
      .catch(() => {});

    // Fetch runtime branches
    fetch("/api/branches", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => { if (data.data && Array.isArray(data.data)) setRuntimeBranches(data.data); })
      .catch(() => {});

    // Fetch runtime translations
    fetch("/api/translations", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => { if (data.data && typeof data.data === "object") setRuntimeTranslations(data.data); })
      .catch(() => {});

    // Fetch runtime gallery data (reflects admin panel changes: hide/show/add)
    fetch("/api/gallery", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data.data && Array.isArray(data.data) && data.data.length > 0) {
          setRuntimeGallery(data.data);
        }
      })
      .catch(() => {});

    // Fetch active promo popup (single visible popup, or null if none active)
    fetch("/api/promo-popups", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data.data && data.data.visible === true) {
          setActivePromoPopup(data.data);
        } else {
          setActivePromoPopup(null);
        }
      })
      .catch(() => {});
  }, []);

  // Runtime settings (from API)
// runtimeSettings state moved above
  const [runtimeSettings, setRuntimeSettings] = useState<typeof siteSettings | null>(null);
  const activeSettings = runtimeSettings || siteSettings;

  // Runtime branches (from API)
// runtimeBranches state moved above
  const [runtimeBranches, setRuntimeBranches] = useState<typeof branches | null>(null);
  const activeBranches = runtimeBranches || branches;

  // Runtime translations (from API)
// runtimeTranslations state moved above

  // Runtime promos (from API, falls back to static [1,2,3,4])
  const [runtimePromos, setRuntimePromos] = useState<{ id: string; src: string; alt: string; visible: boolean; order: number; }[]>([]);
  const activePromoItems = runtimePromos.length > 0 ? runtimePromos : [
    { id: "promo1", src: "/promo/promo1.webp", alt: "Promo 1", visible: true, order: 1 },
    { id: "promo2", src: "/promo/promo2.webp", alt: "Promo 2", visible: true, order: 2 },
    { id: "promo3", src: "/promo/promo3.webp", alt: "Promo 3", visible: true, order: 3 },
    { id: "promo4", src: "/promo/promo4.webp", alt: "Promo 4", visible: true, order: 4 },
  ];

  // Runtime reviews (from API, falls back to static)
  const [runtimeReviews, setRuntimeReviews] = useState<RuntimeReviewItem[]>([]);
  const activeReviews = runtimeReviews.length > 0 ? runtimeReviews : googleReviews;

  // Runtime gallery images (from API, falls back to static)
  const [runtimeGallery, setRuntimeGallery] = useState<RuntimeGalleryItem[]>([]);
  const activeGallery = runtimeGallery.length > 0
    ? runtimeGallery.map((g) => ({ src: g.src, alt: g.alt, span: g.span }))
    : galleryImages;

  /* ── Admin panel hash routing ── */
  const [showAdmin, setShowAdmin] = useState(false);
  useEffect(() => {
    const checkHash = () => {
      const hash = window.location.hash;
      setShowAdmin(hash === "#sfy-panel");
    };
    checkHash();
    window.addEventListener("hashchange", checkHash);
    return () => window.removeEventListener("hashchange", checkHash);
  }, []);
  const exitAdmin = useCallback(() => {
    window.location.hash = "";
    setShowAdmin(false);
  }, []);

  const [activeCategory, setActiveCategory] = useState("kukus");
  const [searchQuery, setSearchQuery] = useState("");
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [videoLoaded, setVideoLoaded] = useState(false);

  /* ── Promo Popup State ── */
  const [showPromoPopup, setShowPromoPopup] = useState(false);
  const [dontShowAgain, setDontShowAgain] = useState(false);
  // Active popup data (fetched from /api/promo-popups). null when no popup is active.
  const [activePromoPopup, setActivePromoPopup] = useState<{
    id: string;
    image: string;
    title: string;
    description: string;
    visible: boolean;
  } | null>(null);

  /* ── Audio State ── */
  const [isMuted, setIsMuted] = useState(true);
  const isMutedRef = useRef(true);
  const videoRef = useRef<HTMLVideoElement>(null);
  const bgAudioRef = useRef<HTMLAudioElement>(null);
  const audioStartedRef = useRef(false);

  /* ── Adaptive video: choose quality based on device/connection ── */
  const videoSrcRef = useRef("/video/ig_reel_sm.mp4");
  useEffect(() => {
    const conn = (navigator as unknown as { connection?: { effectiveType?: string; saveData?: boolean } }).connection;
    const isDesktop = window.innerWidth >= 768;
    const slowConnection = conn?.effectiveType === "2g" || conn?.effectiveType === "slow-2g";
    const saveData = conn?.saveData === true;
    const src = (isDesktop && !slowConnection && !saveData)
      ? "/video/ig_reel_hd.mp4"
      : "/video/ig_reel_sm.mp4";
    videoSrcRef.current = src;
    const video = videoRef.current;
    if (video) {
      const currentSrc = video.querySelector("source")?.getAttribute("src");
      if (currentSrc !== src) {
        video.querySelector("source")?.setAttribute("src", src);
        video.load();
        video.play().catch(() => {});
      }
    }
  }, []);

  /* ── Helper: actually unmute audio + video ── */
  const doUnmute = useCallback(() => {
    const video = videoRef.current;
    const audio = bgAudioRef.current;
    if (audio) {
      audio.volume = 0.4;
      if (audio.paused) {
        // Audio not playing — must unmute FIRST, then play()
        // On mobile, play() must be called within a user gesture, and audio must be unmuted
        // BEFORE play() for the sound to actually come out
        audio.muted = false;
        const p = audio.play();
        if (p) {
          p.then(() => {
            audioStartedRef.current = true;
          }).catch(() => {
            // If play() was rejected (not a valid gesture), stay muted and try muted play
            audio.muted = true;
            audio.play().catch(() => {});
          });
        }
      } else {
        // Audio already playing (was muted) — unmute it
        // On mobile, we need to try play() again to ensure the browser registers
        // the unmute within a user gesture context
        audio.muted = false;
        // Try calling play() - if already playing, most browsers resolve immediately
        audio.play().then(() => {
          audioStartedRef.current = true;
        }).catch(() => {
          // AbortError means already playing - just set muted=false is enough
          audioStartedRef.current = true;
        });
      }
    }
    if (video && window.innerWidth >= 768) {
      video.muted = false;
      if (video.paused) video.play().catch(() => {});
    }
    if (video && window.innerWidth < 768) {
      if (video.paused) video.play().catch(() => {});
    }
    isMutedRef.current = false;
    setIsMuted(false);
  }, []);

  /* ── Menu Image Preloading ── */
  const preloadedCatsRef = useRef<Set<string>>(new Set());

  const preloadCategoryImages = useCallback((catId: string) => {
    if (preloadedCatsRef.current.has(catId)) return;
    preloadedCatsRef.current.add(catId);
    const cat = menuData.find((c) => c.id === catId);
    if (!cat) return;
    cat.items.forEach((item) => {
      if (item.img) {
        const link = document.createElement("link");
        link.rel = "prefetch";
        link.as = "image";
        link.href = `/images/menu/${item.img}.webp`;
        link.type = "image/webp";
        document.head.appendChild(link);
      }
    });
  }, []);

  /* ── Preload adjacent categories after current one renders ── */
  useEffect(() => {
    const idx = menuData.findIndex((c) => c.id === activeCategory);
    // Preload next category
    if (idx >= 0 && idx < menuData.length - 1) {
      const timer = setTimeout(() => preloadCategoryImages(menuData[idx + 1].id), 1500);
      return () => clearTimeout(timer);
    }
  }, [activeCategory, preloadCategoryImages]);

  /* ── Helper: actually mute audio + video ── */
  const doMute = useCallback(() => {
    const video = videoRef.current;
    const audio = bgAudioRef.current;
    if (video) video.muted = true;
    if (audio) audio.muted = true;
    isMutedRef.current = true;
    setIsMuted(true);
  }, []);

  /* ── Start audio muted as early as possible ── */
  useEffect(() => {
    const audio = bgAudioRef.current;
    if (audio && !audioStartedRef.current) {
      audio.volume = 0.4;
      // On mobile, we must play MUTED first to satisfy autoplay policy
      audio.muted = true;
      const p = audio.play();
      if (p) {
        p.then(() => { audioStartedRef.current = true; }).catch(() => {});
      }
    }
  }, []);

  /* ── Promo Popup: show after video loads (only if admin has an active popup) ── */
  const promoPopupShownAt = useRef<number | null>(null);

  useEffect(() => {
    // Only show if admin has set an active popup (via Promo tab → Promo Popup section).
    // Visibility is fully controlled by /api/promo-popups returning the active popup or null.
    if (!activePromoPopup) return;
    const dismissed = localStorage.getItem("promo_dismissed");
    if (dismissed === "true") return;
    if (!videoLoaded) return;
    const timer = setTimeout(() => {
      setShowPromoPopup(true);
      promoPopupShownAt.current = Date.now();
      trackPromoPopup("shown");
    }, 1500);
    return () => clearTimeout(timer);
  }, [videoLoaded, activePromoPopup]);

  // If admin removes the active popup (or sets all to inactive) while it's shown, close immediately
  useEffect(() => {
    if (showPromoPopup && !activePromoPopup) {
      setShowPromoPopup(false);
      promoPopupShownAt.current = null;
    }
  }, [showPromoPopup, activePromoPopup]);

  const closePromoPopup = useCallback(() => {
    if (dontShowAgain) {
      localStorage.setItem("promo_dismissed", "true");
    }
    // Track close with duration
    if (promoPopupShownAt.current !== null) {
      const duration = Date.now() - promoPopupShownAt.current;
      trackPromoPopup("closed", duration);
      promoPopupShownAt.current = null;
    }
    setShowPromoPopup(false);
  }, [dontShowAgain]);

  /* ── First interaction: auto-unmute when user taps/clicks anywhere ── */
  useEffect(() => {
    let removed = false;
    const handleFirstInteraction = (e: Event) => {
      if (removed) return;
      removed = true;
      document.removeEventListener("click", handleFirstInteraction);
      document.removeEventListener("pointerup", handleFirstInteraction);
      doUnmute();
    };
    // click = desktop, pointerup = mobile (touchstart is NOT a valid user gesture for audio.play!)
    document.addEventListener("click", handleFirstInteraction);
    document.addEventListener("pointerup", handleFirstInteraction);
    return () => {
      removed = true;
      document.removeEventListener("click", handleFirstInteraction);
      document.removeEventListener("pointerup", handleFirstInteraction);
    };
  }, [doUnmute]);

  const toggleMute = useCallback((e?: React.MouseEvent | React.TouchEvent) => {
    if (e) {
      e.stopPropagation();
      // Don't preventDefault - we need the native event to propagate for user gesture context
    }
    if (isMutedRef.current) {
      doUnmute();
      trackEvent("music_unmute", { source: "toggle_button" });
    } else {
      doMute();
      trackEvent("music_mute", { source: "toggle_button" });
    }
  }, [doUnmute, doMute]);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 80);
      setShowScrollTop(window.scrollY > 600);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  /* ── Lightbox keyboard navigation ── */
  useEffect(() => {
    if (lightboxIdx === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxIdx(null);
      if (e.key === "ArrowLeft") setLightboxIdx((lightboxIdx - 1 + activeGallery.length) % activeGallery.length);
      if (e.key === "ArrowRight") setLightboxIdx((lightboxIdx + 1) % activeGallery.length);
    };
    document.addEventListener("keydown", handleKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = "";
    };
  }, [lightboxIdx]);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    setMobileMenuOpen(false);
  };

  const filteredMenu = menuData
    .map((cat) => ({
      ...cat,
      items: cat.items.filter(
        (item) =>
          item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (item.nameCn && item.nameCn.includes(searchQuery)) ||
          (item.nameEn && item.nameEn.toLowerCase().includes(searchQuery.toLowerCase()))
      ),
    }))
    .filter((cat) => cat.items.length > 0);

  const navItems = useMemo(() => [
    { label: t("navHome"), id: "hero", icon: <Home className="w-4 h-4" /> },
    { label: t("navAbout"), id: "about", icon: <Sparkles className="w-4 h-4" /> },
    { label: t("navMenu"), id: "menu", icon: <UtensilsCrossed className="w-4 h-4" /> },
    { label: t("navBranches"), id: "branches", icon: <MapPin className="w-4 h-4" /> },
    { label: t("navContact"), id: "contact", icon: <Phone className="w-4 h-4" /> },
  ], [t]);

  /* ── Admin panel: render instead of main site ── */
  if (showAdmin) {
    return <AdminPanel onClose={exitAdmin} />;
  }

  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden" style={{ backgroundColor: "#F5EFE6" }}>

      {/* ═══ PROMO POPUP MODAL ═══════════════════════════════════ */}
      <AnimatePresence>
        {showPromoPopup && (
          <motion.div
            key="promo-popup-overlay"
            className="fixed inset-0 z-[9998] flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onClick={closePromoPopup}
          >
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

            {/* Modal */}
            <motion.div
              key="promo-popup-card"
              className="relative w-full max-w-md bg-[#0F3D25] rounded-2xl overflow-hidden shadow-2xl border border-[#C9A84C]/40"
              initial={{ scale: 0.8, opacity: 0, y: 30 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.8, opacity: 0, y: 30 }}
              transition={{ duration: 0.4, ease: [0.34, 1.56, 0.64, 1] }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Close button */}
              <button
                onClick={closePromoPopup}
                className="absolute top-3 right-3 z-20 w-8 h-8 rounded-full bg-black/50 hover:bg-black/70 text-white flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Promo Image — use object-contain so the full image is always visible (no cropping).
                  Max height cap keeps very tall portrait images from overflowing the modal. */}
              <div className="relative w-full overflow-hidden flex items-center justify-center" style={{ backgroundColor: "#0F3D25", maxHeight: "70vh" }}>
                <Image
                  src={activePromoPopup?.image || "/promo/promo3.webp"}
                  alt={activePromoPopup?.title || "Current Promotion"}
                  width={448}
                  height={448}
                  className="w-auto h-auto max-w-full max-h-[70vh] object-contain"
                  sizes="(max-width: 448px) 100vw, 448px"
                  priority
                />
              </div>

              {/* Title + Description (from active popup) */}
              {activePromoPopup && (activePromoPopup.title || activePromoPopup.description) && (
                <div className="px-4 pt-3 pb-1 text-center">
                  {activePromoPopup.title && (
                    <h3 className="text-base sm:text-lg font-black text-[#C9A84C] leading-tight">
                      {activePromoPopup.title}
                    </h3>
                  )}
                  {activePromoPopup.description && (
                    <p className="text-xs sm:text-sm text-white/70 mt-1 leading-snug">
                      {activePromoPopup.description}
                    </p>
                  )}
                </div>
              )}

              {/* CTA Buttons */}
              <div className="p-4 flex gap-3">
                <Button
                  onClick={() => {
                    trackPromoPopup("click_view_promos");
                    closePromoPopup();
                    const el = document.getElementById("promo-running");
                    el?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="flex-1 bg-[#C3272B] hover:bg-[#E63946] text-white font-bold py-3 text-sm rounded-xl border border-[#C9A84C]/40"
                >
                  <Sparkles className="w-4 h-4 mr-1.5" /> {t("promoPopupBtnPromo")}
                </Button>
                <a
                  href={activeSettings.socialLinks.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1"
                  onClick={() => {
                    trackPromoPopup("click_whatsapp");
                    trackEvent("click_whatsapp", { source: "promo_popup" });
                  }}
                >
                  <Button className="w-full bg-[#25D366] hover:bg-[#20BD5A] text-white font-bold py-3 text-sm rounded-xl">
                    <MessageCircle className="w-4 h-4 mr-1.5" /> {t("promoPopupBtnReserve")}
                  </Button>
                </a>
              </div>

              {/* Don't show again checkbox */}
              <div className="px-4 pb-4">
                <label className="flex items-center gap-2 cursor-pointer group">
                  <input
                    type="checkbox"
                    checked={dontShowAgain}
                    onChange={(e) => setDontShowAgain(e.target.checked)}
                    className="w-4 h-4 rounded border-[#C9A84C]/50 bg-transparent accent-[#C9A84C] cursor-pointer"
                  />
                  <span className="text-white/40 text-xs group-hover:text-white/60 transition-colors">
                    {t("promoPopupDontShow")}
                  </span>
                </label>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ═══ NAVBAR — Transparent at top, solid on scroll ═══════════════════════════════════ */}
      <nav
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
          scrolled
            ? "shadow-lg border-b border-[#C9A84C]/30"
            : "bg-transparent"
        }`}
        style={scrolled ? { background: "linear-gradient(rgba(15,61,37,0.95), rgba(15,61,37,0.95)), url('/images/dimsum_closeup.webp') center/cover", backdropFilter: "blur(12px)" } : undefined}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 sm:h-18 flex items-center justify-between">
          {/* Logo */}
          <motion.div
            className="flex items-center cursor-pointer"
            onClick={() => scrollTo("hero")}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="relative w-24 h-16 sm:w-32 sm:h-20 overflow-hidden">
              <Image src="/images/logo_new.webp" alt="Si Fang Yuan 四方缘" fill className="object-contain" sizes="(max-width: 640px) 96px, 128px" />
            </div>
          </motion.div>

          {/* Desktop Nav — centered */}
          <div className="hidden md:flex items-center justify-center flex-1">
            <motion.div
              className="flex items-center gap-1"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => scrollTo(item.id)}
                  className="flex items-center gap-1.5 px-3 py-2 text-sm text-white/80 hover:text-[#C9A84C] transition-all duration-300 rounded-lg hover:bg-white/10 relative group"
                >
                  <span className="transition-transform duration-300 group-hover:scale-110">{item.icon}</span>
                  <span>{item.label}</span>
                  <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-0 h-0.5 bg-[#C9A84C] transition-all duration-300 group-hover:w-2/3 rounded-full" />
                </button>
              ))}
            </motion.div>
          </div>

          {/* Desktop Right Actions */}
          <motion.div
            className="hidden md:flex items-center gap-2"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
          >
            <div className="flex items-center gap-0.5 px-1 py-0.5 rounded-lg bg-white/10">
              {(["en", "cn", "id"] as Lang[]).map((l) => (
                <button
                  key={l}
                  onClick={() => setLang(l)}
                  className={`px-2 py-1 text-xs font-bold rounded-md transition-all ${
                    lang === l
                      ? "bg-[#C9A84C] text-[#2C1810]"
                      : "text-white/60 hover:text-white hover:bg-white/10"
                  }`}
                >
                  {l === "cn" ? "中" : l.toUpperCase()}
                </button>
              ))}
            </div>
            <button onClick={toggleMute} className="p-2 rounded-lg text-white/80 hover:text-[#C9A84C] hover:bg-white/10 transition-colors" aria-label={isMuted ? "Unmute" : "Mute"}>
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <a
              href={activeSettings.socialLinks.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent("click_whatsapp", { source: "nav_header" })}
            >
              <Button className="bg-[#C3272B] hover:bg-[#E63946] text-white text-sm font-semibold border border-[#C9A84C]/30">
                <MessageCircle className="w-4 h-4 mr-1.5" /> {t("navOrder")}
              </Button>
            </a>
          </motion.div>

          {/* ── Mobile Controls ── */}
          <div className="flex md:hidden items-center gap-1">
            <div className="flex items-center gap-0.5 px-1 py-0.5 rounded-lg bg-white/10">
              {(["en", "cn", "id"] as Lang[]).map((l) => (
                <button
                  key={l}
                  onClick={() => setLang(l)}
                  className={`px-1.5 py-0.5 text-[10px] font-bold rounded transition-all ${
                    lang === l
                      ? "bg-[#C9A84C] text-[#2C1810]"
                      : "text-white/60 hover:text-white"
                  }`}
                >
                  {l === "cn" ? "中" : l.toUpperCase()}
                </button>
              ))}
            </div>
            <button onClick={toggleMute} className="p-2 rounded-lg text-white/80 hover:text-[#C9A84C] hover:bg-white/10 transition-colors" aria-label={isMuted ? "Unmute" : "Mute"}>
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="text-white" aria-label="Open menu">
                  <MenuIcon className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="bg-[#1B5E3B] border-[#C9A84C]/30 w-80 p-0">
                {/* Mobile Menu Header */}
                <div className="p-6 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-[#C9A84C]/15 border border-[#C9A84C]/20">
                      <Image src="/images/logo_new.webp" alt="Logo" fill className="object-contain p-1" sizes="48px" />
                    </div>
                    <div>
                      <SheetTitle className="text-[#C9A84C] text-base font-bold">{t("brandName")}</SheetTitle>
                      <SheetDescription className="text-white/40 text-xs">{t("brandSubtitle")}</SheetDescription>
                    </div>
                  </div>
                </div>

                <div className="mx-6 border-t border-[#C9A84C]/15" />

                {/* Nav Items */}
                <div className="p-4 flex flex-col gap-1">
                  {navItems.map((item, i) => (
                    <motion.button
                      key={item.id}
                      onClick={() => scrollTo(item.id)}
                      className="flex items-center gap-4 px-4 py-3.5 text-white/80 hover:text-[#C9A84C] hover:bg-white/8 rounded-xl transition-all duration-300 group"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.06 }}
                    >
                      <div className="w-10 h-10 rounded-xl bg-white/5 group-hover:bg-[#C9A84C]/20 flex items-center justify-center transition-all duration-300 group-hover:scale-110">
                        <span className="text-white/60 group-hover:text-[#C9A84C] transition-colors">{item.icon}</span>
                      </div>
                      <span className="text-sm font-semibold tracking-wide">{item.label}</span>
                      <ChevronDown className="w-3.5 h-3.5 ml-auto text-white/20 -rotate-90 group-hover:text-[#C9A84C] transition-all" />
                    </motion.button>
                  ))}
                </div>

                <div className="mx-6 border-t border-[#C9A84C]/15" />

                {/* CTA + Info */}
                <div className="p-4 space-y-3">
                  <a href={activeSettings.socialLinks.whatsapp} target="_blank" rel="noopener noreferrer" className="block" onClick={() => trackEvent("click_whatsapp", { source: "promo_section_cta" })}>
                    <Button className="w-full bg-[#C3272B] hover:bg-[#E63946] text-white font-semibold border border-[#C9A84C]/30 h-11 rounded-xl">
                      <MessageCircle className="w-4 h-4 mr-2" /> {t("heroBtnReservation")}
                    </Button>
                  </a>
                  <div className="flex items-center gap-2 px-2 text-white/40 text-xs">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{activeSettings.operatingHours.open} - {activeSettings.operatingHours.close} {activeSettings.operatingHours.timezone}</span>
                  </div>
                  <div className="flex items-center gap-2 px-2 text-white/40 text-xs">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{activeSettings.contactInfo.location}</span>
                  </div>
                </div>

                {/* Social Links */}
                <div className="px-6 pb-6 pt-2 flex gap-3">
                  {[
                    { icon: <Instagram className="w-4 h-4" />, href: activeSettings.socialLinks.instagram, platform: "instagram" },
                    { icon: <Facebook className="w-4 h-4" />, href: activeSettings.socialLinks.facebook, platform: "facebook" },
                    { icon: <MessageCircle className="w-4 h-4" />, href: activeSettings.socialLinks.whatsapp, platform: "whatsapp" },
                  ].map((s, i) => (
                    <a
                      key={i}
                      href={s.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackEvent(s.platform === "whatsapp" ? "click_whatsapp" : "click_social", s.platform === "whatsapp" ? { source: "promo_social" } : { platform: s.platform, source: "promo_social" })}
                      className="w-9 h-9 rounded-lg bg-white/5 hover:bg-[#C9A84C]/20 text-white/50 hover:text-[#C9A84C] flex items-center justify-center transition-all duration-300"
                    >
                      {s.icon}
                    </a>
                  ))}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </nav>

      {/* ═══ LOADING OVERLAY — disabled (sudah diganti PersistentLoader 3D dimsum di layout.tsx) ═══════════════ */}
      {/* Hero video akan tampil dengan fade-in sendiri saat loaded, gak perlu overlay tambahan */}

      {/* ═══ HERO — Full-Screen Video Background ═══════════════ */}
      <section id="hero" className="relative h-screen flex items-center overflow-hidden">
        <video
          ref={videoRef}
          autoPlay muted loop playsInline
          preload="auto"
          onCanPlay={() => setVideoLoaded(true)}
          className="absolute inset-0 w-full h-full object-cover"
          style={{ zIndex: 0, filter: "brightness(0.45)" }}
        >
          <source src={videoSrcRef.current} type="video/mp4" />
        </video>

        {/* Gradient overlays */}
        <div className="absolute inset-0" style={{ zIndex: 1, background: "linear-gradient(to top, rgba(26, 15, 10, 0.85) 0%, rgba(26, 15, 10, 0.3) 50%, rgba(26, 15, 10, 0.4) 100%)" }} />

        {/* Hero Content — Bottom Left */}
        <div className="absolute bottom-20 sm:bottom-24 left-0 right-0 z-10 px-6 sm:px-10 lg:px-16">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: "easeOut" }}
            className="flex flex-col items-start text-left"
          >
            {/* Main Headline — 2 lines */}
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.3 }}
              className="text-3xl sm:text-4xl lg:text-5xl font-black text-white leading-[1.1] mb-6"
            >
              <span className="block">{t("heroLine1A")} <span className="hero-highlight-3d whitespace-nowrap">{t("heroNonHalal")}</span></span>
              <span className="block">{t("heroLine2A")} <span className="hero-highlight-3d whitespace-nowrap">{t("heroBatam")}</span></span>
            </motion.h1>

            {/* Hours Subline */}
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.9 }}
              className="text-base sm:text-lg text-white/70 mb-6 flex items-center gap-2"
            >
              <Timer className="w-4 h-4" /> {t("heroOpenHours")}
            </motion.p>

            {/* CTA Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 1.1 }}
              className="flex flex-wrap gap-3"
            >
              <Button onClick={() => scrollTo("menu")} className="bg-[#C3272B] hover:bg-[#E63946] text-white font-bold px-6 py-3 border border-[#C9A84C]/40 text-base rounded-xl">
                <UtensilsCrossed className="w-4 h-4 mr-2" /> {t("heroBtnMenu")}
              </Button>
              <a href={activeSettings.socialLinks.whatsapp} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent("click_whatsapp", { source: "about_section_cta" })}>
                <Button className="bg-[#25D366] hover:bg-[#20BD5A] text-white font-bold px-6 py-3 text-base rounded-xl">
                  <MessageCircle className="w-4 h-4 mr-2" /> {t("heroBtnReservation")}
                </Button>
              </a>
            </motion.div>
          </motion.div>
        </div>

        {/* Scroll Down Indicator */}
        <motion.div
          className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 1.5 }}
        >
          <button
            onClick={() => document.getElementById("about")?.scrollIntoView({ behavior: "smooth" })}
            className="flex flex-col items-center gap-1 text-white/50 hover:text-[#C9A84C] transition-colors group"
          >
            <span className="text-[10px] tracking-[0.2em] uppercase font-medium">{t("heroScroll")}</span>
            <motion.div
              animate={{ y: [0, 6, 0] }}
              transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
            >
              <ChevronDown className="w-5 h-5" />
            </motion.div>
          </button>
        </motion.div>

        {/* Bottom wave */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1440 80" className="w-full" preserveAspectRatio="none">
            <path d="M0,40 C360,80 720,0 1080,40 C1260,60 1380,50 1440,40 L1440,80 L0,80 Z" fill="#F5EFE6" />
          </svg>
        </div>
      </section>

      <div className="w-full h-[3px] bg-gradient-to-r from-transparent via-[#C9A84C]/40 to-transparent" />

      {/* ═══ ABOUT with 3D Tilt on Image ═════════════════ */}

      <section id="about" className="py-16 sm:py-20 relative paper-texture">

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.6 }}
        >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid lg:grid-cols-2 gap-10 items-center">
            <motion.div initial={{ opacity: 0, x: -40 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.7 }}>
              <div className="relative aspect-[4/3] rounded-2xl overflow-hidden shadow-xl">
                <Image src="/images/about_photo.webp" alt={t("brandName")} fill className="object-cover" sizes="(max-width: 1024px) 100vw, 50vw" />
                <div className="absolute top-0 left-0 w-20 h-20 bg-gradient-to-br from-[#C3272B]/20 to-transparent" />
                <div className="absolute bottom-0 right-0 w-20 h-20 bg-gradient-to-tl from-[#C9A84C]/20 to-transparent" />
              </div>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: 0.15 }}>
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-[2px] bg-[#C3272B]" />
                <span className="text-[#C3272B] text-sm font-bold uppercase tracking-wider">{t("aboutLabel")}</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-black text-[#2C1810] mb-1">
                {t("aboutTitle")}
              </h2>
              <h3 className="text-lg text-[#1B5E3B] font-semibold mb-5">
                {t("aboutSubtitle")}
              </h3>
              <p className="text-[#3D2B1F]/80 mb-6 leading-relaxed">
                {t("aboutP1")}
              </p>

              <div className="grid grid-cols-3 gap-3">
                <div className="text-center p-3 rounded-xl bg-[#1B5E3B]/8 border border-[#1B5E3B]/15">
                  <p className="text-2xl font-black text-[#1B5E3B]">{t("aboutStatMenuValue")}</p>
                  <p className="text-xs text-[#3D2B1F]/60 font-medium">{t("aboutStatMenu")}</p>
                </div>
                <div className="text-center p-3 rounded-xl bg-[#C9A84C]/8 border border-[#C9A84C]/20">
                  <p className="text-2xl font-black text-[#C9A84C]">{t("aboutStatSinceValue")}</p>
                  <p className="text-xs text-[#3D2B1F]/60 font-medium">{t("aboutStatSince")}</p>
                </div>
                <div className="text-center p-3 rounded-xl bg-[#C3272B]/6 border border-[#C3272B]/12">
                  <p className="text-xl sm:text-2xl font-black text-[#C3272B]">{t("aboutStatInstaValue")}</p>
                  <p className="text-xs text-[#3D2B1F]/60 font-medium">{t("aboutStatInsta")}</p>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Our Value — merged into About */}
          <motion.div
            className="mt-10 pt-8 border-t border-[#2C1810]/10 text-center"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <h3 className="text-2xl sm:text-3xl font-black text-[#2C1810] mb-2">
              {t("valueTitle")}
            </h3>
            <p className="text-lg text-[#1B5E3B] font-semibold mb-4">
              {t("valueSubtitle")}
            </p>
            <p className="text-[#3D2B1F]/60 text-base leading-relaxed max-w-2xl mx-auto">
              {t("valueDesc")}
            </p>
          </motion.div>
        </div>
        </motion.div>
      </section>

      <div className="w-full h-[3px] bg-gradient-to-r from-transparent via-[#C9A84C]/40 to-transparent" />

      {/* ═══ PROMO BERJALAN — Running Promo Cards ═══════════ */}
      <section id="promo-running" className="py-14 relative overflow-hidden" style={{ backgroundColor: "#0F3D25" }}>
        <div className="absolute inset-0">
          <Image src="/images/dimsum_closeup.webp" alt="" fill className="object-cover opacity-15" sizes="100vw" />
        </div>
        <div className="absolute inset-0 bg-[#0F3D25]/85" />

        {/* Section Header */}
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6">
          <motion.div
            className="text-center mb-10"
            initial={{ opacity: 0, y: 25 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.6 }}
          >
            <Badge className="bg-[#C9A84C] text-[#2C1810] border-0 font-black mb-3 text-sm px-4 py-1.5">
              <Sparkles className="w-4 h-4 mr-1.5" /> {t("promoRunningLabel")}
            </Badge>
            <h2 className="text-3xl sm:text-4xl font-black text-white warm-gold-glow">
              {t("promoRunningTitle")}
            </h2>
          </motion.div>
        </div>

        {/* Auto-scrolling Promo Photo Cards (runtime from API) */}
        <div className="promo-scroll-container">
          <div className="promo-scroll-track">
            {[1, 2, 3].map((set) =>
              activePromoItems.map((promo, i) => (
                <RuntimePromoCard key={`${set}-${promo.id}`} src={promo.src} alt={promo.alt} promoId={promo.id} position={i + 1} />
              ))
            )}
          </div>
        </div>

        {/* Global CTA */}
        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 text-center mt-10">
          <div className="flex flex-wrap justify-center gap-3">
            <Button onClick={() => scrollTo("menu")} className="bg-[#C9A84C] hover:bg-[#DDB962] text-[#2C1810] font-black px-6 py-3 border-0 rounded-xl">
              <UtensilsCrossed className="w-4 h-4 mr-2" /> {t("heroBtnMenu")}
            </Button>
            <a href={activeSettings.socialLinks.whatsapp} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent("click_whatsapp", { source: "menu_section_cta" })}>
              <Button className="bg-[#25D366] hover:bg-[#20BD5A] text-white font-bold px-6 py-3 border-0 rounded-xl">
                <MessageCircle className="w-4 h-4 mr-2" /> {t("heroBtnReservation")}
              </Button>
            </a>
          </div>
        </div>
      </section>

      <div className="w-full h-[3px] bg-gradient-to-r from-transparent via-[#C9A84C]/40 to-transparent" />

      {/* ═══ FULL MENU — Premium Dim Sum Menu Book ═════════════════ */}
      <section id="menu" className="py-14 sm:py-20 relative" style={{ backgroundColor: "#F5EFE6" }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6">

          {/* ── Header ── */}
          <motion.div
            className="text-center mb-10"
            initial={{ opacity: 0, y: 25 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.6 }}
          >
            <div className="flex items-center justify-center gap-4 mb-4">
              <div className="w-16 h-[1px] bg-gradient-to-r from-transparent via-[#C9A84C] to-transparent" />
              <span className="text-[#1B5E3B] text-[10px] font-bold uppercase tracking-[0.3em]">{t("menuLabel")}</span>
              <div className="w-16 h-[1px] bg-gradient-to-r from-transparent via-[#C9A84C] to-transparent" />
            </div>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-[#2C1810] mb-2">
              {t("menuTitle")}
            </h2>
            <p className="text-[#3D2B1F]/40 text-sm max-w-md mx-auto">{t("menuDesc")}</p>
          </motion.div>

          {/* ── Category Navigation Pills ── */}
          <div className="flex flex-wrap justify-center gap-2 mb-3">
            {menuData.filter((cat) => cat.id !== "vegetarian").map((cat) => (
              <button
                key={cat.id}
                onClick={() => {
                  setActiveCategory(cat.id);
                }}
                onMouseEnter={() => preloadCategoryImages(cat.id)}
                onTouchStart={() => preloadCategoryImages(cat.id)}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-all duration-300 border ${
                  activeCategory === cat.id
                    ? "bg-[#1B5E3B] text-white border-[#1B5E3B] shadow-md shadow-[#1B5E3B]/20"
                    : "bg-white/50 text-[#2C1810]/70 border-[#C9A84C]/10 hover:text-[#2C1810] hover:bg-white/80 hover:border-[#C9A84C]/30"
                }`}
              >
                <span className={`${activeCategory === cat.id ? "text-white/90" : "text-[#C9A84C]/80"}`}>{cat.icon}</span>

                <span>{getMenuCategoryLabel(cat, lang)}</span>
              </button>
            ))}
          </div>

          {/* ── Vegetarian Standalone Button ── */}
          <div className="flex justify-center mb-10">
            <button
              onClick={() => setActiveCategory("vegetarian")}
              onMouseEnter={() => preloadCategoryImages("vegetarian")}
              onTouchStart={() => preloadCategoryImages("vegetarian")}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-bold transition-all duration-300 border-2 ${
                activeCategory === "vegetarian"
                  ? "bg-[#2E7D32] text-white border-[#2E7D32] shadow-lg shadow-[#2E7D32]/30"
                  : "bg-[#E8F5E9] text-[#2E7D32] border-[#4CAF50]/40 hover:bg-[#C8E6C9] hover:border-[#4CAF50]"
              }`}
            >
              <Leaf className="w-4 h-4" />
              <span>{t("menuVegetarian")}</span>
            </button>
          </div>

          {/* ── Menu Content: Single Category at a Time ── */}
          <AnimatePresence mode="wait">
            {(() => {
                const category = menuData.find((c) => c.id === activeCategory) || menuData[0];
                const isBeverage = category.id === "minuman";
                return (
                  <motion.div
                    key={category.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
                  >
                    {/* Category Title */}
                    <div className="text-center mb-8">
                      <div className="flex items-center justify-center gap-3 mb-2">
                        <div className="w-10 h-[1px] bg-[#C9A84C]/40" />
                        <span className="text-[#C3272B]/40 text-[10px] font-bold uppercase tracking-[0.25em]">{category.labelCn}</span>
                        <div className="w-10 h-[1px] bg-[#C9A84C]/40" />
                      </div>
                      <h3 className="text-2xl sm:text-3xl font-black text-[#2C1810] flex items-center justify-center gap-2">
                        <span className="text-[#C9A84C]">{category.icon}</span>
                        {getMenuCategoryLabel(category, lang)}
                      </h3>
                      <p className="text-[#3D2B1F]/30 text-xs mt-1">{category.items.length} {lang === "cn" ? "道菜品" : lang === "en" ? "items" : "menu"}</p>
                    </div>

                    {isBeverage ? (
                      /* ── Beverages: 2-column elegant list ── */
                      <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-[#C9A84C]/15 p-6 sm:p-8 shadow-sm">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10">
                          {category.items.map((item, idx) => (
                            <motion.div
                              key={item.name}
                              className="group flex items-baseline gap-2 py-2.5 border-b border-[#2C1810]/8 last:border-b-0"
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              transition={{ duration: 0.3, delay: Math.min(idx * 0.02, 0.4) }}
                            >
                              <div className="flex-1 min-w-0">
                                <p className="font-semibold text-[#2C1810] text-sm leading-tight truncate group-hover:text-[#C9A84C] transition-colors">
                                  {getMenuItemName(item, lang)}
                                </p>
                                {lang !== "cn" && item.nameCn && (
                                  <p className="text-[#C3272B]/50 text-[11px] mt-0.5">{item.nameCn}</p>
                                )}
                              </div>
                              <div className="flex-1 border-b border-dotted border-[#2C1810]/15 min-w-[20px] mx-1 self-end mb-1" />
                              <span className="text-[#C9A84C] font-bold text-sm whitespace-nowrap">{item.price}</span>
                            </motion.div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      /* ── Food Category: Full-Image Photo Cards ── */
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                        {category.items.map((item, idx) => (
                          <MenuItemCard key={item.name} item={item} lang={lang} index={idx} />
                        ))}
                      </div>
                    )}
                  </motion.div>
                );
              })()}
            </AnimatePresence>
        </div>
      </section>

      <div className="w-full h-[3px] bg-gradient-to-r from-transparent via-[#C9A84C]/40 to-transparent" />

      {/* ═══ BRANCHES ═══════════════════════════════════ */}
      <section id="branches" className="py-14 sm:py-18 relative overflow-hidden" style={{ backgroundColor: "#0F3D25" }}>
        <div className="absolute inset-0">
          <Image src="/images/dimsum_closeup.webp" alt="" fill className="object-cover opacity-15" sizes="100vw" />
        </div>
        <div className="absolute inset-0 bg-[#0F3D25]/85" />
        <PerspectiveEntrance>
          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6">
            <motion.div
              className="text-center mb-8"
              initial={{ opacity: 0, y: 25 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.6 }}
            >
              <div className="flex items-center justify-center gap-2 mb-2">
                <div className="w-8 h-[2px] bg-[#C9A84C]" />
                <span className="text-[#C9A84C] text-sm font-bold uppercase tracking-wider">{t("branchesLabel")}</span>
                <div className="w-8 h-[2px] bg-[#C9A84C]" />
              </div>
              <h2 className="text-3xl sm:text-4xl font-black text-white">
                {t("branchesTitle")}
              </h2>
            </motion.div>

            <div className="grid md:grid-cols-2 gap-5">
              {activeBranches.map((branch, i) => (
                <Entrance3D key={branch.name} direction={i === 0 ? "left" : "right"} delay={i * 0.15}>
                  <div className="bg-white rounded-2xl overflow-hidden border border-[#C9A84C]/20 shadow-lg">
                    <div className="relative h-56 overflow-hidden">
                      <iframe
                        src={branch.mapEmbed}
                        width="100%"
                        height="100%"
                        style={{ border: 0 }}
                        allowFullScreen
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                        title={branch.name}
                        className="w-full h-full"
                      />
                    </div>
                    <div className="p-5">
                      <h3 className="text-lg font-black text-[#2C1810] mb-2.5">{branch.name}</h3>
                      <div className="space-y-2">
                        <div className="flex items-start gap-2">
                          <MapPin className="w-4 h-4 text-[#1B5E3B] mt-0.5 shrink-0" />
                          <p className="text-sm text-[#3D2B1F]/70">{branch.address}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Phone className="w-4 h-4 text-[#1B5E3B] shrink-0" />
                          <p className="text-sm text-[#3D2B1F]/70">{branch.phone}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-[#1B5E3B] shrink-0" />
                          <p className="text-sm text-[#3D2B1F]/70">{t("branchHours")}</p>
                        </div>
                      </div>
                      <div className="flex gap-2 mt-4">
                        <a
                          href={branch.waLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1"
                          onClick={() => trackEvent("click_whatsapp", { source: "branch_card", branch_name: branch.name })}
                        >
                          <Button className="w-full bg-[#25D366] hover:bg-[#20BD5A] text-white font-bold border-0">
                            <MessageCircle className="w-4 h-4 mr-2" /> {t("heroBtnReservation")}
                          </Button>
                        </a>
                        <a
                          href={branch.mapsLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1"
                          onClick={() => trackEvent("click_maps", { source: "branch_card", branch_name: branch.name })}
                        >
                          <Button className="w-full bg-[#1B5E3B] hover:bg-[#2D8B5E] text-white font-bold border border-[#C9A84C]/30">
                            <ExternalLink className="w-4 h-4 mr-2" /> {t("btnGoogleMaps")}
                          </Button>
                        </a>
                      </div>
                    </div>
                  </div>
                </Entrance3D>
              ))}
            </div>
          </div>
        </PerspectiveEntrance>
      </section>

      <div className="w-full h-[3px] bg-gradient-to-r from-transparent via-[#C9A84C]/40 to-transparent" />

      {/* ═══ GOOGLE REVIEWS — Horizontal Auto-Scroll ═════════ */}
      <section className="py-14 relative overflow-hidden" style={{ backgroundColor: "#F5EFE6" }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <motion.div
            className="text-center mb-10"
            initial={{ opacity: 0, y: 25 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.6 }}
          >
            <div className="flex items-center justify-center gap-4 mb-4">
              <div className="w-16 h-[1px] bg-gradient-to-r from-transparent via-[#C9A84C] to-transparent" />
              <span className="text-[#1B5E3B] text-[10px] font-bold uppercase tracking-[0.3em]">{t("reviewsLabel")}</span>
              <div className="w-16 h-[1px] bg-gradient-to-r from-transparent via-[#C9A84C] to-transparent" />
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-[#2C1810] mb-2">
              {t("reviewsTitle")}
            </h2>
            <div className="flex items-center justify-center gap-2 mt-3">
              <div className="flex">
                {[1,2,3,4,5].map((s) => (
                  <svg key={s} className="w-5 h-5 text-[#C9A84C]" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                ))}
              </div>
              <span className="text-[#2C1810] font-black text-lg">4.8</span>
              <span className="text-[#3D2B1F]/40 text-sm">• 2,600+ {lang === "cn" ? "条评价" : lang === "en" ? "reviews on Google" : "ulasan di Google"}</span>
            </div>
          </motion.div>
        </div>

        {/* Auto-scrolling review cards */}
        <div className="review-scroll-container">
          <div className="review-scroll-track">
            {/* Set 1 */}
            {activeReviews.map((review, idx) => (
              <GoogleReviewCard key={`r1-${idx}`} review={review} />
            ))}
            {/* Set 2 (duplicate for seamless loop) */}
            {activeReviews.map((review, idx) => (
              <GoogleReviewCard key={`r2-${idx}`} review={review} />
            ))}
          </div>
        </div>
      </section>

      <div className="w-full h-[3px] bg-gradient-to-r from-transparent via-[#C9A84C]/40 to-transparent" />

      {/* ═══ GALLERY — Mosaic Grid + Lightbox ═══════════════════ */}
      <section className="py-14 green-section-bg relative overflow-hidden" style={{ backgroundColor: "#0F3D25" }}>
        <div className="absolute inset-0">
          <Image src="/images/dimsum_closeup.webp" alt="" fill className="object-cover opacity-15" sizes="100vw" />
        </div>
        <div className="absolute inset-0 bg-[#0F3D25]/85" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6">
          <motion.div
            className="text-center mb-10"
            initial={{ opacity: 0, y: 25 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.6 }}
          >
            <div className="flex items-center justify-center gap-2 mb-2">
              <div className="w-8 h-[2px] bg-[#C9A84C]" />
              <span className="text-[#C9A84C] text-sm font-bold uppercase tracking-wider">{t("galleryLabel")}</span>
              <div className="w-8 h-[2px] bg-[#C9A84C]" />
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-white">
              {t("galleryTitle")}
            </h2>
            <p className="text-white/40 mt-1 text-sm">{t("galleryDesc")}</p>
          </motion.div>

          {/* Mobile: vertical grid (same as desktop, 2 cols) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 auto-rows-[160px] sm:auto-rows-[220px] lg:auto-rows-[260px]">
            {activeGallery.map((img, idx) => (
              <motion.div
                key={img.src}
                className={`relative rounded-xl overflow-hidden cursor-pointer group ${
                  img.span ? "row-span-2" : ""
                }`}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 0.5, delay: Math.min(idx * 0.06, 0.5), ease: "easeOut" }}
                onClick={() => setLightboxIdx(idx)}
              >
                <Image
                  src={img.src}
                  alt={img.alt}
                  fill
                  className="object-cover group-hover:scale-110 transition-transform duration-700"
                  sizes={img.span ? "(max-width: 1024px) 33vw, 25vw" : "(max-width: 1024px) 33vw, 25vw"}
                />
                {/* Hover overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#1B5E3B]/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                {/* Zoom icon */}
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
                    <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
                    </svg>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* ── Lightbox ── */}
        <AnimatePresence>
          {lightboxIdx !== null && (
            <motion.div
              className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              onClick={() => setLightboxIdx(null)}
            >
              {/* Top bar: counter + close */}
              <div className="flex items-center justify-between p-4 z-50 shrink-0" onClick={(e) => e.stopPropagation()}>
                <div className="text-white/60 text-sm font-medium">
                  {lightboxIdx + 1} / {activeGallery.length}
                </div>
                <button
                  onClick={() => setLightboxIdx(null)}
                  className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
                >
                  <X className="w-5 h-5 text-white" />
                </button>
              </div>

              {/* Mobile: Instagram-style 1-image-per-swipe carousel */}
              <div
                className="flex sm:hidden flex-1 overflow-x-auto snap-x snap-mandatory items-center scroll-smooth"
                style={{ scrollbarWidth: "none", WebkitOverflowScrolling: "touch" }}
                onClick={(e) => e.stopPropagation()}
                ref={(el) => {
                  if (el && lightboxIdx !== null) {
                    // Scroll to the correct image when lightboxIdx changes
                    el.scrollTo({ left: lightboxIdx * el.clientWidth, behavior: "smooth" });
                  }
                }}
                onScroll={(e) => {
                  const target = e.currentTarget;
                  const newIdx = Math.round(target.scrollLeft / target.clientWidth);
                  if (newIdx !== lightboxIdx && newIdx >= 0 && newIdx < activeGallery.length) {
                    setLightboxIdx(newIdx);
                  }
                }}
              >
                {activeGallery.map((img, idx) => (
                  <div
                    key={idx}
                    className="relative w-full h-full flex-shrink-0 snap-center snap-always flex items-center justify-center"
                  >
                    <Image
                      src={img.src}
                      alt={img.alt}
                      fill
                      className="object-contain"
                      sizes="100vw"
                      priority={idx === lightboxIdx}
                    />
                  </div>
                ))}
              </div>

              {/* Desktop: single image with prev/next buttons */}
              <div className="hidden sm:flex flex-1 items-center justify-center relative" onClick={(e) => e.stopPropagation()}>
                {/* Prev */}
                <button
                  onClick={(e) => { e.stopPropagation(); setLightboxIdx((lightboxIdx - 1 + activeGallery.length) % activeGallery.length); }}
                  className="absolute left-6 z-50 w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
                >
                  <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                  </svg>
                </button>

                {/* Image */}
                <motion.div
                  key={lightboxIdx}
                  className="relative w-[80vw] h-[75vh] max-w-4xl"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.3 }}
                >
                  <Image
                    src={activeGallery[lightboxIdx].src}
                    alt={activeGallery[lightboxIdx].alt}
                    fill
                    className="object-contain"
                    sizes="80vw"
                    priority
                  />
                </motion.div>

                {/* Next */}
                <button
                  onClick={(e) => { e.stopPropagation(); setLightboxIdx((lightboxIdx + 1) % activeGallery.length); }}
                  className="absolute right-6 z-50 w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
                >
                  <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      <div className="w-full h-[3px] bg-gradient-to-r from-transparent via-[#C9A84C]/40 to-transparent" />

      {/* ═══ COMMUNAL DINING BANNER ═══════════════════ */}
      <section className="py-10 relative overflow-hidden" style={{ backgroundColor: "#F5EFE6" }}>
        <ParallaxSection speed={0.06}>
          <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
            <motion.div initial={{ opacity: 0, y: 15 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.4 }}>
              <p className="text-[#1B5E3B] text-sm font-bold uppercase tracking-widest mb-2">{t("communalSubtitle")}</p>
              <h2 className="text-2xl sm:text-3xl font-black text-[#2C1810] mb-3">
                {t("communalTitle")}
              </h2>
              <p className="text-[#3D2B1F]/70 max-w-lg mx-auto text-sm leading-relaxed">
                {t("communalDesc")}
              </p>
              <div className="flex justify-center gap-4 mt-5">
                <div className="flex items-center gap-2 text-[#1B5E3B] text-sm font-semibold">
                  <Heart className="w-4 h-4" /> {t("communalTogetherness")}
                </div>
                <div className="flex items-center gap-2 text-[#C3272B] text-sm font-semibold">
                  <Sparkles className="w-4 h-4" /> {t("communalTradition")}
                </div>
                <div className="flex items-center gap-2 text-[#C9A84C] text-sm font-semibold">
                  <Crown className="w-4 h-4" /> {t("communalQuality")}
                </div>
              </div>
            </motion.div>
          </div>
        </ParallaxSection>
      </section>

      <div className="w-full h-[3px] bg-gradient-to-r from-transparent via-[#C9A84C]/40 to-transparent" />

      {/* ═══ CONTACT ═════════════════════════════════════ */}
      <section id="contact" className="py-14 sm:py-18 relative overflow-hidden" style={{ backgroundColor: "#0F3D25" }}>
        <div className="absolute inset-0">
          <Image src="/images/dimsum_closeup.webp" alt="" fill className="object-cover opacity-15" sizes="100vw" />
        </div>
        <div className="absolute inset-0 bg-[#0F3D25]/85" />
        <PerspectiveEntrance>
          <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6">
            <motion.div
              className="text-center mb-8"
              initial={{ opacity: 0, y: 25 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.6 }}
            >
              <div className="flex items-center justify-center gap-2 mb-2">
                <div className="w-8 h-[2px] bg-[#C3272B]" />
                <span className="text-[#C3272B] text-sm font-bold uppercase tracking-wider">{t("contactLabel")}</span>
                <div className="w-8 h-[2px] bg-[#C3272B]" />
              </div>
              <h2 className="text-3xl sm:text-4xl font-black text-white">
                {t("contactTitle")}
              </h2>
            </motion.div>

            <div className="grid sm:grid-cols-3 gap-4">
              {[
                { icon: <Instagram className="w-5 h-5" />, label: t("contactInstagram"), value: activeSettings.socialLinks.instagramHandle, href: activeSettings.socialLinks.instagram, bg: "bg-gradient-to-br from-purple-500 to-pink-500", platform: "instagram" },
                { icon: <Facebook className="w-5 h-5" />, label: t("contactFacebook"), value: activeSettings.socialLinks.facebookName, href: activeSettings.socialLinks.facebook, bg: "bg-[#1877F2]", platform: "facebook" },
                { icon: <MessageCircle className="w-5 h-5" />, label: t("contactWhatsApp"), value: activeSettings.socialLinks.whatsappDisplay, href: activeSettings.socialLinks.whatsapp, bg: "bg-[#25D366]", platform: "whatsapp" },
              ].map((contact, i) => (
                <Entrance3D key={contact.label} direction="bottom" delay={i * 0.1}>
                  <a
                    href={contact.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="menu-card-hover"
                    onClick={() => trackEvent(contact.platform === "whatsapp" ? "click_whatsapp" : "click_social", contact.platform === "whatsapp" ? { source: "footer_contact" } : { platform: contact.platform, source: "footer_contact" })}
                  >
                    <div className="bg-white rounded-xl p-5 text-center border border-[#C9A84C]/15 shadow-sm hover:shadow-md transition-shadow">
                      <div className={`w-11 h-11 rounded-full ${contact.bg} text-white flex items-center justify-center mx-auto mb-2.5`}>
                        {contact.icon}
                      </div>
                      <p className="font-bold text-[#2C1810] text-sm">{contact.label}</p>
                      <p className="text-xs text-[#3D2B1F]/50 mt-1">{contact.value}</p>
                    </div>
                  </a>
                </Entrance3D>
              ))}
            </div>

            <div className="mt-6 bg-white rounded-2xl p-6 border border-[#C9A84C]/20 shadow-sm text-center">
              <Clock className="w-7 h-7 text-[#1B5E3B] mx-auto mb-2" />
              <h3 className="text-lg font-black text-[#2C1810] mb-1">{t("operatingHours")}</h3>
              <p className="text-xs text-[#3D2B1F]/50 mb-3">{t("everyday")}</p>
              <div className="flex justify-center gap-3">
                <div className="px-4 py-2 rounded-lg bg-[#1B5E3B]/5 border border-[#1B5E3B]/10">
                  <p className="text-lg font-black text-[#1B5E3B]">{activeSettings.operatingHours.open}</p>
                  <p className="text-xs text-[#3D2B1F]/40">{t("open")}</p>
                </div>
                <div className="flex items-center text-[#C9A84C] font-black">—</div>
                <div className="px-4 py-2 rounded-lg bg-[#C3272B]/5 border border-[#C3272B]/10">
                  <p className="text-lg font-black text-[#C3272B]">{activeSettings.operatingHours.close}</p>
                  <p className="text-xs text-[#3D2B1F]/40">{t("close")}</p>
                </div>
              </div>
              <p className="text-xs text-[#C3272B] mt-2 font-bold">{t("lastOrder")}: {activeSettings.operatingHours.lastOrder} {activeSettings.operatingHours.timezone}</p>
            </div>
          </div>
        </PerspectiveEntrance>
      </section>

      <div className="w-full h-[3px] bg-gradient-to-r from-transparent via-[#C9A84C]/40 to-transparent" />

      {/* ═══ FOOTER ═════════════════════════════════════ */}
      <footer className="bg-[#0F3D25] py-8 mt-auto relative overflow-hidden">
        <div className="absolute inset-0">
          <Image src="/images/dimsum_closeup.webp" alt="" fill className="object-cover opacity-10" sizes="100vw" />
        </div>
        <div className="absolute inset-0 bg-[#0F3D25]/90" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-5">
            <div className="flex items-center gap-3">
              <div className="relative w-20 h-14 overflow-hidden">
                <Image src="/images/logo_new.webp" alt="Logo" fill className="object-contain" sizes="80px" />
              </div>
              <div>
                <p className="text-white font-bold text-sm">{t("footerBrand")}</p>
                <p className="text-[#C9A84C] text-xs">{t("footerTagline")}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 text-white/40 text-xs">
              <span>{activeSettings.contactInfo.type}</span>
              <span>·</span>
              <span>{activeSettings.contactInfo.location}</span>
            </div>

            <div className="flex gap-2">
              {[
                { icon: <Instagram className="w-3.5 h-3.5" />, href: activeSettings.socialLinks.instagram, platform: "instagram" },
                { icon: <Facebook className="w-3.5 h-3.5" />, href: activeSettings.socialLinks.facebook, platform: "facebook" },
                { icon: <MessageCircle className="w-3.5 h-3.5" />, href: activeSettings.socialLinks.whatsapp, platform: "whatsapp" },
              ].map((s, i) => (
                <a
                  key={i}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent(s.platform === "whatsapp" ? "click_whatsapp" : "click_social", s.platform === "whatsapp" ? { source: "bottom_bar" } : { platform: s.platform, source: "bottom_bar" })}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-[#C9A84C] text-white hover:text-[#2C1810] flex items-center justify-center transition-colors"
                >
                  {s.icon}
                </a>
              ))}
            </div>
          </div>
          <div className="mt-5 pt-4 border-t border-white/10 text-center text-white/25 text-xs">
            &copy; {new Date().getFullYear()} {t("footerBrand")}. {t("footerCopyright")}
          </div>
        </div>
      </footer>

      {/* ═══ Background Audio (Instagram reel sound) ═══════════ */}
      <audio ref={bgAudioRef} src="/audio/ig_audio_sm.m4a" preload="auto" loop muted />



      {/* ═══ SCROLL TO TOP ═══════════════════════════════ */}
      <AnimatePresence>
        {showScrollTop && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            aria-label="Scroll to top"
            className="fixed bottom-6 right-6 z-40 w-10 h-10 rounded-full bg-[#1B5E3B] text-white shadow-lg hover:bg-[#2D8B5E] transition-colors border border-[#C9A84C]/40 flex items-center justify-center"
          >
            <ArrowUp className="w-4 h-4" />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
