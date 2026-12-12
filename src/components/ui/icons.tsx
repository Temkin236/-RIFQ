/**
 * A single, consistent icon set (24px grid, 1.75 stroke, round caps). Icons are decorative
 * (aria-hidden); every control that uses one carries its own text label.
 */
import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { size?: number };
const S = ({ size = 22, children, ...p }: P & { children: React.ReactNode }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.75}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
    {...p}
  >
    {children}
  </svg>
);

export const IconPlay = (p: P) => <S {...p}><path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="none" /></S>;
export const IconPause = (p: P) => <S {...p}><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none" /><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none" /></S>;
export const IconPrev = (p: P) => <S {...p}><path d="M15 6l-6 6 6 6" /></S>;
export const IconNext = (p: P) => <S {...p}><path d="M9 6l6 6-6 6" /></S>;
export const IconRepeat = (p: P) => <S {...p}><path d="M17 2l3 3-3 3" /><path d="M4 11V9a4 4 0 014-4h12" /><path d="M7 22l-3-3 3-3" /><path d="M20 13v2a4 4 0 01-4 4H4" /></S>;
export const IconBookmark = (p: P & { filled?: boolean }) => { const { filled, ...rest } = p; return <S {...rest}><path d="M6 3h12v18l-6-4-6 4z" fill={filled ? "currentColor" : "none"} /></S>; };
export const IconSpark = (p: P) => <S {...p}><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" /><path d="M19 17l.7 1.8 1.8.7-1.8.7L19 22l-.7-1.8-1.8-.7 1.8-.7z" /></S>;
export const IconCopy = (p: P) => <S {...p}><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V6a2 2 0 012-2h9" /></S>;
export const IconMic = (p: P) => <S {...p}><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0014 0M12 18v3" /></S>;
export const IconSpeaker = (p: P) => <S {...p}><path d="M4 9h4l5-4v14l-5-4H4z" /><path d="M17 9a4 4 0 010 6M19.5 6.5a8 8 0 010 11" /></S>;
export const IconStop = (p: P) => <S {...p}><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none" /></S>;
export const IconSend = (p: P) => <S {...p}><path d="M4 12l16-8-6 16-2.5-6.5z" /></S>;
export const IconBook = (p: P) => <S {...p}><path d="M12 6c-2-1.5-5-2-8-1.5v14c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-14c-3-.5-6 0-8 1.5z" /><path d="M12 6v14" /></S>;
export const IconAccess = (p: P) => <S {...p}><circle cx="12" cy="4.5" r="1.8" /><path d="M5 8.5l7 1.5 7-1.5M12 10v5l-3 6M12 15l3 6" /></S>;
export const IconSun = (p: P) => <S {...p}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></S>;
export const IconMoon = (p: P) => <S {...p}><path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z" /></S>;
export const IconMenu = (p: P) => <S {...p}><path d="M4 7h16M4 12h16M4 17h16" /></S>;
export const IconClose = (p: P) => <S {...p}><path d="M6 6l12 12M18 6L6 18" /></S>;
export const IconKeyboard = (p: P) => <S {...p}><rect x="2.5" y="6" width="19" height="12" rx="2" /><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10" /></S>;
export const IconEye = (p: P) => <S {...p}><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></S>;
export const IconEar = (p: P) => <S {...p}><path d="M6 9a6 6 0 1112 0c0 3-2 4-3 5.5S14 18 12 20a3 3 0 01-4-1" /><path d="M9 9a3 3 0 016 0c0 1.5-1.5 2-1.5 3" /></S>;
export const IconHand = (p: P) => <S {...p}><path d="M8 13V5.5a1.5 1.5 0 013 0V11M11 10V4.5a1.5 1.5 0 013 0V11M14 10.5V6a1.5 1.5 0 013 0v7a7 7 0 01-7 7h-.5a6 6 0 01-5-2.7L3 14.5a1.5 1.5 0 012.4-1.8L8 15" /></S>;
export const IconBrain = (p: P) => <S {...p}><path d="M9 4a3 3 0 00-3 3 3 3 0 00-2 5 3 3 0 002 5 3 3 0 003 3h1V4zM15 4a3 3 0 013 3 3 3 0 012 5 3 3 0 01-2 5 3 3 0 01-3 3h-1V4z" /></S>;
export const IconGlobe = (p: P) => <S {...p}><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18" /></S>;
export const IconShield = (p: P) => <S {...p}><path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z" /><path d="M9 12l2 2 4-4" /></S>;
export const IconCheck = (p: P) => <S {...p}><path d="M5 12.5l4.5 4.5L19 7.5" /></S>;
export const IconTrash = (p: P) => <S {...p}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></S>;
export const IconPlus = (p: P) => <S {...p}><path d="M12 5v14M5 12h14" /></S>;
export const IconArrow = (p: P) => <S {...p}><path d="M5 12h14M13 6l6 6-6 6" /></S>;
export const IconCompass = (p: P) => <S {...p}><circle cx="12" cy="12" r="9" /><path d="M15.5 8.5l-2 5-5 2 2-5z" /></S>;
export const IconBeads = (p: P) => <S {...p}><circle cx="12" cy="4.5" r="1.6" /><circle cx="17.3" cy="6.7" r="1.6" /><circle cx="19.5" cy="12" r="1.6" /><circle cx="17.3" cy="17.3" r="1.6" /><circle cx="6.7" cy="6.7" r="1.6" /><circle cx="4.5" cy="12" r="1.6" /><circle cx="6.7" cy="17.3" r="1.6" /><path d="M12 17v4.5M10.5 21.5h3" /></S>;
export const IconCrescent = (p: P) => <S {...p}><path d="M15.5 3.5A8.5 8.5 0 1020.5 15 7 7 0 0115.5 3.5z" /><path d="M18 5.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z" /></S>;
export const IconCap = (p: P) => <S {...p}><path d="M2 9l10-5 10 5-10 5z" /><path d="M6 11v5c3.5 2.5 8.5 2.5 12 0v-5M22 9v6" /></S>;
export const IconUsers = (p: P) => <S {...p}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0113 0" /><path d="M16 4.6a3.5 3.5 0 010 6.8M18.5 14.5a6.5 6.5 0 013 5.5" /></S>;
export const IconPin = (p: P) => <S {...p}><path d="M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></S>;
export const IconOffline = (p: P) => <S {...p}><path d="M2 8.5a15 15 0 0120 0M5.5 12a10 10 0 0113 0M9 15.5a5 5 0 016 0" /><circle cx="12" cy="19" r="1" fill="currentColor" /><path d="M3 3l18 18" /></S>;
export const IconDownload = (p: P) => <S {...p}><path d="M12 4v11M7 10l5 5 5-5M4 20h16" /></S>;
export const IconFlag = (p: P) => <S {...p}><path d="M5 21V4M5 4h11l-2 4 2 4H5" /></S>;
export const IconCalendar = (p: P) => <S {...p}><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" /></S>;
export const IconUndo = (p: P) => <S {...p}><path d="M9 14L4 9l5-5" /><path d="M4 9h11a5 5 0 010 10h-3" /></S>;
export const IconHome = (p: P) => <S {...p}><path d="M3.5 11L12 4l8.5 7" /><path d="M5.5 9.5V20h13V9.5" /><path d="M10 20v-5h4v5" /></S>;
