"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId, useState } from "react";
import { announce } from "@/components/a11y/announcer";
import { IconClose, IconMenu, IconMoon, IconSun } from "@/components/ui/icons";
import { dictionaries, fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import { setPrefs, useIsDark, usePrefs } from "@/lib/prefs/store";
import { applyMode, LANGS, MODES, type AdaptiveMode, type Lang } from "@/lib/prefs/types";
import { getSupabase, useSession } from "@/lib/sync/supabase";
import { LogoMark } from "./logo";

export function SiteHeader() {
  const { t } = useI18n();
  const prefs = usePrefs();
  const pathname = usePathname();
  // The mobile menu belongs to the page it was opened on, so navigating closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (fn: (o: boolean) => boolean) => setOpenOn(fn(open) ? pathname : null);
  const menuId = useId();

  const links = [
    { href: "/", label: t.nav.home },
    { href: "/dashboard", label: t.nav.dashboard },
    { href: "/quran", label: t.nav.quran },
    { href: "/companion", label: t.nav.companion },
    { href: "/accessibility", label: t.nav.accessibility },
  ];
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  const isDark = useIsDark();
  const { session } = useSession();

  const changeMode = (mode: AdaptiveMode) => {
    setPrefs((p) => applyMode(p, mode));
    announce(fmt(dictionaries[prefs.lang].modes.switched, { mode: dictionaries[prefs.lang].modes[mode].name }), { force: true });
  };

  const changeLang = (lang: Lang) => {
    setPrefs({ lang });
    announce(dictionaries[lang].meta.nativeName, { force: true });
  };

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/90 backdrop-blur supports-[backdrop-filter]:bg-surface/80">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2.5 sm:px-6">
        <Link href="/" className="flex min-h-target items-center gap-2.5 rounded-xl pe-2">
          <LogoMark />
          <span className="flex flex-col leading-none">
            <span className="font-display text-xl font-semibold tracking-tight text-fg">RIFQ</span>
            <span lang="ar" dir="rtl" className="font-quran text-sm text-accent-ink">
              رِفْق
            </span>
          </span>
        </Link>

        <nav aria-label={t.nav.label} className="ms-4 hidden lg:block">
          <ul className="flex items-center gap-1">
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  aria-current={isActive(l.href) ? "page" : undefined}
                  className={`inline-flex min-h-target items-center rounded-xl px-3.5 font-semibold transition-colors ${
                    isActive(l.href) ? "bg-brand-soft text-brand" : "text-fg hover:bg-surface-2"
                  }`}
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ms-auto flex items-center gap-2">
          <HeaderSelect
            label={t.header.mode}
            value={prefs.mode}
            onChange={(v) => changeMode(v as AdaptiveMode)}
            options={MODES.map((m) => ({ value: m, label: t.modes[m].name }))}
            className="hidden sm:block"
          />
          <HeaderSelect
            label={t.header.language}
            value={prefs.lang}
            onChange={(v) => changeLang(v as Lang)}
            options={LANGS.map((l) => ({ value: l, label: dictionaries[l].meta.nativeName, lang: l }))}
          />
          <Link
            href={session || !getSupabase() ? "/profile" : "/auth/sign-in"}
            aria-current={pathname === "/profile" || pathname === "/auth/sign-in" ? "page" : undefined}
            className="hidden min-h-target items-center rounded-xl border border-line px-3 font-semibold text-fg hover:bg-surface-2 md:inline-flex"
          >
            {session || !getSupabase() ? t.nav.profile : t.nav.signIn}
          </Link>
          <button
            type="button"
            onClick={() => setPrefs({ theme: isDark ? "light" : "dark" })}
            className="inline-flex min-h-target min-w-target items-center justify-center rounded-xl border border-line text-fg hover:bg-surface-2"
            aria-label={`${t.header.theme}: ${isDark ? t.header.themeDark : t.header.themeLight}`}
          >
            {isDark ? <IconMoon /> : <IconSun />}
          </button>
          <button
            type="button"
            className="inline-flex min-h-target min-w-target items-center justify-center rounded-xl border border-line text-fg hover:bg-surface-2 lg:hidden"
            aria-expanded={open}
            aria-controls={menuId}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <IconClose /> : <IconMenu />}
            <span className="sr-only">{open ? t.nav.closeMenu : t.nav.openMenu}</span>
          </button>
        </div>
      </div>

      <div id={menuId} hidden={!open} className="border-t border-line bg-surface lg:hidden">
        <nav aria-label={t.nav.label} className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
          <ul className="grid gap-1">
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  aria-current={isActive(l.href) ? "page" : undefined}
                  className={`flex min-h-target items-center rounded-xl px-4 text-lg font-semibold ${
                    isActive(l.href) ? "bg-brand-soft text-brand" : "text-fg hover:bg-surface-2"
                  }`}
                >
                  {l.label}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href={session || !getSupabase() ? "/profile" : "/auth/sign-in"}
                className="flex min-h-target items-center rounded-xl px-4 text-lg font-semibold text-fg hover:bg-surface-2"
              >
                {session || !getSupabase() ? t.nav.profile : t.nav.signIn}
              </Link>
            </li>
          </ul>
          <HeaderSelect
            label={t.header.mode}
            value={prefs.mode}
            onChange={(v) => changeMode(v as AdaptiveMode)}
            options={MODES.map((m) => ({ value: m, label: t.modes[m].name }))}
            className="mt-3 sm:hidden"
            showLabel
          />
        </nav>
      </div>
    </header>
  );
}

function HeaderSelect({
  label,
  value,
  options,
  onChange,
  className = "",
  showLabel = false,
}: {
  label: string;
  value: string;
  options: { value: string; label: string; lang?: string }[];
  onChange: (v: string) => void;
  className?: string;
  showLabel?: boolean;
}) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className={showLabel ? "mb-1 block text-sm font-semibold text-muted" : "sr-only"}>
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-target w-full cursor-pointer rounded-xl border border-line bg-card px-3 font-semibold text-fg hover:border-brand"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value} lang={o.lang}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}
