import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { lang } = await req.json();
    if (!lang || !["id", "en", "cn"].includes(lang)) {
      return NextResponse.json({ error: "Invalid language" }, { status: 400 });
    }
    const res = NextResponse.json({ success: true, lang });
    res.cookies.set("sfy_lang", lang, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 365,
      path: "/",
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const lang = req.cookies.get("sfy_lang")?.value;
  const validLang = lang && ["id", "en", "cn"].includes(lang) ? lang : "id";
  return NextResponse.json({ lang: validLang });
}
