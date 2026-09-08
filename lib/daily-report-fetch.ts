import type {
  DailyReportBuktiItem,
  DailyReportRecord,
} from "@/lib/daily-report-api";
import {
  DAILY_REPORT_BUCKET,
  getSupabaseAdmin,
} from "@/lib/supabase";

type FetchOpts = {
  jenisProduk?: string;
  tanggal?: string;
  tanggalDari?: string;
  tanggalSampai?: string;
  kodeCabang?: string;
  limit?: number;
  withSignedUrls?: boolean;
};

export async function fetchDailyReports(
  opts: FetchOpts = {},
): Promise<DailyReportRecord[]> {
  const supabase = getSupabaseAdmin();
  const limit = Math.min(opts.limit ?? 500, 800);

  let query = supabase
    .from("daily_reports")
    .select(
      "id, created_at, kode_cabang, tanggal_kunjungan, jenis_produk, payload, bukti_paths, bukti_names",
    )
    .order("created_at", { ascending: false })
    .limit(limit);

  if (opts.jenisProduk) query = query.eq("jenis_produk", opts.jenisProduk);
  if (opts.tanggal) {
    query = query.eq("tanggal_kunjungan", opts.tanggal);
  } else {
    if (opts.tanggalDari) query = query.gte("tanggal_kunjungan", opts.tanggalDari);
    if (opts.tanggalSampai) {
      query = query.lte("tanggal_kunjungan", opts.tanggalSampai);
    }
  }
  if (opts.kodeCabang) query = query.eq("kode_cabang", opts.kodeCabang);

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  const rows = (data ?? []) as Omit<DailyReportRecord, "bukti">[];
  if (!opts.withSignedUrls) {
    return rows.map((row) => ({ ...row, bukti: [] }));
  }

  const allPaths = rows.flatMap((row) => row.bukti_paths || []);
  const signedMap = new Map<string, string>();

  if (allPaths.length > 0) {
    const { data: signed, error: signError } = await supabase.storage
      .from(DAILY_REPORT_BUCKET)
      .createSignedUrls(allPaths, 60 * 60);
    if (signError) throw new Error(`Gagal buat link foto: ${signError.message}`);
    for (const item of signed ?? []) {
      if (item.path && item.signedUrl) signedMap.set(item.path, item.signedUrl);
    }
  }

  return rows.map((row) => {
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
}
