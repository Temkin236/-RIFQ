/** RIFQ Quiz & Trivia: shared shapes (client and server). */

export type L3 = { en: string; am: string; ar: string };

export const CATEGORIES = [
  "quran",
  "hadith",
  "prophets",
  "seerah",
  "fundamentals",
  "pillars",
  "adhkar",
  "ramadan",
  "history",
  "vocabulary",
] as const;
export type Category = (typeof CATEGORIES)[number];
export const isCategory = (v: unknown): v is Category => typeof v === "string" && (CATEGORIES as readonly string[]).includes(v);

export const MODES = ["daily", "quick", "learn", "challenge", "quran", "hadith", "review"] as const;
export type QuizMode = (typeof MODES)[number];
export const isMode = (v: unknown): v is QuizMode => typeof v === "string" && (MODES as readonly string[]).includes(v);

export type Difficulty = 1 | 2 | 3;

export interface QuizSource {
  /** data: computed from the verified Quran dataset. reviewed: a human-reviewed question record. */
  kind: "data" | "reviewed";
  label: string;
  /** A Quran verse ("2:255") or hadith reference the question relies on. */
  ref?: string;
  href?: string;
}

interface Base {
  id: string;
  category: Category;
  difficulty: Difficulty;
  prompt: L3;
  explanation: L3;
  source: QuizSource;
  /** Who wrote / reviewed it. Generated questions name the dataset instead of a person. */
  author: string;
  reviewer?: string;
  verification: "verified-data" | "reviewed";
}

export type Option = { id: string; label: L3 };

export type Question =
  | (Base & { type: "mcq"; options: Option[]; answer: string })
  | (Base & { type: "true_false"; answer: boolean })
  | (Base & { type: "match"; pairs: { left: L3; right: L3 }[] })
  | (Base & { type: "order"; items: Option[] /* in the correct order */ })
  | (Base & {
      type: "identify_ref";
      verse: { ar: string; en: string; am: string; ref: string };
      options: Option[];
      answer: string;
    });

export type QuestionType = Question["type"];

/** What the player submits for each question type. */
export type Response =
  | { type: "mcq" | "identify_ref"; choice: string }
  | { type: "true_false"; choice: boolean }
  | { type: "match"; choice: number[] /* for each left, index of chosen right */ }
  | { type: "order"; choice: string[] /* option ids in submitted order */ }
  | { type: "timeout" };

export function isCorrect(q: Question, r: Response): boolean {
  if (r.type === "timeout") return false;
  switch (q.type) {
    case "mcq":
    case "identify_ref":
      return r.type === q.type && r.choice === q.answer;
    case "true_false":
      return r.type === "true_false" && r.choice === q.answer;
    case "match":
      return r.type === "match" && r.choice.length === q.pairs.length && r.choice.every((c, i) => c === i);
    case "order":
      return r.type === "order" && r.choice.length === q.items.length && r.choice.every((id, i) => id === q.items[i].id);
  }
}

export const pick = (l: L3, lang: string) => (lang === "am" ? l.am : lang === "ar" ? l.ar : l.en);
