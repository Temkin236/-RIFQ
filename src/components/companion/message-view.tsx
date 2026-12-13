"use client";

import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { IconArrow, IconShield, IconSpeaker, IconStop } from "@/components/ui/icons";
import type { ChatMessage } from "@/lib/ai/chat-store";
import { needsWarning } from "@/lib/ai/citations";
import type { HadithSource } from "@/lib/ai/hadith-evidence";
import type { Source } from "@/lib/ai/retrieve";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import type { Lang } from "@/lib/prefs/types";

type CiteLabels = { verse: string; hadith: string };

/** Inline formatting: **bold** and [S1]/[H1] citations (rendered as links to the source card). */
function inline(text: string, msgKey: string, valid: Set<string>, labels: CiteLabels): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|\[[SH]\d+\])/g);
  return parts.map((p, i) => {
    const cite = p.match(/^\[([SH]\d+)\]$/);
    if (cite) {
      if (!valid.has(cite[1])) return null; // never show a citation that has no verified source
      const n = cite[1].slice(1);
      const isHadith = cite[1][0] === "H";
      return (
        <a
          key={i}
          href={`#src-${msgKey}-${cite[1]}`}
          className={`mx-0.5 inline-flex min-w-6 items-center justify-center rounded-md px-1.5 align-baseline text-sm font-bold no-underline hover:underline ${isHadith ? "bg-surface-2 text-accent-ink" : "bg-brand-soft text-brand"}`}
        >
          <span aria-hidden="true">{isHadith ? `H${n}` : n}</span>
          <span className="sr-only">{fmt(isHadith ? labels.hadith : labels.verse, { n })}</span>
        </a>
      );
    }
    if (p.startsWith("**") && p.endsWith("**")) return <strong key={i}>{p.slice(2, -2)}</strong>;
    return <Fragment key={i}>{p}</Fragment>;
  });
}

