import { addDays, daysInMonth, diffDays, isDay, monthStart, weekStart, type Day } from "./days";

/**
 * RIFQ Garden rules, as pure functions (shared by the device store, the dashboard and tests).
 *
 * Only real activity counts: a verse read for a few seconds or heard to the end, a lesson
 * finished, a private reflection written, an act of kindness recorded with a note. Every event
 * has a stable id, so repeating an action can never count twice. Points or items are reminders
 * of personal activity; they are never presented as religious merit or reward.
 */

export const KINDS = ["quran", "listen", "lesson", "reflection", "kindness", "quiz", "hadith"] as const;
export type Kind = (typeof KINDS)[number];

export interface ActivityEvent {
  /** Idempotency key: the same action on the same day always produces the same id. */
  id: string;
  kind: Kind;
  /** Verse "2:255", lesson id, or note id. */
  ref: string;
  day: Day;
  t: number;
}

export type Category = "quran" | "learning" | "reflection" | "consistency" | "kindness";
export const CATEGORY_OF: Record<Kind, Category> = {
  quran: "quran",
  listen: "quran",
  lesson: "learning",
  reflection: "reflection",
  kindness: "kindness",
  quiz: "learning",
  hadith: "learning",
};

/** Builds the event for an action. Verse events are once per verse per day; others once per ref. */
export function makeEvent(kind: Kind, ref: string, day: Day, t: number): ActivityEvent {
  // Verses and hadith count once per item per day; a lesson, note or quiz session once ever.
  const id = kind === "quran" || kind === "listen" || kind === "hadith" ? `${kind}:${ref}:${day}` : `${kind}:${ref}`;
  return { id, kind, ref, day, t };
}

const REF_RULES: Record<Kind, RegExp> = {
  quran: /^\d{1,3}:\d{1,3}$/,
  listen: /^\d{1,3}:\d{1,3}$/,
  lesson: /^[a-z]+-\d{1,3}$/,
  reflection: /^[a-z0-9-]{6,40}$/,
  kindness: /^[a-z0-9-]{6,40}$/,
  /** A completed quiz session: "<mode>-<day or seed>", e.g. "daily-2026-12-13". */
  quiz: /^[a-z]{3,10}-[0-9-]{1,12}$/,
  /** An approved hadith record id. */
  hadith: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
};

export function isValidEvent(e: unknown): e is ActivityEvent {
  if (!e || typeof e !== "object") return false;
  const o = e as Record<string, unknown>;
  if (!KINDS.includes(o.kind as Kind) || typeof o.ref !== "string" || !REF_RULES[o.kind as Kind].test(o.ref)) return false;
  if (!isDay(o.day) || typeof o.t !== "number" || !Number.isFinite(o.t)) return false;
  return o.id === makeEvent(o.kind as Kind, o.ref, o.day, o.t).id;
}

/** Adds events, ignoring any whose id is already present. Returns the same array if nothing changed. */
export function addEvents(list: ActivityEvent[], incoming: ActivityEvent[]): ActivityEvent[] {
  const seen = new Set(list.map((e) => e.id));
  const fresh = incoming.filter((e) => isValidEvent(e) && !seen.has(e.id) && seen.add(e.id));
  return fresh.length ? [...list, ...fresh] : list;
}

// ---------- Streaks ----------

export interface Pause {
  from: Day;
  /** Inclusive end; null while the pause is still on. */
  to: Day | null;
}

export const isPaused = (day: Day, pauses: Pause[]) => pauses.some((p) => day >= p.from && (p.to === null || day <= p.to));

export function activeDays(events: ActivityEvent[]): Set<Day> {
  return new Set(events.map((e) => e.day));
}

export interface StreakSummary {
  current: number;
  longest: number;
  /** Active days in the last 7 and 30 days, including today. */
  last7: number;
  last30: number;
  totalDays: number;
  todayActive: boolean;
  /** True when the person was away (two or more missed days) and has come back today. */
  welcomeBack: boolean;
  pausedNow: boolean;
}

/**
 * Current streak counts back from today. Today not being done yet never breaks it (the day
 * is not over), and paused days are skipped: they neither add to nor break a streak.
 */
