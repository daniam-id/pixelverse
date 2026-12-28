import { SANCTUARY_CENTER, SANCTUARY_RADIUS, SANCTUARY_Y, terrainHeight } from '../terrain';
import type { Facing, HeroShot, InteractableDef, NpcDef, TreePlacement, RockPlacement } from '../village/layout';

export const SANCTUARY = {
  x: SANCTUARY_CENTER.x,
  z: SANCTUARY_CENTER.z,
  y: SANCTUARY_Y,
  radius: SANCTUARY_RADIUS,
  terraceR: 9.6,
  runeRing: 6.4,
};

export type RuneId = 'rune-light' | 'rune-motion' | 'rune-sound' | 'rune-weather' | 'rune-making' | 'rune-gravity';

export interface RuneDef {
  id: RuneId;
  name: string;
  skill: string;
  label: string;
  body: string;
  x: number;
  z: number;
  angle: number;
  glyph: number;
}

const RUNE_SPECS: { id: RuneId; name: string; skill: string; label: string; body: string; glyph: number }[] = [
  {
    id: 'rune-light',
    name: 'Rune of Light',
    skill: 'Light-bending prism',
    label: 'Touch the Rune of Light',
    body: 'A prism turns one lantern beam into a fan of colour. The Sanctuary keeps it as a reminder that the same fact can be shown in many lights.',
    glyph: 0,
  },
  {
    id: 'rune-motion',
    name: 'Rune of Motion',
    skill: 'Orbiting stones',
    label: 'Touch the Rune of Motion',
    body: 'Five stones circle a quiet core, each on its own path. Motion here is not haste — it is balance.',
    glyph: 1,
  },
  {
    id: 'rune-sound',
    name: 'Rune of Sound',
    skill: 'Singing crystals',
    label: 'Touch the Rune of Sound',
    body: 'Three crystals hum in a chord that changes with the wind. Listen closely and the Sanctuary answers.',
    glyph: 2,
  },
  {
    id: 'rune-weather',
    name: 'Rune of Weather',
    skill: 'Weather bubble',
    label: 'Touch the Rune of Weather',
    body: 'A small rain cloud drifts inside a glass bubble. The Keeper says it has been drizzling there since the island first rose.',
    glyph: 3,
  },
  {
    id: 'rune-making',
    name: 'Rune of Making',
    skill: 'Self-assembling golem',
    label: 'Touch the Rune of Making',
    body: 'Loose stones remember the shape of a helper and gather into it. When the work is done they rest again.',
    glyph: 4,
  },
  {
    id: 'rune-gravity',
    name: 'Rune of Gravity',
    skill: 'Gravity well',
    label: 'Touch the Rune of Gravity',
    body: 'A dark pearl pulls a ring of motes into a slow spiral. Nothing falls in; everything finds its orbit.',
    glyph: 5,
  },
];

/** Rune stations around the altar, placed so the six effects read clearly in the hero framing. */
const RUNE_POSITIONS: Record<RuneId, { x: number; z: number }> = {
  'rune-gravity': { x: 40.9, z: -5.83 },
  'rune-making': { x: 43.32, z: -6.46 },
  'rune-light': { x: 45.82, z: -6.34 },
  'rune-motion': { x: 50.48, z: -1.26 },
  'rune-weather': { x: 46.04, z: 6.28 },
  'rune-sound': { x: 48.5, z: 7.21 },
};

export const SANCTUARY_RUNES: RuneDef[] = RUNE_SPECS.map((spec) => {
  const p = RUNE_POSITIONS[spec.id];
  return {
    ...spec,
    angle: Math.atan2(p.z - SANCTUARY.z, p.x - SANCTUARY.x),
    x: p.x,
    z: p.z,
  };
});

export const SANCTUARY_ALTAR = { x: SANCTUARY.x, z: SANCTUARY.z };
export const SANCTUARY_ARCH = { x: 35.4, z: 0.2, rotY: 0.08 };
export const SANCTUARY_HUT = { x: 51.2, z: -7.6, rotY: -0.6 };
export const SANCTUARY_SPRING = { x: 37.4, z: -9.6 };
export const SANCTUARY_WATERFALL = { x: 36.07, z: -11.54, topY: SANCTUARY_Y - 0.15, bottomX: 34.26, bottomZ: -14.17, bottomY: 4.35 };

export const SANCTUARY_KEEPER: NpcDef = {
  id: 'keeper-sanctuary',
  character: 'keeper',
  name: 'Sanctuary Keeper',
  x: 47.4,
  z: 3.6,
  facing: 'left',
  placeholder: true,
};

