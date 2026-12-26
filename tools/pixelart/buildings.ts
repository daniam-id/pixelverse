import { PixelArt, mulberry32 } from './canvas';
import { ART } from './palette';

/**
 * M1-R hand-authored village sprites: buildings and props drawn pixel by pixel
 * with flat posterized lighting bands (3–4 per material), hand-placed clusters
 * and no ordered dither. Light comes from the upper left (golden-hour sun);
 * shadow sides fall to cool violet.
 */

export interface BuildingSprite {
  art: PixelArt;
  anchorX: number;
  anchorY: number;
}

type Pt = [number, number];

// ── primitives ───────────────────────────────────────────────────────────────

export function fillPoly(c: PixelArt, pts: Pt[], color: string): void {
  fillPolyFn(c, pts, () => color);
}

export function fillPolyFn(c: PixelArt, pts: Pt[], fn: (x: number, y: number) => string | null): void {
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [, y] of pts) {
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
    const yc = y + 0.5;
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[(i + 1) % pts.length];
      if ((y0 <= yc && y1 > yc) || (y1 <= yc && y0 > yc)) {
        xs.push(x0 + ((yc - y0) / (y1 - y0)) * (x1 - x0));
      }
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const xa = Math.ceil(xs[k] - 0.5);
      const xb = Math.floor(xs[k + 1] - 0.5);
      for (let x = xa; x <= xb; x++) {
        const col = fn(x, y);
        if (col) c.set(x, y, col);
      }
    }
  }
}

function rampAt(t: number, ramp: readonly string[]): string {
  const i = Math.max(0, Math.min(ramp.length - 1, Math.floor(t * ramp.length)));
  return ramp[i];
}

function hash(x: number, y: number, seed = 1): number {
  const s = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return s - Math.floor(s);
}

// ── material ramps (lit → shade) ─────────────────────────────────────────────

const R = {
  plaster: [ART.plasterHi, ART.cloudCream, ART.parchment, ART.plasterShade, ART.plasterViolet],
  stone: [ART.stoneHi, ART.stoneLight, ART.warmLimestone, ART.stoneMid, ART.stoneShade, ART.stoneViolet],
  stoneCool: [ART.stoneLight, ART.stoneMid, ART.stoneShade, ART.stoneViolet, ART.stoneDeep],
  timber: [ART.timberHi, ART.timberLight, ART.barkLight, ART.barkWarm, ART.timberShade, ART.timberDark],
  teal: [ART.roofTealHi, ART.roofTealLight, ART.roofTealMid, ART.roofTealDeep, ART.roofTealShadow],
  terracotta: [ART.tileHi, ART.tileLight, ART.tileMid, ART.tileWarm, ART.tileDeep, ART.tileShadow],
  gold: [ART.goldHi, ART.goldLight, ART.gold, ART.goldShade, ART.goldDeep],
  iron: [ART.ironHi, ART.metalIron, ART.ironMid, ART.timberShade],
  red: [ART.clothRedHi, ART.clothRedMid, ART.clothRedShade],
  tealCloth: [ART.clothTealHi, ART.clothTeal, ART.clothTealShade],
  leaf: [ART.leafHi, ART.leafSun, ART.leafLight, ART.leafMoss, ART.leafMid, ART.leafDeep],
};

// ── shared drawing helpers ───────────────────────────────────────────────────

/** Scalloped tile roof between a top edge and a bottom edge (trapezoid). */
function tileRoof(
  c: PixelArt,
  o: { topY: number; botY: number; topL: number; topR: number; botL: number; botR: number; ramp: readonly string[]; rim?: string; dark?: string; rowH?: number; tileW?: number },
): void {
  const rowH = o.rowH ?? 5;
  const tileW = o.tileW ?? 9;
  const rows = Math.max(1, Math.round((o.botY - o.topY) / rowH));
  const dark = o.dark ?? o.ramp[o.ramp.length - 1];
  for (let r = 0; r < rows; r++) {
    const y0 = Math.round(o.topY + (r * (o.botY - o.topY)) / rows);
    const y1 = Math.round(o.topY + ((r + 1) * (o.botY - o.topY)) / rows);
    for (let y = y0; y < y1; y++) {
      const ty = (y - o.topY) / Math.max(1, o.botY - o.topY);
      const xl = Math.round(o.topL + (o.botL - o.topL) * ty);
      const xr = Math.round(o.topR + (o.botR - o.topR) * ty);
      const offset = (r % 2) * Math.floor(tileW / 2);
      for (let x = xl; x <= xr; x++) {
        const tx = (((x - xl + offset) % tileW) + tileW) % tileW;
        const t = (x - xl) / Math.max(1, xr - xl);
        let idx = Math.min(o.ramp.length - 1, Math.floor(t * o.ramp.length));
        const isLip = y === y1 - 1;
        if (isLip && (tx === 0 || tx === tileW - 1)) {
          c.set(x, y, dark);
          continue;
        }
        if (y === y0 && tx >= 1 && tx <= 2) idx = Math.max(0, idx - 1);
        if (tx === tileW - 1) idx = Math.min(o.ramp.length - 1, idx + 1);
        if (isLip) idx = Math.min(o.ramp.length - 1, idx + 1);
        c.set(x, y, o.ramp[idx]);
      }
      if (o.rim && y === y0) {
        c.set(xl, y, o.rim);
        c.set(xl + 1, y, o.rim);
      }
    }
  }
}

/** Ashlar / rubble stone wall with courses and staggered joints. */
function stoneWall(
  c: PixelArt,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  ramp: readonly string[],
  opts: { courseH?: number; blockW?: number; seed?: number; moss?: boolean; lit?: number } = {},
): void {
  const courseH = opts.courseH ?? 8;
  const blockW = opts.blockW ?? 16;
  const seed = opts.seed ?? 1;
  for (let y = y0; y < y1; y++) {
    const course = Math.floor((y - y0) / courseH);
    const cy = (y - y0) % courseH;
    for (let x = x0; x < x1; x++) {
      const t = (x - x0) / Math.max(1, x1 - x0);
      let idx = Math.min(ramp.length - 1, Math.floor(t * ramp.length));
      const bx = Math.floor((x - x0 + (course % 2) * (blockW >> 1)) / blockW);
      const lx = (x - x0 + (course % 2) * (blockW >> 1)) % blockW;
      const r = hash(bx, course, seed);
      if (r > 0.78) idx = Math.max(0, idx - 1);
      else if (r < 0.16) idx = Math.min(ramp.length - 1, idx + 1);
      // mortar joints
      if (cy === 0 || lx === 0) idx = Math.min(ramp.length - 1, idx + 1);
      // lit top edge of each block
      if (cy === 1 && lx > 0) idx = Math.max(0, idx - 1);
      let col = ramp[idx];
      if (opts.moss && y > y1 - 14 && hash(x >> 1, y >> 1, seed + 9) > 0.62) col = hash(x, y, seed + 3) > 0.5 ? ART.moss : ART.leafMid;
      c.set(x, y, col);
    }
  }
}

/** Plaster wall with soft hand-placed patches (no dither). */
function plasterWall(c: PixelArt, x0: number, y0: number, x1: number, y1: number, ramp: readonly string[], seed = 1): void {
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const t = (x - x0) / Math.max(1, x1 - x0);
      let idx = Math.min(ramp.length - 1, Math.floor(t * ramp.length));
      const n = hash(Math.floor(x / 5), Math.floor(y / 4), seed);
      if (n > 0.82) idx = Math.max(0, idx - 1);
      else if (n < 0.14) idx = Math.min(ramp.length - 1, idx + 1);
      c.set(x, y, ramp[idx]);
    }
  }
}

/** A timber beam: lit top/left edge, warm body, dark underside. */
function beam(c: PixelArt, x0: number, y0: number, x1: number, y1: number, horizontal: boolean): void {
  if (horizontal) {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const k = y - y0;
        const col = k === 0 ? ART.timberHi : k === 1 ? ART.timberLight : k >= y1 - y0 ? ART.timberDark : k >= y1 - y0 - 1 ? ART.timberShade : ART.barkWarm;
        c.set(x, y, col);
      }
    }
  } else {
    for (let x = x0; x <= x1; x++) {
      for (let y = y0; y <= y1; y++) {
        const k = x - x0;
        const col = k === 0 ? ART.timberHi : k === 1 ? ART.timberLight : k >= x1 - x0 ? ART.timberDark : k >= x1 - x0 - 1 ? ART.timberShade : ART.barkWarm;
        c.set(x, y, col);
      }
    }
  }
}

/** Warm mullioned window: dark frame, 2x2/3x2 glowing panes, sill, optional shutters and flower box. */
function windowBox(
  c: PixelArt,
  x: number,
  y: number,
  w: number,
  h: number,
  opts: { shutters?: 'teal' | 'red' | 'none'; flowerBox?: boolean; dim?: boolean } = {},
): void {
  const frame = ART.timberDark;
  // outer frame
  c.rect(x - 2, y - 2, w + 4, h + 4, frame);
  c.rect(x - 2, y - 2, w + 4, 1, ART.timberLight);
  c.rect(x - 2, y - 2, 1, h + 4, ART.timberLight);
  c.rect(x - 2, y + h + 1, w + 4, 1, ART.timberShade);
  // panes
  const cols = w >= 22 ? 3 : 2;
  const rows = 2;
  const mull = 2;
  const pw = Math.floor((w - (cols - 1) * mull) / cols);
  const ph = Math.floor((h - (rows - 1) * mull) / rows);
  for (let r = 0; r < rows; r++) {
    for (let cc = 0; cc < cols; cc++) {
      const px = x + cc * (pw + mull);
      const py = y + r * (ph + mull);
      for (let yy = 0; yy < ph; yy++) {
        for (let xx = 0; xx < pw; xx++) {
          const gx = xx / Math.max(1, pw - 1);
          const gy = yy / Math.max(1, ph - 1);
          const v = 1 - (gx * 0.4 + gy * 0.5) - cc * 0.07 - r * 0.14;
          const col = opts.dim
            ? v > 0.5
              ? ART.goldShade
              : ART.timberShade
            : v > 0.66
              ? ART.windowGlowHi
              : v > 0.42
                ? ART.windowGlowMid
                : v > 0.24
                  ? ART.windowGlowDeep
                  : ART.goldShade;
          c.set(px + xx, py + yy, col);
        }
      }
      // inner shadow along the top and left of each pane
      for (let xx = 0; xx < pw; xx++) c.set(px + xx, py, ART.goldShade);
      for (let yy = 0; yy < ph; yy++) c.set(px, py + yy, ART.goldShade);
    }
  }
  // sill
  c.rect(x - 3, y + h + 2, w + 6, 2, ART.timberLight);
  c.rect(x - 3, y + h + 2, w + 6, 1, ART.timberHi);
  c.rect(x - 3, y + h + 4, w + 6, 1, ART.timberDark);
  // shutters
  if (opts.shutters && opts.shutters !== 'none') {
    const ramp = opts.shutters === 'teal' ? R.tealCloth : R.red;
    for (let yy = 0; yy < h + 2; yy++) {
      for (let xx = 0; xx < 5; xx++) {
        c.set(x - 7 + xx, y - 1 + yy, ramp[xx === 0 ? 0 : xx === 4 ? 2 : 1]);
        c.set(x + w + 2 + xx, y - 1 + yy, ramp[xx === 0 ? 1 : xx === 4 ? 2 : 2]);
      }
      c.set(x - 7, y - 1 + yy, ART.timberDark);
      c.set(x + w + 6, y - 1 + yy, ART.timberDark);
    }
    for (let xx = 0; xx < 5; xx++) {
      c.set(x - 7 + xx, y + Math.floor(h / 2), ramp[2]);
      c.set(x + w + 2 + xx, y + Math.floor(h / 2), ramp[2]);
    }
  }
  // flower box
  if (opts.flowerBox) {
    const fy = y + h + 5;
    c.rect(x - 2, fy, w + 4, 4, ART.timberMid);
    c.rect(x - 2, fy, w + 4, 1, ART.timberLight);
    c.rect(x - 2, fy + 3, w + 4, 1, ART.timberDark);
    for (let xx = 0; xx < w + 4; xx++) {
      const r = hash(x + xx, fy, 5);
      if (r > 0.3) c.set(x - 2 + xx, fy - 1, r > 0.8 ? ART.leafSun : r > 0.6 ? ART.leafMoss : ART.leafMid);
      if (r > 0.84) c.set(x - 2 + xx, fy - 2, r > 0.92 ? ART.clothRedMid : ART.goldLight);
    }
  }
}

