"use client";

import { createLocalStore } from "@/lib/local-store";
import { CATEGORIES, isCategory, isMode, type Category, type Question, type QuizMode } from "./types";

/**
 * Private quiz history on this device. Scores are for the learner only: no ranking, no streak
 * penalty. Mistakes keep a copy of the question so they can be revisited with the explanation.
 */
export interface Attempt {
  mode: QuizMode;
  category: Category;
  total: number;
  correct: number;
  day: string;
  t: number;
}
export interface QuizLocal {
  attempts: Attempt[];
  mistakes: { q: Question; misses: number; t: number }[];
  byCategory: Partial<Record<Category, { attempted: number; correct: number }>>;
  daily: Record<string, number>; // day -> correct answers
}

const EMPTY: QuizLocal = { attempts: [], mistakes: [], byCategory: {}, daily: {} };
const n = (v: unknown, max: number) => typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= max;

export function sanitizeQuizLocal(raw: unknown): QuizLocal {
  const o = (raw ?? {}) as Record<string, unknown>;
  const attempts = Array.isArray(o.attempts)
    ? (o.attempts as Attempt[])
        .filter((a) => a && isMode(a.mode) && isCategory(a.category) && n(a.total, 50) && n(a.correct, a.total) && /^\d{4}-\d{2}-\d{2}$/.test(String(a.day)) && Number.isFinite(a.t))
        .slice(0, 200)
    : [];
  const mistakes = Array.isArray(o.mistakes)
    ? (o.mistakes as QuizLocal["mistakes"]).filter((m) => m && m.q && typeof m.q.id === "string" && isCategory(m.q.category) && n(m.misses, 1000)).slice(0, 100)
    : [];
  const byCategory: QuizLocal["byCategory"] = {};
  const bc = (o.byCategory ?? {}) as Record<string, { attempted?: unknown; correct?: unknown }>;
  for (const c of CATEGORIES) {
    const v = bc[c];
    if (v && n(v.attempted, 1e6) && n(v.correct, v.attempted as number)) byCategory[c] = { attempted: v.attempted as number, correct: v.correct as number };
  }
  const daily: Record<string, number> = {};
  for (const [k, v] of Object.entries((o.daily ?? {}) as Record<string, unknown>)) if (/^\d{4}-\d{2}-\d{2}$/.test(k) && n(v, 50)) daily[k] = v as number;
  return { attempts, mistakes, byCategory, daily };
}

export const quizStore = createLocalStore<QuizLocal>("rifq.quiz.v1", EMPTY, sanitizeQuizLocal);

export function recordAnswer(q: Question, correct: boolean) {
  quizStore.set((s) => {
    const c = s.byCategory[q.category] ?? { attempted: 0, correct: 0 };
    const others = s.mistakes.filter((m) => m.q.id !== q.id);
    const prev = s.mistakes.find((m) => m.q.id === q.id);
    // A correct answer on review clears the mistake; a wrong one keeps it at the top.
    const mistakes = correct ? others : [{ q, misses: (prev?.misses ?? 0) + 1, t: Date.now() }, ...others].slice(0, 100);
    return { ...s, mistakes, byCategory: { ...s.byCategory, [q.category]: { attempted: c.attempted + 1, correct: c.correct + (correct ? 1 : 0) } } };
  });
}

export function recordAttempt(a: Attempt) {
  quizStore.set((s) => ({
    ...s,
    attempts: [a, ...s.attempts].slice(0, 200),
    daily: a.mode === "daily" ? { ...s.daily, [a.day]: a.correct } : s.daily,
  }));
}

/** Personal bests per mode (highest share of correct answers). */
export function personalBest(s: QuizLocal, mode: QuizMode): Attempt | null {
  return s.attempts.filter((a) => a.mode === mode).sort((a, b) => b.correct / b.total - a.correct / a.total || b.total - a.total)[0] ?? null;
}

/**
 * Gentle suggestions from past answers. Suggests what to practise next; never labels the person.
 * Returns categories with the lowest accuracy among those tried at least 3 times.
 */
export function suggestTopics(s: QuizLocal): Category[] {
  return (Object.entries(s.byCategory) as [Category, { attempted: number; correct: number }][])
    .filter(([, v]) => v.attempted >= 3)
    .sort((a, b) => a[1].correct / a[1].attempted - b[1].correct / b[1].attempted)
    .slice(0, 2)
    .map(([c]) => c);
}

/** Accuracy over the most recent 5 attempts vs the 5 before them, for "improvement over time". */
export function trend(s: QuizLocal): { recent: number; before: number } | null {
  const pct = (xs: Attempt[]) => xs.reduce((t, a) => t + a.correct, 0) / Math.max(1, xs.reduce((t, a) => t + a.total, 0));
  if (s.attempts.length < 6) return null;
  return { recent: pct(s.attempts.slice(0, 5)), before: pct(s.attempts.slice(5, 10)) };
}
