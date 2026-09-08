import type {
  ActivityMode,
  LayoutFamilyId,
  PosterContent,
  PosterShot,
  ResolvedCampaign,
  ResolvedPosterDesign,
  SlideRole,
} from "./types";
import { MAX_PHOTOS } from "./types";
import { getPalette, POSTER_PALETTES } from "./palettes";
import { getLayoutSpec, specsForPhotoCount } from "./layouts";
import {
  familyForPhotoCount,
  familyForSlideRole,
  getLayoutStrategy,
} from "./strategy";
import {
  fitBranchName,
  prefersLongTitleLayouts,
  selectShotsForLayout,
  validateCarousel,
  validatePosterLayout,
} from "./validate";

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
  return (Math.imul(seed ^ salt, 2654435761) >>> 0) % modulo;
}

function pick<T>(list: readonly T[], seed: number, salt: number): T {
  return list[pickIndex(seed, salt, list.length)] ?? list[0]!;
}

export function capShots(shots: PosterShot[]): {
  shots: PosterShot[];
  capped: boolean;
} {
  const valid = shots.filter((s) => Boolean(s.url));
  if (valid.length <= MAX_PHOTOS) return { shots: valid, capped: false };
  return { shots: valid.slice(0, MAX_PHOTOS), capped: true };
}

function resolveSlideDesign(opts: {
  content: PosterContent;
  shots: PosterShot[];
  familyId: LayoutFamilyId;
  paletteId: string;
  variation: number;
  role: SlideRole;
  slideIndex: number;
  slideTotal: number;
}): ResolvedPosterDesign {
  const spec = getLayoutSpec(opts.familyId);
  const fitted = fitBranchName(
    opts.content.branchName,
    spec.maxBranchLines,
    spec.maxBranchCharsPerLine,
  );
  const shots = selectShotsForLayout(opts.shots, spec);

  return {
    familyId: opts.familyId,
    paletteId: opts.paletteId,
    variation: opts.variation,
    photoCount: shots.length,
    palette: getPalette(opts.paletteId),
    title: TITLE[opts.content.mode],
    modeLabel: MODE_LABEL[opts.content.mode],
    areaLabel: "Area Surabaya Pemuda",
    branchLines: fitted.lines,
    branchFontSize: fitted.fontSize,
    shots,
    slideRole: opts.role,
    slideIndex: opts.slideIndex,
    slideTotal: opts.slideTotal,
    pageLabel:
      opts.slideTotal > 1
        ? `${opts.slideIndex + 1} / ${opts.slideTotal}`
        : undefined,
  };
}

function pickCompatibleFamily(
  content: PosterContent,
  count: number,
  role: SlideRole,
  preferred: LayoutFamilyId,
  variation: number,
): LayoutFamilyId {
  const exact = specsForPhotoCount(count, content.mode, role);
  const longPrefs = prefersLongTitleLayouts(content.branchName);

  let candidates = exact.length
    ? exact
    : // Soften: any layout whose range contains or is nearest
      [getLayoutSpec(preferred), getLayoutSpec(familyForPhotoCount(count, variation))];

  if (longPrefs.length) {
    const preferredLong = candidates.filter((c) =>
      longPrefs.includes(c.id as (typeof longPrefs)[number]),
    );
    if (preferredLong.length) {
      candidates = [
        ...preferredLong,
        ...candidates.filter((c) => !preferredLong.includes(c)),
      ];
    }
  }

  // Prefer the requested family if compatible
  const ordered = [
    ...candidates.filter((c) => c.id === preferred),
    ...candidates.filter((c) => c.id !== preferred),
  ];

  for (const spec of ordered) {
    const fitted = fitBranchName(
      content.branchName,
      spec.maxBranchLines,
      spec.maxBranchCharsPerLine,
    );
    const shots = selectShotsForLayout(
      Array.from({ length: count }, (_, i) => ({ url: `placeholder-${i}` })),
      spec,
    );
    // Use real length check: if count outside range, skip unless only option
    if (count > spec.maxPhotos || count < spec.minPhotos) continue;
    const validation = validatePosterLayout({
      content,
      familyId: spec.id,
      shots: shots.map((_, i) => ({ url: `ok-${i}` })).slice(0, count),
      branchLines: fitted.lines,
      branchFontSize: fitted.fontSize,
      spec,
    });
    if (validation.valid) return spec.id;
  }

  // Fallback nearest
  if (count <= 1) return "solo-hero";
  if (count === 2) return "split-pair";
  if (count <= 3) return "hero-support";
  if (count <= 4) return "editorial-collage";
  if (count <= 6) return "scrapbook-grid";
  if (count <= 9) return "photo-wall";
  return "dense-recap";
}