/** A clustered foliage patch (ivy / moss): overlapping blobs instead of speckle. */
function leafPatch(c: PixelArt, cx: number, cy: number, rx: number, ry: number, count: number, seed: number, ramp: readonly string[] = R.leaf): void {
  const rnd = mulberry32(seed);
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd());
    const bx = Math.round(cx + Math.cos(a) * d * rx);
    const by = Math.round(cy + Math.sin(a) * d * ry);
    const w = 2 + Math.floor(rnd() * 3);
    const h = 2 + Math.floor(rnd() * 2);
    const lit = (bx - cx) / Math.max(1, rx) + (by - cy) / Math.max(1, ry) < 0;
    for (let yy = 0; yy < h; yy++) {
      for (let xx = 0; xx < w; xx++) {
        const r = rnd();
        const idx = lit ? (r > 0.6 ? 1 : r > 0.25 ? 2 : 3) : r > 0.6 ? 3 : r > 0.3 ? 4 : 5;
        c.set(bx + xx, by + yy, ramp[Math.min(ramp.length - 1, idx)]);
      }
    }
  }
}

/** Hanging lantern: iron cap, warm glass, glow core. */
function lantern(c: PixelArt, x: number, y: number, scale = 1): void {
  const s = scale;
  c.rect(x - 2 * s, y - 4 * s, 5 * s, 1 * s, ART.ironMid);
  c.rect(x - 3 * s, y - 3 * s, 7 * s, 1 * s, ART.ironHi);
  c.rect(x - 2 * s, y - 2 * s, 5 * s, 6 * s, ART.windowGlowMid);
  c.rect(x - 1 * s, y - 2 * s, 3 * s, 4 * s, ART.windowGlowHi);
  c.rect(x - 2 * s, y + 4 * s, 5 * s, 1 * s, ART.ironMid);
  c.set(x, y + 5 * s, ART.ironMid);
}

// ── Bell pavilion (focal point of the green) ─────────────────────────────────

export function drawBellPavilion(): BuildingSprite {
  const c = new PixelArt(136, 156);
  const cx = 68;

  // stone plinth: three steps
  const steps: [number, number, number][] = [
    [10, 132, 116],
    [20, 124, 96],
    [30, 116, 76],
  ];
  for (const [x0, y, w] of steps) {
    const x1 = x0 + w;
    for (let yy = y; yy < y + 8; yy++) {
      for (let xx = x0; xx < x1; xx++) {
        const t = (xx - x0) / w;
        let idx = Math.min(4, Math.floor(t * 5));
        if (yy === y) idx = 0;
        else if (yy === y + 1) idx = 1;
        else if (yy >= y + 6) idx = Math.min(4, idx + 1);
        const joint = (xx - x0 + (yy > y + 3 ? 7 : 0)) % 14 === 0;
        if (joint && yy > y + 1) idx = Math.min(4, idx + 1);
        c.set(xx, yy, R.stone[idx]);
      }
    }
    // moss on the lower step
    if (y === 132) {
      for (let xx = x0 + 4; xx < x1 - 6; xx++) {
        if (hash(xx >> 1, 7, 3) > 0.72) c.set(xx, y + 7, ART.moss);
      }
    }
  }

  // back plank panel behind the bell
  for (let y = 66; y < 118; y++) {
    for (let x = 46; x < 90; x++) {
      const plank = Math.floor((x - 46) / 6);
      const edge = (x - 46) % 6 === 0;
      const t = (x - 46) / 44;
      let col = edge ? ART.timberDark : t < 0.4 ? ART.timberShade : ART.barkMid;
      if (y < 72) col = ART.timberDark;
      c.set(x, y, col);
    }
  }
  // warm bounce on the backdrop around the bell
  for (let y = 74; y < 112; y++) {
    for (let x = 50; x < 86; x++) {
      const d = Math.hypot((x - cx) / 18, (y - 92) / 20);
      if (d < 1 && hash(x, y, 11) > 0.35) c.set(x, y, d < 0.55 ? ART.timberMid : ART.timberShade);
    }
  }

  // inner posts (behind)
  beam(c, 44, 62, 49, 118, false);
  beam(c, 87, 62, 92, 118, false);

  // top beam
  beam(c, 16, 52, 120, 60, true);
  // carved beam ends
  c.rect(14, 50, 5, 12, ART.timberLight);
  c.rect(14, 50, 5, 2, ART.timberHi);
  c.rect(14, 60, 5, 2, ART.timberDark);
  c.rect(117, 50, 5, 12, ART.timberMid);
  c.rect(117, 50, 5, 2, ART.timberLight);
  c.rect(117, 60, 5, 2, ART.timberDark);

  // outer posts (in front)
  for (const [px, lit] of [
    [24, true],
    [106, false],
  ] as [number, boolean][]) {
    for (let x = px; x < px + 7; x++) {
      for (let y = 60; y < 124; y++) {
        const k = x - px;
        let col: string;
        if (lit) col = k === 0 ? ART.timberHi : k === 1 ? ART.timberLight : k >= 5 ? ART.timberShade : ART.barkWarm;
        else col = k === 0 ? ART.timberLight : k <= 1 ? ART.barkWarm : k >= 5 ? ART.timberDark : ART.timberShade;
        c.set(x, y, col);
      }
    }
    // stone base block
    c.rect(px - 3, 118, 13, 8, lit ? ART.stoneLight : ART.stoneMid);
    c.rect(px - 3, 118, 13, 1, ART.stoneHi);
    c.rect(px - 3, 125, 13, 1, ART.stoneShade);
    // capital
    c.rect(px - 2, 60, 11, 4, lit ? ART.timberLight : ART.timberMid);
    c.rect(px - 2, 60, 11, 1, lit ? ART.timberHi : ART.timberLight);
  }

  // bell: crown loop, shoulder, waist, flared lip, dark cavity, clapper
  // crown loop
  for (let a = 0; a < 360; a += 5) {
    const r = (a * Math.PI) / 180;
    c.set(Math.round(cx + Math.cos(r) * 4.5), Math.round(65 + Math.sin(r) * 4.5), ART.goldLight);
    c.set(Math.round(cx + Math.cos(r) * 3.2), Math.round(65 + Math.sin(r) * 3.2), ART.goldShade);
  }
  // body silhouette: interpolated profile from the shoulder to the flared lip
  const profile: [number, number][] = [
    [67, 6],
    [69, 10],
    [72, 12],
    [78, 12],
    [84, 13],
    [90, 14],
    [95, 16],
    [99, 18],
    [103, 20],
  ];
  const halfAt = (y: number): number => {
    for (let i = 0; i + 1 < profile.length; i++) {
      const [y0, h0] = profile[i];
      const [y1, h1] = profile[i + 1];
      if (y >= y0 && y <= y1) return h0 + ((h1 - h0) * (y - y0)) / Math.max(1, y1 - y0);
    }
    return profile[profile.length - 1][1];
  };
  for (let y = 67; y <= 103; y++) {
    const half = Math.round(halfAt(y));
    for (let x = cx - half; x <= cx + half; x++) {
      const t = (x - (cx - half)) / Math.max(1, 2 * half);
      let idx: number;
      if (t < 0.08) idx = 0;
      else if (t < 0.2) idx = 1;
      else if (t < 0.42) idx = 2;
      else if (t < 0.64) idx = 3;
      else idx = 4;
      // vertical highlight streak on the lit shoulder
      if (x >= cx - half + 4 && x <= cx - half + 6 && y > 70 && y < 100) idx = Math.max(0, idx - 1);
      // shadow under the crown and toward the bottom of the waist
      if (y < 71 && t > 0.3) idx = Math.min(4, idx + 1);
      if (y > 96 && t > 0.45) idx = Math.min(4, idx + 1);
      c.set(x, y, R.gold[idx]);
    }
  }
  // decorative bands across the waist
  for (let x = cx - 13; x <= cx + 13; x++) {
    const t = (x - (cx - 13)) / 26;
    c.set(x, 79, t < 0.45 ? ART.goldShade : ART.goldDeep);
    c.set(x, 80, t < 0.45 ? ART.goldLight : ART.gold);
  }
  // rune marks on the waist
  for (const [dx, dy] of [
    [-6, 85],
    [-5, 86],
    [-4, 85],
    [-6, 87],
    [-4, 87],
    [0, 85],
    [1, 86],
    [2, 87],
    [0, 88],
    [6, 85],
    [7, 86],
    [6, 87],
    [7, 88],
  ] as [number, number][]) {
    c.set(cx + dx, dy, ART.goldHi);
  }
  // bright rim ring at the lip
  for (let x = cx - 20; x <= cx + 20; x++) {
    const t = (x - (cx - 20)) / 40;
    c.set(x, 101, t < 0.3 ? ART.goldHi : t < 0.65 ? ART.goldLight : ART.goldShade);
    c.set(x, 102, t < 0.28 ? ART.goldHi : t < 0.65 ? ART.goldLight : ART.goldShade);
    c.set(x, 103, t < 0.3 ? ART.goldLight : t < 0.7 ? ART.gold : ART.goldDeep);
  }
  // dark inner cavity (underside of the lip)
  for (let y = 104; y <= 108; y++) {
    const half = Math.round(18 - Math.abs(y - 106) * 1.5);
    for (let x = cx - half; x <= cx + half; x++) {
      c.set(x, y, y === 104 ? ART.goldDeep : ART.timberDark);
    }
  }
  // clapper
  c.rect(cx - 1, 106, 3, 9, ART.ironMid);
  c.rect(cx - 2, 114, 5, 4, ART.ironHi);
  c.rect(cx - 1, 115, 3, 2, ART.ironMid);

  // roof: curved hip roof with upturned eaves
  const roofPts: Pt[] = [
    [44, 24],
    [92, 24],
    [126, 50],
    [122, 54],
    [112, 58],
    [24, 58],
    [14, 54],
    [10, 50],
  ];
  fillPolyFn(c, roofPts, (x, y) => {
    const ty = (y - 24) / 34;
    const xl = 44 + (10 - 44) * ty;
    const xr = 92 + (126 - 92) * ty;
    const t = (x - xl) / Math.max(1, xr - xl);
    let idx = Math.min(4, Math.floor(t * 5));
    // tile rows
    const row = Math.floor((y - 24) / 5);
    const ry = (y - 24) % 5;
    const tileW = 9;
    const off = (row % 2) * 4;
    const tx = (((x - Math.round(xl) + off) % tileW) + tileW) % tileW;
    if (ry === 0 && tx >= 1 && tx <= 2) idx = Math.max(0, idx - 1);
    if (ry === 4) idx = Math.min(4, idx + 1);
    if (tx === tileW - 1) idx = Math.min(4, idx + 1);
    if (ry === 4 && (tx === 0 || tx === tileW - 1)) return ART.roofTealShadow;
    return R.teal[idx];
  });
  // warm rim on the left roof edge
  for (let y = 26; y <= 56; y++) {
    const ty = (y - 24) / 34;
    const xl = Math.round(44 + (10 - 44) * ty);
    c.set(xl, y, ART.roofTealRim);
    c.set(xl + 1, y, ART.roofTealHi);
  }
  // eave shadow line
  for (let x = 24; x <= 112; x++) c.set(x, 58, ART.roofTealShadow);
  // ridge cap
  for (let x = 42; x <= 94; x++) {
    c.set(x, 22, ART.roofTealLight);
    c.set(x, 23, ART.roofTealMid);
    c.set(x, 24, ART.roofTealDeep);
  }
  // gold ridge finials
  for (const fx of [42, 94]) {
    c.rect(fx - 2, 18, 5, 6, ART.goldLight);
    c.rect(fx - 2, 18, 5, 1, ART.goldHi);
    c.rect(fx - 1, 16, 3, 2, ART.goldHi);
  }
  // centre finial: ball + spike
  c.rect(cx - 1, 8, 3, 12, ART.goldLight);
  c.rect(cx, 6, 1, 4, ART.goldHi);
  c.rect(cx - 3, 18, 7, 5, ART.gold);
  c.rect(cx - 3, 18, 7, 1, ART.goldHi);
  c.rect(cx - 2, 22, 5, 1, ART.goldShade);

  // banners on the outer posts
  for (const [bx, lit] of [
    [12, true],
    [114, false],
  ] as [number, boolean][]) {
    c.rect(bx + 4, 60, 2, 34, ART.timberLight);
    for (let y = 64; y < 96; y++) {
      for (let x = bx; x < bx + 11; x++) {
        const t = (x - bx) / 10;
        let col = lit ? (t < 0.4 ? ART.clothRedHi : t < 0.75 ? ART.clothRedMid : ART.clothRedShade) : t < 0.4 ? ART.clothRedMid : ART.clothRedShade;
        if (y >= 92) col = ART.goldShade;
        if (y === 95) col = ART.goldLight;
        c.set(x, y, col);
      }
    }
    // rune glyph
    const gx = bx + 4;
    for (const [dx, dy] of [
      [0, 70],
      [0, 71],
      [0, 72],
      [0, 73],
      [0, 74],
      [1, 71],
      [2, 72],
      [1, 73],
      [-1, 72],
      [-2, 73],
    ] as [number, number][]) {
      c.set(gx + dx, dy, ART.goldHi);
    }
  }

  // lanterns hanging from the eave corners
  lantern(c, 16, 62, 1);
  lantern(c, 120, 62, 1);

  // flower tufts at the plinth corners
  for (const fx of [14, 108]) {
    for (let i = 0; i < 12; i++) {
      const x = fx + Math.floor(hash(i, 1, 4) * 12);
      const y = 130 - Math.floor(hash(i, 2, 4) * 4);
      c.set(x, y, hash(i, 3, 4) > 0.5 ? ART.leafMoss : ART.leafMid);
      if (hash(i, 4, 4) > 0.7) c.set(x, y - 1, hash(i, 5, 4) > 0.5 ? ART.goldLight : ART.clothRedMid);
    }
  }

  // pull rope hanging from the clapper down the front of the plinth
  for (let y = 118; y <= 138; y++) {
    const x = cx + 1 + Math.round(Math.sin((y - 118) * 0.35) * 1.2);
    c.set(x, y, y % 4 === 0 ? ART.timberLight : ART.stoneLight);
    c.set(x + 1, y, ART.timberShade);
  }

  return { art: c, anchorX: cx, anchorY: 140 };
}

