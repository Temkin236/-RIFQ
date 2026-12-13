"use client";

import Link from "next/link";
import { announce } from "@/components/a11y/announcer";
import { ModeIcon } from "@/components/a11y/mode-icon";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  IconAccess,
  IconArrow,
  IconBeads,
  IconBook,
  IconBrain,
  IconCap,
  IconCheck,
  IconCompass,
  IconCrescent,
  IconEar,
  IconEye,
  IconHand,
  IconShield,
  IconSpark,
  IconUsers,
} from "@/components/ui/icons";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import { setPrefs, usePrefs } from "@/lib/prefs/store";
import { applyMode, MODES, type AdaptiveMode } from "@/lib/prefs/types";
import type { Ayah } from "@/lib/quran/types";
import { HeroVisual } from "./hero-visual";

function SectionHead({ id, eyebrow, title, body, center = false }: { id: string; eyebrow: string; title: string; body?: string; center?: boolean }) {
  return (
    <div className={center ? "mx-auto max-w-3xl text-center" : "max-w-3xl"}>
      <p className="eyebrow">{eyebrow}</p>
      <h2 id={id} className="mt-3 font-display text-3xl font-semibold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
        {title}
      </h2>
      <div className={`gold-rule decorative mt-5 w-28 ${center ? "mx-auto" : ""}`} aria-hidden="true" />
      {body && <p className="mt-5 text-lg text-muted">{body}</p>}
    </div>
  );
}

function Points({ items }: { items: string[] }) {
  return (
    <ul className="mt-6 space-y-3">
      {items.map((p) => (
        <li key={p} className="flex items-start gap-3">
          <span className="mt-1 grid size-6 shrink-0 place-items-center rounded-full bg-brand-soft text-brand" aria-hidden="true">
            <IconCheck size={14} />
          </span>
          <span>{p}</span>
        </li>
      ))}
    </ul>
  );
}

