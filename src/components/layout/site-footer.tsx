"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n/use-i18n";
import { PRODUCT } from "@/lib/identity";
import { LogoMark } from "./logo";

export function SiteFooter() {
  const { t, lang } = useI18n();
  const credit = t.about.credit.split("{name}");
  const explore = [
    { href: "/quran", label: t.nav.quran },
    { href: "/companion", label: t.nav.companion },
    { href: "/worship", label: t.nav.worship },
    { href: "/learn", label: t.nav.learn },
    { href: "/garden", label: t.garden.nav },
    { href: "/community", label: t.nav.community },
    { href: "/accessibility", label: t.nav.accessibility },
    { href: "/about", label: t.about.nav },
  ];
  return (
    <footer className="relative mt-24 overflow-hidden border-t border-line bg-surface-2 pb-24 lg:pb-0">
      <div className="gold-rule decorative absolute inset-x-0 top-0" aria-hidden="true" />
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.5fr_1fr_1.2fr]">
        <div>
          <div className="flex items-center gap-3">
            <LogoMark size={44} />
            <div>
              <p className="font-display text-2xl font-semibold">{t.common.tagline}</p>
              <p className="text-sm text-muted">{t.common.secondaryTagline}</p>
            </div>
          </div>
          <p className="mt-5 max-w-prose text-muted">{t.footer.mission}</p>
          <p className="mt-2 text-sm text-muted">{t.footer.privacy}</p>
          {lang !== "en" && <p className="mt-2 text-sm text-muted">{t.footer.reviewNote}</p>}
          <p className="mt-4 text-sm text-muted" data-testid="maintainer-credit">
            {credit[0]}
            <a href={PRODUCT.maintainerUrl} className="font-semibold text-fg underline underline-offset-4 hover:text-brand" rel="noopener">
              {PRODUCT.maintainer}
            </a>
            {credit[1]}
          </p>
        </div>
        <nav aria-labelledby="footer-explore">
          <h2 id="footer-explore" className="font-semibold text-fg">
            {t.footer.explore}
          </h2>
          <ul className="mt-3 grid gap-1">
            {explore.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="inline-flex min-h-[2.5rem] items-center text-muted underline-offset-4 hover:text-brand hover:underline">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <h2 className="font-semibold text-fg">{t.footer.sources}</h2>
          <ul className="mt-3 space-y-1.5 text-sm text-muted">
            <li>{t.reader.sourceArabic}</li>
            <li>{t.reader.sourceEn}</li>
            <li>{t.reader.sourceAm}</li>
            <li>{t.reader.sourceAudio}</li>
            <li>Prayer times: adhan-js (Batoul Apps, MIT).</li>
          </ul>
        </div>
      </div>
      <p lang="ar" dir="rtl" className="decorative pointer-events-none absolute -bottom-10 end-6 select-none font-quran text-[9rem] leading-none text-accent opacity-10" aria-hidden="true">
        رِفْق
      </p>
    </footer>
  );
}
