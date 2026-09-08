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
const HEADER_GAP = 32; // breathing space before photography
const FOOTER_MIN = 64;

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
      className={`relative min-h-0 overflow-hidden bg-[#d9e2f0] shadow-[0_8px_20px_rgba(0,20,50,0.18)] ${className || ""}`}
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
      {/* Decorative only — never essential content */}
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
      <div className="relative z-10 flex h-full w-full flex-col">{children}</div>
      {design.pageLabel ? (
        <span
          className="pointer-events-none absolute right-[72px] bottom-[28px] z-20 text-[16px] font-semibold tracking-wide opacity-65"
          style={{ color: p.ink }}
        >
          {design.pageLabel}
        </span>
      ) : null}
    </div>
  );
}

/** Auto-height header — branch name never clipped */
function PosterHeader({
  design,
  dateLabel,
  showArea = false,
}: {
  design: ResolvedPosterDesign;
  dateLabel: string;
  showArea?: boolean;
}) {
  return (
    <header
      className="shrink-0"
      style={{
        paddingLeft: S,
        paddingRight: S,
        paddingTop: S,
        paddingBottom: HEADER_GAP,
      }}
    >
      <span
        className="inline-block rounded-full px-4 py-2 text-[15px] font-extrabold tracking-[0.16em]"
        style={{ background: design.palette.accent, color: design.palette.bg }}
      >
        {design.modeLabel}
      </span>
      <p
        className="mt-3 font-display font-semibold"
        style={{ fontSize: 40, lineHeight: 1.05 }}
      >
        {design.title}
      </p>
      <p
        className="mt-2 font-medium"
        style={{
          fontSize: 22,
          lineHeight: 1.25,
          color: design.palette.muted,
        }}
      >
        {dateLabel}
      </p>
      <div className="mt-3" style={{ maxWidth: "100%" }}>
        {design.branchLines.map((line) => (
          <p
            key={line}
            className="font-display font-semibold tracking-[-0.02em]"
            style={{
              fontSize: design.branchFontSize,
              lineHeight: 1.0,
              maxWidth: "100%",
            }}
          >
            {line}
          </p>
        ))}
      </div>
      {showArea ? (
        <p className="mt-2 text-[17px] font-semibold tracking-[0.06em] uppercase opacity-80">
          {design.areaLabel}
        </p>
      ) : null}
    </header>
  );
}

function PosterFooter({
  design,
  children,
}: {
  design: ResolvedPosterDesign;
  children?: ReactNode;
}) {
  return (
    <footer
      className="flex shrink-0 items-center"
      style={{
        minHeight: FOOTER_MIN,
        paddingLeft: S,
        paddingRight: S,
        paddingBottom: S,
        paddingTop: 16,
      }}
    >
      {children ?? (
        <p className="text-[18px] font-semibold tracking-[0.04em] uppercase opacity-80">
          {design.areaLabel}
        </p>
      )}
    </footer>
  );
}

/** Photo region fills remaining canvas after header + footer */
function PhotoArea({ children }: { children: ReactNode }) {
  return (
    <div
      className="flex min-h-0 flex-1 flex-col"
      style={{ paddingLeft: S, paddingRight: S }}
    >
      {children}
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
      <PosterHeader design={design} dateLabel={content.dateLabel} />
      <PhotoArea>
        {hero && (
          <Photo
            shot={hero}
            className="h-full w-full flex-1"
            onFail={onPhotoFail}
          />
        )}
      </PhotoArea>
      <PosterFooter design={design} />
    </Shell>
  );
}

function SplitPair({ design, content, onPhotoFail }: LP) {
  const [a, b] = design.shots;
  return (
    <Shell design={design}>
      <PosterHeader design={design} dateLabel={content.dateLabel} />
      <PhotoArea>
        <div className="grid h-full min-h-0 grid-cols-2 gap-3">
          {a && (
            <Photo shot={a} className="h-full w-full" onFail={onPhotoFail} />
          )}
          {b && (
            <Photo shot={b} className="h-full w-full" onFail={onPhotoFail} />
          )}
        </div>
      </PhotoArea>
      <PosterFooter design={design} />
    </Shell>
  );
}

function HeroSupport({ design, content, onPhotoFail }: LP) {
  const [hero, a, b] = design.shots;
  const hasSupport = Boolean(a || b);
  return (
    <Shell design={design}>
      <PosterHeader design={design} dateLabel={content.dateLabel} />
      <PhotoArea>
        <div
          className="flex h-full min-h-0 flex-col gap-3"
        >
          {hero && (
            <Photo
              shot={hero}
              className={`w-full ${hasSupport ? "min-h-0 flex-[1.6]" : "h-full flex-1"}`}
              onFail={onPhotoFail}
            />
          )}
          {hasSupport && (
            <div className="flex min-h-0 flex-1 gap-3">
              {a && (
                <Photo shot={a} className="h-full min-w-0 flex-1" onFail={onPhotoFail} />
              )}
              {b && (
                <Photo shot={b} className="h-full min-w-0 flex-1" onFail={onPhotoFail} />
              )}
            </div>
          )}
        </div>
      </PhotoArea>
      <PosterFooter design={design} />
    </Shell>
  );
}

