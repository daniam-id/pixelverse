import { PixelArt } from './canvas';
import { ART, cluster } from './palette';

export interface RidgeSpec {
  id: string;
  w: number;
  h: number;
  build: () => PixelArt;
}

interface RidgeOpts {
  baseY: number;
  amp: number;
  seed: number;
  snowLine: number;
  snowHi: string;
  snow: string;
  snowShade: string;
  rim: string;
  rock: [string, string, string, string];
  haze: string;
  hazeAmount: number;
  depthScale?: number;
  fadeStart?: number;
}

function hash1(i: number, seed: number): number {
  let h = Math.imul(i, 374761393) + Math.imul(seed, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function hash2(x: number, y: number, seed: number): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function pnoise1(x: number, period: number, seed: number): number {
  const x0 = Math.floor(x);
  const f = x - x0;
  const s = f * f * (3 - 2 * f);
  const wrap = (v: number) => ((v % period) + period) % period;
  const a = hash1(wrap(x0), seed);
  const b = hash1(wrap(x0 + 1), seed);
  return a + (b - a) * s;
}

function ridgeProfile(u: number, seed: number): number {
  const octaves: [number, number][] = [
    [3, 0.4],
    [5, 0.25],
    [9, 0.17],
    [17, 0.11],
    [33, 0.07],
  ];
  let h = 0;
  for (let i = 0; i < octaves.length; i++) {
    const [freq, amp] = octaves[i];
    const n = pnoise1(u * freq, freq, seed + i * 131);
    h += Math.pow(1 - Math.abs(2 * n - 1), 1.35) * amp;
  }
  const jitter = (pnoise1(u * 64, 64, seed + 977) - 0.5) * 0.05 + (pnoise1(u * 128, 128, seed + 991) - 0.5) * 0.03;
  return Math.max(0, Math.min(1, h + jitter));
}

function ridgeStrip(w: number, h: number, opts: RidgeOpts): PixelArt {
  const c = new PixelArt(w, h);
  const profile = new Float64Array(w);
  let pmin = Infinity;
  let pmax = -Infinity;
  for (let x = 0; x < w; x++) {
    const p = ridgeProfile(x / w, opts.seed);
    profile[x] = p;
    if (p < pmin) pmin = p;
    if (p > pmax) pmax = p;
  }
  const tops = new Int32Array(w);
  for (let x = 0; x < w; x++) {
    const t = (profile[x] - pmin) / Math.max(1e-6, pmax - pmin);
    tops[x] = Math.round(opts.baseY - opts.amp * t);
  }
  const snowRamp = [opts.snowHi, opts.snow, opts.snowShade];
  for (let x = 0; x < w; x++) {
    const top = tops[x];
    const slope = (tops[(x + 1) % w] - tops[(x - 1 + w) % w]) * 0.5;
    const lit = Math.max(-1, Math.min(1, -slope / 2.5));
    const heightT = (opts.baseY - top) / opts.amp;
    const snowNoise = pnoise1((x / w) * 24, 24, opts.seed + 555) - 0.5;
    const snowLine = opts.snowLine + snowNoise * 0.12 - lit * 0.16;
    const snowDepth = Math.max(0, (heightT - snowLine) * opts.amp * 0.9 + 4);
    const ravine = pnoise1((x / w) * 28, 28, opts.seed + 888) - 0.5;
    for (let y = top; y < h; y++) {
      const d = y - top;
      let col: string;
      const snowEdge = snowDepth + (cluster(x, y, w) - 0.5) * 5;
      if (snowDepth > 0.5 && d < snowEdge) {
        const sT = (d / Math.max(1, snowDepth)) * 2 + (1 - lit) * 0.8 + (cluster(x, y, w) - 0.5) * 0.6;
        const sBase = Math.floor(sT);
        const sFrac = sT - sBase;
        const sIdx = Math.max(0, Math.min(2, sBase + (sFrac > 0.5 + (cluster(x, y, w) - 0.5) * 0.35 ? 1 : 0)));
        col = snowRamp[sIdx];
        if (d === 0) col = lit > -0.25 ? opts.rim : snowRamp[1];
      } else {
        const depthT = d / Math.max(1, h - top);
        const facet = (pnoise1((x / w) * 40 + y * 0.06, 40, opts.seed + 777) - 0.5) * 0.7 + ravine * 0.6;
        let rT = depthT * (opts.depthScale ?? 3.2) + (1 - lit) * 0.9 + facet * 0.7;
        rT = Math.max(0, Math.min(3, rT));
        const rBase = Math.floor(rT);
        const rFrac = rT - rBase;
        const rIdx = Math.min(3, rBase + (rFrac > 0.5 + (cluster(x, y, w) - 0.5) * 0.35 ? 1 : 0));
        col = opts.rock[rIdx];
        if (d === 0) col = lit > -0.25 ? opts.rim : opts.rock[0];
        else if (d === 1 && lit > 0.15) col = opts.rim;
      }
      const fadeStart = (opts.fadeStart ?? 0.86) * h;
      const fade = (y - fadeStart) / Math.max(1, h - fadeStart);
      if (fade > 0 && fade > hash2(x, y, opts.seed + 4242)) continue;
      if (opts.hazeAmount > 0) {
        const hz = Math.pow((y - top) / Math.max(1, h - top), 1.5) * opts.hazeAmount + Math.max(0, fade) * 0.6;
        if (hz > 0.5 + (cluster(x, y, w) - 0.5) * 0.3) col = opts.haze;
      }
      c.set(x, y, col);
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
        baseY: 94,
        amp: 54,
        seed: 17,
        snowLine: 0.58,
        snowHi: ART.cloudCream,
        snow: ART.cloudSun,
        snowShade: ART.cloudPeach,
        rim: ART.horizonPeach,
        rock: [ART.cloudVioletLight, ART.cloudViolet, ART.cloudVioletMid, ART.cloudVioletDeep],
        haze: ART.cloudPeach,
        hazeAmount: 0.55,
        depthScale: 1.9,
        fadeStart: 0.84,
      }),
  },
  {
    id: 'ridge-mid',
    w: 1024,
    h: 192,
    build: () =>
      ridgeStrip(1024, 192, {
        baseY: 114,
        amp: 60,
        seed: 29,
        snowLine: 0.6,
        snowHi: ART.cloudSun,
        snow: ART.cloudCream,
        snowShade: ART.cloudPeach,
        rim: ART.horizonPeach,
        rock: [ART.cloudViolet, ART.cloudVioletMid, ART.cloudVioletDeep, ART.rockMid],
        haze: ART.horizonPeach,
        hazeAmount: 0.4,
        depthScale: 2.5,
        fadeStart: 0.84,
      }),
  },
  {
    id: 'ridge-near',
    w: 1024,
    h: 160,
    build: () =>
      ridgeStrip(1024, 160, {
        baseY: 106,
        amp: 52,
        seed: 41,
        snowLine: 0.62,
        snowHi: ART.cloudSun,
        snow: ART.cloudPeach,
        snowShade: ART.cloudPeachDeep,
        rim: ART.horizonPeach,
        rock: [ART.cloudVioletMid, ART.rockLight, ART.rockMid, ART.rockDark],
        haze: ART.horizonPeach,
        hazeAmount: 0.38,
        depthScale: 3.0,
        fadeStart: 0.86,
      }),
  },
];

export function buildRidges(): Record<string, PixelArt> {
  const out: Record<string, PixelArt> = {};
  for (const r of RIDGES) out[r.id] = r.build();
  return out;
}
