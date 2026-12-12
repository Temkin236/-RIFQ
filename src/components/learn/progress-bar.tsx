export function ProgressBar({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = max ? Math.round((value / max) * 100) : 0;
  return (
    <div role="progressbar" aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} aria-label={label} className="h-2.5 w-full overflow-hidden rounded-full bg-surface-2">
      <div className="h-full rounded-full bg-gradient-to-r from-brand to-[var(--gold-muted)] transition-[width] duration-500" style={{ width: `${pct}%` }} />
    </div>
  );
}
