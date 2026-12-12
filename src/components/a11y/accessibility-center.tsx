"use client";

import { useEffect, useRef, useState } from "react";
import { announce } from "@/components/a11y/announcer";
import { Button } from "@/components/ui/button";
import { IconShield } from "@/components/ui/icons";
import { AyahCard } from "@/components/quran/ayah-card";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import { replacePrefs, usePrefs } from "@/lib/prefs/store";
import { DEFAULT_PREFS } from "@/lib/prefs/types";
import { ayahAudioUrl } from "@/lib/quran/audio";
import { isBookmarked, toggleBookmark, useReading } from "@/lib/quran/reading-store";
import type { Ayah } from "@/lib/quran/types";
import { ModePicker } from "./mode-picker";
import { SettingsPanels } from "./settings-panels";

export function AccessibilityCenter({ sample, surahName, surahNameAr }: { sample: Ayah; surahName: string; surahNameAr: string }) {
  const { t, lang } = useI18n();
  const prefs = usePrefs();
  const reading = useReading();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);

  // The preview plays the real recitation of the sample verse with the chosen reciter and speed.
  const togglePlay = () => {
    if (playing && audioRef.current) {
      audioRef.current.pause();
      return;
    }
    const audio = (audioRef.current ??= new Audio());
    audio.src = ayahAudioUrl(prefs.reciter, sample.g);
    audio.playbackRate = prefs.playbackRate;
    audio.onplaying = () => {
      setPlaying(true);
      announce(fmt(t.reader.playingVerse, { n: sample.n }));
    };
    audio.onpause = () => setPlaying(false);
    audio.onended = () => setPlaying(false);
    audio.onerror = () => {
      setPlaying(false);
      announce(t.reader.audioError, { force: true });
    };
    audio.play().catch(() => setPlaying(false));
  };
  useEffect(() => () => audioRef.current?.pause(), []);

  const reset = () => {
    replacePrefs({ ...DEFAULT_PREFS, lang: prefs.lang, onboarded: prefs.onboarded });
    announce(t.a11y.resetDone, { force: true });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <header className="max-w-3xl">
        <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">{t.a11y.title}</h1>
        <p className="mt-4 text-lg text-muted">{t.a11y.intro}</p>
        <p className="mt-4 flex items-start gap-2 rounded-2xl border border-line bg-surface-2 px-4 py-3 text-sm">
          <IconShield size={20} className="shrink-0 text-brand" />
          {t.a11y.privacy}
        </p>
      </header>

      <section aria-labelledby="modes" className="mt-12">
        <h2 id="modes" className="sr-only">
          {t.a11y.modesHeading}
        </h2>
        <ModePicker legend={t.a11y.modesHeading} />
        <p className="mt-3 text-sm text-muted">{fmt(t.modes.current, { mode: t.modes[prefs.mode].name })}</p>
      </section>

      <div className="mt-12 grid items-start gap-8 lg:grid-cols-[1.3fr_1fr]">
        <SettingsPanels />
        <aside aria-labelledby="preview-title" className="lg:sticky lg:top-24">
          <h2 id="preview-title" className="mb-3 text-xl font-semibold">
            {t.a11y.previewHeading}
          </h2>
          <AyahCard
            surahId={1}
            surahName={lang === "ar" ? surahNameAr : surahName}
            ayah={sample}
            bookmarked={isBookmarked(reading, 1, sample.n)}
            large={prefs.focusView}
            active={playing}
            onPlay={togglePlay}
            onBookmark={() => {
              const added = toggleBookmark(1, sample.n);
              announce(added ? fmt(t.reader.bookmarkAdded, { n: sample.n }) : t.reader.bookmarkRemoved, { force: true });
            }}
          />
          <Button variant="secondary" className="mt-6 w-full" onClick={reset}>
            {t.common.reset}
          </Button>
        </aside>
      </div>
    </div>
  );
}
