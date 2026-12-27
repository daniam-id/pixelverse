import * as THREE from 'three';
import type { MaterialId } from '../materials';
import { KitBuilder, addGableRoof, archRingGeometry } from './builder';
import { addBarrel, addBench, addCrate, addLantern, addSignBoard, addSack } from './parts';
import type { Collider, KitOptions, KitPiece } from './types';

const TILE = (id: MaterialId): number => {
  switch (id) {
    case 'cliff_rock':
    case 'grass':
    case 'dirt_path':
    case 'cobblestone':
    case 'foliage':
    case 'bark':
      return 2;
    default:
      return 1;
  }
};

function builder(opts: KitOptions): KitBuilder {
  return new KitBuilder(opts.materials, opts.tile ?? TILE);
}

function finish(name: string, b: KitBuilder, colliders: Collider[], sockets: Record<string, [number, number, number]>, extra?: Partial<KitPiece>): KitPiece {
  const group = b.build(name);
  const socketMap: Record<string, THREE.Vector3> = {};
  for (const [k, v] of Object.entries(sockets)) socketMap[k] = new THREE.Vector3(v[0], v[1], v[2]);
  group.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(group);
  for (const s of Object.values(socketMap)) bounds.expandByPoint(s);
  return { group, colliders, sockets: socketMap, bounds, ...extra };
}

export const BRIDGE_DECK = { halfLength: 3.3, halfWidth: 1.55, centerY: 0.95, endY: 0.08 };

export function bridgeDeckY(localZ: number): number {
  const t = Math.min(1, Math.abs(localZ) / BRIDGE_DECK.halfLength);
  return BRIDGE_DECK.centerY - (BRIDGE_DECK.centerY - BRIDGE_DECK.endY) * t * t;
}

/** Stone arch bridge, length along local Z, width along local X. */
export function createBridge(opts: KitOptions): KitPiece {
  const b = builder(opts);
  const halfL = BRIDGE_DECK.halfLength;
  const halfW = BRIDGE_DECK.halfWidth;
  const segs = 10;
  const segLen = (halfL * 2) / segs;
  for (let i = 0; i < segs; i++) {
    const z0 = -halfL + (i + 0.5) * segLen;
    const y0 = bridgeDeckY(z0);
    const yPrev = bridgeDeckY(z0 - segLen / 2);
    const yNext = bridgeDeckY(z0 + segLen / 2);
    const slope = Math.atan2(yNext - yPrev, segLen);
    // deck
    b.box('cobblestone', halfW * 2, 0.2, segLen + 0.06, 0, y0 - 0.1, z0, { rx: -slope });
    // parapets
    for (const side of [-1, 1]) {
      b.box('weathered_stone', 0.34, 0.82, segLen + 0.06, side * (halfW - 0.17), y0 + 0.41, z0, { rx: -slope });
      b.box('limestone', 0.44, 0.14, segLen + 0.08, side * (halfW - 0.17), y0 + 0.87, z0, { rx: -slope });
    }
  }
  // arch ring (in YZ plane, thickness along X)
  const arch = archRingGeometry(1.5, 1.98, halfW * 2 - 0.5, 12, 1);
  b.custom('weathered_stone', arch, 0, -0.9, 0, { ry: Math.PI / 2 });
  // spandrel fill
  for (const side of [-1, 1]) {
    for (const zs of [-1, 1]) {
      b.box('weathered_stone', 0.36, 1.1, 1.5, side * (halfW - 0.18), 0.25, zs * 2.0);
    }
  }
  // end posts
  for (const side of [-1, 1]) {
    for (const zs of [-1, 1]) {
      b.box('limestone', 0.56, 1.35, 0.56, side * (halfW - 0.17), 0.62, zs * (halfL - 0.1));
      b.box('weathered_stone', 0.68, 0.16, 0.68, side * (halfW - 0.17), 1.36, zs * (halfL - 0.1));
      b.sphere('gold', 0.14, side * (halfW - 0.17), 1.52, zs * (halfL - 0.1), { ws: 6, hs: 5 });
    }
  }
  // lanterns at the ends
  const l1 = addLantern(b, halfW - 0.17, 1.9, halfL - 0.1, 0, { arm: 0.4 });
  const l2 = addLantern(b, -(halfW - 0.17), 1.9, -halfL + 0.1, Math.PI, { arm: 0.4 });
  return finish(
    'bridge',
    b,
    [
      { type: 'box', x: halfW - 0.17, z: 0, w: 0.4, d: halfL * 2, rot: 0 },
      { type: 'box', x: -(halfW - 0.17), z: 0, w: 0.4, d: halfL * 2, rot: 0 },
    ],
    { lantern1: l1, lantern2: l2 },
  );
}

