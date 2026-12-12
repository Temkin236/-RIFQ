import { normalizeDigits } from "@/lib/quran/refs";

export type VoiceCommand =
  | { type: "play" }
  | { type: "pause" }
  | { type: "next" }
  | { type: "prev" }
  | { type: "repeat" }
  | { type: "bookmark" }
  | { type: "explain" }
  | { type: "verse"; n: number };

const WORD_NUMBERS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, twenty: 20,
};

/**
 * Map a spoken phrase (English or Arabic) to a reader command. Deliberately forgiving:
 * speech recognition output varies, and people should not need exact wording.
 */
export function parseVoiceCommand(raw: string): VoiceCommand | null {
  const s = normalizeDigits(raw.toLowerCase()).replace(/[.,!?،؟]/g, " ").trim();
  if (!s) return null;
  const verse = s.match(/(?:verse|ayah|aya|ayat|آية|اية|الآية|الاية)\s*(?:number\s*)?(\d{1,3}|[a-z]+)/);
  if (verse) {
    const n = /^\d+$/.test(verse[1]) ? Number(verse[1]) : WORD_NUMBERS[verse[1]];
    if (n) return { type: "verse", n };
  }
  if (/\b(pause|stop|wait)\b|أوقف|اوقف|توقف|قف/.test(s)) return { type: "pause" };
  if (/\b(next|forward|skip)\b|التالية|التالي|بعد/.test(s)) return { type: "next" };
  if (/\b(previous|back|before|last)\b|السابقة|السابق|قبل|ارجع/.test(s)) return { type: "prev" };
  if (/\b(repeat|again|replay)\b|كرر|أعد|اعد/.test(s)) return { type: "repeat" };
  if (/\b(bookmark|save|mark)\b|علامة|احفظ/.test(s)) return { type: "bookmark" };
  if (/\b(explain|meaning|what does)\b|اشرح|معنى|فسر/.test(s)) return { type: "explain" };
  if (/\b(play|start|resume|recite|read|listen)\b|شغل|ابدأ|اقرأ|اقرا|استمع/.test(s)) return { type: "play" };
  return null;
}
