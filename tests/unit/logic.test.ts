import { describe, expect, it } from "vitest";
import { buildUserTurn, formatSources, SYSTEM_PROMPT } from "@/lib/ai/prompt";
import { rateLimit } from "@/lib/ai/rate-limit";
import { retrieveSources } from "@/lib/ai/retrieve";
import { validateCompanionRequest } from "@/lib/ai/validate";
import am from "@/lib/i18n/am";
import ar from "@/lib/i18n/ar";
import en from "@/lib/i18n/en";
import { fmt } from "@/lib/i18n";
import { applyMode, DEFAULT_PREFS, sanitizePrefs } from "@/lib/prefs/types";
import { parseVoiceCommand } from "@/lib/speech/commands";

describe("companion request validation", () => {
  const ok = { messages: [{ role: "user", content: "Explain 2:255" }], lang: "am", simple: true, focusRef: "2:255" };
  it("accepts a valid request", () => {
    expect(validateCompanionRequest(ok)).toEqual({
      messages: [{ role: "user", content: "Explain 2:255" }],
      lang: "am",
      simple: true,
      focusRef: { surah: 2, ayah: 255 },
    });
  });
  it("rejects malformed or oversized input", () => {
    expect(validateCompanionRequest(null)).toBeNull();
    expect(validateCompanionRequest({ messages: [] })).toBeNull();
    expect(validateCompanionRequest({ messages: [{ role: "system", content: "x" }] })).toBeNull();
    expect(validateCompanionRequest({ messages: [{ role: "user", content: "x".repeat(2001) }] })).toBeNull();
    expect(validateCompanionRequest({ messages: [{ role: "assistant", content: "hi" }] })).toBeNull();
    expect(
      validateCompanionRequest({ messages: [{ role: "user", content: "a" }, { role: "user", content: "b" }] }),
    ).toBeNull();
  });
  it("falls back safely on unknown language and invalid focus", () => {
    const r = validateCompanionRequest({ ...ok, lang: "xx", focusRef: "999:1" });
    expect(r?.lang).toBe("en");
    expect(r?.focusRef).toBeNull();
  });
});

describe("grounding", () => {
  it("puts the focused verse first and uses verified text", async () => {
    const sources = await retrieveSources("What does this verse mean?", "", { surah: 2, ayah: 255 });
    expect(sources[0]).toMatchObject({ id: "S1", surah: 2, ayah: 255, via: "focus" });
    expect(sources.length).toBeLessThanOrEqual(8);
    const turn = buildUserTurn("What does this verse mean?", sources, "am", true, "Quran 2:255");
    expect(turn).toContain("[S1] Quran 2:255");
    expect(turn).toContain("Amharic");
    expect(turn).toContain("Plain language: ON");
  });
  it("tells the model when nothing matched", () => {
    expect(formatSources([])).toContain("no matching verses");
  });
  it("system prompt forbids fabrication and fatwas", () => {
    expect(SYSTEM_PROMPT).toMatch(/Never write Arabic Quran text yourself/);
    expect(SYSTEM_PROMPT).toMatch(/Do not issue fatwas/);
    expect(SYSTEM_PROMPT).toMatch(/Never invent verses, hadith/);
  });
});

describe("rate limiting", () => {
  it("allows 8 requests per minute per client", () => {
    const t0 = 1_000_000;
    for (let i = 0; i < 8; i++) expect(rateLimit("ip-test", t0).ok).toBe(true);
    const blocked = rateLimit("ip-test", t0 + 10);
    expect(blocked.ok).toBe(false);
    expect(rateLimit("ip-test", t0 + 61_000).ok).toBe(true);
  });
});

describe("preferences", () => {
  it("sanitizes untrusted stored values", () => {
    const p = sanitizePrefs({ lang: "fr", textScale: 99, theme: "neon", repeatCount: 3.6, shortcuts: "yes" });
    expect(p.lang).toBe("en");
    expect(p.textScale).toBe(1.6);
    expect(p.theme).toBe("system");
    expect(p.repeatCount).toBe(4);
    expect(p.shortcuts).toBe(true);
  });
  it("modes change behaviour but keep personal choices like language", () => {
    const base = { ...DEFAULT_PREFS, lang: "am" as const, theme: "dark" as const };
    const simple = applyMode(base, "simple");
    expect(simple).toMatchObject({ mode: "simple", simplified: true, focusView: true, plainLanguage: true, lang: "am", theme: "dark" });
    const visual = applyMode(simple, "visual");
    expect(visual).toMatchObject({ captions: true, visualAlerts: true });
  });
});

describe("voice commands", () => {
  it("understands English and Arabic phrases", () => {
    expect(parseVoiceCommand("Next verse please")).toEqual({ type: "next" });
    expect(parseVoiceCommand("go to verse 12")).toEqual({ type: "verse", n: 12 });
    expect(parseVoiceCommand("verse five")).toEqual({ type: "verse", n: 5 });
    expect(parseVoiceCommand("الآية التالية")).toEqual({ type: "next" });
    expect(parseVoiceCommand("آية ٧")).toEqual({ type: "verse", n: 7 });
    expect(parseVoiceCommand("pause")).toEqual({ type: "pause" });
    expect(parseVoiceCommand("play")).toEqual({ type: "play" });
    expect(parseVoiceCommand("banana")).toBeNull();
  });
});

describe("i18n", () => {
  const keysOf = (o: unknown, prefix = ""): string[] =>
    o && typeof o === "object" && !Array.isArray(o)
      ? Object.entries(o).flatMap(([k, v]) => keysOf(v, `${prefix}${k}\u0000`))
      : [prefix];
  it("every language has every key, with the same placeholders", () => {
    const enKeys = keysOf(en).sort();
    expect(keysOf(am).sort()).toEqual(enKeys);
    expect(keysOf(ar).sort()).toEqual(enKeys);
    const get = (o: unknown, path: string) => path.split("\u0000").filter(Boolean).reduce<unknown>((a, k) => (a as Record<string, unknown>)[k], o);
    for (const k of enKeys) {
      const e = get(en, k);
      if (typeof e !== "string") continue;
      const ph = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
      expect(ph(get(am, k) as string), `am ${k}`).toEqual(ph(e));
      expect(ph(get(ar, k) as string), `ar ${k}`).toEqual(ph(e));
    }
  });
  it("formats placeholders", () => {
    expect(fmt("Verse {n} of {total}", { n: 2, total: 7 })).toBe("Verse 2 of 7");
  });
});
