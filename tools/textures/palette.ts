import {
  PALETTE,
  PALETTE_ENTRIES,
  hexToRgb,
  paletteIndex,
  type PaletteKey,
} from '../../src/game/theme/palette';

export { PALETTE, PALETTE_ENTRIES, hexToRgb, paletteIndex };
export type { PaletteKey };

const PALETTE_KEYS = Object.keys(PALETTE) as PaletteKey[];

export const PALETTE_RGB: ReadonlyArray<readonly [number, number, number]> = PALETTE_KEYS.map((key) =>
  hexToRgb(PALETTE[key]),
);

/** Palette key -> index into PALETTE_RGB (0..24). Recipes draw with these indices only. */
export const P = Object.fromEntries(PALETTE_KEYS.map((key, index) => [key, index])) as Record<
  PaletteKey,
  number
>;

export interface TextureCanvas {
  size: number;
  seed: number;
  /** Palette indices, size * size. */
  albedo: Uint8Array;
  /** Height field 0..1, size * size. */
  height: Float32Array;
  /** Roughness 0..1, size * size. */
  roughness: Float32Array;
  normalStrength: number;
}

export type Recipe = (c: TextureCanvas) => void;

export function createCanvas(size: number, seed: number): TextureCanvas {
  return {
    size,
    seed,
    albedo: new Uint8Array(size * size),
    height: new Float32Array(size * size),
    roughness: new Float32Array(size * size),
    normalStrength: 2,
  };
}

export function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function wrap(v: number, n: number): number {
  return ((v % n) + n) % n;
}

/** Deterministic 2D hash in [0, 1). */
export function hash2(x: number, y: number, seed: number): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Seeded PRNG (mulberry32) for sequential decisions. */
export function mulberry32(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BAYER4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
] as const;

/** 4x4 ordered Bayer threshold in (0, 1). */
export function bayer4(x: number, y: number): number {
  return (BAYER4[wrap(y, 4)][wrap(x, 4)] + 0.5) / 16;
}

/** Tileable value noise: `cellsX` x `cellsY` lattice cells across the tile, smooth interpolation. */
export function tileNoise(
  x: number,
  y: number,
  size: number,
  cellsX: number,
  seed: number,
  cellsY: number = cellsX,
): number {
  const fx = (x / size) * cellsX;
  const fy = (y / size) * cellsY;
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const tx = fx - x0;
  const ty = fy - y0;
  const sx = tx * tx * (3 - 2 * tx);
  const sy = ty * ty * (3 - 2 * ty);
  const h = (ix: number, iy: number) => hash2(wrap(ix, cellsX), wrap(iy, cellsY), seed);
  const a = h(x0, y0);
  const b = h(x0 + 1, y0);
  const c = h(x0, y0 + 1);
  const d = h(x0 + 1, y0 + 1);
  const top = a + (b - a) * sx;
  const bottom = c + (d - c) * sx;
  return top + (bottom - top) * sy;
}

/** Pick a ramp entry for t in [0, 1] with 4x4 ordered dithering (use in falloff bands). */
export function ditherPick(x: number, y: number, ramp: readonly number[], t: number): number {
  const v = clamp01(t) * (ramp.length - 1);
  const base = Math.floor(v);
  const frac = v - base;
  const idx = Math.min(ramp.length - 1, base + (frac > bayer4(x, y) ? 1 : 0));
  return ramp[idx];
}

export function plot(
  c: TextureCanvas,
  x: number,
  y: number,
  color: number,
  height?: number,
  rough?: number,
): void {
  const n = c.size;
  const i = wrap(y, n) * n + wrap(x, n);
  c.albedo[i] = color;
  if (height !== undefined) c.height[i] = height;
  if (rough !== undefined) c.roughness[i] = rough;
}

export function fill(c: TextureCanvas, color: number, height: number, rough: number): void {
  c.albedo.fill(color);
  c.height.fill(height);
  c.roughness.fill(rough);
}

export function ellipse(
  c: TextureCanvas,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: number,
  height?: number,
  rough?: number,
): void {
  const x0 = Math.floor(cx - rx);
  const x1 = Math.ceil(cx + rx);
  const y0 = Math.floor(cy - ry);
  const y1 = Math.ceil(cy + ry);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) plot(c, x, y, color, height, rough);
    }
  }
}

/** Shortest signed distance from b to a on a torus of size n. */
export function wrapDelta(a: number, b: number, n: number): number {
  let d = a - b;
  if (d > n / 2) d -= n;
  else if (d < -n / 2) d += n;
  return d;
}

/** Ordered-dither pick between two palette indices for t in [0, 1]. */
export function dither2(x: number, y: number, a: number, b: number, t: number): number {
  return clamp01(t) > bayer4(x, y) ? b : a;
}

export function hline(
  c: TextureCanvas,
  x0: number,
  y0: number,
  len: number,
  color: number,
  height?: number,
  rough?: number,
): void {
  for (let i = 0; i < len; i++) plot(c, x0 + i, y0, color, height, rough);
}

export function vline(
  c: TextureCanvas,
  x0: number,
  y0: number,
  len: number,
  color: number,
  height?: number,
  rough?: number,
): void {
  for (let i = 0; i < len; i++) plot(c, x0, y0 + i, color, height, rough);
}

export function rect(
  c: TextureCanvas,
  x0: number,
  y0: number,
  w: number,
  h: number,
  color: number,
  height?: number,
  rough?: number,
): void {
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) plot(c, x0 + dx, y0 + dy, color, height, rough);
  }
}

export interface StampCell {
  color: number;
  height?: number;
  rough?: number;
}

export type StampMap = Record<string, number | StampCell>;

/** Draw a pixel-art stamp from string rows; '.' and ' ' are transparent. Wraps around the tile. */
export function stamp(
  c: TextureCanvas,
  x: number,
  y: number,
  rows: readonly string[],
  map: StampMap,
): void {
  for (let sy = 0; sy < rows.length; sy++) {
    const row = rows[sy];
    for (let sx = 0; sx < row.length; sx++) {
      const ch = row[sx];
      if (ch === '.' || ch === ' ') continue;
      const entry = map[ch];
      if (entry === undefined) continue;
      if (typeof entry === 'number') plot(c, x + sx, y + sy, entry);
      else plot(c, x + sx, y + sy, entry.color, entry.height, entry.rough);
    }
  }
}
