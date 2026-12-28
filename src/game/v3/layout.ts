import { terrainHeight } from '@/game/world/terrain';
import { CHESTS, CRYSTALS, NIGHT_STRANGER, WAYSTONES } from './journal';
import { BRIDGE, walkHeight } from '@/game/world/village/layout';
import {
  SANCTUARY,
  SANCTUARY_ALTAR,
  SANCTUARY_ARCH,
  SANCTUARY_HERO_SHOT,
  SANCTUARY_HUT,
  SANCTUARY_INTERACTABLES,
  SANCTUARY_KEEPER,
  SANCTUARY_RUNES,
  SANCTUARY_SPRING,
  inSanctuary,
} from '@/game/world/sanctuary/layout';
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
  KINGDOM_TORCHES,
  KINGDOM_STANDARD,
  KINGDOM_TERRACE,
  inKingdom,
  kingdomPropY,
  kingdomStructureHeight,
  onKingdomBridge,
} from '@/game/world/kingdom/layout';
import { sanctuaryStructureHeight } from '@/game/world/sanctuary/layout';
import type { V2District } from '@/game/v2/state';
import { buildNavGrid, findPath, isWalkablePoint, type NavGrid } from '@/game/systems/nav';
import type { Collider } from '@/game/world/kit/types';

export interface V3Placement {
  id: string;
  model: string;
  x: number;
  z: number;
  rotY: number;
  scale?: number;
  /** Explicit world Y (used by the sanctuary stair, which is authored relative to the plateau). */
  y?: number;
}

export interface V3Collider {
  x: number;
  z: number;
  r: number;
}

export interface V3Interactable {
  id: string;
  kind: 'bell' | 'well' | 'sign' | 'npc' | 'chest' | 'rune' | 'plaque' | 'pavilion' | 'waystone' | 'crystal' | 'stranger';
  label: string;
  x: number;
  z: number;
  r: number;
  title?: string;
  body?: string;
  npc?: string;
  /** Only offered after dark (the night stranger). */
  nightOnly?: boolean;
}

/** Live NPC positions, written by the scene each frame so prompts follow the night schedule. */
export const v3NpcPos: Record<string, { x: number; z: number }> = {};

export interface V3Npc {
  id: string;
  character: string;
  name: string;
  x: number;
  z: number;
  facing: number;
  /** Where the NPC spends the night (walked to as the light fades). */
  night?: { x: number; z: number };
  /** Only present after dark (the night stranger). */
  nightOnly?: boolean;
}

export interface V3Tree {
  id: string;
  cell: [number, number];
  x: number;
  z: number;
  scale: number;
  flip?: boolean;
}

/** Benchmark framing for the Art-First HD-2D hybrid (same village, tuned composition). */
export const V3_HERO = {
  position: [13.2, 11.8, 23.6] as [number, number, number],
  target: [-1.7, 3.2, -1.6] as [number, number, number],
  fov: 38,
};

export const V3_PLAYER_START = { x: 1.4, z: 0.6, facing: 0 };
export const V3_BRIDGE = { x: BRIDGE.x, z: BRIDGE.z };

/** Skill Sanctuary hero framing (east-cliff plateau, blue hour). */
/** M2's sanctuary hero framing, lowered for the V3 plates so the cloud sea stays in frame above the plateau. */
export const V3_HERO_SANCTUARY = {
  position: [30.5, 20.6, 20.5] as [number, number, number],
  target: [44.5, 16.4, -0.5] as [number, number, number],
  fov: SANCTUARY_HERO_SHOT.fov,
};

/** Project Kingdom hero framing (north plateau, rose-gold sunset): gate, courtyard, great hall and Journey Tower. */
export const V3_HERO_KINGDOM = {
  position: [20, 29, 2] as [number, number, number],
  target: [38, 25, -43] as [number, number, number],
  fov: 42,
};

/** Constellation "The Sanctuary Wakes" — an arc over the northern cloud sea, tuned to stay in frame from the V3 cameras. */
export const V3_CONSTELLATION: [number, number, number][] = [
  [32.5, 22.6, -9.5],
  [34.0, 24.6, -14.0],
  [36.5, 26.0, -18.0],
  [40.0, 25.4, -19.5],
  [43.0, 23.6, -16.0],
  [37.0, 22.0, -8.0],
];

export interface V3Occluder {
  x: number;
  z: number;
  r: number;
  h: number;
}

