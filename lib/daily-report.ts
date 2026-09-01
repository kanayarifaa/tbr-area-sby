/** Daily Activity Report — shared options & types */

export const BRANCH_CODES = [
  "14200",
  "14201",
  "14202",
  "14203",
  "14204",
  "14206",
  "14207",
  "14208",
  "14209",
  "14212",
  "14215",
  "14216",
  "14219",
  "14223",
  "14227",
  "14231",
  "14232",
  "14233",
  "14234",
  "14235",
  "14236",
  "14238",
  "14239",
  "14240",
  "14241",
  "14242",
  "14243",
  "14244",
  "14246",
  "14276",
  "14277",
  "14278",
  "14279",
  "14280",
  "14282",
  "14283",
  "14284",
  "14285",
] as const;

export const PRODUCT_TYPES = [
  "Tabungan",
  "Giro",
  "Merchant",
  "Pebisnis",
  "Livin Next-G",
] as const;

export const JENIS_TABUNGAN = [
  "Payroll",
  "Pebisnis",
  "Prioritas",
  "Individual",
] as const;

export const TABUNGAN_ACTIVITIES = [
  "Open Table",
  "Financial Planing",
  "Akuisisi Komunitas",
  "Grebeg Residence / Komplek / Apartment / Kostan",
  "Serbu Pasar",
  "Other",
] as const;

export const SEKTOR_BIDANG_USAHA = [
  "Perdagangan",
  "Kawasan Industri",
  "Instansi",
  "Educare",
  "Healthcare",
] as const;

export const HASIL_AKUISISI_TABUNGAN_FIELDS = [
  { key: "tabPayroll", label: "Tab Payroll" },
  { key: "tabReguler", label: "Tab Reguler" },
  { key: "tabNow", label: "Tab Now" },
  { key: "tabBisnis", label: "Tab Bisnis" },
  { key: "tabSimpel", label: "Tab Simpel" },
  { key: "tabMulticurrency", label: "Tab Multicurrency" },
  { key: "tabRencana", label: "Tab Rencana" },
] as const;

export type BranchCode = (typeof BRANCH_CODES)[number];
export type ProductType = (typeof PRODUCT_TYPES)[number];
export type JenisTabungan = (typeof JENIS_TABUNGAN)[number];
export type TabunganActivity = (typeof TABUNGAN_ACTIVITIES)[number];
export type SektorBidangUsaha = (typeof SEKTOR_BIDANG_USAHA)[number];
export type HasilAkuisisiTabunganKey =
  (typeof HASIL_AKUISISI_TABUNGAN_FIELDS)[number]["key"];

export type DailyReportPage1 = {
  kodeCabang: BranchCode | "";
  tanggalKunjungan: string; // YYYY-MM-DD
  jenisProduk: ProductType | "";
};

export type DailyReportTabungan = {
  jenisTabungan: JenisTabungan | "";
  activity: TabunganActivity | "";
  activityOther: string;
  sektorBidangUsaha: SektorBidangUsaha | "";
  namaTempat: string;
  nomorRekening: string;
};

export type DailyReportHasilAkuisisiTabungan = Record<
  HasilAkuisisiTabunganKey,
  string
>;

export const JENIS_GIRO = ["Retail", "Wholesale"] as const;
export type JenisGiro = (typeof JENIS_GIRO)[number];

export type DailyReportGiro = {
  jenisActivity: string;
  jenisGiro: JenisGiro | "";
  hasilAkuisisi: string;
  namaNasabah: string;
  nomorRekening: string;
};

export type ReportStep =
  | "page1"
  | "tabungan"
  | "hasil-akuisisi-tabungan"
  | "giro"
  | "merchant"
  | "merchant-intensifikasi"
  | "merchant-ekstensifikasi"
  | "pebisnis"
  | "pebisnis-ekstensifikasi"
  | "livin-next-g"
  | "livin-next-g-penawaran"
  | "livin-next-g-berhasil-akuisisi"
  | "livin-next-g-tidak-berminat"
  | "bukti-dokumentasi"
  | "done"
  | "pending-product";

export const BUKTI_MAX_FILES = 5;
export const BUKTI_MAX_BYTES = 10 * 1024 * 1024; // 10 MB
export const BUKTI_ACCEPT = "image/*,.pdf,.doc,.docx,.xls,.xlsx";

export function todayLocalISODate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatDateId(iso: string): string {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}

export function emptyPage1(): DailyReportPage1 {
  return {
    kodeCabang: "",
    tanggalKunjungan: todayLocalISODate(),
    jenisProduk: "",
  };
}

export function emptyTabungan(): DailyReportTabungan {
  return {
    jenisTabungan: "",
    activity: "",
    activityOther: "",
    sektorBidangUsaha: "",
    namaTempat: "",
    nomorRekening: "",
  };
}

export function emptyHasilAkuisisiTabungan(): DailyReportHasilAkuisisiTabungan {
  return {
    tabPayroll: "",
    tabReguler: "",
    tabNow: "",
    tabBisnis: "",
    tabSimpel: "",
    tabMulticurrency: "",
    tabRencana: "",
  };
}

export function emptyGiro(): DailyReportGiro {
  return {
    jenisActivity: "",
    jenisGiro: "",
    hasilAkuisisi: "",
    namaNasabah: "",
    nomorRekening: "",
  };
}

