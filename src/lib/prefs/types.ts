export const LANGS = ["en", "am", "ar"] as const;
export type Lang = (typeof LANGS)[number];

export const MODES = ["read", "listen", "visual", "simple", "voice"] as const;
export type AdaptiveMode = (typeof MODES)[number];

export const RECITERS = ["ar.alafasy", "ar.husary"] as const;
export type Reciter = (typeof RECITERS)[number];

export type TranslationChoice = "en" | "am" | "both" | "none";

export interface Prefs {
  /** Schema version, bump when fields change meaning. */
  v: 1;
  lang: Lang;
  mode: AdaptiveMode;
  onboarded: boolean;

  // Appearance
  theme: "system" | "light" | "dark";
  contrast: "normal" | "high";
  motion: "system" | "reduce" | "full";
  textScale: number; // 0.9 – 1.6
  arabicScale: number; // 0.8 – 2
  spacing: "normal" | "relaxed" | "loose";
  largeTargets: boolean;
  simplified: boolean;
  effects3d: boolean; // decorative WebGL scenes (off = static artwork)

  // Reading
  translation: TranslationChoice;
  transliteration: boolean;
  focusView: boolean; // one verse at a time

  // Audio & hearing
  reciter: Reciter;
  playbackRate: number; // 0.5 – 1.5
  autoAdvance: boolean;
  repeatCount: number; // times each verse plays, 1 – 10
  followAlong: boolean; // highlight + scroll to the verse being recited
  captions: boolean; // large on-screen caption of the current verse during recitation
  visualAlerts: boolean; // visible toasts for status changes

  // Screen reader & voice
  announce: boolean; // polite live-region announcements of playback status
  shortcuts: boolean; // single-key keyboard shortcuts (WCAG 2.1.4: can be turned off)
  voiceCommands: boolean;
  readAloudAnswers: boolean;

  // Understanding
  plainLanguage: boolean;

  // Ramadan Edition
  /** auto: on during the Hijri month of Ramadan; on/off: the person's own choice. */
  ramadan: "auto" | "on" | "off";
  /** Days added to the Umm al-Qura date to match local moon sighting (-2 to 2). */
  hijriOffset: number;
}

export const DEFAULT_PREFS: Prefs = {
  v: 1,
  lang: "en",
  mode: "read",
  onboarded: false,
  theme: "system",
  contrast: "normal",
  motion: "system",
  textScale: 1,
  arabicScale: 1,
  spacing: "normal",
  largeTargets: false,
  simplified: false,
  effects3d: true,
  translation: "en",
  transliteration: false,
  focusView: false,
  reciter: "ar.alafasy",
  playbackRate: 1,
  autoAdvance: true,
  repeatCount: 1,
  followAlong: true,
  captions: false,
  visualAlerts: false,
  announce: true,
  shortcuts: true,
  voiceCommands: false,
  readAloudAnswers: false,
  plainLanguage: false,
  ramadan: "auto",
  hijriOffset: 0,
};

/**
 * Adaptive Mode presets. Each mode only sets the fields it cares about, so a
 * person's own fine-tuning of unrelated settings (language, theme, text size)
 * is kept when they switch modes.
 */
export const MODE_PRESETS: Record<AdaptiveMode, Partial<Prefs>> = {
  read: {
    focusView: false,
    simplified: false,
    captions: false,
    voiceCommands: false,
    readAloudAnswers: false,
    plainLanguage: false,
    autoAdvance: true,
  },
  listen: {
    focusView: true,
    simplified: false,
    autoAdvance: true,
    followAlong: true,
    announce: true,
    largeTargets: true,
    readAloudAnswers: true,
    captions: false,
  },
  visual: {
    focusView: false,
    captions: true,
    visualAlerts: true,
    followAlong: true,
    transliteration: true,
    announce: false,
    readAloudAnswers: false,
  },
  simple: {
    focusView: true,
    simplified: true,
    plainLanguage: true,
    largeTargets: true,
    spacing: "relaxed",
    textScale: 1.15,
    transliteration: false,
  },
  voice: {
    voiceCommands: true,
    largeTargets: true,
    readAloudAnswers: true,
    announce: true,
    focusView: true,
  },
};

const clamp = (n: unknown, min: number, max: number, fallback: number) =>
  typeof n === "number" && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;

const oneOf = <T extends string>(v: unknown, options: readonly T[], fallback: T): T =>
  typeof v === "string" && (options as readonly string[]).includes(v) ? (v as T) : fallback;

const bool = (v: unknown, fallback: boolean) => (typeof v === "boolean" ? v : fallback);

/** Validate untrusted stored data (localStorage, server) into a complete Prefs object. */
export function sanitizePrefs(input: unknown): Prefs {
  const d = DEFAULT_PREFS;
  const o = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  return {
    v: 1,
    lang: oneOf(o.lang, LANGS, d.lang),
    mode: oneOf(o.mode, MODES, d.mode),
    onboarded: bool(o.onboarded, d.onboarded),
    theme: oneOf(o.theme, ["system", "light", "dark"] as const, d.theme),
    contrast: oneOf(o.contrast, ["normal", "high"] as const, d.contrast),
    motion: oneOf(o.motion, ["system", "reduce", "full"] as const, d.motion),
    textScale: clamp(o.textScale, 0.9, 1.6, d.textScale),
    arabicScale: clamp(o.arabicScale, 0.8, 2, d.arabicScale),
    spacing: oneOf(o.spacing, ["normal", "relaxed", "loose"] as const, d.spacing),
    largeTargets: bool(o.largeTargets, d.largeTargets),
    simplified: bool(o.simplified, d.simplified),
    effects3d: bool(o.effects3d, d.effects3d),
    translation: oneOf(o.translation, ["en", "am", "both", "none"] as const, d.translation),
    transliteration: bool(o.transliteration, d.transliteration),
    focusView: bool(o.focusView, d.focusView),
    reciter: oneOf(o.reciter, RECITERS, d.reciter),
    playbackRate: clamp(o.playbackRate, 0.5, 1.5, d.playbackRate),
    autoAdvance: bool(o.autoAdvance, d.autoAdvance),
    repeatCount: Math.round(clamp(o.repeatCount, 1, 10, d.repeatCount)),
    followAlong: bool(o.followAlong, d.followAlong),
    captions: bool(o.captions, d.captions),
    visualAlerts: bool(o.visualAlerts, d.visualAlerts),
    announce: bool(o.announce, d.announce),
    shortcuts: bool(o.shortcuts, d.shortcuts),
    voiceCommands: bool(o.voiceCommands, d.voiceCommands),
    readAloudAnswers: bool(o.readAloudAnswers, d.readAloudAnswers),
    plainLanguage: bool(o.plainLanguage, d.plainLanguage),
    ramadan: oneOf(o.ramadan, ["auto", "on", "off"] as const, d.ramadan),
    hijriOffset: Math.round(clamp(o.hijriOffset, -2, 2, d.hijriOffset)),
  };
}

export function applyMode(prefs: Prefs, mode: AdaptiveMode): Prefs {
  return sanitizePrefs({ ...prefs, ...MODE_PRESETS[mode], mode });
}
