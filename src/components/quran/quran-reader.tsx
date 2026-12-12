"use client";

import { HeaderOrnaments } from "@/components/three/header-ornaments";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { announce } from "@/components/a11y/announcer";
import { Button } from "@/components/ui/button";
import { IconArrow, IconKeyboard, IconNext, IconPrev } from "@/components/ui/icons";
import { fmt, formatNumber } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import { usePrefs } from "@/lib/prefs/store";
import { isBookmarked, recordProgress, toggleBookmark, useReading } from "@/lib/quran/reading-store";
import { recordActivity } from "@/lib/garden/store";
import type { Surah, SurahMeta } from "@/lib/quran/types";
import { AyahCard } from "./ayah-card";
import { AudioDock } from "./audio-dock";
import { ReaderToolbar } from "./reader-toolbar";
import { ShortcutsDialog } from "./shortcuts-dialog";
import { useRecitation } from "./use-recitation";
import { VoiceControl } from "./voice-control";

const READ_DWELL_MS = 5000;

export function QuranReader({
  surah,
  basmala,
  prev,
  next,
}: {
  surah: Surah;
  basmala: string | null;
  prev: SurahMeta | null;
  next: SurahMeta | null;
}) {
  const { t, lang } = useI18n();
  const prefs = usePrefs();
  const reading = useReading();
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [helpOpen, setHelpOpen] = useState(false);
  const listRef = useRef<HTMLOListElement>(null);
  const focusRef = useRef<HTMLDivElement>(null);
  const total = surah.ayahs.length;
  const name = lang === "ar" ? surah.nameAr : surah.nameTr;
  const ayah = surah.ayahs[index];

  const recitation = useRecitation({
    ayahs: surah.ayahs,
    index,
    setIndex,
    reciter: prefs.reciter,
    rate: prefs.playbackRate,
    repeatCount: prefs.repeatCount,
    autoAdvance: prefs.autoAdvance,
    mediaTitle: `${surah.nameTr} · ${surah.nameAr}`,
    onEvent: (e) => {
      if (e.type === "playing") announce(fmt(t.reader.playingVerse, { n: e.index + 1 }));
      else if (e.type === "paused") announce(t.reader.paused);
      else if (e.type === "ended") announce(t.reader.endOfSurah);
      else if (e.type === "error") announce(t.reader.audioError, { force: true });
      else if (e.type === "verseEnded") recordActivity("listen", `${surah.id}:${e.index + 1}`);
    },
  });

  // Remember reading position.
  useEffect(() => {
    recordProgress(surah.id, index + 1);
  }, [surah.id, index]);

  // RIFQ Garden: a verse counts as read after it has been the current verse for a few seconds
  // on a visible page, so skipping quickly through verses never counts.
  useEffect(() => {
    const id = window.setTimeout(() => {
      if (document.visibilityState === "visible") recordActivity("quran", `${surah.id}:${index + 1}`);
    }, READ_DWELL_MS);
    return () => window.clearTimeout(id);
  }, [surah.id, index]);

  /** Bring a verse into view; move keyboard/screen-reader focus only on explicit navigation. */
  const focusVerse = (i: number, moveFocus = true) => {
    requestAnimationFrame(() => {
      const el = prefs.focusView
        ? focusRef.current
        : (listRef.current?.querySelector<HTMLElement>(`[data-ayah="${i + 1}"]`) ?? null);
      if (!el) return;
      const reduce =
        prefs.motion === "reduce" ||
        (prefs.motion === "system" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
      el.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
      if (moveFocus) el.focus({ preventScroll: true });
    });
  };
  const focusVerseRef = useRef(focusVerse);
  useEffect(() => {
    focusVerseRef.current = focusVerse;
  });

  // Deep link: /quran/2?ayah=255 (read on the client so the page itself stays static).
  useEffect(() => {
    const n = Number(new URLSearchParams(window.location.search).get("ayah"));
    if (!Number.isInteger(n) || n < 1 || n > total) return;
    const id = requestAnimationFrame(() => {
      setIndex(n - 1);
      focusVerseRef.current(n - 1, false);
    });
    return () => cancelAnimationFrame(id);
  }, [total]);

  // Follow-along: keep the verse being recited in view (without stealing focus).
  const { playing, play, pause, toggle, attach } = recitation;
  useEffect(() => {
    if (playing && prefs.followAlong && !prefs.focusView) focusVerseRef.current(index, false);
  }, [index, playing, prefs.followAlong, prefs.focusView]);

  const goTo = (i: number) => {
    const clamped = Math.max(0, Math.min(total - 1, i));
    if (playing) play(clamped);
    else setIndex(clamped);
    focusVerse(clamped);
  };

  const bookmark = (i: number) => {
    const added = toggleBookmark(surah.id, i + 1);
    announce(added ? fmt(t.reader.bookmarkAdded, { n: i + 1 }) : t.reader.bookmarkRemoved, { force: true });
  };

  const explain = (i: number) => router.push(`/companion?ref=${surah.id}:${i + 1}`);

  // Latest handlers for the global key listener (avoids re-binding on every render).
  const keyActions = useRef({ goTo, bookmark, toggle, play, index });
  useEffect(() => {
    keyActions.current = { goTo, bookmark, toggle, play, index };
  });

  // Single-key shortcuts (WCAG 2.1.4: they can be switched off in the Accessibility Center).
  useEffect(() => {
    if (!prefs.shortcuts) return;
    const onKey = (e: KeyboardEvent) => {
      const { goTo, bookmark, toggle, play, index } = keyActions.current;
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, select, [contenteditable='true'], dialog")) return;
      const interactive = el.closest("button, a, [role='switch']");
      switch (e.key) {
        case "j":
        case "J":
          e.preventDefault();
          goTo(index + 1);
          break;
        case "k":
        case "K":
          e.preventDefault();
          goTo(index - 1);
          break;
        case " ":
          if (interactive) return; // let buttons and links handle Space themselves
          e.preventDefault();
          toggle();
          break;
        case "r":
        case "R":
          e.preventDefault();
          play(index);
          break;
        case "b":
        case "B":
          e.preventDefault();
          bookmark(index);
          break;
        case "?":
          e.preventDefault();
          setHelpOpen(true);
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [prefs.shortcuts]);

  const progressPct = Math.round(((index + 1) / total) * 100);
  const showArabicOnly = lang === "ar";

  return (
    <div className={`mx-auto max-w-4xl px-4 pt-10 sm:px-6 ${prefs.captions ? "pb-72" : "pb-44"}`}>
      {/* Surah header */}
      <header data-theme="dark" className="hero-stage-bg relative isolate overflow-hidden rounded-[2rem] px-6 py-10 text-center text-fg shadow-[var(--shadow-lift)] sm:px-10">
        <div className="girih absolute inset-0 -z-10 opacity-70" aria-hidden="true" />
        <HeaderOrnaments />
        <svg className="decorative pointer-events-none absolute inset-x-0 top-0 mx-auto h-full w-full max-w-xl opacity-40" viewBox="0 0 400 300" preserveAspectRatio="xMidYMin meet" aria-hidden="true">
          <path d="M40 300V130C40 70 110 24 200 8c90 16 160 62 160 122v170" fill="none" stroke="#d6b46a" strokeWidth="1" />
          <path d="M60 300V136C60 84 122 44 200 30c78 14 140 54 140 106v164" fill="none" stroke="#d6b46a" strokeOpacity="0.5" strokeWidth="0.6" />
        </svg>
        <p className="eyebrow relative">
          {t.common.surah} {formatNumber(surah.id, lang)} · {surah.type === "meccan" ? t.library.meccan : t.library.medinan} ·{" "}
          {fmt(t.library.verses, { n: formatNumber(total, lang) })}
        </p>
        <h1 className="mt-3">
          <span lang="ar" dir="rtl" className="block font-quran text-6xl leading-[1.6] text-accent">
            {surah.nameAr}
          </span>
          {!showArabicOnly && (
            <span className="mt-1 block font-display text-2xl font-semibold text-fg">
              {surah.nameTr} <span className="font-sans text-lg font-normal text-muted">· {surah.nameEn}</span>
            </span>
          )}
        </h1>
        {basmala && (
          <p lang="ar" dir="rtl" className="quran-text mt-4 text-fg" aria-label={basmala}>
            {basmala}
          </p>
        )}
        <div className="mx-auto mt-5 max-w-sm">
          <div className="flex justify-between text-sm text-muted">
            <span>{fmt(t.reader.verseOf, { n: formatNumber(index + 1, lang), total: formatNumber(total, lang) })}</span>
            <span>{fmt(t.reader.progress, { pct: progressPct })}</span>
          </div>
          <div
            role="progressbar"
            aria-label={t.reader.progressLabel}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progressPct}
            aria-valuetext={fmt(t.reader.progress, { pct: progressPct })}
            className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-2"
          >
            <div className="h-full rounded-full bg-gradient-to-r from-[var(--gold-muted)] to-accent transition-[width]" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
      </header>

      <ReaderToolbar total={total} onGoTo={(n) => goTo(n - 1)} />

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <VoiceControl
          onCommand={(c) => {
            if (c.type === "play") play();
            else if (c.type === "pause") pause();
            else if (c.type === "next") goTo(index + 1);
            else if (c.type === "prev") goTo(index - 1);
            else if (c.type === "repeat") play(index);
            else if (c.type === "bookmark") bookmark(index);
            else if (c.type === "explain") explain(index);
            else if (c.type === "verse") {
              if (c.n >= 1 && c.n <= total) goTo(c.n - 1);
              else announce(fmt(t.reader.verseNotFound, { max: total }), { force: true });
            }
          }}
        />
        <Button variant="ghost" onClick={() => setHelpOpen(true)} className="secondary-ui ms-auto">
          <IconKeyboard />
          {t.reader.shortcutsTitle}
        </Button>
      </div>

      {/* Verses */}
      {prefs.focusView ? (
        <section aria-label={name} className="mt-6">
          <div ref={focusRef} tabIndex={-1} className="rounded-[2rem] focus:outline-none">
            <AyahCard
              surahId={surah.id}
              surahName={name}
              ayah={ayah}
              large
              active={playing}
              bookmarked={isBookmarked(reading, surah.id, ayah.n)}
              onPlay={() => play(index)}
              onBookmark={() => bookmark(index)}
            />
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <Button variant="secondary" size="lg" onClick={() => goTo(index - 1)} disabled={index === 0}>
              <IconPrev className="rtl:-scale-x-100" />
              {t.reader.prevVerse}
            </Button>
            <Button variant="secondary" size="lg" onClick={() => goTo(index + 1)} disabled={index === total - 1}>
              {t.reader.nextVerse}
              <IconNext className="rtl:-scale-x-100" />
            </Button>
          </div>
        </section>
      ) : (
        <ol ref={listRef} aria-label={name} className="mt-6 space-y-4">
          {surah.ayahs.map((a, i) => (
            <li key={a.n} data-ayah={a.n} tabIndex={-1} className="rounded-3xl [content-visibility:auto] [contain-intrinsic-size:auto_260px] focus:outline-none">
              <AyahCard
                surahId={surah.id}
                surahName={name}
                ayah={a}
                current={i === index}
                active={i === index && playing}
                bookmarked={isBookmarked(reading, surah.id, a.n)}
                onPlay={() => play(i)}
                onBookmark={() => bookmark(i)}
                onSelect={() => setIndex(i)}
              />
            </li>
          ))}
        </ol>
      )}

      {/* Surah navigation */}
      <nav aria-label={t.common.surah} className="mt-10 grid gap-3 sm:grid-cols-2">
        {prev ? (
          <Link href={`/quran/${prev.id}`} className="flex min-h-target items-center gap-3 rounded-2xl glass p-4 hover:border-brand">
            <IconArrow className="rotate-180 text-brand rtl:rotate-0" />
            <span>
              <span className="block text-sm text-muted">{t.reader.prevSurah}</span>
              <span className="font-semibold">{lang === "ar" ? prev.nameAr : prev.nameTr}</span>
            </span>
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link href={`/quran/${next.id}`} className="flex min-h-target items-center justify-end gap-3 rounded-2xl glass p-4 text-end hover:border-brand">
            <span>
              <span className="block text-sm text-muted">{t.reader.nextSurah}</span>
              <span className="font-semibold">{lang === "ar" ? next.nameAr : next.nameTr}</span>
            </span>
            <IconArrow className="text-brand rtl:rotate-180" />
          </Link>
        )}
      </nav>

      <aside aria-labelledby="sources-title" className="mt-10 rounded-2xl border border-line bg-surface-2 p-5 text-sm text-muted">
        <h2 id="sources-title" className="font-semibold text-fg">
          {t.reader.attribution}
        </h2>
        <ul className="mt-2 space-y-1">
          <li>{t.reader.sourceArabic}</li>
          <li>{t.reader.sourceEn}</li>
          <li>{t.reader.sourceAm}</li>
          <li>{t.reader.sourceAudio}</li>
        </ul>
        <p className="mt-2">{t.reader.translationNote}</p>
      </aside>

      <AudioDock
        surahId={surah.id}
        ayah={ayah}
        index={index}
        total={total}
        recitation={recitation}
        onPrev={() => goTo(index - 1)}
        onNext={() => goTo(index + 1)}
      />
      <audio ref={attach} preload="none" className="hidden" />
      <ShortcutsDialog open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
}
