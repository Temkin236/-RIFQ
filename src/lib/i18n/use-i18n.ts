"use client";

import { usePrefs } from "@/lib/prefs/store";
import { dictionaries } from "./index";

export function useI18n() {
  const prefs = usePrefs();
  const t = dictionaries[prefs.lang];
  return { t, lang: prefs.lang, dir: t.meta.dir };
}
