import {
  P,
  bayer4,
  hash2,
  mulberry32,
  plot,
  wrap,
  type Recipe,
} from '../palette';

export const metalIron: Recipe = (c) => {
  const S = c.size;
  const seed = c.seed;
  const ramp = [P.midnightIndigo, P.shadowStone, P.weatheredStone, P.warmLimestone, P.cloudCream];
  const plate = 16;

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const lx = x % plate;
      const ly = y % plate;
      const px = Math.floor(x / plate);
      const py = Math.floor(y / plate);
      const pSeed = seed + px * 131 + py * 977;

      if (lx === 0 || ly === 0) {
        plot(c, x, y, P.midnightIndigo, 0.15, 0.72);
        continue;
      }

      let tone = 2;
      const brush = hash2(x >> 3, y, pSeed + 7);
      if (brush < 0.28) tone = 1;
      else if (brush > 0.85) tone = 3;

      let h = 0.6;
      const rough = 0.42 + (hash2(x >> 2, y, pSeed + 8) - 0.5) * 0.08;

      if (lx === 1 || ly === 1) {
        tone = 3;
        h = 0.72;
      } else if (lx === plate - 1 || ly === plate - 1) {
        tone = 1;
        h = 0.45;
      }
      if (lx === 1 && ly === 1) {
        tone = 4;
        h = 0.76;
      }

      plot(c, x, y, ramp[tone], h, rough);
    }
  }

  // rivets at the four corners of every plate
  for (let py = 0; py < S / plate; py++) {
    for (let px = 0; px < S / plate; px++) {
      const ox = px * plate;
      const oy = py * plate;
      for (const [rx, ry] of [
        [3, 3],
        [12, 3],
        [3, 12],
        [12, 12],
      ]) {
        const x = ox + rx;
        const y = oy + ry;
        plot(c, x, y, P.cloudCream, 0.92, 0.3);
        plot(c, x + 1, y, P.warmLimestone, 0.88, 0.32);
        plot(c, x, y + 1, P.warmLimestone, 0.88, 0.32);
        plot(c, x + 1, y + 1, P.midnightIndigo, 0.7, 0.5);
      }
    }
  }

  const rnd = mulberry32(seed + 71);
  // rust specks
  for (let k = 0; k < 3; k++) {
    const cx = Math.floor(rnd() * S);
    const cy = Math.floor(rnd() * S);
    plot(c, cx, cy, P.sepia, 0.64, 0.86);
    plot(c, cx + 1, cy, P.autumnAmber, 0.66, 0.84);
    plot(c, cx, cy + 1, P.sepia, 0.62, 0.86);
    plot(c, cx + 1, cy + 1, P.shadowStone, 0.58, 0.88);
  }
  // scratches
  for (let k = 0; k < 4; k++) {
    const x = Math.floor(rnd() * S);
    const y = Math.floor(rnd() * S);
    const len = 2 + Math.floor(rnd() * 3);
    for (let i = 0; i < len; i++) {
      plot(c, wrap(x + i, S), y, i === 0 ? P.cloudCream : P.warmLimestone, 0.56, 0.34);
    }
  }
  c.normalStrength = 2.4;
};

export const gold: Recipe = (c) => {
  const S = c.size;
  const seed = c.seed;
  const ramp = [P.sepia, P.autumnAmber, P.gold, P.sunGold, P.cloudCream];
  const phase = hash2(1, 1, seed + 3) * Math.PI * 2;
  const thresholds = [0.12, 0.3, 0.66, 0.9];

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const s = (x + y) % S;
      const wave = 0.5 + 0.5 * Math.sin((2 * Math.PI * s) / S + phase);
      const t = wave + (bayer4(x, y) - 0.5) * 0.05;
      let idx = 0;
      for (let k = 0; k < thresholds.length; k++) {
        if (t > thresholds[k]) idx = k + 1;
      }
      const h = 0.35 + 0.3 * wave;
      const rough = 0.2 + (1 - wave) * 0.16;
      plot(c, x, y, ramp[idx], h, rough);
    }
  }
  c.normalStrength = 4.0;
};
