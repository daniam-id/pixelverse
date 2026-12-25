import {
  P,
  fill,
  hash2,
  mulberry32,
  plot,
  wrap,
  type Recipe,
  type TextureCanvas,
} from '../palette';

const LEAF_STAMPS: string[][] = [
  ['.HHMM.', 'HMMMMD', '.MMDD.'],
  ['.HM.', 'HMMD', 'HMMD', '.MMD', '.MD.', '..D.'],
  ['.HHM.', 'HMMMD', '.MMMD', '..MMD', '...D.'],
  ['.MHH.', 'HMMMD', 'MMMD.', 'MMD..', '.D...'],
  ['...H.', '..HMD', '.HMMD', 'HMMMD', '.MMD.'],
  ['.H...', 'HMH..', 'MMMD.', 'MMMD.', '.MD..'],
  ['.HHMMM.', 'HMMMMMD', '.MMMMDD', '..DDD..'],
];

function stampLeaf(
  c: TextureCanvas,
  x: number,
  y: number,
  stamp: string[],
  lit: boolean,
  seed: number,
): void {
  const sh = stamp.length;
  const sw = stamp[0].length;
  for (let sy = 0; sy < sh; sy++) {
    for (let sx = 0; sx < sw; sx++) {
      if (stamp[sy][sx] === '.') continue;
      plot(c, x + sx + 1, y + sy + 1, P.deepPine, 0.36, 0.94);
    }
  }
  for (let sy = 0; sy < sh; sy++) {
    for (let sx = 0; sx < sw; sx++) {
      const ch = stamp[sy][sx];
      if (ch === '.') continue;
      let color: number;
      let h: number;
      if (ch === 'H') {
        color = lit ? P.sunlitLeaf : P.moss;
        h = lit ? 0.88 : 0.72;
        if (lit && hash2(x + sx, y + sy, seed + 99) > 0.95) {
          color = P.cloudCream;
          h = 0.92;
        }
      } else if (ch === 'M') {
        color = P.moss;
        h = 0.76;
      } else {
        color = P.deepPine;
        h = 0.6;
      }
      plot(c, x + sx, y + sy, color, h, 0.88);
    }
  }
}

export const foliage: Recipe = (c) => {
  const S = c.size;
  const seed = c.seed;
  fill(c, P.deepPine, 0.15, 0.94);
  const rnd = mulberry32(seed + 29);

  const pickStamp = () => LEAF_STAMPS[Math.floor(rnd() * LEAF_STAMPS.length)];

  const cells = 4;
  const cellSize = S / cells;
  for (let gy = 0; gy < cells; gy++) {
    for (let gx = 0; gx < cells; gx++) {
      const cx = Math.round(gx * cellSize + cellSize / 2 + (rnd() - 0.5) * 5);
      const cy = Math.round(gy * cellSize + cellSize / 2 + (rnd() - 0.5) * 5);

      // back leaves: lower-right, in shade
      for (let i = 0; i < 4; i++) {
        const ox = Math.round(1 + rnd() * 5);
        const oy = Math.round(1 + rnd() * 5);
        stampLeaf(c, wrap(cx + ox, S), wrap(cy + oy, S), pickStamp(), false, seed + i);
      }
      // mid leaves
      for (let i = 0; i < 4; i++) {
        const ox = Math.round(-2 + rnd() * 5);
        const oy = Math.round(-2 + rnd() * 5);
        stampLeaf(c, wrap(cx + ox, S), wrap(cy + oy, S), pickStamp(), true, seed + 10 + i);
      }
      // front leaves: upper-left, lit
      for (let i = 0; i < 4; i++) {
        const ox = Math.round(-6 + rnd() * 4);
        const oy = Math.round(-6 + rnd() * 4);
        stampLeaf(c, wrap(cx + ox, S), wrap(cy + oy, S), pickStamp(), true, seed + 20 + i);
      }
    }
  }

  // loose leaves in the gaps
  for (let k = 0; k < 10; k++) {
    const x = Math.floor(rnd() * S);
    const y = Math.floor(rnd() * S);
    stampLeaf(c, x, y, pickStamp(), rnd() > 0.4, seed + 40 + k);
  }
  c.normalStrength = 2.6;
};

