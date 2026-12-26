import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';
import { PixelArt, mulberry32 } from './canvas';
import { ART, hexToRgb, rgbToHex } from './palette';
import {
  drawBanner,
  drawBarrels,
  drawBellPavilion,
  drawBench,
  drawChest,
  drawEldersHouse,
  drawFence,
  drawFlowerBed,
  drawInn,
  drawLampPost,
  drawRuneStone,
  drawSignpost,
  drawStoneTower,
  drawWell,
  type BuildingSprite,
} from './buildings';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const ART_DIR = path.join(ROOT, 'public/art');
const SPRITE_DIR = path.join(ROOT, 'public/assets/sprites');

export const SCENE_W = 640;
export const SCENE_H = 360;

const ART_RGB = Object.values(ART).map((hex) => ({ hex, rgb: hexToRgb(hex) }));

export function snapArt(r: number, g: number, b: number): string {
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

export function mixHex(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

export function loadPng(file: string): PixelArt {
  const png = PNG.sync.read(fs.readFileSync(file));
  const art = new PixelArt(png.width, png.height);
  for (let y = 0; y < png.height; y++) {
    for (let x = 0; x < png.width; x++) {
      const o = (y * png.width + x) * 4;
      if (png.data[o + 3] < 128) continue;
      art.set(x, y, rgbToHex(png.data[o], png.data[o + 1], png.data[o + 2]));
    }
  }
  return art;
}

interface BlitOpts {
  flip?: boolean;
  scale?: number;
  haze?: string;
  hazeAmt?: number;
  tint?: string;
  tintAmt?: number;
  alpha?: number;
}

/** Nearest-neighbour blit with optional flip, scale, haze/tint and alpha blending (snapped to ART). */
export function blit(dst: PixelArt, src: PixelArt, dx: number, dy: number, opts: BlitOpts = {}): void {
  const scale = opts.scale ?? 1;
  const w = Math.round(src.w * scale);
  const h = Math.round(src.h * scale);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const sx = Math.min(src.w - 1, Math.floor(x / scale));
      const sy = Math.min(src.h - 1, Math.floor(y / scale));
      let col = src.get(opts.flip ? src.w - 1 - sx : sx, sy);
      if (!col) continue;
      if (opts.haze && opts.hazeAmt) col = mixHex(col, opts.haze, opts.hazeAmt);
      if (opts.tint && opts.tintAmt) col = mixHex(col, opts.tint, opts.tintAmt);
      const tx = dx + x;
      const ty = dy + y;
      if (opts.alpha !== undefined && opts.alpha < 1) {
        const under = dst.get(tx, ty);
        if (under) {
          const [r1, g1, b1] = hexToRgb(under);
          const [r2, g2, b2] = hexToRgb(col);
          col = snapArt(r1 + (r2 - r1) * opts.alpha, g1 + (g2 - g1) * opts.alpha, b1 + (b2 - b1) * opts.alpha);
        }
      }
      dst.set(tx, ty, col);
    }
  }
}

/** Blit a sprite anchored at its base-centre. */
export function place(dst: PixelArt, s: BuildingSprite, x: number, y: number, opts: BlitOpts = {}): void {
  const scale = opts.scale ?? 1;
  blit(dst, s.art, Math.round(x - s.anchorX * scale), Math.round(y - s.anchorY * scale), opts);
}

/** Additive-ish warm glow: blend a radial falloff toward `color` (snapped to ART). */
export function glow(dst: PixelArt, cx: number, cy: number, rx: number, ry: number, color: string, strength: number): void {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
      if (d >= 1) continue;
      const under = dst.get(x, y);
      if (!under) continue;
      const a = Math.pow(1 - d, 1.6) * strength;
      const [r1, g1, b1] = hexToRgb(under);
      const [r2, g2, b2] = hexToRgb(color);
      dst.set(x, y, snapArt(r1 + (r2 - r1) * a, g1 + (g2 - g1) * a, b1 + (b2 - b1) * a));
    }
  }
}

