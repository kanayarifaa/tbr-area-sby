import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { InternalPasswordGate } from "@/components/InternalPasswordGate";

export const metadata: Metadata = {
  title: "Admin — livin' merchant",
  description: "Akses tool internal Livin Merchant.",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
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
          <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold tracking-wide text-white backdrop-blur-sm">
            Admin
          </span>
        </div>
        <div className="mx-auto max-w-5xl px-5 pb-8 text-white sm:px-8">
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight sm:text-4xl">
            Admin
          </h1>
          <p className="mt-2 max-w-lg text-sm text-white/85">
            Akses tool internal dari satu tempat.
          </p>
        </div>
      </header>

      <main className="relative py-8 pb-16">
        <InternalPasswordGate title="Admin">
          <section className="mx-auto w-full max-w-5xl px-5 sm:px-8">
            <div className="mb-5">
              <p className="text-xs font-semibold tracking-wide text-[#b45309] uppercase">
                Internal Access
              </p>
              <h2 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-semibold text-[#1c2b3a]">
                Internal Tools
              </h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Link
                href="/daily-report/admin"
                className="block rounded-[24px] border border-[#ffb81c]/40 bg-gradient-to-br from-white to-[#fff8e8] p-6 shadow-[0_10px_40px_rgba(0,61,121,0.08)] transition hover:-translate-y-0.5 hover:shadow-[0_16px_44px_rgba(0,61,121,0.12)]"
              >
                <p className="text-xs font-semibold tracking-wide text-[#b45309] uppercase">
                  Daily Report
                </p>
                <h3 className="mt-2 font-[family-name:var(--font-display)] text-xl font-semibold text-[#1c2b3a]">
                  Data Daily Report
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#7a8a99]">
                  Tinjau report, bukti dokumentasi, dan unduh data.
                </p>
              </Link>
              <Link
                href="/qris-change"
                className="block rounded-[24px] bg-white p-6 shadow-[0_10px_40px_rgba(0,61,121,0.08)] transition hover:-translate-y-0.5 hover:shadow-[0_16px_44px_rgba(0,61,121,0.12)]"
              >
                <p className="text-xs font-semibold tracking-wide text-[#4eb0e5] uppercase">
                  QRIS
                </p>
                <h3 className="mt-2 font-[family-name:var(--font-display)] text-xl font-semibold text-[#1c2b3a]">
                  QRIS Merchant Rename Tool
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#7a8a99]">
                  Ubah nama merchant pada poster QRIS.
                </p>
              </Link>
            </div>
          </section>
        </InternalPasswordGate>
      </main>
    </div>
  );
}
