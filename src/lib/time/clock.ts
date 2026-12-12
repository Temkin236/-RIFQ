"use client";

import { useSyncExternalStore } from "react";

/**
 * A shared clock that ticks every 30 seconds. On the server (and the first client render)
 * it returns null, so time-dependent text never mismatches during hydration.
 */
const STEP = 30_000;
const subs = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | null = null;
let now = 0;

function snapshot() {
  const t = Math.floor(Date.now() / STEP) * STEP;
  if (t !== now) now = t;
  return now;
}

function subscribe(cb: () => void) {
  subs.add(cb);
  if (!timer) timer = setInterval(() => subs.forEach((s) => s()), STEP / 3);
  return () => {
    subs.delete(cb);
    if (!subs.size && timer) {
      clearInterval(timer);
      timer = null;
    }
  };
}

/** Current time (rounded to 30 s), or null before hydration. */
export function useNow(): Date | null {
  const t = useSyncExternalStore(subscribe, snapshot, () => 0);
  return t ? new Date(t) : null;
}
