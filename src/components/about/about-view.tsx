"use client";

import { InstallCard } from "@/components/offline/install-card";
import { PageHeader } from "@/components/ui/page-header";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import { PRODUCT } from "@/lib/identity";

export function AboutView() {
  const { t } = useI18n();
  const a = t.about;
  const section = "mt-10 rounded-3xl border border-line bg-card p-6 shadow-soft";
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <PageHeader eyebrow={a.eyebrow} title={a.title} intro={a.intro} />

      <section aria-labelledby="about-maker" className={section} data-testid="about-maker">
        <h2 id="about-maker" className="font-display text-2xl font-semibold">
          {a.maintainerTitle}
        </h2>
        <p className="mt-3 text-lg">{fmt(a.maintainerBody, { name: PRODUCT.maintainer })}</p>
        <p className="mt-3">
          <a href={PRODUCT.repository} className="inline-flex min-h-target items-center font-semibold text-brand underline underline-offset-4" rel="noopener">
            {a.repo}
          </a>
        </p>
      </section>

      <section aria-labelledby="about-principles" className={section}>
        <h2 id="about-principles" className="font-display text-2xl font-semibold">
          {a.principlesTitle}
        </h2>
        <ul className="mt-3 list-disc space-y-2 ps-6">
          {a.principles.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="about-sources" className={section}>
        <h2 id="about-sources" className="font-display text-2xl font-semibold">
          {a.sourcesTitle}
        </h2>
        <ul className="mt-3 space-y-2 text-muted">
          <li>{t.reader.sourceArabic}</li>
          <li>{t.reader.sourceEn}</li>
          <li>{t.reader.sourceAm}</li>
          <li>{t.reader.sourceAudio}</li>
          <li>{a.sourceStudy}</li>
          <li>{a.sourcePrayer}</li>
          <li>{a.sourceAi}</li>
        </ul>
      </section>

      <section aria-labelledby="about-privacy" className={section}>
        <h2 id="about-privacy" className="font-display text-2xl font-semibold">
          {a.privacyTitle}
        </h2>
        <p className="mt-3">{a.privacyBody}</p>
      </section>

      <InstallCard className="mt-10" />
    </div>
  );
}
