import * as THREE from 'three';
import { PALETTE } from '@/game/theme/palette';

export interface Vec2 {
  x: number;
  z: number;
}

export function clamp(v: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, v));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(a: number, b: number, x: number): number {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

export function hash2(x: number, z: number): number {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export function valueNoise(x: number, z: number): number {
  const xi = Math.floor(x);
  const zi = Math.floor(z);
  const xf = x - xi;
  const zf = z - zi;
  const u = xf * xf * (3 - 2 * xf);
  const v = zf * zf * (3 - 2 * zf);
  const a = hash2(xi, zi);
  const b = hash2(xi + 1, zi);
  const c = hash2(xi, zi + 1);
  const d = hash2(xi + 1, zi + 1);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}

export function fbm(x: number, z: number, octaves = 3): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += valueNoise(x * freq, z * freq) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.03;
  }
  return sum / norm;
}

/** Catmull-Rom sampling of a 2D polyline with optional per-point value. */
export function sampleSpline<T extends { x: number; z: number; y?: number }>(pts: T[], samplesPerSegment = 12): { x: number; z: number; y: number }[] {
  const out: { x: number; z: number; y: number }[] = [];
  const n = pts.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(n - 1, i + 2)];
    for (let s = 0; s < samplesPerSegment; s++) {
      const t = s / samplesPerSegment;
      const t2 = t * t;
      const t3 = t2 * t;
      const x = 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
      const z = 0.5 * (2 * p1.z + (-p0.z + p2.z) * t + (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * t2 + (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * t3);
      const y1 = p1.y ?? 0;
      const y2 = p2.y ?? 0;
      const y = lerp(y1, y2, t);
      out.push({ x, z, y });
    }
  }
  const last = pts[n - 1];
  out.push({ x: last.x, z: last.z, y: last.y ?? 0 });
  return out;
}

/** Stream control points: x, z, water surface Y. Flows from the east spring to the south-west cliff. */
export const STREAM_CONTROL: { x: number; z: number; y: number }[] = [
  { x: 27, z: -22, y: 4.2 },
  { x: 22, z: -17, y: 1.9 },
  { x: 17, z: -12, y: 0.35 },
  { x: 12, z: -7, y: 0.2 },
  { x: 9, z: -3.5, y: 0.28 },
  { x: 7.2, z: 0.2, y: 0.34 },
  { x: 5.6, z: 3.0, y: 0.35 },
  { x: 4.6, z: 4.4, y: 0.16 },
  { x: 0.2, z: 8.4, y: 0.0 },
  { x: -4.4, z: 11.8, y: -0.14 },
  { x: -7.8, z: 15.0, y: -0.28 },
  { x: -10.0, z: 17.0, y: -0.38 },
];

export const STREAM_SAMPLES = sampleSpline(STREAM_CONTROL, 14);

export function cliffEdge(x: number): number {
  return 17.6 + 1.1 * Math.sin(x * 0.32 + 0.4) + 0.6 * Math.sin(x * 0.11 + 1.3);
}

export interface StreamHit {
  dist: number;
  waterY: number;
  t: number;
  x: number;
  z: number;
}

export function nearestStream(x: number, z: number): StreamHit {
  let best = Infinity;
  let bestY = 0;
  let bestT = 0;
  let bx = 0;
  let bz = 0;
  const n = STREAM_SAMPLES.length;
  for (let i = 0; i < n - 1; i++) {
    const a = STREAM_SAMPLES[i];
    const b = STREAM_SAMPLES[i + 1];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len2 = dx * dx + dz * dz;
    let t = len2 > 0 ? ((x - a.x) * dx + (z - a.z) * dz) / len2 : 0;
    t = clamp(t, 0, 1);
    const px = a.x + dx * t;
    const pz = a.z + dz * t;
    const d2 = (x - px) * (x - px) + (z - pz) * (z - pz);
    if (d2 < best) {
      best = d2;
      bestY = lerp(a.y, b.y, t);
      bestT = (i + t) / (n - 1);
      bx = px;
      bz = pz;
    }
  }
  return { dist: Math.sqrt(best), waterY: bestY, t: bestT, x: bx, z: bz };
}

