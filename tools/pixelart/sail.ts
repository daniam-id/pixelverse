import { PixelArt, mulberry32 } from './canvas';
import { ART, bayer } from './palette';

export const SAIL_W = 64;
export const SAIL_H = 192;

/**
 * Windmill sail sprite: timber spar and lattice frame with a cream cloth panel
 * that has folds, a red outer trim and a few tears. Drawn at 64x192 (1:3).
 */
export function buildSail(): PixelArt {
  const c = new PixelArt(SAIL_W, SAIL_H);
  const rnd = mulberry32(4242);
  // cloth panel
  const x0 = 10;
  const x1 = 58;
  const y0 = 8;
  const y1 = 188;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      // fold shading: vertical ripples across the cloth
      const fold = Math.sin((x - x0) * 0.42 + Math.sin(y * 0.05) * 0.8);
      let col: string;
      if (fold > 0.45) col = ART.parchment;
      else if (fold > -0.1) col = ART.clothCream;
      else if (fold > -0.55) col = ART.clothShade;
      else col = ART.rockWarm;
      // subtle dither between fold bands
      if (Math.abs(fold) < 0.12 && bayer(x, y) < 0.5) col = ART.clothCream;
      // red trim along the outer edge and the foot
      if (x >= x1 - 4) col = x === x1 - 4 ? ART.clothRed : x === x1 ? ART.clothRedDark : ART.clothRed;
      if (y >= y1 - 5) col = y === y1 - 5 ? ART.clothRed : ART.clothRedDark;
      // ink outline
      if (x === x0 || x === x1 || y === y0 || y === y1) col = ART.ink;
      c.set(x, y, col);
    }
  }
  // tears: notches cut out of the outer edge and small holes
  const tears: [number, number, number, number][] = [
    [x1 - 3, 44, 4, 6],
    [x1 - 2, 108, 3, 9],
    [x1 - 4, 150, 5, 5],
    [30, 70, 3, 3],
    [42, 128, 2, 4],
    [24, 160, 3, 2],
  ];
  for (const [tx, ty, tw, th] of tears) {
    for (let y = ty; y < ty + th; y++) {
      for (let x = tx; x < tx + tw; x++) {
        const edge = x === tx || y === ty || x === tx + tw - 1 || y === ty + th - 1;
        if (edge) c.set(x, y, ART.ink);
        else c.clear(x, y);
      }
    }
  }
  // a couple of loose threads at the tears
  for (const [tx, ty, , th] of tears.slice(0, 3)) {
    for (let k = 0; k < 3; k++) c.set(tx - 1 - (k % 2), ty + th + k, ART.clothRed);
  }
  // timber spar (vertical) with ink outline
  for (let y = 0; y < SAIL_H; y++) {
    c.set(1, y, ART.ink);
    c.set(2, y, ART.barkLight);
    c.set(3, y, ART.barkLight);
    c.set(4, y, ART.barkWarm);
    c.set(5, y, ART.barkWarm);
    c.set(6, y, ART.barkDark);
    c.set(7, y, ART.ink);
  }
  // horizontal lattice bars over the cloth
  for (let k = 0; k < 6; k++) {
    const by = 10 + k * 32;
    for (let x = 2; x <= 60; x++) {
      c.set(x, by - 1, ART.ink);
      c.set(x, by, ART.barkLight);
      c.set(x, by + 1, ART.barkWarm);
      c.set(x, by + 2, ART.barkDark);
      c.set(x, by + 3, ART.ink);
    }
  }
  // diagonal brace across the cloth
  for (let k = 0; k < 150; k++) {
    const x = 12 + Math.round((k / 150) * 42);
    const y = 14 + k;
    if (y > y1 - 8) break;
    c.set(x, y, ART.barkWarm);
    c.set(x + 1, y, ART.barkDark);
  }
  // a few cloth stitches / patches
  for (let i = 0; i < 10; i++) {
    const sx = 16 + Math.floor(rnd() * 30);
    const sy = 20 + Math.floor(rnd() * 150);
    c.set(sx, sy, ART.rockWarm);
    c.set(sx + 1, sy, ART.rockWarm);
  }
  return c;
}
