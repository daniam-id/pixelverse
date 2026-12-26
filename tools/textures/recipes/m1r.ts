import { P, fill, hash2, mulberry32, plot, tileNoise, wrap, type Recipe } from '../palette';

/**
 * M1-R clean posterized terrain atlases: 3–4 flat value bands per material with
 * hand-placed pixel clusters and no ordered dither, so the 3D ground reads as
 * crafted pixel art instead of screen-door noise.
 */

/** Grass: moss base, large deep-pine shadow patches, sparse sunlit tufts and tiny flowers. */
export const grassClean: Recipe = (c) => {
  const S = c.size;
  const seed = c.seed;
  const rnd = mulberry32(seed + 3);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const n = tileNoise(x, y, S, 2, seed + 1) * 0.62 + tileNoise(x, y, S, 4, seed + 2) * 0.38;
      let col = P.moss;
      if (n < 0.32) col = P.deepPine;
      else if (n > 0.6) col = P.sunlitLeaf;
      plot(c, x, y, col, 0.42 + (n - 0.5) * 0.08, 0.93);
    }
  }
  // tufts on a jittered 8x8 grid: small 3-5 px clusters, lit top-left, dark base
  const cells = 8;
  const cs = S / cells;
  for (let gy = 0; gy < cells; gy++) {
    for (let gx = 0; gx < cells; gx++) {
      if (hash2(gx, gy, seed + 21) < 0.42) continue;
      const cx = Math.round(gx * cs + cs / 2 + (hash2(gx, gy, seed + 22) - 0.5) * 4);
      const cy = Math.round(gy * cs + cs / 2 + (hash2(gx, gy, seed + 23) - 0.5) * 4);
      const w = 3 + Math.floor(rnd() * 3);
      for (let dx = 0; dx < w; dx++) {
        const lit = dx <= Math.floor(w / 2);
        plot(c, cx + dx, cy, lit ? P.sunlitLeaf : P.moss, 0.62, 0.88);
        plot(c, cx + dx, cy + 1, P.moss, 0.56, 0.9);
        plot(c, cx + dx, cy + 2, P.moss, 0.48, 0.93);
      }
      if (rnd() > 0.5) plot(c, cx + 1, cy - 1, P.sunlitLeaf, 0.68, 0.86);
    }
  }
  // tiny flowers: 2x2 heads (same colour so the de-noise pass keeps them), sparse
  for (let k = 0; k < 6; k++) {
    const fx = Math.floor(rnd() * S);
    const fy = Math.floor(rnd() * S);
    const gold = k % 3 === 0;
    const col = gold ? P.sunGold : P.cloudCream;
    for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) plot(c, fx + dx, fy + dy, col, 0.72, 0.82);
  }
  c.normalStrength = 2.2;
};

/** Dirt path: packed sepia earth, damp shadow patches, dry light patches, pebbles and ruts. */
export const dirtPathClean: Recipe = (c) => {
  const S = c.size;
  const seed = c.seed;
  const rnd = mulberry32(seed + 5);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const n = tileNoise(x, y, S, 2, seed + 1) * 0.6 + tileNoise(x, y, S, 5, seed + 2) * 0.4;
      let col = P.sepia;
      if (n < 0.32) col = P.shadowStone;
      else if (n > 0.6) col = P.warmLimestone;
      plot(c, x, y, col, 0.44 + (n - 0.5) * 0.08, 0.93);
    }
  }
  // wheel ruts: two broken horizontal bands
  for (const ry of [16, 46]) {
    for (let x = 0; x < S; x++) {
      if (hash2(x >> 2, ry, seed + 31) < 0.25) continue;
      plot(c, x, ry, P.shadowStone, 0.34, 0.9);
      plot(c, x, ry + 1, P.shadowStone, 0.36, 0.9);
      plot(c, x, ry + 2, P.sepia, 0.42, 0.92);
    }
  }
  // pebbles: small rounded clusters with a lit top and a dark base
  for (let k = 0; k < 7; k++) {
    const px = Math.floor(rnd() * S);
    const py = Math.floor(rnd() * S);
    const w = 2 + Math.floor(rnd() * 2);
    for (let dx = 0; dx < w; dx++) {
      plot(c, px + dx, py, P.warmLimestone, 0.68, 0.86);
      plot(c, px + dx, py + 1, P.weatheredStone, 0.6, 0.88);
      plot(c, px + dx, py + 2, P.shadowStone, 0.46, 0.92);
    }
  }
  c.normalStrength = 2.0;
};

