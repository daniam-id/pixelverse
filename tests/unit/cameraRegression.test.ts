import { describe, expect, it } from 'vitest';
import {
  inspectOccluders,
  inspectView,
  kingdomOccluders,
  pointInBoxes,
  resolveOrbit,
  segmentBlocked,
  type OccluderBox,
  type OrbitLimit,
} from '@/game/v3/cameraSolver';
import { cameraOffset } from '@/game/systems/camera';
import { KINGDOM, KINGDOM_PAVILIONS } from '@/game/world/kingdom/layout';
import { v3WalkHeight, v3Walkable } from '@/game/v3/layout';

/** Kingdom play camera defaults (SceneV3): the orbit the solver must keep clear. */
const PLAY: OrbitLimit & { yaw: number; pitch: number; dist: number } = {
  yaw: -0.12,
  pitch: 0.62,
  dist: 19,
  yawMin: -0.6,
  yawMax: 0.3,
  pitchMin: 0.5,
  pitchMax: 1.08,
  distMin: 10,
  distMax: 23,
};

const KINGDOM_BOXES = kingdomOccluders();
const INSPECT_BOXES = inspectOccluders();

function playTarget(x: number, z: number): { x: number; y: number; z: number } {
  const py = v3WalkHeight(x, z);
  return {
    x: 38 + (x - 38) * 0.55,
    y: 23.4 + (py + 1.25 - 23.4) * 0.55,
    z: -34.5 + (z + 34.5) * 0.55,
  };
}

