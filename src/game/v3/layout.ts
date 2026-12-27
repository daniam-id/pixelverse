import { nearestStream, terrainHeight } from '@/game/world/terrain';

export interface V3Placement {
  id: string;
  model: string;
  x: number;
  z: number;
  rotY: number;
  scale?: number;
}

export interface V3Collider {
  x: number;
  z: number;
  r: number;
}

export interface V3Interactable {
  id: string;
  kind: 'bell' | 'well' | 'sign' | 'npc' | 'chest';
  label: string;
  x: number;
  z: number;
  r: number;
  title?: string;
  body?: string;
  npc?: string;
}

export interface V3Npc {
  id: string;
  character: string;
  name: string;
  x: number;
  z: number;
  facing: number;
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
  position: [11.4, 10.8, 16.8] as [number, number, number],
  target: [-1.7, 4.5, -2.7] as [number, number, number],
  fov: 38,
};

export const V3_PLAYER_START = { x: 1.4, z: 0.6, facing: 0 };
export const V3_BRIDGE = { x: 4.6, z: 4.4 };

/** Handcrafted 3D set placements (trees are painted billboards, see V3_TREES). */
export const V3_PLACEMENTS: V3Placement[] = [
  { id: 'bell-pavilion', model: 'bell_pavilion', x: -2.2, z: -0.9, rotY: 0.25 },
  { id: 'inn', model: 'inn', x: 5.6, z: -9.2, rotY: -0.69 },
  { id: 'elders-house', model: 'elders_house', x: -11.8, z: -4.2, rotY: 0.85 },
  { id: 'stone-tower', model: 'stone_tower', x: -10.6, z: -8.4, rotY: 0.3 },
  { id: 'well', model: 'well', x: -6.4, z: 3.6, rotY: 0.3 },
  { id: 'signpost', model: 'signpost', x: -0.6, z: 3.6, rotY: 0.4 },
  { id: 'runestone', model: 'runestone', x: -7.2, z: -1.4, rotY: 0.5 },
  { id: 'lamp-green', model: 'lamp_post', x: -0.2, z: -1.6, rotY: -0.4 },
  { id: 'lamp-inn', model: 'lamp_post', x: 5.1, z: -4.2, rotY: 0.9 },
  { id: 'lamp-bridge', model: 'lamp_post', x: 9.0, z: 5.0, rotY: 2.4 },
  { id: 'lamp-overlook', model: 'lamp_post', x: 1.6, z: 12.0, rotY: 0.2 },
  { id: 'banner-green', model: 'banner_red', x: 3.6, z: 1.4, rotY: 0.5 },
  { id: 'banner-inn', model: 'banner_teal', x: 8.8, z: -1.8, rotY: -0.4 },
  { id: 'banner-bridge', model: 'banner_red', x: 13.8, z: 13.0, rotY: 1.0 },
  { id: 'banner-overlook', model: 'banner_teal', x: -12.8, z: 15.8, rotY: 0.2 },
  { id: 'flowerbed-2', model: 'flowerbed', x: -10.8, z: 3.8, rotY: 1.5 },
  { id: 'flowerbed-3', model: 'flowerbed', x: 5.0, z: -2.8, rotY: 0.05 },
  { id: 'flowerbed-4', model: 'flowerbed', x: -12.0, z: 6.8, rotY: 1.5 },
  { id: 'bench-green', model: 'bench', x: 0.6, z: -5.4, rotY: -Math.PI / 2 },
  { id: 'bench-green2', model: 'bench', x: -5.4, z: 0.6, rotY: 1.3 },
  { id: 'barrels-inn', model: 'barrels_crates', x: -4.6, z: -10.4, rotY: 0.4 },
  { id: 'chest-overlook', model: 'chest', x: -9.8, z: 15.4, rotY: 0.5 },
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
  { id: 't-fg-right', cell: [3, 0], x: 13.8, z: 13.4, scale: 0.8 },
  { id: 't-fg-left', cell: [0, 0], x: -11.8, z: 14.6, scale: 0.8, flip: true },
  { id: 'b-1', cell: [3, 1], x: -6.8, z: 6.4, scale: 0.62 },
  { id: 'b-2', cell: [3, 1], x: 8.2, z: 7.6, scale: 0.58, flip: true },
  { id: 'b-3', cell: [3, 1], x: -12.4, z: 4.4, scale: 0.66 },
  { id: 'b-4', cell: [3, 1], x: 10.8, z: -2.8, scale: 0.6 },
  { id: 'b-5', cell: [3, 1], x: 2.6, z: -8.6, scale: 0.56, flip: true },
  { id: 'b-6', cell: [3, 1], x: -4.8, z: -11.2, scale: 0.62 },
  { id: 'b-7', cell: [3, 1], x: 13.8, z: 4.6, scale: 0.6 },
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
  { x: -0.6, z: 3.6, r: 0.35 },
  { x: -7.2, z: -1.4, r: 0.65 },
  { x: -0.2, z: -1.6, r: 0.32 },
  { x: 5.1, z: -4.2, r: 0.32 },
  { x: 9.0, z: 5.0, r: 0.32 },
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
];

export const V3_NPCS: V3Npc[] = [
  { id: 'elder', character: 'elder', name: 'Village Elder', x: -3.4, z: -2.2, facing: 0 },
  { id: 'child', character: 'child', name: 'Village Child', x: -5.6, z: 2.8, facing: Math.PI / 2 },
  { id: 'keeper', character: 'keeper', name: 'Innkeeper', x: 3.4, z: -6.0, facing: 0 },
  { id: 'herald', character: 'herald', name: 'Bridge Herald', x: 7.4, z: 6.6, facing: -Math.PI / 2 },
];

export const V3_INTERACTABLES: V3Interactable[] = [
  { id: 'bell', kind: 'bell', label: 'Ring the village bell', x: -2.2, z: 0.4, r: 2.9 },
  { id: 'well', kind: 'well', label: 'Draw from the well', x: -6.4, z: 4.9, r: 2.0 },
  {
    id: 'sign',
    kind: 'sign',
    label: 'Read the signpost',
    x: -0.6,
    z: 4.3,
    r: 1.9,
    title: 'Village Green',
    body: 'The bell pavilion, the inn and the elder’s house ring the green. The bridge south leads to the overlook and the cloud sea.',
  },
  {
    id: 'elder',
    kind: 'npc',
    label: 'Talk to the Village Elder',
    x: -3.4,
    z: -2.2,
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
];

export function v3GroundY(x: number, z: number): number {
  return terrainHeight(x, z);
}

/** True when a point is inside the playable green (bounds, colliders, stream). */
export function v3Walkable(x: number, z: number, radius = 0.34): boolean {
  if (x < -16.5 || x > 14.5 || z < -13.5 || z > 16.8) return false;
  for (const c of V3_COLLIDERS) {
    const dx = x - c.x;
    const dz = z - c.z;
    if (dx * dx + dz * dz < (c.r + radius) * (c.r + radius)) return false;
  }
  const stream = nearestStream(x, z);
  if (stream.dist < 1.05 + radius * 0.5) {
    const bx = x - V3_BRIDGE.x;
    const bz = z - V3_BRIDGE.z;
    if (bx * bx + bz * bz > 1.9 * 1.9) return false;
  }
  return true;
}

export function v3NearestInteractable(x: number, z: number): V3Interactable | null {
  let best: V3Interactable | null = null;
  let bestD = Infinity;
  for (const it of V3_INTERACTABLES) {
    const d = Math.hypot(x - it.x, z - it.z);
    if (d <= it.r && d < bestD) {
      best = it;
      bestD = d;
    }
  }
  return best;
}
