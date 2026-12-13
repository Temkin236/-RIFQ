/**
 * A local stand-in for the Quran Foundation OAuth2 and Content APIs, for end-to-end tests only.
 * Start it, then run `next start` with:
 *   QF_CLIENT_ID=e2e QF_CLIENT_SECRET=e2e QF_AUTH_BASE_URL=http://127.0.0.1:3199 QF_API_BASE_URL=http://127.0.0.1:3199
 * The response shapes follow the documented API; the text is clearly marked test data and is
 * never shown to real users.
 *
 * It also answers a tiny subset of Supabase PostgREST for `hadith_records` (run `next start`
 * with SUPABASE_URL=http://127.0.0.1:3199 SUPABASE_ANON_KEY=e2e) so the Hadith Library can be
 * tested end to end. Like real RLS, it only returns approved rows without a reviewer token.
 *
 * And a scripted stand-in for the Anthropic Messages API streaming endpoint (run `next start`
 * with ANTHROPIC_API_KEY=e2e ANTHROPIC_BASE_URL=http://127.0.0.1:3199), so the companion's
 * evidence checks can be tested without a real model. GET /__e2e/anthropic-last returns the
 * last request body, so tests can check exactly what the model would have been sent.
 */
import { createServer } from "node:http";

const PORT = Number(process.env.QF_MOCK_PORT ?? 3199);
const send = (res, status, body) => {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
};

let hadithCalls = 0;

const HADITH_ROWS = [
  { id: "e2e00000-0000-0000-0000-000000000001", collection: "bukhari", hadith_number: "1", status: "approved", grade: "Fixture grade", graded_by: "Fixture grader", urn_en: 10, links: [[2, 255, 255]] },
  { id: "e2e00000-0000-0000-0000-000000000002", collection: "muslim", hadith_number: "12", status: "approved", grade: "Fixture grade", graded_by: "Fixture grader", urn_en: 30, links: [] },
  { id: "e2e00000-0000-0000-0000-000000000003", collection: "bukhari", hadith_number: "7", status: "pending", grade: null, graded_by: null, urn_en: 70, links: [[1, 1, 1]] },
].map((r) => ({
  book_number: null, numbering: "sunnah.com", needs_scholar_review: true, source_url: null, reviewed_at: "2026-12-13T00:00:00Z", urn_ar: null,
  ...r,
  hadith_ayah_links: r.links.map(([surah, ayah_from, ayah_to]) => ({ surah, ayah_from, ayah_to })),
}));

function postgrest(url, req, res) {
  if (url.pathname !== "/rest/v1/hadith_records" || req.headers.apikey !== "e2e") return send(res, 404, {});
  const q = url.searchParams;
  const reviewer = req.headers.authorization === "Bearer e2e-reviewer-token-0000000000";
  const eq = (k) => q.get(k)?.replace(/^eq\./, "");
  let rows = HADITH_ROWS.filter((r) => r.status === "approved" || reviewer);
  for (const k of ["status", "collection", "hadith_number", "id"]) if (q.has(k)) rows = rows.filter((r) => String(r[k]) === eq(k));
  if (q.has("hadith_ayah_links.surah")) {
    const s = Number(eq("hadith_ayah_links.surah"));
    const a = Number(q.get("hadith_ayah_links.ayah_from").replace("lte.", ""));
    rows = rows.filter((r) => r.hadith_ayah_links.some((l) => l.surah === s && l.ayah_from <= a && l.ayah_to >= a));
  }
  const offset = Number(q.get("offset") ?? 0);
  const page = rows.slice(offset, offset + Number(q.get("limit") ?? 20)).map((r) => Object.fromEntries(Object.entries(r).filter(([k]) => k !== "links")));
  res.writeHead(200, { "content-type": "application/json", "content-range": `${offset}-${offset + page.length - 1}/${rows.length}` });
  res.end(JSON.stringify(page));
}

const HADITH_BY_URN = {
  10: { collection: "bukhari", hadithNumber: "1" },
  30: { collection: "bukhari", hadithNumber: "99" }, // deliberately not the reviewed Muslim 12
  70: { collection: "bukhari", hadithNumber: "7" },
};

let lastAnthropic = null;

/** Scripted answers keyed on the question; never real model output. */
function scriptedAnswer(body) {
  const turn = String(body.messages?.at(-1)?.content ?? "");
  const question = /<question>\n([\s\S]*?)\n<\/question>/.exec(turn)?.[1] ?? "";
  if (question.includes("MOCK_BAD")) {
    return "The Prophet said that smiling is charity. Allah is One [S1] and merciful [S9].\n\nقال رسول الله تبسمك في وجه أخيك صدقة";
  }
  if (/\[H1\] /.test(turn)) return "This verse speaks of Allah's knowledge and care [S1]. A reviewed hadith is linked to it [H1].";
  return "This verse speaks of Allah's knowledge and care [S1].";
}

