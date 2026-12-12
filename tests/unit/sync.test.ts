import { describe, expect, it } from "vitest";
import { DAILY_REFS, localDayNumber } from "@/lib/quran/daily";
import { isValidRef } from "@/lib/quran/meta";
import { mergeReading, removedBookmarks, toRemote } from "@/lib/sync/merge";

describe("account sync merge", () => {
  const local = {
    bookmarks: [{ s: 2, a: 255, t: 1000 }],
    progress: { "2": { a: 100, t: 5000 }, "18": { a: 10, t: 1000 } },
    last: { s: 2, a: 100, t: 5000 },
  };
  it("unions bookmarks and keeps the newest position per surah", () => {
    const merged = mergeReading(
      local,
      [{ surah: 1, ayah: 1, created_at: new Date(2000).toISOString() }, { surah: 2, ayah: 255, created_at: new Date(9000).toISOString() }],
      [
        { surah: 2, last_ayah: 50, updated_at: new Date(4000).toISOString() },
        { surah: 18, last_ayah: 60, updated_at: new Date(8000).toISOString() },
      ],
    );
    expect(merged.bookmarks.map((b) => `${b.s}:${b.a}`).sort()).toEqual(["1:1", "2:255"]);
    expect(merged.progress["2"].a).toBe(100);
    expect(merged.progress["18"].a).toBe(60);
    expect(merged.last).toEqual({ s: 18, a: 60, t: 8000 });
  });
  it("finds bookmarks removed on this device", () => {
    expect(removedBookmarks(local, [{ surah: 2, ayah: 255 }, { surah: 3, ayah: 1 }])).toEqual([{ surah: 3, ayah: 1 }]);
  });
  it("produces rows scoped to the user", () => {
    const rows = toRemote(local, "u1");
    expect(rows.bookmarks[0]).toMatchObject({ user_id: "u1", surah: 2, ayah: 255 });
    expect(rows.progress).toHaveLength(2);
  });
});

describe("verse of the day", () => {
  it("uses only real references", () => {
    for (const [s, a] of DAILY_REFS) expect(isValidRef(s, a), `${s}:${a}`).toBe(true);
  });
  it("changes once per local day", () => {
    const a = localDayNumber(new Date(2026, 0, 1, 0, 5));
    const b = localDayNumber(new Date(2026, 0, 1, 23, 55));
    const c = localDayNumber(new Date(2026, 0, 2, 0, 5));
    expect(a).toBe(b);
    expect(c).toBe(a + 1);
  });
});
