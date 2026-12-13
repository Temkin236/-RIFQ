import "server-only";
import type { QuranFoundationClient } from "@/lib/integrations/quran-foundation/client";
import { htmlToParagraphs } from "@/lib/integrations/http";
import type { StoredRecord } from "./db";
import type { HadithText, HadithVersion } from "./types";

type Raw = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");

export class SourceMismatch extends Error {}

function version(v: Raw): HadithVersion | null {
  const paragraphs = htmlToParagraphs(str(v.body));
  if (!paragraphs.length) return null;
  const grades = (Array.isArray(v.grades) ? (v.grades as Raw[]) : [])
    .map((g) => ({ grade: str(g.grade), gradedBy: str(g.graded_by ?? g.gradedBy) || undefined }))
    .filter((g) => g.grade);
  return { lang: str(v.lang), chapterTitle: str(v.chapterTitle ?? v.chapter_title) || undefined, paragraphs, grades };
}

/**
 * Parses GET /content/api/v4/hadith_references/by_urn/{urn} and checks the response is the
 * hadith the reviewed record names. A mismatch is never shown: the source may have renumbered.
 */
export function parseByUrn(body: unknown, record: Pick<StoredRecord, "collection" | "hadithNumber">): HadithText {
  const b = (body ?? {}) as Raw;
  const collection = str(b.collection).toLowerCase();
  const number = str(b.hadithNumber ?? b.hadith_number).toLowerCase();
  if (collection !== record.collection || number !== record.hadithNumber.toLowerCase()) {
    throw new SourceMismatch(`expected ${record.collection} ${record.hadithNumber}, got ${collection} ${number}`);
  }
  const versions = (Array.isArray(b.hadith) ? (b.hadith as Raw[]) : []).map(version).filter((v): v is HadithVersion => !!v);
  return {
    arabic: versions.find((v) => v.lang === "ar") ?? null,
    english: versions.find((v) => v.lang === "en") ?? null,
    source: "Sunnah.com via Quran Foundation",
  };
}

export async function getHadithText(client: QuranFoundationClient, record: StoredRecord): Promise<HadithText> {
  const urn = record.urnEn ?? record.urnAr;
  if (!urn) throw new SourceMismatch("record has no URN");
  return parseByUrn(await client.get(`/content/api/v4/hadith_references/by_urn/${urn}`, { language: "en" }), record);
}
