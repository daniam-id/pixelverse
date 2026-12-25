import {
  P,
  bayer4,
  ellipse,
  hash2,
  mulberry32,
  plot,
  tileNoise,
  wrap,
  type Recipe,
} from '../palette';

export const dirtPath: Recipe = (c) => {
  const S = c.size;
  const seed = c.seed;
  const rnd = mulberry32(seed + 17);

  // packed earth base: sepia with dry (weatheredStone) and damp (shadowStone) patches
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const n = tileNoise(x, y, S, 3, seed + 1) * 0.7 + tileNoise(x, y, S, 6, seed + 2) * 0.3;
      let color = P.sepia;
      if (n < 0.1) color = P.shadowStone;
      else if (n < 0.15) color = bayer4(x, y) < (n - 0.1) / 0.05 ? P.sepia : P.shadowStone;
      else if (n > 0.7) color = P.weatheredStone;
      else if (n > 0.65) color = bayer4(x, y) < (n - 0.65) / 0.05 ? P.weatheredStone : P.sepia;
      const h = 0.45 + (n - 0.5) * 0.12;
      plot(c, x, y, color, h, 0.92);
    }
  }

  // sparse grit specks
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const r = hash2(x, y, seed + 31);
      if (r < 0.02) plot(c, x, y, P.ink, 0.36, 0.95);
      else if (r > 0.985) plot(c, x, y, P.warmLimestone, 0.56, 0.86);
    }
  }

  // footprints along a gently winding path
  const footprint = new Uint8Array(S * S);
  const pathX = (y: number) => 32 + 9 * Math.sin((2 * Math.PI * y) / S + 0.6);
  const stamp = ['.XXX.', 'XXXXX', 'XXXXX', 'XXXXX', '.XXX.', '..X..', '.XXX.', '.XXX.'];
  const drawPrint = (cx: number, cy: number) => {
    const x0 = Math.round(cx) - 2;
    const y0 = Math.round(cy) - 4;
    for (let sy = 0; sy < stamp.length; sy++) {
      for (let sx = 0; sx < 5; sx++) {
        if (stamp[sy][sx] !== 'X') continue;
        const px = wrap(x0 + sx, S);
        const py = wrap(y0 + sy, S);
        footprint[py * S + px] = 1;
        const deep = sy >= 1 && sy <= 3 && sx >= 1 && sx <= 3;
        plot(c, px, py, deep ? P.ink : P.shadowStone, 0.2, 0.9);
      }
    }
    // pushed-up rim along the bottom and right edges of the print
    for (let sy = 0; sy < stamp.length; sy++) {
      for (let sx = 0; sx < 5; sx++) {
        if (stamp[sy][sx] !== 'X') continue;
        const below = sy + 1 < stamp.length && stamp[sy + 1][sx] === 'X';
        const right = sx + 1 < 5 && stamp[sy][sx + 1] === 'X';
        if (!below) {
          const px = wrap(x0 + sx, S);
          const py = wrap(y0 + sy + 1, S);
          if (!footprint[py * S + px]) plot(c, px, py, P.warmLimestone, 0.64, 0.88);
        }
        if (!right) {
          const px = wrap(x0 + sx + 1, S);
          const py = wrap(y0 + sy, S);
          if (!footprint[py * S + px]) plot(c, px, py, P.weatheredStone, 0.6, 0.88);
        }
      }
    }
  };
  for (let k = 0; k < 3; k++) {
    const yc = 4 + k * 20 + Math.floor(rnd() * 3);
    drawPrint(pathX(yc) - 4, yc);
    drawPrint(pathX(yc + 9) + 4, yc + 9);
  }

  // pebbles on a jittered grid, skipping footprints
  const cells = 4;
  const cellSize = S / cells;
  for (let gy = 0; gy < cells; gy++) {
    for (let gx = 0; gx < cells; gx++) {
      if (hash2(gx, gy, seed + 51) < 0.25) continue;
      const cx = gx * cellSize + 5 + hash2(gx, gy, seed + 52) * (cellSize - 10);
      const cy = gy * cellSize + 5 + hash2(gx, gy, seed + 53) * (cellSize - 10);
      const rx = 1.3 + hash2(gx, gy, seed + 54) * 1.0;
      const ry = 1.0 + hash2(gx, gy, seed + 55) * 0.8;
      let blocked = false;
      for (let dy = -3; dy <= 3 && !blocked; dy++) {
        for (let dx = -3; dx <= 3; dx++) {
          if (footprint[wrap(Math.round(cy) + dy, S) * S + wrap(Math.round(cx) + dx, S)]) {
            blocked = true;
            break;
          }
        }
      }
      if (blocked) continue;
      const light = hash2(gx, gy, seed + 56) > 0.45;
      const body = light ? P.warmLimestone : P.weatheredStone;
      const hi = light ? P.cloudCream : P.warmLimestone;
      ellipse(c, cx, cy, rx, ry, body, 0.84, 0.82);
      plot(c, Math.round(cx - rx * 0.4), Math.round(cy - ry * 0.4), hi, 0.9, 0.78);
      plot(c, Math.round(cx + rx * 0.4), Math.round(cy + ry * 0.4), P.shadowStone, 0.7, 0.88);
      plot(c, Math.round(cx + rx * 0.4) + 1, Math.round(cy + ry * 0.4), P.shadowStone, 0.66, 0.88);
    }
  }

  // small cracks
  for (let k = 0; k < 3; k++) {
    let x = Math.floor(rnd() * S);
    let y = Math.floor(rnd() * S);
    const len = 4 + Math.floor(rnd() * 4);
    for (let i = 0; i < len; i++) {
      if (!footprint[wrap(y, S) * S + wrap(x, S)]) plot(c, x, y, P.shadowStone, 0.32, 0.95);
      if (rnd() < 0.5) x += rnd() < 0.5 ? 1 : -1;
      y += 1;
    }
  }
  c.normalStrength = 2.4;
};

