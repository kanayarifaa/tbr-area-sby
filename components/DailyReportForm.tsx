"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import {
  BRANCH_CODES,
  BUKTI_ACCEPT,
  BUKTI_MAX_BYTES,
  BUKTI_MAX_FILES,
  HASIL_AKUISISI_TABUNGAN_FIELDS,
  JENIS_GIRO,
  JENIS_TABUNGAN,
  MERCHANT_HASIL_KUNJUNGAN,
  MERCHANT_JENIS_GMM,
  MERCHANT_JENIS_KUNJUNGAN,
  MERCHANT_JENIS_PRODUK,
  MERCHANT_JENIS_RETENSI,
  MERCHANT_PENJELASAN_LOB,
  PEBISNIS_AKUISISI_JENIS,
  PEBISNIS_JENIS_KUNJUNGAN,
  LIVIN_NEXT_G_ACTIVITIES,
  PRODUCT_TYPES,
  SEKTOR_BIDANG_USAHA,
  TABUNGAN_ACTIVITIES,
  emptyGiro,
  emptyHasilAkuisisiTabungan,
  emptyLivinNextG,
  emptyMerchant,
  emptyMerchantEkstensifikasi,
  emptyMerchantIntensifikasi,
  emptyPage1,
  emptyPebisnis,
  emptyTabungan,
  type BranchCode,
  type DailyReportGiro,
  type DailyReportHasilAkuisisiTabungan,
  type DailyReportLivinNextG,
  type DailyReportMerchant,
  type DailyReportMerchantEkstensifikasi,
  type DailyReportMerchantIntensifikasi,
  type DailyReportPage1,
  type DailyReportPebisnis,
  type DailyReportTabungan,
  type HasilAkuisisiTabunganKey,
  type JenisGiro,
  type JenisTabungan,
  type LivinNextGActivity,
  type MerchantHasilKunjungan,
  type MerchantJenisGmm,
  type MerchantJenisKunjungan,
  type MerchantJenisProduk,
  type MerchantJenisRetensi,
  type MerchantPenjelasanLob,
  type PebisnisAkuisisiJenis,
  type PebisnisJenisKunjungan,
  type ProductType,
  type ReportStep,
  type SektorBidangUsaha,
  type TabunganActivity,
} from "@/lib/daily-report";
import { BRANCH_INFO } from "@/lib/daily-report-branches";
import { formatDateLongId } from "@/lib/daily-report-view";
import {
  isSupabaseNotConfiguredError,
  saveLocalReport,
} from "@/lib/daily-report-local-store";

type SubmissionSummary = {
  kodeCabang: string;
  branchName: string;
  tanggalKunjungan: string;
  jenisProduk: string;
  photoPreviewUrls: string[];
};

function FieldNote({ children }: { children: ReactNode }) {
  return <p className="mt-1.5 text-xs leading-relaxed text-[#7a8a99]">{children}</p>;
}

function RadioCard<T extends string>({
  name,
  options,
  value,
  onChange,
}: {
  name: string;
  options: readonly T[];
  value: T | "";
  onChange: (next: T) => void;
}) {
  return (
    <div className="mt-3 space-y-2">
      {options.map((option) => {
        const selected = value === option;
        return (
          <label
            key={option}
            className={`flex cursor-pointer items-center gap-3 rounded-2xl px-4 py-3.5 transition ${
              selected
                ? "bg-[#d7ebfb] ring-2 ring-[#007dff]/35"
                : "bg-[#e8eef5] hover:bg-[#dde7f2]"
            }`}
          >
            <input
              type="radio"
              name={name}
              value={option}
              checked={selected}
              onChange={() => onChange(option)}
              className="h-4 w-4 accent-[#007dff]"
            />
            <span className="text-sm font-semibold text-[#1c2b3a]">{option}</span>
          </label>
        );
      })}
    </div>
  );
}

