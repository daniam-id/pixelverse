import { PixelArt, mulberry32 } from './canvas';
import { ART, cluster } from './palette';

export interface CloudTones {
  hi: string;
  light: string;
  mid: string;
  shade: string;
  amber: string;
  deep: string;
  deeper: string;
}

export interface Bump {
  cx: number;
  r: number;
  h: number;
}

export interface Bank {
  baseY: number;
  depth: number;
  bumps: Bump[];
  tones: string[];
  baseMin: number;
  baseAmp: number;
  phase: number;
  sideBias: number;
  valleyBias: number;
  gamma: number;
  seed: number;
}

const FRONT_TONES: CloudTones = {
  hi: ART.cloudSun,
  light: ART.cloudCream,
  mid: ART.cloudPeach,
  shade: ART.cloudPeachDeep,
  amber: ART.autumnWarm,
  deep: ART.cloudVioletLight,
  deeper: ART.cloudViolet,
};

const BACK_TONES: CloudTones = {
  hi: ART.cloudSun,
  light: ART.cloudCream,
  mid: ART.cloudPeach,
  shade: ART.cloudPeach,
  amber: ART.cloudPeachDeep,
  deep: ART.autumnWarm,
  deeper: ART.cloudVioletLight,
};

function ramp(t: CloudTones): string[] {
  return [t.hi, t.light, t.light, t.mid, t.shade, t.shade, t.amber, t.amber, t.deep, t.deeper];
}

