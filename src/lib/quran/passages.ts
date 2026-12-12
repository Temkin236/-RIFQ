/**
 * Widely used names for well-known passages, so people can find them by the name they know
 * (for example "Ayat al-Kursi"). Each entry only points to a verse reference; the text always
 * comes from the verified dataset.
 */
export const PASSAGES: { s: number; a: number; names: string[] }[] = [
  { s: 2, a: 255, names: ["ayat al kursi", "ayatul kursi", "ayat ul kursi", "ayat alkursi", "throne verse", "verse of the throne", "آية الكرسي", "አየተል ኩርሲ", "አየቱል ኩርሲ"] },
  { s: 2, a: 285, names: ["amana rasul", "amanar rasul", "last two verses of al baqarah", "end of al baqarah", "آمن الرسول", "خواتيم البقرة"] },
  { s: 24, a: 35, names: ["ayat an nur", "ayatun nur", "light verse", "verse of light", "آية النور"] },
  { s: 2, a: 201, names: ["rabbana atina", "rabbana aatina", "ربنا آتنا"] },
];