export function DailyReportForm() {
  const [step, setStep] = useState<ReportStep>("page1");
  const [page1, setPage1] = useState<DailyReportPage1>(emptyPage1);
  const [tabungan, setTabungan] = useState<DailyReportTabungan>(emptyTabungan);
  const [hasilAkuisisi, setHasilAkuisisi] =
    useState<DailyReportHasilAkuisisiTabungan>(emptyHasilAkuisisiTabungan);
  const [giro, setGiro] = useState<DailyReportGiro>(emptyGiro);
  const [merchant, setMerchant] = useState<DailyReportMerchant>(emptyMerchant);
  const [merchantIntensifikasi, setMerchantIntensifikasi] =
    useState<DailyReportMerchantIntensifikasi>(emptyMerchantIntensifikasi);
  const [merchantEkstensifikasi, setMerchantEkstensifikasi] =
    useState<DailyReportMerchantEkstensifikasi>(emptyMerchantEkstensifikasi);
  const [pebisnis, setPebisnis] = useState<DailyReportPebisnis>(emptyPebisnis);
  const [livinNextG, setLivinNextG] =
    useState<DailyReportLivinNextG>(emptyLivinNextG);
  const [buktiFiles, setBuktiFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [savedLocally, setSavedLocally] = useState(false);
  const [lastSubmission, setLastSubmission] =
    useState<SubmissionSummary | null>(null);

  function captureSubmission() {
    const previews = buktiFiles
      .slice(0, 4)
      .map((file) => URL.createObjectURL(file));
    setLastSubmission({
      kodeCabang: page1.kodeCabang,
      branchName:
        BRANCH_INFO[page1.kodeCabang]?.name || page1.kodeCabang || "—",
      tanggalKunjungan: page1.tanggalKunjungan,
      jenisProduk: page1.jenisProduk || "—",
      photoPreviewUrls: previews,
    });
  }

  function clearForm() {
    const keepBranch = (lastSubmission?.kodeCabang ||
      page1.kodeCabang) as BranchCode | "";
    const keepDate =
      lastSubmission?.tanggalKunjungan || page1.tanggalKunjungan;

    lastSubmission?.photoPreviewUrls.forEach((url) => {
      URL.revokeObjectURL(url);
    });

    setStep("page1");
    setPage1({
      ...emptyPage1(),
      kodeCabang: keepBranch,
      tanggalKunjungan: keepDate || emptyPage1().tanggalKunjungan,
    });
    setTabungan(emptyTabungan());
    setHasilAkuisisi(emptyHasilAkuisisiTabungan());
    setGiro(emptyGiro());
    setMerchant(emptyMerchant());
    setMerchantIntensifikasi(emptyMerchantIntensifikasi());
    setMerchantEkstensifikasi(emptyMerchantEkstensifikasi());
    setPebisnis(emptyPebisnis());
    setLivinNextG(emptyLivinNextG());
    setBuktiFiles([]);
    setError(null);
    setSubmitting(false);
    setSavedLocally(false);
    setLastSubmission(null);
  }

  async function onSubmit() {
    if (buktiFiles.length === 0) {
      setError("Activity Documentation Photos wajib diupload.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const payload = {
        kodeCabang: page1.kodeCabang,
        tanggalKunjungan: page1.tanggalKunjungan,
        jenisProduk: page1.jenisProduk,
        tabungan,
        hasilAkuisisi,
        giro,
        merchant,
        merchantIntensifikasi,
        merchantEkstensifikasi,
        pebisnis,
        livinNextG,
      };

      async function readJson(res: Response) {
        const text = await res.text();
        if (!text) {
          throw new Error(
            res.status === 413
              ? "File terlalu besar untuk diupload. Kurangi ukuran foto lalu coba lagi."
              : `Gagal mengirim report (HTTP ${res.status}).`,
          );
        }
        try {
          return JSON.parse(text) as { error?: string; id?: string; reportId?: string; uploads?: Array<{ path: string; signedUrl: string; contentType: string; name: string }> };
        } catch {
          throw new Error(
            res.status === 413
              ? "File terlalu besar untuk diupload. Kurangi ukuran foto lalu coba lagi."
              : `Server mengembalikan respons tidak valid (HTTP ${res.status}). Coba lagi.`,
          );
        }
      }

      // 1) Siapkan signed upload (hindari batas body Vercel ~4.5MB)
      const prepareRes = await fetch("/api/daily-report/prepare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kodeCabang: page1.kodeCabang,
          tanggalKunjungan: page1.tanggalKunjungan,
          files: buktiFiles.map((f) => ({
            name: f.name,
            type: f.type,
            size: f.size,
          })),
        }),
      });
      const prepare = await readJson(prepareRes);

      if (
        prepareRes.status === 503 &&
        prepare.error &&
        isSupabaseNotConfiguredError(prepare.error)
      ) {
        await saveLocalReport({
          kodeCabang: page1.kodeCabang,
          tanggalKunjungan: page1.tanggalKunjungan,
          jenisProduk: page1.jenisProduk,
          payload,
          buktiFiles,
        });
        setSavedLocally(true);
        captureSubmission();
        setStep("done");
        return;
      }

      if (!prepareRes.ok || !prepare.reportId || !prepare.uploads?.length) {
        throw new Error(prepare.error || "Gagal menyiapkan upload.");
      }

      // 2) Upload langsung ke Supabase Storage
      for (let i = 0; i < buktiFiles.length; i++) {
        const file = buktiFiles[i]!;
        const slot = prepare.uploads[i];
        if (!slot?.signedUrl) {
          throw new Error(`Slot upload untuk "${file.name}" tidak tersedia.`);
        }
        const put = await fetch(slot.signedUrl, {
          method: "PUT",
          headers: {
            "Content-Type": slot.contentType || file.type || "image/jpeg",
          },
          body: file,
        });
        if (!put.ok) {
          const detail = await put.text().catch(() => "");
          throw new Error(
            `Gagal upload "${file.name}". ${detail.slice(0, 120) || `HTTP ${put.status}`}`,
          );
        }
      }

      // 3) Simpan metadata report
      const res = await fetch("/api/daily-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportId: prepare.reportId,
          kodeCabang: page1.kodeCabang,
          tanggalKunjungan: page1.tanggalKunjungan,
          jenisProduk: page1.jenisProduk,
          payload,
          buktiPaths: prepare.uploads.map((u) => u.path),
          buktiNames: buktiFiles.map((f) => f.name),
        }),
      });
      const data = await readJson(res);

      if (!res.ok || !data.id) {
        throw new Error(data.error || "Gagal mengirim report.");
      }

      setSavedLocally(false);
      captureSubmission();
      setStep("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal mengirim report.");
    } finally {
      setSubmitting(false);
    }
  }

  function onNextFromPage1() {
    if (!page1.kodeCabang) {
      setError("Branch Code wajib diisi.");
      return;
    }
    if (!page1.tanggalKunjungan) {
      setError("Visit Date wajib diisi.");
      return;
    }
    if (!page1.jenisProduk) {
      setError("Product Type wajib dipilih.");
      return;
    }
    setError(null);
    if (page1.jenisProduk === "Tabungan") {
      setStep("tabungan");
      return;
    }
    if (page1.jenisProduk === "Giro") {
      setStep("giro");
      return;
    }
    if (page1.jenisProduk === "Merchant") {
      setStep("merchant");
      return;
    }
    if (page1.jenisProduk === "Pebisnis") {
      setStep("pebisnis");
      return;
    }
    if (page1.jenisProduk === "Livin Next-G") {
      setStep("livin-next-g");
      return;
    }
    setStep("pending-product");
  }

  function onNextFromTabungan() {
    if (!tabungan.jenisTabungan) {
      setError("Jenis Tabungan wajib dipilih.");
      return;
    }
    if (!tabungan.activity) {
      setError("Activity wajib dipilih.");
      return;
    }
    if (tabungan.activity === "Other" && !tabungan.activityOther.trim()) {
      setError("Isi detail Activity Other.");
      return;
    }
    if (!tabungan.sektorBidangUsaha) {
      setError("Sektor Bidang Usaha wajib dipilih.");
      return;
    }
    if (!tabungan.namaTempat.trim()) {
      setError("Nama Tempat/Instansi/Perusahaan wajib diisi.");
      return;
    }
    if (!tabungan.nomorRekening.trim()) {
      setError("Nomor Rekening yang diakusisi wajib diisi.");
      return;
    }
    setError(null);
    setStep("hasil-akuisisi-tabungan");
  }

  function onNextFromHasilAkuisisi() {
    for (const field of HASIL_AKUISISI_TABUNGAN_FIELDS) {
      const raw = hasilAkuisisi[field.key].trim();
      if (raw === "") {
        setError(`${field.label} wajib diisi (isi 0 jika tidak ada).`);
        return;
      }
      if (!/^\d+$/.test(raw)) {
        setError(`${field.label} harus angka (0 atau lebih).`);
        return;
      }
    }
    setError(null);
    setStep("bukti-dokumentasi");
  }

  function onNextFromGiro() {
    if (!giro.jenisActivity.trim()) {
      setError("Jenis Activity wajib diisi.");
      return;
    }
    if (!giro.jenisGiro) {
      setError("Jenis Giro wajib dipilih.");
      return;
    }
    if (giro.hasilAkuisisi.trim() === "") {
      setError("Hasil Akuisisi wajib diisi.");
      return;
    }
    if (!/^\d+$/.test(giro.hasilAkuisisi.trim())) {
      setError("Hasil Akuisisi harus angka (0 atau lebih).");
      return;
    }
    if (!giro.namaNasabah.trim()) {
      setError("Nama Nasabah wajib diisi.");
      return;
    }
    if (!giro.nomorRekening.trim()) {
      setError("Nomor Rekening yang diakuisisi wajib diisi.");
      return;
    }
    setError(null);
    setStep("bukti-dokumentasi");
  }

  function onNextFromMerchant() {
    if (!merchant.jenisProdukMerchant) {
      setError("Product Type (EDC/LVM) wajib dipilih.");
      return;
    }
    if (!merchant.namaMerchant.trim()) {
      setError("Nama Merchant wajib diisi.");
      return;
    }
    if (!merchant.jenisKunjungan) {
      setError("Jenis Kunjungan wajib dipilih.");
      return;
    }
    setError(null);
    if (merchant.jenisKunjungan === "Intensifikasi") {
      setStep("merchant-intensifikasi");
      return;
    }
    setStep("merchant-ekstensifikasi");
  }

  function onNextFromMerchantIntensifikasi() {
    if (!merchantIntensifikasi.penjelasan) {
      setError("Penjelasan wajib dipilih.");
      return;
    }
    if (!merchantIntensifikasi.jenisRetensi) {
      setError("Jenis Retensi wajib dipilih.");
      return;
    }
    setError(null);
    setStep("bukti-dokumentasi");
  }

  function onNextFromMerchantEkstensifikasi() {
    if (!merchantEkstensifikasi.penjelasan) {
      setError("Penjelasan wajib dipilih.");
      return;
    }
    if (!merchantEkstensifikasi.jenisGmm) {
      setError("Jenis GMM wajib dipilih.");
      return;
    }
    if (!merchantEkstensifikasi.hasilKunjungan) {
      setError("Hasil Kunjungan wajib dipilih.");
      return;
    }
    setError(null);
    setStep("bukti-dokumentasi");
  }

  function onNextFromPebisnis() {
    if (!pebisnis.akuisisiJenis) {
      setError("Akuisisi Jenis Pebisnis wajib dipilih.");
      return;
    }
    if (!pebisnis.jenisKunjungan) {
      setError("Intensifikasi/Ekstensifikasi wajib dipilih.");
      return;
    }
    if (!pebisnis.namaNasabah.trim()) {
      setError("Nama Nasabah wajib diisi.");
      return;
    }
    if (!pebisnis.nomorCif.trim()) {
      setError("Nomor CIF wajib diisi.");
      return;
    }
    if (!pebisnis.nomorRekening.trim()) {
      setError("Nomor Rekening wajib diisi.");
      return;
    }
    setError(null);
    // Intensifikasi & Ekstensifikasi: lanjut bukti dokumentasi (field sama di halaman Pebisnis)
    setStep("bukti-dokumentasi");
  }

  function onNextFromLivinNextG() {
    if (!livinNextG.namaSekolah.trim()) {
      setError("Nama Sekolah wajib diisi.");
      return;
    }
    if (!livinNextG.activity) {
      setError("Activity wajib dipilih.");
      return;
    }
    setError(null);
    if (livinNextG.activity === "Penawaran") {
      setStep("livin-next-g-penawaran");
      return;
    }
    if (livinNextG.activity === "Berhasil Akuisisi") {
      setStep("livin-next-g-berhasil-akuisisi");
      return;
    }
    if (livinNextG.activity === "Tidak Berminat") {
      setStep("livin-next-g-tidak-berminat");
      return;
    }
    setStep("bukti-dokumentasi");
  }

  function onNextFromLivinNextGPenawaran() {
    if (!livinNextG.rencanaFollowUp) {
      setError("Rencana Follow Up Ulang wajib diisi.");
      return;
    }
    setError(null);
    setStep("bukti-dokumentasi");
  }

  function onNextFromLivinNextGBerhasilAkuisisi() {
    if (livinNextG.hasilAkuisisiJumlah.trim() === "") {
      setError("Hasil Akuisisi wajib diisi.");
      return;
    }
    if (!/^\d+$/.test(livinNextG.hasilAkuisisiJumlah.trim())) {
      setError("Hasil Akuisisi harus angka (0 atau lebih).");
      return;
    }
    setError(null);
    setStep("bukti-dokumentasi");
  }

  function onNextFromLivinNextGTidakBerminat() {
    if (!livinNextG.alasanTidakBerminat.trim()) {
      setError("Alasan Tidak Berminat wajib diisi.");
      return;
    }
    if (!livinNextG.supportNeeded.trim()) {
      setError("Support Needed wajib diisi.");
      return;
    }
    setError(null);
    setStep("bukti-dokumentasi");
  }

  function onBuktiFilesSelected(list: FileList | null) {
    if (!list?.length) return;
    setError(null);
    const incoming = Array.from(list);
    const next = [...buktiFiles];

    for (const file of incoming) {
      if (next.length >= BUKTI_MAX_FILES) {
        setError(`Maksimal ${BUKTI_MAX_FILES} file.`);
        break;
      }
      if (file.size > BUKTI_MAX_BYTES) {
        setError(`${file.name} melebihi 10 MB.`);
        continue;
      }
      next.push(file);
    }
    setBuktiFiles(next.slice(0, BUKTI_MAX_FILES));
  }

  function removeBuktiFile(index: number) {
    setBuktiFiles((files) => files.filter((_, i) => i !== index));
  }

  function setHasilField(key: HasilAkuisisiTabunganKey, value: string) {
    setHasilAkuisisi((prev) => ({ ...prev, [key]: value }));
  }

  function goBack() {
    setError(null);
    if (step === "bukti-dokumentasi") {
      if (page1.jenisProduk === "Giro") {
        setStep("giro");
        return;
      }
      if (
        page1.jenisProduk === "Merchant" &&
        merchant.jenisKunjungan === "Intensifikasi"
      ) {
        setStep("merchant-intensifikasi");
        return;
      }
      if (
        page1.jenisProduk === "Merchant" &&
        merchant.jenisKunjungan === "Ekstensifikasi"
      ) {
        setStep("merchant-ekstensifikasi");
        return;
      }
      if (page1.jenisProduk === "Pebisnis") {
        setStep("pebisnis");
        return;
      }
      if (page1.jenisProduk === "Livin Next-G") {
        if (livinNextG.activity === "Penawaran") {
          setStep("livin-next-g-penawaran");
          return;
        }
        if (livinNextG.activity === "Berhasil Akuisisi") {
          setStep("livin-next-g-berhasil-akuisisi");
          return;
        }
        if (livinNextG.activity === "Tidak Berminat") {
          setStep("livin-next-g-tidak-berminat");
          return;
        }
        setStep("livin-next-g");
        return;
      }
      setStep("hasil-akuisisi-tabungan");
      return;
    }
    if (step === "hasil-akuisisi-tabungan") {
      setStep("tabungan");
      return;
    }
    if (
      step === "livin-next-g-penawaran" ||
      step === "livin-next-g-berhasil-akuisisi" ||
      step === "livin-next-g-tidak-berminat"
    ) {
      setStep("livin-next-g");
      return;
    }
    if (
      step === "giro" ||
      step === "merchant" ||
      step === "pebisnis" ||
      step === "livin-next-g"
    ) {
      setStep("page1");
      return;
    }
    if (
      step === "merchant-intensifikasi" ||
      step === "merchant-ekstensifikasi"
    ) {
      setStep("merchant");
      return;
    }
    if (step === "pebisnis-ekstensifikasi") {
      setStep("pebisnis");
      return;
    }
    if (step === "done") {
      setStep("bukti-dokumentasi");
      return;
    }
    setStep("page1");
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-5 sm:px-8">
      <section className="overflow-hidden rounded-[24px] bg-white shadow-[0_10px_40px_rgba(0,61,121,0.08)]">
        <div className="border-b border-[#e8eef5] bg-gradient-to-r from-[#007dff] to-[#003d79] px-6 py-6 sm:px-8">
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold text-white">
            Report Daily Activity
          </h2>
          {step === "page1" ? (
            <div className="mt-3 space-y-1.5 text-sm leading-relaxed text-white/90">
              <p>
                Laporan aktivitas harian terkait akuisisi/kunjungan all product
                Dana.
              </p>
              <p className="font-semibold text-[#ffb81c]">
                Cut off pukul 19.00 WIB
              </p>
              <p>Mohon kirim report sebelum jam tersebut.</p>
              <p className="text-white/80">
                *Jika dikirim setelah pukul 18.00 WIB, dapat masuk tarikan hari
                berikutnya.
              </p>
            </div>
          ) : (
            <p className="mt-3 text-sm text-white/85">
              {page1.kodeCabang} · {page1.tanggalKunjungan} · {page1.jenisProduk}
            </p>
          )}
        </div>

        <div className="space-y-8 px-6 py-7 sm:px-8 sm:py-8">
          {/* PAGE 1 */}
          {step === "page1" && (
            <>
              <p className="text-xs font-semibold tracking-wide text-[#7a8a99]">
                Page 1 ·{" "}
                <span className="text-[#e11d48]">* Required</span>
              </p>

              <div>
                <label
                  htmlFor="kode-cabang"
                  className="text-sm font-semibold text-[#1c2b3a]"
                >
                  Branch Code <span className="text-[#e11d48]">*</span>
                </label>
                <select
                  id="kode-cabang"
                  value={page1.kodeCabang}
                  onChange={(e) =>
                    setPage1((p) => ({
                      ...p,
                      kodeCabang: e.target
                        .value as DailyReportPage1["kodeCabang"],
                    }))
                  }
                  className="mt-2 w-full appearance-none rounded-2xl border-0 bg-[#e8eef5] px-4 py-3.5 text-base font-semibold text-[#1c2b3a] outline-none ring-[#007dff]/30 focus:ring-4"
                >
                  <option value="">Choose</option>
                  {BRANCH_CODES.map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="tanggal-kunjungan"
                  className="text-sm font-semibold text-[#1c2b3a]"
                >
                  Visit Date <span className="text-[#e11d48]">*</span>
                </label>
                <input
                  id="tanggal-kunjungan"
                  type="date"
                  value={page1.tanggalKunjungan}
                  onChange={(e) =>
                    setPage1((p) => ({
                      ...p,
                      tanggalKunjungan: e.target.value,
                    }))
                  }
                  className="mt-2 w-full rounded-2xl border-0 bg-[#e8eef5] px-4 py-3.5 text-base font-semibold text-[#1c2b3a] outline-none ring-[#007dff]/30 focus:ring-4"
                />
              </div>

              <fieldset>
                <legend className="text-sm font-semibold text-[#1c2b3a]">
                  Product Type <span className="text-[#e11d48]">*</span>
                </legend>
                <RadioCard
                  name="jenis-produk"
                  options={PRODUCT_TYPES}
                  value={page1.jenisProduk}
                  onChange={(jenisProduk) =>
                    setPage1((p) => ({
                      ...p,
                      jenisProduk: jenisProduk as ProductType,
                    }))
                  }
                />
              </fieldset>
            </>
          )}

          {/* TABUNGAN */}
          {step === "tabungan" && (
            <>
              <div className="rounded-2xl bg-[#003d79] px-4 py-3">
                <p className="text-sm font-semibold text-white">
                  Savings Section
                </p>
              </div>

              <p className="text-xs font-semibold tracking-wide text-[#7a8a99]">
                Savings Page ·{" "}
                <span className="text-[#e11d48]">* Required</span>
              </p>

              <fieldset>
                <legend className="text-sm font-semibold text-[#1c2b3a]">
                  Jenis Tabungan <span className="text-[#e11d48]">*</span>
                </legend>
                <FieldNote>
                  *Notes : Jika akuisisi MTB + LVM/EDC masuk dalam kategori
                  pebisnis (Merchant)
                </FieldNote>
                <RadioCard
                  name="jenis-tabungan"
                  options={JENIS_TABUNGAN}
                  value={tabungan.jenisTabungan}
                  onChange={(jenisTabungan) => {
                    setTabungan((t) => ({
                      ...t,
                      jenisTabungan: jenisTabungan as JenisTabungan,
                    }));
                  }}
                />
              </fieldset>

              <fieldset>
                <legend className="text-sm font-semibold text-[#1c2b3a]">
                  Activity <span className="text-[#e11d48]">*</span>
                </legend>
                <FieldNote>
                  Untuk Other, bisa ditulis dengan contoh: Retensi &amp; Akuisisi
                  Payroll PT..... / Livin goes to Campus - Universitas ........ /
                  POS - Tunjungan Plaza
                </FieldNote>
                <div className="mt-3 space-y-2">
                  {TABUNGAN_ACTIVITIES.map((option) => {
                    const selected = tabungan.activity === option;
                    return (
                      <div key={option}>
                        <label
                          className={`flex cursor-pointer items-center gap-3 rounded-2xl px-4 py-3.5 transition ${
                            selected
                              ? "bg-[#d7ebfb] ring-2 ring-[#007dff]/35"
                              : "bg-[#e8eef5] hover:bg-[#dde7f2]"
                          }`}
                        >
                          <input
                            type="radio"
                            name="activity-tabungan"
                            value={option}
                            checked={selected}
                            onChange={() => {
                              setTabungan((t) => ({
                                ...t,
                                activity: option as TabunganActivity,
                                activityOther:
                                  option === "Other" ? t.activityOther : "",
                              }));
                            }}
                            className="h-4 w-4 accent-[#007dff]"
                          />
                          <span className="text-sm font-semibold text-[#1c2b3a]">
                            {option === "Other" ? "Other:" : option}
                          </span>
                        </label>
                        {option === "Other" && selected && (
                          <input
                            type="text"
                            value={tabungan.activityOther}
                            onChange={(e) => {
                              setTabungan((t) => ({
                                ...t,
                                activityOther: e.target.value,
                              }));
                            }}
                            placeholder="Tuliskan activity Other…"
                            className="mt-2 w-full rounded-2xl border-0 bg-[#e8eef5] px-4 py-3 text-sm font-medium text-[#1c2b3a] outline-none ring-[#007dff]/30 focus:ring-4"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </fieldset>

              <fieldset>
                <legend className="text-sm font-semibold text-[#1c2b3a]">
                  Sektor Bidang Usaha <span className="text-[#e11d48]">*</span>
                </legend>
                <RadioCard
                  name="sektor-bidang-usaha"
                  options={SEKTOR_BIDANG_USAHA}
                  value={tabungan.sektorBidangUsaha}
                  onChange={(sektorBidangUsaha) => {
                    setTabungan((t) => ({
                      ...t,
                      sektorBidangUsaha: sektorBidangUsaha as SektorBidangUsaha,
                    }));
                  }}
                />
              </fieldset>

              <div>
                <label
                  htmlFor="nama-tempat"
                  className="text-sm font-semibold text-[#1c2b3a]"
                >
                  Nama Tempat/Instansi/Perusahaan (Hanya Nama saja){" "}
                  <span className="text-[#e11d48]">*</span>
                </label>
                <FieldNote>
                  Contoh : Case : Dapat akuisisi 3 GMM dari PT ABC
                  <br />
                  <span className="font-semibold text-[#1c2b3a]">
                    Contoh Penginputan : PT ABC
                  </span>
                  <br />
                  *Notes : Nomor Rekeningnya diinput dibagian selanjutnya
                </FieldNote>
                <input
                  id="nama-tempat"
                  type="text"
                  value={tabungan.namaTempat}
                  onChange={(e) => {
                    setTabungan((t) => ({ ...t, namaTempat: e.target.value }));
                  }}
                  placeholder="Your answer"
                  className="mt-2 w-full rounded-2xl border-0 bg-[#e8eef5] px-4 py-3.5 text-base font-semibold text-[#1c2b3a] outline-none ring-[#007dff]/30 focus:ring-4"
                />
              </div>

              <div>
                <label
                  htmlFor="nomor-rekening"
                  className="text-sm font-semibold text-[#1c2b3a]"
                >
                  Nomor Rekening yang diakusisi{" "}
                  <span className="text-[#e11d48]">*</span>
                </label>
                <FieldNote>
                  Jika pembukaan rekening lebih dari satu, maka nomor rekening
                  dipisahkan dengan tanda koma (,)
                </FieldNote>
                <input
                  id="nomor-rekening"
                  type="text"
                  value={tabungan.nomorRekening}
                  onChange={(e) => {
                    setTabungan((t) => ({
                      ...t,
                      nomorRekening: e.target.value,
                    }));
                  }}
                  placeholder="Your answer"
                  className="mt-2 w-full rounded-2xl border-0 bg-[#e8eef5] px-4 py-3.5 text-base font-semibold text-[#1c2b3a] outline-none ring-[#007dff]/30 focus:ring-4"
                />
              </div>
            </>
          )}

          {/* HASIL AKUISISI TABUNGAN */}
          {step === "hasil-akuisisi-tabungan" && (
            <>
              <div className="rounded-2xl bg-[#003d79] px-4 py-3">
                <p className="text-sm font-semibold text-white">
                  Hasil Akuisisi
                </p>
              </div>

              <p className="text-sm font-semibold text-[#1c2b3a]">
                Jumlah Rekening yang berhasil diakuisisi
              </p>
              <p className="text-xs font-semibold tracking-wide text-[#7a8a99]">
                Acquisition Results Page ·{" "}
                <span className="text-[#e11d48]">* Required</span>
              </p>

              {HASIL_AKUISISI_TABUNGAN_FIELDS.map((field) => (
                <div key={field.key}>
                  <label
                    htmlFor={field.key}
                    className="text-sm font-semibold text-[#1c2b3a]"
                  >
                    {field.label} <span className="text-[#e11d48]">*</span>
                  </label>
                  <FieldNote>Jika tidak ada akuisisi maka isi (0)</FieldNote>
                  <input
                    id={field.key}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={hasilAkuisisi[field.key]}
                    onChange={(e) =>
                      setHasilField(
                        field.key,
                        e.target.value.replace(/[^\d]/g, ""),
                      )
                    }
                    placeholder="Your answer"
                    className="mt-2 w-full rounded-2xl border-0 bg-[#e8eef5] px-4 py-3.5 text-base font-semibold text-[#1c2b3a] outline-none ring-[#007dff]/30 focus:ring-4"
                  />
                </div>
              ))}
            </>
          )}

          {/* BAGIAN GIRO */}
          {step === "giro" && (
            <>
              <div className="rounded-2xl bg-[#003d79] px-4 py-3">
                <p className="text-sm font-semibold text-white">Bagian Giro</p>
              </div>

              <p className="text-xs font-semibold tracking-wide text-[#7a8a99]">
                Current Account Page ·{" "}
                <span className="text-[#e11d48]">* Required</span>
              </p>

              <div>
                <label
                  htmlFor="jenis-activity-giro"
                  className="text-sm font-semibold text-[#1c2b3a]"
                >
                  Jenis Activity (Sebutkan nama Nasabah){" "}
                  <span className="text-[#e11d48]">*</span>
                </label>
                <FieldNote>Contoh: Penawaran Reksus DHE SDA PT. ....</FieldNote>
                <input
                  id="jenis-activity-giro"
                  type="text"
                  value={giro.jenisActivity}
                  onChange={(e) =>
                    setGiro((g) => ({ ...g, jenisActivity: e.target.value }))
                  }
                  placeholder="Your answer"
                  className="mt-2 w-full rounded-2xl border-0 bg-[#e8eef5] px-4 py-3.5 text-base font-semibold text-[#1c2b3a] outline-none ring-[#007dff]/30 focus:ring-4"
                />
              </div>

              <fieldset>
                <legend className="text-sm font-semibold text-[#1c2b3a]">
                  Jenis Giro <span className="text-[#e11d48]">*</span>
                </legend>
                <RadioCard
                  name="jenis-giro"
                  options={JENIS_GIRO}
                  value={giro.jenisGiro}
                  onChange={(jenisGiro) =>
                    setGiro((g) => ({
                      ...g,
                      jenisGiro: jenisGiro as JenisGiro,
                    }))
                  }
                />
              </fieldset>

              <div>
                <label
                  htmlFor="hasil-akuisisi-giro"
                  className="text-sm font-semibold text-[#1c2b3a]"
                >
                  Hasil Akuisisi <span className="text-[#e11d48]">*</span>
                </label>
                <FieldNote>Jumlah Rekening yang berhasil diakuisisi</FieldNote>
                <input
                  id="hasil-akuisisi-giro"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={giro.hasilAkuisisi}
                  onChange={(e) =>
                    setGiro((g) => ({
                      ...g,
                      hasilAkuisisi: e.target.value.replace(/[^\d]/g, ""),
                    }))
                  }
                  placeholder="Your answer"
                  className="mt-2 w-full rounded-2xl border-0 bg-[#e8eef5] px-4 py-3.5 text-base font-semibold text-[#1c2b3a] outline-none ring-[#007dff]/30 focus:ring-4"
                />
              </div>

              <div>
                <label
                  htmlFor="nama-nasabah-giro"
                  className="text-sm font-semibold text-[#1c2b3a]"
                >
                  Nama Nasabah <span className="text-[#e11d48]">*</span>
                </label>
                <input
                  id="nama-nasabah-giro"
                  type="text"
                  value={giro.namaNasabah}
                  onChange={(e) =>
                    setGiro((g) => ({ ...g, namaNasabah: e.target.value }))
                  }
                  placeholder="Your answer"
                  className="mt-2 w-full rounded-2xl border-0 bg-[#e8eef5] px-4 py-3.5 text-base font-semibold text-[#1c2b3a] outline-none ring-[#007dff]/30 focus:ring-4"
                />
              </div>

              <div>
                <label
                  htmlFor="nomor-rekening-giro"
                  className="text-sm font-semibold text-[#1c2b3a]"
                >
                  Nomor Rekening yang diakuisisi{" "}
                  <span className="text-[#e11d48]">*</span>
                </label>
                <FieldNote>
                  jika pembukaan rekening lebih dari satu, maka nomor rekening
                  dipisahkan dengan tanda koma (,)
                </FieldNote>
                <input
                  id="nomor-rekening-giro"
                  type="text"
                  value={giro.nomorRekening}
                  onChange={(e) =>
                    setGiro((g) => ({ ...g, nomorRekening: e.target.value }))
                  }
                  placeholder="Your answer"
                  className="mt-2 w-full rounded-2xl border-0 bg-[#e8eef5] px-4 py-3.5 text-base font-semibold text-[#1c2b3a] outline-none ring-[#007dff]/30 focus:ring-4"
                />
              </div>
            </>
          )}

          {/* MERCHANT */}
          {step === "merchant" && (
            <>
              <div className="rounded-2xl bg-[#003d79] px-4 py-3">
                <p className="text-sm font-semibold text-white">Merchant</p>
              </div>

              <p className="text-xs font-semibold tracking-wide text-[#7a8a99]">
                Merchant Page ·{" "}
                <span className="text-[#e11d48]">* Required</span>
              </p>

              <fieldset>
                <legend className="text-sm font-semibold text-[#1c2b3a]">
                  Product Type <span className="text-[#e11d48]">*</span>
                </legend>
                <FieldNote>
                  (Jika akusisi kedua jenis produk mohon diinput dua kali)
                </FieldNote>
                <RadioCard
                  name="merchant-jenis-produk"
                  options={MERCHANT_JENIS_PRODUK}
                  value={merchant.jenisProdukMerchant}
                  onChange={(jenisProdukMerchant) =>
                    setMerchant((m) => ({
                      ...m,
                      jenisProdukMerchant:
                        jenisProdukMerchant as MerchantJenisProduk,
                    }))
                  }
                />
              </fieldset>

              <div>
                <label
                  htmlFor="nama-merchant"
                  className="text-sm font-semibold text-[#1c2b3a]"
                >
                  Nama Merchant <span className="text-[#e11d48]">*</span>
                </label>
                <input
                  id="nama-merchant"
                  type="text"
                  value={merchant.namaMerchant}
                  onChange={(e) =>
                    setMerchant((m) => ({
                      ...m,
                      namaMerchant: e.target.value,
                    }))
                  }
                  placeholder="Your answer"
                  className="mt-2 w-full rounded-2xl border-0 bg-[#e8eef5] px-4 py-3.5 text-base font-semibold text-[#1c2b3a] outline-none ring-[#007dff]/30 focus:ring-4"
                />
              </div>

              <fieldset>
                <legend className="text-sm font-semibold text-[#1c2b3a]">
                  Jenis Kunjungan <span className="text-[#e11d48]">*</span>
                </legend>
                <RadioCard
                  name="merchant-jenis-kunjungan"
                  options={MERCHANT_JENIS_KUNJUNGAN}
                  value={merchant.jenisKunjungan}
                  onChange={(jenisKunjungan) =>
                    setMerchant((m) => ({
                      ...m,
                      jenisKunjungan: jenisKunjungan as MerchantJenisKunjungan,
                    }))
                  }
                />
              </fieldset>
            </>
          )}

          {/* MERCHANT INTENSIFIKASI */}
          {step === "merchant-intensifikasi" && (
            <>
              <div className="rounded-2xl bg-[#003d79] px-4 py-3">
                <p className="text-sm font-semibold text-white">
                  Intensifikasi
                </p>
              </div>

              <p className="text-xs font-semibold tracking-wide text-[#7a8a99]">
                Intensification Page ·{" "}
                <span className="text-[#e11d48]">* Required</span>
              </p>

              <div>
                <label
                  htmlFor="penjelasan-intensifikasi"
                  className="text-sm font-semibold text-[#1c2b3a]"
                >
                  Penjelasan <span className="text-[#e11d48]">*</span>
                </label>
                <FieldNote>*LOB ; omzet per bulan</FieldNote>
                <select
                  id="penjelasan-intensifikasi"
                  value={merchantIntensifikasi.penjelasan}
                  onChange={(e) =>
                    setMerchantIntensifikasi((s) => ({
                      ...s,
                      penjelasan: e.target.value as MerchantPenjelasanLob | "",
                    }))
                  }
                  className="mt-2 w-full appearance-none rounded-2xl border-0 bg-[#e8eef5] px-4 py-3.5 text-base font-semibold text-[#1c2b3a] outline-none ring-[#007dff]/30 focus:ring-4"
                >
                  <option value="">Choose</option>
                  {MERCHANT_PENJELASAN_LOB.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>

              <fieldset>
                <legend className="text-sm font-semibold text-[#1c2b3a]">
                  Jenis Retensi <span className="text-[#e11d48]">*</span>
                </legend>
                <RadioCard
                  name="jenis-retensi"
                  options={MERCHANT_JENIS_RETENSI}
                  value={merchantIntensifikasi.jenisRetensi}
                  onChange={(jenisRetensi) =>
                    setMerchantIntensifikasi((s) => ({
                      ...s,
                      jenisRetensi: jenisRetensi as MerchantJenisRetensi,
                    }))
                  }
                />
              </fieldset>

              <div>
                <label
                  htmlFor="mid-intensifikasi"
                  className="text-sm font-semibold text-[#1c2b3a]"
                >
                  MID
                </label>
                <input
                  id="mid-intensifikasi"
                  type="text"
                  value={merchantIntensifikasi.mid}
                  onChange={(e) =>
                    setMerchantIntensifikasi((s) => ({
                      ...s,
                      mid: e.target.value,
                    }))
                  }
                  placeholder="Your answer"
                  className="mt-2 w-full rounded-2xl border-0 bg-[#e8eef5] px-4 py-3.5 text-base font-semibold text-[#1c2b3a] outline-none ring-[#007dff]/30 focus:ring-4"
                />
              </div>
            </>
          )}

          {/* MERCHANT EKSTENSIFIKASI */}
          {step === "merchant-ekstensifikasi" && (
            <>
              <div className="rounded-2xl bg-[#003d79] px-4 py-3">
                <p className="text-sm font-semibold text-white">
                  Ekstensifikasi
                </p>
              </div>

              <p className="text-xs font-semibold tracking-wide text-[#7a8a99]">
                Extensification Page ·{" "}
                <span className="text-[#e11d48]">* Required</span>
              </p>

              <div>
                <label
                  htmlFor="penjelasan-ekstensifikasi"
                  className="text-sm font-semibold text-[#1c2b3a]"
                >
                  Penjelasan <span className="text-[#e11d48]">*</span>
                </label>
                <FieldNote>*LOB ; omzet per bulan</FieldNote>
                <select
                  id="penjelasan-ekstensifikasi"
                  value={merchantEkstensifikasi.penjelasan}
                  onChange={(e) =>
                    setMerchantEkstensifikasi((s) => ({
                      ...s,
                      penjelasan: e.target.value as MerchantPenjelasanLob | "",
                    }))
                  }
                  className="mt-2 w-full appearance-none rounded-2xl border-0 bg-[#e8eef5] px-4 py-3.5 text-base font-semibold text-[#1c2b3a] outline-none ring-[#007dff]/30 focus:ring-4"
                >
                  <option value="">Choose</option>
                  {MERCHANT_PENJELASAN_LOB.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>

              <fieldset>
                <legend className="text-sm font-semibold text-[#1c2b3a]">
                  Jenis GMM <span className="text-[#e11d48]">*</span>
                </legend>
                <RadioCard
                  name="jenis-gmm"
                  options={MERCHANT_JENIS_GMM}
                  value={merchantEkstensifikasi.jenisGmm}
                  onChange={(jenisGmm) =>
                    setMerchantEkstensifikasi((s) => ({
                      ...s,
                      jenisGmm: jenisGmm as MerchantJenisGmm,
                    }))
                  }
                />
              </fieldset>

              <fieldset>
                <legend className="text-sm font-semibold text-[#1c2b3a]">
                  Hasil Kunjungan <span className="text-[#e11d48]">*</span>
                </legend>
                <RadioCard
                  name="hasil-kunjungan"
                  options={MERCHANT_HASIL_KUNJUNGAN}
                  value={merchantEkstensifikasi.hasilKunjungan}
                  onChange={(hasilKunjungan) =>
                    setMerchantEkstensifikasi((s) => ({
                      ...s,
                      hasilKunjungan: hasilKunjungan as MerchantHasilKunjungan,
                    }))
                  }
                />
              </fieldset>

              <div>
                <label
                  htmlFor="mid-rekening-ekstensifikasi"
                  className="text-sm font-semibold text-[#1c2b3a]"
                >
                  MID / NO REKENING ( Jika Deal)
                </label>
                <input
                  id="mid-rekening-ekstensifikasi"
                  type="text"
                  value={merchantEkstensifikasi.midAtauRekening}
                  onChange={(e) =>
                    setMerchantEkstensifikasi((s) => ({
                      ...s,
                      midAtauRekening: e.target.value,
                    }))
                  }
                  placeholder="Your answer"
                  className="mt-2 w-full rounded-2xl border-0 bg-[#e8eef5] px-4 py-3.5 text-base font-semibold text-[#1c2b3a] outline-none ring-[#007dff]/30 focus:ring-4"
                />
              </div>
            </>
          )}

          {/* PEBISNIS */}
          {step === "pebisnis" && (
            <>
              <div className="rounded-2xl bg-[#003d79] px-4 py-3">
                <p className="text-sm font-semibold text-white">Pebisnis</p>
              </div>

              <p className="text-xs font-semibold tracking-wide text-[#7a8a99]">
                Business Page ·{" "}
                <span className="text-[#e11d48]">* Required</span>
              </p>

              <fieldset>
                <legend className="text-sm font-semibold text-[#1c2b3a]">
                  Akuisisi Jenis Pebisnis{" "}
                  <span className="text-[#e11d48]">*</span>
                </legend>
                <RadioCard
                  name="pebisnis-akuisisi-jenis"
                  options={PEBISNIS_AKUISISI_JENIS}
                  value={pebisnis.akuisisiJenis}
                  onChange={(akuisisiJenis) =>
                    setPebisnis((p) => ({
                      ...p,
                      akuisisiJenis: akuisisiJenis as PebisnisAkuisisiJenis,
                    }))
                  }
                />
              </fieldset>

              <fieldset>
                <legend className="text-sm font-semibold text-[#1c2b3a]">
                  Intensifikasi/Ekstensifikasi{" "}
                  <span className="text-[#e11d48]">*</span>
                </legend>
                <RadioCard
                  name="pebisnis-jenis-kunjungan"
                  options={PEBISNIS_JENIS_KUNJUNGAN}
                  value={pebisnis.jenisKunjungan}
                  onChange={(jenisKunjungan) =>
                    setPebisnis((p) => ({
                      ...p,
                      jenisKunjungan: jenisKunjungan as PebisnisJenisKunjungan,
                    }))
                  }
                />
              </fieldset>

              <div>
                <label
                  htmlFor="pebisnis-nama-nasabah"
                  className="text-sm font-semibold text-[#1c2b3a]"
                >
                  Nama Nasabah <span className="text-[#e11d48]">*</span>
                </label>
                <input
                  id="pebisnis-nama-nasabah"
                  type="text"
                  value={pebisnis.namaNasabah}
                  onChange={(e) =>
                    setPebisnis((p) => ({ ...p, namaNasabah: e.target.value }))
                  }
                  placeholder="Your answer"
                  className="mt-2 w-full rounded-2xl border-0 bg-[#e8eef5] px-4 py-3.5 text-base font-semibold text-[#1c2b3a] outline-none ring-[#007dff]/30 focus:ring-4"
                />
              </div>

              <div>
                <label
                  htmlFor="pebisnis-nomor-cif"
                  className="text-sm font-semibold text-[#1c2b3a]"
                >
                  Nomor CIF <span className="text-[#e11d48]">*</span>
                </label>
                <input
                  id="pebisnis-nomor-cif"
                  type="text"
                  value={pebisnis.nomorCif}
                  onChange={(e) =>
                    setPebisnis((p) => ({ ...p, nomorCif: e.target.value }))
                  }
                  placeholder="Your answer"
                  className="mt-2 w-full rounded-2xl border-0 bg-[#e8eef5] px-4 py-3.5 text-base font-semibold text-[#1c2b3a] outline-none ring-[#007dff]/30 focus:ring-4"
                />
              </div>

              <div>
                <label
                  htmlFor="pebisnis-nomor-rekening"
                  className="text-sm font-semibold text-[#1c2b3a]"
                >
                  Nomor Rekening <span className="text-[#e11d48]">*</span>
                </label>
                <input
                  id="pebisnis-nomor-rekening"
                  type="text"
                  value={pebisnis.nomorRekening}
                  onChange={(e) =>
                    setPebisnis((p) => ({
                      ...p,
                      nomorRekening: e.target.value,
                    }))
                  }
                  placeholder="Your answer"
                  className="mt-2 w-full rounded-2xl border-0 bg-[#e8eef5] px-4 py-3.5 text-base font-semibold text-[#1c2b3a] outline-none ring-[#007dff]/30 focus:ring-4"
                />
              </div>
            </>
          )}

          {step === "pebisnis-ekstensifikasi" && (
            <div className="space-y-3">
              <div className="rounded-2xl bg-[#003d79] px-4 py-3">
                <p className="text-sm font-semibold text-white">
                  Pebisnis · Ekstensifikasi
                </p>
              </div>
              <p className="rounded-2xl bg-[#e8f7ee] px-4 py-3 text-sm text-[#166534]">
                Pilih <strong>Ekstensifikasi</strong> di halaman Pebisnis, lalu
                Next — akan lanjut ke Documentation Photos.
              </p>
            </div>
          )}

          {/* LIVIN NEXT-G */}
          {step === "livin-next-g" && (
            <>
              <div className="rounded-2xl bg-[#003d79] px-4 py-3">
                <p className="text-sm font-semibold text-white">Livin Next-G</p>
              </div>

              <p className="text-xs font-semibold tracking-wide text-[#7a8a99]">
                Livin Next-G Page ·{" "}
                <span className="text-[#e11d48]">* Required</span>
              </p>

              <div>
                <label
                  htmlFor="nama-sekolah"
                  className="text-sm font-semibold text-[#1c2b3a]"
                >
                  Nama Sekolah <span className="text-[#e11d48]">*</span>
                </label>
                <input
                  id="nama-sekolah"
                  type="text"
                  value={livinNextG.namaSekolah}
                  onChange={(e) =>
                    setLivinNextG((s) => ({
                      ...s,
                      namaSekolah: e.target.value,
                    }))
                  }
                  placeholder="Your answer"
                  className="mt-2 w-full rounded-2xl border-0 bg-[#e8eef5] px-4 py-3.5 text-base font-semibold text-[#1c2b3a] outline-none ring-[#007dff]/30 focus:ring-4"
                />
              </div>

              <fieldset>
                <legend className="text-sm font-semibold text-[#1c2b3a]">
                  Activity <span className="text-[#e11d48]">*</span>
                </legend>
                <RadioCard
                  name="livin-next-g-activity"
                  options={LIVIN_NEXT_G_ACTIVITIES}
                  value={livinNextG.activity}
                  onChange={(activity) =>
                    setLivinNextG((s) => ({
                      ...s,
                      activity: activity as LivinNextGActivity,
                      rencanaFollowUp:
                        activity === "Penawaran" ? s.rencanaFollowUp : "",
                      hasilAkuisisiJumlah:
                        activity === "Berhasil Akuisisi"
                          ? s.hasilAkuisisiJumlah
                          : "",
                      alasanTidakBerminat:
                        activity === "Tidak Berminat"
                          ? s.alasanTidakBerminat
                          : "",
                      supportNeeded:
                        activity === "Tidak Berminat" ? s.supportNeeded : "",
                    }))
                  }
                />
              </fieldset>
            </>
          )}

          {/* LIVIN NEXT-G | PENAWARAN */}
          {step === "livin-next-g-penawaran" && (
            <>
              <div className="rounded-2xl bg-[#003d79] px-4 py-3">
                <p className="text-sm font-semibold text-white">
                  Livin Next-G | Penawaran
                </p>
              </div>

              <p className="text-xs font-semibold tracking-wide text-[#7a8a99]">
                Offer Page ·{" "}
                <span className="text-[#e11d48]">* Required</span>
              </p>

              <div>
                <label
                  htmlFor="rencana-follow-up"
                  className="text-sm font-semibold text-[#1c2b3a]"
                >
                  Rencana Follow Up Ulang{" "}
                  <span className="text-[#e11d48]">*</span>
                </label>
                <input
                  id="rencana-follow-up"
                  type="date"
                  value={livinNextG.rencanaFollowUp}
                  onChange={(e) =>
                    setLivinNextG((s) => ({
                      ...s,
                      rencanaFollowUp: e.target.value,
                    }))
                  }
                  className="mt-2 w-full rounded-2xl border-0 bg-[#e8eef5] px-4 py-3.5 text-base font-semibold text-[#1c2b3a] outline-none ring-[#007dff]/30 focus:ring-4"
                />
              </div>
            </>
          )}

          {/* LIVIN NEXT-G | BERHASIL AKUISISI */}
          {step === "livin-next-g-berhasil-akuisisi" && (
            <>
              <div className="rounded-2xl bg-[#003d79] px-4 py-3">
                <p className="text-sm font-semibold text-white">
                  Livin Next-G | Berhasil Akuisisi
                </p>
              </div>

              <p className="text-xs font-semibold tracking-wide text-[#7a8a99]">
                Successful Acquisition Page ·{" "}
                <span className="text-[#e11d48]">* Required</span>
              </p>

              <div>
                <label
                  htmlFor="hasil-akuisisi-livin"
                  className="text-sm font-semibold text-[#1c2b3a]"
                >
                  Hasil Akuisisi (Berapa Rekening yang dibukakan){" "}
                  <span className="text-[#e11d48]">*</span>
                </label>
                <input
                  id="hasil-akuisisi-livin"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={livinNextG.hasilAkuisisiJumlah}
                  onChange={(e) =>
                    setLivinNextG((s) => ({
                      ...s,
                      hasilAkuisisiJumlah: e.target.value.replace(/[^\d]/g, ""),
                    }))
                  }
                  placeholder="Your answer"
                  className="mt-2 w-full rounded-2xl border-0 bg-[#e8eef5] px-4 py-3.5 text-base font-semibold text-[#1c2b3a] outline-none ring-[#007dff]/30 focus:ring-4"
                />
              </div>
            </>
          )}

          {/* LIVIN NEXT-G | TIDAK BERMINAT */}
          {step === "livin-next-g-tidak-berminat" && (
            <>
              <div className="rounded-2xl bg-[#003d79] px-4 py-3">
                <p className="text-sm font-semibold text-white">
                  Livin Next-G | Tidak Berminat
                </p>
              </div>

              <p className="text-xs font-semibold tracking-wide text-[#7a8a99]">
                Not Interested Page ·{" "}
                <span className="text-[#e11d48]">* Required</span>
              </p>

              <div>
                <label
                  htmlFor="alasan-tidak-berminat"
                  className="text-sm font-semibold text-[#1c2b3a]"
                >
                  Alasan Tidak Berminat{" "}
                  <span className="text-[#e11d48]">*</span>
                </label>
                <input
                  id="alasan-tidak-berminat"
                  type="text"
                  value={livinNextG.alasanTidakBerminat}
                  onChange={(e) =>
                    setLivinNextG((s) => ({
                      ...s,
                      alasanTidakBerminat: e.target.value,
                    }))
                  }
                  placeholder="Your answer"
                  className="mt-2 w-full rounded-2xl border-0 bg-[#e8eef5] px-4 py-3.5 text-base font-semibold text-[#1c2b3a] outline-none ring-[#007dff]/30 focus:ring-4"
                />
              </div>

              <div>
                <label
                  htmlFor="support-needed"
                  className="text-sm font-semibold text-[#1c2b3a]"
                >
                  Support Needed <span className="text-[#e11d48]">*</span>
                </label>
                <input
                  id="support-needed"
                  type="text"
                  value={livinNextG.supportNeeded}
                  onChange={(e) =>
                    setLivinNextG((s) => ({
                      ...s,
                      supportNeeded: e.target.value,
                    }))
                  }
                  placeholder="Your answer"
                  className="mt-2 w-full rounded-2xl border-0 bg-[#e8eef5] px-4 py-3.5 text-base font-semibold text-[#1c2b3a] outline-none ring-[#007dff]/30 focus:ring-4"
                />
              </div>
            </>
          )}

          {/* BUKTI DOKUMENTASI */}
          {step === "bukti-dokumentasi" && (
            <>
              <div className="rounded-2xl bg-[#003d79] px-4 py-3">
                <p className="text-sm font-semibold text-white">
                  Documentation Photos
                </p>
              </div>

              <div>
                <p className="text-sm font-semibold text-[#1c2b3a]">
                  Activity Documentation Photos{" "}
                  <span className="text-[#e11d48]">*</span>
                </p>
                <FieldNote>Mohon mengupload file foto</FieldNote>
                <FieldNote>
                  Unggah hingga {BUKTI_MAX_FILES} file foto. Maksimal 10 MB per
                  file.
                </FieldNote>

                <label
                  htmlFor="bukti-files"
                  className="mt-4 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[#9db7d4] bg-[#e8eef5] px-6 py-10 text-center transition hover:bg-[#dde7f2]"
                >
                  <span className="rounded-full bg-[#007dff] px-5 py-2.5 text-sm font-semibold text-white">
                    Add File
                  </span>
                  <span className="text-xs text-[#7a8a99]">
                    {buktiFiles.length}/{BUKTI_MAX_FILES} file terpilih
                  </span>
                  <input
                    id="bukti-files"
                    type="file"
                    accept={BUKTI_ACCEPT}
                    multiple
                    className="sr-only"
                    onChange={(e) => {
                      onBuktiFilesSelected(e.target.files);
                      e.target.value = "";
                    }}
                  />
                </label>

                {buktiFiles.length > 0 && (
                  <ul className="mt-4 space-y-2">
                    {buktiFiles.map((file, index) => (
                      <li
                        key={`${file.name}-${index}`}
                        className="flex items-center justify-between gap-3 rounded-2xl bg-[#e8eef5] px-4 py-3 text-sm"
                      >
                        <span className="min-w-0 truncate font-medium text-[#1c2b3a]">
                          {file.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeBuktiFile(index)}
                          className="shrink-0 text-xs font-semibold text-[#e11d48] hover:underline"
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}

          {/* DONE */}
          {step === "done" && (
            <div className="space-y-5">
              <div className="rounded-2xl bg-[#e8f7ee] px-4 py-4">
                <p className="text-sm font-semibold text-[#166534]">
                  ✓ Report {lastSubmission?.jenisProduk || page1.jenisProduk}{" "}
                  berhasil dikirim.
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-[#166534]/90">
                  Data dan dokumentasi telah tersimpan. Kamu dapat langsung
                  melihat posisi cabang atau dokumentasi yang telah dikirim.
                </p>
                {savedLocally && (
                  <p className="mt-2 text-xs text-[#92400e]">
                    Mode sementara: tersimpan di browser ini sampai Supabase
                    aktif.
                  </p>
                )}
              </div>

              <div className="rounded-2xl bg-[#f7fafc] px-4 py-4 ring-1 ring-[#e4e9ef]">
                <dl className="grid gap-3 text-sm sm:grid-cols-3">
                  <div>
                    <dt className="text-xs font-semibold tracking-wide text-[#7a8a99] uppercase">
                      Branch
                    </dt>
                    <dd className="mt-1 font-semibold text-[#1c2b3a]">
                      {lastSubmission?.branchName ||
                        BRANCH_INFO[page1.kodeCabang]?.name ||
                        page1.kodeCabang ||
                        "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold tracking-wide text-[#7a8a99] uppercase">
                      Date
                    </dt>
                    <dd className="mt-1 font-semibold text-[#1c2b3a]">
                      {formatDateLongId(
                        lastSubmission?.tanggalKunjungan ||
                          page1.tanggalKunjungan,
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold tracking-wide text-[#7a8a99] uppercase">
                      Activity
                    </dt>
                    <dd className="mt-1 font-semibold text-[#1c2b3a]">
                      {lastSubmission?.jenisProduk || page1.jenisProduk || "—"}
                    </dd>
                  </div>
                </dl>
              </div>

              {lastSubmission && lastSubmission.photoPreviewUrls.length > 0 && (
                <div>
                  <p className="text-xs font-semibold tracking-wide text-[#7a8a99] uppercase">
                    Dokumentasi yang baru dikirim
                  </p>
                  <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
                    {lastSubmission.photoPreviewUrls.map((url) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={url}
                        src={url}
                        alt=""
                        className="h-16 w-16 shrink-0 rounded-xl object-cover ring-1 ring-[#d9e2f3]"
                      />
                    ))}
                  </div>
                  <Link
                    href={`/dokumentasi?kodeCabang=${encodeURIComponent(
                      lastSubmission.kodeCabang,
                    )}&tanggal=${encodeURIComponent(
                      lastSubmission.tanggalKunjungan,
                    )}`}
                    className="mt-2 inline-block text-xs font-semibold text-[#007dff] hover:underline"
                  >
                    View All Documentation →
                  </Link>
                </div>
              )}

              <div>
                <p className="text-sm font-semibold text-[#1c2b3a]">
                  What would you like to do next?
                </p>
                <div className="mt-3 flex flex-col gap-2.5">
                  <Link
                    href={`/posisi-cabang?kodeCabang=${encodeURIComponent(
                      lastSubmission?.kodeCabang || page1.kodeCabang,
                    )}&tanggal=${encodeURIComponent(
                      lastSubmission?.tanggalKunjungan ||
                        page1.tanggalKunjungan,
                    )}`}
                    className="inline-flex items-center justify-center rounded-full bg-[#007dff] px-8 py-3.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(0,125,255,0.28)] hover:bg-[#006ae0]"
                  >
                    View Branch Position
                  </Link>
                  <Link
                    href={`/dokumentasi?kodeCabang=${encodeURIComponent(
                      lastSubmission?.kodeCabang || page1.kodeCabang,
                    )}&tanggal=${encodeURIComponent(
                      lastSubmission?.tanggalKunjungan ||
                        page1.tanggalKunjungan,
                    )}`}
                    className="inline-flex items-center justify-center rounded-full bg-white px-8 py-3.5 text-sm font-semibold text-[#003d79] ring-1 ring-[#d9e2f3] hover:bg-[#f7fafc]"
                  >
                    View Documentation
                  </Link>
                  <button
                    type="button"
                    onClick={clearForm}
                    className="inline-flex items-center justify-center rounded-full px-8 py-3 text-sm font-semibold text-[#007dff] hover:bg-[#eef7ff]"
                  >
                    + New Report
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* OTHER PRODUCTS — belum ada screenshot */}
          {step === "pending-product" && (
            <div className="space-y-3">
              <p className="text-sm font-semibold text-[#1c2b3a]">
                Page {page1.jenisProduk}
              </p>
              <p className="rounded-2xl bg-[#fff8e8] px-4 py-3 text-sm text-[#92400e]">
                Form untuk produk <strong>{page1.jenisProduk}</strong> belum
                dibuat. Pilih <strong>Tabungan</strong> di halaman 1, atau kirim
                screenshot halaman {page1.jenisProduk}.
              </p>
            </div>
          )}

          {error && (
            <p className="rounded-2xl bg-[#fff1f1] px-4 py-3 text-sm text-[#9b1c1c]">
              {error}
            </p>
          )}

          {step !== "done" && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e8eef5] pt-6">
            <div className="flex flex-wrap gap-3">
              {step !== "page1" && (
                <button
                  type="button"
                  onClick={goBack}
                  className="rounded-full bg-[#e8eef5] px-6 py-3.5 text-sm font-semibold text-[#003d79] hover:bg-[#dde7f2]"
                >
                  Back
                </button>
              )}
              {step === "page1" && (
                <button
                  type="button"
                  onClick={onNextFromPage1}
                  className="rounded-full bg-[#007dff] px-8 py-3.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(0,125,255,0.28)] hover:bg-[#006ae0]"
                >
                  Next
                </button>
              )}
              {step === "tabungan" && (
                <button
                  type="button"
                  onClick={onNextFromTabungan}
                  className="rounded-full bg-[#007dff] px-8 py-3.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(0,125,255,0.28)] hover:bg-[#006ae0]"
                >
                  Next
                </button>
              )}
              {step === "hasil-akuisisi-tabungan" && (
                <button
                  type="button"
                  onClick={onNextFromHasilAkuisisi}
                  className="rounded-full bg-[#007dff] px-8 py-3.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(0,125,255,0.28)] hover:bg-[#006ae0]"
                >
                  Next
                </button>
              )}
              {step === "giro" && (
                <button
                  type="button"
                  onClick={onNextFromGiro}
                  className="rounded-full bg-[#007dff] px-8 py-3.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(0,125,255,0.28)] hover:bg-[#006ae0]"
                >
                  Next
                </button>
              )}
              {step === "merchant" && (
                <button
                  type="button"
                  onClick={onNextFromMerchant}
                  className="rounded-full bg-[#007dff] px-8 py-3.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(0,125,255,0.28)] hover:bg-[#006ae0]"
                >
                  Next
                </button>
              )}
              {step === "merchant-intensifikasi" && (
                <button
                  type="button"
                  onClick={onNextFromMerchantIntensifikasi}
                  className="rounded-full bg-[#007dff] px-8 py-3.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(0,125,255,0.28)] hover:bg-[#006ae0]"
                >
                  Next
                </button>
              )}
              {step === "merchant-ekstensifikasi" && (
                <button
                  type="button"
                  onClick={onNextFromMerchantEkstensifikasi}
                  className="rounded-full bg-[#007dff] px-8 py-3.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(0,125,255,0.28)] hover:bg-[#006ae0]"
                >
                  Next
                </button>
              )}
              {step === "pebisnis" && (
                <button
                  type="button"
                  onClick={onNextFromPebisnis}
                  className="rounded-full bg-[#007dff] px-8 py-3.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(0,125,255,0.28)] hover:bg-[#006ae0]"
                >
                  Next
                </button>
              )}
              {step === "livin-next-g" && (
                <button
                  type="button"
                  onClick={onNextFromLivinNextG}
                  className="rounded-full bg-[#007dff] px-8 py-3.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(0,125,255,0.28)] hover:bg-[#006ae0]"
                >
                  Next
                </button>
              )}
              {step === "livin-next-g-penawaran" && (
                <button
                  type="button"
                  onClick={onNextFromLivinNextGPenawaran}
                  className="rounded-full bg-[#007dff] px-8 py-3.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(0,125,255,0.28)] hover:bg-[#006ae0]"
                >
                  Next
                </button>
              )}
              {step === "livin-next-g-berhasil-akuisisi" && (
                <button
                  type="button"
                  onClick={onNextFromLivinNextGBerhasilAkuisisi}
                  className="rounded-full bg-[#007dff] px-8 py-3.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(0,125,255,0.28)] hover:bg-[#006ae0]"
                >
                  Next
                </button>
              )}
              {step === "livin-next-g-tidak-berminat" && (
                <button
                  type="button"
                  onClick={onNextFromLivinNextGTidakBerminat}
                  className="rounded-full bg-[#007dff] px-8 py-3.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(0,125,255,0.28)] hover:bg-[#006ae0]"
                >
                  Next
                </button>
              )}
              {step === "bukti-dokumentasi" && (
                <button
                  type="button"
                  onClick={onSubmit}
                  disabled={submitting}
                  className="rounded-full bg-[#007dff] px-8 py-3.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(0,125,255,0.28)] hover:bg-[#006ae0] disabled:opacity-50"
                >
                  {submitting ? "Submitting…" : "Submit"}
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={clearForm}
              className="text-sm font-semibold text-[#007dff] hover:underline"
            >
              Clear form
            </button>
          </div>
          )}
        </div>
      </section>
    </div>
  );
}
