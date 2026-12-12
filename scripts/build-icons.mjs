// Renders public/icons/rifq.svg to the PNG sizes the web app manifest needs (uses system Chrome).
import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
const svg = readFileSync("public/icons/rifq.svg", "utf8");
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
const p = await b.newPage();
for (const [size, name, pad] of [[192, "rifq-192.png", 0], [512, "rifq-512.png", 0], [512, "rifq-maskable-512.png", 1]]) {
  await p.setViewportSize({ width: size, height: size });
  const inner = pad ? svg.replace('rx="112"', 'rx="0"') : svg;
  await p.setContent(`<html><body style="margin:0;background:transparent">${inner.replace("<svg ", `<svg width="${size}" height="${size}" `)}</body></html>`);
  await p.screenshot({ path: `public/icons/${name}`, omitBackground: !pad });
}
await b.close();
