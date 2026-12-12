"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";

/**
 * Tafsir and hadith for one verse, from the Quran Foundation API through /api/quran/study.
 * The button only appears when the server reports the integration is configured, so the
 * feature is never shown as working when it is not.
 */

type Status = "unknown" | "ok" | "unconfigured";
let status: Status = "unknown";
let statusPromise: Promise<void> | null = null;
const listeners = new Set<() => void>();

function loadStatus() {
  statusPromise ??= fetch("/api/quran/study?kind=status")
    .then((r) => (r.ok ? r.json() : { status: "unconfigured" }))
    .then((b: { status?: string }) => {
      status = b.status === "ok" ? "ok" : "unconfigured";
    })
    .catch(() => {
      // Offline or failed: hide the feature for now and allow another check later.
      status = "unconfigured";
      statusPromise = null;
    })
    .finally(() => listeners.forEach((l) => l()));
}

export function useStudyAvailable(): boolean {
  const s = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      loadStatus();
      return () => listeners.delete(cb);
    },
    () => status,
    () => "unknown" as Status,
  );
  return s === "ok";
}

interface TafsirPayload {
  status: string;
  attribution?: string;
  tafsir?: {
    resource: { id: number; name: string; author: string };
    paragraphs: string[];
    range?: { from: string; to: string };
    languageFallback: boolean;
  };
  options?: { id: number; name: string; author: string }[];
}
interface HadithPayload {
  status: string;
  attribution?: string;
  hadith?: {
    items: { collection: string; hadithNumber: string; chapterTitle?: string; paragraphs: string[]; grades: { grade: string; gradedBy?: string }[] }[];
  };
}

type Load<T> = { state: "loading" } | { state: "done"; data: T } | { state: "error"; code: "error" | "rate_limited" };

function useStudy<T>(url: string | null, nonce: number): Load<T> {
  const [result, setResult] = useState<{ key: string; value: Load<T> } | null>(null);
  const key = `${url}#${nonce}`;
  useEffect(() => {
    if (!url) return;
    const ctrl = new AbortController();
    fetch(url, { signal: ctrl.signal })
      .then(async (r) => {
        if (r.status === 429) return setResult({ key, value: { state: "error", code: "rate_limited" } });
        if (!r.ok) return setResult({ key, value: { state: "error", code: "error" } });
        setResult({ key, value: { state: "done", data: (await r.json()) as T } });
      })
      .catch((e) => {
        if ((e as Error).name !== "AbortError") setResult({ key, value: { state: "error", code: "error" } });
      });
    return () => ctrl.abort();
  }, [url, key]);
  return result?.key === key ? result.value : { state: "loading" };
}

