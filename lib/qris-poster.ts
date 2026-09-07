/** QRIS poster — dasar = gambar upload. Nama, NMID, A01, QR diganti (bukan ditimpa). */

const SCALE = 4;
const BASE_W = 726;
const BASE_H = 1024;
const W = BASE_W * SCALE;
const H = BASE_H * SCALE;

/**
 * Layout poster QRIS Mandiri (basis 726×1024).
 * Logo header berakhir ~y119; nama ~187–209; NMID ~227–248; QR dari ~282.
 */
const BASE = {
  merchantNameSize: 28,
  nmidSize: 24,
  terminalSize: 22,
  merchantNameY: 186,
  merchantNameLineGap: 32,
  nmidY: 228,
  terminalY: 266,
  qr: { x: 128, y: 282, size: 471 },
  /**
   * Strip teks di tengah saja — jangan full-width agar aksen merah kiri utuh.
   * Aksen merah kiri: x0–133, y237–608.
   */
  textClear: { x: 88, y: 125, w: 550, h: 150 },
  /** Clear QR ketat di kotak QR saja — jangan makan chevron merah kiri */
  qrClear: { x: 128, y: 282, w: 471, h: 471 },
  /** Region aksen merah kiri (chevron) dari template resmi */
  leftAccent: { x: 0, y: 230, w: 138, h: 390 },
  nameMaxWidth: 560,
} as const;

const TEMPLATE_POSTER = "/qris-template-hd.png";
const FONT_NAME = "Arial, Helvetica, sans-serif";
const FONT_BODY = "Arial, Helvetica, sans-serif";
/** Merah aksen QRIS Mandiri */
const ACCENT_RED = "#E31C23";

function px(n: number) {
  return Math.round(n * SCALE);
}

function wrapCenteredLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [""];

  const lines: string[] = [];
  let current = words[0]!;

  for (let i = 1; i < words.length; i++) {
    const word = words[i]!;
    const trial = `${current} ${word}`;
    if (ctx.measureText(trial).width <= maxWidth) {
      current = trial;
    } else {
      lines.push(current);
      current = word;
    }
  }
  lines.push(current);

  if (lines.length <= 2) return lines;
  return [lines[0]!, lines.slice(1).join(" ")];
}

/**
 * Hapus total teks lama (nama / NMID / A01):
 * 1) cat putih penuh di strip teks
 * 2) scan piksel — sisa abu anti-alias / teks gelap juga diputihkan
 */
function eraseOldMerchantText(ctx: CanvasRenderingContext2D) {
  const x = px(BASE.textClear.x);
  const y = px(BASE.textClear.y);
  const w = px(BASE.textClear.w);
  const h = px(BASE.textClear.h);

  ctx.save();
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(x, y, w, h);
  ctx.restore();

  // Cadangan: kalau ada sisa teks (foto miring / posisi beda), hapus piksel gelap/abu netral
  const sx = Math.max(0, x);
  const sy = Math.max(0, y);
  const sw = Math.min(ctx.canvas.width - sx, w);
  const sh = Math.min(ctx.canvas.height - sy, h);
  if (sw <= 0 || sh <= 0) return;

  const image = ctx.getImageData(sx, sy, sw, sh);
  const data = image.data;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]!;
    const g = data[i + 1]!;
    const b = data[i + 2]!;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const chroma = max - min;
    const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
    // Teks hitam/abu (termasuk anti-alias) di atas putih — jangan sentuh merah/warna
    if (chroma < 40 && luminance < 250) {
      data[i] = 255;
      data[i + 1] = 255;
      data[i + 2] = 255;
      data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, sx, sy);
}

/**
 * Chevron merah kiri seperti poster QRIS resmi.
 * Digambar ulang setelah clear QR supaya tidak kepotong putih.
 */
function drawLeftRedChevron(ctx: CanvasRenderingContext2D) {
  // Bentuk: tepi kiri full, ujung tumpul di kanan (mirip cetakan asli)
  const x0 = px(0);
  const xNose = px(134);
  const noseW = px(10);
  const yTop = px(237);
  const yBot = px(608);
  const yMid = (yTop + yBot) / 2;
  const noseTop = yMid - px(48);
  const noseBot = yMid + px(48);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0, yTop);
  ctx.lineTo(xNose, noseTop);
  ctx.lineTo(xNose + noseW, noseTop);
  ctx.lineTo(xNose + noseW, noseBot);
  ctx.lineTo(xNose, noseBot);
  ctx.lineTo(x0, yBot);
  ctx.closePath();
  ctx.fillStyle = ACCENT_RED;
  ctx.fill();
  ctx.restore();
}

