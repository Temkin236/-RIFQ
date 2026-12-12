"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { announce } from "@/components/a11y/announcer";
import { IconBookmark, IconCopy, IconPause, IconPlay, IconSpark } from "@/components/ui/icons";
import { fmt, formatNumber } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import { usePrefs } from "@/lib/prefs/store";
import type { Ayah } from "@/lib/quran/types";
import { useStudyAvailable, VerseStudyPanel } from "./verse-study";

export function AyahCard({
  surahId,
  surahName,
  ayah,
  current = false,
  active = false,
  large = false,
  bookmarked,
  onPlay,
  onBookmark,
  onSelect,
  preview = false,
}: {
  surahId: number;
  surahName: string;
  ayah: Ayah;
  current?: boolean;
  active?: boolean;
  large?: boolean;
  bookmarked: boolean;
  onPlay: () => void;
  onBookmark: () => void;
  onSelect?: () => void;
  /** Static preview: shows the text exactly as styled, without actions. */
  preview?: boolean;
}) {
  const { t, lang } = useI18n();
  const prefs = usePrefs();
  const ref = `${surahId}:${ayah.n}`;
  const headingId = `ayah-${surahId}-${ayah.n}`;
  const showEn = prefs.translation === "en" || prefs.translation === "both";
  const showAm = prefs.translation === "am" || prefs.translation === "both";
  const studyAvailable = useStudyAvailable();
  const [studyOpen, setStudyOpen] = useState(false);
  const studyId = useId();

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${ayah.ar}\n${showAm ? ayah.am : ayah.en}\n— Quran ${surahName} ${ref}`);
      announce(fmt(t.reader.copied, { ref }), { force: true });
    } catch {
      announce(ref, { force: true });
    }
  };

  const actionCls =
    "inline-flex min-h-target min-w-target items-center justify-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold text-fg hover:bg-surface-2";

  return (
    <article
      aria-labelledby={headingId}
      aria-current={current ? "true" : undefined}
      onFocus={onSelect}
      className={`glass rounded-3xl border-2 transition-[border-color,box-shadow] ${
        active ? "!border-brand shadow-[var(--shadow-lift)] ring-4 ring-brand/15" : current ? "!border-accent/70" : "!border-line"
      } ${large ? "p-6 sm:p-10" : "p-5 sm:p-7"}`}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id={headingId} className="flex items-center gap-2 text-sm font-semibold text-accent-ink">
          <span aria-hidden="true" className="inline-flex size-9 rotate-45 items-center justify-center rounded-lg border-2 border-accent/60">
            <span className="-rotate-45 tabular-nums">{formatNumber(ayah.n, lang)}</span>
          </span>
          <span className="sr-only">{fmt(t.reader.verseHeading, { surah: surahName, ref })}</span>
          <span aria-hidden="true" className="secondary-ui">
            {ref}
          </span>
          {active && (
            <span aria-hidden="true" className="ms-1 inline-flex h-4 items-end gap-0.5">
              <span className="eq-bar h-full w-1 rounded bg-brand" />
              <span className="eq-bar h-full w-1 rounded bg-brand [animation-delay:150ms]" />
              <span className="eq-bar h-full w-1 rounded bg-brand [animation-delay:300ms]" />
            </span>
          )}
        </h2>
        {!preview && (
        <div className="flex flex-wrap items-center justify-end gap-0.5">
          <button type="button" onClick={onPlay} className={actionCls} aria-label={fmt(t.reader.playThis, { n: ayah.n })}>
            {active ? <IconPause size={18} /> : <IconPlay size={18} />}
          </button>
          <button
            type="button"
            onClick={onBookmark}
            className={actionCls}
            aria-pressed={bookmarked}
            aria-label={fmt(bookmarked ? t.reader.removeBookmark : t.reader.bookmark, { n: ayah.n })}
          >
            <IconBookmark size={18} filled={bookmarked} className={bookmarked ? "text-accent-ink" : ""} />
          </button>
          <Link href={`/companion?ref=${ref}`} className={actionCls}>
            <IconSpark size={18} />
            <span className={large ? "" : "sr-only sm:not-sr-only"}>{t.reader.askAI}</span>
          </Link>
          {studyAvailable && (
            <button
              type="button"
              onClick={() => setStudyOpen((o) => !o)}
              className={actionCls}
              aria-expanded={studyOpen}
              aria-controls={studyOpen ? studyId : undefined}
              aria-label={fmt(t.study.openFor, { ref })}
              data-testid="study-toggle"
            >
              <span aria-hidden="true" className="font-semibold">
                {t.study.open}
              </span>
            </button>
          )}
          <button type="button" onClick={copy} className={`${actionCls} secondary-ui`} aria-label={`${t.reader.copyRef} ${ref}`}>
            <IconCopy size={18} />
          </button>
        </div>
        )}
      </div>

      <p lang="ar" dir="rtl" className={`quran-text mt-4 text-fg ${large ? "text-center" : "text-start"}`}>
        {ayah.ar}
      </p>

      {prefs.transliteration && (
        <p lang="en-Latn" className="mt-3 italic text-muted" dir="ltr">
          {ayah.tr}
        </p>
      )}
      {showEn && (
        <p lang="en" dir="ltr" className={`mt-3 text-fg ${large ? "text-xl" : "text-lg"}`}>
          {ayah.en}
        </p>
      )}
      {showAm && (
        <p lang="am" dir="ltr" className={`mt-3 font-ethiopic text-fg ${large ? "text-xl" : "text-lg"}`}>
          {ayah.am}
        </p>
      )}
      {studyOpen && !preview && <VerseStudyPanel id={studyId} verseRef={ref} />}
    </article>
  );
}
