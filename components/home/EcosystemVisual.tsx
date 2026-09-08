"use client";

import { useEffect, useMemo, useState } from "react";
import { BRANCH_CODES } from "@/lib/daily-report";
import { BRANCH_INFO } from "@/lib/daily-report-branches";

type BranchItem = {
  code: string;
  name: string;
  label: string;
};

type LabelSlot = {
  id: string;
  top: string;
  left?: string;
  right?: string;
  align: "left" | "right";
  /** Desktop-only slots are hidden on compact layouts */
  desktopOnly?: boolean;
};

/** Curated, collision-safe label anchors outside the protected center. */
const DESKTOP_SLOTS: LabelSlot[] = [
  { id: "leftTop", top: "10%", left: "2%", align: "left" },
  { id: "leftMid", top: "38%", left: "0%", align: "left" },
  { id: "leftBot", top: "66%", left: "3%", align: "left" },
  { id: "rightTop", top: "12%", right: "1%", align: "right" },
  { id: "rightMid", top: "42%", right: "0%", align: "right" },
  { id: "rightBot", top: "70%", right: "4%", align: "right" },
  { id: "lower", top: "88%", left: "34%", align: "left", desktopOnly: true },
];

const MOBILE_SLOTS: LabelSlot[] = [
  { id: "m1", top: "8%", left: "2%", align: "left" },
  { id: "m2", top: "8%", right: "2%", align: "right" },
  { id: "m3", top: "88%", left: "18%", align: "left" },
];

const ROTATE_MS = 6500;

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

