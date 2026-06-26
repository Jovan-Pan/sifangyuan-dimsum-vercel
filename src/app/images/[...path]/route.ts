import { NextRequest, NextResponse } from "next/server";
import { UPLOAD_DIR } from "@/lib/data";
import fs from "fs";
import path from "path";

/**
 * GET /images/[...path]  (and /promo/, /audio/, /video/)
 *
 * Serves static binary files from UPLOAD_DIR (env-configurable persistent
 * disk on hosting platforms). Falls back to the built-in /public directory
 * if the file is not found in UPLOAD_DIR.
 *
 * All images in the project are now WebP format. This route serves them
 * directly — no extension fallback chain needed (PNG/JPG have been deleted).
 *
 * Lookup order:
 *   1. UPLOAD_DIR/<path>     (admin uploads — persistent across redeploys)
 *   2. <cwd>/public/<path>   (built-in images shipped with the app)
 *
 * Returns 404 if neither exists.
 */

const MIME: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  svg: "image/svg+xml",
  ico: "image/x-icon",
  m4a: "audio/mp4",
  mp3: "audio/mpeg",
  mp4: "video/mp4",
  webm: "video/webm",
};

function tryReadFile(absPath: string): Buffer | null {
  try {
    if (fs.existsSync(absPath) && fs.statSync(absPath).isFile()) {
      return fs.readFileSync(absPath);
    }
  } catch {
    // ignore
  }
  return null;
}

export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await ctx.params;
  const relPath = segments
    .map((s) => s.replace(/\.\./g, "").replace(/^\/+/, ""))
    .join("/");

  if (!relPath) {
    return new NextResponse("Not found", { status: 404 });
  }

  const ext = path.extname(relPath).slice(1).toLowerCase();
  const mime = MIME[ext] || "application/octet-stream";

  // Try UPLOAD_DIR first (admin uploads), then /public
  const data = tryReadFile(path.join(UPLOAD_DIR, relPath))
    || tryReadFile(path.join(process.cwd(), "public", relPath));

  if (data) {
    return new NextResponse(new Uint8Array(data), {
      status: 200,
      headers: {
        "Content-Type": mime,
        "Cache-Control": "public, max-age=86400",
        Vary: "Accept",
      },
    });
  }

  return new NextResponse("Not found", { status: 404 });
}
