import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";

/**
 * GET /api/sfy-panel/check
 *
 * Returns whether the current request is authenticated.
 * Checks BOTH the Authorization Bearer header (primary, set by frontend
 * after login) AND the admin_token cookie (legacy fallback).
 */
export async function GET(req: NextRequest) {
  // 1. Check Authorization: Bearer <token> header (primary auth path)
  const authHeader = req.headers.get("authorization") || req.headers.get("Authorization");
  let token: string | undefined;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.slice(7).trim();
  }

  // 2. Fallback: check admin_token cookie (legacy)
  if (!token) {
    token = req.cookies.get("admin_token")?.value;
  }

  const authenticated = !!token && verifyToken(token);
  return NextResponse.json({ authenticated });
}
