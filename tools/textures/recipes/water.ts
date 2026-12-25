import {
  P,
  ditherPick,
  fill,
  hash2,
  mulberry32,
  plot,
  tileNoise,
  wrap,
  type Recipe,
} from '../palette';

export const water: Recipe = (c) => {
  const S = c.size;
  const seed = c.seed;
  fill(c, P.deepTeal, 0.35, 0.2);
  const rnd = mulberry32(seed + 13);

  // broad horizontal bands of lighter water, dithered in the falloff band
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const n = tileNoise(x, y, S, 2, seed + 1, 4) * 0.7 + tileNoise(x, y, S, 4, seed + 2, 8) * 0.3;
      const color = ditherPick(x, y, [P.deepTeal, P.deepTealRoof], (n - 0.35) / 0.4);
      plot(c, x, y, color, 0.34 + n * 0.12, 0.2 + (1 - n) * 0.06);
    }
  }

  // wavy ripple crests with foam glints
  for (let k = 0; k < 4; k++) {
    const baseY = k * 8 + 2;
    const amp = 1.4 + rnd() * 0.9;
    const freq = rnd() < 0.5 ? 1 : 2;
    const phase = rnd() * Math.PI * 2;
    for (let x = 0; x < S; x++) {
      const a = (2 * Math.PI * freq * x) / S + phase;
      const y = wrap(Math.round(baseY + amp * Math.sin(a)), S);
      const crest = Math.cos(a) > 0.15;
      plot(c, x, y, P.aqua, 0.68, 0.22);
      plot(c, x, y + 1, P.deepTeal, 0.3, 0.18);
      if (crest && hash2(x, k, seed + 5) > 0.42) {
        plot(c, x, y, P.foam, 0.8, 0.5);
        if (hash2(x, k, seed + 6) > 0.72) plot(c, x + 1, y, P.foam, 0.8, 0.5);
      }
    }
    // broken secondary ripple
    const y2base = baseY + 4;
    const phase2 = phase + 1.7;
    for (let x = 0; x < S; x++) {
      if (hash2(x, k, seed + 9) < 0.45) continue;
      const a = (2 * Math.PI * freq * x) / S + phase2;
      const y = wrap(Math.round(y2base + amp * 0.8 * Math.sin(a)), S);
      plot(c, x, y, P.aqua, 0.56, 0.24);
    }
  }

  // scattered foam flecks and small crest clusters
  for (let k = 0; k < 8; k++) {
    const x = Math.floor(rnd() * S);
    const y = Math.floor(rnd() * S);
    plot(c, x, y, P.foam, 0.78, 0.48);
    if (rnd() < 0.4) plot(c, x + 1, y, P.aqua, 0.68, 0.3);
  }
  for (let k = 0; k < 4; k++) {
    const x = Math.floor(rnd() * S);
    const y = Math.floor(rnd() * S);
    plot(c, x, y, P.foam, 0.8, 0.5);
    plot(c, x + 1, y, P.foam, 0.8, 0.5);
    plot(c, x, y + 1, P.aqua, 0.66, 0.28);
    plot(c, x + 1, y + 1, P.aqua, 0.66, 0.28);
  }
  c.normalStrength = 2.2;
};
