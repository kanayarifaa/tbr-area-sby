import type {
  LayoutSpec,
  PosterContent,
  PosterShot,
  ResolvedPosterDesign,
  ValidationResult,
} from "./types";
import { CANVAS, MAX_PHOTOS } from "./types";

/** Split branch name into constrained lines. */
export function fitBranchName(
  name: string,
  maxLines: number,
  maxCharsPerLine: number,
): { lines: string[]; fontSize: number } {
  const clean = name.trim().replace(/\s+/g, " ") || "CABANG";
  const words = clean.split(" ");

  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (next.length > maxCharsPerLine && cur) {
      lines.push(cur);
      cur = w;
      if (lines.length >= maxLines) break;
    } else {
      cur = next;
    }
  }
  if (lines.length < maxLines && cur) lines.push(cur);
  if (lines.length === maxLines) {
    const usedWords = lines.join(" ").split(" ").length;
    if (usedWords < words.length) {
      return fitBranchNameAggressive(clean, maxLines, maxCharsPerLine);
    }
  }

  const longest = Math.max(...lines.map((l) => l.length), 1);
  let fontSize = 64;
  if (clean.length <= 8 && lines.length === 1) fontSize = 64;
  else if (longest > 20 || lines.length >= 3) fontSize = 40;
  else if (longest > 16 || lines.length === 2) fontSize = 46;
  else if (longest > 12) fontSize = 54;
  else fontSize = 64;

  fontSize = Math.max(40, fontSize);
  return { lines: lines.slice(0, maxLines), fontSize };
}

function fitBranchNameAggressive(
  name: string,
  maxLines: number,
  maxCharsPerLine: number,
): { lines: string[]; fontSize: number } {
  const words = name.split(" ");
  const target = Math.ceil(name.length / maxLines);
  const budget = Math.max(maxCharsPerLine - 2, target);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (next.length > budget && cur && lines.length < maxLines - 1) {
      lines.push(cur);
      cur = w;
    } else {
      cur = next;
    }
  }
  if (cur) lines.push(cur);
  while (lines.length > maxLines) {
    const last = lines.pop()!;
    lines[lines.length - 1] = `${lines[lines.length - 1]} ${last}`;
  }
  const longest = Math.max(...lines.map((l) => l.length), 1);
  const fontSize = Math.max(40, longest > 20 ? 40 : longest > 16 ? 46 : 50);
  return { lines, fontSize };
}

export function selectShotsForLayout(
  shots: PosterShot[],
  spec: LayoutSpec,
): PosterShot[] {
  const valid = shots.filter((s) => Boolean(s.url));
  if (valid.length === 0) return [];
  return valid.slice(0, Math.min(valid.length, spec.maxPhotos));
}

export function validatePosterLayout(opts: {
  content: PosterContent;
  familyId: string;
  shots: PosterShot[];
  branchLines: string[];
  branchFontSize: number;
  spec: LayoutSpec;
}): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!opts.content.branchName?.trim()) errors.push("branch-name-missing");
  if (!opts.content.dateLabel?.trim()) errors.push("date-missing");
  if (!opts.content.mode) errors.push("mode-missing");

  if (opts.shots.length === 0) errors.push("no-photos");
  else if (opts.shots.length < opts.spec.minPhotos) {
    warnings.push("below-min-photos");
  }
  if (opts.shots.length > opts.spec.maxPhotos) {
    errors.push("photo-count-exceeds-layout");
  }

  if (opts.branchLines.length === 0) errors.push("branch-lines-empty");
  if (opts.branchLines.length > opts.spec.maxBranchLines) {
    errors.push("branch-lines-overflow");
  }
  if (opts.branchFontSize < 40) errors.push("font-too-small");

  for (const line of opts.branchLines) {
    if (line.length > opts.spec.maxBranchCharsPerLine + 6) {
      warnings.push("long-branch-line");
    }
  }

  const titleBlock =
    120 + opts.branchLines.length * (opts.branchFontSize + 8) + 80;
  if (titleBlock > CANVAS.height * 0.42) warnings.push("title-block-tall");

  if (opts.shots.length <= 1 && opts.spec.maxPhotos >= 6) {
    warnings.push("sparse-for-grid");
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

export function validateCarousel(slides: ResolvedPosterDesign[]): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (slides.length === 0) errors.push("no-slides");
  if (slides.length > 9) warnings.push("many-slides");

  for (const slide of slides) {
    if (slide.shots.length === 0) errors.push(`empty-slide-${slide.slideIndex}`);
    if (slide.shots.length > 12) errors.push(`slide-overcrowded-${slide.slideIndex}`);
    if (!slide.branchLines.length) errors.push(`branch-missing-${slide.slideIndex}`);
  }

  const total = slides.reduce((s, d) => s + d.shots.length, 0);
  if (total > MAX_PHOTOS) errors.push("over-max-photos");

  const paletteIds = new Set(slides.map((s) => s.paletteId));
  if (paletteIds.size > 1) warnings.push("palette-inconsistent");

  return { valid: errors.length === 0, errors, warnings };
}

export function prefersLongTitleLayouts(
  name: string,
): LayoutSpecIdPrefer[] {
  if (name.length > 28)
    return ["solo-hero", "split-pair", "hero-support", "closing-highlight"];
  return [];
}

type LayoutSpecIdPrefer =
  | "solo-hero"
  | "split-pair"
  | "hero-support"
  | "closing-highlight";
