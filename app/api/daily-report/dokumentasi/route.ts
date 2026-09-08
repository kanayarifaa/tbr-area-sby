import { NextResponse } from "next/server";
import { fetchDailyReports } from "@/lib/daily-report-fetch";
import {
  buildDokumentasiBranchSummaries,
  buildDokumentasiStories,
  todayISODate,
} from "@/lib/daily-report-view";
import { isSupabaseConfigured } from "@/lib/supabase";

export const runtime = "nodejs";

/** Dokumentasi foto harian — terbuka untuk PIC/cabang. */
export async function GET(request: Request) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { error: "Supabase belum dikonfigurasi." },
        { status: 503 },
      );
    }

    const url = new URL(request.url);
    const tanggal =
      url.searchParams.get("tanggal")?.trim() || todayISODate();
    const kodeCabang = url.searchParams.get("kodeCabang")?.trim() || "";

    const records = await fetchDailyReports({
      tanggal,
      kodeCabang: kodeCabang || undefined,
      limit: 500,
      withSignedUrls: true,
    });

    if (kodeCabang) {
      return NextResponse.json({
        tanggal,
        kodeCabang,
        stories: buildDokumentasiStories(records),
        reportCount: records.length,
      });
    }

    return NextResponse.json({
      tanggal,
      branches: buildDokumentasiBranchSummaries(records),
      reportCount: records.length,
    });
  } catch (e) {
    const message =
      e instanceof Error ? e.message : "Gagal memuat dokumentasi.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
