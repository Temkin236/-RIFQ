"use client";

import { useMemo } from "react";
import { useNow } from "@/lib/time/clock";
import { defaultMethodFor, nextPrayer, prayerTimes, type DayTimes, type Method, type PrayerName } from "./prayer";
import { useWorship, type WorshipLocation } from "./store";

export type PrayerInfo = {
  location: WorshipLocation;
  method: Method;
  times: DayTimes;
  next: { name: PrayerName; at: Date };
  now: Date;
};

/** Today's prayer times for the saved location, or null when no location is set / before hydration. */
export function usePrayerInfo(): PrayerInfo | null {
  const w = useWorship();
  const now = useNow();
  return useMemo(() => {
    if (!w.location || !now) return null;
    const { lat, lon, tz } = w.location;
    const method = w.method ?? defaultMethodFor(tz);
    return {
      location: w.location,
      method,
      times: prayerTimes(lat, lon, tz, now, method, w.madhab),
      next: nextPrayer(lat, lon, tz, now, method, w.madhab),
      now,
    };
  }, [w.location, w.method, w.madhab, now]);
}

export function localeFor(lang: string): string {
  return lang === "ar" ? "ar-EG" : lang === "am" ? "am-ET" : "en-US";
}