export function VerseStudyPanel({ id, verseRef }: { id: string; verseRef: string }) {
  const { t, lang } = useI18n();
  const [tafsirId, setTafsirId] = useState<number | null>(null);
  const [nonce, setNonce] = useState(0);
  const base = `/api/quran/study?ref=${encodeURIComponent(verseRef)}&lang=${lang}`;
  const tafsir = useStudy<TafsirPayload>(`${base}&kind=tafsir${tafsirId ? `&tafsir=${tafsirId}` : ""}`, nonce);
  const hadith = useStudy<HadithPayload>(`${base}&kind=hadith`, nonce);
  const headingId = `${id}-h`;
  const selectId = `${id}-sel`;

  const retry = (
    <button type="button" onClick={() => setNonce((n) => n + 1)} className="ms-2 underline underline-offset-4 min-h-target">
      {t.common.retry}
    </button>
  );
  const failure = (l: Load<unknown>) =>
    l.state === "error" ? (
      <p role="alert" className="text-fg">
        {l.code === "rate_limited" ? t.study.rateLimited : t.study.error}
        {retry}
      </p>
    ) : null;

  const source = tafsir.state === "done" ? tafsir.data.attribution : hadith.state === "done" ? hadith.data.attribution : undefined;

  return (
    <section id={id} aria-labelledby={headingId} className="mt-5 rounded-2xl border-2 border-line bg-surface-2/60 p-4 sm:p-5" data-testid="study-panel">
      <h3 id={headingId} className="sr-only">
        {fmt(t.study.region, { ref: verseRef })}
      </h3>

      <div aria-busy={tafsir.state === "loading"}>
        <h4 className="text-base font-bold text-fg">{t.study.tafsir}</h4>
        {tafsir.state === "loading" && <p className="mt-2 text-muted" role="status">{t.study.loading}</p>}
        {failure(tafsir)}
        {tafsir.state === "done" && (tafsir.data.status !== "ok" || !tafsir.data.tafsir ? (
          <p className="mt-2 text-muted">{t.study.empty}</p>
        ) : (
          <div className="mt-2 space-y-3" data-testid="study-tafsir">
            {tafsir.data.options && tafsir.data.options.length > 1 && (
              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor={selectId} className="text-sm font-semibold text-fg">
                  {t.study.chooseTafsir}
                </label>
                <select
                  id={selectId}
                  value={tafsir.data.tafsir.resource.id}
                  onChange={(e) => setTafsirId(Number(e.target.value))}
                  className="min-h-target rounded-xl border-2 border-line bg-surface px-2 text-fg"
                >
                  {tafsir.data.options.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <p className="text-sm text-muted">
              <cite className="not-italic font-semibold text-fg">{tafsir.data.tafsir.resource.name}</cite>
              {tafsir.data.tafsir.resource.author && <> · {fmt(t.study.by, { author: tafsir.data.tafsir.resource.author })}</>}
            </p>
            {tafsir.data.tafsir.languageFallback && <p className="text-sm text-muted">{t.study.englishOnly}</p>}
            {tafsir.data.tafsir.range && (
              <p className="text-sm text-muted">{fmt(t.study.covers, tafsir.data.tafsir.range)}</p>
            )}
            <div lang={tafsir.data.tafsir.languageFallback ? "en" : undefined} translate="no" className="max-h-[28rem] space-y-3 overflow-y-auto pe-1 text-fg" tabIndex={0} aria-label={tafsir.data.tafsir.resource.name}>
              {tafsir.data.tafsir.paragraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6" aria-busy={hadith.state === "loading"}>
        <h4 className="text-base font-bold text-fg">{t.study.hadith}</h4>
        {hadith.state === "loading" && <p className="mt-2 text-muted" role="status">{t.study.loading}</p>}
        {failure(hadith)}
        {hadith.state === "done" && (hadith.data.status !== "ok" || !hadith.data.hadith ? (
          <p className="mt-2 text-muted">{t.study.empty}</p>
        ) : (
          <ul className="mt-2 space-y-4" data-testid="study-hadith">
            {lang !== "en" && <li className="text-sm text-muted">{t.study.hadithEnglish}</li>}
            {hadith.data.hadith.items.map((h) => (
              <li key={`${h.collection}-${h.hadithNumber}`} className="rounded-xl border border-line bg-surface p-3">
                <p className="font-semibold text-fg">
                  <cite className="not-italic">{fmt(t.study.hadithRef, { collection: h.collection, n: h.hadithNumber })}</cite>
                </p>
                {h.chapterTitle && <p className="text-sm text-muted">{h.chapterTitle}</p>}
                <div translate="no" className="mt-2 space-y-2 text-fg">
                  {h.paragraphs.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
                <p className="mt-2 text-sm text-muted">
                  {h.grades.length
                    ? h.grades.map((g) => (g.gradedBy ? fmt(t.study.gradedBy, { grade: g.grade, by: g.gradedBy }) : fmt(t.study.grade, { grade: g.grade }))).join(" · ")
                    : t.study.noGrade}
                </p>
              </li>
            ))}
          </ul>
        ))}
      </div>

      {source && (
        <p className="mt-5 border-t border-line pt-3 text-sm text-muted" data-testid="study-source">
          {fmt(t.study.source, { source })} {t.study.notFatwa}
        </p>
      )}
    </section>
  );
}
