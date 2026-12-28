import { describe, expect, it } from 'vitest';
import { ATLAS_HOME, ATLAS_SECTIONS, atlasSection } from '@/content/atlas';
import { SKILLS, SKILL_GROUPS, skillById } from '@/content/skills';
import { PROFILE } from '@/content/profile';
import { EXPERIENCE, EXPERIENCE_DEMO } from '@/content/experience';
import { CONTACT } from '@/content/contact';
import { PROJECTS } from '@/content/projects';
import { DEMO_LABEL, DEMO_NOTE, SITE } from '@/content/site';
import { runeGlyphPath, sectionGlyphPath } from '@/content/glyphPaths';
import { SANCTUARY_RUNES } from '@/game/world/sanctuary/layout';

describe('M4 — Atlas content model', () => {
  it('has the five rooms the brief asks for, in order, each with a static route', () => {
    expect(ATLAS_SECTIONS.map((s) => s.id)).toEqual(['profile', 'projects', 'skills', 'experience', 'contact']);
    expect(ATLAS_HOME).toBe('/atlas/');
    for (const s of ATLAS_SECTIONS) {
      expect(s.href).toBe(`/atlas/${s.id}/`);
      expect(s.label.length).toBeGreaterThan(3);
      expect(s.blurb.length).toBeGreaterThan(20);
      expect(atlasSection(s.id).label).toBe(s.label);
    }
  });

  it('places every skill once and keeps the game runes and the Atlas on one source', () => {
    const grouped = SKILL_GROUPS.flatMap((g) => g.runes);
    expect(grouped.sort()).toEqual(SKILLS.map((s) => s.id).sort());
    expect(new Set(grouped).size).toBe(SKILLS.length);
    expect(SANCTUARY_RUNES).toHaveLength(SKILLS.length);
    for (const rune of SANCTUARY_RUNES) {
      const skill = skillById(rune.id);
      expect(rune.name).toBe(skill.name);
      expect(rune.skill).toBe(skill.skill);
      expect(rune.body).toBe(skill.body);
      expect(rune.glyph).toBe(skill.glyph);
      expect(skill.craft.length).toBeGreaterThan(20);
      expect(skill.tools.length).toBeGreaterThan(1);
    }
  });

  it('labels every sample section as demonstration content, with the shared wording', () => {
    expect(PROFILE.demonstration).toBe(true);
    expect(EXPERIENCE_DEMO).toBe(true);
    expect(CONTACT.demonstration).toBe(true);
    expect(PROJECTS.every((p) => p.demonstration)).toBe(true);
    expect(DEMO_LABEL).toBe('Demonstration content');
    expect(DEMO_NOTE.length).toBeGreaterThan(20);
    expect(SITE.description.length).toBeGreaterThan(40);
  });

  it('gives each room enough real copy to read as a portfolio page', () => {
    expect(PROFILE.intro.length).toBeGreaterThan(1);
    expect(PROFILE.intro.join(' ').length).toBeGreaterThan(300);
    expect(PROFILE.facts.length).toBeGreaterThan(2);
    expect(PROFILE.keepsakes.length).toBeGreaterThan(1);
    expect(EXPERIENCE.length).toBeGreaterThan(1);
    for (const e of EXPERIENCE) {
      expect(e.role.length).toBeGreaterThan(2);
      expect(e.summary.length).toBeGreaterThan(40);
      expect(e.highlights.length).toBeGreaterThan(0);
    }
    expect(CONTACT.links.length).toBeGreaterThan(2);
    expect(CONTACT.links.every((l) => l.href === undefined)).toBe(true);
  });

  it('draws a pixel glyph for every section icon and every rune', () => {
    for (const s of ATLAS_SECTIONS) {
      const d = sectionGlyphPath(s.icon);
      expect(d.startsWith('M')).toBe(true);
      expect(d.length).toBeGreaterThan(40);
    }
    for (const s of SKILLS) {
      const d = runeGlyphPath(s.id);
      expect(d.startsWith('M')).toBe(true);
      expect(d.length).toBeGreaterThan(40);
    }
  });

  it('routes that the Atlas links to exist as static pages in the export', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const out = path.resolve('out');
    if (!fs.existsSync(out)) return; // unit run before a build: covered by the E2E suite
    for (const s of ATLAS_SECTIONS) {
      const file = path.join(out, s.href.replace(/^\//, ''), 'index.html');
      expect(fs.existsSync(file), `missing static page ${s.href}`).toBe(true);
      const html = fs.readFileSync(file, 'utf8');
      expect(html).toContain(s.label);
      expect(html).toContain('Property="og:title"'.replace('Property', 'property'));
    }
  });
});
