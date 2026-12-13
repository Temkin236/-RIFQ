"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { HadithOfDay, TriviaOfDay, VerseOfDay } from "@/components/daily/daily-view";
import type { DailyVerse } from "@/components/dashboard/dashboard";
import { Button, ButtonLink } from "@/components/ui/button";
import { IconArrow, IconBookmark, IconCheck, IconCrescent } from "@/components/ui/icons";
import { monthStart } from "@/lib/garden/days";
import { noorSummary } from "@/lib/garden/noor";
import { addNote, NOTE_MIN, useGarden } from "@/lib/garden/store";
import { fmt, formatNumber } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import { localDayNumber } from "@/lib/quran/daily";
import { useReading } from "@/lib/quran/reading-store";
import { useRamadan } from "@/lib/ramadan/use-ramadan";
import { formatTime } from "@/lib/worship/prayer";
import { localeFor, usePrayerInfo } from "@/lib/worship/use-prayer";
import { Crescent, Lantern } from "./art";
import { NoorHeaderCard, useToday } from "./noor-view";
import { RamadanControls } from "./ramadan-controls";

const CARD = "glass rounded-3xl p-6";
const link = "inline-flex min-h-target items-center gap-1 font-semibold text-brand underline-offset-4 hover:underline";

/** The Ramadan greeting with the real Hijri date (Umm al-Qura, with the person's offset). */
export function RamadanGreeting() {
  const { t, lang } = useI18n();
  const R = t.ramadan;
  const r = useRamadan();
  return (
    <section aria-labelledby="ramadan-greeting" data-testid="ramadan-greeting" className="ramadan-hero relative overflow-hidden rounded-3xl p-6 sm:p-8" data-theme="dark">
      <Lantern size={84} className="ramadan-lantern absolute end-6 top-0 max-sm:hidden" />
      <div className="relative flex items-center gap-4">
        <Crescent size={64} className="ramadan-moon-inline shrink-0" />
        <div>
          <h2 id="ramadan-greeting" lang={lang === "ar" ? "ar" : undefined} className="font-display text-3xl font-semibold sm:text-4xl">
            {R.greeting}
          </h2>
          {lang !== "ar" && (
            <p lang="ar" dir="rtl" className="mt-1 text-end font-quran text-2xl text-[var(--accent)]">
              رمضان كريم
            </p>
          )}
          <p className="mt-1">{R.greetingSub}</p>
          {r?.hijri && r.calendar && (
            <p className="mt-2 font-semibold text-[var(--accent)]" data-testid="ramadan-day">
              {fmt(R.dayOf, { day: formatNumber(r.hijri.day, lang), year: formatNumber(r.hijri.year, lang) })}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

/** Fajr and Maghrib for the saved location, computed by the same engine as the prayer page. */
export function SuhoorIftar() {
  const { t, lang } = useI18n();
  const R = t.ramadan;
  const info = usePrayerInfo();
  const locale = localeFor(lang);
  return (
    <section aria-labelledby="ramadan-times" className={CARD} data-testid="ramadan-times">
      <h2 id="ramadan-times" className="flex items-center gap-2 text-xl font-semibold">
        <IconCrescent className="text-brand" />
        {R.iftarTitle}
      </h2>
      {info ? (
        <>
          <dl className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-surface-2 p-4">
              <dt className="text-sm text-muted">{R.suhoor}</dt>
              <dd className="font-display text-2xl font-semibold tabular-nums">{formatTime(info.times.fajr, info.location.tz, locale)}</dd>
            </div>
            <div className="rounded-2xl bg-surface-2 p-4">
              <dt className="text-sm text-muted">{R.iftar}</dt>
              <dd className="font-display text-2xl font-semibold tabular-nums">{formatTime(info.times.maghrib, info.location.tz, locale)}</dd>
            </div>
          </dl>
          <p className="mt-3 text-sm text-muted">{fmt(R.timesNote, { place: info.location.label, method: info.method })}</p>
        </>
      ) : (
        <>
          <p className="mt-3 text-muted">{R.timesSetup}</p>
          <Link href="/worship" className={`mt-2 ${link}`}>
            {R.timesCta}
            <IconArrow size={16} className="rtl:-scale-x-100" />
          </Link>
        </>
      )}
    </section>
  );
}

function RamadanQuiz() {
  const { t } = useI18n();
  const R = t.ramadan;
  const [state, setState] = useState<"loading" | "none" | "ready" | "error">("loading");
  useEffect(() => {
    let live = true;
    fetch("/api/quiz?mode=learn&category=ramadan")
      .then((r) => r.json())
      .then((b) => live && setState(b.status === "ok" ? (b.questions?.length ? "ready" : "none") : "error"))
      .catch(() => live && setState("error"));
    return () => {
      live = false;
    };
  }, []);
  return (
    <section aria-labelledby="ramadan-quiz" className={CARD} data-testid="ramadan-quiz" data-state={state}>
      <h2 id="ramadan-quiz" className="flex items-center gap-2 text-xl font-semibold">
        <IconCheck className="text-brand" />
        {R.ramadanQuizTitle}
      </h2>
      {state === "loading" && <p className="mt-3 text-muted">{t.daily.triviaLoading}</p>}
      {(state === "none" || state === "error") && <p className="mt-3 text-muted">{state === "none" ? R.ramadanQuizNone : t.daily.triviaError}</p>}
      {state === "ready" && (
        <ButtonLink href="/quiz" variant="secondary" className="mt-3">
          {R.ramadanQuizStart}
        </ButtonLink>
      )}
      <div className="mt-5 border-t border-line pt-4">
        <h3 className="font-semibold">{R.quranChallengeTitle}</h3>
        <p className="mt-1 text-sm text-muted">{R.quranChallengeBody}</p>
        <ButtonLink href="/quiz" variant="secondary" className="mt-3">
          {R.quranChallengeStart}
        </ButtonLink>
      </div>
    </section>
  );
}

function Reflection() {
  const { t } = useI18n();
  const R = t.ramadan;
  const [text, setText] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const save = () => {
    if (text.trim().length < NOTE_MIN) return setMsg(fmt(R.reflectionShort, { n: String(NOTE_MIN) }));
    if (addNote("reflection", text.trim())) {
      setText("");
      setMsg(R.reflectionSaved);
    }
  };
  return (
    <section aria-labelledby="ramadan-reflection" className={CARD}>
      <h2 id="ramadan-reflection" className="text-xl font-semibold">
        {R.reflectionTitle}
      </h2>
      <label htmlFor="ramadan-reflection-text" className="mt-2 block text-sm text-muted">
        {R.reflectionPrompt}
      </label>
      <textarea
        id="ramadan-reflection-text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        maxLength={2000}
        className="mt-2 w-full rounded-2xl border-2 border-line bg-card p-3"
      />
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <Button onClick={save}>{R.reflectionSave}</Button>
        {msg && (
          <p role="status" className="text-sm" data-testid="reflection-status">
            {msg}
          </p>
        )}
      </div>
    </section>
  );
}

/** This Hijri month's learning, counted from the activity record (no estimates). */
export function RamadanJourney() {
  const { t, lang } = useI18n();
  const R = t.ramadan;
  const g = useGarden();
  const reading = useReading();
  const today = useToday();
  if (!today) return null;
  const from = monthStart(today);
  const month = g.events.filter((e) => e.day >= from && e.day <= today);
  const n = (x: number) => formatNumber(x, lang);
  return (
    <section aria-labelledby="ramadan-journey" className={CARD} data-testid="ramadan-journey">
      <h2 id="ramadan-journey" className="text-xl font-semibold">
        {R.journeyTitle}
      </h2>
      <p className="mt-3">
        {fmt(R.journeyBody, {
          days: n(new Set(month.map((e) => e.day)).size),
          verses: n(new Set(month.filter((e) => e.kind === "quran").map((e) => e.ref)).size),
          lessons: n(month.filter((e) => e.kind === "lesson").length),
          quizzes: n(month.filter((e) => e.kind === "quiz").length),
        })}
      </p>
      <p className="mt-3 flex items-center gap-2">
        <IconBookmark size={18} className="text-brand" />
        {fmt(R.savedVerses, { n: n(reading.bookmarks.length) })}
      </p>
      <div className="mt-2 flex flex-wrap gap-x-5">
        <Link href="/quran" className={link}>
          {R.openSaved}
        </Link>
        <Link href="/worship/adhkar" className={link}>
          {R.adhkarLink}
        </Link>
      </div>
    </section>
  );
}

export function RamadanView({ daily }: { daily: DailyVerse[] }) {
  const { t } = useI18n();
  const R = t.ramadan;
  const g = useGarden();
  const today = useToday();
  const n = today === null ? null : localDayNumber(new Date(`${today}T12:00:00`));
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <p className="eyebrow">{R.eyebrow}</p>
      <h1 className="mt-1 font-display text-4xl font-semibold tracking-tight sm:text-5xl">{R.title}</h1>
      <p className="mt-3 max-w-3xl text-lg text-muted">{R.intro}</p>
      <ButtonLink href="/ramadan/about" variant="secondary" className="mt-4" data-testid="ramadan-about-link">
        <IconCrescent size={20} aria-hidden="true" />
        {t.ramadanAbout.button}
      </ButtonLink>
      <div className="mt-6">
        <RamadanGreeting />
      </div>
      <section aria-label={R.modeTitle} className={`${CARD} mt-6`}>
        <RamadanControls />
      </section>
      <h2 className="mt-10 font-display text-2xl font-semibold">{R.challengesTitle}</h2>
      <div className="mt-4 grid gap-6 lg:grid-cols-2">
        <VerseOfDay daily={daily} n={n} />
        {today && <NoorHeaderCard s={noorSummary(g.events, today, g.pauses)} compact />}
        <RamadanQuiz />
        <TriviaOfDay day={today} />
        <HadithOfDay day={today} />
        <SuhoorIftar />
        <Reflection />
        <RamadanJourney />
      </div>
    </div>
  );
}
