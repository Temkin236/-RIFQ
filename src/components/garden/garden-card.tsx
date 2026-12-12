"use client";

import Link from "next/link";
import { ACHIEVEMENTS, goalProgress, inventory } from "@/lib/garden/engine";
import { contextFor, today as todayFn, useGarden } from "@/lib/garden/store";
import { fmt, formatNumber } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import { useNow } from "@/lib/time/clock";
import { GardenScene } from "./garden-scene";
import { sceneSummary } from "./garden-view";

/** Dashboard preview: streak, active goals, latest milestone and a small garden picture. */
export function GardenCard() {
  const { t, lang } = useI18n();
  const G = t.garden;
  const state = useGarden();
  const now = useNow();
  if (!now || !state.settings.showOnDashboard) return null;
  const today = todayFn();
  const s = contextFor(state, today).streak;
  const goals = state.goals.filter((g) => !g.paused).slice(0, 3);
  const latest = [...state.unlocked].sort((a, b) => b.t - a.t)[0];
  const latestDef = latest && ACHIEVEMENTS.find((a) => a.id === latest.id);
  const inv = inventory(state.unlocked);
  const message = s.pausedNow ? G.restful : s.welcomeBack ? G.welcomeBack : s.todayActive ? G.keepGoing : null;

  return (
    <section aria-labelledby="dash-garden" className="glass overflow-hidden rounded-3xl lg:col-span-2" data-testid="garden-card">
      <GardenScene inventory={inv} label={sceneSummary(inv, G) ?? G.sceneEmpty} compact />
      <div className="p-6">
        <h2 id="dash-garden" className="text-xl font-semibold">
          {G.dash.title}
        </h2>
        {message && <p className="mt-1 text-muted">{message}</p>}
        <dl className="mt-4 grid gap-3 sm:grid-cols-3">
          <div>
            <dt className="text-sm text-muted">{G.streak.current}</dt>
            <dd className="text-2xl font-semibold tabular-nums">
              {s.current === 1 ? G.streak.day : fmt(G.streak.days, { n: formatNumber(s.current, lang) })}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-muted">{G.streak.last7}</dt>
            <dd className="text-2xl font-semibold tabular-nums">{formatNumber(s.last7, lang)}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted">{G.dash.recent}</dt>
            <dd className="font-semibold">{latestDef ? G.achievements.list[latestDef.id].title : G.dash.none}</dd>
          </div>
        </dl>
        {goals.length > 0 && (
          <>
            <h3 className="mt-4 text-sm font-semibold text-muted">{G.dash.goalsToday}</h3>
            <ul className="mt-1 space-y-1">
              {goals.map((g) => {
                const p = goalProgress(g, state.events, today);
                return (
                  <li key={g.id}>
                    {G.goals.kinds[g.kind]} · {G.goals.periodShort[g.period]}:{" "}
                    <strong>{fmt(G.goals.progress, { count: formatNumber(p.count, lang), target: formatNumber(p.target, lang) })}</strong>
                    {p.done && <span className="sr-only">. {G.goals.done}</span>}
                    {p.done && <span aria-hidden="true"> ✓</span>}
                  </li>
                );
              })}
            </ul>
          </>
        )}
        <Link href="/garden" className="mt-4 inline-flex min-h-target items-center gap-1 font-semibold text-brand underline-offset-4 hover:underline">
          {G.dash.open}
        </Link>
      </div>
    </section>
  );
}
