import "server-only";
import { htmlToParagraphs } from "../http";
import type { QuranFoundationClient } from "./client";

/**
 * Typed reads over the Quran Foundation Content API. Paths are taken from the official SDK
 * (@quranjs/api 4.2.0): /resources/tafsirs, /tafsirs/{id}/by_ayah/{key},
 * /hadith_references/by_ayah/{key}/hadiths. The raw API answers in snake_case; the SDK
 * camel-cases it, so parsers accept both spellings.
 *
 * RIFQ never takes Quran Arabic text from here: the bundled, verified text stays the source
 * of truth. This module only adds commentary (tafsir) and hadith links around it.
 */

export type UiLang = "en" | "am" | "ar";

export interface TafsirResource {
  id: number;
  name: string;
  author: string;
  language: string;
}

export interface TafsirResult {
  resource: TafsirResource;
  verseKey: string;
  /** Plain text paragraphs, no markup. */
  paragraphs: string[];
  /** When the tafsir covers a group of verses, its first and last keys. */
  range?: { from: string; to: string };
  /** True when no tafsir exists in the reader's language and we show English instead. */
  languageFallback: boolean;
}

export interface HadithItem {
  collection: string;
  hadithNumber: string;
  chapterTitle?: string;
  paragraphs: string[];
  grades: { grade: string; gradedBy?: string }[];
}

export interface HadithResult {
  verseKey: string;
  items: HadithItem[];
  hasMore: boolean;
}

type Raw = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");
const pick = (o: Raw, ...keys: string[]) => {
  for (const k of keys) if (o[k] !== undefined && o[k] !== null) return o[k];
  return undefined;
};

const LANG_NAME: Record<UiLang, string> = { en: "english", am: "amharic", ar: "arabic" };

export function parseTafsirList(body: unknown): TafsirResource[] {
  const list = (body as Raw)?.tafsirs;
  if (!Array.isArray(list)) return [];
  return list
    .map((t: Raw) => ({
      id: Number(t.id),
      name: str(pick(t, "name")) || str((pick(t, "translated_name", "translatedName") as Raw)?.name),
      author: str(pick(t, "author_name", "authorName")),
      language: str(pick(t, "language_name", "languageName")).toLowerCase(),
    }))
    .filter((t) => Number.isInteger(t.id) && t.id > 0 && t.name);
}

export function tafsirsFor(list: TafsirResource[], lang: UiLang): { list: TafsirResource[]; fallback: boolean } {
  const own = list.filter((t) => t.language === LANG_NAME[lang]);
  if (own.length) return { list: own, fallback: false };
  return { list: list.filter((t) => t.language === "english"), fallback: lang !== "en" };
}

export async function listTafsirs(client: QuranFoundationClient): Promise<TafsirResource[]> {
  return parseTafsirList(await client.get("/content/api/v4/resources/tafsirs"));
}

export function parseTafsir(body: unknown): { paragraphs: string[]; range?: { from: string; to: string }; name: string } | null {
  const raw = (body as Raw)?.tafsir as Raw | undefined;
  const t = raw ?? (Array.isArray((body as Raw)?.tafsirs) ? ((body as Raw).tafsirs as Raw[])[0] : undefined);
  if (!t) return null;
  const paragraphs = htmlToParagraphs(str(t.text));
  if (!paragraphs.length) return null;
  const from = str(pick(t, "group_verse_key_from", "groupVerseKeyFrom"));
  const to = str(pick(t, "group_verse_key_to", "groupVerseKeyTo"));
  return {
    paragraphs,
    range: from && to && from !== to ? { from, to } : undefined,
    name: str(pick(t, "resource_name", "resourceName")),
  };
}

export async function getTafsir(
  client: QuranFoundationClient,
  verseKey: string,
  lang: UiLang,
  requestedId?: number,
): Promise<TafsirResult | null> {
  const all = await listTafsirs(client);
  const { list, fallback } = tafsirsFor(all, lang);
  const resource = list.find((t) => t.id === requestedId) ?? list[0];
  if (!resource) return null;
  const parsed = parseTafsir(await client.get(`/content/api/v4/tafsirs/${resource.id}/by_ayah/${verseKey}`));
  if (!parsed) return null;
  return { resource, verseKey, paragraphs: parsed.paragraphs, range: parsed.range, languageFallback: fallback };
}

export function parseHadiths(body: unknown, lang: UiLang): { items: HadithItem[]; hasMore: boolean } {
  const b = body as Raw;
  const list = Array.isArray(b?.hadiths) ? (b.hadiths as Raw[]) : [];
  const items: HadithItem[] = [];
  for (const h of list) {
    const versions = Array.isArray(h.hadith) ? (h.hadith as Raw[]) : [];
    // Prefer the reader's language, then English. Never machine-translate a hadith.
    const v = versions.find((x) => str(x.lang) === lang) ?? versions.find((x) => str(x.lang) === "en") ?? versions[0];
    if (!v) continue;
    const paragraphs = htmlToParagraphs(str(v.body));
    const collection = str(h.collection);
    const hadithNumber = str(pick(h, "hadith_number", "hadithNumber"));
    // A hadith without its collection and number cannot be checked, so it is not shown.
    if (!paragraphs.length || !collection || !hadithNumber) continue;
    const grades = (Array.isArray(v.grades) ? (v.grades as Raw[]) : [])
      .map((g) => ({ grade: str(g.grade), gradedBy: str(pick(g, "graded_by", "gradedBy")) || undefined }))
      .filter((g) => g.grade);
    items.push({
      collection,
      hadithNumber,
      chapterTitle: str(pick(v, "chapter_title", "chapterTitle")) || undefined,
      paragraphs,
      grades,
    });
  }
  return { items, hasMore: Boolean(pick(b ?? {}, "has_more", "hasMore")) };
}

export async function getHadiths(client: QuranFoundationClient, verseKey: string, lang: UiLang, limit = 3): Promise<HadithResult> {
  const body = await client.get(`/content/api/v4/hadith_references/by_ayah/${verseKey}/hadiths`, {
    // The official SDK documents `language: "en"`; other values are not documented, so we ask for
    // English and show the Arabic version too when the response includes one.
    language: "en",
    limit,
  });
  return { verseKey, ...parseHadiths(body, lang) };
}
