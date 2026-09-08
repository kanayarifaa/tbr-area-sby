import { NextResponse } from "next/server";
import {
  assertBuktiCount,
  assertBuktiFile,
  sanitizeFileName,
} from "@/lib/daily-report-api";
import {
  DAILY_REPORT_BUCKET,
  getSupabaseAdmin,
  isSupabaseConfigured,
} from "@/lib/supabase";

export const runtime = "nodejs";

type PrepareFile = {
  name?: string;
  type?: string;
  size?: number;
};

function guessContentType(name: string, type?: string) {
  if (type && type !== "application/octet-stream") return type;
  const ext = name.split(".").pop()?.toLowerCase() || "";
  const map: Record<string, string> = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
    gif: "image/gif",
    heic: "image/heic",
    heif: "image/heif",
    pdf: "application/pdf",
    doc: "application/msword",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    xls: "application/vnd.ms-excel",
    xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  };
  return map[ext] || "image/jpeg";
}

/** Siapkan signed upload URL agar file tidak lewat body Vercel (batas ~4.5MB). */
export async function POST(request: Request) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        {
          error:
            "Supabase belum dikonfigurasi. Ikuti supabase/README.md lalu set .env.local.",
        },
        { status: 503 },
      );
    }

    const body = (await request.json()) as {
      kodeCabang?: string;
      tanggalKunjungan?: string;
      files?: PrepareFile[];
    };

    const kodeCabang = String(body.kodeCabang ?? "").trim();
    const tanggalKunjungan = String(body.tanggalKunjungan ?? "").trim();
    const files = Array.isArray(body.files) ? body.files : [];

    if (!kodeCabang || !tanggalKunjungan) {
      return NextResponse.json(
        { error: "Kode Cabang dan Tanggal wajib." },
        { status: 400 },
      );
    }

    assertBuktiCount(files.length);
    for (const file of files) {
      assertBuktiFile({
        name: String(file.name || "bukti.bin"),
        size: Number(file.size || 0),
      } as File);
    }

    const supabase = getSupabaseAdmin();
    const reportId = crypto.randomUUID();
    const uploads: Array<{
      path: string;
      signedUrl: string;
      token: string;
      contentType: string;
      name: string;
    }> = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i]!;
      const originalName = String(file.name || "bukti.bin");
      const safeName = `${i + 1}-${sanitizeFileName(originalName)}`;
      const path = `${tanggalKunjungan}/${kodeCabang}/${reportId}/${safeName}`;
      const contentType = guessContentType(originalName, file.type);

      const { data, error } = await supabase.storage
        .from(DAILY_REPORT_BUCKET)
        .createSignedUploadUrl(path);

      if (error || !data) {
        return NextResponse.json(
          {
            error: `Gagal siapkan upload "${originalName}": ${error?.message || "unknown"}`,
          },
          { status: 500 },
        );
      }

      uploads.push({
        path: data.path || path,
        signedUrl: data.signedUrl,
        token: data.token,
        contentType,
        name: originalName,
      });
    }

    return NextResponse.json({ reportId, uploads });
  } catch (e) {
    const message =
      e instanceof Error ? e.message : "Gagal menyiapkan upload.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
