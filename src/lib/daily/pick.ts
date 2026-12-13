import { seedOf } from "@/lib/quiz/generate";

/**
 * Daily RIFQ picks. Every pick is a deterministic function of the visitor's local date, so
 * everyone sees the same item on the same day and nothing is chosen by a model.
 */
export const isDayString = (s: unknown): s is string =>
  typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(`${s}T12:00:00Z`));

/** The local date must be within a day and a half of the server's clock (time zones). */
export const isNearToday = (day: string, now = Date.now()) => isDayString(day) && Math.abs(Date.parse(`${day}T12:00:00Z`) - now) <= 36 * 3600 * 1000;

/** Index of today's item in a list of `total` items, salted so each slot rotates independently. */
export function dailyIndex(day: string, total: number, slot: string): number {
  if (total <= 0) return -1;
  return seedOf(`daily:${slot}:${day}`) % total;
}
