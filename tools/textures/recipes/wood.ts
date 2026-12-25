import {
  P,
  fill,
  hash2,
  mulberry32,
  plot,
  tileNoise,
  wrap,
  type Recipe,
} from '../palette';

export const timber: Recipe = (c) => {
  const S = c.size;
  const seed = c.seed;
  fill(c, P.sepia, 0.55, 0.82);
  const rnd = mulberry32(seed + 9);

  // subtle broad tone variation along the grain
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const band = tileNoise(x, y, S, 1, seed + 2, 4);
      if (band > 0.86) plot(c, x, y, P.autumnAmber, 0.6, 0.8);
      else if (band < 0.2) plot(c, x, y, P.shadowStone, 0.5, 0.84);
    }
  }

  // long wavy grain lines, mostly dark with sparse warm highlights
  const streaks = 11;
  for (let k = 0; k < streaks; k++) {
    const y0 = Math.floor(rnd() * S);
    const amp = rnd() < 0.6 ? 1 : 2;
    const wavelength = rnd() < 0.5 ? 16 : 32;
    const phase = rnd() * Math.PI * 2;
    const roll = rnd();
    const color = roll < 0.62 ? P.shadowStone : roll < 0.8 ? P.ink : P.autumnAmber;
    const h = color === P.autumnAmber ? 0.64 : color === P.ink ? 0.38 : 0.44;
    for (let x = 0; x < S; x++) {
      if (hash2(x >> 2, k, seed + 21) < 0.16) continue;
      const y = wrap(Math.round(y0 + amp * Math.sin((2 * Math.PI * x) / wavelength + phase)), S);
      plot(c, x, y, color, h, 0.82);
    }
  }

  // knots with concentric rings
  for (let k = 0; k < 2; k++) {
    const cx = Math.floor(rnd() * S);
    const cy = Math.floor(rnd() * S);
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -5; dx <= 5; dx++) {
        const d = Math.hypot(dx, dy * 1.25);
        if (d < 1.1) plot(c, cx + dx, cy + dy, P.ink, 0.72, 0.86);
        else if (d < 2.1) plot(c, cx + dx, cy + dy, P.shadowStone, 0.66, 0.84);
        else if (d < 3.1) {
          const lit = dx + dy < 0;
          plot(c, cx + dx, cy + dy, lit ? P.autumnAmber : P.sepia, lit ? 0.64 : 0.56, 0.8);
        } else if (d < 3.9) {
          const shadow = dx + dy > 0;
          plot(c, cx + dx, cy + dy, shadow ? P.shadowStone : P.sepia, shadow ? 0.46 : 0.56, 0.82);
        }
      }
    }
  }

  // short grain dashes for hand-cut texture
  for (let k = 0; k < 14; k++) {
    const x = Math.floor(rnd() * S);
    const y = Math.floor(rnd() * S);
    const len = 2 + Math.floor(rnd() * 3);
    const color = rnd() < 0.55 ? P.shadowStone : P.autumnAmber;
    for (let i = 0; i < len; i++) {
      plot(c, x + i, y, color, color === P.autumnAmber ? 0.64 : 0.44, 0.82);
    }
  }
  c.normalStrength = 2.2;
};

export const woodPlanks: Recipe = (c) => {
  const S = c.size;
  const seed = c.seed;
  const plankW = 8;
  const rnd = mulberry32(seed + 33);

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const p = Math.floor(x / plankW);
      const lx = x % plankW;
      const pSeed = seed + p * 131;

      if (lx === 0) {
        plot(c, x, y, hash2(y, p, seed + 7) < 0.25 ? P.shadowStone : P.ink, 0.1, 0.95);
        continue;
      }

      const baseH = 0.62 + hash2(p, 0, pSeed + 1) * 0.06;
      const g = tileNoise(x, y, S, 8, pSeed + 3, 2);
      let color = P.sepia;
      let h = baseH;
      if (g < 0.3) {
        color = P.shadowStone;
        h = baseH - 0.1;
      } else if (g > 0.72) {
        color = P.autumnAmber;
        h = baseH + 0.06;
      }

      if (lx === 1) {
        color = hash2(y >> 1, p, pSeed + 5) < 0.8 ? P.autumnAmber : P.sepia;
        h = baseH + 0.08;
      } else if (lx === plankW - 1) {
        color = hash2(y >> 1, p, pSeed + 6) < 0.8 ? P.shadowStone : P.sepia;
        h = baseH - 0.1;
      }

      plot(c, x, y, color, h, 0.82);
    }
  }

  // plank end joints on two planks
  const joints: [number, number][] = [
    [1, 13 + Math.floor(rnd() * 4)],
    [3, 18 + Math.floor(rnd() * 4)],
  ];
  for (const [p, jy] of joints) {
    for (let lx = 1; lx < plankW; lx++) {
      plot(c, p * plankW + lx, jy, P.ink, 0.14, 0.95);
      plot(c, p * plankW + lx, jy + 1, P.autumnAmber, 0.68, 0.78);
    }
  }

  // nails near the top and bottom of each plank
  for (let p = 0; p < S / plankW; p++) {
    const nx = p * plankW + 4;
    for (const ny of [3, S - 5]) {
      plot(c, nx, ny, P.warmLimestone, 0.92, 0.4);
      plot(c, nx, ny + 1, P.shadowStone, 0.6, 0.7);
      plot(c, nx + 1, ny + 1, P.shadowStone, 0.58, 0.7);
    }
  }
  c.normalStrength = 2.4;
};
