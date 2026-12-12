export interface SurahMeta {
  id: number;
  nameAr: string;
  nameTr: string;
  nameEn: string;
  type: "meccan" | "medinan";
  verses: number;
  firstGlobal: number;
}

export interface Ayah {
  /** Verse number within the surah. */
  n: number;
  /** Global ayah number 1–6236 (used by per-ayah audio). */
  g: number;
  /** Arabic Uthmani text, exactly as published by the source. */
  ar: string;
  /** English translation (Saheeh International). */
  en: string;
  /** Amharic translation (Sadiq & Sani Habib). */
  am: string;
  /** Latin transliteration. */
  tr: string;
}

export interface Surah extends SurahMeta {
  ayahs: Ayah[];
}

export interface JuzRange {
  juz: number;
  start: { chapter: number; verse: number };
  end: { chapter: number; verse: number };
}
