"use client";

import dynamic from "next/dynamic";

/**
 * Every WebGL scene is its own chunk, fetched only when a page shows it and the visitor's
 * device and settings allow 3D. Until then (and if anything fails) the static artwork shows.
 */
export const Sanctuary3D = dynamic(() => import("./sanctuary"), { ssr: false });
export const Rings3D = dynamic(() => import("./progress-rings"), { ssr: false });
export const Compass3D = dynamic(() => import("./compass"), { ssr: false });
export const Beads3D = dynamic(() => import("./beads"), { ssr: false });
export const Ornament3D = dynamic(() => import("./ornament"), { ssr: false });
