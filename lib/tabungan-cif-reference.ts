/**
 * Open New CIF 3P+1i reference — structure inferred from Activity Tabungan
 * Dashboard v2 VLOOKUP formulas (do not invent alternate mappings):
 *
 *   E = VLOOKUP($A, 'Open New CIF 3P+1i'!$B$6:$AZ$45, 5, 0)  → col F = Payroll
 *   F = VLOOKUP(..., 20, 0) → col U = Pebisnis
 *   G = VLOOKUP(..., 35, 0) → col AJ = Prioritas
 *   H = VLOOKUP(..., 51, 0) → col AZ = Individual
 *   J = VLOOKUP($A, !$B$6:$CC$45, 68, 0) → col BQ = Target
 *
 * Lookup key = column B (branch unit code), data starts at row 6.
 */

import * as XLSX from "xlsx";

export const CIF_REF_SHEET_CANDIDATES = [
  "Open New CIF 3P+1i",
  "Open New CIF",
  "3P+1i",
] as const;

/** 1-based Excel column numbers used by the VLOOKUPs above. */
export const CIF_REF_COLS = {
  key: 2, // B
  payroll: 6, // F — VLOOKUP index 5
  pebisnis: 21, // U — index 20
  prioritas: 36, // AJ — index 35
  individual: 52, // AZ — index 51
  target: 69, // BQ — index 68
  minWidth: 69,
  dataStartRow: 6, // 1-based
} as const;

export type TabunganCifRefRow = {
  kodeCabang: string;
  payroll: number;
  pebisnis: number;
  prioritas: number;
  individual: number;
  target: number;
};

export type ParsedTabunganCifReference = {
  sheetName: string;
  rows: TabunganCifRefRow[];
  warnings: string[];
};

export type TabunganCifReferenceMeta = {
  id: string;
  originalFilename: string;
  sheetName: string;
  rowCount: number;
  uploadedAt: string;
  isActive: boolean;
};

function cellToString(value: unknown): string {
  if (value == null) return "";
  if (value instanceof Date) return "";
  return String(value).trim();
}

function cellToNumber(value: unknown): number {
  if (value == null || value === "") return 0;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  const n = Number(String(value).replace(/,/g, "").trim());
  return Number.isFinite(n) ? n : 0;
}

function normalizeBranchCode(raw: string): string {
  const t = raw.trim();
  if (/^\d+\.0+$/.test(t)) return String(Math.trunc(Number(t)));
  if (/^\d+$/.test(t)) return t;
  return t;
}

function looksLikeBranchCode(raw: string): boolean {
  const code = normalizeBranchCode(raw);
  return /^14\d{2,4}$/.test(code);
}

function pickSheetName(names: string[]): string | null {
  const lower = names.map((n) => ({ n, l: n.toLowerCase() }));
  for (const candidate of CIF_REF_SHEET_CANDIDATES) {
    const hit = lower.find((x) => x.l === candidate.toLowerCase());
    if (hit) return hit.n;
  }
  const fuzzy = lower.find(
    (x) =>
      x.l.includes("open new cif") ||
      (x.l.includes("cif") && x.l.includes("3p")),
  );
  return fuzzy?.n ?? null;
}

function sheetToMatrix(sheet: XLSX.WorkSheet): unknown[][] {
  return XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    defval: null,
    raw: true,
  }) as unknown[][];
}

/**
 * Parse + validate an uploaded Open New CIF workbook.
 * Identification is by worksheet structure, not exact filename.
 */
export function parseOpenNewCifWorkbook(
  buffer: ArrayBuffer | Buffer,
): { ok: true; data: ParsedTabunganCifReference } | { ok: false; error: string } {
  let workbook: XLSX.WorkBook;
  try {
    workbook = XLSX.read(buffer, { type: "buffer", cellDates: true });
  } catch {
    return {
      ok: false,
      error:
        "File tidak sesuai dengan format Open New CIF 3P+1i. File Excel tidak valid.",
    };
  }

  if (!workbook.SheetNames.length) {
    return {
      ok: false,
      error:
        "File tidak sesuai dengan format Open New CIF 3P+1i. Tidak ada worksheet.",
    };
  }

  const sheetName = pickSheetName(workbook.SheetNames);
  if (!sheetName) {
    return {
      ok: false,
      error:
        'File tidak sesuai dengan format Open New CIF 3P+1i. Worksheet "Open New CIF 3P+1i" tidak ditemukan.',
    };
  }

  const sheet = workbook.Sheets[sheetName];
  if (!sheet) {
    return {
      ok: false,
      error:
        'File tidak sesuai dengan format Open New CIF 3P+1i. Worksheet "Open New CIF 3P+1i" tidak dapat dibaca.',
    };
  }

  const matrix = sheetToMatrix(sheet);
  if (matrix.length < CIF_REF_COLS.dataStartRow) {
    return {
      ok: false,
      error:
        "File tidak sesuai dengan format Open New CIF 3P+1i. Data referensi kosong.",
    };
  }

  const maxCols = matrix.reduce(
    (max, row) => Math.max(max, Array.isArray(row) ? row.length : 0),
    0,
  );
  if (maxCols < CIF_REF_COLS.minWidth) {
    return {
      ok: false,
      error: `File tidak sesuai dengan format Open New CIF 3P+1i. Kolom Target (BQ) tidak ditemukan — file hanya punya ${maxCols} kolom.`,
    };
  }

  const warnings: string[] = [];
  const rows: TabunganCifRefRow[] = [];
  const seen = new Map<string, number>();

  for (let r = CIF_REF_COLS.dataStartRow - 1; r < matrix.length; r++) {
    const row = matrix[r] || [];
    const rawKey = cellToString(row[CIF_REF_COLS.key - 1]);
    if (!rawKey) continue;
    if (!looksLikeBranchCode(rawKey)) continue;

    const kodeCabang = normalizeBranchCode(rawKey);
    const entry: TabunganCifRefRow = {
      kodeCabang,
      payroll: cellToNumber(row[CIF_REF_COLS.payroll - 1]),
      pebisnis: cellToNumber(row[CIF_REF_COLS.pebisnis - 1]),
      prioritas: cellToNumber(row[CIF_REF_COLS.prioritas - 1]),
      individual: cellToNumber(row[CIF_REF_COLS.individual - 1]),
      target: cellToNumber(row[CIF_REF_COLS.target - 1]),
    };

    // Deterministic duplicate handling: keep first occurrence (matches Excel VLOOKUP).
    if (seen.has(kodeCabang)) {
      warnings.push(
        `Kode cabang ${kodeCabang} duplikat — memakai baris pertama (sama seperti VLOOKUP).`,
      );
      continue;
    }
    seen.set(kodeCabang, r);
    rows.push(entry);
  }

  if (rows.length === 0) {
    return {
      ok: false,
      error:
        "File tidak sesuai dengan format Open New CIF 3P+1i. Kolom kode cabang (B) tidak berisi data unit yang valid.",
    };
  }

  return {
    ok: true,
    data: { sheetName, rows, warnings },
  };
}

/** Build a lightweight lookup map for in-memory VLOOKUP. */
export function cifRowsToMap(
  rows: TabunganCifRefRow[],
): Map<string, TabunganCifRefRow> {
  const map = new Map<string, TabunganCifRefRow>();
  for (const row of rows) {
    if (!map.has(row.kodeCabang)) map.set(row.kodeCabang, row);
  }
  return map;
}
