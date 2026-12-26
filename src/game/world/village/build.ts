import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { MaterialId, MaterialLibrary, MaterialProvider } from '../materials';
import * as kit from '../kit';
import type { Collider, KitOptions, KitPiece } from '../kit';
import { makeWindMaterial } from '../windMaterial';
import type { PointLightDef } from '@/game/scene/Lighting';
import type { ArtLibrary } from '@/game/art/artData';
import {
  BANNERS,
  BRIDGE,
  BUILDINGS,
  FENCES,
  INTERACTABLES,
  NPCS,
  OVERLOOK,
  PROPS,
  ROCKS,
  TREES,
  groundY,
  walkHeight,
  type Facing,
  type HeroShot,
  type InteractableDef,
  type NpcDef,
  type PlacedPiece,
} from './layout';
import { HERO_SHOTS, PLAYER_START, SPRITE_PIECES } from './layout';
import { SANCTUARY, SANCTUARY_ALTAR, SANCTUARY_HUT, SANCTUARY_INTERACTABLES, SANCTUARY_KEEPER, SANCTUARY_RUNES, SANCTUARY_SPRING } from '../sanctuary/layout';

const SPRITE_KINDS = new Set(['inn', 'elders-house', 'cottage', 'workshop', 'storehouse', 'windmill', 'bell-frame', 'lamp-post', 'well', 'signpost', 'fence', 'banner', 'flowerbed', 'runestone', 'cart', 'barrels-crates', 'bench']);

const CANOPY_MAP: Record<string, string> = {
  '#1F4D3A': '#3A7A54',
  '#3E7C4F': '#6AA65E',
  '#8FBF5A': '#B4D47C',
};

const AUTUMN_MAP: Record<string, string> = {
  '#1F4D3A': '#C97A2E',
  '#3E7C4F': '#E09A3A',
  '#8FBF5A': '#FFD070',
  '#2E6F6E': '#B5533C',
  '#1E5F6E': '#C97A2E',
  '#4FB3BF': '#F2C14E',
  '#D9F2F0': '#F6E7C8',
};

export interface BuiltVillage {
  staticGroup: THREE.Group;
  windmillSails: THREE.Group;
  windmillHub: THREE.Vector3;
  windmillRotY: number;
  bannerCloths: { mesh: THREE.Mesh; phase: number }[];
  chestLid: THREE.Group;
  chestPos: THREE.Vector3;
  colliders: Collider[];
  lights: PointLightDef[];
  smokeSources: THREE.Vector3[];
  interactables: (InteractableDef & { y: number })[];
  npcs: (NpcDef & { y: number })[];
  heroShots: HeroShot[];
  playerStart: { x: number; y: number; z: number; facing: Facing };
  bounds: THREE.Box3;
}

function seedFromId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 100000;
}

function buildPiece(kind: string, opts: KitOptions): KitPiece {
  switch (kind) {
    case 'elders-house':
      return kit.createEldersHouse(opts);
    case 'inn':
      return kit.createInn(opts);
    case 'cottage':
      return kit.createCottage(opts);
    case 'workshop':
      return kit.createWorkshop(opts);
    case 'storehouse':
      return kit.createStorehouse(opts);
    case 'windmill':
      return kit.createWindmill(opts);
    case 'bridge':
      return kit.createBridge(opts);
    case 'bell-frame':
      return kit.createBellFrame(opts);
    case 'lamp-post':
      return kit.createLampPost(opts);
    case 'well':
      return kit.createWell(opts);
    case 'signpost':
      return kit.createSignpost(opts);
    case 'chest':
      return kit.createChest(opts);
    case 'fence':
      return kit.createFence(opts);
    case 'banner':
      return kit.createBanner(opts);
    case 'flowerbed':
      return kit.createFlowerbed(opts);
    case 'runestone':
      return kit.createRunestone(opts);
    case 'overlook':
      return kit.createOverlook(opts);
    case 'cart':
      return kit.createCart(opts);
    case 'sign-board':
      return kit.createSignBoardProp(opts);
    case 'barrels-crates':
      return kit.createBarrelsCrates(opts);
    case 'bench':
      return kit.createBenchProp(opts);
    case 'tree':
      return kit.createTree(opts as Parameters<typeof kit.createTree>[0]);
    case 'rock':
      return kit.createRock(opts as Parameters<typeof kit.createRock>[0]);
    default:
      throw new Error(`Unknown kit kind: ${kind}`);
  }
}

