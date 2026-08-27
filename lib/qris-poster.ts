/** QRIS poster — dasar = gambar upload. Hanya nama, NMID, A01, QR diganti. */

const SCALE = 4;
const BASE_W = 726;
const BASE_H = 1024;
const W = BASE_W * SCALE;
const H = BASE_H * SCALE;

/**
 * Satu zona putih untuk teks (hindari celah / double text).
 * Nama → NMID rapat → A01 renggang → QR
 * Font nama / NMID / A01 sama.
 */
const BASE = {
  fontSize: 24,
  merchantNameY: 205,
  nmidY: 228,
  terminalY: 265,
  qr: { x: 100, y: 282, size: 471 },
  textClear: { x: 90, y: 178, w: 546, h: 102 },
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

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  const source = await loadImage(opts.sourceImageUrl);
  ctx.drawImage(source, 0, 0, W, H);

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

  ctx.font = `700 ${px(BASE.fontSize)}px ${FONT}`;
  ctx.fillText(opts.merchantName, cx, px(BASE.merchantNameY));

  ctx.font = `400 ${px(BASE.fontSize)}px ${FONT}`;
  ctx.fillText(
    opts.nmid ? `NMID : ${opts.nmid}` : "NMID : —",
    cx,
    px(BASE.nmidY),
  );

  if (opts.terminalId) {
    ctx.font = `400 ${px(BASE.fontSize)}px ${FONT}`;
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
