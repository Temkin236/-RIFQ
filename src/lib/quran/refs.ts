import { isValidRef } from "./meta";

export interface VerseRef {
  surah: number;
  ayah: number;
}

const DIGITS: Record<string, string> = {
  "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4", "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9",
  "۰": "0", "۱": "1", "۲": "2", "۳": "3", "۴": "4", "۵": "5", "۶": "6", "۷": "7", "۸": "8", "۹": "9",
};

export function normalizeDigits(s: string): string {
  return s.replace(/[٠-٩۰-۹]/g, (d) => DIGITS[d] ?? d);
}

/** Parse "2:255" style references. Returns only references that exist in the Quran. */
export function parseRefs(text: string, limit = 5): VerseRef[] {
  const out: VerseRef[] = [];
  const seen = new Set<string>();
  const re = /(?<!\d)(\d{1,3})\s*[:：.]\s*(\d{1,3})(?!\d)/g;
  for (const m of normalizeDigits(text).matchAll(re)) {
    const surah = Number(m[1]);
    const ayah = Number(m[2]);
    const key = `${surah}:${ayah}`;
    if (isValidRef(surah, ayah) && !seen.has(key)) {
      seen.add(key);
      out.push({ surah, ayah });
      if (out.length >= limit) break;
    }
  }
  return out;
}

export function parseRef(text: string | null | undefined): VerseRef | null {
  if (!text) return null;
  return parseRefs(text, 1)[0] ?? null;
}

export const formatRef = (r: VerseRef) => `${r.surah}:${r.ayah}`;
