import * as THREE from 'three';
import { PALETTE } from '@/game/theme/palette';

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

export interface MaterialInfo {
  size: number;
  tileMeters: number;
  albedo: string;
  normal: string;
  roughness: string;
}

export interface MaterialManifest {
  texelDensity: number;
  materials: Record<string, MaterialInfo>;
}

export interface MaterialVariantOptions {
  color?: string;
  emissive?: string;
  emissiveIntensity?: number;
  paletteMap?: Record<string, string>;
  transparent?: boolean;
  opacity?: number;
  alphaTest?: number;
  side?: THREE.Side;
  roughness?: number;
  metalness?: number;
  depthWrite?: boolean;
  vertexColors?: boolean;
}

export interface MaterialLibrary {
  manifest: MaterialManifest;
  get(id: MaterialId): THREE.MeshStandardMaterial;
  variant(id: MaterialId, key: string, opts: MaterialVariantOptions): THREE.MeshStandardMaterial;
  texture(id: MaterialId): THREE.Texture;
  tileMeters(id: MaterialId): number;
  dispose(): void;
}

const DEFAULT_TILE: Record<MaterialId, number> = {
  limestone: 1,
  weathered_stone: 1,
  mossy_stone: 1,
  cliff_rock: 2,
  plaster: 1,
  timber: 1,
  wood_planks: 1,
  roof_terracotta: 1,
  roof_teal: 1,
  roof_thatch: 1,
  grass: 2,
  dirt_path: 2,
  cobblestone: 2,
  foliage: 2,
  bark: 2,
  fabric_red: 1,
  fabric_teal: 1,
  fabric_cream: 1,
  metal_iron: 1,
  gold: 1,
  parchment: 1,
  window_glow: 1,
  rune_stone: 1,
  water: 1,
};

const FALLBACK_COLORS: Record<MaterialId, string> = {
  limestone: PALETTE.warmLimestone,
  weathered_stone: PALETTE.weatheredStone,
  mossy_stone: PALETTE.moss,
  cliff_rock: PALETTE.shadowStone,
  plaster: PALETTE.cloudCream,
  timber: PALETTE.shadowStone,
  wood_planks: PALETTE.sepia,
  roof_terracotta: PALETTE.terracotta,
  roof_teal: PALETTE.deepTealRoof,
  roof_thatch: PALETTE.autumnAmber,
  grass: PALETTE.moss,
  dirt_path: PALETTE.sepia,
  cobblestone: PALETTE.weatheredStone,
  foliage: PALETTE.deepPine,
  bark: PALETTE.shadowStone,
  fabric_red: PALETTE.waxRed,
  fabric_teal: PALETTE.deepTeal,
  fabric_cream: PALETTE.parchment,
  metal_iron: PALETTE.shadowStone,
  gold: PALETTE.gold,
  parchment: PALETTE.parchment,
  window_glow: PALETTE.sunGold,
  rune_stone: PALETTE.runeCyan,
  water: PALETTE.deepTeal,
};

