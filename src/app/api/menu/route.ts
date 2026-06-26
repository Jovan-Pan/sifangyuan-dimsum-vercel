import { NextResponse } from "next/server";
import { readData } from "@/lib/data";

interface MenuItem {
  name: string;
  nameCn: string;
  nameEn: string;
  price: string;
  img: string | null;
  visible?: boolean;
}

interface MenuCategoryData {
  id: string;
  label: string;
  labelCn: string;
  labelEn: string;
  items: MenuItem[];
  visible?: boolean;
}

/**
 * GET /api/menu
 * Public endpoint (no auth) that returns the RUNTIME menu.json data.
 * This ensures the homepage always shows the latest menu data
 * (including changes made via admin panel), not the build-time static copy.
 *
 * - Categories with `visible: false` are filtered out entirely (not shown on homepage).
 * - Items with `visible: false` are filtered out within each visible category.
 * Hidden categories and items remain in the admin panel (dimmed) so they can be re-shown.
 */
export async function GET() {
  try {
    const data = readData<MenuCategoryData[]>("menu");
    // 1. Filter out hidden categories.
    // 2. Within each visible category, filter out hidden items.
    const filtered = data
      .filter((cat) => cat.visible !== false)
      .map((cat) => ({
        ...cat,
        items: cat.items.filter((it) => it.visible !== false),
      }));
    return NextResponse.json({ data: filtered }, {
      headers: {
        "Cache-Control": "no-cache, no-store, must-revalidate",
      },
    });
  } catch (e) {
    return NextResponse.json(
      { error: "Failed to read menu data" },
      { status: 500 }
    );
  }
}
