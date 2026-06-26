# Si Fang Yuan Dimsum 四方缘点心

Restaurant website + admin CMS for **Si Fang Yuan Dimsum** (Hong Kong-style dim sum, Batam, Indonesia).

Built with **Next.js 16 + React 19 + TypeScript + Tailwind CSS 4 + shadcn/ui**.

---

## 🚀 Deploy to Vercel (Free Tier)

This repo is configured for **one-click Vercel deployment**. The app runs in serverless mode by default.

### Option A — Deploy via Vercel Dashboard (Recommended)

1. Push this repo to GitHub / GitLab / Bitbucket
2. Go to https://vercel.com/new
3. Import the repository
4. Vercel auto-detects Next.js — keep all defaults
5. Add Environment Variables:
   | Name | Value | Required |
   |---|---|---|
   | `ADMIN_PASSWORD` | `your-strong-password` | ✅ Yes |
   | `JWT_SECRET` | `random-32-char-string` | ✅ Yes |
   | `NEXT_PUBLIC_GA4_ID` | `G-XXXXXXXXXX` | ❌ Optional |
6. Click **Deploy** — done in ~3 minutes
7. Your app is live at `https://<project-name>.vercel.app`

### Option B — Deploy via Vercel CLI

```bash
npm i -g vercel
vercel login
vercel --yes                # preview deployment
vercel --prod               # production deployment
```

Set env vars via CLI:
```bash
vercel env add ADMIN_PASSWORD production
vercel env add JWT_SECRET production
```

---

## ⚠️ Vercel Free Tier Limitations

Vercel serverless functions have **no persistent filesystem**. This app adapts to that constraint with a hybrid strategy:

| Resource | Storage | Resets on |
|---|---|---|
| Menu / settings / translations (JSON) | Global in-memory cache (seeded from `src/data/*.json`) | Cold start (~5-15 min idle) |
| Image uploads via admin panel | `/tmp/sfy-uploads/` (512MB ephemeral) | Cold start (~5-15 min idle) |
| Built-in menu/gallery images | Bundled in `/public` (deployed with the app) | Never — permanent |

### What does this mean in practice?

✅ **Homepage always works** — built-in menu images and seed data are bundled into the deployment
✅ **Admin panel works** — login, edit, save — all functional
⚠️ **Admin changes reset on cold start** — if the serverless instance goes idle (no traffic for ~5-15 min), the next request spins up a new instance with the original seed data
⚠️ **Uploaded images reset on cold start** — same as above

### How to get TRUE persistence?

Upgrade to Vercel's managed storage (free tiers available):

1. **Vercel KV** (Redis-compatible, 256MB free) — for JSON data persistence
2. **Vercel Blob** (1GB free) — for image upload persistence

Or deploy to **Fly.io / Render / Docker** (set `DATA_DIR` + `UPLOAD_DIR` env vars) — the same code auto-switches to filesystem persistence mode. See `src/lib/data.ts` for the auto-detection logic.

---

## 🛠️ Local Development

```bash
bun install
bun run dev          # http://localhost:3000
bun run lint         # ESLint check
bun run build        # Production build
bun run start        # Production server
```

### Admin Panel

Navigate to `http://localhost:3000/#sfy-panel` and login with `ADMIN_PASSWORD` env var (default: `sifangyuan2026`).

---

## 📦 Tech Stack

- **Framework**: Next.js 16 (App Router) + React 19
- **Language**: TypeScript 5
- **Styling**: Tailwind CSS 4 + shadcn/ui (Radix primitives)
- **Animations**: Framer Motion 12
- **Drag & Drop**: @dnd-kit
- **Auth**: jsonwebtoken (single-admin password)
- **Image processing**: sharp (PNG/JPG → WebP auto-conversion)
- **i18n**: 3 languages (Indonesia / English / Mandarin) — 103 translation keys

---

## 📂 Project Structure

```
src/
├── app/                 # Next.js routes
│   ├── api/             # REST endpoints (menu, branches, settings, ...)
│   │   └── sfy-panel/   # Admin-only endpoints (login, data, upload)
│   ├── images/          # Dynamic image serving (menu + uploads)
│   ├── gallery/         # Gallery page
│   ├── layout.tsx       # Root layout
│   └── page.tsx         # Homepage
├── components/          # React components
│   ├── 3d/              # 3D dim sum / parallax effects
│   ├── ui/              # shadcn/ui primitives
│   ├── AdminPanel.tsx   # Admin dashboard
│   └── ...
├── data/                # Seed JSON files (menu, branches, settings, ...)
├── hooks/               # React hooks (useAutoSave, usePromoTracking, ...)
├── i18n/                # Translation provider + 103 keys × 3 languages
└── lib/                 # Core libs
    ├── auth.ts          # JWT auth (single admin password)
    ├── data.ts          # Data layer (auto-detects Vercel vs filesystem)
    └── utils.ts         # Misc utilities
public/                  # Static assets (logo, built-in menu images, video, audio)
scripts/                 # Utility scripts (convert-to-webp.mjs)
vercel.json              # Vercel deployment config (Singapore region)
```

---

## 🌐 Self-Hosting (Fly.io / Render / Docker / VPS)

The same codebase auto-detects its environment:

- **Vercel serverless** (default): in-memory cache + `/tmp` uploads
- **Filesystem mode** (set `DATA_DIR` + `UPLOAD_DIR` env vars): real persistence

### Fly.io example

```bash
flyctl launch --no-deploy --region sin
flyctl volumes create sfy_data --region sin --size 3
flyctl secrets set ADMIN_PASSWORD="..." JWT_SECRET="..." DATA_DIR="/data/data" UPLOAD_DIR="/data/uploads"
flyctl deploy --remote-only
```

### Docker example

```bash
docker build -t sifangyuan-dimsum .
docker run -p 3000:3000 \
  -e ADMIN_PASSWORD=... \
  -e JWT_SECRET=... \
  -e DATA_DIR=/data/data \
  -e UPLOAD_DIR=/data/uploads \
  -v sfy_data:/data \
  sifangyuan-dimsum
```

---

## 📝 License

Private project for Si Fang Yuan Dimsum restaurant.
