import { JUZ, SURAHS } from "@/lib/quran/meta";
import type { SurahMeta } from "@/lib/quran/types";
import type { Category, Difficulty, L3, Option, Question } from "./types";

/**
 * Quran Knowledge questions computed from RIFQ's verified Quran dataset (surah order, names,
 * verse counts, juz boundaries, and verified verse text). Nothing here is written by AI or by
 * hand: every fact comes from the dataset built by scripts/build-quran-data.mjs, and every
 * question names that source. Sessions are deterministic for a seed, so a daily challenge is the
 * same for everyone on the same date.
 */

export const DATA_SOURCE = "RIFQ verified Quran dataset (QuranEnc Uthmani text, Tanzil metadata)";

/** Mulberry32: small deterministic PRNG. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const seedOf = (s: string) => {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
  return h >>> 0;
};

type R = () => number;
const int = (r: R, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
function shuffle<T>(r: R, a: T[]): T[] {
  const out = [...a];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
function sample<T>(r: R, pool: T[], k: number, not: (x: T) => boolean = () => false): T[] {
  return shuffle(r, pool.filter((x) => !not(x))).slice(0, k);
}

const num = (n: number): L3 => ({ en: String(n), am: String(n), ar: new Intl.NumberFormat("ar-EG").format(n) });
const name = (s: SurahMeta): L3 => ({ en: `${s.nameTr} (${s.nameEn})`, am: s.nameTr, ar: s.nameAr });
const nm = (s: SurahMeta) => ({ en: s.nameTr, am: s.nameTr, ar: s.nameAr });
const fill = (t: L3, v: Record<string, L3 | number>): L3 => {
  const out = { ...t };
  for (const lang of ["en", "am", "ar"] as const) {
    out[lang] = t[lang].replace(/\{(\w+)\}/g, (m, k: string) => {
      const x = v[k];
      if (x === undefined) return m;
      return typeof x === "number" ? num(x)[lang] : x[lang];
    });
  }
  return out;
};

const T = {
  byNumberQ: { en: "Which surah is number {n} in the order of the Mushaf?", am: "በሙስሐፍ ቅደም ተከተል {n}ኛው ሱራ የትኛው ነው?", ar: "ما السورة رقم {n} في ترتيب المصحف؟" },
  byNumberE: { en: "Surah {name} is surah {n} of 114. It has {v} verses.", am: "ሱረቱ {name} ከ114 ሱራዎች {n}ኛው ነው። {v} አንቀጾች አሉት።", ar: "سورة {name} هي السورة {n} من ١١٤، وعدد آياتها {v}." },
  countQ: { en: "How many verses does Surah {name} have?", am: "ሱረቱ {name} ስንት አንቀጾች አሉት?", ar: "كم عدد آيات سورة {name}؟" },
  countE: { en: "Surah {name} (surah {n}) has {v} verses in the standard Kufan count used by this dataset.", am: "ሱረቱ {name} (ሱራ {n}) በዚህ መረጃ በሚጠቀመው የኩፋ አቆጣጠር {v} አንቀጾች አሉት።", ar: "لسورة {name} (السورة {n}) {v} آية في العدّ الكوفي المعتمد في هذه البيانات." },
  tfQ: { en: "True or false: Surah {name} has {k} verses.", am: "እውነት ወይስ ሐሰት፦ ሱረቱ {name} {k} አንቀጾች አሉት።", ar: "صواب أم خطأ: عدد آيات سورة {name} هو {k}." },
  orderQ: { en: "Put these surahs in the order they appear in the Mushaf, first to last.", am: "እነዚህን ሱራዎች በሙስሐፍ ውስጥ በሚገኙበት ቅደም ተከተል ከመጀመሪያው እስከ መጨረሻው አስቀምጡ።", ar: "رتّب هذه السور كما وردت في المصحف، من الأولى إلى الأخيرة." },
  orderE: { en: "In the Mushaf: {list}.", am: "በሙስሐፍ ውስጥ፦ {list}።", ar: "في المصحف: {list}." },
  matchQ: { en: "Match each surah with its number in the Mushaf.", am: "እያንዳንዱን ሱራ በሙስሐፍ ካለው ቁጥሩ ጋር አዛምዱ።", ar: "صِل كل سورة برقمها في المصحف." },
  matchE: { en: "{list}.", am: "{list}።", ar: "{list}." },
  juzQ: { en: "In which juz does Surah {name} begin?", am: "ሱረቱ {name} የሚጀምረው በየትኛው ጁዝ ነው?", ar: "في أي جزء تبدأ سورة {name}؟" },
  juzE: { en: "Surah {name} begins in juz {j}.", am: "ሱረቱ {name} የሚጀምረው በጁዝ {j} ነው።", ar: "تبدأ سورة {name} في الجزء {j}." },
  juzOpt: { en: "Juz {j}", am: "ጁዝ {j}", ar: "الجزء {j}" },
  identQ: { en: "Which surah is this verse from?", am: "ይህ አንቀጽ ከየትኛው ሱራ ነው?", ar: "من أي سورة هذه الآية؟" },
  identE: { en: "This is verse {a} of Surah {name} ({ref}).", am: "ይህ የሱረቱ {name} አንቀጽ {a} ነው ({ref})።", ar: "هذه الآية {a} من سورة {name} ({ref})." },
} satisfies Record<string, L3>;

const base = (id: string, category: Category, difficulty: Difficulty, ref?: string) => ({
  id,
  category,
  difficulty,
  source: { kind: "data" as const, label: DATA_SOURCE, ref, href: ref ? `/quran/${ref.split(":")[0]}?ayah=${ref.split(":")[1]}` : undefined },
  author: "Generated from the verified dataset",
  verification: "verified-data" as const,
});

/** Larger, later surahs are harder to place. */
const diffOfSurah = (s: SurahMeta): Difficulty => (s.id <= 2 || s.id >= 108 ? 1 : s.id <= 20 || s.id >= 78 ? 2 : 3);

