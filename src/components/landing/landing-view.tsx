"use client";

import Link from "next/link";
import { announce } from "@/components/a11y/announcer";
import { ButtonLink } from "@/components/ui/button";
import {
  IconAccess,
  IconArrow,
  IconBook,
  IconBrain,
  IconCheck,
  IconEar,
  IconEye,
  IconGlobe,
  IconHand,
  IconShield,
  IconSpark,
} from "@/components/ui/icons";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import { setPrefs, usePrefs } from "@/lib/prefs/store";
import { applyMode, MODES, type AdaptiveMode } from "@/lib/prefs/types";
import type { Ayah } from "@/lib/quran/types";
import { ModeIcon } from "@/components/a11y/mode-icon";

export function LandingView({
  verses,
  surahId,
  surahNameAr,
  surahNameTr,
}: {
  verses: Ayah[];
  surahId: number;
  surahNameAr: string;
  surahNameTr: string;
}) {
  const { t, lang } = useI18n();
  const prefs = usePrefs();
  const exploreHref = prefs.onboarded ? "/dashboard" : "/onboarding";
  const whyIcons = [IconEye, IconEar, IconHand, IconBrain];

  const chooseMode = (m: AdaptiveMode) => {
    setPrefs((p) => applyMode(p, m));
    announce(fmt(t.modes.switched, { mode: t.modes[m].name }), { force: true });
  };

  return (
    <>
      {/* Hero */}
      <section aria-labelledby="hero-title" className="girih relative overflow-hidden border-b border-line">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-[1.15fr_1fr]">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-4 py-1.5 text-sm font-semibold text-accent-ink">
              <IconSpark size={16} />
              {t.landing.eyebrow}
            </p>
            <h1 id="hero-title" className="mt-6 font-display text-4xl font-semibold leading-[1.1] tracking-tight text-fg sm:text-5xl lg:text-6xl">
              {t.landing.heroTitle}
            </h1>
            <p className="mt-6 max-w-xl text-lg text-muted sm:text-xl">{t.landing.heroBody}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href={exploreHref} size="lg">
                {t.landing.ctaExplore}
                <IconArrow size={20} className="rtl:-scale-x-100" />
              </ButtonLink>
              <ButtonLink href="/accessibility" size="lg" variant="secondary">
                <IconAccess size={20} />
                {t.landing.ctaAccessibility}
              </ButtonLink>
            </div>
            <p className="mt-6 text-sm text-muted">
              <span lang="ar" dir="rtl" className="font-quran text-base text-accent-ink">رِفْق</span> · {t.common.tagline}{" "}
              {t.common.secondaryTagline}
            </p>
          </div>

          {verses.length > 0 && (
            <figure className="relative rounded-[2rem] border border-line bg-card p-7 shadow-soft sm:p-9">
              <figcaption className="text-sm font-semibold uppercase tracking-[0.14em] text-accent-ink">
                {t.landing.heroVerseLabel}
              </figcaption>
              <blockquote className="mt-5 space-y-3">
                <p lang="ar" dir="rtl" className="quran-text text-center text-fg">
                  {verses.map((v) => (
                    <span key={v.n}>
                      {v.ar} <span className="text-accent-ink">﴿{v.n.toLocaleString("ar-EG")}﴾</span>{" "}
                    </span>
                  ))}
                </p>
                {lang !== "ar" && (
                  <p lang={lang} className="text-center text-lg text-fg">
                    {verses.map((v) => `${lang === "am" ? v.am : v.en} (${v.n})`).join(" ")}
                  </p>
                )}
              </blockquote>
              <div className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-4 text-sm">
                <span className="text-muted">
                  {lang === "ar" ? surahNameAr : surahNameTr} · {surahId}:5–6
                </span>
                <Link href={`/quran/${surahId}?ayah=5`} className="inline-flex min-h-target items-center gap-1 font-semibold text-brand underline-offset-4 hover:underline">
                  {t.nav.quran}
                  <IconArrow size={16} className="rtl:-scale-x-100" />
                </Link>
              </div>
            </figure>
          )}
        </div>
      </section>

      {/* Why */}
      <section aria-labelledby="why-title" className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="max-w-3xl">
          <h2 id="why-title" className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            {t.landing.whyTitle}
          </h2>
          <p className="mt-5 text-lg text-muted">{t.landing.whyBody}</p>
          <p className="mt-2 text-sm text-muted">{t.landing.whySource}</p>
        </div>
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {t.landing.whyPoints.map((p, i) => {
            const Icon = whyIcons[i];
            return (
              <li key={p.title} className="rounded-3xl border border-line bg-card p-6 shadow-soft">
                <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-brand-soft text-brand">
                  <Icon />
                </span>
                <h3 className="mt-4 text-lg font-semibold">{p.title}</h3>
                <p className="mt-2 text-muted">{p.body}</p>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Adaptive modes */}
      <section aria-labelledby="modes-title" className="border-y border-line bg-surface-2">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-accent-ink">{t.modes.title}</p>
            <h2 id="modes-title" className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
              {t.landing.modesTitle}
            </h2>
            <p className="mt-4 text-lg text-muted">{t.landing.modesBody}</p>
          </div>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {MODES.map((m) => {
              const active = prefs.mode === m;
              return (
                <li key={m}>
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => chooseMode(m)}
                    className={`flex h-full w-full flex-col items-start rounded-3xl border-2 p-5 text-start transition-colors ${
                      active ? "border-brand bg-card shadow-soft" : "border-line bg-card/60 hover:border-brand"
                    }`}
                  >
                    <span className={`inline-flex size-11 items-center justify-center rounded-2xl ${active ? "bg-brand text-on-brand" : "bg-brand-soft text-brand"}`}>
                      <ModeIcon mode={m} />
                    </span>
                    <span className="mt-4 flex items-center gap-2 text-lg font-semibold">
                      {t.modes[m].name}
                      {active && <IconCheck size={18} className="text-brand" />}
                    </span>
                    <span className="mt-1.5 text-sm text-muted">{t.modes[m].desc}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Features */}
      <section aria-labelledby="features-title" className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <h2 id="features-title" className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
          {t.landing.featuresTitle}
        </h2>
        <ul className="mt-10 grid gap-5 md:grid-cols-2">
          {(
            [
              ["quran", IconBook, "/quran"],
              ["companion", IconSpark, "/companion"],
              ["a11y", IconAccess, "/accessibility"],
              ["languages", IconGlobe, "/onboarding"],
            ] as const
          ).map(([key, Icon, href]) => (
            <li key={key}>
              <Link
                href={href}
                className="group flex h-full gap-5 rounded-3xl border border-line bg-card p-6 shadow-soft transition-colors hover:border-brand sm:p-7"
              >
                <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand text-on-brand">
                  <Icon />
                </span>
                <span>
                  <span className="flex items-center gap-2 text-xl font-semibold group-hover:text-brand">
                    {t.landing.features[key].title}
                    <IconArrow size={18} className="rtl:-scale-x-100" />
                  </span>
                  <span className="mt-2 block text-muted">{t.landing.features[key].body}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Trust */}
      <section aria-labelledby="trust-title" className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-10 rounded-[2rem] border border-line bg-card p-8 shadow-soft md:grid-cols-[1fr_1.5fr] md:p-12">
          <div>
            <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-brand-soft text-brand">
              <IconShield />
            </span>
            <h2 id="trust-title" className="mt-4 font-display text-3xl font-semibold tracking-tight">
              {t.landing.trustTitle}
            </h2>
          </div>
          <ul className="space-y-4">
            {t.landing.trustPoints.map((p) => (
              <li key={p} className="flex gap-3 text-lg">
                <IconCheck className="mt-1 shrink-0 text-brand" />
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Closing */}
      <section aria-labelledby="closing-title" className="mx-auto max-w-4xl px-4 pt-24 text-center sm:px-6">
        <h2 id="closing-title" className="font-display text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
          {t.landing.closingTitle}
        </h2>
        <div className="mt-8 flex justify-center">
          <ButtonLink href="/onboarding" size="lg">
            {t.landing.closingCta}
            <IconArrow size={20} className="rtl:-scale-x-100" />
          </ButtonLink>
        </div>
      </section>
    </>
  );
}
