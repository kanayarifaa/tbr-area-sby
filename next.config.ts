import type { NextConfig } from "next";

const versioned = [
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
            value: "no-store, must-revalidate",
          },
        ],
      },
      { source: "/tf-icon-v5.png", headers: [...versioned] },
      { source: "/tf-icon-v5.ico", headers: [...versioned] },
      { source: "/tf-icon-v5-180.png", headers: [...versioned] },
      { source: "/tf-icon-v5-192.png", headers: [...versioned] },
      { source: "/tf-icon-v5-512.png", headers: [...versioned] },
    ];
  },
};

export default nextConfig;
