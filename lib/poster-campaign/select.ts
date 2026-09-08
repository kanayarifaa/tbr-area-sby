import type {
  ActivityMode,
  LayoutFamilyId,
  PosterContent,
  PosterDesignSpec,
  ResolvedPosterDesign,
} from "./types";
import { getPalette, POSTER_PALETTES } from "./palettes";

export const FAMILIES: LayoutFamilyId[] = [
  "scrapbook-diary",
  "bold-cutout",
  "colorful-fb",
  "magazine-collage",
  "photo-wall",
  "torn-paper",
  "big-type",
  "playful-geometric",
  "photo-strip",
  "organic-collage",
  "social-campaign",
  "doodle-diary",
  "full-bleed-hero",
  "modular-feed",
  "experimental-poster",
];

const MODE_BIAS: Record<ActivityMode, LayoutFamilyId[]> = {
  harian: [
    "scrapbook-diary",
    "photo-wall",
    "doodle-diary",
    "photo-strip",
    "organic-collage",
    "torn-paper",
    "modular-feed",
    "colorful-fb",
  ],
  periode: [
    "magazine-collage",
    "social-campaign",
    "bold-cutout",
    "playful-geometric",
    "photo-wall",
    "big-type",
    "experimental-poster",
    "modular-feed",
  ],
  bulanan: [
    "full-bleed-hero",
    "bold-cutout",
    "social-campaign",
    "big-type",
    "experimental-poster",
    "magazine-collage",
    "colorful-fb",
    "playful-geometric",
  ],
};

const TITLE: Record<ActivityMode, string> = {
  harian: "Daily Merchant Activity",
  periode: "Merchant Activity Recap",
  bulanan: "Monthly Merchant Highlights",
};

const MODE_LABEL: Record<ActivityMode, string> = {
  harian: "HARIAN",
  periode: "PERIODE",
  bulanan: "BULANAN",
};

export function hashSeed(...parts: Array<string | number>): number {
  let h = 2166136261;
  for (const part of parts) {
    const s = String(part);
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    h ^= 0xff;
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function pickIndex(seed: number, salt: number, modulo: number) {
  if (modulo <= 0) return 0;
  return (seed + Math.imul(salt, 2654435761)) % modulo;
}

function pick<T>(list: readonly T[], seed: number, salt: number): T {
  return list[pickIndex(seed, salt, list.length)]!;
}

export function resolvePosterDesign(
  content: PosterContent,
  variationIndex = 0,
): ResolvedPosterDesign {
  const seed = hashSeed(
    content.kodeCabang || content.branchName,
    content.seedKey,
    content.mode,
    variationIndex,
  );

  const biased = MODE_BIAS[content.mode];
  const branchShift = hashSeed(content.kodeCabang, "shift") % biased.length;
  const pool = [
    ...biased.slice(branchShift),
    ...biased.slice(0, branchShift),
    ...FAMILIES.filter((f) => !biased.includes(f)),
  ];

  const familyId =
    pool[(pickIndex(seed, 17, pool.length) + variationIndex * 3) % pool.length]!;

  const palette = pick(
    POSTER_PALETTES,
    seed,
    31 + variationIndex * 5 + hashSeed(content.branchName) % 9,
  );

  const rotatePool = [-4, -2, 2, 4, -3, 3, 0, -1, 1];
  const rotateSet = [
    pick(rotatePool, seed, 41),
    pick(rotatePool, seed, 43),
    pick(rotatePool, seed, 47),
    pick(rotatePool, seed, 53),
    pick(rotatePool, seed, 59),
    pick(rotatePool, seed, 61),
  ];

  const doodleSet = pick(
    ["stars", "arrows", "tape", "mixed"] as const,
    seed,
    71,
  );

  const spec: PosterDesignSpec = {
    familyId,
    paletteId: palette.id,
    variation: variationIndex,
    density: content.mode === "harian" ? 2 : 1,
    rotateSet,
    doodleSet,
  };

  return {
    ...spec,
    palette: getPalette(palette.id),
    title: TITLE[content.mode],
    modeLabel: MODE_LABEL[content.mode],
    areaLabel: "Area Surabaya Pemuda",
  };
}

export function nextVariationIndex(current: number) {
  return (current + 1) % FAMILIES.length;
}

export function branchNameLines(name: string, maxChars = 15): string[] {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return ["CABANG"];
  if (name.length <= maxChars) return [name];
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (next.length > maxChars && cur) {
      lines.push(cur);
      cur = w;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 4);
}
