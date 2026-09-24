"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  QRIS_ACCEPT,
  QRIS_PLACEHOLDER,
  QRIS_SCALE_MAX,
  QRIS_SCALE_MIN,
  QRIS_TEMPLATE_HEIGHT,
  QRIS_TEMPLATE_SRC,
  QRIS_TEMPLATE_WIDTH,
  clampQrisFit,
  composeQrisPoster,
  DEFAULT_QRIS_FIT,
  exportQrisPosterPng,
  isAllowedQrisFile,
  loadHtmlImage,
  triggerBlobDownload,
  type QrisFit,
} from "@/lib/qris-generator";

export function QrisGeneratorStudio() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const hitRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const templateRef = useRef<HTMLImageElement | null>(null);
  const userRef = useRef<HTMLImageElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origin: QrisFit;
  } | null>(null);
  const pinchRef = useRef<{
    startDist: number;
    origin: QrisFit;
  } | null>(null);

  const [fit, setFit] = useState<QrisFit>(DEFAULT_QRIS_FIT);
  const [hasImage, setHasImage] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [draggingFile, setDraggingFile] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [templateReady, setTemplateReady] = useState(false);

  const paint = useCallback(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    const template = templateRef.current;
    if (!canvas || !stage || !template) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const rect = stage.getBoundingClientRect();
    const dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
    const cssW = Math.max(1, Math.round(rect.width));
    const cssH = Math.max(1, Math.round(rect.height));
    const bufW = Math.round(cssW * dpr);
    const bufH = Math.round(cssH * dpr);
    if (canvas.width !== bufW || canvas.height !== bufH) {
      canvas.width = bufW;
      canvas.height = bufH;
    }

    composeQrisPoster(
      ctx,
      template,
      userRef.current,
      fit,
      bufW,
      bufH,
    );
  }, [fit]);

  useEffect(() => {
    let cancelled = false;
    loadHtmlImage(QRIS_TEMPLATE_SRC)
      .then((img) => {
        if (cancelled) return;
        templateRef.current = img;
        setTemplateReady(true);
      })
      .catch(() => {
        if (!cancelled) setError("Gagal memuat template QRIS.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    paint();
  }, [paint, templateReady, hasImage]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => paint());
    observer.observe(stage);
    return () => observer.disconnect();
  }, [paint]);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    };
  }, []);

  const applyFile = useCallback(async (file: File | undefined) => {
    if (!file) return;
    if (!isAllowedQrisFile(file)) {
      setError("Gunakan file JPG, JPEG, atau PNG.");
      return;
    }
    setError(null);
    try {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
      const url = URL.createObjectURL(file);
      objectUrlRef.current = url;
      const img = await loadHtmlImage(url);
      userRef.current = img;
      setFileName(file.name);
      setFit(DEFAULT_QRIS_FIT);
      setHasImage(true);
      if (fileRef.current) fileRef.current.value = "";
    } catch {
      setError("Gagal membaca gambar QRIS.");
    }
  }, []);

  const clearImage = useCallback(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    userRef.current = null;
    setHasImage(false);
    setFileName(null);
    setFit(DEFAULT_QRIS_FIT);
    setError(null);
    if (fileRef.current) fileRef.current.value = "";
  }, []);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!hasImage) return;
    e.preventDefault();
    e.stopPropagation();
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    if (pointersRef.current.size >= 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[0]!.x - pts[1]!.x, pts[0]!.y - pts[1]!.y);
      pinchRef.current = { startDist: Math.max(dist, 1), origin: { ...fit } };
      dragRef.current = null;
      return;
    }

    pinchRef.current = null;
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origin: { ...fit },
    };
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!hasImage) return;
    if (pointersRef.current.has(e.pointerId)) {
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    const pinch = pinchRef.current;
    if (pinch && pointersRef.current.size >= 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[0]!.x - pts[1]!.x, pts[0]!.y - pts[1]!.y);
      const ratio = dist / pinch.startDist;
      setFit(
        clampQrisFit({
          ...pinch.origin,
          scale: pinch.origin.scale * ratio,
        }),
      );
      return;
    }

    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const dx = ((e.clientX - drag.startX) / rect.width) * 100;
    const dy = ((e.clientY - drag.startY) / rect.height) * 100;
    const sensitivity = 1 / Math.max(drag.origin.scale, 1);
    setFit(
      clampQrisFit({
        x: drag.origin.x - dx * sensitivity,
        y: drag.origin.y - dy * sensitivity,
        scale: drag.origin.scale,
      }),
    );
  };

  const endDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (dragRef.current?.pointerId === e.pointerId) dragRef.current = null;
    if (pointersRef.current.size < 2) pinchRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const el = hitRef.current;
    if (!el) return;
    const onWheelNative = (e: WheelEvent) => {
      if (!userRef.current) return;
      e.preventDefault();
      const next = e.deltaY > 0 ? -0.08 : 0.08;
      setFit((prev) =>
        clampQrisFit({ ...prev, scale: prev.scale + next }),
      );
    };
    el.addEventListener("wheel", onWheelNative, { passive: false });
    return () => el.removeEventListener("wheel", onWheelNative);
  }, [hasImage]);

  const nudgeZoom = (delta: number) => {
    setFit((prev) => clampQrisFit({ ...prev, scale: prev.scale + delta }));
  };

  const onDownload = async () => {
    const template = templateRef.current;
    const user = userRef.current;
    if (!template || !user) return;
    setBusy(true);
    setError(null);
    try {
      const blob = await exportQrisPosterPng(template, user, fit);
      triggerBlobDownload(blob, "qris-generator.png");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengunduh QRIS.");
    } finally {
      setBusy(false);
    }
  };

  const zoomPct = Math.round(fit.scale * 100);

  return (
    <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:items-start">
      <section className="min-w-0 rounded-[24px] bg-white p-5 shadow-[0_10px_40px_rgba(0,61,121,0.08)] sm:p-7">
        <h2 className="font-display text-lg font-semibold text-[#003d79]">
          Upload QRIS
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-[#5f6f7f]">
          Gambar hanya diproses di perangkat Anda, tidak disimpan ke server.
        </p>

        <input
          ref={fileRef}
          id="qris-generator-file"
          type="file"
          accept={QRIS_ACCEPT}
          className="sr-only"
          onChange={(e) => void applyFile(e.target.files?.[0])}
        />

        <label
          htmlFor="qris-generator-file"
          onDragEnter={(e) => {
            e.preventDefault();
            setDraggingFile(true);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDraggingFile(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            if (e.currentTarget.contains(e.relatedTarget as Node)) return;
            setDraggingFile(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            setDraggingFile(false);
            void applyFile(e.dataTransfer.files?.[0]);
          }}
          className={`mt-5 flex min-h-[200px] cursor-pointer flex-col items-center justify-center gap-2 rounded-[20px] border-2 border-dashed px-5 py-10 text-center transition sm:min-h-[220px] ${
            draggingFile
              ? "border-[#007dff] bg-[#e8f3ff]"
              : "border-[#d5deea] bg-[#e8eef5] hover:border-[#007dff]/50 hover:bg-[#e0edf8]"
          }`}
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#007dff] shadow-[0_6px_16px_rgba(0,61,121,0.08)]">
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
          <span className="text-base font-semibold text-[#1c2b3a]">
            Upload QRIS
          </span>
          <span className="max-w-[16rem] text-sm leading-relaxed text-[#5f6f7f]">
            Drag &amp; drop gambar QRIS di sini
            <br />
            atau klik untuk memilih file
          </span>
          <span className="mt-1 text-[11px] font-medium tracking-wide text-[#7a8a99] uppercase">
            JPG · JPEG · PNG
          </span>
        </label>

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
              Ganti
            </button>
            <button
              type="button"
              onClick={clearImage}
              className="rounded-full px-4 py-2 text-sm font-semibold text-[#9b1c1c] transition hover:bg-[#fff1f1]"
            >
              Hapus
            </button>
          </div>
        ) : null}

        {hasImage ? (
          <div className="mt-6">
            <p className="text-xs font-semibold tracking-wide text-[#7a8a99] uppercase">
              Posisi QRIS
            </p>
            <p className="mt-1 text-sm text-[#5f6f7f]">
              Geser gambar di preview. Zoom dan reset hanya berlaku di dalam
              area QRIS.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => nudgeZoom(-0.15)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#e8eef5] text-lg font-semibold text-[#003d79] transition hover:bg-[#dde7f2]"
                aria-label="Zoom out"
              >
                −
              </button>
              <button
                type="button"
                onClick={() => nudgeZoom(0.15)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#e8eef5] text-lg font-semibold text-[#003d79] transition hover:bg-[#dde7f2]"
                aria-label="Zoom in"
              >
                +
              </button>
              <span className="min-w-[3.5rem] text-sm font-semibold text-[#003d79]">
                {zoomPct}%
              </span>
              <button
                type="button"
                onClick={() => setFit(DEFAULT_QRIS_FIT)}
                className="rounded-full bg-[#e8eef5] px-4 py-2.5 text-sm font-semibold text-[#003d79] transition hover:bg-[#dde7f2]"
              >
                Reset
              </button>
            </div>
          </div>
        ) : null}

        <button
          type="button"
          onClick={() => void onDownload()}
          disabled={!hasImage || busy}
          className="mt-6 w-full rounded-full bg-[#007dff] px-6 py-3.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(0,125,255,0.28)] transition hover:bg-[#006ae0] disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto"
        >
          {busy ? "Menyiapkan…" : "Download QRIS"}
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
              Template luar terkunci. Hanya QRIS di tengah yang bisa diatur.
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
              className="pointer-events-none absolute inset-0 h-full w-full"
              aria-label="Preview QRIS final"
            />
            <div
              ref={hitRef}
              className={`absolute ${hasImage ? "cursor-grab active:cursor-grabbing" : "pointer-events-none"}`}
              style={{
                left: `${QRIS_PLACEHOLDER.x * 100}%`,
                top: `${QRIS_PLACEHOLDER.y * 100}%`,
                width: `${QRIS_PLACEHOLDER.w * 100}%`,
                height: `${QRIS_PLACEHOLDER.h * 100}%`,
                borderRadius: 16,
                touchAction: hasImage ? "none" : undefined,
              }}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
