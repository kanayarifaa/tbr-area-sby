import * as XLSX from "xlsx-js-style";
import type { DailyReportRecord } from "@/lib/daily-report-api";
import {
  BRANCH_CODES,
  HASIL_AKUISISI_TABUNGAN_FIELDS,
  formatDateId,
  emptyGiro,
  emptyHasilAkuisisiTabungan,
  emptyLivinNextG,
  emptyMerchant,
  emptyMerchantEkstensifikasi,
  emptyMerchantIntensifikasi,
  emptyPebisnis,
  emptyTabungan,
  type DailyReportGiro,
  type DailyReportHasilAkuisisiTabungan,
  type DailyReportLivinNextG,
  type DailyReportMerchant,
  type DailyReportMerchantEkstensifikasi,
  type DailyReportMerchantIntensifikasi,
  type DailyReportPage1,
  type DailyReportPebisnis,
  type DailyReportTabungan,
} from "@/lib/daily-report";

export type ExcelRow = Record<string, string | number>;

const STORAGE_KEY = "daily-report-excel-store-v1";
const NAVY = "203864";
const GOLD = "FFD966";
const TOTAL_GOLD = "FFC000";
const WHITE = "FFFFFF";

const thinBorder = {
  top: { style: "thin", color: { rgb: "D9E2F3" } },
  bottom: { style: "thin", color: { rgb: "D9E2F3" } },
  left: { style: "thin", color: { rgb: "D9E2F3" } },
  right: { style: "thin", color: { rgb: "D9E2F3" } },
};

function headerStyle(fill: string, fontColor = WHITE) {
  return {
    fill: { patternType: "solid", fgColor: { rgb: fill } },
    font: { bold: true, color: { rgb: fontColor }, name: "Arial", sz: 10 },
    alignment: {
      horizontal: "center",
      vertical: "center",
      wrapText: true,
    },
    border: thinBorder,
  };
}

function bodyStyle() {
  return {
    font: { name: "Arial", sz: 10 },
    alignment: { vertical: "center" },
    border: thinBorder,
  };
}

function setCellStyle(
  sheet: XLSX.WorkSheet,
  row: number,
  column: number,
  style: Record<string, unknown>,
) {
  const address = XLSX.utils.encode_cell({ r: row, c: column });
  if (!sheet[address]) {
    sheet[address] = { t: "s", v: "" };
  }
  sheet[address].s = style;
}

function styleSummarySheet(sheet: XLSX.WorkSheet, bodyRowCount: number) {
  for (let row = 0; row < 4; row += 1) {
    for (let column = 0; column < 15; column += 1) {
      setCellStyle(
        sheet,
        row,
        column,
        headerStyle(column < 9 ? NAVY : GOLD, column < 9 ? WHITE : "000000"),
      );
    }
  }

  for (let row = 4; row < 4 + bodyRowCount; row += 1) {
    for (let column = 0; column < 15; column += 1) {
      setCellStyle(sheet, row, column, bodyStyle());
    }
  }

  const totalRow = 4 + bodyRowCount - 1;
  for (let column = 0; column < 15; column += 1) {
    setCellStyle(sheet, totalRow, column, {
      ...bodyStyle(),
      fill: { patternType: "solid", fgColor: { rgb: TOTAL_GOLD } },
      font: { bold: true, name: "Arial", sz: 10 },
    });
  }
}

/** Urutan sheet di Excel gabungan. */
export const COMBINED_SHEET_ORDER = [
  "Tabungan",
  "Giro",
  "Merchant Intensifikasi",
  "Merchant Ekstensifikasi",
  "Pebisnis",
  "Livin Next-G",
] as const;

export type CombinedSheetName = (typeof COMBINED_SHEET_ORDER)[number];

type SheetStore = Partial<Record<CombinedSheetName, ExcelRow[]>>;

export type DailyReportExcelInput = {
  page1: DailyReportPage1;
  tabungan: DailyReportTabungan;
  hasilAkuisisi: DailyReportHasilAkuisisiTabungan;
  giro: DailyReportGiro;
  merchant: DailyReportMerchant;
  merchantIntensifikasi: DailyReportMerchantIntensifikasi;
  merchantEkstensifikasi: DailyReportMerchantEkstensifikasi;
  pebisnis: DailyReportPebisnis;
  livinNextG: DailyReportLivinNextG;
  buktiFileNames: string[];
  buktiViewUrl?: string;
  /** Simpan ke arsip multi-sheet (default true di submit). */
  archive?: boolean;
};

function writeExcel(row: ExcelRow, sheetName: string, filename: string) {
  const sheet = XLSX.utils.json_to_sheet([row]);
  const range = XLSX.utils.decode_range(sheet["!ref"] || "A1");
  for (let column = range.s.c; column <= range.e.c; column += 1) {
    setCellStyle(sheet, 0, column, headerStyle(NAVY));
  }
  sheet["!cols"] = Object.keys(row).map((key) => ({
    wch: Math.min(Math.max(key.length + 4, 14), 36),
  }));
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, sheetName.slice(0, 31));
  XLSX.writeFile(book, filename);
}

