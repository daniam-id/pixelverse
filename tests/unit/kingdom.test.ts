import { describe, expect, it } from 'vitest';
import {
  JOURNEY_TOWER,
  KINGDOM,
  KINGDOM_BANNERS,
  KINGDOM_BRIDGE,
  KINGDOM_GATE,
  KINGDOM_HALL,
  KINGDOM_HERALD,
  KINGDOM_INTERACTABLES,
  KINGDOM_LOOKOUT,
  KINGDOM_PAVILIONS,
  KINGDOM_STANDARD,
  KINGDOM_TERRACE,
  inKingdom,
  kingdomBridgeHeight,
  kingdomBridgePoint,
  kingdomBridgeProfile,
  kingdomGroundY,
  kingdomLookoutHeight,
  kingdomPropY,
  kingdomStructureHeight,
  kingdomTerraceHeight,
  onKingdomBridge,
} from '@/game/world/kingdom/layout';
import { terrainHeight } from '@/game/world/terrain';
import { V3_COLLIDERS, V3_HERO_KINGDOM, V3_INTERACTABLES, V3_NPCS, V3_PLACEMENTS, v3District, v3FindPath, v3NearestInteractable, v3WalkHeight, v3Walkable } from '@/game/v3/layout';
import { v2CloseDialogue, v2Dialogue, v2Runtime, v2SetFocus, v2TriggerBannerGust } from '@/game/v2/state';

describe('M3-V3 Project Kingdom layout', () => {
  it('places the gate, hall, terrace, bridge, lookout, Journey Tower and three pavilions on the V3 pipeline', () => {
    const ids = V3_PLACEMENTS.map((p) => p.id);
    for (const id of ['kingdom-gate', 'kingdom-hall', 'kingdom-terrace', 'kingdom-bridge', 'kingdom-lookout', 'journey-tower', 'pavilion-atlas', 'pavilion-forge', 'pavilion-orrery', 'kingdom-standard']) {
      expect(ids).toContain(id);
    }
    expect(V3_PLACEMENTS.filter((p) => p.model === 'kingdom_banner_pole')).toHaveLength(KINGDOM_BANNERS.length);
    expect(V3_PLACEMENTS.filter((p) => p.model === 'kingdom_torch').length).toBeGreaterThanOrEqual(6);
    const bridge = V3_PLACEMENTS.find((p) => p.id === 'kingdom-bridge')!;
    expect(bridge.rotY).toBeCloseTo(Math.atan2(KINGDOM_BRIDGE.bx - KINGDOM_BRIDGE.ax, KINGDOM_BRIDGE.bz - KINGDOM_BRIDGE.az), 5);
    const terrace = V3_PLACEMENTS.find((p) => p.id === 'kingdom-terrace')!;
    expect(terrace.y).toBe(KINGDOM.y);
    expect(terrace.z).toBeCloseTo((KINGDOM_TERRACE.z0 + KINGDOM_TERRACE.z1) / 2, 5);
    const tower = V3_PLACEMENTS.find((p) => p.id === 'journey-tower')!;
    expect(tower.x).toBe(JOURNEY_TOWER.x);
    expect(tower.z).toBe(JOURNEY_TOWER.z);
    expect(KINGDOM_HALL.z).toBeLessThan(KINGDOM_TERRACE.z0);
    expect(KINGDOM_GATE.z).toBe(KINGDOM.z + 15);
  });

  it('exposes three project pavilions, plaques and the Kingdom Herald', () => {
    const pavilions = V3_INTERACTABLES.filter((i) => i.kind === 'pavilion');
    expect(pavilions).toHaveLength(3);
    expect(pavilions.map((p) => p.id).sort()).toEqual(KINGDOM_PAVILIONS.map((p) => p.id).sort());
    for (const p of pavilions) {
      expect(p.label).toMatch(/^Inspect /);
      expect(p.body!.length).toBeGreaterThan(40);
    }
    for (const id of ['kingdom-hall', 'kingdom-standard', 'kingdom-lookout']) {
      expect(V3_INTERACTABLES.find((i) => i.id === id)!.kind).toBe('plaque');
    }
    const herald = V3_INTERACTABLES.find((i) => i.id === 'npc-kingdom-herald')!;
    expect(herald.kind).toBe('npc');
    expect(herald.title).toBe('Kingdom Herald');
    expect(V3_NPCS.map((n) => n.id)).toContain('kingdom-herald');
    expect(V3_NPCS.find((n) => n.id === 'kingdom-herald')!.name).toBe(KINGDOM_HERALD.name);
    expect(KINGDOM_INTERACTABLES.every((i) => Math.hypot(i.x - KINGDOM.x, i.z - KINGDOM.z) < KINGDOM.radius)).toBe(true);
  });

  it('hangs fourteen banners and the central standard inside the walls', () => {
    expect(KINGDOM_BANNERS).toHaveLength(14);
    for (const b of KINGDOM_BANNERS) {
      expect(Math.hypot(b.x - KINGDOM.x, b.z - KINGDOM.z)).toBeLessThan(KINGDOM.radius - 2);
      expect(b.w).toBeGreaterThan(0.5);
      expect(b.h).toBeGreaterThan(1.2);
    }
    expect(KINGDOM_STANDARD.x).toBe(KINGDOM.x);
    expect(KINGDOM_STANDARD.z).toBe(-38);
    expect(KINGDOM_STANDARD.z).toBeGreaterThan(KINGDOM_TERRACE.z0);
    expect(KINGDOM_STANDARD.z).toBeLessThan(KINGDOM_TERRACE.z1);
    expect(KINGDOM_STANDARD.h).toBeGreaterThan(2.5);
  });

  it('frames the kingdom hero shot from the south-west above the gate', () => {
    expect(V3_HERO_KINGDOM.fov).toBe(42);
    expect(V3_HERO_KINGDOM.position[1]).toBeGreaterThan(V3_HERO_KINGDOM.target[1]);
    expect(V3_HERO_KINGDOM.position[2]).toBeGreaterThan(V3_HERO_KINGDOM.target[2]);
    expect(V3_HERO_KINGDOM.target[2]).toBeLessThan(KINGDOM_TERRACE.z1);
    expect(V3_HERO_KINGDOM.target[2]).toBeGreaterThan(KINGDOM_HALL.z);
    expect(Math.abs(V3_HERO_KINGDOM.target[0] - KINGDOM.x)).toBeLessThan(2);
  });
});

