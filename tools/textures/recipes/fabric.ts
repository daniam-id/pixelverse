import { P, bayer4, clamp01, hash2, plot, type Recipe, type TextureCanvas } from '../palette';

function drawFabric(c: TextureCanvas, ramp: readonly number[], seedOffset: number): void {
  const S = c.size;
  const seed = c.seed + seedOffset;
  const phase = hash2(1, 2, seed) * Math.PI * 2;
  const phase2 = hash2(3, 4, seed) * Math.PI * 2;
  const thresholds = [0.16, 0.42, 0.8];

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const s = (x + y) % S;
      const wave = clamp01(
        0.5 +
          0.42 * Math.sin((2 * Math.PI * s) / S + phase) +
          0.08 * Math.sin((2 * Math.PI * 2 * s) / S + phase2),
      );

      // broad fold bands with a narrow ordered-dither falloff
      const t = wave + (bayer4(x, y) - 0.5) * 0.06;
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
      idx = Math.max(0, Math.min(ramp.length - 1, idx + weave));

      const h = 0.35 + 0.4 * wave + weave * 0.05;
      plot(c, x, y, ramp[idx], h, 0.88 + (1 - wave) * 0.08);
    }
  }
  c.normalStrength = 2.0;
}

export const fabricRed: Recipe = (c) => {
  drawFabric(c, [P.shadowStone, P.waxRed, P.terracotta, P.emberOrange], 11);
};

export const fabricTeal: Recipe = (c) => {
  drawFabric(c, [P.midnightIndigo, P.deepTeal, P.deepTealRoof, P.aqua], 23);
};

export const fabricCream: Recipe = (c) => {
  drawFabric(c, [P.sepia, P.warmLimestone, P.parchment, P.cloudCream], 37);
};
