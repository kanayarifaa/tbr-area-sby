"use client";

import { useMemo, useRef, useState } from "react";
import { toPng } from "html-to-image";
import {
  PosterCampaignCanvas,
  POSTER_HEIGHT,
  POSTER_WIDTH,
} from "@/components/poster-campaign/PosterCampaignCanvas";
import {
  nextVariationIndex,
  resolveCampaign,
} from "@/lib/poster-campaign/select";
import type {
  ActivityMode,
  PosterContent,
  PosterShot,
} from "@/lib/poster-campaign/types";
import { MAX_PHOTOS } from "@/lib/poster-campaign/types";
import { formatDateLongId, todayISODate } from "@/lib/daily-report-view";

type Props = {
  branchName: string;
  kodeCabang: string;
  shots: PosterShot[];
  initialMode?: ActivityMode;
};

function monthLabel(ym: string) {
  const d = new Date(`${ym}-01T12:00:00`);
  if (Number.isNaN(d.getTime())) return ym;
  return d.toLocaleDateString("id-ID", { month: "long", year: "numeric" });
}

async function waitForImages(node: HTMLElement) {
  const images = Array.from(node.querySelectorAll("img"));
  await Promise.all(
    images.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete && img.naturalWidth > 0) return resolve();
          img.onload = () => resolve();
          img.onerror = () => resolve();
        }),
    ),
  );
  await new Promise((r) => setTimeout(r, 80));
}

