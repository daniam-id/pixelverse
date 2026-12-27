import { nearestStream, terrainHeight } from '@/game/world/terrain';

export interface V2Placement {
  id: string;
  model: string;
  x: number;
  z: number;
  rotY: number;
  scale?: number;
}

export interface V2Collider {
  x: number;
  z: number;
  r: number;
}

export interface V2Interactable {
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

export interface V2Npc {
  id: string;
  character: string;
  name: string;
  x: number;
  z: number;
  facing: number;
}

/** Benchmark framing shared by all three experiments (same location, camera, lighting). */
export const V2_HERO = {
  position: [11.5, 11.0, 17.0] as [number, number, number],
  target: [-1.5, 4.2, -2.8] as [number, number, number],
  fov: 38,
};

export const V2_PLAYER_START = { x: 1.4, z: 0.6, facing: 0 };
export const V2_BRIDGE = { x: 4.6, z: 4.4 };

export const V2_PLACEMENTS: V2Placement[] = [
  // buildings
  { id: 'bell-pavilion', model: 'bell_pavilion', x: -2.2, z: -0.9, rotY: 0.25 },
  { id: 'inn', model: 'inn', x: 5.6, z: -9.2, rotY: -0.69 },
  { id: 'elders-house', model: 'elders_house', x: -9.6, z: -7.6, rotY: 0.8 },
  { id: 'stone-tower', model: 'stone_tower', x: -11.4, z: -5.6, rotY: 0.3 },
  // green props
  { id: 'well', model: 'well', x: -6.4, z: 3.6, rotY: 0.3 },
  { id: 'signpost', model: 'signpost', x: -0.6, z: 3.6, rotY: 0.4 },
  { id: 'runestone', model: 'runestone', x: -7.2, z: -1.4, rotY: 0.5 },
  { id: 'lamp-green', model: 'lamp_post', x: -0.2, z: -1.6, rotY: -0.4 },
  { id: 'lamp-inn', model: 'lamp_post', x: 5.1, z: -4.2, rotY: 0.9 },
  { id: 'lamp-bridge', model: 'lamp_post', x: 9.0, z: 5.0, rotY: 2.4 },
  { id: 'lamp-overlook', model: 'lamp_post', x: 1.6, z: 12.0, rotY: 0.2 },
  { id: 'banner-green', model: 'banner_red', x: 3.6, z: 1.4, rotY: 0.5 },
  { id: 'banner-inn', model: 'banner_teal', x: 8.8, z: -1.8, rotY: -0.4 },
  { id: 'banner-bridge', model: 'banner_red', x: 7.0, z: 9.4, rotY: 1.0 },
  { id: 'banner-overlook', model: 'banner_teal', x: -3.2, z: 16.2, rotY: 0.2 },
  { id: 'flowerbed-2', model: 'flowerbed', x: -10.8, z: 3.8, rotY: 1.5 },
  { id: 'flowerbed-3', model: 'flowerbed', x: 5.0, z: -2.8, rotY: 0.05 },
  { id: 'flowerbed-4', model: 'flowerbed', x: -12.0, z: 6.8, rotY: 1.5 },
  { id: 'bench-green', model: 'bench', x: 0.6, z: -5.4, rotY: -Math.PI / 2 },
  { id: 'bench-green2', model: 'bench', x: -3.2, z: 1.8, rotY: 1.2 },
  { id: 'barrels-inn', model: 'barrels_crates', x: -4.6, z: -10.4, rotY: 0.4 },
  { id: 'chest-overlook', model: 'chest', x: -4.2, z: 15.0, rotY: 0.5 },
  { id: 'cart-bridge', model: 'cart', x: 8.6, z: 11.4, rotY: 2.2 },
  // fences
  { id: 'fence-1', model: 'fence', x: -18.2, z: -0.6, rotY: Math.PI / 2 },
  { id: 'fence-2', model: 'fence', x: -18.2, z: 1.4, rotY: Math.PI / 2 },
  { id: 'fence-3', model: 'fence', x: -18.2, z: 3.4, rotY: Math.PI / 2 },
  { id: 'fence-4', model: 'fence', x: -18.2, z: 5.4, rotY: Math.PI / 2 },
  { id: 'fence-5', model: 'fence', x: 4.0, z: 10.6, rotY: 0.05 },
  { id: 'fence-6', model: 'fence', x: 6.4, z: 12.2, rotY: -0.05 },
  { id: 'fence-7', model: 'fence', x: -10.6, z: 13.6, rotY: 1.2 },
  { id: 'fence-8', model: 'fence', x: -21.5, z: 14.8, rotY: 1.3 },
  { id: 'fence-9', model: 'fence', x: 20.6, z: 12.6, rotY: 1.9 },
  { id: 'fence-10', model: 'fence', x: 18.8, z: 14.2, rotY: 2.2 },
  // trees framing the green
  { id: 'tree-hero', model: 'tree_broad', x: -8.6, z: 5.8, rotY: 0.4, scale: 1.25 },
  { id: 'tree-elder', model: 'tree_broad', x: -14.2, z: -5.2, rotY: 1.1, scale: 1.05 },
  { id: 'tree-inn', model: 'tree_broad', x: 12.8, z: -12.0, rotY: 2.0, scale: 1.1 },
  { id: 'tree-willow-2', model: 'tree_broad', x: 2.4, z: 10.9, rotY: 1.7, scale: 0.78 },
  { id: 'tree-willow-3', model: 'tree_broad', x: 9.0, z: 3.4, rotY: 2.4, scale: 0.9 },
  { id: 'tree-north-1', model: 'tree_broad', x: 6.4, z: -14.2, rotY: 0.8, scale: 1.0 },
  { id: 'tree-north-2', model: 'tree_broad', x: -8.4, z: -13.4, rotY: 1.5, scale: 1.05 },
  { id: 'tree-overlook-e', model: 'tree_broad', x: 8.8, z: 13.0, rotY: 0.2, scale: 0.78 },
  { id: 'tree-overlook-w', model: 'tree_broad', x: -8.2, z: 17.0, rotY: 1.4, scale: 0.9 },
  { id: 'tree-autumn-3', model: 'tree_broad', x: 10.2, z: 15.6, rotY: 0.3, scale: 0.72 },
  { id: 'tree-pine-5', model: 'tree_pine', x: -6.4, z: -16.4, rotY: 1.8, scale: 1.1 },
  { id: 'tree-pine-6', model: 'tree_pine', x: -10.6, z: -18.2, rotY: 0.9, scale: 1.2 },
  { id: 'tree-east-1', model: 'tree_broad', x: 20.4, z: -2.4, rotY: 0.5, scale: 1.0 },
  { id: 'tree-pine-1', model: 'tree_pine', x: 21.5, z: -9.0, rotY: 0.3, scale: 1.1 },
  { id: 'tree-pine-2', model: 'tree_pine', x: 25.5, z: -12.5, rotY: 1.2, scale: 1.25 },
  { id: 'tree-pine-3', model: 'tree_pine', x: 28.5, z: -14.5, rotY: 2.1, scale: 1.3 },
  { id: 'tree-pine-4', model: 'tree_pine', x: 17.2, z: -17.2, rotY: 0.6, scale: 1.15 },
  { id: 'tree-pine-7', model: 'tree_pine', x: -14.4, z: -15.2, rotY: 2.4, scale: 1.1 },
  { id: 'tree-pine-8', model: 'tree_pine', x: -22.2, z: -4.2, rotY: 0.2, scale: 1.15 },
  { id: 'tree-pine-9', model: 'tree_pine', x: -23.0, z: 6.2, rotY: 1.3, scale: 1.0 },
  { id: 'tree-pine-10', model: 'tree_pine', x: -20.4, z: -12.2, rotY: 2.7, scale: 1.2 },
  { id: 'tree-hill-1', model: 'tree_pine', x: -16.5, z: -23.5, rotY: 0.4, scale: 1.35 },
  { id: 'tree-hill-2', model: 'tree_broad', x: -10.5, z: -27.5, rotY: 1.2, scale: 1.15 },
  { id: 'tree-hill-3', model: 'tree_pine', x: -3.5, z: -25.5, rotY: 2.1, scale: 1.4 },
  { id: 'tree-hill-4', model: 'tree_broad', x: 3.5, z: -29.5, rotY: 0.8, scale: 1.2 },
  { id: 'tree-hill-5', model: 'tree_pine', x: 10.5, z: -24.0, rotY: 1.7, scale: 1.3 },
  { id: 'tree-hill-6', model: 'tree_broad', x: 16.5, z: -28.5, rotY: 2.6, scale: 1.15 },
  // rocks
  { id: 'rock-1', model: 'rock', x: -9.5, z: 8.6, rotY: 0.4, scale: 1.1 },
  { id: 'rock-2', model: 'rock', x: 7.6, z: 7.4, rotY: 1.2, scale: 0.9 },
  { id: 'rock-3', model: 'rock', x: -13.2, z: 1.8, rotY: 2.1, scale: 1.0 },
  { id: 'rock-4', model: 'rock', x: 11.2, z: 11.4, rotY: 0.7, scale: 1.2 },
  { id: 'rock-5', model: 'rock', x: 3.0, z: 13.0, rotY: 1.9, scale: 0.8 },
];

export const V2_COLLIDERS: V2Collider[] = [
  { x: -2.2, z: -0.9, r: 2.35 },
  { x: 5.6, z: -9.2, r: 2.7 },
  { x: 7.59, z: -7.55, r: 2.5 },
  { x: 3.61, z: -10.85, r: 2.5 },
  { x: -9.6, z: -7.6, r: 2.9 },
  { x: -8.48, z: -8.75, r: 2.2 },
  { x: -10.72, z: -6.45, r: 2.2 },
  { x: -11.4, z: -5.6, r: 2.1 },
  { x: -6.4, z: 3.6, r: 1.25 },
  { x: -0.6, z: 3.6, r: 0.35 },
  { x: -7.2, z: -1.4, r: 0.65 },
  { x: -0.2, z: -1.6, r: 0.32 },
  { x: 5.1, z: -4.2, r: 0.32 },
  { x: 9.0, z: 5.0, r: 0.32 },
  { x: 1.6, z: 12.0, r: 0.32 },
  { x: 3.6, z: 1.4, r: 0.28 },
  { x: 8.8, z: -1.8, r: 0.28 },
  { x: 7.0, z: 9.4, r: 0.28 },
  { x: -3.2, z: 16.2, r: 0.28 },
  { x: -10.8, z: 3.8, r: 0.95 },
  { x: 5.0, z: -2.8, r: 0.95 },
  { x: -12.0, z: 6.8, r: 0.95 },
  { x: 0.6, z: -5.4, r: 0.75 },
  { x: -3.2, z: 1.8, r: 0.75 },
  { x: -4.6, z: -10.4, r: 0.85 },
  { x: -4.2, z: 15.0, r: 0.65 },
  { x: 8.6, z: 11.4, r: 1.35 },
  { x: 4.0, z: 10.6, r: 0.9 },
  { x: 6.4, z: 12.2, r: 0.9 },
  { x: -10.6, z: 13.6, r: 0.9 },
  { x: -9.5, z: 8.6, r: 0.9 },
  { x: 7.6, z: 7.4, r: 0.75 },
  { x: -13.2, z: 1.8, r: 0.85 },
  { x: 11.2, z: 11.4, r: 1.0 },
  { x: 3.0, z: 13.0, r: 0.7 },
  ...V2_PLACEMENTS.filter((p) => p.model.startsWith('tree_')).map((p) => ({ x: p.x, z: p.z, r: 0.6 * (p.scale ?? 1) })),
];

export const V2_NPCS: V2Npc[] = [
  { id: 'elder', character: 'elder', name: 'Village Elder', x: -3.4, z: -2.2, facing: 0 },
  { id: 'child', character: 'child', name: 'Village Child', x: -5.6, z: 2.8, facing: Math.PI / 2 },
  { id: 'keeper', character: 'keeper', name: 'Innkeeper', x: 3.4, z: -6.0, facing: 0 },
  { id: 'herald', character: 'herald', name: 'Bridge Herald', x: 7.4, z: 6.6, facing: -Math.PI / 2 },
];

export const V2_INTERACTABLES: V2Interactable[] = [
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

export function v2GroundY(x: number, z: number): number {
  return terrainHeight(x, z);
}

/** True when a point is inside the playable green (bounds, colliders, stream). */
export function v2Walkable(x: number, z: number, radius = 0.34): boolean {
  if (x < -16.5 || x > 14.5 || z < -13.5 || z > 16.8) return false;
  for (const c of V2_COLLIDERS) {
    const dx = x - c.x;
    const dz = z - c.z;
    if (dx * dx + dz * dz < (c.r + radius) * (c.r + radius)) return false;
  }
  const stream = nearestStream(x, z);
  if (stream.dist < 1.05 + radius * 0.5) {
    const bx = x - V2_BRIDGE.x;
    const bz = z - V2_BRIDGE.z;
    if (bx * bx + bz * bz > 1.9 * 1.9) return false;
  }
  return true;
}

export function v2NearestInteractable(x: number, z: number): V2Interactable | null {
  let best: V2Interactable | null = null;
  let bestD = Infinity;
  for (const it of V2_INTERACTABLES) {
    const d = Math.hypot(x - it.x, z - it.z);
    if (d <= it.r && d < bestD) {
      best = it;
      bestD = d;
    }
  }
  return best;
}

// ── Experiment A: 2D world layout (960x360 internal pixels, view 640x360) ────

export interface AProp {
  id: string;
  file: string;
  x: number;
  y: number;
  sortY: number;
  ax: number;
  ay: number;
  w: number;
  h: number;
  kind: 'building' | 'prop' | 'tree';
}

export interface AGlow {
  x: number;
  y: number;
  r: number;
  color: string;
  strength: number;
  flicker: number;
}

export interface AWorld {
  worldW: number;
  worldH: number;
  viewW: number;
  viewH: number;
  foreW: number;
  props: AProp[];
  glows: AGlow[];
}

export const A_VIEW = { w: 640, h: 360, worldW: 960, heroCamX: 160 };
export const A_PLAYER_START = { x: 490, y: 338 };
export const A_BOUNDS = { minX: 176, maxX: 926, minY: 258, maxY: 350 };

export interface ABlocker {
  x: number;
  y: number;
  rx: number;
  ry: number;
}

export const A_BLOCKERS: ABlocker[] = [
  { x: 356, y: 252, rx: 46, ry: 16 }, // tower
  { x: 264, y: 274, rx: 72, ry: 18 }, // elder's house
  { x: 634, y: 278, rx: 104, ry: 20 }, // inn
  { x: 482, y: 290, rx: 46, ry: 14 }, // bell pavilion
  { x: 356, y: 306, rx: 22, ry: 10 }, // well
  { x: 422, y: 272, rx: 12, ry: 8 }, // rune stone
  { x: 566, y: 292, rx: 16, ry: 8 }, // barrels
  { x: 320, y: 306, rx: 18, ry: 8 }, // flower bed
  { x: 622, y: 304, rx: 18, ry: 8 }, // flower bed
  { x: 656, y: 318, rx: 16, ry: 7 }, // bench
  { x: 750, y: 322, rx: 12, ry: 7 }, // chest
  { x: 528, y: 320, rx: 7, ry: 5 }, // signpost
  { x: 404, y: 314, rx: 6, ry: 4 }, // lamp
  { x: 590, y: 308, rx: 6, ry: 4 }, // lamp
  { x: 708, y: 296, rx: 6, ry: 4 }, // lamp
  { x: 428, y: 300, rx: 6, ry: 4 }, // banner
  { x: 552, y: 298, rx: 6, ry: 4 }, // banner
  { x: 198, y: 338, rx: 14, ry: 8 }, // tree broad a
  { x: 212, y: 331, rx: 12, ry: 7 }, // tree willow
  { x: 801, y: 300, rx: 14, ry: 8 }, // tree pine b
  { x: 722, y: 320, rx: 12, ry: 7 }, // tree broad b
];

export const A_NPCS: { id: string; character: string; x: number; y: number }[] = [
  { id: 'elder', character: 'elder', x: 456, y: 300 },
  { id: 'child', character: 'child', x: 404, y: 322 },
  { id: 'keeper', character: 'keeper', x: 598, y: 302 },
];

export const A_INTERACTABLES: { id: string; kind: V2Interactable['kind']; label: string; x: number; y: number; r: number; title?: string; body?: string }[] = [
  { id: 'bell', kind: 'bell', label: 'Ring the village bell', x: 482, y: 304, r: 34 },
  { id: 'well', kind: 'well', label: 'Draw from the well', x: 356, y: 314, r: 26 },
  {
    id: 'sign',
    kind: 'sign',
    label: 'Read the signpost',
    x: 528,
    y: 326,
    r: 24,
    title: 'Village Green',
    body: 'The bell pavilion, the inn and the elder’s house ring the green. The bridge south leads to the overlook and the cloud sea.',
  },
  {
    id: 'elder',
    kind: 'npc',
    label: 'Talk to the Village Elder',
    x: 456,
    y: 302,
    r: 28,
    title: 'Village Elder',
    body: 'The bell remembers every hand that rings it. Ring it once for the village, and once for whoever is still walking home.',
  },
  {
    id: 'child',
    kind: 'npc',
    label: 'Talk to the Village Child',
    x: 404,
    y: 324,
    r: 26,
    title: 'Village Child',
    body: 'I can hear the bell all the way from the well! One day I’ll climb the tower and ring it myself.',
  },
  {
    id: 'keeper',
    kind: 'npc',
    label: 'Talk to the Innkeeper',
    x: 598,
    y: 304,
    r: 28,
    title: 'Innkeeper',
    body: 'The hearth is lit and the kettle is on. Sit a while — the green looks best when the lamps come on.',
  },
];

export function aWalkable(x: number, y: number): boolean {
  if (x < A_BOUNDS.minX || x > A_BOUNDS.maxX || y < A_BOUNDS.minY || y > A_BOUNDS.maxY) return false;
  for (const b of A_BLOCKERS) {
    const dx = (x - b.x) / (b.rx + 5);
    const dy = (y - b.y) / (b.ry + 3);
    if (dx * dx + dy * dy < 1) return false;
  }
  return true;
}

export function aNearestInteractable(x: number, y: number) {
  let best: (typeof A_INTERACTABLES)[number] | null = null;
  let bestD = Infinity;
  for (const it of A_INTERACTABLES) {
    const d = Math.hypot(x - it.x, y - it.y);
    if (d <= it.r && d < bestD) {
      best = it;
      bestD = d;
    }
  }
  return best;
}
