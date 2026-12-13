import { clientKey, createRateLimiter } from "@/lib/ai/rate-limit";
import { readDbConfig } from "@/lib/hadith/db";
import { USER_AGENT } from "@/lib/identity";
import { loadVerses } from "@/lib/quran/load";
import { generateSession, identifyVerse, pickChallengeVerses, rng, seedOf } from "@/lib/quiz/generate";
import { isCategory, isMode, type Category, type Difficulty, type Question } from "@/lib/quiz/types";
import { validateQuestion, type DbQuestionRow } from "@/lib/quiz/validate";

/**
 * Quiz sessions.
 *   GET /api/quiz?mode=daily&day=2026-12-13
 *   GET /api/quiz?mode=quick|learn|challenge|quran|hadith[&category=…][&difficulty=1-3][&seed=…]
 * Quran Knowledge questions are computed from the verified dataset. Other categories come only
 * from reviewed, published question records; when there are none the session is empty.
 */

const limit = createRateLimiter(60);
const json = (status: number, body: object, cache = "no-store") =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": cache } });

const SIZE = { daily: 5, quick: 5, learn: 5, challenge: 10, quran: 5, hadith: 5 } as const;

async function reviewedQuestions(category: Category, difficulty: Difficulty | undefined, seed: number, k: number): Promise<Question[]> {
  const db = readDbConfig();
  if (!db) return [];
  const p = new URLSearchParams({
    select: "id,category,type,difficulty,languages,body,source_kind,source_ref,source_url,author,reviewer_name,claim_kind",
    status: "eq.approved",
    publication: "eq.published",
    category: `eq.${category}`,
    limit: "200",
  });
  if (difficulty) p.set("difficulty", `eq.${difficulty}`);
  try {
    const res = await fetch(`${db.url}/rest/v1/quiz_questions?${p}`, {
      headers: { apikey: db.key, authorization: `Bearer ${db.key}`, "user-agent": USER_AGENT },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const rows = ((await res.json()) as DbQuestionRow[]).map(validateQuestion).filter((q): q is Question => !!q);
    const r = rng(seed);
    return rows.map((q) => [r(), q] as const).sort((a, b) => a[0] - b[0]).slice(0, k).map(([, q]) => q);
  } catch {
    return [];
  }
}

async function quranChallenge(seed: number, k: number): Promise<Question[]> {
  const r = rng(seed);
  const refs = pickChallengeVerses(r, k);
  const verses = await loadVerses(refs);
  return refs.flatMap(([s, n]) => {
    const v = verses[`${s}:${n}`];
    return v ? [identifyVerse(r, { s, n, ar: v.ar, en: v.en, am: v.am })] : [];
  });
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const mode = url.searchParams.get("mode");
  if (!isMode(mode) || mode === "review") return json(400, { status: "invalid" });
  const cat = url.searchParams.get("category");
  if (cat && !isCategory(cat)) return json(400, { status: "invalid" });
  const d = Number(url.searchParams.get("difficulty"));
  const difficulty = d === 1 || d === 2 || d === 3 ? (d as Difficulty) : undefined;

  const limited = limit(clientKey(request.headers));
  if (!limited.ok) return json(429, { status: "rate_limited" });

  let seed: number;
  let day: string | undefined;
  if (mode === "daily") {
    day = url.searchParams.get("day") ?? "";
    const t = Date.parse(`${day}T12:00:00Z`);
    // The client's local date must be within a day of the server's.
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(t) || Math.abs(t - Date.now()) > 36 * 3600 * 1000) return json(400, { status: "invalid" });
    seed = seedOf(`daily:${day}`);
  } else {
    const raw = url.searchParams.get("seed") ?? "";
    seed = /^\d{1,10}$/.test(raw) ? Number(raw) : seedOf(`${Date.now()}`);
  }

  const k = SIZE[mode];
  const category: Category = mode === "hadith" ? "hadith" : mode === "quran" ? "quran" : cat && isCategory(cat) ? cat : "quran";
  let questions: Question[];
  if (mode === "quran") questions = await quranChallenge(seed, k);
  else if (mode === "daily") {
    // Four dataset questions and one verse to identify; the same set for everyone that day.
    questions = [...generateSession(seed, 4), ...(await quranChallenge(seed ^ 0x9e3779b9, 1))];
  } else if (category === "quran") {
    const extra = await reviewedQuestions("quran", difficulty, seed, 2);
    questions = [...generateSession(seed, k - extra.length, difficulty), ...extra];
  } else questions = await reviewedQuestions(category, difficulty, seed, k);

  return json(200, { status: "ok", mode, category, day, seed, questions }, mode === "daily" ? "public, max-age=3600" : "no-store");
}
