"use client";

import { useState, useSyncExternalStore } from "react";
import { announce } from "@/components/a11y/announcer";
import { Button } from "@/components/ui/button";
import { IconCheck, IconDownload, IconTrash } from "@/components/ui/icons";
import { fmt, formatNumber } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import { PAGES_CACHE } from "@/lib/offline/online";

const TOTAL = 114;
const URLS = Array.from({ length: TOTAL }, (_, i) => `/quran/${i + 1}`);

// How many surah pages are already in the offline cache (null = unknown / unsupported).
let saved: number | null = null;
const subs = new Set<() => void>();
async function refresh() {
  if (!("caches" in window)) return;
  const cache = await caches.open(PAGES_CACHE);
  const keys = await cache.keys();
  saved = keys.filter((k) => /\/quran\/\d+$/.test(new URL(k.url).pathname)).length;
  subs.forEach((s) => s());
}
function subscribe(cb: () => void) {
  subs.add(cb);
  void refresh();
  return () => subs.delete(cb);
}

type Job = { state: "idle" } | { state: "running"; n: number } | { state: "done"; n: number } | { state: "error" };

/** Saves all 114 surah pages (with their assets) through the service worker. */
export function OfflineQuran() {
  const { t, lang } = useI18n();
  const O = t.offline;
  const count = useSyncExternalStore(subscribe, () => saved, () => null);
  const [job, setJob] = useState<Job>({ state: "idle" });
  const supported = useSyncExternalStore(
    () => () => {},
    () => "serviceWorker" in navigator && typeof caches !== "undefined",
    () => true,
  );

  const download = async () => {
    const reg = await navigator.serviceWorker.ready.catch(() => null);
    if (!reg?.active) return setJob({ state: "error" });
    setJob({ state: "running", n: 0 });
    const channel = new MessageChannel();
    channel.port1.onmessage = (e: MessageEvent<{ type: string; done: number }>) => {
      if (e.data.type === "progress") setJob({ state: "running", n: e.data.done });
      if (e.data.type === "done") {
        setJob({ state: "done", n: e.data.done });
        void refresh();
        announce(fmt(e.data.done === TOTAL ? O.done : O.partial, { n: formatNumber(e.data.done, lang), total: formatNumber(TOTAL, lang) }), { force: true });
      }
    };
    reg.active.postMessage({ type: "cache-pages", urls: URLS }, [channel.port2]);
  };

  const remove = async () => {
    const cache = await caches.open(PAGES_CACHE);
    await Promise.all(URLS.map((u) => cache.delete(u)));
    setJob({ state: "idle" });
    await refresh();
    announce(O.removed, { force: true });
  };

  return (
    <section aria-labelledby="offline-quran-title" className="glass rounded-3xl p-6 sm:p-8">
      <h2 id="offline-quran-title" className="font-display text-2xl font-semibold">
        {O.title}
      </h2>
      <p className="mt-2 text-muted">{O.intro}</p>
      {!supported ? (
        <p className="mt-4 font-semibold">{O.unsupported}</p>
      ) : (
        <>
          {count != null && (
            <p className="mt-4 flex items-center gap-2 font-semibold" data-testid="offline-count">
              {count === TOTAL && <IconCheck className="text-success" />}
              {fmt(O.status, { n: formatNumber(count, lang), total: formatNumber(TOTAL, lang) })}
            </p>
          )}
          <p className="mt-1 text-sm text-muted">{fmt(O.size, { mb: formatNumber(30, lang) })}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={download} disabled={job.state === "running"}>
              <IconDownload />
              {job.state === "running" ? fmt(O.downloading, { n: formatNumber(job.n + 1, lang), total: formatNumber(TOTAL, lang) }) : O.download}
            </Button>
            {!!count && job.state !== "running" && (
              <Button variant="secondary" onClick={remove}>
                <IconTrash />
                {O.remove}
              </Button>
            )}
          </div>
          {job.state === "running" && (
            <progress className="mt-4 h-2 w-full accent-[var(--brand)]" max={TOTAL} value={job.n} aria-label={fmt(O.downloading, { n: job.n + 1, total: TOTAL })} />
          )}
          {job.state === "error" && (
            <p role="alert" className="mt-3 font-semibold text-danger">
              {O.unsupported}
            </p>
          )}
        </>
      )}
    </section>
  );
}
