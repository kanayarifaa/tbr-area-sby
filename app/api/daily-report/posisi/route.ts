import { NextResponse } from "next/server";
import { buildMerchantSummaryPreviewRows } from "@/lib/daily-report-excel";
import { fetchDailyReports } from "@/lib/daily-report-fetch";
import { firstOfMonth, todayISODate } from "@/lib/daily-report-view";
import { isSupabaseConfigured } from "@/lib/supabase";

export const runtime = "nodejs";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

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
    const today = todayISODate();
    const tanggalSampaiRaw =
      url.searchParams.get("tanggalSampai")?.trim() || today;
    const tanggalDariRaw =
      url.searchParams.get("tanggalDari")?.trim() || tanggalSampaiRaw;
    const kodeCabang = url.searchParams.get("kodeCabang")?.trim() || "";

    const tanggalSampai = DATE_RE.test(tanggalSampaiRaw)
      ? tanggalSampaiRaw
      : today;
    const tanggalDari = DATE_RE.test(tanggalDariRaw)
      ? tanggalDariRaw
      : tanggalSampai;

    if (tanggalDari > tanggalSampai) {
      return NextResponse.json(
        { error: "Tanggal awal tidak boleh setelah tanggal akhir." },
        { status: 400 },
      );
    }

    const mtdStart = firstOfMonth(tanggalSampai);

    const [dtdRecords, mtdRecords] = await Promise.all([
      fetchDailyReports({
        jenisProduk: "Merchant",
        tanggalDari,
        tanggalSampai,
        kodeCabang: kodeCabang || undefined,
        fetchAll: true,
      }),
      fetchDailyReports({
        jenisProduk: "Merchant",
        tanggalDari: mtdStart,
        tanggalSampai,
        kodeCabang: kodeCabang || undefined,
        fetchAll: true,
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
