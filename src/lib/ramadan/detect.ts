/**
 * Ramadan detection from the Hijri calendar, never from a fixed Gregorian date.
 *
 * Uses the Umm al-Qura calendar built into the browser and Node (Intl, ICU). Local moon
 * sighting can start or end the month a day or two apart, so the person can shift the date
 * with `hijriOffset` (-2 to 2 days). The time zone is the person's saved prayer location, or
 * the device's own.
 */
export interface HijriParts {
  year: number;
  month: number; // 1–12; 9 is Ramadan
  day: number;
}

export function hijriParts(at: Date, tz?: string, offsetDays = 0): HijriParts | null {
  const shifted = new Date(at.getTime() + offsetDays * 86_400_000);
  try {
    const parts = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { year: "numeric", month: "numeric", day: "numeric", timeZone: tz }).formatToParts(shifted);
    const n = (type: string) => Number(parts.find((p) => p.type === type)?.value.replace(/\D/g, ""));
    const year = n("year");
    const month = n("month");
    const day = n("day");
    if (!year || !month || !day) return null;
    return { year, month, day };
  } catch {
    return null;
  }
}

export const RAMADAN = 9;

export type RamadanChoice = "auto" | "on" | "off";

export interface RamadanState {
  /** Ramadan Mode is showing. */
  active: boolean;
  /** It is Ramadan by the calendar (with the person's offset). */
  calendar: boolean;
  /** Why it is showing or not: the calendar, or the person's own choice. */
  source: "calendar" | "manual";
  hijri: HijriParts | null;
}

export function ramadanState(at: Date, choice: RamadanChoice, tz?: string, offsetDays = 0): RamadanState {
  const hijri = hijriParts(at, tz, offsetDays);
  const calendar = hijri?.month === RAMADAN;
  if (choice === "on") return { active: true, calendar, source: "manual", hijri };
  if (choice === "off") return { active: false, calendar, source: "manual", hijri };
  return { active: calendar, calendar, source: "calendar", hijri };
}
