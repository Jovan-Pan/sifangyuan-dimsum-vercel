import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";
import { readData, writeData, type DataType } from "@/lib/data";

const VALID_TYPES: DataType[] = ["menu", "branches", "settings", "translations", "gallery", "reviews", "promos", "promoPopups"];

/**
 * Authenticate the request. Checks BOTH:
 * 1. Authorization: Bearer <token> header (primary, set by frontend localStorage)
 * 2. admin_token cookie (legacy fallback)
 */
function authenticate(req: NextRequest): boolean {
  // 1. Check Authorization header (primary)
  const authHeader = req.headers.get("authorization") || req.headers.get("Authorization");
  let token: string | undefined;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.slice(7).trim();
  }

  // 2. Fallback: cookie
  if (!token) {
    token = req.cookies.get("admin_token")?.value;
  }

  if (!token) {
    console.log("[auth] No admin_token in header or cookie. Cookie names present:", req.cookies.getAll().map(c => c.name));
    return false;
  }
  const valid = verifyToken(token);
  if (!valid) {
    console.log("[auth] Token present but JWT verification failed");
  }
  return valid;
}

export async function GET(req: NextRequest) {
  const type = req.nextUrl.searchParams.get("type") as DataType | null;

  if (!authenticate(req)) {
    return NextResponse.json({ error: "Unauthorized", hint: "Login first at /api/sfy-panel/login" }, { status: 401 });
  }

  if (!type || !VALID_TYPES.includes(type)) {
    return NextResponse.json({ error: "Invalid type. Use: menu, branches, settings, translations, gallery, reviews, promos, promoPopups" }, { status: 400 });
  }

  try {
    const data = readData(type);
    return NextResponse.json({ data });
  } catch (e) {
    console.error(`[data] Failed to read ${type}:`, (e as Error).message);
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  if (!authenticate(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const type = req.nextUrl.searchParams.get("type") as DataType | null;
  if (!type || !VALID_TYPES.includes(type)) {
    return NextResponse.json({ error: "Invalid type. Use: menu, branches, settings, translations, gallery, reviews, promos, promoPopups" }, { status: 400 });
  }

  try {
    const { data } = await req.json();
    if (!data) {
      return NextResponse.json({ error: "No data provided" }, { status: 400 });
    }
    writeData(type, data);
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error(`[data] Failed to write ${type}:`, (e as Error).message);
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