/** Blend a pixel toward a shadow colour (keeps the ground texture visible, no dither). */
function shadePixel(dst: PixelArt, x: number, y: number, color: string, alpha: number): void {
  const under = dst.get(x, y);
  if (!under) return;
  const [r1, g1, b1] = hexToRgb(under);
  const [r2, g2, b2] = hexToRgb(color);
  dst.set(x, y, snapArt(r1 + (r2 - r1) * alpha, g1 + (g2 - g1) * alpha, b1 + (b2 - b1) * alpha));
}

/** Soft cast shadow ellipse (blended over the ground). */
export function shadowEllipse(dst: PixelArt, cx: number, cy: number, rx: number, ry: number, color = ART.duskViolet, alpha = 0.55): void {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
      if (d <= 1) shadePixel(dst, x, y, color, alpha * (d < 0.72 ? 1 : 0.6));
    }
  }
}

export function shadowPoly(dst: PixelArt, pts: [number, number][], color = ART.duskViolet, alpha = 0.55): void {
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [, y] of pts) {
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
    const yc = y + 0.5;
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[(i + 1) % pts.length];
      if ((y0 <= yc && y1 > yc) || (y1 <= yc && y0 > yc)) xs.push(x0 + ((yc - y0) / (y1 - y0)) * (x1 - x0));
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      for (let x = Math.ceil(xs[k] - 0.5); x <= Math.floor(xs[k + 1] - 0.5); x++) shadePixel(dst, x, y, color, alpha);
    }
  }
}

// ── scene pieces ─────────────────────────────────────────────────────────────

export interface Assets {
  sky: PixelArt;
  ridges: Record<string, PixelArt>;
  clouds: Record<string, PixelArt>;
  isles: PixelArt;
  trees: PixelArt;
  sprites: Record<string, PixelArt>;
}

export function loadAssets(): Assets {
  const manifest = JSON.parse(fs.readFileSync(path.join(ART_DIR, 'manifest.json'), 'utf8'));
  const ridges: Record<string, PixelArt> = {};
  for (const [k, v] of Object.entries(manifest.ridges as Record<string, { file: string }>)) ridges[k] = loadPng(path.join(ART_DIR, v.file));
  const clouds: Record<string, PixelArt> = {};
  for (const [k, v] of Object.entries(manifest.clouds as Record<string, { file: string }>)) clouds[k] = loadPng(path.join(ART_DIR, v.file));
  const sprites: Record<string, PixelArt> = {};
  for (const id of ['traveler', 'elder', 'child', 'keeper', 'herald', 'stranger']) sprites[id] = loadPng(path.join(SPRITE_DIR, `${id}.png`));
  return {
    sky: loadPng(path.join(ART_DIR, 'sky/sky-dusk.png')),
    ridges,
    clouds,
    isles: loadPng(path.join(ART_DIR, 'isles.png')),
    trees: loadPng(path.join(ART_DIR, 'trees.png')),
    sprites,
  };
}

export function treeCell(a: Assets, col: number, row: number): PixelArt {
  const cell = new PixelArt(128, 192);
  for (let y = 0; y < 192; y++) for (let x = 0; x < 128; x++) {
    const c = a.trees.get(col * 128 + x, row * 192 + y);
    if (c) cell.set(x, y, c);
  }
  return cell;
}

export function isleCell(a: Assets, col: number, row: number): PixelArt {
  const cell = new PixelArt(512, 320);
  for (let y = 0; y < 320; y++) for (let x = 0; x < 512; x++) {
    const c = a.isles.get(col * 512 + x, row * 320 + y);
    if (c) cell.set(x, y, c);
  }
  return cell;
}

/** Character frame from the 8x4 atlas (48x64 frames). */
export function spriteFrame(a: Assets, id: string, frame: number): PixelArt {
  const cell = new PixelArt(48, 64);
  const col = frame % 8;
  const row = Math.floor(frame / 8);
  const sheet = a.sprites[id];
  for (let y = 0; y < 64; y++) for (let x = 0; x < 48; x++) {
    const c = sheet.get(col * 48 + x, row * 64 + y);
    if (c) cell.set(x, y, c);
  }
  return cell;
}

// ── sky and backdrop ─────────────────────────────────────────────────────────

