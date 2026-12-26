import { ART } from '../../src/game/theme/artPalette';
export { ART, ART_HEX } from '../../src/game/theme/artPalette';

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

/** Low-frequency 2x2 cluster threshold (0..1): irregular hand-painted band edges without ordered dither. */
export function cluster(x: number, y: number, px = 0, py = 0): number {
  let ix = Math.floor(x / 2);
  let iy = Math.floor(y / 2);
  if (px > 0) {
    const n = Math.max(1, Math.round(px / 2));
    ix = ((Math.floor((x + 1) / 2) % n) + n) % n;
  }
  if (py > 0) {
    const n = Math.max(1, Math.round(py / 2));
    iy = ((Math.floor((y + 1) / 2) % n) + n) % n;
  }
  let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return ((h >>> 0) % 1024) / 1024;
}
