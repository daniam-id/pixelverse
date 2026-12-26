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
import { SKY_H, SKY_W, buildSkyPlate } from './sky';
import { BUILDING_ATLAS_COLS, BUILDING_ATLAS_ROWS, BUILDING_CELL_H, BUILDING_CELL_W, BUILDING_SPRITES, buildBuildingAtlas } from './buildings';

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
  sky: { file: string; w: number; h: number };
  buildings: { file: string; cellW: number; cellH: number; cols: number; rows: number; sprites: Record<string, { col: number; row: number; ax: number; ay: number }> };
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
  const buildingSprites: Record<string, { col: number; row: number; ax: number; ay: number }> = {};
  const built = buildBuildingAtlas();
  for (const s of BUILDING_SPRITES) buildingSprites[s.id] = { col: s.col, row: s.row, ax: built.anchors[s.id].ax, ay: built.anchors[s.id].ay };
  return {
    generatedBy: 'tools/pixelart',
    note: 'Handcrafted pixel-art scene sprites drawn in code from the PIXELVERSE palette (see docs/asset-provenance.md).',
    trees: { file: 'trees.png', cellW: TREE_CELL_W, cellH: TREE_CELL_H, cols: TREE_ATLAS_COLS, rows: TREE_ATLAS_ROWS, anchorX: 64, anchorY: 188, sprites: trees },
    clouds,
    isles: { file: 'isles.png', cellW: ISLE_CELL_W, cellH: ISLE_CELL_H, cols: ISLE_ATLAS_COLS, rows: ISLE_ATLAS_ROWS, anchorX: 256, anchorY: 128, sprites: isles },
    ridges,
    signs: { file: 'signs.png', cellW: SIGN_CELL_W, cellH: SIGN_CELL_H, cols: SIGN_ATLAS_COLS, rows: SIGN_ATLAS_ROWS, sprites: signs },
    sail: { file: 'sail.png', w: SAIL_W, h: SAIL_H },
    sky: { file: 'sky/sky-dusk.png', w: SKY_W, h: SKY_H },
    buildings: { file: 'buildings.png', cellW: BUILDING_CELL_W, cellH: BUILDING_CELL_H, cols: BUILDING_ATLAS_COLS, rows: BUILDING_ATLAS_ROWS, sprites: buildingSprites },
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

function downscaled(src: PixelArt, factor: number): PixelArt {
  const out = new PixelArt(Math.floor(src.w / factor), Math.floor(src.h / factor));
  for (let y = 0; y < out.h; y++) {
    for (let x = 0; x < out.w; x++) {
      const c = src.get(x * factor, y * factor);
      if (c) out.set(x, y, c);
    }
  }
  return out;
}

function tiledPreview(src: PixelArt, tiles: number, factor: number): PixelArt {
  const out = new PixelArt(Math.floor((src.w * tiles) / factor), Math.floor((src.h * tiles) / factor));
  for (let y = 0; y < out.h; y++) {
    for (let x = 0; x < out.w; x++) {
      const c = src.get((x * factor) % src.w, (y * factor) % src.h);
      if (c) out.set(x, y, c);
    }
  }
  return out;
}

export function writeContactSheet(): void {
  const sheet = new PixelArt(2120, 1888);
  for (let y = 0; y < sheet.h; y++) for (let x = 0; x < sheet.w; x++) sheet.set(x, y, ART.midnightIndigo);
  // left column: sky, cloud banks, ridges, signs + sail
  sheet.blit(buildSkyPlate(), 20, 20);
  const clouds = buildCloudStrips();
  let cy = 292;
  for (const id of ['cloud-horizon', 'cloud-far', 'cloud-mid', 'cloud-near']) {
    const strip = clouds[id];
    sheet.blit(strip, 20, cy);
    cy += strip.h + 8;
  }
  const ridges = buildRidges();
  let ry = 1132;
  for (const id of ['ridge-far', 'ridge-mid', 'ridge-near']) {
    const ridge = ridges[id];
    sheet.blit(ridge, 20, ry);
    ry += ridge.h + 8;
  }
  sheet.blit(buildSignAtlas(), 20, 1676);
  sheet.blit(buildSail(), 420, 1676);
  // right column: cloud sea tile + 2x2 seam preview, trees, isles
  const sea = buildCloudSeaTile();
  sheet.blit(sea, 1060, 20);
  sheet.blit(tiledPreview(sea, 2, 2), 1588, 20);
  sheet.blit(scaled(buildTreeAtlas(), 2, null), 1060, 548);
  sheet.blit(downscaled(buildIsleAtlas(), 2), 1060, 1332);
  sheet.save(path.join(RENDERS, 'art-contact-sheet.png'));
}

export function exportAll(): void {
  fs.mkdirSync(path.join(OUT, 'clouds'), { recursive: true });
  fs.mkdirSync(path.join(OUT, 'ridges'), { recursive: true });
  fs.mkdirSync(path.join(OUT, 'sky'), { recursive: true });
  buildTreeAtlas().save(path.join(OUT, 'trees.png'));
  for (const [id, strip] of Object.entries(buildCloudStrips())) strip.save(path.join(OUT, 'clouds', `${id}.png`));
  buildCloudSeaTile().save(path.join(OUT, 'clouds', 'cloud-sea.png'));
  buildIsleAtlas().save(path.join(OUT, 'isles.png'));
  for (const [id, ridge] of Object.entries(buildRidges())) ridge.save(path.join(OUT, 'ridges', `${id}.png`));
  buildSignAtlas().save(path.join(OUT, 'signs.png'));
  buildSail().save(path.join(OUT, 'sail.png'));
  buildSkyPlate().save(path.join(OUT, 'sky', 'sky-dusk.png'));
  buildBuildingAtlas().atlas.save(path.join(OUT, 'buildings.png'));
  fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(buildManifest(), null, 2) + '\n');
  writeContactSheet();
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  exportAll();
  console.log('pixelart exported to', OUT);
}
