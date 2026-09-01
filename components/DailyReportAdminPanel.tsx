"use client";

import { useCallback, useEffect, useState } from "react";
import type { DailyReportRecord } from "@/lib/daily-report-api";
import { BRANCH_CODES, PRODUCT_TYPES } from "@/lib/daily-report";
import {
  buildMerchantSummaryPreviewRows,
  buildRawExcelPreviewRows,
  downloadCombinedExcelFromRecords,
  downloadMerchantSummaryExcelFromRecords,
  downloadProductExcelFromRecords,
} from "@/lib/daily-report-excel";
import {
  ADMIN_PASSWORD_HEADER,
  clearStoredAdminPassword,
  getStoredAdminPassword,
  setStoredAdminPassword,
} from "@/lib/daily-report-admin-auth";
import {
  isSupabaseNotConfiguredError,
  loadLocalReports,
  seedLocalMerchantReports,
} from "@/lib/daily-report-local-store";

function isImageName(name: string) {
  return /\.(jpe?g|png|gif|webp|heic|heif)$/i.test(name);
}

function humanizeKey(key: string) {
  return key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function flattenReportPayload(
  value: unknown,
  prefix = "",
): Array<{ label: string; value: string }> {
  if (value === null || value === undefined || value === "") return [];
  if (typeof value !== "object") {
    return [{ label: humanizeKey(prefix), value: String(value) }];
  }
  if (Array.isArray(value)) {
    return value.length > 0
      ? [{ label: humanizeKey(prefix), value: value.join(", ") }]
      : [];
  }

  return Object.entries(value).flatMap(([key, child]) => {
    if (!prefix && ["kodeCabang", "tanggalKunjungan", "jenisProduk"].includes(key)) {
      return [];
    }
    return flattenReportPayload(child, prefix ? `${prefix} · ${key}` : key);
  });
}

const previewMetricKeys = [
  "Peningkatan EDC Optimal",
  "Penawaran Program EDC",
  "Peningkatan USAK",
  "Penawaran Program LVM",
  "MTD EDC",
  "MTD LVM",
  "GMM Cakra EDC",
  "Akuisisi Senator EDC",
  "GMM Cakra LVM",
  "Akuisisi Senator LVM",
  "MTD Ekstensifikasi EDC",
  "MTD Ekstensifikasi LVM",
] as const;

function RawExcelPreview({
  title,
  records,
}: {
  title: string;
  records: DailyReportRecord[];
}) {
  const items = buildRawExcelPreviewRows(records, window.location.origin);
  const columns = Array.from(
    new Set(items.flatMap((item) => Object.keys(item.row))),
  );

  return (
    <section className="rounded-[24px] bg-white p-5 shadow-[0_10px_40px_rgba(0,61,121,0.08)] sm:p-7">
      <h3 className="font-[family-name:var(--font-display)] text-xl font-semibold text-[#1c2b3a]">
        {title}
      </h3>
      <p className="mt-1 text-xs text-[#7a8a99]">
        Preview mengikuti Excel yang dipilih: satu baris = satu report.
      </p>
      <div className="mt-4 overflow-x-auto rounded-2xl border border-[#d9e2f3]">
        <table className="min-w-[900px] border-collapse text-xs">
          <thead>
            <tr>
              <th className="bg-[#203864] px-3 py-3 text-center font-bold text-white">
                Sheet
              </th>
              {columns.map((column) => (
                <th
                  key={column}
                  className="bg-[#203864] px-3 py-3 text-center font-bold text-white"
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => (
              <tr
                key={`${item.sheetName}-${index}`}
                className="border-t border-[#d9e2f3]"
              >
                <td className="whitespace-nowrap bg-[#f5f8fc] px-3 py-2 font-semibold text-[#003d79]">
                  {item.sheetName}
                </td>
                {columns.map((column) => (
                  <td key={column} className="whitespace-nowrap px-3 py-2">
                    {item.row[column] ?? "—"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function previewDate(date: string) {
  if (!date) return "—";
  return new Date(`${date}T00:00:00`).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

type PreviewMode = "raw" | "all" | "merchant-summary" | null;

function MerchantExcelPreview({
  dtdRecords,
  mtdRecords,
  tanggalDari,
  tanggalSampai,
  kodeCabang,
}: {
  dtdRecords: DailyReportRecord[];
  mtdRecords: DailyReportRecord[];
  tanggalDari: string;
  tanggalSampai: string;
  kodeCabang: string;
}) {
  const rows = buildMerchantSummaryPreviewRows(dtdRecords, mtdRecords, {
    kodeCabang: kodeCabang || undefined,
  });
  const total = rows.reduce(
    (result, row) => {
      for (const key of previewMetricKeys) {
        result[key] += Number(row[key] || 0);
      }
      return result;
    },
    Object.fromEntries(
      previewMetricKeys.map((key) => [key, 0]),
    ) as Record<(typeof previewMetricKeys)[number], number>,
  );

  return (
    <section className="rounded-[24px] bg-white p-5 shadow-[0_10px_40px_rgba(0,61,121,0.08)] sm:p-7">
      <div className="mb-4">
        <h3 className="font-[family-name:var(--font-display)] text-xl font-semibold text-[#1c2b3a]">
          Preview Excel Rekap Merchant
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-[#7a8a99]">
          Tampilan ini sama dengan struktur Excel. DTD:{" "}
          {previewDate(tanggalDari)} — {previewDate(tanggalSampai)}. MTD:
          tanggal 1 sampai tanggal akhir yang dipilih.
        </p>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[#d9e2f3]">
        <table className="min-w-[1280px] border-collapse text-xs">
          <thead>
            <tr>
              <th
                rowSpan={4}
                className="bg-[#203864] px-3 py-3 text-center font-bold text-white"
              >
                Kode Unit
              </th>
              <th
                rowSpan={4}
                className="bg-[#203864] px-3 py-3 text-center font-bold text-white"
              >
                Cabang
              </th>
              <th
                rowSpan={4}
                className="bg-[#203864] px-3 py-3 text-center font-bold text-white"
              >
                Kelas Cabang
              </th>
              <th
                colSpan={6}
                className="bg-[#203864] px-3 py-3 text-center font-bold text-white"
              >
                Intensifikasi
              </th>
              <th
                colSpan={6}
                className="bg-[#FFD966] px-3 py-3 text-center font-bold text-black"
              >
                Ekstensifikasi
              </th>
            </tr>
            <tr>
              <th
                colSpan={4}
                className="bg-[#203864] px-3 py-2 text-center font-semibold text-white"
              >
                {tanggalDari && tanggalSampai
                  ? `${previewDate(tanggalDari)} — ${previewDate(tanggalSampai)}`
                  : "DTD"}
              </th>
              <th
                colSpan={2}
                className="bg-[#203864] px-3 py-2 text-center font-semibold text-white"
              >
                MTD
              </th>
              <th
                colSpan={4}
                className="bg-[#FFD966] px-3 py-2 text-center font-semibold text-black"
              >
                {tanggalDari && tanggalSampai
                  ? `${previewDate(tanggalDari)} — ${previewDate(tanggalSampai)}`
                  : "DTD"}
              </th>
              <th
                colSpan={2}
                className="bg-[#FFD966] px-3 py-2 text-center font-semibold text-black"
              >
                MTD
              </th>
            </tr>
            <tr>
              {[
                "EDC",
                "EDC",
                "LVM",
                "LVM",
                "EDC",
                "LVM",
                "EDC",
                "EDC",
                "LVM",
                "LVM",
                "EDC",
                "LVM",
              ].map((label, index) => (
                <th
                  key={`${label}-${index}`}
                  className={`px-3 py-2 text-center font-semibold ${
                    index < 6
                      ? "bg-[#203864] text-white"
                      : "bg-[#FFD966] text-black"
                  }`}
                >
                  {label}
                </th>
              ))}
            </tr>
            <tr>
              <th className="bg-[#203864] px-3 py-2 text-center font-semibold text-white">
                Peningkatan EDC Optimal
              </th>
              <th className="bg-[#203864] px-3 py-2 text-center font-semibold text-white">
                Penawaran Program
              </th>
              <th className="bg-[#203864] px-3 py-2 text-center font-semibold text-white">
                Peningkatan USAK
              </th>
              <th className="bg-[#203864] px-3 py-2 text-center font-semibold text-white">
                Penawaran Program
              </th>
              <th className="bg-[#203864] px-3 py-2 text-center font-semibold text-white">
                EDC
              </th>
              <th className="bg-[#203864] px-3 py-2 text-center font-semibold text-white">
                LVM
              </th>
              <th className="bg-[#FFD966] px-3 py-2 text-center font-semibold text-black">
                GMM CAKRA
              </th>
              <th className="bg-[#FFD966] px-3 py-2 text-center font-semibold text-black">
                AKUISISI SENATOR
              </th>
              <th className="bg-[#FFD966] px-3 py-2 text-center font-semibold text-black">
                GMM CAKRA
              </th>
              <th className="bg-[#FFD966] px-3 py-2 text-center font-semibold text-black">
                AKUISISI SENATOR
              </th>
              <th className="bg-[#FFD966] px-3 py-2 text-center font-semibold text-black">
                EDC
              </th>
              <th className="bg-[#FFD966] px-3 py-2 text-center font-semibold text-black">
                LVM
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={String(row["Kode Unit"])} className="border-t border-[#d9e2f3]">
                <td className="px-3 py-2 text-center">{row["Kode Unit"]}</td>
                <td className="whitespace-nowrap px-3 py-2">{row.Cabang}</td>
                <td className="px-3 py-2 text-center">{row["Kelas Cabang"]}</td>
                {previewMetricKeys.map((key, index) => (
                  <td
                    key={key}
                    className={`px-3 py-2 text-center ${
                      index < 6 ? "bg-[#f5f8fc]" : "bg-[#fffaf0]"
                    }`}
                  >
                    {row[key]}
                  </td>
                ))}
              </tr>
            ))}
            <tr className="border-t-2 border-[#b88600] bg-[#FFC000] font-bold">
              <td className="px-3 py-2 text-center">142</td>
              <td className="px-3 py-2">AREA SURABAYA PEMUDA</td>
              <td className="px-3 py-2 text-center">A.1</td>
              {previewMetricKeys.map((key) => (
                <td key={key} className="px-3 py-2 text-center">
                  {total[key]}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function DailyReportAdminPanel() {
  const [authenticated, setAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [password, setPassword] = useState("");
  const [reports, setReports] = useState<DailyReportRecord[]>([]);
  const [allProductReports, setAllProductReports] = useState<
    DailyReportRecord[]
  >([]);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [jenisProduk, setJenisProduk] = useState("");
  const [tanggalDari, setTanggalDari] = useState("");
  const [tanggalSampai, setTanggalSampai] = useState("");
  const [kodeCabang, setKodeCabang] = useState("");
  const [filterApplied, setFilterApplied] = useState(false);
  const [previewMode, setPreviewMode] = useState<PreviewMode>(null);
  const [usingLocalStore, setUsingLocalStore] = useState(false);
  const [merchantMtdReports, setMerchantMtdReports] = useState<
    DailyReportRecord[]
  >([]);
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    const stored = getStoredAdminPassword();
    if (stored) {
      const timer = window.setTimeout(() => {
        setPassword(stored);
        setAuthenticated(true);
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, []);

  const filterReports = useCallback(
    (list: DailyReportRecord[]) =>
      list.filter((r) => {
        if (jenisProduk && r.jenis_produk !== jenisProduk) return false;
        if (kodeCabang && r.kode_cabang !== kodeCabang) return false;
        if (tanggalDari && r.tanggal_kunjungan < tanggalDari) return false;
        if (tanggalSampai && r.tanggal_kunjungan > tanggalSampai) return false;
        return true;
      }),
    [jenisProduk, kodeCabang, tanggalDari, tanggalSampai],
  );

  const load = useCallback(async () => {
    if (!password) return;
    setLoading(true);
    setError(null);
    setUsingLocalStore(false);
    try {
      const params = new URLSearchParams();
      params.set("limit", "500");
      if (tanggalDari) params.set("tanggalDari", tanggalDari);
      if (tanggalSampai) params.set("tanggalSampai", tanggalSampai);
      if (kodeCabang) params.set("kodeCabang", kodeCabang);

      const res = await fetch(`/api/daily-report?${params.toString()}`, {
        headers: { [ADMIN_PASSWORD_HEADER]: password },
      });
      const data = (await res.json()) as {
        error?: string;
        reports?: DailyReportRecord[];
      };

      if (res.status === 401) {
        clearStoredAdminPassword();
        setAuthenticated(false);
        setPassword("");
        throw new Error("Password salah. Coba lagi.");
      }

      if (
        res.status === 503 &&
        data.error &&
        isSupabaseNotConfiguredError(data.error)
      ) {
        const localAll = loadLocalReports();
        const local = filterReports(localAll);
        setUsingLocalStore(true);
        setAllProductReports(localAll.filter((r) => {
          if (kodeCabang && r.kode_cabang !== kodeCabang) return false;
          if (tanggalDari && r.tanggal_kunjungan < tanggalDari) return false;
          if (tanggalSampai && r.tanggal_kunjungan > tanggalSampai) return false;
          return true;
        }));
        setReports(local);
        setMerchantMtdReports(
          localAll.filter(
            (r) =>
              r.jenis_produk === "Merchant" &&
              (!kodeCabang || r.kode_cabang === kodeCabang) &&
              (!tanggalSampai || r.tanggal_kunjungan <= tanggalSampai) &&
              (!tanggalSampai ||
                r.tanggal_kunjungan >= `${tanggalSampai.slice(0, 7)}-01`),
          ),
        );
        if (local.length === 0) {
          setError(
            "Supabase belum aktif. Minta PIC submit report dulu dari form (data tersimpan sementara di browser ini).",
          );
        }
        return;
      }

      if (!res.ok) {
        throw new Error(data.error || "Gagal memuat data.");
      }

      const allReports = data.reports || [];
      setAllProductReports(allReports);
      setReports(filterReports(allReports));

      if (jenisProduk === "Merchant") {
        const mtdEnd =
          tanggalSampai || new Date().toISOString().slice(0, 10);
        const mtdParams = new URLSearchParams({
          limit: "500",
          jenisProduk: "Merchant",
          tanggalDari: `${mtdEnd.slice(0, 7)}-01`,
          tanggalSampai: mtdEnd,
        });
        if (kodeCabang) mtdParams.set("kodeCabang", kodeCabang);
        const mtdRes = await fetch(`/api/daily-report?${mtdParams}`, {
          headers: { [ADMIN_PASSWORD_HEADER]: password },
        });
        const mtdData = (await mtdRes.json()) as {
          error?: string;
          reports?: DailyReportRecord[];
        };
        if (!mtdRes.ok) {
          throw new Error(mtdData.error || "Gagal memuat data MTD.");
        }
        setMerchantMtdReports(mtdData.reports || []);
      } else {
        setMerchantMtdReports([]);
      }
    } catch (e) {
      setReports([]);
      setError(e instanceof Error ? e.message : "Gagal memuat data.");
    } finally {
      setLoading(false);
    }
  }, [password, jenisProduk, tanggalDari, tanggalSampai, kodeCabang, filterReports]);

  useEffect(() => {
    if (authenticated && password) {
      const timer = window.setTimeout(() => {
        void load();
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [authenticated, password, load]);

  function onLogin(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = passwordInput.trim();
    if (!trimmed) {
      setError("Masukkan password admin.");
      return;
    }
    setPassword(trimmed);
    setStoredAdminPassword(trimmed);
    setAuthenticated(true);
    setFilterApplied(false);
    setPreviewMode(null);
    setError(null);
  }

  const exportOpts = { tanggalDari, tanggalSampai };

  function onExportRaw() {
    setPreviewMode("raw");
    setExporting(true);
    setError(null);
    try {
      downloadCombinedExcelFromRecords(
        reports,
        window.location.origin,
        exportOpts,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal export Excel.");
    } finally {
      setExporting(false);
    }
  }

  function onExportAllProducts() {
    setPreviewMode("all");
    setExporting(true);
    setError(null);
    try {
      downloadCombinedExcelFromRecords(
        allProductReports,
        window.location.origin,
        exportOpts,
      );
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Gagal export semua produk.",
      );
    } finally {
      setExporting(false);
    }
  }

  function onExportProduct(product: string) {
    setPreviewMode("raw");
    setExporting(true);
    setError(null);
    try {
      downloadProductExcelFromRecords(
        reports,
        window.location.origin,
        product,
        exportOpts,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal export Excel.");
    } finally {
      setExporting(false);
    }
  }

  function onExportMerchantSummary() {
    if (!tanggalDari || !tanggalSampai) {
      setError("Isi Tanggal dari dan Tanggal sampai untuk rekap DTD + MTD.");
      return;
    }
    if (tanggalDari > tanggalSampai) {
      setError("Tanggal dari tidak boleh melebihi Tanggal sampai.");
      return;
    }

    setExporting(true);
    setPreviewMode("merchant-summary");
    setError(null);
    try {
      downloadMerchantSummaryExcelFromRecords(reports, merchantMtdReports, {
        tanggalDari,
        tanggalSampai,
        origin: window.location.origin,
        kodeCabang: kodeCabang || undefined,
      });
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Gagal export rekap Merchant.",
      );
    } finally {
      setExporting(false);
    }
  }

  async function onSeedExample() {
    setSeeding(true);
    setError(null);
    try {
      const count = seedLocalMerchantReports();
      setUsingLocalStore(true);
      await load();
      setError(`Data contoh berhasil dimuat: ${count} report Merchant.`);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Gagal membuat data contoh.",
      );
    } finally {
      setSeeding(false);
    }
  }

  if (!authenticated) {
    return (
      <div className="mx-auto w-full max-w-md px-5 sm:px-8">
        <section className="rounded-[24px] bg-white p-8 shadow-[0_10px_40px_rgba(0,61,121,0.08)]">
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold text-[#1c2b3a]">
            Admin Daily Report
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#7a8a99]">
            Halaman ini khusus supervisor/admin. PIC tidak perlu akses di sini.
          </p>
          <form onSubmit={onLogin} className="mt-6 space-y-4">
            <label className="block text-sm">
              <span className="font-semibold text-[#1c2b3a]">Password admin</span>
              <input
                type="password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                className="mt-1.5 w-full rounded-2xl bg-[#e8eef5] px-4 py-3 text-sm text-[#1c2b3a] outline-none ring-[#007dff] focus:ring-2"
                autoComplete="current-password"
              />
            </label>
            {error && (
              <p className="rounded-2xl bg-[#fff1f1] px-4 py-3 text-sm text-[#9b1c1c]">
                {error}
              </p>
            )}
            <button
              type="submit"
              className="w-full rounded-full bg-[#007dff] px-6 py-3.5 text-sm font-semibold text-white hover:bg-[#006ae0]"
            >
              Masuk
            </button>
          </form>
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-5 sm:px-8">
      <section className="rounded-[24px] bg-white p-6 shadow-[0_10px_40px_rgba(0,61,121,0.08)] sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm text-[#7a8a99]">
              Gunakan filter untuk meninjau data, melihat bukti dokumentasi, dan
              mengunduh laporan sesuai kebutuhan.
            </p>
          </div>
        </div>

        {usingLocalStore && (
          <div className="mt-4 rounded-2xl bg-[#fff8e8] px-4 py-3 text-sm text-[#92400e]">
            <p>
              Mode sementara: data dari browser ini (Supabase belum aktif).
              Excel tetap bisa diunduh. Setup Supabase agar data tersimpan
              permanen.
            </p>
            <button
              type="button"
              onClick={() => void onSeedExample()}
              disabled={seeding}
              className="mt-3 rounded-full bg-[#ffb81c] px-5 py-2.5 text-xs font-semibold text-[#1c2b3a] hover:bg-[#f2a900] disabled:opacity-50"
            >
              {seeding ? "Membuat data contoh…" : "Muat data contoh Agustus"}
            </button>
          </div>
        )}

        <div className="mt-6 space-y-3">
          <label className="block text-sm">
            <span className="font-semibold text-[#1c2b3a]">Kode Cabang</span>
            <select
              value={kodeCabang}
              onChange={(e) => {
                setKodeCabang(e.target.value);
                setFilterApplied(false);
                setPreviewMode(null);
              }}
              className="mt-1.5 w-full rounded-2xl bg-[#e8eef5] px-4 py-3 text-sm text-[#1c2b3a] outline-none ring-[#007dff] focus:ring-2"
            >
              <option value="">Semua cabang</option>
              {BRANCH_CODES.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm">
            <span className="font-semibold text-[#1c2b3a]">Jenis Produk</span>
            <select
              value={jenisProduk}
              onChange={(e) => {
                setJenisProduk(e.target.value);
                setFilterApplied(false);
                setPreviewMode(null);
              }}
              className="mt-1.5 w-full rounded-2xl bg-[#e8eef5] px-4 py-3 text-sm text-[#1c2b3a] outline-none ring-[#007dff] focus:ring-2"
            >
              <option value="">Semua produk</option>
              {PRODUCT_TYPES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="font-semibold text-[#1c2b3a]">Tanggal dari</span>
              <input
                type="date"
                value={tanggalDari}
                onChange={(e) => {
                  setTanggalDari(e.target.value);
                  setFilterApplied(false);
                  setPreviewMode(null);
                }}
                className="mt-1.5 w-full rounded-2xl bg-[#e8eef5] px-4 py-3 text-sm text-[#1c2b3a] outline-none ring-[#007dff] focus:ring-2"
              />
              <span className="mt-1 block text-xs text-[#7a8a99]">
                Kosongkan = dari awal
              </span>
            </label>
            <label className="block text-sm">
              <span className="font-semibold text-[#1c2b3a]">Tanggal sampai</span>
              <input
                type="date"
                value={tanggalSampai}
                onChange={(e) => {
                  setTanggalSampai(e.target.value);
                  setFilterApplied(false);
                  setPreviewMode(null);
                }}
                className="mt-1.5 w-full rounded-2xl bg-[#e8eef5] px-4 py-3 text-sm text-[#1c2b3a] outline-none ring-[#007dff] focus:ring-2"
              />
              <span className="mt-1 block text-xs text-[#7a8a99]">
                Kosongkan = sampai hari ini
              </span>
            </label>
          </div>
        </div>

        <div className="mt-4">
          <button
            type="button"
            onClick={() => {
              setFilterApplied(true);
              void load();
            }}
            className="rounded-full bg-[#003d79] px-6 py-3 text-sm font-semibold text-white hover:bg-[#002f5c]"
          >
            Submit
          </button>
        </div>

        {filterApplied && (
          <div className="mt-4 rounded-2xl bg-[#f5f8fc] p-4">
            <p className="text-xs font-semibold text-[#1c2b3a]">
              Download Excel
            </p>
            <div className="mt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onExportRaw}
                disabled={exporting || reports.length === 0}
                className="rounded-full bg-[#007dff] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#006ae0] disabled:opacity-50"
              >
                {exporting
                  ? "Mengekspor…"
                  : jenisProduk
                    ? `Data ${jenisProduk}`
                    : "Data hasil filter"}
              </button>
              <button
                type="button"
                onClick={onExportAllProducts}
                disabled={exporting || allProductReports.length === 0}
                className="rounded-full bg-[#003d79] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#002f5c] disabled:opacity-50"
              >
                {exporting ? "Mengekspor…" : "Data semua produk"}
              </button>
              {jenisProduk === "Merchant" && (
                <button
                  type="button"
                  onClick={onExportMerchantSummary}
                  disabled={exporting}
                  className="rounded-full bg-[#ffb81c] px-5 py-2.5 text-xs font-semibold text-[#1c2b3a] hover:bg-[#f2a900] disabled:opacity-50"
                >
                  {exporting ? "Mengekspor…" : "Rekap Merchant DTD + MTD"}
                </button>
              )}
            </div>
            <p className="mt-3 text-xs text-[#7a8a99]">
              Pilihan per produk tersedia di bawah.
            </p>
            <div className="mt-3 border-t border-[#d9e2f3] pt-3">
              <p className="text-xs font-semibold text-[#1c2b3a]">
                Data per produk:
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {PRODUCT_TYPES.map((product) => {
                  const count = reports.filter(
                    (r) => r.jenis_produk === product,
                  ).length;
                  return (
                    <button
                      key={product}
                      type="button"
                      onClick={() => onExportProduct(product)}
                      disabled={exporting || count === 0}
                      className="rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#003d79] ring-1 ring-[#d9e2f3] hover:bg-[#eef7ff] disabled:opacity-40"
                    >
                      Data {product} ({count})
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {error && (
          <p className="mt-4 rounded-2xl bg-[#fff1f1] px-4 py-3 text-sm text-[#9b1c1c]">
            {error}
          </p>
        )}
      </section>

      {!filterApplied ? (
        <p className="rounded-[24px] bg-white px-6 py-8 text-center text-sm text-[#7a8a99] shadow-[0_10px_40px_rgba(0,61,121,0.08)]">
          Atur filter, lalu klik <strong>Submit</strong> untuk melihat
          preview dan pilihan download Excel.
        </p>
      ) : loading ? (
        <p className="text-center text-sm text-[#7a8a99]">Memuat…</p>
      ) : reports.length === 0 ? (
        <p className="rounded-[24px] bg-white px-6 py-8 text-center text-sm text-[#7a8a99] shadow-[0_10px_40px_rgba(0,61,121,0.08)]">
          Belum ada report yang cocok dengan filter.
        </p>
      ) : (
        <div className="space-y-5">
          {previewMode === "raw" && (
            <RawExcelPreview
              title={
                jenisProduk ? `Preview Data ${jenisProduk}` : "Preview Data hasil filter"
              }
              records={reports}
            />
          )}
          {previewMode === "all" && (
            <RawExcelPreview
              title="Preview Data semua produk"
              records={allProductReports}
            />
          )}
          {previewMode === "merchant-summary" &&
            jenisProduk === "Merchant" && (
            <MerchantExcelPreview
              dtdRecords={reports}
              mtdRecords={merchantMtdReports}
              tanggalDari={tanggalDari}
              tanggalSampai={tanggalSampai}
              kodeCabang={kodeCabang}
            />
          )}
          {previewMode && (
            <p className="px-1 text-xs text-[#7a8a99]">
              Preview Excel mengikuti pilihan terakhir. Daftar report dan bukti
              foto bisa dibuka di bagian bawah bila diperlukan.
            </p>
          )}
          <details className="rounded-[24px] bg-white p-5 shadow-[0_10px_40px_rgba(0,61,121,0.08)]">
            <summary className="cursor-pointer font-semibold text-[#003d79]">
              Daftar Report Cabang
            </summary>
            <div className="mt-4 space-y-5">
              {reports.map((report) => {
                const filledFields = flattenReportPayload(report.payload);
                return (
                  <details
                    key={report.id}
                    className="group rounded-2xl border border-[#e8eef5] bg-white"
                  >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-4 [&::-webkit-details-marker]:hidden">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold tracking-wide text-[#4eb0e5] uppercase">
                        {report.jenis_produk}
                      </p>
                      <p className="mt-1 truncate font-[family-name:var(--font-display)] text-base font-semibold text-[#1c2b3a]">
                        Cabang {report.kode_cabang} · {report.tanggal_kunjungan}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-semibold text-[#007dff] group-open:rotate-180">
                      ▼
                    </span>
                  </summary>

                  <div className="border-t border-[#e8eef5] px-4 pb-4 pt-3">
                    <p className="text-xs text-[#7a8a99]">
                      Submit{" "}
                      {new Date(report.created_at).toLocaleString("id-ID")} ·{" "}
                      {(report.bukti || []).length} file bukti
                    </p>
                    {filledFields.length > 0 && (
                      <div className="mt-4 grid gap-2 sm:grid-cols-2">
                        {filledFields.map((field) => (
                          <div
                            key={`${report.id}-${field.label}`}
                            className="rounded-xl bg-[#f5f8fc] px-3 py-2"
                          >
                            <p className="text-[11px] font-semibold text-[#7a8a99]">
                              {field.label}
                            </p>
                            <p className="mt-0.5 break-words text-sm text-[#1c2b3a]">
                              {field.value}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                      {(report.bukti || []).map((file) => (
                        <a
                          key={file.path}
                          href={file.url || undefined}
                          target="_blank"
                          rel="noreferrer"
                          className="group overflow-hidden rounded-2xl bg-[#e8eef5] ring-1 ring-[#d7e3f0] transition hover:ring-[#007dff]/40"
                        >
                          {file.url && isImageName(file.name) ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={file.url}
                              alt={file.name}
                              className="aspect-[4/3] w-full object-cover"
                            />
                          ) : (
                            <div className="flex aspect-[4/3] items-center justify-center px-4 text-center text-sm font-semibold text-[#003d79]">
                              Buka file
                            </div>
                          )}
                          <p className="truncate px-3 py-2 text-xs text-[#5a6b7c] group-hover:text-[#003d79]">
                            {file.name}
                          </p>
                        </a>
                      ))}
                    </div>
                  </div>
                  </details>
                );
              })}
            </div>
          </details>
        </div>
      )}
    </div>
  );
}
