import { BRANCH_CODES } from "@/lib/daily-report";
import type { DailyReportRecord } from "@/lib/daily-report-api";
import { BRANCH_INFO } from "@/lib/daily-report-branches";
import { fetchDailyReports } from "@/lib/daily-report-fetch";
import {
  formatDateShortId,
  formatTimeWib,
  isImageBukti,
  todayISODate,
} from "@/lib/daily-report-view";
import { isSupabaseConfigured } from "@/lib/supabase";
import { formatWIBTimeLabel } from "@/lib/wib";

export type HomeMomentSize =
  | "lg-portrait"
  | "md-landscape"
  | "md-portrait"
  | "sm-landscape";

export type HomeMomentPhoto = {
  id: string;
  url: string;
  branchName: string;
  kodeCabang: string;
  tanggal: string;
  dateLabel: string;
  activity: string;
  size: HomeMomentSize;
};

export type HomeRecentItem = {
  id: string;
  branchName: string;
  jenisProduk: string;
  createdAt: string;
  timeLabel: string;
};

export type HomepageGlance = {
  reportsToday: number;
  activeBranches: number;
  merchantActivities: number;
  photosSubmitted: number;
};

/** One eligible branch for the Live Branch Spotlight rotation. */
export type HomeSpotlightBranch = {
  kodeCabang: string;
  branchName: string;
  hasMerchantReportToday: boolean;
  submittedAt: string | null;
  /** e.g. "Updated 09.42 WIB" or "Menunggu laporan hari ini" */
  statusLabel: string;
  /** Same-branch Merchant photos for today only (never another branch). */
  photos: HomeMomentPhoto[];
};

export type HomepagePayload = {
  configured: boolean;
  usingDummy: boolean;
  today: string;
  glance: HomepageGlance;
  availableDates: string[];
  selectedDate: string;
  moments: HomeMomentPhoto[];
  recent: HomeRecentItem[];
  /** @deprecated Prefer `spotlight` — kept for soft compatibility. */
  heroPhotos: HomeMomentPhoto[];
  /** Fair-rotation Live Branch Spotlight entries (all master branches). */
  spotlight: HomeSpotlightBranch[];
};

const SIZE_CYCLE: HomeMomentSize[] = [
  "lg-portrait",
  "md-landscape",
  "md-portrait",
  "sm-landscape",
  "md-portrait",
  "md-landscape",
];

const LOOKBACK_DAYS = 21;
const MAX_MOMENT_PHOTOS = 24;
const MAX_RECENT = 5;

function branchName(code: string) {
  return BRANCH_INFO[code]?.name || code;
}

function recordHasImage(record: DailyReportRecord) {
  const paths = record.bukti_paths || [];
  const names = record.bukti_names || [];
  return paths.some((path, i) => isImageBukti(names[i] || path));
}

function photoCount(record: DailyReportRecord) {
  const paths = record.bukti_paths || [];
  const names = record.bukti_names || [];
  return paths.filter((path, i) => isImageBukti(names[i] || path)).length;
}

function extractPhotosFromRecord(
  record: DailyReportRecord,
  max = 3,
): HomeMomentPhoto[] {
  const name = branchName(record.kode_cabang);
  const dateLabel = formatDateShortId(record.tanggal_kunjungan);
  const photos: HomeMomentPhoto[] = [];
  const bukti = record.bukti || [];
  for (let i = 0; i < bukti.length; i++) {
    const item = bukti[i]!;
    if (!item.url || !isImageBukti(item.name || item.path)) continue;
    photos.push({
      id: `${record.id}:${i}`,
      url: item.url,
      branchName: name,
      kodeCabang: record.kode_cabang,
      tanggal: record.tanggal_kunjungan,
      dateLabel,
      activity: record.jenis_produk,
      size: SIZE_CYCLE[photos.length % SIZE_CYCLE.length]!,
    });
    if (photos.length >= max) break;
  }
  return photos;
}

/**
 * Build spotlight entries for EVERY master branch.
 * Status + photos come only from Merchant reports for today's WIB date.
 */
