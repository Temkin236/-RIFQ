"use client";

import { Segmented } from "@/components/ui/controls";
import { fmt, formatNumber } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import { usePrefs } from "@/lib/prefs/store";
import type { RamadanChoice } from "@/lib/ramadan/detect";
import { setHijriOffset, setRamadanChoice, useRamadan } from "@/lib/ramadan/use-ramadan";
import { useNow } from "@/lib/time/clock";
import { hijriDate } from "@/lib/worship/hijri";
import { useWorship } from "@/lib/worship/store";

/** Ramadan Mode setting (automatic / on / off) and the moon-sighting adjustment. Applies instantly. */
export function RamadanControls({ compact = false }: { compact?: boolean }) {
  const { t, lang } = useI18n();
  const R = t.ramadan;
  const prefs = usePrefs();
  const r = useRamadan();
  const tz = useWorship().location?.tz;
  const now = useNow();
  const shifted = now ? new Date(now.getTime() + prefs.hijriOffset * 86_400_000) : null;
  return (
    <div data-testid="ramadan-controls" data-active={r?.active ? "true" : "false"}>
      <Segmented<RamadanChoice>
        label={R.modeTitle}
        value={prefs.ramadan}
        onChange={setRamadanChoice}
        options={[
          { value: "auto", label: R.modeAuto },
          { value: "on", label: R.modeOn },
          { value: "off", label: R.modeOff },
        ]}
      />
      <p role="status" className="text-sm font-semibold">
        {r?.active ? R.modeActive : R.modeInactive}
        {r && shifted && !r.calendar && r.hijri && <span className="font-normal text-muted"> {fmt(R.notRamadan, { date: hijriDate(shifted, lang, tz) ?? "" })}</span>}
      </p>
      {!compact && (
        <div className="mt-4">
          <label htmlFor="hijri-offset" className="font-semibold">
            {R.offsetLabel}
          </label>
          <select
            id="hijri-offset"
            value={prefs.hijriOffset}
            onChange={(e) => setHijriOffset(Number(e.target.value))}
            className="mt-2 block min-h-target w-full max-w-xs rounded-xl border-2 border-line bg-card px-3"
          >
            {[-2, -1, 0, 1, 2].map((n) => (
              <option key={n} value={n}>
                {fmt(R.offsetValue, { n: `${n > 0 ? "+" : ""}${formatNumber(n, lang)}` })}
              </option>
            ))}
          </select>
          <p className="mt-2 text-sm text-muted">{R.hijriNote}</p>
        </div>
      )}
    </div>
  );
}
