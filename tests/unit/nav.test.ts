import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildNavGrid, findPath, isWalkablePoint, NAV_BOUNDS } from '@/game/systems/nav';
import { createPlayerState, followPath } from '@/game/systems/movement';
import { buildVillage } from '@/game/world/village/build';
import { PLAYER_START, HERO_SHOTS, BUILDINGS, INTERACTABLES, NPCS, structureHeight, BRIDGE, OVERLOOK, SPRITE_PIECES } from '@/game/world/village/layout';
import type { MaterialLibrary } from '@/game/world/materials';

function stubLibrary(): MaterialLibrary {
  const mats = new Map<string, THREE.MeshStandardMaterial>();
  const get = (id: string) => {
    let m = mats.get(id);
    if (!m) {
      m = new THREE.MeshStandardMaterial();
      mats.set(id, m);
    }
    return m;
  };
  return {
    manifest: { texelDensity: 32, materials: {} },
    get: (id) => get(id),
    variant: (id, key) => get(`${id}:${key}`),
    texture: () => new THREE.Texture(),
    tileMeters: () => 1,
    dispose: () => {},
  };
}

const village = buildVillage(stubLibrary());
const grid = buildNavGrid(village.colliders);

describe('navigation grid and A* pathfinding', () => {
  it('marks the village green and paths walkable, stream and buildings blocked', () => {
    expect(isWalkablePoint(-1, 0.5, village.colliders)).toBe(true);
    expect(isWalkablePoint(4.6, 4.4, village.colliders)).toBe(true); // bridge
    expect(isWalkablePoint(0.2, 15.3, village.colliders)).toBe(true); // overlook deck
    expect(isWalkablePoint(8.2, 0.8, village.colliders)).toBe(false); // stream
    expect(isWalkablePoint(-9.6, -7.6, village.colliders)).toBe(false); // elder's house
    expect(isWalkablePoint(0, 24, village.colliders)).toBe(false); // off the cliff
  });

  it('finds a path from the arrival point to the village green', () => {
    const path = findPath({ x: 13.5, z: 13.8 }, { x: -1, z: 0.5 }, grid);
    expect(path.length).toBeGreaterThanOrEqual(2);
    const last = path[path.length - 1];
    expect(Math.hypot(last.x + 1, last.z - 0.5)).toBeLessThan(0.8);
  });

  it('finds a path across the bridge to the windmill', () => {
    const path = findPath({ x: -1, z: 0.5 }, { x: -13.4, z: 11.6 }, grid);
    expect(path.length).toBeGreaterThanOrEqual(2);
    const last = path[path.length - 1];
    expect(Math.hypot(last.x + 13.4, last.z - 11.6)).toBeLessThan(1.0);
  });

  it('returns no path for an unreachable target', () => {
    const path = findPath({ x: -1, z: 0.5 }, { x: 60, z: 60 }, grid);
    expect(path).toEqual([]);
  });

  it('reaches 20 random walkable targets without getting stuck', () => {
    let seed = 12345;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const targets: { x: number; z: number }[] = [];
    let guard = 0;
    while (targets.length < 20 && guard < 5000) {
      guard++;
      const x = NAV_BOUNDS.minX + 2 + rnd() * (NAV_BOUNDS.maxX - NAV_BOUNDS.minX - 4);
      const z = NAV_BOUNDS.minZ + 2 + rnd() * (NAV_BOUNDS.maxZ - NAV_BOUNDS.minZ - 4);
      if (!isWalkablePoint(x, z, village.colliders)) continue;
      if (Math.hypot(x - PLAYER_START.x, z - PLAYER_START.z) < 4) continue;
      if (findPath({ x: PLAYER_START.x, z: PLAYER_START.z }, { x, z }, grid).length === 0) continue;
      targets.push({ x, z });
    }
    expect(targets.length).toBe(20);
    const ctx = { colliders: village.colliders };
    for (const target of targets) {
      const path = findPath({ x: PLAYER_START.x, z: PLAYER_START.z }, target, grid);
      expect(path.length, `path to ${target.x.toFixed(1)},${target.z.toFixed(1)}`).toBeGreaterThan(0);
      let s = createPlayerState(PLAYER_START.x, PLAYER_START.z);
      let idx = 0;
      let arrived = false;
      for (let i = 0; i < 60 * 90 && !arrived; i++) {
        const r = followPath(s, path, idx, 1 / 60, ctx);
        s = r.state;
        idx = r.pathIndex;
        arrived = r.arrived;
      }
      expect(arrived, `arrived at ${target.x.toFixed(1)},${target.z.toFixed(1)}`).toBe(true);
      expect(Math.hypot(s.x - target.x, s.z - target.z), `distance to ${target.x.toFixed(1)},${target.z.toFixed(1)}`).toBeLessThanOrEqual(0.6);
    }
  });
});

describe('village layout', () => {
  it('places six named buildings', () => {
    expect(BUILDINGS.map((b) => b.kind).sort()).toEqual(['cottage', 'elders-house', 'inn', 'storehouse', 'windmill', 'workshop']);
  });

  it('defines four hero shots with valid camera poses', () => {
    expect(HERO_SHOTS.map((s) => s.id)).toEqual(['approach', 'green', 'windmill', 'overlook', 'sanctuary']);
    for (const shot of HERO_SHOTS) {
      expect(shot.fov).toBeGreaterThanOrEqual(30);
      expect(shot.fov).toBeLessThanOrEqual(48);
      expect(shot.position[1]).toBeGreaterThan(shot.target[1]);
    }
  });

  it('includes plaque, bell, chest and NPC interactions', () => {
    const kinds = new Set(INTERACTABLES.map((i) => i.kind));
    expect(kinds.has('plaque')).toBe(true);
    expect(kinds.has('bell')).toBe(true);
    expect(kinds.has('chest')).toBe(true);
    expect(kinds.has('npc')).toBe(true);
    expect(NPCS.length).toBeGreaterThanOrEqual(2);
    for (const it of INTERACTABLES) {
      expect(it.placeholder).toBe(true);
      expect(it.body.length).toBeGreaterThan(20);
      expect(it.body.toLowerCase()).not.toContain('placeholder');
      expect(it.body).not.toContain('{');
    }
  });

  it('provides walkable structure heights for the bridge and overlook', () => {
    expect(structureHeight(BRIDGE.x, BRIDGE.z)).toBeGreaterThan(0.8);
    expect(structureHeight(OVERLOOK.x, OVERLOOK.z)).not.toBeNull();
    expect(structureHeight(0, 0)).toBeNull();
  });

  it('builds the village with colliders, lights and smoke sources', () => {
    expect(village.colliders.length).toBeGreaterThan(30);
    expect(village.lights.length).toBeGreaterThan(8);
    expect(village.smokeSources.length).toBeGreaterThanOrEqual(4);
    expect(village.staticGroup.children.length).toBeGreaterThan(2);
    // M1-R: the windmill, bell pavilion and banners are hand-authored pixel-art sprites
    expect(SPRITE_PIECES.some((p) => p.sprite === 'windmill')).toBe(true);
    expect(SPRITE_PIECES.some((p) => p.sprite === 'bell-pavilion')).toBe(true);
    expect(SPRITE_PIECES.filter((p) => p.sprite.startsWith('banner-')).length).toBe(4);
    expect(village.bannerCloths.length).toBe(0);
  });
});