function buildSpotlight(
  today: string,
  merchantToday: DailyReportRecord[],
): HomeSpotlightBranch[] {
  const latestByBranch = new Map<string, DailyReportRecord>();

  for (const record of merchantToday) {
    if (record.jenis_produk !== "Merchant") continue;
    if (record.tanggal_kunjungan !== today) continue;
    const prev = latestByBranch.get(record.kode_cabang);
    if (!prev || record.created_at > prev.created_at) {
      latestByBranch.set(record.kode_cabang, record);
    }
  }

  return BRANCH_CODES.map((code) => {
    const record = latestByBranch.get(code);
    const name = branchName(code);
    if (!record) {
      return {
        kodeCabang: code,
        branchName: name,
        hasMerchantReportToday: false,
        submittedAt: null,
        statusLabel: "Menunggu laporan hari ini",
        photos: [],
      };
    }
    const time = formatWIBTimeLabel(record.created_at);
    return {
      kodeCabang: code,
      branchName: name,
      hasMerchantReportToday: true,
      submittedAt: record.created_at,
      statusLabel: time ? `Updated ${time}` : "Laporan hari ini sudah masuk",
      photos: extractPhotosFromRecord(record, 3),
    };
  });
}

function buildMomentsFromRecords(
  records: DailyReportRecord[],
): HomeMomentPhoto[] {
  const moments: HomeMomentPhoto[] = [];
  let sizeIndex = 0;

  for (const record of records) {
    if (record.jenis_produk !== "Merchant") continue;
    const name = branchName(record.kode_cabang);
    const activity = record.jenis_produk;
    const dateLabel = formatDateShortId(record.tanggal_kunjungan);
    const bukti = record.bukti || [];

    for (let i = 0; i < bukti.length; i++) {
      const item = bukti[i]!;
      if (!item.url || !isImageBukti(item.name || item.path)) continue;
      moments.push({
        id: `${record.id}:${i}`,
        url: item.url,
        branchName: name,
        kodeCabang: record.kode_cabang,
        tanggal: record.tanggal_kunjungan,
        dateLabel,
        activity,
        size: SIZE_CYCLE[sizeIndex % SIZE_CYCLE.length]!,
      });
      sizeIndex += 1;
      if (moments.length >= MAX_MOMENT_PHOTOS) return moments;
    }
  }

  return moments;
}

function pickSelectedDate(today: string, availableDates: string[]) {
  if (availableDates.includes(today)) return today;
  if (availableDates[0]) return availableDates[0]!;
  return today;
}

