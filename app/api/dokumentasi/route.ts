import { NextResponse } from "next/server";
import {
  buildDummyDokumentasiBranches,
  buildDummyDokumentasiStories,
  buildDummyDokumentasiStoriesRange,
  DUMMY_DEMO_DATE,
} from "@/lib/daily-report-dokumentasi-dummy";
import { fetchDailyReports } from "@/lib/daily-report-fetch";
import {
  buildDokumentasiBranchSummaries,
  buildDokumentasiStories,
  todayISODate,
} from "@/lib/daily-report-view";
import { isSupabaseConfigured } from "@/lib/supabase";

export const runtime = "nodejs";

function overlapsDemo(dari: string, sampai: string) {
  return dari <= DUMMY_DEMO_DATE && sampai >= DUMMY_DEMO_DATE;
}

/** Dokumentasi foto — terbuka untuk PIC/cabang. Support rentang hari/minggu/bulan. */
export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const tanggal =
      url.searchParams.get("tanggal")?.trim() || todayISODate();
    const tanggalDari =
      url.searchParams.get("tanggalDari")?.trim() || tanggal;
    const tanggalSampai =
      url.searchParams.get("tanggalSampai")?.trim() || tanggal;
    const kodeCabang = url.searchParams.get("kodeCabang")?.trim() || "";
    const isRange = tanggalDari !== tanggalSampai;
    const forceDummy =
      url.searchParams.get("dummy") === "1" ||
      (!isRange && tanggalSampai === DUMMY_DEMO_DATE);

    if (!forceDummy && isSupabaseConfigured()) {
      try {
        const records = await fetchDailyReports({
          ...(isRange
            ? { tanggalDari, tanggalSampai }
            : { tanggal: tanggalSampai }),
          kodeCabang: kodeCabang || undefined,
          limit: 500,
          withSignedUrls: true,
        });

        if (kodeCabang) {
          const stories = buildDokumentasiStories(records);
          if (stories.length > 0) {
            return NextResponse.json({
              tanggal: tanggalSampai,
              tanggalDari,
              tanggalSampai,
              kodeCabang,
              stories,
              reportCount: records.length,
              dummy: false,
            });
          }
        } else {
          const branches = buildDokumentasiBranchSummaries(records);
          if (branches.length > 0) {
            return NextResponse.json({
              tanggal: tanggalSampai,
              tanggalDari,
              tanggalSampai,
              branches,
              reportCount: records.length,
              dummy: false,
            });
          }
        }
      } catch {
        // lanjut ke dummy
      }
    }

    if (kodeCabang) {
      const useDemoRange = overlapsDemo(tanggalDari, tanggalSampai);
      const stories = isRange
        ? buildDummyDokumentasiStoriesRange(
            tanggalDari,
            tanggalSampai,
            kodeCabang,
          )
        : buildDummyDokumentasiStories(
            useDemoRange ? DUMMY_DEMO_DATE : tanggalSampai,
            kodeCabang,
          );
      return NextResponse.json({
        tanggal: tanggalSampai,
        tanggalDari,
        tanggalSampai,
        kodeCabang,
        stories,
        reportCount: stories.length,
        dummy: true,
      });
    }

    const branches = buildDummyDokumentasiBranches(tanggalSampai);
    return NextResponse.json({
      tanggal: tanggalSampai,
      tanggalDari,
      tanggalSampai,
      branches,
      reportCount: branches.reduce((n, b) => n + b.reportCount, 0),
      dummy: true,
    });
  } catch (e) {
    const message =
      e instanceof Error ? e.message : "Gagal memuat dokumentasi.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
