export interface FontRole {
  role: 'wordmark' | 'display' | 'narrative' | 'ui' | 'mono';
  family: string;
  fallback: string;
  cssVariable: string;
  minPx: number;
  usage: string;
  license: string;
}

export const FONT_ROLES: Record<FontRole['role'], FontRole> = {
  wordmark: {
    role: 'wordmark',
    family: 'PIXELVERSE Wordmark',
    fallback: 'Pixelify Sans, monospace',
    cssVariable: '--pv-font-wordmark',
    minPx: 32,
    usage: 'Title screen, loading, Atlas cover. Custom SVG pixel lettering drawn in code.',
    license: 'Original — this repository',
  },
  display: {
    role: 'display',
    family: 'Pixelify Sans',
    fallback: 'Silkscreen, monospace',
    cssVariable: '--pv-font-display',
    minPx: 16,
    usage: 'Location titles, labels, buttons at 16 px and up.',
    license: 'SIL Open Font License 1.1',
  },
  narrative: {
    role: 'narrative',
    family: 'Alegreya',
    fallback: 'Georgia, serif',
    cssVariable: '--pv-font-narrative',
    minPx: 18,
    usage: 'Dialogue, lore, Atlas prose. Carries anything longer than two lines.',
    license: 'SIL Open Font License 1.1',
  },
  ui: {
    role: 'ui',
    family: 'Inter',
    fallback: 'system-ui, sans-serif',
    cssVariable: '--pv-font-ui',
    minPx: 13,
    usage: 'Controls, captions, metadata.',
    license: 'SIL Open Font License 1.1',
  },
  mono: {
    role: 'mono',
    family: 'JetBrains Mono',
    fallback: 'ui-monospace, monospace',
    cssVariable: '--pv-font-mono',
    minPx: 12,
    usage: 'Project tech tags, code snippets.',
    license: 'SIL Open Font License 1.1',
  },
};

export const TYPE_SCALE = {
  displayXl: 56,
  displayLg: 40,
  displayMd: 28,
  displaySm: 20,
  narrativeLg: 22,
  narrativeMd: 19,
  uiMd: 15,
  uiSm: 13,
  monoSm: 12,
} as const;
