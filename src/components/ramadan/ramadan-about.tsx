"use client";

import Link from "next/link";
import { InstallCard } from "@/components/offline/install-card";
import { IconArrow, IconShield } from "@/components/ui/icons";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import type { VerseLite } from "@/lib/quran/load";
import { Crescent } from "./art";

type SectionKey = keyof ReturnType<typeof useI18n>["t"]["ramadanAbout"]["sections"];
const ORDER: SectionKey[] = ["what", "fast", "meals", "quran", "qadr", "end", "dates"];
const link = "inline-flex min-h-target items-center gap-1 font-semibold text-brand underline-offset-4 hover:underline";

/** Splits references into runs of consecutive verses, so "2:183, 2:185" never reads as 2:183–185. */
function runs(ids: string[]): string[][] {
  const out: string[][] = [];
  for (const id of ids) {
    const [s, n] = id.split(":").map(Number);
    const cur = out[out.length - 1];
    const prev = cur?.[cur.length - 1].split(":").map(Number);
    if (cur && prev && prev[0] === s && prev[1] === n - 1) cur.push(id);
    else out.push([id]);
  }
  return out;
}

function VerseBlock({ ids, verses }: { ids: string[]; verses: Record<string, VerseLite> }) {
  const { t, lang } = useI18n();
  const A = t.ramadanAbout;
  const shown = ids.map((id) => verses[id]).filter(Boolean);
  if (!shown.length) return null;
  const first = shown[0];
  const last = shown[shown.length - 1];
  const ref = first === last ? `${first.s}:${first.n}` : `${first.s}:${first.n}–${last.n}`;
  // Arabic readers see the Arabic alone; others also see the named translation in their language.
  const tr = lang === "am" ? "am" : lang === "en" ? "en" : null;
  return (
    <figure className="mt-5 rounded-2xl border border-line bg-surface-2 p-5" data-testid="about-verse" data-ref={ref}>
      <figcaption className="text-sm font-semibold text-muted">
        {A.verseLabel.split("{ref}")[0]}
        <bdi dir="ltr">{ref}</bdi>
        {A.verseLabel.split("{ref}")[1]}
      </figcaption>
      <blockquote className="mt-3 space-y-4">
        {shown.map((v) => (
          <div key={`${v.s}:${v.n}`}>
            <p lang="ar" dir="rtl" className="quran-text">
              {v.ar}{" "}
              <span dir="ltr" className="font-sans text-base text-muted">
                ({v.n})
              </span>
            </p>
            {tr && (
              <p lang={tr} className="mt-2 text-lg">
                {v[tr]}
              </p>
            )}
          </div>
        ))}
      </blockquote>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
        {tr && <span>{fmt(A.translationBy, { name: tr === "am" ? A.translationAm : A.translationEn })}</span>}
        <Link href={`/quran/${first.s}?ayah=${first.n}`} className={link}>
          {A.openVerse}
          <IconArrow size={16} className="rtl:-scale-x-100" aria-hidden="true" />
        </Link>
      </div>
    </figure>
  );
}

export function RamadanAboutView({ verses }: { verses: Record<string, VerseLite> }) {
  const { t } = useI18n();
  const A = t.ramadanAbout;
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6" data-testid="ramadan-about">
      <p className="eyebrow">{A.eyebrow}</p>
      <div className="mt-1 flex items-center gap-3">
        <Crescent size={44} />
        <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">{A.title}</h1>
      </div>
      <p className="mt-3 text-lg text-muted">{A.intro}</p>

      <p className="mt-6 flex gap-3 rounded-2xl border-2 border-accent bg-card p-4" data-testid="about-review-note">
        <IconShield size={22} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
        <span>{A.reviewNote}</span>
      </p>

      <nav aria-labelledby="about-contents" className="mt-8">
        <h2 id="about-contents" className="text-lg font-semibold">
          {A.contents}
        </h2>
        <ol className="mt-2 grid gap-1 sm:grid-cols-2">
          {ORDER.map((k) => (
            <li key={k}>
              <a href={`#ramadan-${k}`} className={link}>
                {A.sections[k].title}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      {ORDER.map((k) => {
        const s = A.sections[k];
        return (
          <section key={k} id={`ramadan-${k}`} aria-labelledby={`ramadan-${k}-h`} className="mt-10 scroll-mt-24 rounded-3xl border border-line bg-card p-6 shadow-soft">
            <h2 id={`ramadan-${k}-h`} className="font-display text-2xl font-semibold">
              {s.title}
            </h2>
            {s.body.map((p) => (
              <p key={p} className="mt-3 text-lg leading-relaxed">
                {p}
              </p>
            ))}
            {runs(s.verses).map((ids) => (
              <VerseBlock key={ids[0]} ids={ids} verses={verses} />
            ))}
          </section>
        );
      })}

      <section aria-labelledby="about-next" className="mt-10">
        <h2 id="about-next" className="font-display text-2xl font-semibold">
          {A.links.title}
        </h2>
        <ul className="mt-3 grid gap-1 sm:grid-cols-2">
          {(
            [
              ["/ramadan", A.links.ramadan],
              ["/noor", A.links.noor],
              ["/worship", A.links.worship],
              ["/worship/adhkar", A.links.adhkar],
              ["/hadith", A.links.hadith],
            ] as const
          ).map(([href, label]) => (
            <li key={href}>
              <Link href={href} className={link}>
                {label}
                <IconArrow size={16} className="rtl:-scale-x-100" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <InstallCard className="mt-10" />
    </div>
  );
}
