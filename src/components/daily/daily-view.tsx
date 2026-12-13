"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { DuaCard } from "@/components/dashboard/dash-cards";
import type { DailyVerse } from "@/components/dashboard/dashboard";
import { answerText } from "@/components/quiz/quiz-player";
import { ButtonLink } from "@/components/ui/button";
import { IconArrow, IconBook, IconCap, IconCheck, IconSpark } from "@/components/ui/icons";
import { PageHeader } from "@/components/ui/page-header";
import { ProgressBar } from "@/components/learn/progress-bar";
import { dayOf } from "@/lib/garden/days";
import { goalProgress } from "@/lib/garden/engine";
import { useGarden } from "@/lib/garden/store";
import { COLLECTION_NAMES, type HadithRecord, type HadithText } from "@/lib/hadith/types";
import { fmt, formatNumber } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import { lessonTitle, PATHS } from "@/lib/learn/curriculum";
import { useLearn } from "@/lib/learn/store";
import { usePrefs } from "@/lib/prefs/store";
import { localDayNumber } from "@/lib/quran/daily";
import type { VerseLite } from "@/lib/quran/load";
import { isCorrect, pick, type Question } from "@/lib/quiz/types";

const CARD = "glass rounded-3xl p-6";
const noop = () => () => {};
const link = "inline-flex min-h-target items-center gap-1 font-semibold text-brand underline-offset-4 hover:underline";

/** The visitor's local date, known only after hydration. */
function useToday(): { day: string; n: number } | null {
  const key = useSyncExternalStore(noop, () => dayOf(new Date()), () => null);
  return key ? { day: key, n: localDayNumber(new Date(`${key}T12:00:00`)) } : null;
}

export function DailyView({ daily, duaVerses }: { daily: DailyVerse[]; duaVerses: Record<string, VerseLite> }) {
  const { t } = useI18n();
  const D = t.daily;
  const today = useToday();
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <PageHeader eyebrow={D.eyebrow} title={D.title} intro={D.intro} />
      <p className="mt-4 rounded-2xl border border-line bg-card p-4 text-sm text-muted" data-testid="daily-integrity">
        {D.integrity}
      </p>
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <VerseOfDay daily={daily} n={today?.n ?? null} />
        <HadithOfDay day={today?.day ?? null} />
        <TriviaOfDay day={today?.day ?? null} />
        <TopicOfDay />
        <section aria-labelledby="daily-dua">
          <h2 id="daily-dua" className="mb-2 px-1 text-xl font-semibold">
            {D.duaTitle}
          </h2>
          <DuaCard verses={duaVerses} />
        </section>
        <ReadingGoal day={today?.day ?? null} />
      </div>
    </div>
  );
}

export function VerseOfDay({ daily, n }: { daily: DailyVerse[]; n: number | null }) {
  const { t, lang } = useI18n();
  const prefs = usePrefs();
  const verse = n === null ? null : daily[n % daily.length];
  const showAm = prefs.translation === "am" || (lang === "am" && prefs.translation === "both");
  return (
    <section aria-labelledby="daily-verse" className={`girih ${CARD} lg:col-span-2`} data-testid="daily-verse">
      <h2 id="daily-verse" className="flex items-center gap-2 text-xl font-semibold">
        <IconBook className="text-brand" />
        {t.daily.verseTitle}
      </h2>
      {verse ? (
        <figure className="mt-4">
          <blockquote>
            <p lang="ar" dir="rtl" className="quran-text text-fg">
              {verse.ayah.ar}
            </p>
            {prefs.translation !== "none" && lang !== "ar" && (
              <p lang={showAm ? "am" : "en"} className="mt-3 text-lg">
                {showAm ? verse.ayah.am : verse.ayah.en}
              </p>
            )}
          </blockquote>
          <figcaption className="mt-4 text-sm text-muted">
            {lang === "ar" ? verse.nameAr : verse.nameTr} {verse.surah}:{verse.ayah.n}
          </figcaption>
          <div className="mt-4 flex flex-wrap gap-3">
            <ButtonLink href={`/quran/${verse.surah}?ayah=${verse.ayah.n}`} variant="secondary">
              {t.dashboard.openVerse}
            </ButtonLink>
            <ButtonLink href={`/companion?ref=${verse.surah}:${verse.ayah.n}`} variant="secondary">
              <IconSpark size={18} />
              {t.dashboard.explain}
            </ButtonLink>
          </div>
        </figure>
      ) : (
        <div className="skeleton mt-4 h-40" aria-hidden="true" />
      )}
    </section>
  );
}

type HadithState =
  | { s: "loading" }
  | { s: "unconfigured" }
  | { s: "empty" }
  | { s: "error" }
  | { s: "withheld" }
  | { s: "ok"; record: HadithRecord; text: HadithText | null };

