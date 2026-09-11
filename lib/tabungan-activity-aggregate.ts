/**
 * Aggregate Tabungan actuals from Branch Reporting using effectiveReportingDate.
 */

import type { DailyReportRecord } from "@/lib/daily-report-api";
import {
  HASIL_AKUISISI_TABUNGAN_FIELDS,
  JENIS_TABUNGAN,
  type JenisTabungan,
} from "@/lib/daily-report";
import { effectiveReportingDate } from "@/lib/effective-reporting-date";

export type TabunganCategories = Record<JenisTabungan, number>;

export type TabunganActualBundle = {
  /** report enriched with effectiveReportingDate */
  reports: Array<DailyReportRecord & { effectiveReportingDate: string }>;
};

function asRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

/** Sum all hasilAkuisisi quantity fields for one submission (0 is valid). */
export function unitsFromHasil(hasil: Record<string, unknown>): number {
  let sum = 0;
  for (const field of HASIL_AKUISISI_TABUNGAN_FIELDS) {
    const v = hasil[field.key];
    if (v == null || v === "") continue;
    const n = typeof v === "number" ? v : Number(String(v).trim());
    if (Number.isFinite(n)) sum += n;
  }
  return sum;
}

export function emptyCategories(): TabunganCategories {
  return {
    Payroll: 0,
    Pebisnis: 0,
    Prioritas: 0,
    Individual: 0,
  };
}

export function totalCategories(cats: TabunganCategories): number {
  return cats.Payroll + cats.Pebisnis + cats.Prioritas + cats.Individual;
}

export function enrichWithEffectiveDate(
  records: DailyReportRecord[],
): TabunganActualBundle["reports"] {
  return records
    .filter((r) => r.jenis_produk === "Tabungan")
    .map((r) => ({
      ...r,
      effectiveReportingDate: effectiveReportingDate(r.created_at),
    }));
}

/**
 * Category actual = sum of all hasilAkuisisi units on submissions whose
 * jenisTabungan matches the category (matches Dashboard SUMIFS-by-jenis pattern).
 * Multiple submissions are ADDITIVE.
 */
export function aggregateCategories(
  reports: TabunganActualBundle["reports"],
  opts: {
    kodeCabang: string;
    dateFrom: string;
    dateTo: string;
  },
): TabunganCategories {
  const out = emptyCategories();
  for (const report of reports) {
    if (report.kode_cabang !== opts.kodeCabang) continue;
    const d = report.effectiveReportingDate;
    if (d < opts.dateFrom || d > opts.dateTo) continue;
    const payload = asRecord(report.payload);
    const tabungan = asRecord(payload.tabungan);
    const jenis = String(tabungan.jenisTabungan || "") as JenisTabungan;
    if (!(JENIS_TABUNGAN as readonly string[]).includes(jenis)) continue;
    const hasil = asRecord(payload.hasilAkuisisi);
    out[jenis] += unitsFromHasil(hasil);
  }
  return out;
}

/** Total realisasi for a branch over an effective-date range (all categories). */
export function aggregateTotal(
  reports: TabunganActualBundle["reports"],
  opts: { kodeCabang: string; dateFrom: string; dateTo: string },
): number {
  return totalCategories(aggregateCategories(reports, opts));
}

export function aggregateTotalOnDate(
  reports: TabunganActualBundle["reports"],
  kodeCabang: string,
  date: string,
): number {
  return aggregateTotal(reports, {
    kodeCabang,
    dateFrom: date,
    dateTo: date,
  });
}

export function filterReportsByEffectiveRange(
  reports: TabunganActualBundle["reports"],
  dateFrom: string,
  dateTo: string,
): TabunganActualBundle["reports"] {
  return reports.filter(
    (r) =>
      r.effectiveReportingDate >= dateFrom &&
      r.effectiveReportingDate <= dateTo,
  );
}
