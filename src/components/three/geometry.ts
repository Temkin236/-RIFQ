import { C } from "./palette";
import { CanvasTexture, RepeatWrapping, Shape, SRGBColorSpace } from "three";

export { C };

/** An n-pointed star outline (8 gives the Rub el Hizb-style star from two overlapping squares). */
export function starShape(points = 8, outer = 1, inner = 0.76): Shape {
  const s = new Shape();
  for (let i = 0; i <= points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  return s;
}

/** Pointed (two-centred) arch opening: half-width w, springing at height h. */
function archPath(s: Shape, w: number, h: number) {
  s.moveTo(-w, 0);
  s.lineTo(-w, h);
  s.quadraticCurveTo(-w, h + w * 0.95, 0, h + w * 1.45);
  s.quadraticCurveTo(w, h + w * 0.95, w, h);
  s.lineTo(w, 0);
  s.lineTo(-w, 0);
}

/** A wall panel with a pointed-arch doorway cut through it. */
export function archWallShape(width: number, height: number, w: number, h: number): Shape {
  const s = new Shape();
  s.moveTo(-width / 2, 0);
  s.lineTo(width / 2, 0);
  s.lineTo(width / 2, height);
  s.lineTo(-width / 2, height);
  s.lineTo(-width / 2, 0);
  const hole = new Shape();
  archPath(hole, w, h);
  s.holes.push(hole);
  return s;
}

/** A thin band that follows the arch outline (the gold trim). */
export function archTrimShape(w: number, h: number, band: number): Shape {
  const s = new Shape();
  archPath(s, w + band, h);
  const hole = new Shape();
  archPath(hole, w, h);
  s.holes.push(hole);
  return s;
}

function draw(size: number, paint: (g: CanvasRenderingContext2D, n: number) => void, repeat = 1): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  paint(g, size);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 4;
  return t;
}

function starPath(g: CanvasRenderingContext2D, cx: number, cy: number, r: number, inner = 0.72, points = 8) {
  g.beginPath();
  for (let i = 0; i <= points * 2; i++) {
    const rr = i % 2 === 0 ? r : r * inner;
    const a = (i / (points * 2)) * Math.PI * 2;
    const x = cx + Math.cos(a) * rr;
    const y = cy + Math.sin(a) * rr;
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.closePath();
}

/**
 * Procedural floor tile: an eight-pointed star and cross (khatam) lattice in gold line work,
 * drawn at runtime (no image download, nothing copyrighted).
 */
export function latticeTexture(size: number, repeat: number, base: string = C.midnight, line: string = C.mutedGold): CanvasTexture {
  return draw(
    size,
    (g, n) => {
      g.fillStyle = base;
      g.fillRect(0, 0, n, n);
      g.strokeStyle = line;
      g.lineWidth = n / 170;
      const q = n / 2;
      for (const [cx, cy] of [[0, 0], [n, 0], [0, n], [n, n], [q, q]] as const) {
        starPath(g, cx, cy, q * 0.62, 0.7);
        g.stroke();
        starPath(g, cx, cy, q * 0.4, 0.7);
        g.globalAlpha = 0.5;
        g.stroke();
        g.globalAlpha = 1;
      }
      // Connecting cross arms between stars.
      g.globalAlpha = 0.6;
      g.beginPath();
      g.moveTo(q, 0);
      g.lineTo(q, n);
      g.moveTo(0, q);
      g.lineTo(n, q);
      g.stroke();
      g.globalAlpha = 1;
    },
    repeat,
  );
}

/** A sixteen-fold rosette for the far wall. */
export function rosetteTexture(size: number): CanvasTexture {
  return draw(size, (g, n) => {
    const c = n / 2;
    g.clearRect(0, 0, n, n);
    const grad = g.createRadialGradient(c, c, 0, c, c, c);
    grad.addColorStop(0, "rgba(248,231,189,0.55)");
    grad.addColorStop(0.45, "rgba(214,180,106,0.18)");
    grad.addColorStop(1, "rgba(7,29,25,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, n, n);
    g.strokeStyle = "rgba(214,180,106,0.75)";
    g.lineWidth = n / 400;
    for (let i = 0; i < 8; i++) {
      g.save();
      g.translate(c, c);
      g.rotate((i * Math.PI) / 8);
      g.strokeRect(-c * 0.5, -c * 0.5, c, c);
      g.restore();
    }
    for (const r of [0.72, 0.8, 0.94]) {
      g.beginPath();
      g.arc(c, c, c * r, 0, Math.PI * 2);
      g.stroke();
    }
    starPath(g, c, c, c * 0.3, 0.72, 16);
    g.stroke();
  });
}

/** Soft round sprite for light motes and halos. */
export function glowTexture(size = 64): CanvasTexture {
  return draw(size, (g, n) => {
    const c = n / 2;
    const grad = g.createRadialGradient(c, c, 0, c, c, c);
    grad.addColorStop(0, "rgba(255,244,214,1)");
    grad.addColorStop(0.35, "rgba(240,212,150,0.55)");
    grad.addColorStop(1, "rgba(214,180,106,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, n, n);
  });
}

/** Compass dial face: degree ticks and cardinal letters (decorative; the bearing is in text). */
export function dialTexture(size: number, fg: string, accent: string, north: string): CanvasTexture {
  return draw(size, (g, n) => {
    const c = n / 2;
    g.clearRect(0, 0, n, n);
    g.translate(c, c);
    for (let i = 0; i < 72; i++) {
      const major = i % 18 === 0;
      const mid = i % 6 === 0;
      g.save();
      g.rotate((i * 5 * Math.PI) / 180);
      g.strokeStyle = major ? accent : fg;
      g.globalAlpha = major ? 1 : mid ? 0.8 : 0.45;
      g.lineWidth = major ? n / 120 : n / 320;
      g.beginPath();
      g.moveTo(0, -c * 0.95);
      g.lineTo(0, -c * (major ? 0.8 : mid ? 0.85 : 0.89));
      g.stroke();
      g.restore();
    }
    g.globalAlpha = 1;
    g.font = `700 ${n / 11}px system-ui, sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    (["N", "E", "S", "W"] as const).forEach((l, i) => {
      g.save();
      g.rotate((i * Math.PI) / 2);
      g.fillStyle = l === "N" ? north : fg;
      g.fillText(l, 0, -c * 0.66);
      g.restore();
    });
  });
}