export function drawSky(c: PixelArt, a: Assets, horizonY: number): void {
  const sky = a.sky;
  for (let y = 0; y < horizonY; y++) {
    const v = Math.min(sky.h - 1, Math.round((y / horizonY) * (sky.h - 1)));
    for (let x = 0; x < c.w; x++) {
      const u = (x + 176) % sky.w;
      const col = sky.get(u, v);
      if (col) c.set(x, y, col);
    }
  }
}

export function drawRidges(c: PixelArt, a: Assets, horizonY: number): void {
  const far = a.ridges.far;
  const mid = a.ridges.mid;
  const near = a.ridges.near;
  // far ridge: hazy violet silhouette sitting on the horizon
  blit(c, far, -120, horizonY - far.h + 26, { haze: ART.cloudPeach, hazeAmt: 0.62 });
  blit(c, mid, -40, horizonY - mid.h + 44, { haze: ART.cloudPeach, hazeAmt: 0.46 });
  blit(c, near, -200, horizonY - near.h + 58, { haze: ART.cloudPeach, hazeAmt: 0.3 });
}

export function drawCloudSea(c: PixelArt, a: Assets, topY: number): void {
  // calm base: large soft billows in flat bands, no dither, fading to pale haze at the horizon
  const bands = [ART.cloudVioletLight, ART.cloudPeachDeep, ART.cloudPeach, ART.cloudCream, ART.cloudSun];
  const rnd = mulberry32(77);
  const billows: { x: number; y: number; rx: number; ry: number; band: number }[] = [];
  for (let i = 0; i < 46; i++) {
    const y = topY + 6 + Math.pow(rnd(), 1.25) * 120;
    const depth = (y - topY) / 120;
    billows.push({
      x: rnd() * (c.w + 120) - 60,
      y,
      rx: 34 + depth * 46 + rnd() * 26,
      ry: 9 + depth * 12 + rnd() * 6,
      band: Math.min(4, Math.floor(depth * 3.2 + rnd() * 1.6)),
    });
  }
  billows.sort((p, q) => p.y - q.y);
  // base fill: violet-peach gradient bands
  for (let y = topY; y < topY + 150; y++) {
    const t = (y - topY) / 150;
    for (let x = 0; x < c.w; x++) {
      const n = Math.sin(x * 0.021 + y * 0.05) * 0.5 + Math.sin(x * 0.008 - y * 0.03) * 0.5;
      let col: string;
      if (t < 0.1) col = ART.cloudPeach;
      else if (t < 0.3) col = n > 0.1 ? ART.cloudPeach : ART.cloudPeachDeep;
      else if (t < 0.55) col = n > 0.2 ? ART.cloudPeachDeep : ART.cloudVioletLight;
      else col = n > 0.1 ? ART.cloudVioletLight : ART.cloudViolet;
      c.set(x, y, col);
    }
  }
  // billows: each is a soft mound with a lit top (cream/sun) and a violet underside
  for (const b of billows) {
    for (let y = Math.floor(b.y - b.ry); y <= Math.ceil(b.y + b.ry); y++) {
      for (let x = Math.floor(b.x - b.rx); x <= Math.ceil(b.x + b.rx); x++) {
        if (x < 0 || x >= c.w || y < topY) continue;
        const dx = (x - b.x) / b.rx;
        const dy = (y - b.y) / b.ry;
        const d = dx * dx + dy * dy;
        if (d > 1) continue;
        // light from the upper left: lit top-left, shade bottom-right
        const l = -dx * 0.45 - dy * 0.75;
        let col: string;
        if (l > 0.42) col = ART.cloudSun;
        else if (l > 0.12) col = ART.cloudCream;
        else if (l > -0.2) col = ART.cloudPeach;
        else if (l > -0.55) col = ART.cloudPeachDeep;
        else col = ART.cloudVioletLight;
        // only paint the upper part of the mound so billows overlap softly
        if (dy < 0.55 || l > -0.1) c.set(x, y, col);
      }
    }
  }
  // layered hand-painted cloud banks from the cloud-strip plates (far → near)
  const strips: [string, number, number, number][] = [
    ['horizon', 118, 0, 0.5],
    ['far', 130, -40, 0.36],
    ['mid', 146, -140, 0.2],
    ['near', 168, -60, 0.08],
  ];
  for (const [key, y, x, haze] of strips) {
    const strip = a.clouds[key];
    if (strip) blit(c, strip, x, y, { haze: ART.cloudCream, hazeAmt: haze });
  }
  // horizon haze: fade the top rows toward pale cream
  for (let y = topY; y < topY + 22; y++) {
    const t = 1 - (y - topY) / 22;
    for (let x = 0; x < c.w; x++) {
      const col = c.get(x, y);
      if (col) c.set(x, y, mixHex(col, ART.cloudCream, t * 0.7));
    }
  }
}

