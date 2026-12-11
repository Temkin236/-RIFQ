/** Remove Arabic diacritics/Quranic marks and unify letter variants for search. */
export function normalizeArabic(s: string): string {
  return s
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
    .replace(/[\u0622\u0623\u0625\u0671]/g, "\u0627")
    .replace(/\u0649/g, "\u064A")
    .replace(/\u0629/g, "\u0647");
}

const STOP = new Set(
  (
    "a an and are as at be by for from has have he her his i in is it its of on or our she so that the their them they this to was we were what which who will with you your " +
    "about does do did say says said quran verse verses surah tell me explain please mean meaning teach teaches us how why when where can could would should into upon unto " +
    "simple simply words easy plain language short briefly detail understand give list show "+
    "في من على إلى عن ما ماذا هل هو هي التي الذي أن إن كان قال يقول القرآن اية آية سورة " +
    "ስለ ምን ነው እና ላይ ውስጥ ወደ ከ ቁርኣን አንቀጽ ሱራ ይላል"
  ).split(/\s+/),
);

/**
 * Tokenizer shared by indexing and querying. Handles Latin, Ethiopic and Arabic scripts.
 * English tokens get a light suffix strip so "patient"/"patience" and "believers"/"believer" meet.
 */
export function tokenize(s: string): string[] {
  const out: string[] = [];
  for (const raw of s.toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u)) {
    if (!raw || STOP.has(raw)) continue;
    let t = raw;
    if (/^[a-z]+$/.test(t)) {
      if (t.length < 3) continue;
      t = t.replace(/(ingly|edly|ness|ment|ings|ing|ies|ied|ence|ance|ent|ant|ers|er|ed|es|e|s)$/u, "");
      if (t.length < 3) t = raw;
    } else if (/^[؀-ۿ]+$/.test(t)) {
      t = stemArabic(t);
      if (t.length < 2) continue;
    } else if (/^[ሀ-፿]+$/.test(t)) {
      // Ethiopic: Amharic attaches prepositions and suffixes to words and spells homophones
      // several ways, so we index a vowel-insensitive skeleton plus its character bigrams.
      const sk = ethiopicSkeleton(t);
      if (sk.length >= 2) {
        out.push(`am:${sk}`);
        for (let i = 0; i < sk.length - 1; i++) out.push(`am2:${sk.slice(i, i + 2)}`);
      }
      continue;
    }
    out.push(t);
  }
  return out;
}

/** Light Arabic stemmer: strips conjunction/preposition + article prefixes and common suffixes. */
export function stemArabic(w: string): string {
  let t = w;
  if (t.length > 4 && /^[وف]/.test(t)) t = t.slice(1);
  const pre = t.match(/^(بال|كال|فال|وال|لل|ال)/);
  if (pre && t.length - pre[0].length >= 2) t = t.slice(pre[0].length);
  const suf = t.match(/(ون|ين|ات|ها|هم|كم|نا|ه)$/);
  if (suf && t.length - suf[0].length >= 3) t = t.slice(0, -suf[0].length);
  return t;
}

/** Map each Ethiopic syllable to its consonant (first-order form) and merge homophone rows. */
export function ethiopicSkeleton(w: string): string {
  const HOMOPHONE: Record<number, number> = { 0x1210: 0x1200, 0x1280: 0x1200, 0x1220: 0x1230, 0x12d0: 0x12a0, 0x1340: 0x1338 };
  let out = "";
  for (const ch of w) {
    const cp = ch.codePointAt(0)!;
    if (cp < 0x1200 || cp > 0x137f) continue;
    let base = cp - ((cp - 0x1200) % 8);
    base = HOMOPHONE[base] ?? base;
    if (base === 0x12a0 && out.length > 0) continue; // glottal vowel carriers inside words are spelled inconsistently
    out += String.fromCodePoint(base);
  }
  // Drop common one-letter prepositions in front (በ, ለ, ከ, የ) when the word is long enough.
  if (out.length > 3 && /^[በለከየ]/u.test(out)) out = out.slice(1);
  return out;
}
