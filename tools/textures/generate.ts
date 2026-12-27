import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { PNG } from 'pngjs';
import { PALETTE_RGB, createCanvas, type Recipe, type TextureCanvas } from './palette';
import { cliffRock, limestone, mossyStone, plaster, weatheredStone } from './recipes/stone';
import { timber, woodPlanks } from './recipes/wood';
import { roofTeal, roofTerracotta, roofThatch } from './recipes/roof';
import { grass } from './recipes/grass';
import { cobblestone, dirtPath } from './recipes/dirt';
import { water } from './recipes/water';
import { bark, foliage } from './recipes/foliage';
import { fabricCream, fabricRed, fabricTeal } from './recipes/fabric';
import { gold, metalIron } from './recipes/metal';
import { parchment, runeStone, windowGlow } from './recipes/parchment';
import { writeContactSheet } from './contactSheet';
import { cliffRockClean, cobblestoneClean, dirtPathClean, grassClean } from './recipes/m1r';

export const MATERIAL_IDS = [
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
] as const;

export type MaterialId = (typeof MATERIAL_IDS)[number];

export interface MaterialSpec {
  size: number;
  tileMeters: number;
}

export const TEXEL_DENSITY = 32;

export const MATERIAL_SPECS: Record<MaterialId, MaterialSpec> = {
  limestone: { size: 32, tileMeters: 1 },
  weathered_stone: { size: 32, tileMeters: 1 },
  mossy_stone: { size: 32, tileMeters: 1 },
  cliff_rock: { size: 64, tileMeters: 2 },
  plaster: { size: 32, tileMeters: 1 },
  timber: { size: 32, tileMeters: 1 },
  wood_planks: { size: 32, tileMeters: 1 },
  roof_terracotta: { size: 32, tileMeters: 1 },
  roof_teal: { size: 32, tileMeters: 1 },
  roof_thatch: { size: 32, tileMeters: 1 },
  grass: { size: 64, tileMeters: 2 },
  dirt_path: { size: 64, tileMeters: 2 },
  cobblestone: { size: 64, tileMeters: 2 },
  foliage: { size: 64, tileMeters: 2 },
  bark: { size: 64, tileMeters: 2 },
  fabric_red: { size: 32, tileMeters: 1 },
  fabric_teal: { size: 32, tileMeters: 1 },
  fabric_cream: { size: 32, tileMeters: 1 },
  metal_iron: { size: 32, tileMeters: 1 },
  gold: { size: 32, tileMeters: 1 },
  parchment: { size: 32, tileMeters: 1 },
  window_glow: { size: 32, tileMeters: 1 },
  rune_stone: { size: 32, tileMeters: 1 },
  water: { size: 32, tileMeters: 1 },
};

const RECIPES: Record<MaterialId, Recipe> = {
  limestone,
  weathered_stone: weatheredStone,
  mossy_stone: mossyStone,
  cliff_rock: cliffRockClean,
  plaster,
  timber,
  wood_planks: woodPlanks,
  roof_terracotta: roofTerracotta,
  roof_teal: roofTeal,
  roof_thatch: roofThatch,
  grass: grassClean,
  dirt_path: dirtPathClean,
  cobblestone: cobblestoneClean,
  foliage,
  bark,
  fabric_red: fabricRed,
  fabric_teal: fabricTeal,
  fabric_cream: fabricCream,
  metal_iron: metalIron,
  gold,
  parchment,
  window_glow: windowGlow,
  rune_stone: runeStone,
  water,
};

export const DEFAULT_SEEDS: Record<MaterialId, number> = {
  limestone: 101,
  weathered_stone: 202,
  mossy_stone: 303,
  cliff_rock: 404,
  plaster: 505,
  timber: 606,
  wood_planks: 707,
  roof_terracotta: 808,
  roof_teal: 909,
  roof_thatch: 1010,
  grass: 1111,
  dirt_path: 1212,
  cobblestone: 1313,
  foliage: 1414,
  bark: 1515,
  fabric_red: 1616,
  fabric_teal: 1717,
  fabric_cream: 1818,
  metal_iron: 1919,
  gold: 2020,
  parchment: 2121,
  window_glow: 2222,
  rune_stone: 2323,
  water: 2424,
};