// ── diagonal timber brace ────────────────────────────────────────────────────

function diagBeam(c: PixelArt, x0: number, y0: number, x1: number, y1: number, thick = 3): void {
  c.line(x0, y0, x1, y1, ART.timberDark, thick);
  c.line(x0, y0 - 1, x1, y1 - 1, ART.barkWarm, Math.max(1, thick - 1));
  c.line(x0, y0 - 1, x1, y1 - 1, ART.timberLight, 1);
}

// ── Inn — "The Wayfarer's Rest" ──────────────────────────────────────────────

export function drawInn(): BuildingSprite {
  const c = new PixelArt(252, 180);
  const ax = 126;

  // ── main block: stone ground floor
  stoneWall(c, 40, 116, 216, 166, R.stone, { courseH: 9, blockW: 18, seed: 31 });
  // clustered moss along the base
  for (const [mx, my] of [[48, 160], [70, 162], [150, 162], [196, 158], [206, 162]] as [number, number][]) leafPatch(c, mx, my, 9, 3, 7, mx * 3 + my, [ART.leafSun, ART.leafMoss, ART.leafMid, ART.leafDeep]);
  // ── main block: plaster upper floor
  plasterWall(c, 40, 64, 216, 116, R.plaster, 33);
  // timber frame: top plate, jetty beam, posts, braces
  beam(c, 36, 60, 220, 66, true);
  beam(c, 34, 110, 222, 117, true);
  for (const px of [38, 80, 122, 164, 210]) beam(c, px, 62, px + 6, 116, false);
  diagBeam(c, 46, 108, 78, 72, 3);
  diagBeam(c, 212, 108, 172, 72, 3);
  // upper windows
  windowBox(c, 52, 72, 18, 16, { shutters: 'teal' });
  windowBox(c, 92, 72, 18, 16, { shutters: 'teal', flowerBox: true });
  windowBox(c, 134, 72, 18, 16, { shutters: 'teal', flowerBox: true });
  windowBox(c, 176, 72, 18, 16, { shutters: 'teal' });

  // balcony across the middle bays
  for (const bx of [90, 112, 134, 156]) {
    c.rect(bx, 110, 4, 7, ART.timberMid);
    c.rect(bx, 110, 1, 7, ART.timberLight);
  }
  c.rect(86, 104, 84, 3, ART.timberLight);
  c.rect(86, 104, 84, 1, ART.timberHi);
  c.rect(86, 107, 84, 3, ART.barkWarm);
  c.rect(86, 109, 84, 1, ART.timberDark);
  c.rect(86, 94, 84, 2, ART.timberLight);
  c.rect(86, 94, 84, 1, ART.timberHi);
  for (let x = 88; x <= 168; x += 8) {
    c.rect(x, 96, 2, 8, ART.barkWarm);
    c.rect(x, 96, 1, 8, ART.timberLight);
  }
  for (const fx of [96, 140]) {
    c.rect(fx, 92, 22, 4, ART.timberMid);
    c.rect(fx, 92, 22, 1, ART.timberLight);
    for (let i = 0; i < 22; i++) {
      const r = hash(fx + i, 3, 7);
      if (r > 0.3) c.set(fx + i, 91, r > 0.78 ? ART.leafSun : r > 0.55 ? ART.leafMoss : ART.leafMid);
      if (r > 0.84) c.set(fx + i, 90, r > 0.92 ? ART.clothRedMid : ART.goldLight);
    }
  }

  // ── roof
  tileRoof(c, { topY: 18, botY: 64, topL: 68, topR: 188, botL: 28, botR: 228, ramp: R.teal, rim: ART.roofTealRim, dark: ART.roofTealShadow, rowH: 5, tileW: 10 });
  for (let x = 28; x <= 228; x++) c.set(x, 64, ART.roofTealShadow);
  for (let x = 64; x <= 192; x++) {
    c.set(x, 14, ART.roofTealLight);
    c.set(x, 15, ART.roofTealMid);
    c.set(x, 16, ART.roofTealDeep);
    c.set(x, 17, ART.roofTealShadow);
  }
  for (const fx of [64, 192]) {
    c.rect(fx - 3, 10, 7, 7, ART.goldLight);
    c.rect(fx - 3, 10, 7, 1, ART.goldHi);
    c.rect(fx - 2, 8, 5, 2, ART.goldHi);
    c.rect(fx - 2, 16, 5, 1, ART.goldShade);
  }
  c.rect(ax - 3, 6, 7, 9, ART.gold);
  c.rect(ax - 3, 6, 7, 1, ART.goldHi);
  c.rect(ax - 1, 2, 3, 5, ART.goldLight);
  c.rect(ax, 0, 1, 3, ART.goldHi);

  // dormers
  for (const dx of [86, 148]) {
    c.rect(dx + 4, 46, 20, 20, ART.parchment);
    plasterWall(c, dx + 4, 46, dx + 24, 66, R.plaster, 41);
    beam(c, dx + 2, 62, dx + 26, 66, true);
    beam(c, dx + 2, 46, dx + 5, 66, false);
    beam(c, dx + 23, 46, dx + 26, 66, false);
    windowBox(c, dx + 8, 50, 12, 12, { shutters: 'none' });
    tileRoof(c, { topY: 34, botY: 48, topL: dx + 10, topR: dx + 16, botL: dx - 2, botR: dx + 8, ramp: R.teal, rim: ART.roofTealRim, rowH: 4, tileW: 7 });
    tileRoof(c, { topY: 34, botY: 48, topL: dx + 14, topR: dx + 20, botL: dx + 24, botR: dx + 34, ramp: [ART.roofTealMid, ART.roofTealDeep, ART.roofTealShadow, ART.roofTealShadow], dark: ART.roofTealShadow, rowH: 4, tileW: 7 });
    c.rect(dx + 12, 32, 6, 4, ART.roofTealLight);
    c.rect(dx + 13, 30, 4, 2, ART.goldLight);
  }

  // chimney
  stoneWall(c, 182, 6, 198, 42, R.stone, { courseH: 7, blockW: 10, seed: 51 });
  c.rect(180, 2, 20, 6, ART.stoneMid);
  c.rect(180, 2, 20, 1, ART.stoneHi);
  c.rect(180, 7, 20, 1, ART.stoneShade);
  c.rect(184, 0, 12, 3, ART.stoneShade);
  c.rect(186, 0, 8, 2, ART.timberDark);

  // ── door: stone arch, wooden double door, porch roof, lanterns
  c.rect(104, 122, 44, 44, ART.stoneLight);
  c.rect(104, 122, 44, 2, ART.stoneHi);
  c.rect(104, 122, 2, 44, ART.stoneHi);
  c.rect(146, 122, 2, 44, ART.stoneShade);
  for (let y = 130; y < 166; y += 9) c.rect(104, y, 44, 1, ART.stoneMid);
  for (let a = 180; a <= 360; a += 6) {
    const r = (a * Math.PI) / 180;
    const x = Math.round(126 + Math.cos(r) * 20);
    const y = Math.round(124 + Math.sin(r) * 14);
    c.set(x, y, ART.stoneHi);
    c.set(x, y + 1, ART.stoneLight);
    c.set(x, y + 2, ART.stoneMid);
  }
  c.rect(110, 126, 32, 40, ART.timberDark);
  for (let y = 128; y < 166; y++) {
    for (let x = 112; x < 140; x++) {
      const plank = Math.floor((x - 112) / 7);
      const edge = (x - 112) % 7 === 0;
      let col = edge ? ART.timberDark : plank % 2 === 0 ? ART.barkWarm : ART.timberMid;
      if (x < 116) col = edge ? ART.timberDark : ART.timberLight;
      if (x > 134) col = edge ? ART.timberDark : ART.timberShade;
      c.set(x, y, col);
    }
  }
  c.rect(112, 136, 12, 2, ART.ironMid);
  c.rect(128, 136, 12, 2, ART.ironMid);
  c.rect(112, 152, 12, 2, ART.ironMid);
  c.rect(128, 152, 12, 2, ART.ironMid);
  c.rect(122, 144, 3, 3, ART.goldLight);
  c.rect(128, 144, 3, 3, ART.goldLight);
  for (let x = 112; x < 140; x++) {
    c.set(x, 164, ART.windowGlowMid);
    c.set(x, 165, ART.windowGlowDeep);
  }
  tileRoof(c, { topY: 110, botY: 124, topL: 112, topR: 140, botL: 98, botR: 154, ramp: R.terracotta, rim: ART.tileHi, rowH: 4, tileW: 8 });
  c.rect(110, 108, 32, 3, ART.tileLight);
  c.rect(110, 108, 32, 1, ART.tileHi);
  lantern(c, 100, 134, 1);
  lantern(c, 152, 134, 1);

  // ground-floor windows
  windowBox(c, 56, 130, 22, 18, { shutters: 'teal', flowerBox: true });
  windowBox(c, 178, 130, 22, 18, { shutters: 'teal', flowerBox: true });

  // hanging sign on the right
  c.rect(216, 86, 22, 3, ART.ironMid);
  c.rect(216, 86, 22, 1, ART.ironHi);
  c.rect(236, 86, 2, 10, ART.ironMid);
  c.rect(222, 88, 2, 8, ART.ironMid);
  c.rect(218, 96, 26, 22, ART.timberDark);
  c.rect(220, 98, 22, 18, ART.timberLight);
  c.rect(220, 98, 22, 1, ART.timberHi);
  c.rect(222, 100, 18, 14, ART.parchment);
  c.rect(228, 103, 6, 1, ART.ironMid);
  c.rect(227, 104, 8, 6, ART.goldLight);
  c.rect(229, 105, 4, 4, ART.windowGlowHi);
  c.rect(228, 110, 6, 1, ART.ironMid);

  // ivy climbing the right corner (clustered)
  leafPatch(c, 208, 150, 8, 16, 26, 611);
  leafPatch(c, 204, 128, 6, 10, 16, 612);
  leafPatch(c, 210, 168, 9, 4, 10, 613);

  // barrels by the door
  for (const [bx, by] of [
    [88, 150],
    [96, 154],
  ] as [number, number][]) {
    c.rect(bx, by, 10, 14, ART.barkWarm);
    c.rect(bx, by, 3, 14, ART.timberLight);
    c.rect(bx + 7, by, 3, 14, ART.timberShade);
    c.rect(bx, by + 2, 10, 1, ART.ironMid);
    c.rect(bx, by + 10, 10, 1, ART.ironMid);
    c.rect(bx + 1, by - 1, 8, 1, ART.timberHi);
  }

  // ── left cross-gable wing (in front of the main block's left edge)
  // gable wall
  fillPolyFn(c, [[8, 104], [31, 72], [54, 104]], (x, y) => {
    const t = (x - 8) / 46;
    let idx = Math.min(4, Math.floor(t * 5));
    if (hash(Math.floor(x / 5), Math.floor(y / 4), 22) > 0.84) idx = Math.max(0, idx - 1);
    return R.plaster[idx];
  });
  plasterWall(c, 8, 104, 54, 166, R.plaster, 21);
  // gable timber
  beam(c, 6, 100, 56, 105, true);
  beam(c, 29, 74, 33, 102, false);
  diagBeam(c, 10, 100, 29, 78, 3);
  diagBeam(c, 52, 100, 33, 78, 3);
  windowBox(c, 24, 82, 14, 14, { shutters: 'none' });
  // wing wall timber frame
  beam(c, 6, 104, 10, 166, false);
  beam(c, 50, 104, 54, 166, false);
  beam(c, 8, 140, 54, 144, true);
  windowBox(c, 18, 114, 22, 18, { shutters: 'red', flowerBox: true });
  stoneWall(c, 8, 148, 54, 166, R.stone, { courseH: 7, blockW: 14, seed: 23 });
  leafPatch(c, 14, 162, 6, 3, 6, 231, [ART.leafSun, ART.leafMoss, ART.leafMid, ART.leafDeep]);
  // wing roof strips (terracotta)
  tileRoof(c, { topY: 68, botY: 106, topL: 28, topR: 34, botL: 0, botR: 12, ramp: R.terracotta, rim: ART.tileHi, rowH: 5, tileW: 8 });
  tileRoof(c, { topY: 68, botY: 106, topL: 31, topR: 36, botL: 50, botR: 62, ramp: [ART.tileMid, ART.tileWarm, ART.tileDeep, ART.tileShadow, ART.tileShadow], dark: ART.tileShadow, rowH: 5, tileW: 8 });
  c.line(31, 68, 31, 72, ART.tileHi, 3);
  c.rect(29, 64, 6, 5, ART.tileLight);
  c.rect(30, 62, 4, 3, ART.tileHi);

  return { art: c, anchorX: ax, anchorY: 166 };
}

