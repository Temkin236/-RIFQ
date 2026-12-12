"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { announce } from "@/components/a11y/announcer";
import { Button } from "@/components/ui/button";
import { ACHIEVEMENTS } from "@/lib/garden/engine";
import { takeCelebration, useGarden } from "@/lib/garden/store";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";

/**
 * Shows a newly earned garden item: what it is and what earned it. It never takes focus away
 * from what the person is doing, never closes on a timer, and is announced politely. The
 * picture is decorative; the words carry the message.
 */
export function GardenCelebration() {
  const { t } = useI18n();
  const G = t.garden;
  const state = useGarden();
  const id = state.pendingCelebrations[0];
  const def = id ? ACHIEVEMENTS.find((a) => a.id === id) : undefined;
  const announced = useRef<string | null>(null);

  useEffect(() => {
    // Unknown id (e.g. from an older version): drop it quietly.
    if (id && !def) takeCelebration();
    if (!def || announced.current === def.id) return;
    announced.current = def.id;
    const text = G.achievements.list[def.id];
    announce(`${G.unlock.title}. ${fmt(G.unlock.body, { item: G.collection.items[def.collectible], title: text.title })}. ${text.how}`);
  }, [id, def, G]);

  if (!def) return null;
  const text = G.achievements.list[def.id];
  return (
    <aside
      aria-labelledby="garden-unlock-title"
      className="garden-pop fixed end-4 top-24 z-50 w-[min(22rem,calc(100vw-2rem))] rounded-3xl border-2 border-accent bg-card p-5 shadow-[var(--shadow-lift)]"
      data-testid="garden-unlock"
    >
      <div className="flex items-start gap-3">
        <span aria-hidden="true" className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent/20 text-2xl">
          ✦
        </span>
        <div>
          <p id="garden-unlock-title" className="text-sm font-semibold uppercase tracking-wide text-accent-ink">
            {G.unlock.title}
          </p>
          <p className="mt-1 text-lg font-semibold text-fg">{fmt(G.unlock.body, { item: G.collection.items[def.collectible], title: text.title })}</p>
          <p className="mt-1 text-sm text-muted">{fmt(G.unlock.because, { how: text.how })}</p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button onClick={() => takeCelebration()}>{G.unlock.close}</Button>
        <Link href="/garden" onClick={() => takeCelebration()} className="inline-flex min-h-target items-center px-2 font-semibold text-brand underline-offset-4 hover:underline">
          {G.dash.open}
        </Link>
      </div>
    </aside>
  );
}
