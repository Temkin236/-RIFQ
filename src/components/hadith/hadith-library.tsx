"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useState } from "react";
import { announce } from "@/components/a11y/announcer";
import { Button } from "@/components/ui/button";
import { IconArrow, IconBookmark, IconCopy } from "@/components/ui/icons";
import { PageHeader } from "@/components/ui/page-header";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import { recordActivity } from "@/lib/garden/store";
import { hadithStore, recordHadithRead, toggleHadithBookmark } from "@/lib/hadith/store";
import { COLLECTION_NAMES, COLLECTIONS, type CollectionSlug, type HadithRecord, type HadithText, type HadithVersion } from "@/lib/hadith/types";

type ListState =
  | { s: "loading" }
  | { s: "unconfigured" }
  | { s: "error" }
  | { s: "ok"; records: HadithRecord[]; total: number; page: number; unsupported?: string };

type Detail =
  | { s: "loading" }
  | { s: "error" }
  | { s: "not_found" | "withheld" | "mismatch" | "source_missing" | "unconfigured"; record?: HadithRecord }
  | { s: "ok"; record: HadithRecord; text: HadithText };

const refLabel = (r: Pick<HadithRecord, "collection" | "hadithNumber">, lang: string) =>
  `${lang === "ar" ? COLLECTION_NAMES[r.collection].ar : COLLECTION_NAMES[r.collection].en} ${r.hadithNumber}`;

function readId(): string | null {
  const id = new URLSearchParams(window.location.search).get("id");
  return id && /^[0-9a-f-]{36}$/i.test(id) ? id : null;
}

const STUDY_MS = 20_000;

