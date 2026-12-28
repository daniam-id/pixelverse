import * as THREE from 'three';
import { ART } from '@/game/theme/artPalette';
import type { RuneId } from '@/game/world/sanctuary/layout';

const FRAMES = 8;
const SIZE = 48;

type Ctx = CanvasRenderingContext2D;

function px(ctx: Ctx, ox: number, x: number, y: number, col: string, w = 1, h = 1): void {
  ctx.fillStyle = col;
  ctx.fillRect(ox + Math.round(x), Math.round(y), w, h);
}

function line(ctx: Ctx, ox: number, x0: number, y0: number, x1: number, y1: number, col: string, dash = 0, phase = 0): void {
  const steps = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  for (let i = 0; i <= steps; i++) {
    if (dash > 0 && Math.floor(i + phase) % dash >= dash - 1) continue;
    const t = i / steps;
    px(ctx, ox, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, col);
  }
}

function diamond(ctx: Ctx, ox: number, cx: number, cy: number, rx: number, ry: number, col: string): void {
  for (let y = -ry; y <= ry; y++) {
    const w = Math.round(rx * (1 - Math.abs(y) / ry));
    px(ctx, ox, cx - w, cy + y, col, w * 2 + 1, 1);
  }
}

function sparkle(ctx: Ctx, ox: number, x: number, y: number, col: string, hi: string): void {
  px(ctx, ox, x, y - 1, col);
  px(ctx, ox, x, y + 1, col);
  px(ctx, ox, x - 1, y, col);
  px(ctx, ox, x + 1, y, col);
  px(ctx, ox, x, y, hi);
}

function drawLight(ctx: Ctx, ox: number, f: number): void {
  const t = f / FRAMES;
  const cx = 21;
  const cy = 26;
  const cols = [ART.goldLight, ART.clothRedHi, ART.glowCyan, ART.foam, ART.clothTealHi, ART.goldHi, ART.glowCyan];
  for (let i = 0; i < 7; i++) {
    const a = -0.78 + i * 0.26 + Math.sin(t * Math.PI * 2) * 0.16;
    const len = 16 + (i % 2) * 3 + Math.sin(t * Math.PI * 2 + i) * 1.5;
    line(ctx, ox, cx + 2, cy, cx + 2 + Math.cos(a) * len, cy + Math.sin(a) * len, cols[i % cols.length], 3, t * 8 + i);
  }
  diamond(ctx, ox, cx, cy, 8, 9, ART.foam);
  diamond(ctx, ox, cx + 1, cy + 1, 5, 6, ART.glowCyan);
  for (let y = -7; y <= 7; y++) px(ctx, ox, cx + Math.max(0, Math.round(y * 0.22)), cy + y, ART.waterAqua);
  px(ctx, ox, cx - 3, cy - 4, ART.foam, 2, 2);
  px(ctx, ox, cx - 1, cy - 6, ART.foam, 1, 1);
  const sp: [number, number][] = [
    [10, 12],
    [39, 10],
    [37, 40],
    [9, 37],
  ];
  sp.forEach(([sx, sy], i) => {
    if (Math.sin((t + i * 0.25) * Math.PI * 2) > 0.15) sparkle(ctx, ox, sx, sy, ART.goldHi, ART.foam);
  });
}

function drawMotion(ctx: Ctx, ox: number, f: number): void {
  const t = f / FRAMES;
  const cx = 24;
  const cy = 26;
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    px(ctx, ox, cx + Math.cos(a) * 16, cy + Math.sin(a) * 6.5, i % 3 === 0 ? ART.stoneMid : ART.stoneViolet);
  }
  px(ctx, ox, cx - 2, cy - 2, ART.foam, 5, 5);
  px(ctx, ox, cx - 1, cy - 1, ART.glowCyan, 3, 3);
  px(ctx, ox, cx - 3, cy, ART.glowCyan);
  px(ctx, ox, cx + 3, cy, ART.glowCyan);
  px(ctx, ox, cx, cy - 3, ART.glowCyan);
  px(ctx, ox, cx, cy + 3, ART.glowCyan);
  const stones = [0, 1, 2, 3, 4]
    .map((i) => ({ i, a: t * Math.PI * 2 + (i * Math.PI * 2) / 5 }))
    .sort((p, q) => Math.sin(p.a) - Math.sin(q.a));
  for (const { i, a } of stones) {
    const x = cx + Math.cos(a) * 16;
    const y = cy + Math.sin(a) * 6.5;
    for (let k = 1; k <= 3; k++) {
      const ta = a - k * 0.17;
      px(ctx, ox, cx + Math.cos(ta) * 16, cy + Math.sin(ta) * 6.5, k === 1 ? ART.stoneLight : ART.stoneMid, 2, 2);
    }
    px(ctx, ox, x - 2, y - 2, ART.stoneShade, 5, 5);
    px(ctx, ox, x - 1, y - 2, ART.stoneHi, 3, 2);
    px(ctx, ox, x - 1, y, ART.stoneLight, 3, 1);
    px(ctx, ox, x + 1, y + 1, ART.stoneMid);
    if (i === 0) px(ctx, ox, x - 1, y - 1, ART.goldHi);
  }
}

