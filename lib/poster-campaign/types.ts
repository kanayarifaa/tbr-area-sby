export type ActivityMode = "harian" | "periode" | "bulanan";

export type PosterPalette = {
  id: string;
  name: string;
  bg: string;
  bgAlt: string;
  ink: string;
  muted: string;
  accent: string;
  accent2: string;
  cream: string;
};

export type LayoutFamilyId =
  | "solo-hero"
  | "split-pair"
  | "hero-support"
  | "editorial-collage"
  | "scrapbook-grid"
  | "photo-wall"
  | "dense-recap"
  | "closing-highlight";

export type SlideRole = "single" | "cover" | "recap" | "closing";

export type PosterShot = {
  /** Stable identity for crop persistence across add/remove/reflow */
  id?: string;
  url: string;
  time?: string;
};

export type PosterContent = {
  mode: ActivityMode;
  branchName: string;
  kodeCabang: string;
  seedKey: string;
  dateLabel: string;
  shots: PosterShot[];
};

export type LayoutSpec = {
  id: LayoutFamilyId;
  modes: ActivityMode[];
  minPhotos: number;
  maxPhotos: number;
  maxBranchLines: number;
  maxBranchCharsPerLine: number;
  roles: SlideRole[];
  decorationBudget: {
    shapes: number;
    doodles: number;
    stickers: number;
  };
};

export type LayoutStrategy = {
  mode: "single-poster" | "carousel";
  layoutFamily: LayoutFamilyId | "carousel";
  slides: number;
  photosPerSlide: number[];
};

export type PosterDesignSpec = {
  familyId: LayoutFamilyId;
  paletteId: string;
  variation: number;
  photoCount: number;
};

export type ResolvedPosterDesign = PosterDesignSpec & {
  palette: PosterPalette;
  title: string;
  modeLabel: string;
  areaLabel: string;
  branchLines: string[];
  branchFontSize: number;
  shots: PosterShot[];
  slideRole: SlideRole;
  pageLabel?: string;
  slideIndex: number;
  slideTotal: number;
};

export type ResolvedCampaign = {
  strategy: LayoutStrategy;
  paletteId: string;
  slides: ResolvedPosterDesign[];
  photoCount: number;
  capped: boolean;
};

export type ValidationResult = {
  valid: boolean;
  errors: string[];
  warnings: string[];
};

export const CANVAS = {
  width: 1080,
  height: 1350,
  safe: 72,
} as const;

export const MAX_PHOTOS = 50;
export const SINGLE_POSTER_MAX = 12;
