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
  [
    '....HHHHMM..',
    '..HHHHHVMMD.',
    '.HHHHHVMMMMD',
    'HHHHHVMMMMMD',
    'HHHHVMMMMMMD',
    '.MMMMVMMMMD.',
    '..MMMMVMMD..',
    '....DDDDD...',
  ],
  [
    '......HHHM.',
    '.....HHHVM.',
    '....HHHVMMD',
    '...HHHVMMMD',
    '..HHHVMMMMD',
    '.HHHVMMMMD.',
    '.HHVMMMMD..',
    'MVVMMMDD...',
    'DDDDD......',
  ],
  [
    'HHHHM......',
    'HHVMMD.....',
    'HVVMMMD....',
    '.HVMMMMD...',
    '..HVMMMMD..',
    '...HVMMMMD.',
    '....HVMMMD.',
    '.....VMMD..',
    '.....DDDD..',
  ],
  [
    '..HHHHMMM..',
    '.HHHHVMMMD.',
    'HHHHVMMMMMD',
    'HHHVMMMMMMD',
    'MVVMMMMMDD.',
    '.MMMMDDDD..',
    '..DDDDD....',
  ],
];

type LeafVariant = 'shade' | 'mid' | 'lit';

function stampLeaf(
  c: TextureCanvas,
  x: number,
  y: number,
  stamp: string[],
  variant: LeafVariant,
  seed: number,
): void {
  const sh = stamp.length;
  const sw = stamp[0].length;
  // drop shadow one pixel down-right
  for (let sy = 0; sy < sh; sy++) {
    for (let sx = 0; sx < sw; sx++) {
      if (stamp[sy][sx] === '.') continue;
      plot(c, x + sx + 1, y + sy + 1, P.deepPine, 0.3, 0.95);
    }
  }
  for (let sy = 0; sy < sh; sy++) {
    for (let sx = 0; sx < sw; sx++) {
      const ch = stamp[sy][sx];
      if (ch === '.') continue;
      let color: number;
      let h: number;
      if (ch === 'H') {
        if (variant === 'lit') {
          color = hash2(x + sx, y + sy, seed + 99) > 0.9 ? P.cloudCream : P.sunlitLeaf;
          h = color === P.cloudCream ? 0.92 : 0.88;
        } else if (variant === 'mid') {
          color = P.moss;
          h = 0.76;
        } else {
          color = P.moss;
          h = 0.66;
        }
      } else if (ch === 'M') {
        color = variant === 'shade' ? P.deepPine : P.moss;
        h = variant === 'shade' ? 0.54 : 0.72;
      } else if (ch === 'V') {
        color = variant === 'lit' ? P.moss : P.deepPine;
        h = 0.78;
      } else {
        color = P.deepPine;
        h = 0.56;
      }
      plot(c, x + sx, y + sy, color, h, color === P.deepPine ? 0.94 : 0.88);
    }
  }
}