function drawSound(ctx: Ctx, ox: number, f: number): void {
  const t = f / FRAMES;
  const xs = [13, 24, 35];
  const hs = [15, 21, 14];
  xs.forEach((x, i) => {
    const bob = Math.round(Math.sin((t + i * 0.33) * Math.PI * 2) * 1.5);
    const h = hs[i];
    const base = 38 + bob;
    const mid = base - Math.round(h * 0.55);
    const top = base - h;
    // faceted crystal: left facet lit, right facet shaded
    for (let y = top; y <= base; y++) {
      const k = y <= mid ? (y - top) / Math.max(1, mid - top) : (base - y) / Math.max(1, base - mid);
      const w = Math.max(0, Math.round(k * (i === 1 ? 5 : 4)));
      for (let dx = -w; dx <= w; dx++) {
        const col = dx < 0 ? (dx === -w ? ART.foam : ART.glowCyan) : dx === 0 ? ART.foam : dx === w ? ART.waterAqua : ART.glowCyan;
        px(ctx, ox, x + dx, y, col);
      }
    }
    px(ctx, ox, x - 1, top + 2, ART.foam, 1, 3);
    px(ctx, ox, x, top, ART.foam);
    // dotted sound arcs pulsing outward on both sides
    for (let k = 0; k < 2; k++) {
      const p = (t + k * 0.5 + i * 0.2) % 1;
      const r = 6 + p * 6;
      const a0 = -0.55 + p * 0.1;
      const a1 = 0.55 - p * 0.1;
      const col = p < 0.5 ? ART.foam : ART.glowCyan;
      for (let s = 0; s <= 6; s++) {
        if (s % 2 === 0) continue;
        const a = a0 + ((a1 - a0) * s) / 6;
        px(ctx, ox, x + Math.cos(a) * r, mid + Math.sin(a) * r, col);
        px(ctx, ox, x - Math.cos(a) * r, mid + Math.sin(a) * r, col);
      }
    }
  });
  // little gold notes drifting up
  for (let i = 0; i < 3; i++) {
    const p = (t + i * 0.33) % 1;
    const x = 14 + i * 10 + Math.round(Math.sin(p * 6.28 + i) * 2);
    const y = 22 - p * 16;
    px(ctx, ox, x, y, ART.goldHi, 2, 2);
    px(ctx, ox, x + 2, y - 3, ART.goldHi, 1, 4);
    px(ctx, ox, x + 3, y - 3, ART.goldLight, 1, 1);
  }
}

function drawWeather(ctx: Ctx, ox: number, f: number): void {
  const t = f / FRAMES;
  const cx = 24;
  const cy = 25;
  const R = 16;
  ctx.fillStyle = 'rgba(127,227,224,0.10)';
  ctx.beginPath();
  ctx.arc(ox + cx, cy, R - 1, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    px(ctx, ox, cx + Math.cos(a) * R, cy + Math.sin(a) * R, Math.sin(a * 3 + 1) > 0.2 ? ART.foam : ART.glowCyan);
    if (i % 4 === 0) px(ctx, ox, cx + Math.cos(a) * (R - 1), cy + Math.sin(a) * (R - 1), ART.waterAqua);
  }
  for (let i = 0; i < 6; i++) {
    const a = -2.4 + i * 0.12;
    px(ctx, ox, cx + Math.cos(a) * (R - 3), cy + Math.sin(a) * (R - 3), ART.foam, 2, 1);
  }
  const bob = Math.round(Math.sin(t * Math.PI * 2) * 1.5);
  const cl = cy - 5 + bob;
  px(ctx, ox, cx - 7, cl, ART.cloudCream, 14, 4);
  px(ctx, ox, cx - 5, cl - 2, ART.cloudCream, 8, 2);
  px(ctx, ox, cx - 3, cl - 3, ART.cloudSun, 4, 1);
  px(ctx, ox, cx - 7, cl + 3, ART.cloudPeach, 14, 1);
  px(ctx, ox, cx + 4, cl + 1, ART.cloudPeach, 3, 2);
  for (let i = 0; i < 6; i++) {
    const p = (t + i / 6) % 1;
    const x = cx - 6 + i * 2.4 + Math.round(Math.sin(i * 2.1) * 1);
    const y = cl + 5 + p * 12;
    px(ctx, ox, x, y, ART.waterAqua, 1, 2);
    px(ctx, ox, x, y + 2, ART.glowCyan);
  }
  if (Math.sin(t * Math.PI * 2) > 0.5) sparkle(ctx, ox, cx + 9, cy - 9, ART.goldHi, ART.foam);
}

