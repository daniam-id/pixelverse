import * as THREE from 'three';
import { PALETTE } from '@/game/theme/palette';
import { asset } from '@/content/paths';

export const ANIMS = [
  'idle_down',
  'idle_up',
  'idle_left',
  'idle_right',
  'walk_down',
  'walk_up',
  'walk_left',
  'walk_right',
  'interact',
] as const;

export type AnimName = (typeof ANIMS)[number];

export interface FrameInfo {
  start: number;
  n: number;
  ax: number;
  ay: number;
  fps: number;
}

export interface CharacterManifest {
  file: string;
  frames: Record<AnimName, FrameInfo>;
}

export interface SpriteManifest {
  frameWidth: number;
  frameHeight: number;
  columns: number;
  rows: number;
  characters: Record<string, CharacterManifest>;
}

export interface SpriteLibrary {
  manifest: SpriteManifest;
  textures: Map<string, THREE.Texture>;
  fallback: boolean;
}

const FALLBACK_CHARACTERS: Record<string, { cloak: string; trim: string; skin: string; hair: string }> = {
  traveler: { cloak: PALETTE.deepTealRoof, trim: PALETTE.emberOrange, skin: PALETTE.warmLimestone, hair: PALETTE.shadowStone },
  elder: { cloak: PALETTE.parchment, trim: PALETTE.moss, skin: PALETTE.warmLimestone, hair: PALETTE.cloudCream },
  keeper: { cloak: PALETTE.duskViolet, trim: PALETTE.runeCyan, skin: PALETTE.warmLimestone, hair: PALETTE.midnightIndigo },
  herald: { cloak: PALETTE.terracotta, trim: PALETTE.gold, skin: PALETTE.warmLimestone, hair: PALETTE.sepia },
  child: { cloak: PALETTE.sunGold, trim: PALETTE.terracotta, skin: PALETTE.warmLimestone, hair: PALETTE.autumnAmber },
  stranger: { cloak: PALETTE.duskViolet, trim: PALETTE.portalViolet, skin: PALETTE.weatheredStone, hair: PALETTE.ink },
};

function makeFallbackManifest(): SpriteManifest {
  const frames: Record<AnimName, FrameInfo> = {
    idle_down: { start: 0, n: 2, ax: 24, ay: 58, fps: 3 },
    idle_up: { start: 2, n: 2, ax: 24, ay: 58, fps: 3 },
    idle_left: { start: 4, n: 2, ax: 24, ay: 58, fps: 3 },
    idle_right: { start: 6, n: 2, ax: 24, ay: 58, fps: 3 },
    walk_down: { start: 8, n: 4, ax: 24, ay: 58, fps: 8 },
    walk_up: { start: 12, n: 4, ax: 24, ay: 58, fps: 8 },
    walk_left: { start: 16, n: 4, ax: 24, ay: 58, fps: 8 },
    walk_right: { start: 20, n: 4, ax: 24, ay: 58, fps: 8 },
    interact: { start: 24, n: 2, ax: 24, ay: 58, fps: 4 },
  };
  const characters: Record<string, CharacterManifest> = {};
  for (const id of Object.keys(FALLBACK_CHARACTERS)) {
    characters[id] = { file: `${id}.png`, frames };
  }
  return { frameWidth: 48, frameHeight: 64, columns: 8, rows: 4, characters };
}

function makeFallbackTexture(id: string): THREE.Texture {
  const c = FALLBACK_CHARACTERS[id] ?? FALLBACK_CHARACTERS.traveler;
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const px = (x: number, y: number, col: string, w = 1, h = 1) => {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w, h);
  };
  for (let slot = 0; slot < 26; slot++) {
    const ox = (slot % 8) * 48;
    const oy = Math.floor(slot / 8) * 64;
    const dir = slot < 8 ? ['down', 'up', 'left', 'right'][Math.floor(slot / 2)] : slot < 24 ? ['down', 'up', 'left', 'right'][Math.floor((slot - 8) / 4)] : 'down';
    const step = slot >= 8 && slot < 24 ? (slot - 8) % 4 : 0;
    const bob = step === 1 || step === 3 ? -1 : 0;
    // legs
    px(ox + 18, oy + 46, PALETTE.shadowStone, 4, 12 + (step % 2 === 0 ? 1 : 0));
    px(ox + 26, oy + 46, PALETTE.shadowStone, 4, 12 + (step % 2 === 1 ? 1 : 0));
    // cloak body
    px(ox + 15, oy + 26 + bob, c.cloak, 18, 22);
    px(ox + 13, oy + 34 + bob, c.cloak, 22, 14);
    px(ox + 15, oy + 44 + bob, c.trim, 18, 3);
    // head
    px(ox + 17, oy + 12 + bob, c.hair, 14, 14);
    px(ox + 19, oy + 16 + bob, c.skin, 10, 9);
    if (dir === 'down') {
      px(ox + 21, oy + 19 + bob, PALETTE.ink, 2, 2);
      px(ox + 26, oy + 19 + bob, PALETTE.ink, 2, 2);
    } else if (dir === 'left') {
      px(ox + 19, oy + 19 + bob, PALETTE.ink, 2, 2);
      px(ox + 17, oy + 12 + bob, c.hair, 5, 14);
    } else if (dir === 'right') {
      px(ox + 27, oy + 19 + bob, PALETTE.ink, 2, 2);
      px(ox + 26, oy + 12 + bob, c.hair, 5, 14);
    } else {
      px(ox + 17, oy + 12 + bob, c.hair, 14, 16);
    }
    // lantern
    px(ox + 34, oy + 34 + bob, PALETTE.gold, 4, 5);
    px(ox + 35, oy + 35 + bob, PALETTE.sunGold, 2, 3);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export async function loadSpriteLibrary(basePath = asset('/assets/sprites')): Promise<SpriteLibrary> {
  const loader = new THREE.TextureLoader();
  try {
    const res = await fetch(`${basePath}/manifest.json`);
    if (!res.ok) throw new Error('no manifest');
    const manifest = (await res.json()) as SpriteManifest;
    const textures = new Map<string, THREE.Texture>();
    await Promise.all(
      Object.entries(manifest.characters).map(async ([id, ch]) => {
        const tex = await loader.loadAsync(`${basePath}/${ch.file}`);
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestFilter;
        tex.generateMipmaps = false;
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;
        textures.set(id, tex);
      }),
    );
    return { manifest, textures, fallback: false };
  } catch {
    const manifest = makeFallbackManifest();
    const textures = new Map<string, THREE.Texture>();
    for (const id of Object.keys(manifest.characters)) textures.set(id, makeFallbackTexture(id));
    return { manifest, textures, fallback: true };
  }
}

export function directionFromFacing(facing: number, cameraAzimuth: number): 'down' | 'up' | 'left' | 'right' {
  const diff = facing - cameraAzimuth;
  const c = Math.cos(diff);
  if (c > 0.45) return 'down';
  if (c < -0.45) return 'up';
  return Math.sin(diff) > 0 ? 'right' : 'left';
}
