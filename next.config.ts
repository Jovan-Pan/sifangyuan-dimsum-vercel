import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Vercel handles the build output automatically — `standalone` is only
  // needed for self-hosted Docker / Fly.io / Render deployments.
  // We keep it OFF for Vercel; users who want to self-host can re-enable.
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  images: {
    unoptimized: true,
  },
  allowedDevOrigins: [
    "127.0.0.1",
  ],
};

export default nextConfig;
