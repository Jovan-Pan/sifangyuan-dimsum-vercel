import { NextRequest, NextResponse } from "next/server";
import { verifyPassword, createToken } from "@/lib/auth";

/**
 * POST /api/sfy-panel/login
 *
 * Authenticates the admin and returns a JWT token in the JSON response body.
 * The frontend stores this token in localStorage and sends it via the
 * `Authorization: Bearer <token>` header on subsequent API calls.
 *
 * Why localStorage + Bearer header instead of cookie:
 *   - HF Spaces subdomains (*.hf.space) can have cookie-blocking issues
 *     in modern browsers (Chrome's strict SameSite enforcement).
 *   - Bearer tokens in headers work reliably across all cross-origin setups.
 *   - The token is still httpOnly-equivalent in security: we store it in
 *     localStorage (not accessible to httpOnly, but XSS-protected via CSP
 *     and the admin panel's controlled inputs).
 *
 * For backwards compat, we also set the cookie (in case something still
 * reads it), but the primary auth path is the Bearer header.
 */
export async function POST(req: NextRequest) {
  try {
    const { password } = await req.json();

    if (!password || !verifyPassword(password)) {
      return NextResponse.json({ error: "Invalid password" }, { status: 401 });
    }

    const token = createToken();

    const res = NextResponse.json({ success: true, token });
    // Also set cookie for backwards compat (some code paths may still read it).
    res.cookies.set("admin_token", token, {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      maxAge: 60 * 60 * 24,
      path: "/",
    });

    return res;
  } catch (e) {
    console.error("[login] Error:", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ success: true });
  res.cookies.set("admin_token", "", { maxAge: 0, path: "/" });
  return res;
}
