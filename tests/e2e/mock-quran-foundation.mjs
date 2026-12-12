/**
 * A local stand-in for the Quran Foundation OAuth2 and Content APIs, for end-to-end tests only.
 * Start it, then run `next start` with:
 *   QF_CLIENT_ID=e2e QF_CLIENT_SECRET=e2e QF_AUTH_BASE_URL=http://127.0.0.1:3199 QF_API_BASE_URL=http://127.0.0.1:3199
 * The response shapes follow the documented API; the text is clearly marked test data and is
 * never shown to real users.
 */
import { createServer } from "node:http";

const PORT = Number(process.env.QF_MOCK_PORT ?? 3199);
const send = (res, status, body) => {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
};

let hadithCalls = 0;

createServer((req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
  const p = url.pathname;
  if (p === "/oauth2/token" && req.method === "POST") {
    const ok = req.headers.authorization === `Basic ${Buffer.from("e2e:e2e").toString("base64")}`;
    return ok ? send(res, 200, { access_token: "e2e-token", expires_in: 3600, token_type: "bearer" }) : send(res, 401, {});
  }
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
  send(res, 404, {});
}).listen(PORT, "127.0.0.1", () => console.log(`mock Quran Foundation on ${PORT}`));