/** Tall volumes the play camera must not look through (pulled in front of them instead). */
export const V3_OCCLUDERS: V3Occluder[] = [
  { x: -2.2, z: -0.9, r: 2.7, h: 5.6 },
  { x: 5.6, z: -9.2, r: 3.3, h: 8.6 },
  { x: 7.59, z: -7.55, r: 2.5, h: 8.6 },
  { x: 3.61, z: -10.85, r: 2.5, h: 8.6 },
  { x: -11.8, z: -4.2, r: 3.4, h: 6.4 },
  { x: -11.0, z: -5.0, r: 2.2, h: 6.4 },
  { x: -12.6, z: -3.4, r: 2.2, h: 6.4 },
  { x: -10.6, z: -8.4, r: 2.2, h: 12.4 },
  { x: SANCTUARY_HUT.x, z: SANCTUARY_HUT.z, r: 3.3, h: SANCTUARY.y + 5.6 },
  { x: SANCTUARY_ALTAR.x, z: SANCTUARY_ALTAR.z, r: 2.6, h: SANCTUARY.y + 3.0 },
  // Project Kingdom
  { x: KINGDOM_HALL.x, z: KINGDOM_HALL.z, r: 7.6, h: KINGDOM.y + 12.5 },
  { x: KINGDOM_GATE.x - 2.5, z: KINGDOM_GATE.z, r: 1.15, h: KINGDOM.y + 8.5 },
  { x: KINGDOM_GATE.x + 2.5, z: KINGDOM_GATE.z, r: 1.15, h: KINGDOM.y + 8.5 },
  ...KINGDOM_PAVILIONS.map((p) => ({ x: p.x, z: p.z, r: 2.5, h: KINGDOM.y + 4.2 })),
  { x: 50.43, z: -31.61, r: 1.9, h: KINGDOM.y + 9.5 },
  { x: 25.57, z: -31.61, r: 1.9, h: KINGDOM.y + 9.5 },
];

