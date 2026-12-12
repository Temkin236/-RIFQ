"use client";

import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Segmented, Slider, Switch } from "@/components/ui/controls";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import { setPrefs, usePrefs } from "@/lib/prefs/store";
import type { TranslationChoice } from "@/lib/prefs/types";
import { normalizeDigits } from "@/lib/quran/refs";

export function ReaderToolbar({ total, onGoTo }: { total: number; onGoTo: (n: number) => void }) {
  const { t } = useI18n();
  const prefs = usePrefs();
  const [verse, setVerse] = useState("");
  const [error, setError] = useState("");
  const inputId = useId();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const n = Number(normalizeDigits(verse.trim()));
    if (!Number.isInteger(n) || n < 1 || n > total) {
      setError(fmt(t.reader.verseNotFound, { max: total }));
      return;
    }
    setError("");
    onGoTo(n);
  };

  const goForm = (
    <form onSubmit={submit} className="py-3" noValidate>
      <label htmlFor={inputId} className="font-semibold">
        {t.reader.goToVerse}
      </label>
      <div className="mt-2 flex gap-2">
        <input
          id={inputId}
          inputMode="numeric"
          autoComplete="off"
          value={verse}
          onChange={(e) => setVerse(e.target.value)}
          aria-invalid={!!error}
          aria-describedby={error ? `${inputId}-err` : undefined}
          placeholder={`1–${total}`}
          className="min-h-target w-28 rounded-xl border-2 border-line-strong bg-card px-3 text-lg tabular-nums focus:border-brand aria-[invalid=true]:border-danger"
        />
        <Button type="submit" variant="secondary">
          {t.reader.go}
        </Button>
      </div>
      {error && (
        <p id={`${inputId}-err`} role="alert" className="mt-1.5 text-sm font-semibold text-danger">
          {error}
        </p>
      )}
    </form>
  );

  const translation = (
    <Segmented<TranslationChoice>
      label={t.reader.translation}
      value={prefs.translation}
      onChange={(v) => setPrefs({ translation: v })}
      options={[
        { value: "en", label: t.reader.translationEn },
        { value: "am", label: t.reader.translationAm },
        { value: "both", label: t.reader.translationBoth },
        { value: "none", label: t.reader.translationNone },
      ]}
    />
  );

  const layout = (
    <Segmented
      label={t.reader.layout}
      value={prefs.focusView ? "focus" : "list"}
      onChange={(v) => setPrefs({ focusView: v === "focus" })}
      options={[
        { value: "list", label: t.reader.listView },
        { value: "focus", label: t.reader.focusView },
      ]}
    />
  );

  // Simple mode: only the essentials are visible; the rest is one tap away.
  if (prefs.simplified) {
    return (
      <section aria-label={t.reader.toolbar} className="mt-6 rounded-3xl border border-line bg-card px-5 py-2 shadow-soft">
        {translation}
        <details className="group border-t border-line py-2">
          <summary className="flex min-h-target cursor-pointer items-center font-semibold text-brand">{t.reader.toolbar}</summary>
          {layout}
          {goForm}
          <Slider
            label={t.reader.arabicSize}
            value={prefs.arabicScale}
            min={0.8}
            max={2}
            step={0.1}
            onChange={(v) => setPrefs({ arabicScale: v })}
          />
        </details>
      </section>
    );
  }

  return (
    <section aria-label={t.reader.toolbar} className="mt-6 rounded-3xl border border-line bg-card px-5 py-2 shadow-soft sm:px-7">
      <div className="grid gap-x-8 md:grid-cols-2">
        {translation}
        {layout}
        <Slider
          label={t.reader.arabicSize}
          value={prefs.arabicScale}
          min={0.8}
          max={2}
          step={0.1}
          onChange={(v) => setPrefs({ arabicScale: v })}
        />
        <Slider
          label={t.reader.textSize}
          value={prefs.textScale}
          min={0.9}
          max={1.6}
          step={0.05}
          onChange={(v) => setPrefs({ textScale: v })}
        />
        {goForm}
        <Switch
          label={t.reader.transliteration}
          checked={prefs.transliteration}
          onChange={(v) => setPrefs({ transliteration: v })}
        />
      </div>
    </section>
  );
}
