import type { Collider } from '@/game/world/kit/types';

export interface Vec2 {
  x: number;
  z: number;
}

/** Push a circle (x, z, radius) out of all colliders. Returns resolved position. */
export function resolveCollision(x: number, z: number, radius: number, colliders: Collider[]): Vec2 {
  let px = x;
  let pz = z;
  for (let iter = 0; iter < 3; iter++) {
    let moved = false;
    for (const c of colliders) {
      if (c.type === 'circle') {
        const dx = px - c.x;
        const dz = pz - c.z;
        const min = c.r + radius;
        const d2 = dx * dx + dz * dz;
        if (d2 < min * min) {
          const d = Math.sqrt(d2) || 0.0001;
          const push = min - d;
          px += (dx / d) * push;
          pz += (dz / d) * push;
          moved = true;
        }
      } else {
        const dx = px - c.x;
        const dz = pz - c.z;
        const cos = Math.cos(-c.rot);
        const sin = Math.sin(-c.rot);
        const lx = dx * cos + dz * sin;
        const lz = -dx * sin + dz * cos;
        const hw = c.w / 2 + radius;
        const hd = c.d / 2 + radius;
        if (Math.abs(lx) < hw && Math.abs(lz) < hd) {
          const ox = hw - Math.abs(lx);
          const oz = hd - Math.abs(lz);
          let nlx = lx;
          let nlz = lz;
          if (ox < oz) nlx = Math.sign(lx || 1) * hw;
          else nlz = Math.sign(lz || 1) * hd;
          const wcos = Math.cos(c.rot);
          const wsin = Math.sin(c.rot);
          px = c.x + nlx * wcos + nlz * wsin;
          pz = c.z - nlx * wsin + nlz * wcos;
          moved = true;
        }
      }
    }
    if (!moved) break;
  }
  return { x: px, z: pz };
}

export function isBlocked(x: number, z: number, radius: number, colliders: Collider[]): boolean {
  for (const c of colliders) {
    if (c.type === 'circle') {
      if (Math.hypot(x - c.x, z - c.z) < c.r + radius) return true;
    } else {
      const dx = x - c.x;
      const dz = z - c.z;
      const cos = Math.cos(-c.rot);
      const sin = Math.sin(-c.rot);
      const lx = dx * cos + dz * sin;
      const lz = -dx * sin + dz * cos;
      if (Math.abs(lx) < c.w / 2 + radius && Math.abs(lz) < c.d / 2 + radius) return true;
    }
  }
  return false;
}
