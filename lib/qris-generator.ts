/** Frame QRIS LVM — locked outer template + replaceable inner QRIS image. */

import jsQR from "jsqr";
import { parseQris } from "@/lib/qris";

export const QRIS_TEMPLATE_SRC = "/qris-generator/template-4k.png";

/** 4K print template (3840 short side, original 723∶1024 aspect). */
export const QRIS_TEMPLATE_WIDTH = 3840;
export const QRIS_TEMPLATE_HEIGHT = 5439;

/**
 * White QRIS card inside the official outer frame.
 * Fractions are measured on the original 723×1024 source.
 */
export const QRIS_PLACEHOLDER = {
  x: 61 / 723,
  y: 104 / 1024,
  w: 604 / 723,
  h: 841 / 1024,
  radius: 20 / 723,
} as const;

export const QRIS_SCALE_MIN = 1;
export const QRIS_SCALE_MAX = 3;

/** Typical Safari/iOS 2D canvas cap (~16MP). Desktop can go higher. */
const IOS_EXPORT_PIXELS = 4096 * 4096;
const DESKTOP_EXPORT_PIXELS = 8192 * 8192;

function maxExportPixels() {
  if (typeof navigator === "undefined") return IOS_EXPORT_PIXELS;
  const iOS =
    /iP(hone|ad|od)/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return iOS ? IOS_EXPORT_PIXELS : DESKTOP_EXPORT_PIXELS;
}

export type QrisFit = {
  /** Focal X 0–100 (object-position) */
  x: number;
  /** Focal Y 0–100 (object-position) */
  y: number;
  /** Zoom relative to cover (1–3) */
  scale: number;
};

export const DEFAULT_QRIS_FIT: QrisFit = {
  x: 50,
  y: 50,
  scale: 1,
};

export const QRIS_ACCEPT = "image/jpeg,image/jpg,image/png,.jpg,.jpeg,.png";

export function isAllowedQrisFile(file: File) {
  const type = file.type.toLowerCase();
  if (type === "image/jpeg" || type === "image/png" || type === "image/jpg") {
    return true;
  }
  return /\.(jpe?g|png)$/i.test(file.name);
}

export function clampQrisFit(fit: QrisFit): QrisFit {
  return {
    x: Math.min(100, Math.max(0, fit.x)),
    y: Math.min(100, Math.max(0, fit.y)),
    scale: Math.min(QRIS_SCALE_MAX, Math.max(QRIS_SCALE_MIN, fit.scale)),
  };
}

export async function loadImageBitmap(
  source: string | Blob,
): Promise<ImageBitmap> {
  const blob =
    typeof source === "string"
      ? await (async () => {
          const res = await fetch(source, { cache: "force-cache" });
          if (!res.ok) throw new Error("Gagal memuat gambar.");
          return res.blob();
        })()
      : source;

  try {
    return await createImageBitmap(blob, { imageOrientation: "from-image" });
  } catch {
    return createImageBitmap(blob);
  }
}

/**
 * Export canvas size. Grows with the uploaded QRIS so that layer is not
 * downscaled into the template; never smaller than the HD template.
 */
export function exportPosterSize(
  templateW: number,
  templateH: number,
  userW: number,
  userH: number,
  fit: QrisFit,
): { width: number; height: number } {
  const baseW = Math.max(1, templateW || QRIS_TEMPLATE_WIDTH);
  const baseH = Math.max(1, templateH || QRIS_TEMPLATE_HEIGHT);
  if (userW <= 0 || userH <= 0) return { width: baseW, height: baseH };

  const scale = clampQrisFit(fit).scale;
  const boxW = QRIS_PLACEHOLDER.w * baseW;
  const boxH = QRIS_PLACEHOLDER.h * baseH;
  const cover = Math.max(boxW / userW, boxH / userH) * scale;
  const boost = cover > 0 && cover < 1 ? 1 / cover : 1;

  let width = Math.max(baseW, Math.round(baseW * boost));
  let height = Math.max(1, Math.round((width * baseH) / baseW));

  const pixels = width * height;
  const maxPixels = maxExportPixels();
  if (pixels > maxPixels) {
    const shrink = Math.sqrt(maxPixels / pixels);
    width = Math.max(1, Math.round(width * shrink));
    height = Math.max(1, Math.round((width * baseH) / baseW));
    if (width * height > maxPixels) {
      height = Math.max(1, Math.floor(maxPixels / width));
    }
  }

  return { width, height };
}

export function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Gagal memuat gambar."));
    img.src = src;
  });
}

export function closeBitmap(source: CanvasImageSource | null) {
  if (typeof ImageBitmap !== "undefined" && source instanceof ImageBitmap) {
    try {
      source.close();
    } catch {
      // already closed
    }
  }
}

