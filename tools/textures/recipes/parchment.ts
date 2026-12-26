import {
  P,
  bayer4,
  clamp01,
  dither2,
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
      const n = tileNoise(x, y, S, 2, seed + 1) * 0.75 + tileNoise(x, y, S, 4, seed + 2) * 0.25;
      let color: number;
      if (n < 0.4) color = dither2(x, y, P.warmLimestone, P.parchment, (n - 0.34) / 0.12);
      else if (n > 0.6) color = dither2(x, y, P.parchment, P.cloudCream, (n - 0.6) / 0.12);
      else color = P.parchment;
      const tooth = hash2(x >> 1, y >> 1, seed + 9) > 0.5 ? 0.04 : -0.04;
      const h = 0.5 + (n - 0.5) * 0.04 + tooth;
      plot(c, x, y, color, h, 0.86 + (n - 0.5) * 0.05);
    }
  }

  // fibers: short strokes in lighter and darker tones
  for (let k = 0; k < 36; k++) {
    const x = Math.floor(rnd() * S);
    const y = Math.floor(rnd() * S);
    const len = 2;
    const horizontal = rnd() > 0.45;
    const light = rnd() > 0.45;
    const color = light ? P.cloudCream : P.warmLimestone;
    for (let i = 0; i < len; i++) {
      plot(
        c,
        horizontal ? x + i : x,
        horizontal ? y : y + i,
        color,
        light ? 0.54 : 0.46,
        light ? 0.82 : 0.9,
      );
    }
  }

  // sepia flecks
  for (let k = 0; k < 3; k++) {
    const x = Math.floor(rnd() * S);
    const y = Math.floor(rnd() * S);
    plot(c, x, y, P.sepia, 0.44, 0.92);
  }

  // two aged stains with irregular dithered rims
  for (let k = 0; k < 2; k++) {
    const sx = Math.floor(rnd() * S);
    const sy = Math.floor(rnd() * S);
    const rx = 3.5 + rnd() * 1.5;
    const ry = 2.5 + rnd() * 1.5;
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -5; dx <= 5; dx++) {
        const d =
          (dx * dx) / (rx * rx) +
          (dy * dy) / (ry * ry) +
          (hash2(sx + dx, sy + dy, seed + 61) - 0.5) * 0.35;
        if (d > 1.2) continue;
        const t = (1.2 - d) / 0.45;
        if (t > bayer4(sx + dx, sy + dy)) {
          plot(c, sx + dx, sy + dy, P.warmLimestone, 0.47, 0.9);
        }
      }
    }
  }

  // faint fold crease across the sheet, broken in places
  for (let x = 0; x < S; x++) {
    if (hash2(x, 1, seed + 71) < 0.18) continue;
    plot(c, x, 16, P.warmLimestone, 0.42, 0.92);
    if (hash2(x, 2, seed + 72) > 0.3) plot(c, x, 17, P.cloudCream, 0.56, 0.84);
  }
  c.normalStrength = 2.4;
};

