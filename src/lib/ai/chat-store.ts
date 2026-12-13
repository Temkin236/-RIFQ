"use client";

import { useSyncExternalStore } from "react";
import type { Lang } from "@/lib/prefs/types";
import type { AnswerCheck } from "./citations";
import type { QuestionKind } from "./classify";
import type { HadithSource } from "./hadith-evidence";
import type { Source } from "./retrieve";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
  /** Reviewed hadith the answer may cite as [H#]. */
  hadith?: HadithSource[];
  /** Whether hadith evidence was looked for, and what came back. */
  hadithStatus?: "ok" | "unconfigured" | "unavailable" | "skipped";
  kind?: QuestionKind;
  check?: AnswerCheck;
  notice?: "ai_unconfigured" | "refused" | "no_evidence" | "error" | "rate_limited" | "invalid";
}
export interface Conversation {
  id: string;
  title: string;
  createdAt: number;
  lang: Lang;
  focusRef: string | null;
  messages: ChatMessage[];
}

const KEY = "rifq.chats.v1";
const MAX = 30;
const subs = new Set<() => void>();
let cache: Conversation[] | null = null;
const EMPTY: Conversation[] = [];

function read(): Conversation[] {
  if (cache) return cache;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    cache = Array.isArray(raw)
      ? raw.filter((c): c is Conversation => !!c && typeof c.id === "string" && Array.isArray(c.messages)).slice(0, MAX)
      : [];
  } catch {
    cache = [];
  }
  return cache;
}

function write(next: Conversation[]) {
  cache = next.slice(0, MAX);
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    /* quota: keep in memory */
  }
  subs.forEach((s) => s());
}

export function useConversations(): Conversation[] {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    read,
    () => EMPTY,
  );
}

export function saveConversation(c: Conversation) {
  const rest = read().filter((x) => x.id !== c.id);
  write([c, ...rest]);
}

export function deleteConversation(id: string) {
  write(read().filter((x) => x.id !== id));
}

export function clearConversations() {
  write([]);
}
export const getConversations = read;
