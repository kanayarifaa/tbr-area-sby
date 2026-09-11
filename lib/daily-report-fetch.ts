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
  /** Optional created_at lower bound (ISO). Used for cutoff-aware Activity export. */
  createdAtDari?: string;
  /** Optional created_at upper bound (ISO). */
  createdAtSampai?: string;
  kodeCabang?: string;
  /** Max rows for a single-page fetch (capped). Ignored when fetchAll is true. */
  limit?: number;
  /**
   * Paginate until exhausted (needed for Branch Position MTD across many branches).
   * Hard safety cap: 5000 rows.
   */
  fetchAll?: boolean;
  withSignedUrls?: boolean;
};

const PAGE_SIZE = 1000;
const FETCH_ALL_SAFETY_CAP = 5000;

type Row = Omit<DailyReportRecord, "bukti">;

function applyFilters(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  query: any,
  opts: FetchOpts,
) {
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
  if (opts.createdAtDari) query = query.gte("created_at", opts.createdAtDari);
  if (opts.createdAtSampai) query = query.lte("created_at", opts.createdAtSampai);
  return query;
}

async function attachSignedUrls(rows: Row[]): Promise<DailyReportRecord[]> {
  if (rows.length === 0) return [];
  const supabase = getSupabaseAdmin();
  const allPaths = rows.flatMap((row) => row.bukti_paths || []);
  const signedMap = new Map<string, string>();

  if (allPaths.length > 0) {
    // createSignedUrls has practical batch limits — chunk paths
    const CHUNK = 100;
    for (let i = 0; i < allPaths.length; i += CHUNK) {
      const slice = allPaths.slice(i, i + CHUNK);
      const { data: signed, error: signError } = await supabase.storage
        .from(DAILY_REPORT_BUCKET)
        .createSignedUrls(slice, 60 * 60);
      if (signError) {
        throw new Error(`Gagal buat link foto: ${signError.message}`);
      }
      for (const item of signed ?? []) {
        if (item.path && item.signedUrl) signedMap.set(item.path, item.signedUrl);
      }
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

export async function fetchDailyReports(
  opts: FetchOpts = {},
): Promise<DailyReportRecord[]> {
  const supabase = getSupabaseAdmin();
  const selectCols =
    "id, created_at, kode_cabang, tanggal_kunjungan, jenis_produk, payload, bukti_paths, bukti_names";

  let rows: Row[] = [];

  if (opts.fetchAll) {
    let from = 0;
    while (from < FETCH_ALL_SAFETY_CAP) {
      const to = Math.min(from + PAGE_SIZE - 1, FETCH_ALL_SAFETY_CAP - 1);
      let query = supabase
        .from("daily_reports")
        .select(selectCols)
        .order("created_at", { ascending: false })
        .range(from, to);
      query = applyFilters(query, opts);
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      const batch = (data ?? []) as Row[];
      rows = rows.concat(batch);
      if (batch.length < PAGE_SIZE) break;
      from += PAGE_SIZE;
    }
  } else {
    const limit = Math.min(opts.limit ?? 500, 1000);
    let query = supabase
      .from("daily_reports")
      .select(selectCols)
      .order("created_at", { ascending: false })
      .limit(limit);
    query = applyFilters(query, opts);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    rows = (data ?? []) as Row[];
  }

  if (!opts.withSignedUrls) {
    return rows.map((row) => ({ ...row, bukti: [] }));
  }
  return attachSignedUrls(rows);
}
