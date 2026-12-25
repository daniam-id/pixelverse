import {
  P,
  bayer4,
  clamp01,
  ditherPick,
  hash2,
  mulberry32,
  plot,
  tileNoise,
  wrap,
  type Recipe,
} from '../palette';

export const parchment: Recipe = (c) => {
  const S = c.size;
  const seed = c.seed;
  const rnd = mulberry32(seed + 19);

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const n = tileNoise(x, y, S, 3, seed + 1) * 0.7 + tileNoise(x, y, S, 6, seed + 2) * 0.3;
      let color = P.parchment;
      if (n < 0.3) color = P.warmLimestone;
      else if (n < 0.34) color = bayer4(x, y) < (n - 0.3) / 0.04 ? P.parchment : P.warmLimestone;
      else if (n > 0.7) color = P.cloudCream;
      else if (n > 0.66) color = bayer4(x, y) < (n - 0.66) / 0.04 ? P.cloudCream : P.parchment;
      plot(c, x, y, color, 0.5 + (n - 0.5) * 0.05, 0.86 + (n - 0.5) * 0.04);
    }
  }

  // fibers: short strokes in lighter and darker tones
  for (let k = 0; k < 18; k++) {
    const x = Math.floor(rnd() * S);
    const y = Math.floor(rnd() * S);
    const len = 2 + Math.floor(rnd() * 3);
    const horizontal = rnd() > 0.4;
    const light = rnd() > 0.4;
    const color = light ? P.cloudCream : P.warmLimestone;
    for (let i = 0; i < len; i++) {
      plot(c, horizontal ? x + i : x, horizontal ? y : y + i, color, light ? 0.54 : 0.46, 0.88);
    }
  }
  // sepia flecks
  for (let k = 0; k < 3; k++) {
    const x = Math.floor(rnd() * S);
    const y = Math.floor(rnd() * S);
    plot(c, x, y, P.sepia, 0.44, 0.9);
  }

  // deckled tone: irregular aged patches near the edges
  for (let k = 0; k < 4; k++) {
    const edge = Math.floor(rnd() * 4);
    const along = Math.floor(rnd() * S);
    const cx = edge === 0 ? along : edge === 1 ? along : edge === 2 ? 1 : S - 2;
    const cy = edge === 0 ? 1 : edge === 1 ? S - 2 : along;
    const r = 2 + rnd() * 1.5;
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        const d = Math.hypot(dx, dy) + (hash2(cx + dx, cy + dy, seed + 61) - 0.5) * 1.2;
        if (d < r) plot(c, cx + dx, cy + dy, P.warmLimestone, 0.46, 0.9);
      }
    }
  }
  c.normalStrength = 4.0;
};

export const windowGlow: Recipe = (c) => {
  const S = c.size;
  const seed = c.seed;
  const glowRamp = [P.autumnAmber, P.emberOrange, P.sunGold, P.cloudCream];
  const phase = hash2(1, 2, seed + 5) * 0.3;

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const mx = x % 16;
      const my = y % 16;
      if (mx < 2 || my < 2) {
        const lit = mx === 0 || my === 0;
        plot(c, x, y, lit ? P.shadowStone : P.ink, lit ? 0.88 : 0.8, 0.8);
        continue;
      }

      const px0 = x < 16 ? 2 : 18;
      const py0 = y < 16 ? 2 : 18;
      const u = (x - px0) / 13;
      const v = (y - py0) / 13;
      const d = Math.hypot(u - 0.35 - phase, v - 0.35 - phase) / 0.95;
      const t = clamp01(1 - d);

      let color: number;
      if (x - px0 === 0 || y - py0 === 0) {
        color = P.autumnAmber;
      } else if ((x - px0) + (y - py0) === 10 && x - px0 >= 2 && x - px0 <= 6) {
        color = P.cloudCream;
      } else if ((x - px0) + (y - py0) === 11 && x - px0 >= 2 && x - px0 <= 6) {
        color = P.sunGold;
      } else {
        const vv = t * (glowRamp.length - 1);
        const base = Math.floor(vv);
        const frac = vv - base;
        const idx = Math.min(glowRamp.length - 1, base + (frac > bayer4(x, y) ? 1 : 0));
        color = glowRamp[idx];
      }

      const h = (x - px0) + (y - py0) === 10 || (x - px0) + (y - py0) === 11 ? 0.34 : 0.3;
      plot(c, x, y, color, h, 0.15);
    }
  }
  c.normalStrength = 1.6;
};