function baseMeta(page1: DailyReportPage1) {
  return {
    "Kode Cabang": page1.kodeCabang,
    "Tanggal Kunjungan": formatDateId(page1.tanggalKunjungan),
    "Jenis Produk": page1.jenisProduk,
  };
}

function fileTag(page1: DailyReportPage1) {
  const cabang = page1.kodeCabang || "cabang";
  const tanggal = page1.tanggalKunjungan || "tanggal";
  return `${cabang}-${tanggal}`;
}

function submittedAt() {
  return new Date().toLocaleString("id-ID");
}

function attachBukti(
  row: ExcelRow,
  buktiFileNames: string[],
  buktiViewUrl?: string,
) {
  row["Bukti Dokumentasi"] = buktiFileNames.join(", ") || "—";
  if (buktiViewUrl) {
    row["Link Lihat Bukti"] = buktiViewUrl;
  }
  row["Submitted At"] = submittedAt();
}

function loadStore(): SheetStore {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as SheetStore;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function saveStore(store: SheetStore) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

function appendRow(sheetName: CombinedSheetName, row: ExcelRow) {
  const store = loadStore();
  const list = store[sheetName] ? [...store[sheetName]!] : [];
  list.push(row);
  store[sheetName] = list;
  saveStore(store);
}

/** Unduh Excel gabungan: tiap produk di sheet sendiri (semua hasil tersimpan). */
export function downloadCombinedDailyReportExcel() {
  const store = loadStore();
  const book = XLSX.utils.book_new();
  let sheetCount = 0;

  for (const name of COMBINED_SHEET_ORDER) {
    const rows = store[name];
    if (!rows || rows.length === 0) continue;
    const sheet = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(book, sheet, name.slice(0, 31));
    sheetCount += 1;
  }

  if (sheetCount === 0) {
    throw new Error("Belum ada data report untuk Excel gabungan.");
  }

  const today = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(book, `daily-report-SEMUA-${today}.xlsx`);
}

export function clearDailyReportExcelStore() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(STORAGE_KEY);
}

export function buildTabunganRow(opts: {
  page1: DailyReportPage1;
  tabungan: DailyReportTabungan;
  hasilAkuisisi: DailyReportHasilAkuisisiTabungan;
  buktiFileNames: string[];
  buktiViewUrl?: string;
}): ExcelRow {
  const activity =
    opts.tabungan.activity === "Other"
      ? `Other: ${opts.tabungan.activityOther}`
      : opts.tabungan.activity;

  const row: ExcelRow = {
    ...baseMeta(opts.page1),
    "Jenis Tabungan": opts.tabungan.jenisTabungan,
    Activity: activity,
    "Sektor Bidang Usaha": opts.tabungan.sektorBidangUsaha,
    "Nama Tempat/Instansi/Perusahaan": opts.tabungan.namaTempat,
    "Nomor Rekening yang diakusisi": opts.tabungan.nomorRekening,
  };

  for (const field of HASIL_AKUISISI_TABUNGAN_FIELDS) {
    row[field.label] = Number(opts.hasilAkuisisi[field.key] || 0);
  }

  attachBukti(row, opts.buktiFileNames, opts.buktiViewUrl);
  return row;
}

export function buildGiroRow(opts: {
  page1: DailyReportPage1;
  giro: DailyReportGiro;
  buktiFileNames: string[];
  buktiViewUrl?: string;
}): ExcelRow {
  const row: ExcelRow = {
    ...baseMeta(opts.page1),
    "Jenis Activity (Sebutkan nama Nasabah)": opts.giro.jenisActivity,
    "Jenis Giro": opts.giro.jenisGiro,
    "Hasil Akuisisi": Number(opts.giro.hasilAkuisisi || 0),
    "Nama Nasabah": opts.giro.namaNasabah,
    "Nomor Rekening yang diakuisisi": opts.giro.nomorRekening,
  };
  attachBukti(row, opts.buktiFileNames, opts.buktiViewUrl);
  return row;
}

export function buildMerchantIntensifikasiRow(opts: {
  page1: DailyReportPage1;
  merchant: DailyReportMerchant;
  intensifikasi: DailyReportMerchantIntensifikasi;
  buktiFileNames: string[];
  buktiViewUrl?: string;
}): ExcelRow {
  const row: ExcelRow = {
    ...baseMeta(opts.page1),
    "Jenis Produk Merchant": opts.merchant.jenisProdukMerchant,
    "Nama Merchant": opts.merchant.namaMerchant,
    "Jenis Kunjungan": opts.merchant.jenisKunjungan,
    "Penjelasan (LOB ; omzet per bulan)": opts.intensifikasi.penjelasan,
    "Jenis Retensi": opts.intensifikasi.jenisRetensi,
    MID: opts.intensifikasi.mid,
  };
  attachBukti(row, opts.buktiFileNames, opts.buktiViewUrl);
  return row;
}

