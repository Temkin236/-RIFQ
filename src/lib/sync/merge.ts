import type { ReadingState } from "@/lib/quran/reading-store";

export interface RemoteBookmark {
  surah: number;
  ayah: number;
  created_at: string;
}
export interface RemoteProgress {
  surah: number;
  last_ayah: number;
  updated_at: string;
}

/**
 * First sync on a device: bookmarks are unioned; reading position per surah keeps whichever
 * side was updated most recently. Nothing is ever dropped silently.
 */
export function mergeReading(local: ReadingState, bookmarks: RemoteBookmark[], progress: RemoteProgress[]): ReadingState {
  const bm = new Map(local.bookmarks.map((b) => [`${b.s}:${b.a}`, b]));
  for (const r of bookmarks) {
    const k = `${r.surah}:${r.ayah}`;
    if (!bm.has(k)) bm.set(k, { s: r.surah, a: r.ayah, t: Date.parse(r.created_at) || 0 });
  }
  const prog: ReadingState["progress"] = { ...local.progress };
  for (const r of progress) {
    const t = Date.parse(r.updated_at) || 0;
    const cur = prog[r.surah];
    if (!cur || t > cur.t) prog[r.surah] = { a: r.last_ayah, t };
  }
  let last = local.last;
  for (const [s, p] of Object.entries(prog)) {
    if (!last || p.t > last.t) last = { s: Number(s), a: p.a, t: p.t };
  }
  return {
    bookmarks: [...bm.values()].sort((a, b) => b.t - a.t),
    progress: prog,
    last,
  };
}

/** Rows to write so the account mirrors this device. */
export function toRemote(state: ReadingState, userId: string) {
  return {
    bookmarks: state.bookmarks.map((b) => ({ user_id: userId, surah: b.s, ayah: b.a, created_at: new Date(b.t).toISOString() })),
    progress: Object.entries(state.progress).map(([s, p]) => ({
      user_id: userId,
      surah: Number(s),
      last_ayah: p.a,
      updated_at: new Date(p.t).toISOString(),
    })),
  };
}

/** Remote bookmarks that were removed on this device. */
export function removedBookmarks(state: ReadingState, remote: { surah: number; ayah: number }[]) {
  const keep = new Set(state.bookmarks.map((b) => `${b.s}:${b.a}`));
  return remote.filter((r) => !keep.has(`${r.surah}:${r.ayah}`));
}