/** Handcrafted 3D set placements (trees are painted billboards, see V3_TREES). */
export const V3_PLACEMENTS: V3Placement[] = [
  { id: 'bell-pavilion', model: 'bell_pavilion', x: -2.2, z: -0.9, rotY: 0.25 },
  { id: 'inn', model: 'inn', x: 5.6, z: -9.2, rotY: -0.69 },
  { id: 'elders-house', model: 'elders_house', x: -11.8, z: -4.2, rotY: 0.85 },
  { id: 'stone-tower', model: 'stone_tower', x: -10.6, z: -8.4, rotY: 0.3 },
  { id: 'well', model: 'well', x: -6.4, z: 3.6, rotY: 0.3 },
  { id: 'signpost', model: 'signpost', x: -3.8, z: 5.2, rotY: 0.4 },
  { id: 'runestone', model: 'runestone', x: -7.2, z: -1.4, rotY: 0.5 },
  { id: 'lamp-green', model: 'lamp_post', x: -0.2, z: -1.6, rotY: -0.4 },
  { id: 'lamp-inn', model: 'lamp_post', x: 5.1, z: -4.2, rotY: 0.9 },
  { id: 'lamp-bridge', model: 'lamp_post', x: 11.6, z: 5.6, rotY: 2.4 },
  { id: 'lamp-overlook', model: 'lamp_post', x: 1.6, z: 12.0, rotY: 0.2 },
  { id: 'banner-green', model: 'banner_red', x: 3.6, z: 1.4, rotY: 0.5 },
  { id: 'banner-inn', model: 'banner_teal', x: 10.6, z: -0.4, rotY: -0.4 },
  { id: 'banner-bridge', model: 'banner_red', x: 13.8, z: 13.0, rotY: 1.0 },
  { id: 'banner-overlook', model: 'banner_teal', x: -12.8, z: 15.8, rotY: 0.2 },
  { id: 'flowerbed-2', model: 'flowerbed', x: -10.8, z: 3.8, rotY: 1.5 },
  { id: 'flowerbed-3', model: 'flowerbed', x: 5.0, z: -2.8, rotY: 0.05 },
  { id: 'flowerbed-4', model: 'flowerbed', x: -12.0, z: 6.8, rotY: 1.5 },
  { id: 'bench-green', model: 'bench', x: 0.6, z: -5.4, rotY: -Math.PI / 2 },
  { id: 'bench-green2', model: 'bench', x: -5.4, z: 0.6, rotY: 1.3 },
  { id: 'barrels-inn', model: 'barrels_crates', x: -4.6, z: -10.4, rotY: 0.4 },
  { id: 'chest-overlook', model: 'chest', x: -5.5, z: 15.8, rotY: 0.5 },
  { id: 'chest-garden', model: 'chest', x: 33.6, z: -15.4, rotY: 0.2 },
  { id: 'sanctuary-chest', model: 'chest', x: 48.8, z: -11.8, rotY: 0.4 },
  { id: 'kingdom-chest-bridge', model: 'chest', x: 43.0, z: -14.5, rotY: -0.6 },
  { id: 'kingdom-chest', model: 'chest', x: 44.0, z: -28.0, rotY: 0.9 },
  { id: 'cart-bridge', model: 'cart', x: 15.8, z: 14.6, rotY: 2.2 },
  { id: 'fence-1', model: 'fence', x: -18.2, z: -0.6, rotY: Math.PI / 2 },
  { id: 'fence-2', model: 'fence', x: -18.2, z: 1.4, rotY: Math.PI / 2 },
  { id: 'fence-3', model: 'fence', x: -18.2, z: 3.4, rotY: Math.PI / 2 },
  { id: 'fence-4', model: 'fence', x: -18.2, z: 5.4, rotY: Math.PI / 2 },
  { id: 'fence-5', model: 'fence', x: 2.6, z: 15.8, rotY: 0.05 },
  { id: 'fence-6', model: 'fence', x: 3.6, z: 16.4, rotY: -0.05 },
  { id: 'fence-7', model: 'fence', x: -10.6, z: 13.6, rotY: 1.2 },
  { id: 'fence-8', model: 'fence', x: -21.5, z: 14.8, rotY: 1.3 },
  { id: 'fence-9', model: 'fence', x: 20.6, z: 12.6, rotY: 1.9 },
  { id: 'fence-10', model: 'fence', x: 18.8, z: 14.2, rotY: 2.2 },
  { id: 'rock-1', model: 'rock', x: -9.5, z: 8.6, rotY: 0.4, scale: 1.1 },
  { id: 'rock-2', model: 'rock', x: -6.2, z: 9.0, rotY: 1.2, scale: 0.9 },
  { id: 'rock-3', model: 'rock', x: -13.2, z: 1.8, rotY: 2.1, scale: 1.0 },
  { id: 'rock-4', model: 'rock', x: 16.2, z: 11.4, rotY: 0.7, scale: 1.2 },
  { id: 'rock-5', model: 'rock', x: -13.8, z: 12.4, rotY: 1.9, scale: 0.8 },
  { id: 'bridge', model: 'bridge', x: BRIDGE.x, z: BRIDGE.z, rotY: BRIDGE.rotY, y: 0 },
  // ── Skill Sanctuary (east-cliff plateau) ──
  { id: 'sanctuary-altar', model: 'sanctuary_altar', x: SANCTUARY_ALTAR.x, z: SANCTUARY_ALTAR.z, rotY: 0 },
  { id: 'sanctuary-arch', model: 'sanctuary_arch', x: SANCTUARY_ARCH.x, z: SANCTUARY_ARCH.z, rotY: SANCTUARY_ARCH.rotY },
  { id: 'sanctuary-hut', model: 'sanctuary_hut', x: SANCTUARY_HUT.x, z: SANCTUARY_HUT.z, rotY: SANCTUARY_HUT.rotY },
  { id: 'sanctuary-spring', model: 'sanctuary_spring', x: SANCTUARY_SPRING.x, z: SANCTUARY_SPRING.z, rotY: 0.4 },
  { id: 'sanctuary-stair', model: 'sanctuary_stair', x: SANCTUARY.x, z: SANCTUARY.z, rotY: 0, y: SANCTUARY.y },
  ...SANCTUARY_RUNES.map((r, i) => ({
    id: r.id,
    model: ['sanctuary_rune_stone', 'sanctuary_rune_stone_b', 'sanctuary_rune_stone_c'][i % 3],
    x: r.x,
    z: r.z,
    rotY: -r.angle + Math.PI / 2,
    scale: [1.0, 0.96, 1.06][i % 3],
  })),
  ...[45, 135, 225, 315].map((deg, i) => {
    const a = (deg * Math.PI) / 180;
    return { id: `sanctuary-lantern-${i}`, model: 'sanctuary_lantern', x: SANCTUARY.x + Math.cos(a) * 8.7, z: SANCTUARY.z + Math.sin(a) * 8.7, rotY: -a };
  }),
  ...[-1, 1].map((side) => ({ id: `sanctuary-banner-${side}`, model: 'banner_teal', x: SANCTUARY_ARCH.x - 0.6, z: SANCTUARY_ARCH.z + side * 3.6, rotY: SANCTUARY_ARCH.rotY })),
  ...Array.from({ length: 12 }, (_, i) => i)
    .filter((i) => {
      const a = (i / 12) * Math.PI * 2 + 0.26;
      const bridgeA = Math.atan2(KINGDOM_BRIDGE.az - SANCTUARY.z, KINGDOM_BRIDGE.ax - SANCTUARY.x);
      const d = Math.atan2(Math.sin(a - bridgeA), Math.cos(a - bridgeA));
      return !(Math.abs(Math.sin(a)) < 0.2 && Math.cos(a) < 0) && Math.abs(d) > 0.32;
    })
    .map((i) => {
      const a = (i / 12) * Math.PI * 2 + 0.26;
      const r = SANCTUARY.terraceR + 0.5;
      return { id: `sanctuary-rim-${i}`, model: 'sanctuary_rim_stone', x: SANCTUARY.x + Math.cos(a) * r, z: SANCTUARY.z + Math.sin(a) * r, rotY: -a };
    }),
  // ── Project Kingdom (north plateau) ──
  { id: 'kingdom-gate', model: 'kingdom_gate', x: KINGDOM_GATE.x, z: KINGDOM_GATE.z, rotY: KINGDOM_GATE.rotY, y: KINGDOM.y },
  { id: 'kingdom-hall', model: 'kingdom_hall', x: KINGDOM_HALL.x, z: KINGDOM_HALL.z, rotY: KINGDOM_HALL.rotY, y: 21.42 },
  ...KINGDOM_PAVILIONS.map((p) => ({ id: p.id, model: 'kingdom_pavilion', x: p.x, z: p.z, rotY: p.rotY, y: KINGDOM.y })),
  { id: 'kingdom-lookout', model: 'kingdom_lookout', x: KINGDOM_LOOKOUT.x, z: KINGDOM_LOOKOUT.z, rotY: 2.61, y: KINGDOM.y },
  { id: 'kingdom-terrace', model: 'kingdom_terrace', x: (KINGDOM_TERRACE.x0 + KINGDOM_TERRACE.x1) / 2, z: (KINGDOM_TERRACE.z0 + KINGDOM_TERRACE.z1) / 2, rotY: 0, y: KINGDOM.y },
  { id: 'kingdom-bridge', model: 'kingdom_bridge', x: KINGDOM_BRIDGE.ax, z: KINGDOM_BRIDGE.az, rotY: Math.atan2(KINGDOM_BRIDGE.bx - KINGDOM_BRIDGE.ax, KINGDOM_BRIDGE.bz - KINGDOM_BRIDGE.az), y: KINGDOM_BRIDGE.ay },
  { id: 'journey-tower', model: 'journey_tower', x: JOURNEY_TOWER.x, z: JOURNEY_TOWER.z, rotY: 0.3, y: 0 },
  ...[40.5, 49.5, 58.5, 67.5, 76.5, 103.5, 112.5, 121.5, 130.5, 139.5].map((deg, i) => {
    const a = (deg * Math.PI) / 180;
    return { id: `kingdom-wall-${i}`, model: 'kingdom_wall', x: KINGDOM.x + Math.cos(a) * 15.0, z: KINGDOM.z + Math.sin(a) * 15.0, rotY: a + Math.PI / 2, y: KINGDOM.y };
  }),
  ...[34, 146].map((deg, i) => {
    const a = (deg * Math.PI) / 180;
    return { id: `kingdom-tower-${i}`, model: 'kingdom_tower', x: KINGDOM.x + Math.cos(a) * 15.0, z: KINGDOM.z + Math.sin(a) * 15.0, rotY: 0, y: KINGDOM.y };
  }),
  ...[150, 160, 170, 180, 190, 200, 330, 340, 350, 0, 10, 20, 30].map((deg, i) => {
    const a = (deg * Math.PI) / 180;
    return { id: `kingdom-parapet-${i}`, model: 'kingdom_parapet', x: KINGDOM.x + Math.cos(a) * 15.2, z: KINGDOM.z + Math.sin(a) * 15.2, rotY: a + Math.PI / 2, y: KINGDOM.y };
  }),
  ...KINGDOM_BANNERS.map((b) => ({ id: b.id, model: 'kingdom_banner_pole', x: b.x, z: b.z, rotY: b.rotY, y: kingdomPropY(b.x, b.z) })),
  { id: 'kingdom-standard', model: 'kingdom_standard', x: KINGDOM_STANDARD.x, z: KINGDOM_STANDARD.z, rotY: KINGDOM_STANDARD.rotY, y: kingdomPropY(KINGDOM_STANDARD.x, KINGDOM_STANDARD.z) },
  ...KINGDOM_TORCHES.map(([x, z], i) => ({ id: `kingdom-torch-${i}`, model: 'kingdom_torch', x, z, rotY: 0, y: kingdomPropY(x, z) })),
];