function drawMaking(ctx: Ctx, ox: number, f: number): void {
  const t = f / FRAMES;
  const cx = 24;
  const cy = 26;
  // assemble fast, hold the stone golem, then scatter
  const assemble = t < 0.34 ? Math.min(1, t / 0.34) : t < 0.72 ? 1 : Math.max(0, 1 - (t - 0.72) / 0.28);
  const e = assemble * assemble * (3 - 2 * assemble);
  const parts: { x: number; y: number; w: number; h: number; col: string; hi: string; lo: string }[] = [
    { x: 20, y: 9, w: 8, h: 6, col: ART.stoneLight, hi: ART.stoneHi, lo: ART.stoneMid },
    { x: 16, y: 15, w: 16, h: 4, col: ART.stoneLight, hi: ART.stoneHi, lo: ART.stoneMid },
    { x: 18, y: 18, w: 12, h: 8, col: ART.stoneLight, hi: ART.stoneHi, lo: ART.stoneMid },
    { x: 13, y: 17, w: 4, h: 8, col: ART.stoneMid, hi: ART.stoneLight, lo: ART.stoneShade },
    { x: 31, y: 17, w: 4, h: 8, col: ART.stoneMid, hi: ART.stoneLight, lo: ART.stoneShade },
    { x: 12, y: 24, w: 5, h: 4, col: ART.stoneMid, hi: ART.stoneLight, lo: ART.stoneShade },
    { x: 31, y: 24, w: 5, h: 4, col: ART.stoneMid, hi: ART.stoneLight, lo: ART.stoneShade },
    { x: 19, y: 26, w: 4, h: 6, col: ART.stoneMid, hi: ART.stoneLight, lo: ART.stoneShade },
    { x: 25, y: 26, w: 4, h: 6, col: ART.stoneMid, hi: ART.stoneLight, lo: ART.stoneShade },
    { x: 18, y: 31, w: 6, h: 2, col: ART.stoneMid, hi: ART.stoneLight, lo: ART.stoneShade },
    { x: 24, y: 31, w: 6, h: 2, col: ART.stoneMid, hi: ART.stoneLight, lo: ART.stoneShade },
  ];
  if (e > 0.8) {
    ctx.fillStyle = 'rgba(255,217,138,0.14)';
    ctx.beginPath();
    ctx.arc(ox + cx, 21, 17, 0, Math.PI * 2);
    ctx.fill();
  }
  parts.forEach((p, i) => {
    const a = (i / parts.length) * Math.PI * 2 + t * Math.PI * 2 * 0.5;
    const sx = cx + Math.cos(a) * 19;
    const sy = cy + Math.sin(a) * 13;
    const x = Math.round(sx + (p.x - sx) * e);
    const y = Math.round(sy + (p.y - sy) * e);
    px(ctx, ox, x - 1, y - 1, ART.stoneShade, p.w + 2, p.h + 2);
    px(ctx, ox, x, y, p.col, p.w, p.h);
    px(ctx, ox, x, y, p.hi, p.w, 1);
    px(ctx, ox, x, y + p.h - 1, p.lo, p.w, 1);
    px(ctx, ox, x + p.w - 1, y + 1, p.lo, 1, p.h - 2);
  });
  if (e > 0.9) {
    // brow ridge, glowing eyes, chest core, moss on the shoulder
    px(ctx, ox, 21, 11, ART.stoneMid, 6, 1);
    px(ctx, ox, 22, 12, ART.glowCyan, 2, 2);
    px(ctx, ox, 26, 12, ART.glowCyan, 2, 2);
    px(ctx, ox, 22, 12, ART.foam, 1, 1);
    px(ctx, ox, 26, 12, ART.foam, 1, 1);
    px(ctx, ox, 23, 20, ART.goldHi, 3, 3);
    px(ctx, ox, 24, 21, ART.foam, 1, 1);
    px(ctx, ox, 17, 16, ART.leafMoss, 3, 1);
    px(ctx, ox, 29, 23, ART.stoneShade, 1, 2);
  }
  if (e > 0.1 && e < 0.95) {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + t * 9;
      const px0 = Math.round(cx + Math.cos(a) * 15);
      const py0 = Math.round(cy + Math.sin(a) * 10);
      px(ctx, ox, px0 - 1, py0 - 1, ART.stoneShade, 4, 4);
      px(ctx, ox, px0, py0, ART.stoneLight, 2, 2);
    }
  }
}

