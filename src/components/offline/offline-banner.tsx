"use client";

import { useEffect, useRef } from "react";
import { announce } from "@/components/a11y/announcer";
import { IconOffline } from "@/components/ui/icons";
import { useI18n } from "@/lib/i18n/use-i18n";
import { useOnline } from "@/lib/offline/online";

/** Persistent, visible offline notice; connection changes are also announced. */
export function OfflineBanner() {
  const online = useOnline();
  const { t } = useI18n();
  const prev = useRef(online);
  useEffect(() => {
    if (prev.current !== online) announce(online ? t.offline.back : t.offline.banner, { force: true });
    prev.current = online;
  }, [online, t]);
  if (online) return null;
  return (
    <div className="border-b border-accent bg-surface-2 text-fg" data-testid="offline-banner">
      <p className="mx-auto flex max-w-7xl items-start gap-2 px-4 py-2 text-sm font-semibold sm:px-6">
        <IconOffline size={18} className="mt-0.5 shrink-0 text-accent-ink" />
        {t.offline.banner}
      </p>
    </div>
  );
}
