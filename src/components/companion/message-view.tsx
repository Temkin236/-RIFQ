"use client";

import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { IconArrow, IconSpeaker, IconStop } from "@/components/ui/icons";
import type { ChatMessage } from "@/lib/ai/chat-store";
import type { Source } from "@/lib/ai/retrieve";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import type { Lang } from "@/lib/prefs/types";

/** Inline formatting: **bold** and [S1] citations (rendered as links to the source card). */
function inline(text: string, msgKey: string, valid: Set<string>, citeLabel: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|\[S\d+\])/g);
  return parts.map((p, i) => {
    const cite = p.match(/^\[(S\d+)\]$/);
    if (cite) {
      if (!valid.has(cite[1])) return null; // never show a citation that has no verified source
      const n = cite[1].slice(1);
      return (
        <a
          key={i}
          href={`#src-${msgKey}-${cite[1]}`}
          className="mx-0.5 inline-flex min-w-6 items-center justify-center rounded-md bg-brand-soft px-1.5 align-baseline text-sm font-bold text-brand no-underline hover:underline"
        >
          <span aria-hidden="true">{n}</span>
          <span className="sr-only">{fmt(citeLabel, { n })}</span>
        </a>
      );
    }
    if (p.startsWith("**") && p.endsWith("**")) return <strong key={i}>{p.slice(2, -2)}</strong>;
    return <Fragment key={i}>{p}</Fragment>;
  });
}

