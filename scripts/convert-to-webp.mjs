#!/usr/bin/env node
/**
 * Batch convert all PNG/JPG images in public/ to WebP format.
 *
 * - Skips files that are already .webp
 * - Keeps originals (does NOT delete the source PNG/JPG) so existing
 *   <img src="...png"> tags still work as fallback
 * - Outputs .webp files alongside the originals
 * - Uses sharp (already in devDependencies) — fast native processing
 *
 * Usage:
 *   node scripts/convert-to-webp.mjs
 *
 * After running:
 *   - All images in public/images/, public/promo/, public/gallery/ will
 *     have .webp siblings
 *   - Update code to reference .webp where applicable, OR set up
 *     <picture> tags with <source srcSet="...webp" type="image/webp">
 *
 * Notes on quality:
 *   - WebP quality 82 is visually lossless for photos and saves 30-50% size
 *   - For thumbnails / icons, you can lower quality to 75
 */

import sharp from "sharp";
import { readdir, stat, mkdir } from "node:fs/promises";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { dirname as pathDirname } from "node:path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = pathDirname(__filename);
const ROOT = join(__dirname, "..");
const PUBLIC_DIR = join(ROOT, "public");

const QUALITY = 82;
const SCAN_DIRS = ["images", "promo", "gallery"];
const SCAN_EXTS = new Set([".png", ".jpg", ".jpeg"]);

async function* walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      yield* walk(full);
    } else if (entry.isFile()) {
      yield full;
    }
  }
}

async function convertOne(srcPath) {
  const ext = extname(srcPath).toLowerCase();
  if (!SCAN_EXTS.has(ext)) return null;

  const outPath = srcPath.replace(new RegExp(`${ext}$`, "i"), ".webp");

  // Skip if webp already exists and is newer than source
  try {
    const srcStat = await stat(srcPath);
    const outStat = await stat(outPath);
    if (outStat.mtime >= srcStat.mtime) {
      return { src: srcPath, out: outPath, skipped: true };
    }
  } catch {
    // outPath doesn't exist yet — proceed with conversion
  }

  await sharp(srcPath)
    .webp({ quality: QUALITY, effort: 4 })
    .toFile(outPath);

  const srcStat = await stat(srcPath);
  const outStat = await stat(outPath);
  const savings = ((1 - outStat.size / srcStat.size) * 100).toFixed(1);

  return {
    src: srcPath,
    out: outPath,
    srcSize: srcStat.size,
    outSize: outStat.size,
    savings: parseFloat(savings),
  };
}

async function main() {
  console.log(`WebP conversion starting (quality=${QUALITY})`);
  console.log(`Public dir: ${PUBLIC_DIR}`);
  console.log("");

  let total = 0;
  let converted = 0;
  let skipped = 0;
  let failed = 0;
  let totalSrcBytes = 0;
  let totalOutBytes = 0;

  for (const sub of SCAN_DIRS) {
    const dir = join(PUBLIC_DIR, sub);
    try {
      await stat(dir);
    } catch {
      console.log(`(skipping missing dir: ${sub}/)`);
      continue;
    }

    for await (const filePath of walk(dir)) {
      const ext = extname(filePath).toLowerCase();
      if (!SCAN_EXTS.has(ext)) continue;
      total++;

      try {
        const result = await convertOne(filePath);
        if (!result) continue;
        if (result.skipped) {
          skipped++;
          console.log(`  SKIP  ${filePath.replace(ROOT, "")} (already up-to-date)`);
        } else {
          converted++;
          totalSrcBytes += result.srcSize;
          totalOutBytes += result.outSize;
          const srcKB = (result.srcSize / 1024).toFixed(1);
          const outKB = (result.outSize / 1024).toFixed(1);
          console.log(`  OK    ${filePath.replace(ROOT, "")}  ${srcKB}KB → ${outKB}KB (-${result.savings}%)`);
        }
      } catch (err) {
        failed++;
        console.error(`  FAIL  ${filePath.replace(ROOT, "")}: ${err.message}`);
      }
    }
  }

  console.log("");
  console.log("─── Summary ───");
  console.log(`  Total scanned: ${total}`);
  console.log(`  Converted:     ${converted}`);
  console.log(`  Skipped:       ${skipped}`);
  console.log(`  Failed:        ${failed}`);
  if (converted > 0) {
    const totalSrcMB = (totalSrcBytes / 1024 / 1024).toFixed(2);
    const totalOutMB = (totalOutBytes / 1024 / 1024).toFixed(2);
    const totalSavings = ((1 - totalOutBytes / totalSrcBytes) * 100).toFixed(1);
    console.log(`  Total size:    ${totalSrcMB} MB → ${totalOutMB} MB (-${totalSavings}%)`);
  }
}

main().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});
