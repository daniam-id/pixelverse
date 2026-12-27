export const PALETTE = {
  midnightIndigo: '#1B1F3B',
  duskViolet: '#3A2E5C',
  horizonPeach: '#F2A65A',
  cloudCream: '#F6E7C8',
  sunGold: '#FFC857',
  deepPine: '#1F4D3A',
  moss: '#3E7C4F',
  sunlitLeaf: '#8FBF5A',
  autumnAmber: '#D98E3B',
  warmLimestone: '#C9B48A',
  weatheredStone: '#8C7B5E',
  shadowStone: '#4A4038',
  terracotta: '#B5533C',
  deepTealRoof: '#2E6F6E',
  deepTeal: '#1E5F6E',
  aqua: '#4FB3BF',
  foam: '#D9F2F0',
  runeCyan: '#7FE3E0',
  portalViolet: '#9B6BFF',
  emberOrange: '#FF8A3D',
  gold: '#F2C14E',
  parchment: '#F3E6C9',
  ink: '#2B2118',
  sepia: '#8A6A45',
  waxRed: '#A63A32',
} as const;

export type PaletteKey = keyof typeof PALETTE;

export interface PaletteEntry {
  key: PaletteKey;
  name: string;
  hex: string;
  group: 'sky' | 'foliage' | 'stone' | 'water' | 'magic' | 'parchment';
}

export const PALETTE_ENTRIES: PaletteEntry[] = [
  { key: 'midnightIndigo', name: 'Midnight Indigo', hex: PALETTE.midnightIndigo, group: 'sky' },
  { key: 'duskViolet', name: 'Dusk Violet', hex: PALETTE.duskViolet, group: 'sky' },
  { key: 'horizonPeach', name: 'Horizon Peach', hex: PALETTE.horizonPeach, group: 'sky' },
  { key: 'cloudCream', name: 'Cloud Cream', hex: PALETTE.cloudCream, group: 'sky' },
  { key: 'sunGold', name: 'Sun Gold', hex: PALETTE.sunGold, group: 'sky' },
  { key: 'deepPine', name: 'Deep Pine', hex: PALETTE.deepPine, group: 'foliage' },
  { key: 'moss', name: 'Moss', hex: PALETTE.moss, group: 'foliage' },
  { key: 'sunlitLeaf', name: 'Sunlit Leaf', hex: PALETTE.sunlitLeaf, group: 'foliage' },
  { key: 'autumnAmber', name: 'Autumn Amber', hex: PALETTE.autumnAmber, group: 'foliage' },
  { key: 'warmLimestone', name: 'Warm Limestone', hex: PALETTE.warmLimestone, group: 'stone' },
  { key: 'weatheredStone', name: 'Weathered Stone', hex: PALETTE.weatheredStone, group: 'stone' },
  { key: 'shadowStone', name: 'Shadow Stone', hex: PALETTE.shadowStone, group: 'stone' },
  { key: 'terracotta', name: 'Terracotta', hex: PALETTE.terracotta, group: 'stone' },
  { key: 'deepTealRoof', name: 'Deep Teal Roof', hex: PALETTE.deepTealRoof, group: 'stone' },
  { key: 'deepTeal', name: 'Deep Teal', hex: PALETTE.deepTeal, group: 'water' },
  { key: 'aqua', name: 'Aqua', hex: PALETTE.aqua, group: 'water' },
  { key: 'foam', name: 'Foam', hex: PALETTE.foam, group: 'water' },
  { key: 'runeCyan', name: 'Rune Cyan', hex: PALETTE.runeCyan, group: 'magic' },
  { key: 'portalViolet', name: 'Portal Violet', hex: PALETTE.portalViolet, group: 'magic' },
  { key: 'emberOrange', name: 'Ember Orange', hex: PALETTE.emberOrange, group: 'magic' },
  { key: 'gold', name: 'Gold', hex: PALETTE.gold, group: 'magic' },
  { key: 'parchment', name: 'Parchment', hex: PALETTE.parchment, group: 'parchment' },
  { key: 'ink', name: 'Ink', hex: PALETTE.ink, group: 'parchment' },
  { key: 'sepia', name: 'Sepia', hex: PALETTE.sepia, group: 'parchment' },
  { key: 'waxRed', name: 'Wax Red', hex: PALETTE.waxRed, group: 'parchment' },
];

