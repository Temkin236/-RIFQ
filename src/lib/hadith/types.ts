/** Shared shapes for the Sahih Hadith library (client and server). */

export const COLLECTIONS = ["bukhari", "muslim"] as const;
export type CollectionSlug = (typeof COLLECTIONS)[number];
export const COLLECTION_NAMES: Record<CollectionSlug, { en: string; ar: string }> = {
  bukhari: { en: "Sahih al-Bukhari", ar: "صحيح البخاري" },
  muslim: { en: "Sahih Muslim", ar: "صحيح مسلم" },
};
export const isCollection = (v: unknown): v is CollectionSlug => typeof v === "string" && (COLLECTIONS as readonly string[]).includes(v);

export type ReviewStatus = "pending" | "approved" | "rejected" | "withheld";

/** A reviewed reference. Holds no hadith text: text is fetched live from the source. */
export interface HadithRecord {
  id: string;
  collection: CollectionSlug;
  hadithNumber: string;
  bookNumber: string | null;
  numbering: string;
  grade: string | null;
  gradedBy: string | null;
  status: ReviewStatus;
  needsScholarReview: boolean;
  sourceUrl: string;
  reviewedAt: string | null;
  verses: { surah: number; from: number; to: number }[];
}

/** One language version of a hadith, exactly as the source gives it (markup stripped). */
export interface HadithVersion {
  lang: string;
  chapterTitle?: string;
  paragraphs: string[];
  grades: { grade: string; gradedBy?: string }[];
}

export interface HadithText {
  arabic: HadithVersion | null;
  english: HadithVersion | null;
  source: string;
}

/** "bukhari 1", "Muslim 2564a", "1" → a reference query. */
export function parseHadithRef(q: string): { collection?: CollectionSlug; number?: string } | null {
  const s = q
    .trim()
    .toLowerCase()
    .replace(/\bsahih\s+(al-)?/g, "")
    .replace(/[#:,]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const m = /^(bukhari|muslim)? ?([0-9]{1,5}[a-z]?)?$/.exec(s);
  if (!m || (!m[1] && !m[2])) return null;
  return { collection: m[1] as CollectionSlug | undefined, number: m[2] };
}

export const sunnahUrl = (c: CollectionSlug, n: string) => `https://sunnah.com/${c}:${encodeURIComponent(n)}`;
