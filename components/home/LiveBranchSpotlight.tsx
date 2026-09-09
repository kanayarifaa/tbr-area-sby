"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type TouchEvent,
} from "react";
import type { HomeSpotlightBranch } from "@/lib/homepage-data";

type Props = {
  branches: HomeSpotlightBranch[];
  usingDummy: boolean;
};

const ROTATE_MS = 6000;
const RESUME_AFTER_INTERACT_MS = 9000;
const POLL_DOTS = 4;

function shuffleCodes(codes: string[]): string[] {
  const next = [...codes];
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const a = next[i]!;
    next[i] = next[j]!;
    next[j] = a;
  }
  return next;
}

/** Fair queue: every branch once per cycle; avoid consecutive repeat across cycles. */
function buildFairQueue(codes: string[], avoidFirst?: string | null): string[] {
  if (codes.length === 0) return [];
  let queue = shuffleCodes(codes);
  if (avoidFirst && queue.length > 1 && queue[0] === avoidFirst) {
    const swapAt = 1 + Math.floor(Math.random() * (queue.length - 1));
    const tmp = queue[0]!;
    queue[0] = queue[swapAt]!;
    queue[swapAt] = tmp;
  }
  return queue;
}

function BrandPlaceholder({
  label,
  compact,
}: {
  label: string;
  compact?: boolean;
}) {
  return (
    <div className="absolute inset-0 bg-gradient-to-br from-[#5BA3FF] via-[#007dff] to-[#003d79]">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,184,28,0.32),transparent_45%)]" />
      <div
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.35) 1px, transparent 0)",
          backgroundSize: "14px 14px",
        }}
      />
      <div
        className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/45 to-transparent ${
          compact ? "px-2.5 pb-2.5 pt-8" : "px-3.5 pb-3.5 pt-12"
        }`}
      >
        <p
          className={`font-semibold tracking-wide text-white/75 uppercase ${
            compact ? "text-[8px]" : "text-[10px]"
          }`}
        >
          Area Network
        </p>
        <p
          className={`mt-0.5 line-clamp-2 font-semibold text-white ${
            compact ? "text-[10px] leading-tight" : "text-sm leading-snug"
          }`}
        >
          {label}
        </p>
      </div>
    </div>
  );
}

function CollageFrame({
  url,
  branchName,
  usingDummy,
  className,
  compact,
}: {
  url?: string;
  branchName: string;
  usingDummy: boolean;
  className: string;
  compact?: boolean;
}) {
  const showPhoto = Boolean(url) && !usingDummy;
  return (
    <div className={`relative overflow-hidden ${className}`}>
      {showPhoto ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="h-full w-full object-cover" />
      ) : (
        <BrandPlaceholder label={branchName} compact={compact} />
      )}
    </div>
  );
}

function LiveActivityCard({
  current,
  tick,
  className,
}: {
  current: HomeSpotlightBranch;
  tick: number;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl bg-white/95 p-3.5 shadow-[0_14px_34px_rgba(0,61,121,0.16)] ring-1 ring-[#e4e9ef] backdrop-blur-[2px] ${className ?? ""}`}
    >
      <div className="flex items-start gap-2.5">
        <span
          aria-hidden
          className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
            current.hasMerchantReportToday
              ? "bg-[#007dff] shadow-[0_0_0_3px_rgba(0,125,255,0.18)]"
              : "bg-[#c5d0dc]"
          }`}
        />
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold tracking-[0.16em] text-[#4eb0e5] uppercase">
            Live activity
          </p>
          <p className="mt-1 text-[13px] leading-snug font-semibold tracking-wide text-[#1c2b3a] uppercase break-words whitespace-normal sm:text-sm">
            {current.branchName}
          </p>
          <p
            className={`mt-1 text-xs leading-snug ${
              current.hasMerchantReportToday
                ? "font-medium text-[#007dff]"
                : "text-[#7a8a99]"
            }`}
          >
            {current.statusLabel}
          </p>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-1.5" aria-hidden>
        {Array.from({ length: POLL_DOTS }, (_, i) => (
          <span
            key={i}
            className={`h-1 rounded-full transition-all duration-300 ${
              i === tick ? "w-4 bg-[#007dff]" : "w-1 bg-[#c9d5e3]"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

export function LiveBranchSpotlight({ branches, usingDummy }: Props) {
  const byCode = useMemo(() => {
    const map = new Map<string, HomeSpotlightBranch>();
    for (const b of branches) map.set(b.kodeCabang, b);
    return map;
  }, [branches]);

  const codesKey = useMemo(
    () => branches.map((b) => b.kodeCabang).join(","),
    [branches],
  );

  const queueRef = useRef<string[]>([]);
  const indexRef = useRef(0);
  const pausedRef = useRef(false);
  const resumeTimerRef = useRef(0);
  const touchStartX = useRef<number | null>(null);
  const [activeCode, setActiveCode] = useState<string | null>(
    () => branches[0]?.kodeCabang ?? null,
  );
  const [visible, setVisible] = useState(true);
  const [tick, setTick] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);

  const ensureQueue = useCallback(
    (avoidFirst?: string | null) => {
      const codes = branches.map((b) => b.kodeCabang);
      if (codes.length === 0) {
        queueRef.current = [];
        return;
      }
      // Preserve remaining cycle when only status/photos refresh for same set.
      const current = queueRef.current;
      const sameSet =
        current.length === codes.length &&
        codes.every((c) => current.includes(c));
      if (!sameSet || current.length === 0) {
        queueRef.current = buildFairQueue(codes, avoidFirst);
        indexRef.current = 0;
      }
    },
    [branches],
  );

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduceMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    ensureQueue(activeCode);
    if (!activeCode && queueRef.current[0]) {
      setActiveCode(queueRef.current[0]!);
    }
    // codesKey tracks master-list identity; avoid resetting on photo updates alone.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [codesKey, ensureQueue]);

  const goToIndex = useCallback(
    (nextIndex: number, withFade: boolean) => {
      const queue = queueRef.current;
      if (queue.length === 0) return;

      let idx = nextIndex;
      if (idx >= queue.length) {
        const last = queue[queue.length - 1] ?? null;
        queueRef.current = buildFairQueue(
          branches.map((b) => b.kodeCabang),
          last,
        );
        idx = 0;
      } else if (idx < 0) {
        idx = 0;
      }

      indexRef.current = idx;
      const code = queueRef.current[idx];
      if (!code) return;

      if (!withFade || reduceMotion) {
        setActiveCode(code);
        setVisible(true);
        setTick(0);
        return;
      }

      setVisible(false);
      window.setTimeout(() => {
        setActiveCode(code);
        setVisible(true);
        setTick(0);
      }, 220);
    },
    [branches, reduceMotion],
  );

  const advance = useCallback(
    (delta: number) => {
      goToIndex(indexRef.current + delta, true);
    },
    [goToIndex],
  );

  const pauseTemporarily = useCallback(() => {
    pausedRef.current = true;
    window.clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = window.setTimeout(() => {
      pausedRef.current = false;
    }, RESUME_AFTER_INTERACT_MS);
  }, []);

  useEffect(() => {
    if (branches.length <= 1 || reduceMotion) return;
    const id = window.setInterval(() => {
      if (pausedRef.current) return;
      advance(1);
    }, ROTATE_MS);
    return () => window.clearInterval(id);
  }, [advance, branches.length, reduceMotion]);

  useEffect(() => {
    if (reduceMotion || pausedRef.current) return;
    setTick(0);
    const id = window.setInterval(() => {
      if (pausedRef.current) return;
      setTick((t) => (t + 1) % POLL_DOTS);
    }, ROTATE_MS / POLL_DOTS);
    return () => window.clearInterval(id);
  }, [activeCode, reduceMotion]);

  useEffect(() => {
    return () => window.clearTimeout(resumeTimerRef.current);
  }, []);

  const current =
    (activeCode ? byCode.get(activeCode) : null) || branches[0] || null;

  if (!current) return null;

  const photo0 = current.photos[0]?.url;
  const photo1 = current.photos[1]?.url;

  const interactionProps = {
    onMouseEnter: () => {
      pausedRef.current = true;
      window.clearTimeout(resumeTimerRef.current);
    },
    onMouseLeave: () => {
      pausedRef.current = false;
    },
    onTouchStart: (e: TouchEvent) => {
      touchStartX.current = e.changedTouches[0]?.clientX ?? null;
    },
    onTouchEnd: (e: TouchEvent) => {
      const start = touchStartX.current;
      touchStartX.current = null;
      if (start == null) return;
      const end = e.changedTouches[0]?.clientX ?? start;
      const dx = end - start;
      if (Math.abs(dx) < 48) return;
      pauseTemporarily();
      advance(dx < 0 ? 1 : -1);
    },
  };

  return (
    <div
      className="relative mx-auto w-full max-w-md touch-pan-y lg:mx-0 lg:h-[320px] lg:max-w-none"
      {...interactionProps}
      role="region"
      aria-label="Live Branch Spotlight"
      aria-live="polite"
    >
      <div className="pointer-events-none absolute -top-6 -right-4 hidden h-40 w-40 rounded-full bg-[#ffb81c]/20 blur-3xl lg:block" />
      <div className="pointer-events-none absolute bottom-4 -left-6 hidden h-36 w-36 rounded-full bg-[#007dff]/15 blur-3xl lg:block" />

      {/* Mobile / tablet: normal document flow — visual then Live Activity card */}
      <div
        className={`flex flex-col gap-4 transition-opacity duration-300 ease-out lg:hidden ${
          visible ? "opacity-100" : "opacity-0"
        }`}
      >
        <CollageFrame
          url={photo0}
          branchName={current.branchName}
          usingDummy={usingDummy}
          className="relative h-[220px] w-full rounded-[24px] shadow-[0_18px_40px_rgba(0,61,121,0.2)] ring-4 ring-white sm:h-[260px]"
        />
        <LiveActivityCard current={current} tick={tick} className="relative w-full" />
      </div>

      {/* Desktop layered composition */}
      <div
        className={`absolute inset-0 hidden transition-opacity duration-300 ease-out lg:block ${
          visible ? "opacity-100" : "opacity-0"
        }`}
      >
        <CollageFrame
          url={photo0}
          branchName={current.branchName}
          usingDummy={usingDummy}
          className="absolute top-2 left-2 h-[70%] w-[58%] rounded-[28px] shadow-[0_18px_40px_rgba(0,61,121,0.2)] ring-4 ring-white"
        />

        <CollageFrame
          url={photo1}
          branchName={current.branchName}
          usingDummy={usingDummy}
          className="absolute top-10 right-0 h-[42%] w-[48%] rounded-[22px] shadow-[0_14px_32px_rgba(0,61,121,0.18)] ring-4 ring-white"
          compact
        />

        <LiveActivityCard
          current={current}
          tick={tick}
          className="absolute right-4 bottom-6 w-[58%] max-w-[17.5rem]"
        />
      </div>
    </div>
  );
}
