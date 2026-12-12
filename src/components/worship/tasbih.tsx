"use client";

import { useId, useState } from "react";
import { announce } from "@/components/a11y/announcer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { IconUndo } from "@/components/ui/icons";
import { fmt, formatNumber } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import { useIsDark, usePrefs } from "@/lib/prefs/store";
import { Beads3D } from "@/components/three/lazy";
import { use3D } from "@/lib/three/use-3d";
import { TASBIH_PHRASES } from "@/lib/worship/adhkar";
import { setWorship, useWorship } from "@/lib/worship/store";

const TARGETS = [33, 99, 100];

function vibrate(pattern: number | number[]) {
  try {
    navigator.vibrate?.(pattern);
  } catch {}
}

export function TasbihView() {
  const { t, lang } = useI18n();
  const T = t.worship.tasbih;
  const prefs = usePrefs();
  const { tasbih } = useWorship();
  const [confirming, setConfirming] = useState(false);
  const [pulse, setPulse] = useState(0);
  const id = useId();
  const s3 = use3D();
  const dark = useIsDark();
  const phrase = TASBIH_PHRASES[tasbih.phrase] ?? TASBIH_PHRASES[0];
  const pct = Math.min(1, tasbih.count / tasbih.target);

  const add = (delta: 1 | -1) => {
    setWorship((s) => {
      const count = Math.max(0, s.tasbih.count + delta);
      const total = Math.max(0, s.tasbih.total + delta);
      const reached = delta === 1 && count === s.tasbih.target;
      if (delta === 1) {
        if (reached) {
          vibrate([40, 60, 40]);
          announce(fmt(T.reached, { target: formatNumber(s.tasbih.target, lang) }), { force: true });
        } else {
          vibrate(12);
          // Screen readers hear every count only when announcements are on; otherwise every 10.
          if (prefs.announce || count % 10 === 0) announce(formatNumber(count, lang));
        }
      }
      return { ...s, tasbih: { ...s.tasbih, count, total, rounds: s.tasbih.rounds + (reached ? 1 : 0) } };
    });
    if (delta === 1) setPulse((p) => p + 1);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "+" || e.key === "=") {
      e.preventDefault();
      add(1);
    } else if (e.key === "-" || e.key === "_") {
      e.preventDefault();
      add(-1);
    }
  };

  const R = 46;
  const C = 2 * Math.PI * R;

  return (
    <div className="mt-10 grid gap-6 lg:grid-cols-[1.2fr_1fr]" onKeyDown={onKey}>
      <Card className="flex flex-col items-center overflow-hidden p-6 text-center sm:p-10">
        <p lang="ar" dir="rtl" className="font-quran text-4xl leading-loose text-fg sm:text-5xl">
          {phrase.ar}
        </p>
        <p className="mt-1 text-muted">
          {phrase.tr} · {phrase.en}
        </p>

        <div className={`relative ${s3.ready ? "my-12" : "mt-8"}`} data-mode={s3.ready ? "webgl" : "static"} data-testid="tasbih-stage">
        {s3.active && (
          <Beads3D
            count={tasbih.count}
            target={tasbih.target}
            dark={dark}
            tier={s3.tier}
            reduced={s3.reduced}
            onReady={s3.onReady}
            onFail={s3.onFail}
            className={`pointer-events-none absolute -inset-12 transition-opacity duration-500 sm:-inset-14 ${s3.ready ? "opacity-100" : "opacity-0"}`}
          />
        )}
        <button
          type="button"
          onClick={() => add(1)}
          aria-describedby={`${id}-hint`}
          className="press group relative aspect-square w-64 max-w-full rounded-full sm:w-72"
          data-testid="tasbih-button"
        >
          <svg viewBox="0 0 100 100" className={`absolute inset-0 -rotate-90 ${s3.ready ? "invisible" : ""}`} aria-hidden="true">
            <circle cx="50" cy="50" r={R} fill="none" stroke="var(--border)" strokeWidth="4" />
            <circle
              cx="50"
              cy="50"
              r={R}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={C}
              strokeDashoffset={C * (1 - pct)}
              style={{ transition: "stroke-dashoffset 200ms ease" }}
            />
          </svg>
          <span
            key={pulse}
            className="tasbih-bead absolute inset-5 flex flex-col items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#13705d,#073f35_70%)] text-[#f8f5ec] shadow-[inset_0_2px_0_rgb(255_255_255/0.15),inset_0_0_0_2px_rgb(214_180_106/0.5),0_18px_40px_-18px_rgb(7_29_25/0.7)] group-hover:brightness-110 [[data-contrast=high]_&]:bg-black"
          >
            <span className="sr-only">
              {T.tap}: {phrase.tr}.{" "}
            </span>
            <span className="font-display text-7xl font-semibold tabular-nums" data-testid="tasbih-count">
              {formatNumber(tasbih.count, lang)}
            </span>
            <span className="mt-1 text-lg opacity-90">
              {fmt(T.progress, { count: "", target: formatNumber(tasbih.target, lang) }).trim()}
            </span>
          </span>
        </button>
        </div>
        <p id={`${id}-hint`} className="mt-4 text-sm text-muted">
          {T.tapHint}
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Button variant="secondary" onClick={() => add(-1)} disabled={tasbih.count === 0}>
            <IconUndo />
            {T.undo}
          </Button>
          {!confirming ? (
            <Button variant="danger" onClick={() => setConfirming(true)} disabled={tasbih.count === 0}>
              {T.reset}
            </Button>
          ) : (
            <div role="group" aria-label={T.confirmReset} className="flex flex-wrap items-center gap-2">
              <span className="font-semibold">{T.confirmReset}</span>
              <Button
                variant="danger"
                autoFocus
                onClick={() => {
                  setWorship((s) => ({ ...s, tasbih: { ...s.tasbih, count: 0 } }));
                  setConfirming(false);
                  announce(formatNumber(0, lang), { force: true });
                }}
              >
                {T.yes}
              </Button>
              <Button variant="secondary" onClick={() => setConfirming(false)}>
                {T.no}
              </Button>
            </div>
          )}
        </div>
      </Card>

      <Card className="h-fit p-6 sm:p-8">
        <label htmlFor={`${id}-phrase`} className="block font-semibold">
          {T.phrase}
        </label>
        <select
          id={`${id}-phrase`}
          value={tasbih.phrase}
          onChange={(e) => setWorship((s) => ({ ...s, tasbih: { ...s.tasbih, phrase: Number(e.target.value), count: 0 } }))}
          className="mt-1 min-h-target w-full rounded-xl border-2 border-line-strong bg-card px-3 font-semibold text-fg"
        >
          {TASBIH_PHRASES.map((p, i) => (
            <option key={p.tr} value={i}>
              {p.tr} ({p.en})
            </option>
          ))}
        </select>

        <fieldset className="mt-6">
          <legend className="font-semibold">{T.target}</legend>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {TARGETS.map((n) => (
              <label key={n} className="press inline-flex min-h-target cursor-pointer items-center gap-2 rounded-xl border-2 border-line-strong px-4 font-semibold has-[:checked]:border-brand has-[:checked]:bg-brand-soft has-[:checked]:text-brand">
                <input
                  type="radio"
                  name={`${id}-target`}
                  checked={tasbih.target === n}
                  onChange={() => setWorship((s) => ({ ...s, tasbih: { ...s.tasbih, target: n } }))}
                  className="size-4 accent-[var(--brand)]"
                />
                {formatNumber(n, lang)}
              </label>
            ))}
            <label className="inline-flex items-center gap-2 font-semibold">
              {T.custom}
              <input
                type="number"
                min={1}
                max={10000}
                inputMode="numeric"
                value={TARGETS.includes(tasbih.target) ? "" : tasbih.target}
                onChange={(e) => {
                  const n = Math.round(Number(e.target.value));
                  if (n >= 1 && n <= 10000) setWorship((s) => ({ ...s, tasbih: { ...s.tasbih, target: n } }));
                }}
                className="min-h-target w-28 rounded-xl border-2 border-line-strong bg-card px-3 text-fg"
              />
            </label>
          </div>
        </fieldset>

        <dl className="mt-8 grid grid-cols-2 gap-4">
          <div className="rounded-2xl bg-surface-2 p-4">
            <dt className="text-sm text-muted">{T.total}</dt>
            <dd className="font-display text-3xl font-semibold tabular-nums">{formatNumber(tasbih.total, lang)}</dd>
          </div>
          <div className="rounded-2xl bg-surface-2 p-4">
            <dt className="text-sm text-muted">{T.rounds}</dt>
            <dd className="font-display text-3xl font-semibold tabular-nums">{formatNumber(tasbih.rounds, lang)}</dd>
          </div>
        </dl>
        <p className="mt-4 text-sm text-muted">{T.saved}</p>
        <p className="mt-1 text-sm text-muted">{T.haptics}</p>
      </Card>
    </div>
  );
}
