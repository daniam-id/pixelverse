import { describe, expect, it } from 'vitest';
import { createPlayerState, followPath, movePlayer, MOVE } from '@/game/systems/movement';
import { resolveCollision } from '@/game/systems/collision';
import type { Collider } from '@/game/world/kit/types';

const openCtx = { colliders: [] as Collider[], walkable: () => true };

describe('player movement', () => {
  it('accelerates from rest toward max speed', () => {
    let s = createPlayerState(0, 0);
    s = movePlayer(s, { moveX: 0, moveZ: 1 }, 0.1, openCtx);
    expect(s.speed).toBeGreaterThan(1);
    expect(s.speed).toBeLessThan(MOVE.maxSpeed);
    for (let i = 0; i < 60; i++) s = movePlayer(s, { moveX: 0, moveZ: 1 }, 1 / 60, openCtx);
    expect(s.speed).toBeCloseTo(MOVE.maxSpeed, 1);
    expect(s.z).toBeGreaterThan(2);
  });

  it('decelerates to rest when input stops', () => {
    let s = createPlayerState(0, 0);
    for (let i = 0; i < 60; i++) s = movePlayer(s, { moveX: 1, moveZ: 0 }, 1 / 60, openCtx);
    expect(s.speed).toBeGreaterThan(4);
    for (let i = 0; i < 40; i++) s = movePlayer(s, { moveX: 0, moveZ: 0 }, 1 / 60, openCtx);
    expect(s.speed).toBe(0);
  });

  it('sprints faster than walking', () => {
    let walk = createPlayerState(0, 0);
    let sprint = createPlayerState(0, 0);
    for (let i = 0; i < 90; i++) {
      walk = movePlayer(walk, { moveX: 0, moveZ: 1 }, 1 / 60, openCtx);
      sprint = movePlayer(sprint, { moveX: 0, moveZ: 1, sprint: true }, 1 / 60, openCtx);
    }
    expect(sprint.speed).toBeCloseTo(MOVE.sprintSpeed, 1);
    expect(sprint.speed).toBeGreaterThan(walk.speed + 1.5);
  });

  it('stops against a circle collider without penetrating', () => {
    const colliders: Collider[] = [{ type: 'circle', x: 3, z: 0, r: 1 }];
    const ctx = { colliders, walkable: (x: number, z: number) => !colliders.some((c) => c.type === 'circle' && Math.hypot(x - c.x, z - c.z) < c.r + 0.3) };
    let s = createPlayerState(0, 0);
    for (let i = 0; i < 180; i++) s = movePlayer(s, { moveX: 1, moveZ: 0 }, 1 / 60, ctx);
    expect(s.x).toBeLessThan(3 - 1);
    expect(Math.hypot(s.x - 3, s.z - 0)).toBeGreaterThanOrEqual(1 + 0.38 - 0.05);
  });

  it('slides around a rotated box collider', () => {
    const colliders: Collider[] = [{ type: 'box', x: 2, z: 0, w: 1.5, d: 3, rot: 0.3 }];
    const ctx = { colliders, walkable: (x: number, z: number) => resolveCollision(x, z, 0.38, colliders).x === x && resolveCollision(x, z, 0.38, colliders).z === z };
    let s = createPlayerState(0, 1.2);
    for (let i = 0; i < 240; i++) s = movePlayer(s, { moveX: 1, moveZ: 0.2 }, 1 / 60, ctx);
    expect(s.x).toBeGreaterThan(1.5);
  });

  it('follows a path and arrives within 0.25 m', () => {
    const path = [
      { x: 2, z: 0 },
      { x: 4, z: 2 },
      { x: 6, z: 2 },
    ];
    let s = createPlayerState(0, 0);
    let idx = 0;
    let arrived = false;
    for (let i = 0; i < 600 && !arrived; i++) {
      const r = followPath(s, path, idx, 1 / 60, openCtx);
      s = r.state;
      idx = r.pathIndex;
      arrived = r.arrived;
    }
    expect(arrived).toBe(true);
    expect(Math.hypot(s.x - 6, s.z - 2)).toBeLessThanOrEqual(0.25);
  });

  it('turns to face the direction of travel', () => {
    let s = createPlayerState(0, 0, 0);
    for (let i = 0; i < 60; i++) s = movePlayer(s, { moveX: 1, moveZ: 0 }, 1 / 60, openCtx);
    expect(Math.sin(s.facing)).toBeGreaterThan(0.9);
  });
});
