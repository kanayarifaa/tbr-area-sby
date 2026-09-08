import type { DailyReportRecord } from "@/lib/daily-report-api";
import { BRANCH_INFO } from "@/lib/daily-report-branches";

const IMAGE_EXT = /\.(jpe?g|png|webp|gif|heic|heif)$/i;

export function firstOfMonth(date: string) {
  return `${date.slice(0, 7)}-01`;
}

export function todayISODate() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function isImageBukti(nameOrPath: string) {
  return IMAGE_EXT.test(nameOrPath);
}

export function branchLabel(kodeCabang: string) {
  const info = BRANCH_INFO[kodeCabang];
  if (!info) return kodeCabang;
  return `${kodeCabang} · ${info.name}`;
}

export function formatDateLongId(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  const months = [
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
  if (!y || !m || !d) return date;
  return `${d} ${months[m - 1]} ${y}`;
}

export function formatDateShortId(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "Mei",
    "Jun",
    "Jul",
    "Agu",
    "Sep",
    "Okt",
    "Nov",
    "Des",
  ];
  if (!y || !m || !d) return date;
  return `${d} ${months[m - 1]} ${y}`;
}

/** Shift an ISO date (YYYY-MM-DD) by whole days in local calendar terms. */
export function shiftISODate(date: string, deltaDays: number) {
  const [y, m, d] = date.split("-").map(Number);
  if (!y || !m || !d) return date;
  const next = new Date(y, m - 1, d + deltaDays);
  const yy = next.getFullYear();
  const mm = String(next.getMonth() + 1).padStart(2, "0");
  const dd = String(next.getDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

export function formatTimeWib(iso: string) {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "Asia/Jakarta",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

export type DokumentasiBranchSummary = {
  kodeCabang: string;
  name: string;
  className: string;
  reportCount: number;
  photoCount: number;
  coverUrl: string | null;
  products: string[];
};

export function buildDokumentasiBranchSummaries(
  records: DailyReportRecord[],
): DokumentasiBranchSummary[] {
  const map = new Map<string, DokumentasiBranchSummary>();

  for (const record of records) {
    const code = record.kode_cabang;
    const info = BRANCH_INFO[code] || { name: code, className: "—" };
    let entry = map.get(code);
    if (!entry) {
      entry = {
        kodeCabang: code,
        name: info.name,
        className: info.className,
        reportCount: 0,
        photoCount: 0,
        coverUrl: null,
        products: [],
      };
      map.set(code, entry);
    }

    entry.reportCount += 1;
    if (!entry.products.includes(record.jenis_produk)) {
      entry.products.push(record.jenis_produk);
    }

    const bukti = record.bukti || [];
    for (const item of bukti) {
      if (!isImageBukti(item.name || item.path)) continue;
      entry.photoCount += 1;
      if (!entry.coverUrl && item.url) entry.coverUrl = item.url;
    }
  }

  return [...map.values()].sort((a, b) =>
    a.kodeCabang.localeCompare(b.kodeCabang),
  );
}

export type DokumentasiStoryItem = {
  kodeCabang: string;
  jenisProduk: string;
  tanggalKunjungan: string;
  title: string;
  subtitle: string;
  id: string;
  photos: {
    url: string;
    name: string;
    caption?: string;
    time?: string;
  }[];
};

function merchantTitle(payload: Record<string, unknown>) {
  const merchant = payload.merchant as { namaMerchant?: string } | undefined;
  return merchant?.namaMerchant?.trim() || "Kunjungan Merchant";
}

function storyTitle(record: DailyReportRecord) {
  const payload = (record.payload || {}) as Record<string, unknown>;
  switch (record.jenis_produk) {
    case "Merchant":
      return merchantTitle(payload);
    case "Tabungan": {
      const t = payload.tabungan as { namaTempat?: string } | undefined;
      return t?.namaTempat?.trim() || "Aktivitas Tabungan";
    }
    case "Giro": {
      const g = payload.giro as { namaNasabah?: string } | undefined;
      return g?.namaNasabah?.trim() || "Aktivitas Giro";
    }
    case "Pebisnis": {
      const p = payload.pebisnis as { namaNasabah?: string } | undefined;
      return p?.namaNasabah?.trim() || "Aktivitas Pebisnis";
    }
    case "Livin Next-G": {
      const l = payload.livinNextG as { namaSekolah?: string } | undefined;
      return l?.namaSekolah?.trim() || "Livin Next-G";
    }
    default:
      return record.jenis_produk;
  }
}

function storySubtitle(record: DailyReportRecord) {
  const payload = (record.payload || {}) as Record<string, unknown>;
  if (record.jenis_produk === "Merchant") {
    const m = payload.merchant as
      | { jenisKunjungan?: string; jenisProdukMerchant?: string }
      | undefined;
    return [m?.jenisKunjungan, m?.jenisProdukMerchant]
      .filter(Boolean)
      .join(" · ");
  }
  return record.jenis_produk;
}

export function buildDokumentasiStories(
  records: DailyReportRecord[],
): DokumentasiStoryItem[] {
  return records
    .map((record) => {
      const photos = (record.bukti || [])
        .filter((item) => isImageBukti(item.name || item.path) && item.url)
        .map((item) => ({
          url: item.url,
          name: item.name || "foto",
        }));
      return {
        id: record.id,
        kodeCabang: record.kode_cabang,
        jenisProduk: record.jenis_produk,
        tanggalKunjungan: record.tanggal_kunjungan,
        title: storyTitle(record),
        subtitle: storySubtitle(record),
        photos,
      };
    })
    .filter((story) => story.photos.length > 0);
}