export const bark: Recipe = (c) => {
  const S = c.size;
  const seed = c.seed;
  const rnd = mulberry32(seed + 37);

  const ridgeCount = 8;
  const ridgeW: number[] = [];
  const grooveW: number[] = [];
  let total = 0;
  for (let i = 0; i < ridgeCount; i++) {
    const rw = 5 + Math.floor(rnd() * 5);
    const gw = 1 + Math.floor(rnd() * 2);
    ridgeW.push(rw);
    grooveW.push(gw);
    total += rw + gw;
  }
  let diff = S - total;
  let guard = 0;
  while (diff !== 0 && guard < 1000) {
    const i = guard % ridgeCount;
    if (diff > 0) {
      ridgeW[i]++;
      diff--;
    } else if (ridgeW[i] > 5) {
      ridgeW[i]--;
      diff++;
    }
    guard++;
  }
  const starts: number[] = [];
  let cursor = 0;
  for (let i = 0; i < ridgeCount; i++) {
    starts.push(cursor);
    cursor += ridgeW[i] + grooveW[i];
  }

  const p1 = rnd() * Math.PI * 2;
  const p2 = rnd() * Math.PI * 2;
  const p3 = rnd() * Math.PI * 2;
  const ridgeSeed: number[] = [];
  for (let i = 0; i < ridgeCount; i++) ridgeSeed.push(Math.floor(rnd() * 1e9));

  const waveAt = (y: number) =>
    Math.round(
      1.8 * Math.sin((2 * Math.PI * 1 * y) / S + p1) +
        1.0 * Math.sin((2 * Math.PI * 2 * y) / S + p2) +
        0.5 * Math.sin((2 * Math.PI * 3 * y) / S + p3),
    );

  for (let y = 0; y < S; y++) {
    const wave = waveAt(y);
    for (let x = 0; x < S; x++) {
      const u = wrap(x + wave, S);
      let ridge = ridgeCount - 1;
      for (let i = 0; i < ridgeCount; i++) {
        if (u >= starts[i] && u < starts[i] + ridgeW[i] + grooveW[i]) {
          ridge = i;
          break;
        }
      }
      const local = u - starts[ridge];
      const rw = ridgeW[ridge];
      const rSeed = ridgeSeed[ridge];

      if (local >= rw) {
        const m = hash2(x, y, seed + 3);
        plot(c, x, y, m < 0.6 ? P.ink : P.shadowStone, 0.12, 0.96);
        continue;
      }

      let color = P.sepia;
      let h = 0.45 + 0.4 * Math.sin((Math.PI * (local + 0.5)) / rw);
      if (local === 0) {
        color = P.weatheredStone;
        h = 0.78;
      } else if (local === 1) {
        color = hash2(ridge, y >> 2, rSeed + 1) > 0.3 ? P.weatheredStone : P.sepia;
        h = 0.82;
      } else if (local === rw - 1) {
        color = P.shadowStone;
        h = 0.42;
      } else if (local === rw - 2) {
        color = hash2(ridge, y >> 2, rSeed + 2) > 0.4 ? P.shadowStone : P.sepia;
        h = 0.5;
      } else {
        const streak = hash2(local >> 1, y >> 2, rSeed + 3);
        if (streak < 0.22) {
          color = P.shadowStone;
          h -= 0.08;
        } else if (streak > 0.82) {
          color = P.weatheredStone;
          h += 0.06;
        }
      }
      plot(c, x, y, color, h, 0.93);
    }
  }

  // horizontal notches across ridges
  for (let i = 0; i < ridgeCount; i++) {
    const notches = 2 + Math.floor(rnd() * 2);
    for (let k = 0; k < notches; k++) {
      const ny = Math.floor(rnd() * S);
      const rw = ridgeW[i];
      const x0 = starts[i];
      const wave = waveAt(ny);
      for (let local = 1; local < rw - 1; local++) {
        const x = wrap(Math.round(x0 + local - wave), S);
        plot(c, x, ny, P.ink, 0.26, 0.96);
        plot(c, x, ny + 1, P.weatheredStone, 0.72, 0.9);
      }
    }
  }

  // knots
  for (let k = 0; k < 2; k++) {
    const cx = Math.floor(rnd() * S);
    const cy = Math.floor(rnd() * S);
    for (let dy = -5; dy <= 5; dy++) {
      for (let dx = -6; dx <= 6; dx++) {
        const d = Math.hypot(dx, dy * 1.3);
        if (d < 1.2) plot(c, cx + dx, cy + dy, P.ink, 0.86, 0.9);
        else if (d < 2.2) plot(c, cx + dx, cy + dy, P.shadowStone, 0.8, 0.9);
        else if (d < 3.2) plot(c, cx + dx, cy + dy, P.sepia, 0.72, 0.9);
        else if (d < 4.2) {
          const lit = dx + dy < 0;
          plot(c, cx + dx, cy + dy, lit ? P.weatheredStone : P.shadowStone, lit ? 0.78 : 0.5, 0.92);
        }
      }
    }
  }
  c.normalStrength = 2.8;
};
