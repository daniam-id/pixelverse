import * as THREE from 'three';
import type { MaterialId } from '../materials';
import { KitBuilder, addGableRoof, prismGeometry } from './builder';
import {
  addBarrel,
  addBench,
  addChimney,
  addCrate,
  addDoor,
  addHayBale,
  addLantern,
  addSack,
  addSignBoard,
  addTimberFrame,
  addWindow,
  addWoodpile,
  rotXZ,
} from './parts';
import type { Collider, KitOptions, KitPiece } from './types';

function finish(name: string, b: KitBuilder, colliders: Collider[], sockets: Record<string, [number, number, number]>, extra?: Partial<KitPiece>): KitPiece {
  const group = b.build(name);
  const socketMap: Record<string, THREE.Vector3> = {};
  for (const [k, v] of Object.entries(sockets)) socketMap[k] = new THREE.Vector3(v[0], v[1], v[2]);
  group.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(group);
  for (const s of Object.values(socketMap)) bounds.expandByPoint(s);
  return { group, colliders, sockets: socketMap, bounds, ...extra };
}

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

export function createEldersHouse(opts: KitOptions): KitPiece {
  const b = builder(opts);
  const w = 7.4;
  const d = 5.8;
  const hz = d / 2;
  // plinth + ground floor stone + upper plaster
  b.box('weathered_stone', w + 0.5, 0.55, d + 0.5, 0, 0.275, 0);
  b.box('limestone', w, 2.45, d, 0, 0.55 + 1.225, 0);
  b.box('plaster', w, 2.3, d, 0, 3.0 + 1.15, 0);
  // floor band
  b.box('timber', w + 0.16, 0.2, d + 0.16, 0, 3.0, 0);
  // gable + roof (ridge along Z, gable faces front)
  b.custom('plaster', prismGeometry(w, 2.6, d, TILE('plaster')), 0, 5.3, 0);
  addGableRoof(b, 'roof_terracotta', w, d, 2.6, 0.6, 0, 5.3, 0, { ridgeMat: 'roof_terracotta' });
  // timber framing on upper floor
  addTimberFrame(b, 0, 4.15, hz + 0.02, 0, w, 2.3, { posts: 2, braces: true });
  addTimberFrame(b, -w / 2 - 0.02, 4.15, 0, -Math.PI / 2, d, 2.3, { posts: 1, braces: true });
  addTimberFrame(b, w / 2 + 0.02, 4.15, 0, Math.PI / 2, d, 2.3, { posts: 1, braces: true });
  // door + rune lintel + canopy
  addDoor(b, 1.4, 0.55, hz + 0.02, 0, 1.15, 2.1, { canopy: true, lintelRune: true, steps: 2 });
  // windows
  addWindow(b, -1.9, 1.85, hz + 0.02, 0, 1.0, 1.15, { shutters: 'fabric_teal', flowerBox: true });
  addWindow(b, -1.9, 4.15, hz + 0.02, 0, 0.95, 1.1, { shutters: 'fabric_teal' });
  addWindow(b, 1.4, 4.15, hz + 0.02, 0, 0.95, 1.1, { shutters: 'fabric_teal', flowerBox: true });
  addWindow(b, -w / 2 - 0.02, 1.85, 0.7, -Math.PI / 2, 0.95, 1.1, { shutters: 'fabric_teal' });
  addWindow(b, -w / 2 - 0.02, 4.15, -1.1, -Math.PI / 2, 0.9, 1.05, { shutters: 'fabric_teal' });
  addWindow(b, w / 2 + 0.02, 1.85, 0.2, Math.PI / 2, 0.95, 1.1, { shutters: 'fabric_teal', flowerBox: true });
  addWindow(b, w / 2 + 0.02, 4.15, -1.1, Math.PI / 2, 0.9, 1.05, { shutters: 'fabric_teal' });
  // round tower at the left front corner
  const tx = -4.15;
  const tz = 2.25;
  b.cyl('weathered_stone', 1.5, 1.6, 0.6, tx, 0.3, tz, { seg: 12 });
  b.cyl('limestone', 1.3, 1.42, 6.6, tx, 0.6 + 3.3, tz, { seg: 12 });
  b.cyl('rune_stone', 1.36, 1.38, 0.3, tx, 3.25, tz, { seg: 12 });
  b.cyl('weathered_stone', 1.44, 1.44, 0.22, tx, 7.2, tz, { seg: 12 });
  b.cone('roof_teal', 1.85, 2.5, tx, 7.2 + 1.25, tz, { seg: 12 });
  b.sphere('gold', 0.16, tx, 9.8, tz, { ws: 6, hs: 5 });
  b.box('window_glow', 0.5, 0.7, 0.12, tx, 5.2, tz + 1.24, { tile: 1 });
  b.box('timber', 0.66, 0.86, 0.08, tx, 5.2, tz + 1.2);
  b.box('timber', 0.06, 0.7, 0.06, tx, 5.2, tz + 1.3);
  b.box('timber', 0.5, 0.06, 0.06, tx, 5.2, tz + 1.3);
  // chimney
  const smoke = addChimney(b, 2.3, 6.1, -1.2, 2.1, 0.85);
  // lanterns
  const l1 = addLantern(b, -0.15, 2.65, hz + 0.02, 0);
  const l2 = addLantern(b, 2.95, 2.65, hz + 0.02, 0);
  // plaque + props
  addSignBoard(b, -2.95, 2.25, hz + 0.06, 0, 0.95, 0.6);
  addBarrel(b, 3.2, 0.05, 3.5);
  addCrate(b, -3.0, 0.05, 3.45, 0.8, 0.25);
  addWoodpile(b, 4.5, 0.05, 0.6, Math.PI / 2, 3);
  // ivy patches
  for (let i = 0; i < 5; i++) {
    b.sphere('foliage', 0.32, -w / 2 + 0.1, 1.2 + i * 0.55, hz - 0.6 + (i % 2) * 0.5, { ws: 6, hs: 4, tile: 1, color: '#9aa89a' });
  }
  return finish(
    'elders-house',
    b,
    [
      { type: 'box', x: 0, z: 0, w: w + 0.6, d: d + 0.6, rot: 0 },
      { type: 'circle', x: tx, z: tz, r: 1.65 },
    ],
    {
      door: [1.4, 0.55, hz + 0.9],
      plaque: [-2.95, 2.25, hz + 0.5],
      lantern1: l1,
      lantern2: l2,
      smoke,
      rune: [tx, 3.25, tz + 1.5],
    },
  );
}

