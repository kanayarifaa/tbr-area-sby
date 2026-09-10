import type { Metadata } from "next";
import { Caveat, Outfit, Plus_Jakarta_Sans } from "next/font/google";
import Image from "next/image";
import { AppSidebar, AppSidebarOffset } from "@/components/AppSidebar";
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
    // Canonical versioned assets — do not rely on cached /favicon.ico alone.
    icon: [
      {
        url: "/tf-tools-icon-v6-32.png",
        sizes: "32x32",
        type: "image/png",
      },
      {
        url: "/tf-tools-icon-v6.png",
        sizes: "64x64",
        type: "image/png",
      },
      {
        url: "/tf-tools-icon-v6.ico",
        sizes: "16x16 32x32 48x48",
        type: "image/x-icon",
      },
      {
        url: "/tf-tools-icon-v6-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        url: "/tf-tools-icon-v6-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
    shortcut: ["/tf-tools-icon-v6-32.png"],
    apple: [
      {
        url: "/tf-tools-icon-v6-180.png",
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
        <AppSidebar>
          <AppSidebarOffset>
            <div className="flex min-h-dvh flex-col">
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
                    <p>
                      © 2026 Bank Mandiri · Alat bantu internal Area Surabaya
                      Pemuda
                    </p>
                  </div>
                </div>
              </footer>
            </div>
          </AppSidebarOffset>
        </AppSidebar>
      </body>
    </html>
  );
}
