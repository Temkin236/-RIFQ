"use client";

import { Sanctuary3D } from "@/components/three/lazy";
import { useI18n } from "@/lib/i18n/use-i18n";
import { use3D } from "@/lib/three/use-3d";
import { HeroScene } from "./hero-scene";

/**
 * The hero artwork. Where WebGL is available and allowed, a Three.js sanctuary fills the hero
 * (behind the headline on wide screens, as a framed window on phones). Otherwise, and until the
 * scene has drawn its first frame, the lightweight CSS artwork shows. The headline, text and
 * buttons are always ordinary HTML outside the canvas.
 */
export function HeroVisual({ label, sectionId }: { label: string; sectionId: string }) {
  const { t, lang } = useI18n();
  const s = use3D();
  return (
    <div className="relative lg:static" data-testid="hero-visual" data-mode={s.ready ? "webgl" : "static"}>
      {s.active && (
        <>
          <Sanctuary3D
            tier={s.tier}
            reduced={s.reduced}
            rtl={lang === "ar"}
            sectionId={sectionId}
            onReady={s.onReady}
            onFail={s.onFail}
            className={`absolute inset-0 overflow-hidden rounded-[2rem] transition-opacity duration-700 lg:bottom-auto lg:-z-20 lg:h-[52rem] lg:rounded-none ${s.ready ? "opacity-100" : "opacity-0"}`}
          />
          {/* Keeps the headline readable over the scene on wide screens. */}
          <div aria-hidden="true" className={`hero-scrim pointer-events-none absolute inset-x-0 top-0 -z-10 hidden h-[52rem] transition-opacity duration-700 lg:block ${s.ready ? "opacity-100" : "opacity-0"}`} />
        </>
      )}
      <div className={s.ready ? "invisible lg:hidden" : ""}>
        <HeroScene label={label} />
      </div>
      {s.ready && (
        <div role="img" aria-label={t.scenes.heroLabel} className="absolute inset-0 lg:static lg:min-h-[34rem]" />
      )}
    </div>
  );
}
