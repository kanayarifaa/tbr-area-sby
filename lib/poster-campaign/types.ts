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
  tape: string;
};

export type LayoutFamilyId =
  | "scrapbook-diary"
  | "bold-cutout"
  | "colorful-fb"
  | "magazine-collage"
  | "photo-wall"
  | "torn-paper"
  | "big-type"
  | "playful-geometric"
  | "photo-strip"
  | "organic-collage"
  | "social-campaign"
  | "doodle-diary"
  | "full-bleed-hero"
  | "modular-feed"
  | "experimental-poster";

export type PosterDesignSpec = {
  familyId: LayoutFamilyId;
  paletteId: string;
  variation: number;
  density: 1 | 2;
  rotateSet: number[];
  doodleSet: "stars" | "arrows" | "tape" | "mixed";
};

export type PosterShot = {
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

export type ResolvedPosterDesign = PosterDesignSpec & {
  palette: PosterPalette;
  title: string;
  modeLabel: string;
  areaLabel: string;
};
