import {
  P,
  dither2,
  fill,
  hash2,
  mulberry32,
  plot,
  stamp,
  tileNoise,
  wrap,
  type Recipe,
} from '../palette';

export const grass: Recipe = (c) => {
  const S = c.size;
  const seed = c.seed;
  fill(c, P.deepPine, 0.22, 0.95);

  // large moss patches in the gaps between clumps, ordered-dithered at the edges
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const n = tileNoise(x, y, S, 3, seed + 1) * 0.7 + tileNoise(x, y, S, 6, seed + 2) * 0.3;
      if (n > 0.42) {
        const color = dither2(x, y, P.deepPine, P.moss, (n - 0.42) / 0.08);
        if (color === P.moss) plot(c, x, y, P.moss, 0.3, 0.93);
      }
    }
  }

  // 2x2 tone clusters in the ground for hand-placed texture
  for (let y = 0; y < S; y += 2) {
    for (let x = 0; x < S; x += 2) {
      const roll = hash2(x >> 1, y >> 1, seed + 5);
      if (roll < 0.08) {
        for (let dy = 0; dy < 2; dy++) {
          for (let dx = 0; dx < 2; dx++) plot(c, x + dx, y + dy, P.deepPine, 0.2, 0.95);
        }
      } else if (roll > 0.93) {
        for (let dy = 0; dy < 2; dy++) {
          for (let dx = 0; dx < 2; dx++) plot(c, x + dx, y + dy, P.moss, 0.32, 0.92);
        }
      }
    }
  }

  const rnd = mulberry32(seed + 11);

  const drawBlade = (
    bx: number,
    by: number,
    len: number,
    lean: number,
    lit: boolean,
    wide: boolean,
  ) => {
    for (let i = 0; i < len; i++) {
      const t = i / Math.max(1, len - 1);
      const x = wrap(bx + Math.round(lean * t * t * 2.4), S);
      const y = by - i;
      const h = 0.4 + 0.48 * t;
      let left: number;
      if (i >= len - 2) left = lit ? P.sunlitLeaf : P.moss;
      else if (i === 0) left = P.deepPine;
      else left = P.moss;
      const roughL = left === P.sunlitLeaf ? 0.86 : left === P.moss ? 0.91 : 0.95;
      plot(c, x, y, left, h, roughL);
      if (wide && i < len - 1) {
        const right = left === P.sunlitLeaf ? P.moss : P.deepPine;
        plot(c, x + 1, y, right, h - 0.05, right === P.moss ? 0.93 : 0.95);
      }
    }
  };

  const drawTuft = (cx: number, cy: number) => {
    const specs: { dx: number; len: number; lean: number; lit: boolean; wide: boolean; by: number }[] =
      [];
    for (let dx = -3; dx <= 3; dx++) {
      if (hash2(dx + 5, cx, seed + 31) < 0.14) continue;
      const center = 3 - Math.abs(dx);
      specs.push({
        dx,
        len: 4 + center + Math.floor(rnd() * 2),
        lean: dx < 0 ? -1 : dx > 0 ? 1 : 0,
        lit: dx <= 0 ? rnd() > 0.12 : rnd() > 0.55,
        wide: rnd() < 0.85,
        by: cy + Math.floor((rnd() - 0.5) * 2),
      });
    }
    for (let k = 0; k < 2; k++) {
      const dx = Math.floor(rnd() * 5) - 2;
      specs.push({
        dx,
        len: 3 + Math.floor(rnd() * 2),
        lean: dx < 0 ? -1 : dx > 0 ? 1 : 0,
        lit: rnd() > 0.4,
        wide: rnd() < 0.6,
        by: cy + 1 + Math.floor(rnd() * 2),
      });
    }
    specs.sort((a, b) => b.dx - a.dx);
    for (const s of specs) drawBlade(wrap(cx + s.dx, S), wrap(s.by, S), s.len, s.lean, s.lit, s.wide);
  };

  // tufts on a jittered 7x7 grid
  const cells = 7;
  const cellSize = S / cells;
  for (let gy = 0; gy < cells; gy++) {
    for (let gx = 0; gx < cells; gx++) {
      const cx = Math.round(gx * cellSize + cellSize / 2 + (hash2(gx, gy, seed + 21) - 0.5) * 4);
      const cy = Math.round(gy * cellSize + cellSize / 2 + (hash2(gx, gy, seed + 22) - 0.5) * 4);
      drawTuft(cx, cy);
    }
  }

  // loose single blades between tufts
  for (let k = 0; k < 16; k++) {
    const x = Math.floor(rnd() * S);
    const y = Math.floor(rnd() * S);
    drawBlade(x, y, 3 + Math.floor(rnd() * 3), Math.floor(rnd() * 3) - 1, rnd() > 0.4, false);
  }

  // small clover clusters
  for (let k = 0; k < 9; k++) {
    const x = Math.floor(rnd() * S);
    const y = Math.floor(rnd() * S);
    plot(c, x, y, P.sunlitLeaf, 0.66, 0.88);
    plot(c, x + 1, y, P.moss, 0.6, 0.9);
    plot(c, x, y + 1, P.moss, 0.58, 0.91);
    plot(c, x + 1, y + 1, P.deepPine, 0.5, 0.94);
  }

  // tiny flowers: white and gold heads on short stems
  const flowerWhite = ['.W.', 'WYW', '.W.'];
  const flowerGold = ['.G.', 'GEG', '.G.'];
  for (let k = 0; k < 7; k++) {
    const fx = Math.floor(rnd() * S);
    const fy = Math.floor(rnd() * S);
    const gold = k % 3 === 2;
    const stemLen = 2 + Math.floor(rnd() * 2);
    for (let i = 1; i <= stemLen; i++) {
      plot(c, fx + 1, fy + 2 + i, i === stemLen ? P.deepPine : P.moss, 0.5, 0.92);
    }
    plot(c, fx + 2, fy + 3, P.deepPine, 0.42, 0.94);
    stamp(
      c,
      fx,
      fy,
      gold ? flowerGold : flowerWhite,
      gold
        ? {
            G: { color: P.sunGold, height: 0.9, rough: 0.8 },
            E: { color: P.emberOrange, height: 0.86, rough: 0.82 },
          }
        : {
            W: { color: P.cloudCream, height: 0.9, rough: 0.8 },
            Y: { color: P.sunGold, height: 0.86, rough: 0.82 },
          },
    );
  }
  c.normalStrength = 2.6;
};
