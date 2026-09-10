/**
 * Best Branch — highest total acquisition/input for today's WIB date.
 *
 * Counts (from actual Branch Reporting payload fields only):
 * - Tabungan: sum of hasilAkuisisi.* quantity fields
 * - Giro: hasilAkuisisi quantity
 * - Livin Next-G: hasilAkuisisiJumlah (when submitted)
 * - Merchant: 1 per Ekstensifikasi report with hasilKunjungan "Done"
 * - Pebisnis: 1 per report with akuisisiJenis set
 *
 * Area / non-master unit codes are excluded via BRANCH_CODES whitelist.
 *
 * Tie-break (deterministic):
 * 1. Prefer the branch whose first acquisition-contributing report today
 *    arrived earlier (created_at ASC) — “reached the lead earlier”.
 * 2. If still tied, prefer lower unit code (lexicographic).
 */

import {
  BRANCH_CODES,
  HASIL_AKUISISI_TABUNGAN_FIELDS,
  type BranchCode,
} from "@/lib/daily-report";
import type { DailyReportRecord } from "@/lib/daily-report-api";
import { BRANCH_INFO } from "@/lib/daily-report-branches";

export type BestBranchProductKey =
  | "Tabungan"
  | "Giro"
  | "Merchant"
  | "Pebisnis"
  | "Livin Next-G";

export type BestBranchBreakdownItem = {
  key: BestBranchProductKey;
  label: string;
  count: number;
};

export type BestBranchWinner = {
  kodeCabang: string;
  branchName: string;
  totalAkuisisi: number;
  breakdown: BestBranchBreakdownItem[];
  /** Earliest contributing report today (tie-break / “leading since”). */
  firstContributionAt: string;
  /** Latest contributing report today (for “Updated …” label). */
  lastContributionAt: string;
};

const PRODUCT_LABEL: Record<BestBranchProductKey, string> = {
  Tabungan: "Tabungan",
  Giro: "Giro",
  Merchant: "Merchant",
  Pebisnis: "Pebisnis",
  "Livin Next-G": "Livin Next-G",
};

const BREAKDOWN_ORDER: BestBranchProductKey[] = [
  "Tabungan",
  "Giro",
  "Merchant",
  "Pebisnis",
  "Livin Next-G",
];

function isMasterBranch(code: string): code is BranchCode {
  return (BRANCH_CODES as readonly string[]).includes(code);
}

function parseNonNegInt(raw: unknown): number {
  if (typeof raw === "number" && Number.isFinite(raw) && raw >= 0) {
    return Math.floor(raw);
  }
  if (typeof raw === "string") {
    const t = raw.trim();
    if (/^\d+$/.test(t)) return Number(t);
  }
  return 0;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

/**
 * Extract acquisition quantity contributed by a single valid report.
 * Returns 0 for invalid / non-acquisition / Area / unknown unit codes.
 */
export function acquisitionUnitsFromRecord(record: DailyReportRecord): {
  total: number;
  byProduct: Partial<Record<BestBranchProductKey, number>>;
} {
  if (!isMasterBranch(record.kode_cabang)) {
    return { total: 0, byProduct: {} };
  }

  const payload = asRecord(record.payload) || {};
  const byProduct: Partial<Record<BestBranchProductKey, number>> = {};

  switch (record.jenis_produk) {
    case "Tabungan": {
      const hasil = asRecord(payload.hasilAkuisisi) || {};
      let sum = 0;
      for (const field of HASIL_AKUISISI_TABUNGAN_FIELDS) {
        sum += parseNonNegInt(hasil[field.key]);
      }
      if (sum > 0) byProduct.Tabungan = sum;
      break;
    }
    case "Giro": {
      const giro = asRecord(payload.giro) || {};
      const n = parseNonNegInt(giro.hasilAkuisisi);
      if (n > 0) byProduct.Giro = n;
      break;
    }
    case "Livin Next-G": {
      const livin = asRecord(payload.livinNextG) || {};
      const n = parseNonNegInt(livin.hasilAkuisisiJumlah);
      if (n > 0) byProduct["Livin Next-G"] = n;
      break;
    }
    case "Merchant": {
      // Only completed ekstensi visits represent a merchant acquisition unit.
      const merchant = asRecord(payload.merchant) || {};
      const ekst = asRecord(payload.merchantEkstensifikasi) || {};
      if (
        merchant.jenisKunjungan === "Ekstensifikasi" &&
        ekst.hasilKunjungan === "Done"
      ) {
        byProduct.Merchant = 1;
      }
      break;
    }
    case "Pebisnis": {
      const pebisnis = asRecord(payload.pebisnis) || {};
      if (
        typeof pebisnis.akuisisiJenis === "string" &&
        pebisnis.akuisisiJenis.trim() !== ""
      ) {
        byProduct.Pebisnis = 1;
      }
      break;
    }
    default:
      break;
  }

  const total = Object.values(byProduct).reduce(
    (sum, n) => sum + (n || 0),
    0,
  );
  return { total, byProduct };
}

type BranchScore = {
  kodeCabang: string;
  total: number;
  byProduct: Partial<Record<BestBranchProductKey, number>>;
  firstContributionAt: string;
  lastContributionAt: string;
};

/**
 * Rank branches for a WIB calendar day from already-filtered daily_reports rows.
 * Caller should pass records where tanggal_kunjungan === today (WIB).
 */
export function computeBestBranch(
  todayRecords: DailyReportRecord[],
): BestBranchWinner | null {
  const scores = new Map<string, BranchScore>();

  for (const record of todayRecords) {
    if (!isMasterBranch(record.kode_cabang)) continue;

    const { total, byProduct } = acquisitionUnitsFromRecord(record);
    if (total <= 0) continue;

    const existing = scores.get(record.kode_cabang);
    if (!existing) {
      scores.set(record.kode_cabang, {
        kodeCabang: record.kode_cabang,
        total,
        byProduct: { ...byProduct },
        firstContributionAt: record.created_at,
        lastContributionAt: record.created_at,
      });
      continue;
    }

    existing.total += total;
    for (const [key, value] of Object.entries(byProduct) as [
      BestBranchProductKey,
      number,
    ][]) {
      existing.byProduct[key] = (existing.byProduct[key] || 0) + value;
    }
    if (record.created_at < existing.firstContributionAt) {
      existing.firstContributionAt = record.created_at;
    }
    if (record.created_at > existing.lastContributionAt) {
      existing.lastContributionAt = record.created_at;
    }
  }

  if (scores.size === 0) return null;

  const ranked = [...scores.values()].sort((a, b) => {
    if (b.total !== a.total) return b.total - a.total;
    // Tie-break 1: earlier first contribution today
    if (a.firstContributionAt !== b.firstContributionAt) {
      return a.firstContributionAt.localeCompare(b.firstContributionAt);
    }
    // Tie-break 2: lower unit code
    return a.kodeCabang.localeCompare(b.kodeCabang);
  });

  const winner = ranked[0]!;
  if (winner.total <= 0) return null;

  const breakdown: BestBranchBreakdownItem[] = BREAKDOWN_ORDER.filter(
    (key) => (winner.byProduct[key] || 0) > 0,
  ).map((key) => ({
    key,
    label: PRODUCT_LABEL[key],
    count: winner.byProduct[key] || 0,
  }));

  return {
    kodeCabang: winner.kodeCabang,
    branchName: BRANCH_INFO[winner.kodeCabang]?.name || winner.kodeCabang,
    totalAkuisisi: winner.total,
    breakdown,
    firstContributionAt: winner.firstContributionAt,
    lastContributionAt: winner.lastContributionAt,
  };
}
