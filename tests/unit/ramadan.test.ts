import { describe, expect, it } from "vitest";
import { makeEvent, isValidEvent } from "@/lib/garden/engine";
import { calendarDays, dailyTreat, MILESTONES, noorSummary } from "@/lib/garden/noor";
import { addDays } from "@/lib/garden/days";
import { hijriParts, ramadanState } from "@/lib/ramadan/detect";
import { sanitizePrefs } from "@/lib/prefs/types";

describe("Ramadan detection", () => {
  it("reads the Hijri month from the Umm al-Qura calendar, not a fixed date", () => {
    // 1 Ramadan 1448 AH falls on 8 February 2027 (Umm al-Qura).
    expect(hijriParts(new Date("2027-02-08T12:00:00Z"), "Africa/Addis_Ababa")).toEqual({ year: 1448, month: 9, day: 1 });
    expect(ramadanState(new Date("2027-02-20T12:00:00Z"), "auto", "Africa/Addis_Ababa").active).toBe(true);
    expect(ramadanState(new Date("2026-12-13T12:00:00Z"), "auto", "Africa/Addis_Ababa").active).toBe(false);
  });
  it("uses the time zone and the moon-sighting offset", () => {
    // 22:30 UTC on 7 Feb 2027 is already 8 Feb in Addis Ababa (UTC+3) but not in Los Angeles.
    const at = new Date("2027-02-07T22:30:00Z");
    expect(hijriParts(at, "Africa/Addis_Ababa")?.month).toBe(9);
    expect(hijriParts(at, "America/Los_Angeles")?.month).toBe(8);
    expect(ramadanState(new Date("2027-02-08T12:00:00Z"), "auto", "UTC", -1).calendar).toBe(false);
  });
  it("lets the person preview or switch it off", () => {
    const off = new Date("2026-12-13T12:00:00Z");
    expect(ramadanState(off, "on").active).toBe(true);
    expect(ramadanState(off, "on").source).toBe("manual");
    expect(ramadanState(new Date("2027-02-20T12:00:00Z"), "off").active).toBe(false);
  });
  it("validates the stored setting", () => {
    expect(sanitizePrefs({ ramadan: "maybe", hijriOffset: 9 })).toMatchObject({ ramadan: "auto", hijriOffset: 2 });
    expect(sanitizePrefs({ ramadan: "on", hijriOffset: -1 })).toMatchObject({ ramadan: "on", hijriOffset: -1 });
  });
});

describe("Noor Streak", () => {
  const day0 = "2026-12-01";
  const days = (n: number) => Array.from({ length: n }, (_, i) => addDays(day0, i));
  it("counts quizzes and reviewed hadith as learning, once each", () => {
    const q = makeEvent("quiz", "daily-2026-12-13", "2026-12-13", 1);
    expect(isValidEvent(q)).toBe(true);
    expect(isValidEvent(makeEvent("quiz", "daily; drop", "2026-12-13", 1))).toBe(false);
    const h = makeEvent("hadith", "10000000-0000-0000-0000-000000000001", "2026-12-13", 1);
    expect(h.id).toBe("hadith:10000000-0000-0000-0000-000000000001:2026-12-13");
    expect(isValidEvent(makeEvent("hadith", "bukhari-1", "2026-12-13", 1))).toBe(false);
  });
  it("gives one treat per learning day and milestone treats once", () => {
    const events = days(7).flatMap((d) => [makeEvent("quran", "1:1", d, 1), makeEvent("quran", "1:2", d, 2)]);
    const s = noorSummary(events, addDays(day0, 6));
    expect(s.current).toBe(7);
    expect(s.milestones.filter((m) => m.unlocked).map((m) => m.n)).toEqual([1, 3, 7]);
    expect(s.total).toBe(7 + 3);
    expect(s.next).toEqual({ n: 14, treat: "ramadanTreat", progress: 7 });
    // Duplicates of the same verse on the same day change nothing.
    expect(noorSummary([...events, ...events], addDays(day0, 6)).total).toBe(s.total);
  });
  it("never counts an empty day and never shames a missed one", () => {
    const s = noorSummary([], day0);
    expect(s.total).toBe(0);
    expect(s.current).toBe(0);
    const gap = noorSummary([makeEvent("lesson", "letters-1", day0, 1), makeEvent("lesson", "letters-2", addDays(day0, 3), 1)], addDays(day0, 3));
    expect(gap.current).toBe(1);
    expect(gap.best).toBe(1);
  });
  it("builds calendar days", () => {
    const cal = calendarDays([makeEvent("lesson", "letters-1", day0, 1)], day0, 7, addDays(day0, 2));
    expect(cal.map((d) => [d.active, d.future])).toEqual([[true, false], [false, false], [false, false], [false, true], [false, true], [false, true], [false, true]]);
    expect(MILESTONES.map((m) => m.n)).toEqual([1, 3, 7, 14, 30]);
    expect(["goldenDate", "noorStar"]).toContain(dailyTreat(day0));
  });
});
