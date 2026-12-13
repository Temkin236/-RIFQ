"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { ProgressBar } from "@/components/learn/progress-bar";
import { PageHeader } from "@/components/ui/page-header";
import { IconArrow } from "@/components/ui/icons";
import { formatDay } from "@/components/garden/garden-view";
import { daysInMonth, monthStart, weekStart, type Day } from "@/lib/garden/days";
import { KINDS, type ActivityEvent } from "@/lib/garden/engine";
import { calendarDays, MILESTONES, noorSummary, TREATS, type NoorSummary } from "@/lib/garden/noor";
import { today as todayDay, useGarden } from "@/lib/garden/store";
import { fmt, formatNumber } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import type { Lang } from "@/lib/prefs/types";
import { Crescent, Lantern, TreatIcon } from "./art";

const noop = () => () => {};
const CARD = "glass rounded-3xl p-6";

/** Today's local date, known only in the browser. */
export function useToday(): Day | null {
  return useSyncExternalStore(noop, todayDay, () => null);
}

export function NoorHeaderCard({ s, compact = false }: { s: NoorSummary; compact?: boolean }) {
  const { t, lang } = useI18n();
  const R = t.ramadan;
  const n = (x: number) => formatNumber(x, lang);
  return (
    <section aria-labelledby="noor-streak" className={`${CARD} relative overflow-hidden`} data-testid="noor-card">
      <Lantern size={70} className="ramadan-lantern absolute end-4 top-0 opacity-80" />
      <h2 id="noor-streak" className="flex items-center gap-3 text-xl font-semibold">
        <Crescent size={40} />
        {R.noorTitle}
      </h2>
      <dl className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-surface-2 p-4">
          <dt className="text-sm text-muted">{R.current}</dt>
          <dd className="font-display text-3xl font-semibold" data-testid="noor-current">
            {fmt(s.current === 1 ? R.dayUnit : R.daysUnit, { n: n(s.current) })}
          </dd>
        </div>
        <div className="rounded-2xl bg-surface-2 p-4">
          <dt className="text-sm text-muted">{R.best}</dt>
          <dd className="font-display text-3xl font-semibold" data-testid="noor-best">
            {fmt(s.best === 1 ? R.dayUnit : R.daysUnit, { n: n(s.best) })}
          </dd>
        </div>
      </dl>
      <p className="mt-3 font-semibold" data-testid="noor-today" data-done={s.todayActive ? "true" : "false"}>
        {s.todayActive ? R.todayDone : R.todayNot}
      </p>
      {s.next ? (
        <div className="mt-3">
          <p className="flex items-center gap-2 text-sm">
            <TreatIcon treat={s.next.treat} size={28} />
            {fmt(R.nextMilestone, { name: R.treats[s.next.treat], n: n(s.next.n) })}
          </p>
          <div className="mt-2">
            <ProgressBar value={s.next.progress} max={s.next.n} label={fmt(R.nextMilestone, { name: R.treats[s.next.treat], n: n(s.next.n) })} />
          </div>
        </div>
      ) : (
        <p className="mt-3 text-sm">{R.allMilestones}</p>
      )}
      {compact && (
        <Link href="/noor" className="mt-4 inline-flex min-h-target items-center gap-1 font-semibold text-brand underline-offset-4 hover:underline">
          {R.openNoor}
          <IconArrow size={16} className="rtl:-scale-x-100" />
        </Link>
      )}
    </section>
  );
}

