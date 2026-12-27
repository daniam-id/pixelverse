#!/usr/bin/env node
// Builds the original PIXELVERSE pixel-lettering wordmark and compact mark.
//   node tools/identity/build-wordmark.mjs
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..');
const OUT = path.join(ROOT, 'public/assets/ui');

const C = {
  midnightIndigo: '#1B1F3B',
  duskViolet: '#3A2E5C',
  horizonPeach: '#F2A65A',
  cloudCream: '#F6E7C8',
  sunGold: '#FFC857',
  autumnAmber: '#D98E3B',
  terracotta: '#B5533C',
  waxRed: '#A63A32',
  emberOrange: '#FF8A3D',
  gold: '#F2C14E',
  ink: '#2B2118',
  deepTeal: '#1E5F6E',
  runeCyan: '#7FE3E0',
  foam: '#D9F2F0',
};

const GLYPHS = {
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
};

const WORD = 'PIXELVERSE';
const CELL = 10;
const GAP = 1;
const WORD_GAP = 3;

function layoutWord() {
  const cells = [];
  let x = 0;
  for (let i = 0; i < WORD.length; i++) {
    const ch = WORD[i];
    const glyph = GLYPHS[ch];
    for (let r = 0; r < glyph.length; r++) {
      for (let c = 0; c < glyph[r].length; c++) {
        if (glyph[r][c] === '1') cells.push({ x: x + c, y: r, ch });
      }
    }
    x += 5 + (ch === 'L' ? WORD_GAP : GAP);
  }
  return { cells, width: x - (WORD_GAP - GAP) };
}

