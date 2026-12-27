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

interface GrainLine {
  y0: number;
  amp: number;
  wavelength: number;
  phase: number;
  color: number;
  thick: boolean;
  gapSeed: number;
}

function drawKnot(c: TextureCanvas, cx: number, cy: number): void {
  for (let dy = -4; dy <= 4; dy++) {
    for (let dx = -5; dx <= 5; dx++) {
      const d = Math.hypot(dx, dy * 1.25);
      if (d < 1.2) {
        plot(c, cx + dx, cy + dy, P.ink, 0.74, 0.88);
      } else if (d < 2.2) {
        plot(c, cx + dx, cy + dy, P.shadowStone, 0.66, 0.86);
      } else if (d < 3.2) {
        const lit = dx + dy < 0;
        plot(c, cx + dx, cy + dy, lit ? P.autumnAmber : P.sepia, lit ? 0.64 : 0.54, 0.82);
      } else if (d < 4.0) {
        const shadow = dx + dy > 0;
        plot(c, cx + dx, cy + dy, shadow ? P.shadowStone : P.sepia, shadow ? 0.44 : 0.56, 0.84);
      }
    }
  }
  plot(c, cx - 1, cy - 1, P.shadowStone, 0.7, 0.86);
  plot(c, cx, cy, P.ink, 0.74, 0.88);
  plot(c, cx + 1, cy, P.ink, 0.74, 0.88);
  plot(c, cx, cy + 1, P.ink, 0.74, 0.88);
  plot(c, cx + 1, cy + 1, P.shadowStone, 0.68, 0.86);
}

export const timber: Recipe = (c) => {
  const S = c.size;
  const seed = c.seed;
  fill(c, P.sepia, 0.55, 0.84);
  const rnd = mulberry32(seed + 9);

  // broad warm/cool bands along the grain, dithered at the edges
  const phase = rnd() * Math.PI * 2;
  for (let y = 0; y < S; y++) {
    const band = 0.5 + 0.5 * Math.sin((2 * Math.PI * 2 * y) / S + phase);
    for (let x = 0; x < S; x++) {
      if (band > 0.86) plot(c, x, y, P.autumnAmber, 0.6, 0.8);
      else if (band < 0.14) plot(c, x, y, P.shadowStone, 0.48, 0.86);
    }
  }

  // long wavy grain lines, mostly dark with warm highlights
  const lines: GrainLine[] = [];
  for (let k = 0; k < 8; k++) {
    const roll = rnd();
    lines.push({
      y0: Math.floor(rnd() * S),
      amp: rnd() < 0.55 ? 1 : 0,
      wavelength: rnd() < 0.5 ? 16 : 32,
      phase: rnd() * Math.PI * 2,
      color: roll < 0.5 ? P.shadowStone : roll < 0.72 ? P.ink : P.autumnAmber,
      thick: rnd() < 0.3,
      gapSeed: Math.floor(rnd() * 1e9),
    });
  }
  for (const ln of lines) {
    const h = ln.color === P.autumnAmber ? 0.64 : ln.color === P.ink ? 0.38 : 0.45;
    const r = ln.color === P.autumnAmber ? 0.78 : 0.86;
    for (let x = 0; x < S; x++) {
      if (hash2(x >> 2, ln.gapSeed, seed + 21) < 0.14) continue;
      const y = wrap(
        Math.round(ln.y0 + ln.amp * Math.sin((2 * Math.PI * x) / ln.wavelength + ln.phase)),
        S,
      );
      plot(c, x, y, ln.color, h, r);
      if (ln.thick && hash2(x >> 3, ln.gapSeed, seed + 22) > 0.35) {
        plot(c, x, y + 1, ln.color, h - 0.04, r);
      }
    }
  }

  // knots with concentric rings
  for (let k = 0; k < 2; k++) {
    const cx = Math.floor(rnd() * S);
    const cy = Math.floor(rnd() * S);
    drawKnot(c, cx, cy);
  }

  // short hand-cut grain dashes
  for (let k = 0; k < 14; k++) {
    const x = Math.floor(rnd() * S);
    const y = Math.floor(rnd() * S);
    const len = 2 + Math.floor(rnd() * 3);
    const light = rnd() < 0.45;
    const color = light ? P.autumnAmber : P.shadowStone;
    for (let i = 0; i < len; i++) {
      plot(c, x + i, y, color, light ? 0.62 : 0.44, light ? 0.8 : 0.86);
    }
  }
  c.normalStrength = 2.2;
};

