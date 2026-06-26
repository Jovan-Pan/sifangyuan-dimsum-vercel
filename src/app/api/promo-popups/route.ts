import { NextResponse } from "next/server";
import { readData } from "@/lib/data";

interface PromoPopupItem {
  id: string;
  image: string;
  title: string;
  description: string;
  visible: boolean;
}

/**
 * Public endpoint: returns the single active promo popup (visible: true),
 * or null if none is active. Used by the homepage hero popup.
 */
export async function GET() {
  try {
    const data = readData<PromoPopupItem[]>("promoPopups");
    const active = Array.isArray(data) ? data.find((p) => p.visible === true) || null : null;
    return NextResponse.json(
      { data: active },
      { headers: { "Cache-Control": "no-cache, no-store, must-revalidate" } }
    );
  } catch {
    return NextResponse.json({ data: null });
  }
}
