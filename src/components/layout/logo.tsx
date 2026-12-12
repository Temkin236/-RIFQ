/** RIFQ mark: an eight-point star (khatam) framing a gentle open crescent. */
export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <rect width="48" height="48" rx="14" fill="var(--brand)" />
      <g fill="none" stroke="var(--on-brand)" strokeWidth="2" strokeLinejoin="round">
        <rect x="13" y="13" width="22" height="22" rx="2" />
        <rect x="13" y="13" width="22" height="22" rx="2" transform="rotate(45 24 24)" />
      </g>
      <path d="M27.5 18.5a6.5 6.5 0 1 0 0 11 5.2 5.2 0 1 1 0-11z" fill="var(--accent)" />
    </svg>
  );
}
