import { clientKey, createRateLimiter } from "@/lib/ai/rate-limit";
import { getIndexedVerse, searchVerses } from "@/lib/quran/search";

/**
 * Lexical search over the verified Quran text and its attributed translations.
 *   GET /api/quran/search?q=patience
 * Answers verse references with the English (Saheeh International) and Amharic
 * (Sadiq & Sani Habib) text they matched. Nothing here is generated.
 */

const limit = createRateLimiter(60);
const MAX_Q = 120;

const json = (status: number, body: object, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "public, max-age=86400", ...headers },
  });

export async function GET(request: Request) {
  const q = (new URL(request.url).searchParams.get("q") ?? "").trim();
  if (q.length < 2 || q.length > MAX_Q) return json(400, { status: "invalid" });

  const limited = limit(clientKey(request.headers));
  if (!limited.ok) return json(429, { status: "rate_limited" }, { "retry-after": String(limited.retryAfter) });

  const hits = searchVerses(q, 12).flatMap(({ surah, ayah }) => {
    const v = getIndexedVerse(surah, ayah);
    return v ? [{ s: surah, a: ayah, en: v.en, am: v.am }] : [];
  });
  return json(200, { status: "ok", hits, translations: { en: "Saheeh International", am: "Sadiq & Sani Habib" } });
}
