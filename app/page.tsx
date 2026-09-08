import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Area Surabaya Pemuda — Transaction & Funding",
  description:
    "Portal Area Surabaya Pemuda untuk Daily Report Activity cabang.",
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
      <circle cx="180" cy="120" r="80" fill="#ffb81c" opacity="0.08" />
      <circle cx="320" cy="520" r="60" fill="#ffffff" opacity="0.06" />
    </svg>
  );
}

export default function Home() {
  return (
    <div className="relative min-h-full overflow-hidden bg-[#e8eef5]">
      <section className="relative isolate min-h-[58vh] overflow-hidden sm:min-h-[62vh]">
        <LivinSplash />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.14)_1px,transparent_0)] [background-size:28px_28px] opacity-40"
        />
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-b from-transparent to-[#e8eef5]" />

        <div className="relative mx-auto flex max-w-5xl items-center justify-between px-5 py-5 sm:px-8">
          <div className="inline-flex items-center rounded-full bg-white px-3 py-2 shadow-[0_6px_20px_rgba(0,0,0,0.12)]">
            <Image
              src="/livin-logo-clean.png"
              alt="livin' by mandiri"
              width={160}
              height={56}
              className="h-8 w-auto object-contain sm:h-9"
              priority
            />
          </div>
          <details className="relative">
            <summary className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-full bg-white/15 text-2xl leading-none text-white ring-1 ring-white/30 backdrop-blur-sm transition hover:bg-white/25 [&::-webkit-details-marker]:hidden">
              <span aria-hidden="true">⋯</span>
              <span className="sr-only">Open menu</span>
            </summary>
            <div className="absolute right-0 z-10 mt-2 min-w-44 overflow-hidden rounded-2xl bg-white p-1.5 text-sm shadow-[0_12px_30px_rgba(0,0,0,0.2)] ring-1 ring-[#d9e2f3]">
              <Link
                href="/daily-activity"
                className="block rounded-xl px-4 py-3 font-semibold text-[#003d79] transition hover:bg-[#eef7ff]"
              >
                Daily Report Activity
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

        <div className="relative mx-auto max-w-5xl px-5 pb-20 pt-8 text-white sm:px-8 sm:pb-24 sm:pt-12">
          <p className="font-[family-name:var(--font-display)] text-sm font-semibold tracking-[0.18em] text-white/85 uppercase">
            Area Surabaya Pemuda
          </p>
          <h1 className="mt-4 max-w-2xl font-[family-name:var(--font-display)] text-4xl font-semibold leading-[1.06] tracking-tight sm:text-5xl">
            Transaction &amp;{" "}
            <span className="bg-gradient-to-r from-[#ffb81c] to-[#ffe08a] bg-clip-text text-transparent">
              Funding
            </span>
          </h1>
          <p className="mt-4 max-w-md text-base leading-relaxed text-white/85">
            Platform terpadu untuk pelaporan aktivitas harian, pemantauan posisi
            cabang, dan dokumentasi kegiatan Area Surabaya Pemuda.
          </p>
        </div>
      </section>

      <section className="relative mx-auto -mt-14 max-w-5xl px-5 pb-10 sm:-mt-16 sm:px-8">
        <Link
          href="/daily-activity"
          className="group relative block overflow-hidden rounded-[24px] bg-white p-6 shadow-[0_10px_40px_rgba(0,61,121,0.08)] transition hover:-translate-y-0.5 hover:shadow-[0_16px_44px_rgba(0,61,121,0.12)] sm:p-8"
        >
          <div
            aria-hidden
            className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#d7ebfb] opacity-60 blur-3xl transition duration-500 group-hover:scale-110"
          />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold tracking-wide text-[#4eb0e5] uppercase">
                Area Surabaya Pemuda
              </p>
              <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-semibold text-[#1c2b3a] sm:text-3xl">
                Daily Report Activity
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#7a8a99]">
                Akses pelaporan, posisi cabang, dan dokumentasi aktivitas harian.
              </p>
            </div>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#d7ebfb] text-lg font-bold text-[#007dff] transition group-hover:bg-[#007dff] group-hover:text-white">
              →
            </span>
          </div>
        </Link>
      </section>
    </div>
  );
}
