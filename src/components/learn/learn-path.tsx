"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { announce } from "@/components/a11y/announcer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { IconArrow, IconCheck, IconPlay, IconStop } from "@/components/ui/icons";
import { PageHeader } from "@/components/ui/page-header";
import { fmt, formatNumber } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import { LETTERS, letterForms, PATHS, PLACE_OF, quizOptions, type Bi, type Lesson, type PathId } from "@/lib/learn/curriculum";
import { recordActivity } from "@/lib/garden/store";
import { completeLesson, recordQuiz, togglePracticed, uncompleteLesson, useLearn } from "@/lib/learn/store";
import { usePrefs } from "@/lib/prefs/store";
import { ayahAudioUrl } from "@/lib/quran/audio";
import type { VerseLite } from "@/lib/quran/load";
import { getSurahMeta, surahName } from "@/lib/quran/meta";
import { ProgressBar } from "./progress-bar";

const MANUAL_LESSON_MS = 45_000;

export function LearnPath({ pathId, verses }: { pathId: PathId; verses: Record<string, VerseLite> }) {
  const { t, lang } = useI18n();
  const L = t.learn;
  const path = PATHS.find((p) => p.id === pathId)!;
  const s = useLearn();
  const done = path.lessons.filter((l) => s.completed[l.id]).length;
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
      <Link href="/learn" className="inline-flex min-h-target items-center gap-2 font-semibold text-brand underline-offset-4 hover:underline">
        <IconArrow size={18} className="-scale-x-100 rtl:scale-x-100" />
        {L.back}
      </Link>
      <PageHeader eyebrow={L.title} title={L.paths[pathId].title} intro={L.paths[pathId].body}>
        <div className="mt-6 max-w-md">
          <p className="mb-2 text-sm font-semibold">{fmt(L.progress, { done: formatNumber(done, lang), total: formatNumber(path.lessons.length, lang) })}</p>
          <ProgressBar value={done} max={path.lessons.length} label={L.paths[pathId].title} />
        </div>
      </PageHeader>
      {lang === "am" && (pathId === "harakat" || pathId === "tajweed") && <p className="mt-6 rounded-2xl bg-surface-2 p-4 text-sm">{L.amharicNote}</p>}
      <ol className="mt-10 space-y-8">
        {path.lessons.map((lesson, i) => (
          <li key={lesson.id} id={lesson.id} className="scroll-mt-28">
            <LessonCard lesson={lesson} n={i + 1} next={path.lessons[i + 1]?.id} verses={verses} />
          </li>
        ))}
      </ol>
      {pathId === "tajweed" && <p className="mt-8 rounded-2xl border border-line p-4 text-sm">{L.tajweed.note}</p>}
    </div>
  );
}

function bi(text: Bi, lang: string) {
  return lang === "ar" ? text.ar : text.en;
}

