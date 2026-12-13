import { describe, expect, it, vi } from "vitest";
import { fetchWithRetry, htmlToParagraphs, TtlCache, UpstreamError } from "@/lib/integrations/http";
import { QuranFoundationClient, readQfConfig, type QfConfig } from "@/lib/integrations/quran-foundation/client";
import { getHadiths, getTafsir, parseHadiths, parseTafsirList, tafsirsFor } from "@/lib/integrations/quran-foundation/content";

const CONFIG: QfConfig = {
  clientId: "cid",
  clientSecret: "secret",
  env: "production",
  authBase: "https://auth.test",
  apiBase: "https://api.test",
  scopeMode: "granular",
};

const jsonRes = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

/** A fake upstream: a token endpoint plus a handler for Content API paths. */
function fakeUpstream(handler: (path: string, url: URL, init: RequestInit) => Response) {
  const calls: { url: string; init: RequestInit }[] = [];
  let tokens = 0;
  const impl = vi.fn(async (input: string | URL | Request, init: RequestInit = {}) => {
    const url = new URL(String(input));
    calls.push({ url: url.toString(), init });
    if (url.pathname === "/oauth2/token") {
      tokens += 1;
      return jsonRes(200, { access_token: `tok${tokens}`, expires_in: 3600, token_type: "bearer" });
    }
    return handler(url.pathname, url, init);
  });
  return { impl: impl as unknown as typeof fetch, calls, tokenCount: () => tokens };
}

const TAFSIRS = {
  tafsirs: [
    { id: 169, name: "Ibn Kathir (Abridged)", author_name: "Hafiz Ibn Kathir", language_name: "english" },
    { id: 16, name: "Tafsir Muyassar", author_name: "", language_name: "arabic" },
  ],
};

describe("config", () => {
  it("is null without both credentials and defaults to production + granular scopes", () => {
    expect(readQfConfig({})).toBeNull();
    expect(readQfConfig({ QF_CLIENT_ID: "a" })).toBeNull();
    const c = readQfConfig({ QF_CLIENT_ID: "a", QF_CLIENT_SECRET: "b" })!;
    expect(c.apiBase).toBe("https://apis.quran.foundation");
    expect(c.authBase).toBe("https://oauth2.quran.foundation");
    expect(c.scopeMode).toBe("granular");
    const p = readQfConfig({ QF_CLIENT_ID: "a", QF_CLIENT_SECRET: "b", QF_ENV: "prelive", QF_SCOPE_MODE: "legacy" })!;
    expect(p.apiBase).toBe("https://apis-prelive.quran.foundation");
    expect(p.scopeMode).toBe("legacy");
  });
});

describe("http helper", () => {
  it("retries 429 and 5xx, but not 404", async () => {
    let n = 0;
    const impl = vi.fn(async () => (++n < 3 ? new Response("", { status: n === 1 ? 429 : 503 }) : jsonRes(200, {})));
    const res = await fetchWithRetry("https://x.test", {}, { fetchImpl: impl as unknown as typeof fetch, backoffMs: 0 });
    expect(res.status).toBe(200);
    expect(impl).toHaveBeenCalledTimes(3);

    const notFound = vi.fn(async () => new Response("", { status: 404 }));
    const r2 = await fetchWithRetry("https://x.test", {}, { fetchImpl: notFound as unknown as typeof fetch, backoffMs: 0 });
    expect(r2.status).toBe(404);
    expect(notFound).toHaveBeenCalledTimes(1);
  });

  it("gives up after the retry budget with a typed error", async () => {
    const impl = vi.fn(async () => new Response("", { status: 500 }));
    await expect(fetchWithRetry("https://x.test", {}, { fetchImpl: impl as unknown as typeof fetch, backoffMs: 0, retries: 1 })).rejects.toBeInstanceOf(UpstreamError);
    expect(impl).toHaveBeenCalledTimes(2);
  });

  it("times out slow responses", async () => {
    const slow = vi.fn(
      (_u: string, init: RequestInit) =>
        new Promise<Response>((_, reject) => init.signal?.addEventListener("abort", () => reject(init.signal?.reason))),
    );
    await expect(
      fetchWithRetry("https://x.test", {}, { fetchImpl: slow as unknown as typeof fetch, timeoutMs: 20, retries: 0, backoffMs: 0 }),
    ).rejects.toMatchObject({ code: "timeout" });
  });

  it("expires cache entries", () => {
    const c = new TtlCache<number>(1000);
    c.set("a", 1, 0);
    expect(c.get("a", 500)).toBe(1);
    expect(c.get("a", 1500)).toBeUndefined();
  });

  it("turns upstream HTML into plain paragraphs and drops scripts", () => {
    const p = htmlToParagraphs('<h2>Title</h2><p>One &amp; <b>two</b></p><script>alert(1)</script><p>Line<br/>break &#39;q&#39;</p>');
    expect(p).toEqual(["Title", "One & two", "Line break 'q'"]);
  });
});

