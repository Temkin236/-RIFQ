"use client";

import { useEffect, useSyncExternalStore } from "react";
import { getPrefs, replacePrefs, subscribePrefs } from "@/lib/prefs/store";
import { sanitizePrefs } from "@/lib/prefs/types";
import { getReading, replaceReading, subscribeReading } from "@/lib/quran/reading-store";
import { learnStore, mergeLearn } from "@/lib/learn/store";
import { mergeReading, removedBookmarks, toRemote, type RemoteBookmark, type RemoteProgress } from "./merge";
import { gardenStore } from "@/lib/garden/store";
import { pullGarden, pushGarden } from "./garden-sync";
import { getSupabase, useSession } from "./supabase";

export type SyncStatus = "off" | "syncing" | "synced" | "error" | "offline";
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
    // Garden changes that need pushing (sync bookkeeping itself must not trigger another push).
    const gardenSignature = () => {
      const g = gardenStore.get();
      const synced = new Set(g.synced);
      return JSON.stringify([g.events.filter((e) => !synced.has(e.id)).length, g.goals, g.pauses, g.settings]);
    };
    let gardenSent = "";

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

    const pushLearning = async () => {
      const rows = Object.entries(learnStore.get().completed).map(([lesson_id, t]) => ({
        user_id: userId,
        lesson_id,
        status: "completed",
        completed_at: new Date(t).toISOString(),
      }));
      if (rows.length) {
        const { error } = await sb.from("learning_progress").upsert(rows, { onConflict: "user_id,lesson_id" });
        if (error) throw error;
      }
    };

    const push = async () => {
      if (!navigator.onLine) return setStatus("offline");
      setStatus("syncing");
      try {
        gardenSent = gardenSignature();
        await Promise.all([pushPrefs(), pushReading(), pushLearning(), pushGarden(sb, userId)]);
        gardenSent = gardenSignature();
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
      if (!navigator.onLine) return setStatus("offline");
      setStatus("syncing");
      try {
        const [prefsRes, bmRes, progRes, learnRes] = await Promise.all([
          sb.from("preferences").select("settings,language,adaptive_mode,updated_at").eq("user_id", userId).maybeSingle(),
          sb.from("bookmarks").select("surah,ayah,created_at").eq("user_id", userId),
          sb.from("reading_progress").select("surah,last_ayah,updated_at").eq("user_id", userId),
          sb.from("learning_progress").select("lesson_id,status,completed_at").eq("user_id", userId),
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
        if (!learnRes.error) learnStore.replace(mergeLearn(learnStore.get(), learnRes.data ?? []));
        replaceReading(mergeReading(getReading(), (bmRes.data ?? []) as RemoteBookmark[], (progRes.data ?? []) as RemoteProgress[]));
        await pullGarden(sb, userId);
        applying = false;
        await push();
      } catch {
        applying = false;
        if (!cancelled) setStatus("error");
      }
    };

    void start();
    // Changes made offline stay on the device; when the connection returns, pull, merge
    // (bookmarks by union with tracked deletions, progress newest-wins) and push again.
    const onOnline = () => void start();
    const onOffline = () => setStatus("offline");
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    const un1 = subscribePrefs(schedule);
    const un2 = subscribeReading(schedule);
    const un3 = learnStore.subscribe(schedule);
    const un4 = gardenStore.subscribe(() => {
      if (gardenSignature() !== gardenSent) schedule();
    });
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      un1();
      un2();
      un3();
      un4();
    };
  }, [userId]);

  return null;
}
