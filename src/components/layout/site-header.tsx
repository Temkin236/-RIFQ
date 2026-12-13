"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId, useState } from "react";
import { announce } from "@/components/a11y/announcer";
import { IconAccess, IconBook, IconBookmark, IconCheck, IconCap, IconClose, IconCrescent, IconHome, IconMenu, IconMoon, IconSpark, IconSun, IconUsers } from "@/components/ui/icons";
import { dictionaries, fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/use-i18n";
import { setPrefs, useIsDark, usePrefs } from "@/lib/prefs/store";
import { applyMode, LANGS, MODES, type AdaptiveMode, type Lang } from "@/lib/prefs/types";
import { getSupabase, useSession } from "@/lib/sync/supabase";
import { LogoMark } from "./logo";
import { useRamadan } from "@/lib/ramadan/use-ramadan";

export function SiteHeader() {
  const { t } = useI18n();
  const prefs = usePrefs();
  const pathname = usePathname();
  // The mobile menu belongs to the page it was opened on, so navigating closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (fn: (o: boolean) => boolean) => setOpenOn(fn(open) ? pathname : null);
  const menuId = useId();

  const ramadan = useRamadan();
  const links = [
    { href: "/dashboard", label: t.nav.dashboard, Icon: IconHome },
    { href: "/quran", label: t.nav.quran, Icon: IconBook },
    { href: "/hadith", label: t.hadith.nav, Icon: IconBookmark },
    { href: "/companion", label: t.nav.companion, Icon: IconSpark },
    { href: "/worship", label: t.nav.worship, Icon: IconCrescent },
    { href: "/learn", label: t.nav.learn, Icon: IconCap },
    { href: "/quiz", label: t.quiz.nav, Icon: IconCheck },
    { href: "/community", label: t.nav.community, Icon: IconUsers },
    ...(ramadan?.active ? [{ href: "/ramadan", label: t.ramadan.nav, Icon: IconCrescent }] : []),
  ];
  const tabs = [links[0], links[1], links[4], links[3]];
  const hideTabs = /^\/quran\/\d+/.test(pathname);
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
    <>
    <header className="sticky top-0 z-40 border-b border-line bg-surface/85 backdrop-blur-xl supports-[backdrop-filter]:bg-surface/70">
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

        <nav aria-label={t.nav.label} className="ms-2 hidden xl:block">
          <ul className="flex items-center gap-1">
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  aria-current={isActive(l.href) ? "page" : undefined}
                  className={`relative inline-flex min-h-target items-center whitespace-nowrap rounded-xl px-2.5 font-semibold transition-colors ${
                    isActive(l.href) ? "text-brand after:absolute after:inset-x-3 after:bottom-1 after:h-0.5 after:rounded-full after:bg-accent" : "text-fg hover:bg-surface-2"
                  }`}
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ms-auto flex shrink-0 items-center gap-2">
          <Link
            href="/ramadan"
            aria-current={pathname === "/ramadan" ? "page" : undefined}
            data-testid="header-ramadan"
            className="press hidden min-h-target min-w-target items-center justify-center gap-2 rounded-full border-2 border-accent px-3 font-semibold text-fg hover:bg-surface-2 md:inline-flex"
          >
            <IconCrescent size={20} />
            <span className="sr-only">{t.ramadan.nav}</span>
          </Link>
          <Link
            href="/accessibility"
            aria-current={pathname === "/accessibility" ? "page" : undefined}
            className="press hidden min-h-target items-center gap-2 rounded-full border-2 border-accent px-3 font-semibold text-fg hover:bg-surface-2 md:inline-flex"
          >
            <IconAccess size={20} />
            <span className="hidden 2xl:inline">{t.nav.accessibility}</span>
            <span className="sr-only 2xl:hidden">{t.nav.accessibility}</span>
          </Link>
          <HeaderSelect
            label={t.header.mode}
            value={prefs.mode}
            onChange={(v) => changeMode(v as AdaptiveMode)}
            options={MODES.map((m) => ({ value: m, label: t.modes[m].name }))}
            className="hidden lg:block"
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
            className="hidden min-h-target items-center whitespace-nowrap rounded-xl border border-line px-3 font-semibold text-fg hover:bg-surface-2 lg:inline-flex"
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
            className="inline-flex min-h-target min-w-target items-center justify-center rounded-xl border border-line text-fg hover:bg-surface-2 xl:hidden"
            aria-expanded={open}
            aria-controls={menuId}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <IconClose /> : <IconMenu />}
            <span className="sr-only">{open ? t.nav.closeMenu : t.nav.openMenu}</span>
          </button>
        </div>
      </div>

      <div id={menuId} hidden={!open} className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-line bg-surface xl:hidden">
        <nav aria-label={t.nav.label} className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
          <ul className="grid gap-1 sm:grid-cols-2">
            {[{ href: "/", label: t.nav.home, Icon: IconHome }, ...links, ...(ramadan?.active ? [] : [{ href: "/ramadan", label: t.ramadan.nav, Icon: IconCrescent }]), { href: "/accessibility", label: t.nav.accessibility, Icon: IconAccess }].map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  aria-current={isActive(l.href) ? "page" : undefined}
                  className={`flex min-h-target items-center gap-3 rounded-xl px-4 text-lg font-semibold ${
                    isActive(l.href) ? "bg-brand-soft text-brand" : "text-fg hover:bg-surface-2"
                  }`}
                >
                  <l.Icon size={20} aria-hidden="true" />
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
            className="mt-3 lg:hidden"
            showLabel
          />
        </nav>
      </div>
    </header>

    {/* Mobile tab bar: the most-used destinations within thumb reach. */}
    {!hideTabs && (
      <nav aria-label={t.nav.tabs} className="glass fixed inset-x-3 bottom-3 z-30 rounded-2xl pb-[env(safe-area-inset-bottom)] lg:hidden" data-testid="tab-bar">
        <ul className="grid grid-cols-5">
          {tabs.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={isActive(l.href) ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 text-[0.7rem] font-semibold leading-tight ${isActive(l.href) ? "text-brand" : "text-muted"}`}
              >
                <l.Icon size={22} aria-hidden="true" />
                <span className="max-w-full truncate">{l.label}</span>
              </Link>
            </li>
          ))}
          <li>
            <button
              type="button"
              onClick={() => {
                setOpen(() => true);
                window.scrollTo({ top: 0 });
              }}
              aria-controls={menuId}
              aria-expanded={open}
              className="flex min-h-14 w-full flex-col items-center justify-center gap-0.5 rounded-2xl px-1 text-[0.7rem] font-semibold leading-tight text-muted"
            >
              <IconMenu size={22} aria-hidden="true" />
              {t.nav.more}
            </button>
          </li>
        </ul>
      </nav>
    )}
    </>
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
        className={`min-h-target cursor-pointer rounded-xl border border-line bg-card px-3 font-semibold text-fg hover:border-brand ${showLabel ? "w-full" : "w-auto"}`}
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
