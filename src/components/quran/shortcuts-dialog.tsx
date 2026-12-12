"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/use-i18n";
import { usePrefs } from "@/lib/prefs/store";

/** Native <dialog>: focus is trapped and restored by the browser, Escape closes it. */
export function ShortcutsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const prefs = usePrefs();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const rows: [string, string][] = [
    ["J", t.reader.shortcuts.next],
    ["K", t.reader.shortcuts.prev],
    ["Space", t.reader.shortcuts.play],
    ["R", t.reader.shortcuts.repeat],
    ["B", t.reader.shortcuts.bookmark],
    ["?", t.reader.shortcuts.help],
  ];

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="shortcuts-title"
      className="m-auto w-[min(32rem,92vw)] rounded-3xl border border-line bg-card p-0 text-fg shadow-soft backdrop:bg-black/50"
    >
      <div className="p-6 sm:p-8">
        <h2 id="shortcuts-title" className="font-display text-2xl font-semibold">
          {t.reader.shortcutsTitle}
        </h2>
        {!prefs.shortcuts && <p className="mt-3 rounded-2xl bg-surface-2 p-3 text-sm">{t.reader.shortcutsOff}</p>}
        <dl className="mt-5 divide-y divide-line">
          {rows.map(([k, label]) => (
            <div key={k} className="flex items-center justify-between gap-4 py-2.5">
              <dt>
                <kbd className="inline-flex min-w-10 justify-center rounded-lg border-2 border-line-strong bg-surface-2 px-2 py-0.5 font-mono font-semibold">
                  {k}
                </kbd>
              </dt>
              <dd className="text-end">{label}</dd>
            </div>
          ))}
        </dl>
        <form method="dialog" className="mt-6 flex justify-end">
          <Button type="submit">{t.common.close}</Button>
        </form>
      </div>
    </dialog>
  );
}
