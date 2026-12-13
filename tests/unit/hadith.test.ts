import { describe, expect, it } from "vitest";
import { getRecord, listRecords, publicRecord, readDbConfig, toRecord } from "@/lib/hadith/db";
import { parseByUrn, SourceMismatch } from "@/lib/hadith/source";
import { sanitizeHadithLocal } from "@/lib/hadith/store";
import { parseHadithRef, sunnahUrl } from "@/lib/hadith/types";

const ROW = {
  id: "10000000-0000-0000-0000-000000000001",
  collection: "bukhari",
  hadith_number: "1",
  book_number: "1",
  numbering: "sunnah.com",
  grade: "Sahih",
  graded_by: "Imam al-Bukhari",
  status: "approved" as const,
  needs_scholar_review: true,
  source_url: null,
  reviewed_at: "2026-12-13T00:00:00Z",
  urn_en: 10,
  urn_ar: 20,
  hadith_ayah_links: [{ surah: 2, ayah_from: 255, ayah_to: 255 }],
};

describe("hadith references", () => {
  it("parses references people type", () => {
    expect(parseHadithRef("Bukhari 1")).toEqual({ collection: "bukhari", number: "1" });
    expect(parseHadithRef("Sahih Muslim 2564a")).toEqual({ collection: "muslim", number: "2564a" });
    expect(parseHadithRef("muslim:12")).toEqual({ collection: "muslim", number: "12" });
    expect(parseHadithRef("7")).toEqual({ collection: undefined, number: "7" });
    expect(parseHadithRef("bukhari")).toEqual({ collection: "bukhari", number: undefined });
    expect(parseHadithRef("intentions")).toBeNull();
    expect(parseHadithRef("tirmidhi 5")).toBeNull();
    expect(parseHadithRef("1; drop table")).toBeNull();
  });

  it("maps database rows and never exposes URNs publicly", () => {
    const r = toRecord(ROW)!;
    expect(r.sourceUrl).toBe(sunnahUrl("bukhari", "1"));
    expect(r.verses).toEqual([{ surah: 2, from: 255, to: 255 }]);
    expect(publicRecord(r)).not.toHaveProperty("urnEn");
    expect(toRecord({ ...ROW, collection: "unknown" })).toBeNull();
    expect(toRecord({ ...ROW, hadith_number: "1<script>" })).toBeNull();
  });

  it("asks the database for approved records only, with filters", async () => {
    const calls: { url: string; headers: Record<string, string> }[] = [];
    const fake = (async (url: string, init: RequestInit) => {
      calls.push({ url, headers: init.headers as Record<string, string> });
      return new Response(JSON.stringify([ROW]), { headers: { "content-range": "0-0/1" } });
    }) as unknown as typeof fetch;
    const cfg = { url: "https://db.test", key: "anon" };
    const out = await listRecords(cfg, { collection: "bukhari", number: "1", page: 0, pageSize: 20 }, undefined, fake);
    expect(out.total).toBe(1);
    const u = new URL(calls[0].url);
    expect(u.pathname).toBe("/rest/v1/hadith_records");
    expect(u.searchParams.get("status")).toBe("eq.approved");
    expect(u.searchParams.get("collection")).toBe("eq.bukhari");
    expect(u.searchParams.get("hadith_number")).toBe("eq.1");
    expect(calls[0].headers.authorization).toBe("Bearer anon");

    await listRecords(cfg, { verse: { surah: 2, ayah: 255 }, page: 1, pageSize: 20 }, "user-token", fake);
    const v = new URL(calls[1].url);
    expect(v.searchParams.get("select")).toContain("hadith_ayah_links!inner(");
    expect(v.searchParams.get("hadith_ayah_links.ayah_from")).toBe("lte.255");
    expect(v.searchParams.get("offset")).toBe("20");
    expect(calls[1].headers.authorization).toBe("Bearer user-token");

    await getRecord(cfg, ROW.id, undefined, fake);
    expect(new URL(calls[2].url).searchParams.get("id")).toBe(`eq.${ROW.id}`);
  });

  it("reads database settings only when both values exist", () => {
    expect(readDbConfig({ SUPABASE_URL: "https://x.supabase.co/", SUPABASE_ANON_KEY: "k" })).toEqual({ url: "https://x.supabase.co", key: "k" });
  });
});

describe("hadith source", () => {
  const body = {
    collection: "bukhari",
    hadithNumber: "1",
    hadith: [
      { lang: "en", chapterTitle: "Revelation", body: "<p>English text</p>", grades: [{ graded_by: "Bukhari", grade: "Sahih" }], urn: 10, chapterNumber: "1" },
      { lang: "ar", chapterTitle: "", body: "<p>نص</p>", grades: [], urn: 20, chapterNumber: "1" },
    ],
  };

  it("keeps Arabic and English apart, with grades", () => {
    const t = parseByUrn(body, { collection: "bukhari", hadithNumber: "1" });
    expect(t.english?.paragraphs).toEqual(["English text"]);
    expect(t.english?.grades).toEqual([{ grade: "Sahih", gradedBy: "Bukhari" }]);
    expect(t.arabic?.paragraphs).toEqual(["نص"]);
    expect(t.source).toMatch(/Sunnah\.com/);
  });

  it("refuses a response that is not the reviewed hadith", () => {
    expect(() => parseByUrn(body, { collection: "bukhari", hadithNumber: "2" })).toThrow(SourceMismatch);
    expect(() => parseByUrn({ ...body, collection: "muslim" }, { collection: "bukhari", hadithNumber: "1" })).toThrow(SourceMismatch);
    expect(() => parseByUrn(null, { collection: "bukhari", hadithNumber: "1" })).toThrow(SourceMismatch);
  });
});

describe("hadith bookmarks on the device", () => {
  it("drops corrupted entries", () => {
    const ok = { id: ROW.id, c: "muslim", n: "12", t: 1 };
    const s = sanitizeHadithLocal({ bookmarks: [ok, { id: "x", c: "muslim", n: "1", t: 1 }, { ...ok, c: "fake" }], history: "nope" });
    expect(s.bookmarks).toEqual([ok]);
    expect(s.history).toEqual([]);
  });
});
