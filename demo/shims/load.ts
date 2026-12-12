import type { Surah } from "@/lib/quran/types";

// Each surah is its own chunk, fetched by relative path when first opened.
const files = import.meta.glob<{ default: Surah }>("../../src/data/quran/surahs/*.json");
const cache = new Map<number, Surah>();

export async function loadSurah(id: number): Promise<Surah | null> {
  if (!Number.isInteger(id) || id < 1 || id > 114) return null;
  const hit = cache.get(id);
  if (hit) return hit;
  const load = files[`../../src/data/quran/surahs/${id}.json`];
  if (!load) return null;
  const data = (await load()).default;
  cache.set(id, data);
  return data;
}
export const peekSurah = (id: number) => cache.get(id) ?? null;
