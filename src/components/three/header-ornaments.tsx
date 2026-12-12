"use client";

import { use3D } from "@/lib/three/use-3d";
import { Ornament3D } from "./lazy";

/** Turning gold stars in a header's upper corners (sm and up). Purely decorative. */
export function HeaderOrnaments() {
  const s = use3D();
  if (!s.active) return null;
  return (
    <Ornament3D
      tier={s.tier}
      reduced={s.reduced}
      onReady={s.onReady}
      onFail={s.onFail}
      className={`decorative pointer-events-none absolute inset-0 -z-10 hidden transition-opacity duration-700 sm:block ${s.ready ? "opacity-100" : "opacity-0"}`}
    />
  );
}