/** Painted pixel-art tree billboards (public/art/trees.png, 4x2 cells of 128x192). */
export const V3_TREES: V3Tree[] = [
  { id: 't-left-a', cell: [0, 0], x: -9.2, z: 6.2, scale: 1.2 },
  { id: 't-left-willow', cell: [0, 1], x: -13.6, z: 2.2, scale: 0.95, flip: true },
  { id: 't-left-b', cell: [1, 0], x: -14.6, z: -5.6, scale: 1.0 },
  { id: 't-left-c', cell: [2, 0], x: -12.6, z: 10.6, scale: 0.85, flip: true },
  { id: 't-left-pine', cell: [1, 1], x: -17.6, z: -1.6, scale: 1.05 },
  { id: 't-left-pine2', cell: [2, 1], x: -19.6, z: 8.6, scale: 0.95 },
  { id: 't-left-b2', cell: [1, 0], x: -16.8, z: 3.6, scale: 1.1, flip: true },
  { id: 't-left-pine3', cell: [1, 1], x: -15.8, z: 9.2, scale: 1.0 },
  { id: 't-inn-b', cell: [1, 0], x: 12.8, z: -12.0, scale: 1.05 },
  { id: 't-north-pine', cell: [1, 1], x: 6.4, z: -14.2, scale: 1.1 },
  { id: 't-north-pine2', cell: [2, 1], x: -8.4, z: -13.4, scale: 1.1 },
  { id: 't-east-c', cell: [2, 0], x: 16.6, z: -6.6, scale: 1.0, flip: true },
  { id: 't-east-pine', cell: [1, 1], x: 20.4, z: -2.4, scale: 1.05 },
  { id: 't-pine-4', cell: [2, 1], x: 17.2, z: -17.2, scale: 1.15 },
  { id: 't-pine-5', cell: [1, 1], x: 21.5, z: -9.0, scale: 1.1 },
  { id: 't-pine-6', cell: [2, 1], x: 25.5, z: -12.5, scale: 1.2 },
  { id: 't-pine-7', cell: [1, 1], x: 28.5, z: -14.5, scale: 1.25 },
  { id: 't-pine-8', cell: [2, 1], x: -14.4, z: -15.2, scale: 1.05 },
  { id: 't-pine-9', cell: [1, 1], x: -22.2, z: -4.2, scale: 1.1 },
  { id: 't-pine-10', cell: [2, 1], x: -23.0, z: 6.2, scale: 1.0 },
  { id: 't-pine-11', cell: [1, 1], x: -20.4, z: -12.2, scale: 1.15 },
  { id: 't-hill-1', cell: [1, 1], x: -16.5, z: -23.5, scale: 1.3 },
  { id: 't-hill-2', cell: [0, 0], x: -10.5, z: -27.5, scale: 1.1 },
  { id: 't-hill-3', cell: [2, 1], x: -3.5, z: -25.5, scale: 1.35 },
  { id: 't-hill-4', cell: [1, 0], x: 3.5, z: -29.5, scale: 1.15 },
  { id: 't-hill-5', cell: [1, 1], x: 10.5, z: -24.0, scale: 1.25 },
  { id: 't-hill-6', cell: [2, 0], x: 16.5, z: -28.5, scale: 1.1 },
  { id: 't-hill-7', cell: [2, 1], x: -6.5, z: -21.5, scale: 1.15 },
  { id: 't-hill-8', cell: [0, 0], x: 0.5, z: -23.0, scale: 1.05, flip: true },
  { id: 't-hill-9', cell: [1, 1], x: 7.5, z: -20.5, scale: 1.1 },
  { id: 't-hill-10', cell: [2, 0], x: 13.5, z: -22.5, scale: 1.0 },
  { id: 't-hill-11', cell: [1, 0], x: -13.5, z: -19.5, scale: 1.05 },
  { id: 'b-8', cell: [3, 1], x: -3.5, z: -17.5, scale: 0.7 },
  { id: 'b-9', cell: [3, 1], x: 9.5, z: -17.0, scale: 0.66, flip: true },
  { id: 'b-10', cell: [3, 1], x: -15.5, z: -11.5, scale: 0.7 },
  { id: 't-fg-right', cell: [3, 0], x: -8.6, z: 13.6, scale: 0.8 },
  { id: 't-fg-left', cell: [0, 0], x: -11.8, z: 14.6, scale: 0.8, flip: true },
  { id: 'b-1', cell: [3, 1], x: -6.8, z: 6.4, scale: 0.62 },
  { id: 'b-2', cell: [3, 1], x: 8.2, z: 7.6, scale: 0.58, flip: true },
  { id: 'b-3', cell: [3, 1], x: -12.4, z: 4.4, scale: 0.66 },
  { id: 'b-4', cell: [3, 1], x: 10.8, z: -2.8, scale: 0.6 },
  { id: 'b-5', cell: [3, 1], x: 2.6, z: -8.6, scale: 0.56, flip: true },
  { id: 'b-6', cell: [3, 1], x: -4.8, z: -11.2, scale: 0.62 },
  { id: 'b-7', cell: [3, 1], x: 13.8, z: 4.6, scale: 0.6 },
  // ── Skill Sanctuary plateau ──
  { id: 'san-t1', cell: [1, 1], x: 33.0, z: -13.0, scale: 1.15 },
  { id: 'san-t2', cell: [2, 1], x: 40.0, z: -13.5, scale: 1.05 },
  { id: 'san-t3', cell: [1, 1], x: 57.2, z: 4.8, scale: 1.2 },
  { id: 'san-t4', cell: [1, 1], x: 54.7, z: 9.0, scale: 0.9, flip: true },
  { id: 'san-t5', cell: [2, 1], x: 56.1, z: 7.0, scale: 0.95 },
  { id: 'san-t6', cell: [2, 1], x: 53.6, z: -11.8, scale: 0.9 },
  { id: 'san-t7', cell: [1, 1], x: 54.0, z: -13.0, scale: 0.9, flip: true },
  { id: 'san-t8', cell: [2, 0], x: 55.0, z: -10.5, scale: 0.95 },
  { id: 'san-b1', cell: [3, 1], x: 36.4, z: 8.6, scale: 0.62 },
  { id: 'san-b2', cell: [3, 1], x: 36.2, z: -6.2, scale: 0.6, flip: true },
  { id: 'san-b3', cell: [3, 1], x: 47.0, z: -11.4, scale: 0.64 },
  // ── Project Kingdom plateau ──
  { id: 'kin-t1', cell: [1, 1], x: 52.6, z: -36.2, scale: 1.15 },
  { id: 'kin-t2', cell: [2, 1], x: 50.8, z: -44.6, scale: 1.05, flip: true },
  { id: 'kin-t3', cell: [0, 0], x: 45.6, z: -53.6, scale: 1.0 },
  { id: 'kin-t4', cell: [1, 1], x: 31.8, z: -53.4, scale: 1.1 },
  { id: 'kin-t5', cell: [2, 1], x: 24.4, z: -43.4, scale: 1.05 },
  { id: 'kin-t6', cell: [0, 0], x: 24.6, z: -34.6, scale: 0.95, flip: true },
  { id: 'kin-b1', cell: [3, 1], x: 33.5, z: -53.4, scale: 0.6 },
  { id: 'kin-b2', cell: [3, 1], x: 48.6, z: -41.0, scale: 0.62, flip: true },
];

