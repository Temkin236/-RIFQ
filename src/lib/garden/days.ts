/**
 * Calendar days in the person's own time zone, as "YYYY-MM-DD" strings.
 * All streak and goal maths works on these strings, so a day never depends on UTC or on
 * when the server happens to run.
 */

export type Day = string;

const pad = (n: number) => String(n).padStart(2, "0");

/** The local calendar day of a moment, in an IANA time zone (default: the device's). */
export function dayOf(t: number | Date, timeZone?: string): Day {
  const d = typeof t === "number" ? new Date(t) : t;
  if (!timeZone) return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(d);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export const isDay = (s: unknown): s is Day => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));

/** Day arithmetic in UTC on the date string itself, so DST changes can't skip or repeat a day. */
export function addDays(day: Day, n: number): Day {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function diffDays(a: Day, b: Day): number {
  return Math.round((Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / 86_400_000);
}

/** Monday of the week containing `day`. */
export function weekStart(day: Day): Day {
  const dow = new Date(`${day}T00:00:00Z`).getUTCDay(); // 0 = Sunday
  return addDays(day, -((dow + 6) % 7));
}

export const monthStart = (day: Day): Day => `${day.slice(0, 7)}-01`;

export function daysInMonth(day: Day): number {
  const [y, m] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}
