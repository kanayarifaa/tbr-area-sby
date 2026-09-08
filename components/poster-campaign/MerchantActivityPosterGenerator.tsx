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
  resolvePosterDesign,
} from "@/lib/poster-campaign/select";
import type {
  ActivityMode,
  PosterContent,
  PosterShot,
} from "@/lib/poster-campaign/types";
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

function lastDayOfMonth(ym: string) {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(y!, m!, 0);
  const day = String(d.getDate()).padStart(2, "0");
  return `${ym}-${day}`;
}

export function MerchantActivityPosterGenerator({
  branchName,
  kodeCabang,
  shots,
  initialMode = "harian",
}: Props) {
  const captureRef = useRef<HTMLDivElement>(null);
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
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  const content: PosterContent = useMemo(
    () => ({
      mode,
      branchName,
      kodeCabang,
      seedKey,
      dateLabel,
      shots,
    }),
    [mode, branchName, kodeCabang, seedKey, dateLabel, shots],
  );

  const design = useMemo(
    () => resolvePosterDesign(content, variation),
    [content, variation],
  );

  async function handleDownload() {
    const node = captureRef.current;
    if (!node || downloading) return;
    setDownloading(true);
    setError(null);
    try {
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
      await new Promise((r) => setTimeout(r, 120));
      const dataUrl = await toPng(node, {
        cacheBust: true,
        pixelRatio: 1,
        width: POSTER_WIDTH,
        height: POSTER_HEIGHT,
        canvasWidth: POSTER_WIDTH,
        canvasHeight: POSTER_HEIGHT,
        backgroundColor: design.palette.bg,
      });
      const a = document.createElement("a");
      a.download = `merchant-activity-${mode}-${kodeCabang}-${seedKey}-v${variation + 1}.png`;
      a.href = dataUrl;
      a.click();
    } catch {
      setError("Gagal mengunduh poster.");
    } finally {
      setDownloading(false);
    }
  }

  const scale = 400 / POSTER_WIDTH;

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
              className="mt-1 w-full rounded-xl border border-[#d9e2f3] bg-white px-3 py-2 text-sm text-[#1c2b3a]"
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

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setVariation((v) => nextVariationIndex(v))}
            className="rounded-full bg-white px-4 py-2.5 text-xs font-semibold text-[#003d79] ring-1 ring-[#d9e2f3]"
          >
            Try Another Design
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            className="rounded-full bg-[#003d79] px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-60"
          >
            {downloading ? "Menyiapkan…" : "Download Poster"}
          </button>
        </div>

        <p className="text-[11px] text-[#7a8a99]">
          {design.familyId} · palette {design.palette.id} · v{variation + 1}/15 ·{" "}
          {shots.length} foto
        </p>
      </div>

      {error && (
        <p className="mb-3 rounded-xl bg-[#fff1f1] px-3 py-2 text-xs text-[#b42318]">
          {error}
        </p>
      )}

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
          <div ref={captureRef}>
            <PosterCampaignCanvas design={design} content={content} />
          </div>
        </div>
      </div>

      {/* seedKey unused helper keep for bulanan end */}
      <span className="hidden">{lastDayOfMonth(bulan)}</span>
    </div>
  );
}

export function PosterPreviewCard({
  content,
  variation,
  scale = 0.22,
}: {
  content: PosterContent;
  variation: number;
  scale?: number;
}) {
  const design = useMemo(
    () => resolvePosterDesign(content, variation),
    [content, variation],
  );
  return (
    <div
      className="overflow-hidden rounded-xl shadow-[0_12px_30px_rgba(0,40,80,0.18)] ring-1 ring-black/5"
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
        <PosterCampaignCanvas design={design} content={content} />
      </div>
    </div>
  );
}