/** Minimal, safe Markdown subset: paragraphs and bullet/numbered lists. No raw HTML. */
function RichText({ text, msgKey, valid, labels }: { text: string; msgKey: string; valid: Set<string>; labels: CiteLabels }) {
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
                <li key={li}>{inline(l.replace(/^\s*([-*•]|\d+[.)])\s+/, ""), msgKey, valid, labels)}</li>
              ))}
            </Tag>
          );
        }
        const heading = lines.length === 1 && /^#{1,4}\s+/.test(lines[0]);
        if (heading) {
          return (
            <p key={bi} className="mt-4 font-semibold">
              {inline(lines[0].replace(/^#{1,4}\s+/, ""), msgKey, valid, labels)}
            </p>
          );
        }
        return (
          <p key={bi} className="my-3 first:mt-0 last:mb-0">
            {lines.map((l, li) => (
              <Fragment key={li}>
                {li > 0 && <br />}
                {inline(l, msgKey, valid, labels)}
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

function HadithCard({ h, msgKey }: { h: HadithSource; msgKey: string }) {
  const { t } = useI18n();
  return (
    <li id={`src-${msgKey}-${h.id}`} tabIndex={-1} data-testid="hadith-source" className="scroll-mt-28 rounded-2xl border border-line bg-surface p-4 focus:outline-3 focus:outline-[var(--focus)]">
      <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
        <span className="inline-flex min-w-6 justify-center rounded-md border border-accent bg-surface-2 px-1.5 text-accent-ink">{h.id}</span>
        <span>
          {h.collectionName} {h.hadithNumber}
        </span>
      </p>
      <p className="mt-1 text-sm text-muted" data-testid="hadith-source-grade">
        {fmt(t.evidence.hadithGrade, { grade: h.grade, by: h.gradedBy })}
      </p>
      <p className="mt-2 text-xs font-semibold uppercase tracking-[0.12em] text-accent-ink">{t.evidence.hadithSourceLabel}</p>
      {h.ar && (
        <p lang="ar" dir="rtl" className="mt-1 text-xl leading-loose text-fg">
          {h.ar}
        </p>
      )}
      {h.en && (
        <p lang="en" dir="ltr" className="mt-2 text-fg">
          {h.en}
        </p>
      )}
      <p className="mt-2 text-xs text-muted">{t.evidence.hadithOrigin}</p>
      <div className="mt-2 flex flex-wrap gap-x-4">
        <Link href={`/hadith?id=${h.recordId}`} className="inline-flex min-h-target items-center gap-1 text-sm font-semibold text-brand underline-offset-4 hover:underline">
          {t.evidence.hadithOpen}
          <IconArrow size={16} className="rtl:-scale-x-100" />
        </Link>
        <a href={h.sourceUrl} rel="noopener noreferrer" target="_blank" className="inline-flex min-h-target items-center text-sm font-semibold text-brand underline-offset-4 hover:underline">
          {t.evidence.hadithSunnah}
        </a>
      </div>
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
  const hadith = message.hadith ?? [];
  const valid = new Set([...sources.map((s) => s.id), ...hadith.map((h) => h.id)]);
  const cited = new Set([...message.content.matchAll(/\[([SH]\d+)\]/g)].map((m) => m[1]).filter((id) => valid.has(id)));
  // Show only the sources the answer cites; with no AI text (fallback), show all matches.
  const shown = message.content ? sources.filter((s) => cited.has(s.id)) : sources;
  const shownHadith = message.content ? hadith.filter((h) => cited.has(h.id)) : hadith;
  const hadithNote =
    message.hadithStatus === "unconfigured"
      ? t.evidence.hadithUnconfigured
      : message.hadithStatus === "unavailable"
        ? t.evidence.hadithUnavailable
        : message.hadithStatus === "ok" && hadith.length === 0
          ? t.evidence.hadithNone
          : null;
  const check = message.check;
  const labels = { verse: t.companion.citation, hadith: t.evidence.hadithCitation };
  const notices: Record<NonNullable<ChatMessage["notice"]>, string> = {
    ai_unconfigured: t.companion.aiUnconfigured,
    no_evidence: t.evidence.noEvidence,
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

      {message.kind === "ruling" && (
        <div data-testid="ruling-banner" className="mt-3 flex gap-3 rounded-2xl border-2 border-accent bg-surface-2 px-4 py-3 text-fg">
          <IconShield size={22} className="mt-0.5 shrink-0 text-accent-ink" />
          <div>
            <p className="font-semibold">{t.evidence.rulingTitle}</p>
            <p className="text-sm">{t.evidence.rulingBody}</p>
          </div>
        </div>
      )}
      {hadithNote && (
        <p data-testid="hadith-note" className="mt-3 rounded-2xl bg-surface-2 px-4 py-3 text-sm text-fg">
          {hadithNote}
        </p>
      )}

      {message.notice && (
        <p
          data-testid="companion-notice"
          data-code={message.notice}
          role={message.notice === "ai_unconfigured" || message.notice === "no_evidence" ? undefined : "alert"}
          className={`mt-2 rounded-2xl px-4 py-3 text-sm font-semibold ${message.notice === "ai_unconfigured" || message.notice === "no_evidence" ? "bg-surface-2 text-fg" : "bg-danger-soft text-danger"}`}
        >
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
            <RichText text={message.content} msgKey={msgKey} valid={valid} labels={labels} />
          </div>
        </>
      )}

      {check && !streaming && (
        <section aria-label={t.evidence.checkTitle} data-testid="answer-check" data-warn={needsWarning(check) ? "true" : "false"} className={`mt-4 rounded-2xl px-4 py-3 text-sm ${needsWarning(check) ? "bg-danger-soft text-fg" : "bg-surface-2 text-fg"}`}>
          <h4 className="font-semibold">{t.evidence.checkTitle}</h4>
          <ul className="mt-1 list-disc space-y-1 ps-5">
            {!needsWarning(check) && <li>{fmt(t.evidence.checkOk, { n: String(check.cited.length) })}</li>}
            {check.unknown.length > 0 && <li>{t.evidence.checkUnknown}</li>}
            {check.unsourcedArabic > 0 && <li>{t.evidence.checkArabic}</li>}
            {check.uncitedHadith && <li>{t.evidence.checkHadith}</li>}
            {check.noCitations && <li>{t.evidence.checkNone}</li>}
          </ul>
        </section>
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
      {shownHadith.length > 0 && (
        <section aria-label={t.evidence.hadithSourceLabel} className="mt-5">
          <h4 className="text-sm font-semibold">{t.evidence.hadithSourceLabel}</h4>
          <ol className="mt-2 grid gap-3">
            {shownHadith.map((h) => (
              <HadithCard key={h.id} h={h} msgKey={msgKey} />
            ))}
          </ol>
        </section>
      )}
    </article>
  );
}
