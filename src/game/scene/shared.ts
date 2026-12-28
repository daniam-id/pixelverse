import * as THREE from 'three';
import { PALETTE } from '@/game/theme/palette';

/** Direction from the world toward the sun: west-south-west, golden-hour elevation (~24°). */
export const SUN_DIRECTION = new THREE.Vector3(-0.66, 0.32, 0.44).normalize();

export const sharedUniforms = {
  uTime: { value: 0 },
  uSunDir: { value: SUN_DIRECTION.clone() },
  uReduced: { value: 0 },
  /** 0 = daylight, 1 = deep night — drives fireflies and other night-only life. */
  uNight: { value: 0 },
};

export const COLORS = {
  midnightIndigo: new THREE.Color(PALETTE.midnightIndigo),
  duskViolet: new THREE.Color(PALETTE.duskViolet),
  horizonPeach: new THREE.Color(PALETTE.horizonPeach),
  cloudCream: new THREE.Color(PALETTE.cloudCream),
  sunGold: new THREE.Color(PALETTE.sunGold),
  deepPine: new THREE.Color(PALETTE.deepPine),
  moss: new THREE.Color(PALETTE.moss),
  sunlitLeaf: new THREE.Color(PALETTE.sunlitLeaf),
  autumnAmber: new THREE.Color(PALETTE.autumnAmber),
  warmLimestone: new THREE.Color(PALETTE.warmLimestone),
  weatheredStone: new THREE.Color(PALETTE.weatheredStone),
  shadowStone: new THREE.Color(PALETTE.shadowStone),
  terracotta: new THREE.Color(PALETTE.terracotta),
  timber: new THREE.Color(PALETTE.sepia),
  deepTealRoof: new THREE.Color(PALETTE.deepTealRoof),
  deepTeal: new THREE.Color(PALETTE.deepTeal),
  aqua: new THREE.Color(PALETTE.aqua),
  foam: new THREE.Color(PALETTE.foam),
  runeCyan: new THREE.Color(PALETTE.runeCyan),
  portalViolet: new THREE.Color(PALETTE.portalViolet),
  emberOrange: new THREE.Color(PALETTE.emberOrange),
  gold: new THREE.Color(PALETTE.gold),
  parchment: new THREE.Color(PALETTE.parchment),
  ink: new THREE.Color(PALETTE.ink),
  sepia: new THREE.Color(PALETTE.sepia),
  waxRed: new THREE.Color(PALETTE.waxRed),
};

export const GLSL_COMMON = /* glsl */ `
float pvHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}
float pvNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(pvHash(i), pvHash(i + vec2(1.0, 0.0)), u.x), mix(pvHash(i + vec2(0.0, 1.0)), pvHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float pvFbm(vec2 p) {
  float s = 0.0;
  float a = 0.5;
  float n = 0.0;
  for (int i = 0; i < 4; i++) {
    s += pvNoise(p) * a;
    n += a;
    p = p * 2.03 + vec2(17.3, 9.1);
    a *= 0.5;
  }
  return s / n;
}
float pvBayer4(vec2 p) {
  vec2 q = mod(floor(p), 4.0);
  float i = q.x + q.y * 4.0;
  if (i < 0.5) return 0.0 / 16.0;
  if (i < 1.5) return 8.0 / 16.0;
  if (i < 2.5) return 2.0 / 16.0;
  if (i < 3.5) return 10.0 / 16.0;
  if (i < 4.5) return 12.0 / 16.0;
  if (i < 5.5) return 4.0 / 16.0;
  if (i < 6.5) return 14.0 / 16.0;
  if (i < 7.5) return 6.0 / 16.0;
  if (i < 8.5) return 3.0 / 16.0;
  if (i < 9.5) return 11.0 / 16.0;
  if (i < 10.5) return 1.0 / 16.0;
  if (i < 11.5) return 9.0 / 16.0;
  if (i < 12.5) return 15.0 / 16.0;
  if (i < 13.5) return 7.0 / 16.0;
  if (i < 14.5) return 13.0 / 16.0;
  return 5.0 / 16.0;
}
`;

export function srgb(hex: string): THREE.Color {
  return new THREE.Color(hex);
}
