"use client";

import { useSyncExternalStore } from "react";

/** The non-standard event Chromium browsers fire when the app can be installed. */
interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export type InstallState = "unknown" | "installed" | "available" | "ios" | "manual";

let deferred: InstallPromptEvent | null = null;
let installedNow = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function standalone(): boolean {
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIos(): boolean {
  const ua = navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
}

/** Starts listening for the install prompt. Called once, as early as possible, by the service worker registration. */
export function listenForInstall() {
  if (typeof window === "undefined" || (window as Window & { __rifqInstall?: boolean }).__rifqInstall) return;
  (window as Window & { __rifqInstall?: boolean }).__rifqInstall = true;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // RIFQ shows its own button instead of the browser's mini bar
    deferred = e as InstallPromptEvent;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    installedNow = true;
    emit();
  });
}

function snapshot(): InstallState {
  if (installedNow || standalone()) return "installed";
  if (deferred) return "available";
  if (isIos()) return "ios";
  return "manual";
}

export function useInstall(): InstallState {
  return useSyncExternalStore(
    (l) => {
      listenForInstall();
      listeners.add(l);
      return () => listeners.delete(l);
    },
    snapshot,
    () => "unknown",
  );
}

/** Shows the browser's install dialog. Resolves true when the person accepted. */
export async function promptInstall(): Promise<boolean> {
  const e = deferred;
  if (!e) return false;
  deferred = null;
  await e.prompt();
  const choice = await e.userChoice.catch(() => ({ outcome: "dismissed" as const }));
  if (choice.outcome === "accepted") installedNow = true;
  emit();
  return choice.outcome === "accepted";
}
