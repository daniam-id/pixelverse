import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { MaterialId } from '../materials';
import { KitBuilder } from './builder';
import type { Collider, KitOptions, KitPiece } from './types';
import { mulberry32 } from './types';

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

function jitteredBlob(radius: number, seed: number, detail = 1): THREE.BufferGeometry {
  const raw = new THREE.IcosahedronGeometry(radius, detail);
  const pos = raw.getAttribute('position') as THREE.BufferAttribute;
  const rnd = mulberry32(seed);
  const cache = new Map<string, number>();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const key = `${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)}`;
    let f = cache.get(key);
    if (f === undefined) {
      f = 0.86 + rnd() * 0.28;
      cache.set(key, f);
    }
    pos.setXYZ(i, x * f, y * f * 0.9, z * f);
  }
  raw.deleteAttribute('normal');
  const geo = mergeVertices(raw, 1e-4);
  raw.dispose();
  geo.computeVertexNormals();
  const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * radius * 0.62, uv.getY(i) * radius * 0.44);
  }
  return geo;
}

export type TreeVariant = 'broadleaf' | 'pine' | 'willow' | 'autumn';

export function createTree(opts: KitOptions & { variant?: TreeVariant }): KitPiece {
  const variant = (opts.variant ?? 'broadleaf') as TreeVariant;
  const b = builder(opts);
  const rnd = mulberry32(opts.seed * 7919 + 13);
  const scale = 0.85 + rnd() * 0.35;

  if (variant === 'pine') {
    b.cyl('bark', 0.2 * scale, 0.34 * scale, 2.6 * scale, 0, 1.3 * scale, 0, { seg: 8 });
    const tiers = 6;
    for (let i = 0; i < tiers; i++) {
      const r = (1.85 - i * 0.27) * scale;
      const y = (2.3 + i * 0.82) * scale;
      b.cone('foliage', r, 1.45 * scale, 0, y + 0.5 * scale, 0, { seg: 12, color: i === 0 ? '#9aa89a' : i === tiers - 1 ? '#ffffff' : i % 2 ? '#d2d8d2' : '#c2ccc2' });
    }
    return finish('pine', b, [{ type: 'circle', x: 0, z: 0, r: 0.5 * scale }], { canopy: [0, 4.5 * scale, 0] });
  }

  if (variant === 'willow') {
    b.cyl('bark', 0.3 * scale, 0.48 * scale, 3.4 * scale, 0, 1.7 * scale, 0, { seg: 9, rz: 0.08 });
    b.cyl('bark', 0.16 * scale, 0.24 * scale, 1.8 * scale, 0.7 * scale, 3.6 * scale, 0.2, { seg: 7, rz: -0.7 });
    b.cyl('bark', 0.16 * scale, 0.24 * scale, 1.8 * scale, -0.7 * scale, 3.6 * scale, -0.2, { seg: 7, rz: 0.7 });
    const clumps: [number, number, number, number][] = [
      [0, 4.9, 0, 2.1],
      [1.5, 4.4, 0.4, 1.5],
      [-1.5, 4.4, -0.3, 1.5],
      [0.4, 4.2, 1.4, 1.4],
      [-0.4, 4.3, -1.4, 1.4],
    ];
    for (let i = 0; i < clumps.length; i++) {
      const [x, y, z, r] = clumps[i];
      b.custom('foliage', jitteredBlob(r * scale, opts.seed + i * 17), x * scale, y * scale, z * scale, { color: i === 0 ? '#ffffff' : '#d8e0d8' });
    }
    // hanging strands
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + rnd() * 0.3;
      const rad = (1.8 + rnd() * 0.5) * scale;
      const len = (1.4 + rnd() * 1.1) * scale;
      b.box('foliage', 0.22 * scale, len, 0.22 * scale, Math.cos(a) * rad, (4.0 - len / 2) * scale, Math.sin(a) * rad, { color: '#c2ccc2' });
    }
    return finish('willow', b, [{ type: 'circle', x: 0, z: 0, r: 0.62 * scale }], { canopy: [0, 4.6 * scale, 0] });
  }

  // broadleaf / autumn
  b.cyl('bark', 0.3 * scale, 0.5 * scale, 3.3 * scale, 0, 1.65 * scale, 0, { seg: 9 });
  // root flare
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    b.cone('bark', 0.22 * scale, 0.8 * scale, Math.cos(a) * 0.42 * scale, 0.28 * scale, Math.sin(a) * 0.42 * scale, { seg: 6, rx: Math.sin(a) * 0.5, rz: -Math.cos(a) * 0.5 });
  }
  b.cyl('bark', 0.14 * scale, 0.22 * scale, 1.7 * scale, 0.6 * scale, 3.5 * scale, 0.15, { seg: 7, rz: -0.65 });
  b.cyl('bark', 0.14 * scale, 0.22 * scale, 1.7 * scale, -0.6 * scale, 3.5 * scale, -0.1, { seg: 7, rz: 0.65 });
  const clumps: [number, number, number, number, string][] = [
    [0, 5.7, 0, 1.55, '#ffffff'],
    [1.45, 5.1, 0.45, 1.3, '#e2e8e2'],
    [-1.45, 5.1, -0.35, 1.3, '#e2e8e2'],
    [0.45, 4.9, 1.45, 1.25, '#d4dcd4'],
    [-0.45, 5.0, -1.45, 1.25, '#d4dcd4'],
    [1.0, 6.3, -0.7, 1.15, '#ffffff'],
    [-1.0, 6.2, 0.7, 1.15, '#f2f5f2'],
    [0, 4.4, 0, 1.35, '#b8c2b8'],
    [1.9, 5.9, 0.9, 1.0, '#eef2ee'],
    [-1.9, 5.8, -0.8, 1.0, '#e2e8e2'],
    [0.2, 6.9, 0.3, 1.05, '#ffffff'],
    [0.9, 4.6, -1.2, 1.0, '#c8d2c8'],
    [-0.9, 4.7, 1.2, 1.0, '#d4dcd4'],
    [0.1, 5.5, -1.9, 0.95, '#dce4dc'],
  ];
  for (let i = 0; i < clumps.length; i++) {
    const [x, y, z, r, color] = clumps[i];
    b.custom('foliage', jitteredBlob(r * scale, opts.seed + i * 31), x * scale, y * scale, z * scale, { color });
  }
  return finish(variant === 'autumn' ? 'autumn-tree' : 'broadleaf-tree', b, [{ type: 'circle', x: 0, z: 0, r: 0.62 * scale }], { canopy: [0, 5.2 * scale, 0] });
}

