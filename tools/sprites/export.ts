import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { PNG } from 'pngjs';
import {
  ANIM_FPS,
  ANIMS,
  ATLAS_COLS,
  ATLAS_H,
  ATLAS_ROWS,
  ATLAS_W,
  AX,
  AY,
  FH,
  FRAME_COUNTS,
  FW,
  buildSheet,
  type AnimName,
  type CharacterDef,
  type SpriteSheet,
} from './kit';
import { traveler } from './characters/traveler';
import { elder } from './characters/elder';
import { keeper } from './characters/keeper';
import { herald } from './characters/herald';
import { child } from './characters/child';
import { stranger } from './characters/stranger';

export const CHARACTER_IDS = ['traveler', 'elder', 'keeper', 'herald', 'child', 'stranger'] as const;
export type CharacterId = (typeof CHARACTER_IDS)[number];

export const CHARACTERS: Record<CharacterId, CharacterDef> = {
  traveler,
  elder,
  keeper,
  herald,
  child,
  stranger,
};

export interface ManifestFrame {
  start: number;
  n: number;
  ax: number;
  ay: number;
  fps: number;
}

export interface Manifest {
  frameWidth: number;
  frameHeight: number;
  columns: number;
  rows: number;
  characters: Record<string, { file: string; frames: Record<AnimName, ManifestFrame> }>;
}

export function buildCharacterSheet(id: CharacterId): SpriteSheet {
  const def = CHARACTERS[id];
  if (!def) throw new Error(`unknown character: ${id}`);
  return buildSheet(def.id, def.renderFrame);
}

export function buildAllSheets(): SpriteSheet[] {
  return CHARACTER_IDS.map((id) => buildCharacterSheet(id));
}

export function buildManifest(): Manifest {
  const characters: Manifest['characters'] = {};
  for (const id of CHARACTER_IDS) {
    const frames = {} as Record<AnimName, ManifestFrame>;
    let start = 0;
    for (const anim of ANIMS) {
      const n = FRAME_COUNTS[anim];
      frames[anim] = { start, n, ax: AX, ay: AY, fps: ANIM_FPS[anim] };
      start += n;
    }
    characters[id] = { file: `${id}.png`, frames };
  }
  return {
    frameWidth: FW,
    frameHeight: FH,
    columns: ATLAS_COLS,
    rows: ATLAS_ROWS,
    characters,
  };
}

export function encodePng(rgba: Uint8Array, width: number, height: number): Buffer {
  const png = new PNG({ width, height });
  png.data = Buffer.from(rgba.buffer, rgba.byteOffset, rgba.byteLength);
  return PNG.sync.write(png);
}

// ── contact sheet ─────────────────────────────────────────────────────────────
const FONT: Record<string, string> = {
  A: '.###./#...#/#...#/#####/#...#/#...#/#...#',
  B: '####./#...#/#...#/####./#...#/#...#/####.',
  C: '.###./#...#/#..../#..../#..../#...#/.###.',
  D: '####./#...#/#...#/#...#/#...#/#...#/####.',
  E: '#####/#..../#..../####./#..../#..../#####',
  F: '#####/#..../#..../####./#..../#..../#....',
  G: '.###./#...#/#..../#.###/#...#/#...#/.###.',
  H: '#...#/#...#/#...#/#####/#...#/#...#/#...#',
  I: '#####/..#../..#../..#../..#../..#../#####',
  J: '..###/...#./...#./...#./...#./#..#./.##..',
  K: '#...#/#..#./#.#../##.../#.#../#..#./#...#',
  L: '#..../#..../#..../#..../#..../#..../#####',
  M: '#...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#',
  N: '#...#/##..#/#.#.#/#..##/#...#/#...#/#...#',
  O: '.###./#...#/#...#/#...#/#...#/#...#/.###.',
  P: '####./#...#/#...#/####./#..../#..../#....',
  Q: '.###./#...#/#...#/#...#/#.#.#/#..#./.##.#',
  R: '####./#...#/#...#/####./#.#../#..#./#...#',
  S: '.####/#..../#..../.###./....#/....#/####.',
  T: '#####/..#../..#../..#../..#../..#../..#..',
  U: '#...#/#...#/#...#/#...#/#...#/#...#/.###.',
  V: '#...#/#...#/#...#/#...#/#...#/.#.#./..#..',
  W: '#...#/#...#/#...#/#.#.#/#.#.#/##.##/#...#',
  X: '#...#/#...#/.#.#./..#../.#.#./#...#/#...#',
  Y: '#...#/#...#/.#.#./..#../..#../..#../..#..',
  Z: '#####/....#/...#./..#../.#.../#..../#####',
  '0': '.###./#...#/#..##/#.#.#/##..#/#...#/.###.',
  '1': '..#../.##../..#../..#../..#../..#../.###.',
  '2': '.###./#...#/....#/...#./..#../.#.../#####',
  '3': '####./....#/....#/.###./....#/....#/####.',
  '4': '...#./..##./.#.#./#..#./#####/...#./...#.',
  '5': '#####/#..../####./....#/....#/#...#/.###.',
  '6': '.###./#..../#..../####./#...#/#...#/.###.',
  '7': '#####/....#/...#./..#../.#.../.#.../.#...',
  '8': '.###./#...#/#...#/.###./#...#/#...#/.###.',
  '9': '.###./#...#/#...#/.####/....#/....#/.###.',
  '-': '...../...../...../#####/...../...../.....',
  ':': '...../..#../...../...../..#../...../.....',
  '.': '...../...../...../...../...../.##../.##..',
  '/': '....#/...#./...#./..#../.#.../.#.../#....',
  '+': '...../..#../..#../#####/..#../..#../.....',
  '(': '...#./..#../.#.../.#.../.#.../..#../...#.',
  ')': '.#.../..#../...#./...#./...#./..#../.#...',
};

