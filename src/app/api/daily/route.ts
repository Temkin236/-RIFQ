import { clientKey, createRateLimiter } from "@/lib/ai/rate-limit";
import { dailyIndex, isNearToday } from "@/lib/daily/pick";
import { listRecords, publicRecord, readDbConfig } from "@/lib/hadith/db";

/**
 * Daily RIFQ hadith pick.
 *   GET /api/daily?day=2026-12-13
 * Picks one reference from the approved library for the visitor's local date. The text is not
 * returned here: the page fetches it from /api/hadith, which checks it against the review.
 */

const limit = createRateLimiter(60);
const json = (status: number, body: object, cache = "no-store") =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": cache } });

export async function GET(request: Request) {
  const day = new URL(request.url).searchParams.get("day") ?? "";
  if (!isNearToday(day)) return json(400, { status: "invalid" });
  const limited = limit(clientKey(request.headers));
  if (!limited.ok) return json(429, { status: "rate_limited" });

  const db = readDbConfig();
  if (!db) return json(200, { status: "unconfigured", day });
  try {
    const first = await listRecords(db, { status: "approved", page: 0, pageSize: 1 });
    if (!first.total) return json(200, { status: "ok", day, hadith: null });
    const index = dailyIndex(day, first.total, "hadith");
    const { records } = index === 0 ? first : await listRecords(db, { status: "approved", page: index, pageSize: 1 });
    const record = records[0];
    return json(200, { status: "ok", day, hadith: record ? publicRecord(record) : null }, "public, max-age=600");
  } catch (e) {
    console.error("daily", e instanceof Error ? e.message : e);
    return json(502, { status: "error" });
  }
}
