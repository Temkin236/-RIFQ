import type { Lang } from "@/lib/prefs/types";
import am from "./am";
import ar from "./ar";
import en, { type Dictionary } from "./en";

/**
 * Language registry. To add a language: create a dictionary file typed as `Dictionary`,
 * add it here, and add its code to LANGS in lib/prefs/types.ts.
 */
export const dictionaries: Record<Lang, Dictionary> = { en, am, ar };

export type { Dictionary };

/** Fill {placeholders} in a dictionary string. */
export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

/** Locale-aware number formatting (Arabic uses Arabic-Indic digits in UI copy). */
export function formatNumber(n: number, lang: Lang): string {
  const locale = lang === "ar" ? "ar-EG" : lang === "am" ? "am-ET" : "en-US";
  return new Intl.NumberFormat(locale).format(n);
}

/** BCP-47 tags for speech recognition / synthesis. */
export const SPEECH_LANG: Record<Lang, string> = { en: "en-US", am: "am-ET", ar: "ar-SA" };