export function HadithOfDay({ day }: { day: string | null }) {
  const { t, lang } = useI18n();
  const D = t.daily;
  const [state, setState] = useState<HadithState>({ s: "loading" });
  useEffect(() => {
    if (!day) return;
    let cancelled = false;
    const set = (s: HadithState) => !cancelled && setState(s);
    (async () => {
      try {
        const pickRes = await fetch(`/api/daily?day=${day}`);
        const pickBody = await pickRes.json();
        if (pickBody.status === "unconfigured") return set({ s: "unconfigured" });
        if (!pickRes.ok || pickBody.status !== "ok") return set({ s: "error" });
        if (!pickBody.hadith) return set({ s: "empty" });
        const record = pickBody.hadith as HadithRecord;
        const res = await fetch(`/api/hadith?kind=text&id=${record.id}`);
        const body = await res.json();
        if (body.status === "ok") return set({ s: "ok", record, text: body.text as HadithText });
        if (body.status === "mismatch" || body.status === "withheld" || body.status === "source_missing") return set({ s: "withheld" });
        if (body.status === "unconfigured") return set({ s: "ok", record, text: null });
        set({ s: "error" });
      } catch {
        set({ s: "error" });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [day]);

  const message =
    state.s === "loading" ? D.hadithLoading : state.s === "unconfigured" ? D.hadithUnconfigured : state.s === "empty" ? D.hadithEmpty : state.s === "withheld" ? D.hadithWithheld : state.s === "error" ? D.hadithError : null;
  const version = state.s === "ok" && state.text ? (lang === "ar" ? state.text.arabic : state.text.english) ?? state.text.english : null;

  return (
    <section aria-labelledby="daily-hadith" aria-busy={state.s === "loading"} className={CARD} data-testid="daily-hadith" data-state={state.s}>
      <h2 id="daily-hadith" className="flex items-center gap-2 text-xl font-semibold">
        <IconBook className="text-brand" />
        {D.hadithTitle}
      </h2>
      {message && <p className="mt-3 text-muted">{message}</p>}
      {state.s === "ok" && (
        <>
          <p className="mt-3 font-semibold" data-testid="daily-hadith-ref">
            {COLLECTION_NAMES[state.record.collection][lang === "ar" ? "ar" : "en"]} {state.record.hadithNumber}
          </p>
          <p className="text-sm text-muted">{fmt(t.evidence.hadithGrade, { grade: state.record.grade ?? "", by: state.record.gradedBy ?? "" })}</p>
          {version && (
            <div lang={version.lang === "ar" ? "ar" : "en"} dir={version.lang === "ar" ? "rtl" : "ltr"} className="mt-3 line-clamp-[8] space-y-2 text-fg">
              {version.paragraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          )}
          <p className="mt-2 text-xs text-muted">{t.evidence.hadithOrigin}</p>
          <Link href={`/hadith?id=${state.record.id}`} className={`mt-3 ${link}`}>
            {D.hadithOpen}
            <IconArrow size={16} className="rtl:-scale-x-100" />
          </Link>
        </>
      )}
    </section>
  );
}

type Simple = Extract<Question, { type: "mcq" | "true_false" | "identify_ref" }>;
const isSimple = (q: Question): q is Simple => q.type === "mcq" || q.type === "true_false" || q.type === "identify_ref";

export function TriviaOfDay({ day }: { day: string | null }) {
  const { t, lang } = useI18n();
  const D = t.daily;
  const [q, setQ] = useState<Simple | null | "error">(null);
  const [choice, setChoice] = useState<string | boolean | null>(null);
  useEffect(() => {
    if (!day) return;
    let cancelled = false;
    fetch(`/api/quiz?mode=daily&day=${day}`)
      .then((r) => r.json())
      .then((b) => {
        const first = Array.isArray(b.questions) ? (b.questions as Question[]).find(isSimple) : undefined;
        if (!cancelled) setQ(first ?? "error");
      })
      .catch(() => !cancelled && setQ("error"));
    return () => {
      cancelled = true;
    };
  }, [day]);

  const answered = choice !== null && q && q !== "error";
  const correct =
    answered && q
      ? q.type === "true_false"
        ? isCorrect(q, { type: "true_false", choice: choice as boolean })
        : isCorrect(q, { type: q.type, choice: choice as string })
      : false;
  const options: { id: string | boolean; label: string }[] =
    q && q !== "error"
      ? q.type === "true_false"
        ? [
            { id: true, label: D.triviaTrue },
            { id: false, label: D.triviaFalse },
          ]
        : q.options.map((o) => ({ id: o.id, label: pick(o.label, lang) }))
      : [];

  return (
    <section aria-labelledby="daily-trivia" className={CARD} data-testid="daily-trivia">
      <h2 id="daily-trivia" className="flex items-center gap-2 text-xl font-semibold">
        <IconCheck className="text-brand" />
        {D.triviaTitle}
      </h2>
      {q === null && <p className="mt-3 text-muted">{D.triviaLoading}</p>}
      {q === "error" && <p className="mt-3 text-muted">{D.triviaError}</p>}
      {q && q !== "error" && (
        <>
          {q.type === "identify_ref" && (
            <p lang="ar" dir="rtl" className="quran-text mt-3 text-fg">
              {q.verse.ar}
            </p>
          )}
          <p className="mt-3 text-lg font-semibold">{pick(q.prompt, lang)}</p>
          <div role="group" aria-label={pick(q.prompt, lang)} className="mt-3 grid gap-2">
            {options.map((o) => (
              <button
                key={String(o.id)}
                type="button"
                disabled={answered === true}
                aria-pressed={choice === o.id}
                onClick={() => setChoice(o.id)}
                className="press min-h-target rounded-2xl border-2 border-line px-4 py-2 text-start font-semibold hover:border-brand disabled:cursor-default aria-pressed:border-brand aria-pressed:bg-brand-soft"
              >
                {o.label}
              </button>
            ))}
          </div>
          {answered && (
            <div role="status" className="mt-3 rounded-2xl bg-surface-2 p-4" data-testid="daily-trivia-result" data-correct={correct ? "true" : "false"}>
              <p className="font-semibold">{correct ? D.triviaCorrect : fmt(D.triviaWrong, { answer: answerText(q, lang) })}</p>
              <p className="mt-1 text-sm">{pick(q.explanation, lang)}</p>
              <p className="mt-1 text-xs text-muted">{q.source.label}</p>
            </div>
          )}
          <Link href="/quiz" className={`mt-3 ${link}`}>
            {D.triviaMore}
            <IconArrow size={16} className="rtl:-scale-x-100" />
          </Link>
        </>
      )}
    </section>
  );
}

function TopicOfDay() {
  const { t, lang } = useI18n();
  const D = t.daily;
  const s = useLearn();
  const path = PATHS.find((p) => p.lessons.some((l) => !s.completed[l.id]));
  const lesson = path?.lessons.find((l) => !s.completed[l.id]);
  return (
    <section aria-labelledby="daily-topic" className={CARD} data-testid="daily-topic">
      <h2 id="daily-topic" className="flex items-center gap-2 text-xl font-semibold">
        <IconCap className="text-brand" />
        {D.topicTitle}
      </h2>
      {path && lesson ? (
        <>
          <p className="mt-3 text-sm text-muted">{D.topicNext}</p>
          <p className="mt-1 text-lg font-semibold">
            {t.learn.paths[path.id].title}: <span dir="auto">{lessonTitle(lesson, lang)}</span>
          </p>
          <Link href={`/learn/${path.id}#${lesson.id}`} className={`mt-3 ${link}`}>
            {D.topicOpen}
            <IconArrow size={16} className="rtl:-scale-x-100" />
          </Link>
        </>
      ) : (
        <p className="mt-3 text-muted">{D.topicDone}</p>
      )}
    </section>
  );
}

export function ReadingGoal({ day }: { day: string | null }) {
  const { t, lang } = useI18n();
  const D = t.daily;
  const g = useGarden();
  const goal = g.goals.find((x) => x.kind === "quran" && x.period === "day" && !x.paused);
  const p = goal && day ? goalProgress(goal, g.events, day) : null;
  return (
    <section aria-labelledby="daily-goal" className={CARD} data-testid="daily-goal">
      <h2 id="daily-goal" className="flex items-center gap-2 text-xl font-semibold">
        <IconBook className="text-brand" />
        {D.goalTitle}
      </h2>
      {p ? (
        <>
          <p className="mt-3 font-semibold">
            {fmt(D.goalProgress, { count: formatNumber(Math.min(p.count, p.target), lang), target: formatNumber(p.target, lang) })}
          </p>
          <div className="mt-2">
            <ProgressBar value={Math.min(p.count, p.target)} max={p.target} label={D.goalTitle} />
          </div>
          {p.done && <p className="mt-2 text-sm">{D.goalDone}</p>}
          <Link href="/garden" className={`mt-3 ${link}`}>
            {D.goalOpen}
            <IconArrow size={16} className="rtl:-scale-x-100" />
          </Link>
        </>
      ) : (
        <>
          <p className="mt-3 text-muted">{D.goalNone}</p>
          <Link href="/garden" className={`mt-3 ${link}`}>
            {D.goalSet}
            <IconArrow size={16} className="rtl:-scale-x-100" />
          </Link>
        </>
      )}
    </section>
  );
}
