/**
 * Build Activity Tabungan Excel from the canonical workbook template.
 *
 * ACTUAL  = Branch Reporting (Product Tabungan) via effectiveReportingDate
 * TARGET  = Admin monthly Target Excel (per YYYY-MM period)
 * TEMPLATE = templates/tabungan-activity-template.xlsx (structure preserved)
 */

import path from "node:path";
import ExcelJS from "exceljs";
import type { DailyReportRecord } from "@/lib/daily-report-api";
import {
  aggregateCategories,
  aggregateTotal,
  enrichWithEffectiveDate,
  filterReportsByEffectiveRange,
  totalCategories,
} from "@/lib/tabungan-activity-aggregate";
import {
  targetRowsToMap,
  type TabunganTargetRow,
} from "@/lib/tabungan-target-reference";
import {
  buildMonthWeeksFromDate,
  findWeekForDate,
  monthStartDate,
  previousCalendarMonth,
  weekDaysThroughAsOf,
} from "@/lib/tabungan-week-calendar";
import { getWIBDate, shiftWIBDate } from "@/lib/wib";

const TEMPLATE_REL = path.join(
  "templates",
  "tabungan-activity-template.xlsx",
);

const DASH_OLD = "Dashboard v2";
const DASH_NEW = "Dashboard";

function asRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

function str(value: unknown): string {
  return value == null ? "" : String(value);
}

function wibDateValue(isoDate: string): Date {
  return new Date(`${isoDate}T12:00:00+07:00`);
}

function cellFormulaText(value: ExcelJS.CellValue): string | null {
  if (typeof value === "string" && value.startsWith("=")) return value.slice(1);
  if (value && typeof value === "object" && "formula" in value) {
    const f = (value as { formula?: string }).formula;
    return typeof f === "string" ? f : null;
  }
  return null;
}

function setFormula(
  cell: ExcelJS.Cell,
  formula: string,
  result?: string | number | boolean | Date,
) {
  cell.value =
    result === undefined || result === null
      ? { formula }
      : { formula, result };
}

function clearSheetDataRows(sheet: ExcelJS.Worksheet, headerRows = 1) {
  for (let r = headerRows + 1; r <= sheet.rowCount; r++) {
    sheet.getRow(r).eachCell({ includeEmpty: true }, (cell) => {
      cell.value = null;
    });
  }
}

function renameDashboardSheet(workbook: ExcelJS.Workbook) {
  const dash = workbook.getWorksheet(DASH_OLD);
  if (dash) dash.name = DASH_NEW;

  // Rewrite formula references Dashboard v2 → Dashboard across all sheets
  for (const sheet of workbook.worksheets) {
    sheet.eachRow((row) => {
      row.eachCell({ includeEmpty: false }, (cell) => {
        const formula = cellFormulaText(cell.value);
        if (!formula || !formula.includes(DASH_OLD)) return;
        const next = formula.replaceAll(`'${DASH_OLD}'`, `'${DASH_NEW}'`);
        const prev = cell.value;
        const result =
          prev && typeof prev === "object" && "result" in prev
            ? (prev as { result?: string | number | boolean | Date }).result
            : undefined;
        setFormula(cell, next, result);
      });
    });
  }
}

