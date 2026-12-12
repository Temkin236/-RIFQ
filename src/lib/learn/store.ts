"use client";

import { createLocalStore } from "@/lib/local-store";

/** Learning progress on this device; completed lessons sync to the account when signed in. */
export interface LearnState {
  completed: Record<string, number>; // lessonId -> completed at (ms)
  practiced: Record<string, number>; // "surah:ayah" -> practised at (ms)
  quiz: Record<string, number>; // lessonId -> best score (0..1)
}
export const EMPTY_LEARN: LearnState = { completed: {}, practiced: {}, quiz: {} };

function record(raw: unknown, keyRe: RegExp, max: number, valid: (v: number) => boolean): Record<string, number> {
  const out: Record<string, number> = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>).slice(0, max))
    if (keyRe.test(k) && typeof v === "number" && Number.isFinite(v) && valid(v)) out[k] = v;
  return out;
}

export function sanitizeLearn(raw: unknown): LearnState {
  if (!raw || typeof raw !== "object") return EMPTY_LEARN;
  const o = raw as Record<string, unknown>;
  return {
    completed: record(o.completed, /^[a-z]+-\d{1,3}$/, 500, (v) => v > 0),
    practiced: record(o.practiced, /^\d{1,3}:\d{1,3}$/, 7000, (v) => v > 0),
    quiz: record(o.quiz, /^[a-z]+-\d{1,3}$/, 500, (v) => v >= 0 && v <= 1),
  };
}

export const learnStore = createLocalStore<LearnState>("rifq.learn.v1", EMPTY_LEARN, sanitizeLearn);
export const useLearn = learnStore.use;

export function completeLesson(id: string) {
  learnStore.set((s) => (s.completed[id] ? s : { ...s, completed: { ...s.completed, [id]: Date.now() } }));
}
export function uncompleteLesson(id: string) {
  learnStore.set((s) => {
    const completed = { ...s.completed };
    delete completed[id];
    return { ...s, completed };
  });
}
export function togglePracticed(key: string) {
  learnStore.set((s) => {
    const practiced = { ...s.practiced };
    if (practiced[key]) delete practiced[key];
    else practiced[key] = Date.now();
    return { ...s, practiced };
  });
}
export function recordQuiz(id: string, score: number) {
  learnStore.set((s) => ({ ...s, quiz: { ...s.quiz, [id]: Math.max(s.quiz[id] ?? 0, score) } }));
}

/** Union merge: a lesson completed on any device counts as completed. */
export function mergeLearn(local: LearnState, remote: { lesson_id: string; status: string; completed_at: string | null }[]): LearnState {
  const completed = { ...local.completed };
  for (const r of remote) {
    if (r.status !== "completed" || !/^[a-z]+-\d{1,3}$/.test(r.lesson_id)) continue;
    const t = r.completed_at ? Date.parse(r.completed_at) : Date.now();
    if (!completed[r.lesson_id]) completed[r.lesson_id] = Number.isFinite(t) ? t : Date.now();
  }
  return { ...local, completed };
}
