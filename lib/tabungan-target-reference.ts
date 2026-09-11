/**
 * Parse monthly Tabungan Target Excel (e.g. "Target Week 1.xlsx").
 * Identification by headers/structure — not filename.
 */

import * as XLSX from "xlsx";

export type TabunganTargetRow = {
  kodeCabang: string;
  namaCabang: string;
  /** null = missing (not the same as 0) */
  dtd: number | null;
  mtd: number | null;
  /** weekNumber → target; missing key = missing */
  weeks: Record<number, number | null>;
};

export type ParsedTabunganTarget = {
  rows: TabunganTargetRow[];
  weekNumbers: number[];
  warnings: string[];
};

function cellToString(value: unknown): string {
  if (value == null) return "";
  if (value instanceof Date) return "";
  return String(value).trim();
}

function cellToNumberOrNull(value: unknown): number | null {
  if (value == null || value === "") return null;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  const n = Number(String(value).replace(/,/g, "").trim());
  return Number.isFinite(n) ? n : null;
}

function normalizeBranchCode(raw: string): string {
  const t = raw.trim();
  if (/^\d+\.0+$/.test(t)) return String(Math.trunc(Number(t)));
  if (/^\d+$/.test(t)) return t;
  return t;
}

function looksLikeBranchCode(raw: string): boolean {
  return /^14\d{2,4}$/.test(normalizeBranchCode(raw));
}

function normalizeHeader(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[_-]+/g, " ")
    .trim();
}

type ColMap = {
  kode: number;
  nama: number | null;
  dtd: number;
  mtd: number;
  weeks: Map<number, number>; // weekNumber → col index
};

function detectColumns(headerRow: unknown[]): ColMap | null {
  const weeks = new Map<number, number>();
  let kode: number | null = null;
  let nama: number | null = null;
  let dtd: number | null = null;
  let mtd: number | null = null;

  for (let i = 0; i < headerRow.length; i++) {
    const h = normalizeHeader(cellToString(headerRow[i]));
    if (!h) continue;

    if (
      kode == null &&
      (h.includes("kd cbg") ||
        h.includes("kode cabang") ||
        h === "kode" ||
        h.includes("branch code") ||
        h === "kd cbg baru")
    ) {
      kode = i;
      continue;
    }
    if (
      nama == null &&
      (h.includes("nama cabang") ||
        h.includes("branch name") ||
        h === "nama")
    ) {
      nama = i;
      continue;
    }
    if (dtd == null && (h === "dtd" || h.includes("target dtd"))) {
      dtd = i;
      continue;
    }
    if (mtd == null && (h === "mtd" || h.includes("target mtd"))) {
      mtd = i;
      continue;
    }

    // Week N / Target Week N
    const weekMatch =
      /(?:target\s*)?week\s*(\d+)/i.exec(h) ||
      /^w(?:eek)?\s*(\d+)$/i.exec(h);
    if (weekMatch) {
      const n = Number(weekMatch[1]);
      if (n >= 1 && n <= 6 && !weeks.has(n)) weeks.set(n, i);
    }
  }

  if (kode == null || dtd == null || mtd == null) return null;
  return { kode, nama, dtd, mtd, weeks };
}

export function parseTabunganTargetWorkbook(
  buffer: ArrayBuffer | Buffer,
): { ok: true; data: ParsedTabunganTarget } | { ok: false; error: string } {
  let workbook: XLSX.WorkBook;
  try {
    workbook = XLSX.read(buffer, { type: "buffer", cellDates: true });
  } catch {
    return {
      ok: false,
      error:
        "File Target tidak valid. Pastikan format .xlsx dan coba upload kembali.",
    };
  }

  if (!workbook.SheetNames.length) {
    return { ok: false, error: "File Target kosong (tidak ada worksheet)." };
  }

  // Prefer first sheet with detectable headers
  let matrix: unknown[][] | null = null;
  let colMap: ColMap | null = null;
  for (const name of workbook.SheetNames) {
    const sheet = workbook.Sheets[name];
    if (!sheet) continue;
    const rows = XLSX.utils.sheet_to_json(sheet, {
      header: 1,
      defval: null,
      raw: true,
    }) as unknown[][];
    if (!rows.length) continue;
    // Header may be row 0; also try first few rows
    for (let r = 0; r < Math.min(5, rows.length); r++) {
      const map = detectColumns(rows[r] || []);
      if (map) {
        matrix = rows.slice(r);
        colMap = map;
        break;
      }
    }
    if (colMap) break;
  }

  if (!matrix || !colMap) {
    return {
      ok: false,
      error:
        "File tidak sesuai format Target Tabungan. Kolom Kode Cabang / DTD / MTD tidak ditemukan.",
    };
  }

  if (colMap.weeks.size === 0) {
    return {
      ok: false,
      error:
        "File tidak sesuai format Target Tabungan. Kolom Target Week tidak ditemukan.",
    };
  }

  const warnings: string[] = [];
  const rows: TabunganTargetRow[] = [];
  const seen = new Map<string, number>();

  for (let r = 1; r < matrix.length; r++) {
    const row = matrix[r] || [];
    const rawCode = cellToString(row[colMap.kode]);
    if (!rawCode) continue;
    if (!looksLikeBranchCode(rawCode)) continue;
    const kodeCabang = normalizeBranchCode(rawCode);

    if (seen.has(kodeCabang)) {
      return {
        ok: false,
        error: `Kode cabang ${kodeCabang} duplikat di file Target. Perbaiki file lalu upload kembali.`,
      };
    }
    seen.set(kodeCabang, r);

    const weeks: Record<number, number | null> = {};
    for (const [weekNumber, col] of colMap.weeks) {
      weeks[weekNumber] = cellToNumberOrNull(row[col]);
    }

    const dtd = cellToNumberOrNull(row[colMap.dtd]);
    const mtd = cellToNumberOrNull(row[colMap.mtd]);
    if (dtd == null) {
      warnings.push(`Cabang ${kodeCabang}: Target DTD kosong.`);
    }
    if (mtd == null) {
      warnings.push(`Cabang ${kodeCabang}: Target MTD kosong.`);
    }

    rows.push({
      kodeCabang,
      namaCabang:
        colMap.nama != null ? cellToString(row[colMap.nama]) : "",
      dtd,
      mtd,
      weeks,
    });
  }

  if (rows.length === 0) {
    return {
      ok: false,
      error:
        "File Target tidak berisi baris cabang yang valid (kolom Kode Cabang).",
    };
  }

  const weekNumbers = [...colMap.weeks.keys()].sort((a, b) => a - b);
  return {
    ok: true,
    data: { rows, weekNumbers, warnings },
  };
}

export function targetRowsToMap(
  rows: TabunganTargetRow[],
): Map<string, TabunganTargetRow> {
  const map = new Map<string, TabunganTargetRow>();
  for (const row of rows) {
    if (!map.has(row.kodeCabang)) map.set(row.kodeCabang, row);
  }
  return map;
}
