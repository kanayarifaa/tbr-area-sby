/**
 * Build Activity Tabungan Excel from the original template while:
 * - embedding the ACTIVE Open New CIF 3P+1i reference as a local sheet
 * - rewriting external VLOOKUP links to that local sheet
 * - filling Detail DTD / Detail MTD from Branch Reporting Tabungan rows
 *
 * Template structure (sheets, formulas, formatting) is preserved via ExcelJS.
 */

import path from "node:path";
import ExcelJS from "exceljs";
import type { DailyReportRecord } from "@/lib/daily-report-api";
import {
  CIF_REF_COLS,
  type TabunganCifRefRow,
} from "@/lib/tabungan-cif-reference";
import { formatWIBDate, getWIBDate, shiftWIBDate } from "@/lib/wib";

const TEMPLATE_REL = path.join(
  "templates",
  "tabungan-activity-template.xlsx",
);

const CIF_SHEET = "Open New CIF 3P+1i";

function asPayload(record: DailyReportRecord) {
  return (record.payload || {}) as Record<string, unknown>;
}

function asRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

function num(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    return Number(value.trim());
  }
  return 0;
}

function str(value: unknown): string {
  return value == null ? "" : String(value);
}

function monthStart(isoDate: string): string {
  const [y, m] = isoDate.split("-");
  return `${y}-${m}-01`;
}

/** Excel date at WIB noon for a YYYY-MM-DD business date. */
function wibDateValue(isoDate: string): Date {
  return new Date(`${isoDate}T12:00:00+07:00`);
}

function cellFormulaText(value: ExcelJS.CellValue): string | null {
  if (typeof value === "string" && value.startsWith("=")) {
    return value.slice(1);
  }
  if (value && typeof value === "object" && "formula" in value) {
    const formula = (value as { formula?: string }).formula;
    return typeof formula === "string" ? formula : null;
  }
  return null;
}

function setCellFormula(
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
  const rowCount = sheet.rowCount;
  for (let r = headerRows + 1; r <= rowCount; r++) {
    const row = sheet.getRow(r);
    row.eachCell({ includeEmpty: true }, (cell) => {
      cell.value = null;
    });
  }
}

function writeCifSheet(workbook: ExcelJS.Workbook, rows: TabunganCifRefRow[]) {
  const existing = workbook.getWorksheet(CIF_SHEET);
  if (existing) workbook.removeWorksheet(existing.id);

  const sheet = workbook.addWorksheet(CIF_SHEET);
  // Minimal headers so the sheet is human-readable; VLOOKUP keys start at row 6.
  sheet.getCell("B5").value = "Kode Cabang";
  sheet.getCell("F5").value = "Payroll";
  sheet.getCell("U5").value = "Pebisnis";
  sheet.getCell("AJ5").value = "Prioritas";
  sheet.getCell("AZ5").value = "Individual";
  sheet.getCell("BQ5").value = "Target";

  rows.forEach((row, index) => {
    const r = CIF_REF_COLS.dataStartRow + index;
    sheet.getCell(r, CIF_REF_COLS.key).value = row.kodeCabang;
    sheet.getCell(r, CIF_REF_COLS.payroll).value = row.payroll;
    sheet.getCell(r, CIF_REF_COLS.pebisnis).value = row.pebisnis;
    sheet.getCell(r, CIF_REF_COLS.prioritas).value = row.prioritas;
    sheet.getCell(r, CIF_REF_COLS.individual).value = row.individual;
    sheet.getCell(r, CIF_REF_COLS.target).value = row.target;
  });

  return CIF_REF_COLS.dataStartRow + Math.max(rows.length, 1) - 1;
}

function rewriteExternalCifFormulas(
  workbook: ExcelJS.Workbook,
  lastDataRow: number,
) {
  const dash = workbook.getWorksheet("Dashboard v2");
  if (!dash) return;

  const end = Math.max(lastDataRow, 45);
  const azRange = `$B$6:$AZ$${end}`;
  const ccRange = `$B$6:$CC$${end}`;

  dash.eachRow((row) => {
    row.eachCell({ includeEmpty: false }, (cell) => {
      const formula = cellFormulaText(cell.value);
      if (!formula || !formula.includes("Open New CIF")) return;

      let next = formula.replace(
        /'?\[1\]Open New CIF 3P\+1i'?/g,
        `'${CIF_SHEET}'`,
      );
      next = next.replace(/\$B\$6:\$AZ\$\d+/g, azRange);
      next = next.replace(/\$B\$6:\$CC\$\d+/g, ccRange);
      setCellFormula(cell, next);
    });
  });
}

/**
 * Align Dashboard M/N/O (MTD daily) and P-block (DTD day) labels + day
 * criteria with tanggalSampai, matching the example layout:
 * M=D-3, N=D-2, O=D-1, P…T=D (DTD).
 */
