import { NextResponse } from "next/server";
import {
  assertBuktiCount,
  assertBuktiFile,
  sanitizeFileName,
  type DailyReportBuktiItem,
  type DailyReportRecord,
} from "@/lib/daily-report-api";
import {
  DAILY_REPORT_BUCKET,
  getSupabaseAdmin,
  isSupabaseConfigured,
} from "@/lib/supabase";
import { verifyAdminAccess } from "@/lib/daily-report-admin-server";

export const runtime = "nodejs";

function supabaseNotReady() {
  return NextResponse.json(
    {
      error:
        "Supabase belum dikonfigurasi. Ikuti supabase/README.md lalu set .env.local.",
    },
    { status: 503 },
  );
}

function checkViewAccess(request: Request) {
  return verifyAdminAccess(request);
}

type FinalizeBody = {
  reportId?: string;
  kodeCabang?: string;
  tanggalKunjungan?: string;
  jenisProduk?: string;
  payload?: Record<string, unknown>;
  buktiPaths?: string[];
  buktiNames?: string[];
};

/** Simpan report setelah file diupload langsung ke Supabase (signed URL). */
export async function POST(request: Request) {
  try {
    if (!isSupabaseConfigured()) return supabaseNotReady();

    const contentType = request.headers.get("content-type") || "";

    // Mode baru: JSON (file sudah di storage)
    if (contentType.includes("application/json")) {
      const body = (await request.json()) as FinalizeBody;
      const reportId = String(body.reportId ?? "").trim();
      const kodeCabang = String(body.kodeCabang ?? "").trim();
      const tanggalKunjungan = String(body.tanggalKunjungan ?? "").trim();
      const jenisProduk = String(body.jenisProduk ?? "").trim();
      const buktiPaths = Array.isArray(body.buktiPaths) ? body.buktiPaths : [];
      const buktiNames = Array.isArray(body.buktiNames) ? body.buktiNames : [];
      const payload = (body.payload && typeof body.payload === "object"
        ? body.payload
        : {}) as Record<string, unknown>;

      if (!reportId || !kodeCabang || !tanggalKunjungan || !jenisProduk) {
        return NextResponse.json(
          { error: "Data report tidak lengkap." },
          { status: 400 },
        );
      }

      assertBuktiCount(buktiPaths.length);
      if (buktiNames.length !== buktiPaths.length) {
        return NextResponse.json(
          { error: "Daftar nama file tidak cocok." },
          { status: 400 },
        );
      }

      // Pastikan path milik reportId ini
      const prefix = `${tanggalKunjungan}/${kodeCabang}/${reportId}/`;
      for (const path of buktiPaths) {
        if (!String(path).startsWith(prefix)) {
          return NextResponse.json(
            { error: "Path bukti tidak valid." },
            { status: 400 },
          );
        }
      }

      const supabase = getSupabaseAdmin();
      const { data, error } = await supabase
        .from("daily_reports")
        .insert({
          id: reportId,
          kode_cabang: kodeCabang,
          tanggal_kunjungan: tanggalKunjungan,
          jenis_produk: jenisProduk,
          payload: {
            ...payload,
            kodeCabang,
            tanggalKunjungan,
            jenisProduk,
          },
          bukti_paths: buktiPaths,
          bukti_names: buktiNames,
        })
        .select("id, created_at")
        .single();

      if (error) {
        return NextResponse.json(
          { error: `Gagal simpan report: ${error.message}` },
          { status: 500 },
        );
      }

      return NextResponse.json({
        ok: true,
        id: data.id,
        createdAt: data.created_at,
        buktiPaths,
        buktiNames,
      });
    }

    // Legacy FormData (masih didukung untuk file kecil)
    const form = await request.formData();
    const payloadRaw = form.get("payload");
    if (typeof payloadRaw !== "string") {
      return NextResponse.json(
        { error: "Payload report tidak valid." },
        { status: 400 },
      );
    }

    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(payloadRaw) as Record<string, unknown>;
    } catch {
      return NextResponse.json(
        { error: "Payload report tidak valid (JSON)." },
        { status: 400 },
      );
    }

    const kodeCabang = String(payload.kodeCabang ?? "").trim();
    const tanggalKunjungan = String(payload.tanggalKunjungan ?? "").trim();
    const jenisProduk = String(payload.jenisProduk ?? "").trim();

    if (!kodeCabang || !tanggalKunjungan || !jenisProduk) {
      return NextResponse.json(
        { error: "Kode Cabang, Tanggal, dan Jenis Produk wajib." },
        { status: 400 },
      );
    }

    const files = form
      .getAll("bukti")
      .filter((item): item is File => item instanceof File && item.size > 0);

    assertBuktiCount(files.length);
    for (const file of files) {
      assertBuktiFile(file);
    }

    const supabase = getSupabaseAdmin();
    const reportId = crypto.randomUUID();
    const buktiPaths: string[] = [];
    const buktiNames: string[] = [];

    for (const file of files) {
      const safeName = sanitizeFileName(file.name || "bukti.bin");
      const path = `${tanggalKunjungan}/${kodeCabang}/${reportId}/${safeName}`;
      const buffer = Buffer.from(await file.arrayBuffer());

      const { error: uploadError } = await supabase.storage
        .from(DAILY_REPORT_BUCKET)
        .upload(path, buffer, {
          contentType: file.type || "application/octet-stream",
          upsert: false,
        });

      if (uploadError) {
        return NextResponse.json(
          { error: `Gagal upload "${file.name}": ${uploadError.message}` },
          { status: 500 },
        );
      }

      buktiPaths.push(path);
      buktiNames.push(file.name);
    }

    const { data, error } = await supabase
      .from("daily_reports")
      .insert({
        id: reportId,
        kode_cabang: kodeCabang,
        tanggal_kunjungan: tanggalKunjungan,
        jenis_produk: jenisProduk,
        payload,
        bukti_paths: buktiPaths,
        bukti_names: buktiNames,
      })
      .select("id, created_at")
      .single();

    if (error) {
      return NextResponse.json(
        { error: `Gagal simpan report: ${error.message}` },
        { status: 500 },
      );
    }

    return NextResponse.json({
      ok: true,
      id: data.id,
      createdAt: data.created_at,
      buktiPaths,
      buktiNames,
    });
  } catch (e) {
    const message =
      e instanceof Error ? e.message : "Gagal menyimpan daily report.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function GET(request: Request) {
  try {
    if (!isSupabaseConfigured()) return supabaseNotReady();

    const access = checkViewAccess(request);
    if (!access.ok) {
      return NextResponse.json({ error: access.error }, { status: access.status });
    }

    const url = new URL(request.url);
    const limit = Math.min(
      Number(url.searchParams.get("limit") || 200) || 200,
      500,
    );
    const jenisProduk = url.searchParams.get("jenisProduk")?.trim() || "";
    const tanggal = url.searchParams.get("tanggal")?.trim() || "";
    const tanggalDari = url.searchParams.get("tanggalDari")?.trim() || "";
    const tanggalSampai = url.searchParams.get("tanggalSampai")?.trim() || "";
    const kodeCabang = url.searchParams.get("kodeCabang")?.trim() || "";

    const supabase = getSupabaseAdmin();
    let query = supabase
      .from("daily_reports")
      .select(
        "id, created_at, kode_cabang, tanggal_kunjungan, jenis_produk, payload, bukti_paths, bukti_names",
      )
      .order("created_at", { ascending: false })
      .limit(limit);

    if (jenisProduk) query = query.eq("jenis_produk", jenisProduk);
    if (tanggal) {
      query = query.eq("tanggal_kunjungan", tanggal);
    } else {
      if (tanggalDari) query = query.gte("tanggal_kunjungan", tanggalDari);
      if (tanggalSampai) query = query.lte("tanggal_kunjungan", tanggalSampai);
    }
    if (kodeCabang) query = query.eq("kode_cabang", kodeCabang);

    const id = url.searchParams.get("id")?.trim() || "";
    if (id) query = query.eq("id", id);

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const rows = (data ?? []) as Omit<DailyReportRecord, "bukti">[];
    const allPaths = rows.flatMap((row) => row.bukti_paths || []);

    const signedMap = new Map<string, string>();
    if (allPaths.length > 0) {
      const { data: signed, error: signError } = await supabase.storage
        .from(DAILY_REPORT_BUCKET)
        .createSignedUrls(allPaths, 60 * 60);

      if (signError) {
        return NextResponse.json(
          { error: `Gagal buat link foto: ${signError.message}` },
          { status: 500 },
        );
      }

      for (const item of signed ?? []) {
        if (item.path && item.signedUrl) {
          signedMap.set(item.path, item.signedUrl);
        }
      }
    }

    const reports: DailyReportRecord[] = rows.map((row) => {
      const bukti: DailyReportBuktiItem[] = (row.bukti_paths || []).map(
        (path, index) => ({
          path,
          name: row.bukti_names?.[index] || path.split("/").pop() || "file",
          url: signedMap.get(path) || "",
          contentType: null,
        }),
      );
      return { ...row, bukti };
    });

    return NextResponse.json({ reports });
  } catch (e) {
    const message =
      e instanceof Error ? e.message : "Gagal mengambil daily report.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
