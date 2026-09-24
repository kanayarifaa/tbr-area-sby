import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { EcosystemVisual } from "@/components/home/EcosystemVisual";

export const metadata: Metadata = {
  title: {
    absolute: "Transaction & Funding Tools",
  },
  description:
    "Tools untuk mendukung aktivitas Transaction & Funding cabang.",
};

export default function Home() {
  return (
    <div className="relative min-h-full overflow-hidden bg-[#e8eef5]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[70vh]"
      >
        <div className="absolute -top-24 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-[#9fd0ff]/25 blur-3xl" />
        <div className="absolute top-10 -left-20 h-72 w-72 rounded-full bg-[#007dff]/10 blur-3xl" />
        <div className="absolute top-24 right-0 h-80 w-80 rounded-full bg-[#003d79]/[0.07] blur-3xl" />
        <div className="absolute top-40 left-[20%] h-40 w-40 rounded-full bg-[#ffb81c]/[0.06] blur-2xl" />
        <div
          className="absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage:
              "radial-gradient(ellipse at 70% 20%, rgba(0,125,255,0.08), transparent 50%), radial-gradient(ellipse at 15% 40%, rgba(0,61,121,0.05), transparent 45%)",
          }}
        />
        <div
          className="absolute inset-0 opacity-[0.22]"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.5'/%3E%3C/svg%3E\")",
            maskImage:
              "linear-gradient(to bottom, black 0%, black 55%, transparent 100%)",
            WebkitMaskImage:
              "linear-gradient(to bottom, black 0%, black 55%, transparent 100%)",
          }}
        />
      </div>

      <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 pt-6 sm:px-8">
        <div className="inline-flex items-center rounded-full bg-white px-3 py-2 shadow-[0_6px_20px_rgba(0,0,0,0.08)] ring-1 ring-[#e4e9ef]">
          <Image
            src="/livin-logo-clean.png"
            alt="livin' by mandiri"
            width={160}
            height={56}
            className="h-8 w-auto object-contain"
            priority
          />
        </div>
      </div>

      <section className="relative mx-auto grid max-w-6xl gap-8 px-5 pt-12 pb-8 sm:gap-10 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:pt-16">
        <div className="home-reveal">
          <p className="text-[11px] font-semibold tracking-[0.2em] text-[#4eb0e5] uppercase">
            Area Surabaya Pemuda
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-[#003d79] sm:text-5xl lg:text-[3.25rem] lg:leading-[1.05]">
            Transaction &amp;{" "}
            <span className="bg-gradient-to-r from-[#007dff] to-[#003d79] bg-clip-text text-transparent">
              Funding Tools
            </span>
          </h1>
          <p className="mt-4 max-w-md text-base leading-relaxed text-[#5f6f7f]">
            Tools untuk mendukung aktivitas Transaction &amp;
            Funding cabang.
          </p>
        </div>
        <div className="home-reveal">
          <EcosystemVisual />
        </div>
      </section>

      <section className="relative mx-auto max-w-6xl px-5 pb-16 pt-4 sm:px-8">
        <p className="text-[11px] font-semibold tracking-[0.18em] text-[#7a8a99] uppercase">
          Explore Tools
        </p>
        <p className="mt-2 text-sm text-[#5f6f7f]">
          Pilih tools yang ingin digunakan.
        </p>

        <div className="mt-6 grid max-w-4xl gap-4 sm:grid-cols-2">
          <Link
            href="/activity"
            className="group relative block overflow-hidden rounded-[28px] bg-[#003d79] p-6 text-white shadow-[0_16px_44px_rgba(0,61,121,0.28)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_22px_52px_rgba(0,61,121,0.34)] sm:p-8"
          >
            <div
              aria-hidden
              className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[#007dff] opacity-40 blur-3xl transition duration-500 group-hover:scale-110"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute bottom-0 left-8 h-24 w-24 rounded-full bg-[#ffb81c]/25 blur-2xl"
            />
            <div className="relative">
              <p className="text-[11px] font-semibold tracking-[0.18em] text-[#8ec8ff] uppercase">
                Module
              </p>
              <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
                Branch Activity Hub
              </h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-white/85">
                Reporting dan monitoring aktivitas harian cabang.
              </p>
              <span className="mt-7 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#003d79] transition group-hover:bg-[#eef7ff]">
                Explore
                <span
                  aria-hidden
                  className="transition duration-200 group-hover:translate-x-0.5"
                >
                  →
                </span>
              </span>
            </div>
          </Link>

          <Link
            href="/qris-generator"
            className="group relative block overflow-hidden rounded-[28px] bg-white p-6 text-[#003d79] shadow-[0_16px_44px_rgba(0,61,121,0.10)] ring-1 ring-[#d9e2f3] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_22px_52px_rgba(0,61,121,0.16)] sm:p-8"
          >
            <div
              aria-hidden
              className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-[#007dff]/15 blur-3xl transition duration-500 group-hover:scale-110"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -bottom-8 left-6 h-24 w-24 rounded-full bg-[#ffb81c]/20 blur-2xl"
            />
            <div className="relative">
              <p className="text-[11px] font-semibold tracking-[0.18em] text-[#4eb0e5] uppercase">
                Module
              </p>
              <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
                QRIS Generator
              </h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-[#5f6f7f]">
                Buat materi QRIS dengan template siap pakai.
              </p>
              <span className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#003d79] px-6 py-3 text-sm font-semibold text-white transition group-hover:bg-[#002f5c]">
                Explore
                <span
                  aria-hidden
                  className="transition duration-200 group-hover:translate-x-0.5"
                >
                  →
                </span>
              </span>
            </div>
          </Link>
        </div>
      </section>
    </div>
  );
}
