import { describe, expect, it } from 'vitest';
import {
  type OrbitLimit,
  inspectOccluders,
  inspectView,
  kingdomOccluders,
  pointInBoxes,
  resolveOrbit,
  segmentBlocked,
  segmentHitsBox,
  type OccluderBox,
} from '@/game/v3/cameraSolver';
import { KINGDOM, KINGDOM_PAVILIONS } from '@/game/world/kingdom/layout';
import { DEMO_NOTE, PROJECTS, getProject } from '@/content/projects';

const ORBIT: OrbitLimit = { yawMin: -0.42, yawMax: 0.18, pitchMin: 0.5, pitchMax: 1.08, distMin: 12, distMax: 23 };

const box = (x: number, y: number, z: number, hw: number, hh: number, hd: number): OccluderBox => ({ x, y, z, hw, hh, hd });

describe('M3-V3.1 camera occlusion solver', () => {
  it('detects a segment through an occluder and misses one that passes beside it', () => {
    const b = box(0, 1, 0, 1, 1, 1);
    expect(segmentHitsBox({ x: 0, y: 1, z: -5 }, { x: 0, y: 1, z: 5 }, b)).toBe(true);
    expect(segmentHitsBox({ x: 3, y: 1, z: -5 }, { x: 3, y: 1, z: 5 }, b)).toBe(false);
    // the segment ends before the box
    expect(segmentHitsBox({ x: 0, y: 1, z: -5 }, { x: 0, y: 1, z: -2 }, b)).toBe(false);
    expect(segmentBlocked({ x: 0, y: 1, z: -5 }, { x: 0, y: 1, z: 5 }, [b])).toBe(true);
  });

  it('flags a camera position inside an occluder volume', () => {
    const b = box(2, 1, 0, 1, 1, 1);
    expect(pointInBoxes({ x: 2, y: 1.2, z: 0.4 }, [b])).toBe(true);
    expect(pointInBoxes({ x: 2, y: 1.2, z: 2.6 }, [b])).toBe(false);
  });

  it('keeps the requested orbit when the view is clear', () => {
    const target = { x: 38, y: 23, z: -31 };
    const chest = { x: 38, y: 23, z: -31 };
    const solved = resolveOrbit(target, chest, -0.12, 0.62, 19, [], ORBIT);
    expect(solved.adjusted).toBe(false);
    expect(solved.yaw).toBe(-0.12);
    expect(solved.pitch).toBe(0.62);
    expect(solved.dist).toBe(19);
  });

  it('raises the pitch or swings the yaw to clear a wall between the traveler and the camera', () => {
    const target = { x: 38, y: 23, z: -31 };
    const chest = { x: 38, y: 23, z: -31 };
    // a tall slab sitting exactly where the default orbit puts the camera
    const slab = box(38, 26, -24, 5, 6, 0.6);
    const solved = resolveOrbit(target, chest, -0.12, 0.62, 19, [slab], ORBIT);
    expect(solved.adjusted).toBe(true);
    expect(Number.isFinite(solved.yaw)).toBe(true);
    expect(solved.pitch).toBeGreaterThan(0.62);
    expect(solved.pitch).toBeLessThanOrEqual(ORBIT.pitchMax);
  });

  it('clamps the solved orbit to the given limits', () => {
    const target = { x: 38, y: 23, z: -31 };
    const blocked = box(38, 26, -16, 40, 20, 6);
    const lim = { yawMin: -0.2, yawMax: 0.1, pitchMin: 0.5, pitchMax: 0.7, distMin: 15, distMax: 22 };
    const solved = resolveOrbit(target, target, 0, 0.55, 19, [blocked], lim);
    expect(solved.yaw).toBeGreaterThanOrEqual(lim.yawMin);
    expect(solved.yaw).toBeLessThanOrEqual(lim.yawMax);
    expect(solved.pitch).toBeGreaterThanOrEqual(lim.pitchMin);
    expect(solved.pitch).toBeLessThanOrEqual(lim.pitchMax);
    expect(solved.dist).toBeGreaterThanOrEqual(lim.distMin);
    expect(solved.dist).toBeLessThanOrEqual(lim.distMax);
  });

  it('describes the walled kingdom volumes: gate towers, curtain walls, hall and pavilions', () => {
    const boxes = kingdomOccluders();
    expect(boxes.length).toBeGreaterThanOrEqual(20);
    // the hall volume covers the raised podium and the roof ridge
    const hall = boxes.find((b) => Math.abs(b.x - KINGDOM.x) < 0.01 && b.hw > 7);
    expect(hall).toBeDefined();
    expect(hall!.y + hall!.hh).toBeGreaterThan(KINGDOM.y + 11);
    for (const p of KINGDOM_PAVILIONS) {
      expect(boxes.some((b) => Math.abs(b.x - p.x) < 0.01 && Math.abs(b.z - p.z) < 0.01)).toBe(true);
    }
  });

  it('frames each pavilion miniature under the eave with a clear line from the miniature', () => {
    const occl = inspectOccluders();
    for (const p of KINGDOM_PAVILIONS) {
      const aim = { x: p.x - 0.75 * Math.sin(p.rotY), y: KINGDOM.y + 1.42, z: p.z - 0.75 * Math.cos(p.rotY) };
      const chest = { x: aim.x, y: KINGDOM.y + 1.0, z: aim.z };
      const view = inspectView(p.focusYaw, aim, chest, occl);
      expect(view.pitch).toBeGreaterThan(0.1);
      expect(view.pitch).toBeLessThan(0.3);
      expect(view.dist).toBeGreaterThanOrEqual(4.0);
      expect(view.dist).toBeLessThanOrEqual(5.4);
      // the camera stays under the pavilion eave (roof starts at KINGDOM.y + 2.85)
      expect(aim.y + Math.sin(view.pitch) * view.dist).toBeLessThan(KINGDOM.y + 2.85);
      const cam = {
        x: aim.x + Math.sin(view.yaw) * view.dist * Math.cos(view.pitch),
        y: aim.y + Math.sin(view.pitch) * view.dist,
        z: aim.z + Math.cos(view.yaw) * view.dist * Math.cos(view.pitch),
      };
      expect(segmentBlocked(chest, cam, occl)).toBe(false);
      // the miniature stays in front of the pavilion opening rather than behind its back wall
      const fx = Math.sin(p.rotY);
      const fz = Math.cos(p.rotY);
      const camSide = (cam.x - p.x) * fx + (cam.z - p.z) * fz;
      expect(camSide).toBeGreaterThan(0);
    }
  });
});

