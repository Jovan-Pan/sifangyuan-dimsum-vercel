import { NextResponse } from "next/server";
import { readData } from "@/lib/data";
export async function GET() {
  try {
    const data = readData("translations");
    return NextResponse.json({ data }, { headers: { "Cache-Control": "no-cache, no-store, must-revalidate" } });
  } catch { return NextResponse.json({ data: {} }); }
}
