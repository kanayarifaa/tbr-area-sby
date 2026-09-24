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
import {
  bindWindowFileDropGuard,
  getDroppedFile,
  preventBrowserFileOpen,
} from "@/lib/file-drop";

type Step = "upload" | "edit" | "done";

const TEMPLATE_POSTER = "/qris-template-hd.png";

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

function extractPayloadFromText(text: string): string {
  // Jangan hapus spasi di dalam payload — spasi bagian dari nilai TLV (nama/kota).
  const cleaned = text.replace(/[\r\n\t]/g, "").trim();
  const start = cleaned.indexOf("000201");
  if (start < 0) {
    throw new Error(
      "Payload tidak dikenali. Tempel string yang diawali 000201…",
    );
  }

  let i = start;
  while (i + 4 <= cleaned.length) {
    const tag = cleaned.slice(i, i + 2);
    const length = Number.parseInt(cleaned.slice(i + 2, i + 4), 10);
    if (Number.isNaN(length) || i + 4 + length > cleaned.length) {
      throw new Error("Payload QRIS tidak valid (TLV rusak).");
    }
    i += 4 + length;
    if (tag === "63") {
      const payload = cleaned.slice(start, i);
      // Pastikan CRC konsisten sebelum dipakai
      parseQris(payload);
      return payload;
    }
  }

  throw new Error("Payload QRIS tidak lengkap (tag CRC 63 tidak ditemukan).");
}