export function createInn(opts: KitOptions): KitPiece {
  const b = builder(opts);
  const w = 10.2;
  const d = 6.8;
  const hz = d / 2;
  b.box('weathered_stone', w + 0.5, 0.5, d + 0.5, 0, 0.25, 0);
  b.box('limestone', w, 2.35, d, 0, 0.5 + 1.175, 0);
  b.box('plaster', w, 3.6, d, 0, 2.85 + 1.8, 0);
  b.box('timber', w + 0.18, 0.22, d + 0.18, 0, 2.85, 0);
  b.box('timber', w + 0.14, 0.18, d + 0.14, 0, 4.65, 0);
  // roof ridge along X
  b.custom('plaster', prismGeometry(d, 2.8, w, TILE('plaster')), 0, 6.45, 0, { ry: Math.PI / 2 });
  addGableRoof(b, 'roof_teal', d, w, 2.8, 0.65, 0, 6.45, 0, { ry: Math.PI / 2, ridgeMat: 'roof_teal' });
  // timber framing
  addTimberFrame(b, 0, 3.75, hz + 0.02, 0, w, 1.8, { posts: 4 });
  addTimberFrame(b, 0, 5.55, hz + 0.02, 0, w, 1.8, { posts: 4, braces: true });
  addTimberFrame(b, -w / 2 - 0.02, 4.65, 0, -Math.PI / 2, d, 3.6, { posts: 2, midBeam: true });
  addTimberFrame(b, w / 2 + 0.02, 4.65, 0, Math.PI / 2, d, 3.6, { posts: 2, midBeam: true });
  // dormers on the front roof slope
  for (const dx of [-2.7, 2.7]) {
    b.box('plaster', 1.3, 1.15, 1.3, dx, 7.55, 2.05);
    b.custom('plaster', prismGeometry(1.3, 0.75, 1.3, 1), dx, 8.12, 2.05);
    addGableRoof(b, 'roof_teal', 1.3, 1.3, 0.75, 0.18, dx, 8.12, 2.05, { thickness: 0.12 });
    addWindow(b, dx, 7.6, 2.72, 0, 0.62, 0.72, { sill: false });
  }
  // balcony
  b.box('wood_planks', 6.6, 0.16, 1.15, 0, 4.55, hz + 0.55);
  for (let i = 0; i < 7; i++) {
    const px = -3.1 + i * (6.2 / 6);
    b.box('timber', 0.1, 0.9, 0.1, px, 5.05, hz + 1.08);
  }
  b.box('timber', 6.5, 0.12, 0.14, 0, 5.5, hz + 1.08);
  for (const bx of [-2.6, 0, 2.6]) {
    b.box('timber', 0.16, 0.16, 1.1, bx, 4.2, hz + 0.55, { rx: 0.55 });
  }
  // flower boxes on balcony rail
  for (const fx of [-2.2, 0, 2.2]) {
    b.box('wood_planks', 1.3, 0.24, 0.28, fx, 5.62, hz + 1.16);
    for (let i = 0; i < 4; i++) {
      b.sphere('foliage', 0.16, fx - 0.45 + i * 0.3, 5.78, hz + 1.18, { ws: 6, hs: 4, tile: 1 });
      b.sphere('gold', 0.07, fx - 0.42 + i * 0.3, 5.88, hz + 1.22, { ws: 5, hs: 4, color: i % 2 ? '#FF8A3D' : '#FFC857' });
    }
  }
  // door + awning
  addDoor(b, 0, 0.5, hz + 0.02, 0, 1.9, 2.4, { double: true, canopy: false, steps: 2 });
  b.box('fabric_red', 3.4, 0.1, 1.35, 0, 3.35, hz + 0.62, { rx: 0.24 });
  b.box('fabric_cream', 3.4, 0.11, 0.22, 0, 3.2, hz + 1.24, { rx: 0.24 });
  for (const side of [-1, 1]) {
    b.box('timber', 0.1, 0.9, 0.1, side * 1.65, 2.95, hz + 1.05);
  }
  // windows
  addWindow(b, -3.5, 1.75, hz + 0.02, 0, 1.1, 1.2, { shutters: 'fabric_red', flowerBox: true });
  addWindow(b, 3.5, 1.75, hz + 0.02, 0, 1.1, 1.2, { shutters: 'fabric_red', flowerBox: true });
  for (const wx of [-3.6, -1.3, 1.3, 3.6]) {
    addWindow(b, wx, 3.75, hz + 0.02, 0, 0.95, 1.15, { shutters: 'fabric_red' });
  }
  for (const wx of [-2.5, 2.5]) {
    addWindow(b, wx, 5.6, hz + 0.02, 0, 0.9, 1.05, { shutters: 'fabric_red' });
  }
  for (const side of [-1, 1]) {
    const rx = side * (w / 2 + 0.02);
    const ry = side * (Math.PI / 2);
    addWindow(b, rx, 1.75, 0.8, ry, 1.0, 1.15, { shutters: 'fabric_red' });
    addWindow(b, rx, 1.75, -1.4, ry, 1.0, 1.15, { shutters: 'fabric_red' });
    addWindow(b, rx, 3.75, 0.8, ry, 0.9, 1.1, { shutters: 'fabric_red' });
    addWindow(b, rx, 3.75, -1.4, ry, 0.9, 1.1, { shutters: 'fabric_red' });
    addWindow(b, rx, 5.6, -0.3, ry, 0.85, 1.0, { shutters: 'fabric_red' });
  }
  // hanging sign
  b.box('metal_iron', 0.08, 0.08, 1.0, 3.4, 3.55, hz + 0.5);
  b.box('metal_iron', 0.06, 0.5, 0.06, 3.4, 3.3, hz + 0.96);
  addSignBoard(b, 3.4, 2.72, hz + 0.96, Math.PI / 2, 1.15, 0.72);
  // chimneys
  const s1 = addChimney(b, -3.1, 8.4, -1.1, 2.3, 0.9);
  const s2 = addChimney(b, 3.3, 8.4, -1.5, 2.0, 0.8);
  // lanterns
  const l1 = addLantern(b, -1.45, 2.85, hz + 0.02, 0);
  const l2 = addLantern(b, 1.45, 2.85, hz + 0.02, 0);
  const l3 = addLantern(b, -w / 2 - 0.02, 2.85, 1.8, -Math.PI / 2);
  // props
  addBarrel(b, 4.3, 0.05, 4.1);
  addBarrel(b, 4.95, 0.05, 3.7, 0.9);
  addCrate(b, -4.6, 0.05, 4.0, 0.85, 0.2);
  addBench(b, -3.4, 0.05, 4.5, 0);
  return finish(
    'inn',
    b,
    [{ type: 'box', x: 0, z: 0, w: w + 0.3, d: d + 0.3, rot: 0 }],
    {
      door: [0, 0.5, hz + 1.2],
      sign: [3.4, 2.72, hz + 1.3],
      lantern1: l1,
      lantern2: l2,
      lantern3: l3,
      smoke1: s1,
      smoke2: s2,
    },
  );
}