// ── Stone tower ──────────────────────────────────────────────────────────────

export function drawStoneTower(): BuildingSprite {
  const c = new PixelArt(100, 180);
  const cx = 50;

  // base plinth
  stoneWall(c, 14, 154, 86, 170, R.stone, { courseH: 8, blockW: 14, seed: 71 });
  for (let x = 14; x < 86; x++) c.set(x, 154, ART.stoneHi);
  for (let x = 14; x < 86; x++) c.set(x, 169, ART.stoneShade);
  leafPatch(c, 20, 166, 7, 3, 7, 711, [ART.leafSun, ART.leafMoss, ART.leafMid, ART.leafDeep]);
  leafPatch(c, 78, 164, 6, 4, 6, 712, [ART.leafSun, ART.leafMoss, ART.leafMid, ART.leafDeep]);

  // tower body: cylindrical shading + ashlar courses
  const x0 = 24;
  const x1 = 76;
  for (let y = 62; y < 156; y++) {
    const course = Math.floor((y - 62) / 8);
    const cy = (y - 62) % 8;
    for (let x = x0; x < x1; x++) {
      const t = (x - x0) / (x1 - x0);
      let idx = t < 0.1 ? 0 : t < 0.28 ? 1 : t < 0.52 ? 2 : t < 0.76 ? 3 : t < 0.92 ? 4 : 5;
      const bx = Math.floor((x - x0 + (course % 2) * 7) / 14);
      const lx = (x - x0 + (course % 2) * 7) % 14;
      const r = hash(bx, course, 73);
      if (r > 0.8) idx = Math.max(0, idx - 1);
      else if (r < 0.18) idx = Math.min(5, idx + 1);
      if (cy === 0 || lx === 0) idx = Math.min(5, idx + 1);
      if (cy === 1 && lx > 0) idx = Math.max(0, idx - 1);
      c.set(x, y, R.stone[idx]);
    }
  }
  // curved top/bottom edges of the body
  for (let x = x0; x < x1; x++) {
    const t = (x - x0) / (x1 - x0);
    const edge = Math.round(Math.abs(t - 0.5) * 2 * 3);
    c.set(x, 62 + edge, ART.stoneMid);
    c.set(x, 155 - edge, ART.stoneShade);
  }

  // door: arched, stone surround, warm light under
  c.rect(36, 130, 28, 30, ART.stoneLight);
  c.rect(36, 130, 28, 2, ART.stoneHi);
  c.rect(36, 130, 2, 30, ART.stoneHi);
  c.rect(62, 130, 2, 30, ART.stoneShade);
  for (let a = 180; a <= 360; a += 8) {
    const r = (a * Math.PI) / 180;
    c.set(Math.round(50 + Math.cos(r) * 12), Math.round(132 + Math.sin(r) * 9), ART.stoneHi);
    c.set(Math.round(50 + Math.cos(r) * 12), Math.round(133 + Math.sin(r) * 9), ART.stoneLight);
  }
  c.rect(40, 134, 20, 26, ART.timberDark);
  for (let y = 136; y < 160; y++) {
    for (let x = 42; x < 58; x++) {
      const plank = Math.floor((x - 42) / 5);
      const edge = (x - 42) % 5 === 0;
      c.set(x, y, edge ? ART.timberDark : plank % 2 === 0 ? ART.barkWarm : ART.timberMid);
    }
  }
  c.rect(42, 142, 16, 2, ART.ironMid);
  c.rect(42, 152, 16, 2, ART.ironMid);
  c.rect(49, 146, 3, 3, ART.goldLight);
  for (let x = 42; x < 58; x++) {
    c.set(x, 159, ART.windowGlowMid);
    c.set(x, 160, ART.windowGlowDeep);
  }

  // arrow-slit windows
  c.rect(46, 92, 8, 22, ART.timberDark);
  c.rect(48, 94, 4, 18, ART.windowGlowMid);
  c.rect(49, 95, 2, 12, ART.windowGlowHi);
  c.rect(48, 110, 4, 2, ART.windowGlowDeep);
  c.rect(46, 72, 8, 12, ART.timberDark);
  c.rect(48, 74, 4, 8, ART.goldShade);

  // conical teal roof
  const apexY = 12;
  const baseY = 62;
  for (let y = apexY; y <= baseY; y++) {
    const ty = (y - apexY) / (baseY - apexY);
    const half = Math.round(ty * 34);
    for (let x = cx - half; x <= cx + half; x++) {
      const t = (x - (cx - half)) / Math.max(1, 2 * half);
      let idx = t < 0.12 ? 0 : t < 0.34 ? 1 : t < 0.58 ? 2 : t < 0.82 ? 3 : 4;
      // shingle rows: scalloped arcs
      const row = Math.floor((y - apexY) / 5);
      const ry = (y - apexY) % 5;
      const tileW = Math.max(4, Math.round(6 + ty * 5));
      const off = (row % 2) * Math.floor(tileW / 2);
      const tx = (((x - (cx - half) + off) % tileW) + tileW) % tileW;
      if (ry === 0 && tx >= 1 && tx <= 2) idx = Math.max(0, idx - 1);
      if (ry === 4) idx = Math.min(4, idx + 1);
      if (tx === tileW - 1) idx = Math.min(4, idx + 1);
      if (ry === 4 && (tx === 0 || tx === tileW - 1)) {
        c.set(x, y, ART.roofTealShadow);
        continue;
      }
      c.set(x, y, R.teal[idx]);
    }
    // warm rim on the lit left edge
    if (y > apexY + 1) {
      c.set(cx - half, y, ART.roofTealRim);
      c.set(cx - half + 1, y, ART.roofTealHi);
    }
  }
  // eave shadow
  for (let x = cx - 34; x <= cx + 34; x++) c.set(x, baseY, ART.roofTealShadow);
  // timber gallery ring around the tower under the roof
  for (let x = 12; x <= 88; x += 6) {
    c.rect(x, 50, 2, 10, ART.barkWarm);
    c.rect(x, 50, 1, 10, ART.timberLight);
  }
  c.rect(12, 48, 76, 2, ART.timberLight);
  c.rect(12, 48, 76, 1, ART.timberHi);
  c.rect(10, 60, 80, 3, ART.timberLight);
  c.rect(10, 60, 80, 1, ART.timberHi);
  c.rect(10, 63, 80, 3, ART.barkWarm);
  c.rect(10, 66, 80, 1, ART.timberDark);
  // finial + pennant
  c.rect(cx - 1, 2, 3, 12, ART.goldLight);
  c.rect(cx, 0, 1, 4, ART.goldHi);
  c.rect(cx - 3, 10, 7, 5, ART.gold);
  c.rect(cx - 3, 10, 7, 1, ART.goldHi);
  c.rect(cx - 2, 14, 5, 1, ART.goldShade);
  for (let i = 0; i < 12; i++) {
    const fx = cx + 2 + i;
    const fy = 4 + Math.round(Math.sin((i / 11) * Math.PI) * 2) + Math.floor(i / 5);
    for (let k = 0; k < 5 - Math.floor(i / 4); k++) c.set(fx, fy + k, k === 0 ? ART.clothRedHi : k < 3 ? ART.clothRedMid : ART.clothRedShade);
  }

  // ivy on the right side
  leafPatch(c, 72, 140, 6, 12, 18, 721);
  leafPatch(c, 70, 118, 5, 8, 10, 722);

  return { art: c, anchorX: cx, anchorY: 168 };
}

