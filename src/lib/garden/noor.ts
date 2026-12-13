import { addDays, type Day } from "./days";
import { activeDays, streaks, type ActivityEvent, type Pause } from "./engine";

/**
 * RIFQ Noor Streak keepsakes: decorative dates and sweets. They are derived from the activity
 * record alone (never stored separately), so they can't be duplicated, faked or lost when the
 * device syncs: one treat per learning day, plus a special one the first time a streak reaches
 * each milestone. They are learning keepsakes, never religious reward.
 */
export const TREATS = ["goldenDate", "medjoolDate", "crescentCandy", "lanternSweet", "ramadanTreat", "noorStar"] as const;
export type Treat = (typeof TREATS)[number];

export const MILESTONES: { n: number; treat: Treat }[] = [
  { n: 1, treat: "goldenDate" },
  { n: 3, treat: "medjoolDate" },
  { n: 7, treat: "crescentCandy" },
  { n: 14, treat: "ramadanTreat" },
  { n: 30, treat: "lanternSweet" },
];

/** The everyday treat for a learning day: mostly golden dates, with a Noor Star now and then. */
export function dailyTreat(day: Day): Treat {
  let h = 0;
  for (const c of day) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % 4 === 0 ? "noorStar" : "goldenDate";
}

export interface NoorSummary {
  current: number;
  best: number;
  todayActive: boolean;
  counts: Record<Treat, number>;
  total: number;
  milestones: { n: number; treat: Treat; unlocked: boolean }[];
  next: { n: number; treat: Treat; progress: number } | null;
}

export function noorSummary(events: ActivityEvent[], today: Day, pauses: Pause[] = []): NoorSummary {
  const s = streaks(events, today, pauses);
  const days = [...activeDays(events)].filter((d) => d <= today);
  const counts = Object.fromEntries(TREATS.map((t) => [t, 0])) as Record<Treat, number>;
  for (const d of days) counts[dailyTreat(d)] += 1;
  const milestones = MILESTONES.map((m) => ({ ...m, unlocked: s.longest >= m.n }));
  for (const m of milestones) if (m.unlocked) counts[m.treat] += 1;
  const nextM = milestones.find((m) => !m.unlocked);
  return {
    current: s.current,
    best: s.longest,
    todayActive: s.todayActive,
    counts,
    total: Object.values(counts).reduce((a, b) => a + b, 0),
    milestones,
    next: nextM ? { n: nextM.n, treat: nextM.treat, progress: Math.min(s.current, nextM.n) } : null,
  };
}

/** The 7 days of the week containing `today` (Monday first) or a whole month, with activity. */
export function calendarDays(events: ActivityEvent[], from: Day, count: number, today: Day) {
  const days = activeDays(events);
  return Array.from({ length: count }, (_, i) => {
    const day = addDays(from, i);
    return { day, active: days.has(day), future: day > today, today: day === today };
  });
}
