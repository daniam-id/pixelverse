import type { Collider } from '@/game/world/kit/types';
import { resolveCollision } from './collision';
import { isWalkablePoint, PLAYER_RADIUS } from './nav';
import { walkHeight } from '@/game/world/village/layout';

export interface PlayerState {
  x: number;
  z: number;
  vx: number;
  vz: number;
  facing: number;
  speed: number;
}

export interface MoveInput {
  moveX: number;
  moveZ: number;
  sprint?: boolean;
}

export interface MoveContext {
  colliders: Collider[];
  walkable?: (x: number, z: number) => boolean;
}

export const MOVE = {
  accel: 34,
  decel: 28,
  maxSpeed: 4.4,
  sprintSpeed: 6.8,
  turnRate: 12,
  arriveRadius: 0.25,
};

export function createPlayerState(x: number, z: number, facing = Math.PI): PlayerState {
  return { x, z, vx: 0, vz: 0, facing, speed: 0 };
}

const MAX_STEP_UP = 0.9;

function tryMove(x: number, z: number, nx: number, nz: number, ctx: MoveContext): { x: number; z: number } {
  const walkable = ctx.walkable ?? ((px: number, pz: number) => isWalkablePoint(px, pz, ctx.colliders));
  const h0 = walkHeight(x, z);
  const ok = (px: number, pz: number) => walkable(px, pz) && Math.abs(walkHeight(px, pz) - h0) <= MAX_STEP_UP;
  const resolved = resolveCollision(nx, nz, PLAYER_RADIUS, ctx.colliders);
  if (ok(resolved.x, resolved.z)) return resolved;
  // slide along X
  const rx = resolveCollision(nx, z, PLAYER_RADIUS, ctx.colliders);
  if (ok(rx.x, rx.z)) return rx;
  // slide along Z
  const rz = resolveCollision(x, nz, PLAYER_RADIUS, ctx.colliders);
  if (ok(rz.x, rz.z)) return rz;
  return { x, z };
}

export function movePlayer(state: PlayerState, input: MoveInput, dt: number, ctx: MoveContext): PlayerState {
  const step = Math.min(dt, 0.05);
  let ix = input.moveX;
  let iz = input.moveZ;
  const len = Math.hypot(ix, iz);
  if (len > 1) {
    ix /= len;
    iz /= len;
  }
  const maxSpeed = input.sprint ? MOVE.sprintSpeed : MOVE.maxSpeed;
  let vx = state.vx;
  let vz = state.vz;
  if (len > 0.05) {
    const targetVx = ix * maxSpeed;
    const targetVz = iz * maxSpeed;
    const dvx = targetVx - vx;
    const dvz = targetVz - vz;
    const dv = Math.hypot(dvx, dvz);
    const maxDelta = MOVE.accel * step;
    if (dv <= maxDelta || dv < 0.0001) {
      vx = targetVx;
      vz = targetVz;
    } else {
      vx += (dvx / dv) * maxDelta;
      vz += (dvz / dv) * maxDelta;
    }
  } else {
    const sp = Math.hypot(vx, vz);
    const drop = MOVE.decel * step;
    if (sp <= drop) {
      vx = 0;
      vz = 0;
    } else {
      vx -= (vx / sp) * drop;
      vz -= (vz / sp) * drop;
    }
  }
  const nx = state.x + vx * step;
  const nz = state.z + vz * step;
  const pos = tryMove(state.x, state.z, nx, nz, ctx);
  if (pos.x === state.x && pos.z === state.z && (vx !== 0 || vz !== 0)) {
    // blocked: damp velocity
    vx *= 0.2;
    vz *= 0.2;
  }
  const speed = Math.hypot(vx, vz);
  let facing = state.facing;
  if (speed > 0.25) {
    const target = Math.atan2(vx, vz);
    let diff = target - facing;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    facing += diff * Math.min(1, MOVE.turnRate * step);
  }
  return { x: pos.x, z: pos.z, vx, vz, facing, speed };
}

export interface PathFollowResult {
  state: PlayerState;
  pathIndex: number;
  arrived: boolean;
}

export function followPath(
  state: PlayerState,
  path: { x: number; z: number }[],
  pathIndex: number,
  dt: number,
  ctx: MoveContext,
  sprint = false,
): PathFollowResult {
  if (pathIndex >= path.length) {
    return { state: movePlayer(state, { moveX: 0, moveZ: 0 }, dt, ctx), pathIndex, arrived: true };
  }
  const target = path[pathIndex];
  const dx = target.x - state.x;
  const dz = target.z - state.z;
  const dist = Math.hypot(dx, dz);
  if (dist <= MOVE.arriveRadius) {
    const nextIndex = pathIndex + 1;
    if (nextIndex >= path.length) {
      const stopped = movePlayer(state, { moveX: 0, moveZ: 0 }, dt, ctx);
      return { state: stopped, pathIndex: nextIndex, arrived: true };
    }
    return followPath(state, path, nextIndex, dt, ctx, sprint);
  }
  // slow down near the final waypoint to avoid overshoot
  const isLast = pathIndex === path.length - 1;
  const slow = isLast ? Math.min(1, dist / 1.2) : 1;
  const next = movePlayer(state, { moveX: (dx / dist) * slow, moveZ: (dz / dist) * slow, sprint }, dt, ctx);
  const nd = Math.hypot(target.x - next.x, target.z - next.z);
  if (nd <= MOVE.arriveRadius) {
    const nextIndex = pathIndex + 1;
    return { state: next, pathIndex: nextIndex, arrived: nextIndex >= path.length };
  }
  return { state: next, pathIndex, arrived: false };
}