export const woodPlanks: Recipe = (c) => {
  const S = c.size;
  const seed = c.seed;
  const plankW = 8;
  const rnd = mulberry32(seed + 33);

  interface PlankInfo {
    light: number;
    dark: number;
    base: number;
    seed: number;
    joints: number[];
  }
  const planks: PlankInfo[] = [];
  for (let p = 0; p < S / plankW; p++) {
    const roll = hash2(p, 3, seed + 5);
    const light = roll > 0.62 ? P.autumnAmber : P.sepia;
    const dark = roll < 0.3 ? P.ink : P.shadowStone;
    planks.push({
      light,
      dark,
      base: P.sepia,
      seed: seed + p * 131,
      joints: [],
    });
  }
  // end joints on two planks
  for (let k = 0; k < 2; k++) {
    const p = Math.floor(rnd() * planks.length);
    planks[p].joints.push(9 + Math.floor(rnd() * 14));
  }

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const p = Math.floor(x / plankW);
      const lx = x % plankW;
      const info = planks[p];
      const pSeed = info.seed;

      if (lx === 0) {
        plot(c, x, y, hash2(y, p, seed + 7) < 0.3 ? P.shadowStone : P.ink, 0.1, 0.95);
        continue;
      }

      const baseH = 0.62 + hash2(p, 0, pSeed + 1) * 0.06;
      let color = info.base;
      let h = baseH;
      let r = 0.84;

      // vertical grain: wavy 1px lines at fixed lanes per plank
      const lane = lx - 1;
      const wave = Math.round(Math.sin((2 * Math.PI * y) / 32 + hash2(p, 1, pSeed + 2) * 6.28));
      const grainLane = 2 + ((p * 2) % 4);
      if (lane === grainLane + wave && hash2(y >> 2, p, pSeed + 3) > 0.18) {
        color = info.dark;
        h = baseH - 0.07;
        r = 0.88;
      } else if (lane === ((grainLane + 3) % 5) + wave && hash2(y >> 2, p, pSeed + 4) > 0.3) {
        color = info.light;
        h = baseH + 0.05;
        r = 0.8;
      } else if (hash2(y >> 1, lx, pSeed + 8) > 0.86) {
        color = info.light;
        h = baseH + 0.03;
      } else if (hash2(y >> 1, lx, pSeed + 9) < 0.1) {
        color = info.dark;
        h = baseH - 0.04;
      }

      // edge highlights and shadows
      if (lx === 1) {
        color = info.light;
        h = baseH + 0.09;
        r = 0.78;
      } else if (lx === plankW - 1) {
        color = info.dark;
        h = baseH - 0.11;
        r = 0.9;
      }

      // end joints
      for (const jy of info.joints) {
        if (y === jy) {
          color = P.ink;
          h = 0.14;
          r = 0.95;
        } else if (y === jy + 1) {
          color = info.light;
          h = baseH + 0.08;
          r = 0.78;
        }
      }

      plot(c, x, y, color, h, r);
    }
  }

  // knots on two planks
  for (let k = 0; k < 2; k++) {
    const p = Math.floor(rnd() * planks.length);
    const cx = p * plankW + 4;
    const cy = 8 + Math.floor(rnd() * 16);
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const d = Math.hypot(dx, dy * 1.2);
        if (d < 0.9) plot(c, cx + dx, cy + dy, P.ink, 0.7, 0.88);
        else if (d < 1.7) plot(c, cx + dx, cy + dy, P.shadowStone, 0.62, 0.86);
        else if (d < 2.3 && dx + dy < 0) plot(c, cx + dx, cy + dy, P.autumnAmber, 0.64, 0.8);
      }
    }
  }

  // nails near the top and bottom of each plank
  for (let p = 0; p < S / plankW; p++) {
    const nx = p * plankW + 4;
    for (const ny of [3, S - 5]) {
      plot(c, nx, ny, P.cloudCream, 0.92, 0.38);
      plot(c, nx + 1, ny, P.warmLimestone, 0.88, 0.42);
      plot(c, nx, ny + 1, P.warmLimestone, 0.86, 0.42);
      plot(c, nx + 1, ny + 1, P.shadowStone, 0.62, 0.72);
      plot(c, nx, ny + 2, P.shadowStone, 0.5, 0.86);
    }
  }
  c.normalStrength = 2.4;
};
