"use client";

import { useId } from "react";
import { IconNext, IconPause, IconPlay, IconPrev, IconRepeat } from "@/components/ui/icons";
import { fmt, formatNumber } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import { setPrefs, usePrefs } from "@/lib/prefs/store";
import { RECITERS, type Reciter } from "@/lib/prefs/types";
import type { Ayah } from "@/lib/quran/types";
import type { useRecitation } from "./use-recitation";

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5];
const REPEATS = [1, 2, 3, 5, 10];

export function AudioDock({
  surahId,
  ayah,
  index,
  total,
  recitation,
  onPrev,
  onNext,
}: {
  surahId: number;
  ayah: Ayah;
  index: number;
  total: number;
  recitation: ReturnType<typeof useRecitation>;
  onPrev: () => void;
  onNext: () => void;
}) {
  const { t, lang } = useI18n();
  const prefs = usePrefs();
  const ids = useId();
  const { playing, loading, error } = recitation;
  const status = error
    ? t.reader.audioError
    : loading
      ? t.reader.audioLoading
      : playing
        ? fmt(t.reader.playingVerse, { n: formatNumber(index + 1, lang) })
        : fmt(t.reader.verseOf, { n: formatNumber(index + 1, lang), total: formatNumber(total, lang) });
  const captionText = prefs.translation === "am" ? ayah.am : lang === "am" && prefs.translation === "both" ? ayah.am : ayah.en;

  const btn =
    "inline-flex min-h-target min-w-target items-center justify-center rounded-2xl border-2 border-line bg-card text-fg hover:border-brand disabled:opacity-40";
  const selectCls = "min-h-target rounded-xl border border-line bg-card px-2 text-sm font-semibold text-fg";

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 px-3 pb-3 sm:px-6">
      <div className="mx-auto max-w-4xl">
        {prefs.captions && playing && (
          <div
            aria-hidden="true"
            data-testid="caption"
            className="mb-2 rounded-3xl border-2 border-brand bg-card p-4 text-center shadow-soft"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent-ink">
              {t.reader.nowReciting} · {surahId}:{ayah.n}
            </p>
            <p lang="ar" dir="rtl" className="mt-1 line-clamp-2 font-quran text-2xl leading-loose text-fg">
              {ayah.ar}
            </p>
            {prefs.translation !== "none" && (
              <p lang={prefs.translation === "am" ? "am" : "en"} className="line-clamp-3 text-lg font-semibold text-fg">
                {captionText}
              </p>
            )}
          </div>
        )}
        <section
          aria-label={t.reader.recitationControls}
          className="rounded-3xl glass/95 p-3 shadow-soft backdrop-blur"
        >
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2">
              <button type="button" className={btn} onClick={onPrev} disabled={index === 0} aria-label={t.reader.prevVerse}>
                <IconPrev className="rtl:-scale-x-100" />
              </button>
              <button
                type="button"
                onClick={recitation.toggle}
                aria-label={playing ? t.reader.pause : t.reader.play}
                className="inline-flex min-h-[3.5rem] min-w-[3.5rem] items-center justify-center rounded-full bg-brand text-on-brand shadow-soft hover:bg-brand-strong"
              >
                {playing ? <IconPause size={26} /> : <IconPlay size={26} />}
              </button>
              <button type="button" className={btn} onClick={onNext} disabled={index === total - 1} aria-label={t.reader.nextVerse}>
                <IconNext className="rtl:-scale-x-100" />
              </button>
            </div>

            <div className="min-w-0 flex-1 px-1">
              <p className={`flex items-center gap-2 truncate text-sm font-semibold ${error ? "text-danger" : "text-fg"}`}>
                {playing && !loading && (
                  <span aria-hidden="true" className="inline-flex h-4 items-end gap-0.5">
                    <span className="eq-bar h-full w-1 rounded bg-brand" />
                    <span className="eq-bar h-full w-1 rounded bg-brand [animation-delay:150ms]" />
                    <span className="eq-bar h-full w-1 rounded bg-brand [animation-delay:300ms]" />
                  </span>
                )}
                <span className="truncate">{status}</span>
              </p>
              <p className="secondary-ui truncate text-xs text-muted">{t.reader.reciters[prefs.reciter]}</p>
            </div>

            <div className="secondary-ui flex flex-wrap items-center gap-2">
              <label htmlFor={`${ids}-rep`} className="sr-only">
                {t.reader.repeat}
              </label>
              <span className="inline-flex items-center gap-1 text-muted" aria-hidden="true">
                <IconRepeat size={18} />
              </span>
              <select
                id={`${ids}-rep`}
                className={selectCls}
                value={prefs.repeatCount}
                onChange={(e) => setPrefs({ repeatCount: Number(e.target.value) })}
              >
                {REPEATS.map((r) => (
                  <option key={r} value={r}>
                    {fmt(t.reader.repeatTimes, { n: r })}
                  </option>
                ))}
              </select>
              <label htmlFor={`${ids}-spd`} className="sr-only">
                {t.reader.speed}
              </label>
              <select
                id={`${ids}-spd`}
                className={selectCls}
                value={prefs.playbackRate}
                onChange={(e) => setPrefs({ playbackRate: Number(e.target.value) })}
              >
                {SPEEDS.map((s) => (
                  <option key={s} value={s}>
                    {s}×
                  </option>
                ))}
              </select>
              <label htmlFor={`${ids}-rec`} className="sr-only">
                {t.reader.reciter}
              </label>
              <select
                id={`${ids}-rec`}
                className={`${selectCls} max-w-40`}
                value={prefs.reciter}
                onChange={(e) => setPrefs({ reciter: e.target.value as Reciter })}
              >
                {RECITERS.map((r) => (
                  <option key={r} value={r}>
                    {t.reader.reciters[r]}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <SeekBar recitation={recitation} />
          {error && (
            <div role="alert" className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-danger-soft px-4 py-2 text-sm font-semibold text-danger">
              {t.reader.audioError}
              <button type="button" onClick={() => recitation.play(index)} className="min-h-target rounded-xl px-3 underline">
                {t.common.retry}
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

const clock = (s: number) => {
  const total = Math.max(0, Math.floor(s));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
};

/** Seek within the current verse. Disabled until the browser knows the verse's length. */
function SeekBar({ recitation }: { recitation: ReturnType<typeof useRecitation> }) {
  const { t } = useI18n();
  const id = useId();
  const { time, duration, seek } = recitation;
  const ready = duration > 0;
  return (
    <div className="mt-2 flex items-center gap-3 px-1">
      <label htmlFor={id} className="sr-only">
        {t.about.seek}
      </label>
      <span className="w-10 text-end text-xs tabular-nums text-muted" aria-hidden="true">
        {clock(time)}
      </span>
      <input
        id={id}
        type="range"
        data-testid="audio-seek"
        min={0}
        max={ready ? duration : 1}
        step={0.1}
        value={ready ? Math.min(time, duration) : 0}
        disabled={!ready}
        aria-valuetext={fmt(t.about.seekValue, { cur: clock(time), total: clock(duration) })}
        onChange={(e) => seek(Number(e.target.value))}
        className="h-2 min-w-0 flex-1 cursor-pointer accent-[var(--brand)] disabled:cursor-default disabled:opacity-40"
      />
      <span className="w-10 text-xs tabular-nums text-muted" aria-hidden="true">
        {clock(duration)}
      </span>
    </div>
  );
}
