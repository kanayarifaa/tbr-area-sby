"use client";

import { useEffect, useState } from "react";
import { getWIBDate, msUntilNextWIBMidnight } from "@/lib/wib";

/**
 * Current WIB calendar day (YYYY-MM-DD).
 * Updates automatically at WIB midnight (and a slow safety poll).
 */
export function useWibCalendarDay() {
  const [day, setDay] = useState(getWIBDate);

  useEffect(() => {
    let midnightTimer = 0;

    const sync = () => {
      const next = getWIBDate();
      setDay((prev) => (prev === next ? prev : next));
    };

    const scheduleMidnight = () => {
      window.clearTimeout(midnightTimer);
      midnightTimer = window.setTimeout(() => {
        sync();
        scheduleMidnight();
      }, msUntilNextWIBMidnight() + 250);
    };

    scheduleMidnight();
    const poll = window.setInterval(sync, 60_000);
    const onVisible = () => {
      if (document.visibilityState === "visible") sync();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      window.clearTimeout(midnightTimer);
      window.clearInterval(poll);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return day;
}