export function createBellFrame(opts: KitOptions): KitPiece {
  const b = builder(opts);
  b.box('weathered_stone', 3.2, 0.32, 1.9, 0, 0.16, 0);
  b.box('cobblestone', 3.6, 0.12, 2.3, 0, 0.06, 0);
  for (const side of [-1, 1]) {
    b.box('timber', 0.28, 3.5, 0.28, side * 1.15, 0.32 + 1.75, 0);
    b.box('weathered_stone', 0.5, 0.3, 0.5, side * 1.15, 0.47, 0);
    b.box('timber', 0.16, 0.9, 0.16, side * 1.15, 3.2, 0, { rz: side * 0.7 });
  }
  b.box('timber', 3.0, 0.26, 0.3, 0, 3.85, 0);
  b.box('timber', 2.5, 0.2, 0.24, 0, 3.3, 0);
  b.custom('wood_planks', new THREE.BoxGeometry(2.9, 0.12, 1.5).toNonIndexed(), 0, 4.0, 0);
  addGableRoof(b, 'roof_terracotta', 2.9, 1.5, 0.85, 0.28, 0, 4.05, 0, { thickness: 0.14 });
  // bell: lathe-turned gold body with flared lip, bright rim, dark inner cavity, crown loop and clapper
  const bellPts = [
    new THREE.Vector2(0.5, 0.0),
    new THREE.Vector2(0.47, 0.05),
    new THREE.Vector2(0.42, 0.12),
    new THREE.Vector2(0.37, 0.28),
    new THREE.Vector2(0.33, 0.46),
    new THREE.Vector2(0.27, 0.6),
    new THREE.Vector2(0.17, 0.7),
    new THREE.Vector2(0.09, 0.76),
    new THREE.Vector2(0.05, 0.8),
  ];
  const bellGeo = new THREE.LatheGeometry(bellPts, 16);
  const bellUv = bellGeo.getAttribute('uv');
  for (let i = 0; i < bellUv.count; i++) bellUv.setXY(i, bellUv.getX(i) * 2, bellUv.getY(i) * 2);
  b.custom('gold', bellGeo, 0, 2.28, 0);
  b.cyl('gold', 0.51, 0.52, 0.07, 0, 2.31, 0, { seg: 16, color: '#FFE9B0' });
  b.cone('metal_iron', 0.42, 0.5, 0, 2.56, 0, { seg: 12, color: '#3A3440' });
  b.custom('gold', new THREE.TorusGeometry(0.09, 0.032, 6, 12), 0, 3.12, 0);
  b.cyl('metal_iron', 0.03, 0.03, 0.68, 0, 3.5, 0, { seg: 6 });
  b.cyl('metal_iron', 0.028, 0.028, 0.3, 0, 2.16, 0, { seg: 6 });
  b.sphere('metal_iron', 0.11, 0, 2.0, 0, { ws: 8, hs: 6 });
  b.box('wood_planks', 2.3, 2.1, 0.14, 0, 2.3, -0.78, { color: '#6E5A48' });
  // rope
  b.cyl('parchment', 0.028, 0.028, 1.6, 0.42, 2.1, 0.3, { seg: 5, rz: 0.12, color: '#a8875a' });
  b.sphere('parchment', 0.075, 0.52, 1.32, 0.3, { ws: 6, hs: 4, color: '#a8875a' });
  // rune plaque
  b.box('rune_stone', 1.1, 0.34, 0.12, 0, 0.95, 0.98);
  return finish('bell-frame', b, [{ type: 'circle', x: 0, z: 0, r: 1.3 }], { bell: [0, 2.7, 0], plaque: [0, 0.95, 1.3] });
}

