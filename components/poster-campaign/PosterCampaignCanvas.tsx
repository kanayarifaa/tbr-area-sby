"use client";

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  type PointerEvent as ReactPointerEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import type {
  PosterContent,
  PosterShot,
  ResolvedPosterDesign,
} from "@/lib/poster-campaign/types";
import { CANVAS } from "@/lib/poster-campaign/types";
import {
  clampPhotoCrop,
  cropStyle,
  DEFAULT_PHOTO_CROP,
  photoCropKey,
  type PhotoCrop,
} from "@/lib/poster-campaign/photo-crop";

const W = CANVAS.width;
const H = CANVAS.height;
const S = CANVAS.safe;
const HEADER_GAP = 32;
const FOOTER_MIN = 64;

const PLACEHOLDER =
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000"><rect fill="#d9e2f0" width="100%" height="100%"/></svg>`,
  );

function proxied(url: string) {
  if (!url) return PLACEHOLDER;
  if (
    url.startsWith("/") ||
    url.startsWith("data:") ||
    url.startsWith("blob:")
  ) {
    return url;
  }
  return `/api/dokumentasi/image?url=${encodeURIComponent(url)}`;
}

export type PhotoEditorApi = {
  interactive: boolean;
  crops: Record<string, PhotoCrop>;
  selectedKey: string | null;
  onSelect: (key: string | null) => void;
  onCropChange: (key: string, crop: PhotoCrop) => void;
  getCrop: (key: string) => PhotoCrop;
};

const PhotoEditorContext = createContext<PhotoEditorApi | null>(null);

function usePhotoEditor() {
  return useContext(PhotoEditorContext);
}

