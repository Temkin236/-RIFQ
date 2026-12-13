"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { dayOf } from "@/lib/garden/days";
import { recordActivity } from "@/lib/garden/store";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import { personalBest, quizStore, recordAttempt, suggestTopics, trend } from "@/lib/quiz/store";
import { CATEGORIES, type Category, type Difficulty, type Question, type QuizMode } from "@/lib/quiz/types";
import { QuestionView } from "./quiz-player";

type Setup = { mode: QuizMode; category: Category; difficulty?: Difficulty; timed: boolean };
type Session =
  | { s: "loading" }
  | { s: "error" }
  | { s: "empty" }
  | { s: "play"; questions: Question[]; i: number; correct: number; answered: boolean }
  | { s: "done"; total: number; correct: number };

const PLAYABLE: QuizMode[] = ["daily", "quick", "learn", "challenge", "quran", "hadith", "review"];

const noSubscribe = () => () => {};

export function QuizHub() {
  const [setup, setSetup] = useState<Setup | null>(null);
  return setup ? <QuizSession setup={setup} onExit={() => setSetup(null)} /> : <Hub onStart={setSetup} />;
}

function Hub({ onStart }: { onStart: (s: Setup) => void }) {
  const { t } = useI18n();
  const Q = t.quiz;
  const ids = useId();
  const local = quizStore.use();
  const [category, setCategory] = useState<Category>("quran");
  const [difficulty, setDifficulty] = useState<"" | "1" | "2" | "3">("");
  const [timed, setTimed] = useState(false);
  const today = useSyncExternalStore(noSubscribe, () => dayOf(new Date()), () => null);
  const dailyScore = today ? local.daily[today] : undefined;

  const totals = Object.values(local.byCategory).reduce((a, v) => ({ attempted: a.attempted + v.attempted, correct: a.correct + v.correct }), { attempted: 0, correct: 0 });
  const tr = trend(local);
  const best = personalBest(local, "quick") ?? personalBest(local, "challenge");
  const suggestions = suggestTopics(local);

  const field = "mt-1 min-h-target w-full rounded-xl border-2 border-line-strong bg-card px-3";
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <PageHeader eyebrow={Q.eyebrow} title={Q.title} intro={Q.intro} />
      <p className="mt-4 max-w-3xl text-sm text-muted" data-testid="quiz-integrity">
        {Q.integrity}
      </p>

      <div className="mt-8 grid gap-4 rounded-3xl border border-line bg-card p-5 sm:grid-cols-3" role="group" aria-label={Q.modes.learn.title}>
        <label className="font-semibold">
          {Q.category}
          <select className={field} value={category} onChange={(e) => setCategory(e.target.value as Category)} data-testid="quiz-category">
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {Q.categories[c]}
              </option>
            ))}
          </select>
        </label>
        <label className="font-semibold">
          {Q.difficulty}
          <select className={field} value={difficulty} onChange={(e) => setDifficulty(e.target.value as "" | "1" | "2" | "3")}>
            <option value="">{Q.difficulties.any}</option>
            {(["1", "2", "3"] as const).map((d) => (
              <option key={d} value={d}>
                {Q.difficulties[d]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-3 self-end font-semibold">
          <input type="checkbox" className="h-6 w-6 accent-[var(--brand)]" checked={timed} onChange={(e) => setTimed(e.target.checked)} />
          {Q.timer}
        </label>
      </div>

      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {PLAYABLE.map((m) => {
          const count = m === "review" ? local.mistakes.length : null;
          const disabled = m === "review" && !count;
          return (
            <li key={m} className="flex flex-col rounded-3xl border border-line bg-card p-5 shadow-soft">
              <h2 id={`${ids}-${m}`} className="font-display text-xl font-semibold">
                {Q.modes[m].title}
              </h2>
              <p className="mt-1 flex-1 text-muted">{Q.modes[m].desc}</p>
              {m === "daily" && dailyScore !== undefined && <p className="mt-2 text-sm font-semibold text-accent-ink">{fmt(Q.dailyDone, { n: dailyScore })}</p>}
              {m === "review" && !count && <p className="mt-2 text-sm text-muted">{Q.noMistakes}</p>}
              <Button
                className="mt-4 self-start"
                disabled={disabled}
                aria-describedby={`${ids}-${m}`}
                data-testid={`quiz-start-${m}`}
                onClick={() =>
                  onStart({
                    mode: m,
                    category: m === "quran" ? "quran" : m === "hadith" ? "hadith" : category,
                    difficulty: difficulty ? (Number(difficulty) as Difficulty) : undefined,
                    timed: m === "challenge" && timed,
                  })
                }
              >
                {Q.start}
              </Button>
            </li>
          );
        })}
      </ul>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <section aria-labelledby="quiz-stats" className="rounded-3xl border border-line bg-card p-6" data-testid="quiz-stats">
          <h2 id="quiz-stats" className="font-display text-xl font-semibold">
            {Q.statsTitle}
          </h2>
          <p className="text-sm text-muted">{Q.statsPrivate}</p>
          <dl className="mt-4 grid grid-cols-3 gap-3 text-center">
            <div>
              <dt className="text-sm text-muted">{Q.statAttempted}</dt>
              <dd className="text-2xl font-semibold tabular-nums">{totals.attempted}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">{Q.statCorrect}</dt>
              <dd className="text-2xl font-semibold tabular-nums">{totals.correct}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">{Q.statAccuracy}</dt>
              <dd className="text-2xl font-semibold tabular-nums">{totals.attempted ? Math.round((100 * totals.correct) / totals.attempted) : 0}%</dd>
            </div>
          </dl>
          {best && <p className="mt-3 text-sm">{fmt(Q.statBest, { mode: Q.modes[best.mode].title })}: {best.correct}/{best.total}</p>}
          {tr && <p className="mt-1 text-sm">{fmt(Q.statTrend, { recent: Math.round(tr.recent * 100), before: Math.round(tr.before * 100) })}</p>}
        </section>
        <section aria-labelledby="quiz-path" className="rounded-3xl border border-line bg-card p-6" data-testid="quiz-path">
          <h2 id="quiz-path" className="font-display text-xl font-semibold">
            {Q.pathTitle}
          </h2>
          {suggestions.length ? (
            <ul className="mt-3 flex flex-wrap gap-2">
              {suggestions.map((c) => (
                <li key={c}>
                  <Button variant="secondary" onClick={() => onStart({ mode: "learn", category: c, timed: false })}>
                    {fmt(Q.pathItem, { topic: Q.categories[c] })}
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-muted">{Q.pathNone}</p>
          )}
        </section>
      </div>
    </div>
  );
}

function QuizSession({ setup, onExit }: { setup: Setup; onExit: () => void }) {
  const { t } = useI18n();
  const Q = t.quiz;
  const [session, setSession] = useState<Session>({ s: "loading" });
  const [round, setRound] = useState(0);
  const seedRef = useRef(0);

  useEffect(() => {
    let live = true;
    if (setup.mode === "review") {
      const qs = quizStore.get().mistakes.slice(0, 10).map((m) => m.q);
      queueMicrotask(() => live && setSession(qs.length ? { s: "play", questions: qs, i: 0, correct: 0, answered: false } : { s: "empty" }));
      return () => {
        live = false;
      };
    }
    const seed = Math.floor(Math.random() * 1e9);
    seedRef.current = seed;
    const p = new URLSearchParams({ mode: setup.mode, category: setup.category, seed: String(seed) });
    if (setup.mode === "daily") p.set("day", dayOf(new Date()));
    if (setup.difficulty) p.set("difficulty", String(setup.difficulty));
    fetch(`/api/quiz?${p}`)
      .then(async (r) => ({ ok: r.ok, body: await r.json() }))
      .then(({ ok, body }) => {
        if (!live) return;
        if (!ok || body.status !== "ok") return setSession({ s: "error" });
        const qs = body.questions as Question[];
        setSession(qs.length ? { s: "play", questions: qs, i: 0, correct: 0, answered: false } : { s: "empty" });
      })
      .catch(() => live && setSession({ s: "error" }));
    return () => {
      live = false;
    };
  }, [setup, round]);

  const next = () => {
    if (session.s !== "play") return;
    if (session.i + 1 >= session.questions.length) {
      const day = dayOf(new Date());
      recordAttempt({ mode: setup.mode, category: setup.category, total: session.questions.length, correct: session.correct, day, t: Date.now() });
      // A finished session is a Noor Streak learning activity (the daily set once a day, others once a session).
      const sessionRef = setup.mode === "daily" ? day : setup.mode === "review" ? String(Math.floor(Date.now() / 1000)) : String(seedRef.current);
      recordActivity("quiz", `${setup.mode}-${sessionRef}`);
      setSession({ s: "done", total: session.questions.length, correct: session.correct });
    } else setSession({ ...session, i: session.i + 1, answered: false });
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6" data-testid="quiz-session" data-mode={setup.mode}>
      <button type="button" onClick={onExit} className="inline-flex min-h-target items-center font-semibold text-brand underline underline-offset-4">
        {Q.back}
      </button>
      <p className="eyebrow mt-4">{Q.modes[setup.mode].title}</p>
      <div className="mt-4" aria-live="polite">
        {session.s === "loading" && <p className="text-muted">{Q.loading}</p>}
        {session.s === "error" && (
          <div role="alert" className="flex flex-wrap items-center gap-3 rounded-2xl bg-danger-soft p-4 font-semibold text-danger">
            {Q.error}
            <Button variant="secondary" onClick={() => setRound((r) => r + 1)}>
              {Q.retry}
            </Button>
          </div>
        )}
        {session.s === "empty" && <p data-testid="quiz-empty">{setup.mode === "review" ? Q.noMistakes : Q.empty}</p>}
      </div>
      {session.s === "play" && (
        <>
          <QuestionView
            key={`${round}-${session.i}`}
            q={session.questions[session.i]}
            index={session.i}
            total={session.questions.length}
            timed={setup.timed}
            onAnswered={(ok) => setSession((s) => (s.s === "play" ? { ...s, answered: true, correct: s.correct + (ok ? 1 : 0) } : s))}
          />
          {session.answered && (
            <Button className="mt-5" size="lg" onClick={next} data-testid="quiz-next">
              {session.i + 1 >= session.questions.length ? Q.finish : Q.next}
            </Button>
          )}
        </>
      )}
      {session.s === "done" && (
        <section className="rounded-3xl border border-line bg-card p-6" data-testid="quiz-results">
          <h2 className="font-display text-2xl font-semibold" tabIndex={-1} ref={(el) => el?.focus()}>
            {fmt(Q.results, { correct: session.correct, total: session.total })}
          </h2>
          <p className="mt-2 text-muted">{Q.resultsNote}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={() => setRound((r) => r + 1)}>{Q.again}</Button>
            <Button variant="secondary" onClick={onExit}>
              {Q.back}
            </Button>
          </div>
        </section>
      )}
    </div>
  );
}
