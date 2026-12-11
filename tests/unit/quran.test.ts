import { describe, expect, it } from "vitest";
import manifest from "@/data/quran/manifest.json";
import { JUZ, SURAHS, TOTAL_AYAHS, isValidRef } from "@/lib/quran/meta";
import { loadSurah } from "@/lib/quran/load";
import { parseRef, parseRefs } from "@/lib/quran/refs";
import { searchVerses } from "@/lib/quran/search";
import { ayahAudioUrl } from "@/lib/quran/audio";

describe("Quran dataset", () => {
  it("has 114 surahs and 6,236 verses with contiguous global numbers", async () => {
    expect(SURAHS).toHaveLength(114);
    expect(SURAHS.reduce((n, s) => n + s.verses, 0)).toBe(TOTAL_AYAHS);
    let g = 0;
    for (const meta of SURAHS) {
      const s = await loadSurah(meta.id);
      expect(s?.ayahs).toHaveLength(meta.verses);
      for (const a of s!.ayahs) {
        expect(a.g).toBe(++g);
        expect(a.ar.length).toBeGreaterThan(0);
        expect(a.en.length).toBeGreaterThan(0);
        expect(a.am.length).toBeGreaterThan(0);
      }
    }
  });

  it("was verified against an independent text at build time", () => {
    expect(manifest.verification.verses).toBe(6236);
    expect(manifest.verification.arabicSkeletonMinSimilarity).toBeGreaterThanOrEqual(0.8);
    expect(manifest.sources.every((s) => /^[a-f0-9]{64}$/.test(s.sha256))).toBe(true);
  });

  it("matches well-known reference points", async () => {
    const fatiha = await loadSurah(1);
    expect(fatiha?.nameTr).toBe("Al-Fatihah");
    expect(fatiha?.ayahs[0].en).toMatch(/In the name of Allah/);
    const baqarah = await loadSurah(2);
    expect(baqarah?.verses).toBe(286);
    expect(baqarah?.ayahs[254].en).toMatch(/no deity except Him, the Ever-Living/);
    expect(JUZ).toHaveLength(30);
    expect(JUZ[29].start).toEqual({ chapter: 78, verse: 1 });
  });

  it("builds per-ayah audio URLs from global numbers", () => {
    expect(ayahAudioUrl("ar.alafasy", 262)).toBe("https://cdn.islamic.network/quran/audio/128/ar.alafasy/262.mp3");
  });
});

describe("verse references", () => {
  it("parses only references that exist", () => {
    expect(parseRefs("Compare 2:255 with 112:1 and 2:999")).toEqual([
      { surah: 2, ayah: 255 },
      { surah: 112, ayah: 1 },
    ]);
    expect(parseRef("٢:٢٥٥")).toEqual({ surah: 2, ayah: 255 });
    expect(parseRef("115:1")).toBeNull();
    expect(isValidRef(1, 8)).toBe(false);
  });
});

describe("verse search", () => {
  it("finds verses about patience in English", () => {
    const hits = searchVerses("What does the Quran say about patience?", 10);
    expect(hits.length).toBeGreaterThan(0);
    // 2:153 "seek help through patience and prayer" is a classic answer.
    expect(hits.some((h) => h.surah === 2 && (h.ayah === 153 || h.ayah === 45))).toBe(true);
  });

  it("finds verses from Amharic and Arabic queries", () => {
    expect(searchVerses("ትዕግሥት", 5).length).toBeGreaterThan(0);
    expect(searchVerses("الصبر", 5).length).toBeGreaterThan(0);
  });

  it("returns nothing for stop-words only", () => {
    expect(searchVerses("what is the", 5)).toEqual([]);
  });
});
