"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  PosterCampaignCanvas,
  POSTER_HEIGHT,
  POSTER_WIDTH,
  type PhotoEditorApi,
} from "@/components/poster-campaign/PosterCampaignCanvas";
import {
  nextVariationIndex,
  resolveCampaign,
} from "@/lib/poster-campaign/select";
import {
  capturePosterPng,
  preparePosterForExport,
  triggerPngDownload,
} from "@/lib/poster-campaign/export-poster";
import {
  clampPhotoCrop,
  DEFAULT_PHOTO_CROP,
  identityFromPhotoCropKey,
  type PhotoCrop,
} from "@/lib/poster-campaign/photo-crop";
import type {
  ActivityMode,
  PosterContent,
  PosterShot,
  ResolvedPosterDesign,
} from "@/lib/poster-campaign/types";
import { MAX_PHOTOS } from "@/lib/poster-campaign/types";
import { formatDateLongId, todayISODate } from "@/lib/daily-report-view";
import { shiftWIBDate, WIB_TZ } from "@/lib/wib";

type Props = {
  branchName: string;
  kodeCabang: string;
  shots: PosterShot[];
  initialMode?: ActivityMode;
  /** Documentation / visit date (WIB YYYY-MM-DD) shown on the poster by default. */
  initialTanggal?: string;
};

type LibraryPhoto = {
  id: string;
  url: string;
  time?: string;
};

function monthLabel(ym: string) {
  const d = new Date(`${ym}-01T12:00:00+07:00`);
  if (Number.isNaN(d.getTime())) return ym;
  return d.toLocaleDateString("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: WIB_TZ,
  });
}

function libraryFromInput(shots: PosterShot[]): LibraryPhoto[] {
  return shots
    .filter((s) => Boolean(s.url))
    .slice(0, MAX_PHOTOS)
    .map((s, i) => ({
      id: s.id || `import_${i}_${s.url.slice(-24)}`,
      url: s.url,
      time: s.time,
    }));
}

function parsePhotoKey(key: string): {
  slideIndex: number;
  shotIndex: number;
  identity: string;
} | null {
  const first = key.indexOf(":");
  const second = key.indexOf(":", first + 1);
  if (first < 0 || second < 0) return null;
  const slideIndex = Number(key.slice(0, first));
  const shotIndex = Number(key.slice(first + 1, second));
  const identity = key.slice(second + 1);
  if (!Number.isFinite(slideIndex) || !Number.isFinite(shotIndex) || !identity) {
    return null;
  }
  return { slideIndex, shotIndex, identity };
}

function globalIndexFromKey(
  slides: ResolvedPosterDesign[],
  key: string,
): number | null {
  const parsed = parsePhotoKey(key);
  if (!parsed) return null;
  if (parsed.slideIndex < 0 || parsed.slideIndex >= slides.length) return null;
  let offset = 0;
  for (let i = 0; i < parsed.slideIndex; i++) {
    offset += slides[i]!.shots.length;
  }
  return offset + parsed.shotIndex;
}

function cropForKey(
  crops: Record<string, PhotoCrop>,
  key: string,
): PhotoCrop {
  const identity = identityFromPhotoCropKey(key);
  if (identity && crops[identity]) return crops[identity]!;
  return crops[key] ?? DEFAULT_PHOTO_CROP;
}

function proxiedThumb(url: string) {
  if (
    !url ||
    url.startsWith("/") ||
    url.startsWith("data:") ||
    url.startsWith("blob:")
  ) {
    return url;
  }
  return `/api/dokumentasi/image?url=${encodeURIComponent(url)}`;
}

