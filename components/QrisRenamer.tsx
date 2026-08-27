"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import jsQR from "jsqr";
import {
  MERCHANT_NAME_LIMIT,
  parseQris,
  renameMerchant,
  type ParsedQris,
} from "@/lib/qris";
import { POSTER_HEIGHT, POSTER_WIDTH, renderQrisPoster } from "@/lib/qris-poster";

type Step = "upload" | "edit" | "done";

async function decodeQrisFromFile(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const scales = [1, 1.5, 2, 2.5];

  for (const scale of scales) {
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("Canvas tidak tersedia di browser ini.");
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const code = jsQR(image.data, image.width, image.height, {
      inversionAttempts: "attemptBoth",
    });
    if (code?.data) return code.data;
  }

  throw new Error(
    "QR tidak terbaca. Pastikan foto jelas, tegak, dan berisi QRIS Mandiri/Livin.",
  );
}

export function QrisRenamer() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<Step>("upload");
  const [error, setError] = useState<string | null>(null);
  const [parsed, setParsed] = useState<ParsedQris | null>(null);
  const [sourceImageUrl, setSourceImageUrl] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [newPayload, setNewPayload] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    return () => {
      if (previewUrl?.startsWith("blob:")) URL.revokeObjectURL(previewUrl);
      if (sourceImageUrl?.startsWith("blob:")) URL.revokeObjectURL(sourceImageUrl);
    };
  }, [previewUrl, sourceImageUrl]);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    try {
      const objectUrl = URL.createObjectURL(file);
      const raw = await decodeQrisFromFile(file);
      const info = parseQris(raw);
      setSourceImageUrl((prev) => {
        if (prev?.startsWith("blob:")) URL.revokeObjectURL(prev);
        return objectUrl;
      });
      setParsed(info);
      setNewName(info.merchantName);
      setStep("edit");
      setPreviewUrl(null);
      setNewPayload(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal membaca file.");
      setStep("upload");
    }
  }

  function onGenerate() {
    if (!parsed || !sourceImageUrl) return;
    setError(null);
    startTransition(async () => {
      try {
        const payload = renameMerchant(parsed.raw, newName);
        const next = parseQris(payload);
        const poster = await renderQrisPoster({
          payload,
          merchantName: next.merchantName,
          nmid: next.nmid || parsed.nmid,
          terminalId: next.terminalId || parsed.terminalId || "A01",
          sourceImageUrl,
        });
        setNewPayload(payload);
        setPreviewUrl(poster);
        setStep("done");
      } catch (e) {
        setError(e instanceof Error ? e.message : "Gagal membuat QRIS baru.");
      }
    });
  }

  function reset() {
    setStep("upload");
    setParsed(null);
    if (sourceImageUrl?.startsWith("blob:")) URL.revokeObjectURL(sourceImageUrl);
    setSourceImageUrl(null);
    setNewName("");
    setPreviewUrl(null);
    setNewPayload(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-5 sm:px-8">
      <div className="grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
        <section className="rounded-[24px] bg-white p-6 shadow-[0_10px_40px_rgba(0,61,121,0.08)] sm:p-8">
          <div className="mb-7 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-[#1c2b3a]">QRIS Tools</h2>
              <p className="mt-1 text-sm text-[#7a8a99]">
                Livin Merchant by Mandiri
              </p>
            </div>
            <ol className="flex gap-5 text-xs font-semibold text-[#7a8a99]">
              {[
                ["upload", "Upload"],
                ["edit", "Nama"],
                ["done", "Unduh"],
              ].map(([key, label]) => (
                <li
                  key={key}
                  className={`pb-1 ${
                    step === key
                      ? "border-b-[3px] border-[#ffb81c] text-[#003d79]"
                      : ""
                  }`}
                >
                  {label}
                </li>
              ))}
            </ol>
          </div>

          {step === "upload" && (
            <div className="space-y-5">
              <label
                htmlFor="qris-file"
                className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-[20px] bg-[#e8eef5] px-6 py-14 text-center transition hover:bg-[#dde7f2]"
              >
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#d7ebfb] text-sm font-bold tracking-wide text-[#007dff]">
                  QRIS
                </span>
                <span className="text-lg font-semibold text-[#1c2b3a]">
                  Taruh foto QRIS di sini
                </span>
                <span className="max-w-sm text-sm text-[#7a8a99]">
                  PNG, JPG, atau WebP. Pastikan QR terlihat jelas.
                </span>
                <span className="mt-2 rounded-full bg-[#007dff] px-8 py-3 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(0,125,255,0.28)]">
                  Pilih file
                </span>
                <input
                  id="qris-file"
                  ref={inputRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => void onFile(e.target.files?.[0])}
                />
              </label>
            </div>
          )}

          {(step === "edit" || step === "done") && parsed && (
            <div className="space-y-6">
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-2xl bg-[#e8eef5] p-4">
                  <dt className="text-xs font-semibold text-[#7a8a99]">
                    Nama lama
                  </dt>
                  <dd className="mt-1 font-semibold text-[#1c2b3a]">
                    {parsed.merchantName || "—"}
                  </dd>
                </div>
                <div className="rounded-2xl bg-[#e8eef5] p-4">
                  <dt className="text-xs font-semibold text-[#7a8a99]">NMID</dt>
                  <dd className="mt-1 font-semibold break-all text-[#1c2b3a]">
                    {parsed.nmid || "—"}
                  </dd>
                </div>
                <div className="rounded-2xl bg-[#e8eef5] p-4">
                  <dt className="text-xs font-semibold text-[#7a8a99]">
                    Terminal
                  </dt>
                  <dd className="mt-1 font-semibold text-[#1c2b3a]">
                    {parsed.terminalId || "—"}
                  </dd>
                </div>
                <div className="rounded-2xl bg-[#e8eef5] p-4">
                  <dt className="text-xs font-semibold text-[#7a8a99]">CRC</dt>
                  <dd className="mt-1 font-semibold text-[#1c2b3a]">
                    {parsed.crcValid ? "Valid" : "Tidak valid"}
                  </dd>
                </div>
              </dl>

              <div>
                <label
                  htmlFor="merchant-name"
                  className="text-sm font-semibold text-[#1c2b3a]"
                >
                  Nama merchant baru
                </label>
                <input
                  id="merchant-name"
                  value={newName}
                  maxLength={MERCHANT_NAME_LIMIT}
                  onChange={(e) => setNewName(e.target.value)}
                  className="mt-2 w-full rounded-2xl border-0 bg-[#e8eef5] px-4 py-3.5 text-base font-semibold tracking-wide text-[#1c2b3a] outline-none ring-[#007dff]/30 focus:ring-4"
                  placeholder="KACC RSPAD GTT SOEBROTO"
                />
                <p className="mt-2 text-xs text-[#7a8a99]">
                  {newName.length}/{MERCHANT_NAME_LIMIT} karakter
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={onGenerate}
                  disabled={pending || !newName.trim()}
                  className="rounded-full bg-[#007dff] px-8 py-3.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(0,125,255,0.28)] transition hover:bg-[#006ae0] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {pending ? "Menyusun QR…" : "Buat QRIS baru"}
                </button>
                <button
                  type="button"
                  onClick={reset}
                  className="rounded-full bg-[#e8eef5] px-6 py-3.5 text-sm font-semibold text-[#003d79] hover:bg-[#dde7f2]"
                >
                  Upload ulang
                </button>
              </div>
            </div>
          )}

          {error && (
            <p className="mt-5 rounded-2xl bg-[#fff1f1] px-4 py-3 text-sm text-[#9b1c1c]">
              {error}
            </p>
          )}
        </section>

        <section className="rounded-[24px] bg-white p-6 shadow-[0_10px_40px_rgba(0,61,121,0.08)] sm:p-8">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-[#1c2b3a]">
              Preview QRIS Merchant Terbaru
            </h2>
            <button
              type="button"
              className="text-sm font-semibold text-[#4eb0e5]"
            >
              Livin&apos; Merchant by Mandiri
            </button>
          </div>
          <p className="mt-1 text-sm text-[#7a8a99]">
            Scan tetap masuk ke NMID yang sama.
          </p>

          <div className="mt-5 overflow-hidden rounded-[20px] bg-[#e8eef5]">
            {previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl}
                alt="Preview poster QRIS baru"
                className="h-auto w-full"
              />
            ) : (
              <div
                className="flex items-center justify-center px-8 text-center text-sm text-[#7a8a99]"
                style={{ aspectRatio: `${POSTER_WIDTH}/${POSTER_HEIGHT}` }}
              >
                QRIS Merchant terbaru akan ditampilkan di sini.
              </div>
            )}
          </div>

          {previewUrl && newPayload && (
            <div className="mt-5 flex flex-wrap gap-3">
              <a
                href={previewUrl}
                download={`${newName.replace(/\s+/g, "-").toLowerCase() || "qris"}-poster.png`}
                className="rounded-full bg-[#007dff] px-6 py-3 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(0,125,255,0.28)] hover:bg-[#006ae0]"
              >
                Unduh poster PNG
              </a>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(newPayload);
                }}
                className="rounded-full bg-[#e8eef5] px-5 py-3 text-sm font-semibold text-[#003d79] hover:bg-[#dde7f2]"
              >
                Salin payload
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
