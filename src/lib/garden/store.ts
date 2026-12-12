"use client";

import { createLocalStore } from "@/lib/local-store";
import { SURAHS } from "@/lib/quran/meta";
import { dayOf, isDay, type Day } from "./days";
import {
  addEvents,
  goalCompletions,
  isValidEvent,
  isValidGoal,
  makeEvent,
  newlyUnlocked,
  streaks,
  type ActivityEvent,
  type AchievementContext,
  type Goal,
  type Kind,
  type Pause,
  type Unlocked,
} from "./engine";

/**
 * RIFQ Garden, stored on this device. Notes (reflections, kindness) never leave the device;
 * events, goals, pauses and earned items sync to the account when signed in.
 */
export interface GardenNote {
  id: string;
  kind: "reflection" | "kindness";
  text: string;
  day: Day;
  t: number;
}

export interface GardenState {
  events: ActivityEvent[];
  goals: Goal[];
  unlocked: Unlocked[];
  pauses: Pause[];
  notes: GardenNote[];
  /** Ids of events already accepted by the account (so they aren't sent again). */
  synced: string[];
  settings: { showOnDashboard: boolean; celebrate: boolean; enabled: boolean };
  /** Achievements unlocked but not yet shown to the person. */
  pendingCelebrations: string[];
}

export const EMPTY_GARDEN: GardenState = {
  events: [],
  goals: [],
  unlocked: [],
  pauses: [],
  notes: [],
  synced: [],
  settings: { showOnDashboard: true, celebrate: true, enabled: true },
  pendingCelebrations: [],
};

const MAX_EVENTS = 20_000;

export function sanitizeGarden(raw: unknown): GardenState {
  if (!raw || typeof raw !== "object") return EMPTY_GARDEN;
  const o = raw as Record<string, unknown>;
  const arr = (v: unknown) => (Array.isArray(v) ? v : []);
  const events = arr(o.events).filter(isValidEvent).slice(-MAX_EVENTS);
  const goals = arr(o.goals).filter(isValidGoal).slice(0, 30);
  const unlocked = arr(o.unlocked).filter(
    (u): u is Unlocked => !!u && typeof u.id === "string" && typeof u.t === "number" && isDay(u.day),
  );
  const pauses = arr(o.pauses)
    .filter((p): p is Pause => !!p && isDay(p.from) && (p.to === null || (isDay(p.to) && p.to >= p.from)))
    .slice(-100);
  const notes = arr(o.notes)
    .filter(
      (n): n is GardenNote =>
        !!n &&
        typeof n.id === "string" &&
        (n.kind === "reflection" || n.kind === "kindness") &&
        typeof n.text === "string" &&
        n.text.length <= 2000 &&
        isDay(n.day) &&
        typeof n.t === "number",
    )
    .slice(-2000);
  const s = (o.settings ?? {}) as Record<string, unknown>;
  const bool = (v: unknown, d: boolean) => (typeof v === "boolean" ? v : d);
  return {
    events,
    goals,
    unlocked,
    pauses,
    notes,
    synced: arr(o.synced).filter((x): x is string => typeof x === "string").slice(-MAX_EVENTS),
    settings: {
      showOnDashboard: bool(s.showOnDashboard, true),
      celebrate: bool(s.celebrate, true),
      enabled: bool(s.enabled, true),
    },
    pendingCelebrations: arr(o.pendingCelebrations).filter((x): x is string => typeof x === "string").slice(0, 20),
  };
}

export const gardenStore = createLocalStore<GardenState>("rifq.garden.v1", EMPTY_GARDEN, sanitizeGarden);
export const useGarden = gardenStore.use;

export const SURAH_VERSES: Record<number, number> = Object.fromEntries(SURAHS.map((s) => [s.id, s.verses]));

export const today = (): Day => dayOf(Date.now());

export function contextFor(state: GardenState, day: Day = today()): AchievementContext {
  const goalsMet = state.goals.reduce((n, g) => n + goalCompletions(g, state.events, day).length, 0);
  return { events: state.events, streak: streaks(state.events, day, state.pauses), goalsMet, surahVerses: SURAH_VERSES };
}

