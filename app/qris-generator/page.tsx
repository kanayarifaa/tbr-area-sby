import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { PlatformBreadcrumb } from "@/components/PlatformBreadcrumb";
import { QrisGeneratorStudio } from "@/components/QrisGeneratorStudio";

export const metadata: Metadata = {
  title: "QRIS Generator",
  description: "Buat materi QRIS dengan template siap pakai.",
};

export default function QrisGeneratorPage() {
  return (
    <div className="relative min-h-full overflow-x-clip bg-[#e8eef5]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,#cfe8ff_0%,#e8eef5_55%,#f4f7fb_100%)]"
      />

      <div className="relative mx-auto max-w-6xl px-5 pb-14 pt-6 sm:px-8">
        <div className="flex min-w-0 items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex shrink-0 items-center rounded-full bg-white px-3 py-2 shadow-[0_6px_20px_rgba(0,0,0,0.08)] ring-1 ring-[#e4e9ef]"
          >
            <Image
              src="/livin-logo-clean.png"
              alt="livin' by mandiri"
              width={160}
              height={56}
              className="h-8 w-auto object-contain"
              priority
            />
          </Link>
          <span className="hidden rounded-full bg-white/80 px-3 py-1 text-xs font-semibold tracking-wide text-[#003d79] ring-1 ring-[#e4e9ef] sm:inline-flex">
            QRIS Generator
          </span>
        </div>

        <PlatformBreadcrumb
          items={[
            {
              label: "Transaction & Funding Tools",
              href: "/",
              shortLabel: "Tools",
            },
            { label: "QRIS Generator", shortLabel: "QRIS" },
          ]}
        />

        <header className="mt-8 max-w-xl">
          <p className="text-[11px] font-semibold tracking-[0.2em] text-[#4eb0e5] uppercase">
            Area Surabaya Pemuda
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#003d79] sm:text-4xl">
            QRIS Generator
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#5f6f7f]">
            Upload gambar QRIS merchant, lalu unduh materi dengan template yang
            sudah siap pakai.
          </p>
        </header>

        <div className="mt-8">
          <QrisGeneratorStudio />
        </div>
      </div>
    </div>
  );
}
