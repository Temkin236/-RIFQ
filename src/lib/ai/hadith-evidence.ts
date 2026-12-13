import "server-only";
import { listRecords, readDbConfig, type DbConfig, type StoredRecord } from "@/lib/hadith/db";
import { getHadithText } from "@/lib/hadith/source";
import { COLLECTION_NAMES, type CollectionSlug } from "@/lib/hadith/types";
import { getQfClient, type QuranFoundationClient } from "@/lib/integrations/quran-foundation/client";
import type { Source } from "./retrieve";

/**
 * A hadith the companion may cite as [H1], [H2]. Only references approved in the review
 * workflow are used, and the text is the source's own wording, fetched live and checked
 * against the reviewed collection and number.
 */
export interface HadithSource {
  id: string; // "H1"
  recordId: string;
  collection: CollectionSlug;
  collectionName: string;
  hadithNumber: string;
  grade: string;
  gradedBy: string;
  sourceUrl: string;
  en: string;
  ar: string;
  /** Why it was included: the question named it, or it is linked to a cited verse. */
  via: "reference" | "verse";
}

export type HadithEvidence =
  | { status: "ok"; hadith: HadithSource[] }
  /** The library or the text source is not configured on this server. */
  | { status: "unconfigured"; hadith: [] }
  | { status: "unavailable"; hadith: [] };

const MAX_HADITH = 3;
const MAX_CHARS = 1600;

/** "Bukhari 1", "Sahih Muslim 2564a" inside free text. */
export function hadithRefsIn(text: string): { collection: CollectionSlug; number: string }[] {
  const out: { collection: CollectionSlug; number: string }[] = [];
  const re = /\b(?:sahih\s+(?:al-)?)?(bukhari|muslim)\s*(?:no\.?|number|#|:)?\s*(\d{1,5}[a-z]?)\b/gi;
  for (const m of text.matchAll(re)) {
    const ref = { collection: m[1].toLowerCase() as CollectionSlug, number: m[2].toLowerCase() };
    if (!out.some((r) => r.collection === ref.collection && r.number === ref.number)) out.push(ref);
    if (out.length >= MAX_HADITH) break;
  }
  return out;
}

const clip = (paragraphs: string[]) => {
  const s = paragraphs.join(" ").replace(/\s+/g, " ").trim();
  return s.length > MAX_CHARS ? `${s.slice(0, MAX_CHARS)}…` : s;
};

export async function gatherHadithEvidence(
  question: string,
  verses: Source[],
  deps: { db?: DbConfig | null; client?: QuranFoundationClient | null } = {},
): Promise<HadithEvidence> {
  const db = deps.db === undefined ? readDbConfig() : deps.db;
  const client = deps.client === undefined ? getQfClient() : deps.client;
  if (!db || !client) return { status: "unconfigured", hadith: [] };

  const picked: { record: StoredRecord; via: HadithSource["via"] }[] = [];
  const has = (r: StoredRecord) => picked.some((p) => p.record.id === r.id);
  try {
    for (const ref of hadithRefsIn(question)) {
      const { records } = await listRecords(db, { collection: ref.collection, number: ref.number, status: "approved", page: 0, pageSize: 1 });
      for (const r of records) if (!has(r) && picked.length < MAX_HADITH) picked.push({ record: r, via: "reference" });
    }
    // Hadith linked (by the source's own verse index, then reviewed) to the strongest verses.
    for (const v of verses.slice(0, 3)) {
      if (picked.length >= MAX_HADITH) break;
      const { records } = await listRecords(db, { verse: { surah: v.surah, ayah: v.ayah }, status: "approved", page: 0, pageSize: 2 });
      for (const r of records) if (!has(r) && picked.length < MAX_HADITH) picked.push({ record: r, via: "verse" });
    }
  } catch {
    return { status: "unavailable", hadith: [] };
  }

  const hadith: HadithSource[] = [];
  for (const { record, via } of picked) {
    // An approved record always has a grade and grader (enforced by the database).
    if (record.status !== "approved" || !record.grade || !record.gradedBy) continue;
    try {
      const text = await getHadithText(client, record);
      const en = text.english ? clip(text.english.paragraphs) : "";
      const ar = text.arabic ? clip(text.arabic.paragraphs) : "";
      if (!en && !ar) continue;
      hadith.push({
        id: `H${hadith.length + 1}`,
        recordId: record.id,
        collection: record.collection,
        collectionName: COLLECTION_NAMES[record.collection].en,
        hadithNumber: record.hadithNumber,
        grade: record.grade,
        gradedBy: record.gradedBy,
        sourceUrl: record.sourceUrl,
        en,
        ar,
        via,
      });
    } catch {
      // A SourceMismatch means the source no longer matches the review, and any other error
      // means the text could not be checked: either way the hadith is not cited.
      continue;
    }
  }
  return { status: "ok", hadith };
}
