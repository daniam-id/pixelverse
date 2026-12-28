import { PixelArt, mulberry32 } from './canvas';
import { ART, cluster } from './palette';

export interface FoliageRamp {
  shadow: string;
  deep: string;
  mid: string;
  moss: string;
  light: string;
  sun: string;
  hi: string;
  rim: string;
  violet: string;
}

export const BROADLEAF_RAMP: FoliageRamp = {
  shadow: ART.leafShadow,
  deep: ART.leafDeep,
  mid: ART.leafMid,
  moss: ART.leafMoss,
  light: ART.leafLight,
  sun: ART.leafSun,
  hi: ART.leafHi,
  rim: ART.leafRim,
  violet: ART.leafViolet,
};

export const WILLOW_RAMP: FoliageRamp = {
  shadow: ART.leafDeep,
  deep: ART.leafMid,
  mid: ART.leafMoss,
  moss: ART.leafLight,
  light: ART.leafSun,
  sun: ART.leafHi,
  hi: ART.leafWillowHi,
  rim: ART.leafRim,
  violet: ART.leafViolet,
};

export const AUTUMN_RAMP: FoliageRamp = {
  shadow: ART.autumnDeep,
  deep: ART.autumnMid,
  mid: ART.autumnWarm,
  moss: ART.autumnWarm,
  light: ART.autumnLight,
  sun: ART.autumnHi,
  hi: ART.autumnGlow,
  rim: ART.autumnRim,
  violet: ART.autumnViolet,
};

export const PINE_RAMP: FoliageRamp = {
  shadow: ART.pineShadow,
  deep: ART.pineDeep,
  mid: ART.pineMid,
  moss: ART.pineLight,
  light: ART.pineHi,
  sun: ART.leafSun,
  hi: ART.leafHi,
  rim: ART.pineRim,
  violet: ART.pineViolet,
};

export interface Puff {
  x: number;
  y: number;
  r: number;
}

const LIGHT_X = -0.72;
const LIGHT_Y = -0.69;

