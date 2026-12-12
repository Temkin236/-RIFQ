import { LANGS, type Lang } from "@/lib/prefs/types";
import { parseRef, type VerseRef } from "@/lib/quran/refs";

export const LIMITS = { maxMessages: 20, maxChars: 2000, maxTotalChars: 16000 } as const;

export interface CompanionRequest {
  messages: { role: "user" | "assistant"; content: string }[];
  lang: Lang;
  simple: boolean;
  focusRef: VerseRef | null;
}

/** Strict validation of the untrusted request body. Returns null when invalid. */
export function validateCompanionRequest(body: unknown): CompanionRequest | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  if (!Array.isArray(b.messages) || b.messages.length === 0 || b.messages.length > LIMITS.maxMessages) return null;
  let total = 0;
  const messages: CompanionRequest["messages"] = [];
  for (const m of b.messages) {
    if (!m || typeof m !== "object") return null;
    const { role, content } = m as Record<string, unknown>;
    if ((role !== "user" && role !== "assistant") || typeof content !== "string") return null;
    const text = content.replace(/\u0000/g, "").trim();
    if (!text || text.length > (role === "user" ? LIMITS.maxChars : LIMITS.maxChars * 3)) return null;
    total += text.length;
    messages.push({ role, content: text });
  }
  if (total > LIMITS.maxTotalChars) return null;
  // Conversation must alternate and end with the user's new question.
  if (messages[0].role !== "user" || messages[messages.length - 1].role !== "user") return null;
  for (let i = 1; i < messages.length; i++) if (messages[i].role === messages[i - 1].role) return null;
  const lang = (LANGS as readonly string[]).includes(b.lang as string) ? (b.lang as Lang) : "en";
  const simple = b.simple === true;
  const focusRef = typeof b.focusRef === "string" && b.focusRef.length <= 10 ? parseRef(b.focusRef) : null;
  return { messages, lang, simple, focusRef };
}
