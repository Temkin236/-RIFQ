import { describe, expect, it } from "vitest";
import { addDays, dayOf, diffDays, weekStart } from "@/lib/garden/days";
import {
  achievementProgress,
  addEvents,
  goalCompletions,
  goalProgress,
  inventory,
  isValidEvent,
  makeEvent,
  newlyUnlocked,
  streaks,
  type ActivityEvent,
  type Goal,
} from "@/lib/garden/engine";
import { sanitizeGarden } from "@/lib/garden/store";

const T = 1_765_000_000_000;
const ev = (day: string, kind: ActivityEvent["kind"] = "quran", ref = "1:1") => makeEvent(kind, ref, day, T);
const onDays = (...days: string[]) => days.map((d, i) => ev(d, "quran", `1:${(i % 7) + 1}`));

describe("days", () => {
  it("uses the local calendar day of the given time zone", () => {
    const t = Date.UTC(2026, 11, 12, 22, 30); // 22:30 UTC
    expect(dayOf(t, "UTC")).toBe("2026-12-12");
    expect(dayOf(t, "Africa/Addis_Ababa")).toBe("2026-12-13"); // UTC+3
    expect(dayOf(t, "America/Los_Angeles")).toBe("2026-12-12");
  });
  it("adds days across month, year and DST boundaries", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-08", 1)).toBe("2026-03-09"); // US DST start
    expect(addDays("2024-02-28", 1)).toBe("2024-02-29");
    expect(diffDays("2026-03-30", "2026-03-28")).toBe(2);
    expect(weekStart("2026-12-13")).toBe("2026-12-07"); // Sunday -> Monday before
  });
});

describe("events", () => {
  it("never counts the same verse twice on one day", () => {
    const a = ev("2026-12-12", "quran", "2:255");
    const list = addEvents([], [a, { ...a, t: T + 5 }]);
    expect(list).toHaveLength(1);
    expect(addEvents(list, [a])).toBe(list);
    expect(addEvents(list, [ev("2026-12-13", "quran", "2:255")])).toHaveLength(2);
  });
  it("counts a lesson once ever", () => {
    expect(makeEvent("lesson", "letters-1", "2026-12-12", T).id).toBe(makeEvent("lesson", "letters-1", "2026-12-20", T).id);
  });
  it("rejects malformed or tampered events", () => {
    expect(isValidEvent(ev("2026-12-12"))).toBe(true);
    expect(isValidEvent({ ...ev("2026-12-12"), id: "quran:9:9:2026-12-12" })).toBe(false);
    expect(isValidEvent({ ...ev("2026-12-12"), kind: "points" })).toBe(false);
    expect(isValidEvent({ ...ev("2026-12-12"), day: "12/12/2026" })).toBe(false);
  });
});

describe("streaks", () => {
  it("keeps the streak while today is not done yet", () => {
    const s = streaks(onDays("2026-12-09", "2026-12-10", "2026-12-11"), "2026-12-12");
    expect(s.current).toBe(3);
    expect(s.todayActive).toBe(false);
  });
  it("counts today once done and finds the longest run", () => {
    const s = streaks(onDays("2026-11-01", "2026-11-02", "2026-11-03", "2026-11-04", "2026-12-11", "2026-12-12"), "2026-12-12");
    expect(s.current).toBe(2);
    expect(s.longest).toBe(4);
  });
  it("a missed day ends the current streak without touching history", () => {
    const s = streaks(onDays("2026-12-08", "2026-12-09", "2026-12-10"), "2026-12-12");
    expect(s.current).toBe(0);
    expect(s.longest).toBe(3);
    expect(s.totalDays).toBe(3);
  });
  it("paused days neither break nor add to a streak", () => {
    const pauses = [{ from: "2026-12-10", to: "2026-12-11" }];
    const s = streaks(onDays("2026-12-08", "2026-12-09", "2026-12-12"), "2026-12-12", pauses);
    expect(s.current).toBe(3);
    expect(s.longest).toBe(3);
  });
  it("welcomes people back after a break", () => {
    expect(streaks(onDays("2026-12-01", "2026-12-12"), "2026-12-12").welcomeBack).toBe(true);
    expect(streaks(onDays("2026-12-11", "2026-12-12"), "2026-12-12").welcomeBack).toBe(false);
  });
  it("counts the last 7 and 30 days", () => {
    const s = streaks(onDays("2026-11-10", "2026-12-01", "2026-12-07", "2026-12-12"), "2026-12-12");
    expect(s.last7).toBe(2);
    expect(s.last30).toBe(3);
  });
  it("is zero with no activity", () => {
    expect(streaks([], "2026-12-12")).toMatchObject({ current: 0, longest: 0, totalDays: 0 });
  });
});

