"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_PREFS, type Prefs, sanitizePrefs } from "./types";

import { PREFS_KEY } from "./keys";
export { PREFS_KEY };

type Listener = () => void;
const listeners = new Set<Listener>();
let cache: Prefs | null = null;

function read(): Prefs {
  if (cache) return cache;
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    cache = sanitizePrefs(raw ? JSON.parse(raw) : {});
  } catch {
    cache = DEFAULT_PREFS;
  }
  return cache;
}

function emit() {
  for (const l of listeners) l();
}

export function setPrefs(update: Partial<Prefs> | ((p: Prefs) => Partial<Prefs> | Prefs)) {
  const current = read();
  const patch = typeof update === "function" ? update(current) : update;
  cache = sanitizePrefs({ ...current, ...patch });
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(cache));
  } catch {
    // Storage may be unavailable (private mode, quota). Preferences still apply for this session.
  }
  applyPrefsToDocument(cache);
  emit();
}

export function replacePrefs(next: Prefs) {
  setPrefs(next);
}

function subscribe(l: Listener) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === PREFS_KEY) {
      cache = null;
      applyPrefsToDocument(read());
      emit();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

export function usePrefs(): Prefs {
  return useSyncExternalStore(subscribe, read, () => DEFAULT_PREFS);
}

/** Keeps the <html> element in sync with preferences. Mirrors the inline pre-paint script. */
export function applyPrefsToDocument(p: Prefs) {
  const el = document.documentElement;
  const dark =
    p.theme === "dark" ||
    (p.theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  el.lang = p.lang;
  el.dir = p.lang === "ar" ? "rtl" : "ltr";
  el.dataset.theme = dark ? "dark" : "light";
  el.dataset.contrast = p.contrast;
  el.dataset.motion = p.motion;
  el.dataset.spacing = p.spacing;
  el.dataset.targets = p.largeTargets ? "large" : "normal";
  el.dataset.simplified = String(p.simplified);
  el.dataset.effects3d = String(p.effects3d);
  el.dataset.mode = p.mode;
  el.style.setProperty("--font-scale", String(p.textScale));
  el.style.setProperty("--arabic-scale", String(p.arabicScale));
}

function subscribeTheme(cb: () => void) {
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  mq.addEventListener("change", cb);
  const unsub = subscribe(cb);
  return () => {
    mq.removeEventListener("change", cb);
    unsub();
  };
}

/** Whether dark theme is currently in effect (resolves "system"). False during SSR. */
export function useIsDark(): boolean {
  return useSyncExternalStore(
    subscribeTheme,
    () => {
      const p = read();
      return p.theme === "dark" || (p.theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    },
    () => false,
  );
}

export const getPrefs = read;
export const subscribePrefs = subscribe;
