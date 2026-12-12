"use client";

import { useEffect } from "react";
import { applyPrefsToDocument, usePrefs } from "@/lib/prefs/store";

/** Re-applies preferences after hydration and when the OS colour scheme changes. */
export function PrefsSync() {
  const prefs = usePrefs();
  useEffect(() => {
    applyPrefsToDocument(prefs);
    if (prefs.theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyPrefsToDocument(prefs);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [prefs]);
  return null;
}
