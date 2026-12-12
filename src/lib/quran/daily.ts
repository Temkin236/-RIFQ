/** Well-known verses for "Verse of the day". Text always comes from the verified dataset. */
export const DAILY_REFS: [number, number][] = [
  [2, 152], [2, 153], [2, 186], [2, 286], [3, 139], [3, 159], [3, 200], [8, 46], [13, 28], [14, 7],
  [16, 97], [17, 24], [20, 114], [25, 63], [29, 69], [31, 18], [33, 41], [39, 53], [40, 60], [49, 13],
  [55, 13], [57, 4], [64, 16], [65, 3], [67, 2], [93, 5], [94, 5], [94, 6], [103, 3], [112, 1],
];

/** Day number since 1970 in the visitor's local time zone. */
export function localDayNumber(d: Date): number {
  return Math.floor((d.getTime() - d.getTimezoneOffset() * 60_000) / 86_400_000);
}
