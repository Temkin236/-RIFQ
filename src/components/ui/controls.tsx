"use client";

import { useId, type ReactNode } from "react";

/** Accessible on/off switch (role="switch"). */
export function Switch({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div className="min-w-0">
        <span id={`${id}-l`} className="block font-semibold text-fg">
          {label}
        </span>
        {description && (
          <span id={`${id}-d`} className="mt-0.5 block text-sm text-muted">
            {description}
          </span>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-l`}
        aria-describedby={description ? `${id}-d` : undefined}
        onClick={() => onChange(!checked)}
        className="group relative inline-flex min-h-target min-w-target shrink-0 items-center justify-center"
      >
        <span
          className={`relative h-8 w-14 rounded-full border-2 transition-colors ${
            checked ? "border-brand bg-brand" : "border-line-strong bg-surface-2"
          }`}
        >
          <span
            className={`absolute top-1/2 size-6 -translate-y-1/2 rounded-full bg-card shadow transition-[inset-inline-start] ${
              checked ? "start-[1.6rem]" : "start-0.5"
            }`}
          />
        </span>
        <span className="sr-only">{checked ? "✓" : ""}</span>
      </button>
    </div>
  );
}

/** Segmented choice built on native radio inputs (arrow keys work out of the box). */
export function Segmented<T extends string>({
  label,
  description,
  value,
  options,
  onChange,
  hideLabel = false,
}: {
  label: string;
  description?: string;
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (v: T) => void;
  hideLabel?: boolean;
}) {
  const name = useId();
  return (
    <fieldset className="py-3">
      <legend className={hideLabel ? "sr-only" : "font-semibold text-fg"}>{label}</legend>
      {description && !hideLabel && <p className="mt-0.5 text-sm text-muted">{description}</p>}
      <div className={`${hideLabel ? "" : "mt-2"} flex flex-wrap gap-1.5 rounded-2xl border border-line bg-surface-2 p-1.5`}>
        {options.map((o) => (
          <label
            key={o.value}
            className={`relative flex min-h-target flex-1 cursor-pointer items-center justify-center whitespace-nowrap rounded-xl px-3 text-sm font-semibold transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--focus)] ${
              value === o.value ? "bg-brand text-on-brand shadow-sm" : "text-fg hover:bg-card"
            }`}
          >
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={value === o.value}
              onChange={() => onChange(o.value)}
              className="sr-only"
            />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Labelled range slider with visible value. */
export function Slider({
  label,
  description,
  value,
  min,
  max,
  step,
  onChange,
  format = (v) => `${Math.round(v * 100)}%`,
}: {
  label: string;
  description?: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
}) {
  const id = useId();
  return (
    <div className="py-3">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="font-semibold text-fg">
          {label}
        </label>
        <output htmlFor={id} className="tabular-nums text-sm font-semibold text-accent-ink">
          {format(value)}
        </output>
      </div>
      {description && (
        <p id={`${id}-d`} className="mt-0.5 text-sm text-muted">
          {description}
        </p>
      )}
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={format(value)}
        aria-describedby={description ? `${id}-d` : undefined}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-2 h-target w-full cursor-pointer accent-[var(--brand)]"
      />
    </div>
  );
}