function renderWordmark() {
  const { cells, width } = layoutWord();
  const totalW = width * CELL;
  const padX = 55;
  const top = 58;
  const vbW = totalW + padX * 2 + 30;
  const vbH = 168;
  const key = (x, y) => `${x},${y}`;
  const lit = new Set(cells.map((c) => key(c.x, c.y)));
  const parts = [];

  // Drop shadow: one cell down-right, wax red, merged into horizontal runs.
  const shadow = new Set(cells.map((c) => key(c.x + 1, c.y + 1)));
  const shadowRuns = [];
  for (let y = 0; y < 9; y++) {
    let runStart = null;
    for (let x = 0; x <= width + 1; x++) {
      const on = shadow.has(key(x, y)) && !lit.has(key(x, y));
      if (on && runStart === null) runStart = x;
      if (!on && runStart !== null) {
        shadowRuns.push({ x: runStart, y, w: x - runStart });
        runStart = null;
      }
    }
  }
  parts.push('<g id="shadow">');
  for (const r of shadowRuns) {
    parts.push(
      `<rect x="${padX + r.x * CELL}" y="${top + r.y * CELL}" width="${r.w * CELL}" height="${CELL}" fill="${C.waxRed}"/>`,
    );
  }
  parts.push('</g>');

  // Gold letter cells with baked top-left bevel.
  parts.push('<g id="letters">');
  for (const cell of cells) {
    const px = padX + cell.x * CELL;
    const py = top + cell.y * CELL;
    const up = lit.has(key(cell.x, cell.y - 1));
    const down = lit.has(key(cell.x, cell.y + 1));
    const left = lit.has(key(cell.x - 1, cell.y));
    const right = lit.has(key(cell.x + 1, cell.y));
    parts.push(`<rect x="${px}" y="${py}" width="${CELL}" height="${CELL}" fill="${C.gold}"/>`);
    if (!up) parts.push(`<rect x="${px}" y="${py}" width="${CELL}" height="2.5" fill="${C.sunGold}"/>`);
    if (!left) parts.push(`<rect x="${px}" y="${py}" width="2.5" height="${CELL}" fill="${C.sunGold}"/>`);
    if (!down) parts.push(`<rect x="${px}" y="${py + CELL - 2.5}" width="${CELL}" height="2.5" fill="${C.autumnAmber}"/>`);
    if (!right) parts.push(`<rect x="${px + CELL - 2.5}" y="${py}" width="2.5" height="${CELL}" fill="${C.autumnAmber}"/>`);
  }
  parts.push('</g>');

  // Cream glints on the top-left pixel of each letter.
  parts.push('<g id="glints">');
  const seen = new Set();
  for (const cell of cells) {
    if (seen.has(cell.ch)) continue;
    seen.add(cell.ch);
    const px = padX + cell.x * CELL;
    const py = top + cell.y * CELL;
    parts.push(`<rect x="${px + 2.5}" y="${py + 2.5}" width="3" height="3" fill="${C.cloudCream}"/>`);
  }
  parts.push('</g>');

  // Lantern hanging over the word gap.
  const gapCenter = padX + (24 + 5 + 1.5) * CELL; // center of the 3-cell gap between L and V
  const lx = gapCenter - 16;
  parts.push(`<g id="lantern">`);
  // bracket arm
  parts.push(`<rect x="${gapCenter - 46}" y="10" width="92" height="5" fill="${C.gold}"/>`);
  parts.push(`<rect x="${gapCenter - 46}" y="10" width="92" height="2" fill="${C.sunGold}"/>`);
  parts.push(`<rect x="${gapCenter - 46}" y="15" width="92" height="2" fill="${C.autumnAmber}"/>`);
  parts.push(`<rect x="${gapCenter - 50}" y="6" width="8" height="8" fill="${C.gold}"/>`);
  parts.push(`<rect x="${gapCenter + 42}" y="6" width="8" height="8" fill="${C.gold}"/>`);
  parts.push(`<rect x="${gapCenter - 50}" y="6" width="8" height="3" fill="${C.sunGold}"/>`);
  parts.push(`<rect x="${gapCenter + 42}" y="6" width="8" height="3" fill="${C.sunGold}"/>`);
  // chain
  parts.push(`<rect x="${gapCenter - 2}" y="17" width="4" height="8" fill="${C.gold}"/>`);
  // lantern cap
  parts.push(`<rect x="${lx + 8}" y="25" width="16" height="5" fill="${C.gold}"/>`);
  parts.push(`<rect x="${lx + 8}" y="25" width="16" height="2" fill="${C.sunGold}"/>`);
  parts.push(`<rect x="${lx + 4}" y="30" width="24" height="4" fill="${C.gold}"/>`);
  parts.push(`<rect x="${lx + 4}" y="30" width="24" height="2" fill="${C.sunGold}"/>`);
  // glass body
  parts.push(`<rect x="${lx + 4}" y="34" width="24" height="22" fill="${C.ink}"/>`);
  parts.push(`<rect x="${lx + 6}" y="36" width="20" height="18" fill="${C.emberOrange}"/>`);
  parts.push(`<rect x="${lx + 9}" y="38" width="14" height="14" fill="${C.sunGold}"/>`);
  parts.push(`<rect x="${lx + 12}" y="40" width="8" height="10" fill="${C.cloudCream}"/>`);
  // side posts
  parts.push(`<rect x="${lx + 4}" y="34" width="3" height="22" fill="${C.gold}"/>`);
  parts.push(`<rect x="${lx + 25}" y="34" width="3" height="22" fill="${C.gold}"/>`);
  parts.push(`<rect x="${lx + 4}" y="34" width="3" height="22" fill="${C.sunGold}" opacity="0.55"/>`);
  // base
  parts.push(`<rect x="${lx + 4}" y="56" width="24" height="4" fill="${C.gold}"/>`);
  parts.push(`<rect x="${lx + 8}" y="60" width="16" height="4" fill="${C.autumnAmber}"/>`);
  parts.push(`<rect x="${lx + 12}" y="64" width="8" height="3" fill="${C.gold}"/>`);
  // glow pixels
  const glow = [
    [lx - 8, 40, 4],
    [lx - 4, 48, 3],
    [lx + 32, 40, 4],
    [lx + 30, 48, 3],
    [lx + 12, 20, 3],
    [lx + 20, 20, 3],
  ];
  for (const [gx, gy, s] of glow) {
    parts.push(`<rect x="${gx}" y="${gy}" width="${s}" height="${s}" fill="${C.sunGold}"/>`);
  }
  parts.push('</g>');

  // Compass rose at the right end, drawn on a 13x13 pixel grid (4 units per cell).
  const cx = padX + totalW + 38;
  const cy = top + 35;
  parts.push(`<g id="compass">`);
  const rose = [
    '......#......',
    '......#......',
    '.....###.....',
    '.....###.....',
    '....#####....',
    '..#########..',
    '.###wwwww###.',
    '..#########..',
    '....#####....',
    '.....###.....',
    '.....###.....',
    '......#......',
    '......#......',
  ];
  const rc = 4;
  for (let y = 0; y < rose.length; y++) {
    for (let x = 0; x < rose[y].length; x++) {
      const ch = rose[y][x];
      if (ch === '.') continue;
      let fill = C.gold;
      if (ch === 'w') fill = x === 6 && y === 6 ? C.emberOrange : C.cloudCream;
      else if (x + y < 12) fill = C.sunGold;
      else if (x + y > 12) fill = C.autumnAmber;
      parts.push(
        `<rect x="${cx + (x - 6) * rc}" y="${cy + (y - 6) * rc}" width="${rc}" height="${rc}" fill="${fill}"/>`,
      );
    }
  }
  parts.push('</g>');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vbW} ${vbH}" width="${vbW}" height="${vbH}" role="img" aria-label="PIXELVERSE">
