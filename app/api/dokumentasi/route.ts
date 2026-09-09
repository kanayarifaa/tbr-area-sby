import { NextResponse } from "next/server";
import { fetchDailyReports } from "@/lib/daily-report-fetch";
import {
  buildDokumentasiBranchSummaries,
  buildDokumentasiStories,
  todayISODate,
} from "@/lib/daily-report-view";
import { isSupabaseConfigured } from "@/lib/supabase";

export const runtime = "nodejs";

/** Dokumentasi foto — data nyata dari Supabase saja. */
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
    const tanggalDari =
      url.searchParams.get("tanggalDari")?.trim() || tanggal;
    const tanggalSampai =
      url.searchParams.get("tanggalSampai")?.trim() || tanggal;
    const kodeCabang = url.searchParams.get("kodeCabang")?.trim() || "";
    const isRange = tanggalDari !== tanggalSampai;

    const records = await fetchDailyReports({
      jenisProduk: "Merchant",
      ...(isRange
        ? { tanggalDari, tanggalSampai }
        : { tanggal: tanggalSampai }),
      kodeCabang: kodeCabang || undefined,
      limit: 500,
      withSignedUrls: true,
    });

    if (kodeCabang) {
      const stories = buildDokumentasiStories(records);
      return NextResponse.json({
        tanggal: tanggalSampai,
        tanggalDari,
        tanggalSampai,
        kodeCabang,
        stories,
        reportCount: records.length,
      });
    }

    const branches = buildDokumentasiBranchSummaries(records);
    return NextResponse.json({
      tanggal: tanggalSampai,
      tanggalDari,
      tanggalSampai,
      branches,
      reportCount: records.length,
    });
  } catch (e) {
    const message =
      e instanceof Error ? e.message : "Gagal memuat dokumentasi.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
