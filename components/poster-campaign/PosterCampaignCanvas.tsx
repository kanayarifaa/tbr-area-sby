"use client";

import type { ReactElement, ReactNode } from "react";
import type {
  PosterContent,
  PosterShot,
  ResolvedPosterDesign,
} from "@/lib/poster-campaign/types";
import { CANVAS } from "@/lib/poster-campaign/types";

const W = CANVAS.width;
const H = CANVAS.height;
const S = CANVAS.safe;

const FALLBACK =
  "https://images.unsplash.com/photo-1556740749-887f6717d7e4?auto=format&fit=crop&w=900&h=1100&q=80";

function proxied(url: string) {
  if (!url) return FALLBACK;
  if (url.startsWith("/") || url.startsWith("data:")) return url;
  return `/api/dokumentasi/image?url=${encodeURIComponent(url)}`;
}

function Photo({
  shot,
  className,
  rounded = "22px",
  objectPosition = "center",
  onFail,
}: {
  shot: PosterShot;
  className?: string;
  rounded?: string;
  objectPosition?: string;
  onFail?: (url: string) => void;
}) {
  return (
    <div
      className={`relative overflow-hidden bg-[#d9e2f0] shadow-[0_8px_20px_rgba(0,20,50,0.18)] ${className || ""}`}
      style={{ borderRadius: rounded }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={proxied(shot.url)}
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
        style={{ objectPosition }}
        onError={(e) => {
          const el = e.currentTarget as HTMLImageElement;
          if (onFail) {
            onFail(shot.url);
            return;
          }
          if (!el.dataset.fallback) {
            el.dataset.fallback = "1";
            el.src = proxied(FALLBACK);
          }
        }}
      />
      {shot.time ? (
        <span className="absolute top-2 left-2 rounded-md bg-[#FFB81C] px-2 py-0.5 text-[14px] font-bold text-[#003D79]">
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
        background: `linear-gradient(165deg, ${p.bg} 0%, ${p.bgAlt} 100%)`,
        color: p.ink,
        fontFamily: "var(--font-jakarta), ui-sans-serif, system-ui, sans-serif",
      }}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -right-28 -top-24 h-[280px] w-[280px] rounded-[46%_54%_50%_50%]"
        style={{ background: p.accent, opacity: 0.16 }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-32 -left-28 h-[260px] w-[260px] rounded-[54%_46%_48%_52%]"
        style={{ background: p.accent2, opacity: 0.12 }}
      />
      <div className="relative z-10 h-full w-full">{children}</div>
      {design.pageLabel ? (
        <span
          className="absolute right-[72px] bottom-[40px] z-20 text-[18px] font-semibold tracking-wide opacity-70"
          style={{ color: p.ink }}
        >
          {design.pageLabel}
        </span>
      ) : null}
    </div>
  );
}

function HeaderBlock({
  design,
  dateLabel,
  compact = false,
}: {
  design: ResolvedPosterDesign;
  dateLabel: string;
  compact?: boolean;
}) {
  return (
    <div>
      <span
        className="inline-block rounded-full px-4 py-2 text-[15px] font-extrabold tracking-[0.16em]"
        style={{ background: design.palette.accent, color: design.palette.bg }}
      >
        {design.modeLabel}
      </span>
      <p
        className="mt-3 font-display font-semibold leading-[1.05]"
        style={{ fontSize: compact ? 34 : 42 }}
      >
        {design.title}
      </p>
      <p
        className="mt-2 font-medium leading-snug"
        style={{ fontSize: compact ? 18 : 22, color: design.palette.muted }}
      >
        {dateLabel}
      </p>
      <div className="mt-3">
        {design.branchLines.map((line) => (
          <p
            key={line}
            className="font-display font-semibold leading-[1.05] tracking-[-0.02em]"
            style={{ fontSize: design.branchFontSize }}
          >
            {line}
          </p>
        ))}
      </div>
      <p className="mt-2 text-[17px] font-semibold tracking-[0.06em] uppercase opacity-80">
        {design.areaLabel}
      </p>
    </div>
  );
}

type LP = {
  design: ResolvedPosterDesign;
  content: PosterContent;
  onPhotoFail?: (url: string) => void;
};

function SoloHero({ design, content, onPhotoFail }: LP) {
  const hero = design.shots[0];
  return (
    <Shell design={design}>
      {hero && (
        <Photo
          shot={hero}
          rounded="0"
          className="absolute top-0 left-0 h-[72%] w-full"
          objectPosition="center 28%"
          onFail={onPhotoFail}
        />
      )}
      <div
        className="absolute inset-x-0"
        style={{
          top: "52%",
          bottom: 0,
          background: `linear-gradient(180deg, transparent 0%, ${design.palette.bg} 32%)`,
        }}
      />
      <div
        className="absolute inset-x-0 overflow-hidden"
        style={{ top: "58%", paddingLeft: S, paddingRight: S }}
      >
        <HeaderBlock design={design} dateLabel={content.dateLabel} />
      </div>
    </Shell>
  );
}

function SplitPair({ design, content, onPhotoFail }: LP) {
  const [a, b] = design.shots;
  return (
    <Shell design={design}>
      <div
        className="grid grid-cols-2 gap-3"
        style={{
          height: H * 0.52,
          paddingLeft: S,
          paddingRight: S,
          paddingTop: S,
        }}
      >
        {a && (
          <Photo shot={a} className="h-full min-h-0 w-full" onFail={onPhotoFail} />
        )}
        {b && (
          <Photo shot={b} className="h-full min-h-0 w-full" onFail={onPhotoFail} />
        )}
      </div>
      <div
        className="overflow-hidden"
        style={{
          height: H * 0.48 - S,
          paddingLeft: S,
          paddingRight: S,
          paddingTop: 28,
        }}
      >
        <HeaderBlock design={design} dateLabel={content.dateLabel} />
      </div>
    </Shell>
  );
}

function HeroSupport({ design, content, onPhotoFail }: LP) {
  const [hero, a, b] = design.shots;
  return (
    <Shell design={design}>
      {hero && (
        <Photo
          shot={hero}
          rounded="0"
          className="absolute top-0 left-0 h-[62%] w-full"
          objectPosition="center 30%"
          onFail={onPhotoFail}
        />
      )}
      <div
        className="absolute inset-x-0"
        style={{
          top: "42%",
          bottom: 0,
          background: `linear-gradient(180deg, transparent 0%, ${design.palette.bg} 28%)`,
        }}
      />
      <div
        className="absolute inset-x-0 overflow-hidden"
        style={{ top: "48%", bottom: 0, paddingLeft: S, paddingRight: S }}
      >
        <HeaderBlock design={design} dateLabel={content.dateLabel} compact />
        {(a || b) && (
          <div className="mt-4 flex gap-3">
            {a && (
              <Photo
                shot={a}
                className="h-[150px] w-[150px] shrink-0"
                onFail={onPhotoFail}
              />
            )}
            {b && (
              <Photo
                shot={b}
                className="h-[150px] w-[150px] shrink-0"
                onFail={onPhotoFail}
              />
            )}
          </div>
        )}
      </div>
    </Shell>
  );
}

function EditorialCollage({ design, content, onPhotoFail }: LP) {
  const shots = design.shots.slice(0, 4);
  return (
    <Shell design={design}>
      <div
        className="overflow-hidden"
        style={{
          height: H * 0.2,
          paddingLeft: S,
          paddingRight: S,
          paddingTop: S - 8,
        }}
      >
        <HeaderBlock design={design} dateLabel={content.dateLabel} compact />
      </div>
      <div
        className="grid grid-cols-2 gap-3"
        style={{
          height: H * 0.62,
          paddingLeft: S,
          paddingRight: S,
          gridTemplateRows: shots.length >= 4 ? "1fr 1fr 180px" : "1.25fr 1fr",
        }}
      >
        {shots[0] && (
          <Photo
            shot={shots[0]}
            className="row-span-2 h-full min-h-0 w-full"
            onFail={onPhotoFail}
          />
        )}
        {shots[1] && (
          <Photo
            shot={shots[1]}
            className="h-full min-h-0 w-full"
            onFail={onPhotoFail}
          />
        )}
        {shots[2] && (
          <Photo
            shot={shots[2]}
            className="h-full min-h-0 w-full"
            onFail={onPhotoFail}
          />
        )}
        {shots[3] && (
          <Photo
            shot={shots[3]}
            className="col-span-2 h-full min-h-0 w-full"
            onFail={onPhotoFail}
          />
        )}
      </div>
      <div
        className="flex items-center"
        style={{ height: H * 0.18, paddingLeft: S, paddingRight: S }}
      >
        <p className="text-[20px] font-semibold opacity-80">{design.areaLabel}</p>
      </div>
    </Shell>
  );
}

function ScrapbookGrid({ design, content, onPhotoFail }: LP) {
  const shots = design.shots.slice(0, 6);
  const n = Math.max(shots.length, 1);
  const cols = n <= 4 ? 2 : 3;
  return (
    <Shell design={design}>
      <div
        className="overflow-hidden"
        style={{
          height: H * 0.22,
          paddingLeft: S,
          paddingRight: S,
          paddingTop: S - 8,
        }}
      >
        <HeaderBlock design={design} dateLabel={content.dateLabel} compact />
      </div>
      <div
        className="grid gap-3"
        style={{
          height: H * 0.6,
          paddingLeft: S,
          paddingRight: S,
          gridTemplateColumns: `repeat(${cols}, 1fr)`,
          gridAutoRows: "1fr",
        }}
      >
        {shots.map((s, i) => (
          <Photo
            key={`${s.url}-${i}`}
            shot={s}
            className="h-full min-h-0 w-full"
            onFail={onPhotoFail}
          />
        ))}
      </div>
      <div
        className="flex items-end"
        style={{
          height: H * 0.18,
          paddingLeft: S,
          paddingRight: S,
          paddingBottom: S,
        }}
      >
        <p className="font-hand text-[26px]" style={{ color: design.palette.accent }}>
          Merchant Activity
        </p>
      </div>
    </Shell>
  );
}

/** 6–9 photos: 1 dominant + tile wall */
function PhotoWall({ design, content, onPhotoFail }: LP) {
  const [hero, ...rest] = design.shots.slice(0, 9);
  const tiles = rest.slice(0, 8);
  return (
    <Shell design={design}>
      <div
        className="overflow-hidden"
        style={{
          height: H * 0.18,
          paddingLeft: S,
          paddingRight: S,
          paddingTop: S - 10,
        }}
      >
        <HeaderBlock design={design} dateLabel={content.dateLabel} compact />
      </div>
      <div
        style={{
          height: H * 0.68,
          paddingLeft: S,
          paddingRight: S,
          display: "grid",
          gridTemplateColumns: "1.35fr 1fr",
          gap: 12,
        }}
      >
        {hero && (
          <Photo
            shot={hero}
            className="h-full min-h-0 w-full"
            onFail={onPhotoFail}
          />
        )}
        <div
          className="grid gap-2"
          style={{
            gridTemplateColumns: tiles.length > 4 ? "1fr 1fr" : "1fr 1fr",
            gridAutoRows: "1fr",
          }}
        >
          {tiles.map((s, i) => (
            <Photo
              key={`${s.url}-${i}`}
              shot={s}
              className="h-full min-h-0 w-full"
              rounded="16px"
              onFail={onPhotoFail}
            />
          ))}
        </div>
      </div>
      <div
        className="flex items-center"
        style={{ height: H * 0.14, paddingLeft: S }}
      >
        <p className="text-[18px] font-semibold opacity-80">{design.areaLabel}</p>
      </div>
    </Shell>
  );
}

/** 8–12 photos: contact-sheet with one dominant */
function DenseRecap({ design, content, onPhotoFail }: LP) {
  const shots = design.shots.slice(0, 12);
  const [hero, ...rest] = shots;
  return (
    <Shell design={design}>
      <div
        className="overflow-hidden"
        style={{
          height: H * 0.16,
          paddingLeft: S,
          paddingRight: S,
          paddingTop: S - 12,
        }}
      >
        <HeaderBlock design={design} dateLabel={content.dateLabel} compact />
      </div>
      <div
        style={{
          height: H * 0.7,
          paddingLeft: S,
          paddingRight: S,
          display: "flex",
          flexDirection: "column",
          gap: 10,
        }}
      >
        {hero && (
          <Photo
            shot={hero}
            className="h-[280px] w-full shrink-0"
            onFail={onPhotoFail}
          />
        )}
        <div
          className="grid min-h-0 flex-1 gap-2"
          style={{
            gridTemplateColumns: "repeat(4, 1fr)",
            gridAutoRows: "1fr",
          }}
        >
          {rest.map((s, i) => (
            <Photo
              key={`${s.url}-${i}`}
              shot={s}
              className="h-full min-h-0 w-full"
              rounded="14px"
              onFail={onPhotoFail}
            />
          ))}
        </div>
      </div>
      <div
        className="flex items-center"
        style={{ height: H * 0.14, paddingLeft: S }}
      >
        <p className="text-[18px] font-semibold opacity-75">{content.dateLabel}</p>
      </div>
    </Shell>
  );
}

function ClosingHighlight({ design, content, onPhotoFail }: LP) {
  const shots = design.shots.slice(0, 5);
  const [a, b, c, d, e] = shots;
  return (
    <Shell design={design}>
      <div
        className="overflow-hidden"
        style={{
          height: H * 0.28,
          paddingLeft: S,
          paddingRight: S,
          paddingTop: S - 8,
        }}
      >
        <HeaderBlock design={design} dateLabel={content.dateLabel} />
      </div>
      <div
        className="grid gap-3"
        style={{
          height: H * 0.56,
          paddingLeft: S,
          paddingRight: S,
          gridTemplateColumns: "1.2fr 1fr",
          gridTemplateRows: "1.1fr 1fr",
        }}
      >
        {a && (
          <Photo
            shot={a}
            className="row-span-2 h-full min-h-0 w-full"
            onFail={onPhotoFail}
          />
        )}
        {b && (
          <Photo shot={b} className="h-full min-h-0 w-full" onFail={onPhotoFail} />
        )}
        <div className="grid grid-cols-2 gap-3 min-h-0">
          {c && (
            <Photo
              shot={c}
              className="h-full min-h-0 w-full"
              onFail={onPhotoFail}
            />
          )}
          {d && (
            <Photo
              shot={d}
              className="h-full min-h-0 w-full"
              onFail={onPhotoFail}
            />
          )}
          {!d && e && (
            <Photo
              shot={e}
              className="h-full min-h-0 w-full"
              onFail={onPhotoFail}
            />
          )}
        </div>
      </div>
      <div
        className="flex items-end"
        style={{
          height: H * 0.16,
          paddingLeft: S,
          paddingBottom: S,
        }}
      >
        <p className="font-hand text-[28px]" style={{ color: design.palette.accent }}>
          Merchant Activity
        </p>
      </div>
    </Shell>
  );
}

const LAYOUTS: Record<
  ResolvedPosterDesign["familyId"],
  (p: LP) => ReactElement
> = {
  "solo-hero": SoloHero,
  "split-pair": SplitPair,
  "hero-support": HeroSupport,
  "editorial-collage": EditorialCollage,
  "scrapbook-grid": ScrapbookGrid,
  "photo-wall": PhotoWall,
  "dense-recap": DenseRecap,
  "closing-highlight": ClosingHighlight,
};

export function PosterCampaignCanvas({
  design,
  content,
  onPhotoFail,
}: {
  design: ResolvedPosterDesign;
  content: PosterContent;
  onPhotoFail?: (url: string) => void;
}) {
  const Layout = LAYOUTS[design.familyId] || SoloHero;
  return (
    <Layout design={design} content={content} onPhotoFail={onPhotoFail} />
  );
}

export const POSTER_WIDTH = W;
export const POSTER_HEIGHT = H;
