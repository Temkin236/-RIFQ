import "server-only";
import type { Surah } from "./types";

/** Loads one surah's verified data. Server-only: the full text never ships in a client bundle. */
export async function loadSurah(id: number): Promise<Surah | null> {
  if (!Number.isInteger(id) || id < 1 || id > 114) return null;
  const mod = (await import(`@/data/quran/surahs/${id}.json`)) as { default: Surah };
  return mod.default;
}

export type VerseLite = { s: number; n: number; g: number; ar: string; en: string; am: string; tr: string };

/** Loads specific verses (deduplicated) from the verified dataset, keyed "s:n". */
export async function loadVerses(refs: [number, number][]): Promise<Record<string, VerseLite>> {
  const out: Record<string, VerseLite> = {};
  const bySurah = new Map<number, Set<number>>();
  for (const [s, n] of refs) {
    if (!bySurah.has(s)) bySurah.set(s, new Set());
    bySurah.get(s)!.add(n);
  }
  for (const [s, ns] of bySurah) {
    const surah = await loadSurah(s);
    if (!surah) continue;
    for (const a of surah.ayahs) if (ns.has(a.n)) out[`${s}:${a.n}`] = { s, n: a.n, g: a.g, ar: a.ar, en: a.en, am: a.am, tr: a.tr };
  }
  return out;
}
