import { describe, expect, it } from 'vitest';
import {
  V3_COLLIDERS,
  V3_CONSTELLATION,
  V3_HERO_SANCTUARY,
  V3_INTERACTABLES,
  V3_NPCS,
  V3_OCCLUDERS,
  V3_PLACEMENTS,
  V3_PLAYER_START,
  v3FindPath,
  v3NearestInteractable,
  v3WalkHeight,
  v3Walkable,
} from '@/game/v3/layout';
import { SANCTUARY, SANCTUARY_HUT, SANCTUARY_RAMP, SANCTUARY_RUNES, inSanctuary, sanctuaryStructureHeight } from '@/game/world/sanctuary/layout';
import { BRIDGE } from '@/game/world/village/layout';
import { V3_FADE_TREES, sanctuaryTreeOcclusion, treeHide } from '@/game/v3/treeFade';

describe('M2-V3 Skill Sanctuary layout', () => {
  it('places the sanctuary set, bridge and rune ring on the V3 pipeline', () => {
    const ids = V3_PLACEMENTS.map((p) => p.id);
    for (const id of ['sanctuary-altar', 'sanctuary-arch', 'sanctuary-hut', 'sanctuary-spring', 'sanctuary-stair', 'bridge']) {
      expect(ids).toContain(id);
    }
    expect(V3_PLACEMENTS.filter((p) => p.model.startsWith('sanctuary_rune_stone'))).toHaveLength(6);
    expect(V3_PLACEMENTS.filter((p) => p.model === 'sanctuary_lantern')).toHaveLength(4);
    expect(V3_PLACEMENTS.filter((p) => p.model === 'sanctuary_rim_stone').length).toBeGreaterThanOrEqual(9);
    const bridge = V3_PLACEMENTS.find((p) => p.id === 'bridge')!;
    expect(bridge.x).toBe(BRIDGE.x);
    expect(bridge.z).toBe(BRIDGE.z);
    const stair = V3_PLACEMENTS.find((p) => p.id === 'sanctuary-stair')!;
    expect(stair.y).toBe(SANCTUARY.y);
  });

  it('exposes six rune interactions, the Keeper and the arch plaque', () => {
    const runes = V3_INTERACTABLES.filter((i) => i.kind === 'rune');
    expect(runes).toHaveLength(6);
    expect(runes.map((r) => r.id).sort()).toEqual(SANCTUARY_RUNES.map((r) => r.id).sort());
    for (const r of runes) expect(r.body!.length).toBeGreaterThan(20);
    const keeper = V3_INTERACTABLES.find((i) => i.id === 'npc-keeper-sanctuary')!;
    expect(keeper.kind).toBe('npc');
    expect(keeper.title).toBe('Sanctuary Keeper');
    expect(V3_NPCS.map((n) => n.id)).toContain('keeper-sanctuary');
    expect(V3_INTERACTABLES.find((i) => i.id === 'sanctuary-arch')!.kind).toBe('plaque');
  });

  it('keeps the constellation in frame above the plateau', () => {
    expect(V3_CONSTELLATION).toHaveLength(6);
    for (const [x, y, z] of V3_CONSTELLATION) {
      expect(y).toBeGreaterThan(SANCTUARY.y + 5);
      expect(y).toBeLessThan(SANCTUARY.y + 12.5);
      expect(Math.hypot(x - SANCTUARY.x, z - SANCTUARY.z)).toBeLessThan(24);
    }
  });

  it('frames the sanctuary hero shot from the south-west above the plateau', () => {
    expect(V3_HERO_SANCTUARY.fov).toBe(38);
    expect(V3_HERO_SANCTUARY.position[1]).toBeGreaterThan(V3_HERO_SANCTUARY.target[1]);
    expect(V3_HERO_SANCTUARY.position[0]).toBeLessThan(SANCTUARY.x);
    expect(V3_HERO_SANCTUARY.position[2]).toBeGreaterThan(SANCTUARY.z);
  });

  it('lists the pavilion and sanctuary hut as camera occluders', () => {
    expect(V3_OCCLUDERS.some((o) => Math.abs(o.x + 2.2) < 0.01 && Math.abs(o.z + 0.9) < 0.01)).toBe(true);
    expect(V3_OCCLUDERS.some((o) => Math.abs(o.x - SANCTUARY_HUT.x) < 0.01 && Math.abs(o.z - SANCTUARY_HUT.z) < 0.01)).toBe(true);
  });
});

