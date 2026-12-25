import { PixelArt } from './canvas';
import { ART } from './palette';

export const SIGN_CELL_W = 96;
export const SIGN_CELL_H = 64;
export const SIGN_ATLAS_COLS = 4;
export const SIGN_ATLAS_ROWS = 2;

const FONT: Record<string, string[]> = {
  A: ['010', '101', '111', '101', '101'],
  B: ['110', '101', '110', '101', '110'],
  C: ['011', '100', '100', '100', '011'],
  D: ['110', '101', '101', '101', '110'],
  E: ['111', '100', '110', '100', '111'],
  F: ['111', '100', '110', '100', '100'],
  G: ['011', '100', '101', '101', '011'],
  H: ['101', '101', '111', '101', '101'],
  I: ['111', '010', '010', '010', '111'],
  J: ['001', '001', '001', '101', '010'],
  K: ['101', '101', '110', '101', '101'],
  L: ['100', '100', '100', '100', '111'],
  M: ['101', '111', '111', '101', '101'],
  N: ['101', '111', '111', '111', '101'],
  O: ['010', '101', '101', '101', '010'],
  P: ['110', '101', '110', '100', '100'],
  Q: ['010', '101', '101', '111', '011'],
  R: ['110', '101', '110', '101', '101'],
  S: ['011', '100', '010', '001', '110'],
  T: ['111', '010', '010', '010', '010'],
  U: ['101', '101', '101', '101', '111'],
  V: ['101', '101', '101', '101', '010'],
  W: ['101', '101', '111', '111', '101'],
  X: ['101', '101', '010', '101', '101'],
  Y: ['101', '101', '010', '010', '010'],
  Z: ['111', '001', '010', '100', '111'],
  ' ': ['000', '000', '000', '000', '000'],
};

function drawText(c: PixelArt, text: string, x: number, y: number, scale: number, color: string, shadow: string): void {
  let cx = x;
  for (const ch of text) {
    const glyph = FONT[ch] ?? FONT[' '];
    for (let gy = 0; gy < 5; gy++) {
      for (let gx = 0; gx < 3; gx++) {
        if (glyph[gy][gx] !== '1') continue;
        for (let sy = 0; sy < scale; sy++) {
          for (let sx = 0; sx < scale; sx++) {
            c.set(cx + gx * scale + sx + 1, y + gy * scale + sy + 1, shadow);
          }
        }
      }
    }
    for (let gy = 0; gy < 5; gy++) {
      for (let gx = 0; gx < 3; gx++) {
        if (glyph[gy][gx] !== '1') continue;
        for (let sy = 0; sy < scale; sy++) {
          for (let sx = 0; sx < scale; sx++) {
            c.set(cx + gx * scale + sx, y + gy * scale + sy, color);
          }
        }
      }
    }
    cx += 4 * scale;
  }
}

function drawBoard(c: PixelArt, w = 92, h = 56): void {
  const x0 = Math.round((SIGN_CELL_W - w) / 2);
  const y0 = Math.round((SIGN_CELL_H - h) / 2);
  // ink outline
  c.rect(x0 - 2, y0 - 2, w + 4, h + 4, ART.ink);
  // gold inner border
  c.rect(x0, y0, w, h, ART.gold);
  c.rect(x0 + 2, y0 + 2, w - 4, h - 4, ART.ink);
  // wood face
  c.rect(x0 + 3, y0 + 3, w - 6, h - 6, ART.signWood);
  for (let y = y0 + 3; y < y0 + h - 3; y++) {
    for (let x = x0 + 3; x < x0 + w - 3; x++) {
      const plank = Math.floor((y - y0) / 9) % 2;
      if (plank === 0) c.set(x, y, ART.signWoodLight);
      if ((y - y0) % 9 === 0) c.set(x, y, ART.signWoodDark);
      if ((x + y * 3) % 23 === 0) c.set(x, y, ART.signWoodDark);
    }
  }
  // corner studs
  for (const [sx, sy] of [
    [x0 + 4, y0 + 4],
    [x0 + w - 6, y0 + 4],
    [x0 + 4, y0 + h - 6],
    [x0 + w - 6, y0 + h - 6],
  ]) {
    c.rect(sx, sy, 2, 2, ART.gold);
  }
}