describe("goals", () => {
  const goal: Goal = { id: "goal-abcdef", kind: "quran", target: 3, period: "week", paused: false, created: T };
  it("counts only the goal's activity in the current period", () => {
    const events = [ev("2026-12-07", "quran", "1:1"), ev("2026-12-08", "quran", "1:2"), ev("2026-12-08", "lesson", "letters-1"), ev("2026-12-06", "quran", "1:3")];
    expect(goalProgress(goal, events, "2026-12-12")).toMatchObject({ count: 2, done: false });
    expect(goalProgress({ ...goal, kind: "activeDays", target: 2 }, events, "2026-12-12")).toMatchObject({ count: 2, done: true });
  });
  it("lists every period in which the goal was met", () => {
    const events = ["1:1", "1:2", "1:3"].map((r) => ev("2026-12-01", "quran", r)).concat(["1:1", "1:2"].map((r) => ev("2026-12-08", "quran", r)));
    expect(goalCompletions(goal, events, "2026-12-12")).toEqual(["w2026-11-30"]);
  });
});

describe("achievements", () => {
  const ctx = (events: ActivityEvent[], goalsMet = 0) => ({
    events,
    streak: streaks(events, "2026-12-12"),
    goalsMet,
    surahVerses: { 1: 7, 112: 4 },
  });
  it("unlocks the first step on the first active day, once", () => {
    const c = ctx(onDays("2026-12-12"));
    const fresh = newlyUnlocked(c, []);
    expect(fresh.map((d) => d.id)).toEqual(["first-step"]);
    expect(newlyUnlocked(c, [{ id: "first-step", t: T, day: "2026-12-12" }])).toEqual([]);
  });
  it("awards the golden bookmark only when every verse of a surah was read", () => {
    const three = ["112:1", "112:2", "112:3"].map((r) => ev("2026-12-12", "quran", r));
    expect(newlyUnlocked(ctx(three), []).map((d) => d.id)).not.toContain("surah-complete");
    const all = [...three, ev("2026-12-12", "listen", "112:4")];
    expect(newlyUnlocked(ctx(all), []).map((d) => d.id)).toContain("surah-complete");
  });
  it("shows progress toward each achievement and fills the inventory", () => {
    const p = achievementProgress(ctx([ev("2026-12-12", "lesson", "letters-1")]));
    expect(p.find((x) => x.def.id === "lessons-3")).toMatchObject({ value: 1, earned: false });
    const inv = inventory([{ id: "lessons-3", t: T, day: "2026-12-12" }, { id: "first-step", t: T, day: "2026-12-12" }]);
    expect(inv.knowledgeGem).toBe(1);
    expect(inv.noorStar).toBe(1);
  });
  it("does not reward a streak for activity that did not happen", () => {
    expect(newlyUnlocked(ctx(onDays("2026-12-10", "2026-12-12")), []).map((d) => d.id)).not.toContain("streak-7");
  });
});

describe("storage", () => {
  it("drops corrupted entries instead of crashing", () => {
    const s = sanitizeGarden({ events: [ev("2026-12-12"), { kind: "quran" }, null], goals: [{ id: "x" }], settings: { celebrate: "yes" } });
    expect(s.events).toHaveLength(1);
    expect(s.goals).toHaveLength(0);
    expect(s.settings.celebrate).toBe(true);
    expect(sanitizeGarden("nonsense").events).toEqual([]);
  });
});

describe("account merge", async () => {
  const { mergeRemoteGarden } = await import("@/lib/sync/garden-sync");
  const { EMPTY_GARDEN } = await import("@/lib/garden/store");
  it("unions events and achievements without duplicates or celebrations", () => {
    const local = { ...EMPTY_GARDEN, events: [ev("2026-12-12", "quran", "1:1")] };
    const merged = mergeRemoteGarden(local, {
      events: [
        { event_key: "quran:1:1:2026-12-12", kind: "quran", ref: "1:1", local_day: "2026-12-12", created_at: "2026-12-12T08:00:00Z" },
        { event_key: "lesson:letters-1", kind: "lesson", ref: "letters-1", local_day: "2026-12-10", created_at: "2026-12-10T08:00:00Z" },
        { event_key: "tampered", kind: "quran", ref: "1:2", local_day: "2026-12-10", created_at: "2026-12-10T08:00:00Z" },
      ],
      achievements: [{ achievement_id: "first-step", unlocked_at: "2026-12-10T08:00:00Z", unlocked_day: "2026-12-10" }],
      goals: [],
      pauses: [{ from_day: "2026-12-01", to_day: "2026-12-02" }],
    });
    expect(merged.events.map((e) => e.id).sort()).toEqual(["lesson:letters-1", "quran:1:1:2026-12-12"]);
    expect(merged.synced).toContain("lesson:letters-1");
    expect(merged.unlocked.map((u) => u.id)).toEqual(["first-step"]);
    expect(merged.pendingCelebrations).toEqual([]);
    expect(merged.pauses).toEqual([{ from: "2026-12-01", to: "2026-12-02" }]);
  });
});