export function buildMerchantEkstensifikasiRow(opts: {
  page1: DailyReportPage1;
  merchant: DailyReportMerchant;
  ekstensifikasi: DailyReportMerchantEkstensifikasi;
  buktiFileNames: string[];
  buktiViewUrl?: string;
}): ExcelRow {
  const row: ExcelRow = {
    ...baseMeta(opts.page1),
    "Jenis Produk Merchant": opts.merchant.jenisProdukMerchant,
    "Nama Merchant": opts.merchant.namaMerchant,
    "Jenis Kunjungan": opts.merchant.jenisKunjungan,
    "Penjelasan (LOB ; omzet per bulan)": opts.ekstensifikasi.penjelasan,
    "Jenis GMM": opts.ekstensifikasi.jenisGmm,
    "Hasil Kunjungan": opts.ekstensifikasi.hasilKunjungan,
    "MID / NO REKENING (Jika Deal)": opts.ekstensifikasi.midAtauRekening,
  };
  attachBukti(row, opts.buktiFileNames, opts.buktiViewUrl);
  return row;
}

export function buildPebisnisRow(opts: {
  page1: DailyReportPage1;
  pebisnis: DailyReportPebisnis;
  buktiFileNames: string[];
  buktiViewUrl?: string;
}): ExcelRow {
  const row: ExcelRow = {
    ...baseMeta(opts.page1),
    "Akuisisi Jenis Pebisnis": opts.pebisnis.akuisisiJenis,
    "Intensifikasi/Ekstensifikasi": opts.pebisnis.jenisKunjungan,
    "Nama Nasabah": opts.pebisnis.namaNasabah,
    "Nomor CIF": opts.pebisnis.nomorCif,
    "Nomor Rekening": opts.pebisnis.nomorRekening,
  };
  attachBukti(row, opts.buktiFileNames, opts.buktiViewUrl);
  return row;
}

export function buildLivinNextGRow(opts: {
  page1: DailyReportPage1;
  livinNextG: DailyReportLivinNextG;
  buktiFileNames: string[];
  buktiViewUrl?: string;
}): ExcelRow {
  const activity = opts.livinNextG.activity || "";
  const row: ExcelRow = {
    ...baseMeta(opts.page1),
    "Nama Sekolah": opts.livinNextG.namaSekolah,
    Activity: activity,
    "Rencana Follow Up Ulang":
      activity === "Penawaran" && opts.livinNextG.rencanaFollowUp
        ? formatDateId(opts.livinNextG.rencanaFollowUp)
        : "—",
    "Hasil Akuisisi (Berapa Rekening yang dibukakan)":
      activity === "Berhasil Akuisisi"
        ? Number(opts.livinNextG.hasilAkuisisiJumlah || 0)
        : "—",
    "Alasan Tidak Berminat":
      activity === "Tidak Berminat"
        ? opts.livinNextG.alasanTidakBerminat
        : "—",
    "Support Needed":
      activity === "Tidak Berminat" ? opts.livinNextG.supportNeeded : "—",
  };
  attachBukti(row, opts.buktiFileNames, opts.buktiViewUrl);
  return row;
}

function resolveExport(opts: DailyReportExcelInput): {
  sheetName: CombinedSheetName;
  row: ExcelRow;
  productFilename: string;
  productSheetName: string;
} {
  const { page1, buktiFileNames, buktiViewUrl } = opts;

  switch (page1.jenisProduk) {
    case "Tabungan": {
      const row = buildTabunganRow({
        page1,
        tabungan: opts.tabungan,
        hasilAkuisisi: opts.hasilAkuisisi,
        buktiFileNames,
        buktiViewUrl,
      });
      return {
        sheetName: "Tabungan",
        row,
        productSheetName: "Tabungan",
        productFilename: `daily-report-TABUNGAN-${fileTag(page1)}.xlsx`,
      };
    }
    case "Giro": {
      const row = buildGiroRow({
        page1,
        giro: opts.giro,
        buktiFileNames,
        buktiViewUrl,
      });
      return {
        sheetName: "Giro",
        row,
        productSheetName: "Giro",
        productFilename: `daily-report-GIRO-${fileTag(page1)}.xlsx`,
      };
    }
    case "Merchant": {
      if (opts.merchant.jenisKunjungan === "Intensifikasi") {
        const row = buildMerchantIntensifikasiRow({
          page1,
          merchant: opts.merchant,
          intensifikasi: opts.merchantIntensifikasi,
          buktiFileNames,
          buktiViewUrl,
        });
        return {
          sheetName: "Merchant Intensifikasi",
          row,
          productSheetName: "Merchant Intensifikasi",
          productFilename: `daily-report-MERCHANT-Intensifikasi-${fileTag(page1)}.xlsx`,
        };
      }
      if (opts.merchant.jenisKunjungan === "Ekstensifikasi") {
        const row = buildMerchantEkstensifikasiRow({
          page1,
          merchant: opts.merchant,
          ekstensifikasi: opts.merchantEkstensifikasi,
          buktiFileNames,
          buktiViewUrl,
        });
        return {
          sheetName: "Merchant Ekstensifikasi",
          row,
          productSheetName: "Merchant Ekstensifikasi",
          productFilename: `daily-report-MERCHANT-Ekstensifikasi-${fileTag(page1)}.xlsx`,
        };
      }
      throw new Error("Jenis Kunjungan Merchant belum dipilih.");
    }
    case "Pebisnis": {
      const branch = opts.pebisnis.jenisKunjungan || "Pebisnis";
      const row = buildPebisnisRow({
        page1,
        pebisnis: opts.pebisnis,
        buktiFileNames,
        buktiViewUrl,
      });
      return {
        sheetName: "Pebisnis",
        row,
        productSheetName: `Pebisnis ${branch}`.slice(0, 31),
        productFilename: `daily-report-PEBISNIS-${branch}-${fileTag(page1)}.xlsx`,
      };
    }
    case "Livin Next-G": {
      const activity = opts.livinNextG.activity || "LivinNextG";
      const row = buildLivinNextGRow({
        page1,
        livinNextG: opts.livinNextG,
        buktiFileNames,
        buktiViewUrl,
      });
      const activityTag = activity.replace(/\s+/g, "-");
      return {
        sheetName: "Livin Next-G",
        row,
        productSheetName: `Livin Next-G ${activity}`.slice(0, 31),
        productFilename: `daily-report-LIVIN-NEXT-G-${activityTag}-${fileTag(page1)}.xlsx`,
      };
    }
    default:
      throw new Error("Jenis produk tidak dikenali untuk export Excel.");
  }
}

