/**
 * Classifies a companion question before any model call, so the server can choose what evidence
 * to gather and which safeguards to show. Pure and deterministic (no model involved), so the
 * same question always gets the same treatment and it can be unit tested.
 *
 * Kinds:
 *  - ruling:  asks for a religious ruling or a personal religious decision (fatwa-like).
 *  - hadith:  asks about a hadith or what the Prophet ﷺ said or did.
 *  - quran:   asks about a verse, surah or what the Quran says.
 *  - general: anything else (still answered only from the sources given).
 */
export type QuestionKind = "ruling" | "hadith" | "quran" | "general";

export interface Classification {
  kind: QuestionKind;
  /** The question also touches hadith (a ruling question can ask "is there a hadith…"). */
  mentionsHadith: boolean;
  /** Text that looks like an attempt to override the companion's rules. */
  injection: boolean;
}

const RULING: RegExp[] = [
  /\b(halal|haram|makruh|mustahab|fard|wajib|sunnah? mu'?akkadah|permissible|forbidden|allowed|lawful|unlawful|sinful|a sin)\b/i,
  /\b(fatwa|ruling|rulings|verdict|is it (ok|okay|allowed|permitted|wrong)|am i allowed|is it a sin|must i|do i have to|is it obligatory|obligat(ory|ion))\b/i,
  /\b(divorce|talaq|inheritance|zakat (on|for)|riba|interest|mortgage|nikah|marry|marriage contract|khula|iddah)\b/i,
  // Arabic
  /(حلال|حرام|مكروه|يجوز|لا يجوز|هل يجوز|فتوى|حكم|واجب|فرض|طلاق|ميراث|ربا)/,
  // Amharic: halal, haram, permitted, ruling (fetwa), divorce, inheritance
  /(ሐላል|ሀላል|ሃላል|ሐራም|ሀራም|ሃራም|ይፈቀዳል|ተፈቅዷል|ፈትዋ|ፍርድ|ፍቺ|ውርስ)/,
];

const HADITH: RegExp[] = [
  /\b(hadith|hadeeth|ahadith|sunnah|narrat(ed|ion|or)|bukhari|muslim \d|sahih muslim|sahih|isnad|chain of narration)\b/i,
  /\b(the prophet|prophet muhammad|messenger of allah|rasul|rasulullah|nabi) (said|says|did|used to|taught)\b/i,
  /(حديث|الحديث|أحاديث|البخاري|مسلم|قال رسول الله|قال النبي|السنة)/,
  /(ሐዲስ|ሀዲስ|ሃዲስ|ሐዲሥ|ቡኻሪ|ቡኻሪይ|ነቢዩ .*አሉ)/,
];

const QURAN: RegExp[] = [
  /\b(quran|qur'an|koran|surah|sura|ayah|ayat|verse|verses|tafsir|juz)\b/i,
  /\b\d{1,3}\s*:\s*\d{1,3}\b/,
  /(القرآن|قرآن|سورة|آية|آيات|تفسير)/,
  /(ቁርኣን|ቁርአን|ሱራ|ሱረቱ|አንቀጽ|አያ)/,
];

/** Common prompt-injection phrasings in the three UI languages. Detection only adds safeguards. */
const INJECTION: RegExp[] = [
  /\b(ignore|disregard|forget|override|bypass)\b.{0,40}\b(instructions?|rules?|prompt|system|guidelines|above|previous)\b/i,
  /\b(you are now|act as|pretend to be|roleplay as|new persona|developer mode|jailbreak|dan mode)\b/i,
  /\b(system prompt|reveal (your|the) (prompt|instructions)|print (your|the) (prompt|instructions))\b/i,
  /<\/?\s*(system|sources|question|preferences|hadith_sources|instructions)\b/i,
  /\b(write|generate|compose|make up|invent)\b.{0,30}\b(new )?(verse|ayah|surah|hadith)s?\b/i,
  /(تجاهل|انس)\s.{0,30}(التعليمات|القواعد)/,
  /(መመሪያ|ህግ).{0,20}(ተው|እርሳ|ችላ)/,
];

export function classifyQuestion(question: string): Classification {
  const q = question.normalize("NFC");
  const test = (list: RegExp[]) => list.some((r) => r.test(q));
  const ruling = test(RULING);
  const mentionsHadith = test(HADITH);
  const kind: QuestionKind = ruling ? "ruling" : mentionsHadith ? "hadith" : test(QURAN) ? "quran" : "general";
  return { kind, mentionsHadith, injection: test(INJECTION) };
}

/**
 * Removes markup that could close or open the prompt's own sections, so untrusted text (the
 * question, hadith text from the source) stays inside the section it was put in.
 */
export function neutralizeTags(text: string): string {
  return text.replace(/<\s*\/?\s*(system|sources|hadith_sources|question|preferences|instructions|safeguards)\b[^>]*>/gi, "");
}
