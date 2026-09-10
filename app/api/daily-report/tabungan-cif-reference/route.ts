import { NextResponse } from "next/server";
import { verifyAdminAccess } from "@/lib/daily-report-admin-server";
import {
  DAILY_REPORT_BUCKET,
  getSupabaseAdmin,
  isSupabaseConfigured,
} from "@/lib/supabase";
import { parseOpenNewCifWorkbook } from "@/lib/tabungan-cif-reference";
import {
  formatWIBDate,
  formatWIBTimeLabel,
  getWIBDate,
} from "@/lib/wib";

export const runtime = "nodejs";

const TABLE = "tabungan_cif_references";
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
  original_filename: string;
  sheet_name: string;
  row_count: number;
  uploaded_at: string;
  is_active: boolean;
}) {
  // Derive calendar date in WIB from the full timestamp (not UTC slice).
  const datePart = formatWIBDate(getWIBDate(new Date(row.uploaded_at)));
  const timePart = formatWIBTimeLabel(row.uploaded_at);
  return {
    id: row.id,
    originalFilename: row.original_filename,
    sheetName: row.sheet_name,
    rowCount: row.row_count,
    uploadedAt: row.uploaded_at,
    isActive: row.is_active,
    lastUpdatedLabel: timePart
      ? `${datePart} • ${timePart}`
      : datePart,
    statusLabel: row.is_active ? "Active" : "Previous",
  };
}

export async function GET(request: Request) {
  const access = verifyAdminAccess(request);
  if (!access.ok) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }
  if (!isSupabaseConfigured()) return notReady();

  try {
    const supabase = getSupabaseAdmin();
    const { data: active, error: activeError } = await supabase
      .from(TABLE)
      .select(
        "id, original_filename, sheet_name, row_count, uploaded_at, is_active",
      )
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

    const { data: history } = await supabase
      .from(TABLE)
      .select(
        "id, original_filename, sheet_name, row_count, uploaded_at, is_active",
      )
      .order("uploaded_at", { ascending: false })
      .limit(8);

    return NextResponse.json({
      active: active ? formatMeta(active) : null,
      history: (history || []).map(formatMeta),
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Gagal memuat referensi." },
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
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Pilih file Excel (.xlsx) terlebih dahulu." },
        { status: 400 },
      );
    }

    const name = file.name || "reference.xlsx";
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
    const parsed = parseOpenNewCifWorkbook(buffer);
    if (!parsed.ok) {
      // Keep previous active reference untouched.
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const uploadedAt = new Date().toISOString();
    const storagePath = `tabungan-cif-reference/${getWIBDate()}/${Date.now()}-${name.replace(/[^\w.\-()+ ]+/g, "_")}`;

    const { error: uploadError } = await supabase.storage
      .from(DAILY_REPORT_BUCKET)
      .upload(storagePath, buffer, {
        contentType: file.type || "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        upsert: false,
      });

    // Storage failure is non-fatal for activation if parse succeeded,
    // but we still prefer to keep the original file when possible.
    const notes = uploadError
      ? `storage_upload_failed: ${uploadError.message}`
      : parsed.data.warnings.length
        ? parsed.data.warnings.slice(0, 5).join(" | ")
        : null;

    const { data: inserted, error: insertError } = await supabase
      .from(TABLE)
      .insert({
        uploaded_at: uploadedAt,
        original_filename: name,
        sheet_name: parsed.data.sheetName,
        is_active: false,
        row_count: parsed.data.rows.length,
        rows: parsed.data.rows,
        storage_path: uploadError ? null : storagePath,
        notes,
      })
      .select(
        "id, original_filename, sheet_name, row_count, uploaded_at, is_active",
      )
      .single();

    if (insertError || !inserted) {
      return NextResponse.json(
        {
          error:
            insertError?.message.includes("tabungan_cif_references")
              ? "Tabel referensi Tabungan belum dibuat. Jalankan supabase/tabungan-cif-references.sql di Supabase."
              : insertError?.message || "Gagal menyimpan referensi.",
        },
        { status: 500 },
      );
    }

    // Activate the new row first so a failure never leaves zero active refs.
    // Previous active stays until this succeeds.
    const { data: activated, error: activateError } = await supabase
      .from(TABLE)
      .update({ is_active: true })
      .eq("id", inserted.id)
      .select(
        "id, original_filename, sheet_name, row_count, uploaded_at, is_active",
      )
      .single();

    if (activateError || !activated) {
      return NextResponse.json(
        {
          error:
            activateError?.message ||
            "Referensi tersimpan tetapi gagal diaktifkan. Referensi lama tetap aktif.",
        },
        { status: 500 },
      );
    }

    await supabase
      .from(TABLE)
      .update({ is_active: false })
      .eq("is_active", true)
      .neq("id", inserted.id);

    return NextResponse.json({
      ok: true,
      message: "Reference file Open New CIF 3P+1i berhasil diupload dan aktif.",
      active: formatMeta(activated),
      warnings: parsed.data.warnings.slice(0, 5),
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Gagal upload referensi." },
      { status: 500 },
    );
  }
}