/** Adds any achievements the current state has earned; queues them for a celebration. */
function withUnlocks(state: GardenState, now = Date.now()): GardenState {
  const fresh = newlyUnlocked(contextFor(state, dayOf(now)), state.unlocked);
  if (!fresh.length) return state;
  const day = dayOf(now);
  return {
    ...state,
    unlocked: [...state.unlocked, ...fresh.map((d) => ({ id: d.id, t: now, day }))],
    pendingCelebrations: state.settings.celebrate ? [...state.pendingCelebrations, ...fresh.map((d) => d.id)] : state.pendingCelebrations,
  };
}

/** Re-checks achievements, e.g. after history arrives from the account or a period ends. */
export function checkUnlocks() {
  gardenStore.set((s) => withUnlocks(s));
}

/** Records a qualifying activity. Repeats (same verse on the same day, same lesson) are ignored. */
export function recordActivity(kind: Kind, ref: string, now = Date.now()) {
  gardenStore.set((s) => {
    if (!s.settings.enabled) return s;
    const events = addEvents(s.events, [makeEvent(kind, ref, dayOf(now), now)]);
    if (events === s.events) return s;
    return withUnlocks({ ...s, events });
  });
}

const newId = () => (crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`).toLowerCase();

export const NOTE_MIN = 20;

/** Saves a private note; it counts as an activity only if it has some substance. */
export function addNote(kind: GardenNote["kind"], text: string, now = Date.now()): boolean {
  const clean = text.trim().slice(0, 2000);
  if (clean.length < NOTE_MIN) return false;
  const id = newId();
  const day = dayOf(now);
  gardenStore.set((s) => {
    const events = s.settings.enabled ? addEvents(s.events, [makeEvent(kind, id, day, now)]) : s.events;
    return withUnlocks({ ...s, notes: [...s.notes, { id, kind, text: clean, day, t: now }], events });
  });
  return true;
}

export function deleteNote(id: string) {
  gardenStore.set((s) => ({ ...s, notes: s.notes.filter((n) => n.id !== id) }));
}

/** Correct a record: remove one activity (earned items stay, as stated on the page). */
export function removeEvent(id: string) {
  gardenStore.set((s) => ({ ...s, events: s.events.filter((e) => e.id !== id) }));
}

export function saveGoal(goal: Omit<Goal, "id" | "created"> & { id?: string }) {
  gardenStore.set((s) => {
    const existing = goal.id ? s.goals.find((g) => g.id === goal.id) : undefined;
    const next: Goal = { ...goal, id: existing?.id ?? newId(), created: existing?.created ?? Date.now() };
    if (!isValidGoal(next)) return s;
    const goals = existing ? s.goals.map((g) => (g.id === next.id ? next : g)) : [...s.goals, next].slice(0, 30);
    return withUnlocks({ ...s, goals });
  });
}

export function deleteGoal(id: string) {
  gardenStore.set((s) => ({ ...s, goals: s.goals.filter((g) => g.id !== id) }));
}

/** Pause or resume the streak. Paused days neither add to nor break it. */
export function setStreakPaused(paused: boolean, day: Day = today()) {
  gardenStore.set((s) => {
    const open = s.pauses.find((p) => p.to === null);
    if (paused && !open) return { ...s, pauses: [...s.pauses, { from: day, to: null }] };
    if (!paused && open) {
      // A pause started today and ended today leaves no trace.
      const pauses = open.from === day ? s.pauses.filter((p) => p !== open) : s.pauses.map((p) => (p === open ? { ...p, to: day } : p));
      return { ...s, pauses };
    }
    return s;
  });
}

export function setGardenSetting(key: keyof GardenState["settings"], value: boolean) {
  gardenStore.set((s) => ({ ...s, settings: { ...s.settings, [key]: value } }));
}

export function takeCelebration(): string | null {
  const first = gardenStore.get().pendingCelebrations[0] ?? null;
  if (first) gardenStore.set((s) => ({ ...s, pendingCelebrations: s.pendingCelebrations.slice(1) }));
  return first;
}

export function clearGarden() {
  gardenStore.clear();
}