function writeDetailSheet(
  sheet: ExcelJS.Worksheet | undefined,
  reports: ReturnType<typeof enrichWithEffectiveDate>,
  opts: { writeDayColumn: boolean },
) {
  if (!sheet) return;
  clearSheetDataRows(sheet, 1);
  let r = 2;
  for (const record of reports) {
    const payload = asRecord(record.payload);
    const tabungan = asRecord(payload.tabungan);
    const hasil = asRecord(payload.hasilAkuisisi);
    const activity =
      tabungan.activity === "Other"
        ? `Other: ${str(tabungan.activityOther)}`
        : str(tabungan.activity);
    const visit = wibDateValue(record.effectiveReportingDate);
    const day = Number(record.effectiveReportingDate.slice(8, 10));

    sheet.getCell(r, 1).value = visit;
    sheet.getCell(r, 2).value = record.kode_cabang;
    sheet.getCell(r, 3).value = visit;
    sheet.getCell(r, 4).value = str(tabungan.namaTempat);
    sheet.getCell(r, 5).value = Number(hasil.tabPayroll) || 0;
    sheet.getCell(r, 6).value = (record.bukti_names || []).join(", ");
    sheet.getCell(r, 7).value = "";
    sheet.getCell(r, 8).value = record.jenis_produk;
    sheet.getCell(r, 9).value = str(tabungan.jenisTabungan);
    sheet.getCell(r, 10).value = Number(hasil.tabReguler) || 0;
    sheet.getCell(r, 11).value = Number(hasil.tabNow) || 0;
    sheet.getCell(r, 12).value = Number(hasil.tabBisnis) || 0;
    sheet.getCell(r, 13).value = Number(hasil.tabSimpel) || 0;
    sheet.getCell(r, 14).value = Number(hasil.tabMulticurrency) || 0;
    sheet.getCell(r, 15).value = Number(hasil.tabRencana) || 0;
    sheet.getCell(r, 19).value = str(tabungan.nomorRekening);
    sheet.getCell(r, 21).value = activity;
    sheet.getCell(r, 22).value = str(tabungan.sektorBidangUsaha);
    if (opts.writeDayColumn) {
      setFormula(sheet.getCell(r, 24), `DAY(A${r})`, day);
    }
    r += 1;
  }
}

function listBranchRows(dash: ExcelJS.Worksheet): number[] {
  const rows: number[] = [];
  for (let r = 9; r <= dash.rowCount; r++) {
    const code = dash.getCell(r, 1).value;
    if (code == null || code === "" || String(code).toLowerCase() === "total") {
      continue;
    }
    rows.push(r);
  }
  return rows;
}

