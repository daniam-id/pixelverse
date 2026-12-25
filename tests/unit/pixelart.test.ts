import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { ART } from '../../tools/pixelart/palette';
import { buildTreeAtlas, TREE_ATLAS_COLS, TREE_ATLAS_ROWS, TREE_CELL_H, TREE_CELL_W, TREE_SPRITES } from '../../tools/pixelart/trees';
import { buildCloudSeaTile, buildCloudStrips, CLOUD_STRIPS } from '../../tools/pixelart/clouds';
import { buildIsleAtlas, ISLE_ATLAS_COLS, ISLE_ATLAS_ROWS, ISLE_CELL_H, ISLE_CELL_W, ISLE_SPRITES } from '../../tools/pixelart/isles';
import { buildRidges, RIDGES } from '../../tools/pixelart/ridges';
import { buildSignAtlas, SIGN_ATLAS_COLS, SIGN_ATLAS_ROWS, SIGN_CELL_H, SIGN_CELL_W, SIGN_SPRITES } from '../../tools/pixelart/signs';
import { buildSail, SAIL_H, SAIL_W } from '../../tools/pixelart/sail';
import { buildManifest } from '../../tools/pixelart/export';

const PALETTE = new Set(Object.values(ART));
const ROOT = path.resolve(__dirname, '../..');

function expectPalette(colors: Set<string>, label: string): void {
  const off = [...colors].filter((c) => !PALETTE.has(c));
  expect(off, `${label} uses off-palette colours: ${off.join(', ')}`).toEqual([]);
}

describe('pixel-art scene sprites', () => {
  it('draws the tree atlas at the documented size with palette-exact colours', () => {
    const atlas = buildTreeAtlas();
    expect(atlas.w).toBe(TREE_CELL_W * TREE_ATLAS_COLS);
    expect(atlas.h).toBe(TREE_CELL_H * TREE_ATLAS_ROWS);
    expectPalette(atlas.colors(), 'trees');
    expect(TREE_SPRITES.length).toBe(TREE_ATLAS_COLS * TREE_ATLAS_ROWS);
    for (const spec of TREE_SPRITES) {
      const cell = new Set<string>();
      for (let y = 0; y < TREE_CELL_H; y++) {
        for (let x = 0; x < TREE_CELL_W; x++) {
          const c = atlas.get(spec.col * TREE_CELL_W + x, spec.row * TREE_CELL_H + y);
          if (c) cell.add(c);
        }
      }
      expect(cell.size, `${spec.id} has too few colours`).toBeGreaterThan(6);
    }
  });

  it('draws the isle, sign and sail sprites at the documented sizes with palette-exact colours', () => {
    const isles = buildIsleAtlas();
    expect(isles.w).toBe(ISLE_CELL_W * ISLE_ATLAS_COLS);
    expect(isles.h).toBe(ISLE_CELL_H * ISLE_ATLAS_ROWS);
    expectPalette(isles.colors(), 'isles');
    expect(ISLE_SPRITES.length).toBe(ISLE_ATLAS_COLS * ISLE_ATLAS_ROWS);

    const signs = buildSignAtlas();
    expect(signs.w).toBe(SIGN_CELL_W * SIGN_ATLAS_COLS);
    expect(signs.h).toBe(SIGN_CELL_H * SIGN_ATLAS_ROWS);
    expectPalette(signs.colors(), 'signs');
    expect(SIGN_SPRITES.length).toBe(SIGN_ATLAS_COLS * SIGN_ATLAS_ROWS);

    const sail = buildSail();
    expect(sail.w).toBe(SAIL_W);
    expect(sail.h).toBe(SAIL_H);
    expectPalette(sail.colors(), 'sail');
  });

  it('draws tileable cloud strips, a cloud sea tile and ridge layers with palette-exact colours', () => {
    const strips = buildCloudStrips();
    for (const spec of CLOUD_STRIPS) {
      const strip = strips[spec.id];
      expect(strip.w).toBe(spec.w);
      expect(strip.h).toBe(spec.h);
      expectPalette(strip.colors(), spec.id);
      // transparent sky above the cloud tops
      expect(strip.get(0, 0)).toBeNull();
    }
    const sea = buildCloudSeaTile();
    expect(sea.w).toBe(512);
    expect(sea.h).toBe(512);
    expectPalette(sea.colors(), 'cloud-sea');
    const ridges = buildRidges();
    for (const spec of RIDGES) {
      const ridge = ridges[spec.id];
      expect(ridge.w).toBe(spec.w);
      expect(ridge.h).toBe(spec.h);
      expectPalette(ridge.colors(), spec.id);
      expect(ridge.get(0, 0)).toBeNull();
    }
  });

  it('is deterministic: repeated builds produce byte-identical PNGs', () => {
    const a = buildTreeAtlas().toPNG();
    const b = buildTreeAtlas().toPNG();
    expect(Buffer.compare(a.data, b.data)).toBe(0);
    const c = buildIsleAtlas().toPNG();
    const d = buildIsleAtlas().toPNG();
    expect(Buffer.compare(c.data, d.data)).toBe(0);
  });

  it('keeps the committed public/art files and manifest in sync with the generator', () => {
    const manifest = buildManifest();
    const onDisk = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/art/manifest.json'), 'utf8'));
    expect(onDisk).toEqual(manifest);
    const files = [
      manifest.trees.file,
      manifest.isles.file,
      manifest.signs.file,
      manifest.sail.file,
      ...Object.values(manifest.clouds).map((c) => c.file),
      ...Object.values(manifest.ridges).map((r) => r.file),
    ];
    for (const file of files) {
      expect(fs.existsSync(path.join(ROOT, 'public/art', file)), `missing public/art/${file}`).toBe(true);
    }
    const treePng = fs.readFileSync(path.join(ROOT, 'public/art', manifest.trees.file));
    expect(Buffer.compare(treePng, PNG.sync.write(buildTreeAtlas().toPNG()))).toBe(0);
  });
});
