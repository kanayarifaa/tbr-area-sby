import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { InternalPasswordGate } from "@/components/InternalPasswordGate";
import { QrisRenamer } from "@/components/QrisRenamer";

export const metadata: Metadata = {
  title: "QRIS Merchant Rename Tool — livin' merchant",
  description:
    "Upload poster QRIS yang lama, ubah sesuai kebutuhan, lalu unduh file yang sudah diperbarui.",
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
        <linearGradient id="heroBg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#5BA3FF" />
          <stop offset="45%" stopColor="#1A6FE0" />
          <stop offset="100%" stopColor="#003D79" />
        </linearGradient>
        <linearGradient id="splashA" x1="20%" y1="10%" x2="80%" y2="90%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.55" />
          <stop offset="55%" stopColor="#9fd0ff" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.05" />
        </linearGradient>
        <linearGradient id="splashB" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#d8ecff" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#4eb0e5" stopOpacity="0.12" />
        </linearGradient>
      </defs>
      <rect width="1200" height="700" fill="url(#heroBg)" />
      <path
        d="M720,-40 C880,20 980,140 940,250 C900,360 760,390 700,470 C640,550 680,650 820,720 L1240,720 L1240,-40 Z"
        fill="url(#splashA)"
      />
      <path
        d="M640,80 C760,40 900,90 930,180 C960,270 860,320 820,400 C780,480 820,560 940,620 C1020,660 1100,640 1200,600 L1200,80 Z"
        fill="url(#splashB)"
      />
      <ellipse cx="980" cy="220" rx="120" ry="70" fill="#ffffff" opacity="0.12" />
      <ellipse cx="860" cy="420" rx="90" ry="50" fill="#ffffff" opacity="0.1" />
    </svg>
  );
}

export default function QrisChangePage() {
  return (
    <div className="relative min-h-full overflow-hidden bg-[#e8eef5]">
      <section className="relative isolate min-h-[42vh] overflow-hidden sm:min-h-[46vh]">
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
          <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold tracking-wide text-white backdrop-blur-sm">
            QRIS Change
          </span>
        </div>

        <div className="relative mx-auto max-w-5xl px-5 pb-16 pt-8 text-white sm:px-8 sm:pb-20 sm:pt-10">
          <p className="font-[family-name:var(--font-display)] text-sm font-semibold tracking-[0.18em] text-white/85">
            Livin&apos; Merchant by Mandiri
          </p>
          <h1 className="mt-3 max-w-xl font-[family-name:var(--font-display)] text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl">
            QRIS Merchant Rename Tool
          </h1>
          <p className="mt-4 max-w-md text-base leading-relaxed text-white/85">
            Upload foto QRIS atau tempel payload, ubah nama merchant, lalu unduh
            poster yang sudah diperbarui.
          </p>
        </div>
      </section>

      <main className="relative -mt-10 pb-4 sm:-mt-12">
        <InternalPasswordGate title="QRIS Merchant Rename Tool">
          <QrisRenamer />
        </InternalPasswordGate>
      </main>
    </div>
  );
}
