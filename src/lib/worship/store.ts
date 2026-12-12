"use client";

import { createLocalStore } from "@/lib/local-store";
import { isValidTimeZone } from "./locations";
import { METHODS, type AsrMadhab, type Method } from "./prayer";

/**
 * Worship settings and tasbih progress. Kept on this device only: a location is sensitive,
 * so it is never synced to the account.
 */
export interface WorshipLocation {
  source: "device" | "city" | "manual";
  label: string;
  lat: number;
  lon: number;
  tz: string;
}
export interface WorshipState {
  location: WorshipLocation | null;
  method: Method | null; // null = default for the location
  madhab: AsrMadhab;
  tasbih: { phrase: number; count: number; target: number; total: number; rounds: number };
  adhkar: Record<string, { n: number; day: string }>;
}

export const EMPTY_WORSHIP: WorshipState = {
  location: null,
  method: null,
  madhab: "shafi",
  tasbih: { phrase: 0, count: 0, target: 33, total: 0, rounds: 0 },
  adhkar: {},
};

const num = (v: unknown, min: number, max: number, d: number) =>
  typeof v === "number" && Number.isFinite(v) && v >= min && v <= max ? v : d;

export function sanitizeWorship(raw: unknown): WorshipState {
  if (!raw || typeof raw !== "object") return EMPTY_WORSHIP;
  const o = raw as Record<string, unknown>;
  let location: WorshipLocation | null = null;
  const l = o.location as Record<string, unknown> | null;
  if (
    l &&
    (l.source === "device" || l.source === "city" || l.source === "manual") &&
    typeof l.label === "string" &&
    typeof l.tz === "string" &&
    isValidTimeZone(l.tz) &&
    typeof l.lat === "number" &&
    typeof l.lon === "number" &&
    Math.abs(l.lat) <= 90 &&
    Math.abs(l.lon) <= 180
  ) {
    location = { source: l.source, label: l.label.slice(0, 80), lat: l.lat, lon: l.lon, tz: l.tz };
  }
  const t = (o.tasbih ?? {}) as Record<string, unknown>;
  const adhkar: WorshipState["adhkar"] = {};
  if (o.adhkar && typeof o.adhkar === "object") {
    for (const [k, v] of Object.entries(o.adhkar as Record<string, unknown>).slice(0, 200)) {
      const e = v as { n?: unknown; day?: unknown };
      if (/^[a-z0-9-]{1,40}$/.test(k) && e && typeof e.day === "string") adhkar[k] = { n: num(e.n, 0, 1000, 0), day: e.day.slice(0, 10) };
    }
  }
  return {
    location,
    method: METHODS.includes(o.method as Method) ? (o.method as Method) : null,
    madhab: o.madhab === "hanafi" ? "hanafi" : "shafi",
    tasbih: {
      phrase: num(t.phrase, 0, 10, 0),
      count: num(t.count, 0, 100000, 0),
      target: num(t.target, 1, 10000, 33),
      total: num(t.total, 0, 1e9, 0),
      rounds: num(t.rounds, 0, 1e7, 0),
    },
    adhkar,
  };
}

export const worshipStore = createLocalStore<WorshipState>("rifq.worship.v1", EMPTY_WORSHIP, sanitizeWorship);
export const useWorship = worshipStore.use;
export const setWorship = worshipStore.set;
