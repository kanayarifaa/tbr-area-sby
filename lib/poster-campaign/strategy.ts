import type { LayoutFamilyId, LayoutStrategy } from "./types";
import { MAX_PHOTOS, SINGLE_POSTER_MAX } from "./types";

/** Pick best single-poster family for an exact photo count. */
export function familyForPhotoCount(
  count: number,
  variation = 0,
): LayoutFamilyId {
  const n = Math.max(0, count);
  const options: LayoutFamilyId[] =
    n <= 0
      ? ["solo-hero"]
      : n === 1
        ? ["solo-hero", "hero-support"]
        : n === 2
          ? ["split-pair", "closing-highlight", "hero-support"]
          : n === 3
            ? ["hero-support", "editorial-collage", "closing-highlight"]
            : n === 4
              ? ["editorial-collage", "scrapbook-grid", "closing-highlight"]
              : n <= 6
                ? ["scrapbook-grid", "photo-wall", "editorial-collage"]
                : n <= 9
                  ? ["photo-wall", "dense-recap", "scrapbook-grid"]
                  : ["dense-recap", "photo-wall"];

  return options[variation % options.length]!;
}

export function familyForSlideRole(
  role: "cover" | "recap" | "closing",
  count: number,
  variation: number,
  slideIndex: number,
): LayoutFamilyId {
  if (role === "cover") {
    if (count <= 1) return "solo-hero";
    if (count === 2) return variation % 2 === 0 ? "split-pair" : "hero-support";
    if (count === 3) return "hero-support";
    return "editorial-collage";
  }
  if (role === "closing") {
    if (count <= 1) return "solo-hero";
    if (count === 2) return "split-pair";
    if (count <= 5) return slideIndex % 2 === 0 ? "closing-highlight" : "scrapbook-grid";
    return "scrapbook-grid";
  }
  // recap
  if (count <= 4) return "editorial-collage";
  if (count <= 6) return "scrapbook-grid";
  if (count <= 9) return "photo-wall";
  return "dense-recap";
}

/**
 * Hierarchical carousel distribution.
 * Cover: 1–3, middle: 5–8, closing: 2–6. Never >8 per slide.
 */
export function distributeCarouselPhotos(photoCount: number): number[] {
  const n = Math.min(MAX_PHOTOS, Math.max(0, photoCount));
  if (n <= 0) return [0];
  if (n <= SINGLE_POSTER_MAX) return [n];

  const maxPer = 8;
  let slides: number;
  if (n >= 36) slides = Math.min(9, Math.max(6, Math.ceil(n / 6.5)));
  else if (n >= 21) slides = Math.min(6, Math.max(4, Math.ceil(n / 7)));
  else slides = Math.min(4, Math.max(2, Math.ceil(n / 7)));

  // Ensure we don't exceed maxPer * slides
  while (slides * maxPer < n) slides += 1;
  slides = Math.min(9, slides);

  const result = new Array(slides).fill(0) as number[];

  // Cover: fewer, stronger
  let cover = n >= 21 ? 3 : n >= 15 ? 3 : 2;
  cover = Math.min(3, Math.max(1, cover));
  // Closing: clean closer
  let closing = n >= 36 ? 4 : n >= 21 ? 4 : 3;
  closing = Math.min(6, Math.max(2, closing));

  if (slides === 2) {
    cover = Math.min(3, Math.max(1, Math.floor(n * 0.35)));
    result[0] = cover;
    result[1] = n - cover;
    return clampSlideSizes(result, maxPer);
  }

  // Leave room for middle slides
  const midSlots = slides - 2;
  const minMid = 5 * midSlots;
  const maxMid = maxPer * midSlots;
  while (n - cover - closing < minMid && closing > 2) closing -= 1;
  while (n - cover - closing < minMid && cover > 1) cover -= 1;
  while (n - cover - closing > maxMid && closing < 6) closing += 1;
  while (n - cover - closing > maxMid && cover < 3) cover += 1;

  result[0] = cover;
  result[slides - 1] = closing;
  let rem = n - cover - closing;

  if (rem < 0) {
    // Degenerate: equal split
    const base = Math.floor(n / slides);
    let extra = n % slides;
    for (let i = 0; i < slides; i++) {
      result[i] = base + (extra > 0 ? 1 : 0);
      if (extra > 0) extra -= 1;
    }
    return clampSlideSizes(result, maxPer);
  }

  const base = Math.floor(rem / midSlots);
  let extra = rem % midSlots;
  for (let i = 1; i < slides - 1; i++) {
    result[i] = base + (extra > 0 ? 1 : 0);
    if (extra > 0) extra -= 1;
  }

  return clampSlideSizes(result, maxPer);
}

function clampSlideSizes(sizes: number[], maxPer: number): number[] {
  const out = [...sizes];
  // Push overflow forward/back until all <= maxPer
  for (let pass = 0; pass < 20; pass++) {
    let changed = false;
    for (let i = 0; i < out.length; i++) {
      if (out[i]! <= maxPer) continue;
      const overflow = out[i]! - maxPer;
      out[i] = maxPer;
      const target = i + 1 < out.length ? i + 1 : i - 1;
      if (target >= 0 && target < out.length) {
        out[target]! += overflow;
        changed = true;
      }
    }
    if (!changed) break;
  }
  // If still over, add slides
  while (out.some((s) => s > maxPer)) {
    const idx = out.findIndex((s) => s > maxPer);
    const overflow = out[idx]! - maxPer;
    out[idx] = maxPer;
    out.splice(idx + 1, 0, overflow);
  }
  return out.filter((s) => s > 0);
}

export function getLayoutStrategy(
  photoCount: number,
  variation = 0,
): LayoutStrategy {
  const n = Math.min(MAX_PHOTOS, Math.max(0, photoCount));

  if (n <= SINGLE_POSTER_MAX) {
    const layoutFamily = familyForPhotoCount(n, variation);
    return {
      mode: "single-poster",
      layoutFamily,
      slides: 1,
      photosPerSlide: [n],
    };
  }

  const photosPerSlide = distributeCarouselPhotos(n);
  return {
    mode: "carousel",
    layoutFamily: "carousel",
    slides: photosPerSlide.length,
    photosPerSlide,
  };
}
