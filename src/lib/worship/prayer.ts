import { CalculationMethod, Coordinates, Madhab, HighLatitudeRule, PrayerTimes, Qibla, type CalculationParameters } from "adhan";

/**
 * Prayer times are calculated on the device with adhan-js (Batoul Apps, MIT), a widely used
 * implementation of the standard astronomical formulas. Nothing here is fetched or invented:
 * the result depends only on coordinates, date, method and Asr convention.
 */
export const METHODS = [
  "MuslimWorldLeague",
  "Egyptian",
  "Karachi",
  "UmmAlQura",
  "Dubai",
  "Qatar",
  "Kuwait",
  "MoonsightingCommittee",
  "NorthAmerica",
  "Singapore",
  "Turkey",
  "Tehran",
] as const;
export type Method = (typeof METHODS)[number];
export type AsrMadhab = "shafi" | "hanafi";
export const PRAYERS = ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"] as const;
export type PrayerName = (typeof PRAYERS)[number];

/** Fajr/Isha angles shown next to each method, so the choice is transparent. */
export const METHOD_DETAILS: Record<Method, string> = {
  MuslimWorldLeague: "Fajr 18°, Isha 17°",
  Egyptian: "Fajr 19.5°, Isha 17.5°",
  Karachi: "Fajr 18°, Isha 18°",
  UmmAlQura: "Fajr 18.5°, Isha 90 min after Maghrib",
  Dubai: "Fajr 18.2°, Isha 18.2°",
  Qatar: "Fajr 18°, Isha 90 min after Maghrib",
  Kuwait: "Fajr 18°, Isha 17.5°",
  MoonsightingCommittee: "Fajr 18°, Isha 18°, seasonal adjustments",
  NorthAmerica: "Fajr 15°, Isha 15° (ISNA)",
  Singapore: "Fajr 20°, Isha 18°",
  Turkey: "Fajr 18°, Isha 17° (Diyanet)",
  Tehran: "Fajr 17.7°, Isha 14°, Maghrib 4.5°",
};

/** A sensible default by country; users can always change it. */
export function defaultMethodFor(tz: string): Method {
  if (tz === "Asia/Riyadh") return "UmmAlQura";
  if (tz === "Asia/Dubai") return "Dubai";
  if (tz === "Asia/Qatar") return "Qatar";
  if (tz === "Asia/Kuwait") return "Kuwait";
  if (tz === "Africa/Cairo") return "Egyptian";
  if (tz === "Asia/Karachi" || tz === "Asia/Dhaka") return "Karachi";
  if (tz === "Europe/Istanbul") return "Turkey";
  if (tz === "Asia/Singapore" || tz === "Asia/Kuala_Lumpur" || tz === "Asia/Jakarta") return "Singapore";
  if (tz.startsWith("America/")) return "NorthAmerica";
  return "MuslimWorldLeague";
}

function params(method: Method, madhab: AsrMadhab, lat: number): CalculationParameters {
  const p = CalculationMethod[method]();
  p.madhab = madhab === "hanafi" ? Madhab.Hanafi : Madhab.Shafi;
  // Above ~48° twilight may never end in summer; use the recommended rule for that latitude.
  if (Math.abs(lat) >= 48) p.highLatitudeRule = HighLatitudeRule.recommended(new Coordinates(lat, 0));
  return p;
}

/** Calendar date (Y, M, D) at a location, regardless of the device's own time zone. */
export function localDateParts(at: Date, tz: string): { y: number; m: number; d: number } {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(at);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return { y: get("year"), m: get("month"), d: get("day") };
}

export type DayTimes = Record<PrayerName, Date>;

export function prayerTimes(lat: number, lon: number, tz: string, at: Date, method: Method, madhab: AsrMadhab, dayOffset = 0): DayTimes {
  const { y, m, d } = localDateParts(at, tz);
  // adhan reads the calendar date from the Date's local fields; the results are absolute instants.
  const date = new Date(y, m - 1, d + dayOffset, 12);
  const pt = new PrayerTimes(new Coordinates(lat, lon), date, params(method, madhab, lat));
  return { fajr: pt.fajr, sunrise: pt.sunrise, dhuhr: pt.dhuhr, asr: pt.asr, maghrib: pt.maghrib, isha: pt.isha };
}

/** The next prayer (not sunrise) after `now`, looking into tomorrow after Isha. */
export function nextPrayer(lat: number, lon: number, tz: string, now: Date, method: Method, madhab: AsrMadhab): { name: PrayerName; at: Date } {
  for (const offset of [0, 1]) {
    const t = prayerTimes(lat, lon, tz, now, method, madhab, offset);
    for (const name of PRAYERS) {
      if (name === "sunrise") continue;
      if (t[name].getTime() > now.getTime()) return { name, at: t[name] };
    }
  }
  const t = prayerTimes(lat, lon, tz, now, method, madhab, 1);
  return { name: "fajr", at: t.fajr };
}

export function formatTime(d: Date, tz: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { timeZone: tz, hour: "numeric", minute: "2-digit" }).format(d);
}

/** Great-circle bearing from true north to the Kaaba, in degrees. */
export function qiblaBearing(lat: number, lon: number): number {
  return Qibla(new Coordinates(lat, lon));
}

const KAABA = { lat: 21.4225, lon: 39.8262 };
export function distanceToKaabaKm(lat: number, lon: number): number {
  const r = (x: number) => (x * Math.PI) / 180;
  const dLat = r(KAABA.lat - lat);
  const dLon = r(KAABA.lon - lon);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(r(lat)) * Math.cos(r(KAABA.lat)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** 16-point compass name index (0 = N, 1 = NNE, …). */
export function compassPoint(deg: number): number {
  return Math.round((((deg % 360) + 360) % 360) / 22.5) % 16;
}

export function minutesUntil(at: Date, now: Date): number {
  return Math.max(0, Math.round((at.getTime() - now.getTime()) / 60000));
}
