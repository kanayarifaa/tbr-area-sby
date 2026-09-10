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
        // Browsers still request /favicon.ico by default — keep bytes fresh.
        source: "/favicon.ico",
        headers: [
          {
            key: "Cache-Control",
            value: "no-store, must-revalidate",
          },
        ],
      },
      { source: "/tf-tools-icon-v6.png", headers: [...versioned] },
      { source: "/tf-tools-icon-v6-32.png", headers: [...versioned] },
      { source: "/tf-tools-icon-v6.ico", headers: [...versioned] },
      { source: "/tf-tools-icon-v6-180.png", headers: [...versioned] },
      { source: "/tf-tools-icon-v6-192.png", headers: [...versioned] },
      { source: "/tf-tools-icon-v6-512.png", headers: [...versioned] },
    ];
  },
};

export default nextConfig;