export function downloadTabunganReportExcel(opts: {
  page1: DailyReportPage1;
  tabungan: DailyReportTabungan;
  hasilAkuisisi: DailyReportHasilAkuisisiTabungan;
  buktiFileNames: string[];
}) {
  const row = buildTabunganRow(opts);
  writeExcel(
    row,
    "Tabungan",
    `daily-report-TABUNGAN-${fileTag(opts.page1)}.xlsx`,
  );
}

export function downloadGiroReportExcel(opts: {
  page1: DailyReportPage1;
  giro: DailyReportGiro;
  buktiFileNames: string[];
}) {
  writeExcel(
    buildGiroRow(opts),
    "Giro",
    `daily-report-GIRO-${fileTag(opts.page1)}.xlsx`,
  );
}

export function downloadMerchantIntensifikasiExcel(opts: {
  page1: DailyReportPage1;
  merchant: DailyReportMerchant;
  intensifikasi: DailyReportMerchantIntensifikasi;
  buktiFileNames: string[];
}) {
  writeExcel(
    buildMerchantIntensifikasiRow(opts),
    "Merchant Intensifikasi",
    `daily-report-MERCHANT-Intensifikasi-${fileTag(opts.page1)}.xlsx`,
  );
}

export function downloadMerchantEkstensifikasiExcel(opts: {
  page1: DailyReportPage1;
  merchant: DailyReportMerchant;
  ekstensifikasi: DailyReportMerchantEkstensifikasi;
  buktiFileNames: string[];
}) {
  writeExcel(
    buildMerchantEkstensifikasiRow(opts),
    "Merchant Ekstensifikasi",
    `daily-report-MERCHANT-Ekstensifikasi-${fileTag(opts.page1)}.xlsx`,
  );
}

export function downloadPebisnisReportExcel(opts: {
  page1: DailyReportPage1;
  pebisnis: DailyReportPebisnis;
  buktiFileNames: string[];
}) {
  const branch = opts.pebisnis.jenisKunjungan || "Pebisnis";
  writeExcel(
    buildPebisnisRow(opts),
    `Pebisnis ${branch}`.slice(0, 31),
    `daily-report-PEBISNIS-${branch}-${fileTag(opts.page1)}.xlsx`,
  );
}

export function downloadLivinNextGExcel(opts: {
  page1: DailyReportPage1;
  livinNextG: DailyReportLivinNextG;
  buktiFileNames: string[];
}) {
  const activity = opts.livinNextG.activity || "LivinNextG";
  const activityTag = activity.replace(/\s+/g, "-");
  writeExcel(
    buildLivinNextGRow(opts),
    `Livin Next-G ${activity}`.slice(0, 31),
    `daily-report-LIVIN-NEXT-G-${activityTag}-${fileTag(opts.page1)}.xlsx`,
  );
}

/**
 * Unduh Excel produk + Excel gabungan (semua hasil, beda sheet).
 * Set archive=false saat unduh ulang agar baris tidak dobel.
 */
export function downloadDailyReportExcel(opts: DailyReportExcelInput) {
  const { sheetName, row, productFilename, productSheetName } =
    resolveExport(opts);

  writeExcel(row, productSheetName, productFilename);

  if (opts.archive !== false) {
    appendRow(sheetName, row);
  }

  // Delay singkat agar browser tidak memblok unduhan kedua.
  window.setTimeout(() => {
    downloadCombinedDailyReportExcel();
  }, 400);
}

type StoredReportPayload = {
  tabungan?: DailyReportTabungan;
  hasilAkuisisi?: DailyReportHasilAkuisisiTabungan;
  giro?: DailyReportGiro;
  merchant?: DailyReportMerchant;
  merchantIntensifikasi?: DailyReportMerchantIntensifikasi;
  merchantEkstensifikasi?: DailyReportMerchantEkstensifikasi;
  pebisnis?: DailyReportPebisnis;
  livinNextG?: DailyReportLivinNextG;
};