export const V3_COLLIDERS: V3Collider[] = [
  { x: -2.2, z: -0.9, r: 2.35 },
  { x: 5.6, z: -9.2, r: 2.7 },
  { x: 7.59, z: -7.55, r: 2.5 },
  { x: 3.61, z: -10.85, r: 2.5 },
  { x: -11.8, z: -4.2, r: 2.9 },
  { x: -11.0, z: -5.0, r: 2.2 },
  { x: -12.6, z: -3.4, r: 2.2 },
  { x: -10.6, z: -8.4, r: 2.1 },
  { x: -6.4, z: 3.6, r: 1.25 },
  { x: -3.8, z: 5.2, r: 0.35 },
  { x: -7.2, z: -1.4, r: 0.65 },
  { x: -0.2, z: -1.6, r: 0.32 },
  { x: 5.1, z: -4.2, r: 0.32 },
  { x: 11.6, z: 5.6, r: 0.32 },
  { x: 1.6, z: 12.0, r: 0.32 },
  { x: 3.6, z: 1.4, r: 0.28 },
  { x: 8.8, z: -1.8, r: 0.28 },
  { x: 13.8, z: 13.0, r: 0.28 },
  { x: -12.8, z: 15.8, r: 0.28 },
  { x: -10.8, z: 3.8, r: 0.95 },
  { x: 5.0, z: -2.8, r: 0.95 },
  { x: -12.0, z: 6.8, r: 0.95 },
  { x: 0.6, z: -5.4, r: 0.75 },
  { x: -5.4, z: 0.6, r: 0.75 },
  { x: -4.6, z: -10.4, r: 0.85 },
  { x: -9.8, z: 15.4, r: 0.65 },
  { x: 15.8, z: 14.6, r: 1.35 },
  { x: 2.6, z: 15.8, r: 0.9 },
  { x: 3.6, z: 16.4, r: 0.9 },
  { x: -10.6, z: 13.6, r: 0.9 },
  { x: -9.5, z: 8.6, r: 0.9 },
  { x: -6.2, z: 9.0, r: 0.75 },
  { x: -13.2, z: 1.8, r: 0.85 },
  { x: 16.2, z: 11.4, r: 1.0 },
  { x: -13.8, z: 12.4, r: 0.7 },
  ...V3_TREES.map((t) => ({ x: t.x, z: t.z, r: (t.cell[0] === 3 && t.cell[1] === 1 ? 0.42 : 0.5) * t.scale })),
  // ── Skill Sanctuary ──
  { x: SANCTUARY_ALTAR.x, z: SANCTUARY_ALTAR.z, r: 2.7 },
  { x: SANCTUARY_ARCH.x + 0.18, z: SANCTUARY_ARCH.z + 2.29, r: 0.85 },
  { x: SANCTUARY_ARCH.x - 0.18, z: SANCTUARY_ARCH.z - 2.29, r: 0.85 },
  { x: SANCTUARY_HUT.x, z: SANCTUARY_HUT.z, r: 2.95 },
  { x: SANCTUARY_SPRING.x, z: SANCTUARY_SPRING.z, r: 1.75 },
  ...SANCTUARY_RUNES.map((r) => ({ x: r.x, z: r.z, r: 0.78 })),
  ...[45, 135, 225, 315].map((deg) => {
    const a = (deg * Math.PI) / 180;
    return { x: SANCTUARY.x + Math.cos(a) * 8.7, z: SANCTUARY.z + Math.sin(a) * 8.7, r: 0.34 };
  }),
  ...Array.from({ length: 12 }, (_, i) => i)
    .filter((i) => {
      const a = (i / 12) * Math.PI * 2 + 0.26;
      const bridgeA = Math.atan2(KINGDOM_BRIDGE.az - SANCTUARY.z, KINGDOM_BRIDGE.ax - SANCTUARY.x);
      const d = Math.atan2(Math.sin(a - bridgeA), Math.cos(a - bridgeA));
      return !(Math.abs(Math.sin(a)) < 0.2 && Math.cos(a) < 0) && Math.abs(d) > 0.32;
    })
    .map((i) => {
      const a = (i / 12) * Math.PI * 2 + 0.26;
      const r = SANCTUARY.terraceR + 0.5;
      return { x: SANCTUARY.x + Math.cos(a) * r, z: SANCTUARY.z + Math.sin(a) * r, r: 0.72 };
    }),
  // ── Project Kingdom ──
  { x: KINGDOM_GATE.x - 2.5, z: KINGDOM_GATE.z, r: 1.5 },
  { x: KINGDOM_GATE.x + 2.5, z: KINGDOM_GATE.z, r: 1.5 },
  ...[40.5, 49.5, 58.5, 67.5, 76.5, 103.5, 112.5, 121.5, 130.5, 139.5].map((deg) => {
    const a = (deg * Math.PI) / 180;
    return { x: KINGDOM.x + Math.cos(a) * 15.0, z: KINGDOM.z + Math.sin(a) * 15.0, r: 1.25 };
  }),
  ...[34, 146].map((deg) => {
    const a = (deg * Math.PI) / 180;
    return { x: KINGDOM.x + Math.cos(a) * 15.0, z: KINGDOM.z + Math.sin(a) * 15.0, r: 1.7 };
  }),
  ...[33.6, 36.5, 39.5, 42.4].map((x) => ({ x, z: -47.5, r: 2.9 })),
  ...[33.6, 38, 42.4].map((x) => ({ x, z: -50.0, r: 2.4 })),
  { x: KINGDOM.x, z: -43.6, r: 2.5 },
  { x: KINGDOM.x - 6.3, z: -44.1, r: 1.5 },
  { x: KINGDOM.x + 6.3, z: -44.1, r: 1.5 },
  ...KINGDOM_PAVILIONS.map((p) => ({ x: p.x, z: p.z, r: 2.35 })),
  { x: KINGDOM_LOOKOUT.x + 1.2, z: KINGDOM_LOOKOUT.z - 2.1, r: 0.5 },
  { x: KINGDOM_LOOKOUT.x, z: KINGDOM_LOOKOUT.z - 2.4, r: 0.5 },
  { x: KINGDOM_LOOKOUT.x - 1.2, z: KINGDOM_LOOKOUT.z - 2.1, r: 0.5 },
  { x: KINGDOM_LOOKOUT.x, z: KINGDOM_LOOKOUT.z, r: 0.55 },
  { x: KINGDOM_LOOKOUT.x - 0.8, z: KINGDOM_LOOKOUT.z + 1.4, r: 0.5 },
  ...KINGDOM_BANNERS.map((b) => ({ x: b.x, z: b.z, r: 0.32 })),
  { x: KINGDOM_STANDARD.x, z: KINGDOM_STANDARD.z, r: 0.55 },
  ...[
    [30.6, -26.8],
    [45.4, -26.8],
    [30.6, -36.4],
    [45.4, -36.4],
    [30.8, -37.2],
    [45.2, -37.2],
    [36.2, -42.4],
    [39.8, -42.4],
  ].map(([x, z]) => ({ x, z, r: 0.28 })),
];

