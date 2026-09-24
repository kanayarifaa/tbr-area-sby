"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  QRIS_ACCEPT,
  QRIS_TEMPLATE_HEIGHT,
  QRIS_TEMPLATE_SRC,
  QRIS_TEMPLATE_WIDTH,
  closeBitmap,
  DEFAULT_QRIS_FIT,
  exportQrisPosterPng,
  frameQrisFilename,
  isAllowedQrisFile,
  loadHtmlImage,
  loadImageBitmap,
  paintQrisForDisplay,
  readMerchantNameFromBitmap,
  triggerBlobDownload,
} from "@/lib/qris-generator";
import {
  bindWindowFileDropGuard,
  getDroppedFile,
  preventBrowserFileOpen,
} from "@/lib/file-drop";

export function QrisGeneratorStudio() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const templateRef = useRef<HTMLImageElement | ImageBitmap | null>(null);
  const userRef = useRef<ImageBitmap | null>(null);
  const merchantNameRef = useRef<string | null>(null);
  const dragDepthRef = useRef(0);

  const [hasImage, setHasImage] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [imageRevision, setImageRevision] = useState(0);
  const [draggingFile, setDraggingFile] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [templateReady, setTemplateReady] = useState(false);

  const paint = useCallback(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    const template = templateRef.current;
    if (!canvas || !stage || !template) return;
    const cssWidth = Math.max(320, stage.getBoundingClientRect().width);
    paintQrisForDisplay(
      canvas,
      template,
      userRef.current,
      DEFAULT_QRIS_FIT,
      cssWidth,
      window.devicePixelRatio || 1,
    );
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadHtmlImage(QRIS_TEMPLATE_SRC)
      .then((img) => {
        if (cancelled) return;
        templateRef.current = img;
        setTemplateReady(true);
      })
      .catch(() => {
        if (!cancelled) setError("Gagal memuat gambar.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    paint();
  }, [paint, templateReady, hasImage, imageRevision]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => paint());
    observer.observe(stage);
    return () => observer.disconnect();
  }, [paint]);

  useEffect(() => {
    return () => {
      closeBitmap(userRef.current);
      userRef.current = null;
    };
  }, []);

  useEffect(() => bindWindowFileDropGuard(), []);

  const applyFile = useCallback(async (file: File | undefined) => {
    if (!file) return;
    if (!isAllowedQrisFile(file)) {
      setError("Gunakan file JPG, JPEG, atau PNG.");
      return;
    }
    setError(null);
    try {
      const img = await loadImageBitmap(file);
      closeBitmap(userRef.current);
      userRef.current = img;
      merchantNameRef.current = readMerchantNameFromBitmap(img);
      setFileName(file.name);
      setHasImage(true);
      setImageRevision((n) => n + 1);
      if (fileRef.current) fileRef.current.value = "";
      paint();
    } catch {
      setError("Gagal membaca gambar QRIS.");
    }
  }, [paint]);

  const onDownload = async () => {
    const template = templateRef.current;
    const user = userRef.current;
    if (!template || !user) return;
    setBusy(true);
    setError(null);
    try {
      const blob = await exportQrisPosterPng(template, user, DEFAULT_QRIS_FIT);
      triggerBlobDownload(blob, frameQrisFilename(merchantNameRef.current));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengunduh QRIS.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:items-start">
      <section className="min-w-0 rounded-[24px] bg-white p-5 shadow-[0_10px_40px_rgba(0,61,121,0.08)] sm:p-7">
        <h2 className="font-display text-lg font-semibold text-[#003d79]">
          Upload QRIS
        </h2>

        <input
          ref={fileRef}
          id="qris-generator-file"
          type="file"
          accept={QRIS_ACCEPT}
          className="sr-only"
          onChange={(e) => void applyFile(e.target.files?.[0])}
        />

        <div
          role="button"
          tabIndex={0}
          onClick={() => fileRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              fileRef.current?.click();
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
            void applyFile(getDroppedFile(e));
          }}
          className={`mt-5 flex min-h-[200px] cursor-pointer flex-col items-center justify-center gap-2 rounded-[20px] border-2 border-dashed px-5 py-10 text-center transition sm:min-h-[220px] ${
            draggingFile
              ? "border-[#007dff] bg-[#e8f3ff]"
              : "border-[#d5deea] bg-[#e8eef5] hover:border-[#007dff]/50 hover:bg-[#e0edf8]"
          }`}
        >
          <span className="pointer-events-none flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#007dff] shadow-[0_6px_16px_rgba(0,61,121,0.08)]">
            <svg
              viewBox="0 0 24 24"
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              aria-hidden
            >
              <rect x="4" y="4" width="6.5" height="6.5" rx="1" />
              <rect x="13.5" y="4" width="6.5" height="6.5" rx="1" />
              <rect x="4" y="13.5" width="6.5" height="6.5" rx="1" />
              <path d="M14 14h2v2h-2zM18 14h2v2h-2zM14 18h2v2h-2zM18.5 18.5h1.5V20h-3v-1.5H18.5z" />
            </svg>
          </span>
          <span className="pointer-events-none text-base font-semibold text-[#1c2b3a]">
            Upload QRIS
          </span>
          <span className="pointer-events-none max-w-[18rem] text-sm leading-relaxed text-[#5f6f7f]">
            Drag &amp; drop gambar di sini atau pilih dari perangkat
          </span>
          <span className="pointer-events-none mt-1 text-[11px] font-medium tracking-wide text-[#7a8a99]">
            JPG, JPEG, atau PNG
          </span>
        </div>

        {hasImage ? (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <p className="min-w-0 flex-1 truncate text-sm text-[#5f6f7f]">
              {fileName}
            </p>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="rounded-full bg-[#e8eef5] px-4 py-2 text-sm font-semibold text-[#003d79] transition hover:bg-[#dde7f2]"
            >
              Ganti QRIS
            </button>
          </div>
        ) : null}

        <button
          type="button"
          onClick={() => void onDownload()}
          disabled={!hasImage || busy}
          className="mt-6 w-full rounded-full bg-[#007dff] px-6 py-3.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(0,125,255,0.28)] transition hover:bg-[#006ae0] disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto"
        >
          {busy ? "Mengunduh…" : "Download Frame QRIS"}
        </button>

        {error ? (
          <p className="mt-4 rounded-2xl bg-[#fff1f1] px-4 py-3 text-sm text-[#9b1c1c]">
            {error}
          </p>
        ) : null}
      </section>

      <section className="min-w-0 rounded-[24px] bg-white p-5 shadow-[0_10px_40px_rgba(0,61,121,0.08)] sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#003d79]">
              Preview
            </h2>
            <p className="mt-1 text-sm text-[#5f6f7f]">
              Lihat hasil Frame QRIS sebelum diunduh.
            </p>
          </div>
        </div>

        <div className="mt-5 flex justify-center overflow-x-clip">
          <div
            ref={stageRef}
            className="relative w-full max-w-[min(100%,28rem)] overflow-hidden rounded-[18px] bg-[#dfe7ef] shadow-[0_12px_32px_rgba(0,61,121,0.12)] lg:max-w-none"
            style={{ aspectRatio: `${QRIS_TEMPLATE_WIDTH} / ${QRIS_TEMPLATE_HEIGHT}` }}
          >
            <canvas
              ref={canvasRef}
              width={QRIS_TEMPLATE_WIDTH}
              height={QRIS_TEMPLATE_HEIGHT}
              className="pointer-events-none block h-auto w-full"
              aria-label="Preview Frame QRIS"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
