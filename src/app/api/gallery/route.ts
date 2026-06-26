import { NextResponse } from "next/server";
import { readData } from "@/lib/data";

export async function GET() {
  try {
    const data = readData<GalleryImage[]>("gallery");
    const visible = data.filter((img) => img.visible !== false).sort((a, b) => (a.order || 0) - (b.order || 0));
    return NextResponse.json({ data: visible }, { headers: { "Cache-Control": "no-cache, no-store, must-revalidate" } });
  } catch {
    return NextResponse.json({ data: [] });
  }
}

interface GalleryImage { id: string; src: string; alt: string; span: boolean; visible: boolean; order: number; }