function updateDashboardPeriod(
  dash: ExcelJS.Worksheet,
  tanggalSampai: string,
) {
  const dtd = tanggalSampai;
  const dMinus1 = shiftWIBDate(tanggalSampai, -1);
  const dMinus2 = shiftWIBDate(tanggalSampai, -2);
  const dMinus3 = shiftWIBDate(tanggalSampai, -3);
  const mtdDays = [
    Number(dMinus3.slice(8, 10)),
    Number(dMinus2.slice(8, 10)),
    Number(dMinus1.slice(8, 10)),
  ];
  const mtdDates = [dMinus3, dMinus2, dMinus1];

  for (const row of [3, 4, 5, 6, 7]) {
    for (let i = 0; i < 3; i++) {
      const cell = dash.getCell(row, 13 + i); // M N O
      if (cell.value instanceof Date) {
        cell.value = wibDateValue(mtdDates[i]);
      }
    }
  }
  for (const row of [3, 4]) {
    for (let c = 16; c <= 20; c++) {
      // P–T date banner for DTD day
      const cell = dash.getCell(row, c);
      if (cell.value instanceof Date) {
        cell.value = wibDateValue(dtd);
      }
    }
  }

  const mtdFormulaTemplate = (row: number, day: number) =>
    `SUMIFS('Detail MTD'!$E:$E,'Detail MTD'!$X:$X,${day},'Detail MTD'!$B:$B,'Dashboard v2'!$A${row})+SUMIFS('Detail MTD'!$J:$J,'Detail MTD'!$X:$X,${day},'Detail MTD'!$B:$B,'Dashboard v2'!$A${row})+SUMIFS('Detail MTD'!$K:$K,'Detail MTD'!$X:$X,${day},'Detail MTD'!$B:$B,'Dashboard v2'!$A${row})+SUMIFS('Detail MTD'!$K:$K,'Detail MTD'!$X:$X,${day},'Detail MTD'!$B:$B,'Dashboard v2'!$A${row})+SUMIFS('Detail MTD'!$L:$L,'Detail MTD'!$X:$X,${day},'Detail MTD'!$B:$B,'Dashboard v2'!$A${row})+SUMIFS('Detail MTD'!$M:$M,'Detail MTD'!$X:$X,${day},'Detail MTD'!$B:$B,'Dashboard v2'!$A${row})+SUMIFS('Detail MTD'!$N:$N,'Detail MTD'!$X:$X,${day},'Detail MTD'!$B:$B,'Dashboard v2'!$A${row})+SUMIFS('Detail MTD'!$O:$O,'Detail MTD'!$X:$X,${day},'Detail MTD'!$B:$B,'Dashboard v2'!$A${row})`;

  for (let r = 9; r <= 46; r++) {
    const code = dash.getCell(r, 1).value;
    if (code == null || code === "" || code === "Total") continue;

    for (let i = 0; i < 3; i++) {
      const cell = dash.getCell(r, 13 + i); // M N O
      const existing = cellFormulaText(cell.value);
      if (existing?.includes("Detail MTD")) {
        const next = existing.replace(/\$X:\$X,\d+/g, `$X:$X,${mtdDays[i]}`);
        setCellFormula(cell, next);
      } else {
        // Sample file lost O formulas; restore from the same MTD pattern.
        setCellFormula(cell, mtdFormulaTemplate(r, mtdDays[i]));
      }
    }
  }
}

function mapReportToDetailRow(record: DailyReportRecord) {
  const payload = asPayload(record);
  const tabungan = asRecord(payload.tabungan);
  const hasil = asRecord(payload.hasilAkuisisi);
  const activity =
    tabungan.activity === "Other"
      ? `Other: ${str(tabungan.activityOther)}`
      : str(tabungan.activity);

  const visitDate = wibDateValue(record.tanggal_kunjungan);
  const day = Number(record.tanggal_kunjungan.slice(8, 10));

  return {
    // Use visit date so Dashboard DAY/SUMIFS match business tanggal.
    timestamp: visitDate,
    kodeCabang: record.kode_cabang,
    tanggalKunjungan: visitDate,
    namaTempat: str(tabungan.namaTempat),
    tabPayroll: num(hasil.tabPayroll),
    bukti: (record.bukti_names || []).join(", "),
    email: "",
    jenisProduk: record.jenis_produk,
    jenisTabungan: str(tabungan.jenisTabungan),
    tabReguler: num(hasil.tabReguler),
    tabNow: num(hasil.tabNow),
    tabBisnis: num(hasil.tabBisnis),
    tabSimpel: num(hasil.tabSimpel),
    tabMulticurrency: num(hasil.tabMulticurrency),
    tabRencana: num(hasil.tabRencana),
    nomorRekening: str(tabungan.nomorRekening),
    activity,
    sektor: str(tabungan.sektorBidangUsaha),
    day,
  };
}