describe("Quran Foundation client", () => {
  it("authenticates with client credentials and sends the documented headers", async () => {
    const up = fakeUpstream(() => jsonRes(200, TAFSIRS));
    const client = new QuranFoundationClient(CONFIG, { fetchImpl: up.impl, backoffMs: 0 });
    await client.get("/content/api/v4/resources/tafsirs");
    const [token, call] = up.calls;
    expect(token.url).toBe("https://auth.test/oauth2/token");
    expect(token.init.method).toBe("POST");
    const headers = token.init.headers as Record<string, string>;
    expect(headers.authorization).toBe(`Basic ${Buffer.from("cid:secret").toString("base64")}`);
    expect(String(token.init.body)).toContain("grant_type=client_credentials");
    expect(decodeURIComponent(String(token.init.body))).toContain("content.tafsirs.read");
    const h = call.init.headers as Record<string, string>;
    expect(h["x-auth-token"]).toBe("tok1");
    expect(h["x-client-id"]).toBe("cid");
    expect(h["user-agent"]).toMatch(/^RIFQ\/[\d.]+ \(\+https:\/\/github\.com\/Temkin236\/-RIFQ; maintainer Temkin236\)$/);
  });

  it("reuses the token and caches responses", async () => {
    const up = fakeUpstream(() => jsonRes(200, TAFSIRS));
    const client = new QuranFoundationClient(CONFIG, { fetchImpl: up.impl, backoffMs: 0 });
    await client.get("/content/api/v4/resources/tafsirs");
    await client.get("/content/api/v4/resources/tafsirs");
    await client.get("/content/api/v4/chapters");
    expect(up.tokenCount()).toBe(1);
    expect(up.calls.filter((c) => c.url.includes("/resources/tafsirs"))).toHaveLength(1);
  });

  it("gets a new token once after a 401", async () => {
    let first = true;
    const up = fakeUpstream(() => {
      if (first) {
        first = false;
        return new Response("", { status: 401 });
      }
      return jsonRes(200, TAFSIRS);
    });
    const client = new QuranFoundationClient(CONFIG, { fetchImpl: up.impl, backoffMs: 0 });
    await client.get("/content/api/v4/resources/tafsirs");
    expect(up.tokenCount()).toBe(2);
  });

  it("raises a typed error for a 403 (missing scope)", async () => {
    const up = fakeUpstream(() => new Response("", { status: 403 }));
    const client = new QuranFoundationClient(CONFIG, { fetchImpl: up.impl, backoffMs: 0 });
    await expect(client.get("/content/api/v4/chapters")).rejects.toMatchObject({ status: 403 });
  });
});

describe("content parsing", () => {
  it("lists tafsirs and falls back to English when the language has none", () => {
    const list = parseTafsirList(TAFSIRS);
    expect(list.map((t) => t.id)).toEqual([169, 16]);
    expect(tafsirsFor(list, "ar").list[0].id).toBe(16);
    expect(tafsirsFor(list, "am")).toMatchObject({ fallback: true, list: [{ id: 169 }] });
  });

  it("fetches tafsir by ayah from the documented path", async () => {
    const up = fakeUpstream((path) => {
      if (path === "/content/api/v4/resources/tafsirs") return jsonRes(200, TAFSIRS);
      if (path === "/content/api/v4/tafsirs/169/by_ayah/2:255")
        return jsonRes(200, { tafsir: { resource_name: "Ibn Kathir (Abridged)", text: "<p>Ayat al-Kursi.</p><p>Second.</p>" } });
      return new Response("", { status: 404 });
    });
    const client = new QuranFoundationClient(CONFIG, { fetchImpl: up.impl, backoffMs: 0 });
    const t = await getTafsir(client, "2:255", "en");
    expect(t?.paragraphs).toEqual(["Ayat al-Kursi.", "Second."]);
    expect(t?.resource.name).toBe("Ibn Kathir (Abridged)");
    expect(t?.languageFallback).toBe(false);
  });

  it("only keeps hadith that carry a collection and number", () => {
    const parsed = parseHadiths(
      {
        has_more: false,
        hadiths: [
          { collection: "bukhari", hadith_number: "5010", hadith: [{ lang: "en", body: "<p>Text</p>", grades: [{ grade: "Sahih", graded_by: "Al-Bukhari" }] }] },
          { collection: "", hadith_number: "1", hadith: [{ lang: "en", body: "No source" }] },
          { collection: "muslim", hadith_number: "810", hadith: [] },
        ],
      },
      "en",
    );
    expect(parsed.items).toHaveLength(1);
    expect(parsed.items[0]).toMatchObject({ collection: "bukhari", hadithNumber: "5010", grades: [{ grade: "Sahih", gradedBy: "Al-Bukhari" }] });
  });

  it("asks for hadith by ayah from the documented path", async () => {
    const up = fakeUpstream((path, url) => {
      expect(path).toBe("/content/api/v4/hadith_references/by_ayah/2:255/hadiths");
      expect(url.searchParams.get("language")).toBe("en");
      return jsonRes(200, { hadiths: [], has_more: false });
    });
    const client = new QuranFoundationClient(CONFIG, { fetchImpl: up.impl, backoffMs: 0 });
    expect((await getHadiths(client, "2:255", "am")).items).toEqual([]);
  });
});