export const V3_NPCS: V3Npc[] = [
  { id: 'elder', character: 'elder', name: 'Village Elder', x: -3.6, z: 1.8, facing: 0, night: { x: -8.0, z: -5.0 } },
  { id: 'child', character: 'child', name: 'Village Child', x: -5.6, z: 2.8, facing: Math.PI / 2, night: { x: -7.0, z: -3.4 } },
  { id: 'keeper', character: 'keeper', name: 'Innkeeper', x: 3.4, z: -6.0, facing: 0, night: { x: 4.6, z: -7.0 } },
  { id: 'herald', character: 'herald', name: 'Bridge Herald', x: 7.8, z: 4.0, facing: -Math.PI / 2, night: { x: 7.0, z: 5.2 } },
  { id: 'keeper-sanctuary', character: 'keeper', name: SANCTUARY_KEEPER.name, x: SANCTUARY_KEEPER.x, z: SANCTUARY_KEEPER.z, facing: -2.4 },
  { id: 'kingdom-herald', character: KINGDOM_HERALD.character, name: KINGDOM_HERALD.name, x: KINGDOM_HERALD.x, z: KINGDOM_HERALD.z, facing: -2.4 },
  { id: 'stranger', character: 'stranger', name: 'The Night Stranger', x: NIGHT_STRANGER.x, z: NIGHT_STRANGER.z, facing: 0.4, nightOnly: true },
];