export function createRock(opts: KitOptions & { variant?: 'small' | 'medium' | 'large' }): KitPiece {
  const variant = opts.variant ?? 'medium';
  const b = builder(opts);
  const rnd = mulberry32(opts.seed * 3571 + 7);
  const baseR = variant === 'small' ? 0.35 : variant === 'medium' ? 0.75 : 1.35;
  const r = baseR * (0.85 + rnd() * 0.3);
  const geo = new THREE.IcosahedronGeometry(r, 1);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  const cache = new Map<string, number>();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const key = `${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)}`;
    let f = cache.get(key);
    if (f === undefined) {
      f = 0.78 + rnd() * 0.42;
      cache.set(key, f);
    }
    pos.setXYZ(i, x * f, Math.max(-r * 0.55, y * f * 0.72), z * f);
  }
  geo.computeVertexNormals();
  const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * r * 2, uv.getY(i) * r * 1.5);
  b.custom('cliff_rock', geo, 0, r * 0.42, 0, { color: variant === 'large' ? '#e8e8e8' : '#ffffff' });
  if (variant !== 'small') {
    b.sphere('foliage', r * 0.42, -r * 0.2, r * 0.82, r * 0.1, { ws: 6, hs: 4, tile: 1, color: '#c8d0c8' });
  }
  const colliders: Collider[] = variant === 'small' ? [] : [{ type: 'circle', x: 0, z: 0, r: r * 0.85 }];
  return finish(`rock-${variant}`, b, colliders, {});
}

/** Crossed-quad grass tuft geometry (for InstancedMesh with an alpha-cutout blade texture). */
export function createGrassTuftGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const planes = 3;
  for (let p = 0; p < planes; p++) {
    const a = (p / planes) * Math.PI;
    const cx = Math.cos(a) * 0.42;
    const cz = Math.sin(a) * 0.42;
    const base = p * 4;
    positions.push(-cx, 0, -cz, cx, 0, cz, cx, 0.62, cz, -cx, 0.62, -cz);
    uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function createGrassTuft(opts: KitOptions): KitPiece {
  const b = builder(opts);
  const rnd = mulberry32(opts.seed * 911 + 3);
  for (let i = 0; i < 5; i++) {
    const a = rnd() * Math.PI;
    const x = (rnd() - 0.5) * 0.4;
    const z = (rnd() - 0.5) * 0.4;
    b.box('foliage', 0.08, 0.5 + rnd() * 0.25, 0.08, x, 0.28, z, { ry: a, color: i % 2 ? '#ffffff' : '#d8e0d8' });
  }
  return finish('grass-tuft', b, [], {});
}
