import { NextRequest, NextResponse } from "next/server";
import { readFile } from "fs/promises";
import { existsSync } from "fs";
import path from "path";
import { UPLOAD_DIR } from "@/lib/data";

/**
 * GET /images/menu/[key]
 * Serves menu images. Lookup order:
 *   1. UPLOAD_DIR/images/menu/<key>.{ext}  (admin uploads)
 *   2. {cwd}/public/images/menu/<key>.{ext} (built-in images)
 *
 * Tries extensions in order: webp, png, jpg, jpeg.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ key: string }> }
) {
  const { key } = await params;

  // Strip query params (e.g. ?v=123456 for cache-busting)
  const cleanKey = key.split("?")[0];

  // Strip file extension if present (e.g. "hakau_treasure.png" → "hakau_treasure")
  const keyWithoutExt = cleanKey.replace(/\.(png|jpg|jpeg|webp)$/i, "");

  // Security: prevent path traversal
  if (
    keyWithoutExt.includes("..") ||
    keyWithoutExt.includes("/") ||
    keyWithoutExt.includes("\\")
  ) {
    return NextResponse.json({ error: "Invalid key" }, { status: 400 });
  }

  // Try webp first (preferred format), then png/jpg/jpeg for legacy fallback
  const extensions = ["webp", "png", "jpg", "jpeg"];

  for (const ext of extensions) {
    const fileName = `${keyWithoutExt}.${ext}`;

    // 1. Try UPLOAD_DIR (admin-uploaded images — works on both Vercel /tmp and Docker)
    const uploadPath = path.join(UPLOAD_DIR, "images", "menu", fileName);
    if (existsSync(uploadPath)) {
      const buffer = await readFile(uploadPath);
      const contentType =
        ext === "png" ? "image/png" :
        ext === "webp" ? "image/webp" :
        "image/jpeg";
      return new NextResponse(buffer, {
        headers: {
          "Content-Type": contentType,
          "Cache-Control": "public, max-age=60, must-revalidate",
        },
      });
    }

    // 2. Try public/ (built-in images shipped with the app)
    const publicPath = path.join(process.cwd(), "public", "images", "menu", fileName);
    if (existsSync(publicPath)) {
      const buffer = await readFile(publicPath);
      const contentType =
        ext === "png" ? "image/png" :
        ext === "webp" ? "image/webp" :
        "image/jpeg";
      return new NextResponse(buffer, {
        headers: {
          "Content-Type": contentType,
          "Cache-Control": "public, max-age=60, must-revalidate",
        },
      });
    }
  }

  return NextResponse.json({ error: "Image not found" }, { status: 404 });
}
