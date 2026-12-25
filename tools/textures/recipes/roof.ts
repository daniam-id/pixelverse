import {
  P,
  fill,
  hash2,
  mulberry32,
  plot,
  wrap,
  type Recipe,
} from '../palette';

export const roofTerracotta: Recipe = (c) => {
  const S = c.size;
  const seed = c.seed;
  const cell = 8;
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
      const base = roll < 0.3 ? P.waxRed : P.terracotta;
      const lit = base === P.terracotta ? P.emberOrange : P.terracotta;
      const dark = base === P.terracotta ? P.waxRed : P.shadowStone;

      let color = base;
      let h = 0.55 + 0.25 * (1 - Math.abs(lx - 3.5) / 3.5);
      let rough = 0.68;

      if (ly === 0) {
        color = P.shadowStone;
        h = 0.28;
        rough = 0.82;
      } else if (ly === 1) {
        color = P.waxRed;
        h = 0.44;
        rough = 0.78;
      } else if (ly === 7) {
        color = lx >= 2 && lx <= 5 ? P.shadowStone : P.waxRed;
        h = 0.34;
        rough = 0.82;
      } else if (lx === 0) {
        color = P.shadowStone;
        h = 0.2;
        rough = 0.9;
      } else if (lx === 7) {
        color = dark;
        h -= 0.12;
      } else if (lx === 1) {
        color = lit;
        h += 0.08;
      } else if (lx === 2 && ly <= 5) {
        color = ly <= 4 ? lit : base;
        h += 0.04;
      } else if (lx === 6) {
        color = dark;
        h -= 0.06;
      } else if (ly === 2 && lx <= 4) {
        color = lit;
        h += 0.05;
      }

      // occasional chipped tile edge
      if (ly >= 3 && ly <= 5 && lx >= 3 && lx <= 4 && hash2(col, r, tileSeed + 9) < 0.18) {
        if (lx === 3 && ly === 4) {
          color = P.shadowStone;
          h = 0.4;
        }
      }

      plot(c, x, y, color, h, rough);
    }
  }
  c.normalStrength = 2.6;
};

export const roofTeal: Recipe = (c) => {
  const S = c.size;
  const seed = c.seed;
  const cell = 8;
  for (let y = 0; y < S; y++) {
    const r = Math.floor(y / cell);
    const ly = y % cell;
    const offset = (r % 2) * (cell / 2);
    for (let x = 0; x < S; x++) {
      const tx = wrap(x + offset, S);
      const col = Math.floor(tx / cell);
      const lx = tx % cell;
      const tileSeed = seed + r * 89 + col * 151;
      const roll = hash2(col, r, tileSeed);
      const base = roll < 0.35 ? P.deepTeal : P.deepTealRoof;
      const lit = base === P.deepTealRoof ? P.aqua : P.deepTealRoof;
      const dark = base === P.deepTealRoof ? P.deepTeal : P.midnightIndigo;

      let color = base;
      let h = 0.64 + hash2(col, r, tileSeed + 1) * 0.06;
      let rough = 0.58;

      if (ly === 0) {
        color = P.midnightIndigo;
        h = 0.28;
        rough = 0.72;
      } else if (ly === 1) {
        color = lit;
        h = 0.8;
        rough = 0.5;
      } else if (ly === 7) {
        color = P.midnightIndigo;
        h = 0.32;
        rough = 0.72;
      } else if (lx === 0) {
        color = P.midnightIndigo;
        h = 0.16;
        rough = 0.9;
      } else if (lx === 7) {
        color = dark;
        h -= 0.12;
      } else if (lx === 1) {
        color = base === P.deepTealRoof ? P.deepTealRoof : P.deepTeal;
        h += 0.04;
      } else if (lx === 6) {
        color = dark;
        h -= 0.05;
      } else if (ly === 4 && hash2(col, r, tileSeed + 4) < 0.55) {
        color = dark;
        h -= 0.04;
      } else if (ly === 2 && lx >= 2 && lx <= 4 && hash2(col, r, tileSeed + 5) > 0.72) {
        color = P.aqua;
        h += 0.03;
      }

      // chipped slate corner
      if (hash2(col, r, tileSeed + 8) < 0.16 && ly === 2 && lx === 5) {
        color = P.midnightIndigo;
        h = 0.5;
      }

      plot(c, x, y, color, h, rough);
    }
  }
  c.normalStrength = 2.4;
};

export const roofThatch: Recipe = (c) => {
  const S = c.size;
  const seed = c.seed;
  const courseH = 8;
  fill(c, P.shadowStone, 0.25, 0.96);
  const rnd = mulberry32(seed + 41);

  for (let r = 0; r < S / courseH; r++) {
    const y0 = r * courseH;
    // shadow cast by the course above
    for (let x = 0; x < S; x++) {
      plot(c, x, y0, P.shadowStone, 0.3, 0.97);
      plot(c, x, y0 + 1, hash2(x, r, seed + 3) < 0.3 ? P.sepia : P.shadowStone, 0.34, 0.97);
    }

    // strands hanging down the course
    let x = Math.floor(rnd() * 3);
    while (x < S) {
      const width = rnd() < 0.35 ? 2 : 1;
      const top = y0 + 1 + Math.floor(rnd() * 3);
      const len = 4 + Math.floor(rnd() * 5);
      const tipRoll = rnd();
      const tipColor = tipRoll < 0.25 ? P.sunGold : tipRoll < 0.7 ? P.autumnAmber : P.sepia;
      for (let i = 0; i < len; i++) {
        const yy = top + i;
        let color: number;
        let h: number;
        if (i === 0) {
          color = tipColor;
          h = 0.86;
        } else if (i <= 2) {
          color = tipColor === P.sepia ? P.sepia : P.autumnAmber;
          h = 0.76;
        } else if (i <= 4) {
          color = P.sepia;
          h = 0.62;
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
      x += width + 1 + Math.floor(rnd() * 2);
    }

    // overhanging strands from the course above
    const over = 2 + Math.floor(rnd() * 2);
    for (let k = 0; k < over; k++) {
      const ox = Math.floor(rnd() * S);
      const olen = 2 + Math.floor(rnd() * 2);
      for (let i = 0; i < olen; i++) {
        plot(c, ox, y0 + i, i === 0 ? P.autumnAmber : P.sepia, 0.6 - i * 0.06, 0.95);
      }
    }
  }
  c.normalStrength = 2.8;
};
