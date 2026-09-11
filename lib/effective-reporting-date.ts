/**
 * Canonical effectiveReportingDate from submission timestamp.
 * Cutoff: 19:00 WIB inclusive → same calendar day; 19:01+ → next day.
 */

import { getWIBDate, shiftWIBDate, WIB_TZ } from "@/lib/wib";

function wibHourMinute(at: Date): { hour: number; minute: number } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: WIB_TZ,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(at);
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? "0");
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? "0");
  return { hour, minute };
}

/**
 * Map created_at → business effectiveReportingDate (YYYY-MM-DD, WIB).
 * 19:00 WIB inclusive stays on the same calendar date.
 * From 19:01 WIB onward, rolls to the next calendar date
 * (including across week / month / year boundaries).
 */
export function effectiveReportingDate(createdAt: Date | string): string {
  const at = typeof createdAt === "string" ? new Date(createdAt) : createdAt;
  if (Number.isNaN(at.getTime())) {
    throw new Error("Timestamp submission tidak valid.");
  }
  const date = getWIBDate(at);
  const { hour, minute } = wibHourMinute(at);
  if (hour > 19 || (hour === 19 && minute >= 1)) {
    return shiftWIBDate(date, 1);
  }
  return date;
}

/** True when effective date is on or before the Dashboard as-of End Date. */
export function isOnOrBeforeAsOf(
  effectiveDate: string,
  asOfDate: string,
): boolean {
  return effectiveDate <= asOfDate;
}