function hash2(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function rampBands(ramp: FoliageRamp): string[] {
  return [ramp.shadow, ramp.deep, ramp.mid, ramp.moss, ramp.light, ramp.sun, ramp.hi];
}

/**
 * Paint a leafy canopy: the union of round puffs, shaded as one form (light from
 * the top-left, cool violet on the shadow side), flat ramp bands with ordered
 * dithering only in the narrow handover, a warm rim on the lit silhouette edge
 * and small leaf dabs so the outline reads as foliage rather than a circle.
 */
export function drawCanopy(canvas: PixelArt, puffs: Puff[], ramp: FoliageRamp, seed: number, opts: { rim?: boolean; dabs?: number; leafiness?: number } = {}): void {
  const bands = rampBands(ramp);
  const rnd = mulberry32(seed * 7919 + 17);
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of puffs) {
    minX = Math.min(minX, p.x - p.r - 2);
    maxX = Math.max(maxX, p.x + p.r + 2);
    minY = Math.min(minY, p.y - p.r - 2);
    maxY = Math.max(maxY, p.y + p.r + 2);
  }
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const spanX = (maxX - minX) / 2;
  const spanY = (maxY - minY) / 2;
  const leafiness = opts.leafiness ?? 0.1;

  const inside = (x: number, y: number): { cov: number; puff: Puff | null } => {
    let best = -1;
    let bestPuff: Puff | null = null;
    for (const p of puffs) {
      const dx = x + 0.5 - p.x;
      const dy = y + 0.5 - p.y;
      const d = Math.sqrt(dx * dx + dy * dy) / p.r;
      const cov = 1 - d;
      if (cov > best) {
        best = cov;
        bestPuff = p;
      }
    }
    return { cov: best, puff: bestPuff };
  };

  const mask = new Map<number, { cov: number; puff: Puff }>();
  for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
    for (let x = Math.floor(minX); x <= Math.ceil(maxX); x++) {
      const { cov, puff } = inside(x, y);
      if (!puff) continue;
      const edge = (hash2(Math.floor(x / 2), Math.floor(y / 2)) - 0.5) * leafiness * 2;
      if (cov > 0.015 + edge) mask.set(y * canvas.w + x, { cov, puff });
    }
  }

  const isIn = (x: number, y: number): boolean => mask.has(y * canvas.w + x);

  for (const [key, { puff }] of mask) {
    const x = key % canvas.w;
    const y = Math.floor(key / canvas.w);
    const dx = (x + 0.5 - puff.x) / puff.r;
    const dy = (y + 0.5 - puff.y) / puff.r;
    const local = dx * LIGHT_X + dy * LIGHT_Y;
    const gx = (x + 0.5 - cx) / Math.max(1, spanX);
    const gy = (y + 0.5 - cy) / Math.max(1, spanY);
    const global = gx * LIGHT_X + gy * LIGHT_Y;
    let l = 0.36 * local + 0.64 * global;
    l += (cluster(x >> 1, y >> 1) - 0.5) * 0.14;
    // bottom of the canopy falls into shade
    l -= Math.max(0, gy) * 0.22;
    // map l in [-1, 1] to band index 0..6
    const t = Math.max(0, Math.min(1, (l + 0.85) / 1.7)) * (bands.length - 1);
    const base = Math.floor(t);
    const frac = t - base;
    const th = 0.5 + (cluster(x, y) - 0.5) * 0.35;
    let idx = base + (frac > th ? 1 : 0);
    idx = Math.max(0, Math.min(bands.length - 1, idx));
    let col = bands[idx];
    // cool violet in the deepest shadow on the right/bottom side
    if (idx <= 1 && global < -0.05 && cluster(x >> 1, y >> 1) < 0.45) col = ramp.violet;
    canvas.set(x, y, col);
  }

  // warm rim on the lit silhouette edge
  if (opts.rim !== false) {
    for (const [key] of mask) {
      const x = key % canvas.w;
      const y = Math.floor(key / canvas.w);
      const gx = (x + 0.5 - cx) / Math.max(1, spanX);
      const gy = (y + 0.5 - cy) / Math.max(1, spanY);
      const global = gx * LIGHT_X + gy * LIGHT_Y;
      if (global < 0.05) continue;
      const lx = Math.round(LIGHT_X * 2);
      const ly = Math.round(LIGHT_Y * 2);
      if (!isIn(x + lx, y + ly) || !isIn(x + lx, y) || !isIn(x, y + ly)) {
        canvas.set(x, y, ramp.rim);
      }
    }
  }

  // leaf dabs: small clusters near the edges in highlight and shadow tones
  const dabs = opts.dabs ?? Math.round((maxX - minX) * 0.5);
  for (let i = 0; i < dabs; i++) {
    const px = Math.floor(minX + rnd() * (maxX - minX));
    const py = Math.floor(minY + rnd() * (maxY - minY));
    const entry = mask.get(py * canvas.w + px);
    if (!entry || entry.cov > 0.42) continue;
    const gx = (px + 0.5 - cx) / Math.max(1, spanX);
    const gy = (py + 0.5 - cy) / Math.max(1, spanY);
    const global = gx * LIGHT_X + gy * LIGHT_Y;
    const lit = global > 0.1;
    const col = lit ? (rnd() < 0.5 ? ramp.hi : ramp.sun) : rnd() < 0.5 ? ramp.deep : ramp.shadow;
    const w = 2 + Math.floor(rnd() * 2);
    const h = 1 + Math.floor(rnd() * 2);
    for (let yy = 0; yy < h; yy++) {
      for (let xx = 0; xx < w; xx++) {
        if (isIn(px + xx, py + yy)) canvas.set(px + xx, py + yy, col);
      }
    }
  }
}

