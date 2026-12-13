import { describe, expect, it } from "vitest";
import { SURAHS } from "@/lib/quran/meta";
import { generateSession, identifyVerse, juzOfSurah, rng, seedOf } from "@/lib/quiz/generate";
import { sanitizeQuizLocal, suggestTopics } from "@/lib/quiz/store";
import { isCorrect, type Question } from "@/lib/quiz/types";
import { validateQuestion, type DbQuestionRow } from "@/lib/quiz/validate";

const surahNo = (id: string) => Number(id.slice(1));

describe("quiz generators (verified dataset)", () => {
  const qs = Array.from({ length: 40 }, (_, i) => generateSession(i + 1, 10)).flat();

  it("covers every generated type and keeps ids unique within a session", () => {
    expect(new Set(qs.map((q) => q.type))).toEqual(new Set(["mcq", "true_false", "order", "match"]));
    for (let s = 1; s <= 40; s++) {
      const one = generateSession(s, 10);
      expect(one).toHaveLength(10);
      expect(new Set(one.map((q) => q.id)).size).toBe(10);
    }
  });

  it("states only facts that match the dataset", () => {
    for (const q of qs) {
      expect(q.source.kind).toBe("data");
      expect(q.verification).toBe("verified-data");
      expect(q.prompt.en && q.prompt.am && q.prompt.ar).toBeTruthy();
      expect(q.explanation.en && q.explanation.am && q.explanation.ar).toBeTruthy();
      if (q.type === "mcq" && q.id.startsWith("qn-")) {
        const n = Number(q.id.slice(3));
        expect(surahNo(q.answer)).toBe(n);
        expect(q.options).toHaveLength(4);
      }
      if (q.type === "mcq" && q.id.startsWith("qc-")) {
        const s = SURAHS[Number(q.id.slice(3)) - 1];
        expect(q.answer).toBe(`n${s.verses}`);
        expect(new Set(q.options.map((o) => o.id)).size).toBe(4);
      }
      if (q.type === "true_false") {
        const [, id, k] = q.id.split("-").map(Number);
        expect(q.answer).toBe(SURAHS[id - 1].verses === k);
      }
      if (q.type === "order") {
        const ids = q.items.map((i) => surahNo(i.id));
        expect(ids).toEqual([...ids].sort((a, b) => a - b));
      }
      if (q.type === "match") for (const p of q.pairs) expect(p.left.ar).toBe(SURAHS[Number(p.right.en) - 1].nameAr);
    }
  });

  it("finds the juz each surah begins in", () => {
    expect(juzOfSurah(1)).toBe(1);
    expect(juzOfSurah(2)).toBe(1);
    expect(juzOfSurah(18)).toBe(15);
    expect(juzOfSurah(36)).toBe(22);
    expect(juzOfSurah(67)).toBe(29);
    expect(juzOfSurah(78)).toBe(30);
    expect(juzOfSurah(114)).toBe(30);
  });

  it("is deterministic for a seed (same daily challenge for everyone)", () => {
    const a = generateSession(seedOf("daily:2026-12-13"), 4);
    const b = generateSession(seedOf("daily:2026-12-13"), 4);
    expect(a).toEqual(b);
    expect(generateSession(seedOf("daily:2026-12-14"), 4)).not.toEqual(a);
  });

  it("uses the verse it is given and asks for its surah", () => {
    const q = identifyVerse(rng(1), { s: 112, n: 1, ar: "AR", en: "EN", am: "AM" });
    expect(q.type).toBe("identify_ref");
    if (q.type !== "identify_ref") return;
    expect(q.verse).toEqual({ ar: "AR", en: "EN", am: "AM", ref: "112:1" });
    expect(q.answer).toBe("s112");
    expect(q.source.href).toBe("/quran/112?ayah=1");
  });
});

describe("answer checking", () => {
  const mcq = generateSession(3, 10).find((q) => q.type === "mcq") as Extract<Question, { type: "mcq" }>;
  it("checks each type", () => {
    const order: Question = { ...mcq, type: "order", items: [{ id: "a", label: mcq.prompt }, { id: "b", label: mcq.prompt }] } as Question;
    expect(isCorrect(order, { type: "order", choice: ["a", "b"] })).toBe(true);
    expect(isCorrect(order, { type: "order", choice: ["b", "a"] })).toBe(false);
    const match: Question = { ...mcq, type: "match", pairs: [{ left: mcq.prompt, right: mcq.prompt }, { left: mcq.prompt, right: mcq.prompt }] } as Question;
    expect(isCorrect(match, { type: "match", choice: [0, 1] })).toBe(true);
    expect(isCorrect(match, { type: "match", choice: [1, 0] })).toBe(false);
    const tf: Question = { ...mcq, type: "true_false", answer: false } as Question;
    expect(isCorrect(tf, { type: "true_false", choice: false })).toBe(true);
    expect(isCorrect(tf, { type: "timeout" })).toBe(false);
  });
});

describe("reviewed questions from the database", () => {
  const row: DbQuestionRow = {
    id: "1",
    category: "pillars",
    type: "mcq",
    difficulty: 1,
    languages: ["en"],
    body: {
      prompt: { en: "Test prompt" },
      explanation: { en: "Test explanation" },
      options: [
        { id: "a", label: { en: "A" } },
        { id: "b", label: { en: "B" } },
      ],
      answer: "a",
    },
    source_kind: "reference",
    source_ref: "Test reference",
    source_url: null,
    author: "Tester",
    reviewer_name: "Reviewer",
    claim_kind: "fact",
  };
  it("accepts a well-formed record and falls back to English for missing languages", () => {
    const q = validateQuestion(row)!;
    expect(q.verification).toBe("reviewed");
    expect(q.reviewer).toBe("Reviewer");
    expect(q.prompt.am).toBe("Test prompt");
  });
  it("drops malformed or unreviewed records", () => {
    expect(validateQuestion({ ...row, reviewer_name: null })).toBeNull();
    expect(validateQuestion({ ...row, body: { ...(row.body as object), answer: "z" } })).toBeNull();
    expect(validateQuestion({ ...row, category: "piety" })).toBeNull();
    expect(validateQuestion({ ...row, type: "identify_ref" })).toBeNull();
    expect(validateQuestion({ ...row, body: { prompt: { en: "x".repeat(700) }, explanation: { en: "e" }, answer: true }, type: "true_false" })).toBeNull();
  });
});

describe("private quiz history", () => {
  it("sanitises storage and suggests topics without judging", () => {
    const s = sanitizeQuizLocal({
      attempts: [{ mode: "quick", category: "quran", total: 5, correct: 9, day: "2026-12-13", t: 1 }],
      byCategory: { quran: { attempted: 10, correct: 9 }, pillars: { attempted: 4, correct: 1 }, seerah: { attempted: 2, correct: 0 } },
      daily: { "2026-12-13": 4, bad: 3 },
    });
    expect(s.attempts).toEqual([]);
    expect(s.daily).toEqual({ "2026-12-13": 4 });
    expect(suggestTopics(s)).toEqual(["pillars", "quran"]);
  });
});

describe("session mix", () => {
  it("never serves a session of a single question type", () => {
    for (let s = 1; s <= 500; s++) for (const k of [4, 5]) expect(new Set(generateSession(s, k).map((q) => q.type)).size, `seed ${s} k ${k}`).toBeGreaterThan(1);
  });
});
