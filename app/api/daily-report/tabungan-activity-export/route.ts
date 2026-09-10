import { NextResponse } from "next/server";
import type { DailyReportRecord } from "@/lib/daily-report-api";
import { verifyAdminAccess } from "@/lib/daily-report-admin-server";
import { fetchDailyReports } from "@/lib/daily-report-fetch";
import {
  getSupabaseAdmin,
  isSupabaseConfigured,
} from "@/lib/supabase";
import {
  buildTabunganActivityExcelBuffer,
  mtdRangeForTabungan,
  tabunganActivityFilename,
} from "@/lib/tabungan-activity-export";
import type { TabunganCifRefRow } from "@/lib/tabungan-cif-reference";

export const runtime = "nodejs";

type Body = {
  tanggalDari?: string;
  tanggalSampai?: string;
  kodeCabang?: string;
};

export async function POST(request: Request) {
  const access = verifyAdminAccess(request);
  if (!access.ok) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase belum dikonfigurasi." },
      { status: 503 },
    );
  }

  try {
    const body = (await request.json()) as Body;
    const tanggalDari = String(body.tanggalDari || "").trim();
    const tanggalSampai = String(body.tanggalSampai || "").trim();
    const kodeCabang = String(body.kodeCabang || "").trim() || undefined;

    if (!tanggalDari || !tanggalSampai) {
      return NextResponse.json(
        { error: "Isi tanggal mulai dan tanggal selesai." },
        { status: 400 },
      );
    }
    if (tanggalDari > tanggalSampai) {
      return NextResponse.json(
        { error: "Tanggal mulai tidak boleh setelah tanggal selesai." },
        { status: 400 },
      );
    }

    const supabase = getSupabaseAdmin();
    const { data: active, error: activeError } = await supabase
      .from("tabungan_cif_references")
      .select("id, rows, original_filename")
      .eq("is_active", true)
      .order("uploaded_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (activeError) {
      return NextResponse.json(
        {
          error:
            activeError.message.includes("tabungan_cif_references")
              ? "Tabel referensi Tabungan belum dibuat. Jalankan supabase/tabungan-cif-references.sql di Supabase."
              : activeError.message,
        },
        { status: 500 },
      );
    }

    if (!active?.rows || !Array.isArray(active.rows) || active.rows.length === 0) {
      return NextResponse.json(
        {
          error: "Reference file Open New CIF 3P+1i belum tersedia.",
          code: "CIF_REFERENCE_MISSING",
        },
        { status: 409 },
      );
    }

    const cifRows = active.rows as TabunganCifRefRow[];
    const mtd = mtdRangeForTabungan(tanggalSampai);
    // Activity template: Detail DTD = end date (DTD day); Detail MTD = month-to-date.
    const dtdDari = tanggalSampai;
    const dtdSampai = tanggalSampai;

    const [dtdReports, mtdReports] = await Promise.all([
      fetchDailyReports({
        jenisProduk: "Tabungan",
        tanggalDari: dtdDari,
        tanggalSampai: dtdSampai,
        kodeCabang,
        fetchAll: true,
        withSignedUrls: false,
      }) as Promise<DailyReportRecord[]>,
      fetchDailyReports({
        jenisProduk: "Tabungan",
        tanggalDari: mtd.tanggalDari,
        tanggalSampai: mtd.tanggalSampai,
        kodeCabang,
        fetchAll: true,
        withSignedUrls: false,
      }) as Promise<DailyReportRecord[]>,
    ]);

    const buffer = await buildTabunganActivityExcelBuffer({
      dtdReports,
      mtdReports,
      cifRows,
      tanggalDari,
      tanggalSampai,
    });

    const filename = tabunganActivityFilename(tanggalDari, tanggalSampai);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    return NextResponse.json(
      {
        error:
          e instanceof Error ? e.message : "Gagal membuat Excel Activity Tabungan.",
      },
      { status: 500 },
    );
  }
}
