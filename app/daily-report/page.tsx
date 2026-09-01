import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { DailyReportForm } from "@/components/DailyReportForm";

export const metadata: Metadata = {
  title: "Report Daily Activity — livin' merchant",
  description:
    "Report activity harian terkait akuisisi/kunjungan all product Dana.",
};

function LivinSplash() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 1200 700"
      className="absolute inset-0 h-full w-full"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id="dailyHeroBg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#5BA3FF" />
          <stop offset="45%" stopColor="#1A6FE0" />
          <stop offset="100%" stopColor="#003D79" />
        </linearGradient>
        <linearGradient id="dailySplashA" x1="20%" y1="10%" x2="80%" y2="90%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.55" />
          <stop offset="55%" stopColor="#9fd0ff" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.05" />
        </linearGradient>
        <linearGradient id="dailySplashB" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#d8ecff" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#4eb0e5" stopOpacity="0.12" />
        </linearGradient>
      </defs>
      <rect width="1200" height="700" fill="url(#dailyHeroBg)" />
      <path
        d="M720,-40 C880,20 980,140 940,250 C900,360 760,390 700,470 C640,550 680,650 820,720 L1240,720 L1240,-40 Z"
        fill="url(#dailySplashA)"
      />
      <path
        d="M640,80 C760,40 900,90 930,180 C960,270 860,320 820,400 C780,480 820,560 940,620 C1020,660 1100,640 1200,600 L1200,80 Z"
        fill="url(#dailySplashB)"
      />
      <ellipse cx="980" cy="220" rx="120" ry="70" fill="#ffffff" opacity="0.12" />
      <ellipse cx="860" cy="420" rx="90" ry="50" fill="#ffffff" opacity="0.1" />
    </svg>
  );
}

export default function DailyReportPage() {
  return (
    <div className="relative min-h-full overflow-hidden bg-[#e8eef5]">
      <section className="relative isolate min-h-[36vh] overflow-hidden sm:min-h-[40vh]">
        <LivinSplash />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-[#e8eef5]" />

        <div className="relative mx-auto flex max-w-5xl items-center justify-between px-5 py-5 sm:px-8">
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
            <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold tracking-wide text-white backdrop-blur-sm">
              Daily Report
            </span>
            <Link
              href="/daily-report/admin"
              className="rounded-full bg-[#ffb81c]/90 px-3 py-1.5 text-xs font-semibold text-[#1c2b3a] ring-1 ring-white/30 backdrop-blur-sm hover:bg-[#ffb81c]"
            >
              Admin
            </Link>
          </div>
        </div>

        <div className="relative mx-auto max-w-5xl px-5 pb-14 pt-6 text-white sm:px-8 sm:pb-16">
          <p className="font-[family-name:var(--font-display)] text-sm font-semibold tracking-[0.18em] text-white/85">
            Livin&apos; Merchant by Mandiri
          </p>
          <h1 className="mt-3 max-w-xl font-[family-name:var(--font-display)] text-3xl font-semibold leading-[1.08] tracking-tight sm:text-4xl">
            Report Daily Activity
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-white/85 sm:text-base">
            Isi laporan kunjungan harian, lalu lanjut ke halaman berikutnya.
          </p>
        </div>
      </section>

      <main className="relative -mt-8 pb-16 sm:-mt-10">
        <DailyReportForm />
      </main>
    </div>
  );
}
