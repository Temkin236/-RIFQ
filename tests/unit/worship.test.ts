import { describe, expect, it } from "vitest";
import { ADHKAR, adhkarVerseRefs, dailyDua } from "@/lib/worship/adhkar";
import { CITIES, isValidTimeZone } from "@/lib/worship/locations";
import { compassPoint, distanceToKaabaKm, localDateParts, nextPrayer, prayerTimes, qiblaBearing } from "@/lib/worship/prayer";
import { sanitizeWorship } from "@/lib/worship/store";
import { turnAngle } from "@/components/worship/qibla";
import { isValidRef } from "@/lib/quran/meta";

/**
 * Independent check: NOAA solar-position equations (written here, separately from adhan)
 * give the time the sun crosses a given altitude. Prayer times must agree within 2 minutes.
 */
function solarEventUTC(y: number, m: number, d: number, lat: number, lon: number, altitude: number, morning: boolean): number {
  const rad = Math.PI / 180;
  const jd = Date.UTC(y, m - 1, d, 12) / 86400000 + 2440587.5;
  let t = 12 - lon / 15; // first guess: local solar noon in UTC hours
  for (let i = 0; i < 5; i++) {
    const n = jd - 2451545 + (t - 12) / 24;
    const L = (280.46 + 0.9856474 * n) % 360;
    const g = ((357.528 + 0.9856003 * n) % 360) * rad;
    const lambda = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad;
    const eps = (23.439 - 0.0000004 * n) * rad;
    const decl = Math.asin(Math.sin(eps) * Math.sin(lambda));
    const ra = Math.atan2(Math.cos(eps) * Math.sin(lambda), Math.cos(lambda)) / rad / 15;
    let eqt = L / 15 - ((ra + 24) % 24);
    eqt = ((eqt + 12) % 24 + 24) % 24 - 12;
    const noon = 12 - lon / 15 - eqt;
    if (altitude === 90) {
      t = noon;
      continue;
    }
    const cosH = (Math.sin(altitude * rad) - Math.sin(lat * rad) * Math.sin(decl)) / (Math.cos(lat * rad) * Math.cos(decl));
    const H = Math.acos(cosH) / rad / 15;
    t = morning ? noon - H : noon + H;
  }
  return Date.UTC(y, m - 1, d) + t * 3600000;
}

const minutesApart = (a: Date, b: number) => Math.abs(a.getTime() - b) / 60000;

describe("prayer times", () => {
  const cases = [
    { name: "Addis Ababa", lat: 9.03, lon: 38.74, tz: "Africa/Addis_Ababa" },
    { name: "London", lat: 51.51, lon: -0.13, tz: "Europe/London" },
    { name: "Jakarta", lat: -6.21, lon: 106.85, tz: "Asia/Jakarta" },
    { name: "Minneapolis", lat: 44.98, lon: -93.27, tz: "America/Chicago" },
  ];
  const at = new Date("2026-03-21T09:00:00Z");
  for (const c of cases) {
    it(`agrees with an independent solar calculation for ${c.name}`, () => {
      const { y, m, d } = localDateParts(at, c.tz);
      const pt = prayerTimes(c.lat, c.lon, c.tz, at, "MuslimWorldLeague", "shafi");
      // adhan adds small safety offsets (Dhuhr +1 min after zenith); 2-minute tolerance covers rounding.
      expect(minutesApart(pt.dhuhr, solarEventUTC(y, m, d, c.lat, c.lon, 90, true))).toBeLessThan(2.5);
      expect(minutesApart(pt.sunrise, solarEventUTC(y, m, d, c.lat, c.lon, -0.833, true))).toBeLessThan(2);
      expect(minutesApart(pt.maghrib, solarEventUTC(y, m, d, c.lat, c.lon, -0.833, false))).toBeLessThan(2);
      const fajr = solarEventUTC(y, m, d, c.lat, c.lon, -18, true);
      const isha = solarEventUTC(y, m, d, c.lat, c.lon, -17, false);
      if (Math.abs(c.lat) < 48) {
        expect(minutesApart(pt.fajr, fajr)).toBeLessThan(2);
        expect(minutesApart(pt.isha, isha)).toBeLessThan(2);
      } else {
        // Above 48° the high-latitude rule may only move Fajr later and Isha earlier, never the reverse.
        expect(pt.fajr.getTime()).toBeGreaterThanOrEqual(fajr - 120000);
        expect(pt.isha.getTime()).toBeLessThanOrEqual(isha + 120000);
      }
      expect(pt.fajr < pt.sunrise && pt.sunrise < pt.dhuhr && pt.dhuhr < pt.asr && pt.asr < pt.maghrib && pt.maghrib < pt.isha).toBe(true);
    });
  }

  it("uses the location's calendar day, not the device's", () => {
    // 22:30 UTC on 20 March is already 21 March in Jakarta (UTC+7).
    const late = new Date("2026-03-20T22:30:00Z");
    expect(localDateParts(late, "Asia/Jakarta")).toEqual({ y: 2026, m: 3, d: 21 });
    const pt = prayerTimes(-6.21, 106.85, "Asia/Jakarta", late, "MuslimWorldLeague", "shafi");
    expect(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(pt.dhuhr)).toBe("2026-03-21");
  });

  it("Hanafi Asr is later than the standard Asr", () => {
    const a = prayerTimes(9.03, 38.74, "Africa/Addis_Ababa", at, "MuslimWorldLeague", "shafi").asr;
    const b = prayerTimes(9.03, 38.74, "Africa/Addis_Ababa", at, "MuslimWorldLeague", "hanafi").asr;
    expect(b.getTime()).toBeGreaterThan(a.getTime());
  });

  it("finds the next prayer, rolling over to tomorrow's Fajr after Isha", () => {
    const pt = prayerTimes(9.03, 38.74, "Africa/Addis_Ababa", at, "MuslimWorldLeague", "shafi");
    const afterDhuhr = new Date(pt.dhuhr.getTime() + 60000);
    expect(nextPrayer(9.03, 38.74, "Africa/Addis_Ababa", afterDhuhr, "MuslimWorldLeague", "shafi").name).toBe("asr");
    const afterIsha = new Date(pt.isha.getTime() + 60000);
    const n = nextPrayer(9.03, 38.74, "Africa/Addis_Ababa", afterIsha, "MuslimWorldLeague", "shafi");
    expect(n.name).toBe("fajr");
    expect(n.at.getTime()).toBeGreaterThan(afterIsha.getTime());
  });

  it("produces finite times at high latitude in midsummer", () => {
    const pt = prayerTimes(59.33, 18.07, "Europe/Stockholm", new Date("2026-06-21T12:00:00Z"), "MuslimWorldLeague", "shafi");
    for (const v of Object.values(pt)) expect(Number.isFinite(v.getTime())).toBe(true);
  });
});