// ── Elder's house ────────────────────────────────────────────────────────────

export function drawEldersHouse(): BuildingSprite {
  const c = new PixelArt(188, 156);
  const cx = 94;

  // roof triangle (terracotta), left lit / right shade
  fillPolyFn(c, [[4, 80], [94, 10], [184, 80]], (x, y) => {
    const t = (x - 4) / 180;
    const left = x < cx;
    let idx: number;
    if (left) idx = t < 0.2 ? 0 : t < 0.36 ? 1 : t < 0.48 ? 2 : 3;
    else idx = t < 0.6 ? 3 : t < 0.78 ? 4 : 5;
    const row = Math.floor((y - 10) / 5);
    const ry = (y - 10) % 5;
    const tileW = 9;
    const off = (row % 2) * 4;
    const tx = (((x + off) % tileW) + tileW) % tileW;
    if (ry === 0 && tx >= 1 && tx <= 2) idx = Math.max(0, idx - 1);
    if (ry === 4) idx = Math.min(5, idx + 1);
    if (tx === tileW - 1) idx = Math.min(5, idx + 1);
    if (ry === 4 && (tx === 0 || tx === tileW - 1)) return ART.tileShadow;
    return R.terracotta[idx];
  });
  // ridge highlight along the left slope edge
  c.line(94, 10, 4, 80, ART.tileHi, 2);
  c.line(94, 11, 6, 80, ART.tileLight, 1);
  c.line(94, 10, 184, 80, ART.tileShadow, 2);
  // eave shadow
  for (let x = 4; x <= 184; x++) c.set(x, 80, ART.tileShadow);

  // gable wall (plaster + timber)
  fillPolyFn(c, [[28, 74], [94, 30], [160, 74]], (x, y) => {
    const t = (x - 28) / 132;
    let idx = Math.min(4, Math.floor(t * 5));
    if (hash(Math.floor(x / 5), Math.floor(y / 4), 81) > 0.84) idx = Math.max(0, idx - 1);
    return R.plaster[idx];
  });
  plasterWall(c, 24, 74, 164, 120, R.plaster, 83);
  // gable timber: tie beam, king post, braces
  beam(c, 20, 70, 168, 76, true);
  beam(c, 90, 32, 96, 72, false);
  diagBeam(c, 30, 70, 90, 36, 3);
  diagBeam(c, 158, 70, 96, 36, 3);
  // attic window
  windowBox(c, 86, 46, 14, 14, { shutters: 'none' });

  // wall timber frame
  beam(c, 20, 116, 168, 122, true);
  for (const px of [22, 64, 120, 158]) beam(c, px, 72, px + 6, 120, false);
  diagBeam(c, 30, 114, 62, 78, 3);
  diagBeam(c, 158, 114, 126, 78, 3);

  // windows
  windowBox(c, 40, 84, 20, 18, { shutters: 'teal', flowerBox: true });
  windowBox(c, 126, 84, 20, 18, { shutters: 'teal', flowerBox: true });

  // stone base
  stoneWall(c, 24, 122, 164, 146, R.stone, { courseH: 8, blockW: 16, seed: 85 });
  for (let x = 24; x < 164; x++) c.set(x, 122, ART.stoneHi);
  for (let x = 24; x < 164; x++) c.set(x, 145, ART.stoneShade);
  leafPatch(c, 32, 142, 8, 3, 8, 851, [ART.leafSun, ART.leafMoss, ART.leafMid, ART.leafDeep]);
  leafPatch(c, 154, 140, 7, 4, 7, 852, [ART.leafSun, ART.leafMoss, ART.leafMid, ART.leafDeep]);

  // door: round-top wooden door, stone step, porch roof, lantern
  c.rect(76, 108, 36, 38, ART.stoneLight);
  c.rect(76, 108, 36, 2, ART.stoneHi);
  c.rect(76, 108, 2, 38, ART.stoneHi);
  c.rect(110, 108, 2, 38, ART.stoneShade);
  for (let a = 180; a <= 360; a += 8) {
    const r = (a * Math.PI) / 180;
    c.set(Math.round(94 + Math.cos(r) * 15), Math.round(110 + Math.sin(r) * 10), ART.stoneHi);
    c.set(Math.round(94 + Math.cos(r) * 15), Math.round(111 + Math.sin(r) * 10), ART.stoneLight);
  }
  c.rect(81, 112, 26, 34, ART.timberDark);
  for (let y = 114; y < 146; y++) {
    for (let x = 83; x < 105; x++) {
      const plank = Math.floor((x - 83) / 6);
      const edge = (x - 83) % 6 === 0;
      c.set(x, y, edge ? ART.timberDark : plank % 2 === 0 ? ART.barkWarm : ART.timberMid);
    }
  }
  c.rect(83, 120, 22, 2, ART.ironMid);
  c.rect(83, 134, 22, 2, ART.ironMid);
  c.rect(92, 126, 4, 4, ART.goldLight);
  for (let x = 83; x < 105; x++) {
    c.set(x, 145, ART.windowGlowMid);
    c.set(x, 146, ART.windowGlowDeep);
  }
  tileRoof(c, { topY: 98, botY: 110, topL: 86, topR: 102, botL: 72, botR: 116, ramp: R.terracotta, rim: ART.tileHi, rowH: 4, tileW: 8 });
  c.rect(84, 96, 20, 3, ART.tileLight);
  c.rect(84, 96, 20, 1, ART.tileHi);
  lantern(c, 70, 118, 1);
  lantern(c, 118, 118, 1);

  // chimney
  stoneWall(c, 124, 10, 140, 46, R.stone, { courseH: 7, blockW: 10, seed: 87 });
  c.rect(122, 6, 20, 6, ART.stoneMid);
  c.rect(122, 6, 20, 1, ART.stoneHi);
  c.rect(122, 11, 20, 1, ART.stoneShade);
  c.rect(126, 4, 12, 3, ART.stoneShade);
  c.rect(128, 4, 8, 2, ART.timberDark);

  // ivy on the left corner
  leafPatch(c, 28, 128, 6, 12, 16, 881);
  leafPatch(c, 30, 108, 5, 8, 10, 882);

  return { art: c, anchorX: cx, anchorY: 146 };
}

// ── Props ────────────────────────────────────────────────────────────────────

export function drawWell(): BuildingSprite {
  const c = new PixelArt(64, 76);
  // stone ring
  for (let y = 44; y < 68; y++) {
    for (let x = 8; x < 56; x++) {
      const t = (x - 8) / 48;
      let idx = t < 0.15 ? 0 : t < 0.4 ? 1 : t < 0.68 ? 2 : t < 0.88 ? 3 : 4;
      const course = Math.floor((y - 44) / 6);
      const lx = (x - 8 + (course % 2) * 6) % 12;
      if ((y - 44) % 6 === 0 || lx === 0) idx = Math.min(4, idx + 1);
      if (y < 48) idx = Math.max(0, idx - 1);
      c.set(x, y, R.stone[idx]);
    }
  }
  // dark opening
  c.ellipse(32, 44, 20, 5, ART.timberDark);
  c.ellipse(32, 44, 17, 3, ART.stoneDeep);
  // posts
  beam(c, 10, 14, 15, 46, false);
  beam(c, 49, 14, 54, 46, false);
  // roof
  tileRoof(c, { topY: 4, botY: 18, topL: 26, topR: 38, botL: 4, botR: 60, ramp: R.teal, rim: ART.roofTealRim, rowH: 4, tileW: 8 });
  c.rect(24, 2, 16, 3, ART.roofTealLight);
  c.rect(24, 2, 16, 1, ART.roofTealHi);
  c.rect(30, 0, 4, 3, ART.goldLight);
  // cross beam + rope + bucket
  beam(c, 14, 20, 50, 24, true);
  c.rect(31, 24, 2, 14, ART.stoneLight);
  c.rect(28, 38, 8, 7, ART.barkWarm);
  c.rect(28, 38, 8, 1, ART.timberLight);
  c.rect(28, 40, 8, 1, ART.ironMid);
  c.rect(28, 44, 8, 1, ART.ironMid);
  return { art: c, anchorX: 32, anchorY: 68 };
}

export function drawLampPost(): BuildingSprite {
  const c = new PixelArt(32, 88);
  // base
  c.rect(11, 78, 10, 8, ART.ironMid);
  c.rect(11, 78, 10, 1, ART.ironHi);
  c.rect(13, 74, 6, 5, ART.ironMid);
  // post
  for (let y = 26; y < 76; y++) {
    c.set(15, y, ART.ironHi);
    c.set(16, y, ART.ironMid);
    c.set(17, y, ART.timberShade);
  }
  // scroll bracket
  c.rect(15, 24, 10, 2, ART.ironMid);
  c.rect(15, 24, 10, 1, ART.ironHi);
  c.rect(23, 26, 2, 4, ART.ironMid);
  // lantern
  c.rect(20, 30, 8, 2, ART.ironMid);
  c.rect(19, 32, 10, 2, ART.ironHi);
  c.rect(20, 34, 8, 10, ART.windowGlowMid);
  c.rect(21, 35, 6, 7, ART.windowGlowHi);
  c.rect(23, 36, 2, 5, ART.cloudCream);
  c.rect(20, 44, 8, 2, ART.ironMid);
  c.rect(23, 46, 2, 2, ART.ironMid);
  return { art: c, anchorX: 16, anchorY: 86 };
}

export function drawBanner(variant: 'red' | 'teal' = 'red'): BuildingSprite {
  const c = new PixelArt(32, 88);
  const ramp = variant === 'red' ? R.red : R.tealCloth;
  // pole
  for (let y = 6; y < 86; y++) {
    c.set(15, y, ART.timberLight);
    c.set(16, y, ART.barkWarm);
    c.set(17, y, ART.timberDark);
  }
  c.rect(13, 4, 6, 4, ART.goldLight);
  c.rect(14, 2, 4, 2, ART.goldHi);
  // crossbar
  c.rect(6, 12, 20, 2, ART.timberLight);
  c.rect(6, 13, 20, 1, ART.timberDark);
  // cloth
  for (let y = 14; y < 58; y++) {
    const sway = Math.round(Math.sin((y - 14) * 0.16) * 1.5);
    const w = 16;
    for (let x = 0; x < w; x++) {
      const t = x / (w - 1);
      let col = t < 0.3 ? ramp[0] : t < 0.72 ? ramp[1] : ramp[2];
      if (y > 52) col = ART.goldShade;
      if (y === 57) col = ART.goldLight;
      c.set(8 + x + sway, y, col);
    }
  }
  // rune glyph
  const gx = 16;
  for (const [dx, dy] of [[0, 22], [0, 23], [0, 24], [0, 25], [0, 26], [1, 23], [2, 24], [1, 25], [-1, 24], [-2, 25], [0, 30], [1, 31], [2, 32], [0, 34], [1, 33]] as [number, number][]) {
    c.set(gx + dx, dy, ART.goldHi);
  }
  return { art: c, anchorX: 16, anchorY: 86 };
}