function EditorialCollage({ design, content, onPhotoFail }: LP) {
  const shots = design.shots.slice(0, 4);
  return (
    <Shell design={design}>
      <PosterHeader design={design} dateLabel={content.dateLabel} />
      <PhotoArea>
        <div
          className="grid h-full min-h-0 grid-cols-2 gap-3"
          style={{
            gridTemplateRows: shots.length >= 4 ? "1.2fr 1fr 0.85fr" : "1.35fr 1fr",
          }}
        >
          {shots[0] && (
            <Photo
              shot={shots[0]}
              className="row-span-2 h-full w-full"
              onFail={onPhotoFail}
            />
          )}
          {shots[1] && (
            <Photo shot={shots[1]} className="h-full w-full" onFail={onPhotoFail} />
          )}
          {shots[2] && (
            <Photo shot={shots[2]} className="h-full w-full" onFail={onPhotoFail} />
          )}
          {shots[3] && (
            <Photo
              shot={shots[3]}
              className="col-span-2 h-full w-full"
              onFail={onPhotoFail}
            />
          )}
        </div>
      </PhotoArea>
      <PosterFooter design={design} />
    </Shell>
  );
}

function ScrapbookGrid({ design, content, onPhotoFail }: LP) {
  const shots = design.shots.slice(0, 6);
  const n = Math.max(shots.length, 1);
  const cols = n <= 4 ? 2 : 3;
  return (
    <Shell design={design}>
      <PosterHeader design={design} dateLabel={content.dateLabel} />
      <PhotoArea>
        <div
          className="grid h-full min-h-0 gap-3"
          style={{
            gridTemplateColumns: `repeat(${cols}, 1fr)`,
            gridAutoRows: "1fr",
          }}
        >
          {shots.map((s, i) => (
            <Photo
              key={`${s.url}-${i}`}
              shot={s}
              className="h-full w-full"
              onFail={onPhotoFail}
            />
          ))}
        </div>
      </PhotoArea>
      <PosterFooter design={design}>
        <p className="font-hand text-[26px]" style={{ color: design.palette.accent }}>
          Merchant Activity
        </p>
      </PosterFooter>
    </Shell>
  );
}

function PhotoWall({ design, content, onPhotoFail }: LP) {
  const [hero, ...rest] = design.shots.slice(0, 9);
  const tiles = rest.slice(0, 8);
  return (
    <Shell design={design}>
      <PosterHeader design={design} dateLabel={content.dateLabel} />
      <PhotoArea>
        <div
          className="grid h-full min-h-0 gap-3"
          style={{ gridTemplateColumns: "1.35fr 1fr" }}
        >
          {hero && (
            <Photo shot={hero} className="h-full w-full" onFail={onPhotoFail} />
          )}
          <div
            className="grid h-full min-h-0 gap-2"
            style={{
              gridTemplateColumns: "1fr 1fr",
              gridAutoRows: "1fr",
            }}
          >
            {tiles.map((s, i) => (
              <Photo
                key={`${s.url}-${i}`}
                shot={s}
                className="h-full w-full"
                rounded="16px"
                onFail={onPhotoFail}
              />
            ))}
          </div>
        </div>
      </PhotoArea>
      <PosterFooter design={design} />
    </Shell>
  );
}

function DenseRecap({ design, content, onPhotoFail }: LP) {
  const shots = design.shots.slice(0, 12);
  const [hero, ...rest] = shots;
  return (
    <Shell design={design}>
      <PosterHeader design={design} dateLabel={content.dateLabel} />
      <PhotoArea>
        <div className="flex h-full min-h-0 flex-col gap-2.5">
          {hero && (
            <Photo
              shot={hero}
              className="min-h-0 w-full flex-[1.15]"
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
                className="h-full w-full"
                rounded="14px"
                onFail={onPhotoFail}
              />
            ))}
          </div>
        </div>
      </PhotoArea>
      <PosterFooter design={design} />
    </Shell>
  );
}

function ClosingHighlight({ design, content, onPhotoFail }: LP) {
  const shots = design.shots.slice(0, 5);
  const [a, b, c, d, e] = shots;
  return (
    <Shell design={design}>
      <PosterHeader design={design} dateLabel={content.dateLabel} />
      <PhotoArea>
        <div
          className="grid h-full min-h-0 gap-3"
          style={{
            gridTemplateColumns: "1.2fr 1fr",
            gridTemplateRows: "1.1fr 1fr",
          }}
        >
          {a && (
            <Photo
              shot={a}
              className="row-span-2 h-full w-full"
              onFail={onPhotoFail}
            />
          )}
          {b && (
            <Photo shot={b} className="h-full w-full" onFail={onPhotoFail} />
          )}
          <div className="grid min-h-0 grid-cols-2 gap-3">
            {c && (
              <Photo shot={c} className="h-full w-full" onFail={onPhotoFail} />
            )}
            {d && (
              <Photo shot={d} className="h-full w-full" onFail={onPhotoFail} />
            )}
            {!d && e && (
              <Photo shot={e} className="h-full w-full" onFail={onPhotoFail} />
            )}
          </div>
        </div>
      </PhotoArea>
      <PosterFooter design={design}>
        <p className="font-hand text-[26px]" style={{ color: design.palette.accent }}>
          Merchant Activity
        </p>
      </PosterFooter>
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