/**
 * Editorial “Connected Branch Landscape” — brand visual, not a network chart.
 * Labels only render in predefined safe slots that never enter the protected center.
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

  const slots = compact ? MOBILE_SLOTS : DESKTOP_SLOTS;
  const labelCount = slots.length;

  useEffect(() => {
    if (reduceMotion || branches.length === 0) return;
    const id = window.setInterval(() => {
      setBatch((b) => (b + 1) % Math.ceil(branches.length / labelCount));
    }, ROTATE_MS);
    return () => window.clearInterval(id);
  }, [branches.length, labelCount, reduceMotion]);

  const start = (batch * labelCount) % Math.max(branches.length, 1);

  const highlighted = useMemo(() => {
    if (branches.length === 0) return [];
    return Array.from({ length: labelCount }, (_, i) => {
      return branches[(start + i) % branches.length]!;
    });
  }, [branches, start, labelCount]);

  const ribbonMarkers = useMemo(() => {
    // Markers sit only along the ribbon path — not near the protected center text.
    return branches.map((b, i) => {
      const t = (i + 0.35) / Math.max(branches.length, 1);
      // Sample the main flow curve (viewBox 480×400)
      const x = 36 + t * 408 + (hash01(`${b.code}:rx`) - 0.5) * 18;
      const y =
        78 +
        Math.sin(t * Math.PI * 1.15 + 0.15) * 58 +
        t * 48 +
        (hash01(`${b.code}:ry`) - 0.5) * 14;
      return {
        code: b.code,
        x: Math.min(448, Math.max(28, x)),
        y: Math.min(210, Math.max(58, y)),
        r: 1.8 + hash01(`${b.code}:rr`) * 2.2,
      };
    });
  }, [branches]);

  return (
    <div
      aria-hidden
      className="relative mx-auto h-[300px] w-full max-w-[440px] sm:h-[370px] sm:max-w-none lg:h-[400px] lg:translate-x-1"
    >
      {/* Atmosphere — soft depth only */}
      <div className="tf-float-a pointer-events-none absolute -top-10 right-[-8%] h-56 w-56 rounded-full bg-[#007dff]/18 blur-3xl" />
      <div className="tf-float-b pointer-events-none absolute bottom-[-6%] left-[-10%] h-48 w-48 rounded-full bg-[#003d79]/12 blur-3xl" />
      <div className="pointer-events-none absolute top-[42%] left-[42%] h-36 w-36 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#007dff]/[0.09] blur-2xl" />
      <div
        className="pointer-events-none absolute inset-6 opacity-[0.22]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, rgba(0,61,121,0.11) 1px, transparent 0)",
          backgroundSize: "15px 15px",
          maskImage:
            "radial-gradient(ellipse at 55% 40%, black 20%, transparent 70%)",
          WebkitMaskImage:
            "radial-gradient(ellipse at 55% 40%, black 20%, transparent 70%)",
        }}
      />

      {/* Ultra-low watermark for editorial depth */}
      <p
        className="pointer-events-none absolute top-[18%] left-[28%] z-0 select-none font-display text-[7.5rem] leading-none font-semibold tracking-tight text-[#003d79]/[0.04] sm:text-[9rem]"
        aria-hidden
      >
        142
      </p>

      {/* ZONE B — Visual flow (behind protected copy, above atmosphere) */}
      <svg
        viewBox="0 0 480 400"
        className="absolute inset-0 z-[1] h-full w-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="tfLandscapeRibbon" x1="0%" y1="0%" x2="100%" y2="40%">
            <stop offset="0%" stopColor="#4eb0e5" stopOpacity="0.12" />
            <stop offset="35%" stopColor="#007dff" stopOpacity="0.55" />
            <stop offset="70%" stopColor="#003d79" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#4eb0e5" stopOpacity="0.1" />
          </linearGradient>
          <linearGradient id="tfLandscapeTrail" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#007dff" stopOpacity="0" />
            <stop offset="50%" stopColor="#007dff" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#007dff" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Soft trail under the main ribbon */}
        <path
          d="M20 105 C110 55, 190 145, 265 128 C340 110, 390 70, 470 95"
          stroke="url(#tfLandscapeTrail)"
          strokeWidth="18"
          strokeLinecap="round"
          className={compact ? "opacity-40" : undefined}
        />

        {/* Main expressive ribbon */}
        <path
          id="tf-landscape-flow"
          d="M20 105 C110 55, 190 145, 265 128 C340 110, 390 70, 470 95"
          stroke="url(#tfLandscapeRibbon)"
          strokeWidth={compact ? 2.4 : 3.2}
          strokeLinecap="round"
        />

        {/* Secondary paths — max 2, kept away from protected center */}
        {!compact ? (
          <>
            <path
              d="M40 300 C120 250, 180 320, 250 305"
              stroke="#003d79"
              strokeOpacity="0.12"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d="M280 318 C340 300, 390 340, 455 320"
              stroke="#007dff"
              strokeOpacity="0.16"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </>
        ) : null}

        {ribbonMarkers.map((m) => (
          <circle
            key={m.code}
            cx={m.x}
            cy={m.y}
            r={compact ? m.r * 0.75 : m.r}
            fill="#007dff"
            fillOpacity={0.28 + hash01(m.code) * 0.35}
          />
        ))}

        {/* Controlled yellow accent on the ribbon */}
        <circle cx="340" cy="108" r="4.5" fill="#ffb81c" fillOpacity="0.95" />
        <circle
          cx="340"
          cy="108"
          r="9"
          stroke="#ffb81c"
          strokeOpacity="0.28"
          strokeWidth="1"
        />

        {!reduceMotion && !compact ? (
          <circle r="2.8" fill="#ffb81c" className="tf-flow-dot">
            <animateMotion dur="18s" repeatCount="indefinite">
              <mpath href="#tf-landscape-flow" />
            </animateMotion>
          </circle>
        ) : null}
      </svg>

      {/* ZONE A — Area identity (protected, highest priority) */}
      <div
        className="absolute top-[26%] left-[22%] z-[3] w-[58%] max-w-[240px] sm:left-[26%] sm:w-[50%] sm:max-w-[250px]"
        data-protected-zone="area-identity"
      >
        {/* Soft plate so flow/markers never fight the type */}
        <div className="rounded-[22px] bg-[#e8eef5]/88 px-3 py-3 backdrop-blur-[2px] sm:px-4 sm:py-4">
          <p className="text-[10px] font-semibold tracking-[0.22em] text-[#4eb0e5] uppercase">
            Area Network
          </p>
          <p className="mt-1 font-display text-[4rem] leading-none font-semibold tracking-tight text-[#003d79] sm:text-[4.75rem]">
            {branchCount}
          </p>
          <p className="mt-1 text-sm font-semibold tracking-[0.18em] text-[#007dff] uppercase">
            Branches
          </p>
          <p className="mt-3 text-sm font-semibold text-[#1c2b3a]">
            Area Surabaya Pemuda
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-[#5f6f7f]">
            Connected in one Transaction &amp; Funding ecosystem
          </p>
        </div>
      </div>

      {/* ZONE C — Branch name clusters in safe slots only */}
      {highlighted.map((b, i) => {
        const slot = slots[i];
        if (!slot) return null;
        return (
          <div
            key={`${slot.id}-${batch}-${b.code}`}
            className={`tf-label-fade pointer-events-none absolute z-[4] flex max-w-[9rem] items-center gap-1.5 sm:max-w-[10.5rem] ${
              slot.desktopOnly ? "hidden sm:flex" : "flex"
            }`}
            style={{
              top: slot.top,
              left: slot.left,
              right: slot.right,
              justifyContent:
                slot.align === "right" ? "flex-end" : "flex-start",
              textAlign: slot.align,
            }}
          >
            <span
              className={`h-1.5 w-1.5 shrink-0 rounded-full bg-[#007dff] ${
                !reduceMotion ? "tf-node-pulse" : ""
              }`}
            />
            <span className="truncate text-[11px] font-semibold tracking-wide text-[#1c2b3a] sm:text-xs">
              {b.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