// ── ground ───────────────────────────────────────────────────────────────────

export function drawGround(c: PixelArt, topY: number): void {
  const rnd = mulberry32(123);
  const joint = mixHex(ART.stoneShade, ART.warmLimestone, 0.32);
  for (let y = topY; y < c.h; y++) for (let x = 0; x < c.w; x++) c.set(x, y, joint);
  let y = topY;
  while (y < c.h) {
    const t = Math.max(0, Math.min(1, (y - topY) / (c.h - topY)));
    const rowH = Math.round(4 + t * 8);
    let x = -Math.floor(rnd() * 12);
    while (x < c.w) {
      const w = Math.round((7 + rnd() * 9) * (0.8 + t * 0.9));
      const h = rowH - 1;
      const lit = x < c.w * 0.52;
      const r = rnd();
      const base = lit ? (r > 0.6 ? ART.stoneLight : r > 0.25 ? ART.warmLimestone : ART.stoneHi) : r > 0.55 ? ART.stoneMid : r > 0.25 ? ART.weatheredStone : ART.warmLimestone;
      const hi = lit ? ART.stoneHi : ART.stoneLight;
      const lo = lit ? ART.stoneMid : ART.stoneShade;
      const cut = Math.min(2, Math.floor(h / 3));
      for (let yy = 0; yy < h; yy++) {
        for (let xx = 0; xx < w; xx++) {
          const px = x + xx;
          const py = y + yy;
          if (px < 0 || px >= c.w || py < topY || py >= c.h) continue;
          if ((xx < cut || xx >= w - cut) && (yy === 0 || yy === h - 1)) continue;
          if ((xx === 0 || xx === w - 1) && (yy < cut || yy >= h - cut)) continue;
          let col = base;
          if (yy === 0 && xx >= cut && xx < w - cut) col = hi;
          else if (yy === h - 1 || xx === w - 1) col = lo;
          c.set(px, py, col);
        }
      }
      x += w + 1;
    }
    y += rowH;
  }
  // a lighter flagstone path from the bottom centre up to the bell pavilion
  for (let yy = topY + 4; yy < c.h; yy++) {
    const t = (yy - topY) / (c.h - topY);
    const cx = 322 + Math.sin(t * 2.2) * 10;
    const half = 26 + t * 34;
    for (let x = Math.round(cx - half); x <= Math.round(cx + half); x++) {
      const col = c.get(x, yy);
      if (!col) continue;
      const edge = Math.abs(x - cx) / half;
      if (edge > 0.86) c.set(x, yy, mixHex(col, ART.stoneShade, 0.3));
      else c.set(x, yy, mixHex(col, ART.stoneHi, 0.3 * (1 - edge * 0.5)));
    }
  }
  // moss and grass tufts in the joints
  for (let i = 0; i < 90; i++) {
    const gx = Math.floor(rnd() * c.w);
    const gy = topY + 6 + Math.floor(rnd() * (c.h - topY - 8));
    const col = c.get(gx, gy);
    if (col !== joint) continue;
    c.set(gx, gy, rnd() > 0.5 ? ART.leafMoss : ART.leafMid);
    if (rnd() > 0.6) c.set(gx + 1, gy, ART.leafSun);
  }
  // warm sun wash from the left, cool violet shade on the right
  for (let yy = topY; yy < c.h; yy++) {
    for (let x = 0; x < c.w; x++) {
      const col = c.get(x, yy);
      if (!col) continue;
      const t = x / c.w;
      if (t < 0.32) c.set(x, yy, mixHex(col, ART.sunGold, (0.32 - t) * 0.55));
      else if (t > 0.7) c.set(x, yy, mixHex(col, ART.duskViolet, (t - 0.7) * 0.8));
    }
  }
}

