import type { PosterPalette } from "@/lib/poster-campaign/types";

export function DoodleLayer({
  palette,
  set,
}: {
  palette: PosterPalette;
  set: "stars" | "arrows" | "tape" | "mixed";
}) {
  return (
    <svg
      aria-hidden
      className="pointer-events-none absolute inset-0 z-[5] h-full w-full"
      viewBox="0 0 1080 1350"
      fill="none"
    >
      {(set === "stars" || set === "mixed") && (
        <>
          <path d="M160 180 l12 0 M166 174 l0 12" stroke={palette.accent} strokeWidth="6" strokeLinecap="round" />
          <path d="M920 260 l16 0 M928 252 l0 16" stroke={palette.cream} strokeWidth="6" strokeLinecap="round" />
          <path d="M860 1100 l14 0 M867 1093 l0 14" stroke={palette.accent2} strokeWidth="5" strokeLinecap="round" />
          <circle cx="240" cy="1120" r="10" fill={palette.accent} />
          <circle cx="980" cy="420" r="8" fill={palette.accent2} />
        </>
      )}
      {(set === "arrows" || set === "mixed") && (
        <>
          <path d="M120 420 C200 360, 280 480, 360 420" stroke={palette.accent} strokeWidth="5" strokeLinecap="round" />
          <path d="M340 400 L360 420 L335 435" stroke={palette.accent} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M760 980 C820 920, 900 1040, 980 980" stroke={palette.ink} strokeWidth="4" opacity="0.45" strokeLinecap="round" />
        </>
      )}
      {(set === "tape" || set === "mixed") && (
        <>
          <rect x="180" y="150" width="140" height="34" rx="4" fill={palette.tape} transform="rotate(-8 250 167)" />
          <rect x="760" y="520" width="120" height="30" rx="4" fill={palette.tape} transform="rotate(7 820 535)" />
        </>
      )}
      <path
        d="M80 1280 C220 1220, 360 1320, 520 1260 S820 1200, 1000 1280"
        stroke={palette.accent}
        strokeWidth="4"
        opacity="0.35"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function PaperTape({
  className,
  color,
}: {
  className?: string;
  color: string;
}) {
  return (
    <div
      aria-hidden
      className={`absolute h-5 w-16 rounded-[2px] ${className || ""}`}
      style={{ background: color, boxShadow: "0 2px 6px rgba(0,0,0,0.15)" }}
    />
  );
}
