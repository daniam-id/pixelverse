/**
 * M1-V2 plates: layered 2D world for Experiment A (hand-painted 2D, parallax +
 * depth-aware rendering) and the hand-painted backdrop plates for Experiment C
 * (hybrid 2.5D). Reuses the M1-R hand-authored pixel-art sprites and plates.
 *
 * Run: npx tsx tools/pixelart/v2plates.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PixelArt, mulberry32 } from './canvas';
import { ART } from './palette';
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
import {
  blit,
  drawCloudSea,
  drawGrassEdge,
  drawSky,
  glow,
  isleCell,
  loadAssets,
  mixHex,
  shadowEllipse,
  shadowPoly,
  treeCell,
  type Assets,
} from './scene';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT_A = path.join(ROOT, 'public/v2/a');
const OUT_C = path.join(ROOT, 'public/v2/c');

export const WORLD_W = 960;
export const WORLD_H = 360;
export const VIEW_W = 640;
export const VIEW_H = 360;
export const OFF = 160;
const GROUND_TOP = 214;
const CLIFF_X = 150;

export interface PropDef {
  id: string;
  file: string;
  x: number;
  y: number;
  sortY: number;
  ax: number;
  ay: number;
  w: number;
  h: number;
  kind: 'building' | 'prop' | 'tree';
}

export interface GlowDef {
  x: number;
  y: number;
  r: number;
  color: string;
  strength: number;
  flicker: number;
}

// ── A: layered world ─────────────────────────────────────────────────────────

function drawRidgesWide(c: PixelArt, a: Assets, horizonY: number): void {
  const far = a.ridges.far;
  const mid = a.ridges.mid;
  const near = a.ridges.near;
  for (let x = -120; x < c.w + 200; x += 860) {
    blit(c, far, x, horizonY - far.h + 26, { haze: ART.cloudPeach, hazeAmt: 0.62 });
  }
  for (let x = -40; x < c.w + 200; x += 900) {
    blit(c, mid, x, horizonY - mid.h + 44, { haze: ART.cloudPeach, hazeAmt: 0.46 });
  }
  for (let x = -200; x < c.w + 200; x += 880) {
    blit(c, near, x, horizonY - near.h + 58, { haze: ART.cloudPeach, hazeAmt: 0.3 });
  }
}

function buildSkyA(a: Assets): PixelArt {
  const c = new PixelArt(WORLD_W, WORLD_H);
  const horizonY = 152;
  drawSky(c, a, horizonY);
  drawRidgesWide(c, a, horizonY);
  const journey = isleCell(a, 0, 2);
  const archive = isleCell(a, 1, 0);
  const farIsle = isleCell(a, 1, 2);
  blit(c, journey, 360 + OFF, 18, { scale: 0.52, haze: ART.horizonPeach, hazeAmt: 0.22 });
  blit(c, archive, 30 + OFF, 52, { scale: 0.4, haze: ART.horizonPeach, hazeAmt: 0.3 });
  blit(c, farIsle, 520 + OFF, 70, { scale: 0.34, haze: ART.horizonPeach, hazeAmt: 0.36 });
  blit(c, farIsle, 40, 40, { scale: 0.3, haze: ART.horizonPeach, hazeAmt: 0.42 });
  blit(c, journey, 780, 30, { scale: 0.4, haze: ART.horizonPeach, hazeAmt: 0.34 });
  drawCloudSea(c, a, 128);
  return c;
}

function buildBackA(a: Assets): PixelArt {
  const c = new PixelArt(WORLD_W, WORLD_H);
  const pineA = treeCell(a, 1, 1);
  const pineB = treeCell(a, 2, 1);
  const broadB = treeCell(a, 1, 0);
  const broadC = treeCell(a, 2, 0);
  const bush = treeCell(a, 3, 1);
  // distant trees on the far edge (hazed)
  blit(c, pineA, 250 + OFF, 118, { scale: 0.62, haze: ART.horizonPeach, hazeAmt: 0.25 });
  blit(c, broadB, 300 + OFF, 128, { scale: 0.55, haze: ART.horizonPeach, hazeAmt: 0.28 });
  blit(c, pineB, 600 + OFF, 120, { scale: 0.7, haze: ART.horizonPeach, hazeAmt: 0.18 });
  blit(c, broadC, 560 + OFF, 140, { scale: 0.62, haze: ART.horizonPeach, hazeAmt: 0.16 });
  // extra far trees on the extended flanks
  blit(c, broadC, 20, 132, { scale: 0.6, haze: ART.horizonPeach, hazeAmt: 0.3 });
  blit(c, pineA, 96, 124, { scale: 0.56, haze: ART.horizonPeach, hazeAmt: 0.3 });
  blit(c, pineB, 826, 118, { scale: 0.66, haze: ART.horizonPeach, hazeAmt: 0.22 });
  blit(c, broadB, 876, 136, { scale: 0.58, haze: ART.horizonPeach, hazeAmt: 0.24 });
  // low hedge along the far lip
  for (let x = 150; x < WORLD_W; x += 46) {
    const s = 0.34 + ((x * 7) % 5) * 0.012;
    blit(c, bush, x, 222 - 192 * s + 8, { scale: s, haze: ART.horizonPeach, hazeAmt: 0.22 });
  }
  // fence along the far edge on the right
  const fence = drawFence();
  for (let x = 630; x < 920; x += 60) blit(c, fence.art, x, 226, { haze: ART.horizonPeach, hazeAmt: 0.12 });
  return c;
}

function drawGroundV2(c: PixelArt, topY: number, x0: number, pathCx: number): void {
  const rnd = mulberry32(123);
  const joint = mixHex(ART.stoneShade, ART.warmLimestone, 0.32);
  for (let y = topY; y < c.h; y++) for (let x = x0; x < c.w; x++) c.set(x, y, joint);
  let y = topY;
  while (y < c.h) {
    const t = Math.max(0, Math.min(1, (y - topY) / (c.h - topY)));
    const rowH = Math.round(4 + t * 8);
    let x = x0 - Math.floor(rnd() * 12);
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
          if (px < x0 || px >= c.w || py < topY || py >= c.h) continue;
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
  // lighter flagstone path from the bottom centre up to the bell pavilion
  for (let yy = topY + 4; yy < c.h; yy++) {
    const t = (yy - topY) / (c.h - topY);
    const cx = pathCx + Math.sin(t * 2.2) * 10;
    const half = 26 + t * 34;
    for (let x = Math.round(cx - half); x <= Math.round(cx + half); x++) {
      if (x < x0) continue;
      const col = c.get(x, yy);
      if (!col) continue;
      const edge = Math.abs(x - cx) / half;
      if (edge > 0.86) c.set(x, yy, mixHex(col, ART.stoneShade, 0.3));
      else c.set(x, yy, mixHex(col, ART.stoneHi, 0.3 * (1 - edge * 0.5)));
    }
  }
  // moss and grass tufts in the joints
  for (let i = 0; i < 140; i++) {
    const gx = x0 + Math.floor(rnd() * (c.w - x0));
    const gy = topY + 6 + Math.floor(rnd() * (c.h - topY - 8));
    const col = c.get(gx, gy);
    if (col !== joint) continue;
    c.set(gx, gy, rnd() > 0.5 ? ART.leafMoss : ART.leafMid);
    if (rnd() > 0.6) c.set(gx + 1, gy, ART.leafSun);
  }
  // warm sun wash from the left, cool violet shade on the right
  for (let yy = topY; yy < c.h; yy++) {
    for (let x = x0; x < c.w; x++) {
      const col = c.get(x, yy);
      if (!col) continue;
      const t = x / c.w;
      if (t < 0.32) c.set(x, yy, mixHex(col, ART.sunGold, (0.32 - t) * 0.55));
      else if (t > 0.7) c.set(x, yy, mixHex(col, ART.duskViolet, (t - 0.7) * 0.8));
    }
  }
}

function buildGroundA(): PixelArt {
  const c = new PixelArt(WORLD_W, WORLD_H);
  // cliff face on the left where the plateau falls away into the clouds
  for (let x = 0; x < CLIFF_X; x++) {
    const lipY = GROUND_TOP + Math.round((x / CLIFF_X) * 26);
    for (let y = lipY; y < WORLD_H; y++) {
      const t = (y - lipY) / 150;
      const n = Math.sin(x * 0.11 + y * 0.07) * 0.5 + Math.sin(x * 0.05 - y * 0.13) * 0.5;
      let col: string;
      if (t < 0.05) col = ART.leafMoss;
      else if (t < 0.14) col = ART.stoneMid;
      else if (n > 0.25) col = ART.stoneMid;
      else if (n > -0.1) col = ART.stoneShade;
      else if (n > -0.45) col = ART.stoneViolet;
      else col = ART.rockDark;
      if (t > 0.55 && n > 0.1) col = ART.stoneViolet;
      if (t > 0.8) col = mixHex(col, ART.midnightIndigo, (t - 0.8) * 2.2);
      c.set(x, y, col);
    }
  }
  drawGroundV2(c, GROUND_TOP, CLIFF_X, 322 + OFF);
  drawGrassEdge(c, 0, WORLD_W, GROUND_TOP - 4, 31);
  // grass patches at the left and right of the plaza
  for (const [gx0, gx1, gy, seed] of [
    [CLIFF_X, 300, 262, 41],
    [770, WORLD_W, 250, 43],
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
  // baked contact shadows (sun from the left → shadows fall right)
  shadowPoly(c, [[150 + OFF, 250], [230 + OFF, 250], [262 + OFF, 268], [180 + OFF, 272]], ART.stoneViolet);
  shadowPoly(c, [[420 + OFF, 262], [560 + OFF, 262], [610 + OFF, 286], [470 + OFF, 290]], ART.stoneViolet);
  shadowPoly(c, [[60 + OFF, 268], [170 + OFF, 268], [210 + OFF, 288], [100 + OFF, 292]], ART.stoneViolet);
  shadowEllipse(c, 372 + OFF, 286, 78, 12, ART.stoneViolet);
  shadowEllipse(c, 226 + OFF, 300, 30, 6, ART.stoneViolet);
  return c;
}

function buildForeA(): PixelArt {
  const w = 1100;
  const c = new PixelArt(w, WORLD_H);
  const fgLamp = drawLampPost();
  blit(c, fgLamp.art, 1010 - fgLamp.anchorX * 1.5, 250 - fgLamp.anchorY * 1.5, { scale: 1.5 });
  glow(c, 1010, 250 - 86 * 1.5 + 30, 80, 80, ART.windowGlowMid, 0.5);
  const rndFg = mulberry32(909);
  // flowers and leaves at the bottom-left corner
  for (let i = 0; i < 260; i++) {
    const x = Math.floor(rndFg() * 150);
    const y = 326 + Math.floor(rndFg() * 34);
    const r = rndFg();
    c.set(x, y, r > 0.6 ? ART.leafMoss : r > 0.3 ? ART.leafMid : ART.leafDeep);
    if (r > 0.86) c.set(x, y - 1, r > 0.94 ? ART.clothRedMid : ART.goldLight);
  }
  // and at the bottom-right corner
  for (let i = 0; i < 200; i++) {
    const x = 940 + Math.floor(rndFg() * 160);
    const y = 330 + Math.floor(rndFg() * 30);
    const r = rndFg();
    c.set(x, y, r > 0.6 ? ART.leafMoss : r > 0.3 ? ART.leafMid : ART.leafDeep);
    if (r > 0.88) c.set(x, y - 1, r > 0.95 ? ART.clothRedMid : ART.goldLight);
  }
  // a few tall grass blades along the bottom edge
  for (let i = 0; i < 90; i++) {
    const x = Math.floor(rndFg() * w);
    const h = 4 + Math.floor(rndFg() * 9);
    for (let k = 0; k < h; k++) c.set(x + Math.round(k * 0.25), WORLD_H - 1 - k, k > h - 3 ? ART.leafMoss : ART.leafDeep);
  }
  return c;
}

interface SpriteEntry {
  id: string;
  kind: 'building' | 'prop' | 'tree';
  sprite?: BuildingSprite;
  tree?: [number, number];
  x: number;
  y: number;
  scale?: number;
  sortY?: number;
}

function spriteList(): SpriteEntry[] {
  return [
    { id: 'tower', kind: 'building', sprite: drawStoneTower(), x: 196 + OFF, y: 252 },
    { id: 'elders-house', kind: 'building', sprite: drawEldersHouse(), x: 104 + OFF, y: 276 },
    { id: 'inn', kind: 'building', sprite: drawInn(), x: 474 + OFF, y: 280 },
    { id: 'bell-pavilion', kind: 'building', sprite: drawBellPavilion(), x: 322 + OFF, y: 292 },
    { id: 'rune', kind: 'prop', sprite: drawRuneStone(), x: 262 + OFF, y: 272 },
    { id: 'well', kind: 'prop', sprite: drawWell(), x: 196 + OFF, y: 306 },
    { id: 'banner-red', kind: 'prop', sprite: drawBanner('red'), x: 268 + OFF, y: 300 },
    { id: 'banner-teal', kind: 'prop', sprite: drawBanner('teal'), x: 392 + OFF, y: 298 },
    { id: 'lamp-a', kind: 'prop', sprite: drawLampPost(), x: 244 + OFF, y: 314 },
    { id: 'lamp-b', kind: 'prop', sprite: drawLampPost(), x: 430 + OFF, y: 308 },
    { id: 'lamp-c', kind: 'prop', sprite: drawLampPost(), x: 548 + OFF, y: 296 },
    { id: 'signpost', kind: 'prop', sprite: drawSignpost(), x: 368 + OFF, y: 320 },
    { id: 'flower-a', kind: 'prop', sprite: drawFlowerBed(), x: 160 + OFF, y: 306 },
    { id: 'flower-b', kind: 'prop', sprite: drawFlowerBed(), x: 462 + OFF, y: 304 },
    { id: 'barrels', kind: 'prop', sprite: drawBarrels(), x: 406 + OFF, y: 292 },
    { id: 'bench', kind: 'prop', sprite: drawBench(), x: 496 + OFF, y: 318 },
    { id: 'chest', kind: 'prop', sprite: drawChest(), x: 590 + OFF, y: 322 },
    { id: 'tree-broad-a', kind: 'tree', tree: [0, 0], x: 198, y: 338, scale: 1.0 },
    { id: 'tree-willow', kind: 'tree', tree: [0, 1], x: 212, y: 331, scale: 0.72 },
    { id: 'tree-autumn', kind: 'tree', tree: [3, 0], x: 781, y: 376, scale: 0.86 },
    { id: 'tree-pine-b', kind: 'tree', tree: [2, 1], x: 801, y: 300, scale: 0.8 },
    { id: 'tree-broad-b', kind: 'tree', tree: [1, 0], x: 722, y: 320, scale: 0.66 },
  ];
}

function buildPropsA(a: Assets): { props: PropDef[]; glows: GlowDef[] } {
  fs.mkdirSync(path.join(OUT_A, 'props'), { recursive: true });
  const props: PropDef[] = [];
  for (const e of spriteList()) {
    let art: PixelArt;
    let ax: number;
    let ay: number;
    if (e.kind === 'tree') {
      const [col, row] = e.tree!;
      const cell = treeCell(a, col, row);
      const s = e.scale ?? 1;
      const w = Math.round(cell.w * s);
      const h = Math.round(cell.h * s);
      art = new PixelArt(w, h);
      blit(art, cell, 0, 0, { scale: s });
      ax = Math.round(64 * s);
      ay = Math.round(188 * s);
    } else {
      art = e.sprite!.art;
      ax = e.sprite!.anchorX;
      ay = e.sprite!.anchorY;
    }
    const file = `props/${e.id}.png`;
    art.save(path.join(OUT_A, file));
    props.push({ id: e.id, file, x: e.x, y: e.y, sortY: e.sortY ?? e.y, ax, ay, w: art.w, h: art.h, kind: e.kind });
  }
  const glows: GlowDef[] = [
    { x: 250 + OFF, y: 300, r: 26, color: ART.windowGlowMid, strength: 0.5, flicker: 0.08 },
    { x: 436 + OFF, y: 294, r: 26, color: ART.windowGlowMid, strength: 0.5, flicker: 0.08 },
    { x: 554 + OFF, y: 282, r: 24, color: ART.windowGlowMid, strength: 0.45, flicker: 0.08 },
    { x: 322 + OFF, y: 236, r: 44, color: ART.goldLight, strength: 0.28, flicker: 0.05 },
    { x: 474 + OFF, y: 240, r: 90, color: ART.windowGlowDeep, strength: 0.16, flicker: 0.03 },
    { x: 104 + OFF, y: 240, r: 70, color: ART.windowGlowDeep, strength: 0.14, flicker: 0.03 },
  ];
  return { props, glows };
}

// ── C: hand-painted backdrop plates (1536 wide, 3:1 panorama) ────────────────

const C_W = 1536;

function buildSkyC(a: Assets): PixelArt {
  const h = 512;
  const c = new PixelArt(C_W, h);
  const horizonY = 372;
  drawSky(c, a, horizonY);
  // sun glow upper-left
  glow(c, 300, 300, 300, 220, ART.glowGold, 0.34);
  glow(c, 300, 300, 130, 110, ART.sunGold, 0.4);
  // ridges along the horizon
  const far = a.ridges.far;
  const mid = a.ridges.mid;
  const near = a.ridges.near;
  for (let x = -140; x < C_W + 120; x += 900) blit(c, far, x, horizonY - far.h + 26, { haze: ART.cloudPeach, hazeAmt: 0.62 });
  for (let x = -60; x < C_W + 120; x += 940) blit(c, mid, x, horizonY - mid.h + 44, { haze: ART.cloudPeach, hazeAmt: 0.46 });
  for (let x = -220; x < C_W + 120; x += 920) blit(c, near, x, horizonY - near.h + 58, { haze: ART.cloudPeach, hazeAmt: 0.3 });
  // distant floating isles
  const journey = isleCell(a, 0, 2);
  const archive = isleCell(a, 1, 0);
  const farIsle = isleCell(a, 1, 2);
  blit(c, journey, 520, 70, { scale: 0.72, haze: ART.horizonPeach, hazeAmt: 0.22 });
  blit(c, archive, 110, 120, { scale: 0.56, haze: ART.horizonPeach, hazeAmt: 0.3 });
  blit(c, farIsle, 1080, 150, { scale: 0.48, haze: ART.horizonPeach, hazeAmt: 0.34 });
  blit(c, farIsle, 1380, 96, { scale: 0.4, haze: ART.horizonPeach, hazeAmt: 0.4 });
  // horizon haze toward the cloud sea
  for (let y = horizonY - 60; y < h; y++) {
    const t = Math.min(1, (y - (horizonY - 60)) / 120);
    for (let x = 0; x < C_W; x++) {
      const col = c.get(x, y);
      if (col) c.set(x, y, mixHex(col, ART.cloudCream, t * 0.72));
    }
  }
  return c;
}

function buildCloudsC(a: Assets): PixelArt {
  const h = 460;
  const c = new PixelArt(C_W, h);
  drawCloudSea(c, a, 0);
  // fade the bottom rows out so the plate blends into the 3D terrain haze
  for (let y = h - 110; y < h; y++) {
    const t = (y - (h - 110)) / 110;
    for (let x = 0; x < C_W; x++) {
      if (t > 0.55 && ((x + y) % 2 === 0)) c.clear(x, y);
      else if (t > 0.8) c.clear(x, y);
    }
  }
  return c;
}

function buildForeC(): PixelArt {
  const w = 1920;
  const h = 420;
  const c = new PixelArt(w, h);
  const rnd = mulberry32(4242);
  // dark leaf canopy along the bottom edge, tallest at the corners
  for (let x = 0; x < w; x++) {
    const edge = Math.min(x, w - 1 - x) / 260;
    const corner = Math.max(0, 1 - edge);
    const base = 34 + corner * corner * 150 + Math.sin(x * 0.013) * 14 + Math.sin(x * 0.041 + 1.3) * 8;
    const top = Math.round(h - base);
    for (let y = top; y < h; y++) {
      const d = (y - top) / Math.max(1, h - top);
      const n = Math.sin(x * 0.21 + y * 0.17) * 0.5 + Math.sin(x * 0.07 - y * 0.11) * 0.5;
      let col: string;
      if (d < 0.12) col = n > 0.1 ? ART.leafMoss : ART.leafMid;
      else if (d < 0.35) col = n > 0.2 ? ART.leafMid : ART.leafDeep;
      else if (d < 0.7) col = n > 0.1 ? ART.leafDeep : ART.leafShadow;
      else col = n > 0.2 ? ART.leafShadow : ART.midnightIndigo;
      c.set(x, y, col);
    }
  }
  // leaf clusters breaking the silhouette
  for (let i = 0; i < 90; i++) {
    const cx = Math.floor(rnd() * w);
    const edge = Math.min(cx, w - 1 - cx) / 260;
    const corner = Math.max(0, 1 - edge);
    const cy = Math.round(h - (30 + corner * corner * 150 + rnd() * 46));
    const rx = 8 + rnd() * 16;
    const ry = 5 + rnd() * 9;
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        if (x < 0 || x >= w || y < 0 || y >= h) continue;
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        if (dx * dx + dy * dy > 1) continue;
        const l = -dx * 0.4 - dy * 0.8;
        c.set(x, y, l > 0.35 ? ART.leafMoss : l > 0 ? ART.leafMid : l > -0.4 ? ART.leafDeep : ART.leafShadow);
      }
    }
  }
  // a few flowers catching the light
  for (let i = 0; i < 46; i++) {
    const x = Math.floor(rnd() * w);
    const y = h - 20 - Math.floor(rnd() * 70);
    if (!c.get(x, y)) continue;
    c.set(x, y, rnd() > 0.5 ? ART.clothRedMid : ART.goldLight);
    c.set(x + 1, y, ART.goldLight);
  }
  return c;
}

// ── main ─────────────────────────────────────────────────────────────────────

function main(): void {
  const a = loadAssets();
  fs.mkdirSync(OUT_A, { recursive: true });
  fs.mkdirSync(OUT_C, { recursive: true });

  buildSkyA(a).save(path.join(OUT_A, 'sky.png'));
  buildBackA(a).save(path.join(OUT_A, 'back.png'));
  buildGroundA().save(path.join(OUT_A, 'ground.png'));
  buildForeA().save(path.join(OUT_A, 'fore.png'));
  const { props, glows } = buildPropsA(a);
  fs.writeFileSync(
    path.join(OUT_A, 'world.json'),
    JSON.stringify({ worldW: WORLD_W, worldH: WORLD_H, viewW: VIEW_W, viewH: VIEW_H, foreW: 1100, props, glows }, null, 2),
  );

  buildSkyC(a).save(path.join(OUT_C, 'sky.png'));
  buildCloudsC(a).save(path.join(OUT_C, 'clouds.png'));
  buildForeC().save(path.join(OUT_C, 'fore.png'));

  console.log('wrote A layers +', props.length, 'props to', OUT_A);
  console.log('wrote C plates to', OUT_C);
}

main();
