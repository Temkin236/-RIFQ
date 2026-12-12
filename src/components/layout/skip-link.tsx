"use client";

import { useI18n } from "@/lib/i18n/use-i18n";

export function SkipLink() {
  const { t } = useI18n();
  return (
    <a
      href="#main"
      className="sr-only-focusable fixed start-4 top-3 z-50 rounded-xl bg-brand px-5 py-3 font-semibold text-on-brand shadow-soft"
    >
      {t.common.skipToContent}
    </a>
  );
}