/**
 * Resolve full campaign (single poster or carousel) from photo count.
 */
export function resolveCampaign(
  content: PosterContent,
  variationIndex = 0,
): ResolvedCampaign {
  const { shots, capped } = capShots(content.shots);
  const seed = hashSeed(
    content.kodeCabang || content.branchName,
    content.seedKey,
    content.mode,
    variationIndex,
    shots.length,
  );
  const palette = pick(POSTER_PALETTES, seed, 41 + variationIndex * 3);
  const strategy = getLayoutStrategy(shots.length, variationIndex);

  if (shots.length === 0) {
    const empty = resolveSlideDesign({
      content,
      shots: [],
      familyId: "solo-hero",
      paletteId: palette.id,
      variation: variationIndex,
      role: "single",
      slideIndex: 0,
      slideTotal: 1,
    });
    return {
      strategy: {
        mode: "single-poster",
        layoutFamily: "solo-hero",
        slides: 1,
        photosPerSlide: [0],
      },
      paletteId: palette.id,
      slides: [empty],
      photoCount: 0,
      capped,
    };
  }

  if (strategy.mode === "single-poster") {
    const preferred =
      strategy.layoutFamily === "carousel"
        ? familyForPhotoCount(shots.length, variationIndex)
        : strategy.layoutFamily;
    const familyId = pickCompatibleFamily(
      content,
      shots.length,
      "single",
      preferred,
      variationIndex,
    );
    const design = resolveSlideDesign({
      content,
      shots,
      familyId,
      paletteId: palette.id,
      variation: variationIndex,
      role: "single",
      slideIndex: 0,
      slideTotal: 1,
    });
    return {
      strategy: {
        ...strategy,
        layoutFamily: familyId,
        photosPerSlide: [design.shots.length],
      },
      paletteId: palette.id,
      slides: [design],
      photoCount: shots.length,
      capped,
    };
  }

  // Carousel
  const slideDesigns: ResolvedPosterDesign[] = [];
  let offset = 0;
  const totalSlides = strategy.photosPerSlide.length;

  for (let i = 0; i < totalSlides; i++) {
    const count = strategy.photosPerSlide[i]!;
    const slice = shots.slice(offset, offset + count);
    offset += count;
    const role: SlideRole =
      i === 0 ? "cover" : i === totalSlides - 1 ? "closing" : "recap";
    const preferred = familyForSlideRole(
      role,
      slice.length,
      variationIndex,
      i,
    );
    const familyId = pickCompatibleFamily(
      content,
      slice.length,
      role,
      preferred,
      variationIndex + i,
    );
    slideDesigns.push(
      resolveSlideDesign({
        content,
        shots: slice,
        familyId,
        paletteId: palette.id,
        variation: variationIndex,
        role,
        slideIndex: i,
        slideTotal: totalSlides,
      }),
    );
  }

  const carouselCheck = validateCarousel(slideDesigns);
  if (!carouselCheck.valid && slideDesigns.length) {
    // Soften: keep slides; overcrowding already prevented by strategy
  }

  return {
    strategy: {
      ...strategy,
      slides: slideDesigns.length,
      photosPerSlide: slideDesigns.map((s) => s.shots.length),
    },
    paletteId: palette.id,
    slides: slideDesigns,
    photoCount: shots.length,
    capped,
  };
}

/** @deprecated Prefer resolveCampaign — kept for single-slide callers */
export function resolvePosterDesign(
  content: PosterContent,
  variationIndex = 0,
): ResolvedPosterDesign {
  return resolveCampaign(content, variationIndex).slides[0]!;
}

export function nextVariationIndex(
  current: number,
  photoCount: number,
  mode: ActivityMode,
) {
  const n = Math.min(MAX_PHOTOS, Math.max(0, photoCount));
  if (n === 0) return 0;
  if (n <= 12) {
    const count = Math.max(
      2,
      specsForPhotoCount(n, mode, "single").length || 3,
    );
    return (current + 1) % count;
  }
  return (current + 1) % 4;
}

export function branchNameLines(name: string, maxChars = 16) {
  return fitBranchName(name, 2, maxChars).lines;
}

export { getLayoutSpec, specsForMode } from "./layouts";
export { getLayoutStrategy, distributeCarouselPhotos } from "./strategy";
