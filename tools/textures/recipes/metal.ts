import {
  P,
  bayer4,
  hash2,
  mulberry32,
  plot,
  stamp,
  wrap,
  type Recipe,
} from '../palette';

export const metalIron: Recipe = (c) => {
  const S = c.size;
  const seed = c.seed;
  const plate = 16;
  const rnd = mulberry32(seed + 71);

  interface Streak {
    x0: number;
    y: number;
    len: number;
    light: boolean;
  }
  const streaks: Streak[] = [];
  for (let k = 0; k < 16; k++) {
    streaks.push({
      x0: Math.floor(rnd() * S),
      y: Math.floor(rnd() * S),
      len: 3 + Math.floor(rnd() * 3),
      light: rnd() < 0.5,
    });
  }

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const lx = x % plate;
      const ly = y % plate;
      const px = Math.floor(x / plate);
      const py = Math.floor(y / plate);
      const pSeed = seed + px * 131 + py * 977;

      if (lx === 0 || ly === 0) {
        plot(c, x, y, P.ink, 0.12, 0.86);
        continue;
      }

      let color = P.weatheredStone;
      let h = 0.6 + (hash2(px, py, pSeed + 3) - 0.5) * 0.04;
      let rough = 0.42 + (hash2(x >> 2, y, pSeed + 8) - 0.5) * 0.08;

      // sparse hammered 2x2 clusters
      const cluster = hash2(x >> 1, y >> 1, pSeed + 7);
      if (cluster < 0.05) {
        color = P.shadowStone;
        h -= 0.03;
        rough += 0.05;
      } else if (cluster > 0.95) {
        color = P.warmLimestone;
        h += 0.03;
        rough -= 0.05;
      }

      // bevels
      if (lx === 1 || ly === 1) {
        color = lx === 1 && ly === 1 ? P.cloudCream : P.warmLimestone;
        h = lx === 1 && ly === 1 ? 0.78 : 0.74;
        rough = 0.34;
      } else if (lx === plate - 1 || ly === plate - 1) {
        color = P.shadowStone;
        h = 0.46;
        rough = 0.56;
      }

      plot(c, x, y, color, h, rough);
    }
  }

  // brushed streaks
  for (const st of streaks) {
    for (let i = 0; i < st.len; i++) {
      const x = wrap(st.x0 + i, S);
      const lx = x % plate;
      const ly = st.y % plate;
      if (lx <= 1 || ly <= 1 || lx === plate - 1 || ly === plate - 1) continue;
      plot(
        c,
        x,
        st.y,
        st.light ? P.warmLimestone : P.shadowStone,
        st.light ? 0.64 : 0.56,
        st.light ? 0.36 : 0.5,
      );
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
        plot(c, x + 1, y, P.warmLimestone, 0.88, 0.34);
        plot(c, x, y + 1, P.warmLimestone, 0.88, 0.34);
        plot(c, x + 1, y + 1, P.midnightIndigo, 0.7, 0.52);
        plot(c, x + 1, y + 2, P.shadowStone, 0.52, 0.7);
      }
    }
  }

  // rust clusters
  for (let k = 0; k < 2; k++) {
    const cx = Math.floor(rnd() * S);
    const cy = Math.floor(rnd() * S);
    plot(c, cx, cy, P.sepia, 0.64, 0.86);
    plot(c, cx + 1, cy, P.autumnAmber, 0.66, 0.84);
    plot(c, cx, cy + 1, P.sepia, 0.62, 0.86);
    plot(c, cx + 1, cy + 1, P.shadowStone, 0.58, 0.88);
  }

  // scratches
  for (let k = 0; k < 3; k++) {
    const x = Math.floor(rnd() * S);
    const y = Math.floor(rnd() * S);
    const len = 2 + Math.floor(rnd() * 3);
    for (let i = 0; i < len; i++) {
      plot(c, wrap(x + i, S), wrap(y + (i >> 1), S), i === 0 ? P.cloudCream : P.warmLimestone, 0.58, 0.34);
    }
  }
  c.normalStrength = 2.4;
};

const GOLD_STUD = [
  '...C...',
  '..CGS..',
  '.CGSSA.',
  'CGSSSAA',
  '.GSSAA.',
  '..SAA..',
  '...A...',
];

export const gold: Recipe = (c) => {
  const S = c.size;
  const seed = c.seed;
  const ramp = [P.sepia, P.autumnAmber, P.gold, P.sunGold, P.cloudCream];
  const phase = hash2(1, 1, seed + 3) * Math.PI * 2;
  const thresholds = [0.1, 0.28, 0.62, 0.86];

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const s = (x + y) % S;
      const wave = 0.5 + 0.5 * Math.sin((2 * Math.PI * s) / S + phase);
      const t = wave + (bayer4(x, y) - 0.5) * 0.04;
      let idx = 0;
      for (let k = 0; k < thresholds.length; k++) {
        if (t > thresholds[k]) idx = k + 1;
      }
      let color = ramp[idx];
      // hammered 2x2 clusters in the mid band
      if (idx >= 1 && idx <= 3) {
        const cluster = hash2(x >> 1, y >> 1, seed + 7);
        if (cluster < 0.1) color = ramp[Math.max(0, idx - 1)];
        else if (cluster > 0.9) color = ramp[Math.min(4, idx + 1)];
      }
      const h = 0.42 + 0.2 * wave;
      const rough = 0.22 + (1 - wave) * 0.16;
      plot(c, x, y, color, h, rough);
    }
  }

  // embossed diamond studs on a 16px grid
  const studMap = {
    C: { color: P.cloudCream, height: 0.92, rough: 0.18 },
    G: { color: P.sunGold, height: 0.86, rough: 0.2 },
    S: { color: P.gold, height: 0.78, rough: 0.24 },
    A: { color: P.autumnAmber, height: 0.64, rough: 0.34 },
  };
  for (const [cx, cy] of [
    [8, 8],
    [24, 8],
    [8, 24],
    [24, 24],
  ]) {
    stamp(c, cx - 3, cy - 3, GOLD_STUD, studMap);
    // dark contact pixel at the lower-right tip
    plot(c, cx + 4, cy + 4, P.sepia, 0.36, 0.44);
    plot(c, cx + 3, cy + 4, P.sepia, 0.4, 0.42);
    plot(c, cx + 4, cy + 3, P.sepia, 0.4, 0.42);
  }

  // sparkle glints on the bright sheen band
  const rnd = mulberry32(seed + 19);
  for (let k = 0; k < 4; k++) {
    const x = Math.floor(rnd() * S);
    const y = Math.floor(rnd() * S);
    plot(c, x, y, P.cloudCream, 0.94, 0.16);
    plot(c, x + 1, y, P.sunGold, 0.88, 0.2);
    plot(c, x, y + 1, P.sunGold, 0.88, 0.2);
  }
  c.normalStrength = 3.6;
};
