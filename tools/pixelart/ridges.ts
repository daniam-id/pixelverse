import { PixelArt, mulberry32 } from './canvas';
import { ART, bayer, mix } from './palette';

export interface RidgeSpec {
  id: string;
  w: number;
  h: number;
  build: () => PixelArt;
}

function ridgeStrip(
  w: number,
  h: number,
  opts: { baseY: number; amp: number; top: string; body: string; low: string; rim: string; treeLine?: boolean; seed: number },
): PixelArt {
  const c = new PixelArt(w, h);
  const rnd = mulberry32(opts.seed);
  const p1 = rnd() * 6.28;
  const p2 = rnd() * 6.28;
  const p3 = rnd() * 6.28;
  const line = (x: number): number => {
    const u = (x / w) * Math.PI * 2;
    const v = 0.55 * Math.sin(u * 2 + p1) + 0.3 * Math.sin(u * 5 + p2) + 0.15 * Math.sin(u * 11 + p3);
    return Math.round(opts.baseY - opts.amp * (v * 0.5 + 0.5));
  };
  for (let x = 0; x < w; x++) {
    const top = line(x);
    const slope = line(x + 2) - line(x - 2);
    const fillBottom = Math.min(h, top + 70);
    for (let y = Math.max(0, top); y < fillBottom + 14; y++) {
      const d = y - top;
      if (y >= fillBottom) {
        const t = (y - fillBottom) / 14;
        if (t > bayer(x + 1, y + 2)) continue;
      }
      let col: string;
      if (d < 2) col = opts.rim;
      else if (d < 7) col = opts.top;
      else {
        const t = Math.min(1, (d - 7) / 40);
        col = t > bayer(x, y) ? opts.low : opts.body;
      }
      if (slope < -1 && d > 2 && d < 22 && bayer(x + 1, y) < 0.28) col = opts.top;
      c.set(x, y, col);
    }
  }
  if (opts.treeLine) {
    let x = 8;
    while (x < w - 8) {
      const th = 5 + Math.floor(rnd() * 6);
      const base = line(x) + 2;
      for (let k = 0; k < th; k++) {
        const half = Math.max(0, Math.round((k / th) * 2.4));
        for (let dx = -half; dx <= half; dx++) {
          const col = k > th - 2 ? opts.rim : dx < 0 ? opts.body : opts.low;
          c.set(x + dx, base - k, col);
        }
      }
      x += 10 + Math.floor(rnd() * 18);
    }
  }
  return c;
}

export const RIDGES: RidgeSpec[] = [
  {
    id: 'ridge-far',
    w: 1024,
    h: 160,
    build: () =>
      ridgeStrip(1024, 160, {
        baseY: 88,
        amp: 46,
        top: mix(ART.rockLight, ART.horizonPeach, 0.66),
        body: mix(ART.rockMid, ART.horizonPeach, 0.64),
        low: mix(ART.rockDark, ART.horizonPeach, 0.66),
        rim: mix(ART.cloudSun, ART.horizonPeach, 0.45),
        seed: 17,
      }),
  },
  {
    id: 'ridge-mid',
    w: 1024,
    h: 192,
    build: () =>
      ridgeStrip(1024, 192, {
        baseY: 104,
        amp: 52,
        top: mix(ART.rockLight, ART.horizonPeach, 0.36),
        body: mix(ART.rockMid, ART.horizonPeach, 0.3),
        low: mix(ART.rockDark, ART.horizonPeach, 0.34),
        rim: mix(ART.cloudSun, ART.horizonPeach, 0.3),
        seed: 29,
      }),
  },
  {
    id: 'ridge-near',
    w: 1024,
    h: 160,
    build: () =>
      ridgeStrip(1024, 160, {
        baseY: 96,
        amp: 44,
        top: mix(ART.rockLight, ART.horizonPeach, 0.24),
        body: mix(ART.rockMid, ART.horizonPeach, 0.18),
        low: mix(ART.rockDark, ART.horizonPeach, 0.22),
        rim: mix(ART.cloudSun, ART.horizonPeach, 0.22),
        seed: 41,
      }),
  },
];

export function buildRidges(): Record<string, PixelArt> {
  const out: Record<string, PixelArt> = {};
  for (const r of RIDGES) out[r.id] = r.build();
  return out;
}