export function drawSignpost(): BuildingSprite {
  const c = new PixelArt(48, 64);
  for (let y = 10; y < 62; y++) {
    c.set(22, y, ART.timberLight);
    c.set(23, y, ART.barkWarm);
    c.set(24, y, ART.timberDark);
  }
  // arrow boards
  const board = (x: number, y: number, w: number, dir: 1 | -1) => {
    c.rect(x, y, w, 9, ART.timberDark);
    c.rect(x + 1, y + 1, w - 2, 7, ART.timberLight);
    c.rect(x + 1, y + 1, w - 2, 1, ART.timberHi);
    c.rect(x + 1, y + 6, w - 2, 2, ART.barkWarm);
    const tip = dir === 1 ? x + w : x - 4;
    for (let k = 0; k < 5; k++) {
      c.rect(tip + (dir === 1 ? k : -k), y + 1 + k, 1, 7 - k * 2, ART.timberLight);
    }
    // glyph marks
    for (let k = 0; k < 3; k++) c.rect(x + 4 + k * 5, y + 3, 3, 3, ART.timberDark);
  };
  board(8, 14, 22, 1);
  board(18, 26, 22, -1);
  board(6, 38, 20, 1);
  return { art: c, anchorX: 24, anchorY: 62 };
}

export function drawBench(): BuildingSprite {
  const c = new PixelArt(48, 32);
  c.rect(4, 10, 40, 3, ART.timberLight);
  c.rect(4, 10, 40, 1, ART.timberHi);
  c.rect(4, 13, 40, 2, ART.barkWarm);
  c.rect(4, 18, 40, 3, ART.timberLight);
  c.rect(4, 18, 40, 1, ART.timberHi);
  c.rect(4, 21, 40, 3, ART.barkWarm);
  c.rect(4, 24, 40, 1, ART.timberDark);
  for (const x of [7, 38]) {
    c.rect(x, 14, 3, 16, ART.timberMid);
    c.rect(x, 14, 1, 16, ART.timberLight);
    c.rect(x, 28, 3, 2, ART.timberDark);
  }
  return { art: c, anchorX: 24, anchorY: 30 };
}

export function drawBarrels(): BuildingSprite {
  const c = new PixelArt(56, 48);
  const barrel = (x: number, y: number, w: number, h: number) => {
    c.rect(x, y, w, h, ART.barkWarm);
    c.rect(x, y, Math.max(2, Math.floor(w / 3)), h, ART.timberLight);
    c.rect(x + w - Math.max(2, Math.floor(w / 3)), y, Math.max(2, Math.floor(w / 3)), h, ART.timberShade);
    c.rect(x, y, w, 1, ART.timberHi);
    c.rect(x, y + 3, w, 1, ART.ironMid);
    c.rect(x, y + h - 4, w, 1, ART.ironMid);
  };
  barrel(4, 20, 16, 24);
  barrel(22, 24, 14, 20);
  // crate
  c.rect(34, 22, 18, 22, ART.timberDark);
  c.rect(35, 23, 16, 20, ART.timberLight);
  c.rect(35, 23, 16, 1, ART.timberHi);
  c.rect(35, 32, 16, 1, ART.barkWarm);
  c.line(35, 23, 50, 42, ART.barkWarm, 1);
  c.line(50, 23, 35, 42, ART.barkWarm, 1);
  return { art: c, anchorX: 28, anchorY: 46 };
}

export function drawFlowerBed(): BuildingSprite {
  const c = new PixelArt(64, 32);
  // stone edging
  for (let x = 4; x < 60; x++) {
    const t = (x - 4) / 56;
    c.set(x, 22, t < 0.5 ? ART.stoneLight : ART.stoneMid);
    c.set(x, 23, ART.stoneMid);
    c.set(x, 24, ART.stoneShade);
    c.set(x, 25, ART.stoneShade);
    if (x % 9 === 0) c.set(x, 23, ART.stoneShade);
  }
  // foliage + flowers
  const rnd = mulberry32(41);
  for (let i = 0; i < 70; i++) {
    const x = 6 + Math.floor(rnd() * 52);
    const y = 12 + Math.floor(rnd() * 10);
    const r = rnd();
    c.set(x, y, r > 0.6 ? ART.leafSun : r > 0.3 ? ART.leafMoss : ART.leafMid);
    if (r > 0.82) c.set(x, y - 1, r > 0.93 ? ART.clothRedMid : r > 0.87 ? ART.goldLight : ART.cloudCream);
  }
  return { art: c, anchorX: 32, anchorY: 26 };
}

export function drawFence(): BuildingSprite {
  const c = new PixelArt(64, 32);
  for (let x = 2; x < 62; x += 10) {
    c.rect(x, 6, 4, 24, ART.timberMid);
    c.rect(x, 6, 1, 24, ART.timberLight);
    c.rect(x + 3, 6, 1, 24, ART.timberDark);
    c.rect(x, 4, 4, 2, ART.timberHi);
  }
  c.rect(0, 12, 64, 3, ART.timberLight);
  c.rect(0, 12, 64, 1, ART.timberHi);
  c.rect(0, 14, 64, 1, ART.timberDark);
  c.rect(0, 22, 64, 3, ART.barkWarm);
  c.rect(0, 22, 64, 1, ART.timberLight);
  c.rect(0, 24, 64, 1, ART.timberDark);
  return { art: c, anchorX: 32, anchorY: 30 };
}

export function drawRuneStone(): BuildingSprite {
  const c = new PixelArt(40, 64);
  fillPolyFn(c, [[10, 60], [8, 30], [14, 10], [24, 6], [31, 16], [32, 40], [30, 60]], (x, y) => {
    const t = (x - 8) / 24;
    let idx = t < 0.25 ? 0 : t < 0.5 ? 1 : t < 0.75 ? 2 : 3;
    if (hash(x >> 1, y >> 1, 91) > 0.8) idx = Math.max(0, idx - 1);
    return R.stone[idx];
  });
  // rune glyph (cyan glow)
  for (const [dx, dy] of [[19, 18], [19, 19], [19, 20], [19, 21], [19, 22], [19, 23], [19, 24], [20, 20], [21, 21], [22, 22], [18, 21], [17, 22], [20, 26], [21, 27], [19, 28], [18, 29]] as [number, number][]) {
    c.set(dx, dy, ART.runeCyan);
  }
  for (const [dx, dy] of [[19, 17], [19, 25], [16, 22], [22, 21]] as [number, number][]) c.set(dx, dy, ART.foam);
  // moss base
  leafPatch(c, 14, 58, 6, 3, 6, 911, [ART.leafSun, ART.leafMoss, ART.leafMid, ART.leafDeep]);
  return { art: c, anchorX: 20, anchorY: 60 };
}

export function drawChest(): BuildingSprite {
  const c = new PixelArt(40, 36);
  c.rect(6, 14, 28, 18, ART.timberDark);
  c.rect(7, 15, 26, 16, ART.barkWarm);
  c.rect(7, 15, 26, 1, ART.timberLight);
  // lid
  for (let y = 6; y < 15; y++) {
    for (let x = 6; x < 34; x++) {
      const t = (x - 6) / 28;
      c.set(x, y, t < 0.3 ? ART.timberLight : t < 0.7 ? ART.barkWarm : ART.timberShade);
    }
  }
  c.rect(6, 6, 28, 1, ART.timberHi);
  // iron bands + lock
  c.rect(11, 6, 3, 26, ART.ironMid);
  c.rect(26, 6, 3, 26, ART.ironMid);
  c.rect(11, 6, 1, 26, ART.ironHi);
  c.rect(18, 13, 4, 6, ART.goldLight);
  c.rect(19, 15, 2, 2, ART.timberDark);
  return { art: c, anchorX: 20, anchorY: 32 };
}

export function drawCart(): BuildingSprite {
  const c = new PixelArt(72, 52);
  // bed
  c.rect(8, 18, 50, 14, ART.timberDark);
  c.rect(9, 19, 48, 12, ART.barkWarm);
  c.rect(9, 19, 48, 2, ART.timberLight);
  for (let x = 14; x < 56; x += 8) c.rect(x, 21, 1, 10, ART.timberShade);
  // side rails
  c.rect(8, 12, 50, 3, ART.timberLight);
  c.rect(8, 12, 50, 1, ART.timberHi);
  for (let x = 10; x < 58; x += 9) c.rect(x, 12, 2, 8, ART.timberMid);
  // shafts
  c.rect(56, 24, 14, 3, ART.timberLight);
  c.rect(56, 24, 14, 1, ART.timberHi);
  // wheel
  c.circle(26, 38, 11, ART.timberDark);
  c.circle(26, 38, 9, ART.barkWarm);
  c.circle(26, 38, 3, ART.ironMid);
  for (let a = 0; a < 360; a += 45) {
    const r = (a * Math.PI) / 180;
    c.line(26, 38, Math.round(26 + Math.cos(r) * 9), Math.round(38 + Math.sin(r) * 9), ART.timberLight, 1);
  }
  c.circle(26, 38, 11, ART.timberDark);
  c.circle(26, 38, 10, ART.barkWarm);
  c.circle(26, 38, 4, ART.ironMid);
  c.circle(26, 38, 2, ART.goldLight);
  // cargo: sacks
  c.ellipse(40, 16, 8, 6, ART.parchment);
  c.ellipse(40, 16, 6, 4, ART.cloudCream);
  c.ellipse(50, 17, 6, 5, ART.plasterShade);
  return { art: c, anchorX: 36, anchorY: 48 };
}

// ── Windmill ─────────────────────────────────────────────────────────────────

function drawSail(c: PixelArt, hubX: number, hubY: number, angleDeg: number, length: number, clothW: number): void {
  const a = (angleDeg * Math.PI) / 180;
  const dx = Math.cos(a);
  const dy = Math.sin(a);
  const px = -dy;
  const py = dx;
  // stock (timber arm), 2 px thick
  for (let t = 6; t <= length; t++) {
    const ax = Math.round(hubX + dx * t);
    const ay = Math.round(hubY + dy * t);
    c.set(ax, ay, ART.timberDark);
    c.set(Math.round(ax + px), Math.round(ay + py), ART.timberMid);
  }
  // cloth: solid rotated rectangle scanned in screen space (no lattice holes), clean bands along the cloth
  const reach = length + clothW + 4;
  for (let y = Math.floor(hubY - reach); y <= Math.ceil(hubY + reach); y++) {
    for (let x = Math.floor(hubX - reach); x <= Math.ceil(hubX + reach); x++) {
      const rx = x + 0.5 - hubX;
      const ry = y + 0.5 - hubY;
      const u = rx * dx + ry * dy;
      const v = rx * px + ry * py;
      if (u < 18 || u > length - 6 || v < 2 || v > clothW) continue;
      let col: string;
      if (v > clothW - 1.5) col = ART.clothRedMid;
      else if (v > clothW - 3) col = ART.clothRedShade;
      else if ((u - 18) % 16 < 1.4) col = ART.timberMid;
      else if (v < 5) col = ART.clothCream;
      else if (v > clothW - 6) col = ART.plasterShade;
      else col = ART.parchment;
      c.set(x, y, col);
    }
  }
}

