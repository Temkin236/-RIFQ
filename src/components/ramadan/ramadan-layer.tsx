"use client";

import { useEffect } from "react";
import { useRamadan } from "@/lib/ramadan/use-ramadan";
import { Crescent, Lantern } from "./art";

/** Applies Ramadan Mode to the page (no reload) and draws the optional night-sky atmosphere. */
export function RamadanLayer() {
  const r = useRamadan();
  const active = !!r?.active;
  useEffect(() => {
    document.documentElement.dataset.ramadan = String(active);
  }, [active]);
  if (!active) return null;
  return (
    <div aria-hidden="true" className="ramadan-sky" data-testid="ramadan-sky">
      <div className="ramadan-stars" />
      <Crescent size={96} className="ramadan-moon" />
      <Lantern size={88} className="ramadan-lantern ramadan-lantern-a" />
      <Lantern size={64} className="ramadan-lantern ramadan-lantern-b" />
    </div>
  );
}
