import type { Metadata } from "next";
import { Caveat, Outfit, Plus_Jakarta_Sans } from "next/font/google";
import Image from "next/image";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

const caveat = Caveat({
  variable: "--font-caveat",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Transaction & Funding Tools",
    template: "%s | T&F Tools",
  },
  description:
    "Portal tools Transaction & Funding Area Surabaya Pemuda.",
  applicationName: "Transaction & Funding Tools",
  appleWebApp: {
    capable: true,
    title: "T&F Tools",
    statusBarStyle: "default",
  },
  icons: {
    // Versioned public paths (cache-bust) + App Router app/icon.png / apple-icon.png
    icon: [
      {
        url: "/site-icon-v4.png",
        sizes: "32x32",
        type: "image/png",
      },
      {
        url: "/site-favicon-v4.ico",
        sizes: "16x16 32x32",
        type: "image/x-icon",
      },
      {
        url: "/site-icon-v4-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        url: "/site-icon-v4-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
    shortcut: ["/site-icon-v4.png"],
    apple: [
      {
        url: "/site-icon-v4-180.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover" as const,
  themeColor: "#003d79",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${jakarta.variable} ${outfit.variable} ${caveat.variable} h-full antialiased`}
    >
      <body className="flex min-h-dvh flex-col overflow-x-clip font-sans text-[var(--foreground)] pb-[env(safe-area-inset-bottom)]">
        <div className="flex-1">{children}</div>
        <footer className="border-t border-[#e4e9ef] bg-white">
          <div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center sm:px-8">
            <div className="flex items-center gap-2.5">
              <Image
                src="/mandiri-logo-transparent.png"
                alt="Bank Mandiri"
                width={1024}
                height={301}
                className="h-[18px] w-auto shrink-0"
              />
              <div className="text-[9px] leading-[1.25] text-[#7a8a99]">
                <p className="font-medium text-[#5f6f7f]">
                  Area Transaction &amp; Funding
                </p>
                <p>Surabaya Pemuda</p>
              </div>
            </div>
            <div className="text-[9px] leading-relaxed text-[#a0aab5] sm:text-right sm:text-[10px]">
              <p>© 2026 Bank Mandiri · Alat bantu internal Area Surabaya Pemuda</p>
              <a
                href="https://wa.me/6281927111103"
                target="_blank"
                rel="noreferrer"
                aria-label="Contact via WhatsApp"
                className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-[#10b981] px-3 py-1.5 text-[10px] font-semibold text-white transition hover:bg-[#059669]"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="h-3.5 w-3.5 fill-current"
                >
                  <path d="M20.5 3.5A11.85 11.85 0 0 0 12.08 0C5.54 0 .22 5.32.22 11.86c0 2.09.55 4.13 1.6 5.92L.12 24l6.36-1.67a11.84 11.84 0 0 0 5.6 1.42h.01c6.54 0 11.86-5.32 11.86-11.86 0-3.18-1.23-6.16-3.45-8.39Zm-8.42 18.2h-.01a9.84 9.84 0 0 1-5.02-1.38l-.36-.22-3.77.99 1.01-3.67-.24-.38a9.84 9.84 0 0 1-1.51-5.18C2.18 6.43 6.62 2 12.08 2a9.83 9.83 0 0 1 7 2.9 9.84 9.84 0 0 1 2.9 7c0 5.46-4.44 9.9-9.9 9.9Zm5.43-7.42c-.3-.15-1.77-.87-2.05-.97-.28-.1-.48-.15-.69.15-.2.3-.79.97-.97 1.17-.18.2-.36.23-.66.08-.3-.15-1.27-.47-2.42-1.5-.9-.8-1.5-1.78-1.68-2.08-.18-.3-.02-.46.13-.61.13-.13.3-.36.46-.53.15-.18.2-.3.3-.5.1-.2.05-.38-.03-.53-.08-.15-.69-1.66-.94-2.27-.25-.6-.5-.52-.69-.53h-.58c-.2 0-.53.08-.81.38-.28.3-1.06 1.04-1.06 2.54s1.09 2.95 1.24 3.15c.15.2 2.14 3.27 5.18 4.58.72.31 1.28.5 1.72.64.72.23 1.38.2 1.9.12.58-.09 1.77-.72 2.02-1.42.25-.69.25-1.29.18-1.42-.08-.13-.28-.2-.58-.35Z" />
                </svg>
                Kanaya Rifa A (ODP)
              </a>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