export function QrisRenamer() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<Step>("upload");
  const [error, setError] = useState<string | null>(null);
  const [parsed, setParsed] = useState<ParsedQris | null>(null);
  const [sourceImageUrl, setSourceImageUrl] = useState<string | null>(null);
  const [payloadInput, setPayloadInput] = useState("");
  const [newName, setNewName] = useState("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [newPayload, setNewPayload] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [draggingFile, setDraggingFile] = useState(false);
  const dragDepthRef = useRef(0);

  useEffect(() => {
    return () => {
      if (previewUrl?.startsWith("blob:")) URL.revokeObjectURL(previewUrl);
      if (sourceImageUrl?.startsWith("blob:")) URL.revokeObjectURL(sourceImageUrl);
    };
  }, [previewUrl, sourceImageUrl]);

  useEffect(() => bindWindowFileDropGuard(), []);

  function applyParsed(info: ParsedQris, imageUrl: string) {
    setSourceImageUrl((prev) => {
      if (prev?.startsWith("blob:")) URL.revokeObjectURL(prev);
      return imageUrl;
    });
    setParsed(info);
    setNewName(info.merchantName.toUpperCase());
    setStep("edit");
    setPreviewUrl(null);
    setNewPayload(null);
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    try {
      const objectUrl = URL.createObjectURL(file);
      const raw = await decodeQrisFromFile(file);
      const info = parseQris(raw);
      applyParsed(info, objectUrl);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal membaca file.");
      setStep("upload");
    }
  }

  function onPayloadSubmit() {
    setError(null);
    try {
      const raw = extractPayloadFromText(payloadInput);
      const info = parseQris(raw);
      applyParsed(info, TEMPLATE_POSTER);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal membaca payload.");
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
    setPayloadInput("");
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
                ["edit", "Name"],
                ["done", "Download"],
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
              <input
                id="qris-file"
                ref={inputRef}
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => void onFile(e.target.files?.[0])}
              />
              <div
                role="button"
                tabIndex={0}
                onClick={() => inputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    inputRef.current?.click();
                  }
                }}
                onDragEnter={(e) => {
                  preventBrowserFileOpen(e);
                  dragDepthRef.current += 1;
                  setDraggingFile(true);
                }}
                onDragOver={(e) => {
                  preventBrowserFileOpen(e);
                  e.dataTransfer.dropEffect = "copy";
                }}
                onDragLeave={(e) => {
                  preventBrowserFileOpen(e);
                  dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
                  if (dragDepthRef.current === 0) setDraggingFile(false);
                }}
                onDrop={(e) => {
                  preventBrowserFileOpen(e);
                  dragDepthRef.current = 0;
                  setDraggingFile(false);
                  void onFile(getDroppedFile(e));
                }}
                className={`flex cursor-pointer flex-col items-center justify-center gap-3 rounded-[20px] border-2 border-dashed px-6 py-12 text-center transition ${
                  draggingFile
                    ? "border-[#007dff] bg-[#e8f3ff]"
                    : "border-transparent bg-[#e8eef5] hover:bg-[#dde7f2]"
                }`}
              >
                <span className="pointer-events-none flex h-14 w-14 items-center justify-center rounded-full bg-[#d7ebfb] text-sm font-bold tracking-wide text-[#007dff]">
                  QRIS
                </span>
                <span className="pointer-events-none text-lg font-semibold text-[#1c2b3a]">
                  Drag &amp; drop gambar QRIS di sini
                </span>
                <span className="pointer-events-none max-w-sm text-sm text-[#7a8a99]">
                  PNG, JPG, atau WebP. Pastikan QR terlihat jelas.
                  <br />
                  Atau klik untuk memilih file.
                </span>
                <span className="pointer-events-none mt-2 rounded-full bg-[#007dff] px-8 py-3 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(0,125,255,0.28)]">
                  Choose File
                </span>
              </div>

              <div className="flex items-center gap-3 text-xs font-semibold tracking-wide text-[#7a8a99] uppercase">
                <span className="h-px flex-1 bg-[#d5deea]" />
                or paste payload
                <span className="h-px flex-1 bg-[#d5deea]" />
              </div>

              <div>
                <label
                  htmlFor="qris-payload"
                  className="text-sm font-semibold text-[#1c2b3a]"
                >
                  QRIS Payload
                </label>
                <textarea
                  id="qris-payload"
                  value={payloadInput}
                  onChange={(e) => setPayloadInput(e.target.value)}
                  rows={4}
                  spellCheck={false}
                  placeholder="0002010102112669…6304XXXX"
                  className="mt-2 w-full resize-y rounded-2xl border-0 bg-[#e8eef5] px-4 py-3.5 font-mono text-xs leading-relaxed text-[#1c2b3a] outline-none ring-[#007dff]/30 focus:ring-4"
                />
                <button
                  type="button"
                  onClick={onPayloadSubmit}
                  disabled={!payloadInput.trim()}
                  className="mt-3 rounded-full bg-[#003d79] px-7 py-3 text-sm font-semibold text-white hover:bg-[#002f5c] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Use Payload
                </button>
              </div>
            </div>
          )}

          {(step === "edit" || step === "done") && parsed && (
            <div className="space-y-6">
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-2xl bg-[#e8eef5] p-4">
                  <dt className="text-xs font-semibold text-[#7a8a99]">
                    Previous Name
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
                  New Merchant Name
                </label>
                <input
                  id="merchant-name"
                  value={newName}
                  maxLength={MERCHANT_NAME_LIMIT}
                  onChange={(e) => setNewName(e.target.value.toUpperCase())}
                  className="mt-2 w-full rounded-2xl border-0 bg-[#e8eef5] px-4 py-3.5 text-base font-semibold tracking-wide text-[#1c2b3a] uppercase outline-none ring-[#007dff]/30 focus:ring-4"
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
                  {pending ? "Building QR…" : "Create New QRIS"}
                </button>
                <button
                  type="button"
                  onClick={reset}
                  className="rounded-full bg-[#e8eef5] px-6 py-3.5 text-sm font-semibold text-[#003d79] hover:bg-[#dde7f2]"
                >
                  Start Over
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
              QRIS Merchant Preview
            </h2>
            <button
              type="button"
              className="text-sm font-semibold text-[#4eb0e5]"
            >
              Livin&apos; Merchant by Mandiri
            </button>
          </div>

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

          {previewUrl && (
            <div className="mt-5 flex flex-wrap gap-3">
              <a
                href={previewUrl}
                download={`${newName.replace(/\s+/g, "-").toLowerCase() || "qris"}-poster.png`}
                className="rounded-full bg-[#007dff] px-6 py-3 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(0,125,255,0.28)] hover:bg-[#006ae0]"
              >
                Download Poster PNG
              </a>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