export function streaks(events: ActivityEvent[], today: Day, pauses: Pause[] = []): StreakSummary {
  const days = activeDays(events);
  const sorted = [...days].filter((d) => d <= today).sort();

  let current = 0;
  let cursor = today;
  if (!days.has(today)) cursor = addDays(today, -1);
  for (let guard = 0; sorted.length && guard < 5000; guard++) {
    if (days.has(cursor)) current += 1;
    else if (!isPaused(cursor, pauses)) break;
    if (sorted.length && cursor < sorted[0]) break;
    cursor = addDays(cursor, -1);
  }

  let longest = 0;
  let run = 0;
  let prev: Day | null = null;
  for (const d of sorted) {
    if (prev) {
      let gap = false;
      for (let x = addDays(prev, 1); x < d; x = addDays(x, 1)) {
        if (!isPaused(x, pauses)) {
          gap = true;
          break;
        }
      }
      run = gap ? 1 : run + 1;
    } else run = 1;
    longest = Math.max(longest, run);
    prev = d;
  }
  longest = Math.max(longest, current);

  const within = (n: number) => sorted.filter((d) => diffDays(today, d) < n).length;
  const before = sorted.filter((d) => d < today);
  const lastBefore = before[before.length - 1];
  return {
    current,
    longest,
    last7: within(7),
    last30: within(30),
    totalDays: sorted.length,
    todayActive: days.has(today),
    welcomeBack: days.has(today) && !!lastBefore && diffDays(today, lastBefore) >= 3,
    pausedNow: isPaused(today, pauses),
  };
}

// ---------- Goals ----------

export const GOAL_KINDS = ["quran", "listen", "lesson", "reflection", "kindness", "activeDays"] as const;
export type GoalKind = (typeof GOAL_KINDS)[number];
export type Period = "day" | "week" | "month";

export interface Goal {
  id: string;
  kind: GoalKind;
  target: number;
  period: Period;
  paused: boolean;
  created: number;
}

export const GOAL_LIMITS: Record<GoalKind, number> = { quran: 1000, listen: 1000, lesson: 50, reflection: 31, kindness: 31, activeDays: 31 };

export function isValidGoal(g: unknown): g is Goal {
  if (!g || typeof g !== "object") return false;
  const o = g as Record<string, unknown>;
  return (
    typeof o.id === "string" &&
    /^[a-z0-9-]{6,40}$/.test(o.id) &&
    GOAL_KINDS.includes(o.kind as GoalKind) &&
    Number.isInteger(o.target) &&
    (o.target as number) >= 1 &&
    (o.target as number) <= GOAL_LIMITS[o.kind as GoalKind] &&
    (o.period === "day" || o.period === "week" || o.period === "month") &&
    typeof o.paused === "boolean" &&
    typeof o.created === "number"
  );
}

export function periodRange(period: Period, today: Day): { from: Day; to: Day; key: string } {
  if (period === "day") return { from: today, to: today, key: `d${today}` };
  if (period === "week") {
    const from = weekStart(today);
    return { from, to: addDays(from, 6), key: `w${from}` };
  }
  const from = monthStart(today);
  return { from, to: addDays(from, daysInMonth(today) - 1), key: `m${from.slice(0, 7)}` };
}

export function goalCount(goal: Pick<Goal, "kind">, events: ActivityEvent[], from: Day, to: Day): number {
  const inRange = events.filter((e) => e.day >= from && e.day <= to);
  if (goal.kind === "activeDays") return activeDays(inRange).size;
  return inRange.filter((e) => e.kind === goal.kind).length;
}

export function goalProgress(goal: Goal, events: ActivityEvent[], today: Day) {
  const { from, to, key } = periodRange(goal.period, today);
  const count = goalCount(goal, events, from, to);
  return { count, target: goal.target, done: count >= goal.target, periodKey: key, from, to };
}

/** Every period (up to today) in which a goal was met. Used for the milestone history. */
export function goalCompletions(goal: Goal, events: ActivityEvent[], today: Day): string[] {
  const keys = new Map<string, { from: Day; to: Day }>();
  for (const e of events) {
    if (e.day > today) continue;
    const r = periodRange(goal.period, e.day);
    keys.set(r.key, r);
  }
  return [...keys.entries()].filter(([, r]) => goalCount(goal, events, r.from, r.to) >= goal.target).map(([k]) => k).sort();
}

