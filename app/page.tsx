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
        </div>

        <div className="relative mx-auto flex max-w-5xl flex-col items-start px-5 pb-24 pt-16 text-white sm:px-8 sm:pb-28 sm:pt-24">
          <p className="font-[family-name:var(--font-display)] text-sm font-semibold tracking-[0.18em] text-white/85">
            Livin&apos; Merchant by Mandiri
          </p>
          <h1 className="mt-4 max-w-2xl font-[family-name:var(--font-display)] text-4xl font-semibold leading-[1.08] tracking-tight sm:text-6xl">
            Tools untuk merchant Livin
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-white/85 sm:text-lg">
            Pilih tool yang kamu butuhkan untuk kelola QRIS merchant dengan
            lebih cepat.
          </p>
          <Link
            href="/qris-change"
            className="mt-8 inline-flex rounded-full bg-white px-8 py-3.5 text-sm font-semibold text-[#007dff] shadow-[0_10px_28px_rgba(0,0,0,0.18)] transition hover:bg-[#f3f8ff]"
          >
            Buka QRIS Change
          </Link>
        </div>
      </section>

      <section className="relative mx-auto -mt-14 max-w-5xl px-5 pb-16 sm:-mt-16 sm:px-8">
        <Link
          href="/qris-change"
          className="block rounded-[24px] bg-white p-6 shadow-[0_10px_40px_rgba(0,61,121,0.08)] transition hover:-translate-y-0.5 hover:shadow-[0_16px_44px_rgba(0,61,121,0.12)] sm:p-8"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-wide text-[#4eb0e5] uppercase">
                Tool tersedia
              </p>
              <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-semibold text-[#1c2b3a]">
                QRIS Merchant Rename Tool
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#7a8a99]">
                Upload poster QRIS yang lama, ubah sesuai kebutuhan, lalu unduh
                file yang sudah diperbarui.
              </p>
            </div>
            <span className="mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#d7ebfb] text-lg font-bold text-[#007dff]">
              →
            </span>
          </div>
        </Link>
      </section>
    </div>
  );
}