/** Ramp: a stone stair that spirals up the cliff from the village east side to the terrace. */
const RAMP_ARC = { r: 17.0, a0: (125 * Math.PI) / 180, a1: (175 * Math.PI) / 180, h0: 1.95, h1: SANCTUARY_Y - 0.05 };
const RAMP_SAMPLES = 8;
/** The first stretch of the stair is a flat apron flush with the village ground; the last stretch is a landing level with the bridge. */
const RAMP_FLAT_ANGLE = (8 * Math.PI) / 180;
const RAMP_TOP_FLAT = (4 * Math.PI) / 180;

export interface RampPoint {
  x: number;
  z: number;
  h: number;
}

function rampArcHeight(angle: number): number {
  const t = Math.max(0, Math.min(1, (angle - RAMP_ARC.a0 - RAMP_FLAT_ANGLE) / (RAMP_ARC.a1 - RAMP_ARC.a0 - RAMP_FLAT_ANGLE - RAMP_TOP_FLAT)));
  return RAMP_ARC.h0 + (RAMP_ARC.h1 - RAMP_ARC.h0) * t;
}

export const SANCTUARY_RAMP: RampPoint[] = (() => {
  const pts: RampPoint[] = [];
  for (let i = 0; i <= RAMP_SAMPLES; i++) {
    const a = RAMP_ARC.a0 + ((RAMP_ARC.a1 - RAMP_ARC.a0) * i) / RAMP_SAMPLES;
    pts.push({
      x: SANCTUARY.x + Math.cos(a) * RAMP_ARC.r,
      z: SANCTUARY.z + Math.sin(a) * RAMP_ARC.r,
      h: rampArcHeight(a),
    });
  }
  // bridge from the top of the stair onto the terrace
  pts.push({ x: SANCTUARY.x - 12.4, z: SANCTUARY.z + 1.0, h: SANCTUARY_Y + 0.02 });
  pts.push({ x: SANCTUARY.x - 9.2, z: SANCTUARY.z + 0.6, h: SANCTUARY_Y + 0.06 });
  return pts;
})();

export const RAMP_HALF_WIDTH = 1.3;

function project(x: number, z: number, a: RampPoint, b: RampPoint): { d: number; t: number } {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const len2 = dx * dx + dz * dz;
  let t = len2 > 0 ? ((x - a.x) * dx + (z - a.z) * dz) / len2 : 0;
  t = Math.max(0, Math.min(1, t));
  return { d: Math.hypot(x - (a.x + dx * t), z - (a.z + dz * t)), t };
}

function nearestRamp(x: number, z: number): { dist: number; h: number } {
  let best = Infinity;
  let bestH = 0;
  // spiral stair: height follows the angle so the deck is continuous across segment joins.
  // Only the outer half of the arc is walkable — the inner half is buried in the cliff face.
  const arcH = rampArcHeight(Math.atan2(z - SANCTUARY.z, x - SANCTUARY.x));
  const rad = Math.hypot(x - SANCTUARY.x, z - SANCTUARY.z);
  if (rad >= RAMP_ARC.r - 0.05) {
    for (let i = 0; i < RAMP_SAMPLES; i++) {
      const { d } = project(x, z, SANCTUARY_RAMP[i], SANCTUARY_RAMP[i + 1]);
      if (d < best) {
        best = d;
        bestH = arcH;
      }
    }
  }
  // bridge onto the terrace
  for (let i = RAMP_SAMPLES; i < SANCTUARY_RAMP.length - 1; i++) {
    const a = SANCTUARY_RAMP[i];
    const b = SANCTUARY_RAMP[i + 1];
    const { d, t } = project(x, z, a, b);
    if (d < best) {
      best = d;
      bestH = a.h + (b.h - a.h) * t;
    }
  }
  return { dist: best, h: bestH };
}

/** Walkable ramp deck height (stone stair + bridge onto the terrace). */
export function sanctuaryStructureHeight(x: number, z: number): number | null {
  const r = nearestRamp(x, z);
  if (r.dist <= RAMP_HALF_WIDTH) return r.h + 0.04;
  return null;
}

export function inSanctuary(x: number, z: number): boolean {
  return Math.hypot(x - SANCTUARY.x, z - SANCTUARY.z) <= SANCTUARY.radius - 0.2;
}