function drawIcon(c: PixelArt, kind: string, x: number, y: number): void {
  const s = 2;
  const px = (dx: number, dy: number, col: string, w = 1, h = 1) => c.rect(x + dx * s, y + dy * s, w * s, h * s, col);
  if (kind === 'lantern') {
    px(4, 0, ART.ink, 4, 1);
    px(5, 1, ART.ink, 2, 1);
    px(2, 2, ART.ink, 8, 1);
    px(2, 3, ART.gold, 8, 7);
    px(3, 4, ART.sunGold, 6, 5);
    px(4, 5, ART.cloudCream, 4, 3);
    px(2, 10, ART.ink, 8, 1);
    px(4, 11, ART.ink, 4, 1);
  } else if (kind === 'windmill') {
    px(4, 4, ART.ink, 4, 8);
    px(5, 5, ART.rockHi, 2, 6);
    px(1, 1, ART.ink, 2, 2);
    px(9, 1, ART.ink, 2, 2);
    px(1, 9, ART.ink, 2, 2);
    px(9, 9, ART.ink, 2, 2);
    px(5, 0, ART.ink, 2, 4);
    px(5, 8, ART.ink, 2, 4);
    px(2, 5, ART.ink, 4, 2);
    px(6, 5, ART.ink, 4, 2);
    px(4, 4, ART.gold, 4, 4);
  } else if (kind === 'bell') {
    px(4, 0, ART.ink, 4, 1);
    px(3, 1, ART.gold, 6, 1);
    px(2, 2, ART.gold, 8, 2);
    px(1, 4, ART.gold, 10, 4);
    px(2, 8, ART.gold, 8, 1);
    px(4, 9, ART.sunGold, 4, 1);
    px(5, 10, ART.ink, 2, 1);
    px(3, 3, ART.sunGold, 2, 4);
  } else if (kind === 'house') {
    px(1, 5, ART.ink, 10, 1);
    px(2, 4, ART.terracotta, 8, 1);
    px(3, 3, ART.terracotta, 6, 1);
    px(4, 2, ART.terracotta, 4, 1);
    px(5, 1, ART.terracotta, 2, 1);
    px(2, 6, ART.rockHi, 8, 5);
    px(3, 7, ART.ink, 2, 4);
    px(7, 7, ART.glowGold, 2, 2);
  } else if (kind === 'crate') {
    px(1, 2, ART.ink, 10, 9);
    px(2, 3, ART.signWood, 8, 7);
    px(2, 3, ART.signWoodLight, 8, 1);
    px(2, 9, ART.signWoodDark, 8, 1);
    px(2, 3, ART.signWoodDark, 1, 7);
    px(9, 3, ART.signWoodDark, 1, 7);
    px(3, 4, ART.signWoodLight, 6, 1);
    px(3, 7, ART.signWoodLight, 6, 1);
  } else if (kind === 'hammer') {
    px(2, 2, ART.ink, 8, 3);
    px(3, 3, ART.metalIron, 6, 1);
    px(5, 5, ART.ink, 2, 6);
    px(5, 6, ART.signWood, 2, 4);
    px(1, 1, ART.rockHi, 2, 1);
  } else if (kind === 'arrow') {
    px(1, 5, ART.ink, 8, 2);
    px(7, 3, ART.ink, 2, 6);
    px(9, 4, ART.ink, 1, 4);
    px(10, 5, ART.ink, 1, 2);
    px(2, 5, ART.gold, 6, 1);
  } else {
    px(1, 4, ART.ink, 10, 3);
    px(3, 2, ART.ink, 6, 2);
    px(3, 7, ART.ink, 6, 2);
    px(4, 4, ART.cloudCream, 4, 3);
    px(5, 3, ART.cloudSun, 2, 1);
  }
}

export interface SignSpec {
  id: string;
  col: number;
  row: number;
  icon: string;
  lines: string[];
}

export const SIGN_SPRITES: SignSpec[] = [
  { id: 'inn', col: 0, row: 0, icon: 'lantern', lines: ['INN'] },
  { id: 'windmill', col: 1, row: 0, icon: 'windmill', lines: ['MILL'] },
  { id: 'green', col: 2, row: 0, icon: 'bell', lines: ['GREEN'] },
  { id: 'elder', col: 3, row: 0, icon: 'house', lines: ['ELDER'] },
  { id: 'storehouse', col: 0, row: 1, icon: 'crate', lines: ['STORE'] },
  { id: 'workshop', col: 1, row: 1, icon: 'hammer', lines: ['WORK'] },
  { id: 'arrival', col: 2, row: 1, icon: 'arrow', lines: ['ORIGIN', 'VILLAGE'] },
  { id: 'overlook', col: 3, row: 1, icon: 'cloud', lines: ['VIEW'] },
];

export function buildSignAtlas(): PixelArt {
  const atlas = new PixelArt(SIGN_CELL_W * SIGN_ATLAS_COLS, SIGN_CELL_H * SIGN_ATLAS_ROWS);
  for (const spec of SIGN_SPRITES) {
    const cell = new PixelArt(SIGN_CELL_W, SIGN_CELL_H);
    drawBoard(cell);
    drawIcon(cell, spec.icon, 8, 18);
    if (spec.lines.length === 1) {
      const scale = 2;
      const w = spec.lines[0].length * 4 * scale - scale;
      drawText(cell, spec.lines[0], 38 + Math.round((48 - w) / 2), 32 - Math.round((5 * scale) / 2), scale, ART.parchment, ART.ink);
    } else {
      spec.lines.forEach((line, i) => {
        const w = line.length * 4 - 1;
        drawText(cell, line, 38 + Math.round((48 - w) / 2), 20 + i * 12, 1, ART.parchment, ART.ink);
      });
    }
    atlas.blit(cell, spec.col * SIGN_CELL_W, spec.row * SIGN_CELL_H);
  }
  return atlas;
}
