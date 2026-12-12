"use client";

import { useEffect, useId, useState } from "react";
import { announce } from "@/components/a11y/announcer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/controls";
import { PageHeader } from "@/components/ui/page-header";
import { addDays, daysInMonth, monthStart, type Day } from "@/lib/garden/days";
import {
  achievementProgress,
  COLLECTIBLES,
  GOAL_KINDS,
  GOAL_LIMITS,
  goalCompletions,
  goalProgress,
  inventory,
  isPaused,
  type Collectible,
  type Goal,
  type GoalKind,
  type Period,
} from "@/lib/garden/engine";
import {
  addNote,
  checkUnlocks,
  clearGarden,
  contextFor,
  deleteGoal,
  deleteNote,
  NOTE_MIN,
  removeEvent,
  saveGoal,
  setGardenSetting,
  setStreakPaused,
  today as todayFn,
  useGarden,
  type GardenState,
} from "@/lib/garden/store";
import { fmt, formatNumber, type Dictionary } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import { useSyncStatus } from "@/lib/sync/engine";
import { removeRemoteEvent } from "@/lib/sync/garden-sync";
import { getSupabase, useSession } from "@/lib/sync/supabase";
import { useNow } from "@/lib/time/clock";
import { GardenScene } from "./garden-scene";

type Lang = "en" | "am" | "ar";
const LOCALE: Record<Lang, string> = { en: "en-GB", am: "am-ET", ar: "ar" };

export function formatDay(day: Day, lang: Lang, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" }) {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString(LOCALE[lang], { ...opts, timeZone: "UTC" });
}

export function sceneSummary(inv: Record<Collectible, number>, G: Dictionary["garden"]): string | null {
  const parts = COLLECTIBLES.filter((c) => inv[c] > 0).map((c) => `${inv[c]} × ${G.collection.items[c]}`);
  return parts.length ? fmt(G.sceneLabel, { summary: parts.join(", ") }) : null;
}

const card = "p-6 sm:p-8";

