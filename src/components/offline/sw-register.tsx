"use client";

import { useEffect } from "react";
import { listenForInstall } from "@/lib/pwa/install";

/** Registers the offline service worker in production builds only. */
export function ServiceWorkerRegister() {
  useEffect(() => {
    listenForInstall();
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      /* offline support is an enhancement; the app works without it */
    });
  }, []);
  return null;
}
