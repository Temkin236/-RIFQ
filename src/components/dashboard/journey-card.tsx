"use client";

import { Rings3D } from "@/components/three/lazy";
import { C } from "@/components/three/palette";
import { fmt, formatNumber } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import { ALL_LESSONS } from "@/lib/learn/curriculum";
import { useLearn } from "@/lib/learn/store";
import { useIsDark } from "@/lib/prefs/store";
import { SURAHS, TOTAL_AYAHS } from "@/lib/quran/meta";
import { useReading } from "@/lib/quran/reading-store";
import { use3D } from "@/lib/three/use-3d";
import { ADHKAR } from "@/lib/worship/adhkar";
import { PRAYERS, prayerTimes } from "@/lib/worship/prayer";
import { useWorship } from "@/lib/worship/store";
import { usePrayerInfo } from "@/lib/worship/use-prayer";
import { useNow } from "@/lib/time/clock";

const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const DAILY = [...ADHKAR.morning, ...ADHKAR.evening];

/** Flat SVG rings: the fallback when 3D is off or unavailable. */
function FlatRings({ rings }: { rings: { key: string; value: number; color: string }[] }) {
  const radii = [44, 35, 26, 17];
  return (
    <svg viewBox="0 0 100 100" className="mx-auto size-56 -rotate-90" aria-hidden="true" data-testid="rings-flat">
      {rings.map((r, i) => {
        const c = 2 * Math.PI * radii[i];
        return (
          <g key={r.key}>
            <circle cx="50" cy="50" r={radii[i]} fill="none" stroke="var(--border)" strokeWidth="5" />
            <circle cx="50" cy="50" r={radii[i]} fill="none" stroke={r.color} strokeWidth="5" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - r.value)} />
          </g>
        );
      })}
    </svg>
  );
}

/**
 * Four rings drawn from real saved data only: verses reached, lessons completed, today's
 * morning and evening adhkar, and how far the current prayer interval has run. Values are
 * listed in text next to the rings, so the 3D view is never the only way to read them.
 */
export function JourneyCard() {
  const { t, lang } = useI18n();
  const S = t.scenes;
  const reading = useReading();
  const learn = useLearn();
  const worship = useWorship();
  const prayer = usePrayerInfo();
  const now = useNow();
  const dark = useIsDark();
  const s3 = use3D();

  const verses = Object.entries(reading.progress).reduce((n, [s, p]) => n + Math.min(p.a, SURAHS[Number(s) - 1]?.verses ?? 0), 0);
  const lessons = ALL_LESSONS.filter((l) => learn.completed[l.id]).length;
  const today = now ? dayKey(now) : "";
  const adhkarDone = DAILY.filter((d) => {
    const e = worship.adhkar[d.id];
    return e && e.day === today && e.n >= d.count;
  }).length;

  let prayerPct: number | null = null;
  let prevName: (typeof PRAYERS)[number] | null = null;
  if (prayer) {
    const { lat, lon, tz } = prayer.location;
    const yesterday = prayerTimes(lat, lon, tz, prayer.now, prayer.method, worship.madhab, -1);
    const options: [(typeof PRAYERS)[number], Date][] = [["isha", yesterday.isha], ...PRAYERS.map((p) => [p, prayer.times[p]] as [(typeof PRAYERS)[number], Date])];
    const past = options.filter(([, at]) => at.getTime() <= prayer.now.getTime());
    const prev = past[past.length - 1];
    if (prev) {
      const span = prayer.next.at.getTime() - prev[1].getTime();
      prayerPct = span > 0 ? Math.min(1, Math.max(0, (prayer.now.getTime() - prev[1].getTime()) / span)) : null;
      prevName = prev[0];
    }
  }

  const rings = [
    { key: "verses", value: verses / TOTAL_AYAHS, color: C.gold },
    { key: "learning", value: lessons / ALL_LESSONS.length, color: dark ? C.sage : C.forest },
    { key: "adhkar", value: adhkarDone / DAILY.length, color: dark ? C.ivory : C.mutedGold },
    { key: "prayer", value: prayerPct ?? 0, color: dark ? "#7fc3ac" : "#13705d" },
  ];
  const pct = (v: number) => formatNumber(Math.round(v * 1000) / 10, lang);

  const rows: { key: string; label: string; value: string; note?: string }[] = [
    { key: "verses", label: S.ringVerses, value: `${fmt(S.of, { done: formatNumber(verses, lang), total: formatNumber(TOTAL_AYAHS, lang) })} (${pct(rings[0].value)}%)`, note: S.ringVersesNote },
    { key: "learning", label: S.ringLearning, value: fmt(S.of, { done: formatNumber(lessons, lang), total: formatNumber(ALL_LESSONS.length, lang) }) },
    { key: "adhkar", label: S.ringAdhkar, value: fmt(S.of, { done: formatNumber(adhkarDone, lang), total: formatNumber(DAILY.length, lang) }) },
    {
      key: "prayer",
      label: S.ringPrayer,
      value: prayerPct != null && prevName ? fmt(S.ringPrayerValue, { pct: formatNumber(Math.round(prayerPct * 100), lang), prev: t.worship.prayers[prevName] }) : S.ringPrayerNone,
    },
  ];

  return (
    <section aria-labelledby="dash-journey" className="glass rounded-3xl p-6 lg:col-span-3" data-testid="journey-card">
      <h2 id="dash-journey" className="text-xl font-semibold">
        {S.journeyTitle}
      </h2>
      <p className="mt-1 text-sm text-muted">{S.journeyIntro}</p>
      <div className="mt-4 grid items-center gap-6 md:grid-cols-[minmax(0,18rem)_1fr]">
        <div className="relative mx-auto aspect-square w-full max-w-[18rem]" data-mode={s3.ready ? "webgl" : "static"}>
          {s3.active && (
            <Rings3D
              rings={rings}
              dark={dark}
              tier={s3.tier}
              reduced={s3.reduced}
              onReady={s3.onReady}
              onFail={s3.onFail}
              className={`absolute inset-0 transition-opacity duration-500 ${s3.ready ? "opacity-100" : "opacity-0"}`}
            />
          )}
          <div className={`grid h-full place-items-center ${s3.ready ? "invisible" : ""}`}>
            <FlatRings rings={rings} />
          </div>
        </div>
        <dl className="grid gap-3 sm:grid-cols-2">
          {rows.map((r, i) => (
            <div key={r.key} className="flex gap-3 rounded-2xl bg-surface-2 p-4">
              <span className="mt-1.5 size-3 shrink-0 rounded-full" style={{ background: rings[i].color }} aria-hidden="true" />
              <div>
                <dt className="text-sm text-muted">{r.label}</dt>
                <dd className="font-semibold">
                  {r.value}
                  {r.note && <span className="mt-1 block text-xs font-normal text-muted">{r.note}</span>}
                </dd>
              </div>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