describe('M3-V3.1 project presentation content', () => {
  it('carries three ordered, fully populated demonstration projects', () => {
    expect(PROJECTS).toHaveLength(3);
    expect(PROJECTS.map((p) => p.order)).toEqual(['Project I', 'Project II', 'Project III']);
    for (const p of PROJECTS) {
      expect(p.demonstration).toBe(true);
      expect(p.name.length).toBeGreaterThan(2);
      expect(p.tagline.length).toBeGreaterThan(8);
      for (const field of [p.overview, p.problem, p.solution, p.mediaCaption]) expect(field.length).toBeGreaterThan(20);
      expect(p.technologies.length).toBeGreaterThanOrEqual(3);
      expect(p.outcomes.length).toBeGreaterThanOrEqual(2);
      expect(p.links.length).toBeGreaterThanOrEqual(1);
      expect(p.action.length).toBeGreaterThan(3);
    }
  });

  it('labels the sample copy as demonstration content', () => {
    expect(DEMO_NOTE.toLowerCase()).toContain('demonstration');
    expect(DEMO_NOTE.toLowerCase()).toContain('sample content');
    for (const p of PROJECTS) expect(p.demonstration).toBe(true);
  });

  it('looks a project up by the id used by the pavilions', () => {
    for (const p of KINGDOM_PAVILIONS) {
      const project = getProject(p.id);
      expect(project).not.toBeNull();
      expect(project!.name).toBe(p.name);
    }
    expect(getProject('nope')).toBeNull();
    expect(getProject(null)).toBeNull();
  });

  it('keeps every link as a label until a real destination exists', () => {
    for (const p of PROJECTS) for (const l of p.links) expect(l.href ?? '').toMatch(/^(https:|$)/);
  });
});