function LessonCard({ lesson, n, next, verses }: { lesson: Lesson; n: number; next?: string; verses: Record<string, VerseLite> }) {
  const { t, lang } = useI18n();
  const L = t.learn;
  const s = useLearn();
  const isDone = !!s.completed[lesson.id];
  const opened = useRef(0);
  useEffect(() => {
    opened.current = Date.now();
  }, []);
  const title =
    lesson.kind === "letters"
      ? lesson.letters.map((i) => LETTERS[i].ch).join(" ")
      : lesson.kind === "reading"
        ? surahName(getSurahMeta(lesson.surah)!, lang)
        : bi(lesson.title, lang);
  const toggle = () => {
    if (isDone) uncompleteLesson(lesson.id);
    else {
      completeLesson(lesson.id);
      // RIFQ Garden counts a lesson marked done by hand only after time spent on it.
      if (opened.current && Date.now() - opened.current >= MANUAL_LESSON_MS) recordActivity("lesson", lesson.id);
      announce(L.lessonDone, { force: true });
    }
  };
  return (
    <Card className="p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow">{fmt(L.lesson, { n: formatNumber(n, lang) })}</p>
          <h2 className="mt-1 font-display text-2xl font-semibold" lang={lesson.kind === "letters" ? "ar" : undefined}>
            {title}
          </h2>
        </div>
        {isDone && (
          <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-3 py-1 text-sm font-semibold text-brand">
            <IconCheck size={16} />
            {L.completed}
          </span>
        )}
      </div>
      <div className="mt-6">
        {lesson.kind === "letters" && <LettersLesson lesson={lesson} />}
        {lesson.kind === "harakat" && (
          <>
            <p lang={lang === "ar" ? "ar" : "en"} className="text-lg">
              {bi(lesson.body, lang)}
            </p>
            <h3 className="mt-5 font-semibold">{L.examples}</h3>
            <ul className="mt-2 flex flex-wrap gap-3">
              {lesson.examples.map((e) => (
                <li key={e.ar} className="rounded-2xl border border-line bg-surface-2 px-6 py-3 text-center">
                  <span lang="ar" dir="rtl" className="block font-quran text-5xl leading-[1.8]">
                    {e.ar}
                  </span>
                  <span className="text-muted">{e.tr}</span>
                </li>
              ))}
            </ul>
          </>
        )}
        {lesson.kind === "tajweed" && (
          <dl className="grid gap-4 sm:grid-cols-2">
            {lesson.rules.map((r) => (
              <div key={r.name.en} className="rounded-2xl border border-line p-4">
                <dt className="font-semibold">{bi(r.name, lang)}</dt>
                {r.letters && (
                  <dd className="mt-1">
                    <span className="sr-only">{L.tajweed.letters}: </span>
                    <span lang="ar" dir="rtl" className="font-quran text-2xl tracking-wide text-accent-ink">
                      {r.letters}
                    </span>
                  </dd>
                )}
                <dd className="mt-1 text-muted" lang={lang === "ar" ? "ar" : "en"}>
                  {bi(r.body, lang)}
                </dd>
              </div>
            ))}
          </dl>
        )}
        {lesson.kind === "reading" && <ReadingLesson surah={lesson.surah} lessonId={lesson.id} verses={verses} />}
      </div>
      <div className="mt-6 flex flex-wrap gap-2 border-t border-line pt-5">
        <Button variant={isDone ? "secondary" : "primary"} onClick={toggle} aria-pressed={isDone}>
          {isDone ? L.markIncomplete : L.markComplete}
        </Button>
        {next && isDone && (
          <a href={`#${next}`} className="press inline-flex min-h-target items-center gap-2 rounded-xl px-4 font-semibold text-brand hover:bg-surface-2">
            {L.next}
            <IconArrow size={18} className="rtl:-scale-x-100" />
          </a>
        )}
      </div>
    </Card>
  );
}