export function createCottage(opts: KitOptions): KitPiece {
  const b = builder(opts);
  const w = 5.2;
  const d = 4.4;
  const hz = d / 2;
  b.box('weathered_stone', w + 0.4, 0.45, d + 0.4, 0, 0.225, 0);
  b.box('plaster', w, 2.45, d, 0, 0.45 + 1.225, 0);
  b.custom('plaster', prismGeometry(w, 2.3, d, 1), 0, 2.9, 0);
  addGableRoof(b, 'roof_thatch', w, d, 2.3, 0.7, 0, 2.9, 0, { thickness: 0.32, ridgeMat: 'roof_thatch', trimMat: 'timber' });
  addTimberFrame(b, 0, 1.675, hz + 0.02, 0, w, 2.45, { posts: 1, braces: true });
  addTimberFrame(b, -w / 2 - 0.02, 1.675, 0, -Math.PI / 2, d, 2.45, { posts: 1 });
  addTimberFrame(b, w / 2 + 0.02, 1.675, 0, Math.PI / 2, d, 2.45, { posts: 1 });
  addDoor(b, -1.0, 0.45, hz + 0.02, 0, 1.0, 1.95, { canopy: true, steps: 1 });
  addWindow(b, 1.15, 1.75, hz + 0.02, 0, 0.95, 1.05, { shutters: 'fabric_teal', flowerBox: true });
  addWindow(b, -w / 2 - 0.02, 1.75, 0.2, -Math.PI / 2, 0.9, 1.0, { shutters: 'fabric_teal' });
  addWindow(b, w / 2 + 0.02, 1.75, -0.4, Math.PI / 2, 0.9, 1.0, { shutters: 'fabric_teal', flowerBox: true });
  const smoke = addChimney(b, 1.35, 4.35, -0.8, 1.8, 0.75);
  const l1 = addLantern(b, 0.1, 2.35, hz + 0.02, 0);
  addWoodpile(b, -2.95, 0.05, 1.5, Math.PI / 2, 3);
  addBarrel(b, 2.25, 0.05, 2.65);
  // garden flowerbed
  b.box('weathered_stone', 2.4, 0.22, 0.9, 1.1, 0.11, hz + 1.1);
  for (let i = 0; i < 6; i++) {
    b.sphere('foliage', 0.2, 0.15 + i * 0.38, 0.3, hz + 1.1, { ws: 6, hs: 4, tile: 1 });
    b.sphere('gold', 0.09, 0.15 + i * 0.38, 0.46, hz + 1.14, { ws: 5, hs: 4, color: ['#FFC857', '#FF8A3D', '#F6E7C8', '#B5533C'][i % 4] });
  }
  return finish(
    'cottage',
    b,
    [{ type: 'box', x: 0, z: 0, w: w + 0.5, d: d + 0.5, rot: 0 }],
    { door: [-1.0, 0.45, hz + 0.9], lantern1: l1, smoke },
  );
}