export const GREEN_CENTER = { x: -1, z: 0.5, r: 5.4 };

export interface PathDef {
  id: string;
  width: number;
  material: 'dirt_path' | 'cobblestone';
  points: { x: number; z: number }[];
}

export const PATHS: PathDef[] = [
  {
    id: 'arrival',
    width: 2.2,
    material: 'dirt_path',
    points: [
      { x: 17.5, z: 21.5 },
      { x: 15.5, z: 17.2 },
      { x: 13.5, z: 13.8 },
      { x: 11.0, z: 10.8 },
      { x: 8.6, z: 7.8 },
      { x: 7.4, z: 6.2 },
    ],
  },
  {
    id: 'bridge-to-green',
    width: 2.0,
    material: 'cobblestone',
    points: [
      { x: 1.8, z: 2.7 },
      { x: 0.8, z: 1.9 },
      { x: 0.2, z: 1.4 },
    ],
  },
  {
    id: 'to-elder',
    width: 1.7,
    material: 'dirt_path',
    points: [
      { x: -3, z: -2.2 },
      { x: -5.0, z: -3.6 },
      { x: -6.4, z: -4.6 },
    ],
  },
  {
    id: 'to-inn',
    width: 1.9,
    material: 'dirt_path',
    points: [
      { x: 1.2, z: -2.4 },
      { x: 2.0, z: -4.0 },
      { x: 2.8, z: -5.4 },
    ],
  },
  {
    id: 'to-cottage',
    width: 1.6,
    material: 'dirt_path',
    points: [
      { x: -5.2, z: 0.6 },
      { x: -8.8, z: 0.7 },
      { x: -11.2, z: 1.1 },
    ],
  },
  {
    id: 'to-workshop',
    width: 1.7,
    material: 'dirt_path',
    points: [
      { x: 3.2, z: 0.0 },
      { x: 6.8, z: -0.6 },
      { x: 10.0, z: -0.6 },
    ],
  },
  {
    id: 'to-storehouse',
    width: 2.0,
    material: 'cobblestone',
    points: [
      { x: 7.4, z: 6.2 },
      { x: 10.5, z: 6.0 },
      { x: 13.8, z: 5.2 },
    ],
  },
  {
    id: 'to-windmill',
    width: 1.8,
    material: 'dirt_path',
    points: [
      { x: -1.5, z: 3.2 },
      { x: -4.5, z: 5.6 },
      { x: -8.0, z: 7.6 },
      { x: -11.0, z: 9.8 },
      { x: -13.4, z: 11.6 },
    ],
  },
  {
    id: 'to-overlook',
    width: 1.9,
    material: 'dirt_path',
    points: [
      { x: 7.4, z: 6.2 },
      { x: 6.8, z: 9.0 },
      { x: 5.2, z: 12.0 },
      { x: 2.8, z: 14.2 },
      { x: 0.4, z: 15.0 },
    ],
  },
  {
    id: 'to-north',
    width: 1.9,
    material: 'dirt_path',
    points: [
      { x: -1.4, z: -4.2 },
      { x: -2.0, z: -9.5 },
      { x: -1.6, z: -15.5 },
      { x: -0.8, z: -22 },
    ],
  },
  {
    id: 'to-sanctuary',
    width: 1.7,
    material: 'dirt_path',
    points: [
      { x: 3.2, z: 0.0 },
      { x: 5.0, z: -0.8 },
      { x: 6.6, z: -1.6 },
    ],
  },
];

export const PATH_SAMPLES: Record<string, { x: number; z: number }[]> = Object.fromEntries(
  PATHS.map((p) => [p.id, sampleSpline(p.points, 10)]),
);

