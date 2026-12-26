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

interface ScallopOptions {
  /** [deep, gap, dark, mid, light, glint] */
  ramp: readonly [number, number, number, number, number, number];
  darkChance: number;
  lightChance: number;
  chipChance: number;
  roughBody: number;
  roughGap: number;
  seedOffset: number;
}

function drawScallopRoof(c: TextureCanvas, o: ScallopOptions): void {
  const S = c.size;
  const seed = c.seed + o.seedOffset;
  const cell = 8;
  const [deep, gap, dark, mid, light, glint] = o.ramp;

  for (let y = 0; y < S; y++) {
    const r = Math.floor(y / cell);
    const ly = y % cell;
    const offset = (r % 2) * (cell / 2);
    for (let x = 0; x < S; x++) {
      const tx = wrap(x + offset, S);
      const col = Math.floor(tx / cell);
      const lx = tx % cell;
      const tileSeed = seed + r * 97 + col * 131;
      const roll = hash2(col, r, tileSeed);
      const toneRoll = hash2(col, r, tileSeed + 1);

      let base: number;
      let bevelLight: number;
      let bevelDark: number;
      let topLight: number;
      let topGlint: number;
      if (roll < o.darkChance) {
        base = dark;
        bevelLight = mid;
        bevelDark = gap;
        topLight = mid;
        topGlint = light;
      } else if (roll > 1 - o.lightChance) {
        base = light;
        bevelLight = glint;
        bevelDark = mid;
        topLight = glint;
        topGlint = glint;
      } else {
        base = mid;
        bevelLight = light;
        bevelDark = dark;
        topLight = light;
        topGlint = glint;
      }

      let color = base;
      let h = 0.64 + toneRoll * 0.05;
      let rough = o.roughBody + (toneRoll - 0.5) * 0.06;

      if (ly === 0) {
        color = lx === 0 || lx === 7 ? deep : gap;
        h = 0.28;
        rough = o.roughGap;
      } else if (ly === 1) {
        if (lx === 0 || lx === 7) {
          color = deep;
          h = 0.3;
          rough = o.roughGap;
        } else {
          const glintRoll = hash2(col, r, tileSeed + 2);
          color = glintRoll > 0.72 ? topGlint : topLight;
          h = 0.84;
          rough = o.roughBody - 0.08;
        }
      } else if (ly <= 4) {
        if (lx === 0 || lx === 7) {
          color = deep;
          h = 0.2;
          rough = o.roughGap;
        } else if (lx === 1) {
          color = bevelLight;
          h = 0.76;
          rough = o.roughBody - 0.04;
        } else if (lx === 6) {
          color = bevelDark;
          h = 0.52;
          rough = o.roughBody + 0.04;
        }
      } else if (ly === 5) {
        if (lx === 0 || lx === 7) {
          color = deep;
          h = 0.2;
          rough = o.roughGap;
        } else if (lx === 1 || lx === 6) {
          color = bevelDark;
          h = 0.48;
          rough = o.roughBody + 0.04;
        }
      } else if (ly === 6) {
        if (lx === 0 || lx === 1 || lx === 6 || lx === 7) {
          color = deep;
          h = 0.2;
          rough = o.roughGap;
        } else if (lx === 2 || lx === 5) {
          color = bevelDark;
          h = 0.44;
          rough = o.roughBody + 0.04;
        }
      } else {
        if (lx >= 3 && lx <= 4) {
          color = bevelDark;
          h = 0.36;
          rough = o.roughBody + 0.06;
        } else {
          color = deep;
          h = 0.18;
          rough = o.roughGap;
        }
      }

      // chipped tile edge
      if (
        hash2(col, r, tileSeed + 9) < o.chipChance &&
        ly >= 4 &&
        ly <= 5 &&
        lx >= 3 &&
        lx <= 4
      ) {
        color = ly === 4 ? gap : deep;
        h = 0.34;
        rough = o.roughGap;
      }

      plot(c, x, y, color, h, rough);
    }
  }
}

