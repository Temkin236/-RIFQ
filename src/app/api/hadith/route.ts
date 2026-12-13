import { clientKey, createRateLimiter } from "@/lib/ai/rate-limit";
import { getRecord, listRecords, publicRecord, readDbConfig } from "@/lib/hadith/db";
import { getHadithText, SourceMismatch } from "@/lib/hadith/source";
import { COLLECTION_NAMES, isCollection, parseHadithRef, type ReviewStatus } from "@/lib/hadith/types";
import { UpstreamError } from "@/lib/integrations/http";
import { getQfClient } from "@/lib/integrations/quran-foundation/client";
import { isValidRef } from "@/lib/quran/meta";

/**
 * Sahih Hadith library.
 *   GET /api/hadith?kind=status
 *   GET /api/hadith?kind=list[&collection=bukhari][&q=bukhari 1 | 2:255][&page=0]
 *   GET /api/hadith?kind=text&id=<uuid>
 *   GET /api/hadith?kind=queue        (reviewers; Authorization: Bearer <user access token>)
 *
 * Only references approved in the review workflow are listed or served. The text is fetched live
 * from the Quran Foundation API (Sunnah.com data) and checked against the reviewed reference.
 */

const limit = createRateLimiter(60);
const PAGE_SIZE = 20;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const json = (status: number, body: object, cache = "no-store") =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": cache } });

function bearer(request: Request): string | undefined {
  const h = request.headers.get("authorization") ?? "";
  const m = /^Bearer ([A-Za-z0-9._-]{20,4096})$/.exec(h);
  return m?.[1];
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const kind = url.searchParams.get("kind");
  const db = readDbConfig();
  const source = getQfClient();

  if (kind === "status") return json(200, { status: "ok", library: !!db, source: !!source, collections: COLLECTION_NAMES });
  if (kind !== "list" && kind !== "text" && kind !== "queue") return json(400, { status: "invalid" });

  const limited = limit(clientKey(request.headers));
  if (!limited.ok) return json(429, { status: "rate_limited" });
  if (!db) return json(200, { status: "unconfigured", missing: "database" });

  const token = bearer(request);
  try {
    if (kind === "list" || kind === "queue") {
      const page = Math.min(Math.max(Number(url.searchParams.get("page")) || 0, 0), 500);
      const col = url.searchParams.get("collection");
      if (col && !isCollection(col)) return json(400, { status: "invalid" });
      const q = (url.searchParams.get("q") ?? "").trim().slice(0, 60);
      let number: string | undefined;
      let collection = col && isCollection(col) ? col : undefined;
      let verse: { surah: number; ayah: number } | undefined;
      if (q) {
        const v = /^(\d{1,3}):(\d{1,3})$/.exec(q);
        if (v && isValidRef(Number(v[1]), Number(v[2]))) verse = { surah: Number(v[1]), ayah: Number(v[2]) };
        else {
          const ref = parseHadithRef(q);
          if (!ref) return json(200, { status: "ok", records: [], total: 0, page, pageSize: PAGE_SIZE, unsupported: "text_search" });
          number = ref.number;
          collection = ref.collection ?? collection;
        }
      }
      if (kind === "queue" && !token) return json(401, { status: "sign_in" });
      const status: ReviewStatus = kind === "queue" ? "pending" : "approved";
      const { records, total } = await listRecords(db, { collection, number, verse, status, page, pageSize: PAGE_SIZE }, token);
      // RLS returns nothing pending to non-reviewers, so an empty queue is also what they see.
      return json(200, { status: "ok", records: records.map(publicRecord), total, page, pageSize: PAGE_SIZE });
    }

    const id = url.searchParams.get("id") ?? "";
    if (!UUID.test(id)) return json(400, { status: "invalid" });
    const record = await getRecord(db, id, token);
    if (!record) return json(404, { status: "not_found" });
    if (record.status !== "approved" && !token) return json(404, { status: "not_found" });
    if (record.status === "rejected" || record.status === "withheld") {
      return json(200, { status: "withheld", record: publicRecord(record) });
    }
    if (!source) return json(200, { status: "unconfigured", missing: "source", record: publicRecord(record) });
    const text = await getHadithText(source, record);
    return json(200, { status: "ok", record: publicRecord(record), text }, record.status === "approved" ? "private, max-age=3600" : "no-store");
  } catch (e) {
    if (e instanceof SourceMismatch) {
      console.error("hadith source mismatch", e.message);
      return json(200, { status: "mismatch" });
    }
    if (e instanceof UpstreamError && e.status === 404) return json(200, { status: "source_missing" });
    console.error("hadith", kind, e instanceof Error ? e.message : e);
    return json(502, { status: "error" });
  }
}