/** Cobblestone: rows of rounded stones with 1 px joints, lit tops and shaded bases. */
export const cobblestoneClean: Recipe = (c) => {
  const S = c.size;
  const seed = c.seed;
  const rnd = mulberry32(seed + 7);
  fill(c, P.shadowStone, 0.3, 0.95);
  const rowH = 8;
  let row = 0;
  for (let y = 0; y < S; y += rowH, row++) {
    let x = -Math.floor(rnd() * 6);
    while (x < S) {
      const w = 9 + Math.floor(rnd() * 4);
      const h = rowH - 1;
      const r = rnd();
      const base = r > 0.6 ? P.weatheredStone : r > 0.25 ? P.warmLimestone : P.weatheredStone;
      const hi = r > 0.5 ? P.cloudCream : P.warmLimestone;
      const lo = r > 0.5 ? P.weatheredStone : P.shadowStone;
      for (let yy = 0; yy < h; yy++) {
        for (let xx = 0; xx < w; xx++) {
          if ((xx === 0 || xx === w - 1) && (yy === 0 || yy === h - 1)) continue;
          let col = base;
          if (yy === 0 && xx > 0 && xx < w - 1) col = hi;
          else if (yy === h - 1 || xx === w - 1) col = lo;
          plot(c, x + xx, y + yy, col, yy === 0 ? 0.72 : yy === h - 1 ? 0.5 : 0.64, 0.9);
        }
      }
      x += w + 1;
    }
  }
  c.normalStrength = 2.4;
};

/** Cliff rock: horizontal strata bands with lit top edges, dark bases and vertical cracks. */
export const cliffRockClean: Recipe = (c) => {
  const S = c.size;
  const seed = c.seed;
  const rnd = mulberry32(seed + 9);
  const bands = [P.weatheredStone, P.warmLimestone, P.sepia, P.weatheredStone, P.shadowStone, P.sepia];
  let y = 0;
  let bi = 0;
  while (y < S) {
    const h = 5 + Math.floor(rnd() * 5);
    const base = bands[bi % bands.length];
    for (let yy = 0; yy < h && y + yy < S; yy++) {
      for (let x = 0; x < S; x++) {
        const wobble = Math.round(Math.sin((x / S) * Math.PI * 2 + bi) * 1.2);
        const row = y + yy + wobble;
        let col = base;
        if (yy === 0) col = P.warmLimestone;
        else if (yy === h - 1) col = P.ink;
        else if (yy === 1) col = base === P.shadowStone ? P.weatheredStone : P.warmLimestone;
        plot(c, x, row, col, yy === 0 ? 0.72 : 0.5 + (yy / h) * 0.12, 0.92);
      }
    }
    y += h;
    bi++;
  }
  // vertical cracks
  for (let k = 0; k < 7; k++) {
    const cx = Math.floor(rnd() * S);
    const cy = Math.floor(rnd() * S);
    const len = 6 + Math.floor(rnd() * 9);
    for (let i = 0; i < len; i++) {
      const x = wrap(cx + Math.round(Math.sin(i * 0.5) * 1.2), S);
      plot(c, x, cy + i, i < 2 ? P.ink : P.shadowStone, 0.32, 0.95);
    }
  }
  // light chips
  for (let k = 0; k < 8; k++) {
    const cx = Math.floor(rnd() * S);
    const cy = Math.floor(rnd() * S);
    plot(c, cx, cy, P.warmLimestone, 0.7, 0.88);
    plot(c, cx + 1, cy, P.warmLimestone, 0.68, 0.88);
    plot(c, cx, cy + 1, P.weatheredStone, 0.6, 0.9);
  }
  c.normalStrength = 2.6;
};
