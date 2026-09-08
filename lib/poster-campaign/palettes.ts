import type { PosterPalette } from "./types";

export const POSTER_PALETTES: PosterPalette[] = [
  {
    id: "01",
    name: "Off-white Mandiri",
    bg: "#FFF8EC",
    bgAlt: "#FFEFC8",
    ink: "#002B5C",
    muted: "#5A7391",
    accent: "#007DFF",
    accent2: "#FFB81C",
    cream: "#FFFFFF",
  },
  {
    id: "02",
    name: "Cobalt Yellow",
    bg: "#0057C2",
    bgAlt: "#003D8F",
    ink: "#FFFFFF",
    muted: "#D6E8FF",
    accent: "#FFD100",
    accent2: "#FF7A1A",
    cream: "#FFF6E0",
  },
  {
    id: "03",
    name: "Warm Yellow",
    bg: "#FFD100",
    bgAlt: "#FFB81C",
    ink: "#003D79",
    muted: "#5A6F88",
    accent: "#007DFF",
    accent2: "#FFFFFF",
    cream: "#FFFFFF",
  },
  {
    id: "04",
    name: "Deep Navy",
    bg: "#001F42",
    bgAlt: "#002B5C",
    ink: "#FFFFFF",
    muted: "#9EC5F0",
    accent: "#3EC7FF",
    accent2: "#FFD100",
    cream: "#FFF8E8",
  },
  {
    id: "05",
    name: "Cream Orange",
    bg: "#FFF4E5",
    bgAlt: "#FFE0B8",
    ink: "#003D79",
    muted: "#5F7391",
    accent: "#FF7A1A",
    accent2: "#007DFF",
    cream: "#FFFFFF",
  },
  {
    id: "06",
    name: "Sky Navy",
    bg: "#4EB0E5",
    bgAlt: "#2B92C9",
    ink: "#002B5C",
    muted: "#EAF7FF",
    accent: "#FFB81C",
    accent2: "#FFFFFF",
    cream: "#FFFFFF",
  },
];

export function getPalette(id: string): PosterPalette {
  return POSTER_PALETTES.find((p) => p.id === id) || POSTER_PALETTES[0]!;
}