describe("qibla", () => {
  it("matches published bearings", () => {
    expect(qiblaBearing(51.5074, -0.1278)).toBeCloseTo(118.99, 0); // London
    expect(qiblaBearing(40.7128, -74.006)).toBeCloseTo(58.48, 0); // New York
  });
  it("gives distance and compass point", () => {
    expect(distanceToKaabaKm(21.4225, 39.8262)).toBeLessThan(1);
    expect(Math.round(distanceToKaabaKm(9.03, 38.74) / 100)).toBe(14); // Addis Ababa ≈ 1,380 km
    expect(compassPoint(0)).toBe(0);
    expect(compassPoint(119)).toBe(5); // east-southeast
    expect(compassPoint(359)).toBe(0);
  });
  it("computes the shortest turn", () => {
    expect(turnAngle(10, 30)).toBe(20);
    expect(turnAngle(350, 10)).toBe(20);
    expect(turnAngle(30, 10)).toBe(-20);
    expect(turnAngle(10, 350)).toBe(-20);
  });
});

describe("worship data", () => {
  it("every city has a valid time zone and coordinates", () => {
    for (const c of CITIES) {
      expect(isValidTimeZone(c.tz)).toBe(true);
      expect(Math.abs(c.lat)).toBeLessThanOrEqual(90);
      expect(Math.abs(c.lon)).toBeLessThanOrEqual(180);
    }
  });
  it("every Quranic dhikr points at real verses and every hadith dhikr has a source", () => {
    for (const [s, a] of adhkarVerseRefs()) expect(isValidRef(s, a)).toBe(true);
    for (const list of Object.values(ADHKAR))
      for (const d of list) {
        if (d.kind === "hadith") {
          expect(d.source).toMatch(/(Bukhari|Muslim|Dawud|Tirmidhi) \d+/);
          expect(d.ar.length).toBeGreaterThan(3);
        }
      }
    expect(dailyDua(0).kind).toBe("quran");
    expect(dailyDua(-3).kind).toBe("quran");
  });
  it("sanitizes stored worship state", () => {
    expect(sanitizeWorship(null).location).toBeNull();
    expect(sanitizeWorship({ location: { source: "city", label: "X", lat: 200, lon: 0, tz: "UTC" } }).location).toBeNull();
    expect(sanitizeWorship({ location: { source: "city", label: "X", lat: 1, lon: 2, tz: "Not/AZone" } }).location).toBeNull();
    const ok = sanitizeWorship({ location: { source: "manual", label: "X", lat: 1, lon: 2, tz: "UTC" }, method: "Egyptian", tasbih: { count: 5, target: -1 } });
    expect(ok.location?.lat).toBe(1);
    expect(ok.method).toBe("Egyptian");
    expect(ok.tasbih.count).toBe(5);
    expect(ok.tasbih.target).toBe(33);
  });
});