export function createLampPost(opts: KitOptions): KitPiece {
  const b = builder(opts);
  b.cyl('weathered_stone', 0.34, 0.42, 0.42, 0, 0.21, 0, { seg: 8 });
  b.cyl('metal_iron', 0.07, 0.1, 3.1, 0, 0.42 + 1.55, 0, { seg: 8 });
  b.cyl('metal_iron', 0.14, 0.14, 0.12, 0, 1.1, 0, { seg: 8 });
  b.box('metal_iron', 0.07, 0.07, 0.7, 0, 3.45, 0.3);
  b.box('metal_iron', 0.06, 0.4, 0.06, 0, 3.3, 0.58, { rx: 0.6 });
  const l = addLantern(b, 0, 3.42, 0.62, 0, { bracket: false, scale: 1.15 });
  return finish('lamp-post', b, [{ type: 'circle', x: 0, z: 0, r: 0.42 }], { light: l });
}

export function createWell(opts: KitOptions): KitPiece {
  const b = builder(opts);
  b.cyl('cobblestone', 1.5, 1.6, 0.14, 0, 0.07, 0, { seg: 12 });
  b.cyl('mossy_stone', 1.12, 1.18, 0.95, 0, 0.55, 0, { seg: 12, open: true });
  b.cyl('mossy_stone', 1.12, 1.12, 0.95, 0, 0.55, 0, { seg: 12, color: '#707070' });
  b.cyl('limestone', 1.22, 1.22, 0.16, 0, 1.06, 0, { seg: 12 });
  b.cyl('water', 0.98, 0.98, 0.06, 0, 0.78, 0, { seg: 12, tile: 1 });
  for (const side of [-1, 1]) {
    b.box('timber', 0.18, 2.2, 0.18, side * 0.95, 1.1 + 0.5, 0);
  }
  b.box('timber', 2.2, 0.16, 0.16, 0, 2.75, 0);
  b.cyl('timber', 0.09, 0.09, 1.7, 0, 2.45, 0, { rz: Math.PI / 2, seg: 8 });
  b.cyl('fabric_cream', 0.03, 0.03, 0.9, 0, 2.0, 0, { seg: 5 });
  b.cyl('wood_planks', 0.2, 0.16, 0.3, 0, 1.5, 0, { seg: 8 });
  addGableRoof(b, 'roof_terracotta', 2.4, 1.5, 0.7, 0.22, 0, 2.95, 0, { thickness: 0.12 });
  return finish('well', b, [{ type: 'circle', x: 0, z: 0, r: 1.5 }], { water: [0, 0.8, 0] });
}

export function createSignpost(opts: KitOptions): KitPiece {
  const b = builder(opts);
  b.box('weathered_stone', 0.7, 0.24, 0.7, 0, 0.12, 0);
  b.box('timber', 0.16, 2.7, 0.16, 0, 1.45, 0);
  const boards: [number, number, number][] = [
    [2.35, 0.35, 1.15],
    [1.95, -0.75, 1.0],
    [1.55, 1.9, 0.95],
  ];
  for (const [y, ry, w] of boards) {
    b.box('wood_planks', w, 0.62, 0.08, 0, y, 0, { ry });
    const [dx, dz] = [Math.cos(ry) * (w / 2 + 0.1), -Math.sin(ry) * (w / 2 + 0.1)];
    b.box('wood_planks', 0.24, 0.24, 0.08, dx, y, dz, { ry: ry + Math.PI / 4 });
  }
  b.box('metal_iron', 0.06, 0.06, 0.5, 0, 2.85, 0.2);
  const l = addLantern(b, 0, 2.82, 0.42, 0, { bracket: false, scale: 0.8 });
  return finish('signpost', b, [{ type: 'circle', x: 0, z: 0, r: 0.4 }], { light: l });
}

export interface ChestPiece extends KitPiece {
  lid: THREE.Group;
}

