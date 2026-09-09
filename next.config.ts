import type { NextConfig } from "next";

const iconNoStore = [
  {
    key: "Cache-Control",
    value: "public, max-age=0, must-revalidate",
  },
] as const;

const iconVersioned = [
  {
    key: "Cache-Control",
    value: "public, max-age=86400, must-revalidate",
  },
] as const;

const nextConfig: NextConfig = {
  async headers() {
    return [
      // Browsers auto-request /favicon.ico — never let a stale Vercel ICO stick.
      {
        source: "/favicon.ico",
        headers: [...iconNoStore],
      },
      {
        source: "/site-favicon-v4.ico",
        headers: [...iconVersioned],
      },
      {
        source: "/site-icon-v4.png",
        headers: [...iconVersioned],
      },
      {
        source: "/site-icon-v4-180.png",
        headers: [...iconVersioned],
      },
      {
        source: "/site-icon-v4-192.png",
        headers: [...iconVersioned],
      },
      {
        source: "/site-icon-v4-512.png",
        headers: [...iconVersioned],
      },
    ];
  },
};

export default nextConfig;
