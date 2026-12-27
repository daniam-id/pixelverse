import { ART } from './artPalette';
import { PALETTE } from './palette';

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function rgbToHex(r: number, g: number, b: number): string {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`.toUpperCase();
}

function mixHex(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

export const RENDER_PALETTE_LIMIT = 128;

/**
 * Render palette for the unified pixel-art pass: every handcrafted sprite and
 * plate colour (ART) plus ramp steps mixed between the master colours for lit
 * and shaded 3D surfaces, so the whole frame quantises to one cohesive palette
 * with ordered dithering in the gradients.
 */
export function buildRenderPalette(): string[] {
  const P = PALETTE;
  const out: string[] = [];
  const seen = new Set<string>();
  const add = (hex: string) => {
    const h = hex.toUpperCase();
    if (!seen.has(h) && out.length < RENDER_PALETTE_LIMIT) {
      seen.add(h);
      out.push(h);
    }
  };
  for (const hex of Object.values(ART)) add(hex);
  const ramp = (a: string, b: string, steps: number) => {
    for (let i = 1; i <= steps; i++) add(mixHex(a, b, i / (steps + 1)));
  };
  // sky
  ramp(P.midnightIndigo, P.duskViolet, 2);
  ramp(P.duskViolet, P.portalViolet, 1);
  ramp(P.duskViolet, P.horizonPeach, 2);
  ramp(P.horizonPeach, P.sunGold, 1);
  ramp(P.horizonPeach, P.cloudCream, 1);
  ramp(P.sunGold, P.cloudCream, 1);
  // foliage
  ramp(P.deepPine, P.moss, 1);
  ramp(P.moss, P.sunlitLeaf, 1);
  ramp(P.sunlitLeaf, P.cloudCream, 1);
  ramp(P.deepPine, P.midnightIndigo, 1);
  // stone
  ramp(P.ink, P.shadowStone, 1);
  ramp(P.shadowStone, P.weatheredStone, 1);
  ramp(P.weatheredStone, P.warmLimestone, 1);
  ramp(P.warmLimestone, P.parchment, 1);
  ramp(P.warmLimestone, P.cloudCream, 1);
  ramp(P.sepia, P.warmLimestone, 1);
  ramp(P.sepia, P.autumnAmber, 1);
  // warm
  ramp(P.terracotta, P.waxRed, 1);
  ramp(P.terracotta, P.emberOrange, 1);
  ramp(P.waxRed, P.shadowStone, 1);
  ramp(P.terracotta, P.autumnAmber, 1);
  ramp(P.autumnAmber, P.sunGold, 1);
  ramp(P.emberOrange, P.sunGold, 1);
  // teal
  ramp(P.deepTeal, P.deepTealRoof, 1);
  ramp(P.deepTealRoof, P.aqua, 1);
  ramp(P.aqua, P.foam, 1);
  ramp(P.deepTeal, P.midnightIndigo, 1);
  // magic
  ramp(P.portalViolet, P.runeCyan, 1);
  ramp(P.runeCyan, P.foam, 1);
  ramp(P.gold, P.sunGold, 1);
  ramp(P.gold, P.parchment, 1);
  // extra handover steps
  ramp(P.midnightIndigo, P.ink, 1);
  ramp(P.duskViolet, P.shadowStone, 1);
  ramp(P.horizonPeach, P.terracotta, 1);
  ramp(P.moss, P.deepTeal, 1);
  ramp(P.warmLimestone, P.autumnAmber, 1);
  ramp(P.cloudCream, P.foam, 1);
  ramp(P.aqua, P.deepTealRoof, 1);
  return out;
}

export const RENDER_PALETTE = buildRenderPalette();
