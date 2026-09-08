/** Asia/Jakarta (WIB, UTC+7) — single source of truth for business dates/times. */

export const WIB_TZ = "Asia/Jakarta";

/** Current instant (alias kept for API clarity). */
export function getWIBNow(at: Date = new Date()): Date {
  return at;
}

/** Business calendar date in WIB as YYYY-MM-DD. Never use UTC via toISOString(). */
export function getWIBDate(at: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: WIB_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(at);
}

/** Shift a YYYY-MM-DD calendar date by whole days (timezone-safe). */
export function shiftWIBDate(date: string, deltaDays: number): string {
  const [y, m, d] = date.split("-").map(Number);
  if (!y || !m || !d) return date;
  const utc = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = utc.getUTCFullYear();
  const mm = String(utc.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(utc.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

/** UTC Date bounds for a WIB calendar day (for filtering created_at etc.). */
export function getWIBDayRange(dateStr?: string): {
  startUtc: Date;
  endUtc: Date;
  date: string;
} {
  const date = dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? dateStr : getWIBDate();
  return {
    date,
    startUtc: new Date(`${date}T00:00:00+07:00`),
    endUtc: new Date(`${date}T23:59:59.999+07:00`),
  };
}

export function isTodayWIB(dateStr: string, at: Date = new Date()): boolean {
  return Boolean(dateStr) && dateStr === getWIBDate(at);
}

const MONTHS_LONG = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const;

/** Format YYYY-MM-DD → "8 September 2026" */
export function formatWIBDate(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  if (!y || !m || !d) return date;
  return `${d} ${MONTHS_LONG[m - 1]} ${y}`;
}

/** Format YYYY-MM-DD → "8 Sep 2026" */
export function formatWIBDateShort(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  if (!y || !m || !d) return date;
  return `${d} ${MONTHS_SHORT[m - 1]} ${y}`;
}

/** Format ISO timestamp → "17.16" (WIB clock). */
export function formatWIBTime(iso: string): string {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: WIB_TZ,
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(new Date(iso));
    const hour = parts.find((p) => p.type === "hour")?.value ?? "00";
    const minute = parts.find((p) => p.type === "minute")?.value ?? "00";
    return `${hour}.${minute}`;
  } catch {
    return "";
  }
}

/** Format ISO timestamp → "17.16 WIB" */
export function formatWIBTimeLabel(iso: string): string {
  const t = formatWIBTime(iso);
  return t ? `${t} WIB` : "";
}

/** Milliseconds until the next WIB midnight (for day-rollover scheduling). */
export function msUntilNextWIBMidnight(at: Date = new Date()): number {
  const tomorrow = shiftWIBDate(getWIBDate(at), 1);
  const next = new Date(`${tomorrow}T00:00:00+07:00`);
  return Math.max(1_000, next.getTime() - at.getTime());
}