function drawGravity(ctx: Ctx, ox: number, f: number): void {
  const t = f / FRAMES;
  const cx = 24;
  const cy = 26;
  // orbit ring, back half
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    if (Math.sin(a) >= 0) continue;
    px(ctx, ox, cx + Math.cos(a) * 17, cy + Math.sin(a) * 6.4, i % 3 === 0 ? ART.glowCyan : ART.portalViolet);
  }
  const motes: { x: number; y: number; front: boolean; col: string; s: number }[] = [];
  for (let i = 0; i < 24; i++) {
    const p = (t + i / 24) % 1;
    const a = (i / 24) * Math.PI * 2 + t * Math.PI * 2;
    const r = 16 - p * 9;
    motes.push({
      x: cx + Math.cos(a) * r,
      y: cy + Math.sin(a) * r * 0.42,
      front: Math.sin(a) > 0,
      col: p < 0.35 ? ART.foam : p < 0.7 ? ART.glowCyan : ART.portalViolet,
      s: p < 0.5 ? 2 : 1,
    });
  }
  for (const m of motes) if (!m.front) px(ctx, ox, m.x, m.y, m.col, m.s, m.s);
  // dark pearl with a bright rim and a specular highlight
  for (let y = -7; y <= 7; y++) {
    const w = Math.round(Math.sqrt(Math.max(0, 49 - y * y)));
    for (let x = -w; x <= w; x++) {
      const d = Math.hypot(x, y);
      const col = d > 5.4 ? (y < 0 ? ART.glowCyan : ART.portalViolet) : d > 4.2 ? ART.midnightIndigo : ART.stoneDeep;
      px(ctx, ox, cx + x, cy + y, col);
    }
  }
  px(ctx, ox, cx - 3, cy - 4, ART.foam, 2, 2);
  px(ctx, ox, cx - 4, cy - 3, ART.glowCyan, 1, 2);
  px(ctx, ox, cx + 2, cy + 3, ART.portalViolet, 2, 1);
  // orbit ring, front half
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    if (Math.sin(a) < 0) continue;
    px(ctx, ox, cx + Math.cos(a) * 17, cy + Math.sin(a) * 6.4, i % 3 === 0 ? ART.foam : ART.glowCyan);
  }
  for (const m of motes) if (m.front) px(ctx, ox, m.x, m.y, m.col, m.s, m.s);
}

export const RUNE_EFFECT_COLORS: Record<RuneId, string> = {
  'rune-light': ART.goldHi,
  'rune-motion': ART.stoneHi,
  'rune-sound': ART.glowCyan,
  'rune-weather': ART.foam,
  'rune-making': ART.goldLight,
  'rune-gravity': ART.portalViolet,
};

const DRAWERS: Record<RuneId, (ctx: Ctx, ox: number, f: number) => void> = {
  'rune-light': drawLight,
  'rune-motion': drawMotion,
  'rune-sound': drawSound,
  'rune-weather': drawWeather,
  'rune-making': drawMaking,
  'rune-gravity': drawGravity,
};

/** One atlas for all six rune effects: 8 frames across, one row per rune (row = rune.glyph). */
export function makeRuneEffectAtlas(order: RuneId[]): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = SIZE * FRAMES;
  c.height = SIZE * order.length;
  const ctx = c.getContext('2d');
  if (!ctx) return new THREE.Texture();
  ctx.imageSmoothingEnabled = false;
  order.forEach((id, row) => {
    for (let f = 0; f < FRAMES; f++) {
      ctx.save();
      ctx.translate(0, row * SIZE);
      DRAWERS[id](ctx, f * SIZE, f);
      ctx.restore();
    }
  });
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export const RUNE_EFFECT_FRAMES = FRAMES;

let glowTex: THREE.Texture | null = null;

export function glowTexture(): THREE.Texture {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (!ctx) return new THREE.Texture();
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,0.9)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.42)');
  g.addColorStop(0.7, 'rgba(255,255,255,0.12)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  glowTex = new THREE.CanvasTexture(c);
  glowTex.colorSpace = THREE.SRGBColorSpace;
  glowTex.needsUpdate = true;
  return glowTex;
}
