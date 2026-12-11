import juzData from "@/data/quran/juz.json";
import surahData from "@/data/quran/surahs.json";
import type { JuzRange, SurahMeta } from "./types";

export const SURAHS = surahData as SurahMeta[];
export const JUZ = juzData as JuzRange[];
export const TOTAL_AYAHS = 6236;

export function getSurahMeta(id: number): SurahMeta | undefined {
  return SURAHS[id - 1];
}

export function isValidRef(surah: number, ayah: number): boolean {
  const s = getSurahMeta(surah);
  return !!s && Number.isInteger(ayah) && ayah >= 1 && ayah <= s.verses;
}

/** Display name of a surah in the given UI language. */
export function surahName(s: SurahMeta, lang: "en" | "am" | "ar"): string {
  return lang === "ar" ? s.nameAr : s.nameTr;
}