export const foliage: Recipe = (c) => {
  const S = c.size;
  const seed = c.seed;
  fill(c, P.deepPine, 0.15, 0.94);
  // 2x2 moss clusters in the gaps so the canopy base is not a flat void
  for (let y = 0; y < S; y += 2) {
    for (let x = 0; x < S; x += 2) {
      if (hash2(x >> 1, y >> 1, seed + 5) > 0.68) {
        for (let dy = 0; dy < 2; dy++) {
          for (let dx = 0; dx < 2; dx++) plot(c, x + dx, y + dy, P.moss, 0.24, 0.94);
        }
      }
    }
  }
  const rnd = mulberry32(seed + 29);

  const pickStamp = () => LEAF_STAMPS[Math.floor(rnd() * LEAF_STAMPS.length)];

  const cells = 4;
  const cellSize = S / cells;
  for (let gy = 0; gy < cells; gy++) {
    for (let gx = 0; gx < cells; gx++) {
      const cx = Math.round(gx * cellSize + cellSize / 2 + (rnd() - 0.5) * 4);
      const cy = Math.round(gy * cellSize + cellSize / 2 + (rnd() - 0.5) * 4);

      // back leaves: lower-right, in shade
      for (let i = 0; i < 2; i++) {
        const ox = Math.round(3 + rnd() * 3);
        const oy = Math.round(3 + rnd() * 3);
        stampLeaf(c, wrap(cx + ox, S), wrap(cy + oy, S), pickStamp(), 'shade', seed + i);
      }
      // mid leaves
      for (let i = 0; i < 3; i++) {
        const ox = Math.round(-1 + rnd() * 4);
        const oy = Math.round(-1 + rnd() * 4);
        stampLeaf(c, wrap(cx + ox, S), wrap(cy + oy, S), pickStamp(), 'mid', seed + 10 + i);
      }
      // front leaves: upper-left, lit
      for (let i = 0; i < 2; i++) {
        const ox = Math.round(-6 + rnd() * 3);
        const oy = Math.round(-6 + rnd() * 3);
        stampLeaf(c, wrap(cx + ox, S), wrap(cy + oy, S), pickStamp(), 'lit', seed + 20 + i);
      }
    }
  }

  // loose leaves in the gaps
  for (let k = 0; k < 5; k++) {
    const x = Math.floor(rnd() * S);
    const y = Math.floor(rnd() * S);
    stampLeaf(c, x, y, pickStamp(), rnd() > 0.45 ? 'lit' : 'mid', seed + 40 + k);
  }

  // small berry clusters
  for (let k = 0; k < 4; k++) {
    const x = Math.floor(rnd() * S);
    const y = Math.floor(rnd() * S);
    plot(c, x + 1, y + 2, P.deepPine, 0.4, 0.94);
    plot(c, x + 2, y + 2, P.deepPine, 0.4, 0.94);
    plot(c, x, y, P.sunGold, 0.92, 0.72);
    plot(c, x + 1, y, P.emberOrange, 0.88, 0.76);
    plot(c, x, y + 1, P.emberOrange, 0.88, 0.76);
    plot(c, x + 1, y + 1, P.sepia, 0.7, 0.86);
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
    const rw = 5 + Math.floor(rnd() * 4);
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
        plot(c, x, y, m < 0.6 ? P.ink : P.shadowStone, 0.12, 0.97);
        continue;
      }

      let color = P.sepia;
      let h = 0.45 + 0.4 * Math.sin((Math.PI * (local + 0.5)) / rw);
      if (local === 0) {
        color = hash2(ridge, y >> 3, rSeed + 1) > 0.25 ? P.weatheredStone : P.warmLimestone;
        h = 0.8;
      } else if (local === 1) {
        color = hash2(ridge, y >> 2, rSeed + 1) > 0.3 ? P.weatheredStone : P.sepia;
        h = 0.84;
      } else if (local === rw - 1) {
        color = P.shadowStone;
        h = 0.42;
      } else if (local === rw - 2) {
        color = hash2(ridge, y >> 2, rSeed + 2) > 0.4 ? P.shadowStone : P.sepia;
        h = 0.5;
      } else {
        const streak = hash2(local >> 1, y >> 2, rSeed + 3);
        if (streak < 0.24) {
          color = P.shadowStone;
          h -= 0.08;
        } else if (streak > 0.8) {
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
        plot(c, x, ny, P.ink, 0.24, 0.97);
        plot(c, x, ny + 1, P.weatheredStone, 0.74, 0.9);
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

  // moss flecks tucked into grooves
  for (let k = 0; k < 6; k++) {
    const ridge = Math.floor(rnd() * ridgeCount);
    const gy = Math.floor(rnd() * S);
    const gx = wrap(Math.round(starts[ridge] + ridgeW[ridge] - waveAt(gy)), S);
    plot(c, gx, gy, P.moss, 0.5, 0.96);
    plot(c, gx, gy + 1, P.deepPine, 0.42, 0.96);
    if (rnd() < 0.5) plot(c, gx + 1, gy, P.sunlitLeaf, 0.56, 0.94);
  }
  c.normalStrength = 2.8;
};
