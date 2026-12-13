"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { announce } from "@/components/a11y/announcer";
import { Button } from "@/components/ui/button";
import { dailyTreat, noorSummary, type Treat } from "@/lib/garden/noor";
import { today, useGarden } from "@/lib/garden/store";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import { TreatIcon } from "./art";

const KEY = "rifq.noor.revealed.v1";
type Seen = { day: string; milestones: number[] };

function readSeen(): Seen {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return { day: typeof o.day === "string" ? o.day : "", milestones: Array.isArray(o.milestones) ? o.milestones.filter((n: unknown) => typeof n === "number") : [] };
  } catch {
    return { day: "", milestones: [] };
  }
}

/**
 * Reveals today's treat once, the moment the first real learning activity of the day is
 * recorded (and a milestone treat when a streak first reaches one). Not a dialog: it never
 * steals focus, never closes on a timer, and is announced politely.
 */
export function NoorReward() {
  const { t } = useI18n();
  const R = t.ramadan;
  const g = useGarden();
  const [show, setShow] = useState<{ treat: Treat; milestone: boolean } | null>(null);
  const announced = useRef("");

  useEffect(() => {
    if (!g.settings.enabled || !g.settings.celebrate) return;
    const day = today();
    const s = noorSummary(g.events, day, g.pauses);
    if (!s.todayActive) return;
    // Someone with history from before this feature gets no flood of past milestones.
    const upgrading = !localStorage.getItem(KEY) && s.best > 1;
    const seen = readSeen();
    const fresh = s.milestones.filter((m) => m.unlocked && !seen.milestones.includes(m.n)).at(-1);
    if (seen.day === day && !fresh) return;
    localStorage.setItem(KEY, JSON.stringify({ day, milestones: s.milestones.filter((m) => m.unlocked).map((m) => m.n) }));
    if (upgrading) return;
    const next = fresh ? { treat: fresh.treat, milestone: true } : { treat: dailyTreat(day), milestone: false };
    queueMicrotask(() => setShow(next));
  }, [g.events, g.pauses, g.settings.enabled, g.settings.celebrate]);

  const name = show ? R.treats[show.treat] : "";
  const message = show ? (show.milestone ? fmt(R.rewardMilestone, { name }) : fmt(R.rewardBody, { name })) : "";
  useEffect(() => {
    if (show && announced.current !== message) {
      announced.current = message;
      announce(`${R.rewardTitle}. ${message}`);
    }
  }, [show, message, R.rewardTitle]);

  if (!show) return null;
  return (
    <aside
      aria-labelledby="noor-reward-title"
      data-testid="noor-reward"
      data-treat={show.treat}
      className="fixed bottom-24 end-4 z-50 w-[min(22rem,calc(100vw-2rem))] rounded-3xl border-2 border-accent bg-card p-5 shadow-[var(--shadow-lift)] sm:bottom-6"
    >
      <div className="flex items-center gap-4">
        <TreatIcon treat={show.treat} size={64} className="treat-pop shrink-0" />
        <div>
          <p id="noor-reward-title" className="text-sm font-semibold uppercase tracking-wide text-accent-ink">
            {R.rewardTitle}
          </p>
          <p className="mt-1 text-lg font-semibold text-fg">{message}</p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button onClick={() => setShow(null)}>{R.rewardClose}</Button>
        <Link href="/noor" onClick={() => setShow(null)} className="inline-flex min-h-target items-center px-2 font-semibold text-brand underline-offset-4 hover:underline">
          {R.openNoor}
        </Link>
      </div>
    </aside>
  );
}
