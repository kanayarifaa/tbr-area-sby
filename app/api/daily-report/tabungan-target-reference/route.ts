import { NextResponse } from "next/server";
import { verifyAdminAccess } from "@/lib/daily-report-admin-server";
import {
  DAILY_REPORT_BUCKET,
  getSupabaseAdmin,
  isSupabaseConfigured,
} from "@/lib/supabase";
import { parseTabunganTargetWorkbook } from "@/lib/tabungan-target-reference";
import { parsePeriodKey } from "@/lib/tabungan-week-calendar";
import {
  formatWIBDate,
  formatWIBTimeLabel,
  getWIBDate,
} from "@/lib/wib";

export const runtime = "nodejs";

const TABLE = "tabungan_target_references";
const MAX_BYTES = 10 * 1024 * 1024;

function notReady() {
  return NextResponse.json(
    {
      error:
        "Supabase belum dikonfigurasi. Ikuti supabase/README.md lalu set .env.local.",
    },
    { status: 503 },
  );
}

function formatMeta(row: {
  id: string;
  period: string;
  original_filename: string;
  row_count: number;
  uploaded_at: string;
  is_active: boolean;
  week_numbers?: number[] | null;
}) {
  const datePart = formatWIBDate(getWIBDate(new Date(row.uploaded_at)));
  const timePart = formatWIBTimeLabel(row.uploaded_at);
  const [y, m] = row.period.split("-").map(Number);
  const monthNames = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  return {
    id: row.id,
    period: row.period,
    periodLabel: y && m ? `${monthNames[m - 1]} ${y}` : row.period,
    originalFilename: row.original_filename,
    rowCount: row.row_count,
    weekNumbers: row.week_numbers || [],
    uploadedAt: row.uploaded_at,
    isActive: row.is_active,
    lastUpdatedLabel: timePart ? `${datePart} • ${timePart}` : datePart,
    statusLabel: row.is_active ? "Active" : "Previous",
  };
}

type MetaRow = {
  id: string;
  period: string;
  original_filename: string;
  row_count: number;
  uploaded_at: string;
  is_active: boolean;
  week_numbers?: number[] | null;
};

export async function GET(request: Request) {
  const access = verifyAdminAccess(request);
  if (!access.ok) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }
  if (!isSupabaseConfigured()) return notReady();

  try {
    const url = new URL(request.url);
    const period = String(url.searchParams.get("period") || "").trim();
    const supabase = getSupabaseAdmin();

    let activeQuery = supabase
      .from(TABLE)
      .select(
        "id, period, original_filename, row_count, uploaded_at, is_active, week_numbers",
      )
      .eq("is_active", true)
      .order("uploaded_at", { ascending: false });

    if (period) activeQuery = activeQuery.eq("period", period);

    const { data: activeRows, error: activeError } = await activeQuery.limit(1);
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

    const { data: history } = await supabase
      .from(TABLE)
      .select(
        "id, period, original_filename, row_count, uploaded_at, is_active, week_numbers",
      )
      .order("period", { ascending: false })
      .order("uploaded_at", { ascending: false })
      .limit(24);

    const active = (activeRows?.[0] as MetaRow | undefined) ?? null;
    return NextResponse.json({
      active: active ? formatMeta(active) : null,
      history: ((history || []) as MetaRow[]).map(formatMeta),
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Gagal memuat Target Reference." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const access = verifyAdminAccess(request);
  if (!access.ok) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }
  if (!isSupabaseConfigured()) return notReady();

  try {
    const form = await request.formData();
    const file = form.get("file");
    const periodRaw = String(form.get("period") || "").trim();

    if (!periodRaw) {
      return NextResponse.json(
        { error: "Pilih periode Target (bulan/tahun) terlebih dahulu." },
        { status: 400 },
      );
    }
    try {
      parsePeriodKey(periodRaw);
    } catch {
      return NextResponse.json(
        { error: "Format periode harus YYYY-MM (contoh: 2026-09)." },
        { status: 400 },
      );
    }

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Pilih file Excel (.xlsx) terlebih dahulu." },
        { status: 400 },
      );
    }
    const name = file.name || "target.xlsx";
    const lower = name.toLowerCase();
    if (!lower.endsWith(".xlsx") && !lower.endsWith(".xls")) {
      return NextResponse.json(
        { error: "Format file harus .xlsx (disarankan) atau .xls." },
        { status: 400 },
      );
    }
    if (file.size <= 0 || file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Ukuran file tidak valid (maks. 10 MB)." },
        { status: 400 },
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const parsed = parseTabunganTargetWorkbook(buffer);
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const uploadedAt = new Date().toISOString();
    const storagePath = `tabungan-target-reference/${periodRaw}/${Date.now()}-${name.replace(/[^\w.\-()+ ]+/g, "_")}`;

    const { error: uploadError } = await supabase.storage
      .from(DAILY_REPORT_BUCKET)
      .upload(storagePath, buffer, {
        contentType:
          file.type ||
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        upsert: false,
      });

    const notes = uploadError
      ? `storage_upload_failed: ${uploadError.message}`
      : parsed.data.warnings.slice(0, 5).join(" | ") || null;

    const { data: inserted, error: insertError } = await supabase
      .from(TABLE)
      .insert({
        uploaded_at: uploadedAt,
        period: periodRaw,
        original_filename: name,
        is_active: false,
        row_count: parsed.data.rows.length,
        week_numbers: parsed.data.weekNumbers,
        rows: parsed.data.rows,
        storage_path: uploadError ? null : storagePath,
        notes,
      })
      .select(
        "id, period, original_filename, row_count, uploaded_at, is_active, week_numbers",
      )
      .single();

    if (insertError || !inserted) {
      return NextResponse.json(
        {
          error: insertError?.message.includes("tabungan_target_references")
            ? "Tabel Target Tabungan belum dibuat. Jalankan supabase/tabungan-target-references.sql di Supabase."
            : insertError?.message || "Gagal menyimpan Target Reference.",
        },
        { status: 500 },
      );
    }

    const { data: activated, error: activateError } = await supabase
      .from(TABLE)
      .update({ is_active: true })
      .eq("id", inserted.id)
      .select(
        "id, period, original_filename, row_count, uploaded_at, is_active, week_numbers",
      )
      .single();

    if (activateError || !activated) {
      return NextResponse.json(
        {
          error:
            activateError?.message ||
            "Target tersimpan tetapi gagal diaktifkan. Target lama tetap aktif.",
        },
        { status: 500 },
      );
    }

    await supabase
      .from(TABLE)
      .update({ is_active: false })
      .eq("period", periodRaw)
      .eq("is_active", true)
      .neq("id", inserted.id);

    return NextResponse.json({
      ok: true,
      message: `Target Reference periode ${periodRaw} berhasil diupload dan aktif.`,
      active: formatMeta(activated as MetaRow),
      warnings: parsed.data.warnings.slice(0, 5),
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Gagal upload Target Reference." },
      { status: 500 },
    );
  }
}
