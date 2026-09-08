import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { PlatformBreadcrumb } from "@/components/PlatformBreadcrumb";

export const metadata: Metadata = {
  title: "Activity Tools — Branch Activity Hub",
  description:
    "Pilih fitur reporting dan monitoring aktivitas cabang.",
};

export default function ActivityToolsPage() {
  return (
    <div className="relative min-h-full overflow-hidden bg-[#e8eef5]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,#cfe8ff_0%,#e8eef5_55%,#f4f7fb_100%)]"
      />

      <div className="relative mx-auto max-w-3xl px-5 pb-14 pt-6 sm:px-8">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center rounded-full bg-white px-3 py-2 shadow-[0_6px_20px_rgba(0,0,0,0.08)] ring-1 ring-[#e4e9ef]"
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
          <Link
            href="/activity"
            className="text-xs font-semibold tracking-wide text-[#007dff] uppercase"
          >
            ← Activity Hub
          </Link>
        </div>

        <PlatformBreadcrumb
          items={[
            { label: "Transaction & Funding Tools", href: "/", shortLabel: "Tools" },
            { label: "Branch Activity Hub", href: "/activity", shortLabel: "Activity" },
            { label: "Activity Tools", shortLabel: "Tools" },
          ]}
        />

        <header className="mt-8 max-w-xl">
          <p className="text-[11px] font-semibold tracking-[0.2em] text-[#4eb0e5] uppercase">
            Area Surabaya Pemuda
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-[#003d79] sm:text-4xl">
            Activity Tools
          </h1>
          <p className="mt-2 text-sm text-[#5f6f7f]">
            Pilih fitur yang ingin digunakan.
          </p>
        </header>

        <section className="mt-8">
          <Link
            href="/daily-report"
            className="group relative flex flex-col overflow-hidden rounded-[28px] bg-[#003d79] p-6 text-white shadow-[0_16px_44px_rgba(0,61,121,0.28)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_22px_52px_rgba(0,61,121,0.34)] sm:p-8"
          >
            <div
              aria-hidden
              className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[#007dff] opacity-40 blur-3xl transition duration-500 group-hover:scale-110"
            />
            <div className="relative">
              <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight sm:text-3xl">
                Branch Reporting
              </h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-white/85 sm:text-base">
                Satu form untuk seluruh laporan aktivitas cabang.
              </p>
              <span className="mt-7 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#003d79] transition group-hover:bg-[#eef7ff]">
                Start Reporting
                <span aria-hidden className="text-base leading-none">
                  →
                </span>
              </span>
            </div>
          </Link>
        </section>

        <section className="mt-6 rounded-[28px] bg-white p-6 shadow-[0_10px_40px_rgba(0,61,121,0.08)] sm:p-7">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold text-[#1c2b3a]">
              Merchant Tools
            </h2>
            <span className="rounded-full bg-[#eef7ff] px-2.5 py-1 text-[10px] font-semibold tracking-wide text-[#007dff] uppercase">
              Enhanced
            </span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[#5f6f7f]">
            Fitur tambahan untuk monitoring aktivitas Merchant.
          </p>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <Link
              href="/posisi-cabang"
              className="group flex flex-col rounded-2xl bg-[#f7fafc] px-4 py-4 ring-1 ring-[#e4e9ef] transition hover:bg-[#eef7ff] hover:ring-[#cfe3f8]"
            >
              <span className="text-sm font-semibold text-[#003d79]">
                Branch Position
              </span>
              <span className="mt-1.5 flex-1 text-xs leading-relaxed text-[#7a8a99]">
                Pantau posisi cabang dari aktivitas Merchant.
              </span>
              <span className="mt-3 text-xs font-semibold text-[#007dff] transition group-hover:translate-x-0.5">
                Open →
              </span>
            </Link>
            <Link
              href="/dokumentasi"
              className="group flex flex-col rounded-2xl bg-[#f7fafc] px-4 py-4 ring-1 ring-[#e4e9ef] transition hover:bg-[#eef7ff] hover:ring-[#cfe3f8]"
            >
              <span className="text-sm font-semibold text-[#003d79]">
                Documentation
              </span>
              <span className="mt-1.5 flex-1 text-xs leading-relaxed text-[#7a8a99]">
                Lihat dokumentasi aktivitas Merchant yang telah dilaporkan.
              </span>
              <span className="mt-3 text-xs font-semibold text-[#007dff] transition group-hover:translate-x-0.5">
                Open →
              </span>
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
