"use client";

import { useI18n } from "@/lib/i18n/use-i18n";
import { LogoMark } from "./logo";

export function SiteFooter() {
  const { t, lang } = useI18n();
  return (
    <footer className="mt-24 border-t border-line bg-surface-2">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <LogoMark size={40} />
            <p className="font-display text-2xl font-semibold">{t.common.tagline}</p>
          </div>
          <p className="mt-4 max-w-prose text-muted">{t.footer.mission}</p>
          <p className="mt-2 text-sm text-muted">{t.footer.privacy}</p>
          {lang !== "en" && <p className="mt-2 text-sm text-muted">{t.footer.reviewNote}</p>}
        </div>
        <div>
          <h2 className="font-semibold text-fg">{t.footer.sources}</h2>
          <ul className="mt-3 space-y-1.5 text-sm text-muted">
            <li>{t.reader.sourceArabic}</li>
            <li>{t.reader.sourceEn}</li>
            <li>{t.reader.sourceAm}</li>
            <li>{t.reader.sourceAudio}</li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