export function createWorkshop(opts: KitOptions): KitPiece {
  const b = builder(opts);
  const w = 6.8;
  const d = 5.2;
  const hz = d / 2;
  // plinth + stone walls (back, left, right, low front)
  b.box('weathered_stone', w + 0.4, 0.4, d + 0.4, 0, 0.2, 0);
  b.box('limestone', w, 2.7, 0.42, 0, 0.4 + 1.35, -hz + 0.21);
  b.box('limestone', 0.42, 2.7, d, -w / 2 + 0.21, 0.4 + 1.35, 0);
  b.box('limestone', 0.42, 2.7, d, w / 2 - 0.21, 0.4 + 1.35, 0);
  b.box('limestone', w, 0.95, 0.42, 0, 0.4 + 0.475, hz - 0.21);
  // timber posts + beams at front
  for (const px of [-w / 2 + 0.25, 0, w / 2 - 0.25]) {
    b.box('timber', 0.26, 2.9, 0.26, px, 0.4 + 1.45, hz - 0.2);
  }
  b.box('timber', w + 0.2, 0.26, 0.3, 0, 3.3, hz - 0.2);
  b.box('timber', 0.24, 2.9, 0.24, -w / 2 + 0.25, 0.4 + 1.45, -hz + 0.25);
  b.box('timber', 0.24, 2.9, 0.24, w / 2 - 0.25, 0.4 + 1.45, -hz + 0.25);
  // roof ridge along X
  b.custom('plaster', prismGeometry(d, 2.0, w, 1), 0, 3.3, 0, { ry: Math.PI / 2 });
  addGableRoof(b, 'roof_terracotta', d, w, 2.0, 0.75, 0, 3.3, 0, { ry: Math.PI / 2 });
  // forge + chimney at back
  b.box('weathered_stone', 2.2, 2.5, 1.3, 0, 0.4 + 1.25, -hz + 0.9);
  b.box('metal_iron', 1.2, 0.9, 0.2, 0, 1.0, -hz + 1.6);
  b.box('window_glow', 0.95, 0.65, 0.12, 0, 1.0, -hz + 1.68, { tile: 1, color: '#FF9A50' });
  b.cyl('weathered_stone', 0.55, 0.8, 1.6, 0, 3.4, -hz + 0.9, { seg: 8 });
  const smoke = addChimney(b, 0, 4.2, -hz + 0.9, 2.2, 0.8);
  // anvil on stump
  b.cyl('bark', 0.42, 0.48, 0.55, 1.7, 0.4 + 0.275, 0.6, { seg: 8 });
  b.box('metal_iron', 0.85, 0.22, 0.34, 1.7, 1.05, 0.6);
  b.box('metal_iron', 0.3, 0.26, 0.26, 1.7, 0.86, 0.6);
  b.cone('metal_iron', 0.16, 0.45, 2.2, 1.05, 0.6, { rz: -Math.PI / 2, seg: 6 });
  // workbench + tools
  b.box('wood_planks', 2.0, 0.14, 0.8, -2.0, 1.25, 0.5);
  for (const [lx, lz] of [
    [-2.85, 0.2],
    [-1.15, 0.2],
    [-2.85, 0.8],
    [-1.15, 0.8],
  ]) {
    b.box('timber', 0.14, 0.85, 0.14, lx, 0.82, lz);
  }
  b.box('metal_iron', 0.5, 0.08, 0.12, -2.3, 1.36, 0.5);
  b.box('timber', 0.08, 0.5, 0.08, -1.6, 1.42, 0.45, { rz: 0.3 });
  b.box('metal_iron', 0.3, 0.18, 0.08, -1.45, 1.66, 0.45, { rz: 0.3 });
  // water trough
  b.box('wood_planks', 1.5, 0.55, 0.75, 2.35, 0.4 + 0.275, 1.75);
  b.box('water', 1.3, 0.06, 0.55, 2.35, 0.4 + 0.53, 1.75, { tile: 1 });
  // sign + lantern + props
  addSignBoard(b, -2.3, 2.85, hz - 0.02, 0, 1.0, 0.6);
  const l1 = addLantern(b, 2.9, 2.75, hz - 0.1, 0);
  addCrate(b, -3.2, 0.05, 2.9, 0.85, 0.15);
  addBarrel(b, 3.4, 0.05, 2.6, 0.9);
  return finish(
    'workshop',
    b,
    [{ type: 'box', x: 0, z: 0, w: w + 0.5, d: d + 0.5, rot: 0 }],
    { door: [0, 0.4, hz + 0.6], sign: [-2.3, 2.85, hz + 0.4], lantern1: l1, smoke, forge: [0, 1.0, -hz + 2.0] },
  );
}

