"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { usePrefs } from "@/lib/prefs/store";

/**
 * App-wide announcements. Screen readers get a polite live region; people who turned on
 * visual alerts also get a visible toast. Both are driven by the same call: announce().
 */
type Msg = { id: number; text: string; force?: boolean };
let current: Msg | null = null;
const subs = new Set<() => void>();
let seq = 0;

export function announce(text: string, opts: { force?: boolean } = {}) {
  current = { id: ++seq, text, force: opts.force };
  subs.forEach((s) => s());
}

function subscribe(cb: () => void) {
  subs.add(cb);
  return () => subs.delete(cb);
}

export function Announcer() {
  const msg = useSyncExternalStore(subscribe, () => current, () => null);
  const prefs = usePrefs();
  const [expiredId, setExpiredId] = useState(0);

  useEffect(() => {
    if (!msg || !prefs.visualAlerts) return;
    const timer = window.setTimeout(() => setExpiredId(msg.id), 4000);
    return () => window.clearTimeout(timer);
  }, [msg, prefs.visualAlerts]);
  const toast = msg && prefs.visualAlerts && msg.id !== expiredId ? msg : null;

  const spoken = msg && (prefs.announce || msg.force) ? msg.text : "";

  return (
    <>
      {/* key forces re-announcement of identical consecutive messages */}
      <div aria-live="polite" aria-atomic="true" className="sr-only" key={msg?.id ?? 0}>
        {spoken}
      </div>
      {toast && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 bottom-28 z-50 flex justify-center px-4"
        >
          <div className="flex items-center gap-3 rounded-2xl border-2 border-brand bg-card px-5 py-3 text-base font-semibold text-fg shadow-soft">
            <span className="inline-block size-3 rounded-full bg-brand" />
            {toast.text}
          </div>
        </div>
      )}
    </>
  );
}