export function createChest(opts: KitOptions): ChestPiece {
  const b = builder(opts);
  b.box('wood_planks', 0.95, 0.5, 0.62, 0, 0.25, 0);
  for (const side of [-1, 1]) {
    b.box('metal_iron', 0.1, 0.54, 0.66, side * 0.34, 0.25, 0);
  }
  b.box('metal_iron', 0.98, 0.08, 0.66, 0, 0.05, 0);
  b.box('gold', 0.2, 0.24, 0.08, 0, 0.36, 0.33);
  b.box('metal_iron', 0.08, 0.1, 0.04, 0, 0.36, 0.37);
  const piece = finish('chest', b, [{ type: 'circle', x: 0, z: 0, r: 0.6 }], { lid: [0, 0.5, 0] });
  const lb = builder(opts);
  lb.box('wood_planks', 0.95, 0.22, 0.62, 0, 0.11, 0);
  lb.box('metal_iron', 0.1, 0.24, 0.66, -0.34, 0.11, 0);
  lb.box('metal_iron', 0.1, 0.24, 0.66, 0.34, 0.11, 0);
  lb.box('gold', 0.2, 0.12, 0.08, 0, 0.08, 0.33);
  const lid = lb.build('chest-lid');
  lid.position.set(0, 0.5, -0.31);
  return { ...piece, lid };
}

export function createFence(opts: KitOptions): KitPiece {
  const b = builder(opts);
  const len = 2.0;
  for (const side of [-1, 1]) {
    b.box('timber', 0.16, 1.0, 0.16, side * (len / 2 - 0.08), 0.5, 0);
    b.box('timber', 0.2, 0.08, 0.2, side * (len / 2 - 0.08), 1.02, 0);
  }
  b.box('wood_planks', len, 0.12, 0.08, 0, 0.78, 0);
  b.box('wood_planks', len, 0.12, 0.08, 0, 0.42, 0);
  return finish('fence', b, [{ type: 'box', x: 0, z: 0, w: len, d: 0.28, rot: 0 }], {});
}

export interface BannerPiece extends KitPiece {
  cloth: THREE.Mesh;
}

export function createBanner(opts: KitOptions): BannerPiece {
  const variant = opts.variant ?? 'red';
  const clothMat: MaterialId = variant === 'teal' ? 'fabric_teal' : variant === 'cream' ? 'fabric_cream' : 'fabric_red';
  const b = builder(opts);
  b.box('weathered_stone', 0.6, 0.24, 0.6, 0, 0.12, 0);
  b.cyl('timber', 0.07, 0.1, 4.0, 0, 2.24, 0, { seg: 8 });
  b.box('timber', 1.3, 0.12, 0.12, 0.55, 4.05, 0);
  b.sphere('gold', 0.13, 0, 4.32, 0, { ws: 6, hs: 5 });
  const piece = finish('banner', b, [{ type: 'circle', x: 0, z: 0, r: 0.35 }], { cloth: [0.55, 3.2, 0] });
  // cloth as a separate mesh with segments for wind
  const geo = new THREE.PlaneGeometry(0.95, 1.75, 4, 8);
  const white = new Float32Array(geo.getAttribute('position').count * 3).fill(1);
  geo.setAttribute('color', new THREE.BufferAttribute(white, 3));
  const cloth = new THREE.Mesh(geo, opts.materials(clothMat));
  cloth.name = 'banner-cloth';
  cloth.position.set(0.55, 3.15, 0.02);
  cloth.castShadow = true;
  // gold trim strip
  const trimGeo = new THREE.PlaneGeometry(0.95, 0.16, 4, 1);
  trimGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(trimGeo.getAttribute('position').count * 3).fill(1), 3));
  const trim = new THREE.Mesh(trimGeo, opts.materials('gold'));
  trim.position.set(0, -0.86, 0.01);
  cloth.add(trim);
  return { ...piece, cloth };
}