function Photo({
  shot,
  shotIndex,
  slideIndex,
  className,
  rounded = "22px",
  onFail,
}: {
  shot: PosterShot;
  shotIndex: number;
  slideIndex: number;
  className?: string;
  rounded?: string;
  onFail?: (url: string) => void;
}) {
  const editor = usePhotoEditor();
  const key = photoCropKey(slideIndex, shotIndex, shot);
  const crop = editor?.getCrop(key) ?? DEFAULT_PHOTO_CROP;
  const selected = editor?.selectedKey === key;
  const interactive = Boolean(editor?.interactive);
  const pointersRef = useRef(
    new Map<number, { x: number; y: number }>(),
  );
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origin: PhotoCrop;
  } | null>(null);
  const pinchRef = useRef<{
    startDist: number;
    origin: PhotoCrop;
  } | null>(null);

  const style = cropStyle(crop);

  const onPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!interactive || !editor) return;
      e.stopPropagation();
      e.preventDefault();
      editor.onSelect(key);
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try {
        (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }

      if (pointersRef.current.size >= 2) {
        const pts = Array.from(pointersRef.current.values());
        const dist = Math.hypot(pts[0]!.x - pts[1]!.x, pts[0]!.y - pts[1]!.y);
        pinchRef.current = { startDist: Math.max(dist, 1), origin: { ...crop } };
        dragRef.current = null;
        return;
      }

      pinchRef.current = null;
      dragRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        origin: { ...crop },
      };
    },
    [interactive, editor, key, crop],
  );

  const onPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!editor) return;
      if (pointersRef.current.has(e.pointerId)) {
        pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      const pinch = pinchRef.current;
      if (pinch && pointersRef.current.size >= 2) {
        const pts = Array.from(pointersRef.current.values());
        const dist = Math.hypot(pts[0]!.x - pts[1]!.x, pts[0]!.y - pts[1]!.y);
        const ratio = dist / pinch.startDist;
        editor.onCropChange(
          key,
          clampPhotoCrop({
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
      // Drag opposite to object-position so image follows finger
      const dx = ((e.clientX - drag.startX) / rect.width) * 100;
      const dy = ((e.clientY - drag.startY) / rect.height) * 100;
      const sensitivity = 1 / Math.max(drag.origin.scale, 1);
      editor.onCropChange(
        key,
        clampPhotoCrop({
          x: drag.origin.x - dx * sensitivity,
          y: drag.origin.y - dy * sensitivity,
          scale: drag.origin.scale,
        }),
      );
    },
    [editor, key],
  );

  const endDrag = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (dragRef.current?.pointerId === e.pointerId) {
      dragRef.current = null;
    }
    if (pointersRef.current.size < 2) {
      pinchRef.current = null;
    }
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  }, []);

  return (
    <div
      className={`relative min-h-0 overflow-hidden bg-[#d9e2f0] shadow-[0_8px_20px_rgba(0,20,50,0.18)] ${className || ""} ${
        interactive ? "cursor-grab active:cursor-grabbing" : ""
      } ${selected ? "ring-4 ring-[#007dff] ring-offset-2" : ""}`}
      style={{ borderRadius: rounded, touchAction: interactive ? "none" : undefined }}
      data-photo-key={key}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onClick={(e) => {
        if (!interactive || !editor) return;
        e.stopPropagation();
        editor.onSelect(key);
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={proxied(shot.url)}
        alt=""
        loading="eager"
        decoding="async"
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover select-none"
        style={style}
        onError={(e) => {
          const el = e.currentTarget as HTMLImageElement;
          if (onFail) {
            onFail(shot.url);
            return;
          }
          if (!el.dataset.fallback) {
            el.dataset.fallback = "1";
            el.src = PLACEHOLDER;
          }
        }}
      />
      {shot.time ? (
        <span className="pointer-events-none absolute top-2 left-2 rounded-md bg-[#FFB81C] px-2 py-0.5 text-[14px] font-bold text-[#003D79]">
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
  const editor = usePhotoEditor();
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
      onClick={() => {
        if (editor?.interactive) editor.onSelect(null);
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
      <p
        className="font-display font-semibold"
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
  const si = design.slideIndex;
  return (
    <Shell design={design}>
      <PosterHeader design={design} dateLabel={content.dateLabel} />
      <PhotoArea>
        {hero && (
          <Photo
            shot={hero}
            shotIndex={0}
            slideIndex={si}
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
  const si = design.slideIndex;
  return (
    <Shell design={design}>
      <PosterHeader design={design} dateLabel={content.dateLabel} />
      <PhotoArea>
        <div className="grid h-full min-h-0 grid-cols-2 gap-3">
          {a && (
            <Photo
              shot={a}
              shotIndex={0}
              slideIndex={si}
              className="h-full w-full"
              onFail={onPhotoFail}
            />
          )}
          {b && (
            <Photo
              shot={b}
              shotIndex={1}
              slideIndex={si}
              className="h-full w-full"
              onFail={onPhotoFail}
            />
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
  const si = design.slideIndex;
  return (
    <Shell design={design}>
      <PosterHeader design={design} dateLabel={content.dateLabel} />
      <PhotoArea>
        <div className="flex h-full min-h-0 flex-col gap-3">
          {hero && (
            <Photo
              shot={hero}
              shotIndex={0}
              slideIndex={si}
              className={`w-full ${hasSupport ? "min-h-0 flex-[1.6]" : "h-full flex-1"}`}
              onFail={onPhotoFail}
            />
          )}
          {hasSupport && (
            <div className="flex min-h-0 flex-1 gap-3">
              {a && (
                <Photo
                  shot={a}
                  shotIndex={1}
                  slideIndex={si}
                  className="h-full min-w-0 flex-1"
                  onFail={onPhotoFail}
                />
              )}
              {b && (
                <Photo
                  shot={b}
                  shotIndex={2}
                  slideIndex={si}
                  className="h-full min-w-0 flex-1"
                  onFail={onPhotoFail}
                />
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
  const si = design.slideIndex;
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
              shotIndex={0}
              slideIndex={si}
              className="row-span-2 h-full w-full"
              onFail={onPhotoFail}
            />
          )}
          {shots[1] && (
            <Photo
              shot={shots[1]}
              shotIndex={1}
              slideIndex={si}
              className="h-full w-full"
              onFail={onPhotoFail}
            />
          )}
          {shots[2] && (
            <Photo
              shot={shots[2]}
              shotIndex={2}
              slideIndex={si}
              className="h-full w-full"
              onFail={onPhotoFail}
            />
          )}
          {shots[3] && (
            <Photo
              shot={shots[3]}
              shotIndex={3}
              slideIndex={si}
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
  const si = design.slideIndex;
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
              shotIndex={i}
              slideIndex={si}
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
  const si = design.slideIndex;
  return (
    <Shell design={design}>
      <PosterHeader design={design} dateLabel={content.dateLabel} />
      <PhotoArea>
        <div
          className="grid h-full min-h-0 gap-3"
          style={{ gridTemplateColumns: "1.35fr 1fr" }}
        >
          {hero && (
            <Photo
              shot={hero}
              shotIndex={0}
              slideIndex={si}
              className="h-full w-full"
              onFail={onPhotoFail}
            />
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
                shotIndex={i + 1}
                slideIndex={si}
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
  const si = design.slideIndex;
  return (
    <Shell design={design}>
      <PosterHeader design={design} dateLabel={content.dateLabel} />
      <PhotoArea>
        <div className="flex h-full min-h-0 flex-col gap-2.5">
          {hero && (
            <Photo
              shot={hero}
              shotIndex={0}
              slideIndex={si}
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
                shotIndex={i + 1}
                slideIndex={si}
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
  const si = design.slideIndex;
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
              shotIndex={0}
              slideIndex={si}
              className="row-span-2 h-full w-full"
              onFail={onPhotoFail}
            />
          )}
          {b && (
            <Photo
              shot={b}
              shotIndex={1}
              slideIndex={si}
              className="h-full w-full"
              onFail={onPhotoFail}
            />
          )}
          <div className="grid min-h-0 grid-cols-2 gap-3">
            {c && (
              <Photo
                shot={c}
                shotIndex={2}
                slideIndex={si}
                className="h-full w-full"
                onFail={onPhotoFail}
              />
            )}
            {d && (
              <Photo
                shot={d}
                shotIndex={3}
                slideIndex={si}
                className="h-full w-full"
                onFail={onPhotoFail}
              />
            )}
            {!d && e && (
              <Photo
                shot={e}
                shotIndex={4}
                slideIndex={si}
                className="h-full w-full"
                onFail={onPhotoFail}
              />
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
  photoEditor,
}: {
  design: ResolvedPosterDesign;
  content: PosterContent;
  onPhotoFail?: (url: string) => void;
  photoEditor?: PhotoEditorApi | null;
}) {
  const Layout = LAYOUTS[design.familyId] || SoloHero;
  return (
    <PhotoEditorContext.Provider value={photoEditor ?? null}>
      <Layout design={design} content={content} onPhotoFail={onPhotoFail} />
    </PhotoEditorContext.Provider>
  );
}

export const POSTER_WIDTH = W;
export const POSTER_HEIGHT = H;
