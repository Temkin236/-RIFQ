"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { useI18n } from "@/lib/i18n/use-i18n";

export function OfflinePage() {
  const { t } = useI18n();
  const links = [
    { href: "/quran", label: t.nav.quran },
    { href: "/dashboard", label: t.nav.dashboard },
    { href: "/worship", label: t.worship.tabs.times },
    { href: "/worship/qibla", label: t.worship.tabs.qibla },
    { href: "/worship/tasbih", label: t.worship.tabs.tasbih },
    { href: "/worship/adhkar", label: t.worship.tabs.adhkar },
    { href: "/accessibility", label: t.nav.accessibility },
  ];
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <PageHeader title={t.offline.pageTitle} intro={t.offline.pageBody} />
      <nav aria-label={t.offline.pageLinks} className="mt-8">
        <ul className="grid gap-2 sm:grid-cols-2">
          {links.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="glass lift flex min-h-target items-center rounded-2xl px-5 py-3 font-semibold">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <Button className="mt-8" variant="secondary" onClick={() => location.reload()}>
        {t.offline.retry}
      </Button>
    </div>
  );
}
