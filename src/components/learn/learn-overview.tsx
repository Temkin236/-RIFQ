"use client";

import Link from "next/link";
import { Card } from "@/components/ui/card";
import { IconArrow, IconBook, IconCap, IconCheck, IconEar, IconSpark } from "@/components/ui/icons";
import { PageHeader } from "@/components/ui/page-header";
import { fmt, formatNumber } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import { ALL_LESSONS, PATHS } from "@/lib/learn/curriculum";
import { useLearn } from "@/lib/learn/store";
import { ProgressBar } from "./progress-bar";

const ICONS = { letters: IconSpark, harakat: IconCap, reading: IconEar, tajweed: IconBook };

export function LearnOverview() {
  const { t, lang } = useI18n();
  const L = t.learn;
  const s = useLearn();
  const doneAll = ALL_LESSONS.filter((l) => s.completed[l.id]).length;
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
      <PageHeader eyebrow={t.nav.learn} title={L.title} intro={L.intro} />
      <Card className="mt-10 p-6 sm:p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-2xl font-semibold">{L.overall}</h2>
          <p className="font-semibold text-muted" data-testid="learn-overall">
            {fmt(L.progress, { done: formatNumber(doneAll, lang), total: formatNumber(ALL_LESSONS.length, lang) })}
          </p>
        </div>
        <div className="mt-4">
          <ProgressBar value={doneAll} max={ALL_LESSONS.length} label={L.overall} />
        </div>
      </Card>
      <ul className="mt-8 grid gap-6 md:grid-cols-2">
        {PATHS.map((p) => {
          const Icon = ICONS[p.id];
          const done = p.lessons.filter((l) => s.completed[l.id]).length;
          const total = p.lessons.length;
          const next = p.lessons.find((l) => !s.completed[l.id]);
          const cta = done === 0 ? L.start : done === total ? L.review : L.continue;
          return (
            <li key={p.id}>
              <Card interactive className="flex h-full flex-col p-6 sm:p-8">
                <div className="flex items-start gap-4">
                  <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand" aria-hidden="true">
                    <Icon size={28} />
                  </span>
                  <div>
                    <h2 className="font-display text-2xl font-semibold">{L.paths[p.id].title}</h2>
                    <p className="mt-1 text-muted">{L.paths[p.id].body}</p>
                  </div>
                </div>
                <div className="mt-6">
                  <div className="mb-2 flex items-center justify-between text-sm font-semibold">
                    <span>{fmt(L.progress, { done: formatNumber(done, lang), total: formatNumber(total, lang) })}</span>
                    {done === total && (
                      <span className="inline-flex items-center gap-1 text-success">
                        <IconCheck size={16} />
                        {L.completed}
                      </span>
                    )}
                  </div>
                  <ProgressBar value={done} max={total} label={`${L.paths[p.id].title}: ${fmt(L.progress, { done, total })}`} />
                </div>
                <Link
                  href={`/learn/${p.id}${next ? `#${next.id}` : ""}`}
                  className="press mt-6 inline-flex min-h-target items-center gap-2 self-start rounded-xl bg-brand px-5 font-semibold text-on-brand hover:bg-brand-strong"
                >
                  {cta}
                  <span className="sr-only">: {L.paths[p.id].title}</span>
                  <IconArrow size={18} className="rtl:-scale-x-100" />
                </Link>
              </Card>
            </li>
          );
        })}
      </ul>
      <Card className="mt-8 p-6 sm:p-8">
        <h2 className="font-display text-2xl font-semibold">{L.resources.title}</h2>
        <p className="mt-2 max-w-3xl text-muted">{L.resources.body}</p>
      </Card>
    </div>
  );
}
