"use client";

import type { ReactElement, ReactNode } from "react";
import type {
  PosterContent,
  PosterShot,
  ResolvedPosterDesign,
} from "@/lib/poster-campaign/types";
import { branchNameLines } from "@/lib/poster-campaign/select";
import { DoodleLayer, PaperTape } from "@/components/poster-campaign/PosterMotifs";

const W = 1080;
const H = 1350;

const FALLBACK =
  "https://images.unsplash.com/photo-1556740749-887f6717d7e4?auto=format&fit=crop&w=900&h=1100&q=80";

function proxied(url: string) {
  if (!url || url.startsWith("/") || url.startsWith("data:")) return url || FALLBACK;
  return `/api/dokumentasi/image?url=${encodeURIComponent(url)}`;
}

function shotsOf(content: PosterContent, n = 6): PosterShot[] {
  const list = content.shots.filter((s) => s.url);
  if (list.length >= n) return list.slice(0, n);
  const out = [...list];
  while (out.length < Math.max(n, 1)) {
    out.push({ url: FALLBACK, time: undefined });
  }
  return out.slice(0, n);
}

function nameSize(name: string, big = false) {
  const len = name.length;
  const base = big ? 92 : 72;
  if (len > 28) return base * 0.62;
  if (len > 20) return base * 0.76;
  if (len > 14) return base * 0.88;
  return base;
}

type FrameProps = {
  shot: PosterShot;
  className?: string;
  rotate?: number;
  treat?: "polaroid" | "round" | "torn" | "organic" | "bleed" | "soft";
  showTime?: boolean;
};

function PhotoFrame({
  shot,
  className,
  rotate = 0,
  treat = "soft",
  showTime,
}: FrameProps) {
  const clip =
    treat === "round"
      ? "rounded-full"
      : treat === "organic"
        ? "rounded-[42%_58%_48%_52%]"
        : treat === "torn"
          ? "rounded-[18px_42px_16px_38px]"
          : treat === "polaroid"
            ? "rounded-[6px]"
            : treat === "bleed"
              ? "rounded-none"
              : "rounded-[22px]";

  return (
    <div
      className={`relative overflow-hidden bg-white shadow-[0_14px_30px_rgba(0,20,50,0.28)] ${clip} ${className || ""}`}
      style={{ transform: `rotate(${rotate}deg)` }}
    >
      {treat === "polaroid" && (
        <div className="absolute inset-0 bg-white p-2 pb-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={proxied(shot.url)}
            alt=""
            className="h-[calc(100%-0.5rem)] w-full object-cover"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = proxied(FALLBACK);
            }}
          />
        </div>
      )}
      {treat !== "polaroid" && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={proxied(shot.url)}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = proxied(FALLBACK);
          }}
        />
      )}
      {showTime && shot.time ? (
        <span className="absolute top-3 left-3 z-10 rounded-md bg-[#FFB81C] px-2 py-1 font-hand text-[18px] font-bold text-[#003D79]">
          {shot.time}
        </span>
      ) : null}
    </div>
  );
}

