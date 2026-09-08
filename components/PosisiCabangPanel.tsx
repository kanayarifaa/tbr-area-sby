"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { BRANCH_CODES } from "@/lib/daily-report";
import { BRANCH_INFO } from "@/lib/daily-report-branches";
import { formatDateLongId, todayISODate } from "@/lib/daily-report-view";
import {
  MerchantSummaryTable,
  type MerchantSummaryRow,
} from "@/components/MerchantSummaryTable";

type PosisiResponse = {
  tanggalDari: string;
  tanggalSampai: string;
  mtdDari: string;
  dtdCount: number;
  mtdCount: number;
  rows: MerchantSummaryRow[];
  error?: string;
};

export function PosisiCabangPanel() {
  const [tanggalDari, setTanggalDari] = useState(todayISODate);
  const [tanggalSampai, setTanggalSampai] = useState(todayISODate);
  const [kodeCabang, setKodeCabang] = useState("");
  const [data, setData] = useState<PosisiResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function load() {
    if (!tanggalDari || !tanggalSampai) {
      setError("Isi Tanggal dari dan Tanggal sampai.");
      return;
    }
    if (tanggalDari > tanggalSampai) {
      setError("Tanggal dari tidak boleh melebihi Tanggal sampai.");
      return;
    }

    setError(null);
    startTransition(async () => {
      try {
        const params = new URLSearchParams({
          tanggalDari,
          tanggalSampai,
        });
        if (kodeCabang) params.set("kodeCabang", kodeCabang);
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

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-5 pb-12 pt-8 sm:px-8">
      <div>
        <Link
          href="/daily-activity"
          className="text-xs font-semibold tracking-wide text-[#007dff] uppercase"
        >
          ← Daily Report Activity
        </Link>
        <h1 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-[#003d79] sm:text-4xl">
          Posisi Cabang
        </h1>
      </div>

      <section className="rounded-[24px] bg-white p-5 shadow-[0_10px_40px_rgba(0,61,121,0.08)] sm:p-6">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block text-xs font-semibold text-[#5f6f7f]">
            Tanggal dari (DTD)
            <input
              type="date"
              value={tanggalDari}
              onChange={(e) => {
                setTanggalDari(e.target.value);
                setData(null);
              }}
              className="mt-1.5 w-full rounded-xl border border-[#d9e2f3] bg-[#f7fafc] px-3 py-2.5 text-sm text-[#1c2b3a] outline-none focus:border-[#007dff]"
            />
          </label>
          <label className="block text-xs font-semibold text-[#5f6f7f]">
            Tanggal sampai (DTD)
            <input
              type="date"
              value={tanggalSampai}
              onChange={(e) => {
                setTanggalSampai(e.target.value);
                setData(null);
              }}
              className="mt-1.5 w-full rounded-xl border border-[#d9e2f3] bg-[#f7fafc] px-3 py-2.5 text-sm text-[#1c2b3a] outline-none focus:border-[#007dff]"
            />
          </label>
          <label className="block text-xs font-semibold text-[#5f6f7f]">
            Cabang
            <select
              value={kodeCabang}
              onChange={(e) => {
                setKodeCabang(e.target.value);
                setData(null);
              }}
              className="mt-1.5 w-full rounded-xl border border-[#d9e2f3] bg-[#f7fafc] px-3 py-2.5 text-sm text-[#1c2b3a] outline-none focus:border-[#007dff]"
            >
              <option value="">Semua cabang</option>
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
              onClick={load}
              disabled={pending}
              className="w-full rounded-xl bg-[#007dff] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0066d6] disabled:opacity-60"
            >
              {pending ? "Memuat…" : "Tampilkan"}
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
          title={
            data.tanggalDari === data.tanggalSampai
              ? `Rekap Posisi Cabang per ${formatDateLongId(data.tanggalSampai)}`
              : `Rekap Posisi Cabang per ${formatDateLongId(data.tanggalDari)} – ${formatDateLongId(data.tanggalSampai)}`
          }
        />
      )}

      {!data && !pending && (
        <div className="rounded-[24px] border border-dashed border-[#b8c9dc] bg-white/60 px-6 py-12 text-center">
          <p className="font-[family-name:var(--font-display)] text-lg font-semibold text-[#003d79]">
            Belum ada data ditampilkan
          </p>
          <p className="mt-2 text-sm text-[#7a8a99]">
            Atur periode DTD dan cabang, lalu klik Tampilkan.
          </p>
        </div>
      )}
    </div>
  );
}