export function createFlowerbed(opts: KitOptions): KitPiece {
  const b = builder(opts);
  const rnd = (i: number) => Math.abs(Math.sin((opts.seed + i) * 12.9898) * 43758.5453) % 1;
  b.box('weathered_stone', 2.4, 0.26, 1.1, 0, 0.13, 0);
  b.box('dirt_path', 2.1, 0.12, 0.82, 0, 0.26, 0, { tile: 2 });
  const colors = ['#FFC857', '#FF8A3D', '#F6E7C8', '#B5533C', '#9B6BFF', '#7FE3E0'];
  for (let i = 0; i < 9; i++) {
    const x = -0.9 + (i % 5) * 0.45 + (rnd(i) - 0.5) * 0.12;
    const z = -0.24 + Math.floor(i / 5) * 0.42 + (rnd(i + 9) - 0.5) * 0.1;
    b.sphere('foliage', 0.17, x, 0.38, z, { ws: 6, hs: 4, tile: 1 });
    b.sphere('gold', 0.085, x + 0.03, 0.53, z + 0.02, { ws: 5, hs: 4, color: colors[Math.floor(rnd(i + 3) * colors.length)] });
  }
  return finish('flowerbed', b, [{ type: 'box', x: 0, z: 0, w: 2.4, d: 1.1, rot: 0 }], {});
}

export function createRunestone(opts: KitOptions): KitPiece {
  const b = builder(opts);
  b.box('mossy_stone', 1.3, 0.3, 0.9, 0, 0.15, 0);
  b.box('mossy_stone', 0.95, 2.1, 0.55, 0, 1.35, 0, { rz: 0.04 });
  b.box('mossy_stone', 0.7, 0.35, 0.45, 0.02, 2.55, 0, { rz: 0.1 });
  b.box('rune_stone', 0.5, 1.1, 0.08, 0, 1.45, 0.3);
  b.sphere('foliage', 0.3, -0.45, 0.35, 0.25, { ws: 6, hs: 4, tile: 1 });
  b.sphere('foliage', 0.24, 0.5, 0.3, -0.2, { ws: 6, hs: 4, tile: 1 });
  return finish('runestone', b, [{ type: 'circle', x: 0, z: 0, r: 0.75 }], { rune: [0, 1.45, 0.5] });
}

export function createOverlook(opts: KitOptions): KitPiece {
  const b = builder(opts);
  const w = 5.8;
  const d = 3.6;
  // deck
  b.box('wood_planks', w, 0.18, d, 0, 0.3, 0);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.box('timber', 0.24, 1.5, 0.24, sx * (w / 2 - 0.2), 0.55, sz * (d / 2 - 0.2));
      b.box('weathered_stone', 0.5, 0.4, 0.5, sx * (w / 2 - 0.2), 0.2, sz * (d / 2 - 0.2));
    }
  }
  // railings on south (z=+d/2), east, west
  const railY = 1.32;
  b.box('timber', w, 0.14, 0.16, 0, railY, d / 2 - 0.1);
  b.box('wood_planks', w, 0.1, 0.1, 0, railY - 0.42, d / 2 - 0.1);
  for (let i = 0; i <= 6; i++) {
    b.box('timber', 0.12, 0.95, 0.12, -w / 2 + 0.2 + (i / 6) * (w - 0.4), 0.86, d / 2 - 0.1);
  }
  for (const side of [-1, 1]) {
    b.box('timber', 0.16, 0.14, d, side * (w / 2 - 0.1), railY, 0);
    b.box('wood_planks', 0.1, 0.1, d, side * (w / 2 - 0.1), railY - 0.42, 0);
    for (let i = 0; i <= 3; i++) {
      b.box('timber', 0.12, 0.95, 0.12, side * (w / 2 - 0.1), 0.86, -d / 2 + 0.2 + (i / 3) * (d - 0.4));
    }
  }
  // lantern posts
  const l1 = addLantern(b, -w / 2 + 0.2, 2.2, d / 2 - 0.2, 0, { arm: 0.45, scale: 1.1 });
  const l2 = addLantern(b, w / 2 - 0.2, 2.2, d / 2 - 0.2, Math.PI, { arm: 0.45, scale: 1.1 });
  // bench facing south
  addBench(b, -1.5, 0.4, -0.5, Math.PI, 1.9);
  // telescope
  b.cyl('metal_iron', 0.06, 0.08, 1.15, 1.4, 0.98, 0.6, { seg: 6 });
  b.cyl('metal_iron', 0.05, 0.05, 0.9, 1.4, 0.72, 0.6, { rx: 0.5, seg: 6 });
  b.cyl('metal_iron', 0.05, 0.05, 0.9, 1.4, 0.72, 0.6, { rx: -0.5, seg: 6 });
  b.cyl('gold', 0.13, 0.09, 1.1, 1.4, 1.72, 0.95, { rx: Math.PI / 2 - 0.35, seg: 10 });
  b.cyl('metal_iron', 0.15, 0.15, 0.12, 1.4, 1.9, 1.45, { rx: Math.PI / 2 - 0.35, seg: 10 });
  // banner pole
  b.cyl('timber', 0.06, 0.08, 3.0, -w / 2 + 0.2, 1.9, -d / 2 + 0.2, { seg: 8 });
  b.box('fabric_teal', 0.7, 1.1, 0.04, -w / 2 + 0.62, 2.85, -d / 2 + 0.2);
  b.box('gold', 0.7, 0.12, 0.05, -w / 2 + 0.62, 2.36, -d / 2 + 0.2);
  return finish(
    'overlook',
    b,
    [
      { type: 'box', x: 0, z: d / 2 - 0.1, w: w, d: 0.3, rot: 0 },
      { type: 'box', x: w / 2 - 0.1, z: 0, w: 0.3, d, rot: 0 },
      { type: 'box', x: -(w / 2 - 0.1), z: 0, w: 0.3, d, rot: 0 },
    ],
    { lantern1: l1, lantern2: l2, telescope: [1.4, 1.9, 1.45], bench: [-1.5, 0.9, -0.5] },
  );
}

