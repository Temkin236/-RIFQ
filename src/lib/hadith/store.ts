"use client";

import { createLocalStore } from "@/lib/local-store";
import { isCollection, type CollectionSlug } from "./types";

/**
 * Hadith bookmarks and reading history, on this device. Entries keep the reference
 * (collection + number) next to the id so a saved list stays readable and attributable.
 */
export interface HadithEntry {
  id: string;
  c: CollectionSlug;
  n: string;
  t: number;
}
export interface HadithLocal {
  bookmarks: HadithEntry[];
  history: HadithEntry[];
}

const EMPTY: HadithLocal = { bookmarks: [], history: [] };
const UUID = /^[0-9a-f-]{36}$/i;

const clean = (list: unknown, max: number): HadithEntry[] =>
  Array.isArray(list)
    ? list
        .filter(
          (e): e is HadithEntry =>
            !!e && UUID.test(e.id) && isCollection(e.c) && typeof e.n === "string" && /^[0-9]{1,5}[a-z]?$/.test(e.n) && Number.isFinite(e.t),
        )
        .slice(0, max)
    : [];

export function sanitizeHadithLocal(raw: unknown): HadithLocal {
  const o = (raw ?? {}) as Record<string, unknown>;
  return { bookmarks: clean(o.bookmarks, 1000), history: clean(o.history, 50) };
}

export const hadithStore = createLocalStore<HadithLocal>("rifq.hadith.v1", EMPTY, sanitizeHadithLocal);

export function toggleHadithBookmark(e: Omit<HadithEntry, "t">): boolean {
  let added = false;
  hadithStore.set((s) => {
    const has = s.bookmarks.some((b) => b.id === e.id);
    added = !has;
    return { ...s, bookmarks: has ? s.bookmarks.filter((b) => b.id !== e.id) : [{ ...e, t: Date.now() }, ...s.bookmarks] };
  });
  return added;
}

export function recordHadithRead(e: Omit<HadithEntry, "t">) {
  hadithStore.set((s) => ({ ...s, history: [{ ...e, t: Date.now() }, ...s.history.filter((h) => h.id !== e.id)].slice(0, 50) }));
}
