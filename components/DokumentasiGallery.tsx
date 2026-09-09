"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { BRANCH_INFO } from "@/lib/daily-report-branches";
import type {
  DokumentasiBranchSummary,
  DokumentasiStoryItem,
} from "@/lib/daily-report-view";
import { todayISODate } from "@/lib/daily-report-view";
import { MerchantActivityPosterGenerator } from "@/components/poster-campaign/MerchantActivityPosterGenerator";
import { PostSubmissionMiniNav } from "@/components/SubmissionSuccessHub";
import { SUBMISSION_SUCCESS_PATH } from "@/lib/daily-report-submission-session";
import type { PosterShot } from "@/lib/poster-campaign/types";

type ListResponse = {
  tanggal: string;
  branches: DokumentasiBranchSummary[];
  error?: string;
};

type DetailResponse = {
  stories: DokumentasiStoryItem[];
  error?: string;
};

type Props = {
  initialKodeCabang?: string;
  initialTanggal?: string;
  fromSubmissionSuccess?: boolean;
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

export function DokumentasiGallery({
  initialKodeCabang = "",
  initialTanggal = "",
  fromSubmissionSuccess = false,
}: Props) {
  const [tanggal, setTanggal] = useState(
    () => initialTanggal || todayISODate(),
  );
  const [branches, setBranches] = useState<DokumentasiBranchSummary[]>([]);
  const [selected, setSelected] = useState<DokumentasiBranchSummary | null>(
    null,
  );
  const [shots, setShots] = useState<PosterShot[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const autoOpened = useRef(false);

  function openBranch(branch: DokumentasiBranchSummary, date = tanggal) {
    setError(null);
    setSelected(branch);
    setShots([]);
    startTransition(async () => {
      try {
        const params = new URLSearchParams({
          tanggal: date,
          tanggalDari: date,
          tanggalSampai: date,
          kodeCabang: branch.kodeCabang,
        });
        const res = await fetch(`/api/dokumentasi?${params}`);
        const json = (await res.json()) as DetailResponse;
        if (!res.ok) throw new Error(json.error || "Gagal memuat data cabang.");
        setShots(toShots(json.stories || []));
      } catch (e) {
        setShots([]);
        setError(e instanceof Error ? e.message : "Gagal memuat data cabang.");
      }
    });
  }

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
        if (!res.ok) throw new Error(json.error || "Gagal memuat data.");
        setBranches(json.branches || []);
      } catch (e) {
        setBranches([]);
        setError(e instanceof Error ? e.message : "Gagal memuat data.");
      }
    });
  }

  useEffect(() => {
    const date = initialTanggal || todayISODate();
    setTanggal(date);

    startTransition(async () => {
      try {
        const res = await fetch(
          `/api/dokumentasi?tanggal=${encodeURIComponent(date)}`,
        );
        const json = (await res.json()) as ListResponse;
        if (!res.ok) throw new Error(json.error || "Gagal memuat data.");
        const list = json.branches || [];
        setBranches(list);

        if (initialKodeCabang && !autoOpened.current) {
          autoOpened.current = true;
          const found =
            list.find((b) => b.kodeCabang === initialKodeCabang) ||
            ({
              kodeCabang: initialKodeCabang,
              name:
                BRANCH_INFO[initialKodeCabang]?.name || initialKodeCabang,
              className: BRANCH_INFO[initialKodeCabang]?.className || "—",
              reportCount: 0,
              photoCount: 0,
              coverUrl: null,
              products: [],
            } satisfies DokumentasiBranchSummary);
          openBranch(found, date);
        }
      } catch (e) {
        setBranches([]);
        setError(e instanceof Error ? e.message : "Gagal memuat data.");
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="relative min-h-full overflow-hidden bg-[#e8eef5]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,#cfe8ff_0%,#e8eef5_55%,#f4f7fb_100%)]"
      />

      <div className="relative mx-auto flex w-full max-w-6xl flex-col gap-6 px-5 pb-16 pt-6 sm:px-8">
        {fromSubmissionSuccess ? (
          <PostSubmissionMiniNav active="documentation" />
        ) : null}
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/activity/tools"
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
            href={
              fromSubmissionSuccess
                ? SUBMISSION_SUCCESS_PATH
                : "/activity/tools"
            }
            className="text-xs font-semibold tracking-wide text-[#007dff] uppercase"
          >
            {fromSubmissionSuccess
              ? "← Success Hub"
              : "← Activity Tools"}
          </Link>
        </div>

        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.2em] text-[#4eb0e5] uppercase">
              Area Surabaya Pemuda
            </p>
            <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#003d79] sm:text-4xl">
              Merchant Documentation
            </h1>
            <p className="mt-2 max-w-xl text-sm text-[#5f6f7f]">
              Dokumentasi aktivitas Merchant dari seluruh cabang.
            </p>
          </div>
          {!selected && (
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={tanggal}
                max={todayISODate()}
                onChange={(e) => setTanggal(e.target.value)}
                aria-label="Date"
                className="rounded-xl border border-[#d9e2f3] bg-white px-3 py-2.5 text-sm text-[#003d79]"
              />
              <button
                type="button"
                onClick={() => loadBranches(tanggal)}
                disabled={pending}
                className="rounded-xl bg-[#003d79] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
              >
                {pending ? "Memuat…" : "Show"}
              </button>
            </div>
          )}
        </header>

        {!selected && (
          <>
            {error && (
              <p className="rounded-2xl bg-[#fff1f1] px-4 py-3 text-sm text-[#b42318]">
                {error}
              </p>
            )}

            <section>
              {pending && branches.length === 0 ? (
                <p className="text-sm text-[#7a8a99]">Memuat…</p>
              ) : branches.length === 0 ? (
                <p className="text-sm text-[#7a8a99]">
                  Tidak ada dokumentasi untuk tanggal ini.
                </p>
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
                setError(null);
              }}
              className="mb-4 text-xs font-semibold tracking-wide text-[#007dff] uppercase"
            >
              ← All Branches
            </button>
            {error && (
              <p className="mb-4 rounded-2xl bg-[#fff1f1] px-4 py-3 text-sm text-[#b42318]">
                {error}
              </p>
            )}
            {pending && shots.length === 0 && !error ? (
              <p className="text-sm text-[#7a8a99]">Poster sedang disiapkan…</p>
            ) : (
              <MerchantActivityPosterGenerator
                branchName={selected.name}
                kodeCabang={selected.kodeCabang}
                shots={shots}
                initialTanggal={tanggal}
              />
            )}
          </section>
        )}
      </div>
    </div>
  );
}
