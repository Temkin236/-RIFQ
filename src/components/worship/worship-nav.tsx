"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconBeads, IconBook, IconCompass, IconCrescent } from "@/components/ui/icons";
import { useI18n } from "@/lib/i18n/use-i18n";

export function WorshipNav() {
  const { t } = useI18n();
  const pathname = usePathname();
  const items = [
    { href: "/worship", label: t.worship.tabs.times, Icon: IconCrescent },
    { href: "/worship/qibla", label: t.worship.tabs.qibla, Icon: IconCompass },
    { href: "/worship/tasbih", label: t.worship.tabs.tasbih, Icon: IconBeads },
    { href: "/worship/adhkar", label: t.worship.tabs.adhkar, Icon: IconBook },
  ];
  return (
    <nav aria-label={t.worship.title} className="mt-8">
      <ul className="flex flex-wrap gap-2">
        {items.map(({ href, label, Icon }) => {
          const active = pathname === href;
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`press inline-flex min-h-target items-center gap-2 rounded-full border px-4 font-semibold ${
                  active ? "border-brand bg-brand text-on-brand" : "glass text-fg hover:border-brand"
                }`}
              >
                <Icon size={18} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