function lookbackStart(today: string) {
  const [y, m, d] = today.split("-").map(Number);
  const start = new Date(y!, m! - 1, d! - LOOKBACK_DAYS);
  const yy = start.getFullYear();
  const mm = String(start.getMonth() + 1).padStart(2, "0");
  const dd = String(start.getDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

function dummyPayload(today: string): HomepagePayload {
  const sampleDates = [today];
  const moments: HomeMomentPhoto[] = [
    {
      id: "dummy-1",
      url: "",
      branchName: "Surabaya Basuki Rahmat",
      kodeCabang: "DUMMY",
      tanggal: today,
      dateLabel: formatDateShortId(today),
      activity: "Merchant",
      size: "lg-portrait",
    },
    {
      id: "dummy-2",
      url: "",
      branchName: "Tunjungan Plaza",
      kodeCabang: "DUMMY",
      tanggal: today,
      dateLabel: formatDateShortId(today),
      activity: "Merchant",
      size: "md-landscape",
    },
    {
      id: "dummy-3",
      url: "",
      branchName: "Darmo",
      kodeCabang: "DUMMY",
      tanggal: today,
      dateLabel: formatDateShortId(today),
      activity: "Merchant",
      size: "md-portrait",
    },
    {
      id: "dummy-4",
      url: "",
      branchName: "Gubeng",
      kodeCabang: "DUMMY",
      tanggal: today,
      dateLabel: formatDateShortId(today),
      activity: "Merchant",
      size: "sm-landscape",
    },
  ];

  return {
    configured: false,
    usingDummy: true,
    today,
    glance: {
      reportsToday: 12,
      activeBranches: 7,
      merchantActivities: 5,
      photosSubmitted: 18,
    },
    availableDates: sampleDates,
    selectedDate: today,
    moments,
    recent: [
      {
        id: "r1",
        branchName: "Surabaya Basuki Rahmat",
        jenisProduk: "Merchant",
        createdAt: new Date().toISOString(),
        timeLabel: "14:32",
      },
      {
        id: "r2",
        branchName: "Tunjungan Plaza",
        jenisProduk: "Tabungan",
        createdAt: new Date().toISOString(),
        timeLabel: "13:48",
      },
      {
        id: "r3",
        branchName: "Darmo",
        jenisProduk: "Merchant",
        createdAt: new Date().toISOString(),
        timeLabel: "12:15",
      },
    ],
    heroPhotos: moments.slice(0, 3),
    // Real master branches only — no invented report status in dummy mode.
    spotlight: BRANCH_CODES.map((code) => ({
      kodeCabang: code,
      branchName: branchName(code),
      hasMerchantReportToday: false,
      submittedAt: null,
      statusLabel: "Menunggu laporan hari ini",
      photos: [],
    })),
  };
}

export async function getHomepageData(
  requestedDate?: string,
): Promise<HomepagePayload> {
  const today = todayISODate();

  if (!isSupabaseConfigured()) {
    return dummyPayload(today);
  }

  try {
    const dari = lookbackStart(today);

    const [todayAll, lookbackMerchantMeta, recentAll] = await Promise.all([
      fetchDailyReports({ tanggal: today, limit: 400, withSignedUrls: false }),
      fetchDailyReports({
        jenisProduk: "Merchant",
        tanggalDari: dari,
        tanggalSampai: today,
        limit: 400,
        withSignedUrls: false,
      }),
      fetchDailyReports({ limit: MAX_RECENT, withSignedUrls: false }),
    ]);

    const availableDates = [
      ...new Set(
        lookbackMerchantMeta
          .filter(recordHasImage)
          .map((r) => r.tanggal_kunjungan),
      ),
    ].sort((a, b) => b.localeCompare(a));

    const momentsDate =
      requestedDate && /^\d{4}-\d{2}-\d{2}$/.test(requestedDate)
        ? requestedDate
        : pickSelectedDate(today, availableDates);

    const merchantForDate = await fetchDailyReports({
      jenisProduk: "Merchant",
      tanggal: momentsDate,
      limit: 120,
      withSignedUrls: true,
    });

    const moments = buildMomentsFromRecords(merchantForDate);

    const todayMerchantWithUrls =
      momentsDate === today
        ? merchantForDate
        : await fetchDailyReports({
            jenisProduk: "Merchant",
            tanggal: today,
            limit: 120,
            withSignedUrls: true,
          });

    const spotlight = buildSpotlight(today, todayMerchantWithUrls);

    let heroPhotos = spotlight
      .find((b) => b.photos.length > 0)
      ?.photos.slice(0, 3) ?? moments.slice(0, 3);

    if (heroPhotos.length === 0 && momentsDate !== today) {
      heroPhotos = moments.slice(0, 3);
    }
    if (heroPhotos.length === 0 && availableDates[0]) {
      const fallbackDate =
        availableDates.find((d) => d !== momentsDate) || availableDates[0]!;
      if (fallbackDate !== momentsDate) {
        const fallback = await fetchDailyReports({
          jenisProduk: "Merchant",
          tanggal: fallbackDate,
          limit: 40,
          withSignedUrls: true,
        });
        heroPhotos = buildMomentsFromRecords(fallback).slice(0, 3);
      }
    }

    const merchantToday = todayAll.filter((r) => r.jenis_produk === "Merchant");
    const glance: HomepageGlance = {
      reportsToday: todayAll.length,
      activeBranches: new Set(todayAll.map((r) => r.kode_cabang)).size,
      merchantActivities: merchantToday.length,
      photosSubmitted: todayAll.reduce((sum, r) => sum + photoCount(r), 0),
    };

    const recent: HomeRecentItem[] = recentAll.map((r) => ({
      id: r.id,
      branchName: branchName(r.kode_cabang),
      jenisProduk: r.jenis_produk,
      createdAt: r.created_at,
      timeLabel: formatTimeWib(r.created_at),
    }));

    return {
      configured: true,
      usingDummy: false,
      today,
      glance,
      availableDates,
      selectedDate: momentsDate,
      moments,
      recent,
      heroPhotos,
      spotlight,
    };
  } catch {
    // Fail soft: empty real payload rather than inventing production stats
    return {
      configured: true,
      usingDummy: false,
      today,
      glance: {
        reportsToday: 0,
        activeBranches: 0,
        merchantActivities: 0,
        photosSubmitted: 0,
      },
      availableDates: [],
      selectedDate: today,
      moments: [],
      recent: [],
      heroPhotos: [],
      spotlight: buildSpotlight(today, []),
    };
  }
}
