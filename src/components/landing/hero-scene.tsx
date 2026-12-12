"use client";

import { useEffect, useRef } from "react";

/**
 * The hero's 3D sanctuary, built from layered SVG planes in CSS 3D space (no WebGL, no
 * extra libraries). It is purely decorative: hidden from assistive technology, still when
 * motion is reduced, flattened in Simple mode and on low-power devices, and replaced by a
 * flat composition where 3D transforms are unsupported.
 */
export function HeroScene({ label }: { label: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    const lite = (nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4 || nav.connection?.saveData === true;
    if (lite) el.dataset.lite = "true";
    const html = document.documentElement;
    const reduce = () => html.dataset.motion === "reduce" || (html.dataset.motion !== "full" && matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (lite || !matchMedia("(pointer: fine)").matches) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      if (reduce()) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - (r.left + r.width / 2)) / window.innerWidth;
        const y = (e.clientY - (r.top + r.height / 2)) / window.innerHeight;
        // At most about 6° of tilt: depth you notice, never motion that distracts.
        el.style.setProperty("--ry", `${Math.max(-1, Math.min(1, x)) * 6}deg`);
        el.style.setProperty("--rx", `${Math.max(-1, Math.min(1, -y)) * 4}deg`);
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <div ref={ref} className="hero-scene decorative" role="img" aria-label={label} data-testid="hero-scene">
      <div className="hero-glow" />
      <div className="hero-stage">
        {/* Back: a slowly turning sixteen-fold rosette */}
        <svg className="hero-layer hero-rosette" viewBox="-100 -100 200 200" aria-hidden="true">
          <g fill="none" stroke="url(#hg-gold)" strokeWidth="0.6">
            {Array.from({ length: 8 }, (_, i) => (
              <rect key={i} x="-62" y="-62" width="124" height="124" transform={`rotate(${i * 11.25})`} />
            ))}
            <circle r="88" />
            <circle r="96" strokeOpacity="0.5" />
          </g>
          <defs>
            <linearGradient id="hg-gold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ead39c" />
              <stop offset="1" stopColor="#a88b52" />
            </linearGradient>
          </defs>
        </svg>

        {/* Middle: an illuminated arch */}
        <svg className="hero-layer hero-arch" viewBox="0 0 200 260" aria-hidden="true">
          <defs>
            <linearGradient id="hg-arch" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#0b5144" stopOpacity="0.95" />
              <stop offset="1" stopColor="#071d19" stopOpacity="0.2" />
            </linearGradient>
            <radialGradient id="hg-light" cx="50%" cy="38%" r="55%">
              <stop offset="0" stopColor="#f8e7bd" stopOpacity="0.55" />
              <stop offset="1" stopColor="#f8e7bd" stopOpacity="0" />
            </radialGradient>
          </defs>
          <path d="M20 260V110C20 55 60 18 100 6c40 12 80 49 80 104v150z" fill="url(#hg-arch)" stroke="#d6b46a" strokeWidth="1.4" />
          <path d="M38 260V114C38 70 68 40 100 28c32 12 62 42 62 86v146z" fill="url(#hg-light)" stroke="#d6b46a" strokeOpacity="0.5" strokeWidth="0.8" />
          <g fill="none" stroke="#d6b46a" strokeOpacity="0.35" strokeWidth="0.6">
            <path d="M100 60l10 18 20 3-14 14 3 20-19-9-19 9 3-20-14-14 20-3z" />
          </g>
        </svg>

        {/* Front: an open book with geometric illumination (no text) */}
        <div className="hero-layer hero-book" aria-hidden="true">
          <div className="hero-page hero-page-l">
            <svg viewBox="0 0 100 130" className="h-full w-full">
              <rect x="10" y="10" width="80" height="110" rx="4" fill="none" stroke="#a88b52" strokeWidth="1.2" />
              <rect x="16" y="16" width="68" height="98" rx="2" fill="none" stroke="#d6b46a" strokeOpacity="0.6" strokeWidth="0.6" />
              <g fill="none" stroke="#a88b52" strokeOpacity="0.55" strokeWidth="0.7">
                <rect x="38" y="53" width="24" height="24" />
                <rect x="38" y="53" width="24" height="24" transform="rotate(45 50 65)" />
              </g>
            </svg>
          </div>
          <div className="hero-page hero-page-r">
            <svg viewBox="0 0 100 130" className="h-full w-full">
              <rect x="10" y="10" width="80" height="110" rx="4" fill="none" stroke="#a88b52" strokeWidth="1.2" />
              <rect x="16" y="16" width="68" height="98" rx="2" fill="none" stroke="#d6b46a" strokeOpacity="0.6" strokeWidth="0.6" />
              <g fill="none" stroke="#a88b52" strokeOpacity="0.55" strokeWidth="0.7">
                <circle cx="50" cy="65" r="14" />
                <circle cx="50" cy="65" r="8" />
              </g>
            </svg>
          </div>
        </div>

        {/* Floating star ornament above the book */}
        <svg className="hero-layer hero-star" viewBox="-50 -50 100 100" aria-hidden="true">
          <defs>
            <radialGradient id="hg-star" r="0.6">
              <stop offset="0" stopColor="#f8e7bd" />
              <stop offset="1" stopColor="#d6b46a" />
            </radialGradient>
          </defs>
          <g fill="url(#hg-star)" stroke="#a88b52" strokeWidth="0.8">
            <rect x="-22" y="-22" width="44" height="44" rx="2" />
            <rect x="-22" y="-22" width="44" height="44" rx="2" transform="rotate(45)" />
          </g>
          <circle r="9" fill="#073f35" stroke="#f8e7bd" strokeWidth="1" />
        </svg>

        {/* Gentle light motes */}
        <div className="hero-motes">
          {Array.from({ length: 14 }, (_, i) => (
            <span key={i} style={{ ["--i" as string]: i, left: `${14 + i * 5.3}%`, top: `${18 + ((i * 37) % 60)}%` }} />
          ))}
        </div>
      </div>
    </div>
  );
}
