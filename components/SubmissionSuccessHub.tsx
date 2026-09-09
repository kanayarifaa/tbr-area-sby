"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { BranchCode } from "@/lib/daily-report";
import { formatDateLongId } from "@/lib/daily-report-view";
import {
  clearSubmissionSession,
  readSubmissionSession,
  submissionDrilldownHref,
  SUBMISSION_SUCCESS_PATH,
  type StoredSubmissionSummary,
} from "@/lib/daily-report-submission-session";

type Props = {
  /** Prefer in-memory summary right after submit; falls back to sessionStorage. */
  initial?: StoredSubmissionSummary | null;
};

export function SubmissionSuccessHub({ initial = null }: Props) {
  const router = useRouter();
  const [summary, setSummary] = useState<StoredSubmissionSummary | null>(
    initial,
  );

  useEffect(() => {
    if (initial) {
      setSummary(initial);
      return;
    }
    setSummary(readSubmissionSession());
  }, [initial]);

  if (!summary) {
    return (
      <div className="mx-auto w-full max-w-xl rounded-[28px] bg-white p-6 shadow-[0_10px_40px_rgba(0,61,121,0.08)] sm:p-8">
        <p className="font-display text-lg font-semibold text-[#003d79]">
          No recent submission
        </p>
        <p className="mt-2 text-sm text-[#5f6f7f]">
          Belum ada report yang baru dikirim di sesi ini. Silakan isi report
          baru.
        </p>
        <Link
          href="/daily-report"
          className="mt-5 inline-flex rounded-full bg-[#007dff] px-6 py-3 text-sm font-semibold text-white"
        >
          New Report
        </Link>
      </div>
    );
  }

  function startNewReport() {
    const keepBranch = summary!.kodeCabang as BranchCode | "";
    const keepDate = summary!.tanggalKunjungan;
    clearSubmissionSession();
    const params = new URLSearchParams();
    if (keepBranch) params.set("kodeCabang", keepBranch);
    if (keepDate) params.set("tanggal", keepDate);
    params.set("new", "1");
    router.push(`/daily-report?${params.toString()}`);
  }

  const isMerchant = summary.jenisProduk === "Merchant";
  const positionHref = submissionDrilldownHref("/posisi-cabang", summary);
  const docsHref = submissionDrilldownHref("/dokumentasi", summary);

  return (
    <div className="mx-auto w-full max-w-xl rounded-[28px] bg-white p-6 shadow-[0_10px_40px_rgba(0,61,121,0.08)] sm:p-8">
      <div className="space-y-5">
        <div className="rounded-2xl bg-[#e8f7ee] px-4 py-4">
          <p className="text-sm font-semibold text-[#166534]">
            ✓ Report {summary.jenisProduk} berhasil dikirim.
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-[#166534]/90">
            {isMerchant
              ? "Data dan dokumentasi telah tersimpan. Kamu dapat langsung melihat posisi cabang atau dokumentasi Merchant."
              : "Data telah tersimpan. Kamu dapat mengirim report baru kapan saja."}
          </p>
          {summary.savedLocally ? (
            <p className="mt-2 text-xs text-[#92400e]">
              Mode sementara: tersimpan di browser ini sampai Supabase aktif.
            </p>
          ) : null}
        </div>

        <div className="rounded-2xl bg-[#f7fafc] px-4 py-4 ring-1 ring-[#e4e9ef]">
          <dl className="grid gap-3 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs font-semibold tracking-wide text-[#7a8a99] uppercase">
                Branch
              </dt>
              <dd className="mt-1 font-semibold text-[#1c2b3a]">
                {summary.branchName}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold tracking-wide text-[#7a8a99] uppercase">
                Date
              </dt>
              <dd className="mt-1 font-semibold text-[#1c2b3a]">
                {formatDateLongId(summary.tanggalKunjungan)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold tracking-wide text-[#7a8a99] uppercase">
                Activity
              </dt>
              <dd className="mt-1 font-semibold text-[#1c2b3a]">
                {summary.jenisProduk}
              </dd>
            </div>
          </dl>
        </div>

        {summary.photoPreviewUrls && summary.photoPreviewUrls.length > 0 ? (
          <div>
            <p className="text-xs font-semibold tracking-wide text-[#7a8a99] uppercase">
              Dokumentasi yang baru dikirim
            </p>
            <div className="mt-2 touch-scroll-x flex gap-2 pb-1">
              {summary.photoPreviewUrls.map((url) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={url.slice(0, 48)}
                  src={url}
                  alt=""
                  className="h-16 w-16 shrink-0 rounded-xl object-cover ring-1 ring-[#d9e2f3]"
                />
              ))}
            </div>
          </div>
        ) : null}

        <div>
          <p className="text-sm font-semibold text-[#1c2b3a]">
            What would you like to do next?
          </p>
          <div className="mt-3 flex flex-col gap-2.5">
            {isMerchant ? (
              <>
                <Link
                  href={positionHref}
                  className="inline-flex items-center justify-center rounded-full bg-[#007dff] px-8 py-3.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(0,125,255,0.28)] hover:bg-[#006ae0]"
                >
                  View Branch Position
                </Link>
                <Link
                  href={docsHref}
                  className="inline-flex items-center justify-center rounded-full bg-white px-8 py-3.5 text-sm font-semibold text-[#003d79] ring-1 ring-[#d9e2f3] hover:bg-[#f7fafc]"
                >
                  View Documentation
                </Link>
              </>
            ) : null}
            <button
              type="button"
              onClick={startNewReport}
              className={
                isMerchant
                  ? "inline-flex items-center justify-center rounded-full px-8 py-3 text-sm font-semibold text-[#007dff] hover:bg-[#eef7ff]"
                  : "inline-flex items-center justify-center rounded-full bg-[#007dff] px-8 py-3.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(0,125,255,0.28)] hover:bg-[#006ae0]"
              }
            >
              + New Report
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Compact bar when drilling down from a fresh submission. */
export function PostSubmissionMiniNav({
  active,
}: {
  active: "position" | "documentation";
}) {
  const [summary, setSummary] = useState<StoredSubmissionSummary | null>(null);

  useEffect(() => {
    setSummary(readSubmissionSession());
  }, []);

  if (!summary) return null;

  // Position / Documentation are Merchant-only tools.
  if (summary.jenisProduk !== "Merchant") return null;

  const positionHref = submissionDrilldownHref("/posisi-cabang", summary);
  const docsHref = submissionDrilldownHref("/dokumentasi", summary);

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl bg-[#eef7ff] px-3 py-2.5 text-xs">
      <span className="font-semibold text-[#166534]">Report submitted ✓</span>
      <span className="text-[#b8c9dc]">·</span>
      <Link
        href={positionHref}
        className={`font-semibold ${
          active === "position" ? "text-[#003d79]" : "text-[#007dff]"
        }`}
      >
        Position
      </Link>
      <Link
        href={docsHref}
        className={`font-semibold ${
          active === "documentation" ? "text-[#003d79]" : "text-[#007dff]"
        }`}
      >
        Documentation
      </Link>
      <Link
        href={SUBMISSION_SUCCESS_PATH}
        className="ml-auto font-semibold text-[#007dff]"
      >
        ← Back to Report
      </Link>
    </div>
  );
}
