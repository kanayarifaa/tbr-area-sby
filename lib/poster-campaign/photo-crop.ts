export type PhotoCrop = {
  /** Focal X 0–100 (object-position) */
  x: number;
  /** Focal Y 0–100 (object-position) */
  y: number;
  /** Zoom factor relative to cover (1–2.5) */
  scale: number;
};

export const DEFAULT_PHOTO_CROP: PhotoCrop = {
  x: 50,
  y: 50,
  scale: 1,
};

export const PHOTO_SCALE_MIN = 1;
export const PHOTO_SCALE_MAX = 2.5;

export function clampPhotoCrop(crop: PhotoCrop): PhotoCrop {
  return {
    x: Math.min(100, Math.max(0, crop.x)),
    y: Math.min(100, Math.max(0, crop.y)),
    scale: Math.min(
      PHOTO_SCALE_MAX,
      Math.max(PHOTO_SCALE_MIN, crop.scale),
    ),
  };
}

export function photoIdentity(shot: { id?: string; url: string }) {
  return shot.id || shot.url;
}

export function photoCropKey(
  slideIndex: number,
  shotIndex: number,
  shot: { id?: string; url: string } | string,
) {
  const identity =
    typeof shot === "string" ? shot : photoIdentity(shot);
  return `${slideIndex}:${shotIndex}:${identity}`;
}

/** Extract photo identity from a photoCropKey (`slide:shot:identity`). */
export function urlFromPhotoCropKey(key: string): string | null {
  const first = key.indexOf(":");
  const second = key.indexOf(":", first + 1);
  if (first < 0 || second < 0) return null;
  const identity = key.slice(second + 1);
  return identity || null;
}

export function identityFromPhotoCropKey(key: string): string | null {
  return urlFromPhotoCropKey(key);
}

export function cropStyle(crop: PhotoCrop): {
  objectPosition: string;
  transform: string;
  transformOrigin: string;
} {
  const c = clampPhotoCrop(crop);
  return {
    objectPosition: `${c.x}% ${c.y}%`,
    transform: `scale(${c.scale})`,
    transformOrigin: `${c.x}% ${c.y}%`,
  };
}
