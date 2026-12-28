import * as THREE from 'three';
import { asset } from '@/content/paths';

export interface ArtAtlasManifest {
  file: string;
  cellW: number;
  cellH: number;
  cols: number;
  rows: number;
  anchorX: number;
  anchorY: number;
  sprites: Record<string, { col: number; row: number }>;
}

export interface ArtStripManifest {
  file: string;
  w: number;
  h: number;
}

export interface ArtManifest {
  generatedBy: string;
  note: string;
  trees: ArtAtlasManifest;
  clouds: Record<string, ArtStripManifest>;
  isles: ArtAtlasManifest;
  ridges: Record<string, ArtStripManifest>;
  signs: ArtAtlasManifest;
  sail: { file: string; w: number; h: number };
  sky?: ArtStripManifest;
  buildings?: ArtAtlasManifest & { sprites: Record<string, { col: number; row: number; ax: number; ay: number }> };
}

export interface ArtLibrary {
  manifest: ArtManifest;
  textures: Map<string, THREE.Texture>;
  fallback: boolean;
}

const EMPTY_ATLAS: ArtAtlasManifest = { file: '', cellW: 1, cellH: 1, cols: 1, rows: 1, anchorX: 0, anchorY: 0, sprites: {} };

function emptyManifest(): ArtManifest {
  return {
    generatedBy: 'fallback',
    note: 'fallback manifest',
    trees: EMPTY_ATLAS,
    clouds: {},
    isles: EMPTY_ATLAS,
    ridges: {},
    signs: EMPTY_ATLAS,
    sail: { file: '', w: 1, h: 1 },
  };
}

function configure(tex: THREE.Texture, repeat: boolean): THREE.Texture {
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

export async function loadArtLibrary(basePath = asset('/art')): Promise<ArtLibrary> {
  const loader = new THREE.TextureLoader();
  try {
    const res = await fetch(`${basePath}/manifest.json`);
    if (!res.ok) throw new Error('no art manifest');
    const manifest = (await res.json()) as ArtManifest;
    const textures = new Map<string, THREE.Texture>();
    const jobs: Promise<void>[] = [];
    const load = (key: string, file: string, repeat = false) => {
      jobs.push(
        loader.loadAsync(`${basePath}/${file}`).then((tex) => {
          textures.set(key, configure(tex, repeat));
        }),
      );
    };
    load('trees', manifest.trees.file);
    load('isles', manifest.isles.file);
    load('signs', manifest.signs.file);
    load('sail', manifest.sail.file);
    for (const [id, strip] of Object.entries(manifest.clouds)) load(`cloud-${id}`, strip.file, true);
    for (const [id, strip] of Object.entries(manifest.ridges)) load(`ridge-${id}`, strip.file, true);
    if (manifest.sky) load('sky', manifest.sky.file, true);
    if (manifest.buildings) load('buildings', manifest.buildings.file);
    await Promise.all(jobs);
    return { manifest, textures, fallback: false };
  } catch {
    return { manifest: emptyManifest(), textures: new Map(), fallback: true };
  }
}
