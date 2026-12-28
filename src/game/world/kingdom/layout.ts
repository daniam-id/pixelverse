import { KINGDOM_CENTER, KINGDOM_RADIUS, KINGDOM_Y, terrainHeight } from '../terrain';
import type { InteractableDef, NpcDef } from '../village/layout';
import { getProject } from '@/content/projects';

export const KINGDOM = {
  x: KINGDOM_CENTER.x,
  z: KINGDOM_CENTER.z,
  y: KINGDOM_Y,
  radius: KINGDOM_RADIUS,
  flatR: 15.7,
};

/** Gatehouse on the south rim, facing the gorge bridge. */
export const KINGDOM_GATE = { x: KINGDOM.x, z: KINGDOM.z + 15.0, rotY: 0 };
/** Stone bridge over the gorge: sanctuary north rim → kingdom gate. */
export const KINGDOM_BRIDGE = { ax: 42.5, az: -12.5, ay: 14.5, bx: 38.0, bz: -25.0, by: 21.0, half: 1.5 };
/** Great hall at the north end of the courtyard (front face at z = KINGDOM_HALL.z + 4.25). */
export const KINGDOM_HALL = { x: KINGDOM.x, z: KINGDOM.z - 7.5, rotY: 0 };
/** Raised banner terrace in front of the great hall. */
export const KINGDOM_TERRACE = { x0: 30.0, x1: 46.0, z0: -43.25, z1: -37.5, stepZ: -36.6, y: 21.42 };
/** Paved courtyard between the gate and the terrace. */
export const KINGDOM_COURTYARD = { x0: 29.5, x1: 46.5, z0: -37.5, z1: -25.8 };
export const KINGDOM_LOOKOUT = { x: 27.8, z: -49.8 };
export const JOURNEY_TOWER = { x: 42, z: -74 };

export interface PavilionDef {
  id: string;
  name: string;
  title: string;
  body: string;
  x: number;
  z: number;
  rotY: number;
  diorama: 'tower' | 'arch' | 'orrery';
  focusYaw: number;
}

const PAVILION_BASE: PavilionDef[] = [
  {
    id: 'pavilion-atlas',
    name: 'Atlas Engine',
    title: '',
    body: '',
    x: 28.4,
    z: -31.0,
    rotY: Math.PI / 2,
    diorama: 'tower',
    focusYaw: Math.PI / 2,
  },
  {
    id: 'pavilion-forge',
    name: 'Lantern Forge',
    title: '',
    body: '',
    x: 47.6,
    z: -31.0,
    rotY: -Math.PI / 2,
    diorama: 'arch',
    focusYaw: -Math.PI / 2,
  },
  {
    id: 'pavilion-orrery',
    name: 'Star Orrery',
    title: '',
    body: '',
    x: 27.8,
    z: -37.8,
    rotY: Math.PI / 2,
    diorama: 'orrery',
    focusYaw: Math.PI / 2,
  },
] as PavilionDef[];
export const KINGDOM_PAVILIONS: PavilionDef[] = PAVILION_BASE.map((p) => {
  const pr = getProject(p.id);
  return { ...p, title: pr ? `${pr.order} — ${pr.name}` : p.name, body: pr ? pr.overview : '' };
});

/** Free-standing torch posts around the courtyard (also used as camera occluders for the inspection framing). */
export const KINGDOM_TORCHES: [number, number][] = [
  [30.6, -26.8],
  [45.4, -26.8],
  [30.4, -34.4],
  [45.4, -36.4],
  [30.4, -41.4],
  [45.2, -37.2],
  [36.2, -42.4],
  [39.8, -42.4],
];

export interface BannerDef {
  id: string;
  x: number;
  z: number;
  rotY: number;
  w: number;
  h: number;
  cell: 0 | 1 | 2 | 3;
  /** Gust delay in seconds — the wind sweeps from the gate to the great hall. */
  delay: number;
}

const BANNER_POLE_TOP = 4.9;