export function buildVillage(library: MaterialLibrary, art?: ArtLibrary, opts: { sprites?: boolean; models?: boolean } = {}): BuiltVillage {
  const useSprites = opts.sprites !== false;
  const useModels = opts.models === true;
  const tile = (id: MaterialId) => library.tileMeters(id);
  const foliageWind = makeWindMaterial(library.variant('foliage', 'canopy', { paletteMap: CANOPY_MAP }), 0.14, 'foliage');
  const foliagePine = makeWindMaterial(library.variant('foliage', 'pine', { color: '#c4d4cc' }), 0.1, 'foliage');
  const foliageAutumn = makeWindMaterial(
    library.variant('foliage', 'autumn', { paletteMap: AUTUMN_MAP }),
    0.16,
    'foliage',
  );
  const clothWind = makeWindMaterial(library.get('fabric_red'), 0.16, 'cloth');
  const clothTealWind = makeWindMaterial(library.get('fabric_teal'), 0.16, 'cloth');
  const clothCreamWind = makeWindMaterial(library.get('fabric_cream'), 0.16, 'cloth');
  for (const m of [clothWind, clothTealWind, clothCreamWind]) m.side = THREE.DoubleSide;

  const providerFor = (variant?: string): MaterialProvider => (id) => {
    if (id === 'foliage') {
      if (variant === 'autumn') return foliageAutumn;
      if (variant === 'pine') return foliagePine;
      return foliageWind;
    }
    return library.get(id);
  };

  const buckets = new Map<string, { material: THREE.Material; geos: THREE.BufferGeometry[] }>();
  const colliders: Collider[] = [];
  const lights: PointLightDef[] = [];
  const smokeSources: THREE.Vector3[] = [];
  const bannerCloths: { mesh: THREE.Mesh; phase: number }[] = [];
  let windmillSails: THREE.Group | null = null;
  let windmillHub = new THREE.Vector3();
  let windmillRotY = 0;
  let chestLid: THREE.Group | null = null;
  let chestPos = new THREE.Vector3();
  const bounds = new THREE.Box3();

  const addStatic = (group: THREE.Group) => {
    group.updateMatrixWorld(true);
    group.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mat = mesh.material as THREE.Material;
      const key = mat.uuid;
      let bucket = buckets.get(key);
      if (!bucket) {
        bucket = { material: mat, geos: [] };
        buckets.set(key, bucket);
      }
      const g = mesh.geometry.clone();
      g.applyMatrix4(mesh.matrixWorld);
      bucket.geos.push(g);
    });
  };

  const place = (
    p: PlacedPiece,
    opts: { y?: number; scale?: number; variant?: string; provider?: MaterialProvider; skipStatic?: boolean } = {},
  ): KitPiece => {
    const scale = opts.scale ?? p.scale ?? 1;
    const y = opts.y ?? groundY(p.x, p.z);
    const piece = buildPiece(p.kind, {
      seed: seedFromId(p.id),
      variant: opts.variant ?? p.variant,
      materials: opts.provider ?? providerFor(opts.variant ?? p.variant),
      tile,
    });
    piece.group.position.set(p.x, y, p.z);
    piece.group.rotation.y = p.rotY;
    piece.group.scale.setScalar(scale);
    piece.group.updateMatrixWorld(true);
    for (const c of piece.colliders) {
      if (c.type === 'circle') {
        const cos = Math.cos(p.rotY);
        const sin = Math.sin(p.rotY);
        colliders.push({ type: 'circle', x: p.x + (c.x * cos + c.z * sin) * scale, z: p.z + (-c.x * sin + c.z * cos) * scale, r: c.r * scale });
      } else {
        const cos = Math.cos(p.rotY);
        const sin = Math.sin(p.rotY);
        colliders.push({ type: 'box', x: p.x + (c.x * cos + c.z * sin) * scale, z: p.z + (-c.x * sin + c.z * cos) * scale, w: c.w * scale, d: c.d * scale, rot: c.rot + p.rotY });
      }
    }
    if (!opts.skipStatic) addStatic(piece.group);
    bounds.expandByObject(piece.group);
    return piece;
  };

  // Buildings
  for (const b of BUILDINGS) {
    const piece = place(b, { y: groundY(b.x, b.z) - 0.06, skipStatic: (useSprites && SPRITE_KINDS.has(b.kind)) || (useModels && (b.kind === 'inn' || b.kind === 'elders-house')) });
    const cos = Math.cos(b.rotY);
    const sin = Math.sin(b.rotY);
    const tp = (lx: number, ly: number, lz: number) =>
      new THREE.Vector3(b.x + lx * cos + lz * sin, groundY(b.x, b.z) - 0.06 + ly, b.z - lx * sin + lz * cos);
    for (const [name, socket] of Object.entries(piece.sockets)) {
      if (name.startsWith('lantern')) {
        lights.push({ x: socket.x, y: socket.y, z: socket.z, color: '#FFB45A', intensity: 11, distance: 10 });
      } else if (name === 'forge') {
        lights.push({ x: socket.x, y: socket.y, z: socket.z, color: '#FF8A3D', intensity: 15, distance: 11 });
      } else if (name === 'rune') {
        lights.push({ x: socket.x, y: socket.y, z: socket.z, color: '#7FE3E0', intensity: 6, distance: 7 });
      } else if (name.startsWith('smoke')) {
        smokeSources.push(socket.clone());
      }
    }
    // warm window spill
    const spill = tp(0, 2.2, 4.0);
    lights.push({ x: spill.x, y: spill.y, z: spill.z, color: '#FFB870', intensity: 7, distance: 8 });
    if (b.kind === 'windmill') {
      if (useSprites && SPRITE_KINDS.has(b.kind)) {
        windmillSails = new THREE.Group();
        windmillHub = tp(0, 0, 0);
        windmillRotY = b.rotY;
        continue;
      }
      const wm = piece as kit.WindmillPiece;
      wm.sails.position.set(0, 0, 0);
      windmillSails = wm.sails;
      windmillHub = tp(0, 7.7, 2.62);
      windmillRotY = b.rotY;
      const sailTex = art?.textures.get('sail');
      if (sailTex) {
        const sails = new THREE.Group();
        sails.name = 'windmill-sails-pixel';
        const sailMat = new THREE.MeshBasicMaterial({ map: sailTex, alphaTest: 0.5, side: THREE.DoubleSide, color: '#EFE3CE' });
        const sailGeo = new THREE.PlaneGeometry(1.8, 5.4);
        sailGeo.translate(0.9, 2.7, 0);
        for (let i = 0; i < 4; i++) {
          const m = new THREE.Mesh(sailGeo, sailMat);
          m.rotation.z = (i / 4) * Math.PI * 2;
          m.castShadow = true;
          sails.add(m);
        }
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.7, 10), library.get('metal_iron'));
        hub.rotation.x = Math.PI / 2;
        sails.add(hub);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), library.get('gold'));
        cap.position.z = 0.4;
        sails.add(cap);
        windmillSails = sails;
      }
    }
  }

  // Bridge + overlook
  const bridge = place({ id: 'bridge', kind: 'bridge', x: BRIDGE.x, z: BRIDGE.z, rotY: BRIDGE.rotY }, { y: BRIDGE.y });
  for (const [name, socket] of Object.entries(bridge.sockets)) {
    if (name.startsWith('lantern')) lights.push({ x: socket.x, y: socket.y, z: socket.z, color: '#FFB45A', intensity: 9, distance: 9 });
  }
  const overlookY = groundY(OVERLOOK.x, OVERLOOK.z) - 0.05;
  const overlook = place({ id: 'overlook', kind: 'overlook', x: OVERLOOK.x, z: OVERLOOK.z, rotY: OVERLOOK.rotY }, { y: overlookY });
  for (const [name, socket] of Object.entries(overlook.sockets)) {
    if (name.startsWith('lantern')) lights.push({ x: socket.x, y: socket.y, z: socket.z, color: '#FFB45A', intensity: 10, distance: 10 });
  }

  // Props
  for (const p of PROPS) {
    const piece = place(p, { skipStatic: (useSprites && SPRITE_KINDS.has(p.kind)) || (useModels && p.kind === 'bell-frame') });
    for (const [name, socket] of Object.entries(piece.sockets)) {
      if (name === 'light') lights.push({ x: socket.x, y: socket.y, z: socket.z, color: '#FFC070', intensity: 12, distance: 11 });
      if (name === 'rune') lights.push({ x: socket.x, y: socket.y, z: socket.z, color: '#7FE3E0', intensity: 5, distance: 6 });
      if (name === 'smoke') smokeSources.push(socket.clone());
    }
    if (p.kind === 'chest') {
      const cp = piece as kit.ChestPiece;
      const cy = groundY(p.x, p.z);
      const cos = Math.cos(p.rotY);
      const sin = Math.sin(p.rotY);
      cp.lid.position.set(p.x + cp.lid.position.x * cos + cp.lid.position.z * sin, cy + cp.lid.position.y, p.z - cp.lid.position.x * sin + cp.lid.position.z * cos);
      cp.lid.rotation.y = p.rotY;
      chestLid = cp.lid;
      chestPos = new THREE.Vector3(p.x, cy, p.z);
    }
  }

  // Banners: pixel-art sprites in M1-R; the 3D cloth meshes are kept for the kit fallback.
  if (!useSprites) {
    for (const p of BANNERS) {
      const piece = place(p, { skipStatic: true }) as kit.BannerPiece;
      addStatic(piece.group);
      const cloth = piece.cloth;
      const mat = p.variant === 'teal' ? clothTealWind : p.variant === 'cream' ? clothCreamWind : clothWind;
      cloth.material = mat;
      const cos = Math.cos(p.rotY);
      const sin = Math.sin(p.rotY);
      const y = groundY(p.x, p.z);
      const wx = p.x + cloth.position.x * cos + cloth.position.z * sin;
      const wz = p.z - cloth.position.x * sin + cloth.position.z * cos;
      cloth.position.set(wx, y + cloth.position.y, wz);
      cloth.rotation.y = p.rotY;
      cloth.updateMatrixWorld(true);
      bannerCloths.push({ mesh: cloth, phase: seedFromId(p.id) * 0.01 });
    }
  }

  // Fences
  for (const f of FENCES) place(f, { skipStatic: useSprites });

  // Trees are pixel-art billboards (TreeField); keep their trunk colliders here.
  for (const t of TREES) {
    const r = (t.variant === 'pine' ? 0.5 : 0.62) * t.scale;
    colliders.push({ type: 'circle', x: t.x, z: t.z, r });
  }

  // Rocks
  for (const r of ROCKS) {
    place(r, { variant: r.variant, scale: r.scale });
  }

  // Merge static geometry per material
  const staticGroup = new THREE.Group();
  staticGroup.name = 'village-static';
  for (const [, bucket] of buckets) {
    const merged = bucket.geos.length === 1 ? bucket.geos[0] : mergeGeometries(bucket.geos, false);
    if (!merged) continue;
    if (bucket.geos.length > 1) for (const g of bucket.geos) g.dispose();
    merged.computeBoundingBox();
    merged.computeBoundingSphere();
    const mesh = new THREE.Mesh(merged, bucket.material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    staticGroup.add(mesh);
  }

  // Skill Sanctuary lights: altar crystal, rune stones, rune lanterns, hut window, spring
  lights.push({ x: SANCTUARY_ALTAR.x, y: SANCTUARY.y + 2.4, z: SANCTUARY_ALTAR.z, color: '#7FE3E0', intensity: 16, distance: 16 });
  for (const r of SANCTUARY_RUNES) lights.push({ x: r.x, y: SANCTUARY.y + 2.6, z: r.z, color: '#7FE3E0', intensity: 6, distance: 7 });
  for (const deg of [45, 135, 225, 315]) {
    const a = (deg * Math.PI) / 180;
    lights.push({ x: SANCTUARY.x + Math.cos(a) * 8.7, y: SANCTUARY.y + 2.6, z: SANCTUARY.z + Math.sin(a) * 8.7, color: '#7FE3E0', intensity: 8, distance: 9 });
  }
  lights.push({ x: SANCTUARY_HUT.x, y: SANCTUARY.y + 2.2, z: SANCTUARY_HUT.z + 2.2, color: '#FFC070', intensity: 8, distance: 9 });
  lights.push({ x: SANCTUARY_SPRING.x, y: SANCTUARY.y + 0.9, z: SANCTUARY_SPRING.z, color: '#4FB3BF', intensity: 5, distance: 6 });

  // Lights priority: nearest to either district centre first, so both districts keep their pools
  const priority = (l: PointLightDef) => {
    const dv = Math.hypot(l.x + 1, l.z - 0.5);
    const ds = Math.hypot(l.x - SANCTUARY.x, l.z - SANCTUARY.z);
    return Math.min(dv, ds);
  };
  lights.sort((a, b) => priority(a) - priority(b));

  const interactables = [...INTERACTABLES, ...SANCTUARY_INTERACTABLES].map((it) => ({ ...it, y: walkHeight(it.x, it.z) + 1.0 }));
  const npcs = [...NPCS, SANCTUARY_KEEPER].map((n) => ({ ...n, y: groundY(n.x, n.z) }));

  return {
    staticGroup,
    windmillSails: windmillSails!,
    windmillHub,
    windmillRotY,
    bannerCloths,
    chestLid: chestLid!,
    chestPos,
    colliders,
    lights,
    smokeSources,
    interactables,
    npcs,
    heroShots: HERO_SHOTS,
    playerStart: { x: PLAYER_START.x, y: walkHeight(PLAYER_START.x, PLAYER_START.z), z: PLAYER_START.z, facing: PLAYER_START.facing },
    bounds,
  };
}
