import { describe, expect, it } from 'vitest';
import {
  LOCATION_SCRIPTS,
  PALETTE,
  PALETTE_ENTRIES,
  isPaletteColor,
  paletteIndex,
} from '@/game/theme/palette';

describe('PIXELVERSE master palette', () => {
  it('has exactly 25 unique named colors', () => {
    const hexes = Object.values(PALETTE).map((h) => h.toUpperCase());
    expect(hexes).toHaveLength(25);
    expect(new Set(hexes).size).toBe(25);
    expect(PALETTE_ENTRIES).toHaveLength(25);
    expect(new Set(PALETTE_ENTRIES.map((e) => e.name)).size).toBe(25);
  });

  it('uses valid 6-digit hex values', () => {
    for (const hex of Object.values(PALETTE)) {
      expect(hex).toMatch(/^#[0-9A-F]{6}$/);
    }
  });

  it('keeps every location script color inside the master palette', () => {
    for (const script of Object.values(LOCATION_SCRIPTS)) {
      expect(script.colors.length).toBeGreaterThanOrEqual(5);
      for (const key of script.colors) {
        expect(PALETTE[key], `${script.id} -> ${key}`).toBeDefined();
        expect(isPaletteColor(PALETTE[key])).toBe(true);
      }
      for (const key of [
        script.sky.zenith,
        script.sky.horizon,
        script.sky.sun,
        script.fog,
        script.keyLight,
        script.fillLight,
        script.accent,
      ]) {
        expect(PALETTE[key], `${script.id} role -> ${key}`).toBeDefined();
      }
    }
  });

  it('defines the five location scripts from the design proposal', () => {
    expect(Object.keys(LOCATION_SCRIPTS).sort()).toEqual([
      'distant-islets',
      'journey-tower',
      'origin-village',
      'project-kingdom',
      'skill-sanctuary',
    ]);
  });

  it('resolves palette indices case-insensitively', () => {
    expect(paletteIndex('#ffc857')).toBe(paletteIndex('#FFC857'));
    expect(paletteIndex('#000000')).toBe(-1);
  });
});
