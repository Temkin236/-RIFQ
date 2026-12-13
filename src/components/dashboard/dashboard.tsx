"use client";

import { GardenCard } from "@/components/garden/garden-card";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { ModeIcon } from "@/components/a11y/mode-icon";
import { ButtonLink } from "@/components/ui/button";
import { IconArrow, IconBook, IconBookmark, IconCheck, IconSpark } from "@/components/ui/icons";
import { fmt, formatNumber } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import { usePrefs } from "@/lib/prefs/store";
import { localDayNumber } from "@/lib/quran/daily";
import { SURAHS, surahName } from "@/lib/quran/meta";
import { useReading } from "@/lib/quran/reading-store";
import type { Ayah } from "@/lib/quran/types";
import { useSyncStatus } from "@/lib/sync/engine";
import type { VerseLite } from "@/lib/quran/load";
import { useNow } from "@/lib/time/clock";
import { hijriDate } from "@/lib/worship/hijri";
import { CommunityCard, DuaCard, LearningCard, PrayerCard } from "./dash-cards";
import { JourneyCard } from "./journey-card";
import { NoorHeaderCard } from "@/components/ramadan/noor-view";
import { RamadanGreeting, RamadanJourney, SuhoorIftar } from "@/components/ramadan/ramadan-view";
import { RamadanControls } from "@/components/ramadan/ramadan-controls";
import { noorSummary } from "@/lib/garden/noor";
import { useGarden } from "@/lib/garden/store";
import { dayOf } from "@/lib/garden/days";
import { useRamadan } from "@/lib/ramadan/use-ramadan";

export interface DailyVerse {
  surah: number;
  nameTr: string;
  nameAr: string;
  ayah: Ayah;
}

const noop = () => () => {};