export function drawGrassEdge(c: PixelArt, x0: number, x1: number, topY: number, seed: number): void {
  const rnd = mulberry32(seed);
  for (let x = x0; x < x1; x++) {
    const lip = topY + Math.round(Math.sin(x * 0.09 + seed) * 2);
    for (let y = lip; y < lip + 10; y++) {
      const r = rnd();
      const col = y === lip ? ART.leafSun : r > 0.6 ? ART.leafMoss : r > 0.25 ? ART.leafMid : ART.leafDeep;
      c.set(x, y, col);
    }
    if (rnd() > 0.7) c.set(x, lip - 1, ART.leafSun);
    if (rnd() > 0.85) c.set(x, lip - 2, ART.leafHi);
  }
}

// ── the village green composition ────────────────────────────────────────────

export function renderVillageGreen(): PixelArt {
  const a = loadAssets();
  const c = new PixelArt(SCENE_W, SCENE_H);
  const horizonY = 152;

  drawSky(c, a, horizonY);
  drawRidges(c, a, horizonY);

  // distant isles floating above the cloud sea
  const journey = isleCell(a, 0, 2);
  const archive = isleCell(a, 1, 0);
  const farIsle = isleCell(a, 1, 2);
  blit(c, journey, 360, 18, { scale: 0.52, haze: ART.horizonPeach, hazeAmt: 0.22 });
  blit(c, archive, 30, 52, { scale: 0.4, haze: ART.horizonPeach, hazeAmt: 0.3 });
  blit(c, farIsle, 520, 70, { scale: 0.34, haze: ART.horizonPeach, hazeAmt: 0.36 });

  drawCloudSea(c, a, 128);

  // ── village plateau: cliff lip and ground
  const groundTop = 214;
  // cliff face on the left where the plateau falls away into the clouds
  for (let x = 0; x < 150; x++) {
    const lipY = groundTop + Math.round((x / 150) * 26);
    for (let y = lipY; y < lipY + 90; y++) {
      const t = (y - lipY) / 90;
      const n = Math.sin(x * 0.11 + y * 0.07) * 0.5 + Math.sin(x * 0.05 - y * 0.13) * 0.5;
      let col: string;
      if (t < 0.08) col = ART.leafMoss;
      else if (t < 0.2) col = ART.stoneMid;
      else if (n > 0.25) col = ART.stoneMid;
      else if (n > -0.1) col = ART.stoneShade;
      else if (n > -0.45) col = ART.stoneViolet;
      else col = ART.rockDark;
      if (t > 0.55 && n > 0.1) col = ART.stoneViolet;
      c.set(x, y, col);
    }
  }
  drawGround(c, groundTop);
  // grass lip along the far edge of the plateau
  drawGrassEdge(c, 0, 640, groundTop - 4, 31);
  // grass patches at the left and right of the plaza
  for (const [gx0, gx1, gy, seed] of [
    [0, 120, 262, 41],
    [520, 640, 250, 43],
  ] as [number, number, number, number][]) {
    const rnd = mulberry32(seed);
    for (let x = gx0; x < gx1; x++) {
      const edge = Math.min(1, Math.min(x - gx0, gx1 - x) / 26);
      for (let y = gy; y < gy + 40 + edge * 20; y++) {
        if (rnd() > 0.86) continue;
        const r = rnd();
        c.set(x, y, r > 0.72 ? ART.leafMoss : r > 0.4 ? ART.leafMid : r > 0.15 ? ART.leafDeep : ART.leafShadow);
      }
    }
  }

  // ── back row: trees behind the buildings
  const pineA = treeCell(a, 1, 1);
  const pineB = treeCell(a, 2, 1);
  const broadA = treeCell(a, 0, 0);
  const broadB = treeCell(a, 1, 0);
  const broadC = treeCell(a, 2, 0);
  const autumn = treeCell(a, 3, 0);
  const willow = treeCell(a, 0, 1);

  // distant trees on the far edge (hazed)
  blit(c, pineA, 250, 118, { scale: 0.62, haze: ART.horizonPeach, hazeAmt: 0.25 });
  blit(c, broadB, 300, 128, { scale: 0.55, haze: ART.horizonPeach, hazeAmt: 0.28 });
  blit(c, pineB, 600, 120, { scale: 0.7, haze: ART.horizonPeach, hazeAmt: 0.18 });
  blit(c, broadC, 560, 140, { scale: 0.62, haze: ART.horizonPeach, hazeAmt: 0.16 });

  // ── buildings, back to front
  const tower = drawStoneTower();
  const inn = drawInn();
  const elders = drawEldersHouse();
  const bell = drawBellPavilion();

  // shadows on the ground (sun from the left → shadows fall right)
  shadowPoly(c, [[150, 250], [230, 250], [262, 268], [180, 272]], ART.stoneViolet);
  shadowPoly(c, [[420, 262], [560, 262], [610, 286], [470, 290]], ART.stoneViolet);
  shadowPoly(c, [[60, 268], [170, 268], [210, 288], [100, 292]], ART.stoneViolet);
  shadowEllipse(c, 372, 286, 78, 12, ART.stoneViolet);

  // stone tower (centre-left, behind the bell pavilion)
  place(c, tower, 196, 252);
  // elder's house (left)
  place(c, elders, 104, 276);
  // inn (right)
  place(c, inn, 474, 280);
  // bell pavilion (centre, focal point)
  place(c, bell, 322, 292);

  // ── mid props
  const well = drawWell();
  const lamp = drawLampPost();
  const bannerRed = drawBanner('red');
  const bannerTeal = drawBanner('teal');
  const signpost = drawSignpost();
  const bench = drawBench();
  const barrels = drawBarrels();
  const flower = drawFlowerBed();
  const fence = drawFence();
  const rune = drawRuneStone();
  const chest = drawChest();

  // fence along the far edge on the right
  for (let x = 470; x < 640; x += 60) blit(c, fence.art, x, 226, { haze: ART.horizonPeach, hazeAmt: 0.12 });
  // rune stone near the tower
  place(c, rune, 262, 272);
  // well (left of the green)
  shadowEllipse(c, 226, 300, 30, 6, ART.stoneViolet);
  place(c, well, 196, 306);
  // banners
  place(c, bannerRed, 268, 300);
  place(c, bannerTeal, 392, 298);
  // lamp posts
  place(c, lamp, 244, 314);
  place(c, lamp, 430, 308);
  place(c, lamp, 548, 296);
  // signpost
  place(c, signpost, 368, 320);
  // flower beds
  place(c, flower, 160, 306);
  place(c, flower, 462, 304);
  // barrels near the inn door
  place(c, barrels, 420, 296);
  // bench
  place(c, bench, 496, 318);
  // chest by the overlook side
  place(c, chest, 590, 322);

  // ── trees framing the scene (in front of the buildings)
  blit(c, broadA, -26, 150, { scale: 1.0 });
  blit(c, willow, 6, 196, { scale: 0.72 });
  blit(c, autumn, 566, 214, { scale: 0.86 });
  blit(c, pineB, 590, 150, { scale: 0.8 });
  blit(c, broadB, 520, 196, { scale: 0.66 });

  // ── characters
  const traveler = spriteFrame(a, 'traveler', 0);
  const elder = spriteFrame(a, 'elder', 0);
  const child = spriteFrame(a, 'child', 0);
  const keeper = spriteFrame(a, 'keeper', 0);
  // contact shadows
  shadowEllipse(c, 330, 344, 20, 5, ART.stoneViolet);
  shadowEllipse(c, 296, 300, 14, 4, ART.stoneViolet);
  shadowEllipse(c, 244, 322, 13, 4, ART.stoneViolet);
  shadowEllipse(c, 420, 300, 13, 4, ART.stoneViolet);
  blit(c, elder, 296 - 24, 300 - 58);
  blit(c, child, 244 - 24, 322 - 58);
  blit(c, keeper, 420 - 24, 300 - 58);
  blit(c, traveler, 330 - 24, 344 - 58);

  // ── lighting: lantern glows, window spill, sun rays, vignette
  glow(c, 250, 300, 26, 26, ART.windowGlowMid, 0.5);
  glow(c, 436, 294, 26, 26, ART.windowGlowMid, 0.5);
  glow(c, 554, 282, 24, 24, ART.windowGlowMid, 0.45);
  glow(c, 322, 236, 44, 40, ART.goldLight, 0.28);
  glow(c, 474, 240, 90, 70, ART.windowGlowDeep, 0.16);
  glow(c, 104, 240, 70, 56, ART.windowGlowDeep, 0.14);
  // soft sun rays from the upper left (subtle, only over the sky and far clouds)
  for (let y = 0; y < 210; y++) {
    for (let x = 0; x < 360; x++) {
      const d = (x * 0.9 + y * 0.5) / 360;
      const band = Math.sin((x * 0.03 - y * 0.014) * 2.2);
      if (band > 0.86 && d < 1) {
        const col = c.get(x, y);
        if (col) c.set(x, y, mixHex(col, ART.glowGold, 0.1 * (1 - d)));
      }
    }
  }
  // foreground framing: a cropped lantern post at the right edge and flowers at the left
  const fgLamp = drawLampPost();
  blit(c, fgLamp.art, 606, 250, { scale: 1.5 });
  glow(c, 640, 300, 70, 70, ART.windowGlowMid, 0.5);
  const rndFg = mulberry32(909);
  for (let i = 0; i < 70; i++) {
    const x = Math.floor(rndFg() * 90);
    const y = 330 + Math.floor(rndFg() * 30);
    const r = rndFg();
    c.set(x, y, r > 0.6 ? ART.leafMoss : r > 0.3 ? ART.leafMid : ART.leafDeep);
    if (r > 0.86) c.set(x, y - 1, r > 0.94 ? ART.clothRedMid : ART.goldLight);
  }
  // warm/cool colour grade: golden wash from the left, violet shade on the right
  for (let y = 0; y < c.h; y++) {
    for (let x = 0; x < c.w; x++) {
      const col = c.get(x, y);
      if (!col) continue;
      const t = x / c.w;
      if (t < 0.4) c.set(x, y, mixHex(col, ART.sunGold, (0.4 - t) * 0.16));
      else if (t > 0.62) c.set(x, y, mixHex(col, ART.duskViolet, (t - 0.62) * 0.22));
    }
  }
  // vignette
  for (let y = 0; y < c.h; y++) {
    for (let x = 0; x < c.w; x++) {
      const dx = (x - c.w / 2) / (c.w / 2);
      const dy = (y - c.h / 2) / (c.h / 2);
      const d = Math.hypot(dx, dy);
      if (d > 0.82) {
        const col = c.get(x, y);
        if (col) c.set(x, y, mixHex(col, ART.midnightIndigo, Math.min(0.5, (d - 0.82) * 1.4)));
      }
    }
  }

  return c;
}

export function upscale(src: PixelArt, factor: number): PixelArt {
  const out = new PixelArt(src.w * factor, src.h * factor);
  for (let y = 0; y < src.h; y++) {
    for (let x = 0; x < src.w; x++) {
      const col = src.get(x, y);
      if (!col) continue;
      for (let sy = 0; sy < factor; sy++) for (let sx = 0; sx < factor; sx++) out.set(x * factor + sx, y * factor + sy, col);
    }
  }
  return out;
}

const isMain = typeof process.argv[1] === 'string' && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const outDir = process.argv[2] ?? path.join(ROOT, 'renders/m1r/experiments');
  fs.mkdirSync(outDir, { recursive: true });
  const scene = renderVillageGreen();
  scene.save(path.join(outDir, 'a-village-green-1x.png'));
  upscale(scene, 3).save(path.join(outDir, 'a-village-green.png'));
  console.log('wrote', path.join(outDir, 'a-village-green.png'));
}