function configureTexture(tex: THREE.Texture, srgb: boolean): THREE.Texture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestMipmapNearestFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 1;
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeFallbackTexture(hex: string): THREE.Texture {
  const data = new Uint8Array(4 * 4 * 4);
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  for (let i = 0; i < 16; i++) {
    data[i * 4] = r;
    data[i * 4 + 1] = g;
    data[i * 4 + 2] = b;
    data[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, 4, 4, THREE.RGBAFormat);
  configureTexture(tex, true);
  return tex;
}

function remapTexture(source: THREE.Texture, paletteMap: Record<string, string>): THREE.Texture {
  const img = source.image as HTMLImageElement | ImageBitmap | undefined;
  if (!img || typeof document === 'undefined') return source;
  const w = (img as HTMLImageElement).width || 32;
  const h = (img as HTMLImageElement).height || 32;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return source;
  ctx.drawImage(img as CanvasImageSource, 0, 0);
  const imageData = ctx.getImageData(0, 0, w, h);
  const map = new Map<number, [number, number, number]>();
  for (const [from, to] of Object.entries(paletteMap)) {
    const fr = parseInt(from.slice(1, 3), 16);
    const fg = parseInt(from.slice(3, 5), 16);
    const fb = parseInt(from.slice(5, 7), 16);
    const tr = parseInt(to.slice(1, 3), 16);
    const tg = parseInt(to.slice(3, 5), 16);
    const tb = parseInt(to.slice(5, 7), 16);
    map.set((fr << 16) | (fg << 8) | fb, [tr, tg, tb]);
  }
  const d = imageData.data;
  for (let i = 0; i < d.length; i += 4) {
    const key = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
    const hit = map.get(key);
    if (hit) {
      d[i] = hit[0];
      d[i + 1] = hit[1];
      d[i + 2] = hit[2];
    }
  }
  ctx.putImageData(imageData, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  configureTexture(tex, true);
  return tex;
}

const EMISSIVE_MATERIALS: Partial<Record<MaterialId, { emissive: string; intensity: number }>> = {
  window_glow: { emissive: '#FFC97A', intensity: 1.05 },
  rune_stone: { emissive: '#7FE3E0', intensity: 1.2 },
  gold: { emissive: '#F2C14E', intensity: 0.08 },
};

const METAL_MATERIALS: Partial<Record<MaterialId, number>> = {
  metal_iron: 0.55,
  gold: 0.65,
};

export async function loadMaterialLibrary(basePath = '/assets/textures'): Promise<MaterialLibrary> {
  const loader = new THREE.TextureLoader();
  let manifest: MaterialManifest | null = null;
  try {
    const res = await fetch(`${basePath}/manifest.json`);
    if (res.ok) manifest = (await res.json()) as MaterialManifest;
  } catch {
    manifest = null;
  }

  const albedo = new Map<MaterialId, THREE.Texture>();
  const normal = new Map<MaterialId, THREE.Texture>();
  const rough = new Map<MaterialId, THREE.Texture>();
  const tileMeters = new Map<MaterialId, number>();
  const baseMaterials = new Map<MaterialId, THREE.MeshStandardMaterial>();
  const variants = new Map<string, THREE.MeshStandardMaterial>();
  const ownedTextures: THREE.Texture[] = [];

  await Promise.all(
    MATERIAL_IDS.map(async (id) => {
      const info = manifest?.materials?.[id];
      tileMeters.set(id, info?.tileMeters ?? DEFAULT_TILE[id]);
      if (info) {
        try {
          const [a, n, r] = await Promise.all([
            loader.loadAsync(`${basePath}/${info.albedo}`),
            loader.loadAsync(`${basePath}/${info.normal}`),
            loader.loadAsync(`${basePath}/${info.roughness}`),
          ]);
          configureTexture(a, true);
          configureTexture(n, false);
          configureTexture(r, false);
          albedo.set(id, a);
          normal.set(id, n);
          rough.set(id, r);
          ownedTextures.push(a, n, r);
          return;
        } catch {
          // fall through to fallback
        }
      }
      const fb = makeFallbackTexture(FALLBACK_COLORS[id]);
      albedo.set(id, fb);
      ownedTextures.push(fb);
    }),
  );

  function buildMaterial(id: MaterialId, opts: MaterialVariantOptions = {}): THREE.MeshStandardMaterial {
    const a = opts.paletteMap ? remapTexture(albedo.get(id)!, opts.paletteMap) : albedo.get(id)!;
    const emissiveInfo = EMISSIVE_MATERIALS[id];
    const mat = new THREE.MeshStandardMaterial({
      map: a,
      normalMap: normal.get(id) ?? null,
      roughnessMap: rough.get(id) ?? null,
      roughness: opts.roughness ?? 1,
      metalness: opts.metalness ?? METAL_MATERIALS[id] ?? 0,
      color: opts.color ?? '#ffffff',
      emissive: new THREE.Color(opts.emissive ?? emissiveInfo?.emissive ?? '#000000'),
      emissiveMap: emissiveInfo || opts.emissive ? a : null,
      emissiveIntensity: opts.emissiveIntensity ?? emissiveInfo?.intensity ?? 0,
      transparent: opts.transparent ?? false,
      opacity: opts.opacity ?? 1,
      alphaTest: opts.alphaTest ?? 0,
      side: opts.side ?? THREE.FrontSide,
      depthWrite: opts.depthWrite ?? true,
      vertexColors: opts.vertexColors ?? true,
    });
    if (id === 'window_glow' || id === 'rune_stone') {
      mat.toneMapped = true;
    }
    return mat;
  }

  const library: MaterialLibrary = {
    manifest: manifest ?? { texelDensity: 32, materials: {} },
    get(id) {
      let mat = baseMaterials.get(id);
      if (!mat) {
        mat = buildMaterial(id);
        baseMaterials.set(id, mat);
      }
      return mat;
    },
    variant(id, key, opts) {
      const cacheKey = `${id}:${key}`;
      let mat = variants.get(cacheKey);
      if (!mat) {
        mat = buildMaterial(id, opts);
        variants.set(cacheKey, mat);
      }
      return mat;
    },
    texture(id) {
      return albedo.get(id)!;
    },
    tileMeters(id) {
      return tileMeters.get(id) ?? DEFAULT_TILE[id];
    },
    dispose() {
      for (const t of ownedTextures) t.dispose();
      for (const m of baseMaterials.values()) m.dispose();
      for (const m of variants.values()) m.dispose();
    },
  };
  return library;
}

export type MaterialProvider = (id: MaterialId) => THREE.Material;

export function providerFromLibrary(lib: MaterialLibrary): MaterialProvider {
  return (id) => lib.get(id);
}

export function tileFor(lib: MaterialLibrary, id: MaterialId): number {
  return lib.tileMeters(id);
}

/** Scale BoxGeometry UVs so texel density matches world size / tileMeters. */
export function applyBoxUV(geo: THREE.BufferGeometry, w: number, h: number, d: number, tile: number): void {
  const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
  // BoxGeometry face order: +x, -x, +y, -y, +z, -z (4 verts each)
  const dims: [number, number][] = [
    [d, h],
    [d, h],
    [w, d],
    [w, d],
    [w, h],
    [w, h],
  ];
  for (let face = 0; face < 6; face++) {
    const [fu, fv] = dims[face];
    for (let v = 0; v < 4; v++) {
      const i = face * 4 + v;
      uv.setXY(i, (uv.getX(i) * fu) / tile, (uv.getY(i) * fv) / tile);
    }
  }
  uv.needsUpdate = true;
}

export function applyCylinderUV(geo: THREE.BufferGeometry, radius: number, height: number, tile: number): void {
  const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
  const circ = Math.PI * 2 * radius;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (uv.getX(i) * circ) / tile, (uv.getY(i) * height) / tile);
  }
  uv.needsUpdate = true;
}

export function applyPlaneUV(geo: THREE.BufferGeometry, w: number, h: number, tile: number): void {
  const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (uv.getX(i) * w) / tile, (uv.getY(i) * h) / tile);
  }
  uv.needsUpdate = true;
}

/** Add a white vertex-color attribute so geometries can use vertexColors-enabled library materials. */
export function withWhiteColor(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const count = geo.getAttribute('position').count;
  const arr = new Float32Array(count * 3).fill(1);
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}
