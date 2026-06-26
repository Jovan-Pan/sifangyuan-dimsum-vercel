import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";
import { UPLOAD_DIR } from "@/lib/data";
import fs from "fs";
import path from "path";
import sharp from "sharp";

/**
 * POST /api/sfy-panel/upload
 *
 * Authenticated admin-only image upload.
 *
 * ALL uploaded images are converted to WebP format using sharp before
 * saving. This ensures consistent small file sizes (~85% smaller than PNG)
 * across the entire site, regardless of what format the admin uploads.
 *
 * Accepts multipart/form-data with:
 *   - `file`:        the image file (PNG/JPG/WebP)
 *   - `dishName`:    (optional) dish name used to auto-generate filename
 *   - `targetPath`:  (optional) absolute path inside public/ to overwrite
 *
 * If `targetPath` is provided, the file is saved to that exact path (with
 * .webp extension). Otherwise, saved to `/images/menu/<slug>.webp`.
 */
function authenticate(req: NextRequest): boolean {
  const authHeader = req.headers.get("authorization") || req.headers.get("Authorization");
  let token: string | undefined;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.slice(7).trim();
  }
  if (!token) {
    token = req.cookies.get("admin_token")?.value;
  }
  if (!token) return false;
  return verifyToken(token);
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-_]/g, "")
    .replace(/[\s-]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "");
}

export async function POST(req: NextRequest) {
  if (!authenticate(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const dishName = formData.get("dishName") as string | null;
    const targetPath = formData.get("targetPath") as string | null;

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // Read file into buffer
    const fileBuffer = Buffer.from(await file.arrayBuffer());

    // Convert to WebP using sharp (quality 82 = visually lossless, ~85% smaller)
    const webpBuffer = await sharp(fileBuffer)
      .webp({ quality: 82, effort: 4 })
      .toBuffer();

    let relPath: string;
    let imgKey: string;

    if (targetPath) {
      // Fixed-target upload (PhotoUploader pattern).
      // targetPath looks like "/images/about_photo.png" → save as .webp
      const cleaned = targetPath
        .replace(/^\/+/, "")
        .replace(/\.\./g, "")
        // Replace extension with .webp
        .replace(/\.(png|jpg|jpeg|webp)$/i, ".webp");
      relPath = cleaned;
      imgKey = `/${cleaned}`;
    } else {
      // Auto-keyed upload (menu/promo/gallery pattern).
      // Save as .webp, return slug (no extension).
      const base = slugify(dishName || `upload_${Date.now()}`);
      let candidate = base;
      let suffix = 0;
      while (fs.existsSync(path.join(UPLOAD_DIR, "images", "menu", `${candidate}.webp`))) {
        suffix += 1;
        candidate = `${base}_${suffix}`;
      }
      relPath = `images/menu/${candidate}.webp`;
      imgKey = candidate;
    }

    const absPath = path.join(UPLOAD_DIR, relPath);
    const dir = path.dirname(absPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(absPath, webpBuffer);

    return NextResponse.json({
      success: true,
      imgKey,
      path: relPath,
      size: webpBuffer.byteLength,
      format: "webp",
    });
  } catch (e) {
    console.error("[upload] Error:", e);
    return NextResponse.json(
      { error: (e as Error).message || "Upload failed" },
      { status: 500 }
    );
  }
}