export function LandingView({ verses, surahId, surahNameAr, surahNameTr }: { verses: Ayah[]; surahId: number; surahNameAr: string; surahNameTr: string }) {
  const { t, lang } = useI18n();
  const H = t.home;
  const prefs = usePrefs();
  const exploreHref = prefs.onboarded ? "/dashboard" : "/onboarding";
  const whyIcons = [IconEye, IconEar, IconHand, IconBrain];

  const chooseMode = (m: AdaptiveMode) => {
    setPrefs((p) => applyMode(p, m));
    const msg = fmt(t.modes.switched, { mode: t.modes[m].name });
    announce(msg, { force: true });
    if (m === "listen" && typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(msg));
    }
  };

  return (
    <>
      {/* 1. Hero */}
      <section id="hero" aria-labelledby="hero-title" data-theme="dark" className="hero-stage-bg relative isolate overflow-hidden text-fg">
        <div className="girih absolute inset-0 -z-10 opacity-60" aria-hidden="true" />
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-16 pt-14 sm:px-6 md:pt-20 lg:grid-cols-[1.05fr_1fr] lg:pb-24">
          <div className="relative z-10">
            <p className="eyebrow">{H.eyebrow}</p>
            <p className="mt-4" aria-hidden="true">
              <span lang="ar" dir="rtl" className="font-quran text-6xl leading-[1.5] text-accent sm:text-7xl">
                رِفْق
              </span>
            </p>
            <h1 id="hero-title" className="mt-2 font-display text-5xl font-semibold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
              {H.heroTitle}
            </h1>
            <p className="mt-6 max-w-xl text-lg text-muted sm:text-xl">{H.heroBody}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <ButtonLink href={exploreHref} size="lg" className="shadow-[0_18px_40px_-18px_rgb(214_180_106/0.7)]">
                {H.ctaExplore}
                <IconArrow size={20} className="rtl:-scale-x-100" />
              </ButtonLink>
              <ButtonLink href="#mission" size="lg" variant="secondary">
                {H.ctaMission}
              </ButtonLink>
            </div>
            <p className="mt-6 text-sm text-muted">
              {t.common.tagline} {t.common.secondaryTagline}
            </p>
          </div>
          <HeroVisual label={H.sceneLabel} sectionId="hero" />
        </div>

        {/* Accessibility introduction: real mode switches */}
        <div className="mx-auto max-w-7xl px-4 pb-14 sm:px-6">
          <div className="glass glass-3d rounded-[2rem] p-6 sm:p-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl">
                <h2 className="flex items-center gap-2 font-display text-2xl font-semibold">
                  <IconAccess className="text-accent" />
                  {H.accessIntroTitle}
                </h2>
                <p className="mt-2 text-muted">{H.accessIntroBody}</p>
              </div>
              <Link href="/accessibility" className="inline-flex min-h-target items-center gap-1 font-semibold text-brand underline-offset-4 hover:underline">
                {t.nav.accessibility}
                <IconArrow size={16} className="rtl:-scale-x-100" />
              </Link>
            </div>
            <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {MODES.map((m) => {
                const active = prefs.mode === m;
                return (
                  <li key={m}>
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => chooseMode(m)}
                      className={`press flex min-h-target w-full items-center gap-3 rounded-2xl border-2 px-4 py-3 text-start font-semibold ${
                        active ? "border-accent bg-brand-soft text-fg" : "border-line hover:border-accent"
                      }`}
                    >
                      <ModeIcon mode={m} />
                      <span>{t.modes[m].name}</span>
                      {active && <IconCheck size={16} className="ms-auto text-accent" />}
                    </button>
                  </li>
                );
              })}
            </ul>
            <div
              role="status"
              aria-live="polite"
              className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface-2/60 px-4 py-3 text-sm"
            >
              <p className="text-muted">
                <span className="font-semibold text-fg">{t.modes[prefs.mode].name}:</span>{" "}
                {t.modes[prefs.mode].desc}
              </p>
              <Link
                href="/quran"
                className="inline-flex min-h-target items-center gap-1 font-semibold text-brand underline-offset-4 hover:underline"
              >
                {t.nav.quran}
                <IconArrow size={16} className="rtl:-scale-x-100" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Mission */}
      <section id="mission" aria-labelledby="mission-title" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-24 sm:px-6">
        <SectionHead id="mission-title" eyebrow={H.missionEyebrow} title={H.missionTitle} body={t.landing.whyBody} />
        <p className="mt-2 text-sm text-muted">{t.landing.whySource}</p>
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {t.landing.whyPoints.map((p, i) => {
            const Icon = whyIcons[i];
            return (
              <li key={p.title}>
                <Card interactive className="h-full p-6">
                  <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-brand-soft text-brand">
                    <Icon />
                  </span>
                  <h3 className="mt-4 text-lg font-semibold">{p.title}</h3>
                  <p className="mt-2 text-muted">{p.body}</p>
                </Card>
              </li>
            );
          })}
        </ul>
      </section>

      {/* 3. Adaptive Mode */}
      <section aria-labelledby="modes-title" className="relative border-y border-line bg-surface-2/70">
        <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
          <SectionHead id="modes-title" eyebrow={t.modes.title} title={t.landing.modesTitle} body={t.landing.modesBody} />
          <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {MODES.map((m) => {
              const active = prefs.mode === m;
              return (
                <li key={m}>
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => chooseMode(m)}
                    className={`glass lift press flex h-full w-full flex-col items-start rounded-3xl border-2 p-6 text-start ${active ? "!border-brand" : ""}`}
                  >
                    <span className={`inline-flex size-12 items-center justify-center rounded-2xl ${active ? "bg-brand text-on-brand" : "bg-brand-soft text-brand"}`}>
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

      {/* 4. Accessible Quran */}
      <section aria-labelledby="quran-title" className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-24 sm:px-6 lg:grid-cols-2">
        <div>
          <SectionHead id="quran-title" eyebrow={H.quranEyebrow} title={H.quranTitle} body={H.quranBody} />
          <Points items={H.quranPoints} />
          <ButtonLink href="/quran" size="lg" className="mt-8">
            <IconBook />
            {H.quranCta}
          </ButtonLink>
        </div>
        {verses.length > 0 && (
          <figure className="glass relative rounded-[2rem] p-7 sm:p-10">
            <div className="girih absolute inset-0 -z-10 rounded-[2rem]" aria-hidden="true" />
            <figcaption className="eyebrow">{t.landing.heroVerseLabel}</figcaption>
            <blockquote className="mt-5 space-y-4">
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
      </section>

      {/* 5. AI Companion */}
      <section aria-labelledby="companion-title" data-theme="dark" className="hero-stage-bg relative isolate overflow-hidden text-fg">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-24 sm:px-6 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <SectionHead id="companion-title" eyebrow={H.companionEyebrow} title={H.companionTitle} body={H.companionBody} />
            <ButtonLink href="/companion" size="lg" className="mt-8">
              <IconSpark />
              {H.companionCta}
            </ButtonLink>
          </div>
          <Card className="p-7 sm:p-9">
            <IconShield size={36} className="text-accent" />
            <Points items={H.companionPoints} />
          </Card>
        </div>
      </section>

      {/* 6. Learning and worship */}
      <section aria-labelledby="worship-title" className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <SectionHead id="worship-title" eyebrow={H.worshipEyebrow} title={H.worshipTitle} body={H.worshipBody} />
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {(
            [
              ["/worship", IconCrescent, t.worship.tabs.times, H.worshipCards.times],
              ["/worship/qibla", IconCompass, t.worship.tabs.qibla, H.worshipCards.qibla],
              ["/worship/tasbih", IconBeads, t.worship.tabs.tasbih, H.worshipCards.tasbih],
              ["/learn", IconCap, t.nav.learn, H.worshipCards.learn],
            ] as const
          ).map(([href, Icon, title, body]) => (
            <li key={href}>
              <Link href={href} className="glass lift group flex h-full flex-col rounded-3xl p-6">
                <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-brand text-on-brand">
                  <Icon />
                </span>
                <span className="mt-4 flex items-center gap-2 text-lg font-semibold group-hover:text-brand">
                  {title}
                  <IconArrow size={16} className="rtl:-scale-x-100" />
                </span>
                <span className="mt-2 text-muted">{body}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* 7. Inclusive community */}
      <section aria-labelledby="community-title" className="border-y border-line bg-surface-2/70">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-24 sm:px-6 lg:grid-cols-[1.3fr_1fr]">
          <SectionHead id="community-title" eyebrow={H.communityEyebrow} title={H.communityTitle} body={H.communityBody} />
          <div className="flex flex-col items-start gap-4 lg:items-end">
            <ul className="flex flex-wrap gap-2 lg:justify-end">
              {(["sign_language", "captions", "step_free", "quiet_space"] as const).map((f) => (
                <li key={f} className="glass rounded-full px-4 py-2 text-sm font-semibold">
                  {t.community.features[f]}
                </li>
              ))}
            </ul>
            <ButtonLink href="/community" size="lg" variant="secondary">
              <IconUsers />
              {H.communityCta}
            </ButtonLink>
          </div>
        </div>
      </section>

      {/* 8. Accessibility commitment */}
      <section aria-labelledby="commitment-title" className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <SectionHead id="commitment-title" eyebrow={H.commitmentEyebrow} title={H.commitmentTitle} />
        <ul className="mt-12 grid gap-5 md:grid-cols-2">
          {H.commitments.map((c, i) => (
            <li key={c}>
              <Card className="flex h-full gap-4 p-6">
                <span className="font-display text-3xl font-semibold text-accent-ink" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <p className="text-lg">{c}</p>
              </Card>
            </li>
          ))}
        </ul>
        <ul className="mt-8 space-y-2 text-sm text-muted">
          {t.landing.trustPoints.map((p) => (
            <li key={p} className="flex gap-2">
              <IconShield size={18} className="mt-0.5 shrink-0 text-accent-ink" />
              {p}
            </li>
          ))}
        </ul>
      </section>

      {/* 9. Final CTA */}
      <section aria-labelledby="final-title" className="px-4 sm:px-6">
        <div data-theme="dark" className="hero-stage-bg relative mx-auto max-w-7xl overflow-hidden rounded-[2.5rem] px-6 py-16 text-center text-fg sm:px-12">
          <div className="girih absolute inset-0 -z-0 opacity-70" aria-hidden="true" />
          <div className="relative">
            <p lang="ar" dir="rtl" className="font-quran text-5xl leading-[1.6] text-accent" aria-hidden="true">
              رِفْق
            </p>
            <h2 id="final-title" className="mt-2 font-display text-3xl font-semibold sm:text-5xl">
              {H.finalTitle}
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-lg text-muted">{H.finalBody}</p>
            <p className="mx-auto mt-2 max-w-2xl text-muted">{t.landing.closingTitle}</p>
            <ButtonLink href={exploreHref} size="lg" className="mt-8">
              {H.ctaExplore}
              <IconArrow size={20} className="rtl:-scale-x-100" />
            </ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}