function byNumber(r: R, d?: Difficulty): Question {
  const pool = d ? SURAHS.filter((s) => diffOfSurah(s) === d) : SURAHS;
  const s = pool[int(r, 0, pool.length - 1)];
  const wrong = sample(r, SURAHS, 3, (x) => x.id === s.id || Math.abs(x.id - s.id) > 12);
  const options: Option[] = shuffle(r, [s, ...wrong]).map((x) => ({ id: `s${x.id}`, label: name(x) }));
  return {
    ...base(`qn-${s.id}`, "quran", diffOfSurah(s), `${s.id}:1`),
    type: "mcq",
    prompt: fill(T.byNumberQ, { n: s.id }),
    options,
    answer: `s${s.id}`,
    explanation: fill(T.byNumberE, { name: nm(s), n: s.id, v: s.verses }),
  };
}

function countOptions(r: R, v: number): number[] {
  const set = new Set([v]);
  const spread = Math.max(3, Math.round(v * 0.25));
  while (set.size < 4) {
    const c = v + int(r, -spread, spread);
    if (c >= 3 && c <= 286) set.add(c);
  }
  return shuffle(r, [...set]);
}

function verseCount(r: R, d?: Difficulty): Question {
  const pool = d ? SURAHS.filter((s) => diffOfSurah(s) === d) : SURAHS;
  const s = pool[int(r, 0, pool.length - 1)];
  return {
    ...base(`qc-${s.id}`, "quran", diffOfSurah(s), `${s.id}:${s.verses}`),
    type: "mcq",
    prompt: fill(T.countQ, { name: nm(s) }),
    options: countOptions(r, s.verses).map((n) => ({ id: `n${n}`, label: num(n) })),
    answer: `n${s.verses}`,
    explanation: fill(T.countE, { name: nm(s), n: s.id, v: s.verses }),
  };
}

function verseCountTF(r: R, d?: Difficulty): Question {
  const pool = d ? SURAHS.filter((s) => diffOfSurah(s) === d) : SURAHS;
  const s = pool[int(r, 0, pool.length - 1)];
  const truth = r() < 0.5;
  const k = truth ? s.verses : countOptions(r, s.verses).find((n) => n !== s.verses)!;
  return {
    ...base(`qt-${s.id}-${k}`, "quran", diffOfSurah(s), `${s.id}:${s.verses}`),
    type: "true_false",
    prompt: fill(T.tfQ, { name: nm(s), k }),
    answer: truth,
    explanation: fill(T.countE, { name: nm(s), n: s.id, v: s.verses }),
  };
}

const joinL3 = (parts: L3[], sep: L3): L3 => ({ en: parts.map((p) => p.en).join(sep.en), am: parts.map((p) => p.am).join(sep.am), ar: parts.map((p) => p.ar).join(sep.ar) });
const SEP = { en: ", ", am: "፣ ", ar: "، " };