/** Minimal, safe Markdown subset: paragraphs and bullet/numbered lists. No raw HTML. */
function RichText({ text, msgKey, valid, citeLabel }: { text: string; msgKey: string; valid: Set<string>; citeLabel: string }) {
  const blocks = text.split(/\n{2,}/);
  return (
    <>
      {blocks.map((block, bi) => {
        const lines = block.split("\n").filter((l) => l.trim());
        const isList = lines.length > 0 && lines.every((l) => /^\s*([-*•]|\d+[.)])\s+/.test(l));
        if (isList) {
          const ordered = /^\s*\d/.test(lines[0]);
          const Tag = ordered ? "ol" : "ul";
          return (
            <Tag key={bi} className={`my-3 space-y-1.5 ps-6 ${ordered ? "list-decimal" : "list-disc"}`}>
              {lines.map((l, li) => (
                <li key={li}>{inline(l.replace(/^\s*([-*•]|\d+[.)])\s+/, ""), msgKey, valid, citeLabel)}</li>
              ))}
            </Tag>
          );
        }
        const heading = lines.length === 1 && /^#{1,4}\s+/.test(lines[0]);
        if (heading) {
          return (
            <p key={bi} className="mt-4 font-semibold">
              {inline(lines[0].replace(/^#{1,4}\s+/, ""), msgKey, valid, citeLabel)}
            </p>
          );
        }
        return (
          <p key={bi} className="my-3 first:mt-0 last:mb-0">
            {lines.map((l, li) => (
              <Fragment key={li}>
                {li > 0 && <br />}
                {inline(l, msgKey, valid, citeLabel)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </>
  );
}

function SourceCard({ s, msgKey, answerLang }: { s: Source; msgKey: string; answerLang: Lang }) {
  const { t } = useI18n();
  const ref = `${s.surah}:${s.ayah}`;
  const showAm = answerLang === "am";
  return (
    <li id={`src-${msgKey}-${s.id}`} tabIndex={-1} className="scroll-mt-28 rounded-2xl border border-line bg-surface p-4 focus:outline-3 focus:outline-[var(--focus)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <span className="inline-flex min-w-6 justify-center rounded-md bg-brand px-1.5 text-on-brand">{s.id.slice(1)}</span>
          <span>
            {answerLang === "ar" ? s.surahNameAr : s.surahName} {ref}
          </span>
        </p>
        <Link href={`/quran/${s.surah}?ayah=${s.ayah}`} className="inline-flex min-h-target items-center gap-1 text-sm font-semibold text-brand underline-offset-4 hover:underline">
          {fmt(t.companion.openVerse, { ref })}
          <IconArrow size={16} className="rtl:-scale-x-100" />
        </Link>
      </div>
      <p className="mt-2 text-xs font-semibold uppercase tracking-[0.12em] text-accent-ink">{t.companion.sourceQuran}</p>
      <p lang="ar" dir="rtl" className="mt-1 font-quran text-2xl leading-[2.1] text-fg">
        {s.ar}
      </p>
      <p className="mt-2 text-xs font-semibold uppercase tracking-[0.12em] text-accent-ink">
        {t.companion.sourceTranslation} · {showAm ? "Sadiq & Sani Habib" : "Saheeh International"}
      </p>
      <p lang={showAm ? "am" : "en"} dir="ltr" className="mt-1 text-fg">
        {showAm ? s.am : s.en}
      </p>
    </li>
  );
}

export function MessageView({
  message,
  answerLang,
  msgKey,
  streaming,
  speaking,
  onReadAloud,
  onRetry,
}: {
  message: ChatMessage;
  answerLang: Lang;
  msgKey: string;
  streaming: boolean;
  speaking: boolean;
  onReadAloud: () => void;
  onRetry?: () => void;
}) {
  const { t } = useI18n();

  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-3xl rounded-ee-md bg-brand px-5 py-3 text-on-brand">
          <p className="sr-only">{t.companion.you}:</p>
          <p className="whitespace-pre-wrap text-lg">{message.content}</p>
        </div>
      </div>
    );
  }

  const sources = message.sources ?? [];
  const valid = new Set(sources.map((s) => s.id));
  const cited = new Set([...message.content.matchAll(/\[(S\d+)\]/g)].map((m) => m[1]).filter((id) => valid.has(id)));
  // Show only the sources the answer cites; with no AI text (fallback), show all matches.
  const shown = message.content ? sources.filter((s) => cited.has(s.id)) : sources;
  const notices: Record<NonNullable<ChatMessage["notice"]>, string> = {
    ai_unconfigured: t.companion.aiUnconfigured,
    refused: t.companion.refused,
    error: t.companion.error,
    rate_limited: t.companion.rateLimited,
    invalid: t.companion.invalid,
  };

  return (
    <article aria-busy={streaming} className="glass relative rounded-3xl rounded-ss-md border-s-4 !border-s-accent p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold text-brand">{t.companion.assistant}</h3>
        {message.content && !streaming && (
          <button
            type="button"
            onClick={onReadAloud}
            aria-pressed={speaking}
            className="inline-flex min-h-target items-center gap-1.5 rounded-xl px-3 text-sm font-semibold hover:bg-surface-2"
          >
            {speaking ? <IconStop size={16} /> : <IconSpeaker size={18} />}
            {speaking ? t.companion.stopReading : t.companion.readAloud}
          </button>
        )}
      </div>

      {streaming && !message.content && !message.notice && (
        <p className="mt-2 flex items-center gap-2 text-muted">
          <span aria-hidden="true" className="inline-flex h-4 items-end gap-0.5">
            <span className="eq-bar h-full w-1 rounded bg-brand" />
            <span className="eq-bar h-full w-1 rounded bg-brand [animation-delay:150ms]" />
            <span className="eq-bar h-full w-1 rounded bg-brand [animation-delay:300ms]" />
          </span>
          {t.companion.thinking}
        </p>
      )}

      {message.notice && (
        <p role={message.notice === "ai_unconfigured" ? undefined : "alert"} className={`mt-2 rounded-2xl px-4 py-3 text-sm font-semibold ${message.notice === "ai_unconfigured" ? "bg-surface-2 text-fg" : "bg-danger-soft text-danger"}`}>
          {notices[message.notice]}
        </p>
      )}
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="press mt-3 inline-flex min-h-target items-center gap-2 rounded-xl border-2 border-brand px-4 font-semibold text-brand hover:bg-brand-soft"
          data-testid="companion-retry"
        >
          {t.common.retry}
        </button>
      )}

      {message.content && (
        <>
          <p className="mt-2 text-xs font-semibold uppercase tracking-[0.12em] text-accent-ink">{t.companion.explanationLabel}</p>
          <div lang={answerLang} dir={answerLang === "ar" ? "rtl" : "ltr"} className="mt-2 text-lg leading-relaxed text-fg">
            <RichText text={message.content} msgKey={msgKey} valid={valid} citeLabel={t.companion.citation} />
          </div>
        </>
      )}

      {shown.length > 0 && (
        <section aria-label={t.companion.sourcesTitle} className="mt-5">
          <h4 className="text-sm font-semibold">{t.companion.sourcesTitle}</h4>
          <ol className="mt-2 grid gap-3">
            {shown.map((s) => (
              <SourceCard key={s.id} s={s} msgKey={msgKey} answerLang={answerLang} />
            ))}
          </ol>
        </section>
      )}
    </article>
  );
}
