import * as THREE from 'three';
import type { MaterialId, MaterialProvider } from '../materials';

export type Collider =
  | { type: 'circle'; x: number; z: number; r: number }
  | { type: 'box'; x: number; z: number; w: number; d: number; rot: number };

export interface KitPiece {
  group: THREE.Group;
  colliders: Collider[];
  sockets: Record<string, THREE.Vector3>;
  bounds: THREE.Box3;
}

export interface KitOptions {
  seed: number;
  variant?: string;
  materials: MaterialProvider;
  tile?: (id: MaterialId) => number;
}

export type Vec3 = [number, number, number];

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function transformCollider(c: Collider, x: number, z: number, rotY: number): Collider {
  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  if (c.type === 'circle') {
    return { type: 'circle', x: x + c.x * cos + c.z * sin, z: z - c.x * sin + c.z * cos, r: c.r };
  }
  return { type: 'box', x: x + c.x * cos + c.z * sin, z: z - c.x * sin + c.z * cos, w: c.w, d: c.d, rot: c.rot + rotY };
}

export function transformPoint(p: THREE.Vector3, x: number, y: number, z: number, rotY: number): THREE.Vector3 {
  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  return new THREE.Vector3(x + p.x * cos + p.z * sin, y + p.y, z - p.x * sin + p.z * cos);
}