function banner(id: string, x: number, z: number, rotY: number, w: number, h: number, cell: 0 | 1 | 2 | 3): BannerDef {
  const d = Math.hypot(x - KINGDOM_GATE.x, z - KINGDOM_GATE.z);
  return { id, x, z, rotY, w, h, cell, delay: d / 16 };
}

/** Banner poles and their cloth: gatehouse towers, terrace front, great hall doors, pavilions, lookout. */
export const KINGDOM_BANNERS: BannerDef[] = [
  banner('b-gate-w', KINGDOM_GATE.x - 3.4, KINGDOM_GATE.z - 1.6, 0, 0.9, 1.9, 0),
  banner('b-gate-e', KINGDOM_GATE.x + 3.4, KINGDOM_GATE.z - 1.6, 0, 0.9, 1.9, 0),
  banner('b-terrace-1', 33.0, -38.0, 0, 1.0, 2.1, 2),
  banner('b-terrace-2', 35.0, -38.0, 0, 1.0, 2.1, 3),
  banner('b-terrace-3', 36.6, -38.0, 0, 1.0, 2.1, 0),
  banner('b-terrace-4', 39.4, -38.0, 0, 1.0, 2.1, 0),
  banner('b-terrace-5', 41.0, -38.0, 0, 1.0, 2.1, 3),
  banner('b-terrace-6', 43.0, -38.0, 0, 1.0, 2.1, 2),
  banner('b-hall-w', 35.2, -42.6, 0, 0.9, 2.0, 3),
  banner('b-hall-e', 40.8, -42.6, 0, 0.9, 2.0, 3),
  banner('b-pav-atlas', 30.4, -29.0, Math.PI / 2, 0.7, 1.5, 1),
  banner('b-pav-forge', 45.6, -29.0, -Math.PI / 2, 0.7, 1.5, 1),
  banner('b-pav-orrery', 30.2, -39.9, Math.PI / 2, 0.7, 1.5, 1),
  banner('b-lookout', 26.0, -48.6, 0.6, 0.8, 1.7, 2),
];

/** The tall central standard in the courtyard (bigger cloth, same wind). */
export const KINGDOM_STANDARD = { x: KINGDOM.x, z: -38.0, rotY: 0, w: 2.0, h: 3.1, cell: 0 as const, delay: 0.9 };

export const KINGDOM_BANNER_POLE_TOP = BANNER_POLE_TOP;

export const KINGDOM_HERALD: NpcDef = {
  id: 'npc-kingdom-herald',
  character: 'herald',
  name: 'Kingdom Herald',
  x: 41.6,
  z: -34.2,
  facing: 'left',
  placeholder: false,
};

export const KINGDOM_INTERACTABLES: InteractableDef[] = [
  ...KINGDOM_PAVILIONS.map((p) => ({
    id: p.id,
    kind: 'pavilion' as const,
    label: `Inspect ${p.name}`,
    x: p.x,
    z: p.z,
    radius: 3.1,
    title: p.title,
    body: p.body,
  })),
  {
    id: 'kingdom-hall',
    kind: 'plaque' as const,
    label: 'Read the great hall doors',
    x: KINGDOM.x,
    z: -42.7,
    radius: 2.6,
    title: 'The Great Hall',
    body: 'The great hall keeps the kingdom’s ledgers: every project that ever left the gate. Above the doors, the amber rose window is set with twelve rays — one for each month the kingdom has kept its light.',
  },
  {
    id: 'kingdom-standard',
    kind: 'plaque' as const,
    label: 'Read the banner standard',
    x: KINGDOM_STANDARD.x,
    z: KINGDOM_STANDARD.z,
    radius: 2.4,
    title: 'The Banner Wind',
    body: 'When the wind crosses the gate, every banner in the courtyard answers at once — the Banner Wind. The standard carries the kingdom’s star: crimson for the keep, teal for the pavilions, saffron for the road, and midnight for the hall.',
  },
  {
    id: 'kingdom-lookout',
    kind: 'plaque' as const,
    label: 'Look toward Journey Tower',
    x: KINGDOM_LOOKOUT.x,
    z: KINGDOM_LOOKOUT.z,
    radius: 2.9,
    title: 'The Lookout',
    body: 'Journey Tower rises beyond the gorge, its beacon sweeping the clouds twice a minute. From the brazier the road to the tower is plain to see — that is a journey for another chapter.',
  },
  {
    id: 'npc-kingdom-herald',
    kind: 'npc' as const,
    label: 'Talk to the Kingdom Herald',
    x: KINGDOM_HERALD.x,
    z: KINGDOM_HERALD.z,
    radius: 2.3,
    title: 'Kingdom Herald',
    body: 'Welcome to the Project Kingdom, traveler. Each pavilion holds a project — step close and it unfolds for you. Step inside to read its story, and press the lantern to set it in motion. Stand at the lookout when the beacon passes.',
    npcId: 'npc-kingdom-herald',
  },
];

