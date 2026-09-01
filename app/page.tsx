import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "livin' merchant — by mandiri",
  description:
    "Portal tools Livin Merchant by Mandiri. Mulai dari QRIS Merchant Rename Tool.",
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
        <linearGradient id="homeHeroBg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#5BA3FF" />
          <stop offset="45%" stopColor="#1A6FE0" />
          <stop offset="100%" stopColor="#003D79" />
        </linearGradient>
        <linearGradient id="homeSplashA" x1="20%" y1="10%" x2="80%" y2="90%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.55" />
          <stop offset="55%" stopColor="#9fd0ff" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.05" />
        </linearGradient>
        <linearGradient id="homeSplashB" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#d8ecff" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#4eb0e5" stopOpacity="0.12" />
        </linearGradient>
      </defs>
      <rect width="1200" height="700" fill="url(#homeHeroBg)" />
      <path
        d="M720,-40 C880,20 980,140 940,250 C900,360 760,390 700,470 C640,550 680,650 820,720 L1240,720 L1240,-40 Z"
        fill="url(#homeSplashA)"
      />
      <path
        d="M640,80 C760,40 900,90 930,180 C960,270 860,320 820,400 C780,480 820,560 940,620 C1020,660 1100,640 1200,600 L1200,80 Z"
        fill="url(#homeSplashB)"
      />
      <ellipse cx="980" cy="220" rx="120" ry="70" fill="#ffffff" opacity="0.12" />
      <ellipse cx="860" cy="420" rx="90" ry="50" fill="#ffffff" opacity="0.1" />
    </svg>
  );
}

export default function Home() {
  return (
    <div className="relative min-h-full overflow-hidden bg-[#e8eef5]">
      <section className="relative isolate min-h-[70vh] overflow-hidden sm:min-h-[78vh]">
        <LivinSplash />
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-b from-transparent to-[#e8eef5]" />

        <div className="relative mx-auto flex max-w-5xl items-center justify-between px-5 py-5 sm:px-8">
          <div className="order-2 inline-flex items-center rounded-full bg-white px-3 py-2 shadow-[0_6px_20px_rgba(0,0,0,0.12)]">
            <Image
              src="/livin-logo-clean.png"
              alt="livin' by mandiri"
              width={160}
              height={56}
              className="h-8 w-auto object-contain sm:h-9"
              priority
            />
          </div>
          <details className="relative order-1">
            <summary className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-full bg-white/15 text-2xl leading-none text-white ring-1 ring-white/30 backdrop-blur-sm transition hover:bg-white/25 [&::-webkit-details-marker]:hidden">
              <span aria-hidden="true">⋯</span>
              <span className="sr-only">Buka menu</span>
            </summary>
            <div className="absolute left-0 z-10 mt-2 min-w-44 overflow-hidden rounded-2xl bg-white p-1.5 text-sm shadow-[0_12px_30px_rgba(0,0,0,0.2)] ring-1 ring-[#d9e2f3]">
              <Link
                href="/daily-report"
                className="block rounded-xl px-4 py-3 font-semibold text-[#003d79] transition hover:bg-[#eef7ff]"
              >
                Daily Report
              </Link>
              <Link
                href="/admin"
                className="block rounded-xl px-4 py-3 font-semibold text-[#003d79] transition hover:bg-[#fff8e8]"
              >
                Admin
              </Link>
            </div>
          </details>
        </div>

        <div className="relative mx-auto flex max-w-5xl flex-col items-start px-5 pb-24 pt-16 text-white sm:px-8 sm:pb-28 sm:pt-24">
          <p className="font-[family-name:var(--font-display)] text-sm font-semibold tracking-[0.18em] text-white/85">
            Area Surabaya Pemuda
          </p>
          <h1 className="mt-4 max-w-2xl font-[family-name:var(--font-display)] text-4xl font-semibold leading-[1.08] tracking-tight sm:text-6xl">
            Transaction &amp; Funding Tools
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-white/85 sm:text-lg">
            A centralized workspace for daily transaction and funding
            activities.
          </p>
        </div>
      </section>

      <section className="relative mx-auto -mt-14 max-w-5xl px-5 pb-8 sm:-mt-16 sm:px-8">
        <Link
          href="/daily-report"
          className="group relative block overflow-hidden rounded-[24px] bg-white p-6 shadow-[0_10px_40px_rgba(0,61,121,0.08)] transition hover:-translate-y-0.5 hover:shadow-[0_16px_44px_rgba(0,61,121,0.12)] sm:p-8"
        >
          <div
            aria-hidden="true"
            className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#d7ebfb] opacity-60 blur-3xl transition duration-500 group-hover:scale-110"
          />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold tracking-wide text-[#4eb0e5] uppercase">
                Untuk PIC
              </p>
              <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-semibold text-[#1c2b3a]">
                Report Daily Activity
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#7a8a99]">
                Isi laporan kunjungan harian cabang di sini.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <span className="rounded-full bg-[#eef7ff] px-3 py-1.5 text-[11px] font-semibold text-[#007dff]">
                  Branch reporting
                </span>
                <span className="rounded-full bg-[#eef7ff] px-3 py-1.5 text-[11px] font-semibold text-[#007dff]">
                  Field activity
                </span>
                <span className="rounded-full bg-[#eef7ff] px-3 py-1.5 text-[11px] font-semibold text-[#007dff]">
                  Documentation
                </span>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <div
                aria-hidden="true"
                className="hidden w-32 rounded-2xl bg-gradient-to-br from-[#007dff] to-[#003d79] p-4 text-white shadow-[0_10px_24px_rgba(0,61,121,0.2)] sm:block"
              >
                <p className="text-[9px] font-semibold tracking-[0.16em] text-white/65 uppercase">
                  Workspace
                </p>
                <p className="mt-3 text-3xl font-semibold leading-none">01</p>
                <p className="mt-1 text-[10px] text-white/75">
                  branch activity
                </p>
                <div className="mt-4 flex items-end gap-1">
                  <span className="h-2 w-2 rounded-full bg-[#ffb81c]" />
                  <span className="h-3 w-2 rounded-full bg-[#ffb81c]/80" />
                  <span className="h-5 w-2 rounded-full bg-[#ffb81c]/60" />
                  <span className="h-4 w-2 rounded-full bg-white/70" />
                </div>
              </div>
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#d7ebfb] text-lg font-bold text-[#007dff] transition group-hover:bg-[#007dff] group-hover:text-white">
                →
              </span>
            </div>
          </div>
        </Link>
      </section>

    </div>
  );
}