export const MERCHANT_JENIS_PRODUK = ["EDC", "LVM"] as const;
export const MERCHANT_JENIS_KUNJUNGAN = [
  "Intensifikasi",
  "Ekstensifikasi",
] as const;

export type MerchantJenisProduk = (typeof MERCHANT_JENIS_PRODUK)[number];
export type MerchantJenisKunjungan = (typeof MERCHANT_JENIS_KUNJUNGAN)[number];

export type DailyReportMerchant = {
  jenisProdukMerchant: MerchantJenisProduk | "";
  namaMerchant: string;
  jenisKunjungan: MerchantJenisKunjungan | "";
};

export function emptyMerchant(): DailyReportMerchant {
  return {
    jenisProdukMerchant: "",
    namaMerchant: "",
    jenisKunjungan: "",
  };
}

export const MERCHANT_PENJELASAN_LOB = [
  "Elektronik & Gadget, Omzet 10jt/bln",
  "Food & Beverage, 10 jt/bln",
  "Fashion, 10 jt/bln",
  "Groceries, 10 jt/bln",
  "Hobby & Fun, 5 Jt/bln",
  "Medical Service / Rumah Sakit, 15 Jt/bln",
  "Oleh - Oleh, 5 Jt/bln",
  "Bengkel, 10 Jt/bln",
  "Penginapan, 10 Jt/bln",
  "SPBU, 15 Jt/bln",
  "Salon & Beauty, 10 Jt/bln",
  "Lainnya, 5 Jt/bln",
] as const;

export const MERCHANT_JENIS_RETENSI = [
  "Peningkatan User Aktif (USAK LVM)",
  "Peningkatan merchant Optimal & Aktif (EDC)",
  "Penawaran Program",
] as const;

export type MerchantPenjelasanLob = (typeof MERCHANT_PENJELASAN_LOB)[number];
export type MerchantJenisRetensi = (typeof MERCHANT_JENIS_RETENSI)[number];

export type DailyReportMerchantIntensifikasi = {
  penjelasan: MerchantPenjelasanLob | "";
  jenisRetensi: MerchantJenisRetensi | "";
  mid: string;
};

export function emptyMerchantIntensifikasi(): DailyReportMerchantIntensifikasi {
  return {
    penjelasan: "",
    jenisRetensi: "",
    mid: "",
  };
}

export const MERCHANT_JENIS_GMM = ["GMM Cakra", "GMM Senator"] as const;
export const MERCHANT_HASIL_KUNJUNGAN = [
  "Penawaran",
  "Done",
  "Menolak",
] as const;

export type MerchantJenisGmm = (typeof MERCHANT_JENIS_GMM)[number];
export type MerchantHasilKunjungan = (typeof MERCHANT_HASIL_KUNJUNGAN)[number];

export type DailyReportMerchantEkstensifikasi = {
  penjelasan: MerchantPenjelasanLob | "";
  jenisGmm: MerchantJenisGmm | "";
  hasilKunjungan: MerchantHasilKunjungan | "";
  midAtauRekening: string;
};

export function emptyMerchantEkstensifikasi(): DailyReportMerchantEkstensifikasi {
  return {
    penjelasan: "",
    jenisGmm: "",
    hasilKunjungan: "",
    midAtauRekening: "",
  };
}

export const PEBISNIS_AKUISISI_JENIS = [
  "Merchant (EDC, LVM, QRIS)",
  "Partner Merchant (Mandiri Agen, Seller Online, Biller VA, User Mandiri Value Chain)",
  "Debitur Kredit Produktif (SME & Mikro)",
  "Value Chain",
  "User Kopra Aktif",
  "Badan Usaha Lainnya",
] as const;

export const PEBISNIS_JENIS_KUNJUNGAN = [
  "Intensifikasi",
  "Ekstensifikasi",
] as const;

export type PebisnisAkuisisiJenis = (typeof PEBISNIS_AKUISISI_JENIS)[number];
export type PebisnisJenisKunjungan = (typeof PEBISNIS_JENIS_KUNJUNGAN)[number];

export type DailyReportPebisnis = {
  akuisisiJenis: PebisnisAkuisisiJenis | "";
  jenisKunjungan: PebisnisJenisKunjungan | "";
  namaNasabah: string;
  nomorCif: string;
  nomorRekening: string;
};

export function emptyPebisnis(): DailyReportPebisnis {
  return {
    akuisisiJenis: "",
    jenisKunjungan: "",
    namaNasabah: "",
    nomorCif: "",
    nomorRekening: "",
  };
}

export const LIVIN_NEXT_G_ACTIVITIES = [
  "Penawaran",
  "Berhasil Akuisisi",
  "Tidak Berminat",
] as const;

export type LivinNextGActivity = (typeof LIVIN_NEXT_G_ACTIVITIES)[number];

export type DailyReportLivinNextG = {
  namaSekolah: string;
  activity: LivinNextGActivity | "";
  rencanaFollowUp: string; // YYYY-MM-DD, hanya untuk Penawaran
  hasilAkuisisiJumlah: string; // hanya untuk Berhasil Akuisisi
  alasanTidakBerminat: string; // hanya untuk Tidak Berminat
  supportNeeded: string; // hanya untuk Tidak Berminat
};

export function emptyLivinNextG(): DailyReportLivinNextG {
  return {
    namaSekolah: "",
    activity: "",
    rencanaFollowUp: "",
    hasilAkuisisiJumlah: "",
    alasanTidakBerminat: "",
    supportNeeded: "",
  };
}