function buildGroupedRowsFromRecords(
  records: DailyReportRecord[],
  origin: string,
): Partial<Record<CombinedSheetName, ExcelRow[]>> {
  const grouped: Partial<Record<CombinedSheetName, ExcelRow[]>> = {};

  for (const record of records) {
    const payload = (record.payload || {}) as StoredReportPayload;
    const page1 = {
      kodeCabang: record.kode_cabang,
      tanggalKunjungan: record.tanggal_kunjungan,
      jenisProduk: record.jenis_produk,
    } as DailyReportPage1;

    const { sheetName, row } = resolveExport({
      page1,
      tabungan: payload.tabungan ?? emptyTabungan(),
      hasilAkuisisi: payload.hasilAkuisisi ?? emptyHasilAkuisisiTabungan(),
      giro: payload.giro ?? emptyGiro(),
      merchant: payload.merchant ?? emptyMerchant(),
      merchantIntensifikasi:
        payload.merchantIntensifikasi ?? emptyMerchantIntensifikasi(),
      merchantEkstensifikasi:
        payload.merchantEkstensifikasi ?? emptyMerchantEkstensifikasi(),
      pebisnis: payload.pebisnis ?? emptyPebisnis(),
      livinNextG: payload.livinNextG ?? emptyLivinNextG(),
      buktiFileNames: record.bukti_names || [],
      buktiViewUrl: `${origin}/daily-report/admin`,
      archive: false,
    });

    if (!grouped[sheetName]) grouped[sheetName] = [];
    grouped[sheetName]!.push(row);
  }

  return grouped;
}

function writeGroupedExcel(
  grouped: Partial<Record<CombinedSheetName, ExcelRow[]>>,
  filename: string,
  sheetFilter?: CombinedSheetName[],
) {
  const book = XLSX.utils.book_new();
  let sheetCount = 0;
  const order = sheetFilter ?? [...COMBINED_SHEET_ORDER];

  for (const name of order) {
    const rows = grouped[name];
    if (!rows || rows.length === 0) continue;
    const sheet = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(book, sheet, name.slice(0, 31));
    sheetCount += 1;
  }

  if (sheetCount === 0) {
    throw new Error("Tidak ada data valid untuk diexport.");
  }

  XLSX.writeFile(book, filename);
}

const PRODUCT_SHEETS: Record<string, CombinedSheetName[]> = {
  Tabungan: ["Tabungan"],
  Giro: ["Giro"],
  Merchant: ["Merchant Intensifikasi", "Merchant Ekstensifikasi"],
  Pebisnis: ["Pebisnis"],
  "Livin Next-G": ["Livin Next-G"],
};

export const BRANCH_INFO: Record<string, { name: string; className: string }> = {
  "14200": { name: "SURABAYA BASUKI RAHMAT", className: "B.1" },
  "14201": { name: "SURABAYA DARMO RAYA", className: "B.2" },
  "14202": { name: "SURABAYA TUNJUNGAN PLAZA", className: "B.1" },
  "14203": { name: "SURABAYA GUBENG", className: "B.2" },
  "14204": { name: "SURABAYA PONDOK CHANDRA", className: "B.3" },
  "14206": { name: "SURABAYA PEMUDA", className: "B.1" },
  "14207": { name: "SURABAYA DIPONEGORO", className: "B.2" },
  "14208": { name: "SURABAYA BRATANG BINANGUN", className: "B.2" },
  "14209": { name: "MOJOKERTO", className: "B.2" },
  "14212": { name: "SURABAYA JEMURSARI", className: "B.3" },
  "14215": { name: "SURABAYA RSPAL DR. RAMELAN", className: "B.4" },
  "14216": { name: "MOJOSARI", className: "B.3" },
  "14219": { name: "SURABAYA DHARMAHUSADA", className: "B.4" },
  "14223": { name: "SURABAYA PLN", className: "B.4" },
  "14227": { name: "MOJOKERTO NGORO", className: "B.4" },
  "14231": { name: "JOMBANG", className: "B.3" },
  "14232": { name: "SURABAYA INDRAGIRI", className: "B.2" },
  "14233": { name: "SURABAYA KUSUMA BANGSA", className: "B.3" },
  "14234": { name: "SURABAYA MARGOREJO", className: "B.3" },
  "14235": { name: "SURABAYA KAPAS KRAMPUNG", className: "B.4" },
  "14236": { name: "SURABAYA KEDUNGDORO", className: "B.3" },
  "14238": { name: "SURABAYA RUNGKUT", className: "B.1" },
  "14239": { name: "SURABAYA RUNGKUT MEGAH RAYA", className: "B.2" },
  "14240": { name: "SURABAYA PUCANG ANOM", className: "B.3" },
  "14241": { name: "SURABAYA UNIVERSITAS AIRLANGGA", className: "B.2" },
  "14242": { name: "SURABAYA RUNGKUT MADYA", className: "B.4" },
  "14243": { name: "SURABAYA RS UNAIR", className: "B.4" },
  "14244": { name: "SURABAYA KERTAJAYA", className: "B.4" },
  "14246": { name: "SURABAYA ROYAL PLAZA", className: "B.4" },
  "14276": { name: "JOMBANG MOJOAGUNG", className: "B.4" },
  "14277": { name: "MOJOKERTO JETIS", className: "B.4" },
  "14278": { name: "MOJOKERTO GONDANG", className: "B.4" },
  "14279": { name: "JOMBANG PETERONGAN", className: "B.4" },
  "14280": { name: "JOMBANG PLOSO", className: "B.4" },
  "14282": { name: "MOJOKERTO TANJUNG", className: "B.4" },
  "14283": { name: "MOJOKERTO BANGSAL", className: "B.4" },
  "14284": { name: "JOMBANG AHMAD YANI", className: "B.4" },
  "14285": { name: "SURABAYA BANYU URIP", className: "B.4" },
};

