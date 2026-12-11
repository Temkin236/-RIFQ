import "server-only";
import { getSurahMeta } from "@/lib/quran/meta";
import { loadSurah } from "@/lib/quran/load";
import { parseRefs, type VerseRef } from "@/lib/quran/refs";
import { searchVerses } from "@/lib/quran/search";

export interface Source {
  id: string; // "S1"
  surah: number;
  ayah: number;
  surahName: string;
  surahNameAr: string;
  ar: string;
  en: string;
  am: string;
  /** Why it was included: the user named it, or search found it. */
  via: "focus" | "reference" | "search";
}

const MAX_SOURCES = 8;

/**
 * Builds the grounding set for one question: the verse in focus, any verses the user
 * referenced explicitly ("2:255"), then lexical search hits. All text comes from the
 * verified dataset, so what the model sees is exactly what the app displays.
 */
export async function retrieveSources(question: string, context: string, focus: VerseRef | null): Promise<Source[]> {
  const picks: { ref: VerseRef; via: Source["via"] }[] = [];
  const seen = new Set<string>();
  const add = (ref: VerseRef, via: Source["via"]) => {
    const k = `${ref.surah}:${ref.ayah}`;
    if (seen.has(k) || picks.length >= MAX_SOURCES) return;
    seen.add(k);
    picks.push({ ref, via });
  };

  if (focus) {
    add(focus, "focus");
    // Neighbouring verses give the model context for the focused verse.
    const meta = getSurahMeta(focus.surah)!;
    if (focus.ayah > 1) add({ surah: focus.surah, ayah: focus.ayah - 1 }, "focus");
    if (focus.ayah < meta.verses) add({ surah: focus.surah, ayah: focus.ayah + 1 }, "focus");
  }
  for (const r of parseRefs(question)) add(r, "reference");
  // Keep only strong matches (relative to the best one); with a verse in focus, search is a supplement.
  const hits = searchVerses(`${question} ${context}`.slice(0, 1000), 10);
  const top = hits[0]?.score ?? 0;
  const strong = hits.filter((h) => h.score >= top * 0.5).slice(0, focus ? 3 : 8);
  for (const h of strong) add({ surah: h.surah, ayah: h.ayah }, "search");

  const sources: Source[] = [];
  for (const [i, p] of picks.entries()) {
    const surah = await loadSurah(p.ref.surah);
    const a = surah?.ayahs[p.ref.ayah - 1];
    if (!surah || !a) continue;
    sources.push({
      id: `S${i + 1}`,
      surah: surah.id,
      ayah: a.n,
      surahName: surah.nameTr,
      surahNameAr: surah.nameAr,
      ar: a.ar,
      en: a.en,
      am: a.am,
      via: p.via,
    });
  }
  return sources;
}
