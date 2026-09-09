"use client";

import { useEffect, useMemo, useState } from "react";
import { BRANCH_CODES } from "@/lib/daily-report";
import { BRANCH_INFO } from "@/lib/daily-report-branches";

type BranchItem = {
  code: string;
  name: string;
  label: string;
};

const ROTATE_MS = 6500;
const DESKTOP_RAIL_COUNT = 3;
const MOBILE_LABEL_COUNT = 3;

function shortenBranchLabel(name: string) {
  return name.replace(/^SURABAYA\s+/i, "").trim();
}

function buildBranches(): BranchItem[] {
  return BRANCH_CODES.map((code) => {
    const name = BRANCH_INFO[code]?.name || code;
    return { code, name, label: shortenBranchLabel(name) };
  });
}

function hash01(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

function BranchLabel({
  label,
  align,
  reduceMotion,
}: {
  label: string;
  align: "left" | "right" | "center";
  reduceMotion: boolean;
}) {
  return (
    <div
      className={`tf-label-fade flex max-w-full items-start gap-1.5 ${
        align === "right"
          ? "justify-end text-right"
          : align === "center"
            ? "justify-center text-center"
            : "justify-start text-left"
      }`}
    >
      <span
        className={`mt-[0.35em] h-1.5 w-1.5 shrink-0 rounded-full bg-[#007dff] ${
          !reduceMotion ? "tf-node-pulse" : ""
        }`}
      />
      <span className="line-clamp-2 text-[11px] leading-snug font-semibold tracking-wide text-[#1c2b3a] sm:text-[12px]">
        {label}
      </span>
    </div>
  );
}

/**
 * Editorial “Connected Branch Landscape” with fixed left/right rails.
 * Labels never enter the protected center identity zone.
 */
export function EcosystemVisual() {
  const branches = useMemo(() => buildBranches(), []);
  const branchCount = branches.length;
  const [batch, setBatch] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const narrow = window.matchMedia("(max-width: 639px)");
    const sync = () => {
      setReduceMotion(motion.matches);
      setCompact(narrow.matches);
    };
    sync();
    motion.addEventListener("change", sync);
    narrow.addEventListener("change", sync);
    return () => {
      motion.removeEventListener("change", sync);
      narrow.removeEventListener("change", sync);
    };
  }, []);

  const labelCount = compact
    ? MOBILE_LABEL_COUNT
    : DESKTOP_RAIL_COUNT * 2;

  useEffect(() => {
    if (reduceMotion || branches.length === 0) return;
    const id = window.setInterval(() => {
      setBatch((b) => (b + 1) % Math.ceil(branches.length / labelCount));
    }, ROTATE_MS);
    return () => window.clearInterval(id);
  }, [branches.length, labelCount, reduceMotion]);

  const start = (batch * labelCount) % Math.max(branches.length, 1);

  const rotating = useMemo(() => {
    if (branches.length === 0) return [];
    return Array.from({ length: labelCount }, (_, i) => {
      return branches[(start + i) % branches.length]!;
    });
  }, [branches, start, labelCount]);

  const leftRail = rotating.slice(0, DESKTOP_RAIL_COUNT);
  const rightRail = rotating.slice(
    DESKTOP_RAIL_COUNT,
    DESKTOP_RAIL_COUNT * 2,
  );
  const mobileLabels = rotating.slice(0, MOBILE_LABEL_COUNT);

  /** Nodes only along side arcs — never through the protected center text band. */
  const sideNodes = useMemo(() => {
    return branches.slice(0, compact ? 10 : 18).map((b, i) => {
      const side = i % 2 === 0 ? "left" : "right";
      const t = Math.floor(i / 2) / Math.max(Math.ceil(branches.length / 2) - 1, 1);
      const x =
        side === "left"
          ? 28 + hash01(`${b.code}:x`) * 52
          : 400 + hash01(`${b.code}:x`) * 52;
      const y = 70 + t * 230 + (hash01(`${b.code}:y`) - 0.5) * 18;
      return {
        code: b.code,
        x,
        y: Math.min(320, Math.max(48, y)),
        r: 1.6 + hash01(`${b.code}:r`) * 2.4,
        opacity: 0.22 + hash01(`${b.code}:o`) * 0.35,
      };
    });
  }, [branches, compact]);

  return (
    <div
      aria-hidden
      className="relative mx-auto w-full max-w-[460px] sm:max-w-none lg:translate-x-1"
    >
      {/* Atmosphere */}
      <div className="tf-float-a pointer-events-none absolute -top-8 right-[-6%] h-52 w-52 rounded-full bg-[#007dff]/16 blur-3xl" />
      <div className="tf-float-b pointer-events-none absolute bottom-[-4%] left-[-8%] h-44 w-44 rounded-full bg-[#003d79]/10 blur-3xl" />
      <div className="pointer-events-none absolute top-1/2 left-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#007dff]/[0.08] blur-2xl" />
      <div
        className="pointer-events-none absolute inset-4 opacity-[0.18] sm:inset-6"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, rgba(0,61,121,0.12) 1px, transparent 0)",
          backgroundSize: "16px 16px",
          maskImage:
            "radial-gradient(ellipse at 50% 45%, black 18%, transparent 72%)",
          WebkitMaskImage:
            "radial-gradient(ellipse at 50% 45%, black 18%, transparent 72%)",
        }}
      />

      {/* Background flow — behind rails & identity; never fights type */}
      <svg
        viewBox="0 0 480 360"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id="tfRailRibbon" x1="0%" y1="0%" x2="100%" y2="30%">
            <stop offset="0%" stopColor="#4eb0e5" stopOpacity="0.1" />
            <stop offset="40%" stopColor="#007dff" stopOpacity="0.42" />
            <stop offset="70%" stopColor="#003d79" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#4eb0e5" stopOpacity="0.08" />
          </linearGradient>
          <linearGradient id="tfRailTrail" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#007dff" stopOpacity="0" />
            <stop offset="45%" stopColor="#007dff" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#007dff" stopOpacity="0" />
          </linearGradient>
        </defs>

        <path
          d="M8 88 C90 42, 170 128, 240 112 C310 96, 380 52, 472 78"
          stroke="url(#tfRailTrail)"
          strokeWidth="16"
          strokeLinecap="round"
          className={compact ? "opacity-35" : undefined}
        />
        <path
          id="tf-rail-flow"
          d="M8 88 C90 42, 170 128, 240 112 C310 96, 380 52, 472 78"
          stroke="url(#tfRailRibbon)"
          strokeWidth={compact ? 2.2 : 3}
          strokeLinecap="round"
          opacity={0.85}
        />

        {!compact ? (
          <>
            <path
              d="M18 280 C95 240, 150 300, 210 285"
              stroke="#003d79"
              strokeOpacity="0.1"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
            <path
              d="M270 292 C340 275, 400 310, 465 290"
              stroke="#007dff"
              strokeOpacity="0.14"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </>
        ) : null}

        {sideNodes.map((n) => (
          <circle
            key={n.code}
            cx={n.x}
            cy={n.y}
            r={compact ? n.r * 0.7 : n.r}
            fill="#007dff"
            fillOpacity={n.opacity}
          />
        ))}

        <circle cx="352" cy="78" r="4.2" fill="#ffb81c" fillOpacity="0.95" />
        <circle
          cx="352"
          cy="78"
          r="8.5"
          stroke="#ffb81c"
          strokeOpacity="0.26"
          strokeWidth="1"
        />

        {!reduceMotion && !compact ? (
          <circle r="2.6" fill="#ffb81c" className="tf-flow-dot">
            <animateMotion dur="18s" repeatCount="indefinite">
              <mpath href="#tf-rail-flow" />
            </animateMotion>
          </circle>
        ) : null}
      </svg>

      {/* Watermark — behind identity only */}
      <p
        className="pointer-events-none absolute top-[22%] left-1/2 z-[1] -translate-x-1/2 select-none font-display text-[6.5rem] leading-none font-semibold tracking-tight text-[#003d79]/[0.045] sm:text-[8rem]"
        aria-hidden
      >
        {branchCount}
      </p>

      {/* Desktop: LEFT RAIL · CENTER · RIGHT RAIL */}
      <div className="relative z-[2] hidden min-h-[340px] grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)_minmax(0,1fr)] items-stretch gap-2 px-1 py-2 sm:grid sm:min-h-[380px] lg:min-h-[400px] lg:gap-3">
        {/* Left rail — confined to ~0–25% column */}
        <div className="flex min-w-0 flex-col justify-between py-6 pr-1">
          {leftRail.map((b) => (
            <BranchLabel
              key={`L-${batch}-${b.code}`}
              label={b.label}
              align="left"
              reduceMotion={reduceMotion}
            />
          ))}
        </div>

        {/* Protected center identity */}
        <div
          className="flex min-w-0 items-center justify-center px-1"
          data-protected-zone="area-identity"
        >
          <div className="relative w-full max-w-[250px] px-3 py-5 text-center sm:px-4 sm:py-6">
            <div
              className="pointer-events-none absolute inset-0 -z-10 rounded-[28px]"
              style={{
                background:
                  "radial-gradient(ellipse at 50% 40%, rgba(232,238,245,0.92) 0%, rgba(232,238,245,0.72) 55%, rgba(232,238,245,0.2) 100%)",
                backdropFilter: "blur(2px)",
              }}
            />
            <p className="text-[10px] font-semibold tracking-[0.22em] text-[#4eb0e5] uppercase">
              Area Network
            </p>
            <p className="mt-1.5 font-display text-[4.25rem] leading-none font-semibold tracking-tight text-[#003d79] sm:text-[4.75rem]">
              {branchCount}
            </p>
            <p className="mt-1.5 text-sm font-semibold tracking-[0.18em] text-[#007dff] uppercase">
              Branches
            </p>
            <p className="mt-3.5 text-sm font-semibold text-[#1c2b3a]">
              Area Surabaya Pemuda
            </p>
            <p className="mx-auto mt-1.5 max-w-[15rem] text-[11px] leading-relaxed text-[#5f6f7f]">
              Connected in one Transaction &amp; Funding ecosystem
            </p>
          </div>
        </div>

        {/* Right rail — confined to ~75–100% column */}
        <div className="flex min-w-0 flex-col justify-between py-6 pl-1">
          {rightRail.map((b) => (
            <BranchLabel
              key={`R-${batch}-${b.code}`}
              label={b.label}
              align="right"
              reduceMotion={reduceMotion}
            />
          ))}
        </div>
      </div>

      {/* Mobile: center identity + 3 labels below (no side rails) */}
      <div className="relative z-[2] flex flex-col items-center px-2 pt-4 pb-2 sm:hidden">
        <div
          className="relative w-full max-w-[260px] px-4 py-5 text-center"
          data-protected-zone="area-identity-mobile"
        >
          <div
            className="pointer-events-none absolute inset-0 -z-10 rounded-[26px]"
            style={{
              background:
                "radial-gradient(ellipse at 50% 40%, rgba(232,238,245,0.94) 0%, rgba(232,238,245,0.75) 58%, rgba(232,238,245,0.15) 100%)",
              backdropFilter: "blur(2px)",
            }}
          />
          <p className="text-[10px] font-semibold tracking-[0.22em] text-[#4eb0e5] uppercase">
            Area Network
          </p>
          <p className="mt-1 font-display text-[3.75rem] leading-none font-semibold tracking-tight text-[#003d79]">
            {branchCount}
          </p>
          <p className="mt-1.5 text-sm font-semibold tracking-[0.18em] text-[#007dff] uppercase">
            Branches
          </p>
          <p className="mt-3 text-sm font-semibold text-[#1c2b3a]">
            Area Surabaya Pemuda
          </p>
          <p className="mx-auto mt-1 max-w-[14rem] text-[11px] leading-relaxed text-[#5f6f7f]">
            Connected in one Transaction &amp; Funding ecosystem
          </p>
        </div>

        <div className="mt-5 grid w-full max-w-[300px] grid-cols-1 gap-2.5 px-2">
          {mobileLabels.map((b) => (
            <BranchLabel
              key={`M-${batch}-${b.code}`}
              label={b.label}
              align="left"
              reduceMotion={reduceMotion}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