export function nearestPath(x: number, z: number): { dist: number; width: number; id: string } {
  let best = Infinity;
  let width = 1.6;
  let id = '';
  for (const p of PATHS) {
    const samples = PATH_SAMPLES[p.id];
    for (let i = 0; i < samples.length - 1; i++) {
      const a = samples[i];
      const b = samples[i + 1];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const len2 = dx * dx + dz * dz;
      let t = len2 > 0 ? ((x - a.x) * dx + (z - a.z) * dz) / len2 : 0;
      t = clamp(t, 0, 1);
      const px = a.x + dx * t;
      const pz = a.z + dz * t;
      const d = Math.hypot(x - px, z - pz);
      if (d < best) {
        best = d;
        width = p.width;
        id = p.id;
      }
    }
  }
  return { dist: best, width, id };
}

const KBRIDGE = { ax: 42.5, az: -12.5, bx: 38.0, bz: -25.0 };

function kingdomBridgeDist(x: number, z: number): number {
  const dx = KBRIDGE.bx - KBRIDGE.ax;
  const dz = KBRIDGE.bz - KBRIDGE.az;
  const len2 = dx * dx + dz * dz;
  let t = ((x - KBRIDGE.ax) * dx + (z - KBRIDGE.az) * dz) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(x - (KBRIDGE.ax + dx * t), z - (KBRIDGE.az + dz * t));
}

export function baseHeight(x: number, z: number): number {
  let h = 0;
  h += 0.32 * Math.sin(x * 0.17 + 0.5) * Math.cos(z * 0.14 - 0.3);
  h += 0.16 * Math.sin(x * 0.41 + z * 0.33);
  h += 0.22 * Math.exp(-((x + 1) ** 2 + (z - 0.5) ** 2) / 70);
  h += 1.05 * Math.exp(-((x + 15) ** 2 + (z - 8.6) ** 2) / 24);
  h += smoothstep(15, 30, x) * (2.2 + 2.0 * smoothstep(4, -16, z));
  h += smoothstep(-14, -36, z) * 3.2;
  h += smoothstep(-18, -34, x) * smoothstep(-6, -28, z) * 1.4;
  h -= 0.3 * smoothstep(8, 16, z);
  // Skill Sanctuary plateau (east cliff, ~14.5 m)
  const sdx = x - SANCTUARY_CENTER.x;
  const sdz = z - SANCTUARY_CENTER.z;
  const plat = SANCTUARY_Y * smoothstep(-1.6, 1.6, SANCTUARY_RADIUS - Math.hypot(sdx, sdz));
  if (plat > h) h = plat;
  // Project Kingdom plateau (north plateau, ~21 m): flat top inside the walls, a wide noisy rock slope
  // down to the cloud sea, and a cutting carved along the gorge bridge so the deck lands at the gate.
  const kdx = x - KINGDOM_CENTER.x;
  const kdz = z - KINGDOM_CENTER.z;
  const ka = Math.atan2(kdz, kdx);
  const kr = KINGDOM_RADIUS + 1.6 + Math.sin(ka * 3 + 0.7) * 0.7 + Math.sin(ka * 5 - 1.1) * 0.35;
  const kd = Math.hypot(kdx, kdz);
  let kplat = KINGDOM_Y * smoothstep(-5.2, 1.8, kr - kd);
  if (kplat > 0.01 && kd > 15.4) {
    const bd = kingdomBridgeDist(x, z);
    if (bd < 3.2) kplat *= 1 - smoothstep(1.7, 3.0, bd) * smoothstep(15.6, 16.6, kd);
  }
  if (kplat > h) h = kplat;
  // island edges
  h -= 26 * smoothstep(cliffEdge(x), cliffEdge(x) + 4.5, z);
  h -= 26 * smoothstep(-26, -31, x);
  h -= 26 * smoothstep(60, 65, x);
  h -= 26 * smoothstep(-58, -63, z);
  return h;
}