function anthropic(req, res) {
  let raw = "";
  req.on("data", (c) => (raw += c));
  req.on("end", () => {
    if (req.headers["x-api-key"] !== "e2e" && req.headers.authorization !== "Bearer e2e") return send(res, 401, { type: "error", error: { type: "authentication_error", message: "bad key" } });
    const body = JSON.parse(raw);
    lastAnthropic = body;
    const text = scriptedAnswer(body);
    res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache" });
    const ev = (type, data) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`);
    ev("message_start", { message: { id: "msg_e2e", type: "message", role: "assistant", model: body.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 0 } } });
    ev("content_block_start", { index: 0, content_block: { type: "text", text: "" } });
    for (const piece of text.match(/[\s\S]{1,24}/g)) ev("content_block_delta", { index: 0, delta: { type: "text_delta", text: piece } });
    ev("content_block_stop", { index: 0 });
    ev("message_delta", { delta: { stop_reason: "end_turn", stop_sequence: null }, usage: { output_tokens: 20 } });
    ev("message_stop", {});
    res.end();
  });
}

createServer((req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
  const p = url.pathname;
  if (p === "/v1/messages" && req.method === "POST") return anthropic(req, res);
  if (p === "/__e2e/anthropic-last") return send(res, 200, lastAnthropic ?? {});
  if (p === "/oauth2/token" && req.method === "POST") {
    const ok = req.headers.authorization === `Basic ${Buffer.from("e2e:e2e").toString("base64")}`;
    return ok ? send(res, 200, { access_token: "e2e-token", expires_in: 3600, token_type: "bearer" }) : send(res, 401, {});
  }
  if (p.startsWith("/rest/v1/")) return postgrest(url, req, res);
  if (req.headers["x-auth-token"] !== "e2e-token" || req.headers["x-client-id"] !== "e2e") return send(res, 401, {});

  if (p === "/content/api/v4/resources/tafsirs") {
    return send(res, 200, {
      tafsirs: [
        { id: 901, name: "Test Tafsir A", author_name: "Test Author", language_name: "english" },
        { id: 902, name: "Test Tafsir B", author_name: "Second Author", language_name: "english" },
      ],
    });
  }
  let m = /^\/content\/api\/v4\/tafsirs\/(\d+)\/by_ayah\/(\d+:\d+)$/.exec(p);
  if (m) {
    return send(res, 200, {
      tafsir: {
        resource_name: m[1] === "902" ? "Test Tafsir B" : "Test Tafsir A",
        text: `<h2>TEST FIXTURE ${m[1]}</h2><p>Commentary fixture for ${m[2]} &amp; nothing else.</p><script>window.__pwned=1</script>`,
      },
    });
  }
  m = /^\/content\/api\/v4\/hadith_references\/by_ayah\/(\d+:\d+)\/hadiths$/.exec(p);
  if (m) {
    // Verse 1:2 fails for the first request and its two server-side retries, so the
    // user-facing "Try again" path can be tested.
    if (m[1] === "1:2" && ++hadithCalls <= 3) return send(res, 500, {});
    if (m[1] === "1:3") return send(res, 200, { hadiths: [], has_more: false });
    return send(res, 200, {
      has_more: false,
      hadiths: [
        {
          collection: "testcollection",
          hadith_number: "42",
          hadith: [{ lang: "en", chapter_title: "Fixture chapter", body: `<p>HADITH FIXTURE for ${m[1]}.</p>`, grades: [{ grade: "Fixture grade", graded_by: "Nobody" }] }],
        },
      ],
    });
  }
  m = /^\/content\/api\/v4\/hadith_references\/by_urn\/(\d+)$/.exec(p);
  if (m) {
    const h = HADITH_BY_URN[m[1]];
    if (!h) return send(res, 404, {});
    return send(res, 200, {
      ...h,
      bookNumber: "1",
      chapterId: "1",
      name: "Fixture",
      hadith: [
        { lang: "en", chapterNumber: "1", chapterTitle: "Fixture chapter", body: `<p>HADITH FIXTURE ${h.collection} ${h.hadithNumber}, English.</p>`, urn: Number(m[1]), grades: [{ graded_by: "Fixture grader", grade: "Fixture grade" }] },
        { lang: "ar", chapterNumber: "1", chapterTitle: "", body: "<p>نص تجريبي للاختبار فقط</p>", urn: Number(m[1]) + 1, grades: [] },
      ],
    });
  }
  if (p === "/content/api/v4/hadith_references/count_within_range") {
    const from = url.searchParams.get("from") ?? "";
    return send(res, 200, from.startsWith("1:") ? { "1:1": 2, "1:2": 0 } : {});
  }
  m = /^\/content\/api\/v4\/hadith_references\/by_ayah\/(\d+:\d+)$/.exec(p);
  if (m) {
    return send(res, 200, {
      verse_key: m[1],
      hadith_references: [
        { id: 1, collection: "bukhari", hadith_number: "7", arabic_urn: 71, english_urn: 70, surah_number: 1, ayah_start_number: 1, ayah_end_number: 1 },
        { id: 2, collection: "tirmidhi", hadith_number: "3", arabic_urn: 91, english_urn: 90, surah_number: 1, ayah_start_number: 1, ayah_end_number: 1 },
        { id: 3, collection: "muslim", hadith_number: "bad number", arabic_urn: 1, english_urn: 2, surah_number: 1, ayah_start_number: 1, ayah_end_number: 1 },
      ],
    });
  }
  send(res, 404, {});
}).listen(PORT, "127.0.0.1", () => console.log(`mock Quran Foundation on ${PORT}`));