type RGB = [number, number, number];

class SheetCanvas {
  readonly w: number;
  readonly h: number;
  readonly data: Uint8Array;

  constructor(w: number, h: number, bg: RGB) {
    this.w = w;
    this.h = h;
    this.data = new Uint8Array(w * h * 4);
    this.fill(0, 0, w, h, bg);
  }

  fill(x: number, y: number, w: number, h: number, rgb: RGB): void {
    for (let yy = Math.max(0, y); yy < Math.min(this.h, y + h); yy++) {
      for (let xx = Math.max(0, x); xx < Math.min(this.w, x + w); xx++) {
        const i = (yy * this.w + xx) * 4;
        this.data[i] = rgb[0];
        this.data[i + 1] = rgb[1];
        this.data[i + 2] = rgb[2];
        this.data[i + 3] = 255;
      }
    }
  }

  rect(x: number, y: number, w: number, h: number, rgb: RGB, t = 1): void {
    this.fill(x, y, w, t, rgb);
    this.fill(x, y + h - t, w, t, rgb);
    this.fill(x, y, t, h, rgb);
    this.fill(x + w - t, y, t, h, rgb);
  }

  text(x: number, y: number, str: string, rgb: RGB, scale = 2): void {
    let cx = x;
    for (const ch of str.toUpperCase()) {
      const glyph = FONT[ch];
      if (glyph) {
        const rows = glyph.split('/');
        for (let gy = 0; gy < rows.length; gy++) {
          for (let gx = 0; gx < rows[gy].length; gx++) {
            if (rows[gy][gx] === '#') this.fill(cx + gx * scale, y + gy * scale, scale, scale, rgb);
          }
        }
      }
      cx += 6 * scale;
    }
  }

  textWidth(str: string, scale = 2): number {
    return str.length * 6 * scale - scale;
  }

  /** Draw a 48x64 RGBA frame at integer zoom with nearest-neighbour sampling. */
  frame(rgba: Uint8Array, slot: number, x: number, y: number, zoom: number): void {
    const col = slot % ATLAS_COLS;
    const row = Math.floor(slot / ATLAS_COLS);
    for (let fy = 0; fy < FH; fy++) {
      for (let fx = 0; fx < FW; fx++) {
        const s = ((row * FH + fy) * ATLAS_W + col * FW + fx) * 4;
        if (!rgba[s + 3]) continue;
        this.fill(x + fx * zoom, y + fy * zoom, zoom, zoom, [rgba[s], rgba[s + 1], rgba[s + 2]]);
      }
    }
  }

  /** Draw a solid silhouette of a frame at integer zoom. */
  silhouette(rgba: Uint8Array, slot: number, x: number, y: number, zoom: number, rgb: RGB): void {
    const col = slot % ATLAS_COLS;
    const row = Math.floor(slot / ATLAS_COLS);
    for (let fy = 0; fy < FH; fy++) {
      for (let fx = 0; fx < FW; fx++) {
        const s = ((row * FH + fy) * ATLAS_W + col * FW + fx) * 4;
        if (!rgba[s + 3]) continue;
        this.fill(x + fx * zoom, y + fy * zoom, zoom, zoom, rgb);
      }
    }
  }
}