export function Dashboard({ daily, duaVerses }: { daily: DailyVerse[]; duaVerses: Record<string, VerseLite> }) {
  const { t, lang } = useI18n();
  const prefs = usePrefs();
  const reading = useReading();
  const sync = useSyncStatus();
  const now = useNow();
  // The date is only known in the browser (and in the visitor's time zone), so pick after hydration.
  const day = useSyncExternalStore(noop, () => localDayNumber(new Date()), () => null);
  const verse = day === null ? null : daily[day % daily.length];
  const ramadan = useRamadan();
  const garden = useGarden();
  const todayKey = useSyncExternalStore(noop, () => dayOf(new Date()), () => null);

  const last = reading.last ? SURAHS[reading.last.s - 1] : null;
  const started = Object.keys(reading.progress).length;
  const completed = Object.entries(reading.progress).filter(([s, p]) => p.a >= SURAHS[Number(s) - 1].verses).length;
  const simple = prefs.simplified;
  const card = "rounded-3xl glass p-6";
  const translation = (a: Ayah) => (prefs.translation === "am" || (lang === "am" && prefs.translation === "both") ? a.am : a.en);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <header>
        <p className="text-lg font-semibold text-accent-ink" data-testid="dash-greeting">
          {ramadan?.active ? t.ramadan.greeting : t.dashboard.greeting}
          {now && <span className="font-normal text-muted"> · {hijriDate(now, lang)}</span>}
        </p>
        <h1 className="mt-1 font-display text-4xl font-semibold tracking-tight sm:text-5xl">{t.dashboard.title}</h1>
        <p className="mt-3 text-lg text-muted">{t.dashboard.intro}</p>
        <p className="mt-2 text-sm text-muted">{sync === "synced" ? t.dashboard.syncedNote : sync === "offline" ? t.offline.syncPaused : sync === "error" ? t.auth.syncError : t.dashboard.localNote}</p>
      </header>

      {ramadan?.active && (
        <div className="mt-8 grid gap-6" data-testid="dash-ramadan">
          <RamadanGreeting />
          <div className={`grid gap-6 ${simple ? "" : "lg:grid-cols-3"}`}>
            <SuhoorIftar />
            <RamadanJourney />
            <section aria-labelledby="dash-ramadan-challenges" className={card}>
              <h2 id="dash-ramadan-challenges" className="text-xl font-semibold">
                {t.ramadan.challengesTitle}
              </h2>
              <p className="mt-2 text-muted">{t.ramadan.intro}</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <ButtonLink href="/ramadan">{t.ramadan.title}</ButtonLink>
                <ButtonLink href="/ramadan/about" variant="secondary">
                  {t.ramadanAbout.button}
                </ButtonLink>
              </div>
            </section>
          </div>
        </div>
      )}

      <div className={`mt-10 grid gap-6 ${simple ? "" : "lg:grid-flow-dense lg:grid-cols-3"}`}>
        <PrayerCard />

        {/* Continue reading */}
        <section aria-labelledby="dash-continue" className={`${card} ${simple ? "" : "lg:col-span-2"}`}>
          <h2 id="dash-continue" className="flex items-center gap-2 text-xl font-semibold">
            <IconBook className="text-brand" />
            {t.dashboard.continueTitle}
          </h2>
          {last && reading.last ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-2xl font-semibold">
                  {fmt(t.library.continueAt, { surah: surahName(last, lang), ayah: formatNumber(reading.last.a, lang) })}
                </p>
                <div className="mt-3 h-2 w-64 max-w-full overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
                  <div className="h-full rounded-full bg-brand" style={{ width: `${Math.round((reading.last.a / last.verses) * 100)}%` }} />
                </div>
                <p className="mt-1 text-sm text-muted">{fmt(t.reader.progress, { pct: Math.round((reading.last.a / last.verses) * 100) })}</p>
              </div>
              <ButtonLink href={`/quran/${last.id}?ayah=${reading.last.a}`} size="lg">
                {t.library.continue}
                <IconArrow size={20} className="rtl:-scale-x-100" />
              </ButtonLink>
            </div>
          ) : (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
              <p className="max-w-md text-lg text-muted">{t.dashboard.continueEmpty}</p>
              <ButtonLink href="/quran/1" size="lg">
                {t.dashboard.startFatiha}
              </ButtonLink>
            </div>
          )}
        </section>

        {!simple && <JourneyCard />}

        {todayKey && <NoorHeaderCard s={noorSummary(garden.events, todayKey, garden.pauses)} compact />}

        {!simple && <GardenCard />}

        <section aria-labelledby="dash-ramadan-mode" className={card}>
          <h2 id="dash-ramadan-mode" className="sr-only">
            {t.ramadan.modeTitle}
          </h2>
          <RamadanControls compact />
          <Link href="/ramadan" className="mt-2 inline-flex min-h-target items-center gap-1 font-semibold text-brand underline-offset-4 hover:underline">
            {t.ramadan.title}
            <IconArrow size={16} className="rtl:-scale-x-100" />
          </Link>
          <Link href="/ramadan/about" data-testid="dash-ramadan-about" className="inline-flex min-h-target items-center gap-1 font-semibold text-brand underline-offset-4 hover:underline">
            {t.ramadanAbout.button}
            <IconArrow size={16} className="rtl:-scale-x-100" />
          </Link>
        </section>

        {/* Experience */}
        {!simple && (
          <section aria-labelledby="dash-a11y" className={card}>
            <h2 id="dash-a11y" className="text-xl font-semibold">
              {t.dashboard.a11yTitle}
            </h2>
            <p className="mt-4 flex items-center gap-3 text-lg">
              <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-brand text-on-brand">
                <ModeIcon mode={prefs.mode} />
              </span>
              {fmt(t.dashboard.a11yBody, { mode: t.modes[prefs.mode].name })}
            </p>
            <Link href="/accessibility" className="mt-4 inline-flex min-h-target items-center gap-1 font-semibold text-brand underline-offset-4 hover:underline">
              {t.dashboard.a11yChange}
              <IconArrow size={16} className="rtl:-scale-x-100" />
            </Link>
          </section>
        )}

        {/* Verse of the day */}
        <section aria-labelledby="dash-daily" className={`girih overflow-hidden ${card} ${simple ? "" : "lg:col-span-2"}`}>
          <h2 id="dash-daily" className="text-sm font-semibold uppercase tracking-[0.14em] text-accent-ink">
            {t.dashboard.dailyVerse}
          </h2>
          {verse ? (
            <figure className="mt-4">
              <blockquote>
                <p lang="ar" dir="rtl" className="quran-text text-fg">
                  {verse.ayah.ar}
                </p>
                {prefs.translation !== "none" && lang !== "ar" && (
                  <p lang={prefs.translation === "am" || lang === "am" ? "am" : "en"} className="mt-3 text-lg">
                    {translation(verse.ayah)}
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
              <p className="secondary-ui mt-3 text-xs text-muted">{t.dashboard.dailyVerseNote}</p>
              <Link href="/daily" data-testid="dash-daily-link" className="mt-3 inline-flex min-h-target items-center gap-1 font-semibold text-brand underline-offset-4 hover:underline">
                {t.daily.dashboardLink}
                <IconArrow size={16} className="rtl:-scale-x-100" />
              </Link>
            </figure>
          ) : (
            <div className="skeleton mt-4 h-40" aria-hidden="true" />
          )}
        </section>

        <DuaCard verses={duaVerses} />

        {/* Reading stats */}
        {!simple && (
          <section aria-labelledby="dash-progress" className={card}>
            <h2 id="dash-progress" className="text-xl font-semibold">
              {t.dashboard.progressTitle}
            </h2>
            <dl className="mt-4 grid grid-cols-3 gap-3 text-center">
              {(
                [
                  [t.dashboard.surahsStarted, started],
                  [t.dashboard.surahsCompleted, completed],
                  [t.dashboard.bookmarksCount, reading.bookmarks.length],
                ] as const
              ).map(([label, n]) => (
                <div key={label} className="flex flex-col-reverse rounded-2xl bg-surface-2 p-3">
                  <dt className="text-xs text-muted">{label}</dt>
                  <dd className="font-display text-3xl font-semibold">{formatNumber(n, lang)}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 flex items-center gap-2 text-sm text-muted">
              <IconCheck size={18} className="text-brand" />
              {t.dashboard.encourage}
            </p>
          </section>
        )}

        {/* Bookmarks */}
        {!simple && (
          <section aria-labelledby="dash-bm" className={`${card} lg:col-span-2`}>
            <h2 id="dash-bm" className="flex items-center gap-2 text-xl font-semibold">
              <IconBookmark className="text-accent-ink" />
              {t.dashboard.bookmarksTitle}
            </h2>
            {reading.bookmarks.length ? (
              <ul className="mt-4 flex flex-wrap gap-2">
                {reading.bookmarks.slice(0, 8).map((b) => (
                  <li key={`${b.s}:${b.a}`}>
                    <Link href={`/quran/${b.s}?ayah=${b.a}`} className="inline-flex min-h-target items-center rounded-full border border-line bg-surface px-4 text-sm font-semibold hover:border-brand">
                      {surahName(SURAHS[b.s - 1], lang)} {b.s}:{b.a}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-muted">{t.dashboard.bookmarksEmpty}</p>
            )}
          </section>
        )}

        {!simple && <LearningCard />}
        {!simple && <CommunityCard />}

        {/* Companion */}
        <section aria-labelledby="dash-ai" className={`${card} border-brand/40`}>
          <h2 id="dash-ai" className="flex items-center gap-2 text-xl font-semibold">
            <IconSpark className="text-brand" />
            {t.dashboard.companionTitle}
          </h2>
          <p className="mt-2 text-muted">{t.dashboard.companionBody}</p>
          <ButtonLink href="/companion" className="mt-4">
            {t.nav.companion}
            <IconArrow size={18} className="rtl:-scale-x-100" />
          </ButtonLink>
        </section>
      </div>
    </div>
  );
}
