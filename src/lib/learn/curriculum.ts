/**
 * RIFQ Learn curriculum. Letter names and harakat are standard Arabic orthography. Tajweed
 * summaries describe the widely taught rules of the Hafs 'an 'Asim reading in general terms and
 * are marked for review by a qualified teacher. Reading practice uses verses from the verified
 * Quran dataset only; no Quranic words are typed here.
 */
import { getSurahMeta, surahName } from "@/lib/quran/meta";
export type Letter = { ch: string; name: string; nameAr: string; sound: string; joins: boolean };

export const LETTERS: Letter[] = [
  { ch: "ا", name: "Alif", nameAr: "ألف", sound: "long a / carrier of hamza", joins: false },
  { ch: "ب", name: "Bā'", nameAr: "باء", sound: "b", joins: true },
  { ch: "ت", name: "Tā'", nameAr: "تاء", sound: "t", joins: true },
  { ch: "ث", name: "Thā'", nameAr: "ثاء", sound: "th (as in think)", joins: true },
  { ch: "ج", name: "Jīm", nameAr: "جيم", sound: "j", joins: true },
  { ch: "ح", name: "Ḥā'", nameAr: "حاء", sound: "ḥ (breathy h from the throat)", joins: true },
  { ch: "خ", name: "Khā'", nameAr: "خاء", sound: "kh (as in Scottish loch)", joins: true },
  { ch: "د", name: "Dāl", nameAr: "دال", sound: "d", joins: false },
  { ch: "ذ", name: "Dhāl", nameAr: "ذال", sound: "dh (as in this)", joins: false },
  { ch: "ر", name: "Rā'", nameAr: "راء", sound: "r (rolled)", joins: false },
  { ch: "ز", name: "Zāy", nameAr: "زاي", sound: "z", joins: false },
  { ch: "س", name: "Sīn", nameAr: "سين", sound: "s", joins: true },
  { ch: "ش", name: "Shīn", nameAr: "شين", sound: "sh", joins: true },
  { ch: "ص", name: "Ṣād", nameAr: "صاد", sound: "ṣ (heavy s)", joins: true },
  { ch: "ض", name: "Ḍād", nameAr: "ضاد", sound: "ḍ (heavy d)", joins: true },
  { ch: "ط", name: "Ṭā'", nameAr: "طاء", sound: "ṭ (heavy t)", joins: true },
  { ch: "ظ", name: "Ẓā'", nameAr: "ظاء", sound: "ẓ (heavy dh)", joins: true },
  { ch: "ع", name: "'Ayn", nameAr: "عين", sound: "' (voiced throat sound)", joins: true },
  { ch: "غ", name: "Ghayn", nameAr: "غين", sound: "gh (gargled r)", joins: true },
  { ch: "ف", name: "Fā'", nameAr: "فاء", sound: "f", joins: true },
  { ch: "ق", name: "Qāf", nameAr: "قاف", sound: "q (deep k)", joins: true },
  { ch: "ك", name: "Kāf", nameAr: "كاف", sound: "k", joins: true },
  { ch: "ل", name: "Lām", nameAr: "لام", sound: "l", joins: true },
  { ch: "م", name: "Mīm", nameAr: "ميم", sound: "m", joins: true },
  { ch: "ن", name: "Nūn", nameAr: "نون", sound: "n", joins: true },
  { ch: "ه", name: "Hā'", nameAr: "هاء", sound: "h", joins: true },
  { ch: "و", name: "Wāw", nameAr: "واو", sound: "w / long ū", joins: false },
  { ch: "ي", name: "Yā'", nameAr: "ياء", sound: "y / long ī", joins: true },
];

/**
 * Where each letter is articulated (makhraj), using the standard grouping taught for Hafs
 * recitation. Shown as text so the lesson works without audio; marked for teacher review like
 * the tajweed summaries. Alif is the long vowel from the open mouth and throat; Waw and Ya are
 * listed by their consonant place (as long vowels they also come from that open space).
 */
export const PLACES = ["jawf", "throatDeep", "throatMid", "throatNear", "tongueBack", "tongueMid", "tongueSide", "tongueTipGum", "tongueTipRoots", "tongueTipLower", "tongueTipEdges", "lipTeeth", "lips"] as const;
export type Place = (typeof PLACES)[number];
export const PLACE_OF: Record<string, Place> = {
  ا: "jawf",
  ه: "throatDeep",
  ع: "throatMid", ح: "throatMid",
  غ: "throatNear", خ: "throatNear",
  ق: "tongueBack", ك: "tongueBack",
  ج: "tongueMid", ش: "tongueMid", ي: "tongueMid",
  ض: "tongueSide",
  ل: "tongueTipGum", ن: "tongueTipGum", ر: "tongueTipGum",
  ط: "tongueTipRoots", د: "tongueTipRoots", ت: "tongueTipRoots",
  ص: "tongueTipLower", س: "tongueTipLower", ز: "tongueTipLower",
  ظ: "tongueTipEdges", ذ: "tongueTipEdges", ث: "tongueTipEdges",
  ف: "lipTeeth",
  ب: "lips", م: "lips", و: "lips",
};

