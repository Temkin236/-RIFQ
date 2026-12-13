import { useId } from "react";
import type { Treat } from "@/lib/garden/noor";

/** Hand-drawn SVG keepsakes and Ramadan ornaments. All decorative: callers give the text. */

const GOLD = "#d6b46a";
const GOLD_DEEP = "#a88b52";

export function TreatIcon({ treat, size = 56, className = "" }: { treat: Treat; size?: number; className?: string }) {
  const common = { width: size, height: size, viewBox: "0 0 64 64", "aria-hidden": true, className: `treat-icon ${className}`, focusable: false } as const;
  switch (treat) {
    case "goldenDate":
      return (
        <svg {...common}>
          <ellipse cx="32" cy="34" rx="13" ry="21" fill="#7a3f17" transform="rotate(-18 32 34)" />
          <ellipse cx="28" cy="27" rx="4" ry="9" fill="#b9733a" opacity=".55" transform="rotate(-18 28 27)" />
          <path d="M39 14c2-4 6-6 9-6" stroke={GOLD} strokeWidth="3" fill="none" strokeLinecap="round" />
          <circle cx="47" cy="47" r="5" fill={GOLD} opacity=".9" />
        </svg>
      );
    case "medjoolDate":
      return (
        <svg {...common}>
          <circle cx="32" cy="32" r="27" fill="none" stroke={GOLD} strokeWidth="2.5" strokeDasharray="4 3" />
          <ellipse cx="32" cy="33" rx="12" ry="19" fill="#5a2a0e" />
          <path d="M26 22c3 4 3 18 0 22M36 21c2 6 2 18 0 24" stroke="#8a4a22" strokeWidth="2" fill="none" />
          <path d="M32 12l2 4h-4z" fill={GOLD} />
        </svg>
      );
    case "crescentCandy":
      return (
        <svg {...common}>
          <path d="M8 32l8-6v12zM56 32l-8-6v12z" fill={GOLD_DEEP} />
          <path d="M40 14a18 18 0 1 0 0 36a11 18 0 0 1 0-36z" fill={GOLD} />
          <circle cx="44" cy="26" r="2" fill="#fff7dc" />
        </svg>
      );
    case "lanternSweet":
      return (
        <svg {...common}>
          <path d="M32 4v6" stroke={GOLD_DEEP} strokeWidth="2.5" strokeLinecap="round" />
          <path d="M24 12h16l-3 6H27z" fill={GOLD_DEEP} />
          <path d="M22 18h20l4 24-14 10-14-10z" fill={GOLD} />
          <path d="M28 22h8l2 18-6 5-6-5z" fill="#fff1c2" className="lantern-flame" />
          <path d="M26 52h12l-2 6h-8z" fill={GOLD_DEEP} />
        </svg>
      );
    case "ramadanTreat":
      return (
        <svg {...common}>
          <path d="M6 24l10 8-10 8zM58 24l-10 8 10 8z" fill="#0b5144" />
          <rect x="16" y="20" width="32" height="24" rx="12" fill={GOLD} />
          <path d="M24 20v24M32 20v24M40 20v24" stroke="#0b5144" strokeWidth="2" opacity=".5" />
        </svg>
      );
    case "noorStar":
      return (
        <svg {...common}>
          <path d="M32 6l6 14 14-6-6 14 14 6-14 6 6 14-14-6-6 14-6-14-14 6 6-14-14-6 14-6-6-14 14 6z" fill={GOLD} />
          <circle cx="32" cy="32" r="7" fill="#fff4cf" />
        </svg>
      );
  }
}

export function Crescent({ size = 64, className = "" }: { size?: number; className?: string }) {
  const glowId = `cres-glow-${useId().replace(/:/g, "")}`;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false" className={className}>
      <defs>
        <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor={GOLD} stopOpacity=".45" />
          <stop offset="1" stopColor={GOLD} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="31" fill={`url(#${glowId})`} />
      <path d="M38 10a22 22 0 1 0 0 44a14 22 0 0 1 0-44z" fill={GOLD} />
      <path d="M50 18l1.4 3 3.1.4-2.3 2.1.6 3.1-2.8-1.6-2.8 1.6.6-3.1-2.3-2.1 3.1-.4z" fill="#fff1c2" />
    </svg>
  );
}

export function Lantern({ size = 72, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size * 0.6} height={size} viewBox="0 0 36 60" aria-hidden="true" focusable="false" className={className}>
      <path d="M18 0v8" stroke={GOLD_DEEP} strokeWidth="1.5" />
      <circle cx="18" cy="9" r="2" fill="none" stroke={GOLD_DEEP} strokeWidth="1.5" />
      <path d="M10 13h16l-2 5H12z" fill={GOLD_DEEP} />
      <path d="M8 18h20l3 22-13 10L5 40z" fill={GOLD} opacity=".95" />
      <path d="M14 22h8l2 16-6 5-6-5z" fill="#fff1c2" className="lantern-flame" />
      <path d="M8 18l10 32M28 18L18 50" stroke={GOLD_DEEP} strokeWidth=".8" opacity=".6" />
      <path d="M13 50h10l-2 6h-6z" fill={GOLD_DEEP} />
    </svg>
  );
}
