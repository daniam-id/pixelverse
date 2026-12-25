import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PixelArt } from './canvas';
import { ART } from './palette';
import { TREE_ATLAS_COLS, TREE_ATLAS_ROWS, TREE_CELL_H, TREE_CELL_W, TREE_SPRITES, buildTreeAtlas } from './trees';
import { CLOUD_STRIPS, buildCloudSeaTile, buildCloudStrips } from './clouds';
import { ISLE_ATLAS_COLS, ISLE_ATLAS_ROWS, ISLE_CELL_H, ISLE_CELL_W, ISLE_SPRITES, buildIsleAtlas } from './isles';
import { RIDGES, buildRidges } from './ridges';
import { SIGN_ATLAS_COLS, SIGN_ATLAS_ROWS, SIGN_CELL_H, SIGN_CELL_W, SIGN_SPRITES, buildSignAtlas } from './signs';
import { SAIL_H, SAIL_W, buildSail } from './sail';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, 'public/art');
const RENDERS = path.join(ROOT, 'renders/m1');

export interface ArtManifest {
  generatedBy: string;
  note: string;
  trees: { file: string; cellW: number; cellH: number; cols: number; rows: number; anchorX: number; anchorY: number; sprites: Record<string, { col: number; row: number }> };
  clouds: Record<string, { file: string; w: number; h: number }>;
  isles: { file: string; cellW: number; cellH: number; cols: number; rows: number; anchorX: number; anchorY: number; sprites: Record<string, { col: number; row: number }> };
  ridges: Record<string, { file: string; w: number; h: number }>;
  signs: { file: string; cellW: number; cellH: number; cols: number; rows: number; sprites: Record<string, { col: number; row: number }> };
  sail: { file: string; w: number; h: number };
}

export function buildManifest(): ArtManifest {
  const trees: Record<string, { col: number; row: number }> = {};
  for (const s of TREE_SPRITES) trees[s.id] = { col: s.col, row: s.row };
  const isles: Record<string, { col: number; row: number }> = {};
  for (const s of ISLE_SPRITES) isles[s.id] = { col: s.col, row: s.row };
  const signs: Record<string, { col: number; row: number }> = {};
  for (const s of SIGN_SPRITES) signs[s.id] = { col: s.col, row: s.row };
  const clouds: Record<string, { file: string; w: number; h: number }> = {};
  for (const s of CLOUD_STRIPS) clouds[s.id.replace('cloud-', '')] = { file: `clouds/${s.id}.png`, w: s.w, h: s.h };
  clouds.sea = { file: 'clouds/cloud-sea.png', w: 512, h: 512 };
  const ridges: Record<string, { file: string; w: number; h: number }> = {};
  for (const r of RIDGES) ridges[r.id.replace('ridge-', '')] = { file: `ridges/${r.id}.png`, w: r.w, h: r.h };
  return {
    generatedBy: 'tools/pixelart',
    note: 'Handcrafted pixel-art scene sprites drawn in code from the PIXELVERSE palette (see docs/asset-provenance.md).',
    trees: { file: 'trees.png', cellW: TREE_CELL_W, cellH: TREE_CELL_H, cols: TREE_ATLAS_COLS, rows: TREE_ATLAS_ROWS, anchorX: 64, anchorY: 188, sprites: trees },
    clouds,
    isles: { file: 'isles.png', cellW: ISLE_CELL_W, cellH: ISLE_CELL_H, cols: ISLE_ATLAS_COLS, rows: ISLE_ATLAS_ROWS, anchorX: 256, anchorY: 128, sprites: isles },
    ridges,
    signs: { file: 'signs.png', cellW: SIGN_CELL_W, cellH: SIGN_CELL_H, cols: SIGN_ATLAS_COLS, rows: SIGN_ATLAS_ROWS, sprites: signs },
    sail: { file: 'sail.png', w: SAIL_W, h: SAIL_H },
  };
}

function scaled(src: PixelArt, scale: number, bg: string | null): PixelArt {
  const out = new PixelArt(src.w * scale, src.h * scale);
  if (bg) for (let y = 0; y < out.h; y++) for (let x = 0; x < out.w; x++) out.set(x, y, bg);
  for (let y = 0; y < src.h; y++) {
    for (let x = 0; x < src.w; x++) {
      const c = src.get(x, y);
      if (!c) continue;
      for (let sy = 0; sy < scale; sy++) for (let sx = 0; sx < scale; sx++) out.set(x * scale + sx, y * scale + sy, c);
    }
  }
  return out;
}

export function writeContactSheet(): void {
  const sheet = new PixelArt(1600, 1400);
  // sky bands
  for (let y = 0; y < sheet.h; y++) {
    const t = y / sheet.h;
    const col = t < 0.35 ? ART.duskViolet : t < 0.55 ? ART.horizonPeach : t < 0.8 ? ART.cloudPeach : ART.cloudCream;
    for (let x = 0; x < sheet.w; x++) sheet.set(x, y, col);
  }
  // trees (2x)
  sheet.blit(scaled(buildTreeAtlas(), 2, null), 20, 20);
  // isles (1x, 1024x960 -> too big; scale 0.5 via nearest sampling)
  const isles = buildIsleAtlas();
  for (let y = 0; y < isles.h; y += 2) {
    for (let x = 0; x < isles.w; x += 2) {
      const c = isles.get(x, y);
      if (c) sheet.set(1060 + Math.floor(x / 2), 20 + Math.floor(y / 2), c);
    }
  }
  // clouds stacked at the bottom
  const clouds = buildCloudStrips();
  let cy = 800;
  for (const id of ['cloud-horizon', 'cloud-far', 'cloud-mid', 'cloud-near']) {
    const strip = clouds[id];
    sheet.blit(strip, 20, cy);
    cy += strip.h + 6;
  }
  // ridges
  const ridges = buildRidges();
  sheet.blit(ridges['ridge-far'], 1060, 560);
  sheet.blit(ridges['ridge-mid'], 1060, 730);
  // signs + sail
  sheet.blit(buildSignAtlas(), 1060, 940);
  sheet.blit(buildSail(), 1480, 940);
  sheet.save(path.join(RENDERS, 'art-contact-sheet.png'));
}

export function exportAll(): void {
  fs.mkdirSync(path.join(OUT, 'clouds'), { recursive: true });
  fs.mkdirSync(path.join(OUT, 'ridges'), { recursive: true });
  buildTreeAtlas().save(path.join(OUT, 'trees.png'));
  for (const [id, strip] of Object.entries(buildCloudStrips())) strip.save(path.join(OUT, 'clouds', `${id}.png`));
  buildCloudSeaTile().save(path.join(OUT, 'clouds', 'cloud-sea.png'));
  buildIsleAtlas().save(path.join(OUT, 'isles.png'));
  for (const [id, ridge] of Object.entries(buildRidges())) ridge.save(path.join(OUT, 'ridges', `${id}.png`));
  buildSignAtlas().save(path.join(OUT, 'signs.png'));
  buildSail().save(path.join(OUT, 'sail.png'));
  fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(buildManifest(), null, 2) + '\n');
  writeContactSheet();
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  exportAll();
  console.log('pixelart exported to', OUT);
}
