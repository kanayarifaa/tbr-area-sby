"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import type {
  DokumentasiBranchSummary,
  DokumentasiStoryItem,
} from "@/lib/daily-report-view";
import { formatDateLongId, todayISODate } from "@/lib/daily-report-view";
import {
  buildCampaignShowcaseExamples,
  buildDummyDokumentasiStories,
  buildDummyDokumentasiStoriesRange,
} from "@/lib/daily-report-dokumentasi-dummy";
import { BRANCH_INFO } from "@/lib/daily-report-branches";
import {
  MerchantActivityPosterGenerator,
  PosterPreviewCard,
} from "@/components/poster-campaign/MerchantActivityPosterGenerator";
import type {
  ActivityMode,
  PosterContent,
  PosterShot,
} from "@/lib/poster-campaign/types";

type ListResponse = {
  tanggal: string;
  branches: DokumentasiBranchSummary[];
  dummy?: boolean;
  error?: string;
};

type DetailResponse = {
  stories: DokumentasiStoryItem[];
  dummy?: boolean;
  error?: string;
};

function toShots(stories: DokumentasiStoryItem[]): PosterShot[] {
  const shots: PosterShot[] = [];
  for (const s of stories) {
    for (const p of s.photos) {
      if (p.url) shots.push({ url: p.url, time: p.time });
    }
  }
  return shots;
}

function showcaseContents() {
  const ex = buildCampaignShowcaseExamples();
  const harian: { content: PosterContent; variation: number }[] = ex.harian.map(
    (e) => {
      const stories = buildDummyDokumentasiStories(e.date, e.kode);
      return {
        variation: e.variation,
        content: {
          mode: "harian" as ActivityMode,
          branchName: BRANCH_INFO[e.kode]?.name || e.kode,
          kodeCabang: e.kode,
          seedKey: e.date,
          dateLabel: formatDateLongId(e.date),
          shots: toShots(stories),
        },
      };
    },
  );

  const periode = ex.periode.map((e) => {
    const stories = buildDummyDokumentasiStoriesRange(e.dari, e.sampai, e.kode);
    return {
      variation: e.variation,
      content: {
        mode: "periode" as ActivityMode,
        branchName: BRANCH_INFO[e.kode]?.name || e.kode,
        kodeCabang: e.kode,
        seedKey: `${e.dari}_${e.sampai}`,
        dateLabel: `${formatDateLongId(e.dari)} – ${formatDateLongId(e.sampai)}`,
        shots: toShots(stories),
      },
    };
  });

  const bulanan = ex.bulanan.map((e) => {
    const dari = `${e.month}-01`;
    const [y, m] = e.month.split("-").map(Number);
    const last = new Date(y!, m!, 0).getDate();
    const sampai = `${e.month}-${String(last).padStart(2, "0")}`;
    const stories = buildDummyDokumentasiStoriesRange(dari, sampai, e.kode);
    const label = new Date(`${dari}T12:00:00`).toLocaleDateString("id-ID", {
      month: "long",
      year: "numeric",
    });
    return {
      variation: e.variation,
      content: {
        mode: "bulanan" as ActivityMode,
        branchName: BRANCH_INFO[e.kode]?.name || e.kode,
        kodeCabang: e.kode,
        seedKey: dari,
        dateLabel: label,
        shots: toShots(stories),
      },
    };
  });

  return { harian, periode, bulanan };
}

