import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PAGES_CACHE } from "@/lib/offline/online";

describe("service worker", () => {
  it("uses the same page cache name as the app", () => {
    const sw = readFileSync("public/sw.js", "utf8");
    const version = sw.match(/const VERSION = "(v\d+)"/)?.[1];
    expect(`rifq-pages-${version}`).toBe(PAGES_CACHE);
  });
});
