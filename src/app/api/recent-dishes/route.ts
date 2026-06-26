import { NextRequest, NextResponse } from "next/server";

const COOKIE_NAME = "sfy_recent_dishes";
const MAX_DISHES = 5;
const MAX_AGE = 60 * 60 * 24 * 30;

function parseDishes(cookieValue: string | undefined): string[] {
  if (!cookieValue) return [];
  try {
    const parsed = JSON.parse(cookieValue);
    if (Array.isArray(parsed)) {
      return parsed.filter((x) => typeof x === "string").slice(0, MAX_DISHES);
    }
  } catch {}
  return [];
}

export async function POST(req: NextRequest) {
  try {
    const { imgKey } = await req.json();
    if (!imgKey || typeof imgKey !== "string") {
      return NextResponse.json({ error: "imgKey required" }, { status: 400 });
    }
    const existing = parseDishes(req.cookies.get(COOKIE_NAME)?.value);
    const filtered = existing.filter((k) => k !== imgKey);
    const updated = [imgKey, ...filtered].slice(0, MAX_DISHES);
    const res = NextResponse.json({ success: true, dishes: updated });
    res.cookies.set(COOKIE_NAME, JSON.stringify(updated), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: MAX_AGE,
      path: "/",
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const dishes = parseDishes(req.cookies.get(COOKIE_NAME)?.value);
  return NextResponse.json({ dishes });
}