export function sanctuaryGroundY(x: number, z: number): number {
  const s = sanctuaryStructureHeight(x, z);
  return s !== null ? s : terrainHeight(x, z);
}

export const SANCTUARY_INTERACTABLES: InteractableDef[] = [
  ...SANCTUARY_RUNES.map((r) => ({
    id: r.id,
    kind: 'rune' as const,
    label: r.label,
    x: r.x,
    z: r.z,
    radius: 2.6,
    title: r.name,
    body: r.body,
    placeholder: true,
  })),
  {
    id: 'npc-keeper-sanctuary',
    kind: 'npc',
    label: 'Talk to the Sanctuary Keeper',
    x: SANCTUARY_KEEPER.x,
    z: SANCTUARY_KEEPER.z,
    radius: 2.4,
    title: 'Sanctuary Keeper',
    body: '"The runes wake one by one, traveler. Touch each stone and look up — the constellation remembers the order."',
    placeholder: true,
    npcId: 'keeper-sanctuary',
  },
  {
    id: 'sanctuary-arch',
    kind: 'plaque',
    label: 'Read the arch inscription',
    x: SANCTUARY_ARCH.x + 0.4,
    z: SANCTUARY_ARCH.z,
    radius: 2.4,
    title: 'The Ruined Arch',
    body: 'Six marks are carved into the lintel, one for each rune. The stone is worn, but the last line is clear: "What you learn here, you carry down."',
    placeholder: true,
  },
];

/** Constellation stars above the Sanctuary, in rune order (north, then clockwise). */
export const SANCTUARY_CONSTELLATION: [number, number, number][] = [
  [SANCTUARY.x, 27.5, SANCTUARY.z - 10.5],
  [SANCTUARY.x + 9.5, 29.5, SANCTUARY.z - 4.5],
  [SANCTUARY.x + 10.5, 31.0, SANCTUARY.z + 5.0],
  [SANCTUARY.x, 30.0, SANCTUARY.z + 11.0],
  [SANCTUARY.x - 10.5, 31.0, SANCTUARY.z + 4.5],
  [SANCTUARY.x - 9.0, 28.5, SANCTUARY.z - 5.5],
];

export const SANCTUARY_HERO_SHOT: HeroShot = {
  id: 'sanctuary',
  title: 'Skill Sanctuary',
  subtitle: 'Where the Runes Wake',
  position: [31.5, 23.5, 19.5],
  target: [44.5, 16.2, -0.5],
  fov: 38,
};

export const SANCTUARY_TREES: TreePlacement[] = [
  { id: 'san-tree-1', kind: 'tree', x: 33.0, z: -13.0, rotY: 0.4, variant: 'pine', scale: 1.15 },
  { id: 'san-tree-2', kind: 'tree', x: 41.5, z: -12.5, rotY: 1.2, variant: 'pine', scale: 1.05 },
  { id: 'san-tree-3', kind: 'tree', x: 55.5, z: -4.0, rotY: 2.1, variant: 'pine', scale: 1.2 },
  { id: 'san-tree-4', kind: 'tree', x: 56.0, z: 5.5, rotY: 0.8, variant: 'broadleaf', scale: 1.05 },
  { id: 'san-tree-5', kind: 'tree', x: 50.5, z: 11.5, rotY: 1.7, variant: 'pine', scale: 1.1 },
  { id: 'san-tree-6', kind: 'tree', x: 41.0, z: 12.8, rotY: 2.6, variant: 'broadleaf', scale: 0.95 },
  { id: 'san-tree-7', kind: 'tree', x: 40.5, z: 11.5, rotY: 0.9, variant: 'pine', scale: 1.0 },
  { id: 'san-tree-8', kind: 'tree', x: 57.5, z: -10.5, rotY: 1.4, variant: 'broadleaf', scale: 0.95 },
];

export const SANCTUARY_ROCKS: RockPlacement[] = [
  { id: 'san-rock-1', kind: 'rock', x: 53.5, z: 9.0, rotY: 0.6, variant: 'medium', scale: 1.0 },
  { id: 'san-rock-2', kind: 'rock', x: 34.0, z: -8.5, rotY: 1.9, variant: 'small', scale: 1.1 },
  { id: 'san-rock-3', kind: 'rock', x: 49.5, z: -12.0, rotY: 2.5, variant: 'large', scale: 0.9 },
  { id: 'san-rock-4', kind: 'rock', x: 38.5, z: 11.0, rotY: 0.9, variant: 'small', scale: 1.0 },
];

export const SANCTUARY_FACING: Facing = 'left';