export function GardenView() {
  const { t, lang } = useI18n();
  const G = t.garden;
  const state = useGarden();
  const now = useNow();
  const sync = useSyncStatus();
  useEffect(() => checkUnlocks(), []);
  // Until the clock is known on the client, render nothing time-dependent.
  if (!now) return <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6" aria-busy="true" />;
  const today = todayFn();
  const ctx = contextFor(state, today);
  const s = ctx.streak;
  const inv = inventory(state.unlocked);
  const summary = sceneSummary(inv, G);
  const message = s.pausedNow ? G.restful : s.welcomeBack ? G.welcomeBack : s.todayActive ? G.keepGoing : s.current > 0 ? G.notToday : null;
  const days = (n: number) => (n === 1 ? G.streak.day : fmt(G.streak.days, { n: formatNumber(n, lang) }));

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <PageHeader eyebrow={G.eyebrow} title={G.title} intro={G.intro} />
      <p className="mt-4 max-w-3xl text-sm text-muted" data-testid="garden-disclaimer">
        {G.disclaimer}
      </p>

      <Card className="mt-8 overflow-hidden">
        <GardenScene inventory={inv} label={summary ?? G.sceneEmpty} />
        <div className="p-6">
          {state.events.length === 0 ? (
            <>
              <h2 className="text-xl font-semibold">{G.emptyTitle}</h2>
              <p className="mt-2 max-w-2xl text-muted">{G.emptyBody}</p>
            </>
          ) : (
            message && (
              <p className="text-lg font-semibold text-fg" data-testid="garden-message">
                {message}
              </p>
            )
          )}
        </div>
      </Card>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="g-streak" className={`glass rounded-3xl ${card}`}>
          <h2 id="g-streak" className="text-xl font-semibold">
            {G.streak.title}
          </h2>
          <dl className="mt-4 grid grid-cols-2 gap-4" data-testid="garden-streak">
            {(
              [
                [G.streak.current, days(s.current)],
                [G.streak.longest, days(s.longest)],
                [G.streak.last7, formatNumber(s.last7, lang)],
                [G.streak.last30, formatNumber(s.last30, lang)],
                [G.streak.total, formatNumber(s.totalDays, lang)],
              ] as const
            ).map(([k, v]) => (
              <div key={k} className="rounded-2xl border border-line bg-surface-2/60 p-3">
                <dt className="text-sm text-muted">{k}</dt>
                <dd className="mt-1 text-2xl font-semibold tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-sm text-muted">{G.streak.rule}</p>
          <div className="mt-2 border-t border-line">
            <Switch label={G.streak.pause} description={G.streak.pauseHelp} checked={s.pausedNow} onChange={(v) => setStreakPaused(v, today)} />
            {s.pausedNow && (
              <p className="text-sm text-muted">
                {fmt(G.streak.paused, { date: formatDay(state.pauses.find((p) => p.to === null)?.from ?? today, lang) })}
              </p>
            )}
          </div>
        </section>

        <CalendarSection state={state} today={today} />
      </div>

      <GoalsSection state={state} today={today} />

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <NotesSection state={state} />
        <section aria-labelledby="g-collection" className={`glass rounded-3xl ${card}`}>
          <h2 id="g-collection" className="text-xl font-semibold">
            {G.collection.title}
          </h2>
          <ul className="mt-4 grid grid-cols-2 gap-3" data-testid="garden-collection">
            {COLLECTIBLES.map((c) => (
              <li key={c} className={`rounded-2xl border-2 p-3 ${inv[c] ? "border-accent/70 bg-accent/10" : "border-dashed border-line"}`}>
                <p className="font-semibold">{G.collection.items[c]}</p>
                <p className="text-sm text-muted">{inv[c] ? fmt(G.collection.count, { n: formatNumber(inv[c], lang) }) : G.collection.none}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <AchievementsSection state={state} today={today} />
      <ActivitySection state={state} />

      <section aria-labelledby="g-privacy" className={`mt-8 glass rounded-3xl ${card}`}>
        <h2 id="g-privacy" className="text-xl font-semibold">
          {G.privacy.title}
        </h2>
        <p className="mt-2 text-muted">{G.privacy.intro}</p>
        <p className="mt-1 text-sm text-muted">{sync === "off" ? G.privacy.local : G.privacy.synced}</p>
        <div className="mt-2 divide-y divide-line">
          <Switch label={G.privacy.enabled} description={G.privacy.enabledHelp} checked={state.settings.enabled} onChange={(v) => setGardenSetting("enabled", v)} />
          <Switch label={G.privacy.dashboard} checked={state.settings.showOnDashboard} onChange={(v) => setGardenSetting("showOnDashboard", v)} />
          <Switch label={G.privacy.celebrate} checked={state.settings.celebrate} onChange={(v) => setGardenSetting("celebrate", v)} />
        </div>
        <p className="mt-3 text-sm text-muted">{G.privacy.export}</p>
        <ResetGarden />
      </section>
    </div>
  );
}

function CalendarSection({ state, today }: { state: GardenState; today: Day }) {
  const { t, lang } = useI18n();
  const G = t.garden;
  const [offset, setOffset] = useState(0);
  const first = (() => {
    let m = monthStart(today);
    for (let i = 0; i < offset; i++) m = monthStart(addDays(m, -1));
    return m;
  })();
  const n = daysInMonth(first);
  const counts = new Map<string, number>();
  for (const e of state.events) counts.set(e.day, (counts.get(e.day) ?? 0) + 1);
  const lead = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7; // Monday first
  const cells = Array.from({ length: n }, (_, i) => addDays(first, i));
  const weekdays = Array.from({ length: 7 }, (_, i) => formatDay(addDays("2024-01-01", i), lang as Lang, { weekday: "short" }));
  const title = formatDay(first, lang as Lang, { month: "long", year: "numeric" });

  return (
    <section aria-labelledby="g-cal" className="glass rounded-3xl p-6 sm:p-8">
      <div className="flex items-center justify-between gap-2">
        <h2 id="g-cal" className="text-xl font-semibold">
          {G.calendar.title}
        </h2>
        <div className="flex gap-1">
          <Button variant="ghost" size="icon" aria-label={G.calendar.prev} onClick={() => setOffset((o) => Math.min(o + 1, 24))}>
            <span aria-hidden="true" className="rtl:-scale-x-100">‹</span>
          </Button>
          <Button variant="ghost" size="icon" aria-label={G.calendar.next} disabled={offset === 0} onClick={() => setOffset((o) => Math.max(o - 1, 0))}>
            <span aria-hidden="true" className="rtl:-scale-x-100">›</span>
          </Button>
        </div>
      </div>
      <p className="mt-1 font-semibold text-muted" aria-live="polite">
        {title}
      </p>
      <div className="mt-3 grid grid-cols-7 gap-1 text-center text-xs text-muted" aria-hidden="true">
        {weekdays.map((w) => (
          <span key={w}>{w}</span>
        ))}
      </div>
      <ol className="mt-1 grid grid-cols-7 gap-1" aria-label={title} data-testid="garden-calendar">
        {Array.from({ length: lead }, (_, i) => (
          <li key={`x${i}`} aria-hidden="true" />
        ))}
        {cells.map((d) => {
          const c = counts.get(d) ?? 0;
          const paused = !c && d <= today && isPaused(d, state.pauses);
          const label = formatDay(d, lang as Lang, { day: "numeric", month: "long" });
          const text = c ? fmt(G.calendar.active, { date: label, n: formatNumber(c, lang) }) : paused ? fmt(G.calendar.paused, { date: label }) : fmt(G.calendar.none, { date: label });
          return (
            <li key={d} className="aspect-square">
              <span
                className={`flex h-full items-center justify-center rounded-lg text-sm tabular-nums ${
                  c ? "bg-brand font-semibold text-on-brand" : paused ? "border-2 border-dashed border-accent text-fg" : "text-muted"
                } ${d === today ? "ring-2 ring-accent ring-offset-1 ring-offset-surface" : ""}`}
                aria-current={d === today ? "date" : undefined}
              >
                <span aria-hidden="true">{formatNumber(Number(d.slice(8)), lang)}</span>
                <span className="sr-only">{text}</span>
              </span>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 flex flex-wrap gap-4 text-sm text-muted">
        <span className="inline-flex items-center gap-2">
          <span aria-hidden="true" className="inline-flex size-5 items-center justify-center rounded bg-brand text-[10px] text-on-brand">
            ✓
          </span>
          {G.calendar.legendActive}
        </span>
        <span className="inline-flex items-center gap-2">
          <span aria-hidden="true" className="size-5 rounded border-2 border-dashed border-accent" />
          {G.calendar.legendPaused}
        </span>
      </p>
    </section>
  );
}

function GoalForm({ initial, onDone }: { initial?: Goal; onDone: () => void }) {
  const { t } = useI18n();
  const G = t.garden.goals;
  const id = useId();
  const [kind, setKind] = useState<GoalKind>(initial?.kind ?? "quran");
  const [target, setTarget] = useState(String(initial?.target ?? 5));
  const [period, setPeriod] = useState<Period>(initial?.period ?? "week");
  const max = GOAL_LIMITS[kind];
  const num = Number(target);
  const valid = Number.isInteger(num) && num >= 1 && num <= max;
  const field = "mt-1 block w-full min-h-target rounded-xl border-2 border-line-strong bg-surface px-3 text-fg";
  return (
    <form
      className="mt-4 grid gap-4 rounded-2xl border-2 border-brand/40 p-4 sm:grid-cols-4 sm:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        saveGoal({ id: initial?.id, kind, target: num, period, paused: initial?.paused ?? false });
        announce(G.saved, { force: true });
        onDone();
      }}
      data-testid="goal-form"
    >
      <label className="font-semibold" htmlFor={`${id}-k`}>
        {G.kind}
        <select id={`${id}-k`} className={field} value={kind} onChange={(e) => setKind(e.target.value as GoalKind)}>
          {GOAL_KINDS.map((k) => (
            <option key={k} value={k}>
              {G.kinds[k]}
            </option>
          ))}
        </select>
      </label>
      <label className="font-semibold" htmlFor={`${id}-t`}>
        {G.target}
        <input
          id={`${id}-t`}
          className={field}
          type="number"
          inputMode="numeric"
          min={1}
          max={max}
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          aria-invalid={!valid}
        />
      </label>
      <label className="font-semibold" htmlFor={`${id}-p`}>
        {G.period}
        <select id={`${id}-p`} className={field} value={period} onChange={(e) => setPeriod(e.target.value as Period)}>
          {(["day", "week", "month"] as const).map((p) => (
            <option key={p} value={p}>
              {G.periods[p]}
            </option>
          ))}
        </select>
      </label>
      <div className="flex gap-2">
        <Button type="submit" disabled={!valid}>
          {G.save}
        </Button>
        <Button variant="secondary" onClick={onDone}>
          {G.cancel}
        </Button>
      </div>
    </form>
  );
}

function GoalsSection({ state, today }: { state: GardenState; today: Day }) {
  const { t, lang } = useI18n();
  const G = t.garden.goals;
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const history = state.goals
    .flatMap((g) => goalCompletions(g, state.events, today).map((k) => ({ g, k })))
    .sort((a, b) => (a.k.slice(1) < b.k.slice(1) ? 1 : -1))
    .slice(0, 8);

  return (
    <section aria-labelledby="g-goals" className="mt-8 glass rounded-3xl p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="g-goals" className="text-xl font-semibold">
          {G.title}
        </h2>
        {editing !== "new" && <Button onClick={() => setEditing("new")}>{G.add}</Button>}
      </div>
      <p className="mt-2 text-muted">{G.intro}</p>
      {editing === "new" && <GoalForm onDone={() => setEditing(null)} />}
      {state.goals.length === 0 && editing !== "new" ? (
        <p className="mt-4 text-muted">{G.empty}</p>
      ) : (
        <ul className="mt-4 grid gap-3 md:grid-cols-2" data-testid="goal-list">
          {state.goals.map((g) => {
            const p = goalProgress(g, state.events, today);
            const pct = Math.round((Math.min(p.count, p.target) / p.target) * 100);
            const name = `${G.kinds[g.kind]} · ${G.periodShort[g.period]}`;
            return (
              <li key={g.id} className="rounded-2xl border-2 border-line p-4">
                {editing === g.id ? (
                  <GoalForm initial={g} onDone={() => setEditing(null)} />
                ) : (
                  <>
                    <p className="font-semibold">
                      {name}
                      {g.paused && <span className="ms-2 rounded-full bg-surface-2 px-2 py-0.5 text-xs">{G.paused}</span>}
                    </p>
                    <div
                      role="progressbar"
                      aria-label={name}
                      aria-valuemin={0}
                      aria-valuemax={p.target}
                      aria-valuenow={Math.min(p.count, p.target)}
                      aria-valuetext={fmt(G.progress, { count: formatNumber(p.count, lang), target: formatNumber(p.target, lang) })}
                      className="mt-3 h-3 overflow-hidden rounded-full bg-surface-2"
                    >
                      <div className={`h-full rounded-full ${p.done ? "bg-accent" : "bg-brand"}`} style={{ width: `${pct}%` }} />
                    </div>
                    <p className="mt-1 text-sm text-muted">
                      {fmt(G.progress, { count: formatNumber(p.count, lang), target: formatNumber(p.target, lang) })}
                      {p.done && <> · <strong className="text-fg">{G.done}</strong></>}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button variant="secondary" onClick={() => setEditing(g.id)} aria-label={`${G.edit}: ${name}`}>
                        {G.edit}
                      </Button>
                      <Button variant="secondary" onClick={() => saveGoal({ ...g, paused: !g.paused })} aria-label={`${g.paused ? G.resume : G.pause}: ${name}`}>
                        {g.paused ? G.resume : G.pause}
                      </Button>
                      <Button variant="danger" onClick={() => setConfirmDelete(g.id)} aria-label={`${G.delete}: ${name}`}>
                        {G.delete}
                      </Button>
                    </div>
                    {confirmDelete === g.id && (
                      <div role="alertdialog" aria-labelledby={`del-${g.id}`} className="mt-3 rounded-xl border-2 border-danger bg-danger-soft p-3">
                        <p id={`del-${g.id}`} className="font-semibold text-danger">
                          {G.deleteConfirm}
                        </p>
                        <div className="mt-2 flex gap-2">
                          <Button
                            variant="danger"
                            autoFocus
                            onClick={() => {
                              deleteGoal(g.id);
                              setConfirmDelete(null);
                              announce(G.deleted, { force: true });
                            }}
                          >
                            {G.delete}
                          </Button>
                          <Button variant="secondary" onClick={() => setConfirmDelete(null)}>
                            {G.cancel}
                          </Button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <h3 className="mt-6 font-semibold">{G.history}</h3>
      {history.length ? (
        <ul className="mt-2 space-y-1 text-sm" data-testid="goal-history">
          {history.map(({ g, k }) => (
            <li key={`${g.id}${k}`}>
              {G.kinds[g.kind]} ({formatNumber(g.target, lang)}) · {k[0] === "m" ? formatDay(`${k.slice(1)}-01`, lang as Lang, { month: "long", year: "numeric" }) : formatDay(k.slice(1), lang as Lang)}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-muted">{G.historyEmpty}</p>
      )}
    </section>
  );
}

function NotesSection({ state }: { state: GardenState }) {
  const { t, lang } = useI18n();
  const N = t.garden.notes;
  const id = useId();
  const [kind, setKind] = useState<"reflection" | "kindness">("reflection");
  const [text, setText] = useState("");
  const [error, setError] = useState(false);
  return (
    <section aria-labelledby="g-notes" className="glass rounded-3xl p-6 sm:p-8">
      <h2 id="g-notes" className="text-xl font-semibold">
        {N.title}
      </h2>
      <p className="mt-2 text-muted">{N.intro}</p>
      <form
        className="mt-4 space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!addNote(kind, text)) {
            setError(true);
            return;
          }
          setText("");
          setError(false);
          announce(N.saved, { force: true });
        }}
      >
        <fieldset>
          <legend className="font-semibold">{N.kindLabel}</legend>
          <div className="mt-2 flex flex-wrap gap-4">
            {(["reflection", "kindness"] as const).map((k) => (
              <label key={k} className="inline-flex min-h-target items-center gap-2">
                <input type="radio" name={`${id}-kind`} value={k} checked={kind === k} onChange={() => setKind(k)} className="size-5 accent-[var(--brand)]" />
                {N[k]}
              </label>
            ))}
          </div>
        </fieldset>
        <label htmlFor={`${id}-text`} className="block font-semibold">
          {N.textLabel}
        </label>
        <textarea
          id={`${id}-text`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={3}
          maxLength={2000}
          aria-describedby={`${id}-hint`}
          aria-invalid={error}
          className="block w-full rounded-xl border-2 border-line-strong bg-surface p-3 text-fg"
        />
        <p id={`${id}-hint`} className={`text-sm ${error ? "font-semibold text-danger" : "text-muted"}`} role={error ? "alert" : undefined}>
          {fmt(error ? N.tooShort : N.hint, { n: formatNumber(NOTE_MIN, lang) })}
        </p>
        <Button type="submit">{N.save}</Button>
      </form>
      {state.notes.length > 0 && (
        <>
          <h3 className="mt-6 font-semibold">{N.list}</h3>
          <ul className="mt-2 max-h-80 space-y-2 overflow-y-auto" data-testid="garden-notes">
            {[...state.notes].reverse().map((n) => (
              <li key={n.id} className="rounded-xl border border-line p-3">
                <p className="text-sm text-muted">
                  {N[n.kind]} · {formatDay(n.day, lang as Lang)}
                </p>
                <p className="mt-1 whitespace-pre-wrap">{n.text}</p>
                <button
                  type="button"
                  className="mt-1 min-h-target text-sm font-semibold text-danger underline-offset-4 hover:underline"
                  onClick={() => {
                    deleteNote(n.id);
                    announce(N.deleted, { force: true });
                  }}
                >
                  {N.delete}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function AchievementsSection({ state, today }: { state: GardenState; today: Day }) {
  const { t, lang } = useI18n();
  const A = t.garden.achievements;
  const progress = achievementProgress(contextFor(state, today));
  const when = new Map(state.unlocked.map((u) => [u.id, u.day]));
  return (
    <section aria-labelledby="g-ach" className="mt-8 glass rounded-3xl p-6 sm:p-8">
      <h2 id="g-ach" className="text-xl font-semibold">
        {A.title}
      </h2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="garden-achievements">
        {progress.map(({ def, value }) => {
          const day = when.get(def.id);
          const text = A.list[def.id];
          return (
            <li key={def.id} className={`rounded-2xl border-2 p-4 ${day ? "border-accent/70 bg-accent/10" : "border-line"}`}>
              <p className="text-xs font-semibold uppercase tracking-wide text-accent-ink">
                {A.categories[def.category]} · {t.garden.collection.items[def.collectible]}
              </p>
              <p className="mt-1 font-semibold">
                {day && <span aria-hidden="true">✓ </span>}
                {text.title}
              </p>
              <p className="text-sm text-muted">{text.how}</p>
              <p className="mt-2 text-sm font-semibold">
                {day ? fmt(A.earned, { date: formatDay(day, lang as Lang) }) : fmt(A.progress, { value: formatNumber(value, lang), goal: formatNumber(def.goal, lang) })}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function ActivitySection({ state }: { state: GardenState }) {
  const { t, lang } = useI18n();
  const { session } = useSession();
  const A = t.garden.activity;
  const recent = [...state.events].sort((a, b) => b.t - a.t).slice(0, 12);
  return (
    <section aria-labelledby="g-act" className="mt-8 glass rounded-3xl p-6 sm:p-8">
      <h2 id="g-act" className="text-xl font-semibold">
        {A.title}
      </h2>
      <p className="mt-1 text-sm text-muted">{A.removeHelp}</p>
      {recent.length === 0 ? (
        <p className="mt-3 text-muted">{A.empty}</p>
      ) : (
        <ul className="mt-3 divide-y divide-line" data-testid="garden-activity">
          {recent.map((e) => {
            const label = fmt(A.kinds[e.kind], { ref: e.ref });
            return (
              <li key={e.id} className="flex items-center justify-between gap-3 py-2">
                <span>
                  {label} <span className="text-sm text-muted">· {formatDay(e.day, lang as Lang, { day: "numeric", month: "short" })}</span>
                </span>
                <Button
                  variant="ghost"
                  onClick={() => {
                    removeEvent(e.id);
                    const sb = getSupabase();
                    if (sb && session) void removeRemoteEvent(sb, e.id);
                    announce(A.removed, { force: true });
                  }}
                  aria-label={`${A.remove}: ${label}`}
                >
                  {A.remove}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function ResetGarden() {
  const { t } = useI18n();
  const P = t.garden.privacy;
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="mt-4">
      <Button variant="danger" onClick={() => setConfirm(true)}>
        {P.reset}
      </Button>
      {confirm && (
        <div role="alertdialog" aria-labelledby="g-reset" className="mt-3 rounded-2xl border-2 border-danger bg-danger-soft p-4">
          <p id="g-reset" className="font-semibold text-danger">
            {P.resetConfirm}
          </p>
          <div className="mt-3 flex gap-2">
            <Button
              variant="danger"
              autoFocus
              onClick={() => {
                clearGarden();
                setConfirm(false);
                announce(P.resetDone, { force: true });
              }}
            >
              {P.reset}
            </Button>
            <Button variant="secondary" onClick={() => setConfirm(false)}>
              {t.garden.goals.cancel}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