export function drawTrunk(canvas: PixelArt, x: number, baseY: number, topY: number, baseW: number, topW: number, seed: number, lean = 0): void {
  const rnd = mulberry32(seed * 3571 + 11);
  const h = baseY - topY;
  for (let y = topY; y <= baseY; y++) {
    const t = (y - topY) / Math.max(1, h);
    const w = topW + (baseW - topW) * Math.pow(t, 0.8);
    const cx = x + lean * (1 - t);
    const x0 = Math.round(cx - w / 2);
    const x1 = Math.round(cx + w / 2);
    for (let xx = x0; xx <= x1; xx++) {
      const u = (xx - x0) / Math.max(1, x1 - x0);
      let col: string;
      if (u < 0.18) col = ART.barkHi;
      else if (u < 0.42) col = ART.barkLight;
      else if (u < 0.68) col = ART.barkWarm;
      else if (u < 0.88) col = ART.barkMid;
      else col = ART.barkDark;
      if (u > 0.2 && u < 0.8 && hash2(xx, Math.floor(y / 4)) < 0.22) col = u < 0.5 ? ART.barkLight : ART.barkMid;
      canvas.set(xx, y, col);
    }
  }
  // root flare
  for (let i = 0; i < 4; i++) {
    const w = baseW + 4 + i * 3;
    const y = baseY - i;
    for (let xx = Math.round(x - w / 2); xx <= Math.round(x + w / 2); xx++) {
      const u = (xx - (x - w / 2)) / w;
      canvas.set(xx, y, u < 0.3 ? ART.barkLight : u < 0.62 ? ART.barkWarm : ART.barkDark);
    }
  }
  // bark grooves
  for (let i = 0; i < 5; i++) {
    const gx = x + Math.round((rnd() - 0.5) * baseW * 0.6);
    const gy = topY + Math.round(rnd() * h * 0.7);
    const len = 4 + Math.round(rnd() * 8);
    for (let k = 0; k < len; k++) canvas.set(gx, gy + k, ART.barkDark);
  }
}

function drawBranch(canvas: PixelArt, x0: number, y0: number, x1: number, y1: number, thick: number): void {
  canvas.line(x0, y0, x1, y1, ART.barkMid, thick);
  canvas.line(x0 - 1, y0, x1 - 1, y1, ART.barkWarm, Math.max(1, thick - 1));
  canvas.line(x0 + 1, y0, x1 + 1, y1, ART.barkDark, Math.max(1, thick - 2));
}

export function drawBroadleaf(seed: number, ramp: FoliageRamp, shape: 'round' | 'tall' | 'wide' = 'round'): PixelArt {
  const c = new PixelArt(128, 192);
  const rnd = mulberry32(seed * 131 + 7);
  const baseY = 188;
  const trunkTop = shape === 'tall' ? 104 : 112;
  drawTrunk(c, 64, baseY, trunkTop, 18, 9, seed);
  drawBranch(c, 64, trunkTop + 8, 44, trunkTop - 12, 5);
  drawBranch(c, 64, trunkTop + 4, 86, trunkTop - 14, 5);
  drawBranch(c, 64, trunkTop, 64, trunkTop - 22, 4);

  const puffs: Puff[] = [];
  const push = (x: number, y: number, r: number) => puffs.push({ x, y, r });
  if (shape === 'tall') {
    push(64, 46, 34);
    push(46, 60, 26);
    push(82, 60, 26);
    push(54, 30, 24);
    push(76, 32, 24);
    push(64, 74, 28);
    push(36, 46, 20);
    push(92, 46, 20);
    push(64, 16, 18);
    push(44, 20, 15);
    push(84, 20, 15);
    push(30, 74, 16);
    push(98, 74, 16);
    push(64, 96, 22);
    push(46, 92, 16);
    push(82, 92, 16);
  } else if (shape === 'wide') {
    push(64, 62, 34);
    push(38, 70, 28);
    push(90, 70, 28);
    push(52, 42, 26);
    push(78, 42, 26);
    push(64, 88, 26);
    push(24, 56, 20);
    push(104, 56, 20);
    push(64, 26, 20);
    push(40, 30, 17);
    push(88, 30, 17);
    push(16, 80, 16);
    push(112, 80, 16);
    push(44, 100, 18);
    push(84, 100, 18);
    push(64, 108, 18);
  } else {
    push(64, 58, 36);
    push(40, 70, 28);
    push(88, 70, 28);
    push(52, 38, 26);
    push(78, 38, 26);
    push(64, 84, 28);
    push(28, 54, 20);
    push(100, 54, 20);
    push(64, 24, 20);
    push(44, 28, 17);
    push(86, 28, 17);
    push(22, 78, 17);
    push(106, 78, 17);
    push(46, 98, 18);
    push(84, 98, 18);
    push(64, 106, 20);
  }
  // a little jitter so each tree is unique
  for (const p of puffs) {
    p.x += (rnd() - 0.5) * 4;
    p.y += (rnd() - 0.5) * 4;
  }
  drawCanopy(c, puffs, ramp, seed);
  return c;
}