describe('M3-V3.1 camera occlusion regressions', () => {
  it('keeps the play camera clear across the walkable kingdom (grid sweep)', () => {
    let cells = 0;
    const inside: string[] = [];
    const blocked: { x: number; z: number }[] = [];
    for (let x = 30.5; x <= 45.5; x += 1.25) {
      for (let z = -43; z <= -26; z += 1.1) {
        if (!v3Walkable(x, z)) continue;
        cells++;
        const target = playTarget(x, z);
        const chest = { x, y: v3WalkHeight(x, z) + 0.7, z };
        const solved = resolveOrbit(target, chest, PLAY.yaw, PLAY.pitch, PLAY.dist, KINGDOM_BOXES, PLAY);
        const [ox, oy, oz] = cameraOffset(solved.yaw, solved.pitch, solved.dist);
        const cam = { x: target.x + ox, y: target.y + oy, z: target.z + oz };
        if (pointInBoxes(cam, KINGDOM_BOXES, 0.2)) inside.push(`${x.toFixed(1)},${z.toFixed(1)}`);
        else if (segmentBlocked(chest, cam, KINGDOM_BOXES)) blocked.push({ x, z });
        expect(solved.pitch).toBeLessThanOrEqual(PLAY.pitchMax);
        expect(solved.pitch).toBeGreaterThanOrEqual(PLAY.pitchMin);
        expect(solved.dist).toBeLessThanOrEqual(PLAY.distMax);
        expect(solved.dist).toBeGreaterThanOrEqual(PLAY.distMin);
      }
    }
    expect(inside).toEqual([]);
    // every remaining blocked spot must be the traveler standing hard against a structure
    // (within 3.5 m of an occluder): those are the corners where no 10–23 m orbit can see past it
    for (const b of blocked) {
      const near = KINGDOM_BOXES.some((box) => Math.hypot(box.x - b.x, box.z - b.z) - Math.max(box.hw, box.hd) < 3.5);
      expect(near, `${b.x.toFixed(1)},${b.z.toFixed(1)} is blocked but not hugging a structure`).toBe(true);
    }
    // the solver clears the large majority of walkable positions outright
    expect(blocked.length / cells).toBeLessThan(0.12);
  });

  it('clears the review positions (courtyard, terrace, gate approach)', () => {
    const spots: [number, number][] = [
      [38, -31],
      [38, -28],
      [38, -33],
      [38, -27],
      [36, -31],
      [40, -31],
      [38, -36],
      [38, -40],
      [38, -29.5],
    ];
    for (const [x, z] of spots) {
      const target = playTarget(x, z);
      const chest = { x, y: v3WalkHeight(x, z) + 0.7, z };
      const solved = resolveOrbit(target, chest, PLAY.yaw, PLAY.pitch, PLAY.dist, KINGDOM_BOXES, PLAY);
      const [ox, oy, oz] = cameraOffset(solved.yaw, solved.pitch, solved.dist);
      const cam = { x: target.x + ox, y: target.y + oy, z: target.z + oz };
      expect(segmentBlocked(chest, cam, KINGDOM_BOXES), `${x},${z} chest blocked`).toBe(false);
      expect(segmentBlocked({ x, y: v3WalkHeight(x, z) + 1.45, z }, cam, KINGDOM_BOXES), `${x},${z} head blocked`).toBe(false);
      expect(pointInBoxes(cam, KINGDOM_BOXES, 0.2), `${x},${z} camera inside a volume`).toBe(false);
    }
  });

  it('leaves the tuned orbit alone when the courtyard view is already clear, and lifts it over the gate arch when not', () => {
    const open = resolveOrbit(playTarget(38, -40), { x: 38, y: v3WalkHeight(38, -40) + 0.7, z: -40 }, PLAY.yaw, PLAY.pitch, PLAY.dist, KINGDOM_BOXES, PLAY);
    expect(open.adjusted).toBe(false);
    expect(open.pitch).toBe(PLAY.pitch);
    // at the courtyard centre the gate arch beam crosses the default line: the solver lifts the pitch
    const arch = resolveOrbit(playTarget(38, -31), { x: 38, y: v3WalkHeight(38, -31) + 0.7, z: -31 }, PLAY.yaw, PLAY.pitch, PLAY.dist, KINGDOM_BOXES, PLAY);
    expect(arch.adjusted).toBe(true);
    expect(arch.pitch).toBeGreaterThan(PLAY.pitch);
  });

  it('frames every project miniature with a clear line and a camera under the eave', () => {
    for (const p of KINGDOM_PAVILIONS) {
      const aim = { x: p.x - 0.75 * Math.sin(p.rotY), y: KINGDOM.y + 1.42, z: p.z - 0.75 * Math.cos(p.rotY) };
      const chest = { x: aim.x, y: KINGDOM.y + 1.0, z: aim.z };
      const view = inspectView(p.focusYaw, aim, chest, INSPECT_BOXES);
      const [ox, oy, oz] = cameraOffset(view.yaw, view.pitch, view.dist);
      const cam = { x: aim.x + ox, y: aim.y + oy, z: aim.z + oz };
      expect(cam.y).toBeLessThan(KINGDOM.y + 2.85);
      expect(pointInBoxes(cam, INSPECT_BOXES, 0.2)).toBe(false);
      expect(segmentBlocked(aim, cam, INSPECT_BOXES)).toBe(false);
      // nothing may sit within 2 m of the inspection camera (no giant foreground props)
      for (const b of INSPECT_BOXES) expect(Math.hypot(b.x - cam.x, b.z - cam.z)).toBeGreaterThan(2.0);
      // the sight line passes under the eave, not through the roof
      expect(oy / view.dist).toBeLessThan(0.3);
    }
  });

  it('keeps the inspection corridor in front of each pavilion free of banners and torches', () => {
    // Regression for the b-terrace-1 banner that used to sit 0.3 m from the orrery inspection camera.
    const props = INSPECT_BOXES.filter((b) => Math.hypot(b.x - 30, b.z + 38) < 30);
    for (const p of KINGDOM_PAVILIONS) {
      const dx = Math.sin(p.focusYaw);
      const dz = Math.cos(p.focusYaw);
      const ox = p.x - 0.75 * dx;
      const oz = p.z - 0.75 * dz;
      for (let d = 1.2; d <= 4.5; d += 0.25) {
        const px = ox + dx * d;
        const pz = oz + dz * d;
        for (const b of props) {
          // props at head height (torches, banner poles) must not stand in the 1.2 m corridor
          if (Math.abs(b.x - px) < 1.2 && Math.abs(b.z - pz) < 1.2 && b.y - b.hh < KINGDOM.y + 3.2) {
            throw new Error(`${p.id}: prop at (${b.x.toFixed(1)}, ${b.z.toFixed(1)}) blocks the inspection corridor at d=${d}`);
          }
        }
      }
    }
  });

  it('keeps the lookout panorama camera out of the world', () => {
    const aim = { x: 42, y: 40, z: -74 };
    const [ox, oy, oz] = cameraOffset(-0.635, 0.169, 47.7);
    const cam: OccluderBox = { x: aim.x + ox, y: aim.y + oy, z: aim.z + oz, hw: 0, hh: 0, hd: 0 };
    expect(pointInBoxes(cam, KINGDOM_BOXES, 0.5)).toBe(false);
    expect(segmentBlocked(cam, aim, KINGDOM_BOXES)).toBe(false);
    // the camera looks down on the tower from above the cloud deck, clear of the cliff rim
    expect(cam.y).toBeGreaterThan(KINGDOM.y + 15);
  });
});
