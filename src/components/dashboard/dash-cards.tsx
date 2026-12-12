"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ButtonLink } from "@/components/ui/button";
import { IconArrow, IconCalendar, IconCap, IconCrescent, IconUsers } from "@/components/ui/icons";
import { DhikrCard } from "@/components/worship/adhkar";
import { durationText } from "@/components/worship/prayer-times";
import { ProgressBar } from "@/components/learn/progress-bar";
import { formatWhen } from "@/components/community/post-card";
import { fmt, formatNumber } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import { ALL_LESSONS, PATHS } from "@/lib/learn/curriculum";
import { useLearn } from "@/lib/learn/store";
import { isCurrent, POST_COLUMNS, type CommunityPost } from "@/lib/community/types";
import type { VerseLite } from "@/lib/quran/load";
import { localDayNumber } from "@/lib/quran/daily";
import { getSupabase } from "@/lib/sync/supabase";
import { useNow } from "@/lib/time/clock";
import { dailyDua } from "@/lib/worship/adhkar";
import { PRAYERS, formatTime, minutesUntil } from "@/lib/worship/prayer";
import { localeFor, usePrayerInfo } from "@/lib/worship/use-prayer";

export const CARD = "glass rounded-3xl p-6";

export function PrayerCard() {
  const { t, lang } = useI18n();
  const W = t.worship;
  const info = usePrayerInfo();
  const now = useNow();
  const locale = localeFor(lang);
  return (
    <section aria-labelledby="dash-prayer" className={`${CARD} overflow-hidden !p-0`}>
      <div data-theme="dark" className="hero-stage-bg p-6 text-fg">
        <h2 id="dash-prayer" className="flex items-center gap-2 text-xl font-semibold">
          <IconCrescent />
          {W.dashboardCard.title}
        </h2>
        {info ? (
          <>
            <p className="mt-3 font-display text-3xl font-semibold" data-testid="dash-next-prayer">
              {fmt(W.nextIn, { prayer: W.prayers[info.next.name], time: durationText(minutesUntil(info.next.at, info.now), W) })}
            </p>
            <p className="mt-1 text-muted">{info.location.label}</p>
          </>
        ) : (
          <p className="mt-3 opacity-90">{now ? W.dashboardCard.setup : " "}</p>
        )}
      </div>
      <div className="p-6">
        {info ? (
          <ul className="grid grid-cols-3 gap-2 text-center">
            {PRAYERS.filter((p) => p !== "sunrise").map((p) => (
              <li key={p} className={`rounded-2xl p-2 ${info.next.name === p ? "bg-brand-soft text-brand" : "bg-surface-2"}`}>
                <span className="block text-xs font-semibold">{W.prayers[p]}</span>
                <span className="block font-semibold tabular-nums">{formatTime(info.times[p], info.location.tz, locale)}</span>
              </li>
            ))}
          </ul>
        ) : null}
        <Link href="/worship" className="mt-4 inline-flex min-h-target items-center gap-1 font-semibold text-brand underline-offset-4 hover:underline">
          {info ? W.dashboardCard.open : W.dashboardCard.setupCta}
          <IconArrow size={16} className="rtl:-scale-x-100" />
        </Link>
      </div>
    </section>
  );
}

export function DuaCard({ verses }: { verses: Record<string, VerseLite> }) {
  const { t } = useI18n();
  const now = useNow();
  if (!now) return <div className={`${CARD} skeleton h-64`} aria-hidden="true" />;
  const d = dailyDua(localDayNumber(now));
  return (
    <section aria-labelledby="dash-dua">
      <h2 id="dash-dua" className="sr-only">
        {t.worship.adhkar.categories.quranic}
      </h2>
      <p className="eyebrow mb-2 px-1" aria-hidden="true">
        {t.worship.adhkar.categories.quranic}
      </p>
      <DhikrCard d={d} verses={verses} compact />
    </section>
  );
}

export function LearningCard() {
  const { t, lang } = useI18n();
  const L = t.learn;
  const s = useLearn();
  const done = ALL_LESSONS.filter((l) => s.completed[l.id]).length;
  const nextPath = PATHS.find((p) => p.lessons.some((l) => !s.completed[l.id]));
  const nextLesson = nextPath?.lessons.find((l) => !s.completed[l.id]);
  return (
    <section aria-labelledby="dash-learn" className={CARD}>
      <h2 id="dash-learn" className="flex items-center gap-2 text-xl font-semibold">
        <IconCap className="text-brand" />
        {L.dashboardCard.title}
      </h2>
      <p className="mt-3 font-semibold">{fmt(L.progress, { done: formatNumber(done, lang), total: formatNumber(ALL_LESSONS.length, lang) })}</p>
      <div className="mt-2">
        <ProgressBar value={done} max={ALL_LESSONS.length} label={L.overall} />
      </div>
      {done === 0 && <p className="mt-3 text-muted">{L.dashboardCard.none}</p>}
      <ButtonLink href={nextPath && nextLesson ? `/learn/${nextPath.id}#${nextLesson.id}` : "/learn"} variant="secondary" className="mt-4">
        {nextPath ? `${done ? L.continue : L.start}: ${L.paths[nextPath.id].title}` : L.dashboardCard.cta}
      </ButtonLink>
    </section>
  );
}

export function CommunityCard() {
  const { t, lang } = useI18n();
  const C = t.community;
  const sb = getSupabase();
  const [posts, setPosts] = useState<CommunityPost[] | null>(null);
  useEffect(() => {
    if (!sb) return;
    let cancelled = false;
    sb.from("community_events")
      .select(POST_COLUMNS)
      .eq("status", "approved")
      .gte("starts_at", new Date(Date.now() - 6 * 3600_000).toISOString())
      .order("starts_at")
      .limit(3)
      .then(({ data }) => !cancelled && setPosts(((data ?? []) as CommunityPost[]).filter((p) => isCurrent(p, Date.now()))));
    return () => {
      cancelled = true;
    };
  }, [sb]);
  return (
    <section aria-labelledby="dash-community" className={CARD}>
      <h2 id="dash-community" className="flex items-center gap-2 text-xl font-semibold">
        <IconUsers className="text-brand" />
        {C.title}
      </h2>
      {!sb ? (
        <p className="mt-3 text-sm text-muted">{C.notConfigured}</p>
      ) : posts === null ? (
        <div className="skeleton mt-3 h-20" aria-hidden="true" />
      ) : posts.length === 0 ? (
        <p className="mt-3 text-muted">{C.empty}</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {posts.map((p) => (
            <li key={p.id} className="rounded-2xl bg-surface-2 p-3">
              <p className="font-semibold">{p.title}</p>
              <p className="flex items-center gap-1 text-sm text-muted">
                <IconCalendar size={14} />
                {formatWhen(p, lang)}
              </p>
            </li>
          ))}
        </ul>
      )}
      <Link href="/community" className="mt-4 inline-flex min-h-target items-center gap-1 font-semibold text-brand underline-offset-4 hover:underline">
        {t.nav.community}
        <IconArrow size={16} className="rtl:-scale-x-100" />
      </Link>
    </section>
  );
}