export function MerchantActivityPosterGenerator({
  branchName,
  kodeCabang,
  shots: inputShots,
  initialMode = "harian",
  initialTanggal,
}: Props) {
  const exportRefs = useRef<(HTMLDivElement | null)[]>([]);
  const defaultDay =
    initialTanggal && /^\d{4}-\d{2}-\d{2}$/.test(initialTanggal)
      ? initialTanggal
      : todayISODate();
  const [mode, setMode] = useState<ActivityMode>(initialMode);
  const [tanggal, setTanggal] = useState(defaultDay);
  const [tanggalDari, setTanggalDari] = useState(() =>
    shiftWIBDate(defaultDay, -6),
  );
  const [tanggalSampai, setTanggalSampai] = useState(defaultDay);
  const [bulan, setBulan] = useState(() => defaultDay.slice(0, 7));
  const wibToday = todayISODate();
  const [variation, setVariation] = useState(0);
  const [slideIndex, setSlideIndex] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failedIds, setFailedIds] = useState<Set<string>>(new Set());
  const [crops, setCrops] = useState<Record<string, PhotoCrop>>({});
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const previewWrapRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(400 / POSTER_WIDTH);

  const initialLibrary = useMemo(() => libraryFromInput(inputShots), []);
  const [library, setLibrary] = useState<LibraryPhoto[]>(initialLibrary);
  const [activeIds, setActiveIds] = useState<string[]>(() =>
    initialLibrary.map((p) => p.id),
  );

  const inputSignature = useMemo(
    () => inputShots.map((s) => `${s.id ?? ""}:${s.url}`).join("\0"),
    [inputShots],
  );

  useEffect(() => {
    const next = libraryFromInput(inputShots);
    setLibrary(next);
    setActiveIds(next.map((p) => p.id));
    setFailedIds(new Set());
    setCrops({});
    setSelectedKey(null);
    setSlideIndex(0);
    setVariation(0);
    setError(null);
  }, [inputSignature]);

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

  const libraryById = useMemo(() => {
    const map = new Map<string, LibraryPhoto>();
    for (const photo of library) map.set(photo.id, photo);
    return map;
  }, [library]);

  const activePhotos = useMemo(() => {
    const shots: PosterShot[] = [];
    for (const id of activeIds) {
      if (failedIds.has(id)) continue;
      const photo = libraryById.get(id);
      if (!photo?.url) continue;
      shots.push({ id: photo.id, url: photo.url, time: photo.time });
      if (shots.length >= MAX_PHOTOS) break;
    }
    return shots;
  }, [activeIds, libraryById, failedIds]);

  const availablePhotos = useMemo(() => {
    const active = new Set(activeIds);
    return library.filter((p) => !active.has(p.id) && !failedIds.has(p.id));
  }, [library, activeIds, failedIds]);

  const content: PosterContent = useMemo(
    () => ({
      mode,
      branchName,
      kodeCabang,
      seedKey,
      dateLabel,
      shots: activePhotos,
    }),
    [mode, branchName, kodeCabang, seedKey, dateLabel, activePhotos],
  );

  const campaign = useMemo(
    () => resolveCampaign(content, variation),
    [content, variation],
  );

  const isCarousel = campaign.strategy.mode === "carousel";
  const slides = campaign.slides;
  const safeSlideIndex = Math.min(slideIndex, Math.max(0, slides.length - 1));
  const activeSlide = slides[safeSlideIndex]!;

  useEffect(() => {
    if (slideIndex !== safeSlideIndex) setSlideIndex(safeSlideIndex);
  }, [slideIndex, safeSlideIndex]);

  useEffect(() => {
    const el = previewWrapRef.current;
    if (!el) return;
    const update = () => {
      const width = el.clientWidth;
      if (width > 0) setScale(Math.min(1, width / POSTER_WIDTH));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [activePhotos.length, safeSlideIndex]);

  const previewEditor: PhotoEditorApi = useMemo(() => {
    return {
      interactive: true,
      crops,
      selectedKey,
      onSelect: setSelectedKey,
      onCropChange: (key: string, crop: PhotoCrop) => {
        const identity = identityFromPhotoCropKey(key);
        const clamped = clampPhotoCrop(crop);
        setCrops((prev) => {
          const next = { ...prev, [key]: clamped };
          if (identity) next[identity] = clamped;
          return next;
        });
      },
      getCrop: (key: string) => cropForKey(crops, key),
    };
  }, [crops, selectedKey]);

  const exportEditor: PhotoEditorApi = useMemo(() => {
    return {
      interactive: false,
      crops,
      selectedKey: null,
      onSelect: () => {},
      onCropChange: () => {},
      getCrop: (key: string) => cropForKey(crops, key),
    };
  }, [crops]);

  const selectedCrop = selectedKey
    ? cropForKey(crops, selectedKey)
    : DEFAULT_PHOTO_CROP;

  function updateSelectedCrop(next: PhotoCrop) {
    if (!selectedKey) return;
    const identity = identityFromPhotoCropKey(selectedKey);
    const clamped = clampPhotoCrop(next);
    setCrops((prev) => {
      const updated = { ...prev, [selectedKey]: clamped };
      if (identity) updated[identity] = clamped;
      return updated;
    });
  }

  function resetSelectedCrop() {
    if (!selectedKey) return;
    const identity = identityFromPhotoCropKey(selectedKey);
    setCrops((prev) => {
      const next = { ...prev };
      delete next[selectedKey];
      if (identity) delete next[identity];
      return next;
    });
  }

  function removeFromPosterById(id: string) {
    if (activePhotos.length <= 1) {
      setError("Minimal 1 foto diperlukan untuk membuat poster.");
      return;
    }
    setActiveIds((prev) => prev.filter((x) => x !== id));
    setSelectedKey(null);
    setError(null);
    setSlideIndex(0);
  }

  function removeFromPosterAtActiveIndex(index: number) {
    const shot = activePhotos[index];
    if (!shot?.id) return;
    removeFromPosterById(shot.id);
  }

  function handleRemoveSelected() {
    if (!selectedKey) return;
    const identity = identityFromPhotoCropKey(selectedKey);
    if (identity && libraryById.has(identity)) {
      removeFromPosterById(identity);
      return;
    }
    const idx = globalIndexFromKey(slides, selectedKey);
    if (idx == null) {
      setError("Foto tidak ditemukan.");
      return;
    }
    removeFromPosterAtActiveIndex(idx);
  }

  function addToPoster(id: string) {
    if (activePhotos.length >= MAX_PHOTOS) {
      setError("Maksimal 50 foto untuk setiap aktivitas.");
      return;
    }
    if (!libraryById.has(id)) return;
    setActiveIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setError(null);
    setSlideIndex(0);
  }

  function onPhotoFail(url: string) {
    const match = library.find((p) => p.url === url);
    if (!match) return;
    setFailedIds((prev) => {
      if (prev.has(match.id)) return prev;
      const next = new Set(prev);
      next.add(match.id);
      return next;
    });
  }

  async function exportNode(
    node: HTMLDivElement,
    filename: string,
    bg: string,
  ) {
    const prep = await preparePosterForExport(node);
    try {
      const dataUrl = await capturePosterPng(node, {
        width: POSTER_WIDTH,
        height: POSTER_HEIGHT,
        backgroundColor: bg,
      });
      triggerPngDownload(dataUrl, filename);
    } finally {
      prep.restored();
    }
  }

  async function handleDownloadCurrent() {
    const node = exportRefs.current[safeSlideIndex];
    if (!node || downloading) return;
    setDownloading(true);
    setError(null);
    try {
      await exportNode(
        node,
        `merchant-activity-${mode}-${kodeCabang}-${seedKey}-s${safeSlideIndex + 1}.png`,
        activeSlide.palette.bg,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal mengunduh poster. Silakan coba kembali.");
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
        const node = exportRefs.current[i];
        const slide = slides[i]!;
        if (!node) continue;
        setSlideIndex(i);
        await new Promise((r) => setTimeout(r, 40));
        await exportNode(
          node,
          `merchant-activity-${mode}-${kodeCabang}-${seedKey}-s${i + 1}-of-${slides.length}.png`,
          slide.palette.bg,
        );
        await new Promise((r) => setTimeout(r, 160));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal mengunduh carousel. Silakan coba kembali.");
    } finally {
      setDownloading(false);
    }
  }

  const atMaxActive = activePhotos.length >= MAX_PHOTOS;

  if (library.length === 0) {
    return (
      <div className="mx-auto w-full max-w-[520px] rounded-2xl bg-white p-5 ring-1 ring-[#e4e9ef]">
        <p className="font-display text-lg font-semibold text-[#003d79]">
          No Photos
        </p>
        <p className="mt-2 text-sm text-[#5f6f7f]">
          Belum ada foto dari daily report untuk cabang ini. Isi daily report
          dulu, lalu buka dokumentasi lagi.
        </p>
      </div>
    );
  }

  if (activePhotos.length === 0) {
    return (
      <div className="mx-auto w-full max-w-[520px] rounded-2xl bg-white p-5 ring-1 ring-[#e4e9ef]">
        <p className="font-display text-lg font-semibold text-[#003d79]">
          No Photos on Poster
        </p>
        <p className="mt-2 text-sm text-[#5f6f7f]">
          Tambahkan kembali foto dari Photo Library di bawah.
        </p>
        <div className="mt-4">
          <p className="text-[11px] font-semibold tracking-wide text-[#5f6f7f] uppercase">
            Photo Library
          </p>
          <p className="mt-1 text-xs text-[#7a8a99]">
            Foto yang dihapus dari poster tetap tersimpan di sini dan dapat
            ditambahkan kembali.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {availablePhotos.map((photo) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => addToPoster(photo.id)}
                className="relative h-[72px] w-[72px] overflow-hidden rounded-xl ring-1 ring-[#d9e2f3]"
                title="Add to Poster"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={proxiedThumb(photo.url)}
                  alt=""
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[520px]">
      <div className="mb-4 space-y-3">
        <div>
          <p className="font-display text-xl font-semibold text-[#003d79]">
            Merchant Activity
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold text-[#5f6f7f]">Activity Period</p>
          <p className="mt-1 text-xs text-[#7a8a99]">
            Pilih periode aktivitas yang ingin ditampilkan pada poster.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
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
                  setSelectedKey(null);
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
        </div>

        {mode === "harian" && (
          <label className="block text-xs font-semibold text-[#5f6f7f]">
            Date
            <input
              type="date"
              value={tanggal}
              max={wibToday}
              onChange={(e) => {
                setTanggal(e.target.value);
                setVariation(0);
                setSelectedKey(null);
              }}
              className="mt-1 w-full rounded-xl border border-[#d9e2f3] bg-white px-3 py-2 text-sm"
            />
          </label>
        )}

        {mode === "periode" && (
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-xs font-semibold text-[#5f6f7f]">
              Start
              <input
                type="date"
                value={tanggalDari}
                max={wibToday}
                onChange={(e) => {
                  setTanggalDari(e.target.value);
                  setVariation(0);
                  setSelectedKey(null);
                }}
                className="mt-1 w-full rounded-xl border border-[#d9e2f3] bg-white px-3 py-2 text-sm"
              />
            </label>
            <label className="block text-xs font-semibold text-[#5f6f7f]">
              End
              <input
                type="date"
                value={tanggalSampai}
                max={wibToday}
                onChange={(e) => {
                  setTanggalSampai(e.target.value);
                  setVariation(0);
                  setSelectedKey(null);
                }}
                className="mt-1 w-full rounded-xl border border-[#d9e2f3] bg-white px-3 py-2 text-sm"
              />
            </label>
          </div>
        )}

        {mode === "bulanan" && (
          <label className="block text-xs font-semibold text-[#5f6f7f]">
            Month
            <input
              type="month"
              value={bulan}
              onChange={(e) => {
                setBulan(e.target.value);
                setVariation(0);
                setSelectedKey(null);
              }}
              className="mt-1 w-full rounded-xl border border-[#d9e2f3] bg-white px-3 py-2 text-sm"
            />
          </label>
        )}

        <div className="space-y-3 rounded-2xl bg-white px-3 py-3 ring-1 ring-[#e4e9ef]">
          <div>
            <p className="text-sm font-semibold text-[#003d79]">
              Photos in Poster · {activePhotos.length}
            </p>
            <p className="mt-1 text-xs text-[#7a8a99]">
              Desain akan menyesuaikan secara otomatis dengan jumlah foto aktif.
            </p>
            {isCarousel && (
              <p className="mt-1 text-xs text-[#5f6f7f]">
                Aktivitas ini dibuat sebagai carousel Instagram ({slides.length}{" "}
                slide).
              </p>
            )}
            <div className="touch-scroll-x mt-2 flex gap-2 pb-2">
              {activePhotos.map((shot, i) => (
                <div
                  key={shot.id || `${shot.url}-${i}`}
                  className="relative h-[72px] w-[72px] shrink-0 overflow-hidden rounded-xl bg-[#e8eef5] ring-1 ring-[#d9e2f3]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={proxiedThumb(shot.url)}
                    alt=""
                    className="h-full w-full object-cover"
                    draggable={false}
                  />
                  <button
                    type="button"
                    aria-label="Remove from Poster"
                    onClick={() =>
                      shot.id
                        ? removeFromPosterById(shot.id)
                        : removeFromPosterAtActiveIndex(i)
                    }
                    className="absolute top-1 right-1 flex h-8 w-8 items-center justify-center rounded-full bg-black/65 text-sm font-bold text-white"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>

          {availablePhotos.length > 0 && (
            <div>
              <p className="text-sm font-semibold text-[#003d79]">
                Photo Library
              </p>
              <p className="mt-1 text-xs text-[#7a8a99]">
                Foto yang dihapus dari poster tetap tersimpan di sini dan dapat
                ditambahkan kembali.
              </p>
              <div className="touch-scroll-x mt-2 flex gap-2 pb-2">
                {availablePhotos.map((photo) => (
                  <button
                    key={photo.id}
                    type="button"
                    disabled={atMaxActive}
                    onClick={() => addToPoster(photo.id)}
                    className="relative h-[72px] w-[72px] shrink-0 overflow-hidden rounded-xl ring-1 ring-[#d9e2f3] disabled:opacity-40"
                    title="Add to Poster"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={proxiedThumb(photo.url)}
                      alt=""
                      className="h-full w-full object-cover"
                      draggable={false}
                    />
                    <span className="absolute inset-x-0 bottom-0 bg-black/55 py-1 text-center text-[10px] font-semibold text-white">
                      Add
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {atMaxActive && (
            <p className="text-xs text-[#b42318]">
              Maksimal 50 foto untuk setiap aktivitas.
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setVariation((v) =>
                nextVariationIndex(v, activePhotos.length, mode),
              );
              setSlideIndex(0);
              setSelectedKey(null);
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
              ? "Poster sedang disiapkan…"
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
              disabled={safeSlideIndex <= 0}
              onClick={() => {
                setSlideIndex((i) => Math.max(0, i - 1));
                setSelectedKey(null);
              }}
              className="min-h-11 rounded-full bg-white px-4 py-2 text-sm font-semibold ring-1 ring-[#d9e2f3] disabled:opacity-40"
            >
              Prev
            </button>
            <p className="text-xs font-semibold text-[#5f6f7f]">
              Slide {safeSlideIndex + 1} / {slides.length}
            </p>
            <button
              type="button"
              disabled={safeSlideIndex >= slides.length - 1}
              onClick={() => {
                setSlideIndex((i) => Math.min(slides.length - 1, i + 1));
                setSelectedKey(null);
              }}
              className="min-h-11 rounded-full bg-white px-4 py-2 text-sm font-semibold ring-1 ring-[#d9e2f3] disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {error && (
        <p className="mb-3 rounded-xl bg-[#fff1f1] px-3 py-2 text-xs text-[#b42318]">
          {error}
        </p>
      )}

      <div className="relative">
        <div className="mb-2">
          <p className="text-sm font-semibold text-[#003d79]">Poster Preview</p>
        </div>
        <div ref={previewWrapRef} className="mx-auto w-full max-w-[400px]">
          <div
            className="mx-auto overflow-hidden rounded-[18px] shadow-[0_28px_70px_rgba(0,61,121,0.28)] ring-1 ring-[#d9e2f3]"
            style={{
              width: POSTER_WIDTH * scale,
              height: POSTER_HEIGHT * scale,
              maxWidth: "100%",
            }}
          >
            <div
              style={{
                width: POSTER_WIDTH,
                height: POSTER_HEIGHT,
                transform: `scale(${scale})`,
                transformOrigin: "top left",
              }}
            >
              <PosterCampaignCanvas
                design={activeSlide}
                content={content}
                onPhotoFail={onPhotoFail}
                photoEditor={previewEditor}
              />
            </div>
          </div>
        </div>

        {selectedKey ? (
          <div className="sticky bottom-0 z-20 mt-3 rounded-2xl border border-[#d9e2f3] bg-white/95 p-3 shadow-sm backdrop-blur-sm pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold tracking-[0.14em] text-[#4eb0e5] uppercase">
                Adjust Photo
              </p>
              <button
                type="button"
                onClick={() => setSelectedKey(null)}
                className="min-h-11 min-w-11 rounded-full px-3 text-sm font-semibold text-[#5f6f7f]"
              >
                Done
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Zoom out"
                onClick={() =>
                  updateSelectedCrop({
                    ...selectedCrop,
                    scale: selectedCrop.scale - 0.1,
                  })
                }
                className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-lg font-bold text-[#003d79] ring-1 ring-[#d9e2f3]"
              >
                −
              </button>
              <input
                type="range"
                min={100}
                max={250}
                step={5}
                value={Math.round(selectedCrop.scale * 100)}
                onChange={(e) =>
                  updateSelectedCrop({
                    ...selectedCrop,
                    scale: Number(e.target.value) / 100,
                  })
                }
                className="h-3 flex-1 cursor-pointer accent-[#003d79]"
              />
              <button
                type="button"
                aria-label="Zoom in"
                onClick={() =>
                  updateSelectedCrop({
                    ...selectedCrop,
                    scale: selectedCrop.scale + 0.1,
                  })
                }
                className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-lg font-bold text-[#003d79] ring-1 ring-[#d9e2f3]"
              >
                +
              </button>
              <span className="w-12 text-right text-xs font-semibold tabular-nums text-[#5f6f7f]">
                {Math.round(selectedCrop.scale * 100)}%
              </span>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={resetSelectedCrop}
                className="min-h-11 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-[#003d79] ring-1 ring-[#d9e2f3]"
              >
                Reset Crop
              </button>
              <button
                type="button"
                onClick={handleRemoveSelected}
                className="min-h-11 rounded-full bg-[#fff1f1] px-4 py-2.5 text-sm font-semibold text-[#b42318] ring-1 ring-[#f3c0c0]"
              >
                Remove from Poster
              </button>
            </div>
            <p className="mt-2 text-[11px] leading-snug text-[#7a8a99]">
              Geser foto di dalam bingkai untuk menyesuaikan posisi. Foto yang
              dihapus dari poster tetap ada di Photo Library.
            </p>
          </div>
        ) : (
          <p className="mt-2 text-center text-[11px] text-[#7a8a99]">
            Ketuk foto untuk menyesuaikan crop atau menghapusnya dari poster.
          </p>
        )}

        <div
          aria-hidden
          className="pointer-events-none absolute left-[-99999px] top-0"
          style={{ width: POSTER_WIDTH }}
        >
          {slides.map((slide, i) => (
            <div
              key={`export-${i}-${slide.familyId}-${slide.slideIndex}-${activePhotos.length}`}
              ref={(el) => {
                exportRefs.current[i] = el;
              }}
            >
              <PosterCampaignCanvas
                design={slide}
                content={content}
                onPhotoFail={onPhotoFail}
                photoEditor={exportEditor}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
