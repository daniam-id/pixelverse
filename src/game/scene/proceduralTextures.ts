import * as THREE from 'three';
import { PALETTE } from '@/game/theme/palette';

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function makeCanvas(w: number, h: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

function toTexture(canvas: HTMLCanvasElement, nearest = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = nearest ? THREE.NearestFilter : THREE.LinearFilter;
  tex.minFilter = nearest ? THREE.NearestFilter : THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, hex: string, w = 1, h = 1): void {
  ctx.fillStyle = hex;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

/** Soft pixel cloud puff (64x32) with palette shading: lit top, violet underside. */
export function makeCloudPuffTexture(seed = 1): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(64, 32);
  const rnd = (i: number) => {
    const s = Math.sin((i + seed * 13.7) * 127.1) * 43758.5453;
    return s - Math.floor(s);
  };
  const blobs: [number, number, number][] = [];
  for (let i = 0; i < 9; i++) {
    blobs.push([10 + rnd(i) * 44, 15 + rnd(i + 20) * 8, 5 + rnd(i + 40) * 7]);
  }
  const img = ctx.createImageData(64, 32);
  const cLit = hexToRgb(PALETTE.cloudCream);
  const cMid = hexToRgb(PALETTE.horizonPeach);
  const cShade = hexToRgb(PALETTE.duskViolet);
  const cSun = hexToRgb(PALETTE.sunGold);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 64; x++) {
      let field = 0;
      for (const [bx, by, br] of blobs) {
        const d = Math.hypot((x - bx) * 0.9, (y - by) * 1.35) / br;
        field = Math.max(field, 1 - d);
      }
      // flatten bottom
      field -= Math.max(0, (y - 22) / 10) * 0.8;
      if (field <= 0.02) continue;
      const shade = Math.min(1, Math.max(0, (y - 6) / 20 + (rnd(x * 31 + y * 17) - 0.5) * 0.12));
      let c: [number, number, number];
      if (shade < 0.35) c = cLit;
      else if (shade < 0.62) c = cMid;
      else if (shade < 0.85) c = cShade;
      else c = [Math.round((cShade[0] + cMid[0]) / 2), Math.round((cShade[1] + cMid[1]) / 2), Math.round((cShade[2] + cMid[2]) / 2)];
      if (field > 0.62 && shade < 0.5) c = cSun;
      const idx = (y * 64 + x) * 4;
      img.data[idx] = c[0];
      img.data[idx + 1] = c[1];
      img.data[idx + 2] = c[2];
      img.data[idx + 3] = Math.min(255, Math.round(field * 5 * 255));
    }
  }
  ctx.putImageData(img, 0, 0);
  return toTexture(canvas, true);
}

/** Grass blade tuft cutout (32x32). */
export function makeGrassBladeTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(32, 32);
  const rnd = (i: number) => {
    const s = Math.sin(i * 91.7 + 3.1) * 43758.5453;
    return s - Math.floor(s);
  };
  const cols = [PALETTE.deepPine, PALETTE.moss, PALETTE.moss, PALETTE.sunlitLeaf, PALETTE.sunlitLeaf];
  for (let b = 0; b < 14; b++) {
    const bx = 3 + Math.floor(rnd(b) * 26);
    const h = 10 + Math.floor(rnd(b + 30) * 18);
    const lean = rnd(b + 60) > 0.5 ? 1 : -1;
    for (let i = 0; i < h; i++) {
      const x = bx + Math.round((i / h) * (i / h) * 3 * lean);
      const col = cols[Math.min(cols.length - 1, Math.floor((i / h) * cols.length + rnd(b + 90) * 0.8))];
      px(ctx, x, 31 - i, col, 1, 1);
      if (i < h * 0.5) px(ctx, x + 1, 31 - i, cols[Math.max(0, Math.floor((i / h) * 2))], 1, 1);
    }
  }
  return toTexture(canvas, true);
}

/** Small wildflower cutout (16x16). */
export function makeFlowerTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(16, 16);
  px(ctx, 7, 8, PALETTE.moss, 1, 8);
  px(ctx, 6, 11, PALETTE.deepPine, 1, 5);
  px(ctx, 8, 10, PALETTE.sunlitLeaf, 1, 3);
  const petals: [number, number][] = [
    [7, 3],
    [5, 5],
    [9, 5],
    [7, 7],
    [4, 4],
    [10, 4],
  ];
  for (const [x, y] of petals) px(ctx, x, y, PALETTE.cloudCream, 1, 1);
  px(ctx, 7, 5, PALETTE.sunGold, 1, 1);
  px(ctx, 6, 4, PALETTE.cloudCream, 1, 1);
  px(ctx, 8, 4, PALETTE.cloudCream, 1, 1);
  return toTexture(canvas, true);
}

/** Butterfly sprite sheet: 2 frames of 16x12 (wings open / closed). */
export function makeButterflyTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(32, 12);
  const draw = (ox: number, open: boolean) => {
    if (open) {
      px(ctx, ox + 6, 5, PALETTE.ink, 4, 2);
      px(ctx, ox + 2, 2, PALETTE.sunGold, 4, 4);
      px(ctx, ox + 10, 2, PALETTE.sunGold, 4, 4);
      px(ctx, ox + 3, 3, PALETTE.cloudCream, 2, 2);
      px(ctx, ox + 11, 3, PALETTE.cloudCream, 2, 2);
      px(ctx, ox + 1, 6, PALETTE.emberOrange, 4, 3);
      px(ctx, ox + 11, 6, PALETTE.emberOrange, 4, 3);
      px(ctx, ox + 2, 7, PALETTE.sunGold, 2, 1);
      px(ctx, ox + 12, 7, PALETTE.sunGold, 2, 1);
    } else {
      px(ctx, ox + 7, 4, PALETTE.ink, 2, 5);
      px(ctx, ox + 5, 2, PALETTE.sunGold, 2, 6);
      px(ctx, ox + 9, 2, PALETTE.sunGold, 2, 6);
      px(ctx, ox + 5, 3, PALETTE.cloudCream, 1, 2);
      px(ctx, ox + 10, 3, PALETTE.cloudCream, 1, 2);
    }
  };
  draw(0, true);
  draw(16, false);
  return toTexture(canvas, true);
}

