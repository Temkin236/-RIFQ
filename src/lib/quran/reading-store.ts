"use client";

import { useSyncExternalStore } from "react";

/**
 * Bookmarks, per-surah progress and "continue reading", stored on this device.
 * Shape is validated on read so corrupted storage can never crash the reader.
 */
export interface ReadingState {
  bookmarks: { s: number; a: number; t: number }[];
  progress: Record<string, { a: number; t: number }>;
  last: { s: number; a: number; t: number } | null;
}

const KEY = "rifq.reading.v1";
const EMPTY: ReadingState = { bookmarks: [], progress: {}, last: null };
const subs = new Set<() => void>();
let cache: ReadingState | null = null;

const isNum = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);

function sanitize(raw: unknown): ReadingState {
  if (!raw || typeof raw !== "object") return EMPTY;
  const o = raw as Record<string, unknown>;
  const bookmarks = Array.isArray(o.bookmarks)
    ? o.bookmarks.filter((b): b is ReadingState["bookmarks"][number] => !!b && isNum(b.s) && isNum(b.a) && isNum(b.t)).slice(0, 2000)
    : [];
  const progress: ReadingState["progress"] = {};
  if (o.progress && typeof o.progress === "object") {
    for (const [k, v] of Object.entries(o.progress as Record<string, unknown>)) {
      const p = v as { a?: unknown; t?: unknown };
      if (/^\d{1,3}$/.test(k) && p && isNum(p.a) && isNum(p.t)) progress[k] = { a: p.a, t: p.t };
    }
  }
  const l = o.last as { s?: unknown; a?: unknown; t?: unknown } | null;
  const last = l && isNum(l.s) && isNum(l.a) && isNum(l.t) ? { s: l.s, a: l.a, t: l.t } : null;
  return { bookmarks, progress, last };
}

function read(): ReadingState {
  if (cache) return cache;
  try {
    cache = sanitize(JSON.parse(localStorage.getItem(KEY) ?? "null"));
  } catch {
    cache = EMPTY;
  }
  return cache;
}

function write(next: ReadingState) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable: keep in memory */
  }
  subs.forEach((s) => s());
}

function subscribe(cb: () => void) {
  subs.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      cb();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    subs.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function useReading(): ReadingState {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function isBookmarked(state: ReadingState, s: number, a: number) {
  return state.bookmarks.some((b) => b.s === s && b.a === a);
}

/** Returns true if the verse is now bookmarked. */
export function toggleBookmark(s: number, a: number): boolean {
  const st = read();
  const exists = isBookmarked(st, s, a);
  write({
    ...st,
    bookmarks: exists ? st.bookmarks.filter((b) => !(b.s === s && b.a === a)) : [{ s, a, t: Date.now() }, ...st.bookmarks],
  });
  return !exists;
}

export function recordProgress(s: number, a: number) {
  const st = read();
  if (st.last?.s === s && st.last.a === a) return;
  const t = Date.now();
  write({ ...st, progress: { ...st.progress, [s]: { a, t } }, last: { s, a, t } });
}

export const getReading = read;
export const subscribeReading = subscribe;
export function replaceReading(next: ReadingState) {
  write(sanitize(next));
}
export function clearReading() {
  write(EMPTY);
}
