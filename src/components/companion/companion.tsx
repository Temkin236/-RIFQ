"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from "react";
import { announce } from "@/components/a11y/announcer";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/controls";
import { IconClose, IconMic, IconPlus, IconSend, IconShield, IconStop, IconTrash } from "@/components/ui/icons";
import { deleteConversation, saveConversation, useConversations, type ChatMessage, type Conversation } from "@/lib/ai/chat-store";
import type { CompanionEvent } from "@/lib/ai/events";
import { dictionaries, fmt, SPEECH_LANG } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import { usePrefs } from "@/lib/prefs/store";
import { LANGS, type Lang } from "@/lib/prefs/types";
import { parseRef } from "@/lib/quran/refs";
import { getRecognition, speak, stopSpeaking, type Recognition } from "@/lib/speech/recognition";
import { MessageView } from "./message-view";
import { useOnline } from "@/lib/offline/online";

const newId = () => `c_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export function Companion() {
  const { t, lang } = useI18n();
  const online = useOnline();
  const prefs = usePrefs();
  const conversations = useConversations();
  const [conv, setConv] = useState<Conversation | null>(null);
  const [input, setInput] = useState("");
  // Defaults follow preferences until the person picks something else here.
  const [answerLangChoice, setAnswerLang] = useState<Lang | null>(null);
  const answerLang = answerLangChoice ?? lang;
  const [simpleChoice, setSimple] = useState<boolean | null>(null);
  const simple = simpleChoice ?? prefs.plainLanguage;
  // ?ref=2:255 from the Quran reader focuses the conversation on one verse.
  const searchParams = useSearchParams();
  const urlRef = parseRef(searchParams.get("ref"));
  const [focusChoice, setFocusRef] = useState<string | null | undefined>(undefined);
  const focusRef = focusChoice === undefined ? (urlRef ? `${urlRef.surah}:${urlRef.ayah}` : null) : focusChoice;
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const recRef = useRef<Recognition | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const ids = useId();

  useEffect(() => {
    if (searchParams.get("ref")) inputRef.current?.focus();
  }, [searchParams]);

  useEffect(() => () => {
    abortRef.current?.abort();
    recRef.current?.abort();
    stopSpeaking();
  }, []);

  const scrollToEnd = () =>
    requestAnimationFrame(() => endRef.current?.scrollIntoView({ block: "end", behavior: prefs.motion === "reduce" ? "auto" : "smooth" }));

  const ask = useCallback(
    async (questionRaw: string, baseOverride?: Conversation) => {
      const question = questionRaw.trim();
      if (!question || busy) return;
      if (question.length > 2000) {
        announce(t.companion.invalid, { force: true });
        return;
      }
      stopSpeaking();
      const base: Conversation = baseOverride ?? conv ?? {
        id: newId(),
        title: question.slice(0, 80),
        createdAt: Date.now(),
        lang: answerLang,
        focusRef,
        messages: [],
      };
      const messages: ChatMessage[] = [...base.messages, { role: "user", content: question }, { role: "assistant", content: "" }];
      let current: Conversation = { ...base, messages };
      setConv(current);
      setInput("");
      setBusy(true);
      scrollToEnd();

      const update = (patch: Partial<ChatMessage>) => {
        const msgs = current.messages.slice();
        msgs[msgs.length - 1] = { ...msgs[msgs.length - 1], ...patch };
        current = { ...current, messages: msgs };
        setConv(current);
      };

      const controller = new AbortController();
      abortRef.current = controller;
      try {
        // Only send completed turns; failed/empty assistant turns are dropped.
        const payload = messages
          .slice(0, -1)
          .filter((m) => m.content.trim() && !(m.role === "assistant" && m.notice && m.notice !== "refused"))
          .map((m) => ({ role: m.role, content: m.content }));
        // Keep strict user/assistant alternation for the API.
        const alternating = payload.filter((m, i, arr) => i === arr.length - 1 || m.role !== arr[i + 1].role);
        const res = await fetch("/api/companion", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ messages: alternating.slice(-20), lang: answerLang, simple, focusRef }),
          signal: controller.signal,
        });
        if (res.status === 429) {
          update({ notice: "rate_limited" });
          announce(t.companion.rateLimited, { force: true });
          return;
        }
        if (res.status === 400) {
          update({ notice: "invalid" });
          announce(t.companion.invalid, { force: true });
          return;
        }
        if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buf = "";
        let text = "";
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += decoder.decode(value, { stream: true });
          let nl: number;
          while ((nl = buf.indexOf("\n")) >= 0) {
            const line = buf.slice(0, nl).trim();
            buf = buf.slice(nl + 1);
            if (!line) continue;
            const ev = JSON.parse(line) as CompanionEvent;
            if (ev.type === "meta") update({ kind: ev.kind, hadithStatus: ev.hadith });
            else if (ev.type === "sources") update({ sources: ev.sources });
            else if (ev.type === "hadith") update({ hadith: ev.hadith });
            else if (ev.type === "check") update({ check: ev.check });
            else if (ev.type === "text") {
              text += ev.text;
              update({ content: text });
            } else if (ev.type === "notice") update({ notice: ev.code });
            else if (ev.type === "error") update({ notice: "error" });
          }
        }
        const last = current.messages[current.messages.length - 1];
        if (last.notice === "error") announce(t.companion.error, { force: true });
        else if (last.notice === "ai_unconfigured") announce(t.companion.aiUnconfigured, { force: true });
        else if (last.notice === "no_evidence") announce(t.evidence.noEvidence, { force: true });
        else announce(t.companion.answerReady, { force: true });
        if (prefs.readAloudAnswers && text) {
          const idx = current.messages.length - 1;
          if (speak(stripCitations(text), SPEECH_LANG[answerLang], () => setSpeakingIdx(null))) setSpeakingIdx(idx);
        }
      } catch (err) {
        if (!(err instanceof DOMException && err.name === "AbortError")) {
          update({ notice: "error" });
          announce(t.companion.error, { force: true });
        }
      } finally {
        setBusy(false);
        abortRef.current = null;
        saveConversation(current);
        scrollToEnd();
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [busy, conv, answerLang, simple, focusRef, t, prefs.readAloudAnswers],
  );

  /** Ask the last question again after an error, replacing the failed turn. */
  const retry = () => {
    if (!conv || busy) return;
    const msgs = conv.messages;
    const lastUser = msgs[msgs.length - 2];
    if (!lastUser || lastUser.role !== "user") return;
    void ask(lastUser.content, { ...conv, messages: msgs.slice(0, -2) });
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void ask(input);
  };

  const toggleVoice = () => {
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const Ctor = getRecognition();
    if (!Ctor) {
      announce(t.companion.voiceUnsupported, { force: true });
      return;
    }
    const rec = new Ctor();
    rec.lang = SPEECH_LANG[answerLang];
    rec.continuous = false;
    rec.interimResults = true;
    rec.onresult = (e) => {
      let s = "";
      for (let i = 0; i < e.results.length; i++) s += e.results[i][0].transcript;
      setInput(s);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => {
      setListening(false);
      inputRef.current?.focus();
    };
    recRef.current = rec;
    rec.start();
    setListening(true);
    announce(t.companion.listening, { force: true });
  };

  const readAloud = (idx: number, text: string) => {
    if (speakingIdx === idx) {
      stopSpeaking();
      setSpeakingIdx(null);
      return;
    }
    const ok = speak(stripCitations(text), SPEECH_LANG[conv?.lang ?? answerLang], () => setSpeakingIdx(null));
    if (ok) setSpeakingIdx(idx);
    else announce(t.companion.noVoice, { force: true });
  };

  const startNew = () => {
    abortRef.current?.abort();
    stopSpeaking();
    setConv(null);
    setFocusRef(null);
    setInput("");
    inputRef.current?.focus();
  };

  const messages = conv?.messages ?? [];

  return (
    <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[18rem_1fr]">
      {/* History */}
      <aside aria-labelledby={`${ids}-hist`} className="secondary-ui order-2 lg:order-1">
        <div className="flex items-center justify-between">
          <h2 id={`${ids}-hist`} className="text-lg font-semibold">
            {t.companion.history}
          </h2>
          <Button variant="ghost" onClick={startNew}>
            <IconPlus size={18} />
            {t.companion.newChat}
          </Button>
        </div>
        {conversations.length === 0 ? (
          <p className="mt-3 rounded-2xl border border-dashed border-line-strong p-4 text-sm text-muted">{t.companion.historyEmpty}</p>
        ) : (
          <ul className="mt-3 space-y-1.5">
            {conversations.map((c) => (
              <li key={c.id} className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setConv(c);
                    setFocusRef(c.focusRef);
                    setAnswerLang(c.lang);
                  }}
                  aria-current={conv?.id === c.id ? "true" : undefined}
                  className={`min-h-target flex-1 truncate rounded-xl px-3 text-start text-sm font-semibold ${
                    conv?.id === c.id ? "bg-brand-soft text-brand" : "hover:bg-surface-2"
                  }`}
                >
                  {c.title}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteConversation(c.id);
                    if (conv?.id === c.id) startNew();
                  }}
                  className="inline-flex min-h-target min-w-target items-center justify-center rounded-xl text-muted hover:bg-danger-soft hover:text-danger"
                  aria-label={`${t.companion.deleteChat}: ${c.title}`}
                >
                  <IconTrash size={18} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </aside>

      {/* Chat */}
      <section aria-labelledby={`${ids}-title`} className="order-1 min-w-0 lg:order-2">
        <header>
          <p className="eyebrow">{t.home.companionEyebrow}</p>
          <h1 id={`${ids}-title`} className="mt-2 font-display text-4xl font-semibold tracking-tight sm:text-5xl">
            {t.companion.title}
          </h1>
          <p className="mt-2 text-lg text-muted">{t.companion.intro}</p>
          <p className="mt-4 flex items-start gap-2 rounded-2xl border border-accent/50 bg-surface-2 px-4 py-3 text-sm">
            <IconShield size={20} className="shrink-0 text-accent-ink" />
            {t.companion.disclaimer}
          </p>
        </header>

        <div className="mt-6 space-y-6">
          {messages.length === 0 && (
            <div data-theme="dark" className="hero-stage-bg relative isolate overflow-hidden rounded-[2rem] p-6 text-fg sm:p-8">
              <div className="girih absolute inset-0 -z-10 opacity-60" aria-hidden="true" />
              <svg className="decorative absolute -end-10 -top-10 size-48 opacity-30" viewBox="-50 -50 100 100" aria-hidden="true">
                <g fill="none" stroke="#d6b46a" strokeWidth="0.8">
                  <rect x="-30" y="-30" width="60" height="60" />
                  <rect x="-30" y="-30" width="60" height="60" transform="rotate(45)" />
                  <circle r="14" />
                </g>
              </svg>
              <p className="font-display text-2xl font-semibold sm:text-3xl">{t.companion.emptyTitle}</p>
              <h2 className="eyebrow mt-6">{t.companion.suggestedTitle}</h2>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {dictionaries[answerLang].companion.suggestions.map((s) => (
                  <li key={s}>
                    <button
                      type="button"
                      onClick={() => void ask(s)}
                      lang={answerLang}
                      className="glass lift press min-h-target w-full rounded-2xl px-4 py-3 text-start font-semibold"
                    >
                      {s}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {messages.map((m, i) => (
            <MessageView
              key={i}
              message={m}
              answerLang={conv?.lang ?? answerLang}
              msgKey={`${conv?.id ?? "new"}-${i}`}
              streaming={busy && i === messages.length - 1}
              speaking={speakingIdx === i}
              onReadAloud={() => readAloud(i, m.content)}
              onRetry={i === messages.length - 1 && !busy && (m.notice === "error" || m.notice === "rate_limited") ? retry : undefined}
            />
          ))}
          <div ref={endRef} />
        </div>

        {/* Composer */}
        {!online && (
          <p role="status" className="mt-6 rounded-2xl border border-accent bg-surface-2 p-4 font-semibold" data-testid="companion-offline">
            {t.offline.companionOffline}
          </p>
        )}
        <form onSubmit={submit} className="sticky bottom-3 mt-6 rounded-3xl glass p-4">
          {focusRef && (
            <p className="mb-3 inline-flex items-center gap-1 rounded-full bg-brand-soft ps-4 text-sm font-semibold text-brand">
              {fmt(t.companion.focusVerse, { ref: focusRef })}
              <button
                type="button"
                onClick={() => setFocusRef(null)}
                className="inline-flex min-h-target min-w-target items-center justify-center rounded-full"
                aria-label={t.companion.clearFocus}
              >
                <IconClose size={16} />
              </button>
            </p>
          )}
          <label htmlFor={`${ids}-q`} className="sr-only">
            {t.companion.inputLabel}
          </label>
          <textarea
            id={`${ids}-q`}
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void ask(input);
              }
            }}
            rows={2}
            maxLength={2000}
            lang={answerLang}
            dir={answerLang === "ar" ? "rtl" : "ltr"}
            placeholder={t.companion.placeholder}
            className="w-full resize-y rounded-2xl border-2 border-line-strong bg-surface px-4 py-3 text-lg focus:border-brand"
          />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label htmlFor={`${ids}-lang`} className="text-sm font-semibold text-muted">
                {t.companion.answerLanguage}
              </label>
              <select
                id={`${ids}-lang`}
                value={answerLang}
                onChange={(e) => setAnswerLang(e.target.value as Lang)}
                className="min-h-target rounded-xl border border-line bg-card px-2 font-semibold"
              >
                {LANGS.map((l) => (
                  <option key={l} value={l} lang={l}>
                    {dictionaries[l].meta.nativeName}
                  </option>
                ))}
              </select>
            </div>
            <div className="min-w-56">
              <Switch label={t.companion.plainToggle} checked={simple} onChange={setSimple} />
            </div>
            <div className="ms-auto flex items-center gap-2">
              <Button variant={listening ? "danger" : "secondary"} onClick={toggleVoice} aria-pressed={listening} size="icon">
                {listening ? <IconStop size={18} /> : <IconMic size={20} />}
                <span className="sr-only">{t.companion.voiceInput}</span>
              </Button>
              {busy ? (
                <Button variant="secondary" onClick={() => abortRef.current?.abort()}>
                  <IconStop size={18} />
                  {t.companion.stop}
                </Button>
              ) : (
                <Button type="submit" disabled={!input.trim() || !online}>
                  <IconSend size={18} className="rtl:-scale-x-100" />
                  {t.companion.send}
                </Button>
              )}
            </div>
          </div>
          {listening && (
            <p className="mt-2 text-sm font-semibold text-brand" aria-hidden="true">
              {t.companion.listening}
            </p>
          )}
        </form>
      </section>
    </div>
  );
}

export function stripCitations(s: string) {
  return s.replace(/\[[SH]\d+\]/g, "").replace(/\*\*/g, "");
}