export function terrainHeight(x: number, z: number): number {
  let h = baseHeight(x, z);
  const s = nearestStream(x, z);
  const bank = smoothstep(0.9, 3.0, s.dist);
  const bed = s.waterY - 0.55;
  if (h > bed) h = bed + (h - bed) * bank;
  // flatten the village green
  const gd = Math.hypot(x - GREEN_CENTER.x, z - GREEN_CENTER.z);
  const gw = 1 - smoothstep(GREEN_CENTER.r - 1.2, GREEN_CENTER.r + 1.8, gd);
  h = lerp(h, 0.18, gw * 0.55);
  return h;
}

export function terrainNormal(x: number, z: number, eps = 0.35): THREE.Vector3 {
  const hL = terrainHeight(x - eps, z);
  const hR = terrainHeight(x + eps, z);
  const hD = terrainHeight(x, z - eps);
  const hU = terrainHeight(x, z + eps);
  const n = new THREE.Vector3(hL - hR, 2 * eps, hD - hU);
  return n.normalize();
}

export const TERRAIN_BOUNDS = { minX: -36, maxX: 68, minZ: -62, maxZ: 26 };

export const SANCTUARY_CENTER = { x: 44, z: 0 };
export const SANCTUARY_RADIUS = 15;
export const SANCTUARY_Y = 14.5;

export const KINGDOM_CENTER = { x: 38, z: -40 };
export const KINGDOM_RADIUS = 17.5;
export const KINGDOM_Y = 21;

export interface TerrainGeometryData {
  geometry: THREE.BufferGeometry;
  heights: Float32Array;
  width: number;
  depth: number;
  cols: number;
  rows: number;
}

export function buildTerrainGeometry(step = 1): TerrainGeometryData {
  const { minX, maxX, minZ, maxZ } = TERRAIN_BOUNDS;
  const cols = Math.round((maxX - minX) / step) + 1;
  const rows = Math.round((maxZ - minZ) / step) + 1;
  const count = cols * rows;
  const positions = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);
  const colors = new Float32Array(count * 3);
  const masks = new Float32Array(count * 4);
  const heights = new Float32Array(count);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      const x = minX + c * step;
      const z = minZ + r * step;
      const h = terrainHeight(x, z);
      heights[i] = h;
      positions[i * 3] = x;
      positions[i * 3 + 1] = h;
      positions[i * 3 + 2] = z;
      uvs[i * 2] = x / 2;
      uvs[i * 2 + 1] = z / 2;

      const n = terrainNormal(x, z, 0.5);
      const slope = 1 - n.y;
      const s = nearestStream(x, z);
      const path = nearestPath(x, z);
      const gd = Math.hypot(x - GREEN_CENTER.x, z - GREEN_CENTER.z);

      let wRock = smoothstep(0.24, 0.42, slope);
      if (z > cliffEdge(x) - 0.6 || x < -25 || x > 35 || z < -43 || h < -1.5) wRock = 1;
      if (s.dist < 0.9) wRock = Math.max(wRock, 0.5 * (1 - smoothstep(0.35, 0.9, s.dist)));
      let wCobble = 1 - smoothstep(GREEN_CENTER.r - 0.4, GREEN_CENTER.r + 0.5, gd);
      if ((path.id === 'to-storehouse' || path.id === 'bridge-to-green') && path.dist < path.width / 2 + 0.2) wCobble = Math.max(wCobble, 1 - smoothstep(path.width / 2, path.width / 2 + 0.5, path.dist));
      let wDirt = 1 - smoothstep(path.width / 2 - 0.1, path.width / 2 + 0.55, path.dist);
      if (s.dist < 1.5) wDirt = Math.max(wDirt, 0.35 * (1 - smoothstep(0.8, 1.5, s.dist)));
      wDirt *= 1 - wCobble;
      wRock *= 1 - wCobble * 0.8;
      let wGrass = Math.max(0, 1 - wRock - wCobble - wDirt);
      const total = wGrass + wRock + wCobble + wDirt || 1;
      wGrass /= total;
      wRock /= total;
      wCobble /= total;
      wDirt /= total;
      masks[i * 4] = wGrass;
      masks[i * 4 + 1] = wDirt;
      masks[i * 4 + 2] = wCobble;
      masks[i * 4 + 3] = wRock;

      // subtle brightness variation for hand-painted feel
      const nz = fbm(x * 0.22 + 3.1, z * 0.22 - 1.7, 3);
      const bright = 0.94 + nz * 0.08;
      colors[i * 3] = bright;
      colors[i * 3 + 1] = bright;
      colors[i * 3 + 2] = bright;
    }
  }

  const indices: number[] = [];
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const a = r * cols + c;
      const b = a + 1;
      const d = a + cols;
      const e = d + 1;
      indices.push(a, d, b, b, d, e);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aMask', new THREE.BufferAttribute(masks, 4));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  geometry.computeBoundingBox();
  return { geometry, heights, width: maxX - minX, depth: maxZ - minZ, cols, rows };
}

