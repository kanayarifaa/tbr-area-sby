"use client";

import { useEffect, useRef } from "react";
import { buildMerchantSummaryPreviewRows } from "@/lib/daily-report-excel";
import type { DailyReportRecord } from "@/lib/daily-report-api";
import { formatDateShortId } from "@/lib/daily-report-view";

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
  return formatDateShortId(date);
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
    <section className="rounded-[24px] bg-white p-3 shadow-[0_10px_40px_rgba(0,61,121,0.08)] sm:p-7">
      <div className="mb-3 px-0.5 sm:mb-4">
        <h3 className="font-[family-name:var(--font-display)] text-lg font-semibold text-[#1c2b3a] sm:text-xl">
          {title}
        </h3>
        {subtitle ? (
          <p className="mt-1 text-xs leading-relaxed text-[#7a8a99]">{subtitle}</p>
        ) : null}
        <p className="mt-2 text-[11px] font-medium text-[#007dff] sm:hidden">
          Geser tabel ke samping untuk melihat semua kolom →
        </p>
      </div>

      <div className="touch-scroll-x -mx-3 rounded-none border-y border-[#d9e2f3] sm:mx-0 sm:rounded-2xl sm:border">
        <table className="merchant-summary-table text-[11px] sm:text-xs">
          <thead>
            <tr>
              <th
                rowSpan={4}
                className="mst-kode sticky z-30 bg-[#203864] px-1.5 py-2 text-center text-[11px] leading-tight font-bold text-white sm:px-3 sm:py-3 sm:text-xs"
              >
                Kode
                <br />
                Unit
              </th>
              <th
                rowSpan={4}
                className="mst-cabang sticky z-30 bg-[#203864] px-2 py-2 text-center text-[11px] leading-tight font-bold text-white sm:px-3 sm:py-3 sm:text-xs"
              >
                Cabang
              </th>
              <th
                rowSpan={4}
                className="mst-kelas sticky z-30 border-r border-[#d9e2f3] bg-[#203864] px-1.5 py-2 text-center text-[11px] leading-tight font-bold text-white shadow-[4px_0_8px_rgba(0,61,121,0.12)] sm:px-3 sm:py-3 sm:text-xs"
              >
                Kelas
                <br />
                Cabang
              </th>
              <th
                colSpan={6}
                className="bg-[#203864] px-2 py-2 text-center font-bold text-white sm:px-3 sm:py-3"
              >
                Intensifikasi
              </th>
              <th
                colSpan={6}
                className="bg-[#FFD966] px-2 py-2 text-center font-bold text-black sm:px-3 sm:py-3"
              >
                Ekstensifikasi
              </th>
            </tr>
            <tr>
              <th
                colSpan={4}
                className="bg-[#203864] px-2 py-1.5 text-center font-semibold text-white sm:px-3 sm:py-2"
              >
                {dtdLabel}
              </th>
              <th
                colSpan={2}
                className="bg-[#203864] px-2 py-1.5 text-center font-semibold text-white sm:px-3 sm:py-2"
              >
                MTD
              </th>
              <th
                colSpan={4}
                className="bg-[#FFD966] px-2 py-1.5 text-center font-semibold text-black sm:px-3 sm:py-2"
              >
                {dtdLabel}
              </th>
              <th
                colSpan={2}
                className="bg-[#FFD966] px-2 py-1.5 text-center font-semibold text-black sm:px-3 sm:py-2"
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
                  className={`px-2 py-1.5 text-center font-semibold sm:px-3 sm:py-2 ${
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
              <th className="bg-[#203864] px-2 py-1.5 text-center font-semibold text-white sm:px-3 sm:py-2">
                Peningkatan EDC Optimal
              </th>
              <th className="bg-[#203864] px-2 py-1.5 text-center font-semibold text-white sm:px-3 sm:py-2">
                Penawaran Program
              </th>
              <th className="bg-[#203864] px-2 py-1.5 text-center font-semibold text-white sm:px-3 sm:py-2">
                Peningkatan USAK
              </th>
              <th className="bg-[#203864] px-2 py-1.5 text-center font-semibold text-white sm:px-3 sm:py-2">
                Penawaran Program
              </th>
              <th className="bg-[#203864] px-2 py-1.5 text-center font-semibold text-white sm:px-3 sm:py-2">
                EDC
              </th>
              <th className="bg-[#203864] px-2 py-1.5 text-center font-semibold text-white sm:px-3 sm:py-2">
                LVM
              </th>
              <th className="bg-[#FFD966] px-2 py-1.5 text-center font-semibold text-black sm:px-3 sm:py-2">
                GMM CAKRA
              </th>
              <th className="bg-[#FFD966] px-2 py-1.5 text-center font-semibold text-black sm:px-3 sm:py-2">
                AKUISISI SENATOR
              </th>
              <th className="bg-[#FFD966] px-2 py-1.5 text-center font-semibold text-black sm:px-3 sm:py-2">
                GMM CAKRA
              </th>
              <th className="bg-[#FFD966] px-2 py-1.5 text-center font-semibold text-black sm:px-3 sm:py-2">
                AKUISISI SENATOR
              </th>
              <th className="bg-[#FFD966] px-2 py-1.5 text-center font-semibold text-black sm:px-3 sm:py-2">
                EDC
              </th>
              <th className="bg-[#FFD966] px-2 py-1.5 text-center font-semibold text-black sm:px-3 sm:py-2">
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
                    className={`mst-kode sticky z-20 border-t border-[#d9e2f3] px-1.5 py-1.5 text-center font-semibold h-auto sm:px-3 sm:py-2 ${cellBg} ${
                      highlighted ? "text-[#003d79]" : ""
                    }`}
                  >
                    {row["Kode Unit"]}
                  </td>
                  <td
                    className={`mst-cabang sticky z-20 border-t border-[#d9e2f3] px-2 py-1.5 text-left font-semibold leading-snug h-auto sm:px-3 sm:py-2 ${cellBg} ${
                      highlighted ? "text-[#003d79]" : ""
                    }`}
                  >
                    {row.Cabang}
                  </td>
                  <td
                    className={`mst-kelas sticky z-20 border-t border-r border-[#d9e2f3] px-1.5 py-1.5 text-center shadow-[4px_0_8px_rgba(0,61,121,0.08)] h-auto sm:px-3 sm:py-2 ${cellBg}`}
                  >
                    {row["Kelas Cabang"]}
                  </td>
                  {MERCHANT_SUMMARY_METRIC_KEYS.map((key, index) => (
                    <td
                      key={key}
                      className={`border-t border-[#d9e2f3] px-2 py-1.5 text-center sm:px-3 sm:py-2 ${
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
              <td className="mst-kode sticky z-20 border-t-2 border-[#b88600] bg-[#FFC000] px-1.5 py-1.5 text-center font-bold sm:px-3 sm:py-2">
                142
              </td>
              <td className="mst-cabang sticky z-20 border-t-2 border-[#b88600] bg-[#FFC000] px-2 py-1.5 font-bold leading-snug sm:px-3 sm:py-2">
                AREA SURABAYA PEMUDA
              </td>
              <td className="mst-kelas sticky z-20 border-t-2 border-r border-[#b88600] bg-[#FFC000] px-1.5 py-1.5 text-center font-bold shadow-[4px_0_8px_rgba(0,61,121,0.08)] sm:px-3 sm:py-2">
                A.1
              </td>
              {MERCHANT_SUMMARY_METRIC_KEYS.map((key) => (
                <td
                  key={key}
                  className="border-t-2 border-[#b88600] bg-[#FFC000] px-2 py-1.5 text-center font-bold sm:px-3 sm:py-2"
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
