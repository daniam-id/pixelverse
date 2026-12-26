import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { PixelArt } from '../../tools/pixelart/canvas';
import { ART, hexToRgb } from '../../tools/pixelart/palette';
import { buildTreeAtlas, TREE_ATLAS_COLS, TREE_ATLAS_ROWS, TREE_CELL_H, TREE_CELL_W, TREE_SPRITES } from '../../tools/pixelart/trees';
import { buildCloudSeaTile, buildCloudStrips, CLOUD_STRIPS } from '../../tools/pixelart/clouds';
import { buildIsleAtlas, ISLE_ATLAS_COLS, ISLE_ATLAS_ROWS, ISLE_CELL_H, ISLE_CELL_W, ISLE_SPRITES } from '../../tools/pixelart/isles';
import { buildRidges, RIDGES } from '../../tools/pixelart/ridges';
import { buildSignAtlas, SIGN_ATLAS_COLS, SIGN_ATLAS_ROWS, SIGN_CELL_H, SIGN_CELL_W, SIGN_SPRITES } from '../../tools/pixelart/signs';
import { buildSail, SAIL_H, SAIL_W } from '../../tools/pixelart/sail';
import { buildSkyPlate, SKY_H, SKY_W } from '../../tools/pixelart/sky';
import { buildManifest } from '../../tools/pixelart/export';

const PALETTE = new Set(Object.values(ART));
const ROOT = path.resolve(__dirname, '../..');
const CLOUD_RAMP = new Set([ART.cloudSun, ART.cloudCream, ART.cloudPeach, ART.cloudPeachDeep, ART.autumnWarm, ART.cloudVioletLight, ART.cloudViolet]);

function expectPalette(colors: Set<string>, label: string): void {
  const off = [...colors].filter((c) => !PALETTE.has(c));
  expect(off, `${label} uses off-palette colours: ${off.join(', ')}`).toEqual([]);
}

function countColors(img: PixelArt): Map<string, number> {
  const counts = new Map<string, number>();
  for (const c of img.data) if (c) counts.set(c, (counts.get(c) ?? 0) + 1);
  return counts;
}

function rgbDist(a: string | null, b: string | null): number {
  if (a === b) return 0;
  if (!a || !b) return 255;
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return (Math.abs(r1 - r2) + Math.abs(g1 - g2) + Math.abs(b1 - b2)) / 3;
}

function colDiff(img: PixelArt, xa: number, xb: number): number {
  let sum = 0;
  for (let y = 0; y < img.h; y++) sum += rgbDist(img.get(xa, y), img.get(xb, y));
  return sum / img.h;
}

function rowDiff(img: PixelArt, ya: number, yb: number): number {
  let sum = 0;
  for (let x = 0; x < img.w; x++) sum += rgbDist(img.get(x, ya), img.get(x, yb));
  return sum / img.w;
}

function expectWrapsX(img: PixelArt, label: string): void {
  const seam = colDiff(img, 0, img.w - 1);
  const local = Math.max(colDiff(img, 0, 1), colDiff(img, img.w - 2, img.w - 1));
  expect(seam, `${label} has a visible horizontal seam`).toBeLessThanOrEqual(local * 1.6 + 1);
}

function expectWrapsY(img: PixelArt, label: string): void {
  const seam = rowDiff(img, 0, img.h - 1);
  const local = Math.max(rowDiff(img, 0, 1), rowDiff(img, img.h - 2, img.h - 1));
  expect(seam, `${label} has a visible vertical seam`).toBeLessThanOrEqual(local * 1.6 + 1);
}

