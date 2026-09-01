import type { DailyReportRecord } from "@/lib/daily-report-api";

const STORAGE_KEY = "daily-report-local-v1";

export type LocalReportInput = {
  kodeCabang: string;
  tanggalKunjungan: string;
  jenisProduk: string;
  payload: Record<string, unknown>;
  buktiFiles: File[];
};

function readStore(): DailyReportRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as DailyReportRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStore(reports: DailyReportRecord[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
}

async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error(`Gagal baca file ${file.name}`));
    reader.readAsDataURL(file);
  });
}

export async function saveLocalReport(
  input: LocalReportInput,
): Promise<DailyReportRecord> {
  const id = crypto.randomUUID();
  const bukti_names = input.buktiFiles.map((f) => f.name);
  const bukti: DailyReportRecord["bukti"] = [];

  for (const file of input.buktiFiles) {
    let url = "";
    if (file.size <= 2 * 1024 * 1024) {
      try {
        url = await fileToDataUrl(file);
      } catch {
        url = "";
      }
    }
    bukti.push({
      name: file.name,
      path: `local/${id}/${file.name}`,
      url,
      contentType: file.type || null,
    });
  }

  const record: DailyReportRecord = {
    id,
    created_at: new Date().toISOString(),
    kode_cabang: input.kodeCabang,
    tanggal_kunjungan: input.tanggalKunjungan,
    jenis_produk: input.jenisProduk,
    payload: input.payload,
    bukti_paths: bukti.map((b) => b.path),
    bukti_names,
    bukti,
  };

  const next = [record, ...readStore()];
  writeStore(next);
  return record;
}

export function loadLocalReports(): DailyReportRecord[] {
  return readStore();
}

export function seedLocalMerchantReports(): number {
  const samplePayloads: Array<{
    branch: string;
    day: number;
    merchantProduct: "EDC" | "LVM";
    visit: "Intensifikasi" | "Ekstensifikasi";
    intensification?: string;
    gmm?: string;
  }> = [
    {
      branch: "14200",
      day: 1,
      merchantProduct: "EDC",
      visit: "Intensifikasi",
      intensification: "Peningkatan merchant Optimal & Aktif (EDC)",
    },
    {
      branch: "14200",
      day: 5,
      merchantProduct: "EDC",
      visit: "Intensifikasi",
      intensification: "Penawaran Program",
    },
    {
      branch: "14200",
      day: 10,
      merchantProduct: "LVM",
      visit: "Intensifikasi",
      intensification: "Peningkatan User Aktif (USAK LVM)",
    },
    {
      branch: "14200",
      day: 20,
      merchantProduct: "LVM",
      visit: "Intensifikasi",
      intensification: "Penawaran Program",
    },
    {
      branch: "14200",
      day: 24,
      merchantProduct: "EDC",
      visit: "Intensifikasi",
      intensification: "Peningkatan merchant Optimal & Aktif (EDC)",
    },
    {
      branch: "14200",
      day: 25,
      merchantProduct: "EDC",
      visit: "Ekstensifikasi",
      gmm: "GMM Cakra",
    },
    {
      branch: "14201",
      day: 2,
      merchantProduct: "EDC",
      visit: "Intensifikasi",
      intensification: "Penawaran Program",
    },
    {
      branch: "14201",
      day: 12,
      merchantProduct: "EDC",
      visit: "Intensifikasi",
      intensification: "Peningkatan merchant Optimal & Aktif (EDC)",
    },
    {
      branch: "14201",
      day: 24,
      merchantProduct: "LVM",
      visit: "Intensifikasi",
      intensification: "Peningkatan User Aktif (USAK LVM)",
    },
    {
      branch: "14201",
      day: 25,
      merchantProduct: "LVM",
      visit: "Ekstensifikasi",
      gmm: "GMM Senator",
    },
    {
      branch: "14202",
      day: 3,
      merchantProduct: "EDC",
      visit: "Ekstensifikasi",
      gmm: "GMM Cakra",
    },
    {
      branch: "14202",
      day: 15,
      merchantProduct: "LVM",
      visit: "Ekstensifikasi",
      gmm: "GMM Cakra",
    },
    {
      branch: "14202",
      day: 25,
      merchantProduct: "EDC",
      visit: "Intensifikasi",
      intensification: "Penawaran Program",
    },
    {
      branch: "14203",
      day: 1,
      merchantProduct: "LVM",
      visit: "Intensifikasi",
      intensification: "Peningkatan User Aktif (USAK LVM)",
    },
    {
      branch: "14203",
      day: 24,
      merchantProduct: "LVM",
      visit: "Intensifikasi",
      intensification: "Penawaran Program",
    },
    {
      branch: "14204",
      day: 8,
      merchantProduct: "EDC",
      visit: "Ekstensifikasi",
      gmm: "GMM Senator",
    },
    {
      branch: "14204",
      day: 25,
      merchantProduct: "LVM",
      visit: "Intensifikasi",
      intensification: "Peningkatan User Aktif (USAK LVM)",
    },
  ] as const;

  const sampleReports: DailyReportRecord[] = samplePayloads.map(
    (sample, index) => {
      const date = `2026-08-${String(sample.day).padStart(2, "0")}`;
      const id = `sample-merchant-agustus-${sample.branch}-${index + 1}`;
      return {
        id,
        created_at: `${date}T08:00:00.000Z`,
        kode_cabang: sample.branch,
        tanggal_kunjungan: date,
        jenis_produk: "Merchant",
        payload: {
          kodeCabang: sample.branch,
          tanggalKunjungan: date,
          jenisProduk: "Merchant",
          merchant: {
            jenisProdukMerchant: sample.merchantProduct,
            namaMerchant: `CONTOH MERCHANT ${sample.branch}-${index + 1}`,
            jenisKunjungan: sample.visit,
          },
          merchantIntensifikasi: {
            penjelasan: "Food & Beverage, 10 jt/bln",
            jenisRetensi: sample.intensification || "",
            mid: "",
          },
          merchantEkstensifikasi: {
            penjelasan: "Food & Beverage, 10 jt/bln",
            jenisGmm: sample.gmm || "",
            hasilKunjungan: "Done",
            midAtauRekening: "",
          },
        },
        bukti_paths: [],
        bukti_names: [],
        bukti: [],
      };
    },
  );

  const existing = readStore().filter(
    (report) => !report.id.startsWith("sample-merchant-agustus-"),
  );
  writeStore([...sampleReports, ...existing]);
  return sampleReports.length;
}

export function isSupabaseNotConfiguredError(message: string): boolean {
  return message.toLowerCase().includes("supabase belum dikonfigurasi");
}
