"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { announce } from "@/components/a11y/announcer";
import { AyahCard } from "@/components/quran/ayah-card";
import { Button } from "@/components/ui/button";
import { Segmented, Slider, Switch } from "@/components/ui/controls";
import { IconAccess, IconArrow, IconBook, IconCheck, IconSpark } from "@/components/ui/icons";
import { dictionaries, fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import { setPrefs, usePrefs } from "@/lib/prefs/store";
import { LANGS, type Lang } from "@/lib/prefs/types";
import type { Ayah } from "@/lib/quran/types";
import { ModePicker } from "./mode-picker";

const TOTAL = 4;

export function Onboarding({ sample, surahName, surahNameAr }: { sample: Ayah; surahName: string; surahNameAr: string }) {
  const { t, lang } = useI18n();
  const prefs = usePrefs();
  const [step, setStep] = useState(1);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);

  // Move focus to the new step's heading so screen reader users hear where they are.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    headingRef.current?.focus();
    if (step === TOTAL) setPrefs({ onboarded: true });
  }, [step]);

  const s = t.a11y.settings;
  const title = [t.onboarding.langTitle, t.onboarding.modeTitle, t.onboarding.tuneTitle, t.onboarding.finishTitle][step - 1];
  const body = [t.onboarding.langBody, t.onboarding.modeBody, t.onboarding.tuneBody, t.onboarding.finishBody][step - 1];

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-accent-ink">{t.onboarding.title}</p>
        {step < TOTAL && (
          <Link
            href="/quran"
            onClick={() => setPrefs({ onboarded: true })}
            className="inline-flex min-h-target items-center rounded-xl px-3 text-sm font-semibold text-muted underline-offset-4 hover:underline"
          >
            {t.onboarding.skip}
          </Link>
        )}
      </div>

      <div className="mt-4" aria-hidden="true">
        <div className="flex gap-2">
          {Array.from({ length: TOTAL }, (_, i) => (
            <span key={i} className={`h-2 flex-1 rounded-full ${i < step ? "bg-brand" : "bg-surface-2"}`} />
          ))}
        </div>
      </div>
      <p className="mt-3 text-sm text-muted">{fmt(t.onboarding.stepOf, { n: step, total: TOTAL })}</p>

      <h1 ref={headingRef} tabIndex={-1} className="mt-2 font-display text-3xl font-semibold tracking-tight focus:outline-none sm:text-4xl">
        {title}
      </h1>
      <p className="mt-3 max-w-2xl text-lg text-muted">{body}</p>

      <div className="mt-8">
        {step === 1 && (
          <fieldset>
            <legend className="sr-only">{t.common.language}</legend>
            <div className="grid gap-3 sm:grid-cols-3">
              {LANGS.map((l: Lang) => {
                const active = prefs.lang === l;
                return (
                  <label
                    key={l}
                    className={`flex min-h-24 cursor-pointer items-center justify-between rounded-3xl border-2 bg-card p-6 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--focus)] ${
                      active ? "border-brand shadow-soft" : "border-line hover:border-brand"
                    }`}
                  >
                    <input
                      type="radio"
                      name="lang"
                      value={l}
                      checked={active}
                      onChange={() => {
                        setPrefs({ lang: l });
                        announce(dictionaries[l].meta.nativeName, { force: true });
                      }}
                      className="sr-only"
                    />
                    <span lang={l} dir={dictionaries[l].meta.dir}>
                      <span className="block text-2xl font-semibold">{dictionaries[l].meta.nativeName}</span>
                      <span className="block text-sm text-muted">{dictionaries[l].common.tagline}</span>
                    </span>
                    {active && <IconCheck className="text-brand" />}
                  </label>
                );
              })}
            </div>
          </fieldset>
        )}

        {step === 2 && <ModePicker legend={t.modes.title} hideLegend />}

        {step === 3 && (
          <div className="grid items-start gap-8 lg:grid-cols-2">
            <div className="divide-y divide-line rounded-3xl border border-line bg-card px-6 py-2 shadow-soft">
              <Slider label={s.textScale.label} value={prefs.textScale} min={0.9} max={1.6} step={0.05} onChange={(v) => setPrefs({ textScale: v })} />
              <Slider label={s.arabicScale.label} value={prefs.arabicScale} min={0.8} max={2} step={0.1} onChange={(v) => setPrefs({ arabicScale: v })} />
              <Switch label={s.contrast.label} description={s.contrast.desc} checked={prefs.contrast === "high"} onChange={(v) => setPrefs({ contrast: v ? "high" : "normal" })} />
              <Segmented
                label={s.theme.label}
                value={prefs.theme}
                onChange={(v) => setPrefs({ theme: v })}
                options={[
                  { value: "system", label: t.header.themeSystem },
                  { value: "light", label: t.header.themeLight },
                  { value: "dark", label: t.header.themeDark },
                ]}
              />
              <Segmented
                label={s.spacing.label}
                value={prefs.spacing}
                onChange={(v) => setPrefs({ spacing: v })}
                options={[
                  { value: "normal", label: s.spacingNormal },
                  { value: "relaxed", label: s.spacingRelaxed },
                  { value: "loose", label: s.spacingLoose },
                ]}
              />
            </div>
            <div aria-label={t.a11y.previewHeading} role="group">
              <p className="mb-3 font-semibold">{t.a11y.previewHeading}</p>
              <AyahCard
                surahId={1}
                surahName={lang === "ar" ? surahNameAr : surahName}
                ayah={sample}
                bookmarked={false}
                large={prefs.focusView}
                onPlay={() => undefined}
                onBookmark={() => undefined}
                preview
              />
            </div>
          </div>
        )}

        {step === 4 && (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {(
              [
                ["/dashboard", IconBook, t.dashboard.title],
                ["/quran", IconBook, t.onboarding.startReading],
                ["/companion", IconSpark, t.onboarding.askCompanion],
                ["/accessibility", IconAccess, t.onboarding.openCenter],
              ] as const
            ).map(([href, Icon, label]) => (
              <li key={href}>
                <Link href={href} className="flex h-full min-h-28 flex-col justify-between rounded-3xl border-2 border-line bg-card p-6 shadow-soft hover:border-brand">
                  <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-brand text-on-brand">
                    <Icon />
                  </span>
                  <span className="mt-4 flex items-center gap-2 text-lg font-semibold">
                    {label}
                    <IconArrow size={18} className="rtl:-scale-x-100" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      {step < TOTAL && (
        <div className="mt-10 flex justify-between gap-3">
          <Button variant="secondary" size="lg" onClick={() => setStep((n) => n - 1)} disabled={step === 1}>
            {t.common.back}
          </Button>
          <Button size="lg" onClick={() => setStep((n) => n + 1)}>
            {t.common.next}
            <IconArrow size={20} className="rtl:-scale-x-100" />
          </Button>
        </div>
      )}
    </div>
  );
}
