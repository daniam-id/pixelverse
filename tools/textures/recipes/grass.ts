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

export const grass: Recipe = (c) => {
  const S = c.size;
  const seed = c.seed;
  fill(c, P.deepPine, 0.22, 0.96);

  // large soft moss patches in the gaps between clumps
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const n = tileNoise(x, y, S, 3, seed + 1) * 0.75 + tileNoise(x, y, S, 6, seed + 2) * 0.25;
      if (n > 0.44) {
        const color = ditherPick(x, y, [P.deepPine, P.moss], (n - 0.44) / 0.14);
        if (color === P.moss) plot(c, x, y, P.moss, 0.3, 0.93);
      }
    }
  }

  const rnd = mulberry32(seed + 11);

  const drawBlade = (bx: number, by: number, len: number, lean: number, lit: boolean, wide: boolean) => {
    for (let i = 0; i < len; i++) {
      const t = i / Math.max(1, len - 1);
      const x = wrap(bx + Math.round(lean * t * t * 2.4), S);
      const y = by - i;
      const h = 0.4 + 0.5 * t;
      let left: number;
      if (i === len - 1) left = lit ? P.sunlitLeaf : P.moss;
      else if (i === len - 2) left = lit ? P.sunlitLeaf : P.moss;
      else if (i === 0) left = P.deepPine;
      else left = P.moss;
      const roughL = left === P.sunlitLeaf ? 0.86 : left === P.moss ? 0.91 : 0.95;
      plot(c, x, y, left, h, roughL);
      if (wide && i < len - 1) {
        const right = left === P.sunlitLeaf ? P.moss : left === P.moss ? P.deepPine : P.deepPine;
        plot(c, x + 1, y, right, h - 0.05, right === P.moss ? 0.93 : 0.95);
      }
    }
  };

  const drawTuft = (cx: number, cy: number) => {
    const specs: { dx: number; len: number; lean: number; lit: boolean; wide: boolean; by: number }[] = [];
    for (let dx = -3; dx <= 3; dx++) {
      if (hash2(dx + 5, cx, seed + 31) < 0.12) continue;
      const center = 3 - Math.abs(dx);
      specs.push({
        dx,
        len: 4 + center + Math.floor(rnd() * 2),
        lean: dx < 0 ? -1 : dx > 0 ? 1 : 0,
        lit: dx <= 0 ? rnd() > 0.1 : rnd() > 0.5,
        wide: rnd() < 0.85,
        by: cy + Math.floor((rnd() - 0.5) * 2),
      });
    }
    // a second layer of shorter filler blades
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

  // tufts on a jittered 6x6 grid
  const cells = 6;
  const cellSize = S / cells;
  for (let gy = 0; gy < cells; gy++) {
    for (let gx = 0; gx < cells; gx++) {
      const cx = Math.round(gx * cellSize + cellSize / 2 + (hash2(gx, gy, seed + 21) - 0.5) * 5);
      const cy = Math.round(gy * cellSize + cellSize / 2 + (hash2(gx, gy, seed + 22) - 0.5) * 5);
      drawTuft(cx, cy);
    }
  }

  // loose single blades between tufts
  for (let k = 0; k < 18; k++) {
    const x = Math.floor(rnd() * S);
    const y = Math.floor(rnd() * S);
    drawBlade(x, y, 3 + Math.floor(rnd() * 3), Math.floor(rnd() * 3) - 1, rnd() > 0.4, false);
  }
  c.normalStrength = 2.6;
};
