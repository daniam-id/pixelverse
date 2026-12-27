import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { PALETTE } from '@/game/theme/palette';
import {
  DEFAULT_SEEDS,
  MATERIAL_IDS,
  MATERIAL_SPECS,
  deriveNormal,
  generateTexture,
  writeAtlas,
  type MaterialId,
} from '../../tools/textures/generate';
import { renderContactSheet } from '../../tools/textures/contactSheet';

const EXPECTED_IDS: MaterialId[] = [
  'limestone',
  'weathered_stone',
  'mossy_stone',
  'cliff_rock',
  'plaster',
  'timber',
  'wood_planks',
  'roof_terracotta',
  'roof_teal',
  'roof_thatch',
  'grass',
  'dirt_path',
  'cobblestone',
  'foliage',
  'bark',
  'fabric_red',
  'fabric_teal',
  'fabric_cream',
  'metal_iron',
  'gold',
  'parchment',
  'window_glow',
  'rune_stone',
  'water',
];

const LARGE_IDS: MaterialId[] = ['grass', 'dirt_path', 'cobblestone', 'cliff_rock', 'foliage', 'bark'];

const PALETTE_HEX = new Set(Object.values(PALETTE).map((h) => h.toUpperCase()));

function rgbHex(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

describe('texture material library', () => {
  it('exports all 24 material ids in contract order', () => {
    expect(MATERIAL_IDS).toEqual(EXPECTED_IDS);
    expect(new Set(MATERIAL_IDS).size).toBe(24);
  });

  it('uses 32 px/m texel density for every material', () => {
    for (const id of MATERIAL_IDS) {
      const spec = MATERIAL_SPECS[id];
      const expectedSize = LARGE_IDS.includes(id) ? 64 : 32;
      const expectedMeters = LARGE_IDS.includes(id) ? 2 : 1;
      expect(spec.size, id).toBe(expectedSize);
      expect(spec.tileMeters, id).toBe(expectedMeters);
      const density = spec.size / spec.tileMeters;
      expect(density, id).toBeGreaterThanOrEqual(16);
      expect(density, id).toBeLessThanOrEqual(32);
      expect(density, id).toBe(32);
    }
  });

  it('is deterministic: same recipe and seed produce identical bytes', () => {
    for (const id of MATERIAL_IDS) {
      const a = generateTexture(id, 1234);
      const b = generateTexture(id, 1234);
      expect(a.width, id).toBe(MATERIAL_SPECS[id].size);
      expect(a.height, id).toBe(MATERIAL_SPECS[id].size);
      expect(Array.from(a.albedo), `${id} albedo`).toEqual(Array.from(b.albedo));
      expect(Array.from(a.normal), `${id} normal`).toEqual(Array.from(b.normal));
      expect(Array.from(a.roughness), `${id} roughness`).toEqual(Array.from(b.roughness));
    }
  });

  it('varies with the seed for every material', () => {
    for (const id of MATERIAL_IDS) {
      const a = generateTexture(id, 1);
      const b = generateTexture(id, 2);
      const differs =
        Buffer.compare(Buffer.from(a.albedo), Buffer.from(b.albedo)) !== 0 ||
        Buffer.compare(Buffer.from(a.normal), Buffer.from(b.normal)) !== 0;
      expect(differs, id).toBe(true);
    }
  });

  it('keeps every albedo pixel on the 25-color palette with alpha 255', () => {
    for (const id of MATERIAL_IDS) {
      const tex = generateTexture(id, 7);
      const { width, height, albedo } = tex;
      expect(albedo.length, id).toBe(width * height * 4);
      const used = new Set<string>();
      for (let i = 0; i < albedo.length; i += 4) {
        const hex = rgbHex(albedo[i], albedo[i + 1], albedo[i + 2]);
        expect(PALETTE_HEX.has(hex), `${id} pixel ${i / 4} is ${hex}`).toBe(true);
        expect(albedo[i + 3], `${id} alpha at ${i / 4}`).toBe(255);
        used.add(hex);
      }
      expect(used.size, `${id} ramp richness`).toBeGreaterThanOrEqual(3);
    }
  });

  it('wraps seamlessly on left/right and top/bottom edges', () => {
    for (const id of MATERIAL_IDS) {
      const { width, height, albedo, roughness } = generateTexture(id, 7);
      for (let y = 0; y < height; y++) {
        const left = (y * width + 0) * 4;
        const right = (y * width + width - 1) * 4;
        expect(
          [albedo[left], albedo[left + 1], albedo[left + 2], albedo[left + 3]],
          `${id} row ${y} left/right`,
        ).toEqual([albedo[right], albedo[right + 1], albedo[right + 2], albedo[right + 3]]);
      }
      for (let x = 0; x < width; x++) {
        const top = (0 * width + x) * 4;
        const bottom = ((height - 1) * width + x) * 4;
        expect(
          [albedo[top], albedo[top + 1], albedo[top + 2], albedo[top + 3]],
          `${id} column ${x} top/bottom`,
        ).toEqual([albedo[bottom], albedo[bottom + 1], albedo[bottom + 2], albedo[bottom + 3]]);
      }
      for (let y = 0; y < height; y++) {
        const left = (y * width + 0) * 3;
        const right = (y * width + width - 1) * 3;
        expect(
          [roughness[left], roughness[left + 1], roughness[left + 2]],
          `${id} roughness row ${y}`,
        ).toEqual([roughness[right], roughness[right + 1], roughness[right + 2]]);
      }
    }
  });

  it('derives tangent-space normals from a height field (OpenGL +Y up)', () => {
    const flat = deriveNormal(new Float32Array(16), 4, 4, 2);
    for (let i = 0; i < flat.length; i += 3) {
      expect([flat[i], flat[i + 1], flat[i + 2]]).toEqual([128, 128, 255]);
    }

    // A ramp rising to the right: the surface faces left (-X) and up (+Z).
    const rampRight = new Float32Array(16);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) rampRight[y * 4 + x] = x * 0.25;
    const nr = deriveNormal(rampRight, 4, 4, 1);
    const mid = (1 * 4 + 1) * 3;
    expect(nr[mid]).toBeLessThan(128);
    expect(nr[mid + 1]).toBe(128);
    expect(nr[mid + 2]).toBeGreaterThan(128);

    // A ramp rising downward in image space faces up in image space (+Y in OpenGL).
    const rampDown = new Float32Array(16);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) rampDown[y * 4 + x] = y * 0.25;
    const nd = deriveNormal(rampDown, 4, 4, 1);
    expect(nd[mid]).toBe(128);
    expect(nd[mid + 1]).toBeGreaterThan(128);
    expect(nd[mid + 2]).toBeGreaterThan(128);
  });

  it('ships non-flat, unit-length normal maps for every material', () => {
    for (const id of MATERIAL_IDS) {
      const { width, height, normal } = generateTexture(id, 7);
      expect(normal.length, id).toBe(width * height * 3);
      let tilted = 0;
      for (let i = 0; i < normal.length; i += 3) {
        const nx = (normal[i] / 255) * 2 - 1;
        const ny = (normal[i + 1] / 255) * 2 - 1;
        const nz = (normal[i + 2] / 255) * 2 - 1;
        const len = Math.hypot(nx, ny, nz);
        expect(len, `${id} normal ${i / 3}`).toBeGreaterThan(0.9);
        expect(len, `${id} normal ${i / 3}`).toBeLessThan(1.1);
        expect(nz, `${id} normal z ${i / 3}`).toBeGreaterThan(0.2);
        if (Math.abs(nx) > 0.08 || Math.abs(ny) > 0.08) tilted++;
      }
      expect(tilted / (width * height), `${id} tilted fraction`).toBeGreaterThan(0.05);
    }
  });

  it('ships grayscale, non-constant roughness maps', () => {
    for (const id of MATERIAL_IDS) {
      const { width, height, roughness } = generateTexture(id, 7);
      expect(roughness.length, id).toBe(width * height * 3);
      let min = 255;
      let max = 0;
      for (let i = 0; i < roughness.length; i += 3) {
        expect(roughness[i], `${id} gray r=g`).toBe(roughness[i + 1]);
        expect(roughness[i + 1], `${id} gray g=b`).toBe(roughness[i + 2]);
        min = Math.min(min, roughness[i]);
        max = Math.max(max, roughness[i]);
      }
      expect(max - min, `${id} roughness range`).toBeGreaterThan(10);
    }
  });

  it('writes atlas PNGs and a manifest with 32 px/m texel density', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pixelverse-textures-'));
    try {
      const manifest = writeAtlas(dir);
      const onDisk = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
      expect(onDisk).toEqual(manifest);
      expect(manifest.texelDensity).toBe(32);
      expect(Object.keys(manifest.materials).sort()).toEqual([...MATERIAL_IDS].sort());

      for (const id of MATERIAL_IDS) {
        const entry = manifest.materials[id];
        const spec = MATERIAL_SPECS[id];
        expect(entry.size, id).toBe(spec.size);
        expect(entry.tileMeters, id).toBe(spec.tileMeters);
        expect(entry.albedo, id).toBe(`${id}_albedo.png`);
        expect(entry.normal, id).toBe(`${id}_normal.png`);
        expect(entry.roughness, id).toBe(`${id}_rough.png`);
        const density = entry.size / entry.tileMeters;
        expect(density, id).toBeGreaterThanOrEqual(16);
        expect(density, id).toBeLessThanOrEqual(32);
        for (const file of [entry.albedo, entry.normal, entry.roughness]) {
          expect(fs.existsSync(path.join(dir, file)), `${id} ${file}`).toBe(true);
        }
      }

      const tex = generateTexture('limestone', DEFAULT_SEEDS.limestone);
      const albedoPng = PNG.sync.read(fs.readFileSync(path.join(dir, 'limestone_albedo.png')));
      expect(albedoPng.width).toBe(tex.width);
      expect(albedoPng.height).toBe(tex.height);
      expect(Array.from(albedoPng.data)).toEqual(Array.from(tex.albedo));

      const normalPng = PNG.sync.read(fs.readFileSync(path.join(dir, 'limestone_normal.png')));
      expect(normalPng.colorType).toBe(2);
      for (let i = 0; i < tex.normal.length; i += 3) {
        const p = (i / 3) * 4;
        expect([normalPng.data[p], normalPng.data[p + 1], normalPng.data[p + 2]]).toEqual([
          tex.normal[i],
          tex.normal[i + 1],
          tex.normal[i + 2],
        ]);
      }

      const roughPng = PNG.sync.read(fs.readFileSync(path.join(dir, 'limestone_rough.png')));
      expect(roughPng.colorType).toBe(2);
      expect(roughPng.width).toBe(tex.width);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('renders a contact sheet containing every material', () => {
    const items = MATERIAL_IDS.map((id) => ({ id, set: generateTexture(id, 7) }));
    const sheet = renderContactSheet(items);
    expect(sheet.width).toBeGreaterThan(1000);
    expect(sheet.height).toBeGreaterThan(800);
    expect(sheet.data.length).toBe(sheet.width * sheet.height * 4);
    const colors = new Set<string>();
    for (let i = 0; i < sheet.data.length; i += 4 * 97) {
      colors.add(rgbHex(sheet.data[i], sheet.data[i + 1], sheet.data[i + 2]));
    }
    expect(colors.size).toBeGreaterThan(10);
  });
});
