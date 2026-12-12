import "server-only";
import type { Surah } from "./types";

/** Loads one surah's verified data. Server-only: the full text never ships in a client bundle. */
export async function loadSurah(id: number): Promise<Surah | null> {
  if (!Number.isInteger(id) || id < 1 || id > 114) return null;
  const mod = (await import(`@/data/quran/surahs/${id}.json`)) as { default: Surah };
  return mod.default;
}
