"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import { usePrefs } from "@/lib/prefs/store";

/**
 * Whether decorative WebGL scenes may run here, and at what quality. Nothing in this file
 * imports Three.js: the scenes themselves are loaded on demand, only when this says yes.
 */
export type Tier = "high" | "low";

let webgl: boolean | null = null;
let software = false;
/** One-off probe for a working WebGL context. Cached for the page's lifetime. */
export function hasWebGL(): boolean {
  if (webgl !== null) return webgl;
  try {
    const c = document.createElement("canvas");
    const gl = (c.getContext("webgl2") ?? c.getContext("webgl")) as WebGLRenderingContext | null;
    webgl = !!gl && !gl.isContextLost();
    // Software renderers (no GPU, or a blocklisted one) draw on the CPU: give them the light scene.
    const info = gl?.getExtension("WEBGL_debug_renderer_info");
    const name = info && gl ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
    software = /swiftshader|llvmpipe|software|basic render/i.test(name);
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    webgl = false;
  }
  return webgl;
}

/** Low tier: phones, touch-first tablets, small screens and low-power or data-saving devices. */
export function detectTier(): Tier {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const weak = (nav.hardwareConcurrency ?? 8) < 4 || (nav.deviceMemory ?? 8) < 4 || nav.connection?.saveData === true;
  const small = matchMedia("(max-width: 767px)").matches || !matchMedia("(pointer: fine)").matches;
  return weak || small || (hasWebGL() && software) ? "low" : "high";
}

function subscribeEnv(cb: () => void) {
  const queries = ["(prefers-reduced-motion: reduce)", "(max-width: 767px)", "(pointer: fine)"].map((q) => matchMedia(q));
  queries.forEach((q) => q.addEventListener("change", cb));
  return () => queries.forEach((q) => q.removeEventListener("change", cb));
}

/** "s|t|r": WebGL supported, tier, reduced motion by the device. Strings keep snapshots stable. */
const envSnapshot = () => `${hasWebGL() ? 1 : 0}|${detectTier()}|${matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 0}`;

export interface Scene3DState {
  /** Render the WebGL scene (otherwise show the static artwork). */
  active: boolean;
  tier: Tier;
  /** Motion is reduced: scenes render still frames and only redraw on change. */
  reduced: boolean;
  /** The scene has drawn its first frame; static artwork can step aside. */
  ready: boolean;
  onReady: () => void;
  /** WebGL failed or the context was lost: fall back to static artwork for this view. */
  onFail: () => void;
}

export function use3D(): Scene3DState {
  const prefs = usePrefs();
  // On the server and during hydration there is no WebGL, so everyone first sees the static artwork.
  const env = useSyncExternalStore(subscribeEnv, envSnapshot, () => "0|low|1");
  const [supported, tier, sysReduced] = env.split("|");
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const onFail = useCallback(() => {
    setFailed(true);
    setReady(false);
  }, []);
  const reduced = prefs.motion === "reduce" || (prefs.motion === "system" && sysReduced === "1");
  const active = supported === "1" && !failed && prefs.effects3d && !prefs.simplified && prefs.contrast !== "high";
  return { active, tier: tier as Tier, reduced, ready: active && ready, onReady, onFail };
}
