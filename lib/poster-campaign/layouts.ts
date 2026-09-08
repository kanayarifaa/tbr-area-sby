import type { ActivityMode, LayoutFamilyId, LayoutSpec, SlideRole } from "./types";

export const LAYOUT_SPECS: LayoutSpec[] = [
  {
    id: "solo-hero",
    modes: ["harian", "periode", "bulanan"],
    minPhotos: 1,
    maxPhotos: 1,
    maxBranchLines: 3,
    maxBranchCharsPerLine: 18,
    roles: ["single", "cover", "closing"],
    decorationBudget: { shapes: 2, doodles: 1, stickers: 0 },
  },
  {
    id: "split-pair",
    modes: ["harian", "periode", "bulanan"],
    minPhotos: 2,
    maxPhotos: 2,
    maxBranchLines: 3,
    maxBranchCharsPerLine: 18,
    roles: ["single", "cover", "closing"],
    decorationBudget: { shapes: 2, doodles: 1, stickers: 0 },
  },
  {
    id: "hero-support",
    modes: ["harian", "periode", "bulanan"],
    minPhotos: 1,
    maxPhotos: 3,
    maxBranchLines: 3,
    maxBranchCharsPerLine: 18,
    roles: ["single", "cover", "closing"],
    decorationBudget: { shapes: 1, doodles: 2, stickers: 1 },
  },
  {
    id: "editorial-collage",
    modes: ["harian", "periode", "bulanan"],
    minPhotos: 3,
    maxPhotos: 4,
    maxBranchLines: 2,
    maxBranchCharsPerLine: 18,
    roles: ["single", "cover", "recap", "closing"],
    decorationBudget: { shapes: 2, doodles: 2, stickers: 1 },
  },
  {
    id: "scrapbook-grid",
    modes: ["harian", "periode", "bulanan"],
    minPhotos: 4,
    maxPhotos: 6,
    maxBranchLines: 2,
    maxBranchCharsPerLine: 18,
    roles: ["single", "recap", "closing"],
    decorationBudget: { shapes: 2, doodles: 2, stickers: 1 },
  },
  {
    id: "photo-wall",
    modes: ["harian", "periode", "bulanan"],
    minPhotos: 6,
    maxPhotos: 9,
    maxBranchLines: 2,
    maxBranchCharsPerLine: 16,
    roles: ["single", "recap"],
    decorationBudget: { shapes: 1, doodles: 1, stickers: 0 },
  },
  {
    id: "dense-recap",
    modes: ["harian", "periode", "bulanan"],
    minPhotos: 8,
    maxPhotos: 12,
    maxBranchLines: 2,
    maxBranchCharsPerLine: 16,
    roles: ["single", "recap"],
    decorationBudget: { shapes: 1, doodles: 0, stickers: 0 },
  },
  {
    id: "closing-highlight",
    modes: ["harian", "periode", "bulanan"],
    minPhotos: 2,
    maxPhotos: 5,
    maxBranchLines: 3,
    maxBranchCharsPerLine: 18,
    roles: ["closing", "single", "cover"],
    decorationBudget: { shapes: 2, doodles: 1, stickers: 1 },
  },
];

export function specsForMode(mode: ActivityMode): LayoutSpec[] {
  return LAYOUT_SPECS.filter((s) => s.modes.includes(mode));
}

export function getLayoutSpec(id: LayoutFamilyId): LayoutSpec {
  return LAYOUT_SPECS.find((s) => s.id === id) || LAYOUT_SPECS[0]!;
}

export function specsForPhotoCount(
  count: number,
  mode: ActivityMode,
  role: SlideRole = "single",
): LayoutSpec[] {
  return specsForMode(mode).filter(
    (s) =>
      s.roles.includes(role) &&
      count >= s.minPhotos &&
      count <= s.maxPhotos,
  );
}

/** Soft global guidance — hard cap is MAX_PHOTOS. */
export const MODE_PHOTO_CAP: Record<ActivityMode, { min: number; max: number }> =
  {
    harian: { min: 1, max: 50 },
    periode: { min: 1, max: 50 },
    bulanan: { min: 1, max: 50 },
  };
