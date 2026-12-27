import { cameraOffset } from '@/game/systems/camera';
import {
  KINGDOM,
  KINGDOM_BANNERS,
  KINGDOM_GATE,
  KINGDOM_HALL,
  KINGDOM_PAVILIONS,
  KINGDOM_TORCHES,
} from '@/game/world/kingdom/layout';

/** Axis-aligned occluder volume (centre + half extents) used by the orbit camera solver. */
export interface OccluderBox {
  x: number;
  y: number;
  z: number;
  hw: number;
  hh: number;
  hd: number;
}

export interface OrbitLimit {
  yawMin: number;
  yawMax: number;
  pitchMin: number;
  pitchMax: number;
  distMin: number;
  distMax: number;
}

export interface OrbitSolve {
  yaw: number;
  pitch: number;
  dist: number;
  adjusted: boolean;
}

/** Slab test: does the segment a→b pass through the box (expanded by pad)? */
export function segmentHitsBox(
  a: { x: number; y: number; z: number },
  b: { x: number; y: number; z: number },
  box: OccluderBox,
  pad = 0,
): boolean {
  const minX = box.x - box.hw - pad;
  const maxX = box.x + box.hw + pad;
  const minY = box.y - box.hh - pad;
  const maxY = box.y + box.hh + pad;
  const minZ = box.z - box.hd - pad;
  const maxZ = box.z + box.hd + pad;
  let t0 = 0;
  let t1 = 1;
  const axes: [number, number, number, number][] = [
    [a.x, b.x - a.x, minX, maxX],
    [a.y, b.y - a.y, minY, maxY],
    [a.z, b.z - a.z, minZ, maxZ],
  ];
  for (const [o, d, lo, hi] of axes) {
    if (Math.abs(d) < 1e-9) {
      if (o < lo || o > hi) return false;
      continue;
    }
    let ta = (lo - o) / d;
    let tb = (hi - o) / d;
    if (ta > tb) [ta, tb] = [tb, ta];
    if (ta > t0) t0 = ta;
    if (tb < t1) t1 = tb;
    if (t0 > t1) return false;
  }
  return true;
}

export function segmentBlocked(
  a: { x: number; y: number; z: number },
  b: { x: number; y: number; z: number },
  boxes: OccluderBox[],
  pad = 0.18,
): boolean {
  for (const box of boxes) if (segmentHitsBox(a, b, box, pad)) return true;
  return false;
}

export function pointInBoxes(p: { x: number; y: number; z: number }, boxes: OccluderBox[], pad = 0.15): boolean {
  for (const box of boxes) {
    if (Math.abs(p.x - box.x) <= box.hw + pad && Math.abs(p.y - box.y) <= box.hh + pad && Math.abs(p.z - box.z) <= box.hd + pad) return true;
  }
  return false;
}

const PITCH_STEPS = [0, 0.05, 0.1, 0.16, 0.24, 0.34, 0.46, 0.6];
const YAW_STEPS = [0, 0.1, -0.1, 0.22, -0.22, 0.36, -0.36, 0.5, -0.5];
const DIST_STEPS = [0, -0.08, -0.18, -0.3, -0.45];

/**
 * Keeps an orbit camera clear of occluder volumes: returns the desired orbit when the line
 * from the traveler to the camera is unobstructed, else the lowest-penalty adjustment
 * (raise the pitch, swing the yaw, pull in the distance) that is.
 */
export function resolveOrbit(
  target: { x: number; y: number; z: number },
  chest: { x: number; y: number; z: number },
  yaw: number,
  pitch: number,
  dist: number,
  boxes: OccluderBox[],
  lim: OrbitLimit,
): OrbitSolve {
  const clear = (ty: number, tx: number, tz: number, dd: number): boolean => {
    const [ox, oy, oz] = cameraOffset(ty, tx, dd);
    const cam = { x: target.x + ox, y: target.y + oy, z: target.z + oz };
    if (pointInBoxes(cam, boxes, 0.2)) return false;
    if (segmentBlocked(chest, cam, boxes)) return false;
    if (segmentBlocked(target, cam, boxes)) return false;
    return true;
  };
  if (clear(yaw, pitch, dist, dist)) return { yaw, pitch, dist, adjusted: false };
  const cands: { yaw: number; pitch: number; dist: number; pen: number }[] = [];
  for (const dp of PITCH_STEPS) {
    for (const dy of YAW_STEPS) {
      for (const dd of DIST_STEPS) {
        const p = Math.min(lim.pitchMax, pitch + dp);
        const y = Math.max(lim.yawMin, Math.min(lim.yawMax, yaw + dy));
        const d = Math.max(lim.distMin, Math.min(lim.distMax, dist * (1 + dd)));
        if (p === pitch && y === yaw && d === dist) continue;
        cands.push({ yaw: y, pitch: p, dist: d, pen: dp * 2.4 + Math.abs(dy) * 1.15 + Math.abs(dd) * 1.6 });
      }
    }
  }
  cands.sort((a, b) => a.pen - b.pen);
  for (const c of cands) {
    if (clear(c.yaw, c.pitch, c.dist, c.dist)) return { yaw: c.yaw, pitch: c.pitch, dist: c.dist, adjusted: true };
  }
  return { yaw, pitch, dist, adjusted: false };
}