export function drawWillow(seed: number): PixelArt {
  const c = new PixelArt(128, 192);
  const rnd = mulberry32(seed * 733 + 3);
  drawTrunk(c, 64, 188, 108, 18, 10, seed, 2);
  drawBranch(c, 64, 116, 40, 92, 5);
  drawBranch(c, 64, 112, 88, 92, 5);
  const puffs: Puff[] = [
    { x: 64, y: 46, r: 34 },
    { x: 42, y: 58, r: 24 },
    { x: 86, y: 58, r: 24 },
    { x: 54, y: 30, r: 22 },
    { x: 76, y: 30, r: 22 },
    { x: 64, y: 70, r: 26 },
    { x: 30, y: 70, r: 16 },
    { x: 98, y: 70, r: 16 },
  ];
  drawCanopy(c, puffs, WILLOW_RAMP, seed, { dabs: 40 });
  // drooping strands
  for (let i = 0; i < 22; i++) {
    const sx = 16 + Math.round((i / 21) * 96 + (rnd() - 0.5) * 4);
    const top = 66 + Math.round(rnd() * 10);
    const len = 26 + Math.round(rnd() * 34);
    const phase = rnd() * 6.28;
    for (let k = 0; k < len; k++) {
      const y = top + k;
      const sway = Math.round(Math.sin(k * 0.22 + phase) * 2);
      const x = sx + sway;
      const lit = sx < 64;
      let col: string;
      if (k < 3) col = lit ? ART.leafSun : ART.leafMoss;
      else if (k % 5 === 0) col = lit ? ART.leafHi : ART.leafLight;
      else if (k % 3 === 0) col = lit ? ART.leafLight : ART.leafMoss;
      else col = lit ? ART.leafMoss : ART.leafMid;
      c.set(x, y, col);
      if (k % 4 === 1) c.set(x + 1, y, lit ? ART.leafLight : ART.leafDeep);
    }
  }
  return c;
}

export function drawPine(seed: number, variant: 'tall' | 'full' = 'tall'): PixelArt {
  const c = new PixelArt(128, 192);
  const rnd = mulberry32(seed * 911 + 5);
  const baseY = 188;
  drawTrunk(c, 64, baseY, 150, 14, 8, seed);
  const tiers = variant === 'tall' ? 7 : 6;
  const topY = variant === 'tall' ? 10 : 20;
  const bottomY = 164;
  const maxHalf = variant === 'tall' ? 44 : 50;
  const ramp = PINE_RAMP;
  const bands = [ramp.shadow, ramp.deep, ramp.mid, ramp.moss, ramp.light, ramp.sun];
  const tierH = (bottomY - topY) / tiers;
  for (let t = 0; t < tiers; t++) {
    const k = t / (tiers - 1); // 0 bottom .. 1 top
    const jitterY = (rnd() - 0.5) * 4;
    const yTop = bottomY - (bottomY - topY) * (k * 0.9 + 0.1) + jitterY;
    const yBot = yTop + tierH * 1.55;
    const half = maxHalf * (1 - k * 0.84) + 5 + (rnd() - 0.5) * 4;
    const cx = 64 + (rnd() - 0.5) * 4;
    // drooping bough: top edge rises toward the trunk, bottom edge breaks into scalloped bough tips
    for (let dx = -half; dx <= half; dx++) {
      const u = Math.abs(dx) / half;
      const x = Math.round(cx + dx);
      const topEdge = yTop + u * (yBot - yTop) * 0.5;
      // pointed bough tips: a crisp sawtooth along the lower edge instead of a soft wave
      const tip = Math.pow(Math.abs(Math.sin(dx * 0.36 + t * 1.9)), 0.65);
      const scallop = tip * 5.2 + (hash2(Math.floor(x / 3), t) - 0.5) * 2.2;
      const botEdge = yBot - u * (yBot - yTop) * 0.22 + scallop - 3.0;
      const yb = Math.round(botEdge);
      for (let y = Math.round(topEdge); y <= yb; y++) {
        const v = (y - topEdge) / Math.max(1, botEdge - topEdge);
        const lit = dx < 0 ? 0.92 - u * 0.32 : 0.48 - u * 0.52;
        const l = lit * 0.72 + (1 - v) * 0.4 - 0.3 + (cluster(x >> 1, y >> 1) - 0.5) * 0.1;
        const tt = Math.max(0, Math.min(1, (l + 0.55) / 1.1)) * 5;
        const base = Math.floor(tt);
        const frac = tt - base;
        const th = 0.5 + (cluster(x, y) - 0.5) * 0.22;
        const idx = Math.max(0, Math.min(5, base + (frac > th ? 1 : 0)));
        let col = bands[idx];
        // crisp dark underside of the bough and cool violet on the shadow side
        if (y >= yb - 1) col = dx > 0 ? ramp.shadow : ramp.deep;
        else if (v > 0.8) col = dx > 0 ? ramp.violet : ramp.deep;
        else if (idx <= 1 && dx > 0 && cluster(x >> 1, y >> 1) < 0.45) col = ramp.violet;
        c.set(x, y, col);
      }
      // warm rim and highlight on the lit left edge of each bough
      if (dx < 0 && u > 0.25 && u < 0.98) {
        const y = Math.round(topEdge);
        c.set(x, y, ramp.rim);
        if (u < 0.7) c.set(x, y + 1, ramp.hi);
      }
    }
  }
  // tip
  c.rect(63, topY - 4, 2, 6, ART.pineMid);
  c.set(63, topY - 5, ART.leafRim);
  return c;
}

