import { BUKTI_MAX_BYTES, BUKTI_MAX_FILES } from "@/lib/daily-report";

export type DailyReportBuktiItem = {
  name: string;
  path: string;
  url: string;
  contentType: string | null;
};

export type DailyReportRecord = {
  id: string;
  created_at: string;
  kode_cabang: string;
  tanggal_kunjungan: string;
  jenis_produk: string;
  payload: Record<string, unknown>;
  bukti_paths: string[];
  bukti_names: string[];
  bukti?: DailyReportBuktiItem[];
};

export function sanitizeFileName(name: string): string {
  return name.replace(/[^\w.\-()+ ]+/g, "_").slice(0, 120);
}

export function assertBuktiFile(file: { name?: string; size: number }) {
  if (file.size > BUKTI_MAX_BYTES) {
    throw new Error(`File "${file.name || "bukti"}" melebihi 10 MB.`);
  }
  if (file.size <= 0) {
    throw new Error(`File "${file.name || "bukti"}" kosong.`);
  }
}

export function assertBuktiCount(count: number) {
  if (count < 1) {
    throw new Error("Bukti Dokumentasi Kegiatan wajib diupload.");
  }
  if (count > BUKTI_MAX_FILES) {
    throw new Error(`Maksimal ${BUKTI_MAX_FILES} file bukti.`);
  }
}
