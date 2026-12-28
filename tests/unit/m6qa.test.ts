import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { districtNear, districtNearInitial, type DistrictNearState } from '@/game/v3/districtNear';
import { countVisibleMeshes, type VisibleNode } from '@/game/v3/visibility';
import { KINGDOM } from '@/game/world/kingdom/layout';
import { SANCTUARY } from '@/game/world/sanctuary/layout';
import { PROJECTS } from '@/content/projects';
import { CONTACT } from '@/content/contact';
import { PROFILE } from '@/content/profile';
import { EXPERIENCE, EXPERIENCE_DEMO } from '@/content/experience';
import { SKILLS, SKILLS_DEMO } from '@/content/skills';
import { DEMO_LABEL, DEMO_NOTE, JOURNAL_DEMO } from '@/content/site';

const at = (x: number, z: number, district = 'village', heroShot: string | null = null): DistrictNearState => ({ heroShot, district, x, z });

describe('M6 — lazy district hysteresis', () => {
  it('kingdom mounts inside 34 units, stays until 46, and unmounts beyond that', () => {
    const near = at(KINGDOM.x, KINGDOM.z + 20);
    expect(districtNearInitial('kingdom', near)).toBe(false);
    expect(districtNear('kingdom', near, false)).toBe(true);
    expect(districtNear('kingdom', at(KINGDOM.x, KINGDOM.z + 40), true)).toBe(true);
    expect(districtNear('kingdom', at(KINGDOM.x, KINGDOM.z + 47), true)).toBe(false);
    expect(districtNear('kingdom', at(KINGDOM.x, KINGDOM.z + 40), false)).toBe(false);
  });

  it('sanctuary mounts inside 30 units, stays until 36, and unmounts beyond that', () => {
    expect(districtNear('sanctuary', at(SANCTUARY.x, SANCTUARY.z + 25), false)).toBe(true);
    expect(districtNear('sanctuary', at(SANCTUARY.x, SANCTUARY.z + 33), true)).toBe(true);
    expect(districtNear('sanctuary', at(SANCTUARY.x, SANCTUARY.z + 37), true)).toBe(false);
    expect(districtNear('sanctuary', at(SANCTUARY.x, SANCTUARY.z + 33), false)).toBe(false);
  });

  it('keeps the district mounted while the traveler is inside it or a hero shot frames it', () => {
    expect(districtNear('kingdom', at(KINGDOM.x + 80, KINGDOM.z, 'kingdom'), false)).toBe(true);
    expect(districtNear('kingdom', at(KINGDOM.x + 80, KINGDOM.z, 'bridge'), false)).toBe(true);
    expect(districtNear('kingdom', at(KINGDOM.x + 80, KINGDOM.z, 'village', 'kingdom'), false)).toBe(true);
    expect(districtNearInitial('kingdom', at(0, 0, 'kingdom'))).toBe(true);
    expect(districtNear('sanctuary', at(SANCTUARY.x + 80, SANCTUARY.z, 'sanctuary'), false)).toBe(true);
    expect(districtNear('sanctuary', at(SANCTUARY.x + 80, SANCTUARY.z, 'stair'), false)).toBe(true);
    expect(districtNear('sanctuary', at(SANCTUARY.x + 80, SANCTUARY.z, 'village', 'sanctuary'), false)).toBe(true);
    expect(districtNearInitial('sanctuary', at(0, 0, 'stair'))).toBe(true);
  });

  it('unmounts the other district while the traveler is away in one of them', () => {
    expect(districtNear('kingdom', at(KINGDOM.x, KINGDOM.z + 5, 'sanctuary'), true)).toBe(false);
    expect(districtNear('kingdom', at(KINGDOM.x, KINGDOM.z + 5, 'stair'), true)).toBe(false);
    expect(districtNear('sanctuary', at(SANCTUARY.x, SANCTUARY.z + 5, 'kingdom'), true)).toBe(false);
    expect(districtNear('sanctuary', at(SANCTUARY.x, SANCTUARY.z + 5, 'bridge'), true)).toBe(false);
  });
});

describe('M6 — effective visibility draw-call count', () => {
  const mesh = (visible = true, children: VisibleNode[] = []): VisibleNode => ({ isMesh: true, visible, children });
  const group = (visible = true, children: VisibleNode[] = []): VisibleNode => ({ visible, children });

  it('counts visible meshes and ignores non-mesh nodes', () => {
    expect(countVisibleMeshes(group(true, [mesh(), group(true, [mesh(), mesh()])]))).toBe(3);
    expect(countVisibleMeshes(group(true, [group(true, [])]))).toBe(0);
  });

  it('skips hidden meshes and every mesh under a hidden ancestor', () => {
    expect(countVisibleMeshes(group(true, [mesh(false), mesh(), group(false, [mesh(), group(true, [mesh()])])]))).toBe(1);
  });

  it('counts a mesh only when the whole ancestor chain is visible', () => {
    const root = group(true, [group(true, [group(true, [mesh()])]), group(true, [group(false, [mesh()])])]);
    expect(countVisibleMeshes(root)).toBe(1);
  });
});

describe('M6 — content readiness', () => {
  it('keeps every sample section flagged as demonstration until real copy lands', () => {
    expect(PROFILE.demonstration).toBe(true);
    expect(EXPERIENCE_DEMO).toBe(true);
    expect(CONTACT.demonstration).toBe(true);
    expect(PROJECTS.every((p) => p.demonstration === true)).toBe(true);
    expect(SKILLS_DEMO).toBe(true);
    expect(JOURNAL_DEMO).toBe(true);
    expect(SKILLS.length).toBe(6);
    expect(DEMO_LABEL.length).toBeGreaterThan(5);
    expect(DEMO_NOTE.length).toBeGreaterThan(20);
  });

  it('never invents a live contact link while the contact section is demonstration content', () => {
    expect(CONTACT.links.length).toBeGreaterThan(1);
    for (const link of CONTACT.links) {
      expect(link.href, `${link.label} has a live href while CONTACT.demonstration is true`).toBeUndefined();
      expect(link.detail.length).toBeGreaterThan(3);
      expect(link.note.length).toBeGreaterThan(5);
    }
  });

  it('ships the content intake checklist covering every editable content file', () => {
    const doc = fs.readFileSync(path.join(process.cwd(), 'docs/content-intake.md'), 'utf8');
    for (const file of ['profile.ts', 'projects.ts', 'skills.ts', 'experience.ts', 'contact.ts', 'site.ts']) {
      expect(doc, `docs/content-intake.md does not mention ${file}`).toContain(file);
    }
    expect(doc).toContain('demonstration');
    expect(doc).toContain('SKILLS_DEMO');
    expect(doc).toContain('JOURNAL_DEMO');
    expect(EXPERIENCE.length).toBeGreaterThan(1);
  });
});
