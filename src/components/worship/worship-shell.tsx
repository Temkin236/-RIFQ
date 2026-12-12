"use client";

import type { ReactNode } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { useI18n } from "@/lib/i18n/use-i18n";
import { WorshipNav } from "./worship-nav";

export function WorshipShell({ section, children }: { section: "times" | "qibla" | "tasbih" | "adhkar"; children: ReactNode }) {
  const { t } = useI18n();
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
      <PageHeader eyebrow={t.worship.title} title={t.worship.tabs[section]} intro={section === "times" ? t.worship.intro : undefined} />
      <WorshipNav />
      {children}
    </div>
  );
}
