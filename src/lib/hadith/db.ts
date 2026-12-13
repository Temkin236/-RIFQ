import "server-only";
import { USER_AGENT } from "@/lib/identity";
import { isCollection, sunnahUrl, type CollectionSlug, type HadithRecord, type ReviewStatus } from "./types";

/**
 * Reads hadith references from Supabase over PostgREST with the anon key. Row Level Security
 * decides what is visible: the public sees approved records only; a reviewer's own access token
 * also shows the review queue. This module never uses the service role.
 */

export interface DbConfig {
  url: string;
  key: string;
}

export function readDbConfig(env: Record<string, string | undefined> = process.env): DbConfig | null {
  // SUPABASE_URL/SUPABASE_ANON_KEY are read at run time; the NEXT_PUBLIC_ values are the build-time defaults.
  const url = (env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim().replace(/\/$/, "");
  const key = (env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim();
  return url && key ? { url, key } : null;
}

const COLUMNS =
  "id,collection,hadith_number,book_number,numbering,grade,graded_by,status,needs_scholar_review,source_url,reviewed_at,urn_en,urn_ar,hadith_ayah_links(surah,ayah_from,ayah_to)";

type Row = {
  id: string;
  collection: string;
  hadith_number: string;
  book_number: string | null;
  numbering: string;
  grade: string | null;
  graded_by: string | null;
  status: ReviewStatus;
  needs_scholar_review: boolean;
  source_url: string | null;
  reviewed_at: string | null;
  urn_en: number | null;
  urn_ar: number | null;
  hadith_ayah_links?: { surah: number; ayah_from: number; ayah_to: number }[];
};

export type StoredRecord = HadithRecord & { urnEn: number | null; urnAr: number | null };

export function toRecord(r: Row): StoredRecord | null {
  if (!isCollection(r.collection) || !/^[0-9]{1,5}[a-z]?$/.test(r.hadith_number)) return null;
  return {
    id: r.id,
    collection: r.collection,
    hadithNumber: r.hadith_number,
    bookNumber: r.book_number,
    numbering: r.numbering,
    grade: r.grade,
    gradedBy: r.graded_by,
    status: r.status,
    needsScholarReview: r.needs_scholar_review,
    sourceUrl: r.source_url ?? sunnahUrl(r.collection, r.hadith_number),
    reviewedAt: r.reviewed_at,
    urnEn: r.urn_en,
    urnAr: r.urn_ar,
    verses: (r.hadith_ayah_links ?? []).map((l) => ({ surah: l.surah, from: l.ayah_from, to: l.ayah_to })),
  };
}

export function publicRecord(r: StoredRecord): HadithRecord {
  const { urnEn, urnAr, ...rest } = r;
  void urnEn;
  void urnAr;
  return rest;
}

export interface ListQuery {
  collection?: CollectionSlug;
  number?: string;
  verse?: { surah: number; ayah: number };
  status?: ReviewStatus;
  page: number;
  pageSize: number;
}

async function rest(cfg: DbConfig, path: string, token?: string, fetchImpl: typeof fetch = fetch) {
  const res = await fetchImpl(`${cfg.url}/rest/v1/${path}`, {
    headers: {
      apikey: cfg.key,
      authorization: `Bearer ${token ?? cfg.key}`,
      prefer: "count=exact",
      "user-agent": USER_AGENT,
    },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`database ${res.status}`);
  const range = res.headers.get("content-range");
  const total = Number(range?.split("/")[1]);
  return { rows: (await res.json()) as Row[], total: Number.isFinite(total) ? total : null };
}

export async function listRecords(cfg: DbConfig, q: ListQuery, token?: string, fetchImpl?: typeof fetch) {
  const p = new URLSearchParams({ select: COLUMNS, order: "collection.asc,hadith_seq.asc,hadith_number.asc" });
  p.set("status", `eq.${q.status ?? "approved"}`);
  if (q.collection) p.set("collection", `eq.${q.collection}`);
  if (q.number) p.set("hadith_number", `eq.${q.number}`);
  if (q.verse) {
    // Only records linked to a verse range containing this verse (inner join on the links).
    p.set("select", COLUMNS.replace("hadith_ayah_links(", "hadith_ayah_links!inner("));
    p.set("hadith_ayah_links.surah", `eq.${q.verse.surah}`);
    p.set("hadith_ayah_links.ayah_from", `lte.${q.verse.ayah}`);
    p.set("hadith_ayah_links.ayah_to", `gte.${q.verse.ayah}`);
  }
  p.set("limit", String(q.pageSize));
  p.set("offset", String(q.page * q.pageSize));
  const { rows, total } = await rest(cfg, `hadith_records?${p}`, token, fetchImpl);
  const records = rows.map(toRecord).filter((r): r is StoredRecord => !!r);
  return { records, total: total ?? records.length };
}

export async function getRecord(cfg: DbConfig, id: string, token?: string, fetchImpl?: typeof fetch): Promise<StoredRecord | null> {
  const p = new URLSearchParams({ select: COLUMNS, id: `eq.${id}`, limit: "1" });
  const { rows } = await rest(cfg, `hadith_records?${p}`, token, fetchImpl);
  return rows[0] ? toRecord(rows[0]) : null;
}
