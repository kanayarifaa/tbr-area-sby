"use client";

import { useEffect, useRef } from "react";
import { buildMerchantSummaryPreviewRows } from "@/lib/daily-report-excel";
import type { DailyReportRecord } from "@/lib/daily-report-api";

export const MERCHANT_SUMMARY_METRIC_KEYS = [
  "Peningkatan EDC Optimal",
  "Penawaran Program EDC",
  "Peningkatan USAK",
  "Penawaran Program LVM",
  "MTD EDC",
  "MTD LVM",
  "GMM Cakra EDC",
  "Akuisisi Senator EDC",
  "GMM Cakra LVM",
  "Akuisisi Senator LVM",
  "MTD Ekstensifikasi EDC",
  "MTD Ekstensifikasi LVM",
] as const;

export type MerchantSummaryRow = Record<string, string | number>;

function previewDate(date: string) {
  if (!date) return "—";
  return new Date(`${date}T00:00:00`).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function MerchantSummaryTable({
  rows,
  tanggalDari,
  tanggalSampai,
  title = "Rekap Merchant DTD + MTD",
  subtitle,
  highlightKodeCabang,
}: {
  rows: MerchantSummaryRow[];
  tanggalDari: string;
  tanggalSampai: string;
  title?: string;
  subtitle?: string;
  highlightKodeCabang?: string;
}) {
  const highlightRef = useRef<HTMLTableRowElement | null>(null);

  useEffect(() => {
    if (!highlightKodeCabang || !highlightRef.current) return;
    highlightRef.current.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }, [highlightKodeCabang, rows]);

  const total = MERCHANT_SUMMARY_METRIC_KEYS.reduce(
    (result, key) => {
      result[key] = rows.reduce((sum, row) => sum + Number(row[key] || 0), 0);
      return result;
    },
    {} as Record<(typeof MERCHANT_SUMMARY_METRIC_KEYS)[number], number>,
  );

  const dtdLabel =
    tanggalDari && tanggalSampai
      ? `${previewDate(tanggalDari)} — ${previewDate(tanggalSampai)}`
      : "DTD";

  return (
    <section className="rounded-[24px] bg-white p-4 shadow-[0_10px_40px_rgba(0,61,121,0.08)] sm:p-7">
      <div className="mb-4">
        <h3 className="font-[family-name:var(--font-display)] text-xl font-semibold text-[#1c2b3a]">
          {title}
        </h3>
        {subtitle ? (
          <p className="mt-1 text-xs leading-relaxed text-[#7a8a99]">{subtitle}</p>
        ) : null}
        <p className="mt-2 text-xs font-medium text-[#007dff] sm:hidden">
          Geser tabel ke samping untuk melihat semua kolom →
        </p>
      </div>

      <div className="touch-scroll-x -mx-4 rounded-none border-y border-[#d9e2f3] sm:mx-0 sm:rounded-2xl sm:border">
        <table className="min-w-[1280px] border-separate border-spacing-0 text-xs">
          <thead>
            <tr>
              <th
                rowSpan={4}
                className="sticky left-0 z-30 w-[72px] min-w-[72px] max-w-[72px] bg-[#203864] px-3 py-3 text-center font-bold text-white"
              >
                Kode Unit
              </th>
              <th
                rowSpan={4}
                className="sticky left-[72px] z-30 w-[200px] min-w-[200px] max-w-[240px] bg-[#203864] px-3 py-3 text-center font-bold text-white"
              >
                Cabang
              </th>
              <th
                rowSpan={4}
                className="sticky left-[272px] z-30 w-[88px] min-w-[88px] max-w-[88px] border-r border-[#d9e2f3] bg-[#203864] px-3 py-3 text-center font-bold text-white shadow-[4px_0_8px_rgba(0,61,121,0.12)]"
              >
                Kelas Cabang
              </th>
              <th
                colSpan={6}
                className="bg-[#203864] px-3 py-3 text-center font-bold text-white"
              >
                Intensifikasi
              </th>
              <th
                colSpan={6}
                className="bg-[#FFD966] px-3 py-3 text-center font-bold text-black"
              >
                Ekstensifikasi
              </th>
            </tr>
            <tr>
              <th
                colSpan={4}
                className="bg-[#203864] px-3 py-2 text-center font-semibold text-white"
              >
                {dtdLabel}
              </th>
              <th
                colSpan={2}
                className="bg-[#203864] px-3 py-2 text-center font-semibold text-white"
              >
                MTD
              </th>
              <th
                colSpan={4}
                className="bg-[#FFD966] px-3 py-2 text-center font-semibold text-black"
              >
                {dtdLabel}
              </th>
              <th
                colSpan={2}
                className="bg-[#FFD966] px-3 py-2 text-center font-semibold text-black"
              >
                MTD
              </th>
            </tr>
            <tr>
              {[
                "EDC",
                "EDC",
                "LVM",
                "LVM",
                "EDC",
                "LVM",
                "EDC",
                "EDC",
                "LVM",
                "LVM",
                "EDC",
                "LVM",
              ].map((label, index) => (
                <th
                  key={`${label}-${index}`}
                  className={`px-3 py-2 text-center font-semibold ${
                    index < 6
                      ? "bg-[#203864] text-white"
                      : "bg-[#FFD966] text-black"
                  }`}
                >
                  {label}
                </th>
              ))}
            </tr>
            <tr>
              <th className="bg-[#203864] px-3 py-2 text-center font-semibold text-white">
                Peningkatan EDC Optimal
              </th>
              <th className="bg-[#203864] px-3 py-2 text-center font-semibold text-white">
                Penawaran Program
              </th>
              <th className="bg-[#203864] px-3 py-2 text-center font-semibold text-white">
                Peningkatan USAK
              </th>
              <th className="bg-[#203864] px-3 py-2 text-center font-semibold text-white">
                Penawaran Program
              </th>
              <th className="bg-[#203864] px-3 py-2 text-center font-semibold text-white">
                EDC
              </th>
              <th className="bg-[#203864] px-3 py-2 text-center font-semibold text-white">
                LVM
              </th>
              <th className="bg-[#FFD966] px-3 py-2 text-center font-semibold text-black">
                GMM CAKRA
              </th>
              <th className="bg-[#FFD966] px-3 py-2 text-center font-semibold text-black">
                AKUISISI SENATOR
              </th>
              <th className="bg-[#FFD966] px-3 py-2 text-center font-semibold text-black">
                GMM CAKRA
              </th>
              <th className="bg-[#FFD966] px-3 py-2 text-center font-semibold text-black">
                AKUISISI SENATOR
              </th>
              <th className="bg-[#FFD966] px-3 py-2 text-center font-semibold text-black">
                EDC
              </th>
              <th className="bg-[#FFD966] px-3 py-2 text-center font-semibold text-black">
                LVM
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const unit = String(row["Kode Unit"]);
              const highlighted =
                Boolean(highlightKodeCabang) &&
                unit === String(highlightKodeCabang);
              const cellBg = highlighted ? "bg-[#d7ebfb]" : "bg-white";
              return (
                <tr
                  key={unit}
                  ref={highlighted ? highlightRef : undefined}
                  data-branch-code={unit}
                  className={highlighted ? "ring-2 ring-inset ring-[#007dff]" : undefined}
                >
                  <td
                    className={`sticky left-0 z-20 w-[72px] min-w-[72px] max-w-[72px] border-t border-[#d9e2f3] px-3 py-2 text-center font-semibold ${cellBg} ${
                      highlighted ? "text-[#003d79]" : ""
                    }`}
                  >
                    {row["Kode Unit"]}
                  </td>
                  <td
                    className={`sticky left-[72px] z-20 w-[200px] min-w-[200px] max-w-[240px] border-t border-[#d9e2f3] px-3 py-2 text-left font-semibold leading-snug break-words ${cellBg} ${
                      highlighted ? "text-[#003d79]" : ""
                    }`}
                    title={String(row.Cabang || "")}
                  >
                    {row.Cabang}
                  </td>
                  <td
                    className={`sticky left-[272px] z-20 w-[88px] min-w-[88px] max-w-[88px] border-t border-r border-[#d9e2f3] px-3 py-2 text-center shadow-[4px_0_8px_rgba(0,61,121,0.08)] ${cellBg}`}
                  >
                    {row["Kelas Cabang"]}
                  </td>
                  {MERCHANT_SUMMARY_METRIC_KEYS.map((key, index) => (
                    <td
                      key={key}
                      className={`border-t border-[#d9e2f3] px-3 py-2 text-center ${
                        highlighted
                          ? "bg-[#e8f3ff]"
                          : index < 6
                            ? "bg-[#f5f8fc]"
                            : "bg-[#fffaf0]"
                      }`}
                    >
                      {row[key]}
                    </td>
                  ))}
                </tr>
              );
            })}
            <tr>
              <td className="sticky left-0 z-20 w-[72px] min-w-[72px] max-w-[72px] border-t-2 border-[#b88600] bg-[#FFC000] px-3 py-2 text-center font-bold">
                142
              </td>
              <td className="sticky left-[72px] z-20 w-[200px] min-w-[200px] max-w-[240px] border-t-2 border-[#b88600] bg-[#FFC000] px-3 py-2 font-bold leading-snug break-words">
                AREA SURABAYA PEMUDA
              </td>
              <td className="sticky left-[272px] z-20 w-[88px] min-w-[88px] max-w-[88px] border-t-2 border-r border-[#b88600] bg-[#FFC000] px-3 py-2 text-center font-bold shadow-[4px_0_8px_rgba(0,61,121,0.08)]">
                A.1
              </td>
              {MERCHANT_SUMMARY_METRIC_KEYS.map((key) => (
                <td
                  key={key}
                  className="border-t-2 border-[#b88600] bg-[#FFC000] px-3 py-2 text-center font-bold"
                >
                  {total[key]}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** Helper untuk admin: build rows dari records lalu render tabel yang sama. */
export function MerchantExcelPreview({
  dtdRecords,
  mtdRecords,
  tanggalDari,
  tanggalSampai,
  kodeCabang,
}: {
  dtdRecords: DailyReportRecord[];
  mtdRecords: DailyReportRecord[];
  tanggalDari: string;
  tanggalSampai: string;
  kodeCabang: string;
}) {
  const rows = buildMerchantSummaryPreviewRows(dtdRecords, mtdRecords, {
    kodeCabang: kodeCabang || undefined,
  });

  return (
    <MerchantSummaryTable
      rows={rows}
      tanggalDari={tanggalDari}
      tanggalSampai={tanggalSampai}
      title="Preview Excel Rekap Merchant"
      subtitle={`Struktur sama dengan Excel admin. DTD: ${tanggalDari && tanggalSampai ? `${tanggalDari} — ${tanggalSampai}` : "—"}. MTD: tanggal 1 sampai tanggal akhir yang dipilih.`}
    />
  );
}
