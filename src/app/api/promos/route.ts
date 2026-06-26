import { NextResponse } from "next/server";
import { readData } from "@/lib/data";

export async function GET() {
  try {
    const data = readData<PromoItem[]>("promos");
    const visible = data.filter((p) => p.visible !== false).sort((a, b) => (a.order || 0) - (b.order || 0));
    return NextResponse.json({ data: visible }, { headers: { "Cache-Control": "no-cache, no-store, must-revalidate" } });
  } catch {
    return NextResponse.json({ data: [] });
  }
}

interface PromoItem { id: string; src: string; alt: string; visible: boolean; order: number; }