export const MERCHANT_SUMMARY_COLUMNS = [
  "Kode Unit",
  "Cabang",
  "Kelas Cabang",
  "Intensifikasi DTD - Peningkatan EDC Optimal",
  "Intensifikasi DTD - Penawaran Program EDC",
  "Intensifikasi DTD - Peningkatan USAK",
  "Intensifikasi DTD - Penawaran Program LVM",
  "Intensifikasi MTD - EDC",
  "Intensifikasi MTD - LVM",
  "Ekstensifikasi DTD - GMM Cakra EDC",
  "Ekstensifikasi DTD - Akuisisi Senator EDC",
  "Ekstensifikasi DTD - GMM Cakra LVM",
  "Ekstensifikasi DTD - Akuisisi Senator LVM",
  "Ekstensifikasi MTD - EDC",
  "Ekstensifikasi MTD - LVM",
] as const;

const MONTH_NAMES_ID = [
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

function formatSummaryDate(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return `${day} ${MONTH_NAMES_ID[month - 1]} ${year}`;
}

function formatSummaryPeriod(from: string, to: string) {
  const fromParts = from.split("-").map(Number);
  const toParts = to.split("-").map(Number);
  if (
    fromParts[0] === toParts[0] &&
    fromParts[1] === toParts[1]
  ) {
    return `${fromParts[2]}-${toParts[2]} ${MONTH_NAMES_ID[toParts[1] - 1]} ${toParts[0]}`;
  }
  return `${formatSummaryDate(from)} - ${formatSummaryDate(to)}`;
}

function firstOfMonth(date: string) {
  return `${date.slice(0, 7)}-01`;
}

function countMerchantRecords(
  records: DailyReportRecord[],
  branch: string,
  kind: "intensifikasi" | "ekstensifikasi",
  product: "EDC" | "LVM",
  predicate?: (payload: StoredReportPayload) => boolean,
) {
  return records.filter((record) => {
    if (record.kode_cabang !== branch || record.jenis_produk !== "Merchant") {
      return false;
    }
    const payload = (record.payload || {}) as StoredReportPayload;
    const merchant = payload.merchant;
    if (!merchant || merchant.jenisProdukMerchant !== product) return false;
    if (merchant.jenisKunjungan !== (kind === "intensifikasi" ? "Intensifikasi" : "Ekstensifikasi")) {
      return false;
    }
    return predicate ? predicate(payload) : true;
  }).length;
}

export function downloadMerchantSummaryExcelFromRecords(
  dtdRecords: DailyReportRecord[],
  mtdRecords: DailyReportRecord[],
  opts: {
    tanggalDari: string;
    tanggalSampai: string;
    origin: string;
    kodeCabang?: string;
  },
) {
  const dtdStart = opts.tanggalDari;
  const dtdEnd = opts.tanggalSampai;
  const mtdStart = firstOfMonth(dtdEnd);
  const branchCodes = opts.kodeCabang
    ? [opts.kodeCabang]
    : [...BRANCH_CODES];
  const dtdLabel = formatSummaryPeriod(dtdStart, dtdEnd);
  const headers = [...MERCHANT_SUMMARY_COLUMNS];

  const rows = branchCodes.map((code) => {
    const info = BRANCH_INFO[code] || { name: "", className: "" };
    return {
      "Kode Unit": Number(code),
      Cabang: info.name,
      "Kelas Cabang": info.className,
      "Intensifikasi DTD - Peningkatan EDC Optimal": countMerchantRecords(
        dtdRecords,
        code,
        "intensifikasi",
        "EDC",
        (payload) =>
          payload.merchantIntensifikasi?.jenisRetensi ===
          "Peningkatan merchant Optimal & Aktif (EDC)",
      ),
      "Intensifikasi DTD - Penawaran Program EDC": countMerchantRecords(
        dtdRecords,
        code,
        "intensifikasi",
        "EDC",
        (payload) =>
          payload.merchantIntensifikasi?.jenisRetensi === "Penawaran Program",
      ),
      "Intensifikasi DTD - Peningkatan USAK": countMerchantRecords(
        dtdRecords,
        code,
        "intensifikasi",
        "LVM",
        (payload) =>
          payload.merchantIntensifikasi?.jenisRetensi ===
          "Peningkatan User Aktif (USAK LVM)",
      ),
      "Intensifikasi DTD - Penawaran Program LVM": countMerchantRecords(
        dtdRecords,
        code,
        "intensifikasi",
        "LVM",
        (payload) =>
          payload.merchantIntensifikasi?.jenisRetensi === "Penawaran Program",
      ),
      "Intensifikasi MTD - EDC": countMerchantRecords(
        mtdRecords,
        code,
        "intensifikasi",
        "EDC",
      ),
      "Intensifikasi MTD - LVM": countMerchantRecords(
        mtdRecords,
        code,
        "intensifikasi",
        "LVM",
      ),
      "Ekstensifikasi DTD - GMM Cakra EDC": countMerchantRecords(
        dtdRecords,
        code,
        "ekstensifikasi",
        "EDC",
        (payload) => payload.merchantEkstensifikasi?.jenisGmm === "GMM Cakra",
      ),
      "Ekstensifikasi DTD - Akuisisi Senator EDC": countMerchantRecords(
        dtdRecords,
        code,
        "ekstensifikasi",
        "EDC",
        (payload) => payload.merchantEkstensifikasi?.jenisGmm === "GMM Senator",
      ),
      "Ekstensifikasi DTD - GMM Cakra LVM": countMerchantRecords(
        dtdRecords,
        code,
        "ekstensifikasi",
        "LVM",
        (payload) => payload.merchantEkstensifikasi?.jenisGmm === "GMM Cakra",
      ),
      "Ekstensifikasi DTD - Akuisisi Senator LVM": countMerchantRecords(
        dtdRecords,
        code,
        "ekstensifikasi",
        "LVM",
        (payload) => payload.merchantEkstensifikasi?.jenisGmm === "GMM Senator",
      ),
      "Ekstensifikasi MTD - EDC": countMerchantRecords(
        mtdRecords,
        code,
        "ekstensifikasi",
        "EDC",
      ),
      "Ekstensifikasi MTD - LVM": countMerchantRecords(
        mtdRecords,
        code,
        "ekstensifikasi",
        "LVM",
      ),
    };
  });

  const total = Object.fromEntries(
    headers.map((header) => [
      header,
      header === "Kode Unit"
        ? 142
        : header === "Cabang"
          ? "AREA SURABAYA PEMUDA"
          : header === "Kelas Cabang"
            ? "A.1"
            : rows.reduce(
                (sum, row) => sum + Number(row[header as keyof typeof row] || 0),
                0,
              ),
    ]),
  );
  rows.push(total as (typeof rows)[number]);

  const worksheet = XLSX.utils.aoa_to_sheet([
    ["Kode Unit", "Cabang", "Kelas Cabang", "Intensifikasi", null, null, null, null, null, "Ekstensifikasi", null, null, null, null, null],
    [null, null, null, dtdLabel, null, null, null, "MTD", null, dtdLabel, null, null, null, "MTD", null],
    [null, null, null, "EDC", null, "LVM", null, "EDC", null, "EDC", null, "LVM", null, "EDC", null],
    [null, null, null, "Peningkatan EDC Optimal", "Penawaran Program", "Peningkatan USAK", "Penawaran Program", "EDC", "LVM", "GMM CAKRA", "AKUISISI SENATOR", "GMM CAKRA", "AKUISISI SENATOR", "EDC", "LVM"],
    ...rows.map((row) => headers.map((header) => row[header as keyof typeof row])),
  ]);

  worksheet["!merges"] = [
    { s: { c: 0, r: 0 }, e: { c: 0, r: 3 } },
    { s: { c: 1, r: 0 }, e: { c: 1, r: 3 } },
    { s: { c: 2, r: 0 }, e: { c: 2, r: 3 } },
    { s: { c: 3, r: 0 }, e: { c: 8, r: 0 } },
    { s: { c: 9, r: 0 }, e: { c: 14, r: 0 } },
    { s: { c: 3, r: 1 }, e: { c: 6, r: 1 } },
    { s: { c: 7, r: 1 }, e: { c: 8, r: 1 } },
    { s: { c: 9, r: 1 }, e: { c: 12, r: 1 } },
    { s: { c: 13, r: 1 }, e: { c: 14, r: 1 } },
    { s: { c: 3, r: 2 }, e: { c: 4, r: 2 } },
    { s: { c: 5, r: 2 }, e: { c: 6, r: 2 } },
    { s: { c: 7, r: 2 }, e: { c: 8, r: 2 } },
    { s: { c: 9, r: 2 }, e: { c: 10, r: 2 } },
    { s: { c: 11, r: 2 }, e: { c: 12, r: 2 } },
    { s: { c: 13, r: 2 }, e: { c: 14, r: 2 } },
  ];
  worksheet["!cols"] = [
    { wch: 12 },
    { wch: 32 },
    { wch: 14 },
    ...Array.from({ length: 12 }, () => ({ wch: 16 })),
  ];
  worksheet["!freeze"] = { xSplit: 3, ySplit: 4 };
  styleSummarySheet(worksheet, rows.length);

  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, worksheet, "Rekap Merchant");
  XLSX.writeFile(
    book,
    `daily-report-MERCHANT-DTD-${dtdStart}_sampai_${dtdEnd}-MTD-${mtdStart}_sampai_${dtdEnd}.xlsx`,
  );
}