function populateDashboard(
  dash: ExcelJS.Worksheet,
  opts: {
    asOf: string;
    reports: ReturnType<typeof enrichWithEffectiveDate>;
    targets: Map<string, TabunganTargetRow>;
  },
) {
  const { asOf, reports, targets } = opts;
  const [year, month] = asOf.split("-").map(Number);
  const weeks = buildMonthWeeksFromDate(asOf);
  const currentWeek = findWeekForDate(weeks, asOf);
  if (!currentWeek) {
    throw new Error("Tanggal as-of tidak masuk kalender minggu bulan ini.");
  }
  const week1 = weeks[0];
  const prev = previousCalendarMonth(asOf);
  const monthStart = monthStartDate(year, month);

  // Title — match canonical "08 September 2026" day padding
  const [yy, mm, dd] = asOf.split("-").map(Number);
  const monthNames = [
    "Januari",
    "Februari",
    "Maret",
    "April",
    "Mei",
    "Juni",
    "Juli",
    "Agustus",
    "September",
    "Oktober",
    "November",
    "Desember",
  ];
  const title = `Activity Tabungan, ${String(dd).padStart(2, "0")} ${monthNames[mm - 1]} ${yy}`;
  dash.getCell("A1").value = title;

  // Previous month header (col D rows 3-7)
  for (const r of [3, 4, 5, 6, 7]) {
    const cell = dash.getCell(r, 4);
    if (cell.value instanceof Date || typeof cell.value === "string") {
      cell.value = prev.label;
    }
  }

  // Week 1 / current-week labels
  for (const r of [3, 4]) {
    for (let c = 5; c <= 12; c++) {
      const cell = dash.getCell(r, c);
      if (typeof cell.value === "string" && cell.value.includes("Week")) {
        cell.value = `Week ${week1.weekNumber}`;
      }
    }
    for (let c = 21; c <= 32; c++) {
      const cell = dash.getCell(r, c);
      if (typeof cell.value === "string" && cell.value.includes("Week")) {
        cell.value = `Week ${currentWeek.weekNumber}`;
      }
    }
  }

  // Daily strip: up to 3 days in current week strictly before asOf
  const daysInWeek = weekDaysThroughAsOf(currentWeek, asOf);
  const priorDays = daysInWeek.filter((d) => d < asOf);
  const dailyTotals = priorDays.slice(-3); // M N O
  while (dailyTotals.length < 3) dailyTotals.unshift(""); // pad left if fewer

  for (let i = 0; i < 3; i++) {
    const iso = dailyTotals[i];
    for (const r of [3, 4, 5, 6, 7]) {
      const cell = dash.getCell(r, 13 + i); // M N O
      if (iso) {
        if (cell.value instanceof Date || r <= 4) {
          cell.value = wibDateValue(iso);
        }
      }
    }
  }
  // As-of detailed day headers P-T (rows 3-4)
  for (const r of [3, 4]) {
    for (let c = 16; c <= 20; c++) {
      const cell = dash.getCell(r, c);
      if (cell.value instanceof Date) cell.value = wibDateValue(asOf);
    }
  }

  const branchRows = listBranchRows(dash);
  for (const r of branchRows) {
    const kode = String(dash.getCell(r, 1).value ?? "").trim();
    if (!kode) continue;
    const target = targets.get(kode);

    // D — previous month total realisasi
    dash.getCell(r, 4).value = aggregateTotal(reports, {
      kodeCabang: kode,
      dateFrom: prev.start,
      dateTo: prev.end,
    });

    // Week 1 category actuals E-H (replace external VLOOKUP)
    const w1End = week1.end < asOf ? week1.end : asOf;
    const w1Cats = aggregateCategories(reports, {
      kodeCabang: kode,
      dateFrom: week1.start,
      dateTo: w1End,
    });
    dash.getCell(r, 5).value = w1Cats.Payroll;
    dash.getCell(r, 6).value = w1Cats.Pebisnis;
    dash.getCell(r, 7).value = w1Cats.Prioritas;
    dash.getCell(r, 8).value = w1Cats.Individual;
    // I = SUM(E:H) — keep formula
    setFormula(dash.getCell(r, 9), `SUM(E${r}:H${r})`, totalCategories(w1Cats));

    // J — Week 1 target (not missing→0)
    const w1Target = target?.weeks[1];
    if (w1Target == null) {
      dash.getCell(r, 10).value = null;
    } else {
      dash.getCell(r, 10).value = w1Target;
    }
    // K % Achv, L GAP — keep formulas
    setFormula(dash.getCell(r, 11), `IF(J${r}=0,0,I${r}/J${r})`);
    setFormula(dash.getCell(r, 12), `I${r}-J${r}`);

    // M N O — daily totals for prior days in current week
    for (let i = 0; i < 3; i++) {
      const iso = dailyTotals[i];
      const cell = dash.getCell(r, 13 + i);
      if (!iso) {
        cell.value = null;
      } else {
        cell.value = aggregateTotalOnDateSafe(reports, kode, iso);
      }
    }

    // P-S as-of category breakdown, T = sum — use formulas against Detail DTD when possible
    // Write values for reliability (Detail DTD still populated for transparency)
    const asOfCats = aggregateCategories(reports, {
      kodeCabang: kode,
      dateFrom: asOf,
      dateTo: asOf,
    });
    dash.getCell(r, 16).value = asOfCats.Payroll;
    dash.getCell(r, 17).value = asOfCats.Pebisnis;
    dash.getCell(r, 18).value = asOfCats.Prioritas;
    dash.getCell(r, 19).value = asOfCats.Individual;
    setFormula(
      dash.getCell(r, 20),
      `SUM(P${r}:S${r})`,
      totalCategories(asOfCats),
    );

    // Current week summary AC = M+N+O+T, AD = current week target
    const weekRealisasi =
      (Number(dash.getCell(r, 13).value) || 0) +
      (Number(dash.getCell(r, 14).value) || 0) +
      (Number(dash.getCell(r, 15).value) || 0) +
      totalCategories(asOfCats);
    setFormula(dash.getCell(r, 29), `SUM(M${r},N${r},O${r},T${r})`, weekRealisasi);

    const curWeekTarget = target?.weeks[currentWeek.weekNumber];
    if (curWeekTarget == null) {
      dash.getCell(r, 30).value = null;
    } else {
      dash.getCell(r, 30).value = curWeekTarget;
    }
    setFormula(dash.getCell(r, 31), `IF(AD${r}=0,0,AC${r}/AD${r})`);
    setFormula(dash.getCell(r, 32), `AC${r}-AD${r}`);

    // AV DTD target, AW %Achv, AX GAP
    if (target?.dtd == null) {
      dash.getCell(r, 48).value = null;
    } else {
      dash.getCell(r, 48).value = target.dtd;
    }
    setFormula(dash.getCell(r, 49), `IF(AV${r}=0,0,T${r}/AV${r})`);
    setFormula(dash.getCell(r, 50), `T${r}-AV${r}`);

    // BG MTD target — leave AY-BF formulas against Detail MTD where possible
    if (target?.mtd == null) {
      dash.getCell(r, 59).value = null;
    } else {
      dash.getCell(r, 59).value = target.mtd;
    }
    // BH / BI often reference I+AC and BG — rewrite sheet name already done; keep if formula exists
    const bh = cellFormulaText(dash.getCell(r, 60).value);
    if (!bh) {
      setFormula(dash.getCell(r, 60), `IF(BG${r}=0,0,SUM(I${r},AC${r})/BG${r})`);
    }
    const bi = cellFormulaText(dash.getCell(r, 61).value);
    if (!bi) {
      setFormula(dash.getCell(r, 61), `SUM(I${r},AC${r})-BG${r}`);
    }
  }

  // Silence unused — monthStart retained for clarity / future MTD checks
  void monthStart;
}