function Shell({
  design,
  children,
}: {
  design: ResolvedPosterDesign;
  children: ReactNode;
}) {
  const p = design.palette;
  return (
    <div
      className="relative overflow-hidden"
      style={{
        width: W,
        height: H,
        background: `linear-gradient(160deg, ${p.bg} 0%, ${p.bgAlt} 100%)`,
        color: p.ink,
        fontFamily: "var(--font-jakarta), ui-sans-serif, system-ui, sans-serif",
      }}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 -top-16 h-[420px] w-[420px] rounded-[46%_54%_48%_52%]"
        style={{ background: p.accent, opacity: 0.28 }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-28 -left-20 h-[460px] w-[460px] rounded-[54%_46%_50%_50%]"
        style={{ background: p.accent2, opacity: 0.22 }}
      />
      <DoodleLayer palette={p} set={design.doodleSet} />
      <div className="relative z-10 h-full w-full">{children}</div>
    </div>
  );
}

type LP = { design: ResolvedPosterDesign; content: PosterContent };

function HeaderBlock({
  design,
  content,
  compact,
}: {
  design: ResolvedPosterDesign;
  content: PosterContent;
  compact?: boolean;
}) {
  return (
    <div className={compact ? "px-12 pt-10" : "px-12 pt-12"}>
      <span
        className="inline-block rounded-full px-5 py-2 text-[18px] font-extrabold tracking-[0.18em]"
        style={{ background: design.palette.accent, color: design.palette.bgAlt }}
      >
        {design.modeLabel}
      </span>
      <p
        className="mt-4 font-display font-semibold leading-[0.95] tracking-[-0.03em]"
        style={{ fontSize: compact ? 54 : 64 }}
      >
        {design.title}
      </p>
      <p className="mt-3 font-hand text-[34px]" style={{ color: design.palette.accent }}>
        {content.dateLabel}
      </p>
      <p
        className="mt-2 font-display font-semibold leading-[1.02]"
        style={{ fontSize: nameSize(content.branchName) }}
      >
        {content.branchName}
      </p>
      <p className="mt-2 text-[22px] font-semibold opacity-80">{design.areaLabel}</p>
    </div>
  );
}

function ScrapbookDiary({ design, content }: LP) {
  const photos = shotsOf(content, 6);
  const r = design.rotateSet;
  return (
    <Shell design={design}>
      <HeaderBlock design={design} content={content} />
      <div className="absolute inset-x-8 top-[430px] grid grid-cols-3 gap-4">
        {photos.slice(0, 6).map((s, i) => (
          <div key={`${s.url}-${i}`} className="relative">
            <PaperTape
              color={design.palette.tape}
              className={`left-1/2 top-[-8px] z-20 -translate-x-1/2 ${i % 2 ? "rotate-6" : "-rotate-6"}`}
            />
            <PhotoFrame
              shot={s}
              treat="polaroid"
              rotate={r[i] || 0}
              showTime={Boolean(s.time)}
              className="aspect-[3/4] w-full"
            />
          </div>
        ))}
      </div>
      <p className="absolute bottom-16 left-12 font-hand text-[36px]" style={{ color: design.palette.accent }}>
        today&apos;s merchant vibes ♡
      </p>
    </Shell>
  );
}

function BoldCutout({ design, content }: LP) {
  const [a, b] = shotsOf(content, 2);
  return (
    <Shell design={design}>
      <div className="absolute inset-x-0 top-16 px-12 text-center">
        <p className="font-hand text-[40px]" style={{ color: design.palette.accent }}>
          {design.modeLabel}
        </p>
        <p className="mt-2 font-display text-[70px] leading-none font-semibold">{design.title}</p>
      </div>
      <PhotoFrame
        shot={a!}
        treat="organic"
        className="absolute top-[260px] left-1/2 h-[620px] w-[520px] -translate-x-1/2"
      />
      <PhotoFrame
        shot={b!}
        treat="round"
        rotate={-6}
        className="absolute right-16 bottom-44 h-[240px] w-[240px]"
      />
      <div className="absolute inset-x-12 bottom-16 text-center">
        <p className="font-display text-[56px] leading-none font-semibold">{content.branchName}</p>
        <p className="mt-3 text-[24px] opacity-85">
          {content.dateLabel} · {design.areaLabel}
        </p>
      </div>
    </Shell>
  );
}

function ColorfulFb({ design, content }: LP) {
  const photos = shotsOf(content, 3);
  return (
    <Shell design={design}>
      <div
        className="absolute top-24 left-10 right-10 rounded-[40px] p-8"
        style={{ background: design.palette.cream, color: design.palette.ink === "#FFFFFF" ? "#003D79" : design.palette.ink }}
      >
        <p className="font-hand text-[36px]" style={{ color: design.palette.accent2 }}>
          {design.modeLabel} · Merchant Activity
        </p>
        <p className="mt-2 font-display text-[58px] leading-[1.02] font-semibold">{content.branchName}</p>
        <p className="mt-2 text-[24px]">{content.dateLabel}</p>
      </div>
      <PhotoFrame shot={photos[0]!} treat="soft" rotate={-3} className="absolute top-[420px] left-10 h-[420px] w-[340px]" />
      <PhotoFrame shot={photos[1]!} treat="round" className="absolute top-[390px] right-12 h-[300px] w-[300px]" />
      <PhotoFrame shot={photos[2]!} treat="torn" rotate={4} className="absolute bottom-28 left-[340px] h-[280px] w-[360px]" />
      <p className="absolute right-12 bottom-14 font-hand text-[32px]">{design.areaLabel}</p>
    </Shell>
  );
}

function MagazineCollage({ design, content }: LP) {
  const photos = shotsOf(content, 4);
  return (
    <Shell design={design}>
      <PhotoFrame shot={photos[0]!} treat="bleed" className="absolute top-0 left-0 h-[55%] w-[58%]" />
      <PhotoFrame shot={photos[1]!} treat="soft" rotate={3} className="absolute top-8 right-8 h-[320px] w-[280px]" />
      <div className="absolute bottom-0 left-0 right-0 h-[48%] px-12 pt-10" style={{ background: design.palette.bg }}>
        <p className="font-display text-[62px] leading-none font-semibold">{design.title}</p>
        <p className="mt-4 font-display text-[52px] leading-[1.05] font-semibold" style={{ color: design.palette.accent }}>
          {content.branchName}
        </p>
        <p className="mt-4 text-[26px]">{content.dateLabel} · {design.areaLabel}</p>
        <div className="mt-6 flex gap-4">
          <PhotoFrame shot={photos[2]!} treat="soft" className="h-[180px] w-[180px]" />
          <PhotoFrame shot={photos[3]!} treat="round" className="h-[180px] w-[180px]" />
        </div>
      </div>
    </Shell>
  );
}

function PhotoWall({ design, content }: LP) {
  const photos = shotsOf(content, 6);
  const r = design.rotateSet;
  return (
    <Shell design={design}>
      <HeaderBlock design={design} content={content} compact />
      <div className="absolute inset-x-8 top-[400px] columns-2 gap-4 space-y-4">
        {photos.map((s, i) => (
          <PhotoFrame
            key={`${s.url}-${i}`}
            shot={s}
            treat={i % 3 === 0 ? "torn" : i % 2 ? "soft" : "polaroid"}
            rotate={r[i] || 0}
            showTime={Boolean(s.time)}
            className={i % 2 ? "aspect-square w-full break-inside-avoid" : "aspect-[4/5] w-full break-inside-avoid"}
          />
        ))}
      </div>
    </Shell>
  );
}

function TornPaper({ design, content }: LP) {
  const photos = shotsOf(content, 4);
  return (
    <Shell design={design}>
      <div
        className="absolute top-16 left-10 right-10 rounded-[28px_60px_24px_52px] p-8 shadow-xl"
        style={{ background: design.palette.cream, color: "#003D79" }}
      >
        <p className="font-hand text-[38px]" style={{ color: design.palette.accent2 }}>Merchant Activity</p>
        <p className="mt-1 font-display text-[56px] leading-none font-semibold">{content.branchName}</p>
        <p className="mt-3 text-[24px]">{content.dateLabel}</p>
      </div>
      <PhotoFrame shot={photos[0]!} treat="torn" rotate={-2} className="absolute top-[360px] left-8 h-[360px] w-[460px]" />
      <PhotoFrame shot={photos[1]!} treat="torn" rotate={3} className="absolute top-[340px] right-8 h-[300px] w-[300px]" />
      <PhotoFrame shot={photos[2]!} treat="torn" rotate={-4} className="absolute bottom-36 left-16 h-[240px] w-[280px]" />
      <PhotoFrame shot={photos[3]!} treat="torn" rotate={2} className="absolute right-12 bottom-28 h-[260px] w-[340px]" />
      <p className="absolute bottom-12 left-12 font-hand text-[30px]">{design.areaLabel}</p>
    </Shell>
  );
}

function BigType({ design, content }: LP) {
  const [a, b] = shotsOf(content, 2);
  const lines = branchNameLines(content.branchName, 12);
  return (
    <Shell design={design}>
      <PhotoFrame shot={a!} treat="soft" className="absolute top-20 right-10 h-[380px] w-[300px] rotate-3" />
      <div className="absolute top-24 left-10 max-w-[620px]">
        <p className="font-hand text-[40px]" style={{ color: design.palette.accent }}>{design.modeLabel}</p>
        <p className="mt-2 text-[28px] font-semibold opacity-85">{design.title}</p>
        {lines.map((l) => (
          <p key={l} className="font-display leading-[0.92] font-semibold tracking-[-0.04em]" style={{ fontSize: nameSize(content.branchName, true) }}>
            {l}
          </p>
        ))}
      </div>
      <PhotoFrame shot={b!} treat="organic" className="absolute bottom-36 left-12 h-[420px] w-[420px]" />
      <p className="absolute right-12 bottom-20 max-w-[360px] text-right text-[28px] font-semibold">
        {content.dateLabel}
        <br />
        <span className="font-hand text-[34px]" style={{ color: design.palette.accent }}>{design.areaLabel}</span>
      </p>
    </Shell>
  );
}

function PlayfulGeometric({ design, content }: LP) {
  const photos = shotsOf(content, 3);
  return (
    <Shell design={design}>
      <div className="absolute top-20 left-10 h-40 w-40 rotate-12 rounded-[28px]" style={{ background: design.palette.accent }} />
      <div className="absolute top-40 right-16 h-28 w-28 rounded-full" style={{ background: design.palette.accent2 }} />
      <HeaderBlock design={design} content={content} compact />
      <PhotoFrame shot={photos[0]!} treat="soft" rotate={-3} className="absolute top-[440px] left-10 h-[360px] w-[300px]" />
      <PhotoFrame shot={photos[1]!} treat="round" className="absolute top-[420px] right-[80px] h-[280px] w-[280px]" />
      <PhotoFrame shot={photos[2]!} treat="soft" rotate={4} className="absolute bottom-24 left-[280px] h-[260px] w-[420px]" />
    </Shell>
  );
}

function PhotoStrip({ design, content }: LP) {
  const photos = shotsOf(content, 5);
  return (
    <Shell design={design}>
      <div className="absolute top-16 left-10 right-10">
        <p className="font-display text-[60px] leading-none font-semibold">{design.title}</p>
        <p className="mt-3 font-hand text-[36px]" style={{ color: design.palette.accent }}>{content.dateLabel}</p>
        <p className="mt-2 font-display text-[48px] font-semibold">{content.branchName}</p>
      </div>
      <div className="absolute inset-x-10 top-[360px] flex gap-3 overflow-hidden rounded-[28px] bg-white/20 p-3">
        {photos.map((s, i) => (
          <PhotoFrame key={`${s.url}-${i}`} shot={s} treat="soft" className="h-[520px] w-[190px] shrink-0" />
        ))}
      </div>
      <p className="absolute bottom-14 left-12 font-hand text-[32px]">{design.areaLabel}</p>
    </Shell>
  );
}

function OrganicCollage({ design, content }: LP) {
  const photos = shotsOf(content, 5);
  const r = design.rotateSet;
  return (
    <Shell design={design}>
      <HeaderBlock design={design} content={content} compact />
      <PhotoFrame shot={photos[0]!} treat="organic" rotate={r[0]} className="absolute top-[390px] left-8 h-[340px] w-[340px]" />
      <PhotoFrame shot={photos[1]!} treat="organic" rotate={r[1]} className="absolute top-[370px] right-10 h-[300px] w-[300px]" />
      <PhotoFrame shot={photos[2]!} treat="organic" rotate={r[2]} className="absolute top-[700px] left-[200px] h-[280px] w-[280px]" />
      <PhotoFrame shot={photos[3]!} treat="round" className="absolute right-16 bottom-28 h-[220px] w-[220px]" />
      <PhotoFrame shot={photos[4]!} treat="organic" rotate={r[4]} className="absolute bottom-24 left-10 h-[200px] w-[240px]" />
    </Shell>
  );
}

function SocialCampaign({ design, content }: LP) {
  const [a, b, c] = shotsOf(content, 3);
  return (
    <Shell design={design}>
      <div className="absolute top-20 left-12 max-w-[700px]">
        <p className="font-display text-[78px] leading-[0.92] font-semibold tracking-[-0.04em]">
          Merchant
          <br />
          Activity
        </p>
        <p className="mt-4 font-hand text-[40px]" style={{ color: design.palette.accent }}>
          {content.branchName}
        </p>
        <p className="mt-2 text-[26px] font-semibold">{content.dateLabel}</p>
      </div>
      <PhotoFrame shot={a!} treat="soft" className="absolute top-[380px] right-8 h-[520px] w-[420px]" />
      <PhotoFrame shot={b!} treat="round" rotate={-5} className="absolute bottom-40 left-10 h-[260px] w-[260px]" />
      <PhotoFrame shot={c!} treat="torn" rotate={4} className="absolute bottom-28 left-[300px] h-[200px] w-[240px]" />
      <p className="absolute bottom-12 right-12 font-hand text-[30px]">{design.areaLabel}</p>
    </Shell>
  );
}

function DoodleDiary({ design, content }: LP) {
  const photos = shotsOf(content, 5);
  return (
    <Shell design={design}>
      <HeaderBlock design={design} content={content} compact />
      <p className="absolute top-[360px] left-14 font-hand text-[34px] -rotate-2" style={{ color: design.palette.accent }}>
        field notes →
      </p>
      <div className="absolute inset-x-10 top-[420px] grid grid-cols-2 gap-5">
        {photos.slice(0, 4).map((s, i) => (
          <div key={`${s.url}-${i}`} className="relative">
            <PhotoFrame shot={s} treat="polaroid" rotate={design.rotateSet[i] || 0} showTime={Boolean(s.time)} className="aspect-[4/5] w-full" />
            <p className="mt-2 font-hand text-[26px]" style={{ color: design.palette.accent }}>
              {s.time ? `at ${s.time}` : "merchant stop"}
            </p>
          </div>
        ))}
      </div>
      <PhotoFrame shot={photos[4]!} treat="round" className="absolute right-10 bottom-16 h-[180px] w-[180px]" />
    </Shell>
  );
}

function FullBleedHero({ design, content }: LP) {
  const [hero, a, b] = shotsOf(content, 3);
  return (
    <Shell design={design}>
      <PhotoFrame shot={hero!} treat="bleed" className="absolute inset-0 h-full w-full rounded-none" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#001428]/90 via-[#001428]/25 to-transparent" />
      <div className="absolute inset-x-12 bottom-16 text-white">
        <p className="font-hand text-[36px]" style={{ color: design.palette.accent }}>{design.modeLabel}</p>
        <p className="mt-2 font-display text-[64px] leading-none font-semibold">{design.title}</p>
        <p className="mt-4 font-display text-[48px] font-semibold">{content.branchName}</p>
        <p className="mt-3 text-[24px] opacity-90">{content.dateLabel} · {design.areaLabel}</p>
        <div className="mt-6 flex gap-4">
          <PhotoFrame shot={a!} treat="soft" className="h-[140px] w-[140px]" />
          <PhotoFrame shot={b!} treat="soft" className="h-[140px] w-[140px]" />
        </div>
      </div>
    </Shell>
  );
}

function ModularFeed({ design, content }: LP) {
  const photos = shotsOf(content, 5);
  return (
    <Shell design={design}>
      <div className="absolute inset-8 grid grid-cols-6 grid-rows-6 gap-3">
        <div className="col-span-4 row-span-2 flex flex-col justify-center rounded-[28px] p-6" style={{ background: design.palette.cream, color: "#003D79" }}>
          <p className="font-hand text-[30px]" style={{ color: design.palette.accent2 }}>{design.modeLabel}</p>
          <p className="font-display text-[42px] leading-none font-semibold">{content.branchName}</p>
          <p className="mt-2 text-[20px]">{content.dateLabel}</p>
        </div>
        <PhotoFrame shot={photos[0]!} treat="soft" className="col-span-2 row-span-2 h-full" />
        <PhotoFrame shot={photos[1]!} treat="soft" className="col-span-3 row-span-2 h-full" />
        <PhotoFrame shot={photos[2]!} treat="round" className="col-span-3 row-span-2 h-full" />
        <PhotoFrame shot={photos[3]!} treat="torn" className="col-span-2 row-span-2 h-full" />
        <div className="col-span-2 row-span-2 flex items-center justify-center rounded-[28px] p-4 text-center" style={{ background: design.palette.accent, color: design.palette.bgAlt }}>
          <p className="font-hand text-[34px] leading-tight">{design.areaLabel}</p>
        </div>
        <PhotoFrame shot={photos[4]!} treat="soft" className="col-span-2 row-span-2 h-full" />
      </div>
    </Shell>
  );
}

function ExperimentalPoster({ design, content }: LP) {
  const photos = shotsOf(content, 4);
  return (
    <Shell design={design}>
      <p className="absolute top-16 left-10 font-display text-[90px] leading-[0.85] font-semibold tracking-[-0.05em]">
        MERCHANT
        <br />
        <span style={{ color: design.palette.accent }}>ACTIVITY</span>
      </p>
      <PhotoFrame shot={photos[0]!} treat="soft" rotate={-4} className="absolute top-[280px] right-8 h-[420px] w-[340px]" />
      <PhotoFrame shot={photos[1]!} treat="organic" className="absolute top-[520px] left-10 h-[340px] w-[340px]" />
      <PhotoFrame shot={photos[2]!} treat="round" rotate={5} className="absolute right-[200px] bottom-40 h-[220px] w-[220px]" />
      <PhotoFrame shot={photos[3]!} treat="torn" rotate={-2} className="absolute bottom-28 left-[400px] h-[200px] w-[260px]" />
      <div className="absolute bottom-14 left-12">
        <p className="font-display text-[42px] font-semibold">{content.branchName}</p>
        <p className="mt-1 font-hand text-[30px]" style={{ color: design.palette.accent }}>
          {content.dateLabel} · {design.areaLabel}
        </p>
      </div>
    </Shell>
  );
}

const LAYOUTS: Record<
  ResolvedPosterDesign["familyId"],
  (p: LP) => ReactElement
> = {
  "scrapbook-diary": ScrapbookDiary,
  "bold-cutout": BoldCutout,
  "colorful-fb": ColorfulFb,
  "magazine-collage": MagazineCollage,
  "photo-wall": PhotoWall,
  "torn-paper": TornPaper,
  "big-type": BigType,
  "playful-geometric": PlayfulGeometric,
  "photo-strip": PhotoStrip,
  "organic-collage": OrganicCollage,
  "social-campaign": SocialCampaign,
  "doodle-diary": DoodleDiary,
  "full-bleed-hero": FullBleedHero,
  "modular-feed": ModularFeed,
  "experimental-poster": ExperimentalPoster,
};

export function PosterCampaignCanvas({
  design,
  content,
}: {
  design: ResolvedPosterDesign;
  content: PosterContent;
}) {
  const Layout = LAYOUTS[design.familyId] || ScrapbookDiary;
  return <Layout design={design} content={content} />;
}

export const POSTER_WIDTH = W;
export const POSTER_HEIGHT = H;