export const roofTerracotta: Recipe = (c) => {
  drawScallopRoof(c, {
    ramp: [P.ink, P.shadowStone, P.waxRed, P.terracotta, P.emberOrange, P.sunGold],
    darkChance: 0.28,
    lightChance: 0.12,
    chipChance: 0.16,
    roughBody: 0.66,
    roughGap: 0.88,
    seedOffset: 0,
  });
  c.normalStrength = 2.6;
};

export const roofTeal: Recipe = (c) => {
  drawScallopRoof(c, {
    ramp: [P.deepTeal, P.deepTeal, P.deepTealRoof, P.aqua, P.aqua, P.foam],
    darkChance: 0.22,
    lightChance: 0.1,
    chipChance: 0.14,
    roughBody: 0.58,
    roughGap: 0.82,
    seedOffset: 17,
  });
  c.normalStrength = 2.4;
};

export const roofThatch: Recipe = (c) => {
  const S = c.size;
  const seed = c.seed;
  const courseH = 8;
  fill(c, P.sepia, 0.4, 0.94);
  const rnd = mulberry32(seed + 41);

  for (let r = 0; r < S / courseH; r++) {
    const y0 = r * courseH;

    // dense straw strokes hanging down the course
    let x = 0;
    while (x < S) {
      const width = rnd() < 0.42 ? 2 : 1;
      const top = y0 + 1 + Math.floor(rnd() * 2);
      const len = 5 + Math.floor(rnd() * 3);
      const kind = rnd();
      const tip = kind < 0.34 ? P.sunGold : kind < 0.82 ? P.autumnAmber : P.sepia;
      for (let i = 0; i < len; i++) {
        const yy = top + i;
        let color: number;
        let h: number;
        if (i === 0) {
          color = tip;
          h = 0.84;
        } else if (i <= 2) {
          color = tip === P.sunGold ? P.autumnAmber : tip === P.autumnAmber ? P.autumnAmber : P.sepia;
          h = 0.74;
        } else if (i <= 5) {
          color = P.sepia;
          h = 0.6;
        } else {
          color = P.shadowStone;
          h = 0.46;
        }
        const rough = color === P.sunGold ? 0.88 : color === P.autumnAmber ? 0.92 : 0.96;
        plot(c, x, yy, color, h, rough);
        if (width === 2) {
          const sideColor =
            color === P.sunGold ? P.autumnAmber : color === P.autumnAmber ? P.sepia : P.shadowStone;
          plot(c, x + 1, yy, sideColor, h - 0.06, rough + 0.02);
        }
      }
      // occasional dark gap between strokes
      if (rnd() < 0.35) {
        const gapTop = y0 + 2 + Math.floor(rnd() * 2);
        const gapLen = 3 + Math.floor(rnd() * 3);
        for (let i = 0; i < gapLen; i++) {
          plot(c, x + width, gapTop + i, P.shadowStone, 0.24, 0.97);
        }
      }
      x += width + (rnd() < 0.4 ? 1 : 0);
    }

    // shadow cast by the course above, laid over the tops of the strokes
    for (let xx = 0; xx < S; xx++) {
      plot(c, xx, y0, hash2(xx, r, seed + 3) < 0.4 ? P.ink : P.shadowStone, 0.16, 0.97);
      if (hash2(xx, r, seed + 4) < 0.35) {
        plot(c, xx, y0 + 1, P.shadowStone, 0.3, 0.96);
      }
    }
  }

  // overhanging straws crossing into the course below
  for (let r = 0; r < S / courseH; r++) {
    const y0 = r * courseH;
    const over = 4 + Math.floor(rnd() * 3);
    for (let k = 0; k < over; k++) {
      const ox = Math.floor(rnd() * S);
      const olen = 2 + Math.floor(rnd() * 2);
      const start = y0 + 5 + Math.floor(rnd() * 2);
      for (let i = 0; i < olen; i++) {
        plot(c, ox, start + i, i === 0 ? P.autumnAmber : P.sepia, 0.68 - i * 0.08, 0.94);
      }
    }
  }
  c.normalStrength = 2.8;
};
