import {
  P,
  bayer4,
  dither2,
  fill,
  hash2,
  mulberry32,
  plot,
  wrap,
  type Recipe,
} from '../palette';

export const water: Recipe = (c) => {
  const S = c.size;
  const seed = c.seed;
  fill(c, P.deepTeal, 0.34, 0.2);
  const rnd = mulberry32(seed + 13);

  // horizontal depth bands, ordered-dithered at the transitions
  const phase = rnd() * Math.PI * 2;
  for (let y = 0; y < S; y++) {
    const band = 0.5 + 0.5 * Math.sin((2 * Math.PI * 2 * y) / S + phase);
    for (let x = 0; x < S; x++) {
      let color = P.deepTeal;
      if (band > 0.62) color = dither2(x, y, P.deepTeal, P.deepTealRoof, (band - 0.62) / 0.12);
      else if (band < 0.28) color = dither2(x, y, P.midnightIndigo, P.deepTeal, (band - 0.16) / 0.12);
      const h = 0.32 + band * 0.1 + (bayer4(x, y) - 0.5) * 0.02;
      plot(c, x, y, color, h, 0.2 + (1 - band) * 0.06);
    }
  }

  // wavy ripple crests with foam glints
  for (let k = 0; k < 4; k++) {
    const baseY = k * 8 + 2;
    const amp = 1.2 + rnd() * 0.8;
    const freq = rnd() < 0.5 ? 1 : 2;
    const ph = rnd() * Math.PI * 2;
    for (let x = 0; x < S; x++) {
      const a = (2 * Math.PI * freq * x) / S + ph;
      const y = wrap(Math.round(baseY + amp * Math.sin(a)), S);
      const crest = Math.cos(a) > 0.15;
      plot(c, x, y, P.aqua, 0.68, 0.16);
      plot(c, x, y + 1, P.deepTeal, 0.26, 0.2);
      if (crest && hash2(x, k, seed + 5) > 0.45) {
        plot(c, x, y, P.foam, 0.8, 0.42);
        if (hash2(x, k, seed + 6) > 0.7) plot(c, x + 1, y, P.foam, 0.8, 0.42);
      }
    }
    // broken secondary ripple between crests
    const y2base = baseY + 4;
    const phase2 = ph + 1.7;
    for (let x = 0; x < S; x++) {
      if (hash2(x, k, seed + 9) < 0.5) continue;
      const a = (2 * Math.PI * freq * x) / S + phase2;
      const y = wrap(Math.round(y2base + amp * 0.8 * Math.sin(a)), S);
      plot(c, x, y, P.aqua, 0.56, 0.18);
      if (hash2(x, k, seed + 10) > 0.8) plot(c, x + 1, y, P.deepTealRoof, 0.5, 0.2);
    }
  }

  // a few foam flecks
  for (let k = 0; k < 4; k++) {
    const x = Math.floor(rnd() * S);
    const y = Math.floor(rnd() * S);
    plot(c, x, y, P.foam, 0.78, 0.44);
    plot(c, x + 1, y, P.aqua, 0.68, 0.26);
  }
  c.normalStrength = 2.4;
};
