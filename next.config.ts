import type { NextConfig } from "next";

const iconCacheHeaders = [
  {
    key: "Cache-Control",
    value: "public, max-age=86400, must-revalidate",
  },
] as const;

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/favicon.ico",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=0, must-revalidate",
          },
        ],
      },
      {
        source: "/tf-tools-favicon-v3.ico",
        headers: [...iconCacheHeaders],
      },
      {
        source: "/tf-tools-icon-v3.png",
        headers: [...iconCacheHeaders],
      },
      {
        source: "/tf-tools-icon-v3-192.png",
        headers: [...iconCacheHeaders],
      },
      {
        source: "/tf-tools-icon-v3-512.png",
        headers: [...iconCacheHeaders],
      },
      {
        source: "/apple-touch-icon-v3.png",
        headers: [...iconCacheHeaders],
      },
    ];
  },
};

export default nextConfig;