export type LocationId =
  | 'origin-village'
  | 'skill-sanctuary'
  | 'project-kingdom'
  | 'journey-tower'
  | 'distant-islets';

export interface LocationScript {
  id: LocationId;
  name: string;
  mood: string;
  colors: PaletteKey[];
  sky: { zenith: PaletteKey; horizon: PaletteKey; sun: PaletteKey };
  fog: PaletteKey;
  keyLight: PaletteKey;
  fillLight: PaletteKey;
  accent: PaletteKey;
}

export const LOCATION_SCRIPTS: Record<LocationId, LocationScript> = {
  'origin-village': {
    id: 'origin-village',
    name: 'Origin Village',
    mood: 'Golden hour — amber, moss, cream, terracotta roofs, warm window glow.',
    colors: [
      'autumnAmber',
      'moss',
      'cloudCream',
      'terracotta',
      'sunGold',
      'warmLimestone',
      'deepPine',
      'sunlitLeaf',
      'emberOrange',
      'horizonPeach',
    ],
    sky: { zenith: 'midnightIndigo', horizon: 'horizonPeach', sun: 'sunGold' },
    fog: 'horizonPeach',
    keyLight: 'sunGold',
    fillLight: 'duskViolet',
    accent: 'emberOrange',
  },
  'skill-sanctuary': {
    id: 'skill-sanctuary',
    name: 'Skill Sanctuary',
    mood: 'Blue hour — indigo, teal, rune cyan, moonlit stone.',
    colors: ['midnightIndigo', 'deepTeal', 'runeCyan', 'weatheredStone', 'duskViolet', 'aqua', 'foam'],
    sky: { zenith: 'midnightIndigo', horizon: 'duskViolet', sun: 'runeCyan' },
    fog: 'duskViolet',
    keyLight: 'runeCyan',
    fillLight: 'midnightIndigo',
    accent: 'portalViolet',
  },
  'project-kingdom': {
    id: 'project-kingdom',
    name: 'Project Kingdom',
    mood: 'Sunset — rose-gold, terracotta, gold banners, deep teal roofs, torchlight.',
    colors: [
      'horizonPeach',
      'terracotta',
      'gold',
      'deepTealRoof',
      'emberOrange',
      'sunGold',
      'warmLimestone',
      'waxRed',
    ],
    sky: { zenith: 'duskViolet', horizon: 'horizonPeach', sun: 'gold' },
    fog: 'horizonPeach',
    keyLight: 'gold',
    fillLight: 'duskViolet',
    accent: 'emberOrange',
  },
  'journey-tower': {
    id: 'journey-tower',
    name: 'Journey Tower',
    mood: 'Beacon gold against indigo.',
    colors: ['gold', 'sunGold', 'midnightIndigo', 'duskViolet', 'cloudCream'],
    sky: { zenith: 'midnightIndigo', horizon: 'duskViolet', sun: 'gold' },
    fog: 'duskViolet',
    keyLight: 'gold',
    fillLight: 'midnightIndigo',
    accent: 'sunGold',
  },
  'distant-islets': {
    id: 'distant-islets',
    name: 'Distant Islets',
    mood: 'Desaturated blue-violet and low contrast, for aerial perspective.',
    colors: ['duskViolet', 'midnightIndigo', 'portalViolet', 'weatheredStone', 'cloudCream'],
    sky: { zenith: 'midnightIndigo', horizon: 'duskViolet', sun: 'cloudCream' },
    fog: 'duskViolet',
    keyLight: 'cloudCream',
    fillLight: 'midnightIndigo',
    accent: 'portalViolet',
  },
};

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

export function hexToRgb01(hex: string): [number, number, number] {
  const [r, g, b] = hexToRgb(hex);
  return [r / 255, g / 255, b / 255];
}

export function paletteRgb(key: PaletteKey): [number, number, number] {
  return hexToRgb(PALETTE[key]);
}

export function paletteRgb01(key: PaletteKey): [number, number, number] {
  return hexToRgb01(PALETTE[key]);
}

export function paletteIndex(hex: string): number {
  const upper = hex.toUpperCase();
  return PALETTE_ENTRIES.findIndex((e) => e.hex.toUpperCase() === upper);
}

export function isPaletteColor(hex: string): boolean {
  return paletteIndex(hex) >= 0;
}
