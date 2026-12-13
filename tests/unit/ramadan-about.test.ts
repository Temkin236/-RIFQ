import { describe, expect, it } from "vitest";
import { ramadanAboutAm, ramadanAboutAr, ramadanAboutEn } from "@/lib/i18n/ext/ramadan-about";
import { isValidRef } from "@/lib/quran/meta";

const refs = (d: typeof ramadanAboutEn) => Object.values(d.sections).flatMap((s) => s.verses);

describe("About Ramadan content", () => {
  it("shows the same verses in every language", () => {
    expect(refs(ramadanAboutAm)).toEqual(refs(ramadanAboutEn));
    expect(refs(ramadanAboutAr)).toEqual(refs(ramadanAboutEn));
  });
  it("only references real verses", () => {
    for (const r of refs(ramadanAboutEn)) {
      const [s, n] = r.split(":").map(Number);
      expect(isValidRef(s, n), r).toBe(true);
    }
  });
  it("never contains typed Arabic Quran text in the explanations", () => {
    // Quran text comes from the verified dataset only; explanations may name verses by reference.
    const text = JSON.stringify(ramadanAboutAr.sections);
    expect(text).not.toMatch(/[ً-ْ]{3,}/); // no fully vowelled Quranic passages
    expect(text).not.toContain("لَيْلَةِ ٱلْقَدْرِ");
  });
  it("marks the page for scholarly review in every language", () => {
    expect(ramadanAboutEn.reviewNote).toMatch(/scholar/);
    expect(ramadanAboutAm.reviewNote).toMatch(/ዓሊም/);
    expect(ramadanAboutAr.reviewNote).toMatch(/عالم/);
  });
});
