"use client";

import { useId } from "react";
import { announce } from "@/components/a11y/announcer";
import { IconCheck } from "@/components/ui/icons";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import { setPrefs, usePrefs } from "@/lib/prefs/store";
import { applyMode, MODES, type AdaptiveMode } from "@/lib/prefs/types";
import { ModeIcon } from "./mode-icon";

/** Adaptive Mode chooser built on native radio inputs. */
export function ModePicker({ legend, hideLegend = false }: { legend: string; hideLegend?: boolean }) {
  const { t } = useI18n();
  const prefs = usePrefs();
  const name = useId();

  const choose = (m: AdaptiveMode) => {
    setPrefs((p) => applyMode(p, m));
    announce(fmt(t.modes.switched, { mode: t.modes[m].name }), { force: true });
  };

  return (
    <fieldset>
      <legend className={hideLegend ? "sr-only" : "text-xl font-semibold"}>{legend}</legend>
      <div className={`${hideLegend ? "" : "mt-4"} grid gap-3 sm:grid-cols-2 xl:grid-cols-5`}>
        {MODES.map((m) => {
          const active = prefs.mode === m;
          return (
            <label
              key={m}
              className={`relative flex cursor-pointer flex-col rounded-3xl border-2 bg-card p-5 transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--focus)] ${
                active ? "border-brand shadow-soft" : "border-line hover:border-brand"
              }`}
            >
              <input
                type="radio"
                name={name}
                value={m}
                checked={active}
                onChange={() => choose(m)}
                className="sr-only"
                aria-describedby={`${name}-${m}`}
              />
              <span className="flex items-center justify-between">
                <span className={`inline-flex size-11 items-center justify-center rounded-2xl ${active ? "bg-brand text-on-brand" : "bg-brand-soft text-brand"}`}>
                  <ModeIcon mode={m} />
                </span>
                {active && <IconCheck className="text-brand" />}
              </span>
              <span className="mt-3 text-lg font-semibold">{t.modes[m].name}</span>
              <span id={`${name}-${m}`} className="mt-1 text-sm text-muted">
                {t.modes[m].desc}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