export const windowGlow: Recipe = (c) => {
  const S = c.size;
  const seed = c.seed;
  const glowRamp = [P.autumnAmber, P.emberOrange, P.sunGold, P.cloudCream];
  const shiftX = (hash2(1, 2, seed + 5) - 0.5) * 3;
  const shiftY = (hash2(3, 4, seed + 6) - 0.5) * 3;
  const streakOff = Math.floor(hash2(5, 6, seed + 7) * 3);
  const rnd = mulberry32(seed + 11);

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const mx = x % 16;
      const my = y % 16;

      // wooden mullions: lit left edge, dark frame, shadowed inner edge
      if (mx === 15 || my === 15) {
        plot(c, x, y, P.warmLimestone, 0.86, 0.76);
        continue;
      }
      if (mx === 0 || my === 0) {
        plot(c, x, y, P.ink, 0.85, 0.82);
        continue;
      }
      if (mx === 1 || my === 1) {
        plot(c, x, y, P.shadowStone, 0.78, 0.8);
        continue;
      }

      const u = mx - 2;
      const v = my - 2;
      const d = Math.hypot(u - 5.5 - shiftX, v - 5.5 - shiftY) / 9.2;
      const t = clamp01(1 - d);
      const streak = (u - v === 1 + streakOff || u - v === 2 + streakOff) && u >= 2 && u <= 8;
      let color: number;
      if (mx === 2 || my === 2) {
        color = P.autumnAmber;
      } else if (mx === 14 || my === 14) {
        color = P.sunGold;
      } else if (streak) {
        color = u - v === 1 + streakOff ? P.cloudCream : P.sunGold;
      } else {
        const vv = t * (glowRamp.length - 1);
        const base = Math.floor(vv);
        const frac = vv - base;
        const idx = Math.min(glowRamp.length - 1, base + (frac > bayer4(x, y) ? 1 : 0));
        color = glowRamp[idx];
      }

      plot(c, x, y, color, streak ? 0.34 : 0.3, 0.14);
    }
  }

  // a few ember specks drifting inside the panes
  for (let k = 0; k < 5; k++) {
    const px = Math.floor(rnd() * 14) + 3;
    const py = Math.floor(rnd() * 14) + 3;
    plot(c, px, py, P.emberOrange, 0.32, 0.16);
    plot(c, px + 1, py, P.autumnAmber, 0.3, 0.18);
  }
  c.normalStrength = 1.8;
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
  const rnd = mulberry32(seed + 43);

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const n = tileNoise(x, y, S, 3, seed + 1) * 0.7 + tileNoise(x, y, S, 5, seed + 2) * 0.3;
      let color: number;
      if (n < 0.24) color = P.shadowStone;
      else if (n < 0.34) color = dither2(x, y, P.shadowStone, P.weatheredStone, (n - 0.24) / 0.1);
      else if (n < 0.58) color = P.weatheredStone;
      else if (n < 0.68) color = dither2(x, y, P.weatheredStone, P.warmLimestone, (n - 0.58) / 0.1);
      else color = P.warmLimestone;
      const h = 0.62 + (n - 0.5) * 0.08 + (bayer4(x, y) - 0.5) * 0.02;
      plot(c, x, y, color, h, 0.9 + (n - 0.5) * 0.04);
    }
  }

  // chisel marks
  for (let k = 0; k < 8; k++) {
    const x = Math.floor(rnd() * S);
    const y = Math.floor(rnd() * S);
    const len = 2 + Math.floor(rnd() * 2);
    const light = rnd() < 0.5;
    for (let i = 0; i < len; i++) {
      plot(c, x + i, y, light ? P.warmLimestone : P.shadowStone, light ? 0.68 : 0.54, light ? 0.86 : 0.93);
    }
  }

  // cracks
  for (let k = 0; k < 3; k++) {
    let x = Math.floor(rnd() * S);
    let y = Math.floor(rnd() * S);
    const len = 4 + Math.floor(rnd() * 4);
    for (let i = 0; i < len; i++) {
      plot(c, x, y, i < 2 ? P.ink : P.shadowStone, 0.28, 0.95);
      if (i > 0 && i < len - 1) plot(c, x + 1, y, P.warmLimestone, 0.66, 0.86);
      if (rnd() < 0.5) x += rnd() < 0.5 ? 1 : -1;
      y += 1;
    }
  }

  // stone chips
  for (let k = 0; k < 3; k++) {
    const x = Math.floor(rnd() * S);
    const y = Math.floor(rnd() * S);
    plot(c, x, y, P.ink, 0.3, 0.95);
    plot(c, x + 1, y, P.shadowStone, 0.42, 0.93);
    plot(c, x, y + 1, P.shadowStone, 0.42, 0.93);
    plot(c, x + 1, y + 1, P.warmLimestone, 0.7, 0.86);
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
          (at(x - 1, y) ? 1 : 0) +
          (at(x + 1, y) ? 1 : 0) +
          (at(x, y - 1) ? 1 : 0) +
          (at(x, y + 1) ? 1 : 0);
        const hot = neighbors >= 2 || hash2(x, y, seed + 61) > 0.72;
        plot(c, x, y, hot ? P.foam : P.runeCyan, 0.16, 0.3);
        continue;
      }
      const nearMask = at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1);
      if (nearMask) {
        const litSide = at(x, y + 1) || at(x + 1, y);
        const shadowSide = at(x, y - 1) || at(x - 1, y);
        if (litSide && !shadowSide) plot(c, x, y, P.warmLimestone, 0.44, 0.72);
        else plot(c, x, y, P.shadowStone, 0.42, 0.78);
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
        plot(c, x, y, P.deepTeal, 0.56, 0.66);
      }
    }
  }
  c.normalStrength = 2.4;
};