interface Cobble {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  tone: number;
  seed: number;
  cracked: boolean;
}

export const cobblestone: Recipe = (c) => {
  const S = c.size;
  const seed = c.seed;
  const rnd = mulberry32(seed + 61);
  const rows = 5;
  const cols = 5;
  const rowH = S / rows;
  const colW = S / cols;
  const stones: Cobble[] = [];
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW / 2);
    for (let col = 0; col < cols; col++) {
      const cx = wrap((col + 0.5) * colW + offset + (rnd() - 0.5) * 2.4, S);
      const cy = (r + 0.5) * rowH + (rnd() - 0.5) * 2;
      const roll = rnd();
      const tone = roll < 0.25 ? 2 : roll < 0.65 ? 3 : 4;
      stones.push({
        cx,
        cy,
        rx: 5.2 + rnd() * 1.1,
        ry: 4.8 + rnd() * 1.0,
        tone,
        seed: Math.floor(rnd() * 1e9),
        cracked: rnd() < 0.22,
      });
    }
  }

  const ramp = [P.ink, P.shadowStone, P.sepia, P.weatheredStone, P.warmLimestone, P.cloudCream];

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      let best: Cobble | null = null;
      let bestD = 1e9;
      let bestNx = 0;
      let bestNy = 0;
      for (const st of stones) {
        let dx = x - st.cx;
        let dy = y - st.cy;
        if (dx > S / 2) dx -= S;
        if (dx < -S / 2) dx += S;
        if (dy > S / 2) dy -= S;
        if (dy < -S / 2) dy += S;
        const nx = dx / st.rx;
        const ny = dy / st.ry;
        const d = nx * nx + ny * ny;
        if (d < bestD) {
          bestD = d;
          best = st;
          bestNx = nx;
          bestNy = ny;
        }
      }

      if (!best || bestD > 1) {
        const m = hash2(x, y, seed + 71);
        const color = m < 0.45 ? P.ink : m < 0.88 ? P.shadowStone : P.sepia;
        plot(c, x, y, color, 0.12 + hash2(x, y, seed + 72) * 0.05, 0.96);
        continue;
      }

      let tone = best.tone;
      const edge = bestNx + bestNy;
      if (bestD > 0.5 && edge < -0.35) {
        tone = Math.min(5, tone + 1);
      } else if (bestD > 0.5 && edge > 0.35) {
        tone = Math.max(1, tone - 1);
      } else {
        const cluster = hash2(x >> 1, y >> 1, best.seed);
        if (cluster < 0.08) tone = Math.max(1, tone - 1);
        else if (cluster > 0.93) tone = Math.min(4, tone + 1);
      }

      // rare bright glint on the top-left rim
      if (best.tone === 4 && bestD > 0.78 && edge < -0.55 && hash2(x, y, best.seed + 3) > 0.55) {
        tone = 5;
      }

      if (best.cracked) {
        const dx = x - best.cx;
        const dy = y - best.cy;
        if (Math.abs(dy - dx * 0.4) < 0.55 && Math.abs(dx) < best.rx * 0.7) {
          tone = 1;
        }
      }

      const h = 0.55 + 0.35 * (1 - bestD);
      const rough = 0.82 + (best.tone - 3) * 0.02 + hash2(x >> 1, y >> 1, best.seed + 7) * 0.04;
      plot(c, x, y, ramp[tone], h, rough);
    }
  }
  c.normalStrength = 2.8;
};