export function drawWindmill(): BuildingSprite {
  const c = new PixelArt(230, 310);
  const cx = 115;
  const baseY = 300;

  // stone tower (tapered)
  for (let y = 150; y < baseY; y++) {
    const t = (y - 150) / (baseY - 150);
    const half = Math.round(26 + t * 16);
    const course = Math.floor((y - 150) / 9);
    const cy = (y - 150) % 9;
    for (let x = cx - half; x <= cx + half; x++) {
      const u = (x - (cx - half)) / (2 * half);
      let idx = u < 0.1 ? 0 : u < 0.28 ? 1 : u < 0.52 ? 2 : u < 0.76 ? 3 : u < 0.92 ? 4 : 5;
      const bx = Math.floor((x - (cx - half) + (course % 2) * 8) / 16);
      const lx = (x - (cx - half) + (course % 2) * 8) % 16;
      const r = hash(bx, course, 173);
      if (r > 0.8) idx = Math.max(0, idx - 1);
      else if (r < 0.18) idx = Math.min(5, idx + 1);
      if (cy === 0 || lx === 0) idx = Math.min(5, idx + 1);
      if (cy === 1 && lx > 0) idx = Math.max(0, idx - 1);
      c.set(x, y, R.stone[idx]);
    }
  }
  // base plinth
  stoneWall(c, 78, 288, 152, 304, R.stone, { courseH: 8, blockW: 14, seed: 175 });
  for (let x = 78; x < 152; x++) c.set(x, 288, ART.stoneHi);
  for (let x = 78; x < 152; x++) c.set(x, 303, ART.stoneShade);
  leafPatch(c, 86, 300, 7, 3, 7, 176, [ART.leafSun, ART.leafMoss, ART.leafMid, ART.leafDeep]);
  leafPatch(c, 144, 298, 6, 4, 6, 177, [ART.leafSun, ART.leafMoss, ART.leafMid, ART.leafDeep]);

  // door
  c.rect(102, 246, 26, 44, ART.stoneLight);
  c.rect(102, 246, 26, 2, ART.stoneHi);
  c.rect(102, 246, 2, 44, ART.stoneHi);
  c.rect(126, 246, 2, 44, ART.stoneShade);
  for (let a = 180; a <= 360; a += 8) {
    const r = (a * Math.PI) / 180;
    c.set(Math.round(115 + Math.cos(r) * 11), Math.round(248 + Math.sin(r) * 8), ART.stoneHi);
    c.set(Math.round(115 + Math.cos(r) * 11), Math.round(249 + Math.sin(r) * 8), ART.stoneLight);
  }
  c.rect(106, 250, 18, 40, ART.timberDark);
  for (let y = 252; y < 290; y++) {
    for (let x = 108; x < 124; x++) {
      const plank = Math.floor((x - 108) / 5);
      const edge = (x - 108) % 5 === 0;
      c.set(x, y, edge ? ART.timberDark : plank % 2 === 0 ? ART.barkWarm : ART.timberMid);
    }
  }
  c.rect(108, 258, 16, 2, ART.ironMid);
  c.rect(108, 276, 16, 2, ART.ironMid);
  c.rect(113, 264, 3, 3, ART.goldLight);
  for (let x = 108; x < 124; x++) {
    c.set(x, 289, ART.windowGlowMid);
    c.set(x, 290, ART.windowGlowDeep);
  }

  // windows
  windowBox(c, 109, 196, 12, 16, { shutters: 'none' });
  windowBox(c, 109, 226, 12, 12, { shutters: 'none' });

  // gallery ring
  for (let x = 70; x <= 160; x += 7) {
    c.rect(x, 140, 2, 12, ART.barkWarm);
    c.rect(x, 140, 1, 12, ART.timberLight);
  }
  c.rect(70, 138, 90, 2, ART.timberLight);
  c.rect(70, 138, 90, 1, ART.timberHi);
  c.rect(68, 150, 94, 3, ART.timberLight);
  c.rect(68, 150, 94, 1, ART.timberHi);
  c.rect(68, 153, 94, 3, ART.barkWarm);
  c.rect(68, 156, 94, 1, ART.timberDark);

  // cap: teal dome with shingle rows
  for (let y = 96; y <= 152; y++) {
    const ty = (y - 96) / 56;
    const half = Math.round(Math.sin(Math.min(1, ty * 1.15) * Math.PI * 0.5) * 34);
    for (let x = cx - half; x <= cx + half; x++) {
      const t = (x - (cx - half)) / Math.max(1, 2 * half);
      let idx = t < 0.12 ? 0 : t < 0.34 ? 1 : t < 0.58 ? 2 : t < 0.82 ? 3 : 4;
      const row = Math.floor((y - 96) / 5);
      const ry = (y - 96) % 5;
      const tileW = Math.max(5, Math.round(7 + ty * 4));
      const off = (row % 2) * Math.floor(tileW / 2);
      const tx = (((x - (cx - half) + off) % tileW) + tileW) % tileW;
      if (ry === 0 && tx >= 1 && tx <= 2) idx = Math.max(0, idx - 1);
      if (ry === 4) idx = Math.min(4, idx + 1);
      if (tx === tileW - 1) idx = Math.min(4, idx + 1);
      if (ry === 4 && (tx === 0 || tx === tileW - 1)) {
        c.set(x, y, ART.roofTealShadow);
        continue;
      }
      c.set(x, y, R.teal[idx]);
    }
    if (y > 98) {
      c.set(cx - half, y, ART.roofTealRim);
      c.set(cx - half + 1, y, ART.roofTealHi);
    }
  }
  for (let x = cx - 34; x <= cx + 34; x++) c.set(x, 152, ART.roofTealShadow);
  // finial
  c.rect(cx - 1, 76, 3, 22, ART.goldLight);
  c.rect(cx, 72, 1, 6, ART.goldHi);
  c.rect(cx - 3, 88, 7, 6, ART.gold);
  c.rect(cx - 3, 88, 7, 1, ART.goldHi);
  c.rect(cx - 2, 93, 5, 1, ART.goldShade);

  // sails: four lattice sails in an X, hub at (cx, 132)
  const hubX = cx;
  const hubY = 132;
  for (const ang of [45, 135, 225, 315]) drawSail(c, hubX, hubY, ang, 104, 22);
  // hub boss
  c.circle(hubX, hubY, 9, ART.timberDark);
  c.circle(hubX, hubY, 7, ART.barkWarm);
  c.circle(hubX - 1, hubY - 1, 4, ART.timberLight);
  c.circle(hubX, hubY, 2, ART.ironMid);

  // ivy
  leafPatch(c, 140, 270, 6, 12, 16, 178);
  leafPatch(c, 136, 240, 5, 8, 10, 179);

  return { art: c, anchorX: cx, anchorY: baseY };
}

// ── Cottage ──────────────────────────────────────────────────────────────────

export function drawCottage(): BuildingSprite {
  const c = new PixelArt(168, 150);
  const cx = 84;
  // roof triangle (terracotta)
  fillPolyFn(c, [[4, 74], [84, 12], [164, 74]], (x, y) => {
    const t = (x - 4) / 160;
    const left = x < cx;
    let idx: number;
    if (left) idx = t < 0.2 ? 0 : t < 0.36 ? 1 : t < 0.48 ? 2 : 3;
    else idx = t < 0.6 ? 3 : t < 0.78 ? 4 : 5;
    const row = Math.floor((y - 12) / 5);
    const ry = (y - 12) % 5;
    const tileW = 9;
    const off = (row % 2) * 4;
    const tx = (((x + off) % tileW) + tileW) % tileW;
    if (ry === 0 && tx >= 1 && tx <= 2) idx = Math.max(0, idx - 1);
    if (ry === 4) idx = Math.min(5, idx + 1);
    if (tx === tileW - 1) idx = Math.min(5, idx + 1);
    if (ry === 4 && (tx === 0 || tx === tileW - 1)) return ART.tileShadow;
    return R.terracotta[idx];
  });
  c.line(84, 12, 4, 74, ART.tileHi, 2);
  c.line(84, 12, 164, 74, ART.tileShadow, 2);
  for (let x = 4; x <= 164; x++) c.set(x, 74, ART.tileShadow);
  // gable wall
  fillPolyFn(c, [[24, 70], [84, 26], [144, 70]], (x, y) => {
    const t = (x - 24) / 120;
    let idx = Math.min(4, Math.floor(t * 5));
    if (hash(Math.floor(x / 5), Math.floor(y / 4), 281) > 0.84) idx = Math.max(0, idx - 1);
    return R.plaster[idx];
  });
  plasterWall(c, 20, 70, 148, 116, R.plaster, 283);
  beam(c, 16, 66, 152, 72, true);
  beam(c, 80, 28, 86, 68, false);
  diagBeam(c, 26, 66, 80, 32, 3);
  diagBeam(c, 142, 66, 86, 32, 3);
  windowBox(c, 76, 44, 14, 14, { shutters: 'none' });
  beam(c, 16, 112, 152, 118, true);
  for (const px of [18, 58, 110, 142]) beam(c, px, 70, px + 6, 116, false);
  windowBox(c, 34, 82, 18, 16, { shutters: 'teal', flowerBox: true });
  windowBox(c, 112, 82, 18, 16, { shutters: 'teal', flowerBox: true });
  stoneWall(c, 20, 118, 148, 140, R.stone, { courseH: 8, blockW: 15, seed: 285 });
  for (let x = 20; x < 148; x++) c.set(x, 118, ART.stoneHi);
  for (let x = 20; x < 148; x++) c.set(x, 139, ART.stoneShade);
  leafPatch(c, 28, 136, 7, 3, 7, 286, [ART.leafSun, ART.leafMoss, ART.leafMid, ART.leafDeep]);
  // door
  c.rect(66, 104, 32, 36, ART.stoneLight);
  c.rect(66, 104, 32, 2, ART.stoneHi);
  c.rect(66, 104, 2, 36, ART.stoneHi);
  c.rect(96, 104, 2, 36, ART.stoneShade);
  for (let a = 180; a <= 360; a += 8) {
    const r = (a * Math.PI) / 180;
    c.set(Math.round(82 + Math.cos(r) * 13), Math.round(106 + Math.sin(r) * 9), ART.stoneHi);
    c.set(Math.round(82 + Math.cos(r) * 13), Math.round(107 + Math.sin(r) * 9), ART.stoneLight);
  }
  c.rect(70, 108, 24, 32, ART.timberDark);
  for (let y = 110; y < 140; y++) {
    for (let x = 72; x < 92; x++) {
      const plank = Math.floor((x - 72) / 6);
      const edge = (x - 72) % 6 === 0;
      c.set(x, y, edge ? ART.timberDark : plank % 2 === 0 ? ART.barkWarm : ART.timberMid);
    }
  }
  c.rect(72, 116, 20, 2, ART.ironMid);
  c.rect(72, 130, 20, 2, ART.ironMid);
  c.rect(80, 122, 4, 4, ART.goldLight);
  for (let x = 72; x < 92; x++) {
    c.set(x, 139, ART.windowGlowMid);
    c.set(x, 140, ART.windowGlowDeep);
  }
  tileRoof(c, { topY: 94, botY: 106, topL: 76, topR: 90, botL: 62, botR: 104, ramp: R.terracotta, rim: ART.tileHi, rowH: 4, tileW: 8 });
  c.rect(74, 92, 18, 3, ART.tileLight);
  c.rect(74, 92, 18, 1, ART.tileHi);
  lantern(c, 60, 114, 1);
  lantern(c, 104, 114, 1);
  // chimney
  stoneWall(c, 112, 8, 126, 42, R.stone, { courseH: 7, blockW: 9, seed: 287 });
  c.rect(110, 4, 18, 6, ART.stoneMid);
  c.rect(110, 4, 18, 1, ART.stoneHi);
  c.rect(110, 9, 18, 1, ART.stoneShade);
  c.rect(114, 2, 10, 3, ART.stoneShade);
  c.rect(116, 2, 6, 2, ART.timberDark);
  leafPatch(c, 26, 124, 5, 10, 12, 288);
  return { art: c, anchorX: cx, anchorY: 140 };
}

// ── Workshop ─────────────────────────────────────────────────────────────────

