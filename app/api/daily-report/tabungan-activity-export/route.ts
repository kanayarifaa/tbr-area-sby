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
  createdAtWindowForAsOf,
  tabunganActivityFilename,
} from "@/lib/tabungan-activity-export";
import type { TabunganTargetRow } from "@/lib/tabungan-target-reference";
import { periodKeyFromDate } from "@/lib/tabungan-week-calendar";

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
    const tanggalSampai = String(body.tanggalSampai || "").trim();
    const tanggalDari = String(body.tanggalDari || "").trim();
    const kodeCabang = String(body.kodeCabang || "").trim() || undefined;

    if (!tanggalSampai) {
      return NextResponse.json(
        { error: "Isi tanggal selesai (Dashboard as-of date)." },
        { status: 400 },
      );
    }
    if (tanggalDari && tanggalDari > tanggalSampai) {
      return NextResponse.json(
        { error: "Tanggal mulai tidak boleh setelah tanggal selesai." },
        { status: 400 },
      );
    }

    const asOf = tanggalSampai;
    const period = periodKeyFromDate(asOf);
    const supabase = getSupabaseAdmin();

    const { data: active, error: activeError } = await supabase
      .from("tabungan_target_references")
      .select("id, rows, period, original_filename")
      .eq("period", period)
      .eq("is_active", true)
      .order("uploaded_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (activeError) {
      return NextResponse.json(
        {
          error: activeError.message.includes("tabungan_target_references")
            ? "Tabel Target Tabungan belum dibuat. Jalankan supabase/tabungan-target-references.sql di Supabase."
            : activeError.message,
        },
        { status: 500 },
      );
    }

    if (!active?.rows || !Array.isArray(active.rows) || active.rows.length === 0) {
      return NextResponse.json(
        {
          error: "Target Reference Tabungan untuk periode ini belum tersedia.",
          code: "TARGET_REFERENCE_MISSING",
          period,
        },
        { status: 409 },
      );
    }

    const { createdAtDari, createdAtSampai } = createdAtWindowForAsOf(asOf);
    const allReports = (await fetchDailyReports({
      jenisProduk: "Tabungan",
      createdAtDari,
      createdAtSampai,
      kodeCabang,
      fetchAll: true,
      withSignedUrls: false,
    })) as DailyReportRecord[];

    const buffer = await buildTabunganActivityExcelBuffer({
      asOf,
      allReports,
      targetRows: active.rows as TabunganTargetRow[],
    });

    const filename = tabunganActivityFilename(asOf);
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
          e instanceof Error
            ? e.message
            : "Gagal membuat Excel Activity Tabungan.",
      },
      { status: 500 },
    );
  }
}