export function HadithLibrary() {
  const [id, setId] = useState<string | null>(null);
  useEffect(() => {
    const sync = () => setId(readId());
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);
  const open = useCallback((next: string | null) => {
    window.history.pushState(null, "", next ? `/hadith?id=${next}` : "/hadith");
    setId(next);
    window.scrollTo({ top: 0 });
  }, []);
  return id ? <HadithDetail id={id} onBack={() => open(null)} /> : <LibraryList onOpen={open} />;
}

function LibraryList({ onOpen }: { onOpen: (id: string) => void }) {
  const { t, lang } = useI18n();
  const H = t.hadith;
  const ids = useId();
  const local = hadithStore.use();
  const [q, setQ] = useState("");
  const [collection, setCollection] = useState<CollectionSlug | "">("");
  const [state, setState] = useState<ListState>({ s: "loading" });
  const [tick, setTick] = useState(0);

  const load = useCallback(
    async (page: number, append: HadithRecord[] = []) => {
      const p = new URLSearchParams({ kind: "list", page: String(page) });
      if (collection) p.set("collection", collection);
      if (q.trim()) p.set("q", q.trim());
      try {
        const res = await fetch(`/api/hadith?${p}`);
        const body = await res.json();
        if (body.status === "unconfigured") return setState({ s: "unconfigured" });
        if (!res.ok || body.status !== "ok") return setState({ s: "error" });
        setState({ s: "ok", records: [...append, ...body.records], total: body.total, page, unsupported: body.unsupported });
      } catch {
        setState({ s: "error" });
      }
    },
    [collection, q],
  );

  useEffect(() => {
    const timer = setTimeout(() => void load(0), q ? 300 : 0);
    return () => clearTimeout(timer);
  }, [load, q, tick]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <PageHeader eyebrow={H.eyebrow} title={H.title} intro={H.intro} />
      <ul className="mt-6 grid gap-2 text-muted sm:grid-cols-3" data-testid="hadith-integrity">
        {H.integrity.map((line) => (
          <li key={line} className="rounded-2xl border border-line bg-card p-4 text-sm">
            {line}
          </li>
        ))}
      </ul>

      <div className="mt-8 grid gap-4 md:grid-cols-[1fr_16rem] md:items-end">
        <div>
          <label htmlFor={`${ids}-q`} className="font-semibold">
            {H.searchLabel}
          </label>
          <input
            id={`${ids}-q`}
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-describedby={`${ids}-hint`}
            className="mt-2 min-h-target w-full rounded-2xl border-2 border-line-strong bg-card px-4 text-lg focus:border-brand"
          />
          <p id={`${ids}-hint`} className="mt-1 text-sm text-muted">
            {H.searchHint}
          </p>
        </div>
        <div>
          <label htmlFor={`${ids}-c`} className="font-semibold">
            {H.collection}
          </label>
          <select
            id={`${ids}-c`}
            value={collection}
            onChange={(e) => setCollection(e.target.value as CollectionSlug | "")}
            className="mt-2 min-h-target w-full rounded-2xl border-2 border-line-strong bg-card px-3 text-lg"
          >
            <option value="">{H.all}</option>
            {COLLECTIONS.map((c) => (
              <option key={c} value={c}>
                {lang === "ar" ? COLLECTION_NAMES[c].ar : COLLECTION_NAMES[c].en}
              </option>
            ))}
          </select>
        </div>
      </div>

      <section aria-labelledby="hadith-results" className="mt-8" aria-busy={state.s === "loading"}>
        <h2 id="hadith-results" className="sr-only">
          {H.eyebrow}
        </h2>
        <div aria-live="polite" data-testid="hadith-state">
          {state.s === "loading" && <p className="text-muted">{H.loading}</p>}
          {state.s === "unconfigured" && (
            <p className="rounded-2xl border-2 border-line bg-card p-5" data-testid="hadith-unconfigured">
              {H.unconfigured}
            </p>
          )}
          {state.s === "error" && (
            <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-danger-soft p-4 font-semibold text-danger" role="alert">
              {H.error}
              <Button variant="secondary" onClick={() => setTick((x) => x + 1)}>
                {H.retry}
              </Button>
            </div>
          )}
          {state.s === "ok" && state.unsupported === "text_search" && <p className="text-muted">{H.noText}</p>}
          {state.s === "ok" && !state.unsupported && (
            <p className="text-sm font-semibold text-muted">{state.records.length ? fmt(H.results, { n: state.total }) : H.none}</p>
          )}
        </div>
        {state.s === "ok" && state.records.length > 0 && (
          <>
            <ul className="mt-3 grid gap-3 md:grid-cols-2">
              {state.records.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => onOpen(r.id)}
                    data-testid="hadith-item"
                    className="flex w-full items-center justify-between gap-3 rounded-2xl border border-line bg-card p-4 text-start hover:border-brand"
                  >
                    <span>
                      <span className="block text-lg font-semibold">{refLabel(r, lang)}</span>
                      {r.grade && (
                        <span className="block text-sm text-muted">
                          {fmt(H.grade, { grade: r.grade })}
                          {r.gradedBy ? ` · ${fmt(H.gradedBy, { by: r.gradedBy })}` : ""}
                        </span>
                      )}
                    </span>
                    <IconArrow className="shrink-0 text-brand rtl:-scale-x-100" />
                  </button>
                </li>
              ))}
            </ul>
            {state.records.length < state.total && (
              <Button variant="secondary" className="mt-4" onClick={() => void load(state.page + 1, state.records)}>
                {H.more}
              </Button>
            )}
          </>
        )}
      </section>

      {(local.bookmarks.length > 0 || local.history.length > 0) && (
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {[
            { title: H.saved, list: local.bookmarks, id: "hadith-saved" },
            { title: H.history, list: local.history.slice(0, 8), id: "hadith-history" },
          ].map(
            (g) =>
              g.list.length > 0 && (
                <section key={g.id} aria-labelledby={g.id} data-testid={g.id}>
                  <h2 id={g.id} className="text-lg font-semibold">
                    {g.title}
                  </h2>
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {g.list.map((e) => (
                      <li key={e.id}>
                        <button
                          type="button"
                          onClick={() => onOpen(e.id)}
                          className="min-h-target rounded-full border-2 border-line bg-card px-4 font-semibold hover:border-brand"
                        >
                          {refLabel({ collection: e.c, hadithNumber: e.n }, lang)}
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ),
          )}
        </div>
      )}
    </div>
  );
}

function Version({ v, label, lang, dir }: { v: HadithVersion; label: string; lang: string; dir: "rtl" | "ltr" }) {
  return (
    <section aria-label={label} className="rounded-3xl border border-line bg-card p-6" data-testid={`hadith-${lang}`}>
      <h3 className="text-sm font-semibold uppercase tracking-[0.12em] text-accent-ink">{label}</h3>
      <div lang={lang} dir={dir} className={`mt-3 space-y-3 ${dir === "rtl" ? "font-sans text-2xl leading-loose" : "text-lg leading-relaxed"}`}>
        {v.paragraphs.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
    </section>
  );
}

function HadithDetail({ id, onBack }: { id: string; onBack: () => void }) {
  const { t, lang } = useI18n();
  const H = t.hadith;
  const local = hadithStore.use();
  const [d, setD] = useState<Detail>({ s: "loading" });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let live = true;
    fetch(`/api/hadith?kind=text&id=${id}`)
      .then(async (res) => ({ ok: res.ok, body: await res.json() }))
      .then(({ ok, body }) => {
        if (!live) return;
        if (body.status === "ok") {
          setD({ s: "ok", record: body.record, text: body.text });
          recordHadithRead({ id, c: body.record.collection, n: body.record.hadithNumber });
        } else if (["not_found", "withheld", "mismatch", "source_missing", "unconfigured"].includes(body.status)) setD({ s: body.status, record: body.record });
        else setD({ s: ok ? "not_found" : "error" });
      })
      .catch(() => live && setD({ s: "error" }));
    return () => {
      live = false;
    };
  }, [id, tick]);

  // Studying a reviewed hadith counts for the Noor Streak after 20 seconds with its text open.
  const studied = d.s === "ok" && d.record.status === "approved";
  useEffect(() => {
    if (!studied) return;
    const timer = setTimeout(() => {
      if (document.visibilityState === "visible") recordActivity("hadith", id);
    }, STUDY_MS);
    return () => clearTimeout(timer);
  }, [studied, id]);

  const record = "record" in d ? d.record : undefined;
  const saved = local.bookmarks.some((b) => b.id === id);
  const copy = async () => {
    if (!record) return;
    const text = `${refLabel(record, "en")} (${record.numbering} numbering)${record.grade ? ` · ${record.grade}${record.gradedBy ? `, ${record.gradedBy}` : ""}` : ""} · ${record.sourceUrl}`;
    try {
      await navigator.clipboard.writeText(text);
      announce(H.copied, { force: true });
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6" aria-labelledby="hadith-title" data-testid="hadith-detail">
      <button type="button" onClick={onBack} className="inline-flex min-h-target items-center gap-2 font-semibold text-brand underline underline-offset-4">
        <IconArrow size={16} className="rotate-180 rtl:rotate-0" />
        {H.back}
      </button>
      <p className="eyebrow mt-6">{H.eyebrow}</p>
      <h1 id="hadith-title" className="mt-2 font-display text-4xl font-semibold" tabIndex={-1}>
        {record ? refLabel(record, lang) : H.loading}
      </h1>

      {record && (
        <div className="mt-4 space-y-1 text-muted" data-testid="hadith-meta">
          {record.grade && (
            <p className="font-semibold text-fg">
              {fmt(H.grade, { grade: record.grade })}
              {record.gradedBy ? ` · ${fmt(H.gradedBy, { by: record.gradedBy })}` : ""}
            </p>
          )}
          {record.reviewedAt && <p className="text-sm">{fmt(H.reviewed, { date: new Date(record.reviewedAt).toLocaleDateString(lang) })}</p>}
          {record.needsScholarReview && <p className="text-sm">{H.scholarPending}</p>}
        </div>
      )}

      <div className="mt-6" aria-live="polite">
        {d.s === "loading" && <p className="text-muted">{H.loading}</p>}
        {d.s === "error" && (
          <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-danger-soft p-4 font-semibold text-danger" role="alert">
            {H.error}
            <Button variant="secondary" onClick={() => setTick((x) => x + 1)}>
              {H.retry}
            </Button>
          </div>
        )}
        {d.s === "not_found" && <p>{H.notFound}</p>}
        {d.s === "withheld" && <p data-testid="hadith-withheld">{H.withheld}</p>}
        {d.s === "mismatch" && <p data-testid="hadith-mismatch">{H.mismatch}</p>}
        {(d.s === "unconfigured" || d.s === "source_missing") && <p>{H.sourceUnconfigured}</p>}
      </div>

      {d.s === "ok" && (
        <div className="mt-2 space-y-4">
          {d.text.arabic && <Version v={d.text.arabic} label={H.arabic} lang="ar" dir="rtl" />}
          {d.text.english && (
            <>
              {lang === "am" && <p className="text-sm text-muted">{H.noAmharic}</p>}
              <Version v={d.text.english} label={H.english} lang="en" dir="ltr" />
            </>
          )}
          {d.text.english?.chapterTitle && <p className="text-sm text-muted">{fmt(H.chapter, { title: d.text.english.chapterTitle })}</p>}
          <p className="text-sm text-muted" data-testid="hadith-source">
            {fmt(H.source, { source: d.text.source })} ·{" "}
            <a href={d.record.sourceUrl} rel="noopener" className="font-semibold text-brand underline underline-offset-4">
              {H.viewSource}
            </a>
          </p>
        </div>
      )}

      {record && record.verses.length > 0 && (
        <section aria-labelledby="hadith-verses" className="mt-8">
          <h2 id="hadith-verses" className="text-lg font-semibold">
            {H.versesTitle}
          </h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {record.verses.map((v) => (
              <li key={`${v.surah}:${v.from}`}>
                <Link href={`/quran/${v.surah}?ayah=${v.from}`} className="inline-flex min-h-target items-center rounded-full border-2 border-brand bg-card px-4 font-semibold">
                  {v.surah}:{v.from}
                  {v.to > v.from ? `–${v.to}` : ""}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {d.s === "ok" && (
        <div className="mt-8 flex flex-wrap gap-3">
          <Button
            variant={saved ? "primary" : "secondary"}
            aria-pressed={saved}
            onClick={() => toggleHadithBookmark({ id, c: d.record.collection, n: d.record.hadithNumber })}
            data-testid="hadith-bookmark"
          >
            <IconBookmark size={18} filled={saved} />
            {saved ? H.bookmarked : H.bookmark}
          </Button>
          <Button variant="secondary" onClick={copy}>
            <IconCopy size={18} />
            {H.share}
          </Button>
        </div>
      )}
    </article>
  );
}