<title>PIXELVERSE</title>
<desc>Original pixel-lettering wordmark in gold and cream with a hanging lantern and compass star.</desc>
${parts.join('\n')}
</svg>
`;
}

function renderMark() {
  const map = [
    '################',
    '#..............#',
    '#......##......#',
    '#.....####.....#',
    '#....######....#',
    '#....#.oo.#....#',
    '#....#.oy.#....#',
    '#....#.oo.#....#',
    '#....#.oo.#....#',
    '#....######....#',
    '#.....####.....#',
    '#......##......#',
    '#..............#',
    '#..............#',
    '#..............#',
    '################',
  ];
  const colors = {
    '#': C.gold,
    o: C.emberOrange,
    y: C.sunGold,
    w: C.cloudCream,
  };
  const rects = [];
  for (let y = 0; y < map.length; y++) {
    for (let x = 0; x < map[y].length; x++) {
      const ch = map[y][x];
      if (ch === '.') continue;
      let fill = colors[ch];
      if (ch === '#' && (y === 0 || x === 0)) fill = C.sunGold;
      if (ch === '#' && (y === 15 || x === 15)) fill = C.autumnAmber;
      rects.push(`<rect x="${x * 2}" y="${y * 2}" width="2" height="2" fill="${fill}"/>`);
    }
  }
  // flame core + glow pixels
  rects.push(`<rect x="15" y="14" width="2" height="4" fill="${C.cloudCream}"/>`);
  rects.push(`<rect x="8" y="12" width="2" height="2" fill="${C.sunGold}"/>`);
  rects.push(`<rect x="22" y="12" width="2" height="2" fill="${C.sunGold}"/>`);
  rects.push(`<rect x="8" y="20" width="2" height="2" fill="${C.sunGold}"/>`);
  rects.push(`<rect x="22" y="20" width="2" height="2" fill="${C.sunGold}"/>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32" shape-rendering="crispEdges" role="img" aria-label="PIXELVERSE lantern mark">
<title>PIXELVERSE lantern mark</title>
<rect width="32" height="32" fill="${C.midnightIndigo}"/>
${rects.join('\n')}
</svg>
`;
}

await fs.mkdir(OUT, { recursive: true });
await fs.writeFile(path.join(OUT, 'wordmark.svg'), renderWordmark());
await fs.writeFile(path.join(OUT, 'mark.svg'), renderMark());
console.log('Wrote public/assets/ui/wordmark.svg and public/assets/ui/mark.svg');
