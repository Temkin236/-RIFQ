import type { Lang } from "@/lib/prefs/types";

/**
 * Hijri date from the browser's built-in Umm al-Qura calendar (Intl). Local moon sighting
 * can differ by a day, which the UI says next to the date.
 */
export function hijriDate(at: Date, lang: Lang, tz?: string): string | null {
  const locale = lang === "ar" ? "ar-SA-u-ca-islamic-umalqura" : lang === "am" ? "am-ET-u-ca-islamic-umalqura" : "en-u-ca-islamic-umalqura";
  try {
    return new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: tz }).format(at);
  } catch {
    return null;
  }
}
