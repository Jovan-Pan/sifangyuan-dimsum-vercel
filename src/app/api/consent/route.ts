import { NextRequest, NextResponse } from "next/server";

const COOKIE_NAME = "sfy_consent";
const MAX_AGE = 60 * 60 * 24 * 365;

export async function POST(req: NextRequest) {
  try {
    const { consent } = await req.json();
    if (!consent || !["accepted", "declined"].includes(consent)) {
      return NextResponse.json({ error: "Invalid consent value" }, { status: 400 });
    }
    const res = NextResponse.json({ success: true, consent });
    res.cookies.set(COOKIE_NAME, consent, {
      httpOnly: false,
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
  const consent = req.cookies.get(COOKIE_NAME)?.value;
  const valid = consent && ["accepted", "declined"].includes(consent) ? consent : null;
  return NextResponse.json({ consent: valid });
}
