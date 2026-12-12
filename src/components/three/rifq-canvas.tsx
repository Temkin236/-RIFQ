"use client";

import { Canvas, useFrame, useThree, type RootState } from "@react-three/fiber";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { REVISION } from "three";
import type { Tier } from "@/lib/three/use-3d";

/** Catches render errors inside a scene and swaps in the static artwork instead. */
class SceneBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Redraws once whenever its inputs change, for scenes that only render on demand. */
function Invalidator({ deps }: { deps: unknown[] }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    invalidate();
    // Redraw a few times so damped values settle on their new state.
    const ids = [80, 200, 400].map((ms) => setTimeout(invalidate, ms));
    return () => ids.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return null;
}

export interface RifqCanvasProps {
  tier: Tier;
  reduced: boolean;
  onReady: () => void;
  onFail: () => void;
  children: ReactNode;
  className?: string;
  /** Camera settings for this scene. */
  camera?: { position: [number, number, number]; fov?: number };
  /** Opaque scenes paint their own background; small ones blend with the card behind. */
  transparent?: boolean;
  shadows?: boolean;
  /** Lets the scene receive pointer events (decorative hover and tap only). */
  interactive?: boolean;
  /** Values that, when changed, need a fresh frame while motion is reduced. */
  deps?: unknown[];
  name: string;
}

/**
 * The one place RIFQ creates a WebGL renderer. It renders only while on screen and while the
 * tab is visible, draws still frames on demand when motion is reduced, caps pixel ratio by
 * device tier, and falls back to static artwork if WebGL errors or the context is lost.
 */
export default function RifqCanvas({ tier, reduced, onReady, onFail, children, className, camera, transparent = false, shadows = false, interactive = false, deps = [], name }: RifqCanvasProps) {
  const host = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  // Set when even the lowest pixel ratio cannot hold a smooth frame rate: the scene then holds
  // still and redraws only on change, like reduced motion, instead of stuttering and draining battery.
  const [slow, setSlow] = useState(false);
  const loop = !visible ? "never" : reduced || slow ? "demand" : "always";

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let onScreen = true;
    const update = () => setVisible(onScreen && document.visibilityState === "visible");
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      update();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", update);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  const created = ({ gl }: RootState) => {
    const canvas = gl.domElement;
    canvas.setAttribute("aria-hidden", "true");
    canvas.setAttribute("role", "presentation");
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      host.current?.setAttribute("data-webgl", "lost");
      onFail();
    });
    const el = host.current;
    if (el) {
      el.dataset.webgl = "ready";
      el.dataset.renderer = `three.js r${REVISION}`;
    }
    onReady();
  };

  return (
    <div ref={host} className={className} aria-hidden="true" data-scene={name} data-tier={tier} data-frameloop={loop} data-slow={slow || undefined}>
      <SceneBoundary onError={onFail}>
        <Canvas
          frameloop={loop}
          dpr={tier === "high" ? [1, 1.75] : [1, 1.25]}
          shadows={shadows && tier === "high"}
          camera={{ fov: camera?.fov ?? 40, position: camera?.position ?? [0, 0, 6], near: 0.1, far: 80 }}
          gl={{ antialias: tier === "high", alpha: transparent, powerPreference: tier === "high" ? "high-performance" : "low-power", preserveDrawingBuffer: false }}
          onCreated={created}
          style={{ pointerEvents: interactive ? "auto" : "none" }}
        >
          <Invalidator deps={[reduced, ...deps]} />
          <Stats />
          <AdaptiveQuality onSlow={() => setSlow(true)} />
          {children}
        </Canvas>
      </SceneBoundary>
    </div>
  );
}

/** Publishes draw calls and triangles on the host element, so tests can prove WebGL is drawing. */
function Stats() {
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    let n = 0;
    let raf = 0;
    const read = () => {
      const host = gl.domElement.closest<HTMLElement>("[data-scene]");
      if (host && gl.info.render.calls > 0) {
        host.dataset.drawCalls = String(gl.info.render.calls);
        host.dataset.triangles = String(gl.info.render.triangles);
        return;
      }
      if (n++ < 120) {
        invalidate();
        raf = requestAnimationFrame(read);
      }
    };
    raf = requestAnimationFrame(read);
    return () => cancelAnimationFrame(raf);
  }, [gl, invalidate]);
  return null;
}

/**
 * Lowers the pixel ratio step by step when frames run slow (below ~40 fps on average), so
 * weaker devices keep a smooth scene instead of a sharp but stuttering one. If frames are still
 * slow at the lowest ratio, it asks the canvas to hold a still image instead.
 */
function AdaptiveQuality({ onSlow }: { onSlow: () => void }) {
  const setDpr = useThree((s) => s.setDpr);
  const acc = useRef({ t: 0, n: 0, dpr: 0, strikes: 0 });
  useFrame((state, dt) => {
    const a = acc.current;
    if (!a.dpr) a.dpr = state.viewport.dpr;
    // Ignore long gaps (tab switches, demand-mode pauses).
    if (dt > 0.25) return;
    a.t += dt;
    a.n += 1;
    if (a.t < 2) return; // judge in two-second windows
    const fps = a.n / a.t;
    a.t = 0;
    a.n = 0;
    if (fps < 40 && a.dpr > 1) {
      a.dpr = Math.max(1, a.dpr - 0.25);
      setDpr(a.dpr);
      const host = state.gl.domElement.closest<HTMLElement>("[data-scene]");
      if (host) host.dataset.dpr = String(a.dpr);
    } else if (fps < 24 && a.dpr <= 1) {
      // Two slow windows in a row at the lowest resolution: stop animating.
      if (++a.strikes >= 2) onSlow();
    } else {
      a.strikes = 0;
    }
  });
  return null;
}
