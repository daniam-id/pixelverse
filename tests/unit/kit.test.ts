import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  createBanner,
  createBellFrame,
  createBridge,
  createChest,
  createCottage,
  createEldersHouse,
  createFence,
  createFlowerbed,
  createInn,
  createLampPost,
  createOverlook,
  createRock,
  createRunestone,
  createSignpost,
  createStorehouse,
  createTree,
  createWell,
  createWindmill,
  createWorkshop,
  type KitPiece,
  type KitOptions,
} from '@/game/world/kit';

const stubMaterials = () => new THREE.MeshBasicMaterial();
const baseOpts = (seed = 7): KitOptions => ({ seed, materials: stubMaterials });

function hashPiece(piece: KitPiece): string {
  let hash = 0;
  piece.group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const pos = mesh.geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      hash = (hash * 31 + Math.round(pos.getX(i) * 1000)) | 0;
      hash = (hash * 31 + Math.round(pos.getY(i) * 1000)) | 0;
      hash = (hash * 31 + Math.round(pos.getZ(i) * 1000)) | 0;
    }
  });
  return String(hash);
}

const solidFactories: [string, (o: KitOptions) => KitPiece, number][] = [
  ['elders-house', createEldersHouse, 2],
  ['inn', createInn, 1],
  ['cottage', createCottage, 1],
  ['workshop', createWorkshop, 1],
  ['storehouse', createStorehouse, 1],
  ['windmill', createWindmill, 1],
  ['bridge', createBridge, 2],
  ['bell-frame', createBellFrame, 1],
  ['lamp-post', createLampPost, 1],
  ['well', createWell, 1],
  ['signpost', createSignpost, 1],
  ['chest', createChest, 1],
  ['fence', createFence, 1],
  ['banner', createBanner, 1],
  ['flowerbed', createFlowerbed, 1],
  ['runestone', createRunestone, 1],
  ['overlook', createOverlook, 3],
];

describe('village geometry kit', () => {
  it('builds every solid piece with non-empty bounds and colliders', () => {
    for (const [name, factory, minColliders] of solidFactories) {
      const piece = factory(baseOpts());
      expect(piece.group.children.length, name).toBeGreaterThan(0);
      expect(piece.bounds.isEmpty(), name).toBe(false);
      expect(piece.bounds.getSize(new THREE.Vector3()).length(), name).toBeGreaterThan(0.5);
      expect(piece.colliders.length, name).toBeGreaterThanOrEqual(minColliders);
    }
  });

  it('keeps every socket inside the piece bounds', () => {
    for (const [name, factory] of solidFactories) {
      const piece = factory(baseOpts());
      for (const [socketName, point] of Object.entries(piece.sockets)) {
        expect(piece.bounds.containsPoint(point), `${name}.${socketName}`).toBe(true);
      }
    }
  });

  it('produces deterministic geometry for the same seed', () => {
    for (const [name, factory] of solidFactories) {
      expect(hashPiece(factory(baseOpts(42))), name).toBe(hashPiece(factory(baseOpts(42))));
    }
    for (const variant of ['broadleaf', 'pine', 'willow', 'autumn'] as const) {
      const a = createTree({ ...baseOpts(11), variant });
      const b = createTree({ ...baseOpts(11), variant });
      expect(hashPiece(a), variant).toBe(hashPiece(b));
    }
  });

  it('varies trees and rocks by seed', () => {
    const t1 = createTree({ ...baseOpts(1), variant: 'broadleaf' });
    const t2 = createTree({ ...baseOpts(2), variant: 'broadleaf' });
    expect(hashPiece(t1)).not.toBe(hashPiece(t2));
    const r1 = createRock({ ...baseOpts(1), variant: 'large' });
    const r2 = createRock({ ...baseOpts(2), variant: 'large' });
    expect(hashPiece(r1)).not.toBe(hashPiece(r2));
    expect(r1.colliders.length).toBe(1);
  });

  it('exposes a separate rotating sails group on the windmill', () => {
    const wm = createWindmill(baseOpts());
    expect(wm.sails.children.length).toBeGreaterThan(0);
    expect(wm.sailHub.z).toBeGreaterThan(2);
  });

  it('exposes a separate lid on the chest and cloth on the banner', () => {
    const chest = createChest(baseOpts());
    expect(chest.lid.children.length).toBeGreaterThan(0);
    const banner = createBanner(baseOpts());
    expect(banner.cloth.name).toBe('banner-cloth');
  });
});