const DARK_BG: RGB = [20, 23, 43];
const DARK_PANEL: RGB = [27, 31, 59];
const LIGHT_BG: RGB = [243, 230, 201];
const LIGHT_PANEL: RGB = [246, 231, 200];
const INK: RGB = [43, 33, 24];
const CREAM: RGB = [246, 231, 200];
const GOLD: RGB = [242, 193, 78];
const TEAL: RGB = [79, 179, 191];
const MUTED_DARK: RGB = [140, 123, 94];
const MUTED_LIGHT: RGB = [140, 123, 94];

const ROLE_LABEL: Record<CharacterId, string> = {
  traveler: 'TRAVELER / PLAYER',
  elder: 'ELDER / VILLAGE',
  keeper: 'KEEPER / SANCTUARY',
  herald: 'HERALD / KINGDOM',
  child: 'CHILD / VILLAGE',
  stranger: 'STRANGER / NIGHT ONLY',
};

const ZOOM = 4;
const CELL_W = FW * ZOOM;
const CELL_H = FH * ZOOM;
const GAP = 8;
const MARGIN = 64;
const COLS = 16;
const SHEET_W = MARGIN * 2 + COLS * CELL_W;
const BLOCK_HEADER = 34;
const BLOCK_H = BLOCK_HEADER + CELL_H * 2 + GAP + 14;
const PANEL_PAD = 24;

function animSlots(anim: AnimName): number[] {
  let start = 0;
  for (const a of ANIMS) {
    if (a === anim) return Array.from({ length: FRAME_COUNTS[a] }, (_, i) => start + i);
    start += FRAME_COUNTS[a];
  }
  return [];
}

const ROW_A: AnimName[] = ['idle_down', 'idle_up', 'idle_left', 'idle_right', 'interact'];
const ROW_B: AnimName[] = ['walk_down', 'walk_up', 'walk_left', 'walk_right'];

function drawPanel(
  c: SheetCanvas,
  sheets: SpriteSheet[],
  top: number,
  bg: RGB,
  panel: RGB,
  fg: RGB,
  muted: RGB,
  border: RGB,
): number {
  const panelTop = top;
  const panelH = PANEL_PAD * 2 + sheets.length * BLOCK_H;
  c.fill(0, panelTop, c.w, panelH, bg);
  c.rect(MARGIN - 16, panelTop + 12, c.w - (MARGIN - 16) * 2, panelH - 24, border, 2);
  let y = panelTop + PANEL_PAD;
  for (const sheet of sheets) {
    const id = sheet.id as CharacterId;
    c.text(MARGIN, y + 4, id, fg, 3);
    c.text(MARGIN + c.textWidth(id, 3) + 18, y + 10, ROLE_LABEL[id], muted, 2);
    c.fill(MARGIN, y + BLOCK_HEADER - 8, c.w - MARGIN * 2, 2, border);
    const rowA = y + BLOCK_HEADER;
    const rowB = rowA + CELL_H + GAP;
    let col = 0;
    for (const anim of ROW_A) {
      for (const slot of animSlots(anim)) {
        c.frame(sheet.atlas, slot, MARGIN + col * CELL_W, rowA, ZOOM);
        col++;
      }
    }
    col = 0;
    for (const anim of ROW_B) {
      for (const slot of animSlots(anim)) {
        c.frame(sheet.atlas, slot, MARGIN + col * CELL_W, rowB, ZOOM);
        col++;
      }
    }
    y += BLOCK_H;
  }
  return panelTop + panelH;
}

