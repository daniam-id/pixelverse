import { PixelArt, mulberry32 } from './canvas';
import { ART, bayer } from './palette';

export interface CloudTones {
  hi: string;
  light: string;
  mid: string;
  shade: string;
  deep: string;
  deeper: string;
}

interface Bump {
  cx: number;
  r: number;
  h: number;
}

function makeBumps(seed: number, count: number, w: number, rMin: number, rMax: number, hMin: number, hMax: number): Bump[] {
  const rand = mulberry32(seed);
  const bumps: Bump[] = [];
  const span = w / count;
  for (let i = 0; i < count; i++) {
    const cx = (i + 0.5) * span + (rand() - 0.5) * span * 0.55;
    bumps.push({ cx, r: rMin + rand() * (rMax - rMin), h: hMin + rand() * (hMax - hMin) });
  }
  return bumps;
}

/**
 * Tileable pixel-art cloud bank: heaps of round puffs with flat bottoms, shaded
 * as one union (golden rim on top, cream body, peach mid, violet underside) with
 * ordered dithering between bands, following the moodboard's cloud sea.
 */
export function cloudStrip(
  w: number,
  h: number,
  baseY: number,
  bumps: Bump[],
  tones: CloudTones,
  depth: number,
  opts: { fadeBottom?: number; bandRows?: number; rimRows?: number } = {},
): PixelArt {
  const c = new PixelArt(w, h);
  const palette = [tones.hi, tones.light, tones.mid, tones.shade, tones.deep, tones.deeper];
  const rimRows = opts.rimRows ?? 2;
  const fade = opts.fadeBottom ?? 0;
  for (let x = 0; x < w; x++) {
    let best: { u: number; h: number; hmax: number } | null = null;
    let bestH = 0;
    for (const b of bumps) {
      for (const shift of [-w, 0, w]) {
        const u = (x - (b.cx + shift)) / b.r;
        if (Math.abs(u) < 1) {
          const hh = b.h * Math.sqrt(1 - u * u);
          if (hh > bestH) {
            bestH = hh;
            best = { u, h: hh, hmax: b.h };
          }
        }
      }
    }
    if (!best) continue;
    const top = Math.round(baseY - best.h);
    const bottom = Math.min(h, baseY + depth);
    const span = Math.max(1, bottom - top - rimRows);
    for (let y = Math.max(0, top); y < bottom; y++) {
      const d = y - top;
      let level: number;
      if (d < rimRows) level = 0;
      else {
        level = Math.pow((d - rimRows) / span, 1.45) * (palette.length - 1) + (best.u > 0.1 ? 0.3 : 0) + (best.h < best.hmax * 0.45 ? 0.35 : 0);
      }
      const base = Math.floor(level);
      const frac = level - base;
      const th = bayer(x, y);
      let idx = Math.max(0, Math.min(palette.length - 1, base + (frac > th ? 1 : 0)));
      // violet underside: the last rows of the bank fall into shade
      if (y > bottom - 6) idx = Math.max(idx, palette.length - 2);
      if (y > bottom - 2) idx = palette.length - 1;
      // bottom fade: ordered alpha cut-out so the bank melts into the sea below
      if (fade > 0 && y > bottom - fade) {
        const t = (y - (bottom - fade)) / fade;
        if (t > 0.72 + (bayer(x + 1, y + 2) - 0.5) * 0.5) continue;
      }
      c.set(x, y, palette[idx]);
    }
  }
  return c;
}

