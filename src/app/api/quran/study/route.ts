import { clientKey, createRateLimiter } from "@/lib/ai/rate-limit";
import { UpstreamError } from "@/lib/integrations/http";
import { getQfClient } from "@/lib/integrations/quran-foundation/client";
import { getHadiths, getTafsir, listTafsirs, tafsirsFor, type UiLang } from "@/lib/integrations/quran-foundation/content";
import { isValidRef } from "@/lib/quran/meta";

/**
 * Verse study data from the Quran Foundation Content API: tafsir and hadith that cite a verse.
 *   GET /api/quran/study?kind=status
 *   GET /api/quran/study?kind=tafsir&ref=2:255&lang=en[&tafsir=ID]
 *   GET /api/quran/study?kind=hadith&ref=2:255&lang=en
 * Credentials stay on the server. Without them every call answers { status: "unconfigured" }.
 */

const limit = createRateLimiter(40);

const json = (status: number, body: object, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "private, max-age=3600", ...headers },
  });

const ATTRIBUTION = "Quran Foundation";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const kind = url.searchParams.get("kind");
  const client = getQfClient();

  if (kind === "status") return json(200, { status: client ? "ok" : "unconfigured" });
  if (kind !== "tafsir" && kind !== "hadith") return json(400, { status: "invalid" });

  const m = /^(\d{1,3}):(\d{1,3})$/.exec(url.searchParams.get("ref") ?? "");
  const surah = Number(m?.[1]);
  const ayah = Number(m?.[2]);
  if (!m || !isValidRef(surah, ayah)) return json(400, { status: "invalid" });
  const langParam = url.searchParams.get("lang");
  const lang: UiLang = langParam === "am" || langParam === "ar" ? langParam : "en";

  if (!client) return json(200, { status: "unconfigured" });

  const limited = limit(clientKey(request.headers));
  if (!limited.ok) return json(429, { status: "rate_limited" }, { "retry-after": String(limited.retryAfter) });

  // The prelive environment only serves Al-Fatihah and Al-Baqarah.
  if (client.config.env === "prelive" && surah > 2) return json(200, { status: "empty" });

  const ref = `${surah}:${ayah}`;
  try {
    if (kind === "tafsir") {
      const wanted = Number(url.searchParams.get("tafsir")) || undefined;
      const result = await getTafsir(client, ref, lang, wanted);
      if (!result) return json(200, { status: "empty" });
      const options = tafsirsFor(await listTafsirs(client), lang).list.map(({ id, name, author }) => ({ id, name, author }));
      return json(200, { status: "ok", attribution: ATTRIBUTION, tafsir: result, options });
    }
    const result = await getHadiths(client, ref, lang);
    if (!result.items.length) return json(200, { status: "empty" });
    return json(200, { status: "ok", attribution: ATTRIBUTION, hadith: result });
  } catch (e) {
    if (e instanceof UpstreamError && e.status === 404) return json(200, { status: "empty" });
    console.error("quran-foundation", kind, ref, e instanceof Error ? e.message : e);
    return json(502, { status: "error" }, { "cache-control": "no-store" });
  }
}
