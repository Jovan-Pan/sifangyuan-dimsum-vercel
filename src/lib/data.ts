import fs from "fs";
import path from "path";

/**
 * ┌───────────────────────────────────────────────────────────────────┐
 * │  VERCEL-SERVERLESS DATA LAYER                                     │
 * │  ─────────────────────────────────────────────────────────────    │
 * │  Vercel serverless functions have NO persistent filesystem.        │
 * │  To keep the app functional on Vercel free tier, we use a hybrid: │
 * │                                                                   │
 * │   1. JSON data  →  global in-memory cache (Map)                   │
 * │      - Seeded from `src/data/*.json` at first read                │
 * │      - Survives across requests within the SAME warm instance     │
 * │      - Resets on cold start (~5-15 min idle)                      │
 * │                                                                   │
 * │   2. Image uploads  →  `/tmp/sfy-uploads/`                        │
 * │      - Vercel grants ~512MB writable /tmp per serverless instance │
 * │      - Also resets on cold start                                  │
 * │                                                                   │
 * │  For PRODUCTION persistence on Vercel, upgrade to:                │
 * │   - Vercel KV  (@vercel/kv)  for JSON data                       │
 * │   - Vercel Blob (@vercel/blob) for image uploads                 │
 * │  Both have free tiers (256MB / 1GB).                             │
 * │                                                                   │
 * │  On non-Vercel hosts (Fly.io, Render, Docker, HF Spaces), set    │
 * │  DATA_DIR and UPLOAD_DIR env vars to use filesystem persistence  │
 * │  instead — this file auto-detects that case.                      │
 * └───────────────────────────────────────────────────────────────────┘
 */

export type DataType =
  | "menu"
  | "branches"
  | "settings"
  | "translations"
  | "gallery"
  | "reviews"
  | "promos"
  | "promoPopups";

// ── 1. Resolve seed data directory (shipped with the repo) ───────────
const SEED_DIR = path.join(process.cwd(), "src", "data");

// ── 2. Resolve writable data directory for runtime JSON persistence ──
//    Priority: DATA_DIR env var → /tmp/sfy-data (Vercel-safe fallback)
const RUNTIME_DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : "/tmp/sfy-data";

// ── 3. Resolve writable upload directory for image uploads ───────────
//    Priority: UPLOAD_DIR env var → /tmp/sfy-uploads (Vercel-safe fallback)
export const UPLOAD_DIR = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : "/tmp/sfy-uploads";

// ── 4. Global in-memory cache (survives across requests in same instance) ──
//    We use globalThis so Next.js HMR / multiple module loads share the cache.
declare global {
  var __SFY_DATA_CACHE__: Map<DataType, unknown> | undefined;
  var __SFY_RUNTIME_INITIALIZED__: boolean | undefined;
}

const cache: Map<DataType, unknown> =
  globalThis.__SFY_DATA_CACHE__ ?? new Map<DataType, unknown>();
globalThis.__SFY_DATA_CACHE__ = cache;

// ── 5. Initialize runtime data dir on first import ───────────────────
//    If DATA_DIR env var is set (Fly.io/Render/Docker), we use filesystem
//    persistence there. Otherwise, we use the in-memory cache only.
function ensureRuntimeDirs() {
  if (globalThis.__SFY_RUNTIME_INITIALIZED__) return;
  globalThis.__SFY_RUNTIME_INITIALIZED__ = true;

  const useFs = !!process.env.DATA_DIR;
  if (useFs) {
    try {
      if (!fs.existsSync(RUNTIME_DATA_DIR)) {
        fs.mkdirSync(RUNTIME_DATA_DIR, { recursive: true });
      }
      // Seed from src/data if runtime dir is empty
      const existing = fs.existsSync(RUNTIME_DATA_DIR)
        ? fs.readdirSync(RUNTIME_DATA_DIR).filter((f) => f.endsWith(".json"))
        : [];
      if (existing.length === 0 && fs.existsSync(SEED_DIR)) {
        for (const file of fs.readdirSync(SEED_DIR).filter((f) =>
          f.endsWith(".json")
        )) {
          fs.copyFileSync(path.join(SEED_DIR, file), path.join(RUNTIME_DATA_DIR, file));
        }
        console.log(`[data] Seeded ${RUNTIME_DATA_DIR} from ${SEED_DIR}`);
      }
    } catch (e) {
      console.warn(`[data] Failed to initialize runtime data dir:`, e);
    }
  }

  try {
    if (!fs.existsSync(UPLOAD_DIR)) {
      fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    }
  } catch (e) {
    console.warn(`[data] Failed to create UPLOAD_DIR ${UPLOAD_DIR}:`, e);
  }
}
ensureRuntimeDirs();

if (process.env.NODE_ENV === "production") {
  console.log(
    `[data] Mode: ${process.env.DATA_DIR ? "filesystem" : "in-memory"} | ` +
      `DATA_DIR=${RUNTIME_DATA_DIR} | UPLOAD_DIR=${UPLOAD_DIR}`
  );
}

// ── 6. Read / write API ──────────────────────────────────────────────
function getSeedPath(type: DataType): string {
  return path.join(SEED_DIR, `${type}.json`);
}

function getRuntimePath(type: DataType): string {
  return path.join(RUNTIME_DATA_DIR, `${type}.json`);
}

/**
 * Read data for a given type.
 * - If DATA_DIR env var is set → read from filesystem (persistent across redeploys)
 * - Otherwise → read from in-memory cache (seeded from src/data/*.json)
 */
export function readData<T = unknown>(type: DataType): T {
  // Filesystem mode (Fly.io / Render / Docker / HF Spaces)
  if (process.env.DATA_DIR) {
    const runtimePath = getRuntimePath(type);
    try {
      const raw = fs.readFileSync(runtimePath, "utf-8");
      return JSON.parse(raw) as T;
    } catch {
      // Fallback to seed file if runtime file doesn't exist yet
      try {
        const raw = fs.readFileSync(getSeedPath(type), "utf-8");
        return JSON.parse(raw) as T;
      } catch {
        throw new Error(`Failed to read ${type}.json`);
      }
    }
  }

  // In-memory mode (Vercel serverless default)
  if (!cache.has(type)) {
    try {
      const raw = fs.readFileSync(getSeedPath(type), "utf-8");
      cache.set(type, JSON.parse(raw));
    } catch (e) {
      throw new Error(`Failed to seed ${type}.json: ${(e as Error).message}`);
    }
  }
  return cache.get(type) as T;
}

/**
 * Write data for a given type.
 * - If DATA_DIR env var is set → write to filesystem
 * - Otherwise → write to in-memory cache (resets on cold start)
 */
export function writeData<T = unknown>(type: DataType, data: T): void {
  // Filesystem mode
  if (process.env.DATA_DIR) {
    const filePath = getRuntimePath(type);
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
    return;
  }

  // In-memory mode
  cache.set(type, data);
}
