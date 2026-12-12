"use client";

import { Card } from "@/components/ui/card";
import { Segmented } from "@/components/ui/controls";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import { useNow } from "@/lib/time/clock";
import { hijriDate } from "@/lib/worship/hijri";
import { METHOD_DETAILS, METHODS, PRAYERS, defaultMethodFor, formatTime, minutesUntil, type Method } from "@/lib/worship/prayer";
import { setWorship, useWorship } from "@/lib/worship/store";
import { localeFor, usePrayerInfo } from "@/lib/worship/use-prayer";
import { LocationPicker } from "./location-picker";

export function durationText(mins: number, t: { hours: string; minutes: string }) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h ? fmt(t.hours, { h, m }) : fmt(t.minutes, { m });
}

export function PrayerTimesView() {
  const { t, lang } = useI18n();
  const W = t.worship;
  const w = useWorship();
  const info = usePrayerInfo();
  const now = useNow();
  const locale = localeFor(lang);
  const tz = w.location?.tz;

  return (
    <div className="mt-10 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <div className="space-y-6">
        {now && (
          <Card className="p-6 sm:p-8">
            <p className="eyebrow">{W.hijri}</p>
            <p className="mt-2 font-display text-3xl font-semibold" data-testid="hijri-date">
              {hijriDate(now, lang, tz) ?? "—"}
            </p>
            <p className="mt-1 text-muted">
              {new Intl.DateTimeFormat(locale, { dateStyle: "full", timeZone: tz }).format(now)}
            </p>
            <p className="mt-3 text-sm text-muted">{W.hijriNote}</p>
          </Card>
        )}

        <Card className="p-6 sm:p-8">
          <LocationPicker startOpen={false} />
        </Card>

        {info && (
          <Card className="overflow-hidden">
            <div className="bg-brand p-6 text-on-brand sm:p-8">
              <p className="text-sm font-semibold uppercase tracking-[0.14em] opacity-90">{W.next}</p>
              <p className="mt-2 font-display text-4xl font-semibold" data-testid="next-prayer">
                {fmt(W.nextIn, { prayer: W.prayers[info.next.name], time: durationText(minutesUntil(info.next.at, info.now), W) })}
              </p>
              <p className="mt-1 text-lg opacity-90">
                {fmt(W.nextAt, { prayer: W.prayers[info.next.name], time: formatTime(info.next.at, info.location.tz, locale) })}
              </p>
            </div>
            <div className="p-6 sm:p-8">
              <h2 className="font-display text-2xl font-semibold">
                {fmt(W.timesFor, { date: new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: info.location.tz }).format(info.now) })}
              </h2>
              <table className="mt-4 w-full text-lg" data-testid="prayer-table">
                <caption className="sr-only">{fmt(W.location.current, { place: info.location.label })}</caption>
                <tbody>
                  {PRAYERS.map((p) => {
                    const isNext = info.next.name === p && info.next.at.getTime() === info.times[p].getTime();
                    return (
                      <tr key={p} className={`border-b border-line last:border-0 ${isNext ? "font-semibold text-brand" : ""}`}>
                        <th scope="row" className="py-3 text-start font-semibold">
                          {W.prayers[p]}
                          {isNext && <span className="ms-2 rounded-full bg-brand-soft px-2 py-0.5 text-sm text-brand">{W.next}</span>}
                        </th>
                        <td className="py-3 text-end tabular-nums">{formatTime(info.times[p], info.location.tz, locale)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p className="mt-3 text-sm text-muted">{W.sunriseNote}</p>
            </div>
          </Card>
        )}
      </div>

      {w.location && (
        <Card className="h-fit p-6 sm:p-8">
          <h2 className="font-display text-2xl font-semibold">{W.settings.title}</h2>
          <label htmlFor="method" className="mt-4 block font-semibold">
            {W.settings.method}
          </label>
          <select
            id="method"
            value={w.method ?? ""}
            onChange={(e) => setWorship((s) => ({ ...s, method: (e.target.value || null) as Method | null }))}
            className="mt-1 min-h-target w-full rounded-xl border-2 border-line-strong bg-card px-3 font-semibold text-fg"
          >
            <option value="">
              {W.settings.methodDefault} ({defaultMethodFor(w.location.tz)})
            </option>
            {METHODS.map((m) => (
              <option key={m} value={m}>
                {m} · {METHOD_DETAILS[m]}
              </option>
            ))}
          </select>
          <Segmented
            label={W.settings.asr}
            value={w.madhab}
            onChange={(v) => setWorship((s) => ({ ...s, madhab: v }))}
            options={[
              { value: "shafi", label: W.settings.shafi },
              { value: "hanafi", label: W.settings.hanafi },
            ]}
          />
          <p className="mt-2 text-sm text-muted">{W.settings.explain}</p>
          <p className="mt-3 text-sm text-muted">{W.offlineOk}</p>
        </Card>
      )}
    </div>
  );
}
