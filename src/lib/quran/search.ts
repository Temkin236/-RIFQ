import "server-only";
import index from "@/data/quran/search-index.json";
import { normalizeArabic, tokenize } from "./text";

/** [surah, ayah, english, amharic, arabicSimple] — Arabic is Tanzil Simple, used for search only. */
type Row = [number, number, string, string, string];
const ROWS = index as Row[];

interface Index {
  postings: Map<string, Array<[number, number]>>; // term -> [docIdx, tf]
  docLen: Float32Array;
  avgLen: number;
}

let built: Index | null = null;

function build(): Index {
  const postings = new Map<string, Array<[number, number]>>();
  const docLen = new Float32Array(ROWS.length);
  let total = 0;
  ROWS.forEach((row, i) => {
    const terms = [...tokenize(row[2]), ...tokenize(row[3]), ...tokenize(normalizeArabic(row[4]))];
    docLen[i] = terms.length;
    total += terms.length;
    const tf = new Map<string, number>();
    for (const t of terms) tf.set(t, (tf.get(t) ?? 0) + 1);
    for (const [t, c] of tf) {
      let list = postings.get(t);
      if (!list) postings.set(t, (list = []));
      list.push([i, c]);
    }
  });
  return { postings, docLen, avgLen: total / ROWS.length };
}

export interface SearchHit {
  surah: number;
  ayah: number;
  score: number;
}

/** BM25 lexical search across English, Amharic and Arabic text. */
export function searchVerses(query: string, k = 6): SearchHit[] {
  built ??= build();
  const { postings, docLen, avgLen } = built;
  const terms = [...new Set(tokenize(normalizeArabic(query)))];
  if (!terms.length) return [];
  const N = ROWS.length;
  const k1 = 1.4;
  const b = 0.75;
  const scores = new Map<number, number>();
  for (const term of terms) {
    const list = postings.get(term);
    if (!list) continue;
    const idf = Math.log(1 + (N - list.length + 0.5) / (list.length + 0.5));
    for (const [doc, tf] of list) {
      const s = idf * ((tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * docLen[doc]) / avgLen)));
      scores.set(doc, (scores.get(doc) ?? 0) + s);
    }
  }
  return [...scores.entries()]
    .sort((a, b2) => b2[1] - a[1])
    .slice(0, k)
    .map(([doc, score]) => ({ surah: ROWS[doc][0], ayah: ROWS[doc][1], score }));
}

/** Verse text lookup used to build grounded sources. */
export function getIndexedVerse(surah: number, ayah: number) {
  // Rows are in Quran order, so the index of a verse is its global number - 1.
  const row = ROWS.find((r) => r[0] === surah && r[1] === ayah);
  return row ? { en: row[2], am: row[3] } : null;
}
