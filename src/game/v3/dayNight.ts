/**
 * The island's clock — one ten-minute day that starts at golden hour.
 *
 * Everything that changes with the light reads from here: the sun and fill lights, the
 * sky veil, the lanterns (which light in a wave from the windmill at dusk — the Lantern
 * Tide), the fireflies, the NPC schedules and the music layers. At clock 0 the values
 * reproduce the approved golden-hour look exactly.
 */

export const DAY_SECONDS = 600;
/** Fraction of the day at which the Lantern Tide begins. */
export const DUSK_START = 0.12;
/** The windmill is where the Lantern Tide starts its sweep. */
export const TIDE_ORIGIN = { x: -15.6, z: 9.0 };
const TIDE_SPEED = 13; // metres per second
const TIDE_RAMP = 0.9; // seconds for one lantern to come up

export type DayPhase = 'golden' | 'dusk' | 'night' | 'dawn' | 'day';

export interface DayState {
  clock: number;
  frac: number;
  phase: DayPhase;
  /** 0 = full daylight, 1 = deep night. */
  night: number;
  /** 0..1 lantern / firefly glow. */
  glow: number;
  /** Multiplier on the mood's sun intensity. */
  sunScale: number;
  /** Tint multiplied into the mood's sun colour (hex). */
  sunTint: string;
  /** Multiplier on the mood's ambient/hemisphere intensity. */
  ambientScale: number;
  /** Night veil over the sky plates and scene (hex + opacity). */
  veil: string;
  veilOpacity: number;
  /** Firefly visibility 0..1. */
  fireflies: number;
  /** Sun/moon direction (unit-ish vector) for the directional light. */
  sunDir: [number, number, number];
}

interface Key {
  f: number;
  night: number;
  glow: number;
  sunScale: number;
  sunTint: [number, number, number];
  ambientScale: number;
  veil: [number, number, number];
  veilOpacity: number;
  fireflies: number;
  elevation: number;
}

const KEYS: Key[] = [
  { f: 0.0, night: 0, glow: 0.15, sunScale: 1, sunTint: [255, 255, 255], ambientScale: 1, veil: [0, 0, 0], veilOpacity: 0, fireflies: 0.15, elevation: 0.326 },
  { f: 0.1, night: 0, glow: 0.2, sunScale: 0.98, sunTint: [255, 246, 236], ambientScale: 1, veil: [0, 0, 0], veilOpacity: 0, fireflies: 0.2, elevation: 0.3 },
  { f: 0.17, night: 0.42, glow: 1, sunScale: 0.72, sunTint: [255, 190, 150], ambientScale: 0.86, veil: [58, 42, 92], veilOpacity: 0.22, fireflies: 0.9, elevation: 0.12 },
  { f: 0.25, night: 1, glow: 1, sunScale: 0.36, sunTint: [150, 172, 232], ambientScale: 0.62, veil: [16, 22, 54], veilOpacity: 0.58, fireflies: 1, elevation: 0.5 },
  { f: 0.55, night: 1, glow: 1, sunScale: 0.36, sunTint: [150, 172, 232], ambientScale: 0.62, veil: [16, 22, 54], veilOpacity: 0.58, fireflies: 1, elevation: 0.5 },
  { f: 0.63, night: 0.32, glow: 0.7, sunScale: 0.78, sunTint: [255, 205, 170], ambientScale: 0.86, veil: [60, 42, 82], veilOpacity: 0.18, fireflies: 0.5, elevation: 0.14 },
  { f: 0.72, night: 0, glow: 0.05, sunScale: 1.06, sunTint: [255, 248, 236], ambientScale: 1.04, veil: [0, 0, 0], veilOpacity: 0, fireflies: 0, elevation: 0.72 },
  { f: 0.86, night: 0, glow: 0.05, sunScale: 1.06, sunTint: [255, 248, 236], ambientScale: 1.04, veil: [0, 0, 0], veilOpacity: 0, fireflies: 0, elevation: 0.66 },
  { f: 0.95, night: 0, glow: 0.12, sunScale: 1.02, sunTint: [255, 250, 240], ambientScale: 1, veil: [0, 0, 0], veilOpacity: 0, fireflies: 0.1, elevation: 0.4 },
  { f: 1.0, night: 0, glow: 0.15, sunScale: 1, sunTint: [255, 255, 255], ambientScale: 1, veil: [0, 0, 0], veilOpacity: 0, fireflies: 0.15, elevation: 0.326 },
];

const AZIMUTH0 = Math.atan2(0.44, -0.66);

const hex = (c: [number, number, number]) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);