/** Ribbon geometry following a spline, draped on the terrain. */
export function buildRibbonGeometry(
  samples: { x: number; z: number }[],
  width: number,
  opts: { yOffset?: number; tile?: number; widthFn?: (t: number) => number; yFn?: (x: number, z: number, t: number) => number } = {},
): THREE.BufferGeometry {
  const n = samples.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const tile = opts.tile ?? 2;
  const yOffset = opts.yOffset ?? 0.05;
  let dist = 0;
  for (let i = 0; i < n; i++) {
    const p = samples[i];
    const prev = samples[Math.max(0, i - 1)];
    const next = samples[Math.min(n - 1, i + 1)];
    const tx = next.x - prev.x;
    const tz = next.z - prev.z;
    const tl = Math.hypot(tx, tz) || 1;
    const nx = -tz / tl;
    const nz = tx / tl;
    if (i > 0) dist += Math.hypot(p.x - samples[i - 1].x, p.z - samples[i - 1].z);
    const t = i / (n - 1);
    const w = (opts.widthFn ? opts.widthFn(t) : 1) * width * 0.5;
    for (const side of [-1, 1]) {
      const x = p.x + nx * w * side;
      const z = p.z + nz * w * side;
      const y = (opts.yFn ? opts.yFn(x, z, t) : terrainHeight(x, z)) + yOffset;
      positions.push(x, y, z);
      uvs.push((side * w) / tile, dist / tile);
    }
    if (i < n - 1) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Stream water ribbon at the water surface height. */
export function buildStreamGeometry(): THREE.BufferGeometry {
  const samples = STREAM_SAMPLES;
  const n = samples.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let dist = 0;
  for (let i = 0; i < n; i++) {
    const p = samples[i];
    const prev = samples[Math.max(0, i - 1)];
    const next = samples[Math.min(n - 1, i + 1)];
    const tx = next.x - prev.x;
    const tz = next.z - prev.z;
    const tl = Math.hypot(tx, tz) || 1;
    const nx = -tz / tl;
    const nz = tx / tl;
    if (i > 0) dist += Math.hypot(p.x - samples[i - 1].x, p.z - samples[i - 1].z);
    const t = i / (n - 1);
    const w = lerp(1.35, 1.75, smoothstep(0.1, 0.9, t)) * (0.85 + 0.15 * Math.sin(t * 17));
    for (const side of [-1, 1]) {
      positions.push(p.x + nx * w * side, p.y, p.z + nz * w * side);
      uvs.push(side * 0.5 + 0.5, dist / 3);
    }
    if (i < n - 1) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export const PALETTE_HEX = PALETTE;