export function renderContactSheet(sheets: SpriteSheet[]): { width: number; height: number; rgba: Uint8Array } {
  const titleH = 96;
  const panelH = PANEL_PAD * 2 + sheets.length * BLOCK_H;
  const strip1xH = 236;
  const silH = 640;
  const footerH = 48;
  const height = titleH + panelH * 2 + strip1xH + silH + footerH;
  const c = new SheetCanvas(SHEET_W, height, DARK_BG);

  // title
  c.fill(0, 0, SHEET_W, titleH, DARK_BG);
  c.text(MARGIN, 22, 'PIXELVERSE', GOLD, 4);
  c.text(MARGIN + c.textWidth('PIXELVERSE', 4) + 24, 34, 'M1 CHARACTER CAST / SPRITE ATLAS CONTACT SHEET', CREAM, 2);
  c.text(SHEET_W - MARGIN - c.textWidth('48X64 FRAMES / 8X4 ATLAS / 26 FRAMES EACH', 2), 34, '48X64 FRAMES / 8X4 ATLAS / 26 FRAMES EACH', TEAL, 2);
  c.fill(MARGIN, titleH - 10, SHEET_W - MARGIN * 2, 2, GOLD);

  let y = titleH;
  y = drawPanel(c, sheets, y, DARK_PANEL, DARK_PANEL, CREAM, MUTED_DARK, GOLD);
  y = drawPanel(c, sheets, y, LIGHT_BG, LIGHT_PANEL, INK, MUTED_LIGHT, [181, 83, 60]);

  // 1x gameplay-distance strip (dark + light)
  const stripTop = y;
  c.fill(0, stripTop, SHEET_W, strip1xH, DARK_BG);
  c.text(MARGIN, stripTop + 14, '1X GAMEPLAY DISTANCE', CREAM, 2);
  const stripAnims: Array<[AnimName, number]> = [
    ['idle_down', 0],
    ['walk_down', 0],
    ['walk_down', 1],
    ['walk_down', 2],
    ['walk_down', 3],
    ['idle_left', 0],
    ['idle_up', 0],
    ['idle_right', 0],
  ];
  let sx = MARGIN;
  for (const sheet of sheets) {
    for (const [anim, f] of stripAnims) {
      const slot = animSlots(anim)[f];
      c.frame(sheet.atlas, slot, sx, stripTop + 40, 1);
      sx += FW + 2;
    }
    sx += 16;
  }
  // light 1x row
  c.fill(0, stripTop + 116, SHEET_W, 112, LIGHT_BG);
  sx = MARGIN;
  for (const sheet of sheets) {
    for (const [anim, f] of stripAnims) {
      const slot = animSlots(anim)[f];
      c.frame(sheet.atlas, slot, sx, stripTop + 134, 1);
      sx += FW + 2;
    }
    sx += 16;
  }
  y = stripTop + strip1xH;

  // silhouette strip at 4x: 3 characters per row, 4 directions each
  c.fill(0, y, SHEET_W, silH, LIGHT_BG);
  c.text(MARGIN, y + 14, 'SILHOUETTE TEST / 4X / IDLE DOWN UP LEFT RIGHT', INK, 2);
  const dirs: AnimName[] = ['idle_down', 'idle_up', 'idle_left', 'idle_right'];
  const perRow = 3;
  sheets.forEach((sheet, i) => {
    const row = Math.floor(i / perRow);
    const col = i % perRow;
    const ox = MARGIN + col * (4 * CELL_W + 32);
    const oy = y + 48 + row * (CELL_H + 24);
    dirs.forEach((anim, d) => {
      c.silhouette(sheet.atlas, animSlots(anim)[0], ox + d * CELL_W, oy, ZOOM, INK);
    });
  });
  y += silH;

  // footer
  c.fill(0, y, SHEET_W, footerH, DARK_BG);
  c.text(MARGIN, y + 16, 'ORIGINAL CODE-DRAWN SPRITES / 25-COLOR PALETTE / DETERMINISTIC EXPORT', MUTED_DARK, 2);

  return { width: SHEET_W, height, rgba: c.data };
}

export interface ExportResult {
  outDir: string;
  rendersDir: string;
  files: string[];
  manifest: Manifest;
}

export function exportAll(opts: { outDir?: string; rendersDir?: string } = {}): ExportResult {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
  const outDir = opts.outDir ?? path.join(root, 'public/assets/sprites');
  const rendersDir = opts.rendersDir ?? path.join(root, 'renders/m1');
  fs.mkdirSync(outDir, { recursive: true });
  fs.mkdirSync(rendersDir, { recursive: true });

  const sheets = buildAllSheets();
  const files: string[] = [];
  for (const sheet of sheets) {
    const file = `${sheet.id}.png`;
    fs.writeFileSync(path.join(outDir, file), encodePng(sheet.atlas, ATLAS_W, ATLAS_H));
    files.push(file);
  }
  const manifest = buildManifest();
  fs.writeFileSync(path.join(outDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  files.push('manifest.json');

  const contact = renderContactSheet(sheets);
  fs.writeFileSync(path.join(rendersDir, 'sprites-contact-sheet.png'), encodePng(contact.rgba, contact.width, contact.height));

  return { outDir, rendersDir, files, manifest };
}

function main(): void {
  const result = exportAll();
  console.log(`sprites: wrote ${result.files.length} files to ${path.relative(process.cwd(), result.outDir)}`);
  for (const sheet of buildAllSheets()) {
    console.log(`  ${sheet.id}: ${ATLAS_W}x${ATLAS_H} atlas, ${ANIMS.length} animations, ${Object.values(FRAME_COUNTS).reduce((a, b) => a + b, 0)} frames`);
  }
  console.log(`  contact sheet: ${path.relative(process.cwd(), path.join(result.rendersDir, 'sprites-contact-sheet.png'))}`);
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  main();
}