export function naturalSize(source: CanvasImageSource) {
  if (source instanceof HTMLImageElement) {
    return {
      w: source.naturalWidth || source.width,
      h: source.naturalHeight || source.height,
    };
  }
  if (typeof ImageBitmap !== "undefined" && source instanceof ImageBitmap) {
    return { w: source.width, h: source.height };
  }
  if (source instanceof HTMLCanvasElement) {
    return { w: source.width, h: source.height };
  }
  const anySource = source as { width: number; height: number };
  return { w: anySource.width, h: anySource.height };
}

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCoverInBox(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  fit: QrisFit,
) {
  const { w: iw, h: ih } = naturalSize(source);
  if (iw <= 0 || ih <= 0) return;

  const cover = Math.max(boxW / iw, boxH / ih);
  const scale = cover * fit.scale;
  const dw = iw * scale;
  const dh = ih * scale;
  const dx = boxX + (boxW - dw) * (fit.x / 100);
  const dy = boxY + (boxH - dh) * (fit.y / 100);

  const downscaling = dw < iw - 0.5 || dh < ih - 0.5;
  ctx.imageSmoothingEnabled = downscaling;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, dx, dy, dw, dh);
}

export function composeQrisPoster(
  ctx: CanvasRenderingContext2D,
  template: CanvasImageSource,
  user: CanvasImageSource | null,
  fit: QrisFit,
  outW: number,
  outH: number,
) {
  const { w: tw, h: th } = naturalSize(template);

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, outW, outH);

  if (tw === outW && th === outH) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(template, 0, 0);
  } else {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(template, 0, 0, outW, outH);
  }

  const px = QRIS_PLACEHOLDER.x * outW;
  const py = QRIS_PLACEHOLDER.y * outH;
  const pw = QRIS_PLACEHOLDER.w * outW;
  const ph = QRIS_PLACEHOLDER.h * outH;
  const pr = QRIS_PLACEHOLDER.radius * outW;

  roundedRectPath(ctx, px, py, pw, ph, pr);
  ctx.clip();

  if (user) {
    drawCoverInBox(ctx, user, px, py, pw, ph, clampQrisFit(fit));
  } else {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(px, py, pw, ph);
  }

  ctx.restore();
}

/** Preview may be smaller; it only downscales the HD template (never upscales). */
export function paintQrisForDisplay(
  canvas: HTMLCanvasElement,
  template: CanvasImageSource,
  user: CanvasImageSource | null,
  fit: QrisFit,
  cssWidth: number,
  dpr: number,
) {
  const { w, h } = naturalSize(template);
  const nativeW = w || QRIS_TEMPLATE_WIDTH;
  const nativeH = h || QRIS_TEMPLATE_HEIGHT;
  const pixelW = Math.max(
    1,
    Math.round(cssWidth * Math.min(3, Math.max(1, dpr))),
  );
  const width = Math.min(nativeW, pixelW);
  const height = Math.max(1, Math.round((width * nativeH) / nativeW));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return;
  composeQrisPoster(ctx, template, user, fit, width, height);
}

/** Output canvas = HD template pixels. Never uses preview/CSS size. */
export function paintQrisAtNativeSize(
  canvas: HTMLCanvasElement,
  template: CanvasImageSource,
  user: CanvasImageSource | null,
  fit: QrisFit,
) {
  const { w, h } = naturalSize(template);
  const width = w || QRIS_TEMPLATE_WIDTH;
  const height = h || QRIS_TEMPLATE_HEIGHT;
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return;
  composeQrisPoster(ctx, template, user, fit, width, height);
}

export async function exportQrisPosterPng(
  template: CanvasImageSource,
  user: CanvasImageSource,
  fit: QrisFit,
): Promise<Blob> {
  const { w: tw, h: th } = naturalSize(template);
  const { w: uw, h: uh } = naturalSize(user);
  let { width, height } = exportPosterSize(
    tw || QRIS_TEMPLATE_WIDTH,
    th || QRIS_TEMPLATE_HEIGHT,
    uw,
    uh,
    fit,
  );

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  if (canvas.width !== width || canvas.height !== height) {
    const shrink = Math.sqrt((4096 * 4096) / Math.max(1, width * height));
    width = Math.max(1, Math.round(width * shrink));
    height = Math.max(1, Math.round((width * (th || QRIS_TEMPLATE_HEIGHT)) / (tw || QRIS_TEMPLATE_WIDTH)));
    canvas.width = width;
    canvas.height = height;
  }
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("Canvas tidak tersedia di browser ini.");

  composeQrisPoster(ctx, template, user, fit, canvas.width, canvas.height);

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/png");
  });
  if (!blob) throw new Error("Gagal membuat file PNG.");
  return blob;
}

function sanitizeFilenameStem(name: string) {
  const cleaned = name
    .replace(/[\\/:*?"<>|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned.slice(0, 80);
}

export function frameQrisFilename(merchantName?: string | null) {
  const stem = sanitizeFilenameStem(merchantName ?? "") || "QRIS";
  return `${stem}_frame qris.png`;
}

/** Baca nama merchant (tag 59) dari gambar QRIS. Gagal scan → null. */
export function readMerchantNameFromBitmap(
  bitmap: ImageBitmap,
): string | null {
  const maxSide = 1600;
  const longest = Math.max(bitmap.width, bitmap.height);
  const scale = longest > maxSide ? maxSide / longest : 1;
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = scale < 1;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, width, height);
  const image = ctx.getImageData(0, 0, width, height);
  const code = jsQR(image.data, image.width, image.height, {
    inversionAttempts: "attemptBoth",
  });
  if (!code?.data) return null;
  try {
    const name = parseQris(code.data).merchantName.replace(/\s+/g, " ").trim();
    return name || null;
  } catch {
    return null;
  }
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
