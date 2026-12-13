import { isCategory, type L3, type Option, type Question } from "./types";

/**
 * Validates a reviewed question record from the database before it is served. Anything that
 * doesn't match the expected shape exactly is dropped, never "repaired".
 */
type Raw = Record<string, unknown>;
const MAX = 600;
const s = (v: unknown, max = MAX) => typeof v === "string" && v.trim().length > 0 && v.length <= max;

function l3(v: unknown, langs: string[]): L3 | null {
  const o = v as Raw;
  if (!o || typeof o !== "object") return null;
  if (!s(o.en)) return null; // English is the reference language for review
  const out: L3 = { en: o.en as string, am: "", ar: "" };
  for (const k of ["am", "ar"] as const) out[k] = langs.includes(k) && s(o[k]) ? (o[k] as string) : (o.en as string);
  return out;
}
function opts(v: unknown, langs: string[]): Option[] | null {
  if (!Array.isArray(v) || v.length < 2 || v.length > 6) return null;
  const out: Option[] = [];
  for (const x of v as Raw[]) {
    const label = l3(x?.label, langs);
    if (!label || !s(x?.id, 40)) return null;
    out.push({ id: x.id as string, label });
  }
  return new Set(out.map((o) => o.id)).size === out.length ? out : null;
}

export interface DbQuestionRow {
  id: string;
  category: string;
  type: string;
  difficulty: number;
  languages: string[];
  body: unknown;
  source_kind: string;
  source_ref: string;
  source_url: string | null;
  author: string;
  reviewer_name: string | null;
  claim_kind: string;
}

export function validateQuestion(row: DbQuestionRow): Question | null {
  if (!isCategory(row.category) || ![1, 2, 3].includes(row.difficulty) || !s(row.source_ref, 300) || !s(row.reviewer_name ?? "", 120)) return null;
  const langs = Array.isArray(row.languages) ? row.languages : ["en"];
  const b = row.body as Raw;
  if (!b || typeof b !== "object") return null;
  const prompt = l3(b.prompt, langs);
  const explanation = l3(b.explanation, langs);
  if (!prompt || !explanation) return null;
  const base = {
    id: `db-${row.id}`,
    category: row.category,
    difficulty: row.difficulty as 1 | 2 | 3,
    prompt,
    explanation,
    source: {
      kind: "reviewed" as const,
      label: row.source_ref,
      ref: row.source_kind === "quran" && /^\d{1,3}:\d{1,3}$/.test(row.source_ref) ? row.source_ref : undefined,
      href: row.source_url ?? undefined,
    },
    author: row.author,
    reviewer: row.reviewer_name ?? undefined,
    verification: "reviewed" as const,
  };
  switch (row.type) {
    case "mcq": {
      const options = opts(b.options, langs);
      if (!options || !options.some((o) => o.id === b.answer)) return null;
      return { ...base, type: "mcq", options, answer: b.answer as string };
    }
    case "true_false":
      return typeof b.answer === "boolean" ? { ...base, type: "true_false", answer: b.answer } : null;
    case "order": {
      const items = opts(b.items, langs);
      return items ? { ...base, type: "order", items } : null;
    }
    case "match": {
      if (!Array.isArray(b.pairs) || b.pairs.length < 2 || b.pairs.length > 6) return null;
      const pairs = (b.pairs as Raw[]).map((p) => ({ left: l3(p?.left, langs), right: l3(p?.right, langs) }));
      return pairs.every((p) => p.left && p.right) ? { ...base, type: "match", pairs: pairs as { left: L3; right: L3 }[] } : null;
    }
    default:
      // identify_ref questions from the database are not supported yet: their verse must come
      // from the verified dataset, not from a stored body.
      return null;
  }
}