function order(r: R, d?: Difficulty): Question {
  const span = d === 1 ? 40 : d === 3 ? 8 : 20;
  const start = int(r, 1, 114 - span);
  const picked = sample(r, SURAHS.slice(start - 1, start - 1 + span), 4).sort((a, b) => a.id - b.id);
  const listed = picked.map((s) => fill({ en: "{n}. {name}", am: "{n}. {name}", ar: "{n}. {name}" }, { n: s.id, name: nm(s) }));
  return {
    ...base(`qo-${picked.map((s) => s.id).join("-")}`, "quran", d ?? 2),
    type: "order",
    prompt: T.orderQ,
    items: picked.map((s) => ({ id: `s${s.id}`, label: name(s) })),
    explanation: fill(T.orderE, { list: joinL3(listed, SEP) }),
  };
}

function match(r: R, d?: Difficulty): Question {
  const pool = d ? SURAHS.filter((s) => diffOfSurah(s) === d) : SURAHS;
  const picked = sample(r, pool, 3);
  const listed = picked.map((s) => fill({ en: "{name} is {n}", am: "{name} {n}ኛ ነው", ar: "{name} رقمها {n}" }, { n: s.id, name: nm(s) }));
  return {
    ...base(`qm-${picked.map((s) => s.id).join("-")}`, "quran", d ?? 2),
    type: "match",
    prompt: T.matchQ,
    pairs: picked.map((s) => ({ left: name(s), right: num(s.id) })),
    explanation: fill(T.matchE, { list: joinL3(listed, SEP) }),
  };
}

/** Juz containing the first verse of a surah (lexicographic chapter:verse comparison). */
export function juzOfSurah(id: number): number {
  const le = (c1: number, v1: number, c2: number, v2: number) => c1 < c2 || (c1 === c2 && v1 <= v2);
  return JUZ.find((j) => le(j.start.chapter, j.start.verse, id, 1) && le(id, 1, j.end.chapter, j.end.verse))!.juz;
}

function juz(r: R, d?: Difficulty): Question {
  const pool = d ? SURAHS.filter((s) => diffOfSurah(s) === d) : SURAHS;
  const s = pool[int(r, 0, pool.length - 1)];
  const j = juzOfSurah(s.id);
  const set = new Set([j]);
  while (set.size < 4) {
    const c = j + int(r, -3, 3);
    if (c >= 1 && c <= 30) set.add(c);
  }
  return {
    ...base(`qj-${s.id}`, "quran", diffOfSurah(s), `${s.id}:1`),
    type: "mcq",
    prompt: fill(T.juzQ, { name: nm(s) }),
    options: shuffle(r, [...set]).map((x) => ({ id: `j${x}`, label: fill(T.juzOpt, { j: x }) })),
    answer: `j${j}`,
    explanation: fill(T.juzE, { name: nm(s), j }),
  };
}

export type VerseText = { ar: string; en: string; am: string };

/** Quran Challenge: identify the surah of a verified verse. The verse text comes from the dataset. */
export function identifyVerse(r: R, verse: VerseText & { s: number; n: number }): Question {
  const s = SURAHS[verse.s - 1];
  const ref = `${verse.s}:${verse.n}`;
  const wrong = sample(r, SURAHS, 3, (x) => x.id === s.id || Math.abs(x.id - s.id) > 10);
  return {
    ...base(`qi-${ref}`, "quran", s.id >= 78 ? 1 : 2, ref),
    type: "identify_ref",
    prompt: T.identQ,
    verse: { ar: verse.ar, en: verse.en, am: verse.am, ref },
    options: shuffle(r, [s, ...wrong]).map((x) => ({ id: `s${x.id}`, label: name(x) })),
    answer: `s${s.id}`,
    explanation: fill(T.identE, { a: verse.n, name: nm(s), ref: { en: ref, am: ref, ar: ref } }),
  };
}

/** Picks verses for the Quran Challenge: short surahs (juz 30) suit identification best. */
export function pickChallengeVerses(r: R, k: number): [number, number][] {
  const short = SURAHS.filter((s) => s.id >= 78);
  return sample(r, short, k).map((s) => [s.id, int(r, 1, s.verses)]);
}

const GENERATORS = [byNumber, verseCount, verseCountTF, order, match, juz];

/** A session of k data questions, varied in type, unique by id. */
export function generateSession(seed: number, k: number, difficulty?: Difficulty): Question[] {
  const r = rng(seed);
  const out: Question[] = [];
  const seen = new Set<string>();
  let guard = 0;
  while (out.length < k && guard++ < k * 20) {
    const g = GENERATORS[(out.length + int(r, 0, GENERATORS.length - 1)) % GENERATORS.length];
    const q = g(r, difficulty);
    if (seen.has(q.id)) continue;
    // A session of two or more always mixes at least two question types.
    if (k > 1 && out.length === k - 1 && out.every((x) => x.type === q.type)) continue;
    seen.add(q.id);
    out.push(q);
  }
  return out;
}
