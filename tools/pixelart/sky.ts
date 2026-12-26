import { PixelArt, mulberry32 } from './canvas';
import { ART, bayer } from './palette';

export const SKY_W = 1024;
export const SKY_H = 256;

interface FlatBand {
  rows: number;
  color: string;
}

/**
 * Vertical colour script, zenith (row 0) to horizon (row 255). Flat bands are
 * separated by narrow ordered-dither handover bands so the sky reads as
 * hand-painted pixel bands instead of a smooth gradient.
 */
const FLAT_BANDS: FlatBand[] = [
  { rows: 40, color: ART.midnightIndigo },
  { rows: 18, color: ART.duskViolet },
  { rows: 12, color: ART.cloudVioletDeep },
  { rows: 10, color: ART.cloudVioletMid },
  { rows: 8, color: ART.cloudViolet },
  { rows: 8, color: ART.cloudVioletLight },
  { rows: 10, color: ART.cloudPeach },
  { rows: 42, color: ART.horizonPeach },
  { rows: 20, color: ART.glowWarm },
  { rows: 16, color: ART.sunGold },
];

const DITHER_ROWS = 8;

function drawGradient(c: PixelArt): void {
  let y = 0;
  for (let i = 0; i < FLAT_BANDS.length; i++) {
    const band = FLAT_BANDS[i];
    for (let k = 0; k < band.rows; k++, y++) {
      for (let x = 0; x < c.w; x++) c.set(x, y, band.color);
    }
    const next = FLAT_BANDS[i + 1];
    if (!next) break;
    for (let k = 0; k < DITHER_ROWS; k++, y++) {
      const t = (k + 0.5) / DITHER_ROWS;
      for (let x = 0; x < c.w; x++) c.set(x, y, t > bayer(x, y) ? next.color : band.color);
    }
  }
}

function drawSunGlow(c: PixelArt): void {
  const cx = 0.25 * c.w;
  const cy = 240;
  const rx = 136;
  const ry = 112;
  for (let y = 0; y < c.h; y++) {
    for (let x = 0; x < c.w; x++) {
      let dx = Math.abs(x + 0.5 - cx);
      if (dx > c.w / 2) dx = c.w - dx;
      const dy = y + 0.5 - cy;
      const d = Math.sqrt((dx / rx) ** 2 + (dy / ry) ** 2);
      if (d >= 1) continue;
      if (Math.pow(1 - d, 1.4) * 1.1 > bayer(x, y)) c.set(x, y, ART.glowWarm);
      if (d < 0.72 && Math.pow(1 - d / 0.72, 1.3) * 1.1 > bayer(x + 1, y + 1)) c.set(x, y, ART.sunGold);
      if (d < 0.46 && Math.pow(1 - d / 0.46, 1.2) * 1.1 > bayer(x + 2, y + 2)) c.set(x, y, ART.cloudSun);
      if (d < 0.26 && Math.pow(1 - d / 0.26, 1.1) * 1.1 > bayer(x + 3, y + 3)) c.set(x, y, ART.cloudCream);
    }
  }
}

function drawStars(c: PixelArt): void {
  const rand = mulberry32(0x57a25);
  const placed = new Set<number>();
  let count = 0;
  while (count < 52) {
    const x = Math.floor(rand() * c.w);
    const y = 8 + Math.floor(rand() * 88);
    const key = y * c.w + x;
    if (placed.has(key)) continue;
    placed.add(key);
    const r = rand();
    const col = r < 0.26 ? ART.cloudCream : r < 0.48 ? ART.cloudSun : r < 0.66 ? ART.autumnRim : r < 0.86 ? ART.cloudVioletLight : ART.cloudViolet;
    c.set(x, y, col);
    if (r < 0.09) {
      c.set((x + 1) % c.w, y, ART.cloudSun);
      c.set((x - 1 + c.w) % c.w, y, ART.cloudSun);
      c.set(x, y - 1, ART.cloudSun);
      c.set(x, y + 1, ART.cloudSun);
    }
    count++;
  }
}

interface StreakBump {
  dx: number;
  r: number;
  h: number;
}

function drawStreak(c: PixelArt, cx: number, baseY: number, width: number, height: number, seed: number): void {
  const rand = mulberry32(seed);
  const bumps: StreakBump[] = [];
  const n = 3 + Math.floor(rand() * 2);
  const span = width / n;
  for (let i = 0; i < n; i++) {
    const dx = (i + 0.5) * span - width / 2 + (rand() - 0.5) * span * 0.35;
    const r = span * (0.55 + rand() * 0.25);
    const edge = i === 0 || i === n - 1 ? 0.82 : 1;
    const h = height * (0.62 + rand() * 0.38) * edge;
    bumps.push({ dx, r, h });
  }
  const ramp = [ART.cloudCream, ART.cloudPeach, ART.cloudPeachDeep];
  const x0 = Math.floor(cx - width / 2 - 4);
  const x1 = Math.ceil(cx + width / 2 + 4);
  for (let x = x0; x <= x1; x++) {
    let env = 0;
    let bestU = 0;
    for (const b of bumps) {
      const u = (x + 0.5 - (cx + b.dx)) / b.r;
      if (Math.abs(u) < 1) {
        const hh = b.h * Math.sqrt(1 - u * u);
        if (hh > env) {
          env = hh;
          bestU = u;
        }
      }
    }
    if (env < 1.2) continue;
    const top = Math.round(baseY - env);
    const spanY = baseY - top;
    if (spanY < 2) continue;
    const wx = ((x % c.w) + c.w) % c.w;
    for (let y = top; y < baseY; y++) {
      const d = y - top;
      let col: string;
      if (d === 0) col = ART.cloudSun;
      else if (d === spanY - 1) col = ART.cloudViolet;
      else if (d === spanY - 2 && spanY >= 4) col = ART.cloudVioletLight;
      else {
        const q = (d - 1) / Math.max(1, spanY - 3);
        const t = q * 3 + Math.max(0, bestU) * 0.8;
        const base = Math.floor(t);
        const frac = t - base;
        const idx = Math.max(0, Math.min(ramp.length - 1, base + (frac > bayer(wx, y) ? 1 : 0)));
        col = ramp[idx];
      }
      c.set(wx, y, col);
    }
  }
}

const STREAKS: { u: number; baseY: number; w: number; h: number; seed: number }[] = [
  { u: 0.07, baseY: 216, w: 124, h: 15, seed: 11 },
  { u: 0.37, baseY: 198, w: 88, h: 11, seed: 23 },
  { u: 0.56, baseY: 224, w: 140, h: 17, seed: 37 },
  { u: 0.8, baseY: 210, w: 112, h: 14, seed: 41 },
  { u: 0.985, baseY: 220, w: 118, h: 15, seed: 53 },
];

/**
 * 1024x256 hand-painted sunset sky plate for the sky dome. Row 0 is the zenith
 * and row 255 is the horizon; the plate wraps horizontally (u = azimuth).
 */
export function buildSkyPlate(): PixelArt {
  const c = new PixelArt(SKY_W, SKY_H);
  drawGradient(c);
  drawSunGlow(c);
  drawStars(c);
  for (const s of STREAKS) drawStreak(c, s.u * SKY_W, s.baseY, s.w, s.h, s.seed);
  return c;
}