export function DokumentasiGallery() {
  const [tanggal, setTanggal] = useState(todayISODate);
  const [branches, setBranches] = useState<DokumentasiBranchSummary[]>([]);
  const [selected, setSelected] = useState<DokumentasiBranchSummary | null>(
    null,
  );
  const [shots, setShots] = useState<PosterShot[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const showcase = useMemo(() => showcaseContents(), []);

  function loadBranches(date = tanggal) {
    setError(null);
    setSelected(null);
    setShots([]);
    startTransition(async () => {
      try {
        const res = await fetch(
          `/api/dokumentasi?tanggal=${encodeURIComponent(date)}`,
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
          tanggalDari: tanggal,
          tanggalSampai: tanggal,
          kodeCabang: branch.kodeCabang,
        });
        const res = await fetch(`/api/dokumentasi?${params}`);
        const json = (await res.json()) as DetailResponse;
        if (!res.ok) throw new Error(json.error || "Gagal memuat cabang.");
        const next = toShots(json.stories || []);
        setShots(
          next.length
            ? next
            : toShots(buildDummyDokumentasiStories(tanggal, branch.kodeCabang)),
        );
      } catch (e) {
        // fallback dummy so poster still shows photos
        setShots(toShots(buildDummyDokumentasiStories(tanggal, branch.kodeCabang)));
        setError(e instanceof Error ? e.message : null);
      }
    });
  }

  useEffect(() => {
    loadBranches();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="relative min-h-full overflow-hidden bg-[#e8eef5]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,#cfe8ff_0%,#e8eef5_55%,#f4f7fb_100%)]"
      />

      <div className="relative mx-auto flex w-full max-w-6xl flex-col gap-6 px-5 pb-16 pt-6 sm:px-8">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/daily-activity"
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
            href="/daily-activity"
            className="text-xs font-semibold tracking-wide text-[#007dff] uppercase"
          >
            ← Daily Report Activity
          </Link>
        </div>

        <header className="max-w-2xl">
          <p className="text-[11px] font-semibold tracking-[0.2em] text-[#4eb0e5] uppercase">
            Social Campaign
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#003d79] sm:text-4xl">
            Merchant Activity
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[#5f6f7f]">
            Poster Instagram colorful & photo-heavy untuk cabang Area Surabaya
            Pemuda — Harian, Periode, Bulanan.
          </p>
        </header>

        {!selected && (
          <>
            <section>
              <h2 className="font-display text-xl font-semibold text-[#003d79]">
                Contoh feed — Harian
              </h2>
              <div className="mt-4 flex flex-wrap gap-3">
                {showcase.harian.map((item) => (
                  <PosterPreviewCard
                    key={`${item.content.kodeCabang}-${item.content.seedKey}`}
                    content={item.content}
                    variation={item.variation}
                  />
                ))}
              </div>
            </section>

            <section>
              <h2 className="font-display text-xl font-semibold text-[#003d79]">
                Contoh feed — Periode
              </h2>
              <div className="mt-4 flex flex-wrap gap-3">
                {showcase.periode.map((item) => (
                  <PosterPreviewCard
                    key={`${item.content.kodeCabang}-${item.content.seedKey}`}
                    content={item.content}
                    variation={item.variation}
                  />
                ))}
              </div>
            </section>

            <section>
              <h2 className="font-display text-xl font-semibold text-[#003d79]">
                Contoh feed — Bulanan
              </h2>
              <div className="mt-4 flex flex-wrap gap-3">
                {showcase.bulanan.map((item) => (
                  <PosterPreviewCard
                    key={`${item.content.kodeCabang}-${item.content.seedKey}`}
                    content={item.content}
                    variation={item.variation}
                  />
                ))}
              </div>
            </section>

            <div className="rounded-[20px] bg-white/80 px-5 py-4 ring-1 ring-white">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="font-display text-lg font-semibold text-[#003d79]">
                    Buat poster cabang
                  </p>
                  <p className="text-sm text-[#7a8a99]">
                    Default tanggal acuan: {formatDateLongId(tanggal)} (hari ini
                    browser: {todayISODate()})
                  </p>
                </div>
                <label className="rounded-2xl bg-white p-3 ring-1 ring-[#e4e9ef]">
                  <span className="text-[10px] font-semibold tracking-wide text-[#7a8a99] uppercase">
                    Tanggal
                  </span>
                  <div className="mt-1 flex gap-2">
                    <input
                      type="date"
                      value={tanggal}
                      onChange={(e) => setTanggal(e.target.value)}
                      className="rounded-lg border border-[#d9e2f3] px-2 py-1.5 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => loadBranches(tanggal)}
                      disabled={pending}
                      className="rounded-lg bg-[#003d79] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Tampilkan
                    </button>
                  </div>
                </label>
              </div>
            </div>

            {error && (
              <p className="rounded-2xl bg-[#fff1f1] px-4 py-3 text-sm text-[#b42318]">
                {error}
              </p>
            )}

            <section>
              <h2 className="mb-4 font-display text-xl font-semibold text-[#003d79]">
                Pilih cabang
              </h2>
              {pending && branches.length === 0 ? (
                <p className="text-sm text-[#7a8a99]">Memuat…</p>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {branches.map((branch) => (
                    <button
                      key={branch.kodeCabang}
                      type="button"
                      onClick={() => openBranch(branch)}
                      className="group relative aspect-[4/5] overflow-hidden rounded-[24px] bg-[#d7e3f0] text-left shadow-[0_12px_36px_rgba(0,61,121,0.1)] transition hover:-translate-y-1"
                    >
                      {branch.coverUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={branch.coverUrl}
                          alt=""
                          className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]"
                        />
                      ) : (
                        <div className="absolute inset-0 bg-gradient-to-br from-[#1a6fe0] to-[#003d79]" />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-[#001428]/85 via-[#001428]/20 to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 p-5">
                        <p className="text-[10px] font-semibold tracking-[0.16em] text-[#9fd0ff] uppercase">
                          {branch.kodeCabang}
                        </p>
                        <p className="mt-1 font-display text-lg font-semibold text-white">
                          {branch.name}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {selected && (
          <section>
            <button
              type="button"
              onClick={() => {
                setSelected(null);
                setShots([]);
              }}
              className="mb-4 text-xs font-semibold tracking-wide text-[#007dff] uppercase"
            >
              ← Semua cabang
            </button>
            {pending && shots.length === 0 ? (
              <p className="text-sm text-[#7a8a99]">Menyiapkan foto…</p>
            ) : (
              <MerchantActivityPosterGenerator
                branchName={selected.name}
                kodeCabang={selected.kodeCabang}
                shots={
                  shots.length
                    ? shots
                    : toShots(
                        buildDummyDokumentasiStories(
                          tanggal,
                          selected.kodeCabang,
                        ),
                      )
                }
              />
            )}
          </section>
        )}
      </div>
    </div>
  );
}
