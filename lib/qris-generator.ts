/** QRIS Generator — locked outer template + replaceable inner QRIS image. */

export const QRIS_TEMPLATE_SRC = "/qris-generator/template.png";

export const QRIS_TEMPLATE_WIDTH = 723;
export const QRIS_TEMPLATE_HEIGHT = 1024;

/**
 * White QRIS card inside the official outer frame (pixel space of the
 * original 723×1024 template). Measured from the source asset — do not
 * restyle this region independently of the template.
 */
export const QRIS_PLACEHOLDER = {
  x: 61 / QRIS_TEMPLATE_WIDTH,
  y: 104 / QRIS_TEMPLATE_HEIGHT,
  w: 604 / QRIS_TEMPLATE_WIDTH,
  h: 841 / QRIS_TEMPLATE_HEIGHT,
  /** Corner radius as a fraction of template width. */
  radius: 20 / QRIS_TEMPLATE_WIDTH,
} as const;

export const QRIS_EXPORT_SCALE = 3;

export const QRIS_SCALE_MIN = 1;
export const QRIS_SCALE_MAX = 3;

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

export function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Gagal memuat gambar."));
    img.src = src;
  });
}

function naturalSize(source: CanvasImageSource) {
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
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, outW, outH);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(template, 0, 0, outW, outH);

  const px = QRIS_PLACEHOLDER.x * outW;
  const py = QRIS_PLACEHOLDER.y * outH;
  const pw = QRIS_PLACEHOLDER.w * outW;
  const ph = QRIS_PLACEHOLDER.h * outH;
  const pr = QRIS_PLACEHOLDER.radius * outW;

  roundedRectPath(ctx, px, py, pw, ph, pr);
  ctx.clip();

  if (user) {
    const clamped = clampQrisFit(fit);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    drawCoverInBox(ctx, user, px, py, pw, ph, clamped);
  } else {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(px, py, pw, ph);
  }

  ctx.restore();
}

export async function exportQrisPosterPng(
  template: CanvasImageSource,
  user: CanvasImageSource,
  fit: QrisFit,
): Promise<Blob> {
  const width = QRIS_TEMPLATE_WIDTH * QRIS_EXPORT_SCALE;
  const height = QRIS_TEMPLATE_HEIGHT * QRIS_EXPORT_SCALE;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("Canvas tidak tersedia di browser ini.");

  composeQrisPoster(ctx, template, user, fit, width, height);

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/png");
  });
  if (!blob) throw new Error("Gagal membuat file PNG.");
  return blob;
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