export const V3_INTERACTABLES: V3Interactable[] = [
  { id: 'bell', kind: 'bell', label: 'Ring the village bell', x: -2.2, z: 0.4, r: 2.9 },
  { id: 'well', kind: 'well', label: 'Draw from the well', x: -6.4, z: 4.9, r: 2.0 },
  {
    id: 'sign',
    kind: 'sign',
    label: 'Read the signpost',
    x: -3.4,
    z: 5.9,
    r: 1.9,
    title: 'Village Green',
    body: 'The bell pavilion, the inn and the elder’s house ring the green. The bridge south leads to the overlook and the cloud sea.',
  },
  {
    id: 'elder',
    kind: 'npc',
    label: 'Talk to the Village Elder',
    x: -3.6,
    z: 1.8,
    r: 2.1,
    title: 'Village Elder',
    body: 'The bell remembers every hand that rings it. Ring it once for the village, and once for whoever is still walking home.',
    npc: 'elder',
  },
  {
    id: 'keeper',
    kind: 'npc',
    label: 'Talk to the Innkeeper',
    x: 3.4,
    z: -6.0,
    r: 2.1,
    title: 'Innkeeper',
    body: 'The hearth is lit and the kettle is on. Sit a while — the green looks best when the lamps come on.',
    npc: 'keeper',
  },
  {
    id: 'child',
    kind: 'npc',
    label: 'Talk to the Village Child',
    x: -5.6,
    z: 2.8,
    r: 1.9,
    title: 'Village Child',
    body: 'I can hear the bell all the way from the well! One day I’ll climb the tower and ring it myself.',
    npc: 'child',
  },
  ...SANCTUARY_INTERACTABLES.map((it) => {
    const base = { id: it.id, label: it.label, x: it.x, z: it.z, r: it.radius, title: it.title, body: it.body };
    if (it.kind === 'rune') return { ...base, kind: 'rune' as const };
    if (it.kind === 'npc') {
      return {
        ...base,
        kind: 'npc' as const,
        npc: 'keeper-sanctuary',
        body: `${it.body} The three song-crystals stand behind my hut — touch them in the order the constellation shows.`,
      };
    }
    return { ...base, kind: 'plaque' as const };
  }),
  ...KINGDOM_INTERACTABLES.map((it) => {
    const base = { id: it.id, label: it.label, x: it.x, z: it.z, r: it.radius, title: it.title, body: it.body };
    if (it.kind === 'pavilion') return { ...base, kind: 'pavilion' as const };
    if (it.kind === 'npc') return { ...base, kind: 'npc' as const, npc: 'kingdom-herald' };
    return { ...base, kind: 'plaque' as const };
  }),
  ...CHESTS.map((c) => ({ id: c.id, kind: 'chest' as const, label: 'Open the chest', x: c.x, z: c.z, r: 2.4, title: c.name })),
  ...WAYSTONES.map((w) => ({ id: w.id, kind: 'waystone' as const, label: 'Touch the waystone', x: w.x, z: w.z, r: 2.4, title: w.name })),
  ...CRYSTALS.map((c) => ({ id: c.id, kind: 'crystal' as const, label: 'Touch the crystal', x: c.x, z: c.z, r: 2.0, title: 'Keeper’s Song crystal' })),
  {
    id: 'night-stranger',
    kind: 'stranger' as const,
    label: 'Talk to the stranger',
    x: NIGHT_STRANGER.x,
    z: NIGHT_STRANGER.z,
    r: NIGHT_STRANGER.r,
    title: 'The Night Stranger',
    body: '“I only come out when the lamps are lit. The island keeps a different face after dark — quieter, and a little more honest. Here — I have carried this journal long enough. The last line is the one that matters: the beacon shows the way to those who wait for it.”',
    npc: 'stranger',
    nightOnly: true,
  },
];