describe('M3-V3 Project Kingdom terrain and heights', () => {
  it('flattens the plateau at y 21 and keeps the gorge under the bridge', () => {
    expect(terrainHeight(KINGDOM.x, KINGDOM.z)).toBeCloseTo(KINGDOM.y, 1);
    expect(terrainHeight(KINGDOM.x, KINGDOM_GATE.z)).toBeCloseTo(KINGDOM.y, 1);
    expect(terrainHeight(KINGDOM.x, KINGDOM_HALL.z)).toBeCloseTo(KINGDOM.y, 1);
    expect(terrainHeight(KINGDOM_LOOKOUT.x, KINGDOM_LOOKOUT.z)).toBeCloseTo(KINGDOM.y, 1);
    const mid = kingdomBridgePoint((KINGDOM_BRIDGE.ax + KINGDOM_BRIDGE.bx) / 2, (KINGDOM_BRIDGE.az + KINGDOM_BRIDGE.bz) / 2);
    expect(mid.t).toBeCloseTo(0.5, 2);
    const mx = (KINGDOM_BRIDGE.ax + KINGDOM_BRIDGE.bx) / 2;
    const mz = (KINGDOM_BRIDGE.az + KINGDOM_BRIDGE.bz) / 2;
    expect(terrainHeight(mx, mz)).toBeLessThan(kingdomBridgeHeight(mx, mz)! - 3);
    expect(terrainHeight(38, -60)).toBeLessThan(KINGDOM.y - 4);
  });

  it('profiles the gorge bridge from the sanctuary rim up to the gate', () => {
    expect(kingdomBridgeProfile(0)).toBe(0);
    expect(kingdomBridgeProfile(1)).toBe(1);
    expect(kingdomBridgeProfile(0.5)).toBeCloseTo(0.5, 5);
    expect(kingdomBridgeHeight(KINGDOM_BRIDGE.ax, KINGDOM_BRIDGE.az)).toBeCloseTo(KINGDOM_BRIDGE.ay + 0.04, 5);
    expect(kingdomBridgeHeight(KINGDOM_BRIDGE.bx, KINGDOM_BRIDGE.bz)).toBeCloseTo(KINGDOM_BRIDGE.by + 0.04, 5);
    const mx = (KINGDOM_BRIDGE.ax + KINGDOM_BRIDGE.bx) / 2;
    const mz = (KINGDOM_BRIDGE.az + KINGDOM_BRIDGE.bz) / 2;
    expect(kingdomBridgeHeight(mx, mz)).toBeCloseTo((KINGDOM_BRIDGE.ay + KINGDOM_BRIDGE.by) / 2 + 0.04, 5);
    expect(kingdomBridgeHeight(mx + 3, mz + 3)).toBeNull();
    expect(onKingdomBridge(mx, mz)).toBe(true);
    expect(onKingdomBridge(KINGDOM.x, KINGDOM.z)).toBe(false);
  });

  it('raises the banner terrace, its steps and the lookout dais', () => {
    expect(kingdomTerraceHeight(KINGDOM.x, (KINGDOM_TERRACE.z0 + KINGDOM_TERRACE.z1) / 2)).toBeCloseTo(KINGDOM_TERRACE.y + 0.04, 5);
    expect(kingdomTerraceHeight(KINGDOM.x, KINGDOM_TERRACE.z1)).toBeCloseTo(KINGDOM_TERRACE.y + 0.04, 5);
    expect(kingdomTerraceHeight(KINGDOM.x, KINGDOM_TERRACE.stepZ)).toBeCloseTo(KINGDOM.y + 0.04, 5);
    const midStep = kingdomTerraceHeight(KINGDOM.x, (KINGDOM_TERRACE.z1 + KINGDOM_TERRACE.stepZ) / 2)!;
    expect(midStep).toBeGreaterThan(KINGDOM.y);
    expect(midStep).toBeLessThan(KINGDOM_TERRACE.y);
    expect(kingdomTerraceHeight(KINGDOM.x, -30)).toBeNull();
    expect(kingdomTerraceHeight(KINGDOM_TERRACE.x0 - 1, -40)).toBeNull();
    expect(kingdomLookoutHeight(KINGDOM_LOOKOUT.x, KINGDOM_LOOKOUT.z)).toBeCloseTo(KINGDOM.y + 0.30, 5);
    expect(kingdomLookoutHeight(KINGDOM_LOOKOUT.x + 3, KINGDOM_LOOKOUT.z)).toBeNull();
    expect(kingdomPropY(KINGDOM.x, -40)).toBe(KINGDOM_TERRACE.y);
    expect(kingdomPropY(KINGDOM_LOOKOUT.x, KINGDOM_LOOKOUT.z)).toBe(KINGDOM.y + 0.30);
    expect(kingdomPropY(KINGDOM.x, -31)).toBe(KINGDOM.y);
    expect(kingdomStructureHeight(KINGDOM.x, -40)).toBeCloseTo(KINGDOM_TERRACE.y + 0.04, 5);
    expect(kingdomStructureHeight(KINGDOM.x, -31)).toBeNull();
    expect(kingdomGroundY(KINGDOM.x, -31)).toBeCloseTo(KINGDOM.y, 1);
  });

  it('classifies the kingdom, bridge, sanctuary, stair and village districts', () => {
    expect(inKingdom(KINGDOM.x, KINGDOM.z)).toBe(true);
    expect(inKingdom(KINGDOM.x, KINGDOM_GATE.z)).toBe(true);
    expect(inKingdom(KINGDOM.x, KINGDOM_GATE.z + 3)).toBe(false);
    expect(v3District(KINGDOM.x, -31)).toBe('kingdom');
    expect(v3District(KINGDOM.x, -40)).toBe('kingdom');
    expect(v3District((KINGDOM_BRIDGE.ax + KINGDOM_BRIDGE.bx) / 2, (KINGDOM_BRIDGE.az + KINGDOM_BRIDGE.bz) / 2)).toBe('bridge');
    expect(v3District(44, 5.2)).toBe('sanctuary');
    expect(v3District(1.4, 0.6)).toBe('village');
    expect(v3District(29.3, 8.5)).toBe('stair');
  });
});

