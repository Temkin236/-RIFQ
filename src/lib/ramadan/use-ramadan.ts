"use client";

import { useMemo } from "react";
import { setPrefs, usePrefs } from "@/lib/prefs/store";
import { useNow } from "@/lib/time/clock";
import { useWorship } from "@/lib/worship/store";
import { ramadanState, type RamadanChoice, type RamadanState } from "./detect";

/** Ramadan Mode for this person right now; null before hydration (the date is only known in the browser). */
export function useRamadan(): RamadanState | null {
  const prefs = usePrefs();
  const w = useWorship();
  const now = useNow();
  const tz = w.location?.tz;
  // Recompute at most once a minute (useNow ticks), so the switch at midnight needs no reload.
  const minute = now ? Math.floor(now.getTime() / 60_000) : null;
  return useMemo(
    () => (minute === null ? null : ramadanState(new Date(minute * 60_000), prefs.ramadan, tz, prefs.hijriOffset)),
    [minute, prefs.ramadan, prefs.hijriOffset, tz],
  );
}

export const setRamadanChoice = (ramadan: RamadanChoice) => setPrefs({ ramadan });
export const setHijriOffset = (hijriOffset: number) => setPrefs({ hijriOffset });