export function normalizeClock(clock: number): number {
  const c = clock % DAY_SECONDS;
  return c < 0 ? c + DAY_SECONDS : c;
}

export function phaseOf(frac: number): DayPhase {
  if (frac < 0.12) return 'golden';
  if (frac < 0.22) return 'dusk';
  if (frac < 0.58) return 'night';
  if (frac < 0.68) return 'dawn';
  if (frac < 0.88) return 'day';
  return 'golden';
}

export const PHASE_LABEL: Record<DayPhase, string> = {
  golden: 'Golden hour',
  dusk: 'Dusk',
  night: 'Night',
  dawn: 'Dawn',
  day: 'Day',
};

/** The whole day state at a clock time (seconds since the golden-hour start). */
export function dayState(clock: number): DayState {
  const c = normalizeClock(clock);
  const frac = c / DAY_SECONDS;
  let i = 0;
  while (i < KEYS.length - 2 && frac > KEYS[i + 1].f) i += 1;
  const a = KEYS[i];
  const b = KEYS[i + 1];
  const t = clamp01((frac - a.f) / (b.f - a.f));
  const elevation = lerp(a.elevation, b.elevation, t);
  const az = AZIMUTH0 + frac * Math.PI * 2;
  const cosE = Math.cos(elevation);
  return {
    clock: c,
    frac,
    phase: phaseOf(frac),
    night: lerp(a.night, b.night, t),
    glow: lerp(a.glow, b.glow, t),
    sunScale: lerp(a.sunScale, b.sunScale, t),
    sunTint: hex([lerp(a.sunTint[0], b.sunTint[0], t), lerp(a.sunTint[1], b.sunTint[1], t), lerp(a.sunTint[2], b.sunTint[2], t)]),
    ambientScale: lerp(a.ambientScale, b.ambientScale, t),
    veil: hex([lerp(a.veil[0], b.veil[0], t), lerp(a.veil[1], b.veil[1], t), lerp(a.veil[2], b.veil[2], t)]),
    veilOpacity: lerp(a.veilOpacity, b.veilOpacity, t),
    fireflies: lerp(a.fireflies, b.fireflies, t),
    sunDir: [Math.cos(az) * cosE, Math.sin(elevation), Math.sin(az) * cosE],
  };
}

/** Seconds into the day at which the Lantern Tide starts. */
export const TIDE_START_CLOCK = DUSK_START * DAY_SECONDS;
/** How long the whole wave takes from the windmill to the farthest lamp. */
export const TIDE_SPAN = 4.6;

/** True while the Lantern Tide wave is sweeping the village. */
export function tideActive(clock: number): boolean {
  const c = normalizeClock(clock);
  return c >= TIDE_START_CLOCK && c <= TIDE_START_CLOCK + TIDE_SPAN;
}

/**
 * Lantern multiplier for a lamp at (x, z): 1 at golden hour (the approved look), a wave
 * from the windmill to the shore at dusk, 1.45 through the night, dimmer in daylight.
 */
export function lanternLevel(clock: number, x: number, z: number): number {
  const c = normalizeClock(clock);
  const frac = c / DAY_SECONDS;
  const nightLevel = 1.45;
  if (frac < DUSK_START) return 1;
  if (c <= TIDE_START_CLOCK + TIDE_SPAN + 0.2) {
    const dist = Math.hypot(x - TIDE_ORIGIN.x, z - TIDE_ORIGIN.z);
    const delay = dist / TIDE_SPEED;
    const t = clamp01((c - TIDE_START_CLOCK - delay) / TIDE_RAMP);
    return lerp(1, nightLevel, t);
  }
  if (frac < 0.58) return nightLevel;
  if (frac < 0.68) return lerp(nightLevel, 0.55, clamp01((frac - 0.58) / 0.1));
  if (frac < 0.88) return 0.55;
  return lerp(0.55, 1, clamp01((frac - 0.88) / 0.12));
}

/** Window-glow emissive intensity for the set at a clock time. */
export function windowGlow(clock: number): number {
  const s = dayState(clock);
  return 0.55 + s.glow * 1.05;
}

/** Parse a `?clock=` query value: a fraction 0..1, seconds, or a phase name. */
export function parseClock(raw: string | null): number | null {
  if (raw === null || raw === '') return null;
  const named: Record<string, number> = { golden: 0, dusk: 0.16, night: 0.32, dawn: 0.62, day: 0.78 };
  if (raw in named) return named[raw] * DAY_SECONDS;
  const n = Number(raw);
  if (!Number.isFinite(n)) return null;
  if (n >= 0 && n <= 1) return n * DAY_SECONDS;
  return normalizeClock(n);
}