function writeDetailSheet(
  sheet: ExcelJS.Worksheet | undefined,
  records: DailyReportRecord[],
  opts?: { writeDayColumn?: boolean },
) {
  if (!sheet) return;
  clearSheetDataRows(sheet, 1);
  const writeDayColumn = opts?.writeDayColumn ?? false;

  let r = 2;
  for (const record of records) {
    if (record.jenis_produk !== "Tabungan") continue;
    const mapped = mapReportToDetailRow(record);
    sheet.getCell(r, 1).value = mapped.timestamp;
    sheet.getCell(r, 2).value = mapped.kodeCabang;
    sheet.getCell(r, 3).value = mapped.tanggalKunjungan;
    sheet.getCell(r, 4).value = mapped.namaTempat;
    sheet.getCell(r, 5).value = mapped.tabPayroll;
    sheet.getCell(r, 6).value = mapped.bukti;
    sheet.getCell(r, 7).value = mapped.email;
    sheet.getCell(r, 8).value = mapped.jenisProduk;
    sheet.getCell(r, 9).value = mapped.jenisTabungan;
    sheet.getCell(r, 10).value = mapped.tabReguler;
    sheet.getCell(r, 11).value = mapped.tabNow;
    sheet.getCell(r, 12).value = mapped.tabBisnis;
    sheet.getCell(r, 13).value = mapped.tabSimpel;
    sheet.getCell(r, 14).value = mapped.tabMulticurrency;
    sheet.getCell(r, 15).value = mapped.tabRencana;
    sheet.getCell(r, 19).value = mapped.nomorRekening;
    sheet.getCell(r, 21).value = mapped.activity;
    sheet.getCell(r, 22).value = mapped.sektor;
    if (writeDayColumn) {
      // Prefer formula like the template (Detail MTD uses DAY on timestamp).
      setCellFormula(sheet.getCell(r, 24), `DAY(A${r})`, mapped.day);
    }
    r += 1;
  }
}

export type BuildTabunganActivityExcelInput = {
  dtdReports: DailyReportRecord[];
  mtdReports: DailyReportRecord[];
  cifRows: TabunganCifRefRow[];
  tanggalDari: string;
  tanggalSampai: string;
};

export async function buildTabunganActivityExcelBuffer(
  input: BuildTabunganActivityExcelInput,
): Promise<Buffer> {
  const templatePath = path.join(process.cwd(), TEMPLATE_REL);

  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(templatePath);

  const lastCifRow = writeCifSheet(workbook, input.cifRows);
  rewriteExternalCifFormulas(workbook, lastCifRow);

  const dtdOnly = input.dtdReports.filter((r) => r.jenis_produk === "Tabungan");
  const mtdOnly = input.mtdReports.filter((r) => r.jenis_produk === "Tabungan");

  // Detail DTD in the sample has no DAY formulas in col X.
  writeDetailSheet(workbook.getWorksheet("Detail DTD"), dtdOnly, {
    writeDayColumn: false,
  });
  writeDetailSheet(workbook.getWorksheet("Detail MTD"), mtdOnly, {
    writeDayColumn: true,
  });
  writeDetailSheet(workbook.getWorksheet("Detail MTD (2)"), mtdOnly, {
    writeDayColumn: true,
  });

  const dash = workbook.getWorksheet("Dashboard v2");
  if (dash) {
    const labelDari = formatWIBDate(input.tanggalDari);
    const labelSampai = formatWIBDate(input.tanggalSampai);
    const title =
      input.tanggalDari === input.tanggalSampai
        ? `Activity Tabungan, ${labelDari}`
        : `Activity Tabungan, ${labelDari} – ${labelSampai}`;
    dash.getCell("A1").value = title;
    updateDashboardPeriod(dash, input.tanggalSampai);
  }

  const out = await workbook.xlsx.writeBuffer();
  return Buffer.from(out);
}

export function tabunganActivityFilename(
  tanggalDari: string,
  tanggalSampai: string,
) {
  if (tanggalDari && tanggalSampai && tanggalDari === tanggalSampai) {
    return `activity-tabungan-${tanggalDari}.xlsx`;
  }
  if (tanggalDari && tanggalSampai) {
    return `activity-tabungan-${tanggalDari}_sampai_${tanggalSampai}.xlsx`;
  }
  return `activity-tabungan-${getWIBDate()}.xlsx`;
}

export function mtdRangeForTabungan(tanggalSampai: string): {
  tanggalDari: string;
  tanggalSampai: string;
} {
  return {
    tanggalDari: monthStart(tanggalSampai),
    tanggalSampai,
  };
}
