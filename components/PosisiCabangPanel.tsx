"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { BRANCH_CODES } from "@/lib/daily-report";
import { BRANCH_INFO } from "@/lib/daily-report-branches";
import { formatDateLongId, todayISODate } from "@/lib/daily-report-view";
import {
  MerchantSummaryTable,
  type MerchantSummaryRow,
} from "@/components/MerchantSummaryTable";
import { PostSubmissionMiniNav } from "@/components/SubmissionSuccessHub";
import { SUBMISSION_SUCCESS_PATH } from "@/lib/daily-report-submission-session";

type PosisiResponse = {
  tanggalDari: string;
  tanggalSampai: string;
  mtdDari: string;
  dtdCount: number;
  mtdCount: number;
  rows: MerchantSummaryRow[];
  error?: string;
};

type Props = {
  initialKodeCabang?: string;
  initialTanggal?: string;
  fromSubmissionSuccess?: boolean;
};

export function PosisiCabangPanel({
  initialKodeCabang = "",
  initialTanggal = "",
  fromSubmissionSuccess = false,
}: Props) {
  const [tanggal, setTanggal] = useState(
    () => initialTanggal || todayISODate(),
  );
  const [kodeCabang, setKodeCabang] = useState(initialKodeCabang);
  const [data, setData] = useState<PosisiResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const autoLoaded = useRef(false);

  function load(opts?: { tanggal?: string; kodeCabang?: string }) {
    const tgl = opts?.tanggal ?? tanggal;
    const kode = opts?.kodeCabang ?? kodeCabang;
    if (!tgl) {
      setError("Pilih tanggal terlebih dahulu.");
      return;
    }

    setError(null);
    startTransition(async () => {
      try {
        const params = new URLSearchParams({
          tanggalDari: tgl,
          tanggalSampai: tgl,
        });
        if (kode) params.set("kodeCabang", kode);
        const res = await fetch(`/api/daily-report/posisi?${params}`);
        const json = (await res.json()) as PosisiResponse;
        if (!res.ok) throw new Error(json.error || "Gagal memuat rekap.");
        setData(json);
      } catch (e) {
        setData(null);
        setError(e instanceof Error ? e.message : "Gagal memuat rekap.");
      }
    });
  }

  useEffect(() => {
    if (autoLoaded.current) return;
    if (!initialKodeCabang && !initialTanggal) return;
    autoLoaded.current = true;
    load({
      tanggal: initialTanggal || todayISODate(),
      kodeCabang: initialKodeCabang,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const focusedName = kodeCabang
    ? BRANCH_INFO[kodeCabang]?.name || kodeCabang
    : null;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 pb-12 pt-8 sm:px-8">
      {fromSubmissionSuccess ? (
        <PostSubmissionMiniNav active="position" />
      ) : null}
      <div>
        <Link
          href={
            fromSubmissionSuccess
              ? SUBMISSION_SUCCESS_PATH
              : "/activity/tools"
          }
          className="text-xs font-semibold tracking-wide text-[#007dff] uppercase"
        >
          {fromSubmissionSuccess
            ? "← Back to Report"
            : "← Activity Tools"}
        </Link>
        <h1 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-[#003d79] sm:text-4xl">
          Merchant Branch Position
        </h1>
        <p className="mt-2 text-sm text-[#5f6f7f]">
          Posisi cabang berdasarkan aktivitas Merchant.
        </p>
        {focusedName ? (
          <p className="mt-2 rounded-2xl bg-[#eef7ff] px-4 py-3 text-sm text-[#003d79]">
            Menampilkan posisi untuk <strong>{focusedName}</strong>.
          </p>
        ) : null}
      </div>

      <section className="rounded-[24px] bg-white p-5 shadow-[0_10px_40px_rgba(0,61,121,0.08)] sm:p-6">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="block text-xs font-semibold text-[#5f6f7f]">
            Date
            <input
              type="date"
              value={tanggal}
              max={todayISODate()}
              onChange={(e) => {
                setTanggal(e.target.value);
                setData(null);
              }}
              className="mt-1.5 w-full rounded-xl border border-[#d9e2f3] bg-[#f7fafc] px-3 py-2.5 text-sm text-[#1c2b3a] outline-none focus:border-[#007dff]"
            />
          </label>
          <label className="block text-xs font-semibold text-[#5f6f7f]">
            Branch
            <select
              value={kodeCabang}
              onChange={(e) => {
                setKodeCabang(e.target.value);
                setData(null);
              }}
              className="mt-1.5 w-full rounded-xl border border-[#d9e2f3] bg-[#f7fafc] px-3 py-2.5 text-sm text-[#1c2b3a] outline-none focus:border-[#007dff]"
            >
              <option value="">All branches</option>
              {BRANCH_CODES.map((code) => (
                <option key={code} value={code}>
                  {code} · {BRANCH_INFO[code]?.name || code}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-end">
            <button
              type="button"
              onClick={() => load()}
              disabled={pending}
              className="w-full rounded-xl bg-[#007dff] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0066d6] disabled:opacity-60"
            >
              {pending ? "Memuat…" : "Show"}
            </button>
          </div>
        </div>
        {error && (
          <p className="mt-4 rounded-2xl bg-[#fff1f1] px-4 py-3 text-sm text-[#b42318]">
            {error}
          </p>
        )}
      </section>

      {data && (
        <MerchantSummaryTable
          rows={data.rows}
          tanggalDari={data.tanggalDari}
          tanggalSampai={data.tanggalSampai}
          title={`Merchant Branch Position · ${formatDateLongId(data.tanggalSampai)}`}
          highlightKodeCabang={kodeCabang || undefined}
        />
      )}

      {!data && !pending && (
        <div className="rounded-[24px] border border-dashed border-[#b8c9dc] bg-white/60 px-6 py-12 text-center">
          <p className="font-[family-name:var(--font-display)] text-lg font-semibold text-[#003d79]">
            Belum ada data ditampilkan
          </p>
          <p className="mt-2 text-sm text-[#7a8a99]">
            Pilih tanggal dan cabang, lalu klik Show.
          </p>
        </div>
      )}
    </div>
  );
}
