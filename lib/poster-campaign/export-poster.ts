import { toPng } from "html-to-image";

const FALLBACK_DATA =
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000"><rect fill="#d9e2f0" width="100%" height="100%"/></svg>`,
  );

export type PosterExportPrep = {
  expectedImageCount: number;
  loadedImageCount: number;
  failedImageCount: number;
  restored: () => void;
};

function waitNextPaint() {
  return new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => resolve());
    });
  });
}

async function decodeImage(img: HTMLImageElement) {
  if (typeof img.decode === "function") {
    try {
      await img.decode();
      return;
    } catch {
      // fall through
    }
  }
  if (img.complete && img.naturalWidth > 0) return;
  await new Promise<void>((resolve, reject) => {
    const onLoad = () => {
      cleanup();
      resolve();
    };
    const onError = () => {
      cleanup();
      reject(new Error("image load failed"));
    };
    const cleanup = () => {
      img.removeEventListener("load", onLoad);
      img.removeEventListener("error", onError);
    };
    img.addEventListener("load", onLoad);
    img.addEventListener("error", onError);
  });
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Gagal membaca gambar."));
    reader.readAsDataURL(blob);
  });
}

async function resolveToDataUrl(src: string): Promise<string> {
  if (!src) throw new Error("empty src");
  if (src.startsWith("data:")) return src;

  // Absolute-ize relative same-origin paths
  const absolute =
    src.startsWith("blob:") || src.startsWith("http") || src.startsWith("//")
      ? src
      : new URL(src, window.location.origin).toString();

  const res = await fetch(absolute, {
    mode: "cors",
    credentials: "same-origin",
    cache: "force-cache",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const blob = await res.blob();
  if (!blob.type.startsWith("image/") && blob.type !== "application/octet-stream") {
    throw new Error("bukan gambar");
  }
  return blobToDataUrl(blob);
}

/** Wait until every <img> in the poster is loaded/decoded. */
export async function waitForPosterImages(posterElement: HTMLElement) {
  const images = Array.from(posterElement.querySelectorAll("img"));
  await Promise.all(
    images.map(async (img) => {
      img.loading = "eager";
      try {
        await decodeImage(img);
      } catch {
        // leave for normalize step
      }
    }),
  );
}

/**
 * Convert every poster image to a data URL so html-to-image cannot lose
 * cross-origin / proxied / signed photos during clone.
 * Returns a restore() to put original srcs back.
 */
export async function normalizePosterImages(
  posterElement: HTMLElement,
): Promise<PosterExportPrep> {
  const images = Array.from(posterElement.querySelectorAll("img"));
  const originals: Array<{ img: HTMLImageElement; src: string }> = [];
  let loaded = 0;
  let failed = 0;

  for (const img of images) {
    const original = img.currentSrc || img.src;
    originals.push({ img, src: original });
    img.loading = "eager";
    img.decoding = "sync";

    try {
      const dataUrl = await resolveToDataUrl(original);
      if (img.src !== dataUrl) {
        img.src = dataUrl;
        await decodeImage(img);
      }
      if (img.naturalWidth > 0) loaded += 1;
      else {
        failed += 1;
        img.src = FALLBACK_DATA;
        await decodeImage(img).catch(() => undefined);
        if (img.naturalWidth > 0) loaded += 1;
      }
    } catch {
      failed += 1;
      try {
        img.src = FALLBACK_DATA;
        await decodeImage(img);
        if (img.naturalWidth > 0) loaded += 1;
      } catch {
        // keep failed
      }
    }
  }

  return {
    expectedImageCount: images.length,
    loadedImageCount: loaded,
    failedImageCount: failed,
    restored: () => {
      for (const { img, src } of originals) {
        if (img.src !== src) img.src = src;
      }
    },
  };
}

export async function preparePosterForExport(posterElement: HTMLElement) {
  if (typeof document !== "undefined" && document.fonts?.ready) {
    await document.fonts.ready;
  }
  await waitForPosterImages(posterElement);
  const prep = await normalizePosterImages(posterElement);
  await waitNextPaint();

  if (
    prep.expectedImageCount > 0 &&
    prep.loadedImageCount < prep.expectedImageCount
  ) {
    prep.restored();
    throw new Error(
      `Foto belum siap diekspor (${prep.loadedImageCount}/${prep.expectedImageCount}). Coba lagi.`,
    );
  }

  return prep;
}

export async function capturePosterPng(
  posterElement: HTMLElement,
  opts: { width: number; height: number; backgroundColor: string },
) {
  // Capture the canonical node without CSS transform from ancestors
  const dataUrl = await toPng(posterElement, {
    cacheBust: false,
    pixelRatio: 1,
    width: opts.width,
    height: opts.height,
    canvasWidth: opts.width,
    canvasHeight: opts.height,
    backgroundColor: opts.backgroundColor,
    style: {
      transform: "none",
      transformOrigin: "top left",
    },
    filter: (node) => {
      // Keep all poster content; skip only script tags if any
      return !(node instanceof HTMLScriptElement);
    },
  });

  // Sanity: blank/mostly-empty PNG is tiny; real posters with photos are larger
  if (!dataUrl || dataUrl.length < 5000) {
    throw new Error("Hasil export kosong. Foto gagal ikut terekam.");
  }

  return dataUrl;
}

export function triggerPngDownload(dataUrl: string, filename: string) {
  const a = document.createElement("a");
  a.download = filename;
  a.href = dataUrl;
  a.click();
}