export function drawWorkshop(): BuildingSprite {
  const c = new PixelArt(200, 160);
  const cx = 100;
  // teal roof slope
  tileRoof(c, { topY: 16, botY: 62, topL: 54, topR: 150, botL: 14, botR: 190, ramp: R.teal, rim: ART.roofTealRim, dark: ART.roofTealShadow, rowH: 5, tileW: 10 });
  for (let x = 14; x <= 190; x++) c.set(x, 62, ART.roofTealShadow);
  for (let x = 50; x <= 154; x++) {
    c.set(x, 12, ART.roofTealLight);
    c.set(x, 13, ART.roofTealMid);
    c.set(x, 14, ART.roofTealDeep);
    c.set(x, 15, ART.roofTealShadow);
  }
  for (const fx of [50, 154]) {
    c.rect(fx - 3, 8, 7, 7, ART.goldLight);
    c.rect(fx - 3, 8, 7, 1, ART.goldHi);
    c.rect(fx - 2, 6, 5, 2, ART.goldHi);
  }
  // timber upper wall
  for (let y = 62; y < 118; y++) {
    for (let x = 22; x < 178; x++) {
      const plank = Math.floor((x - 22) / 9);
      const edge = (x - 22) % 9 === 0;
      const t = (x - 22) / 156;
      let col = edge ? ART.timberDark : plank % 2 === 0 ? ART.barkWarm : ART.timberMid;
      if (t < 0.2) col = edge ? ART.timberDark : ART.timberLight;
      if (t > 0.82) col = edge ? ART.timberDark : ART.timberShade;
      c.set(x, y, col);
    }
  }
  beam(c, 18, 58, 182, 64, true);
  beam(c, 16, 112, 184, 119, true);
  for (const px of [20, 74, 126, 172]) beam(c, px, 62, px + 6, 118, false);
  windowBox(c, 36, 76, 22, 18, { shutters: 'red', flowerBox: true });
  windowBox(c, 142, 76, 22, 18, { shutters: 'red', flowerBox: true });
  // stone base
  stoneWall(c, 22, 118, 178, 150, R.stone, { courseH: 8, blockW: 16, seed: 381 });
  for (let x = 22; x < 178; x++) c.set(x, 118, ART.stoneHi);
  for (let x = 22; x < 178; x++) c.set(x, 149, ART.stoneShade);
  // wide barn door with warm forge glow
  c.rect(74, 108, 52, 42, ART.timberDark);
  for (let y = 110; y < 150; y++) {
    for (let x = 76; x < 124; x++) {
      const plank = Math.floor((x - 76) / 8);
      const edge = (x - 76) % 8 === 0;
      let col = edge ? ART.timberDark : plank % 2 === 0 ? ART.barkWarm : ART.timberMid;
      if (x < 82) col = edge ? ART.timberDark : ART.timberLight;
      c.set(x, y, col);
    }
  }
  c.rect(76, 118, 48, 3, ART.ironMid);
  c.rect(76, 138, 48, 3, ART.ironMid);
  c.line(76, 110, 124, 150, ART.timberDark, 2);
  c.line(124, 110, 76, 150, ART.timberDark, 2);
  // forge glow under the door
  for (let x = 78; x < 122; x++) {
    c.set(x, 148, ART.windowGlowMid);
    c.set(x, 149, ART.windowGlowDeep);
  }
  // forge chimney with ember glow
  stoneWall(c, 150, 4, 170, 46, R.stone, { courseH: 7, blockW: 11, seed: 383 });
  c.rect(148, 0, 24, 6, ART.stoneMid);
  c.rect(148, 0, 24, 1, ART.stoneHi);
  c.rect(148, 5, 24, 1, ART.stoneShade);
  c.rect(152, 0, 16, 2, ART.emberOrange);
  c.rect(156, 0, 8, 2, ART.sunGold);
  // hanging tool sign
  c.rect(178, 84, 18, 3, ART.ironMid);
  c.rect(178, 84, 18, 1, ART.ironHi);
  c.rect(192, 84, 2, 8, ART.ironMid);
  c.rect(180, 92, 20, 18, ART.timberDark);
  c.rect(182, 94, 16, 14, ART.timberLight);
  c.rect(184, 96, 12, 10, ART.parchment);
  c.line(186, 104, 194, 98, ART.ironMid, 2);
  c.rect(188, 96, 4, 4, ART.ironMid);
  leafPatch(c, 30, 144, 7, 3, 7, 384, [ART.leafSun, ART.leafMoss, ART.leafMid, ART.leafDeep]);
  leafPatch(c, 170, 140, 6, 4, 6, 385, [ART.leafSun, ART.leafMoss, ART.leafMid, ART.leafDeep]);
  return { art: c, anchorX: cx, anchorY: 150 };
}

// ── Storehouse ───────────────────────────────────────────────────────────────

export function drawStorehouse(): BuildingSprite {
  const c = new PixelArt(220, 164);
  const cx = 110;
  // terracotta roof slope
  tileRoof(c, { topY: 14, botY: 64, topL: 58, topR: 162, botL: 10, botR: 210, ramp: R.terracotta, rim: ART.tileHi, dark: ART.tileShadow, rowH: 5, tileW: 10 });
  for (let x = 10; x <= 210; x++) c.set(x, 64, ART.tileShadow);
  for (let x = 54; x <= 166; x++) {
    c.set(x, 10, ART.tileLight);
    c.set(x, 11, ART.tileMid);
    c.set(x, 12, ART.tileWarm);
    c.set(x, 13, ART.tileShadow);
  }
  // hay loft gable
  fillPolyFn(c, [[88, 64], [110, 40], [132, 64]], (x, y) => {
    const t = (x - 88) / 44;
    const idx = Math.min(4, Math.floor(t * 5));
    return R.plaster[idx];
  });
  beam(c, 86, 62, 134, 66, true);
  windowBox(c, 103, 48, 14, 12, { shutters: 'none' });
  // plaster + timber wall
  plasterWall(c, 20, 64, 200, 118, R.plaster, 481);
  beam(c, 16, 60, 204, 66, true);
  beam(c, 14, 112, 206, 119, true);
  for (const px of [18, 70, 150, 194]) beam(c, px, 64, px + 6, 118, false);
  diagBeam(c, 26, 110, 68, 72, 3);
  diagBeam(c, 194, 110, 152, 72, 3);
  windowBox(c, 36, 78, 20, 16, { shutters: 'teal' });
  windowBox(c, 164, 78, 20, 16, { shutters: 'teal' });
  // stone base
  stoneWall(c, 20, 118, 200, 152, R.stone, { courseH: 8, blockW: 17, seed: 483 });
  for (let x = 20; x < 200; x++) c.set(x, 118, ART.stoneHi);
  for (let x = 20; x < 200; x++) c.set(x, 151, ART.stoneShade);
  // big double doors
  c.rect(78, 104, 64, 48, ART.timberDark);
  for (let y = 106; y < 152; y++) {
    for (let x = 80; x < 140; x++) {
      const plank = Math.floor((x - 80) / 10);
      const edge = (x - 80) % 10 === 0;
      let col = edge ? ART.timberDark : plank % 2 === 0 ? ART.barkWarm : ART.timberMid;
      if (x < 86) col = edge ? ART.timberDark : ART.timberLight;
      if (x > 134) col = edge ? ART.timberDark : ART.timberShade;
      c.set(x, y, col);
    }
  }
  c.rect(80, 114, 60, 3, ART.ironMid);
  c.rect(80, 140, 60, 3, ART.ironMid);
  c.rect(109, 106, 2, 46, ART.timberDark);
  c.rect(104, 124, 4, 4, ART.goldLight);
  c.rect(112, 124, 4, 4, ART.goldLight);
  c.line(80, 106, 110, 152, ART.timberDark, 2);
  c.line(140, 106, 110, 152, ART.timberDark, 2);
  // crates and sacks by the door
  for (const [bx, by, bw, bh] of [[52, 134, 16, 18], [60, 142, 14, 12], [152, 136, 16, 16]] as [number, number, number, number][]) {
    c.rect(bx, by, bw, bh, ART.timberDark);
    c.rect(bx + 1, by + 1, bw - 2, bh - 2, ART.timberLight);
    c.rect(bx + 1, by + 1, bw - 2, 1, ART.timberHi);
    c.line(bx + 1, by + 1, bx + bw - 2, by + bh - 2, ART.barkWarm, 1);
    c.line(bx + bw - 2, by + 1, bx + 1, by + bh - 2, ART.barkWarm, 1);
  }
  c.ellipse(168, 146, 8, 6, ART.parchment);
  c.ellipse(168, 146, 6, 4, ART.cloudCream);
  leafPatch(c, 28, 146, 7, 3, 7, 484, [ART.leafSun, ART.leafMoss, ART.leafMid, ART.leafDeep]);
  return { art: c, anchorX: cx, anchorY: 152 };
}

// ── atlas export ─────────────────────────────────────────────────────────────

export const BUILDING_CELL_W = 256;
export const BUILDING_CELL_H = 224;
export const BUILDING_ATLAS_COLS = 4;
export const BUILDING_ATLAS_ROWS = 6;

export interface BuildingSpec {
  id: string;
  col: number;
  row: number;
  draw: () => BuildingSprite;
}

export const BUILDING_SPRITES: BuildingSpec[] = [
  { id: 'inn', col: 0, row: 0, draw: drawInn },
  { id: 'tower', col: 1, row: 0, draw: drawStoneTower },
  { id: 'elders-house', col: 2, row: 0, draw: drawEldersHouse },
  { id: 'bell-pavilion', col: 3, row: 0, draw: drawBellPavilion },
  { id: 'well', col: 0, row: 1, draw: drawWell },
  { id: 'lamp-post', col: 1, row: 1, draw: drawLampPost },
  { id: 'banner-red', col: 2, row: 1, draw: () => drawBanner('red') },
  { id: 'banner-teal', col: 3, row: 1, draw: () => drawBanner('teal') },
  { id: 'signpost', col: 0, row: 2, draw: drawSignpost },
  { id: 'bench', col: 1, row: 2, draw: drawBench },
  { id: 'barrels', col: 2, row: 2, draw: drawBarrels },
  { id: 'flowerbed', col: 3, row: 2, draw: drawFlowerBed },
  { id: 'fence', col: 0, row: 3, draw: drawFence },
  { id: 'runestone', col: 1, row: 3, draw: drawRuneStone },
  { id: 'chest', col: 2, row: 3, draw: drawChest },
  { id: 'cart', col: 3, row: 3, draw: drawCart },
  { id: 'windmill', col: 0, row: 4, draw: drawWindmill },
  { id: 'cottage', col: 1, row: 4, draw: drawCottage },
  { id: 'workshop', col: 2, row: 4, draw: drawWorkshop },
  { id: 'storehouse', col: 3, row: 4, draw: drawStorehouse },
];

export function buildBuildingAtlas(): { atlas: PixelArt; anchors: Record<string, { ax: number; ay: number }> } {
  const atlas = new PixelArt(BUILDING_CELL_W * BUILDING_ATLAS_COLS, BUILDING_CELL_H * BUILDING_ATLAS_ROWS);
  const anchors: Record<string, { ax: number; ay: number }> = {};
  for (const spec of BUILDING_SPRITES) {
    const s = spec.draw();
    atlas.blit(s.art, spec.col * BUILDING_CELL_W, spec.row * BUILDING_CELL_H);
    anchors[spec.id] = { ax: s.anchorX, ay: s.anchorY };
  }
  return { atlas, anchors };
}

// ── preview helper ───────────────────────────────────────────────────────────

export function previewSheet(sprites: BuildingSprite[], file: string, scale = 2): void {
  const pad = 12;
  const w = sprites.reduce((a, s) => a + s.art.w + pad, pad);
  const h = Math.max(...sprites.map((s) => s.art.h)) + pad * 2;
  const sheet = new PixelArt(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) sheet.set(x, y, ART.midnightIndigo);
  let ox = pad;
  for (const s of sprites) {
    sheet.blit(s.art, ox, pad);
    ox += s.art.w + pad;
  }
  const out = new PixelArt(w * scale, h * scale);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const col = sheet.get(x, y);
    if (!col) continue;
    for (let sy = 0; sy < scale; sy++) for (let sx = 0; sx < scale; sx++) out.set(x * scale + sx, y * scale + sy, col);
  }
  out.save(file);
}

export { mulberry32 };
