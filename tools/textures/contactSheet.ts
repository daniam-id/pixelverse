import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';
import { PALETTE, hexToRgb } from './palette';
import type { TextureItem, TextureSet } from './generate';

export interface ContactSheetImage {
  width: number;
  height: number;
  data: Uint8Array;
}

const FONT: Record<string, string[]> = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.###.'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['.###.', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  J: ['..###', '...#.', '...#.', '...#.', '...#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  '0': ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
  '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  '2': ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
  '3': ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
  '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  '6': ['.###.', '#....', '#....', '####.', '#...#', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '....#', '.###.'],
  '-': ['.....', '.....', '.....', '#####', '.....', '.....', '.....'],
  _: ['.....', '.....', '.....', '.....', '.....', '.....', '#####'],
  '/': ['....#', '....#', '...#.', '..#..', '.#...', '#....', '#....'],
  '.': ['.....', '.....', '.....', '.##..', '.##..', '.....', '.....'],
  ':': ['.....', '.##..', '.##..', '.....', '.##..', '.##..', '.....'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
};

type Rgb = readonly [number, number, number];

const BG: Rgb = hexToRgb(PALETTE.midnightIndigo);
const PANEL: Rgb = hexToRgb(PALETTE.ink);
const TEXT: Rgb = hexToRgb(PALETTE.cloudCream);
const MUTED: Rgb = hexToRgb(PALETTE.weatheredStone);
const ACCENT: Rgb = hexToRgb(PALETTE.gold);

function putPixel(buf: Uint8Array, width: number, x: number, y: number, color: Rgb): void {
  if (x < 0 || y < 0) return;
  const i = (y * width + x) * 4;
  buf[i] = color[0];
  buf[i + 1] = color[1];
  buf[i + 2] = color[2];
  buf[i + 3] = 255;
}

function fillRect(
  buf: Uint8Array,
  width: number,
  x: number,
  y: number,
  w: number,
  h: number,
  color: Rgb,
): void {
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) putPixel(buf, width, x + dx, y + dy, color);
  }
}

function textWidth(text: string, scale: number): number {
  return text.length * 6 * scale - scale;
}

function drawText(
  buf: Uint8Array,
  width: number,
  x: number,
  y: number,
  text: string,
  scale: number,
  color: Rgb,
): void {
  let cx = x;
  for (const ch of text.toUpperCase()) {
    const glyph = FONT[ch] ?? FONT[' '];
    for (let gy = 0; gy < 7; gy++) {
      for (let gx = 0; gx < 5; gx++) {
        if (glyph[gy][gx] !== '#') continue;
        for (let sy = 0; sy < scale; sy++) {
          for (let sx = 0; sx < scale; sx++) {
            putPixel(buf, width, cx + gx * scale + sx, y + gy * scale + sy, color);
          }
        }
      }
    }
    cx += 6 * scale;
  }
}

function blitScaled(
  dst: Uint8Array,
  dstWidth: number,
  src: Uint8Array,
  srcSize: number,
  channels: 3 | 4,
  dx: number,
  dy: number,
  scale: number,
): void {
  for (let y = 0; y < srcSize; y++) {
    for (let x = 0; x < srcSize; x++) {
      const si = (y * srcSize + x) * channels;
      const r = src[si];
      const g = src[si + 1];
      const b = src[si + 2];
      for (let sy = 0; sy < scale; sy++) {
        for (let sx = 0; sx < scale; sx++) {
          const di = ((dy + y * scale + sy) * dstWidth + (dx + x * scale + sx)) * 4;
          dst[di] = r;
          dst[di + 1] = g;
          dst[di + 2] = b;
          dst[di + 3] = 255;
        }
      }
    }
  }
}

function mapOf(set: TextureSet, slot: number): { data: Uint8Array; channels: 3 | 4 } {
  if (slot === 0) return { data: set.albedo, channels: 4 };
  if (slot === 1) return { data: set.normal, channels: 3 };
  return { data: set.roughness, channels: 3 };
}

function blitTiled(
  dst: Uint8Array,
  dstWidth: number,
  src: Uint8Array,
  srcSize: number,
  dx: number,
  dy: number,
  scale: number,
): void {
  for (let ty = 0; ty < 2; ty++) {
    for (let tx = 0; tx < 2; tx++) {
      for (let y = 0; y < srcSize; y++) {
        for (let x = 0; x < srcSize; x++) {
          const si = (y * srcSize + x) * 4;
          const r = src[si];
          const g = src[si + 1];
          const b = src[si + 2];
          for (let sy = 0; sy < scale; sy++) {
            for (let sx = 0; sx < scale; sx++) {
              const px = dx + (tx * srcSize + x) * scale + sx;
              const py = dy + (ty * srcSize + y) * scale + sy;
              const di = (py * dstWidth + px) * 4;
              dst[di] = r;
              dst[di + 1] = g;
              dst[di + 2] = b;
              dst[di + 3] = 255;
            }
          }
        }
      }
    }
  }
}

