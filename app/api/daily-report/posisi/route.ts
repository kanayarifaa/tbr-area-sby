import { NextResponse } from "next/server";
import { buildMerchantSummaryPreviewRows } from "@/lib/daily-report-excel";
import { fetchDailyReports } from "@/lib/daily-report-fetch";
import { firstOfMonth, todayISODate } from "@/lib/daily-report-view";
import { isSupabaseConfigured } from "@/lib/supabase";

export const runtime = "nodejs";

/** Rekap posisi cabang Merchant (DTD + MTD) — terbuka untuk PIC/cabang. */
export async function GET(request: Request) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { error: "Supabase belum dikonfigurasi." },
        { status: 503 },
      );
    }

    const url = new URL(request.url);
    const tanggalSampai =
      url.searchParams.get("tanggalSampai")?.trim() || todayISODate();
    const tanggalDari =
      url.searchParams.get("tanggalDari")?.trim() || tanggalSampai;
    const kodeCabang = url.searchParams.get("kodeCabang")?.trim() || "";
    const mtdStart = firstOfMonth(tanggalSampai);

    const [dtdRecords, mtdRecords] = await Promise.all([
      fetchDailyReports({
        jenisProduk: "Merchant",
        tanggalDari,
        tanggalSampai,
        kodeCabang: kodeCabang || undefined,
        limit: 800,
      }),
      fetchDailyReports({
        jenisProduk: "Merchant",
        tanggalDari: mtdStart,
        tanggalSampai,
        kodeCabang: kodeCabang || undefined,
        limit: 800,
      }),
    ]);

    const rows = buildMerchantSummaryPreviewRows(dtdRecords, mtdRecords, {
      kodeCabang: kodeCabang || undefined,
    });

    return NextResponse.json({
      tanggalDari,
      tanggalSampai,
      mtdDari: mtdStart,
      kodeCabang: kodeCabang || null,
      dtdCount: dtdRecords.length,
      mtdCount: mtdRecords.length,
      rows,
    });
  } catch (e) {
    const message =
      e instanceof Error ? e.message : "Gagal memuat posisi cabang.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
