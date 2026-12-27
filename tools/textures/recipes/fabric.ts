import {
  P,
  bayer4,
  clamp01,
  hash2,
  plot,
  wrap,
  type Recipe,
  type TextureCanvas,
} from '../palette';

interface FabricOptions {
  /** dark -> light cloth ramp */
  ramp: readonly [number, number, number, number];
  /** dark, mid, light trim stripe */
  trim: readonly [number, number, number];
  /** rune body, rune highlight */
  rune: readonly [number, number];
  runeOutline: number;
  glyph: readonly string[];
  seedOffset: number;
}

function drawFabric(c: TextureCanvas, o: FabricOptions): void {
  const S = c.size;
  const seed = c.seed + o.seedOffset;
  const phase = hash2(1, 2, seed) * Math.PI * 2;
  const phase2 = hash2(3, 4, seed) * Math.PI * 2;
  const thresholds = [0.22, 0.48, 0.76];

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      // vertical fold bands with narrow ordered-dither falloff
      const wave = clamp01(
        0.5 +
          0.42 * Math.sin((2 * Math.PI * 2 * x) / S + phase) +
          0.08 * Math.sin((2 * Math.PI * 4 * x) / S + phase2),
      );
      const t = wave + (bayer4(x, y) - 0.5) * 0.07;
      let idx = 0;
      for (let k = 0; k < thresholds.length; k++) {
        if (t > thresholds[k]) idx = k + 1;
      }

      // 2x2 plain weave: alternating horizontal and vertical threads
      const cellX = Math.floor(x / 2);
      const cellY = Math.floor(y / 2);
      const over = ((cellX + cellY) & 1) === 0;
      const lx = x & 1;
      const ly = y & 1;
      let weave = 0;
      if (over) {
        if (ly === 0) weave = 1;
      } else if (lx === 1) {
        weave = -1;
      }
      idx = Math.max(0, Math.min(o.ramp.length - 1, idx + weave));

      let color = o.ramp[idx];
      let h = 0.35 + 0.35 * wave + weave * 0.04;
      let rough = 0.88 + (1 - wave) * 0.06;

      // woven trim stripe at the tile seam (rows 0..2; row 31 mirrors row 0)
      if (y === 0) {
        color = o.trim[0];
        h = 0.68;
        rough = 0.78;
      } else if (y === 1) {
        color = x % 4 === 1 ? o.trim[2] : o.trim[1];
        h = 0.76;
        rough = 0.72;
      } else if (y === 2) {
        color = x % 4 === 3 ? o.trim[1] : o.trim[2];
        h = 0.8;
        rough = 0.7;
      } else if (y === 3 || y === S - 2) {
        color = o.ramp[0];
        h = 0.3;
        rough = 0.92;
      }

      plot(c, x, y, color, h, rough);
    }
  }

  // embroidered rune mark with a dark stitched outline
  const glyph = o.glyph;
  const gh = glyph.length;
  const gw = glyph[0].length;
  const x0 = Math.floor((S - gw) / 2);
  const y0 = Math.floor((S - gh) / 2);
  const mask = new Uint8Array(S * S);
  for (let gy = 0; gy < gh; gy++) {
    for (let gx = 0; gx < gw; gx++) {
      if (glyph[gy][gx] === '#') {
        mask[wrap(y0 + gy, S) * S + wrap(x0 + gx, S)] = 1;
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
        plot(c, x, y, hot ? o.rune[1] : o.rune[0], 0.84, 0.66);
        continue;
      }
      const near =
        at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1);
      if (near) {
        plot(c, x, y, o.runeOutline, 0.5, 0.82);
      }
    }
  }
  c.normalStrength = 2.1;
}

const RUNE_DIAMOND = [
  '...#...',
  '..###..',
  '.##.##.',
  '##...##',
  '#..#..#',
  '##...##',
  '.##.##.',
  '..###..',
  '...#...',
];

const RUNE_HOURGLASS = [
  '#.....#',
  '##...##',
  '.##.##.',
  '..###..',
  '...#...',
  '..###..',
  '.##.##.',
  '##...##',
  '#.....#',
];

const RUNE_SPIRAL = [
  '..###..',
  '.#...#.',
  '#..#..#',
  '#.###.#',
  '#.#.#.#',
  '#.###.#',
  '#..#..#',
  '.#...#.',
  '..###..',
];

export const fabricRed: Recipe = (c) => {
  drawFabric(c, {
    ramp: [P.shadowStone, P.waxRed, P.terracotta, P.emberOrange],
    trim: [P.sepia, P.gold, P.sunGold],
    rune: [P.gold, P.sunGold],
    runeOutline: P.ink,
    glyph: RUNE_DIAMOND,
    seedOffset: 11,
  });
};

export const fabricTeal: Recipe = (c) => {
  drawFabric(c, {
    ramp: [P.midnightIndigo, P.deepTeal, P.deepTealRoof, P.aqua],
    trim: [P.sepia, P.gold, P.sunGold],
    rune: [P.gold, P.sunGold],
    runeOutline: P.midnightIndigo,
    glyph: RUNE_HOURGLASS,
    seedOffset: 23,
  });
};

export const fabricCream: Recipe = (c) => {
  drawFabric(c, {
    ramp: [P.sepia, P.warmLimestone, P.parchment, P.cloudCream],
    trim: [P.sepia, P.waxRed, P.terracotta],
    rune: [P.waxRed, P.terracotta],
    runeOutline: P.sepia,
    glyph: RUNE_SPIRAL,
    seedOffset: 37,
  });
};