export function MerchantActivityPosterGenerator({
  branchName,
  kodeCabang,
  shots: inputShots,
  initialMode = "harian",
}: Props) {
  const captureRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [mode, setMode] = useState<ActivityMode>(initialMode);
  const [tanggal, setTanggal] = useState(todayISODate);
  const [tanggalDari, setTanggalDari] = useState(() => {
    const t = todayISODate();
    const d = new Date(`${t}T12:00:00`);
    d.setDate(d.getDate() - 6);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  });
  const [tanggalSampai, setTanggalSampai] = useState(todayISODate);
  const [bulan, setBulan] = useState(() => todayISODate().slice(0, 7));
  const [variation, setVariation] = useState(0);
  const [slideIndex, setSlideIndex] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failedUrls, setFailedUrls] = useState<Set<string>>(new Set());

  const dateLabel = useMemo(() => {
    if (mode === "harian") return formatDateLongId(tanggal);
    if (mode === "bulanan") return monthLabel(bulan);
    return `${formatDateLongId(tanggalDari)} – ${formatDateLongId(tanggalSampai)}`;
  }, [mode, tanggal, tanggalDari, tanggalSampai, bulan]);

  const seedKey = useMemo(() => {
    if (mode === "harian") return tanggal;
    if (mode === "bulanan") return `${bulan}-01`;
    return `${tanggalDari}_${tanggalSampai}`;
  }, [mode, tanggal, tanggalDari, tanggalSampai, bulan]);

  const baseShots = useMemo(() => {
    return inputShots
      .filter((s) => s.url && !failedUrls.has(s.url))
      .slice(0, MAX_PHOTOS);
  }, [inputShots, failedUrls]);

  const cappedNotice = inputShots.length > MAX_PHOTOS;

  const content: PosterContent = useMemo(
    () => ({
      mode,
      branchName,
      kodeCabang,
      seedKey,
      dateLabel,
      shots: baseShots,
    }),
    [mode, branchName, kodeCabang, seedKey, dateLabel, baseShots],
  );

  const campaign = useMemo(
    () => resolveCampaign(content, variation),
    [content, variation],
  );

  const isCarousel = campaign.strategy.mode === "carousel";
  const slides = campaign.slides;
  const activeSlide = slides[Math.min(slideIndex, slides.length - 1)]!;

  function onPhotoFail(url: string) {
    setFailedUrls((prev) => {
      if (prev.has(url)) return prev;
      const next = new Set(prev);
      next.add(url);
      return next;
    });
  }

  async function exportNode(
    node: HTMLDivElement,
    filename: string,
    bg: string,
  ) {
    await waitForImages(node);
    const dataUrl = await toPng(node, {
      cacheBust: true,
      pixelRatio: 1,
      width: POSTER_WIDTH,
      height: POSTER_HEIGHT,
      canvasWidth: POSTER_WIDTH,
      canvasHeight: POSTER_HEIGHT,
      backgroundColor: bg,
    });
    const a = document.createElement("a");
    a.download = filename;
    a.href = dataUrl;
    a.click();
  }

  async function handleDownloadCurrent() {
    const node = captureRefs.current[slideIndex];
    if (!node || downloading) return;
    setDownloading(true);
    setError(null);
    try {
      await exportNode(
        node,
        `merchant-activity-${mode}-${kodeCabang}-${seedKey}-s${slideIndex + 1}.png`,
        activeSlide.palette.bg,
      );
    } catch {
      setError("Gagal mengunduh poster.");
    } finally {
      setDownloading(false);
    }
  }

  async function handleDownloadAll() {
    if (downloading) return;
    setDownloading(true);
    setError(null);
    try {
      for (let i = 0; i < slides.length; i++) {
        const node = captureRefs.current[i];
        const slide = slides[i]!;
        if (!node) continue;
        setSlideIndex(i);
        await new Promise((r) => setTimeout(r, 60));
        await exportNode(
          node,
          `merchant-activity-${mode}-${kodeCabang}-${seedKey}-s${i + 1}-of-${slides.length}.png`,
          slide.palette.bg,
        );
        await new Promise((r) => setTimeout(r, 200));
      }
    } catch {
      setError("Gagal mengunduh carousel.");
    } finally {
      setDownloading(false);
    }
  }

  const scale = 400 / POSTER_WIDTH;
  const photoLabel = `${baseShots.length} photo${baseShots.length === 1 ? "" : "s"} selected`;

  if (baseShots.length === 0) {
    return (
      <div className="mx-auto w-full max-w-[520px] rounded-2xl bg-white p-5 ring-1 ring-[#e4e9ef]">
        <p className="font-display text-lg font-semibold text-[#003d79]">
          Tidak ada foto
        </p>
        <p className="mt-2 text-sm text-[#5f6f7f]">
          {inputShots.length === 0
            ? "Upload minimal 1 foto untuk membuat poster."
            : "Semua foto gagal dimuat. Coba lagi atau ganti foto."}
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[520px]">
      <div className="mb-4 space-y-3">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.18em] text-[#4eb0e5] uppercase">
            Campaign Generator
          </p>
          <p className="mt-1 font-display text-xl font-semibold text-[#003d79]">
            Merchant Activity
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ["harian", "Harian"],
              ["periode", "Periode"],
              ["bulanan", "Bulanan"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setMode(id);
                setVariation(0);
                setSlideIndex(0);
              }}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                mode === id
                  ? "bg-[#003d79] text-white"
                  : "bg-white text-[#5f6f7f] ring-1 ring-[#e4e9ef]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {mode === "harian" && (
          <label className="block text-xs font-semibold text-[#5f6f7f]">
            Tanggal
            <input
              type="date"
              value={tanggal}
              onChange={(e) => {
                setTanggal(e.target.value);
                setVariation(0);
              }}
              className="mt-1 w-full rounded-xl border border-[#d9e2f3] bg-white px-3 py-2 text-sm"
            />
          </label>
        )}

        {mode === "periode" && (
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-xs font-semibold text-[#5f6f7f]">
              Mulai
              <input
                type="date"
                value={tanggalDari}
                onChange={(e) => {
                  setTanggalDari(e.target.value);
                  setVariation(0);
                }}
                className="mt-1 w-full rounded-xl border border-[#d9e2f3] bg-white px-3 py-2 text-sm"
              />
            </label>
            <label className="block text-xs font-semibold text-[#5f6f7f]">
              Selesai
              <input
                type="date"
                value={tanggalSampai}
                onChange={(e) => {
                  setTanggalSampai(e.target.value);
                  setVariation(0);
                }}
                className="mt-1 w-full rounded-xl border border-[#d9e2f3] bg-white px-3 py-2 text-sm"
              />
            </label>
          </div>
        )}

        {mode === "bulanan" && (
          <label className="block text-xs font-semibold text-[#5f6f7f]">
            Bulan
            <input
              type="month"
              value={bulan}
              onChange={(e) => {
                setBulan(e.target.value);
                setVariation(0);
              }}
              className="mt-1 w-full rounded-xl border border-[#d9e2f3] bg-white px-3 py-2 text-sm"
            />
          </label>
        )}

        <div className="rounded-2xl bg-white px-3 py-3 ring-1 ring-[#e4e9ef]">
          <p className="text-sm font-semibold text-[#003d79]">{photoLabel}</p>
          {isCarousel && (
            <p className="mt-1 text-xs text-[#5f6f7f]">
              This activity will be generated as an Instagram carousel (
              {slides.length} slides).
            </p>
          )}
          {cappedNotice && (
            <p className="mt-1 text-xs text-[#b42318]">
              Maximum 50 photos per activity. Extra photos were not used.
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setVariation((v) =>
                nextVariationIndex(v, baseShots.length, mode),
              );
              setSlideIndex(0);
            }}
            className="rounded-full bg-white px-4 py-2.5 text-xs font-semibold text-[#003d79] ring-1 ring-[#d9e2f3]"
          >
            Try Another Design
          </button>
          <button
            type="button"
            onClick={handleDownloadCurrent}
            disabled={downloading}
            className="rounded-full bg-[#003d79] px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-60"
          >
            {downloading
              ? "Menyiapkan…"
              : isCarousel
                ? "Download Current Slide"
                : "Download Poster"}
          </button>
          {isCarousel && (
            <button
              type="button"
              onClick={handleDownloadAll}
              disabled={downloading}
              className="rounded-full bg-[#007dff] px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-60"
            >
              Download All Slides
            </button>
          )}
        </div>

        {isCarousel && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={slideIndex <= 0}
              onClick={() => setSlideIndex((i) => Math.max(0, i - 1))}
              className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold ring-1 ring-[#d9e2f3] disabled:opacity-40"
            >
              Prev
            </button>
            <p className="text-xs font-semibold text-[#5f6f7f]">
              Slide {slideIndex + 1} / {slides.length} ·{" "}
              {activeSlide.familyId} · {activeSlide.photoCount} foto
            </p>
            <button
              type="button"
              disabled={slideIndex >= slides.length - 1}
              onClick={() =>
                setSlideIndex((i) => Math.min(slides.length - 1, i + 1))
              }
              className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold ring-1 ring-[#d9e2f3] disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}

        <p className="text-[11px] text-[#7a8a99]">
          {campaign.strategy.mode} · {activeSlide.familyId} · palette{" "}
          {activeSlide.palette.id} · v{variation + 1}
        </p>
      </div>

      {error && (
        <p className="mb-3 rounded-xl bg-[#fff1f1] px-3 py-2 text-xs text-[#b42318]">
          {error}
        </p>
      )}

      {/* Offscreen render all slides for export; show active scaled */}
      <div className="relative">
        <div
          className="mx-auto overflow-hidden rounded-[18px] shadow-[0_28px_70px_rgba(0,61,121,0.28)] ring-1 ring-[#d9e2f3]"
          style={{ width: POSTER_WIDTH * scale, height: POSTER_HEIGHT * scale }}
        >
          <div
            style={{
              width: POSTER_WIDTH,
              height: POSTER_HEIGHT,
              transform: `scale(${scale})`,
              transformOrigin: "top left",
            }}
          >
            <div
              ref={(el) => {
                captureRefs.current[slideIndex] = el;
              }}
            >
              <PosterCampaignCanvas
                design={activeSlide}
                content={content}
                onPhotoFail={onPhotoFail}
              />
            </div>
          </div>
        </div>

        {/* Hidden slides for multi-download (mounted off-screen) */}
        <div
          aria-hidden
          className="pointer-events-none absolute left-[-99999px] top-0"
        >
          {slides.map((slide, i) =>
            i === slideIndex ? null : (
              <div
                key={`slide-${i}-${slide.familyId}`}
                ref={(el) => {
                  captureRefs.current[i] = el;
                }}
              >
                <PosterCampaignCanvas
                  design={slide}
                  content={content}
                  onPhotoFail={onPhotoFail}
                />
              </div>
            ),
          )}
        </div>
      </div>
    </div>
  );
}