function aggregateTotalOnDateSafe(
  reports: ReturnType<typeof enrichWithEffectiveDate>,
  kode: string,
  iso: string,
) {
  return aggregateTotal(reports, {
    kodeCabang: kode,
    dateFrom: iso,
    dateTo: iso,
  });
}

export type BuildTabunganActivityExcelInput = {
  asOf: string;
  allReports: DailyReportRecord[];
  targetRows: TabunganTargetRow[];
};

export async function buildTabunganActivityExcelBuffer(
  input: BuildTabunganActivityExcelInput,
): Promise<Buffer> {
  const asOf = input.asOf;
  const reports = enrichWithEffectiveDate(input.allReports);
  const targets = targetRowsToMap(input.targetRows);

  const templatePath = path.join(process.cwd(), TEMPLATE_REL);
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(templatePath);

  renameDashboardSheet(workbook);

  const [y, m] = asOf.split("-").map(Number);
  const mtdFrom = monthStartDate(y, m);
  const dtdReports = filterReportsByEffectiveRange(reports, asOf, asOf);
  const mtdReports = filterReportsByEffectiveRange(reports, mtdFrom, asOf);

  writeDetailSheet(workbook.getWorksheet("Detail DTD"), dtdReports, {
    writeDayColumn: false,
  });
  writeDetailSheet(workbook.getWorksheet("Detail MTD"), mtdReports, {
    writeDayColumn: true,
  });
  writeDetailSheet(workbook.getWorksheet("Detail MTD (2)"), mtdReports, {
    writeDayColumn: true,
  });

  const dash = workbook.getWorksheet(DASH_NEW);
  if (!dash) throw new Error("Sheet Dashboard tidak ditemukan di template.");
  populateDashboard(dash, { asOf, reports, targets });

  // Strip leftover external Open New CIF references if any remain
  dash.eachRow((row) => {
    row.eachCell({ includeEmpty: false }, (cell) => {
      const f = cellFormulaText(cell.value);
      if (f && f.includes("Open New CIF")) {
        cell.value = null;
      }
    });
  });

  const out = await workbook.xlsx.writeBuffer();
  return Buffer.from(out);
}

export function tabunganActivityFilename(asOf: string) {
  return `activity-tabungan-${asOf || getWIBDate()}.xlsx`;
}

/** Inclusive created_at window covering prev-month + asOf effective dates. */
export function createdAtWindowForAsOf(asOf: string): {
  createdAtDari: string;
  createdAtSampai: string;
} {
  const prev = previousCalendarMonth(asOf);
  const dayBeforePrev = shiftWIBDate(prev.start, -1);
  // Submissions from dayBeforePrev 19:01 WIB can land on prev.start
  const createdAtDari = new Date(
    `${dayBeforePrev}T19:01:00+07:00`,
  ).toISOString();
  // Include asOf 19:00 WIB inclusive
  const createdAtSampai = new Date(`${asOf}T19:00:59.999+07:00`).toISOString();
  return { createdAtDari, createdAtSampai };
}
