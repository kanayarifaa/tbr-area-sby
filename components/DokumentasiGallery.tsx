"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import type {
  DokumentasiBranchSummary,
  DokumentasiStoryItem,
} from "@/lib/daily-report-view";
import {
  formatDateLongId,
  todayISODate,
} from "@/lib/daily-report-view";

type ListResponse = {
  tanggal: string;
  branches: DokumentasiBranchSummary[];
  reportCount: number;
  error?: string;
};

type DetailResponse = {
  tanggal: string;
  kodeCabang: string;
  stories: DokumentasiStoryItem[];
  reportCount: number;
  error?: string;
};

export function DokumentasiGallery() {
  const [tanggal, setTanggal] = useState(todayISODate);
  const [branches, setBranches] = useState<DokumentasiBranchSummary[]>([]);
  const [selected, setSelected] = useState<DokumentasiBranchSummary | null>(
    null,
  );
  const [stories, setStories] = useState<DokumentasiStoryItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [lightbox, setLightbox] = useState<string | null>(null);

  function loadBranches(date = tanggal) {
    setError(null);
    setSelected(null);
    setStories([]);
    startTransition(async () => {
      try {
        const res = await fetch(
          `/api/daily-report/dokumentasi?tanggal=${encodeURIComponent(date)}`,
        );
        const json = (await res.json()) as ListResponse;
        if (!res.ok) throw new Error(json.error || "Gagal memuat.");
        setBranches(json.branches || []);
      } catch (e) {
        setBranches([]);
        setError(e instanceof Error ? e.message : "Gagal memuat.");
      }
    });
  }

  function openBranch(branch: DokumentasiBranchSummary) {
    setError(null);
    setSelected(branch);
    startTransition(async () => {
      try {
        const params = new URLSearchParams({
          tanggal,
          kodeCabang: branch.kodeCabang,
        });
        const res = await fetch(`/api/daily-report/dokumentasi?${params}`);
        const json = (await res.json()) as DetailResponse;
        if (!res.ok) throw new Error(json.error || "Gagal memuat cabang.");
        setStories(json.stories || []);
      } catch (e) {
        setStories([]);
        setError(e instanceof Error ? e.message : "Gagal memuat cabang.");
      }
    });
  }

  useEffect(() => {
    loadBranches();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="relative min-h-full overflow-hidden">
      {/* Atmospheric backdrop */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,#d7ebfb_0%,#e8eef5_45%,#f3f6fa_100%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 top-20 h-72 w-72 rounded-full bg-[#ffb81c]/15 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -left-16 bottom-10 h-64 w-64 rounded-full bg-[#007dff]/12 blur-3xl"
      />

      <div className="relative mx-auto flex w-full max-w-5xl flex-col gap-6 px-5 pb-16 pt-6 sm:px-8">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Link
              href="/daily-activity"
              className="text-xs font-semibold tracking-wide text-[#007dff] uppercase"
            >
              ← Daily Report Activity
            </Link>
            <p className="mt-3 text-[11px] font-semibold tracking-[0.2em] text-[#4eb0e5] uppercase">
              Daily Activity
            </p>
            <h1 className="mt-1 font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-[#003d79] sm:text-4xl">
              Dokumentasi
            </h1>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-[#5f6f7f]">
              Lihat foto bukti aktivitas harian. Pilih tanggal, lalu buka
              cabang yang ingin dilihat.
            </p>
          </div>

          <label className="block rounded-2xl bg-white/80 p-3 shadow-[0_8px_30px_rgba(0,61,121,0.1)] backdrop-blur-sm ring-1 ring-white">
            <span className="text-[10px] font-semibold tracking-wide text-[#7a8a99] uppercase">
              Tanggal
            </span>
            <div className="mt-1 flex items-center gap-2">
              <input
                type="date"
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className="rounded-lg border border-[#d9e2f3] bg-white px-2 py-1.5 text-sm outline-none focus:border-[#007dff]"
              />
              <button
                type="button"
                onClick={() => loadBranches(tanggal)}
                disabled={pending}
                className="rounded-lg bg-[#003d79] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
              >
                Tampilkan
              </button>
            </div>
          </label>
        </header>

        {/* Date strip like story header */}
        <div className="overflow-hidden rounded-[28px] bg-gradient-to-br from-[#003d79] via-[#007dff] to-[#4eb0e5] p-6 text-white shadow-[0_20px_50px_rgba(0,61,121,0.28)] sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.18em] text-white/70 uppercase">
                Daily Activity
              </p>
              <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-semibold sm:text-3xl">
                {formatDateLongId(tanggal)}
              </h2>
              <p className="mt-2 text-sm text-white/80">
                {selected
                  ? `${selected.kodeCabang} · ${selected.name}`
                  : branches.length > 0
                    ? `${branches.length} cabang memiliki dokumentasi`
                    : "Belum ada dokumentasi pada tanggal ini"}
              </p>
            </div>
            <div className="rounded-2xl bg-white/15 px-4 py-3 text-right backdrop-blur-sm ring-1 ring-white/25">
              <p className="text-[10px] tracking-wide text-white/70 uppercase">
                Area
              </p>
              <p className="text-sm font-semibold">Surabaya Pemuda</p>
            </div>
          </div>
          <div className="mt-6 h-1 overflow-hidden rounded-full bg-white/20">
            <div className="h-full w-2/5 animate-[pulse_2.4s_ease-in-out_infinite] rounded-full bg-[#ffb81c]" />
          </div>
        </div>

        {error && (
          <p className="rounded-2xl bg-[#fff1f1] px-4 py-3 text-sm text-[#b42318]">
            {error}
          </p>
        )}

        {!selected ? (
          <section>
            <h3 className="font-[family-name:var(--font-display)] text-lg font-semibold text-[#1c2b3a]">
              Pilih cabang
            </h3>
            <p className="mt-1 text-sm text-[#7a8a99]">
              Klik kartu cabang untuk melihat dokumentasinya.
            </p>

            {pending && branches.length === 0 ? (
              <p className="mt-8 text-sm text-[#7a8a99]">Memuat cabang…</p>
            ) : branches.length === 0 ? (
              <div className="mt-8 rounded-[24px] border border-dashed border-[#c5d3e4] bg-white/60 px-6 py-14 text-center">
                <p className="font-[family-name:var(--font-display)] text-lg font-semibold text-[#003d79]">
                  Belum ada dokumentasi
                </p>
                <p className="mt-2 text-sm text-[#7a8a99]">
                  Belum ada foto untuk tanggal ini. Dokumentasi akan muncul
                  setelah PIC mengirim report.
                </p>
              </div>
            ) : (
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {branches.map((branch, index) => (
                  <button
                    key={branch.kodeCabang}
                    type="button"
                    onClick={() => openBranch(branch)}
                    className="group relative aspect-[4/5] overflow-hidden rounded-[24px] text-left shadow-[0_14px_36px_rgba(0,61,121,0.14)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_20px_44px_rgba(0,61,121,0.2)]"
                    style={{ animationDelay: `${index * 40}ms` }}
                  >
                    {branch.coverUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={branch.coverUrl}
                        alt=""
                        className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="absolute inset-0 bg-gradient-to-br from-[#1a6fe0] to-[#003d79]" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#001a33]/90 via-[#001a33]/35 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                      <p className="text-[10px] font-semibold tracking-[0.16em] text-[#ffb81c] uppercase">
                        {branch.className} · {branch.kodeCabang}
                      </p>
                      <p className="mt-1 font-[family-name:var(--font-display)] text-lg font-semibold leading-tight">
                        {branch.name}
                      </p>
                      <p className="mt-2 text-xs text-white/75">
                        {branch.photoCount} foto · {branch.reportCount} report
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {branch.products.slice(0, 3).map((p) => (
                          <span
                            key={p}
                            className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-medium backdrop-blur-sm"
                          >
                            {p}
                          </span>
                        ))}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        ) : (
          <section>
            <button
              type="button"
              onClick={() => {
                setSelected(null);
                setStories([]);
              }}
              className="text-xs font-semibold tracking-wide text-[#007dff] uppercase"
            >
              ← Semua cabang
            </button>

            <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h3 className="font-[family-name:var(--font-display)] text-2xl font-semibold text-[#003d79]">
                  {selected.name}
                </h3>
                <p className="text-sm text-[#7a8a99]">
                  {selected.kodeCabang} · Kelas {selected.className}
                </p>
              </div>
            </div>

            {pending && stories.length === 0 ? (
              <p className="mt-8 text-sm text-[#7a8a99]">Memuat dokumentasi…</p>
            ) : stories.length === 0 ? (
              <p className="mt-8 rounded-2xl bg-white/70 px-4 py-8 text-center text-sm text-[#7a8a99]">
                Ada report, tetapi belum ada foto yang dapat ditampilkan.
              </p>
            ) : (
              <div className="mt-6 space-y-8">
                {stories.map((story) => (
                  <article
                    key={story.id}
                    className="overflow-hidden rounded-[28px] bg-white shadow-[0_16px_40px_rgba(0,61,121,0.1)] ring-1 ring-[#e8eef5]"
                  >
                    <div className="flex items-center gap-3 border-b border-[#f0f3f7] px-4 py-3 sm:px-5">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#ffb81c] to-[#007dff] text-xs font-bold text-white">
                        {selected.kodeCabang.slice(-2)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-[#1c2b3a]">
                          {story.title}
                        </p>
                        <p className="truncate text-xs text-[#7a8a99]">
                          {story.subtitle || story.jenisProduk}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-[#eef7ff] px-2.5 py-1 text-[10px] font-semibold text-[#007dff]">
                        {story.jenisProduk}
                      </span>
                    </div>

                    <div
                      className={
                        story.photos.length === 1
                          ? "grid grid-cols-1"
                          : story.photos.length === 2
                            ? "grid grid-cols-2"
                            : "grid grid-cols-2 sm:grid-cols-3"
                      }
                    >
                      {story.photos.map((photo, i) => (
                        <button
                          key={`${story.id}-${i}`}
                          type="button"
                          onClick={() => setLightbox(photo.url)}
                          className="relative aspect-square overflow-hidden bg-[#eef2f7]"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={photo.url}
                            alt={photo.name}
                            className="h-full w-full object-cover transition duration-300 hover:scale-105"
                          />
                        </button>
                      ))}
                    </div>

                    <div className="px-4 py-3 sm:px-5">
                      <p className="text-xs font-semibold text-[#1c2b3a]">
                        {story.photos.length} foto · {formatDateLongId(tanggal)}
                      </p>
                      <p className="mt-1 text-xs text-[#7a8a99]">
                        Area Transaction &amp; Funding · Surabaya Pemuda
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </div>

      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#001428]/88 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightbox(null)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setLightbox(null);
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightbox}
            alt="Dokumentasi"
            className="max-h-[90vh] max-w-full rounded-2xl object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