export const CLOUD_STRIPS: { id: string; w: number; h: number; build: () => PixelArt }[] = [
  {
    id: 'cloud-horizon',
    w: 1024,
    h: 128,
    build: () =>
      cloudStrip(1024, 128, 74, makeBumps(101, 16, 1024, 34, 52, 10, 22), { hi: ART.cloudSun, light: ART.cloudCream, mid: ART.cloudPeach, shade: ART.cloudPeachDeep, deep: ART.cloudVioletLight, deeper: ART.cloudViolet }, 54, { rimRows: 2 }),
  },
  {
    id: 'cloud-far',
    w: 1024,
    h: 160,
    build: () =>
      cloudStrip(1024, 160, 88, makeBumps(202, 12, 1024, 46, 72, 12, 26), { hi: ART.cloudSun, light: ART.cloudCream, mid: ART.cloudPeach, shade: ART.cloudPeachDeep, deep: ART.cloudVioletLight, deeper: ART.cloudViolet }, 72, { rimRows: 3, fadeBottom: 26 }),
  },
  {
    id: 'cloud-mid',
    w: 1024,
    h: 224,
    build: () =>
      cloudStrip(1024, 224, 118, makeBumps(303, 9, 1024, 62, 96, 18, 36), { hi: ART.cloudSun, light: ART.cloudCream, mid: ART.cloudPeach, shade: ART.cloudPeachDeep, deep: ART.cloudVioletLight, deeper: ART.cloudViolet }, 104, { rimRows: 3, fadeBottom: 34 }),
  },
  {
    id: 'cloud-near',
    w: 1024,
    h: 288,
    build: () =>
      cloudStrip(1024, 288, 150, makeBumps(404, 7, 1024, 84, 128, 28, 52), { hi: ART.cloudSun, light: ART.cloudCream, mid: ART.cloudPeach, shade: ART.cloudPeachDeep, deep: ART.cloudVioletLight, deeper: ART.cloudViolet }, 134, { rimRows: 4, fadeBottom: 44 }),
  },
];

export function buildCloudStrips(): Record<string, PixelArt> {
  const out: Record<string, PixelArt> = {};
  for (const s of CLOUD_STRIPS) out[s.id] = s.build();
  return out;
}

/**
 * Tileable 512x512 pixel-art cloud sea: a periodic dithered field of cream and
 * peach billows with violet troughs and golden crests, plus wrapped puffs with
 * flat bottoms so the sea reads as heaps of clouds from above.
 */
export function buildCloudSeaTile(): PixelArt {
  const W = 512;
  const H = 512;
  const c = new PixelArt(W, H);
  const bands = [ART.cloudViolet, ART.cloudVioletLight, ART.cloudPeachDeep, ART.cloudPeach, ART.cloudCream, ART.cloudCream, ART.cloudSun];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const u = (x / W) * Math.PI * 2;
      const v = (y / H) * Math.PI * 2;
      const n =
        0.5 +
        0.2 * Math.sin(u * 2 + 0.5 * Math.sin(v * 3)) +
        0.16 * Math.sin(v * 3 + 1.3 + 0.4 * Math.sin(u * 2)) +
        0.1 * Math.sin(u * 5 + v * 4 + 0.7) +
        0.06 * Math.sin(u * 9 - v * 7 + 2.1);
      const t = Math.max(0, Math.min(1, (n - 0.12) / 0.52)) * (bands.length - 1);
      const base = Math.floor(t);
      const frac = t - base;
      const idx = Math.max(0, Math.min(bands.length - 1, base + (frac > bayer(x, y) ? 1 : 0)));
      c.set(x, y, bands[idx]);
    }
  }
  const rnd = mulberry32(9091);
  const puffs: { x: number; y: number; r: number }[] = [];
  for (let i = 0; i < 46; i++) {
    puffs.push({ x: rnd() * W, y: rnd() * H, r: 14 + rnd() * 34 });
  }
  puffs.sort((a, b) => a.y - b.y);
  const puffBands = [ART.cloudVioletLight, ART.cloudPeachDeep, ART.cloudPeach, ART.cloudCream, ART.cloudCream, ART.cloudSun];
  for (const p of puffs) {
    for (let dy = -p.r; dy <= p.r * 0.72; dy++) {
      for (let dx = -p.r; dx <= p.r; dx++) {
        const d = Math.sqrt(dx * dx + dy * dy) / p.r;
        if (d > 1 + (hash2(Math.floor(p.x + dx), Math.floor(p.y + dy)) - 0.5) * 0.14) continue;
        const l = (-dx * 0.45 - dy * 0.85) / p.r;
        const t = Math.max(0, Math.min(1, (l + 0.85) / 1.7)) * (puffBands.length - 1);
        const base = Math.floor(t);
        const frac = t - base;
        const px = ((Math.floor(p.x + dx) % W) + W) % W;
        const py = ((Math.floor(p.y + dy) % H) + H) % H;
        const idx = Math.max(0, Math.min(puffBands.length - 1, base + (frac > bayer(px, py) ? 1 : 0)));
        let col = puffBands[idx];
        if (dy > p.r * 0.5) col = ART.cloudVioletLight;
        c.set(px, py, col);
      }
    }
  }
  return c;
}

function hash2(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