export function createCart(opts: KitOptions): KitPiece {
  const b = builder(opts);
  b.box('wood_planks', 1.9, 0.14, 1.05, 0, 0.72, 0);
  for (const side of [-1, 1]) {
    b.box('wood_planks', 1.9, 0.42, 0.1, 0, 0.98, side * 0.5);
    b.box('wood_planks', 0.1, 0.42, 1.05, side * 0.92, 0.98, 0);
    b.cyl('wood_planks', 0.52, 0.52, 0.14, side * 1.05, 0.52, 0.1, { rz: Math.PI / 2, seg: 12 });
    b.cyl('metal_iron', 0.16, 0.16, 0.18, side * 1.05, 0.52, 0.1, { rz: Math.PI / 2, seg: 8 });
    b.box('timber', 0.1, 0.1, 1.3, side * 0.7, 0.72, 1.1, { rx: -0.25 });
  }
  b.box('timber', 0.1, 0.1, 1.2, 0, 0.72, 1.05, { rx: -0.25 });
  addCrate(b, -0.35, 0.8, 0, 0.7, 0.1);
  addSack(b, 0.45, 0.8, 0.05, 0.75);
  return finish('cart', b, [{ type: 'box', x: 0, z: 0.2, w: 2.4, d: 1.5, rot: 0 }], {});
}

export function createSignBoardProp(opts: KitOptions): KitPiece {
  const b = builder(opts);
  b.box('weathered_stone', 0.8, 0.24, 0.6, 0, 0.12, 0);
  for (const side of [-1, 1]) {
    b.box('timber', 0.16, 1.9, 0.16, side * 0.55, 1.05, 0);
  }
  addSignBoard(b, 0, 1.55, 0.06, 0, 1.3, 0.8);
  b.box('roof_terracotta', 1.6, 0.1, 0.5, 0, 2.12, 0, { rx: 0.15 });
  return finish('sign-board', b, [{ type: 'box', x: 0, z: 0, w: 1.5, d: 0.5, rot: 0 }], { sign: [0, 1.55, 0.4] });
}

export function createBarrelsCrates(opts: KitOptions): KitPiece {
  const b = builder(opts);
  addBarrel(b, 0, 0.05, 0);
  addBarrel(b, 0.8, 0.05, 0.2, 0.9);
  addCrate(b, -0.7, 0.05, 0.3, 0.85, 0.2);
  addCrate(b, -0.6, 0.72, 0.3, 0.65, -0.15);
  return finish('barrels-crates', b, [{ type: 'circle', x: 0, z: 0.1, r: 1.3 }], {});
}

export function createBenchProp(opts: KitOptions): KitPiece {
  const b = builder(opts);
  addBench(b, 0, 0.02, 0, 0, 1.8);
  return finish('bench', b, [{ type: 'box', x: 0, z: 0, w: 1.8, d: 0.55, rot: 0 }], {});
}
