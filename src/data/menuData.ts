export interface MenuItem {
  name: string;      // Indonesian name (primary, as on menu)
  nameCn: string;    // Chinese name
  nameEn: string;    // English name
  price: string;     // Price as string e.g. "Rp 41.800"
  img: string | null; // Image filename without /images/menu/ prefix, null for beverages
  visible?: boolean; // Optional visibility flag (defaults to true if undefined). Set to false to hide item from homepage without deleting it.
}

export interface MenuCategoryData {
  id: string;
  label: string;     // Indonesian label
  labelCn: string;   // Chinese label
  labelEn: string;   // English label
  items: MenuItem[];
  visible?: boolean; // Optional visibility flag (defaults to true if undefined). Set to false to hide the whole category (and its items) from the homepage.
}

/* ─── Load menu data from JSON file (direct import) ── */
import menuJson from "./menu.json";

export const menuData: MenuCategoryData[] = menuJson as MenuCategoryData[];
