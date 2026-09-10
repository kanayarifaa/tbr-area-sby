import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Transaction & Funding Tools — Area Surabaya Pemuda",
    short_name: "T&F Tools",
    description:
      "Tools untuk mendukung aktivitas Transaction & Funding cabang.",
    start_url: "/",
    display: "standalone",
    background_color: "#e8eef5",
    theme_color: "#003d79",
    icons: [
      {
        src: "/tf-tools-icon-v6-32.png",
        sizes: "32x32",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/tf-tools-icon-v6-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/tf-tools-icon-v6-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/tf-tools-icon-v6-180.png",
        sizes: "180x180",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