export function drawBush(seed: number): PixelArt {
  const c = new PixelArt(128, 192);
  const rnd = mulberry32(seed * 577 + 9);
  const puffs: Puff[] = [
    { x: 64, y: 168, r: 22 },
    { x: 46, y: 174, r: 16 },
    { x: 82, y: 174, r: 16 },
    { x: 56, y: 156, r: 14 },
    { x: 74, y: 156, r: 14 },
  ];
  for (const p of puffs) {
    p.x += (rnd() - 0.5) * 3;
    p.y += (rnd() - 0.5) * 2;
  }
  drawCanopy(c, puffs, BROADLEAF_RAMP, seed, { dabs: 14 });
  return c;
}

export const TREE_CELL_W = 128;
export const TREE_CELL_H = 192;
export const TREE_ATLAS_COLS = 4;
export const TREE_ATLAS_ROWS = 2;

export interface TreeSpriteSpec {
  id: string;
  col: number;
  row: number;
  draw: () => PixelArt;
}

export const TREE_SPRITES: TreeSpriteSpec[] = [
  { id: 'broadleaf-a', col: 0, row: 0, draw: () => drawBroadleaf(11, BROADLEAF_RAMP, 'round') },
  { id: 'broadleaf-b', col: 1, row: 0, draw: () => drawBroadleaf(23, BROADLEAF_RAMP, 'tall') },
  { id: 'broadleaf-c', col: 2, row: 0, draw: () => drawBroadleaf(37, BROADLEAF_RAMP, 'wide') },
  { id: 'autumn-a', col: 3, row: 0, draw: () => drawBroadleaf(41, AUTUMN_RAMP, 'round') },
  { id: 'willow-a', col: 0, row: 1, draw: () => drawWillow(53) },
  { id: 'pine-a', col: 1, row: 1, draw: () => drawPine(61, 'tall') },
  { id: 'pine-b', col: 2, row: 1, draw: () => drawPine(71, 'full') },
  { id: 'bush-a', col: 3, row: 1, draw: () => drawBush(83) },
];

export function buildTreeAtlas(): PixelArt {
  const atlas = new PixelArt(TREE_CELL_W * TREE_ATLAS_COLS, TREE_CELL_H * TREE_ATLAS_ROWS);
  for (const spec of TREE_SPRITES) {
    atlas.blit(spec.draw(), spec.col * TREE_CELL_W, spec.row * TREE_CELL_H);
  }
  return atlas;
}
