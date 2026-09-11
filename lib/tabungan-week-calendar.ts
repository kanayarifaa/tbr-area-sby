/**
 * Dynamic monthly Week calendar for Activity Tabungan (WIB business dates).
 *
 * Week 1: 1st of month → first Friday (inclusive)
 * Next weeks: Saturday → Friday
 * Final week: Saturday → last calendar date of the month
 *
 * Saturday/Sunday are included and keep their own reporting dates.
 */

import { shiftWIBDate } from "@/lib/wib";

export type WeekPeriod = {
  weekNumber: number;
  start: string; // YYYY-MM-DD
  end: string;
};

/** 0=Sunday … 5=Friday … 6=Saturday (WIB noon). */
export function wibWeekday(isoDate: string): number {
  const d = new Date(`${isoDate}T12:00:00+07:00`);
  return d.getUTCDay(); // +07 noon → same weekday as WIB
}

export function monthStartDate(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, "0")}-01`;
}

export function monthEndDate(year: number, month: number): string {
  // day 0 of next month = last day of this month
  const last = new Date(Date.UTC(year, month, 0));
  const dd = String(last.getUTCDate()).padStart(2, "0");
  return `${year}-${String(month).padStart(2, "0")}-${dd}`;
}

export function periodKeyFromDate(isoDate: string): string {
  return isoDate.slice(0, 7); // YYYY-MM
}

export function parsePeriodKey(period: string): { year: number; month: number } {
  const m = /^(\d{4})-(\d{2})$/.exec(period.trim());
  if (!m) throw new Error(`Period tidak valid: ${period}`);
  const year = Number(m[1]);
  const month = Number(m[2]);
  if (month < 1 || month > 12) throw new Error(`Period tidak valid: ${period}`);
  return { year, month };
}

/** Previous calendar month relative to a YYYY-MM-DD date. */
export function previousCalendarMonth(isoDate: string): {
  year: number;
  month: number;
  start: string;
  end: string;
  label: string;
} {
  const [y, m] = isoDate.split("-").map(Number);
  let year = y;
  let month = m - 1;
  if (month < 1) {
    month = 12;
    year -= 1;
  }
  const start = monthStartDate(year, month);
  const end = monthEndDate(year, month);
  const shortYear = String(year).slice(-2);
  const monthNames = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  // Canonical sample uses "August-26" style
  return {
    year,
    month,
    start,
    end,
    label: `${monthNames[month - 1]}-${shortYear}`,
  };
}

/**
 * Build all weeks for a calendar month.
 */
export function buildMonthWeeks(year: number, month: number): WeekPeriod[] {
  const start = monthStartDate(year, month);
  const end = monthEndDate(year, month);
  const weeks: WeekPeriod[] = [];

  // Week 1: 1st → first Friday on/after the 1st
  let cursor = start;
  const firstDow = wibWeekday(start); // 0 Sun … 5 Fri … 6 Sat
  const daysUntilFriday = (5 - firstDow + 7) % 7;
  const week1End = shiftWIBDate(start, daysUntilFriday);
  const week1EndClamped = week1End > end ? end : week1End;
  weeks.push({ weekNumber: 1, start, end: week1EndClamped });

  cursor = shiftWIBDate(week1EndClamped, 1);
  let weekNumber = 2;
  while (cursor <= end) {
    // Weeks after Week 1 start on Saturday. If cursor is not Saturday
    // (only possible if Week1 already ended on month-end), stop.
    const weekStart = cursor;
    // End = Friday of this week, or month end
    const startDow = wibWeekday(weekStart);
    const daysToFriday = (5 - startDow + 7) % 7;
    let weekEnd = shiftWIBDate(weekStart, daysToFriday);
    if (weekEnd > end) weekEnd = end;
    weeks.push({ weekNumber, start: weekStart, end: weekEnd });
    cursor = shiftWIBDate(weekEnd, 1);
    weekNumber += 1;
  }

  return weeks;
}

export function buildMonthWeeksFromDate(isoDate: string): WeekPeriod[] {
  const [y, m] = isoDate.split("-").map(Number);
  return buildMonthWeeks(y, m);
}

export function findWeekForDate(
  weeks: WeekPeriod[],
  isoDate: string,
): WeekPeriod | null {
  return weeks.find((w) => isoDate >= w.start && isoDate <= w.end) ?? null;
}

/** Days in a week period that are <= asOf (inclusive), chronological. */
export function weekDaysThroughAsOf(
  week: WeekPeriod,
  asOf: string,
): string[] {
  const last = asOf < week.end ? asOf : week.end;
  if (last < week.start) return [];
  const days: string[] = [];
  let d = week.start;
  while (d <= last) {
    days.push(d);
    d = shiftWIBDate(d, 1);
  }
  return days;
}