export interface TextureSet {
  albedo: Uint8Array;
  normal: Uint8Array;
  roughness: Uint8Array;
  width: number;
  height: number;
}

export interface ManifestEntry {
  size: number;
  tileMeters: number;
  albedo: string;
  normal: string;
  roughness: string;
}

export interface AtlasManifest {
  texelDensity: number;
  materials: Record<MaterialId, ManifestEntry>;
}

export interface TextureItem {
  id: MaterialId;
  set: TextureSet;
}

/**
 * Speckle cleanup: removes isolated 1-2 px colour noise (pixels with fewer than
 * two same-colour neighbours in their 3x3 neighbourhood) by replacing them with
 * the neighbourhood's majority colour. Keeps lines, clusters and edges intact
 * and wraps around the tile so textures stay seamless.
 */
function deNoise(c: TextureCanvas): void {
  const n = c.size;
  const src = c.albedo.slice();
  const out = c.albedo;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      const own = src[i];
      const counts = new Map<number, number>();
      let ownCount = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const xx = (x + dx + n) % n;
          const yy = (y + dy + n) % n;
          const v = src[yy * n + xx];
          if (v === own) ownCount++;
          counts.set(v, (counts.get(v) ?? 0) + 1);
        }
      }
      if (ownCount >= 2) continue;
      let bestColor = own;
      let bestCount = 0;
      for (const [col, cnt] of counts) {
        if (cnt > bestCount) {
          bestCount = cnt;
          bestColor = col;
        }
      }
      if (bestCount >= 3) out[i] = bestColor;
    }
  }
}

function sealEdges(c: TextureCanvas): void {
  const n = c.size;
  for (let y = 0; y < n; y++) {
    const i0 = y * n;
    const iLast = y * n + (n - 1);
    c.albedo[iLast] = c.albedo[i0];
    c.height[iLast] = c.height[i0];
    c.roughness[iLast] = c.roughness[i0];
  }
  for (let x = 0; x < n; x++) {
    const i0 = x;
    const iLast = (n - 1) * n + x;
    c.albedo[iLast] = c.albedo[i0];
    c.height[iLast] = c.height[i0];
    c.roughness[iLast] = c.roughness[i0];
  }
}

function encodeAlbedo(c: TextureCanvas): Uint8Array {
  const n = c.size;
  const out = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const [r, g, b] = PALETTE_RGB[c.albedo[i]];
    out[i * 4] = r;
    out[i * 4 + 1] = g;
    out[i * 4 + 2] = b;
    out[i * 4 + 3] = 255;
  }
  return out;
}

function encodeRoughness(roughness: Float32Array): Uint8Array {
  const out = new Uint8Array(roughness.length * 3);
  for (let i = 0; i < roughness.length; i++) {
    const v = Math.max(0, Math.min(255, Math.round(roughness[i] * 255)));
    out[i * 3] = v;
    out[i * 3 + 1] = v;
    out[i * 3 + 2] = v;
  }
  return out;
}

/** Tangent-space normal map (OpenGL +Y up) derived from a tileable height field via Sobel. */
export function deriveNormal(
  heightField: Float32Array,
  width: number,
  height: number,
  strength: number,
): Uint8Array {
  const out = new Uint8Array(width * height * 3);
  for (let y = 0; y < height; y++) {
    const yUp = (y - 1 + height) % height;
    const yDown = (y + 1) % height;
    for (let x = 0; x < width; x++) {
      const xL = (x - 1 + width) % width;
      const xR = (x + 1) % width;
      const tl = heightField[yUp * width + xL];
      const t = heightField[yUp * width + x];
      const tr = heightField[yUp * width + xR];
      const l = heightField[y * width + xL];
      const r = heightField[y * width + xR];
      const bl = heightField[yDown * width + xL];
      const b = heightField[yDown * width + x];
      const br = heightField[yDown * width + xR];
      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) / 8;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) / 8;
      let nx = -dx * strength;
      let ny = dy * strength;
      let nz = 1;
      const inv = 1 / Math.hypot(nx, ny, nz);
      nx *= inv;
      ny *= inv;
      nz *= inv;
      const i = (y * width + x) * 3;
      out[i] = Math.round((nx * 0.5 + 0.5) * 255);
      out[i + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      out[i + 2] = Math.round((nz * 0.5 + 0.5) * 255);
    }
  }
  return out;
}