function exportFilenameTag(
  prefix: string,
  tanggalDari?: string,
  tanggalSampai?: string,
) {
  if (tanggalDari && tanggalSampai) {
    return `${prefix}-${tanggalDari}_sampai_${tanggalSampai}.xlsx`;
  }
  if (tanggalDari) return `${prefix}-dari-${tanggalDari}.xlsx`;
  if (tanggalSampai) return `${prefix}-sampai-${tanggalSampai}.xlsx`;
  const today = new Date().toISOString().slice(0, 10);
  return `${prefix}-semua-tanggal-${today}.xlsx`;
}

/** Export Excel gabungan dari data server (halaman admin). */
export function downloadCombinedExcelFromRecords(
  records: DailyReportRecord[],
  origin: string,
  opts?: { tanggalDari?: string; tanggalSampai?: string },
) {
  if (records.length === 0) {
    throw new Error("Tidak ada data untuk diexport.");
  }

  const grouped = buildGroupedRowsFromRecords(records, origin);
  writeGroupedExcel(
    grouped,
    exportFilenameTag("daily-report-SEMUA", opts?.tanggalDari, opts?.tanggalSampai),
  );
}

/** Export Excel satu jenis produk dari data terfilter. */
export function downloadProductExcelFromRecords(
  records: DailyReportRecord[],
  origin: string,
  jenisProduk: string,
  opts?: { tanggalDari?: string; tanggalSampai?: string },
) {
  const filtered = records.filter((r) => r.jenis_produk === jenisProduk);
  if (filtered.length === 0) {
    throw new Error(`Tidak ada data ${jenisProduk} untuk diexport.`);
  }

  const grouped = buildGroupedRowsFromRecords(filtered, origin);
  const sheets = PRODUCT_SHEETS[jenisProduk];
  if (!sheets) {
    throw new Error(`Produk "${jenisProduk}" tidak dikenali.`);
  }

  const tag = jenisProduk.replace(/\s+/g, "-").toUpperCase();
  writeGroupedExcel(
    grouped,
    exportFilenameTag(`daily-report-${tag}`, opts?.tanggalDari, opts?.tanggalSampai),
    sheets,
  );
}