export function v3GroundY(x: number, z: number): number {
  return terrainHeight(x, z);
}

const NAV_COLLIDERS: Collider[] = V3_COLLIDERS.map((c) => ({ type: 'circle' as const, x: c.x, z: c.z, r: c.r }));
let navGrid: NavGrid | null = null;

/** Height-aware nav grid (M2 system) built from the V3 colliders. */
export function v3NavGrid(): NavGrid {
  if (!navGrid) navGrid = buildNavGrid(NAV_COLLIDERS);
  return navGrid;
}

/** True when a point is walkable on the island (terrain slope, cliffs, stream, structures, colliders). */
export function v3Walkable(x: number, z: number): boolean {
  return isWalkablePoint(x, z, NAV_COLLIDERS);
}

/** Walk height including the village bridge, overlook deck and the sanctuary stair. */
export function v3WalkHeight(x: number, z: number): number {
  return walkHeight(x, z);
}

export function v3FindPath(from: { x: number; z: number }, to: { x: number; z: number }): { x: number; z: number }[] {
  return findPath(from, to, v3NavGrid());
}

export { inSanctuary, inKingdom, onKingdomBridge, kingdomStructureHeight };

/** District under the traveler: village, sanctuary, cliff stair, gorge bridge or kingdom. */
export function v3District(x: number, z: number): V2District {
  if (inKingdom(x, z)) return 'kingdom';
  if (onKingdomBridge(x, z)) return 'bridge';
  if (inSanctuary(x, z)) return 'sanctuary';
  if (sanctuaryStructureHeight(x, z) !== null) return 'stair';
  return 'village';
}

export function v3NearestInteractable(x: number, z: number, night = true): V3Interactable | null {
  let best: V3Interactable | null = null;
  let bestD = Infinity;
  for (const it of V3_INTERACTABLES) {
    if (it.nightOnly && !night) continue;
    const live = it.kind === 'npc' && it.npc ? v3NpcPos[it.npc] : undefined;
    const ix = live ? live.x : it.x;
    const iz = live ? live.z : it.z;
    const d = Math.hypot(x - ix, z - iz);
    if (d <= it.r && d < bestD) {
      best = it;
      bestD = d;
    }
  }
  return best;
}
