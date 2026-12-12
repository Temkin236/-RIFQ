import type { ReactNode } from "react";

/** Consistent page heading: gold eyebrow, display title, intro and an optional ornament. */
export function PageHeader({
  eyebrow,
  title,
  intro,
  children,
  id = "page-title",
}: {
  eyebrow?: string;
  title: string;
  intro?: string;
  children?: ReactNode;
  id?: string;
}) {
  return (
    <header className="relative">
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h1 id={id} className="mt-2 font-display text-4xl font-semibold tracking-tight text-fg sm:text-5xl">
        {title}
      </h1>
      {intro && <p className="mt-4 max-w-2xl text-lg text-muted">{intro}</p>}
      <div className="gold-rule decorative mt-6 max-w-xs" aria-hidden="true" />
      {children}
    </header>
  );
}
