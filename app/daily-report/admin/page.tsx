import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { DailyReportAdminPanel } from "@/components/DailyReportAdminPanel";

export const metadata: Metadata = {
  title: "Admin Daily Report — livin' merchant",
  description: "Halaman admin untuk lihat bukti dan export Excel daily report.",
  robots: { index: false, follow: false },
};

export default function DailyReportAdminPage() {
  return (
    <div className="relative min-h-full overflow-hidden bg-[#e8eef5]">
      <header className="border-b border-[#d7e3f0] bg-gradient-to-r from-[#007dff] to-[#003d79]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5 sm:px-8">
          <Link
            href="/"
            className="inline-flex items-center rounded-full bg-white px-3 py-2 shadow-[0_6px_20px_rgba(0,0,0,0.12)]"
          >
            <Image
              src="/livin-logo-clean.png"
              alt="livin' by mandiri"
              width={160}
              height={56}
              className="h-8 w-auto object-contain sm:h-9"
              priority
            />
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/daily-report"
              className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold text-white ring-1 ring-white/30 backdrop-blur-sm hover:bg-white/25"
            >
              Daily Report
            </Link>
            <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold tracking-wide text-white backdrop-blur-sm">
              Admin
            </span>
          </div>
        </div>
        <div className="mx-auto max-w-5xl px-5 pb-8 text-white sm:px-8">
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight sm:text-4xl">
            Data Daily Report
          </h1>
          <p className="mt-2 max-w-lg text-sm text-white/85">
            Download data Daily Report di sini.
          </p>
        </div>
      </header>

      <main className="relative py-8 pb-16">
        <DailyReportAdminPanel />
      </main>
    </div>
  );
}