function hash1(i: number, seed: number): number {
  let h = Math.imul(i, 374761393) + Math.imul(seed, 668265263);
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

function makeBumps(seed: number, count: number, w: number, rMin: number, rMax: number, hMin: number, hMax: number, turrets: boolean): Bump[] {
  const rand = mulberry32(seed);
  const bumps: Bump[] = [];
  const span = w / count;
  for (let i = 0; i < count; i++) {
    const cx = (((i + 0.5) * span + (rand() - 0.5) * span * 0.6) % w + w) % w;
    const r = rMin + rand() * (rMax - rMin);
    const h = hMin + rand() * (hMax - hMin);
    bumps.push({ cx, r, h });
    if (turrets) {
      const extra = 2 + Math.floor(rand() * 2);
      for (let k = 0; k < extra; k++) {
        const tr = r * (0.34 + rand() * 0.3);
        const th = h * (0.5 + rand() * 0.42);
        const tcx = (((cx + (rand() - 0.5) * r * 1.3) % w) + w) % w;
        bumps.push({ cx: tcx, r: tr, h: th });
      }
    }
  }
  return bumps;
}

function baseUndulation(x: number, w: number, min: number, amp: number, phase: number): number {
  const a = (x / w) * Math.PI * 2;
  const n = 0.55 * Math.sin(a * 3 + phase) + 0.3 * Math.sin(a * 5 + phase * 2.1) + 0.15 * Math.sin(a * 8 + phase * 0.7);
  return min + amp * (0.5 + 0.5 * n);
}

function drawBank(c: PixelArt, bank: Bank): void {
  const w = c.w;
  const h = c.h;
  const env = new Float64Array(w);
  for (let x = 0; x < w; x++) {
    let best = baseUndulation(x, w, bank.baseMin, bank.baseAmp, bank.phase);
    for (const b of bank.bumps) {
      for (const shift of [-w, 0, w]) {
        const u = (x + 0.5 - (b.cx + shift)) / b.r;
        if (Math.abs(u) < 1) {
          const hh = b.h * Math.sqrt(1 - u * u);
          if (hh > best) best = hh;
        }
      }
    }
    env[x] = best;
  }
  let maxEnv = 1;
  for (let x = 0; x < w; x++) if (env[x] > maxEnv) maxEnv = env[x];
  const n = bank.tones.length - 1;
  for (let x = 0; x < w; x++) {
    const edgeWobble = (pnoise1((x / w) * 56, 56, bank.seed + 31) - 0.5) * 2.4 * Math.min(1, env[x] / 8);
    const top = Math.round(bank.baseY - env[x] - edgeWobble);
    const bottom = Math.min(h, bank.baseY + bank.depth);
    const span = Math.max(1, bottom - top);
    const slope = (env[(x + 1) % w] - env[(x - 1 + w) % w]) * 0.5;
    const lit = Math.max(-1, Math.min(1, slope * 0.45));
    const valley = (1 - env[x] / maxEnv) * bank.valleyBias;
    const wobble = (pnoise1((x / w) * 12, 12, bank.seed + 17) - 0.5) * 0.9;
    for (let y = Math.max(0, top); y < bottom; y++) {
      const d = y - top;
      const q = d / span;
      let t = Math.pow(q, bank.gamma) * n + valley - lit * bank.sideBias + wobble;
      t = Math.max(0, Math.min(n, t));
      const base = Math.floor(t);
      const frac = t - base;
      const th = 0.5 + (cluster(x, y, w) - 0.5) * 0.4;
      const idx = Math.min(n, base + (frac > th ? 1 : 0));
      c.set(x, y, bank.tones[idx]);
    }
  }
}

/** Draw layered cloud banks (back to front) into a horizontally tileable strip. */
export function cloudStrip(w: number, h: number, banks: Bank[]): PixelArt {
  const c = new PixelArt(w, h);
  for (const bank of banks) drawBank(c, bank);
  return c;
}

interface BankSpec {
  baseY: number;
  depth: number;
  count: number;
  rMin: number;
  rMax: number;
  hMin: number;
  hMax: number;
  baseMin: number;
  baseAmp: number;
  seed: number;
  tones: string[];
  gamma: number;
  sideBias: number;
  valleyBias: number;
  turrets: boolean;
}

function bankStrip(w: number, h: number, specs: BankSpec[], fadeRows: number): PixelArt {
  const c = new PixelArt(w, h);
  for (const s of specs) {
    drawBank(c, {
      baseY: s.baseY,
      depth: s.depth,
      bumps: makeBumps(s.seed, s.count, w, s.rMin, s.rMax, s.hMin, s.hMax, s.turrets),
      tones: s.tones,
      baseMin: s.baseMin,
      baseAmp: s.baseAmp,
      phase: s.seed * 0.37,
      sideBias: s.sideBias,
      valleyBias: s.valleyBias,
      gamma: s.gamma,
      seed: s.seed,
    });
  }
  if (fadeRows > 0) {
    const y0 = h - fadeRows;
    for (let y = y0; y < h; y++) {
      const t = (y - y0 + 0.5) / fadeRows;
      for (let x = 0; x < w; x++) {
        if ((1 - t) * 1.04 <= 0.5 + (cluster(x, y, w) - 0.5) * 0.3) c.clear(x, y);
      }
    }
  }
  return c;
}

type BankBase = Omit<BankSpec, 'tones' | 'gamma' | 'sideBias' | 'valleyBias' | 'turrets'>;

function stripSpecs(w: number, h: number, back: BankBase, mid: BankBase, front: BankBase, fadeRows: number): PixelArt {
  return bankStrip(
    w,
    h,
    [
      { ...back, tones: ramp(BACK_TONES), gamma: 0.85, sideBias: 1.2, valleyBias: 1.8, turrets: false },
      { ...mid, tones: ramp(FRONT_TONES), gamma: 0.78, sideBias: 1.8, valleyBias: 2.2, turrets: true },
      { ...front, tones: ramp(FRONT_TONES), gamma: 0.75, sideBias: 2.3, valleyBias: 2.6, turrets: true },
    ],
    fadeRows,
  );
}

export const CLOUD_STRIPS: { id: string; w: number; h: number; build: () => PixelArt }[] = [
  {
    id: 'cloud-horizon',
    w: 1024,
    h: 128,
    build: () =>
      stripSpecs(
        1024,
        128,
        { baseY: 54, depth: 38, count: 18, rMin: 22, rMax: 38, hMin: 9, hMax: 19, baseMin: 3, baseAmp: 5, seed: 101 },
        { baseY: 78, depth: 38, count: 14, rMin: 28, rMax: 48, hMin: 12, hMax: 25, baseMin: 4, baseAmp: 6, seed: 111 },
        { baseY: 102, depth: 26, count: 10, rMin: 34, rMax: 58, hMin: 15, hMax: 31, baseMin: 5, baseAmp: 7, seed: 121 },
        8,
      ),
  },
  {
    id: 'cloud-far',
    w: 1024,
    h: 160,
    build: () =>
      stripSpecs(
        1024,
        160,
        { baseY: 66, depth: 48, count: 16, rMin: 28, rMax: 50, hMin: 11, hMax: 24, baseMin: 4, baseAmp: 6, seed: 202 },
        { baseY: 96, depth: 48, count: 12, rMin: 36, rMax: 62, hMin: 15, hMax: 31, baseMin: 5, baseAmp: 8, seed: 212 },
        { baseY: 126, depth: 34, count: 8, rMin: 46, rMax: 78, hMin: 19, hMax: 39, baseMin: 6, baseAmp: 9, seed: 222 },
        10,
      ),
  },
  {
    id: 'cloud-mid',
    w: 1024,
    h: 224,
    build: () =>
      stripSpecs(
        1024,
        224,
        { baseY: 88, depth: 66, count: 13, rMin: 38, rMax: 64, hMin: 15, hMax: 32, baseMin: 5, baseAmp: 8, seed: 303 },
        { baseY: 130, depth: 66, count: 10, rMin: 48, rMax: 82, hMin: 19, hMax: 40, baseMin: 6, baseAmp: 9, seed: 313 },
        { baseY: 172, depth: 52, count: 7, rMin: 60, rMax: 100, hMin: 24, hMax: 50, baseMin: 8, baseAmp: 10, seed: 323 },
        14,
      ),
  },
  {
    id: 'cloud-near',
    w: 1024,
    h: 288,
    build: () =>
      stripSpecs(
        1024,
        288,
        { baseY: 110, depth: 84, count: 11, rMin: 48, rMax: 82, hMin: 19, hMax: 40, baseMin: 6, baseAmp: 10, seed: 404 },
        { baseY: 164, depth: 84, count: 8, rMin: 62, rMax: 102, hMin: 23, hMax: 50, baseMin: 8, baseAmp: 11, seed: 414 },
        { baseY: 218, depth: 70, count: 6, rMin: 78, rMax: 126, hMin: 30, hMax: 62, baseMin: 10, baseAmp: 12, seed: 424 },
        18,
      ),
  },
];

export function buildCloudStrips(): Record<string, PixelArt> {
  const out: Record<string, PixelArt> = {};
  for (const s of CLOUD_STRIPS) out[s.id] = s.build();
  return out;
}

function hash2(ix: number, iy: number, seed: number): number {
  let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function pnoise(x: number, y: number, period: number, seed: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const wrap = (v: number) => ((v % period) + period) % period;
  const xa = wrap(x0);
  const xb = wrap(x0 + 1);
  const ya = wrap(y0);
  const yb = wrap(y0 + 1);
  const a = hash2(xa, ya, seed);
  const b = hash2(xb, ya, seed);
  const cc = hash2(xa, yb, seed);
  const d = hash2(xb, yb, seed);
  return a + (b - a) * sx + (cc - a) * sy + (a - b - cc + d) * sx * sy;
}

interface Billow {
  x: number;
  y: number;
  lobes: { dx: number; dy: number; r: number; h: number }[];
}

/**
 * Tileable 512x512 pixel-art cloud sea: a calm, low-contrast sea of large
 * billows — broad cream/gold crests, soft peach mid-tones and cool violet
 * troughs with wide flat value steps and narrow ordered-dither handovers.
 * No camo patches, no dark navy holes, no tiling seams.
 */
export function buildCloudSeaTile(): PixelArt {
  const W = 512;
  const H = 512;
  const c = new PixelArt(W, H);
  const ramp = [ART.cloudViolet, ART.cloudVioletLight, ART.cloudPeachDeep, ART.cloudPeach, ART.cloudCream, ART.cloudSun];
  const field = new Float64Array(W * H);
  const rows = 3;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const u = x / W;
      const v = y / H;
      const warp = 0.8 * Math.sin(u * Math.PI * 2 + 0.5) + 0.35 * Math.sin(u * Math.PI * 2 * 2 + 1.9);
      const rowWave = 0.5 + 0.5 * Math.cos((v * rows - 0.5) * Math.PI * 2 + warp);
      let n = 0;
      let amp = 0.5;
      let freq = 2;
      let norm = 0;
      for (let o = 0; o < 2; o++) {
        const val = pnoise(u * freq, v * freq, freq, 700 + o * 17);
        n += (1 - Math.abs(2 * val - 1)) * amp;
        norm += amp;
        amp *= 0.5;
        freq *= 2;
      }
      field[y * W + x] = 0.3 + 0.32 * rowWave + 0.06 * (n / norm);
    }
  }
  const rand = mulberry32(9091);
  const billows: Billow[] = [];
  for (let r = 0; r < rows; r++) {
    const rowY = (r + 0.5) * (H / rows);
    for (let i = 0; i < 8; i++) {
      const x = (i + 0.5) * (W / 8) + (rand() - 0.5) * 30;
      const y = rowY + (rand() - 0.5) * 40;
      const lobes: Billow['lobes'] = [];
      const lobeCount = 3 + Math.floor(rand() * 2);
      const baseR = 46 + rand() * 26;
      for (let k = 0; k < lobeCount; k++) {
        const dx = (rand() - 0.5) * baseR * 1.7;
        const dy = (rand() - 0.5) * baseR * 0.7;
        const rr = baseR * (0.6 + rand() * 0.4);
        const hh = 0.72 + rand() * 0.2;
        lobes.push({ dx, dy, r: rr, h: hh });
      }
      billows.push({ x, y, lobes });
    }
  }
  for (let i = 0; i < 10; i++) {
    const baseR = 22 + rand() * 16;
    billows.push({
      x: rand() * W,
      y: rand() * H,
      lobes: [{ dx: 0, dy: 0, r: baseR, h: 0.52 + rand() * 0.16 }],
    });
  }
  for (const b of billows) {
    for (const lobe of b.lobes) {
      const cx = Math.floor(b.x + lobe.dx);
      const cy = Math.floor(b.y + lobe.dy);
      const r = Math.ceil(lobe.r);
      const r2 = lobe.r * lobe.r;
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const d2 = dx * dx + dy * dy;
          if (d2 >= r2) continue;
          const val = lobe.h * Math.pow(1 - d2 / r2, 0.65);
          const px = (((cx + dx) % W) + W) % W;
          const py = (((cy + dy) % H) + H) % H;
          const idx = py * W + px;
          if (val > field[idx]) field[idx] = val;
        }
      }
    }
  }
  const n = ramp.length - 1;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const xm = (x - 1 + W) % W;
      const xp = (x + 1) % W;
      const ym = (y - 1 + H) % H;
      const yp = (y + 1) % H;
      const hC = field[y * W + x];
      const sx = (field[y * W + xp] - field[y * W + xm]) * 0.5;
      const sy = (field[yp * W + x] - field[ym * W + x]) * 0.5;
      const lit = sx * 0.55 + sy * 0.75;
      let b = 0.5 + (hC - 0.5) * 1.45 + lit * 1.25 - (hC < 0.4 ? (0.4 - hC) * 2.5 : 0);
      b = Math.max(0, Math.min(1, b));
      const t = b * n;
      const base = Math.floor(t);
      const frac = t - base;
      const idx = Math.min(n, base + (frac > 0.5 + (cluster(x, y, W, H) - 0.5) * 0.4 ? 1 : 0));
      c.set(x, y, ramp[idx]);
    }
  }
  return c;
}
