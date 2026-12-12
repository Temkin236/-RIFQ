import { useSyncExternalStore } from "react";

// In-memory router: the page's own address never changes, so the demo works in any host.
export interface Loc { pathname: string; search: string; hash: string }
const parse = (href: string): Loc => {
  const u = new URL(href, "http://rifq.local");
  return { pathname: u.pathname, search: u.search, hash: u.hash };
};
const start = (() => {
  const h = typeof location !== "undefined" ? location.hash.slice(1) : "";
  const routes: Record<string, string> = { quran: "/quran", "ayat-al-kursi": "/quran/2?ayah=255", companion: "/companion", accessibility: "/accessibility", onboarding: "/onboarding", dashboard: "/dashboard" };
  return routes[h] ?? "/";
})();
let loc = parse(start);
const subs = new Set<() => void>();

export const getLoc = () => loc;
export function navigate(href: string, opts: { replace?: boolean } = {}) {
  if (href.startsWith("#")) {
    document.getElementById(decodeURIComponent(href.slice(1)))?.scrollIntoView();
    return;
  }
  if (/^[a-z]+:/i.test(href)) {
    window.open(href, "_blank", "noopener");
    return;
  }
  const next = parse(href);
  if (!opts.replace) stack.push(loc);
  loc = next;
  // Scroll first: a page (like the reader's ?ayah=) may scroll itself once it renders.
  window.scrollTo(0, 0);
  subs.forEach((f) => f());
  if (next.hash) requestAnimationFrame(() => document.getElementById(next.hash.slice(1))?.scrollIntoView());
}
const stack: Loc[] = [];
export function back() {
  const prev = stack.pop();
  if (prev) {
    loc = prev;
    subs.forEach((f) => f());
  }
}
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => subs.delete(f);
};
export const useLoc = () => useSyncExternalStore(subscribe, getLoc, getLoc);

declare global {
  interface Window { __rifqSearch: () => string }
}
window.__rifqSearch = () => loc.search;
