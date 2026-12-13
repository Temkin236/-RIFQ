"use client";

import { OfflineQuran } from "@/components/offline/offline-quran";
import Link from "next/link";
import { useEffect, useId, useMemo, useState } from "react";
import { Segmented } from "@/components/ui/controls";
import { IconArrow, IconBookmark } from "@/components/ui/icons";
import { fmt, formatNumber } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import { surahName } from "@/lib/quran/meta";
import { useReading } from "@/lib/quran/reading-store";
import { PASSAGES } from "@/lib/quran/passages";
import { normalizeDigits, parseRef } from "@/lib/quran/refs";
import { normalizeArabic } from "@/lib/quran/text";
import type { JuzRange, SurahMeta } from "@/lib/quran/types";

const simplify = (s: string) =>
  normalizeArabic(normalizeDigits(s))
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\p{L}\p{N}]/gu, "");

export function LibraryView({ surahs, juz }: { surahs: SurahMeta[]; juz: JuzRange[] }) {
  const { t, lang } = useI18n();
  const reading = useReading();
  const [tab, setTab] = useState<"surah" | "juz">("surah");
  const [q, setQ] = useState("");
  const filterId = useId();

  const filtered = useMemo(() => {
    const needle = simplify(q.trim());
    if (!needle) return surahs;
    return surahs.filter(
      (s) =>
        String(s.id) === needle ||
        simplify(s.nameTr).includes(needle) ||
        simplify(s.nameEn).includes(needle) ||
        simplify(s.nameAr).includes(needle),
    );
  }, [q, surahs]);

  // "2:255" jumps straight to a verse; well-known passage names ("Ayat al-Kursi") find their verse.
  const verseHits = useMemo(() => {
    const raw = q.trim();
    if (!raw) return [];
    const direct = parseRef(raw);
    if (direct) return [{ s: direct.surah, a: direct.ayah }];
    const needle = simplify(raw);
    if (needle.length < 3) return [];
    return PASSAGES.filter((p) => p.names.some((n) => simplify(n).includes(needle) || needle.includes(simplify(n)))).map(({ s, a }) => ({ s, a }));
  }, [q]);

  const last = reading.last ? surahs[reading.last.s - 1] : null;
  const ref = (c: number, v: number) => `${surahName(surahs[c - 1], lang)} ${c}:${v}`;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <header className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">{t.library.title}</h1>
          <p className="mt-3 max-w-2xl text-lg text-muted">{t.library.subtitle}</p>
        </div>
        {last && reading.last && (
          <Link
            href={`/quran/${last.id}?ayah=${reading.last.a}`}
            className="group flex items-center gap-4 rounded-2xl border-2 border-brand bg-card px-5 py-4 shadow-soft"
          >
            <span>
              <span className="block text-sm font-semibold text-accent-ink">{t.library.continue}</span>
              <span className="block text-lg font-semibold">
                {fmt(t.library.continueAt, { surah: surahName(last, lang), ayah: formatNumber(reading.last.a, lang) })}
              </span>
            </span>
            <IconArrow className="text-brand rtl:-scale-x-100" />
          </Link>
        )}
      </header>

      <div className="mt-10 grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
        <div>
          <label htmlFor={filterId} className="font-semibold">
            {t.library.filterLabel}
          </label>
          <input
            id={filterId}
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.library.filterPlaceholder}
            className="mt-2 min-h-target w-full rounded-2xl border-2 border-line-strong bg-card px-4 text-lg placeholder:text-muted focus:border-brand"
            aria-describedby={`${filterId}-count`}
          />
        </div>
        <div className="md:w-80">
          <Segmented
            label={t.library.browseBy}
            hideLabel
            value={tab}
            onChange={setTab}
            options={[
              { value: "surah", label: t.library.bySurah },
              { value: "juz", label: t.library.byJuz },
            ]}
          />
        </div>
      </div>
      <p id={`${filterId}-count`} className="sr-only" aria-live="polite">
        {!q ? "" : [filtered.length || !verseHits.length ? fmt(t.library.resultsCount, { n: filtered.length }) : "", verseHits.length ? fmt(t.library.versesFound, { n: verseHits.length }) : ""].filter(Boolean).join(" ")}
      </p>

      {verseHits.length > 0 && tab === "surah" && (
        <section aria-labelledby="verse-hits" className="mt-8">
          <h2 id="verse-hits" className="text-lg font-semibold">
            {t.library.goToVerse}
          </h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {verseHits.map((h) => (
              <li key={`${h.s}:${h.a}`}>
                <Link
                  href={`/quran/${h.s}?ayah=${h.a}`}
                  className="inline-flex min-h-target items-center gap-2 rounded-full border-2 border-brand bg-card px-4 font-semibold hover:bg-brand-soft"
                  data-testid="verse-hit"
                >
                  {ref(h.s, h.a)}
                  <IconArrow size={16} className="rtl:-scale-x-100" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {tab === "surah" && <ContentHits query={q} skip={!!parseRef(q.trim())} surahs={surahs} />}

      {reading.bookmarks.length > 0 && tab === "surah" && !q && (
        <section aria-labelledby="bm-title" className="secondary-ui mt-8">
          <h2 id="bm-title" className="flex items-center gap-2 text-lg font-semibold">
            <IconBookmark size={18} filled className="text-accent-ink" />
            {t.library.bookmarks}
          </h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {reading.bookmarks.slice(0, 12).map((b) => (
              <li key={`${b.s}:${b.a}`}>
                <Link
                  href={`/quran/${b.s}?ayah=${b.a}`}
                  className="inline-flex min-h-target items-center rounded-full border border-line bg-card px-4 text-sm font-semibold hover:border-brand"
                >
                  {ref(b.s, b.a)}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {tab === "surah" ? (
        filtered.length ? (
          <ol className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((s) => {
              const prog = reading.progress[s.id];
              const pct = prog ? Math.round((prog.a / s.verses) * 100) : 0;
              return (
                <li key={s.id}>
                  <Link
                    href={`/quran/${s.id}`}
                    className="group flex items-center gap-4 rounded-2xl glass p-4 shadow-soft transition-colors hover:border-brand"
                  >
                    <span
                      aria-hidden="true"
                      className="flex size-12 shrink-0 rotate-45 items-center justify-center rounded-xl border-2 border-accent/60 bg-surface-2"
                    >
                      <span className="-rotate-45 font-semibold tabular-nums text-accent-ink">{formatNumber(s.id, lang)}</span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-lg font-semibold group-hover:text-brand">
                        <span className="sr-only">{s.id}. </span>
                        {lang === "ar" ? s.nameAr : s.nameTr}
                      </span>
                      <span className="block truncate text-sm text-muted">
                        {lang === "ar" ? s.nameTr : s.nameEn} · {fmt(t.library.verses, { n: formatNumber(s.verses, lang) })} ·{" "}
                        {s.type === "meccan" ? t.library.meccan : t.library.medinan}
                      </span>
                      {pct > 0 && (
                        <span className="mt-2 block">
                          <span className="sr-only">{fmt(t.reader.progress, { pct })}</span>
                          <span aria-hidden="true" className="block h-1.5 overflow-hidden rounded-full bg-surface-2">
                            <span className="block h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
                          </span>
                        </span>
                      )}
                    </span>
                    {lang !== "ar" && (
                      <span lang="ar" dir="rtl" className="decorative font-quran text-2xl text-fg" aria-hidden="true">
                        {s.nameAr}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ol>
        ) : verseHits.length ? null : (
          <p className="mt-10 rounded-2xl border border-dashed border-line-strong p-10 text-center text-lg text-muted">
            {fmt(t.library.noResults, { q })}
          </p>
        )
      ) : (
        <ol className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {juz.map((j) => (
            <li key={j.juz}>
              <Link
                href={`/quran/${j.start.chapter}?ayah=${j.start.verse}`}
                className="flex h-full flex-col rounded-2xl glass p-4 shadow-soft hover:border-brand"
              >
                <span className="text-lg font-semibold">{fmt(t.library.juzTitle, { n: formatNumber(j.juz, lang) })}</span>
                <span className="text-sm text-muted">
                  {fmt(t.library.juzRange, { from: ref(j.start.chapter, j.start.verse), to: ref(j.end.chapter, j.end.verse) })}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
      <div className="secondary-ui mt-16">
        <OfflineQuran />
      </div>
    </div>
  );
}

type ContentHit = { s: number; a: number; en: string; am: string };
type ContentState = { q: string; status: "loading" | "ok" | "error"; hits: ContentHit[] };

/** Searches the words of the verses and their attributed translations (server-side index). */
function ContentHits({ query, skip, surahs }: { query: string; skip: boolean; surahs: SurahMeta[] }) {
  const { t, lang } = useI18n();
  const q = query.trim();
  const active = !skip && q.length >= 3;
  const [state, setState] = useState<ContentState | null>(null);

  useEffect(() => {
    if (!active) return;
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      setState({ q, status: "loading", hits: [] });
      fetch(`/api/quran/search?q=${encodeURIComponent(q)}`, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((d: { hits: ContentHit[] }) => setState({ q, status: "ok", hits: d.hits }))
        .catch((e: unknown) => {
          if ((e as Error)?.name !== "AbortError") setState({ q, status: "error", hits: [] });
        });
    }, 300);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [active, q]);

  if (!active || !state || state.q !== q) return null;
  const useAm = lang === "am";
  return (
    <section aria-labelledby="content-hits" className="mt-8" data-testid="content-hits">
      <h2 id="content-hits" className="text-lg font-semibold">
        {fmt(t.about.contentHits, { q })}
      </h2>
      <p className="sr-only" aria-live="polite">
        {state.status === "loading" ? t.about.contentSearching : state.status === "error" ? t.about.contentError : state.hits.length ? fmt(t.library.versesFound, { n: state.hits.length }) : t.about.contentNone}
      </p>
      {state.status === "loading" && <p className="mt-3 text-muted">{t.about.contentSearching}</p>}
      {state.status === "error" && <p className="mt-3 text-danger">{t.about.contentError}</p>}
      {state.status === "ok" && !state.hits.length && <p className="mt-3 text-muted">{t.about.contentNone}</p>}
      {state.status === "ok" && state.hits.length > 0 && (
        <>
          <ul className="mt-3 grid gap-2 md:grid-cols-2">
            {state.hits.map((h) => (
              <li key={`${h.s}:${h.a}`}>
                <Link
                  href={`/quran/${h.s}?ayah=${h.a}`}
                  className="block rounded-2xl border border-line bg-card p-4 hover:border-brand"
                  data-testid="content-hit"
                >
                  <span className="block text-sm font-semibold text-accent-ink">
                    {surahName(surahs[h.s - 1], lang)} {h.s}:{h.a}
                  </span>
                  <span lang={useAm ? "am" : "en"} className="mt-1 line-clamp-3 block">
                    {useAm ? h.am : h.en}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted">{useAm ? t.reader.sourceAm : t.reader.sourceEn}</p>
        </>
      )}
    </section>
  );
}