export function createStorehouse(opts: KitOptions): KitPiece {
  const b = builder(opts);
  const w = 7.6;
  const d = 5.8;
  const hz = d / 2;
  b.box('weathered_stone', w + 0.5, 0.55, d + 0.5, 0, 0.275, 0);
  b.box('wood_planks', w, 3.1, d, 0, 0.55 + 1.55, 0);
  // corner + frame timbers
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.box('timber', 0.3, 3.2, 0.3, sx * (w / 2 - 0.1), 0.55 + 1.6, sz * (d / 2 - 0.1));
    }
  }
  b.box('timber', w + 0.16, 0.24, d + 0.16, 0, 3.65, 0);
  b.custom('wood_planks', prismGeometry(w, 2.7, d, 1), 0, 3.65, 0);
  addGableRoof(b, 'roof_terracotta', w, d, 2.7, 0.6, 0, 3.65, 0, { ridgeMat: 'roof_terracotta' });
  // big double doors
  addDoor(b, 0, 0.55, hz + 0.02, 0, 2.8, 2.85, { double: true, steps: 1 });
  // hay loft door + pulley beam
  b.box('timber', 1.4, 1.4, 0.14, 0, 4.75, hz + 0.04);
  b.box('wood_planks', 1.15, 1.15, 0.1, 0, 4.75, hz + 0.1);
  b.box('timber', 0.2, 0.2, 1.6, 0, 5.75, hz + 0.7);
  b.box('metal_iron', 0.05, 1.1, 0.05, 0, 5.15, hz + 1.35);
  b.box('metal_iron', 0.22, 0.22, 0.08, 0, 4.6, hz + 1.35);
  // windows
  addWindow(b, -2.8, 2.3, hz + 0.02, 0, 0.7, 0.8, { shutters: 'wood_planks' });
  addWindow(b, 2.8, 2.3, hz + 0.02, 0, 0.7, 0.8, { shutters: 'wood_planks' });
  addWindow(b, -w / 2 - 0.02, 2.3, 0.4, -Math.PI / 2, 0.7, 0.8, { shutters: 'wood_planks' });
  addWindow(b, w / 2 + 0.02, 2.3, -0.6, Math.PI / 2, 0.7, 0.8, { shutters: 'wood_planks' });
  const l1 = addLantern(b, -2.0, 2.85, hz + 0.02, 0);
  // props
  addHayBale(b, 3.3, 0.05, 3.7, 0.2);
  addHayBale(b, 4.2, 0.05, 3.3, -0.15);
  addHayBale(b, 3.7, 0.67, 3.5, 0.05);
  addCrate(b, -3.5, 0.05, 3.6, 0.9, 0.15);
  addCrate(b, -4.3, 0.05, 3.2, 0.75, -0.2);
  addBarrel(b, -4.2, 0.05, 4.0, 0.95);
  addSack(b, 2.4, 0.05, 4.0);
  addSack(b, 2.9, 0.05, 4.15, 0.85);
  return finish(
    'storehouse',
    b,
    [{ type: 'box', x: 0, z: 0, w: w + 0.6, d: d + 0.6, rot: 0 }],
    { door: [0, 0.55, hz + 1.1], lantern1: l1, loft: [0, 4.75, hz + 0.6] },
  );
}