describe('M2-V3 navigation on the height-aware grid', () => {
  it('walks the village green, the plateau and the stair, and blocks the cliff', () => {
    expect(v3Walkable(V3_PLAYER_START.x, V3_PLAYER_START.z)).toBe(true);
    expect(v3Walkable(44, 4.5)).toBe(true);
    expect(v3Walkable(47.4, 3.6)).toBe(true);
    expect(v3Walkable(SANCTUARY.x, SANCTUARY.z)).toBe(false);
    expect(v3Walkable(44, 14.5)).toBe(false);
    const mid = SANCTUARY_RAMP[4];
    expect(v3Walkable(mid.x, mid.z)).toBe(true);
    expect(v3WalkHeight(mid.x, mid.z)).toBeCloseTo(mid.h + 0.04, 1);
  });

  it('keeps the stair walkable band on the outer half of the arc and the cliff face out of bounds', () => {
    // stair foot probe from the M2-V3.1 review: stepping off the ramp onto the cliff face got stuck
    expect(sanctuaryStructureHeight(35.13, 13.05)).toBeNull();
    expect(inSanctuary(35.13, 13.05)).toBe(false);
    expect(v3Walkable(35.13, 13.05)).toBe(false);
    // the outer half of the arc stays a walkable stair
    const mid = SANCTUARY_RAMP[4];
    expect(sanctuaryStructureHeight(mid.x, mid.z)).not.toBeNull();
    // the district only flips once the traveler reaches the terrace, not at the cliff base
    expect(inSanctuary(44, 4.5)).toBe(true);
    expect(inSanctuary(34.25, 13.93)).toBe(false);
  });

  it('routes from the village green up the stair to the sanctuary without a cliff jump', () => {
    const path = v3FindPath({ x: V3_PLAYER_START.x, z: V3_PLAYER_START.z }, { x: 44, z: 4.5 });
    expect(path.length).toBeGreaterThan(2);
    let prev = { x: V3_PLAYER_START.x, z: V3_PLAYER_START.z };
    let prevH = v3WalkHeight(prev.x, prev.z);
    let nearRamp = false;
    for (const p of path) {
      const dist = Math.hypot(p.x - prev.x, p.z - prev.z);
      const steps = Math.max(1, Math.ceil(dist / 0.25));
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const h = v3WalkHeight(prev.x + (p.x - prev.x) * t, prev.z + (p.z - prev.z) * t);
        expect(Math.abs(h - prevH), `height jump near ${p.x.toFixed(1)},${p.z.toFixed(1)}`).toBeLessThanOrEqual(0.9);
        prevH = h;
      }
      prev = p;
      if (SANCTUARY_RAMP.some((r) => Math.hypot(r.x - p.x, r.z - p.z) < 2.6)) nearRamp = true;
    }
    expect(nearRamp).toBe(true);
    expect(Math.hypot(prev.x - 44, prev.z - 4.5)).toBeLessThan(1.2);
  });

  it('fades sanctuary trees that would sit between the camera and the traveler at the rune stations and the keeper', () => {
    // default play camera: yaw 45°, pitch 0.2, dist 17
    const off = [Math.sin(Math.PI / 4) * 17 * Math.cos(0.2), Math.cos(Math.PI / 4) * 17 * Math.cos(0.2)];
    const stations: [string, number, number][] = [
      ['rune-light', 45.82, -6.34],
      ['rune-motion', 50.48, -1.26],
      ['rune-sound', 48.5, 7.21],
      ['rune-weather', 46.04, 6.28],
      ['rune-making', 43.32, -6.46],
      ['rune-gravity', 40.9, -5.83],
      ['keeper', 46.2, 3.2],
    ];
    for (const [name, px, pz] of stations) {
      const occ = sanctuaryTreeOcclusion(px + off[0], pz + off[1], px, pz);
      expect(occ.blocked, name).toEqual([]);
    }
    // the camera sitting inside a tree's footprint hides it completely
    const t3 = V3_FADE_TREES.find((t) => t.id === 'san-t3')!;
    expect(treeHide(t3, t3.x + 0.4, t3.z, 45.82, -6.34)).toBeLessThan(0.05);
    // a tree far from the camera→traveler line stays at full size
    expect(treeHide(t3, 30, 20, 44, 0)).toBe(1);
    // the keeper camera hides the pine that used to sit on the keeper line
    const t6 = V3_FADE_TREES.find((t) => t.id === 'san-t6')!;
    expect(treeHide(t6, 57.98, 14.98, 46.2, 3.2)).toBe(1);
    expect(treeHide(V3_FADE_TREES.find((t) => t.id === 'san-t4')!, 57.98, 14.98, 46.2, 3.2)).toBeLessThan(0.7);
  });

  it('finds the nearest interactable at the rune ring and the Keeper', () => {
    expect(v3NearestInteractable(44, 5.2)?.id).toBe('rune-weather');
    expect(v3NearestInteractable(46.2, 3.2)?.id).toBe('npc-keeper-sanctuary');
    expect(v3NearestInteractable(1.4, 0.6)).toBeNull();
    expect(V3_COLLIDERS.some((c) => Math.abs(c.x - 44) < 0.01 && Math.abs(c.z) < 0.01)).toBe(true);
  });
});
