import type { AtlasIconId } from './atlas';
import type { RuneId } from './skills';

/**
 * Pixel glyphs on a 10 × 10 grid, drawn as SVG paths: the Atlas section icons and the
 * six Sanctuary runes. Shared by the static Atlas pages and the in-game Atlas overlay.
 */
export const SECTION_GLYPHS: Record<AtlasIconId, string[]> = {
  compass: [
    '....##....',
    '...####...',
    '..#.##.#..',
    '.#..##..#.',
    '##########',
    '.#..##..#.',
    '..#.##.#..',
    '...####...',
    '....##....',
    '..........',
  ],
  keepsake: [
    '##########',
    '#........#',
    '#..####..#',
    '#..#..#..#',
    '#..####..#',
    '#........#',
    '##########',
    '..##..##..',
    '..##..##..',
    '..........',
  ],
  rune: [
    '...####...',
    '..#....#..',
    '.#.#..#.#.',
    '.#..##..#.',
    '.#..##..#.',
    '.#.#..#.#.',
    '..#....#..',
    '...####...',
    '..........',
    '..........',
  ],
  road: [
    '..........',
    '......##..',
    '....####..',
    '....##....',
    '..####....',
    '..##......',
    '####......',
    '##........',
    '..........',
    '..........',
  ],
  seal: [
    '...####...',
    '..#....#..',
    '.#..##..#.',
    '.#.####.#.',
    '.#..##..#.',
    '.#......#.',
    '..#....#..',
    '...####...',
    '..........',
    '..........',
  ],
};

const RUNE_GLYPHS: Record<RuneId, string[]> = {
  'rune-light': [
    '....##....',
    '....##....',
    '###.##.###',
    '.#..##..#.',
    '.#.####.#.',
    '.#..##..#.',
    '###.##.###',
    '....##....',
    '....##....',
    '..........',
  ],
  'rune-motion': [
    '....###...',
    '..##...#..',
    '.#..#...#.',
    '.#...#..#.',
    '.#...#.#..',
    '.#..##....',
    '.#.#......',
    '..##......',
    '..........',
    '..........',
  ],
  'rune-sound': [
    '....#.....',
    '...#..#...',
    '..#.#..#..',
    '..#.#...#.',
    '..#..#..#.',
    '...#.#.#..',
    '...#..#...',
    '....#.....',
    '..........',
    '..........',
  ],
  'rune-weather': [
    '...####...',
    '..#....#..',
    '.#......#.',
    '.#..##..#.',
    '.#..#.#.#.',
    '..#....#..',
    '...#..#...',
    '....##....',
    '..........',
    '..........',
  ],
  'rune-making': [
    '..##..##..',
    '.#..#..#..',
    '.##.##.##.',
    '..#.##.#..',
    '.##.##.##.',
    '.#..#..#..',
    '..##..##..',
    '..........',
    '..........',
    '..........',
  ],
  'rune-gravity': [
    '...####...',
    '..#....#..',
    '.#......#.',
    '.#..##..#.',
    '.#..##..#.',
    '.#......#.',
    '..#....#..',
    '...####...',
    '..........',
    '..........',
  ],
};

export function glyphPath(rows: string[]): string {
  let d = '';
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x += 1) {
      if (row[x] === '#') d += `M${x} ${y}h1v1h-1z`;
    }
  });
  return d;
}

export const sectionGlyphPath = (icon: AtlasIconId) => glyphPath(SECTION_GLYPHS[icon]);
export const runeGlyphPath = (rune: RuneId) => glyphPath(RUNE_GLYPHS[rune]);

/** Keepsake glyphs name either an Atlas icon or a Sanctuary rune. */
export function keepsakeGlyphPath(glyph: string): string {
  if (glyph in SECTION_GLYPHS) return sectionGlyphPath(glyph as AtlasIconId);
  if (glyph in RUNE_GLYPHS) return runeGlyphPath(glyph as RuneId);
  return sectionGlyphPath('keepsake');
}