const TATWEEL = "ـ";
/** Positional forms, produced by the browser's own Arabic shaping (tatweel forces joining). */
export function letterForms(l: Letter): { isolated: string; initial?: string; medial?: string; final: string } {
  return l.joins
    ? { isolated: l.ch, initial: l.ch + TATWEEL, medial: TATWEEL + l.ch + TATWEEL, final: TATWEEL + l.ch }
    : { isolated: l.ch, final: TATWEEL + l.ch };
}

export type Bi = { en: string; ar: string };

export type Lesson =
  | { id: string; kind: "letters"; letters: number[] }
  | { id: string; kind: "harakat"; title: Bi; body: Bi; examples: { ar: string; tr: string }[] }
  | { id: string; kind: "reading"; surah: number }
  | { id: string; kind: "tajweed"; title: Bi; rules: { name: Bi; letters?: string; body: Bi }[] };

export type PathId = "letters" | "harakat" | "reading" | "tajweed";
export type LearnPath = { id: PathId; lessons: Lesson[] };

const B = "ب";
export const PATHS: LearnPath[] = [
  {
    id: "letters",
    lessons: [0, 4, 8, 12, 16, 20, 24].map((start, i) => ({
      id: `letters-${i + 1}`,
      kind: "letters" as const,
      letters: [start, start + 1, start + 2, start + 3],
    })),
  },
  {
    id: "harakat",
    lessons: [
      {
        id: "harakat-1",
        kind: "harakat",
        title: { en: "Short vowels: fatḥa, kasra and ḍamma", ar: "الحركات القصيرة: الفتحة والكسرة والضمة" },
        body: {
          en: "Short vowels are small marks written above or below a letter. Fatḥa (a short line above) gives an 'a' sound, kasra (a short line below) gives 'i', and ḍamma (a small wāw above) gives 'u'.",
          ar: "الحركات علامات صغيرة فوق الحرف أو تحته: الفتحة خط صغير فوقه وتُنطق «ـَ»، والكسرة خط تحته وتُنطق «ـِ»، والضمة واو صغيرة فوقه وتُنطق «ـُ».",
        },
        examples: [
          { ar: `${B}َ`, tr: "ba" },
          { ar: `${B}ِ`, tr: "bi" },
          { ar: `${B}ُ`, tr: "bu" },
        ],
      },
      {
        id: "harakat-2",
        kind: "harakat",
        title: { en: "Sukūn and shadda", ar: "السكون والشدة" },
        body: {
          en: "Sukūn (a small circle above) means the letter has no vowel; you stop on its sound. Shadda (a small w-shaped mark) doubles the letter: pronounce it twice, once closing the syllable and once opening the next.",
          ar: "السكون دائرة صغيرة فوق الحرف وتعني أنه بلا حركة. والشدة علامة تضاعف الحرف فيُنطق مرتين: ساكنًا ثم متحركًا.",
        },
        examples: [
          { ar: `${B}ْ`, tr: "b (no vowel)" },
          { ar: `${B}َّ`, tr: "bba" },
        ],
      },
      {
        id: "harakat-3",
        kind: "harakat",
        title: { en: "Tanwīn: doubled vowels", ar: "التنوين" },
        body: {
          en: "Tanwīn is a doubled vowel mark at the end of a word. It adds an 'n' sound: -an, -in or -un.",
          ar: "التنوين حركتان في آخر الاسم، ويُنطق نونًا ساكنة: ـً ـٍ ـٌ.",
        },
        examples: [
          { ar: `${B}ًا`, tr: "ban" },
          { ar: `${B}ٍ`, tr: "bin" },
          { ar: `${B}ٌ`, tr: "bun" },
        ],
      },
      {
        id: "harakat-4",
        kind: "harakat",
        title: { en: "Long vowels", ar: "حروف المد" },
        body: {
          en: "Alif after fatḥa, yā' after kasra and wāw after ḍamma lengthen the vowel to about two beats: bā, bī, bū.",
          ar: "الألف بعد الفتحة، والياء بعد الكسرة، والواو بعد الضمة تمدّ الصوت بمقدار حركتين.",
        },
        examples: [
          { ar: `${B}َا`, tr: "bā" },
          { ar: `${B}ِي`, tr: "bī" },
          { ar: `${B}ُو`, tr: "bū" },
        ],
      },
    ],
  },
  {
    id: "reading",
    lessons: [1, 112, 113, 114, 108, 103].map((s) => ({ id: `reading-${s}`, kind: "reading" as const, surah: s })),
  },
  {
    id: "tajweed",
    lessons: [
      {
        id: "tajweed-1",
        kind: "tajweed",
        title: { en: "Nūn sākina and tanwīn", ar: "أحكام النون الساكنة والتنوين" },
        rules: [
          { name: { en: "Iẓhār (clear)", ar: "الإظهار" }, letters: "ء ه ع ح غ خ", body: { en: "Before the six throat letters, pronounce the nūn clearly.", ar: "تُظهر النون عند حروف الحلق الستة." } },
          { name: { en: "Idghām (merging)", ar: "الإدغام" }, letters: "ي ر م ل و ن", body: { en: "Before these six letters the nūn merges into the next letter; with ي ن م و it merges with a nasal sound (ghunna), with ل ر without it.", ar: "تُدغم النون في هذه الحروف الستة؛ بغنة مع «ينمو» وبغير غنة مع اللام والراء." } },
          { name: { en: "Iqlāb (changing)", ar: "الإقلاب" }, letters: "ب", body: { en: "Before bā', the nūn turns into a hidden mīm sound with ghunna.", ar: "تُقلب النون ميمًا مخفاة بغنة عند الباء." } },
          { name: { en: "Ikhfā' (hiding)", ar: "الإخفاء" }, letters: "ت ث ج د ذ ز س ش ص ض ط ظ ف ق ك", body: { en: "Before the remaining fifteen letters, the nūn is half-hidden with ghunna.", ar: "تُخفى النون بغنة عند الحروف الخمسة عشر الباقية." } },
        ],
      },
      {
        id: "tajweed-2",
        kind: "tajweed",
        title: { en: "Mīm sākina", ar: "أحكام الميم الساكنة" },
        rules: [
          { name: { en: "Ikhfā' shafawī", ar: "الإخفاء الشفوي" }, letters: "ب", body: { en: "Before bā', the mīm is hidden with ghunna.", ar: "تُخفى الميم بغنة عند الباء." } },
          { name: { en: "Idghām shafawī", ar: "الإدغام الشفوي" }, letters: "م", body: { en: "Before another mīm, the two merge with ghunna.", ar: "تُدغم الميم في الميم بغنة." } },
          { name: { en: "Iẓhār shafawī", ar: "الإظهار الشفوي" }, body: { en: "Before every other letter, the mīm is pronounced clearly, taking particular care before و and ف.", ar: "تُظهر الميم عند باقي الحروف، ويُعتنى بإظهارها عند الواو والفاء." } },
        ],
      },
      {
        id: "tajweed-3",
        kind: "tajweed",
        title: { en: "Qalqala (echo)", ar: "القلقلة" },
        rules: [
          { name: { en: "Qalqala letters", ar: "حروف القلقلة" }, letters: "ق ط ب ج د", body: { en: "When one of these five letters has sukūn, it is pronounced with a light bounce or echo, stronger when you stop on it at the end of a verse.", ar: "إذا سكن أحد هذه الحروف الخمسة نُطق بنبرة خفيفة، وتكون أقوى عند الوقف." } },
        ],
      },
      {
        id: "tajweed-4",
        kind: "tajweed",
        title: { en: "Madd (lengthening) basics", ar: "مبادئ المد" },
        rules: [
          { name: { en: "Natural madd", ar: "المد الطبيعي" }, letters: "ا و ي", body: { en: "A long vowel with nothing after it that requires more is held for two beats.", ar: "يُمد حرف المد بمقدار حركتين إذا لم يأتِ بعده همز أو سكون." } },
          { name: { en: "Longer madd", ar: "المد الفرعي" }, body: { en: "When hamza or sukūn follows a long vowel, it can be held longer (four to six beats depending on the rule). Learn these with a teacher, listening to a qualified reciter.", ar: "إذا جاء بعد حرف المد همز أو سكون زاد المد إلى أربع أو ست حركات بحسب الحكم، ويُتلقّى ذلك عن معلم." } },
        ],
      },
    ],
  },
];

export const ALL_LESSONS = PATHS.flatMap((p) => p.lessons.map((l) => ({ ...l, path: p.id })));

/** Four answer options for a letter quiz: the right name plus three others, in a stable order. */
export function quizOptions(index: number): number[] {
  const n = LETTERS.length;
  const opts = new Set<number>([index]);
  let k = 1;
  while (opts.size < 4) {
    opts.add((index + k * 7) % n);
    k++;
  }
  const arr = [...opts];
  const rot = index % 4;
  return [...arr.slice(rot), ...arr.slice(0, rot)];
}

/** A lesson's display title (letters, surah name, or its bilingual title; Amharic uses English). */
export function lessonTitle(lesson: Lesson, lang: "en" | "am" | "ar"): string {
  if (lesson.kind === "letters") return lesson.letters.map((i) => LETTERS[i].ch).join(" ");
  if (lesson.kind === "reading") return surahName(getSurahMeta(lesson.surah)!, lang);
  return lang === "ar" ? lesson.title.ar : lesson.title.en;
}