// ---------- Achievements and collectibles ----------

export const COLLECTIBLES = ["noorStar", "crescentCharm", "barakahLantern", "growthBloom", "knowledgeGem", "goldenBookmark"] as const;
export type Collectible = (typeof COLLECTIBLES)[number];

export interface AchievementDef {
  id: string;
  category: Category;
  collectible: Collectible;
  /** How far along the person is, as count / goal. */
  measure: (ctx: AchievementContext) => number;
  goal: number;
}

export interface AchievementContext {
  events: ActivityEvent[];
  streak: StreakSummary;
  goalsMet: number;
  /** Verse counts per surah, to know when every verse of a surah has been read. */
  surahVerses: Record<number, number>;
}

const distinctVerses = (events: ActivityEvent[]) => new Set(events.filter((e) => e.kind === "quran" || e.kind === "listen").map((e) => e.ref));
const countKind = (events: ActivityEvent[], kind: Kind) => events.filter((e) => e.kind === kind).length;

function surahsCompleted(events: ActivityEvent[], verses: Record<number, number>): number {
  const per = new Map<number, Set<string>>();
  for (const ref of distinctVerses(events)) {
    const s = Number(ref.split(":")[0]);
    if (!per.has(s)) per.set(s, new Set());
    per.get(s)!.add(ref);
  }
  let n = 0;
  for (const [s, set] of per) if (verses[s] && set.size >= verses[s]) n += 1;
  return n;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: "first-step", category: "consistency", collectible: "noorStar", goal: 1, measure: (c) => c.streak.totalDays },
  { id: "verses-50", category: "quran", collectible: "growthBloom", goal: 50, measure: (c) => distinctVerses(c.events).size },
  { id: "surah-complete", category: "quran", collectible: "goldenBookmark", goal: 1, measure: (c) => surahsCompleted(c.events, c.surahVerses) },
  { id: "streak-7", category: "consistency", collectible: "crescentCharm", goal: 7, measure: (c) => c.streak.longest },
  { id: "days-30", category: "consistency", collectible: "noorStar", goal: 30, measure: (c) => c.streak.totalDays },
  { id: "lessons-3", category: "learning", collectible: "knowledgeGem", goal: 3, measure: (c) => countKind(c.events, "lesson") },
  { id: "lessons-10", category: "learning", collectible: "knowledgeGem", goal: 10, measure: (c) => countKind(c.events, "lesson") },
  { id: "reflections-5", category: "reflection", collectible: "barakahLantern", goal: 5, measure: (c) => countKind(c.events, "reflection") },
  { id: "kindness-3", category: "kindness", collectible: "growthBloom", goal: 3, measure: (c) => countKind(c.events, "kindness") },
  { id: "goal-met", category: "consistency", collectible: "growthBloom", goal: 1, measure: (c) => c.goalsMet },
];

export function achievementProgress(ctx: AchievementContext) {
  return ACHIEVEMENTS.map((a) => {
    const value = a.measure(ctx);
    return { def: a, value: Math.min(value, a.goal), earned: value >= a.goal };
  });
}

export interface Unlocked {
  id: string;
  t: number;
  day: Day;
}

/** Achievements newly earned that aren't in `unlocked` yet. Earned items are never taken away. */
export function newlyUnlocked(ctx: AchievementContext, unlocked: Unlocked[]): AchievementDef[] {
  const have = new Set(unlocked.map((u) => u.id));
  return achievementProgress(ctx)
    .filter((p) => p.earned && !have.has(p.def.id))
    .map((p) => p.def);
}

export function inventory(unlocked: Unlocked[]): Record<Collectible, number> {
  const inv = Object.fromEntries(COLLECTIBLES.map((c) => [c, 0])) as Record<Collectible, number>;
  for (const u of unlocked) {
    const def = ACHIEVEMENTS.find((a) => a.id === u.id);
    if (def) inv[def.collectible] += 1;
  }
  return inv;
}