function DayGrid({ events, from, count, today, label, lang }: { events: ActivityEvent[]; from: Day; count: number; today: Day; label: string; lang: Lang }) {
  const { t } = useI18n();
  const R = t.ramadan;
  const days = calendarDays(events, from, count, today);
  return (
    <div>
      <h3 className="font-semibold">{label}</h3>
      <ol className="mt-2 grid grid-cols-7 gap-1.5" aria-label={label}>
        {days.map((d) => {
          const status = d.future ? R.futureDay : d.active ? R.activeDay : R.restDay;
          return (
            <li
              key={d.day}
              className={`noor-day flex aspect-square min-h-9 items-center justify-center rounded-xl text-sm font-semibold ${d.active ? "" : "bg-surface-2"} ${d.today ? "ring-2 ring-[var(--focus)]" : ""} ${d.future ? "border border-dashed border-line text-muted" : ""}`}
              data-active={d.active ? "true" : "false"}
              data-day={d.day}
            >
              <span aria-hidden="true">{formatNumber(Number(d.day.slice(8)), lang)}</span>
              <span className="sr-only">
                {formatDay(d.day, lang, { weekday: "long", day: "numeric", month: "long" })}: {status}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function NoorView() {
  const { t, lang } = useI18n();
  const R = t.ramadan;
  const G = t.garden;
  const g = useGarden();
  const today = useToday();
  if (!today) return <div className="mx-auto max-w-5xl px-4 py-12" aria-busy="true" />;
  const s = noorSummary(g.events, today, g.pauses);
  const todays = g.events.filter((e) => e.day === today);
  const todayKinds = KINDS.filter((k) => todays.some((e) => e.kind === k)).map((k) => `${R.kinds[k]}: ${formatNumber(todays.filter((e) => e.kind === k).length, lang)}`);
  const recent = [...g.events].sort((a, b) => b.t - a.t).slice(0, 12);
  const ms = monthStart(today);
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <PageHeader eyebrow={R.noorEyebrow} title={R.noorTitle} intro={R.noorIntro} />
      <p className="mt-4 rounded-2xl border border-line bg-card p-4 text-sm text-muted">{R.noorPrivacy}</p>
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <NoorHeaderCard s={s} />
        <section aria-labelledby="noor-cal" className={CARD}>
          <h2 id="noor-cal" className="sr-only">
            {R.week}
          </h2>
          {todayKinds.length > 0 && <p className="mb-3 text-sm">{fmt(R.todayList, { list: todayKinds.join(", ") })}</p>}
          <DayGrid events={g.events} from={weekStart(today)} count={7} today={today} label={R.week} lang={lang} />
          <div className="mt-5">
            <DayGrid events={g.events} from={ms} count={daysInMonth(today)} today={today} label={`${R.month} · ${formatDay(today, lang, { month: "long", year: "numeric" })}`} lang={lang} />
          </div>
        </section>

        <section aria-labelledby="noor-collection" className={`${CARD} lg:col-span-2`} data-testid="noor-collection">
          <h2 id="noor-collection" className="text-xl font-semibold">
            {R.collectionTitle}
          </h2>
          <p className="mt-1 text-sm text-muted">{R.collectionNote}</p>
          {s.total === 0 && <p className="mt-3">{R.collectionEmpty}</p>}
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {TREATS.map((tr) => {
              const count = s.counts[tr];
              const milestone = MILESTONES.find((m) => m.treat === tr && m.n > 1);
              return (
                <li key={tr} data-testid="noor-treat" data-treat={tr} data-count={count} className={`flex flex-col items-center rounded-2xl border border-line bg-card p-3 text-center ${count ? "" : "border-dashed"}`}>
                  <TreatIcon treat={tr} size={52} className={count ? "" : "opacity-40 grayscale"} />
                  <span className="mt-2 text-sm font-semibold">{R.treats[tr]}</span>
                  <span className="text-xs text-muted">{count ? fmt(R.earned, { n: formatNumber(count, lang) }) : milestone ? fmt(R.locked, { n: formatNumber(milestone.n, lang) }) : "—"}</span>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="noor-history" className={`${CARD} lg:col-span-2`}>
          <h2 id="noor-history" className="text-xl font-semibold">
            {R.historyTitle}
          </h2>
          {recent.length === 0 ? (
            <p className="mt-3 text-muted">{R.historyEmpty}</p>
          ) : (
            <ul className="mt-3 divide-y divide-line" data-testid="noor-history">
              {recent.map((e) => (
                <li key={e.id} className="py-2">
                  {fmt(G.activity.kinds[e.kind], { ref: e.ref })} <span className="text-sm text-muted">· {formatDay(e.day, lang, { day: "numeric", month: "short" })}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
