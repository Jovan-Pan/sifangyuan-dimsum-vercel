import { NextResponse } from "next/server";
import { readData } from "@/lib/data";

export async function GET() {
  try {
    const data = readData<ReviewItem[]>("reviews");
    const visible = data.filter((r) => r.visible !== false).sort((a, b) => (a.order || 0) - (b.order || 0));
    return NextResponse.json({ data: visible }, { headers: { "Cache-Control": "no-cache, no-store, must-revalidate" } });
  } catch {
    return NextResponse.json({ data: [] });
  }
}

interface ReviewItem { id: string; name: string; initials: string; color: string; stars: number; text: string; date: string; localGuide: boolean; visible: boolean; order: number; }
