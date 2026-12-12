"use client";

import type { Collectible } from "@/lib/garden/engine";

/**
 * The garden picture: crescent, stars, lanterns, flowers, gems and bookmarks drawn from the
 * person's collection. Purely decorative SVG with one text alternative; the collection list
 * on the page carries the same information as text, so nothing depends on seeing the picture.
 */

const MAX_EACH = 6;

function Star({ x, y, r = 7, i }: { x: number; y: number; r?: number; i: number }) {
  const pts = Array.from({ length: 10 }, (_, k) => {
    const a = (Math.PI / 5) * k - Math.PI / 2;
    const rr = k % 2 ? r * 0.45 : r;
    return `${x + Math.cos(a) * rr},${y + Math.sin(a) * rr}`;
  }).join(" ");
  return <polygon points={pts} className="garden-twinkle fill-accent" style={{ animationDelay: `${i * 0.6}s` }} />;
}

function Lantern({ x, i }: { x: number; i: number }) {
  return (
    <g className="garden-sway" style={{ animationDelay: `${i * 0.8}s` }}>
      <line x1={x} y1={0} x2={x} y2={52 + (i % 2) * 14} className="stroke-accent" strokeWidth={1.5} />
      <g transform={`translate(${x - 11} ${52 + (i % 2) * 14})`}>
        <path d="M4 0h14l4 8v20l-4 8H4l-4-8V8z" className="fill-accent/25 stroke-accent" strokeWidth={2} />
        <circle cx={11} cy={18} r={5} className="fill-accent" opacity={0.8} />
        <path d="M7 36h8v4H7z" className="fill-accent" />
      </g>
    </g>
  );
}

function Bloom({ x, i }: { x: number; i: number }) {
  const h = 48 + (i % 3) * 14;
  return (
    <g className="garden-sway" style={{ animationDelay: `${i * 0.5}s` }}>
      <path d={`M${x} 268 C ${x - 6} ${268 - h / 2}, ${x + 6} ${268 - h / 2}, ${x} ${268 - h}`} className="stroke-brand" strokeWidth={3} fill="none" />
      <path d={`M${x} ${268 - h / 2} q -14 -4 -18 -14 q 12 0 18 14`} className="fill-brand/70" />
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx={x} cy={268 - h - 9} rx={5} ry={9} transform={`rotate(${a} ${x} ${268 - h})`} className="fill-accent/80" />
      ))}
      <circle cx={x} cy={268 - h} r={4.5} className="fill-brand" />
    </g>
  );
}

function Gem({ x, i }: { x: number; i: number }) {
  const y = 258 - (i % 2) * 6;
  return (
    <g className="garden-twinkle" style={{ animationDelay: `${i * 0.7}s` }}>
      <path d={`M${x - 10} ${y} l6 -8 h8 l6 8 l-10 12 z`} className="fill-brand/60 stroke-brand" strokeWidth={1.5} />
      <path d={`M${x - 10} ${y} h20 M${x - 4} ${y - 8} l4 20 l4 -20`} className="stroke-on-brand/70" strokeWidth={1} fill="none" />
    </g>
  );
}

function Bookmark({ x, i }: { x: number; i: number }) {
  return (
    <g transform={`translate(${x} ${226 + (i % 2) * 8}) rotate(${i % 2 ? 6 : -6})`}>
      <rect x={-16} y={0} width={32} height={22} rx={3} className="fill-surface stroke-accent" strokeWidth={2} />
      <path d="M4 0v34l6-6 6 6V0z" className="fill-accent" />
    </g>
  );
}

export function GardenScene({ inventory, label, compact = false }: { inventory: Record<Collectible, number>; label: string; compact?: boolean }) {
  const n = (c: Collectible) => Math.min(MAX_EACH, inventory[c]);
  const starSpots = [
    [110, 50], [250, 30], [360, 84], [620, 40], [760, 76], [880, 34],
  ];
  return (
    <svg viewBox="0 0 960 300" role="img" aria-label={label} className={`block w-full ${compact ? "h-36" : "aspect-[16/5] min-h-44"}`} preserveAspectRatio="xMidYMax slice">
      <defs>
        <linearGradient id="garden-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--brand)" stopOpacity="0.3" />
          <stop offset="1" stopColor="var(--brand)" stopOpacity="0.04" />
        </linearGradient>
        <pattern id="garden-tiles" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M20 2 L38 20 L20 38 L2 20 Z" fill="none" stroke="var(--accent)" strokeOpacity="0.35" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="960" height="300" fill="url(#garden-sky)" />

      {/* Crescent: a little brighter with each Crescent Charm. */}
      <path d="M0 -32 A32 32 0 1 0 0 32 A40 40 0 0 1 0 -32 Z" transform="translate(480 70) rotate(-20)" className="fill-accent" opacity={0.6 + 0.06 * n("crescentCharm")} />

      {starSpots.slice(0, n("noorStar")).map(([x, y], i) => (
        <Star key={i} x={x} y={y} i={i} r={8} />
      ))}
      <circle cx={180} cy={110} r={1.8} className="fill-accent" opacity={0.6} />
      <circle cx={700} cy={120} r={1.8} className="fill-accent" opacity={0.6} />
      <circle cx={420} cy={30} r={1.4} className="fill-accent" opacity={0.5} />

      {Array.from({ length: n("barakahLantern") }, (_, i) => (
        <Lantern key={i} x={i % 2 ? 960 - 90 - i * 70 : 90 + i * 70} i={i} />
      ))}

      {/* Ground with geometric tiles. */}
      <path d="M0 250 Q 240 232 480 244 T 960 240 V300 H0 Z" className="fill-brand/15" />
      <rect y={268} width={960} height={32} fill="url(#garden-tiles)" />
      <rect y={266} width={960} height={2} className="fill-accent/50" />

      {/* Seedling, always present: the garden starts here. */}
      <g className="garden-sway">
        <path d="M480 268 v-22" className="stroke-brand" strokeWidth={3} />
        <path d="M480 252 q -14 -2 -18 -14 q 14 2 18 14 M480 248 q 12 -4 16 -16 q -14 4 -16 16" className="fill-brand" />
      </g>

      {Array.from({ length: n("growthBloom") }, (_, i) => (
        <Bloom key={i} x={i % 2 ? 540 + i * 40 : 420 - i * 40} i={i} />
      ))}
      {Array.from({ length: n("knowledgeGem") }, (_, i) => (
        <Gem key={i} x={i % 2 ? 900 - i * 26 : 60 + i * 26} i={i} />
      ))}
      {Array.from({ length: n("goldenBookmark") }, (_, i) => (
        <Bookmark key={i} x={i % 2 ? 800 - i * 34 : 190 + i * 34} i={i} />
      ))}
    </svg>
  );
}