export function buildRawExcelPreviewRows(
  records: DailyReportRecord[],
  origin: string,
) {
  const grouped = buildGroupedRowsFromRecords(records, origin);
  return COMBINED_SHEET_ORDER.flatMap((sheetName) =>
    (grouped[sheetName] || []).map((row) => ({ sheetName, row })),
  );
}

export function buildMerchantSummaryPreviewRows(
  dtdRecords: DailyReportRecord[],
  mtdRecords: DailyReportRecord[],
  opts: { kodeCabang?: string },
) {
  const branchCodes = opts.kodeCabang
    ? [opts.kodeCabang]
    : [...BRANCH_CODES];

  const rows = branchCodes.map((code) => {
    const info = BRANCH_INFO[code] || { name: "", className: "" };
    return {
      "Kode Unit": Number(code),
      Cabang: info.name,
      "Kelas Cabang": info.className,
      "Peningkatan EDC Optimal": countMerchantRecords(
        dtdRecords,
        code,
        "intensifikasi",
        "EDC",
        (payload) =>
          payload.merchantIntensifikasi?.jenisRetensi ===
          "Peningkatan merchant Optimal & Aktif (EDC)",
      ),
      "Penawaran Program EDC": countMerchantRecords(
        dtdRecords,
        code,
        "intensifikasi",
        "EDC",
        (payload) =>
          payload.merchantIntensifikasi?.jenisRetensi === "Penawaran Program",
      ),
      "Peningkatan USAK": countMerchantRecords(
        dtdRecords,
        code,
        "intensifikasi",
        "LVM",
        (payload) =>
          payload.merchantIntensifikasi?.jenisRetensi ===
          "Peningkatan User Aktif (USAK LVM)",
      ),
      "Penawaran Program LVM": countMerchantRecords(
        dtdRecords,
        code,
        "intensifikasi",
        "LVM",
        (payload) =>
          payload.merchantIntensifikasi?.jenisRetensi === "Penawaran Program",
      ),
      "MTD EDC": countMerchantRecords(
        mtdRecords,
        code,
        "intensifikasi",
        "EDC",
      ),
      "MTD LVM": countMerchantRecords(
        mtdRecords,
        code,
        "intensifikasi",
        "LVM",
      ),
      "GMM Cakra EDC": countMerchantRecords(
        dtdRecords,
        code,
        "ekstensifikasi",
        "EDC",
        (payload) => payload.merchantEkstensifikasi?.jenisGmm === "GMM Cakra",
      ),
      "Akuisisi Senator EDC": countMerchantRecords(
        dtdRecords,
        code,
        "ekstensifikasi",
        "EDC",
        (payload) => payload.merchantEkstensifikasi?.jenisGmm === "GMM Senator",
      ),
      "GMM Cakra LVM": countMerchantRecords(
        dtdRecords,
        code,
        "ekstensifikasi",
        "LVM",
        (payload) => payload.merchantEkstensifikasi?.jenisGmm === "GMM Cakra",
      ),
      "Akuisisi Senator LVM": countMerchantRecords(
        dtdRecords,
        code,
        "ekstensifikasi",
        "LVM",
        (payload) => payload.merchantEkstensifikasi?.jenisGmm === "GMM Senator",
      ),
      "MTD Ekstensifikasi EDC": countMerchantRecords(
        mtdRecords,
        code,
        "ekstensifikasi",
        "EDC",
      ),
      "MTD Ekstensifikasi LVM": countMerchantRecords(
        mtdRecords,
        code,
        "ekstensifikasi",
        "LVM",
      ),
    };
  });

  return rows;
}