export function kingdomBridgePoint(x: number, z: number): { t: number; d: number } {
  const dx = KINGDOM_BRIDGE.bx - KINGDOM_BRIDGE.ax;
  const dz = KINGDOM_BRIDGE.bz - KINGDOM_BRIDGE.az;
  const len2 = dx * dx + dz * dz;
  let t = len2 > 0 ? ((x - KINGDOM_BRIDGE.ax) * dx + (z - KINGDOM_BRIDGE.az) * dz) / len2 : 0;
  t = Math.max(0, Math.min(1, t));
  const px = KINGDOM_BRIDGE.ax + dx * t;
  const pz = KINGDOM_BRIDGE.az + dz * t;
  return { t, d: Math.hypot(x - px, z - pz) };
}

/** Smooth arch profile of the gorge bridge deck (0 at the sanctuary end, 1 at the gate). */
export function kingdomBridgeProfile(t: number): number {
  return 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, t)));
}

export function kingdomBridgeHeight(x: number, z: number): number | null {
  const { t, d } = kingdomBridgePoint(x, z);
  if (d > KINGDOM_BRIDGE.half) return null;
  return KINGDOM_BRIDGE.ay + (KINGDOM_BRIDGE.by - KINGDOM_BRIDGE.ay) * kingdomBridgeProfile(t) + 0.04;
}

export function kingdomTerraceHeight(x: number, z: number): number | null {
  const T = KINGDOM_TERRACE;
  if (x < T.x0 || x > T.x1) return null;
  if (z >= T.z0 && z <= T.z1) return T.y + 0.04;
  if (z > T.z1 && z <= T.stepZ) {
    const k = (z - T.z1) / (T.stepZ - T.z1);
    return T.y + 0.04 + (KINGDOM.y - T.y) * k;
  }
  return null;
}

export function kingdomLookoutHeight(x: number, z: number): number | null {
  if (Math.hypot(x - KINGDOM_LOOKOUT.x, z - KINGDOM_LOOKOUT.z) <= 2.55) return KINGDOM.y + 0.30;
  return null;
}

/** Base height for kingdom props (banner poles, torches, standard): terrace top, lookout dais or plateau. */
export function kingdomPropY(x: number, z: number): number {
  if (kingdomTerraceHeight(x, z) !== null) return KINGDOM_TERRACE.y;
  if (kingdomLookoutHeight(x, z) !== null) return KINGDOM.y + 0.30;
  return KINGDOM.y;
}

/** Walkable kingdom structures: gorge bridge, banner terrace + steps, lookout dais. */
export function kingdomStructureHeight(x: number, z: number): number | null {
  const b = kingdomBridgeHeight(x, z);
  if (b !== null) return b;
  const t = kingdomTerraceHeight(x, z);
  if (t !== null) return t;
  return kingdomLookoutHeight(x, z);
}

export function inKingdom(x: number, z: number): boolean {
  return Math.hypot(x - KINGDOM.x, z - KINGDOM.z) <= KINGDOM.radius - 2.1;
}

export function onKingdomBridge(x: number, z: number): boolean {
  return kingdomBridgeHeight(x, z) !== null;
}

export function kingdomGroundY(x: number, z: number): number {
  const s = kingdomStructureHeight(x, z);
  return s !== null ? s : terrainHeight(x, z);
}
