"use client";

import { useEffect, useSyncExternalStore } from "react";
import { getPrefs, replacePrefs, subscribePrefs } from "@/lib/prefs/store";
import { sanitizePrefs } from "@/lib/prefs/types";
import { getReading, replaceReading, subscribeReading } from "@/lib/quran/reading-store";
import { mergeReading, removedBookmarks, toRemote, type RemoteBookmark, type RemoteProgress } from "./merge";
import { getSupabase, useSession } from "./supabase";

export type SyncStatus = "off" | "syncing" | "synced" | "error";
let status: SyncStatus = "off";
const subs = new Set<() => void>();
const setStatus = (s: SyncStatus) => {
  status = s;
  subs.forEach((f) => f());
};
export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => status,
    () => "off",
  );
}

const MARKER = "rifq.sync.v1";
type Marker = { userId: string; prefsPushedAt: number };
const readMarker = (): Marker | null => {
  try {
    return JSON.parse(localStorage.getItem(MARKER) ?? "null");
  } catch {
    return null;
  }
};
const writeMarker = (m: Marker) => localStorage.setItem(MARKER, JSON.stringify(m));
export const clearSyncMarker = () => localStorage.removeItem(MARKER);

/**
 * Keeps on-device data and the signed-in account in step. Mounted once in the root layout;
 * does nothing for guests or when Supabase isn't configured.
 */
export function SyncEngine() {
  const { session } = useSession();
  const userId = session?.user.id ?? null;

  useEffect(() => {
    const sb = getSupabase();
    if (!sb || !userId) {
      setStatus("off");
      return;
    }
    let cancelled = false;
    let applying = false;
    let timer: number | undefined;

    const pushPrefs = async () => {
      const p = getPrefs();
      const now = new Date();
      const { error } = await sb.from("preferences").upsert({
        user_id: userId,
        language: p.lang,
        adaptive_mode: p.mode,
        settings: p,
        updated_at: now.toISOString(),
      });
      if (error) throw error;
      writeMarker({ userId, prefsPushedAt: now.getTime() });
    };

    const pushReading = async () => {
      const state = getReading();
      const rows = toRemote(state, userId);
      if (rows.bookmarks.length) {
        const { error } = await sb.from("bookmarks").upsert(rows.bookmarks, { onConflict: "user_id,surah,ayah" });
        if (error) throw error;
      }
      if (rows.progress.length) {
        const { error } = await sb.from("reading_progress").upsert(rows.progress, { onConflict: "user_id,surah" });
        if (error) throw error;
      }
      const { data } = await sb.from("bookmarks").select("surah,ayah").eq("user_id", userId);
      for (const r of removedBookmarks(state, data ?? [])) {
        await sb.from("bookmarks").delete().eq("user_id", userId).eq("surah", r.surah).eq("ayah", r.ayah);
      }
    };

    const push = async () => {
      setStatus("syncing");
      try {
        await Promise.all([pushPrefs(), pushReading()]);
        if (!cancelled) setStatus("synced");
      } catch {
        if (!cancelled) setStatus("error");
      }
    };

    const schedule = () => {
      if (applying) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void push(), 1500);
    };

    const start = async () => {
      setStatus("syncing");
      try {
        const [prefsRes, bmRes, progRes] = await Promise.all([
          sb.from("preferences").select("settings,language,adaptive_mode,updated_at").eq("user_id", userId).maybeSingle(),
          sb.from("bookmarks").select("surah,ayah,created_at").eq("user_id", userId),
          sb.from("reading_progress").select("surah,last_ayah,updated_at").eq("user_id", userId),
        ]);
        if (prefsRes.error || bmRes.error || progRes.error) throw new Error("fetch failed");
        if (cancelled) return;
        applying = true;
        const marker = readMarker();
        const remote = prefsRes.data;
        const remoteAt = remote ? Date.parse(remote.updated_at) : 0;
        const firstTimeHere = marker?.userId !== userId;
        if (remote && (firstTimeHere || remoteAt > (marker?.prefsPushedAt ?? 0))) {
          // Account settings win; the account is how a person carries their setup between devices.
          replacePrefs(sanitizePrefs({ ...remote.settings, lang: remote.language, mode: remote.adaptive_mode, onboarded: true }));
          writeMarker({ userId, prefsPushedAt: remoteAt });
        }
        replaceReading(mergeReading(getReading(), (bmRes.data ?? []) as RemoteBookmark[], (progRes.data ?? []) as RemoteProgress[]));
        applying = false;
        await push();
      } catch {
        applying = false;
        if (!cancelled) setStatus("error");
      }
    };

    void start();
    const un1 = subscribePrefs(schedule);
    const un2 = subscribeReading(schedule);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      un1();
      un2();
    };
  }, [userId]);

  return null;
}