const RUNES: string[][] = [
  ['...#...', '..###..', '.#.#.#.', '#..#..#', '...#...', '...#...', '..###..', '...#...', '...#...'],
  ['#####..', '#...#..', '#...#..', '#####..', '#..#...', '#...#..', '#....#.', '#.....#', '#......'],
  ['#.....#', '##...##', '.##.##.', '..###..', '...#...', '..###..', '.##.##.', '##...##', '#.....#'],
  ['.....##', '....##.', '...##..', '..##...', '.###...', '...##..', '..##...', '.##....', '##.....'],
];

export const runeStone: Recipe = (c) => {
  const S = c.size;
  const seed = c.seed;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const n = tileNoise(x, y, S, 3, seed + 1) * 0.7 + tileNoise(x, y, S, 5, seed + 2) * 0.3;
      let color: number;
      if (n < 0.26) color = P.shadowStone;
      else if (n < 0.38) color = ditherPick(x, y, [P.shadowStone, P.weatheredStone], (n - 0.26) / 0.12);
      else if (n < 0.62) color = P.weatheredStone;
      else if (n < 0.74) color = ditherPick(x, y, [P.weatheredStone, P.warmLimestone], (n - 0.62) / 0.12);
      else color = P.warmLimestone;
      plot(c, x, y, color, 0.64 + (n - 0.5) * 0.1, 0.9);
    }
  }

  // stone chips and cracks
  const rnd = mulberry32(seed + 43);
  for (let k = 0; k < 3; k++) {
    const x = Math.floor(rnd() * S);
    const y = Math.floor(rnd() * S);
    plot(c, x, y, P.ink, 0.5, 0.95);
    plot(c, x + 1, y, P.ink, 0.48, 0.95);
    plot(c, x, y + 1, P.shadowStone, 0.52, 0.94);
    plot(c, x + 1, y + 1, P.warmLimestone, 0.7, 0.88);
  }

  // carve the four runes
  const mask = new Uint8Array(S * S);
  const centers: [number, number][] = [
    [8, 8],
    [24, 8],
    [8, 24],
    [24, 24],
  ];
  for (let g = 0; g < RUNES.length; g++) {
    const glyph = RUNES[g];
    const [cx, cy] = centers[g];
    const x0 = cx - 3;
    const y0 = cy - 4;
    for (let gy = 0; gy < glyph.length; gy++) {
      for (let gx = 0; gx < glyph[gy].length; gx++) {
        if (glyph[gy][gx] === '#') {
          mask[wrap(y0 + gy, S) * S + wrap(x0 + gx, S)] = 1;
        }
      }
    }
  }
  const at = (x: number, y: number) => mask[wrap(y, S) * S + wrap(x, S)] === 1;

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      if (at(x, y)) {
        const neighbors =
          (at(x - 1, y) ? 1 : 0) + (at(x + 1, y) ? 1 : 0) + (at(x, y - 1) ? 1 : 0) + (at(x, y + 1) ? 1 : 0);
        const hot = neighbors >= 2 || hash2(x, y, seed + 61) > 0.72;
        plot(c, x, y, hot ? P.foam : P.runeCyan, 0.16, 0.3);
        continue;
      }
      const nearMask =
        at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1);
      if (nearMask) {
        const litSide = at(x, y + 1) || at(x + 1, y);
        const shadowSide = at(x, y - 1) || at(x - 1, y);
        if (litSide && !shadowSide) plot(c, x, y, P.warmLimestone, 0.44, 0.72);
        else plot(c, x, y, P.shadowStone, 0.42, 0.76);
        continue;
      }
      const nearHalo =
        at(x - 2, y) ||
        at(x + 2, y) ||
        at(x, y - 2) ||
        at(x, y + 2) ||
        at(x - 1, y - 1) ||
        at(x + 1, y - 1) ||
        at(x - 1, y + 1) ||
        at(x + 1, y + 1);
      if (nearHalo) {
        plot(c, x, y, P.deepTeal, 0.56, 0.62);
      }
    }
  }
  c.normalStrength = 2.2;
};