/** Tempel aksen kiri dari template HD (paling mirip asli). Fallback: gambar polygon. */
async function restoreLeftAccent(ctx: CanvasRenderingContext2D) {
  const { x, y, w, h } = BASE.leftAccent;
  try {
    const tmpl = await loadImage(TEMPLATE_POSTER);
    const tw = tmpl.naturalWidth || tmpl.width;
    const th = tmpl.naturalHeight || tmpl.height;
    const sx = Math.round((x / BASE_W) * tw);
    const sy = Math.round((y / BASE_H) * th);
    const sw = Math.round((w / BASE_W) * tw);
    const sh = Math.round((h / BASE_H) * th);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(tmpl, sx, sy, sw, sh, px(x), px(y), px(w), px(h));
  } catch {
    drawLeftRedChevron(ctx);
  }
}

/** Gambar teks hitam saja (tanpa kotak di belakang huruf). */
function drawCenteredText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  font: string,
  strokeWidth = 0,
) {
  ctx.save();
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#000000";
  ctx.strokeStyle = "#000000";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = font;
  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  if (strokeWidth > 0) {
    ctx.lineWidth = strokeWidth;
    ctx.lineJoin = "round";
    ctx.miterLimit = 2;
    ctx.strokeText(text, cx, cy);
  }
  ctx.fillText(text, cx, cy);
  ctx.restore();
}

function drawUniformMerchantName(
  ctx: CanvasRenderingContext2D,
  name: string,
  cx: number,
  baseY: number,
) {
  const size = px(BASE.merchantNameSize);
  const maxWidth = px(BASE.nameMaxWidth);
  // 900 = black (lebih tebal dari bold 700); stroke tipis biar mirip cetakan QRIS
  const weight = 900;
  let fontSize = size;
  let font = `${weight} ${fontSize}px ${FONT_NAME}`;
  ctx.font = font;

  let lines = wrapCenteredLines(ctx, name, maxWidth);
  while (fontSize > px(20)) {
    font = `${weight} ${fontSize}px ${FONT_NAME}`;
    ctx.font = font;
    lines = wrapCenteredLines(ctx, name, maxWidth);
    const widest = Math.max(
      ...lines.map((line) => ctx.measureText(line).width),
    );
    if (widest <= maxWidth && lines.length <= 2) break;
    fontSize -= Math.round(SCALE * 0.5);
  }

  font = `${weight} ${fontSize}px ${FONT_NAME}`;
  const gap = px(BASE.merchantNameLineGap);
  const startY = lines.length === 1 ? baseY : baseY - gap / 2;
  const strokeWidth = Math.max(1, Math.round(fontSize * 0.045));

  for (let i = 0; i < lines.length; i++) {
    drawCenteredText(ctx, lines[i]!, cx, startY + i * gap, font, strokeWidth);
  }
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

/**
 * Gambar sumber: contain (bukan cover) agar posisi nama/NMID tidak bergeser
 * karena crop — penting supaya area hapus mengenai teks lama.
 */
function drawSourcePoster(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dw: number,
  dh: number,
) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, dw, dh);

  if (Math.abs(iw - dw) <= 1 && Math.abs(ih - dh) <= 1) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0, dw, dh);
    return;
  }

  const scale = Math.min(dw / iw, dh / ih);
  const rw = iw * scale;
  const rh = ih * scale;
  const dx = (dw - rw) / 2;
  const dy = (dh - rh) / 2;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, dx, dy, rw, rh);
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
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("Canvas gagal dibuat.");

  const source = await loadImage(opts.sourceImageUrl);
  drawSourcePoster(ctx, source, W, H);

  // 1) Hapus teks lama dulu — baru tulis yang baru
  eraseOldMerchantText(ctx);

  // 2) Area QR diganti penuh
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(
    px(BASE.qrClear.x),
    px(BASE.qrClear.y),
    px(BASE.qrClear.w),
    px(BASE.qrClear.h),
  );

  // 3) Teks baru di area yang sudah bersih
  const cx = px(BASE_W / 2);
  drawUniformMerchantName(
    ctx,
    opts.merchantName,
    cx,
    px(BASE.merchantNameY),
  );

  drawCenteredText(
    ctx,
    opts.nmid ? `NMID : ${opts.nmid}` : "NMID : —",
    cx,
    px(BASE.nmidY),
    `normal ${px(BASE.nmidSize)}px ${FONT_BODY}`,
  );

  if (opts.terminalId) {
    drawCenteredText(
      ctx,
      opts.terminalId,
      cx,
      px(BASE.terminalY),
      `normal ${px(BASE.terminalSize)}px ${FONT_BODY}`,
    );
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

  // 4) Pulihkan / gambar ulang aksen merah kiri (jangan sampai kepotong clear)
  await restoreLeftAccent(ctx);

  return canvas.toDataURL("image/png");
}

export const POSTER_WIDTH = BASE_W;
export const POSTER_HEIGHT = BASE_H;
export const POSTER_EXPORT_WIDTH = W;
export const POSTER_EXPORT_HEIGHT = H;