export function renderContactSheet(items: TextureItem[]): ContactSheetImage {
  const margin = 28;
  const cols = 3;
  const colGap = 24;
  const slotSize = 256;
  const slotGap = 8;
  const cellW = slotSize * 3 + slotGap * 2;
  const labelH = 7;
  const labelGap = 6;
  const rowGap = 18;
  const zoom = 4;

  const ordered = [
    ...items.filter((it) => it.set.width === 64),
    ...items.filter((it) => it.set.width !== 64),
  ];
  const rows: TextureItem[][] = [];
  for (let i = 0; i < ordered.length; i += cols) rows.push(ordered.slice(i, i + cols));

  const large = ordered.filter((it) => it.set.width === 64);
  const small = ordered.filter((it) => it.set.width !== 64);
  const tiledLargeCols = 6;
  const tiledSmallCols = 12;
  const tiledLargeCell = 64 * 2 * 2;
  const tiledSmallCell = 32 * 2 * 2;
  const tiledGap = 12;
  const tiledLargeRows = Math.ceil(large.length / tiledLargeCols);
  const tiledSmallRows = Math.ceil(small.length / tiledSmallCols);

  const width = margin * 2 + cols * cellW + (cols - 1) * colGap;
  const headerH = 14 + 8 + 7 + 16 + 7 + 10;
  let height = margin + headerH;
  for (const row of rows) {
    const maxMap = Math.max(...row.map((it) => it.set.width * zoom));
    height += labelH + labelGap + maxMap + rowGap;
  }
  const stripW = ordered.reduce((sum, it) => sum + it.set.width, 0) + (ordered.length - 1) * 6;
  height += 7 + 8 + 64 + 16 + margin;
  height += 7 + 8 + tiledLargeRows * (labelH + labelGap + tiledLargeCell + 10);
  height += 7 + 8 + tiledSmallRows * (labelH + labelGap + tiledSmallCell + 10);
  height += margin;

  const data = new Uint8Array(width * height * 4);
  fillRect(data, width, 0, 0, width, height, BG);

  // title block
  let y = margin;
  drawText(data, width, margin, y, 'PIXELVERSE MATERIAL LIBRARY', 2, TEXT);
  y += 14 + 8;
  drawText(
    data,
    width,
    margin,
    y,
    `${ordered.length} MATERIALS - 32 PX PER METER - 25-COLOR PALETTE - 4X NEAREST NEIGHBOR`,
    1,
    MUTED,
  );
  y += 7 + 16;

  // column headers aligned over each grid column's three slots
  const slotLabels = ['ALBEDO', 'NORMAL', 'ROUGHNESS'];
  for (let c = 0; c < cols; c++) {
    const cellX = margin + c * (cellW + colGap);
    for (let s = 0; s < 3; s++) {
      const slotX = cellX + s * (slotSize + slotGap);
      const tw = textWidth(slotLabels[s], 1);
      drawText(data, width, slotX + Math.floor((slotSize - tw) / 2), y, slotLabels[s], 1, ACCENT);
    }
  }
  y += 7 + 10;

  // material grid
  for (const row of rows) {
    const maxMap = Math.max(...row.map((it) => it.set.width * zoom));
    row.forEach((it, c) => {
      const cellX = margin + c * (cellW + colGap);
      const name = it.id.toUpperCase();
      const meta = `${it.set.width}PX / ${it.set.width === 64 ? 2 : 1}M`;
      drawText(data, width, cellX, y, name, 1, TEXT);
      drawText(data, width, cellX + cellW - textWidth(meta, 1), y, meta, 1, MUTED);
      const mapsY = y + labelH + labelGap;
      for (let s = 0; s < 3; s++) {
        const slotX = cellX + s * (slotSize + slotGap);
        const map = mapOf(it.set, s);
        blitScaled(data, width, map.data, it.set.width, map.channels, slotX, mapsY, zoom);
      }
    });
    y += labelH + labelGap + maxMap + rowGap;
  }

  // 1x albedo strip
  y += 16 - rowGap;
  drawText(data, width, margin, y, '1X ALBEDO STRIP', 1, ACCENT);
  y += 7 + 8;
  fillRect(data, width, margin - 8, y - 8, stripW + 16, 64 + 16, PANEL);
  let sx = margin;
  for (const it of ordered) {
    blitScaled(data, width, it.set.albedo, it.set.width, 4, sx, y, 1);
    sx += it.set.width + 6;
  }
  y += 64 + 16 + 16;

  // 2x2 tiled albedo previews: check seams and repeat rhythm at 2x
  drawText(data, width, margin, y, '2X2 TILED ALBEDO - 2X NEAREST NEIGHBOR', 1, ACCENT);
  y += 7 + 8;
  const drawTiledRow = (list: TextureItem[], perRow: number, cell: number, scale: number) => {
    for (let i = 0; i < list.length; i += perRow) {
      const chunk = list.slice(i, i + perRow);
      chunk.forEach((it, c) => {
        const cx = margin + c * (cell + tiledGap);
        drawText(data, width, cx, y, it.id.toUpperCase(), 1, TEXT);
        blitTiled(data, width, it.set.albedo, it.set.width, cx, y + labelH + labelGap, scale);
      });
      y += labelH + labelGap + cell + 10;
    }
  };
  drawTiledRow(large, tiledLargeCols, tiledLargeCell, 2);
  drawTiledRow(small, tiledSmallCols, tiledSmallCell, 2);

  return { width, height, data };
}

export function writeContactSheet(outPath: string, items: TextureItem[]): ContactSheetImage {
  const sheet = renderContactSheet(items);
  const png = new PNG({ width: sheet.width, height: sheet.height });
  png.data = Buffer.from(sheet.data.buffer, sheet.data.byteOffset, sheet.data.byteLength);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, PNG.sync.write(png));
  return sheet;
}