/** Occluder volumes of the walled Project Kingdom (gatehouse, curtain wall, corner towers, great hall, pavilions). */
export function kingdomOccluders(): OccluderBox[] {
  const y = KINGDOM.y;
  const out: OccluderBox[] = [];
  // gatehouse towers + arch beam / medallion
  for (const sx of [-1, 1]) out.push({ x: KINGDOM_GATE.x + sx * 2.5, y: y + 4.2, z: KINGDOM_GATE.z, hw: 1.38, hh: 4.2, hd: 1.38 });
  out.push({ x: KINGDOM_GATE.x, y: y + 5.6, z: KINGDOM_GATE.z, hw: 2.0, hh: 0.78, hd: 0.66 });
  // curtain walls (towers of radius 15 around the plateau)
  for (const deg of [40.5, 49.5, 58.5, 67.5, 76.5, 103.5, 112.5, 121.5, 130.5, 139.5]) {
    const a = (deg * Math.PI) / 180;
    out.push({ x: KINGDOM.x + Math.cos(a) * 15.0, y: y + 1.45, z: KINGDOM.z + Math.sin(a) * 15.0, hw: 1.45, hh: 1.45, hd: 1.45 });
  }
  for (const deg of [34, 146]) {
    const a = (deg * Math.PI) / 180;
    out.push({ x: KINGDOM.x + Math.cos(a) * 15.0, y: y + 3.6, z: KINGDOM.z + Math.sin(a) * 15.0, hw: 1.8, hh: 3.6, hd: 1.8 });
  }
  // great hall (body + projecting front bay + corner towers)
  out.push({ x: KINGDOM_HALL.x, y: 21.42 + 5.7, z: KINGDOM_HALL.z, hw: 7.9, hh: 5.7, hd: 4.3 });
  out.push({ x: KINGDOM_HALL.x, y: 21.42 + 4.0, z: KINGDOM_HALL.z + 4.35, hw: 2.7, hh: 4.1, hd: 1.25 });
  // pavilions (base, posts and hip roof): footprint follows the pavilion rotation (4.4 × 3.6 m)
  for (const p of KINGDOM_PAVILIONS) {
    const wide = Math.abs(Math.sin(p.rotY)) > 0.5;
    out.push({ x: p.x, y: y + 2.0, z: p.z, hw: wide ? 1.85 : 2.25, hh: 2.05, hd: wide ? 2.25 : 1.85 });
  }
  return out;
}

/** Torch posts, banner poles and pavilion posts: the volumes that can block a project inspection shot. */
export function inspectOccluders(): OccluderBox[] {
  const y = KINGDOM.y;
  const out: OccluderBox[] = [];
  for (const [x, z] of KINGDOM_TORCHES) out.push({ x, y: y + 1.15, z, hw: 0.36, hh: 1.15, hd: 0.36 });
  for (const b of KINGDOM_BANNERS) out.push({ x: b.x, y: y + 2.6, z: b.z, hw: 0.32, hh: 2.6, hd: 0.32 });
  for (const p of KINGDOM_PAVILIONS) {
    for (const lx of [-1.9, 1.9]) {
      for (const lz of [-1.45, 1.45]) {
        const wx = p.x + lx * Math.cos(p.rotY) + lz * Math.sin(p.rotY);
        const wz = p.z - lx * Math.sin(p.rotY) + lz * Math.cos(p.rotY);
        out.push({ x: wx, y: y + 1.4, z: wz, hw: 0.16, hh: 1.4, hd: 0.16 });
      }
    }
  }
  return out;
}

/**
 * Inspection bearing for a project miniature: a low three-quarter front view under the pavilion eave,
 * swinging to the other side (then closer) when a torch or banner pole crosses the line to the camera.
 */
export function inspectView(
  frontYaw: number,
  aim: { x: number; y: number; z: number },
  chest: { x: number; y: number; z: number },
  boxes: OccluderBox[],
): OrbitSolve {
  const pitch = 0.18;
  for (const dist of [4.9, 4.4, 4.0, 5.4]) {
    for (const dy of [0, -0.16, 0.16, -0.26, 0.26]) {
      const yaw = frontYaw + dy;
      const [ox, oy, oz] = cameraOffset(yaw, pitch, dist);
      const cam = { x: aim.x + ox, y: aim.y + oy, z: aim.z + oz };
      if (pointInBoxes(cam, boxes, 0.2)) continue;
      if (boxes.some((b) => Math.hypot(b.x - cam.x, b.z - cam.z) < 2.0)) continue;
      if (segmentBlocked(chest, cam, boxes)) continue;
      if (segmentBlocked(aim, cam, boxes)) continue;
      return { yaw, pitch, dist, adjusted: dy !== 0 || dist !== 4.9 };
    }
  }
  return { yaw: frontYaw - 0.16, pitch, dist: 4.9, adjusted: false };
}
