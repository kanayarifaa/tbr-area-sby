/**
 * Self-test for Activity Tabungan calendar + 19:00 WIB cutoff.
 * Run: node --import tsx scripts/tabungan-calendar-selftest.ts
 * or: npx tsx scripts/tabungan-calendar-selftest.ts
 */

import { effectiveReportingDate } from "../lib/effective-reporting-date";
import {
  buildMonthWeeks,
  findWeekForDate,
  weekDaysThroughAsOf,
} from "../lib/tabungan-week-calendar";
import {
  aggregateCategories,
  enrichWithEffectiveDate,
  totalCategories,
  unitsFromHasil,
} from "../lib/tabungan-activity-aggregate";
import type { DailyReportRecord } from "../lib/daily-report-api";

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg);
}

function eq(a: unknown, b: unknown, msg: string) {
  if (a !== b) throw new Error(`${msg}: expected ${b}, got ${a}`);
}

// --- Cutoff ---
eq(
  effectiveReportingDate("2026-09-08T11:59:00.000Z"), // 18:59 WIB
  "2026-09-08",
  "18:59 same day",
);
eq(
  effectiveReportingDate("2026-09-08T12:00:00.000Z"), // 19:00 WIB
  "2026-09-08",
  "19:00 same day",
);
eq(
  effectiveReportingDate("2026-09-08T12:01:00.000Z"), // 19:01 WIB
  "2026-09-09",
  "19:01 next day",
);
eq(
  effectiveReportingDate("2026-09-08T16:59:00.000Z"), // 23:59 WIB
  "2026-09-09",
  "23:59 next day",
);
eq(
  effectiveReportingDate("2026-09-11T12:01:00.000Z"), // Fri 19:01 → Sat
  "2026-09-12",
  "Fri 19:01 → Sat Week3",
);
eq(
  effectiveReportingDate("2026-09-30T12:01:00.000Z"), // 30 Sep 19:01 → 1 Oct
  "2026-10-01",
  "month-end 19:01",
);
eq(
  effectiveReportingDate("2026-12-31T12:01:00.000Z"),
  "2027-01-01",
  "year-end 19:01",
);

// --- September 2026 weeks (example only) ---
const sep = buildMonthWeeks(2026, 9);
eq(sep.length, 5, "Sep 2026 has 5 weeks");
eq(sep[0].start, "2026-09-01", "W1 start");
eq(sep[0].end, "2026-09-04", "W1 end");
eq(sep[1].start, "2026-09-05", "W2 start");
eq(sep[1].end, "2026-09-11", "W2 end");
eq(sep[2].start, "2026-09-12", "W3 start");
eq(sep[4].end, "2026-09-30", "W5 end");

const w2 = findWeekForDate(sep, "2026-09-08");
assert(w2?.weekNumber === 2, "8 Sep in week 2");
eq(
  weekDaysThroughAsOf(w2!, "2026-09-08").join(","),
  "2026-09-05,2026-09-06,2026-09-07,2026-09-08",
  "week2 through 8 Sep",
);

// Month where 1st is Friday
const may2026 = buildMonthWeeks(2026, 5); // 1 May 2026 = Friday
eq(may2026[0].start, "2026-05-01", "Fri 1st W1 start");
eq(may2026[0].end, "2026-05-01", "Fri 1st W1 end same day");

// Month where 1st is Saturday
const aug2026 = buildMonthWeeks(2026, 8); // 1 Aug 2026 = Saturday
eq(aug2026[0].start, "2026-08-01", "Sat 1st W1 start");
eq(aug2026[0].end, "2026-08-07", "Sat 1st W1 ends next Friday");

// Feb leap
const feb2024 = buildMonthWeeks(2024, 2);
eq(feb2024[feb2024.length - 1].end, "2024-02-29", "leap feb end");
const feb2025 = buildMonthWeeks(2025, 2);
eq(feb2025[feb2025.length - 1].end, "2025-02-28", "non-leap feb end");

// Aggregation additive + zero
eq(unitsFromHasil({ tabPayroll: 0, tabReguler: 0 }), 0, "zero valid");
eq(unitsFromHasil({ tabPayroll: 10, tabNow: 5 }), 15, "sum fields");

const fake: DailyReportRecord[] = [
  {
    id: "1",
    created_at: "2026-09-08T11:00:00.000Z", // 18:00 WIB
    kode_cabang: "14200",
    tanggal_kunjungan: "2026-09-08",
    jenis_produk: "Tabungan",
    payload: {
      tabungan: { jenisTabungan: "Payroll" },
      hasilAkuisisi: { tabPayroll: 10 },
    },
    bukti_paths: [],
    bukti_names: [],
    bukti: [],
  },
  {
    id: "2",
    created_at: "2026-09-08T11:30:00.000Z",
    kode_cabang: "14200",
    tanggal_kunjungan: "2026-09-08",
    jenis_produk: "Tabungan",
    payload: {
      tabungan: { jenisTabungan: "Payroll" },
      hasilAkuisisi: { tabPayroll: 5 },
    },
    bukti_paths: [],
    bukti_names: [],
    bukti: [],
  },
  {
    id: "3",
    created_at: "2026-09-08T12:01:00.000Z", // 19:01 → 9 Sep
    kode_cabang: "14200",
    tanggal_kunjungan: "2026-09-08",
    jenis_produk: "Tabungan",
    payload: {
      tabungan: { jenisTabungan: "Individual" },
      hasilAkuisisi: { tabReguler: 3 },
    },
    bukti_paths: [],
    bukti_names: [],
    bukti: [],
  },
];

const enriched = enrichWithEffectiveDate(fake);
const cats8 = aggregateCategories(enriched, {
  kodeCabang: "14200",
  dateFrom: "2026-09-08",
  dateTo: "2026-09-08",
});
eq(cats8.Payroll, 15, "additive payroll 10+5");
eq(cats8.Individual, 0, "19:01 not in 8 Sep");
eq(totalCategories(cats8), 15, "total 8 Sep");

const cats9 = aggregateCategories(enriched, {
  kodeCabang: "14200",
  dateFrom: "2026-09-09",
  dateTo: "2026-09-09",
});
eq(cats9.Individual, 3, "rolls to 9 Sep");

console.log("tabungan-calendar-selftest: OK");
