/** QRIS poster — dasar = gambar upload. Hanya nama, NMID, A01, QR diganti. */

const SCALE = 4;
const BASE_W = 726;
const BASE_H = 1024;
const W = BASE_W * SCALE;
const H = BASE_H * SCALE;

/**
 * Satu zona putih untuk teks (hindari celah / double text).
 * Nama → NMID rapat → A01 renggang → QR
 */
const BASE = {
  merchantNameSize: 32,
  nmidSize: 28,
  terminalSize: 24,
  merchantNameY: 190,
  nmidY: 228,
  terminalY: 276,
  qr: { x: 128, y: 282, size: 471 },
  textClear: { x: 70, y: 158, w: 586, h: 122 },
  qrClear: { x: 90, y: 282, w: 546, h: 471 },
} as const;

const FONT = "Arial, Helvetica, sans-serif";

function px(n: number) {
  return Math.round(n * SCALE);
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Gagal memuat gambar QRIS."));
    img.src = src;
  });
}

/** Gambar sumber tanpa distorsi (cover + crop), 1:1 kalau ukurannya sama. */
function drawSourcePoster(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dw: number,
  dh: number,
) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;

  if (Math.abs(iw - dw) <= 1 && Math.abs(ih - dh) <= 1) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0, dw, dh);
    return;
  }

  const srcRatio = iw / ih;
  const dstRatio = dw / dh;
  let sx = 0;
  let sy = 0;
  let sw = iw;
  let sh = ih;

  if (srcRatio > dstRatio) {
    sw = ih * dstRatio;
    sx = (iw - sw) / 2;
  } else if (srcRatio < dstRatio) {
    sh = iw / dstRatio;
    sy = (ih - sh) / 2;
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh);
}

export async function renderQrisPoster(opts: {
  payload: string;
  merchantName: string;
  nmid: string;
  terminalId: string;
  sourceImageUrl: string;
}): Promise<string> {
  const QRCode = (await import("qrcode")).default;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas gagal dibuat.");

  const source = await loadImage(opts.sourceImageUrl);
  drawSourcePoster(ctx, source, W, H);

  // Satu zona bersih — tidak ada celah antar baris
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(
    px(BASE.textClear.x),
    px(BASE.textClear.y),
    px(BASE.textClear.w),
    px(BASE.textClear.h),
  );
  ctx.fillRect(
    px(BASE.qrClear.x),
    px(BASE.qrClear.y),
    px(BASE.qrClear.w),
    px(BASE.qrClear.h),
  );

  const cx = px(BASE_W / 2);
  ctx.fillStyle = "#000000";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  ctx.font = `900 ${px(BASE.merchantNameSize)}px ${FONT}`;
  ctx.lineJoin = "round";
  ctx.miterLimit = 2;
  ctx.lineWidth = Math.max(1, Math.round(SCALE * 0.55));
  ctx.strokeText(opts.merchantName, cx, px(BASE.merchantNameY));
  ctx.fillText(opts.merchantName, cx, px(BASE.merchantNameY));

  ctx.lineWidth = 0;
  ctx.font = `200 ${px(BASE.nmidSize)}px ${FONT}`;
  ctx.fillText(
    opts.nmid ? `NMID : ${opts.nmid}` : "NMID : —",
    cx,
    px(BASE.nmidY),
  );

  if (opts.terminalId) {
    ctx.font = `200 ${px(BASE.terminalSize)}px ${FONT}`;
    ctx.fillText(opts.terminalId, cx, px(BASE.terminalY));
  }

  const qrSize = px(BASE.qr.size);
  const qrDataUrl = await QRCode.toDataURL(opts.payload, {
    errorCorrectionLevel: "M",
    margin: 2,
    width: qrSize,
    color: { dark: "#000000", light: "#ffffff" },
  });
  const qrImg = await loadImage(qrDataUrl);

  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(qrImg, px(BASE.qr.x), px(BASE.qr.y), qrSize, qrSize);

  return canvas.toDataURL("image/png");
}

export const POSTER_WIDTH = BASE_W;
export const POSTER_HEIGHT = BASE_H;
export const POSTER_EXPORT_WIDTH = W;
export const POSTER_EXPORT_HEIGHT = H;
