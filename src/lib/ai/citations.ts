/**
 * Post-generation checks on a companion answer. Pure, so the server and the browser run the
 * same rules. The server sends the result as a "check" event; the browser shows it next to
 * the answer and hides any citation that names no source.
 */

export const CITE_RE = /\[([SH]\d{1,2})\]/g;

export interface AnswerCheck {
  /** Source ids the answer cites that exist. */
  cited: string[];
  /** Citations naming no source given to the model (never shown as links). */
  unknown: string[];
  /** Arabic runs (4+ words) that do not appear in any provided source text. */
  unsourcedArabic: number;
  /** The answer describes a hadith or a saying of the Prophet without citing a hadith source. */
  uncitedHadith: boolean;
  /** The answer makes claims but cites nothing at all. */
  noCitations: boolean;
}

const ARABIC_RUN = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]+(?:[\s،]+[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]+){3,}/g;

/** Strips harakat, tatweel and Quranic annotation marks so wording compares by letters. */
export function arabicSkeleton(s: string): string {
  return s
    .normalize("NFC")
    .replace(/[ؐ-ًؚ-ٰٟۖ-ۭـ]/g, "")
    .replace(/[آأإٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[^ء-ي\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const HADITH_CLAIM: RegExp[] = [
  /\b(in a|a|the|one) (sahih |authentic )?hadith\b/i,
  /\b(the prophet|prophet muhammad|messenger of allah)\b[^.]{0,30}\b(said|says|stated|taught)\b/i,
  /\b(narrated by|reported by|related by)\b/i,
  /(قال رسول الله|قال النبي|في الحديث|رواه)/,
  /(ሐዲስ|ሀዲስ|ሃዲስ)/,
];

export function checkAnswer(text: string, sourceIds: string[], sourceArabic: string[]): AnswerCheck {
  const ids = new Set(sourceIds);
  const all = [...new Set([...text.matchAll(CITE_RE)].map((m) => m[1]))];
  const cited = all.filter((id) => ids.has(id));
  const unknown = all.filter((id) => !ids.has(id));

  const corpus = sourceArabic.map(arabicSkeleton).join(" | ");
  let unsourcedArabic = 0;
  for (const m of text.matchAll(ARABIC_RUN)) {
    const sk = arabicSkeleton(m[0]);
    if (sk.split(" ").length >= 4 && !corpus.includes(sk)) unsourcedArabic++;
  }

  // A hadith claim counts as cited only when a sentence containing it cites an [H#] source.
  const sentences = text.split(/(?<=[.!?።؟])\s+|\n+/);
  const uncitedHadith = sentences.some((s) => HADITH_CLAIM.some((r) => r.test(s)) && !/\[H\d{1,2}\]/.test(s) && !/\b(no|not|cannot|can't|unable)\b/i.test(s));

  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return { cited, unknown, unsourcedArabic, uncitedHadith, noCitations: words > 40 && cited.length === 0 };
}

/** True when the check found something the reader should be warned about. */
export const needsWarning = (c: AnswerCheck) => c.unknown.length > 0 || c.unsourcedArabic > 0 || c.uncitedHadith || c.noCitations;
