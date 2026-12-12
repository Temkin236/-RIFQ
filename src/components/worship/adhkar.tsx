"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { announce } from "@/components/a11y/announcer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { IconCheck, IconPause, IconPlay } from "@/components/ui/icons";
import { fmt, formatNumber } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import { usePrefs } from "@/lib/prefs/store";
import { ayahAudioUrl } from "@/lib/quran/audio";
import type { VerseLite } from "@/lib/quran/load";
import { getSurahMeta, surahName } from "@/lib/quran/meta";
import { useNow } from "@/lib/time/clock";
import { ADHKAR, ADHKAR_CATEGORIES, type Dhikr } from "@/lib/worship/adhkar";
import { setWorship, useWorship } from "@/lib/worship/store";

const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function refLabel(refs: [number, number, number?][]): string {
  return refs.map(([s, a, b]) => `${s}:${a}${b && b !== a ? `–${b}` : ""}`).join(", ");
}

export function versesFor(refs: [number, number, number?][], verses: Record<string, VerseLite>): VerseLite[] {
  const out: VerseLite[] = [];
  for (const [s, a, b] of refs) for (let n = a; n <= (b ?? a); n++) if (verses[`${s}:${n}`]) out.push(verses[`${s}:${n}`]);
  return out;
}

export function AdhkarView({ verses }: { verses: Record<string, VerseLite> }) {
  const { t } = useI18n();
  const A = t.worship.adhkar;
  return (
    <div className="mt-10">
      <nav aria-label={A.title}>
        <ul className="flex flex-wrap gap-2">
          {ADHKAR_CATEGORIES.map((c) => (
            <li key={c}>
              <a href={`#${c}`} className="press glass inline-flex min-h-target items-center rounded-full px-4 font-semibold hover:border-brand">
                {A.categories[c]}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <p className="mt-6 max-w-3xl rounded-2xl border border-line bg-surface-2 p-4 text-sm">{A.reviewNote}</p>
      {ADHKAR_CATEGORIES.map((c) => (
        <section key={c} id={c} aria-labelledby={`${c}-h`} className="mt-12 scroll-mt-28">
          <h2 id={`${c}-h`} className="font-display text-3xl font-semibold">
            {A.categories[c]}
          </h2>
          <div className="gold-rule decorative mt-3 max-w-[10rem]" aria-hidden="true" />
          <ul className="mt-6 grid gap-5 lg:grid-cols-2">
            {ADHKAR[c].map((d) => (
              <li key={d.id}>
                <DhikrCard d={d} verses={verses} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function DhikrCard({ d, verses, compact = false }: { d: Dhikr; verses: Record<string, VerseLite>; compact?: boolean }) {
  const { t, lang } = useI18n();
  const A = t.worship.adhkar;
  const prefs = usePrefs();
  const w = useWorship();
  const now = useNow();
  const today = now ? dayKey(now) : "";
  const entry = w.adhkar[d.id];
  const n = entry && entry.day === today ? entry.n : 0;
  const done = n >= d.count;
  const list = d.kind === "quran" ? versesFor(d.refs, verses) : [];
  const [playing, setPlaying] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const queue = useRef<number[]>([]);

  const countOne = () => {
    if (!today) return;
    const next = Math.min(d.count, n + 1);
    setWorship((s) => ({ ...s, adhkar: { ...s.adhkar, [d.id]: { n: next, day: today } } }));
    announce(next >= d.count ? A.done : fmt(A.counted, { n: formatNumber(next, lang), count: formatNumber(d.count, lang) }));
  };

  const playNext = () => {
    const g = queue.current.shift();
    if (!g || !audio.current) return setPlaying(false);
    audio.current.src = ayahAudioUrl(prefs.reciter, g);
    audio.current.playbackRate = prefs.playbackRate;
    audio.current.play().catch(() => setPlaying(false));
  };
  const togglePlay = () => {
    if (!audio.current) return;
    if (playing) {
      audio.current.pause();
      setPlaying(false);
      return;
    }
    queue.current = list.map((v) => v.g);
    setPlaying(true);
    playNext();
  };

  const showTranslation = lang !== "ar" || prefs.translation !== "none";
  return (
    <Card className="flex h-full flex-col p-6">
      <div lang="ar" dir="rtl" className={`quran-text text-fg ${compact ? "!text-[calc(1.6rem*var(--arabic-scale))]" : ""}`}>
        {d.kind === "quran"
          ? list.map((v) => (
              <span key={v.n}>
                {v.ar} <span className="text-accent-ink">﴿{v.n.toLocaleString("ar-EG")}﴾</span>{" "}
              </span>
            ))
          : d.ar}
      </div>
      {d.kind === "hadith" && prefs.transliteration && (
        <p className="mt-2 text-muted">
          <span className="sr-only">{A.transliteration}: </span>
          <span lang="ar-Latn">{d.tr}</span>
        </p>
      )}
      {showTranslation && (
        <div className="mt-3">
          {d.kind === "quran" ? (
            <p lang={lang === "am" ? "am" : "en"} className="text-lg">
              {list.map((v) => `${lang === "am" ? v.am : v.en} (${v.n})`).join(" ")}
            </p>
          ) : (
            <>
              <p lang="en" className="text-lg">
                <span className="sr-only">{A.meaning}: </span>
                {d.en}
              </p>
              <p className="mt-1 text-xs text-muted">{lang === "am" ? A.noAmharic : A.meaningNote}</p>
            </>
          )}
        </div>
      )}
      <div className="mt-auto pt-5">
        <p className="text-sm text-muted">
          <span className="font-semibold text-fg">{A.source}: </span>
          {d.kind === "quran" ? (
            <Link href={`/quran/${d.refs[0][0]}?ayah=${d.refs[0][1]}`} className="font-semibold text-brand underline underline-offset-4">
              {fmt(A.quranSource, { ref: `${surahName(getSurahMeta(d.refs[0][0])!, lang)} ${refLabel(d.refs)}` })}
            </Link>
          ) : null}
          {d.kind === "quran" && d.source ? " · " : null}
          {d.source}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-brand-soft px-3 py-1 text-sm font-semibold text-brand">
            {d.count > 1 ? fmt(A.repeat, { count: formatNumber(d.count, lang) }) : A.once}
          </span>
          <Button variant={done ? "secondary" : "primary"} onClick={countOne} disabled={done || !today} aria-label={`${d.count > 1 ? A.countOne : A.markDone} (${fmt(A.counted, { n: formatNumber(n, lang), count: formatNumber(d.count, lang) })})`}>
            {done ? <IconCheck /> : null}
            {done ? A.done : d.count > 1 ? `${A.countOne} · ${formatNumber(n, lang)}/${formatNumber(d.count, lang)}` : A.markDone}
          </Button>
          {d.kind === "quran" && list.length > 0 && (
            <Button variant="ghost" onClick={togglePlay} aria-pressed={playing}>
              {playing ? <IconPause /> : <IconPlay />}
              {A.play}
            </Button>
          )}
        </div>
      </div>
      {d.kind === "quran" && <audio ref={audio} onEnded={playNext} onError={() => setPlaying(false)} preload="none" className="hidden" />}
    </Card>
  );
}
