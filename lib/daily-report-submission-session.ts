export const SUBMISSION_SUCCESS_PATH = "/daily-report/success";
export const SUBMISSION_SESSION_KEY = "tbr:daily-report:last-submission";
export const FROM_SUBMISSION_SUCCESS = "submission-success";

export type StoredSubmissionSummary = {
  submissionId?: string;
  kodeCabang: string;
  branchName: string;
  tanggalKunjungan: string;
  jenisProduk: string;
  savedLocally?: boolean;
  photoPreviewUrls?: string[];
  createdAt: number;
};

export function saveSubmissionSession(summary: StoredSubmissionSummary) {
  if (typeof window === "undefined") return;
  try {
    const payload: StoredSubmissionSummary = {
      ...summary,
      // Keep previews only if they are data URLs (survive navigation); drop blob: urls
      photoPreviewUrls: (summary.photoPreviewUrls || []).filter((u) =>
        u.startsWith("data:"),
      ),
      createdAt: summary.createdAt || Date.now(),
    };
    sessionStorage.setItem(SUBMISSION_SESSION_KEY, JSON.stringify(payload));
  } catch {
    try {
      const { photoPreviewUrls: _, ...rest } = summary;
      sessionStorage.setItem(
        SUBMISSION_SESSION_KEY,
        JSON.stringify({ ...rest, createdAt: Date.now(), photoPreviewUrls: [] }),
      );
    } catch {
      // ignore quota errors
    }
  }
}

export function readSubmissionSession(): StoredSubmissionSummary | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(SUBMISSION_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredSubmissionSummary;
    if (!parsed?.kodeCabang || !parsed?.tanggalKunjungan) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearSubmissionSession() {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(SUBMISSION_SESSION_KEY);
  } catch {
    // ignore
  }
}

export function submissionDrilldownHref(
  basePath: "/posisi-cabang" | "/dokumentasi",
  summary: Pick<StoredSubmissionSummary, "kodeCabang" | "tanggalKunjungan">,
) {
  const params = new URLSearchParams({
    kodeCabang: summary.kodeCabang,
    tanggal: summary.tanggalKunjungan,
    from: FROM_SUBMISSION_SUCCESS,
  });
  return `${basePath}?${params.toString()}`;
}

export async function filesToDataUrlPreviews(
  files: File[],
  max = 4,
): Promise<string[]> {
  const slice = files.slice(0, max);
  const urls: string[] = [];
  for (const file of slice) {
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("read failed"));
        reader.readAsDataURL(file);
      });
      if (dataUrl.startsWith("data:")) urls.push(dataUrl);
    } catch {
      // skip unreadable file
    }
  }
  return urls;
}
