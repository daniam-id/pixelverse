import { PALETTE } from '../../src/game/theme/palette';

/**
 * Extended pixel-art palette for handcrafted scene sprites (trees, cloud banks,
 * distant isles, ridges, signs, sails). Every colour is either one of the 25
 * master palette colours or a derived ramp step mixed from them, so the sprites
 * stay inside the PIXELVERSE colour script.
 */
export const ART: Record<string, string> = {
  ...PALETTE,

  // foliage — broadleaf
  leafShadow: '#163A30',
  leafDeep: '#1F4D3A',
  leafMid: '#2E6B4A',
  leafMoss: '#3E7C4F',
  leafLight: '#5E9A55',
  leafSun: '#8FBF5A',
  leafHi: '#B8D46A',
  leafRim: '#FFD98A',
  leafViolet: '#2A3A52',
  leafWillowHi: '#D6E88A',

  // foliage — pine
  pineShadow: '#12302E',
  pineDeep: '#1A4438',
  pineMid: '#276050',
  pineLight: '#3E7C4F',
  pineHi: '#5E9A55',
  pineRim: '#FFD98A',
  pineViolet: '#1E3A4A',

  // foliage — autumn
  autumnDeep: '#6B2E2A',
  autumnMid: '#A63A32',
  autumnWarm: '#D98E3B',
  autumnLight: '#F2A65A',
  autumnHi: '#FFC857',
  autumnRim: '#FFE9B0',
  autumnGlow: '#FFE08A',
  autumnViolet: '#5A2E4A',

  // bark
  barkDark: '#2B2118',
  barkMid: '#4A4038',
  barkWarm: '#6B4E36',
  barkLight: '#8A6A45',
  barkHi: '#A9845A',

  // rock / island underside
  rockDeep: '#241C40',
  rockDark: '#3A2E5C',
  rockMid: '#4E3E78',
  rockLight: '#6B5A8E',
  rockWarm: '#8C7B5E',
  rockHi: '#C9B48A',
  rockRim: '#F2A65A',
  rockRimHi: '#FFD98A',

  // clouds
  cloudSun: '#FFE6A8',
  cloudCream: '#F6E7C8',
  cloudPeach: '#F2B27A',
  cloudPeachDeep: '#E8905A',
  cloudVioletLight: '#C79AB0',
  cloudViolet: '#9A78A8',
  cloudVioletMid: '#7A5A96',
  cloudVioletDeep: '#5B4A86',
  cloudIndigo: '#3A2E5C',

  // water / glow
  waterAqua: '#4FB3BF',
  waterFoam: '#D9F2F0',
  glowGold: '#FFD98A',
  glowWarm: '#FFB45A',
  glowCyan: '#7FE3E0',

  // signs / cloth
  signWood: '#8A6A45',
  signWoodDark: '#4A4038',
  signWoodLight: '#C9B48A',
  clothCream: '#F3E6C9',
  clothShade: '#C9B48A',
  clothRed: '#B5533C',
  clothRedDark: '#8A2E2A',
  clothTeal: '#2E6F6E',
  clothTealDark: '#1E5F6E',

  // metal
  metalIron: '#7A808C',
  metalDark: '#4A4E5A',
};

export const ART_HEX: Record<string, string> = ART;

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

export function rgbToHex(r: number, g: number, b: number): string {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`.toUpperCase();
}

const ART_RGB = Object.values(ART).map((hex) => ({ hex, rgb: hexToRgb(hex) }));

/** Snap any colour to the nearest colour of the ART palette so every sprite stays palette-indexed. */
export function snap(hex: string): string {
  const [r, g, b] = hexToRgb(hex);
  let best = ART_RGB[0];
  let bestD = Infinity;
  for (const c of ART_RGB) {
    const d = (c.rgb[0] - r) ** 2 + (c.rgb[1] - g) ** 2 + (c.rgb[2] - b) ** 2;
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  return best.hex;
}

export function mix(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return snap(rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t));
}

export function hazeHex(hex: string, amount: number, haze = '#F2A65A'): string {
  return mix(hex, haze, amount);
}

/** 4x4 ordered Bayer matrix, values 0..15. */
export const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

export function bayer(x: number, y: number): number {
  return (BAYER[y & 3][x & 3] + 0.5) / 16;
}
