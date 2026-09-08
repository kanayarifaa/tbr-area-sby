"use client";

import { useEffect, useMemo, useState } from "react";
import { BRANCH_CODES } from "@/lib/daily-report";
import { BRANCH_INFO } from "@/lib/daily-report-branches";

const CX = 240;
const CY = 198;

type ClusterId = "sbyA" | "sbyB" | "sbyC" | "mojo" | "jombang";

const CLUSTER_HUBS: Record<ClusterId, { x: number; y: number }> = {
  sbyA: { x: 168, y: 118 },
  sbyB: { x: 338, y: 138 },
  sbyC: { x: 302, y: 288 },
  mojo: { x: 112, y: 268 },
  jombang: { x: 148, y: 332 },
};

type BranchNode = {
  code: string;
  name: string;
  label: string;
  cluster: ClusterId;
  x: number;
  y: number;
  hubX: number;
  hubY: number;
};

function hash01(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

function shortenBranchLabel(name: string) {
  return name.replace(/^SURABAYA\s+/i, "").trim();
}

function clusterFor(code: string, name: string): ClusterId {
  if (name.startsWith("JOMBANG")) return "jombang";
  if (name.startsWith("MOJOKERTO") || name === "MOJOSARI") return "mojo";
  const bucket = Math.floor(hash01(code) * 3);
  return bucket === 0 ? "sbyA" : bucket === 1 ? "sbyB" : "sbyC";
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

/** Build one node per branch from the shared master data. */
function buildBranchNodes(): BranchNode[] {
  return BRANCH_CODES.map((code) => {
    const name = BRANCH_INFO[code]?.name || code;
    const cluster = clusterFor(code, name);
    const hub = CLUSTER_HUBS[cluster];
    const angle = hash01(`${code}:a`) * Math.PI * 2;
    const radius = 16 + hash01(`${code}:r`) * 48;
    const jitterX = (hash01(`${code}:jx`) - 0.5) * 14;
    const jitterY = (hash01(`${code}:jy`) - 0.5) * 14;
    const x = clamp(hub.x + Math.cos(angle) * radius + jitterX, 28, 452);
    const y = clamp(hub.y + Math.sin(angle) * radius + jitterY, 28, 372);
    return {
      code,
      name,
      label: shortenBranchLabel(name),
      cluster,
      x,
      y,
      hubX: hub.x,
      hubY: hub.y,
    };
  });
}

function curvedPath(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  bend = 0.22,
) {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const cx = mx - dy * bend;
  const cy = my + dx * bend;
  return `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

const LABEL_BATCH = 5;
const ROTATE_MS = 5500;

/**
 * Decorative Area–branch network.
 * Nodes = every BRANCH_CODES entry. Labels rotate through that same list.
 */
export function EcosystemVisual() {
  const nodes = useMemo(() => buildBranchNodes(), []);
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

  useEffect(() => {
    if (reduceMotion || nodes.length === 0) return;
    const id = window.setInterval(() => {
      setBatch((b) => (b + 1) % Math.ceil(nodes.length / LABEL_BATCH));
    }, ROTATE_MS);
    return () => window.clearInterval(id);
  }, [nodes.length, reduceMotion]);

  const labelCount = compact ? 3 : LABEL_BATCH;
  const start = (batch * LABEL_BATCH) % nodes.length;
  const labeled = useMemo(() => {
    const picked: BranchNode[] = [];
    for (let i = 0; i < labelCount; i++) {
      picked.push(nodes[(start + i) % nodes.length]!);
    }
    return picked;
  }, [nodes, start, labelCount]);

  const labeledCodes = useMemo(
    () => new Set(labeled.map((n) => n.code)),
    [labeled],
  );

  const activePaths = useMemo(() => {
    const paths: { id: string; d: string; strong: boolean }[] = [];
    // Always a few structural hub→center links (subtle)
    (Object.keys(CLUSTER_HUBS) as ClusterId[]).forEach((id, i) => {
      const hub = CLUSTER_HUBS[id];
      paths.push({
        id: `hub-${id}`,
        d: curvedPath(hub.x, hub.y, CX, CY, 0.12 + i * 0.02),
        strong: false,
      });
    });
    // Highlighted branches: node→hub (+ hub already to center)
    for (const n of labeled) {
      paths.push({
        id: `n-${n.code}`,
        d: curvedPath(n.x, n.y, n.hubX, n.hubY, 0.18),
        strong: true,
      });
      paths.push({
        id: `h-${n.code}`,
        d: curvedPath(n.hubX, n.hubY, CX, CY, 0.14),
        strong: true,
      });
    }
    // A few neighbor links among labeled set for organic density
    for (let i = 0; i < labeled.length - 1; i++) {
      const a = labeled[i]!;
      const b = labeled[i + 1]!;
      if (a.cluster === b.cluster) {
        paths.push({
          id: `p-${a.code}-${b.code}`,
          d: curvedPath(a.x, a.y, b.x, b.y, 0.2),
          strong: true,
        });
      }
    }
    return paths.slice(0, compact ? 8 : 12);
  }, [labeled, compact]);

  const flowTargets = labeled.slice(0, 2);

  return (
    <div
      aria-hidden
      className="relative mx-auto h-[280px] w-full max-w-[420px] sm:h-[340px] sm:max-w-none lg:h-[380px] lg:translate-x-2"
    >
      <div className="tf-float-a pointer-events-none absolute -top-10 -right-8 h-48 w-48 rounded-full bg-[#007dff]/12 blur-3xl" />
      <div className="tf-float-b pointer-events-none absolute -bottom-8 left-0 h-40 w-40 rounded-full bg-[#003d79]/[0.08] blur-3xl" />
      <div
        className="pointer-events-none absolute inset-8 rounded-full opacity-[0.28]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, rgba(0,61,121,0.08) 1px, transparent 0)",
          backgroundSize: "16px 16px",
          maskImage:
            "radial-gradient(ellipse at center, black 30%, transparent 75%)",
          WebkitMaskImage:
            "radial-gradient(ellipse at center, black 30%, transparent 75%)",
        }}
      />

      <svg
        viewBox="0 0 480 400"
        className="absolute inset-0 h-full w-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="tfNetStroke" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#003d79" stopOpacity="0.12" />
            <stop offset="50%" stopColor="#007dff" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#4eb0e5" stopOpacity="0.18" />
          </linearGradient>
        </defs>

        {/* Faint permanent mesh: every node → its cluster hub */}
        {nodes.map((n) => (
          <path
            key={`mesh-${n.code}`}
            d={curvedPath(n.x, n.y, n.hubX, n.hubY, 0.16)}
            stroke="#007dff"
            strokeOpacity={0.06}
            strokeWidth={0.9}
            strokeLinecap="round"
          />
        ))}

        {/* Active highlighted paths */}
        {activePaths.map((p) => (
          <path
            key={p.id}
            id={p.strong ? `tf-active-${p.id}` : undefined}
            d={p.d}
            stroke="url(#tfNetStroke)"
            strokeOpacity={p.strong ? 0.7 : 0.22}
            strokeWidth={p.strong ? 1.35 : 1}
            strokeLinecap="round"
            className="transition-opacity duration-700"
          />
        ))}

        {/* Cluster hub soft points */}
        {(Object.entries(CLUSTER_HUBS) as [ClusterId, { x: number; y: number }][]).map(
          ([id, hub]) => (
            <circle
              key={id}
              cx={hub.x}
              cy={hub.y}
              r={3.2}
              fill="#4eb0e5"
              fillOpacity={0.35}
            />
          ),
        )}

        {/* All branch nodes */}
        {nodes.map((n) => {
          const active = labeledCodes.has(n.code);
          return (
            <g key={n.code}>
              <circle
                cx={n.x}
                cy={n.y}
                r={active ? 5.5 : 2.6 + hash01(n.code) * 1.6}
                fill={active ? "#007dff" : "#4eb0e5"}
                fillOpacity={active ? 0.95 : 0.35 + hash01(`${n.code}:o`) * 0.25}
                className={
                  active && !reduceMotion ? "tf-node-pulse" : undefined
                }
              />
              {active ? (
                <circle
                  cx={n.x}
                  cy={n.y}
                  r={9}
                  stroke="#007dff"
                  strokeOpacity={0.22}
                  strokeWidth={1}
                />
              ) : null}
            </g>
          );
        })}

        {/* Area center */}
        <circle cx={CX} cy={CY} r={18} fill="#003d79" fillOpacity={0.08} />
        <circle cx={CX} cy={CY} r={9.5} fill="#003d79" />
        <circle
          cx={CX}
          cy={CY}
          r={14}
          stroke="#003d79"
          strokeOpacity={0.28}
          strokeWidth={1.2}
        />
        <text
          x={CX}
          y={CY - 22}
          textAnchor="middle"
          fill="#003d79"
          fillOpacity={0.72}
          fontSize={7.5}
          fontFamily="var(--font-jakarta), ui-sans-serif, system-ui, sans-serif"
          fontWeight={600}
          letterSpacing="0.14em"
        >
          AREA 142
        </text>

        {/* Rotating branch labels */}
        {labeled.map((n) => {
          const above = n.y < CY;
          const tx = clamp(n.x + (n.x < CX ? -4 : 4), 40, 440);
          const ty = above ? n.y - 12 : n.y + 16;
          return (
            <text
              key={`label-${n.code}`}
              x={tx}
              y={ty}
              textAnchor={n.x < CX ? "end" : "start"}
              fill="#5f6f7f"
              fillOpacity={0.72}
              fontSize={6.2}
              fontFamily="var(--font-jakarta), ui-sans-serif, system-ui, sans-serif"
              letterSpacing="0.06em"
              className="tf-label-fade"
            >
              {n.label.length > 22 ? `${n.label.slice(0, 20)}…` : n.label}
            </text>
          );
        })}

        {/* Slow flow dots on first strong path segments */}
        {!reduceMotion &&
          flowTargets.map((n, i) => (
            <circle
              key={`flow-${n.code}`}
              r={i === 0 ? 2.8 : 2.2}
              fill={i === 0 ? "#ffb81c" : "#007dff"}
              className="tf-flow-dot"
            >
              <animateMotion
                dur={`${14 + i * 4}s`}
                begin={`${i * 1.5}s`}
                repeatCount="indefinite"
                path={curvedPath(n.x, n.y, CX, CY, 0.16)}
              />
            </circle>
          ))}
      </svg>
    </div>
  );
}