export function generateTexture(recipe: MaterialId, seed: number): TextureSet {
  const spec = MATERIAL_SPECS[recipe];
  const size = spec.size;
  const c = createCanvas(size, seed);
  RECIPES[recipe](c);
  deNoise(c);
  sealEdges(c);
  return {
    albedo: encodeAlbedo(c),
    normal: deriveNormal(c.height, size, size, c.normalStrength),
    roughness: encodeRoughness(c.roughness),
    width: size,
    height: size,
  };
}

function encodePng(data: Uint8Array, width: number, height: number, channels: 3 | 4): Buffer {
  const colorType = channels === 4 ? 6 : 2;
  const png = new PNG({
    width,
    height,
    colorType,
    inputColorType: colorType,
    inputHasAlpha: channels === 4,
  });
  png.data = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
  return PNG.sync.write(png, {
    colorType,
    inputColorType: colorType,
    inputHasAlpha: channels === 4,
  });
}

function buildAtlas(): { manifest: AtlasManifest; items: TextureItem[] } {
  const items: TextureItem[] = MATERIAL_IDS.map((id) => ({
    id,
    set: generateTexture(id, DEFAULT_SEEDS[id]),
  }));
  const materials = {} as Record<MaterialId, ManifestEntry>;
  for (const id of MATERIAL_IDS) {
    const spec = MATERIAL_SPECS[id];
    materials[id] = {
      size: spec.size,
      tileMeters: spec.tileMeters,
      albedo: `${id}_albedo.png`,
      normal: `${id}_normal.png`,
      roughness: `${id}_rough.png`,
    };
  }
  return { manifest: { texelDensity: TEXEL_DENSITY, materials }, items };
}

function writeAtlasFiles(outDir: string, manifest: AtlasManifest, items: TextureItem[]): void {
  fs.mkdirSync(outDir, { recursive: true });
  for (const { id, set } of items) {
    fs.writeFileSync(path.join(outDir, `${id}_albedo.png`), encodePng(set.albedo, set.width, set.height, 4));
    fs.writeFileSync(path.join(outDir, `${id}_normal.png`), encodePng(set.normal, set.width, set.height, 3));
    fs.writeFileSync(path.join(outDir, `${id}_rough.png`), encodePng(set.roughness, set.width, set.height, 3));
  }
  fs.writeFileSync(path.join(outDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
}

export function writeAtlas(outDir: string): AtlasManifest {
  const { manifest, items } = buildAtlas();
  writeAtlasFiles(outDir, manifest, items);
  return manifest;
}

export const ATLAS_DIR = 'public/assets/textures';
export const CONTACT_SHEET_PATH = 'renders/m1/textures-contact-sheet.png';

export function generateAll(opts?: { outDir?: string; contactSheetPath?: string }): AtlasManifest {
  const { manifest, items } = buildAtlas();
  const outDir = opts?.outDir ?? ATLAS_DIR;
  writeAtlasFiles(outDir, manifest, items);
  writeContactSheet(opts?.contactSheetPath ?? CONTACT_SHEET_PATH, items);
  return manifest;
}

const isMain =
  typeof process.argv[1] === 'string' &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isMain) {
  const manifest = generateAll();
  const count = Object.keys(manifest.materials).length;
  console.log(`Generated ${count} materials (${count * 3} PNGs) -> ${ATLAS_DIR}`);
  console.log(`Contact sheet -> ${CONTACT_SHEET_PATH}`);
}