function topProfile(img: PixelArt): number[] {
  const tops: number[] = [];
  for (let x = 0; x < img.w; x++) {
    let top = img.h;
    for (let y = 0; y < img.h; y++) {
      if (img.get(x, y)) {
        top = y;
        break;
      }
    }
    tops.push(top);
  }
  return tops;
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

  it('draws the sunset sky plate at 1024x256 with palette-exact colours, stars, sun glow and cloud streaks', () => {
    const sky = buildSkyPlate();
    expect(sky.w).toBe(SKY_W);
    expect(sky.h).toBe(SKY_H);
    expect(SKY_W).toBe(1024);
    expect(SKY_H).toBe(256);
    expectPalette(sky.colors(), 'sky');
    expect(sky.data.every((c) => c !== null), 'sky plate has transparent pixels').toBe(true);

    const rowMajority = (y: number): string => {
      const counts = new Map<string, number>();
      for (let x = 0; x < sky.w; x++) {
        const c = sky.get(x, y)!;
        counts.set(c, (counts.get(c) ?? 0) + 1);
      }
      return [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
    };
    expect(rowMajority(0)).toBe(ART.midnightIndigo);
    expect([ART.sunGold, ART.glowWarm, ART.horizonPeach, ART.cloudSun, ART.cloudCream]).toContain(rowMajority(SKY_H - 1));

    let stars = 0;
    for (let y = 0; y < 110; y++) {
      for (let x = 0; x < sky.w; x++) {
        const c = sky.get(x, y);
        if (c === ART.cloudCream || c === ART.cloudSun || c === ART.autumnRim) stars++;
      }
    }
    expect(stars, 'sky has too few stars in the upper band').toBeGreaterThan(10);

    const countGlow = (x0: number, x1: number): number => {
      let n = 0;
      for (let y = 200; y < sky.h; y++) {
        for (let x = x0; x < x1; x++) {
          const c = sky.get(x, y);
          if (c === ART.cloudCream || c === ART.cloudSun) n++;
        }
      }
      return n;
    };
    expect(countGlow(176, 336), 'sun glow is missing around u=0.25').toBeGreaterThan(countGlow(600, 760) + 500);

    let violetUnder = 0;
    for (let y = 180; y < 240; y++) {
      for (let x = 0; x < sky.w; x++) {
        const c = sky.get(x, y);
        if (c === ART.cloudViolet || c === ART.cloudVioletLight) violetUnder++;
      }
    }
    expect(violetUnder, 'horizon cloud streaks have no violet undersides').toBeGreaterThan(100);
    expectWrapsX(sky, 'sky');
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
      // warm golden/cream crests, peach/orange mid, cool violet troughs only
      for (const c of strip.colors()) expect(CLOUD_RAMP.has(c), `${spec.id} uses ${c}`).toBe(true);
      // continuous bank: every column is solid from its top down to the bottom fade, no gaps or seams
      const tops = topProfile(strip);
      const solidUntil = strip.h - Math.ceil(strip.h * 0.2);
      for (let x = 0; x < strip.w; x++) {
        expect(tops[x], `${spec.id} column ${x} is empty`).toBeLessThan(strip.h * 0.5);
        for (let y = tops[x]; y < solidUntil; y++) {
          expect(strip.get(x, y), `${spec.id} has a hole at ${x},${y}`).not.toBeNull();
        }
      }
      // the bottom edge dithers out so the bank melts into the cloud sea
      let bottomOpaque = 0;
      for (let x = 0; x < strip.w; x++) if (strip.get(x, strip.h - 1)) bottomOpaque++;
      expect(bottomOpaque).toBeLessThan(strip.w * 0.2);
      const counts = countColors(strip);
      const total = strip.data.filter(Boolean).length;
      const violet = (counts.get(ART.cloudVioletLight) ?? 0) + (counts.get(ART.cloudViolet) ?? 0);
      expect(violet / total, `${spec.id} has too little violet trough`).toBeGreaterThan(0.04);
      expect(violet / total, `${spec.id} has a lavender slab`).toBeLessThan(0.25);
      expectWrapsX(strip, spec.id);
    }

    const sea = buildCloudSeaTile();
    expect(sea.w).toBe(512);
    expect(sea.h).toBe(512);
    expectPalette(sea.colors(), 'cloud-sea');
    for (const c of sea.colors()) expect(CLOUD_RAMP.has(c), `cloud-sea uses ${c}`).toBe(true);
    const seaCounts = countColors(sea);
    const seaTotal = sea.w * sea.h;
    const seaViolet = (seaCounts.get(ART.cloudVioletLight) ?? 0) + (seaCounts.get(ART.cloudViolet) ?? 0);
    expect(seaViolet / seaTotal, 'cloud sea has too little cool violet trough').toBeGreaterThan(0.03);
    expect(seaViolet / seaTotal, 'cloud sea has large flat lavender slabs').toBeLessThan(0.2);
    expect(sea.colors().size, 'cloud sea is too flat').toBeGreaterThanOrEqual(6);
    expect(Math.max(...seaCounts.values()) / seaTotal, 'cloud sea is a flat plane').toBeLessThan(0.4);
    let changes = 0;
    for (let y = 0; y < sea.h; y++) {
      for (let x = 0; x < sea.w; x++) if (sea.get(x, y) !== sea.get((x + 1) % sea.w, y)) changes++;
    }
    expect(changes / seaTotal, 'cloud sea lacks dithered transitions').toBeGreaterThan(0.2);
    expectWrapsX(sea, 'cloud-sea');
    expectWrapsY(sea, 'cloud-sea');

    const ridges = buildRidges();
    for (const spec of RIDGES) {
      const ridge = ridges[spec.id];
      expect(ridge.w).toBe(spec.w);
      expect(ridge.h).toBe(spec.h);
      expectPalette(ridge.colors(), spec.id);
      expect(ridge.get(0, 0)).toBeNull();
      expect(ridge.colors().size, `${spec.id} is a flat cutout`).toBeGreaterThanOrEqual(6);
      const counts = countColors(ridge);
      const opaque = ridge.data.filter(Boolean).length;
      expect(Math.max(...counts.values()) / opaque, `${spec.id} is a single-colour cutout`).toBeLessThan(0.6);
      const tops = topProfile(ridge);
      let peaks = 0;
      for (let x = 0; x < ridge.w; x++) {
        const l = tops[(x - 1 + ridge.w) % ridge.w];
        const r = tops[(x + 1) % ridge.w];
        if (tops[x] < l && tops[x] <= r) peaks++;
      }
      expect(peaks, `${spec.id} has no jagged peaks`).toBeGreaterThanOrEqual(6);
      expect(Math.max(...tops) - Math.min(...tops), `${spec.id} is too flat`).toBeGreaterThanOrEqual(30);
      const warm = new Set([ART.cloudCream, ART.cloudSun, ART.cloudPeach, ART.cloudPeachDeep, ART.horizonPeach]);
      let warmNearTop = 0;
      let sunSide = 0;
      let shadowSide = 0;
      for (let x = 0; x < ridge.w; x++) {
        const lit = -(tops[(x + 1) % ridge.w] - tops[(x - 1 + ridge.w) % ridge.w]) / 2;
        for (let y = tops[x]; y < Math.min(ridge.h, tops[x] + 14); y++) {
          const c = ridge.get(x, y);
          if (c && warm.has(c)) {
            warmNearTop++;
            if (lit > 0.2) sunSide++;
            else if (lit < -0.2) shadowSide++;
          }
        }
      }
      expect(warmNearTop, `${spec.id} has no warm rim/snow highlights`).toBeGreaterThan(200);
      expect(sunSide, `${spec.id} highlights are not on the sun side`).toBeGreaterThan(shadowSide);
      expectWrapsX(ridge, spec.id);
    }
  });

  it('is deterministic: repeated builds produce byte-identical PNGs', () => {
    const a = buildTreeAtlas().toPNG();
    const b = buildTreeAtlas().toPNG();
    expect(Buffer.compare(a.data, b.data)).toBe(0);
    const c = buildIsleAtlas().toPNG();
    const d = buildIsleAtlas().toPNG();
    expect(Buffer.compare(c.data, d.data)).toBe(0);
    const e = buildSkyPlate().toPNG();
    const f = buildSkyPlate().toPNG();
    expect(Buffer.compare(e.data, f.data)).toBe(0);
    const g = buildCloudSeaTile().toPNG();
    const h = buildCloudSeaTile().toPNG();
    expect(Buffer.compare(g.data, h.data)).toBe(0);
    for (const spec of CLOUD_STRIPS) {
      expect(Buffer.compare(spec.build().toPNG().data, spec.build().toPNG().data), spec.id).toBe(0);
    }
    for (const spec of RIDGES) {
      expect(Buffer.compare(spec.build().toPNG().data, spec.build().toPNG().data), spec.id).toBe(0);
    }
  });

  it('keeps the committed public/art files and manifest in sync with the generator', () => {
    const manifest = buildManifest();
    const onDisk = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/art/manifest.json'), 'utf8'));
    expect(onDisk).toEqual(manifest);
    expect(manifest.sky).toEqual({ file: 'sky/sky-dusk.png', w: 1024, h: 256 });
    const files = [
      manifest.trees.file,
      manifest.isles.file,
      manifest.signs.file,
      manifest.sail.file,
      manifest.sky.file,
      ...Object.values(manifest.clouds).map((c) => c.file),
      ...Object.values(manifest.ridges).map((r) => r.file),
    ];
    for (const file of files) {
      expect(fs.existsSync(path.join(ROOT, 'public/art', file)), `missing public/art/${file}`).toBe(true);
    }
    const treePng = fs.readFileSync(path.join(ROOT, 'public/art', manifest.trees.file));
    expect(Buffer.compare(treePng, PNG.sync.write(buildTreeAtlas().toPNG()))).toBe(0);
    const skyPng = fs.readFileSync(path.join(ROOT, 'public/art', manifest.sky.file));
    expect(Buffer.compare(skyPng, PNG.sync.write(buildSkyPlate().toPNG()))).toBe(0);
    const seaPng = fs.readFileSync(path.join(ROOT, 'public/art', manifest.clouds.sea.file));
    expect(Buffer.compare(seaPng, PNG.sync.write(buildCloudSeaTile().toPNG()))).toBe(0);
    for (const spec of CLOUD_STRIPS) {
      const file = manifest.clouds[spec.id.replace('cloud-', '')].file;
      const png = fs.readFileSync(path.join(ROOT, 'public/art', file));
      expect(Buffer.compare(png, PNG.sync.write(spec.build().toPNG())), file).toBe(0);
    }
    for (const spec of RIDGES) {
      const file = manifest.ridges[spec.id.replace('ridge-', '')].file;
      const png = fs.readFileSync(path.join(ROOT, 'public/art', file));
      expect(Buffer.compare(png, PNG.sync.write(spec.build().toPNG())), file).toBe(0);
    }
  });
});