function LettersLesson({ lesson }: { lesson: Extract<Lesson, { kind: "letters" }> }) {
  const { t, lang } = useI18n();
  const L = t.learn;
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const total = lesson.letters.length;
  const answered = Object.keys(answers).length;
  const right = lesson.letters.filter((i) => answers[i] === i).length;
  const name = (i: number) => (lang === "ar" ? LETTERS[i].nameAr : LETTERS[i].name);

  const answer = (q: number, choice: number) => {
    if (answers[q] !== undefined) return;
    const nextAnswers = { ...answers, [q]: choice };
    setAnswers(nextAnswers);
    announce(fmt(choice === q ? L.quiz.correct : L.quiz.wrong, { name: name(q) }), { force: true });
    if (Object.keys(nextAnswers).length === total) {
      const score = lesson.letters.filter((i) => nextAnswers[i] === i).length;
      recordQuiz(lesson.id, score / total);
      if (score === total) {
        completeLesson(lesson.id);
        recordActivity("lesson", lesson.id);
        setTimeout(() => announce(L.quiz.allRight, { force: true }), 900);
      }
    }
  };

  return (
    <>
      <ul className="grid gap-4 sm:grid-cols-2">
        {lesson.letters.map((i) => {
          const l = LETTERS[i];
          const f = letterForms(l);
          return (
            <li key={l.ch} className="rounded-2xl border border-line p-5">
              <div className="flex items-center gap-5">
                <span lang="ar" dir="rtl" className="font-quran text-7xl leading-[1.6] text-fg" aria-hidden="true">
                  {l.ch}
                </span>
                <dl>
                  <dt className="sr-only">{L.letter.name}</dt>
                  <dd className="text-xl font-semibold">
                    {l.name} · <span lang="ar">{l.nameAr}</span>
                  </dd>
                  <dt className="mt-1 inline text-sm text-muted">{L.letter.sound}: </dt>
                  <dd className="inline text-sm text-muted" lang="en">
                    {l.sound}
                  </dd>
                  {PLACE_OF[l.ch] && (
                    <>
                      <dt className="mt-1 block text-sm font-semibold">{L.letter.place}</dt>
                      <dd className="text-sm" data-testid="letter-place">
                        {L.places[PLACE_OF[l.ch]]}
                      </dd>
                    </>
                  )}
                </dl>
              </div>
              <p className="mt-3 text-sm font-semibold">{L.letter.forms}</p>
              <ul className="mt-1 flex flex-wrap gap-2" lang="ar" dir="rtl">
                {(["isolated", "initial", "medial", "final"] as const).map((k) =>
                  f[k] ? (
                    <li key={k} className="rounded-xl bg-surface-2 px-3 py-1 text-center">
                      <span className="block font-quran text-3xl leading-[1.7]">{f[k]}</span>
                      <span className="text-xs text-muted" lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
                        {L.letter[k]}
                      </span>
                    </li>
                  ) : null,
                )}
              </ul>
              {!l.joins && <p className="mt-2 text-sm text-muted">{L.letter.noJoin}</p>}
            </li>
          );
        })}
      </ul>

      <section aria-labelledby={`${lesson.id}-quiz`} className="mt-8 rounded-2xl bg-surface-2 p-5">
        <h3 id={`${lesson.id}-quiz`} className="text-lg font-semibold">
          {L.quiz.title}
        </h3>
        <ol className="mt-3 space-y-5">
          {lesson.letters.map((q, qi) => {
            const chosen = answers[q];
            return (
              <li key={q}>
                <fieldset>
                  <legend className="flex items-center gap-3 font-semibold">
                    {formatNumber(qi + 1, lang)}. {L.quiz.prompt}
                    <span lang="ar" dir="rtl" className="font-quran text-4xl leading-[1.6]">
                      {LETTERS[q].ch}
                    </span>
                  </legend>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {quizOptions(q).map((o) => {
                      const state = chosen === undefined ? "" : o === q ? "border-success bg-success/10" : o === chosen ? "border-danger bg-danger-soft" : "opacity-70";
                      return (
                        <button
                          key={o}
                          type="button"
                          disabled={chosen !== undefined}
                          onClick={() => answer(q, o)}
                          aria-pressed={chosen === o}
                          className={`press min-h-target rounded-xl border-2 border-line-strong bg-card px-4 font-semibold disabled:cursor-default ${state}`}
                        >
                          {name(o)}
                          {chosen !== undefined && o === q && <IconCheck size={16} className="ms-1 inline" aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>
                  {chosen !== undefined && (
                    <p className={`mt-1 text-sm font-semibold ${chosen === q ? "text-success" : "text-danger"}`}>
                      {fmt(chosen === q ? L.quiz.correct : L.quiz.wrong, { name: name(q) })}
                    </p>
                  )}
                </fieldset>
              </li>
            );
          })}
        </ol>
        {answered === total && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <p className="font-semibold" data-testid={`${lesson.id}-score`}>
              {right === total ? L.quiz.allRight : fmt(L.quiz.score, { score: formatNumber(right, lang), total: formatNumber(total, lang) })}
            </p>
            {right < total && (
              <Button variant="secondary" onClick={() => setAnswers({})}>
                {L.quiz.again}
              </Button>
            )}
          </div>
        )}
      </section>
    </>
  );
}

function ReadingLesson({ surah, lessonId, verses }: { surah: number; lessonId: string; verses: Record<string, VerseLite> }) {
  const { t, lang } = useI18n();
  const L = t.learn;
  const prefs = usePrefs();
  const s = useLearn();
  const meta = getSurahMeta(surah)!;
  const list = Array.from({ length: meta.verses }, (_, i) => verses[`${surah}:${i + 1}`]).filter(Boolean);
  const done = list.filter((v) => s.practiced[`${surah}:${v.n}`]).length;
  const [playing, setPlaying] = useState<number | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);

  const play = (v: VerseLite) => {
    const a = audio.current;
    if (!a) return;
    if (playing === v.n) {
      a.pause();
      setPlaying(null);
      return;
    }
    a.src = ayahAudioUrl(prefs.reciter, v.g);
    a.playbackRate = prefs.playbackRate;
    setPlaying(v.n);
    a.play().catch(() => setPlaying(null));
  };

  const mark = (v: VerseLite) => {
    const key = `${surah}:${v.n}`;
    const wasDone = !!s.practiced[key];
    togglePracticed(key);
    if (!wasDone && done + 1 === list.length) {
      completeLesson(lessonId);
      recordActivity("lesson", lessonId);
      announce(L.lessonDone, { force: true });
    }
  };

  return (
    <>
      <p className="text-muted">{prefs.mode === "visual" || prefs.captions ? L.reading.introVisual : L.reading.intro}</p>
      <p className="mt-3 text-sm font-semibold">{fmt(L.reading.progress, { done: formatNumber(done, lang), total: formatNumber(list.length, lang) })}</p>
      <ol className="mt-4 space-y-4">
        {list.map((v) => {
          const key = `${surah}:${v.n}`;
          const practiced = !!s.practiced[key];
          return (
            <li key={v.n} className={`rounded-2xl border p-4 ${playing === v.n ? "border-accent bg-surface-2" : "border-line"}`}>
              <p lang="ar" dir="rtl" className="quran-text text-fg">
                {v.ar} <span className="text-accent-ink">﴿{v.n.toLocaleString("ar-EG")}﴾</span>
              </p>
              {prefs.transliteration && (
                <p className="mt-1 text-muted" lang="ar-Latn">
                  {v.tr}
                </p>
              )}
              {lang !== "ar" && <p className="mt-1">{lang === "am" ? v.am : v.en}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                <Button variant="secondary" onClick={() => play(v)} aria-pressed={playing === v.n}>
                  {playing === v.n ? <IconStop /> : <IconPlay />}
                  {playing === v.n ? L.reading.stop : L.reading.listen}
                  <span className="sr-only">
                    {" "}
                    {surah}:{v.n}
                  </span>
                </Button>
                <Button variant={practiced ? "ghost" : "primary"} onClick={() => mark(v)} aria-pressed={practiced}>
                  {practiced && <IconCheck />}
                  {practiced ? L.reading.practiced : L.reading.markPracticed}
                  <span className="sr-only">
                    {" "}
                    {surah}:{v.n}
                  </span>
                </Button>
              </div>
            </li>
          );
        })}
      </ol>
      <Link href={`/quran/${surah}`} className="mt-4 inline-flex min-h-target items-center gap-2 font-semibold text-brand underline-offset-4 hover:underline">
        {L.reading.openReader}
        <IconArrow size={18} className="rtl:-scale-x-100" />
      </Link>
      <audio ref={audio} onEnded={() => setPlaying(null)} onError={() => setPlaying(null)} preload="none" className="hidden" />
    </>
  );
}