describe('M3-V3 Project Kingdom navigation and interaction', () => {
  it('walks the courtyard, terrace, lookout and bridge but not through the hall or pavilions', () => {
    expect(v3Walkable(KINGDOM.x, -31)).toBe(true);
    expect(v3Walkable(KINGDOM.x, -40)).toBe(true);
    expect(v3Walkable(KINGDOM_LOOKOUT.x, KINGDOM_LOOKOUT.z)).toBe(false);
    expect(v3Walkable(KINGDOM_LOOKOUT.x + 0.9, KINGDOM_LOOKOUT.z + 1.2)).toBe(true);
    expect(v3Walkable((KINGDOM_BRIDGE.ax + KINGDOM_BRIDGE.bx) / 2, (KINGDOM_BRIDGE.az + KINGDOM_BRIDGE.bz) / 2)).toBe(true);
    expect(v3Walkable(KINGDOM_HALL.x, KINGDOM_HALL.z)).toBe(false);
    for (const p of KINGDOM_PAVILIONS) expect(v3Walkable(p.x, p.z)).toBe(false);
    expect(v3Walkable(KINGDOM.x, -60)).toBe(false);
    expect(v3WalkHeight(KINGDOM.x, -40)).toBeCloseTo(KINGDOM_TERRACE.y + 0.04, 5);
    expect(v3WalkHeight(KINGDOM_LOOKOUT.x + 0.9, KINGDOM_LOOKOUT.z + 1.2)).toBeCloseTo(KINGDOM.y + 0.30, 5);
    const mx = (KINGDOM_BRIDGE.ax + KINGDOM_BRIDGE.bx) / 2;
    const mz = (KINGDOM_BRIDGE.az + KINGDOM_BRIDGE.bz) / 2;
    expect(v3WalkHeight(mx, mz)).toBeCloseTo((KINGDOM_BRIDGE.ay + KINGDOM_BRIDGE.by) / 2 + 0.04, 5);
  });

  it('paths from the sanctuary across the gorge bridge into the courtyard', () => {
    const path = v3FindPath({ x: 44, z: 5.2 }, { x: KINGDOM.x, z: -31 });
    expect(path.length).toBeGreaterThanOrEqual(3);
    const last = path[path.length - 1];
    expect(Math.hypot(last.x - KINGDOM.x, last.z + 31)).toBeLessThan(1.2);
    const onBridge = path.some((p) => onKingdomBridge(p.x, p.z));
    expect(onBridge).toBe(true);
  });

  it('finds the nearest kingdom interaction and keeps the colliders off the courtyard', () => {
    expect(v3NearestInteractable(30.4, -31)!.id).toBe('pavilion-atlas');
    expect(v3NearestInteractable(45.6, -31)!.id).toBe('pavilion-forge');
    expect(v3NearestInteractable(29.8, -37.8)!.id).toBe('pavilion-orrery');
    expect(v3NearestInteractable(KINGDOM.x, -42.7)!.id).toBe('kingdom-hall');
    expect(v3NearestInteractable(KINGDOM.x, -38)!.id).toBe('kingdom-standard');
    expect(v3NearestInteractable(KINGDOM_LOOKOUT.x, KINGDOM_LOOKOUT.z)!.id).toBe('kingdom-lookout');
    expect(v3NearestInteractable(KINGDOM_HERALD.x, KINGDOM_HERALD.z)!.id).toBe('npc-kingdom-herald');
    expect(V3_COLLIDERS.some((c) => Math.hypot(c.x - KINGDOM.x, c.z + 31) < 1)).toBe(false);
  });

  it('records the banner gust and clears dialogue and focus together', () => {
    const before = v2Runtime.bannerGustCount;
    v2TriggerBannerGust(12.5);
    expect(v2Runtime.bannerGustAt).toBe(12.5);
    expect(v2Runtime.bannerGustCount).toBe(before + 1);
    v2SetFocus({ x: 27.65, y: 22.95, z: -31, yaw: 1.15, pitch: 0.14, dist: 4.9 });
    v2Dialogue({ title: 'Project I — Atlas Engine', body: 'Placeholder project.' });
    expect(v2Runtime.focus).not.toBeNull();
    expect(v2Runtime.dialogue).not.toBeNull();
    v2CloseDialogue();
    expect(v2Runtime.focus).toBeNull();
    expect(v2Runtime.dialogue).toBeNull();
  });
});