/** Distant bird silhouette (16x8). */
export function makeBirdTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(16, 8);
  const c = PALETTE.ink;
  px(ctx, 7, 4, c, 2, 1);
  px(ctx, 5, 3, c, 2, 1);
  px(ctx, 3, 2, c, 2, 1);
  px(ctx, 9, 3, c, 2, 1);
  px(ctx, 11, 2, c, 2, 1);
  px(ctx, 6, 2, c, 1, 1);
  px(ctx, 9, 2, c, 1, 1);
  return toTexture(canvas, true);
}

/** Soft radial glow (32x32) for fireflies, motes, lantern halos. */
export function makeGlowTexture(inner = '#FFF3C4', outer = '#FF8A3D'): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(32, 32);
  const img = ctx.createImageData(32, 32);
  const ci = hexToRgb(inner);
  const co = hexToRgb(outer);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const d = Math.hypot(x - 15.5, y - 15.5) / 15.5;
      const a = Math.max(0, 1 - d);
      const a2 = a * a;
      const idx = (y * 32 + x) * 4;
      img.data[idx] = Math.round(co[0] + (ci[0] - co[0]) * a2);
      img.data[idx + 1] = Math.round(co[1] + (ci[1] - co[1]) * a2);
      img.data[idx + 2] = Math.round(co[2] + (ci[2] - co[2]) * a2);
      img.data[idx + 3] = Math.round(Math.min(1, a2 * 1.4) * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  return toTexture(canvas, false);
}

/** Smoke puff (16x16) pixel clusters. */
export function makeSmokeTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(16, 16);
  const img = ctx.createImageData(16, 16);
  const c = hexToRgb(PALETTE.cloudCream);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const d = Math.hypot(x - 7.5, y - 7.5) / 7.5;
      const n = Math.sin(x * 2.1 + y * 1.3) * 0.5 + 0.5;
      const a = Math.max(0, 1 - d - n * 0.15);
      const idx = (y * 16 + x) * 4;
      img.data[idx] = c[0];
      img.data[idx + 1] = c[1];
      img.data[idx + 2] = c[2];
      img.data[idx + 3] = Math.round(Math.min(1, a * 1.3) * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  return toTexture(canvas, true);
}

/** Falling leaf (8x8). */
export function makeLeafTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(8, 8);
  px(ctx, 3, 1, PALETTE.autumnAmber, 2, 1);
  px(ctx, 2, 2, PALETTE.autumnAmber, 4, 2);
  px(ctx, 3, 4, PALETTE.terracotta, 2, 2);
  px(ctx, 3, 6, PALETTE.sepia, 1, 2);
  px(ctx, 2, 2, PALETTE.sunGold, 1, 1);
  return toTexture(canvas, true);
}

/** Waterfall streak texture (32x64) tileable vertically. */
export function makeWaterfallTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(32, 64);
  const cols = [PALETTE.deepTeal, PALETTE.aqua, PALETTE.foam, PALETTE.cloudCream];
  const rnd = (i: number) => {
    const s = Math.sin(i * 57.3 + 1.7) * 43758.5453;
    return s - Math.floor(s);
  };
  for (let x = 0; x < 32; x++) {
    const base = Math.floor(rnd(x) * 2);
    for (let y = 0; y < 64; y++) {
      const streak = Math.sin((y + x * 3) * 0.35 + rnd(x) * 6.28) * 0.5 + 0.5;
      const v = Math.min(3, Math.floor(base + streak * 2.2 + rnd(x * 64 + y) * 0.6));
      px(ctx, x, y, cols[v], 1, 1);
    }
  }
  return toTexture(canvas, true);
}

/** Rune glyph strip (32x8) for glowing runes. */
export function makeRuneStripTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(32, 8);
  ctx.fillStyle = PALETTE.shadowStone;
  ctx.fillRect(0, 0, 32, 8);
  const glyphs = [
    [2, 1, 1, 6],
    [4, 1, 2, 1],
    [4, 4, 2, 1],
    [8, 1, 1, 6],
    [10, 1, 2, 2],
    [10, 4, 2, 2],
    [14, 1, 1, 6],
    [16, 2, 2, 1],
    [16, 5, 2, 1],
    [20, 1, 1, 6],
    [22, 1, 2, 1],
    [22, 4, 2, 2],
    [26, 1, 1, 6],
    [28, 2, 2, 1],
    [28, 5, 2, 1],
  ];
  for (const [x, y, w, h] of glyphs) px(ctx, x, y, PALETTE.runeCyan, w, h);
  return toTexture(canvas, true);
}

/** Soft blob shadow (32x32) for characters. */
export function makeBlobShadowTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(32, 32);
  const img = ctx.createImageData(32, 32);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const d = Math.hypot((x - 15.5) / 15.5, (y - 15.5) / 15.5);
      const a = Math.max(0, 1 - d);
      const idx = (y * 32 + x) * 4;
      img.data[idx] = 20;
      img.data[idx + 1] = 16;
      img.data[idx + 2] = 30;
      img.data[idx + 3] = Math.round(a * a * 0.55 * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  return toTexture(canvas, false);
}
