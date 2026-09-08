import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Daily Report Activity — Area Surabaya Pemuda",
  description:
    "Pilih Branch Reporting, Posisi Cabang, atau Dokumentasi aktivitas harian.",
};

const ACTIONS = [
  {
    href: "/daily-report",
    number: "01",
    title: "Branch Reporting",
    description: "Isi laporan aktivitas harian kunjungan cabang.",
    accent: "from-[#007dff] to-[#003d79]",
    chip: "Untuk PIC",
  },
  {
    href: "/posisi-cabang",
    number: "02",
    title: "Posisi Cabang",
    description: "Rekap Merchant DTD + MTD, sama seperti Excel di admin.",
    accent: "from-[#2bb0c7] to-[#003d79]",
    chip: "Merchant",
  },
  {
    href: "/dokumentasi",
    number: "03",
    title: "Dokumentasi",
    description: "Lihat foto aktivitas harian per tanggal dan per cabang.",
    accent: "from-[#ffb81c] to-[#c47a00]",
    chip: "Galeri",
  },
] as const;

export default function DailyActivityPage() {
  return (
    <div className="relative min-h-full overflow-hidden bg-[#e8eef5]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,#cfe8ff_0%,#e8eef5_55%,#f4f7fb_100%)]"
      />

      <div className="relative mx-auto max-w-5xl px-5 pb-12 pt-6 sm:px-8">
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
            href="/"
            className="text-xs font-semibold tracking-wide text-[#007dff] uppercase"
          >
            ← Beranda
          </Link>
        </div>

        <header className="mt-10 max-w-2xl">
          <p className="text-[11px] font-semibold tracking-[0.2em] text-[#4eb0e5] uppercase">
            Area Surabaya Pemuda
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-[#003d79] sm:text-4xl">
            Daily Report Activity
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[#5f6f7f]">
            Silakan pilih menu yang dibutuhkan.
          </p>
        </header>

        <section className="mt-8 grid gap-4 sm:grid-cols-3">
          {ACTIONS.map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className="group relative flex min-h-[230px] flex-col overflow-hidden rounded-[24px] bg-white p-5 shadow-[0_10px_40px_rgba(0,61,121,0.08)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_44px_rgba(0,61,121,0.14)] sm:p-6"
            >
              <div
                aria-hidden
                className={`absolute -right-10 -top-10 h-36 w-36 rounded-full bg-gradient-to-br ${action.accent} opacity-20 blur-2xl transition duration-500 group-hover:scale-125 group-hover:opacity-30`}
              />
              <div className="relative flex flex-1 flex-col">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-[#eef7ff] px-2.5 py-1 text-[10px] font-semibold tracking-wide text-[#007dff] uppercase">
                    {action.chip}
                  </span>
                  <span className="font-[family-name:var(--font-display)] text-2xl font-semibold text-[#c5d3e4] transition group-hover:text-[#007dff]">
                    {action.number}
                  </span>
                </div>
                <h2 className="mt-8 font-[family-name:var(--font-display)] text-xl font-semibold text-[#1c2b3a]">
                  {action.title}
                </h2>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-[#7a8a99]">
                  {action.description}
                </p>
                <span className="mt-5 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#d7ebfb] text-base font-bold text-[#007dff] transition group-hover:bg-[#007dff] group-hover:text-white">
                  →
                </span>
              </div>
            </Link>
          ))}
        </section>
      </div>
    </div>
  );
}
