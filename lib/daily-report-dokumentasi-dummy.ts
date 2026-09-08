import { BRANCH_INFO } from "@/lib/daily-report-branches";
import type {
  DokumentasiBranchSummary,
  DokumentasiStoryItem,
} from "@/lib/daily-report-view";

export const DUMMY_DEMO_DATE = "2026-09-08";

const DUMMY_BRANCHES = [
  "14200",
  "14201",
  "14202",
  "14203",
  "14206",
  "14207",
  "14208",
  "14209",
  "14212",
  "14231",
  "14238",
  "14241",
] as const;

/** Merchant / urban business photos that reliably render. */
export const MERCHANT_PHOTOS = [
  {
    time: "07.15",
    url: "https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=900&h=1100&q=80",
  },
  {
    time: "08.00",
    url: "https://images.unsplash.com/photo-1556740749-887f6717d7e4?auto=format&fit=crop&w=1000&h=1000&q=80",
  },
  {
    time: "09.00",
    url: "https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=1100&h=900&q=80",
  },
  {
    time: "09.45",
    url: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=900&h=1200&q=80",
  },
  {
    time: "10.30",
    url: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&h=900&q=80",
  },
  {
    time: "11.00",
    url: "https://images.unsplash.com/photo-1488459716781-31db52582fe9?auto=format&fit=crop&w=900&h=1100&q=80",
  },
  {
    time: "11.40",
    url: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1000&h=1000&q=80",
  },
  {
    time: "12.20",
    url: "https://images.unsplash.com/photo-1556745753-b2904692b3cd?auto=format&fit=crop&w=1100&h=900&q=80",
  },
  {
    time: "13.00",
    url: "https://images.unsplash.com/photo-1604719312566-8912e9227c6a?auto=format&fit=crop&w=900&h=1200&q=80",
  },
  {
    time: "14.00",
    url: "https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=1200&h=900&q=80",
  },
  {
    time: "15.10",
    url: "https://images.unsplash.com/photo-1563013544-824ae1b704d3?auto=format&fit=crop&w=900&h=1100&q=80",
  },
  {
    time: "16.00",
    url: "https://images.unsplash.com/photo-1556745757-8d76bdb6984b?auto=format&fit=crop&w=1000&h=1000&q=80",
  },
  {
    time: "16.45",
    url: "https://images.unsplash.com/photo-1521791136064-7986c2920216?auto=format&fit=crop&w=1100&h=900&q=80",
  },
  {
    time: "17.30",
    url: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&h=1200&q=80",
  },
  {
    time: "18.15",
    url: "https://images.unsplash.com/photo-1526367790999-0150786686a2?auto=format&fit=crop&w=1200&h=900&q=80",
  },
] as const;

const PRODUCTS = ["Merchant", "Tabungan", "Giro", "Pebisnis"] as const;

function eachDateInclusive(dari: string, sampai: string): string[] {
  const out: string[] = [];
  const cur = new Date(`${dari}T12:00:00`);
  const end = new Date(`${sampai}T12:00:00`);
  if (Number.isNaN(cur.getTime()) || Number.isNaN(end.getTime())) return [sampai];
  while (cur <= end) {
    const y = cur.getFullYear();
    const m = String(cur.getMonth() + 1).padStart(2, "0");
    const d = String(cur.getDate()).padStart(2, "0");
    out.push(`${y}-${m}-${d}`);
    cur.setDate(cur.getDate() + 1);
    if (out.length > 31) break;
  }
  return out.length ? out : [sampai];
}

function pickPhotos(kodeCabang: string, tanggal: string, count: number) {
  const base = Number(kodeCabang.slice(-2)) || 1;
  const dayShift = Number(tanggal.slice(-2)) || 1;
  const start = (base + dayShift) % MERCHANT_PHOTOS.length;
  const n = Math.min(Math.max(count, 1), MERCHANT_PHOTOS.length);
  const photos = [];
  for (let i = 0; i < n; i++) {
    const moment = MERCHANT_PHOTOS[(start + i) % MERCHANT_PHOTOS.length]!;
    photos.push({
      url: moment.url,
      name: `bukti-${kodeCabang}-${tanggal}-${i + 1}.jpg`,
      time: moment.time,
    });
  }
  return photos;
}

