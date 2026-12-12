import { describe, expect, it } from "vitest";
import { ALL_LESSONS, LETTERS, letterForms, PATHS, quizOptions } from "@/lib/learn/curriculum";
import { mergeLearn, sanitizeLearn } from "@/lib/learn/store";
import { isCurrent, toRow, validateDraft, type Draft } from "@/lib/community/types";
import { getSurahMeta } from "@/lib/quran/meta";

describe("learn curriculum", () => {
  it("has the 28 letters exactly once", () => {
    expect(LETTERS).toHaveLength(28);
    expect(new Set(LETTERS.map((l) => l.ch)).size).toBe(28);
    const inLessons = PATHS.find((p) => p.id === "letters")!.lessons.flatMap((l) => (l.kind === "letters" ? l.letters : []));
    expect(new Set(inLessons).size).toBe(28);
  });
  it("only non-joining letters lack initial and medial forms", () => {
    const nonJoining = LETTERS.filter((l) => !l.joins).map((l) => l.ch).join("");
    expect(nonJoining).toBe("ادذرزو");
    expect(letterForms(LETTERS[1]).medial).toBe("ـبـ");
    expect(letterForms(LETTERS[0]).initial).toBeUndefined();
  });
  it("quiz options contain the answer and four distinct letters", () => {
    for (let i = 0; i < 28; i++) {
      const o = quizOptions(i);
      expect(o).toHaveLength(4);
      expect(new Set(o).size).toBe(4);
      expect(o).toContain(i);
    }
  });
  it("lesson ids are unique and reading lessons point at real surahs", () => {
    expect(new Set(ALL_LESSONS.map((l) => l.id)).size).toBe(ALL_LESSONS.length);
    for (const l of ALL_LESSONS) if (l.kind === "reading") expect(getSurahMeta(l.surah)).toBeTruthy();
  });
  it("sanitizes and merges progress", () => {
    const s = sanitizeLearn({ completed: { "letters-1": 5, "bad key": 1 }, practiced: { "1:1": 3, x: 2 }, quiz: { "letters-1": 2 } });
    expect(s.completed).toEqual({ "letters-1": 5 });
    expect(s.practiced).toEqual({ "1:1": 3 });
    expect(s.quiz).toEqual({});
    const m = mergeLearn(s, [
      { lesson_id: "letters-2", status: "completed", completed_at: "2026-01-01T00:00:00Z" },
      { lesson_id: "letters-3", status: "started", completed_at: null },
    ]);
    expect(Object.keys(m.completed).sort()).toEqual(["letters-1", "letters-2"]);
  });
});

describe("community submissions", () => {
  const base: Draft = { kind: "event", title: "Quran circle", description: "A weekly Quran reading circle for beginners.", starts_at: "2027-01-10T18:00", ends_at: "", location: "Community centre", is_online: false, organizer: "", accessibility: ["sign_language"] };
  it("accepts a valid draft and always submits as pending", () => {
    expect(validateDraft(base)).toEqual({});
    const row = toRow(base, "u1");
    expect(row.status).toBe("pending");
    expect(row.created_by).toBe("u1");
    expect(row.accessibility).toEqual({ sign_language: true });
  });
  it("rejects short text, bad dates and missing locations", () => {
    expect(validateDraft({ ...base, title: "Hi" }).title).toBe(true);
    expect(validateDraft({ ...base, description: "short" }).description).toBe(true);
    expect(validateDraft({ ...base, starts_at: "" }).starts_at).toBe(true);
    expect(validateDraft({ ...base, ends_at: "2027-01-09T18:00" }).ends_at).toBe(true);
    expect(validateDraft({ ...base, location: "" }).location).toBe(true);
    expect(validateDraft({ ...base, location: "", is_online: true }).location).toBeUndefined();
  });
  it("drops unknown accessibility keys", () => {
    expect(toRow({ ...base, accessibility: ["sign_language", "hack" as never] }, "u").accessibility).toEqual({ sign_language: true });
  });
  it("keeps upcoming events and recent announcements", () => {
    const now = Date.parse("2027-01-10T00:00:00Z");
    expect(isCurrent({ kind: "event", starts_at: "2027-01-11T00:00:00Z", ends_at: null }, now)).toBe(true);
    expect(isCurrent({ kind: "event", starts_at: "2027-01-01T00:00:00Z", ends_at: null }, now)).toBe(false);
    expect(isCurrent({ kind: "announcement", starts_at: "2026-12-25T00:00:00Z", ends_at: null }, now)).toBe(true);
  });
});

describe("letter articulation and passage search data", () => {
  it("gives every one of the 28 letters a place of articulation", async () => {
    const { LETTERS, PLACE_OF, PLACES } = await import("@/lib/learn/curriculum");
    for (const l of LETTERS) expect(PLACES).toContain(PLACE_OF[l.ch]);
  });
  it("points well-known passage names at real verses", async () => {
    const { PASSAGES } = await import("@/lib/quran/passages");
    const { isValidRef } = await import("@/lib/quran/meta");
    for (const p of PASSAGES) expect(isValidRef(p.s, p.a)).toBe(true);
  });
});
