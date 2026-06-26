import translationsJson from "@/data/translations.json";

export type Lang = "en" | "cn" | "id";

export const langLabels: Record<Lang, string> = {
  en: "EN",
  cn: "中文",
  id: "ID",
};

/* ─── Load translations from JSON ───────────────────── */
type TranslationValue = { en: string; cn: string; id: string };
const t: Record<string, TranslationValue> = translationsJson as Record<string, TranslationValue>;

export type TranslationKey = keyof typeof t;

export function getTranslation(key: TranslationKey, lang: Lang): string {
  return t[key]?.[lang] ?? t[key]?.en ?? (key as string);
}

/* ─── Menu item name by language ───────────────────── */
export function getMenuItemName(item: { name: string; nameCn?: string; nameEn?: string; nameId?: string }, lang: Lang): string {
  if (lang === "cn" && item.nameCn) return item.nameCn;
  if (lang === "en" && item.nameEn) return item.nameEn;
  if (lang === "id" && item.nameId) return item.nameId;
  return item.name;
}

export function getMenuCategoryLabel(cat: { label: string; labelCn: string; labelEn?: string }, lang: Lang): string {
  if (lang === "cn") return cat.labelCn;
  if (lang === "en" && cat.labelEn) return cat.labelEn;
  return cat.label;
}