export interface WindmillPiece extends KitPiece {
  sails: THREE.Group;
  sailHub: THREE.Vector3;
}

export function createWindmill(opts: KitOptions): WindmillPiece {
  const b = builder(opts);
  // base + tapered tower
  b.cyl('weathered_stone', 2.95, 3.1, 0.7, 0, 0.35, 0, { seg: 14 });
  b.cyl('limestone', 1.95, 2.7, 8.4, 0, 0.7 + 4.2, 0, { seg: 14 });
  b.cyl('weathered_stone', 2.42, 2.46, 0.28, 0, 3.1, 0, { seg: 14 });
  b.cyl('weathered_stone', 2.12, 2.16, 0.26, 0, 6.2, 0, { seg: 14 });
  b.cyl('rune_stone', 2.6, 2.64, 0.24, 0, 1.5, 0, { seg: 14 });
  // gallery
  b.cyl('wood_planks', 3.55, 3.55, 0.2, 0, 4.35, 0, { seg: 16 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const px = Math.cos(a) * 3.4;
    const pz = Math.sin(a) * 3.4;
    b.box('timber', 0.12, 0.95, 0.12, px, 4.9, pz, { ry: -a });
  }
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * Math.PI * 2;
    const px = Math.cos(a) * 3.4;
    const pz = Math.sin(a) * 3.4;
    b.box('timber', 0.08, 0.1, 1.75, px, 5.35, pz, { ry: -a + Math.PI / 2 });
  }
  // door + steps
  addDoor(b, 0, 0.7, 2.62, 0, 1.15, 2.05, { steps: 2, lintelRune: true });
  // windows
  addWindow(b, 0, 5.5, 2.12, 0, 0.62, 0.82, { sill: false });
  addWindow(b, 2.15, 3.1, 0.6, Math.PI / 2, 0.6, 0.8, { sill: false });
  addWindow(b, -2.15, 3.1, 0.6, -Math.PI / 2, 0.6, 0.8, { sill: false });
  // cap
  b.cyl('weathered_stone', 2.25, 2.3, 0.3, 0, 9.25, 0, { seg: 14 });
  b.cone('roof_teal', 2.55, 2.7, 0, 9.4 + 1.35, 0, { seg: 14 });
  b.sphere('gold', 0.2, 0, 12.2, 0, { ws: 7, hs: 5 });
  b.box('metal_iron', 0.06, 0.9, 0.06, 0, 12.7, 0);
  // small hatch dormer
  b.box('timber', 0.9, 0.9, 0.5, 0, 10.1, 1.55, { rx: -0.35 });
  const l1 = addLantern(b, 1.75, 2.75, 2.45, 0);
  // props
  addBarrel(b, 2.9, 0.05, 2.9, 0.95);
  addCrate(b, -2.9, 0.05, 2.8, 0.85, 0.2);
  addSack(b, -3.5, 0.05, 2.2, 0.9);
  const piece = finish(
    'windmill',
    b,
    [{ type: 'circle', x: 0, z: 0, r: 2.9 }],
    { door: [0, 0.7, 3.3], lantern1: l1, hub: [0, 7.7, 2.6] },
  );
  // sails group (separate so it can rotate)
  const sb = builder(opts);
  sb.cyl('metal_iron', 0.42, 0.42, 0.6, 0, 0, 0, { rx: Math.PI / 2, seg: 10 });
  sb.sphere('gold', 0.24, 0, 0, 0.34, { ws: 7, hs: 5 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const armLen = 6.4;
    const cx = Math.cos(a) * (armLen / 2);
    const cy = Math.sin(a) * (armLen / 2);
    sb.box('timber', 0.2, armLen, 0.16, cx, cy, 0.12, { rz: a });
    // lattice frame
    const fx = Math.cos(a) * (armLen * 0.62);
    const fy = Math.sin(a) * (armLen * 0.62);
    sb.box('timber', 0.12, armLen * 0.72, 0.1, fx + Math.cos(a + Math.PI / 2) * 0.62, fy + Math.sin(a + Math.PI / 2) * 0.62, 0.16, { rz: a });
    sb.box('timber', 0.12, armLen * 0.72, 0.1, fx - Math.cos(a + Math.PI / 2) * 0.62, fy - Math.sin(a + Math.PI / 2) * 0.62, 0.16, { rz: a });
    for (let k = 0; k < 5; k++) {
      const d = armLen * (0.28 + k * 0.16);
      sb.box('timber', 1.16, 0.13, 0.1, Math.cos(a) * d, Math.sin(a) * d, 0.19, { rz: a });
    }
    // sail cloth: cream panel with a red outer trim and a red edge stripe
    const sx = Math.cos(a) * (armLen * 0.63);
    const sy = Math.sin(a) * (armLen * 0.63);
    sb.box('fabric_cream', 0.92, armLen * 0.64, 0.05, sx, sy, 0.09, { rz: a });
    sb.box('fabric_red', 0.92, 0.3, 0.06, Math.cos(a) * (armLen * 0.95), Math.sin(a) * (armLen * 0.95), 0.1, { rz: a });
    sb.box('fabric_red', 0.18, armLen * 0.64, 0.06, sx + Math.cos(a + Math.PI / 2) * 0.37, sy + Math.sin(a + Math.PI / 2) * 0.37, 0.11, { rz: a });
  }
  const sails = sb.build('windmill-sails');
  sails.position.set(0, 7.7, 2.62);
  const hub = new THREE.Vector3(0, 7.7, 2.62);
  return { ...piece, sails, sailHub: hub };
}