function storiesForBranch(
  kodeCabang: string,
  tanggal: string,
  photoCount: number = MERCHANT_PHOTOS.length,
): DokumentasiStoryItem[] {
  const base = Number(kodeCabang.slice(-2)) || 1;
  return [
    {
      id: `dummy-${kodeCabang}-${tanggal}`,
      kodeCabang,
      jenisProduk: PRODUCTS[base % PRODUCTS.length]!,
      tanggalKunjungan: tanggal,
      title: "Merchant Activity",
      subtitle: BRANCH_INFO[kodeCabang]?.name || kodeCabang,
      photos: pickPhotos(kodeCabang, tanggal, photoCount),
    },
  ];
}

export function buildDummyDokumentasiBranches(
  tanggal: string,
): DokumentasiBranchSummary[] {
  return DUMMY_BRANCHES.map((code) => {
    const info = BRANCH_INFO[code] || { name: code, className: "—" };
    const stories = storiesForBranch(code, tanggal);
    const photoCount = stories.reduce((n, s) => n + s.photos.length, 0);
    return {
      kodeCabang: code,
      name: info.name,
      className: info.className,
      reportCount: stories.length,
      photoCount,
      coverUrl: stories[0]?.photos[0]?.url ?? null,
      products: [...new Set(stories.map((s) => s.jenisProduk))],
    };
  });
}

export function buildDummyDokumentasiStories(
  tanggal: string,
  kodeCabang: string,
): DokumentasiStoryItem[] {
  return storiesForBranch(kodeCabang, tanggal, MERCHANT_PHOTOS.length);
}

export function buildDummyDokumentasiStoriesRange(
  tanggalDari: string,
  tanggalSampai: string,
  kodeCabang: string,
): DokumentasiStoryItem[] {
  const days = eachDateInclusive(tanggalDari, tanggalSampai);
  if (days.length <= 1) {
    return storiesForBranch(kodeCabang, tanggalSampai, MERCHANT_PHOTOS.length);
  }

  const maxPhotos = 24;
  const perDay = days.length >= 20 ? 2 : days.length >= 7 ? 3 : 5;
  const stories: DokumentasiStoryItem[] = [];

  for (const day of days) {
    if (stories.reduce((n, s) => n + s.photos.length, 0) >= maxPhotos) break;
    stories.push(...storiesForBranch(kodeCabang, day, perDay));
  }

  let kept = 0;
  for (const story of stories) {
    if (kept >= maxPhotos) {
      story.photos = [];
      continue;
    }
    const room = maxPhotos - kept;
    if (story.photos.length > room) story.photos = story.photos.slice(0, room);
    kept += story.photos.length;
  }

  return stories.filter((s) => s.photos.length > 0);
}

/** Ready-made showcase examples for the campaign feed. */
export function buildCampaignShowcaseExamples() {
  const harian = [
    { kode: "14200", date: "2026-09-08", variation: 0 },
    { kode: "14201", date: "2026-09-07", variation: 1 },
    { kode: "14202", date: "2026-09-06", variation: 2 },
    { kode: "14203", date: "2026-09-05", variation: 3 },
    { kode: "14206", date: "2026-09-04", variation: 4 },
    { kode: "14207", date: "2026-09-03", variation: 5 },
  ];
  const periode = [
    { kode: "14208", dari: "2026-09-01", sampai: "2026-09-07", variation: 0 },
    { kode: "14209", dari: "2026-08-25", sampai: "2026-08-31", variation: 2 },
    { kode: "14212", dari: "2026-09-02", sampai: "2026-09-08", variation: 4 },
    { kode: "14231", dari: "2026-08-18", sampai: "2026-08-24", variation: 6 },
  ];
  const bulanan = [
    { kode: "14200", month: "2026-09", variation: 1 },
    { kode: "14201", month: "2026-08", variation: 3 },
    { kode: "14238", month: "2026-07", variation: 5 },
    { kode: "14241", month: "2026-06", variation: 7 },
  ];
  return { harian, periode, bulanan };
}
