"use client";

import { useSyncExternalStore } from "react";

/**
 * Small typed on-device store (localStorage + in-memory cache). Every read is validated by
 * `sanitize`, so corrupted or old data can never crash a page.
 */
export function createLocalStore<T>(key: string, empty: T, sanitize: (raw: unknown) => T) {
  const subs = new Set<() => void>();
  let cache: T | null = null;

  const get = (): T => {
    if (cache) return cache;
    try {
      cache = sanitize(JSON.parse(localStorage.getItem(key) ?? "null"));
    } catch {
      cache = empty;
    }
    return cache;
  };
  const replace = (next: T) => {
    cache = next;
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* storage unavailable: keep in memory */
    }
    subs.forEach((s) => s());
  };
  const set = (fn: (prev: T) => T) => replace(fn(get()));
  const clear = () => {
    cache = empty;
    try {
      localStorage.removeItem(key);
    } catch {}
    subs.forEach((s) => s());
  };
  const subscribe = (cb: () => void) => {
    subs.add(cb);
    const onStorage = (e: StorageEvent) => {
      if (e.key === key) {
        cache = null;
        cb();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      subs.delete(cb);
      window.removeEventListener("storage", onStorage);
    };
  };
  const use = (): T => useSyncExternalStore(subscribe, get, () => empty);
  return { key, get, set, replace, clear, subscribe, use };
}
