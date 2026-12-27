import { PixelArt, mulberry32 } from './canvas';
import { ART, cluster, hazeHex } from './palette';

export const ISLE_CELL_W = 512;
export const ISLE_CELL_H = 320;
export const ISLE_ATLAS_COLS = 2;
export const ISLE_ATLAS_ROWS = 3;

const GLOW_KEYS = new Set<string>([ART.portalViolet, ART.runeCyan, ART.glowGold, ART.sunGold, ART.glowCyan, ART.glowWarm]);

function hash(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function drawGrassTop(c: PixelArt, x0: number, x1: number, topY: number, seed: number): void {
  for (let x = x0; x <= x1; x++) {
    const u = (x - x0) / Math.max(1, x1 - x0);
    const yTop = topY + Math.round(1.6 * Math.sin(u * Math.PI * 2 + seed));
    const thick = 7 + Math.round(2 * Math.sin(u * 9 + seed));
    for (let y = yTop; y < yTop + thick; y++) {
      const lit = u < 0.45;
      let col: string;
      if (y === yTop) col = lit ? ART.leafHi : ART.leafSun;
      else if (y < yTop + 3) col = lit ? ART.leafSun : ART.leafLight;
      else if (y < yTop + 5) col = lit ? ART.leafLight : ART.leafMoss;
      else col = lit ? ART.leafMoss : ART.leafMid;
      if (y > yTop + 1 && hash(x, seed + 7) < 0.2) col = lit ? ART.leafLight : ART.leafMoss;
      c.set(x, y, col);
    }
    // grass tufts on the top edge
    if (hash(x, seed) > 0.72) {
      const th = 2 + Math.floor(hash(x + 3, seed) * 3);
      for (let k = 0; k < th; k++) c.set(x, yTop - k, k === th - 1 ? ART.leafHi : ART.leafSun);
    }
  }
}

function drawIsleBase(c: PixelArt, opts: { cx: number; topY: number; halfW: number; depth: number; seed: number; roots?: boolean }): void {
  const { cx, topY, halfW, depth, seed } = opts;
  const rnd = mulberry32(seed * 733 + 19);
  const x0 = Math.round(cx - halfW);
  const x1 = Math.round(cx + halfW);
  const lip = 6;
  // underside rock mass
  for (let x = x0; x <= x1; x++) {
    const u = (x - x0) / Math.max(1, x1 - x0);
    const shape = Math.pow(Math.sin(Math.PI * u), 0.62);
    const wobble = 0.74 + 0.26 * Math.sin(x * 0.09 + seed * 1.7);
    const d = Math.round(depth * shape * wobble);
    const yStart = topY + lip;
    const yEnd = yStart + d;
    for (let y = yStart; y <= yEnd; y++) {
      const v = (y - yStart) / Math.max(1, d);
      const strata = Math.floor((y + Math.sin(x * 0.06 + seed) * 3) / 9) % 4;
      let col: string;
      if (v < 0.14) col = u < 0.5 ? ART.rockHi : ART.rockWarm;
      else if (strata === 0) col = u < 0.4 ? ART.rockMid : ART.rockDark;
      else if (strata === 1) col = u < 0.3 ? ART.rockLight : ART.rockDeep;
      else if (strata === 2) col = u < 0.55 ? ART.rockDark : ART.rockDeep;
      else col = u < 0.25 ? ART.rockMid : ART.rockDark;
      // lit left face, shadow right face
      if (u < 0.22 && v < 0.4 && cluster(x >> 1, y >> 1) < 0.5) col = strata % 2 === 0 ? ART.rockWarm : ART.rockLight;
      if (u > 0.72 && cluster(x >> 1, y >> 1) < 0.6) col = strata % 2 === 0 ? ART.rockDeep : ART.rockDark;
      // rim light along the top lip
      if (y === yStart || y === yStart + 1) col = u < 0.55 ? ART.rockRimHi : ART.rockRim;
      c.set(x, y, col);
    }
    // jagged bottom teeth
    if (d > 6) {
      const teeth = 1 + Math.floor(hash(x, seed) * 4);
      for (let k = 0; k < teeth; k++) c.set(x, yEnd + k, u < 0.4 ? ART.rockMid : ART.rockDeep);
    }
  }
  // vertical cracks
  for (let i = 0; i < 7; i++) {
    const cxr = x0 + Math.round((0.15 + rnd() * 0.7) * (x1 - x0));
    const u = (cxr - x0) / (x1 - x0);
    const d = Math.round(depth * Math.pow(Math.sin(Math.PI * u), 0.62) * 0.74);
    const len = Math.round(d * (0.4 + rnd() * 0.5));
    const start = topY + lip + Math.round(d * 0.1);
    for (let k = 0; k < len; k++) {
      const x = cxr + Math.round(Math.sin(k * 0.3 + i) * 1.5);
      c.set(x, start + k, ART.rockDeep);
    }
  }
  // hanging roots
  if (opts.roots !== false) {
    for (let i = 0; i < 16; i++) {
      const rx = x0 + Math.round((0.12 + rnd() * 0.76) * (x1 - x0));
      const u = (rx - x0) / (x1 - x0);
      const d = Math.round(depth * Math.pow(Math.sin(Math.PI * u), 0.62) * 0.74);
      const yEnd = topY + lip + d;
      const len = 5 + Math.floor(rnd() * 14);
      for (let k = 0; k < len; k++) {
        const x = rx + Math.round(Math.sin(k * 0.4 + i) * 1.2);
        c.set(x, yEnd + k, k > len - 3 ? ART.barkDark : ART.rockDeep);
      }
    }
    // small floating rocks below
    for (let i = 0; i < 5; i++) {
      const rx = x0 + Math.round((0.2 + rnd() * 0.6) * (x1 - x0));
      const ry = topY + lip + depth + 6 + Math.round(rnd() * 14);
      const r = 2 + Math.floor(rnd() * 3);
      c.ellipse(rx, ry, r + 1, r, ART.rockDark);
      c.set(rx - 1, ry - r + 1, ART.rockRim);
    }
  }
  // glowing rune crystals embedded in the underside
  for (let i = 0; i < 5; i++) {
    const cxr = x0 + Math.round((0.22 + rnd() * 0.56) * (x1 - x0));
    const u = (cxr - x0) / (x1 - x0);
    const d = Math.round(depth * Math.pow(Math.sin(Math.PI * u), 0.62) * 0.74);
    const cyr = topY + lip + Math.round(d * (0.35 + rnd() * 0.3));
    const ch = 5 + Math.floor(rnd() * 5);
    for (let k = 0; k < ch; k++) {
      const half = Math.max(0, Math.round((1 - k / ch) * 2));
      for (let dx = -half; dx <= half; dx++) {
        c.set(cxr + dx, cyr - k, k === ch - 1 ? ART.foam : dx < 0 ? ART.runeCyan : ART.aqua);
      }
    }
  }
  // dirt lip between grass and rock
  for (let x = x0; x <= x1; x++) {
    const u = (x - x0) / Math.max(1, x1 - x0);
    for (let y = topY + 4; y < topY + lip + 2; y++) {
      c.set(x, y, u < 0.4 ? ART.rockHi : u < 0.7 ? ART.rockWarm : ART.rockMid);
    }
  }
  drawGrassTop(c, x0, x1, topY, seed);
}

function drawMiniPine(c: PixelArt, x: number, baseY: number, h: number): void {
  c.rect(x - 1, baseY - 3, 2, 4, ART.barkMid);
  const tiers = Math.max(3, Math.round(h / 7));
  for (let t = 0; t < tiers; t++) {
    const k = t / (tiers - 1);
    const yTop = baseY - 3 - h + Math.round(k * (h - 4) * 0.9);
    const yBot = yTop + Math.max(4, Math.round((h / tiers) * 1.7));
    const half = Math.max(1, Math.round((1 - k * 0.82) * h * 0.26));
    for (let dx = -half; dx <= half; dx++) {
      for (let y = yTop + Math.round(Math.abs(dx) * 0.4); y <= yBot - Math.round(Math.abs(dx) * 0.15); y++) {
        const lit = dx < 0;
        let col = lit ? ART.pineLight : ART.pineMid;
        if (y <= yTop + Math.round(Math.abs(dx) * 0.4) + 1) col = lit ? ART.pineHi : ART.pineLight;
        if (y >= yBot - Math.round(Math.abs(dx) * 0.15) - 1) col = lit ? ART.pineMid : ART.pineDeep;
        c.set(x + dx, y, col);
      }
    }
    if (t === tiers - 1) c.set(x, yTop - 1, ART.pineRim);
  }
}

function drawMiniBroadleaf(c: PixelArt, x: number, baseY: number, r: number, autumn = false): void {
  c.rect(x - 1, baseY - Math.round(r * 0.9), 2, Math.round(r * 0.9) + 1, ART.barkMid);
  c.set(x - 1, baseY - Math.round(r * 0.9), ART.barkLight);
  const cy = baseY - Math.round(r * 1.35);
  const ramp = autumn
    ? [ART.autumnDeep, ART.autumnMid, ART.autumnWarm, ART.autumnLight, ART.autumnHi]
    : [ART.leafDeep, ART.leafMid, ART.leafMoss, ART.leafLight, ART.leafSun];
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const d = Math.sqrt(dx * dx + dy * dy) / r;
      if (d > 1 + (hash(x + dx, cy + dy) - 0.5) * 0.18) continue;
      const l = (-dx * 0.7 - dy * 0.7) / r;
      const t = Math.max(0, Math.min(1, (l + 0.9) / 1.8)) * (ramp.length - 1);
      const base = Math.floor(t);
      const th = 0.5 + (cluster(x + dx, cy + dy) - 0.5) * 0.35;
      const idx = Math.max(0, Math.min(ramp.length - 1, base + (t - base > th ? 1 : 0)));
      let col = ramp[idx];
      if (idx === ramp.length - 1 && l > 0.55) col = autumn ? ART.autumnRim : ART.leafRim;
      c.set(x + dx, cy + dy, col);
    }
  }
}

function drawCloudPuff(c: PixelArt, cx: number, cy: number, w: number, h: number, seed: number): void {
  const rnd = mulberry32(seed * 131 + 5);
  const n = 4;
  for (let i = 0; i < n; i++) {
    const px = cx + Math.round((i / (n - 1) - 0.5) * w * 0.7 + (rnd() - 0.5) * 4);
    const r = Math.round(h * (0.5 + rnd() * 0.4));
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy > r * r) continue;
        const l = (-dx * 0.6 - dy * 0.8) / r;
        let col: string;
        if (dy > r * 0.35) col = ART.cloudVioletLight;
        else if (l > 0.45) col = ART.cloudSun;
        else if (l > 0.0) col = ART.cloudCream;
        else col = ART.cloudPeach;
        c.set(px + dx, cy + dy, col);
      }
    }
  }
}

function drawWaterfall(c: PixelArt, x: number, topY: number, bottomY: number, w: number, seed: number): void {
  const rnd = mulberry32(seed * 311 + 7);
  for (let y = topY; y < bottomY; y++) {
    const t = (y - topY) / Math.max(1, bottomY - topY);
    const ww = Math.max(2, Math.round(w * (0.7 + t * 0.6)));
    for (let dx = 0; dx < ww; dx++) {
      const u = dx / ww;
      let col: string;
      if (u < 0.3) col = ART.waterFoam;
      else if (u < 0.65) col = ART.aqua;
      else col = ART.deepTeal;
      if (hash(x + dx, y) > 0.82) col = ART.waterFoam;
      if (y % 7 === 0 && dx === 0) col = ART.waterFoam;
      c.set(x + dx, y, col);
    }
  }
  // mist puff at the foot
  drawCloudPuff(c, x + Math.round(w * 0.5), bottomY + 2, w * 3.2, 7, seed + 3);
  // spray
  for (let i = 0; i < 8; i++) {
    const sx = x - 2 + Math.round(rnd() * (w + 4));
    const sy = bottomY - 2 - Math.round(rnd() * 6);
    c.set(sx, sy, ART.waterFoam);
  }
}

function drawArch(c: PixelArt, cx: number, baseY: number, w: number, h: number): void {
  const pillarW = Math.round(w * 0.24);
  const gap = Math.round(w * 0.42);
  const topY = baseY - h;
  for (const side of [-1, 1]) {
    const px = Math.round(cx + side * gap - pillarW / 2);
    const lit = side < 0;
    // plinth
    c.rect(px - 3, baseY - 6, pillarW + 6, 7, ART.rockMid);
    c.rect(px - 3, baseY - 6, pillarW + 6, 2, ART.rockHi);
    c.rect(px - 3, baseY - 1, pillarW + 6, 2, ART.rockDark);
    for (let y = topY; y <= baseY - 6; y++) {
      for (let dx = 0; dx < pillarW; dx++) {
        const u = dx / pillarW;
        let col: string;
        if (lit) col = u < 0.28 ? ART.rockHi : u < 0.62 ? ART.rockWarm : ART.rockMid;
        else col = u < 0.3 ? ART.rockWarm : u < 0.68 ? ART.rockMid : ART.rockDark;
        const course = Math.floor((y - topY) / 9);
        if ((y - topY) % 9 === 0) col = ART.rockDark;
        if ((dx + (course % 2) * 5) % 10 === 0 && (y - topY) % 9 !== 0) col = ART.rockDark;
        if ((y - topY) % 9 === 1 && lit && u < 0.5) col = ART.rockHi;
        // rune band near the top of each pillar
        if (y >= topY + 12 && y <= topY + 20 && dx > 2 && dx < pillarW - 3) {
          const ry = y - (topY + 12);
          const rx = dx - 3;
          const glyph = (rx + ry * 2 + (side > 0 ? 1 : 0)) % 5;
          if ((ry === 0 || ry === 8 || rx === 0 || rx === pillarW - 7) && glyph !== 2) col = ART.runeCyan;
          else if (glyph === 1 && ry > 1 && ry < 7) col = ART.runeCyan;
        }
        c.set(px + dx, y, col);
      }
    }
    // lantern bracket + lantern
    const lx = lit ? px - 5 : px + pillarW + 5;
    c.rect(lit ? px - 6 : px + pillarW, topY + 26, 6, 2, ART.metalDark);
    c.rect(lx - 2, topY + 28, 5, 6, ART.metalDark);
    c.rect(lx - 1, topY + 29, 3, 4, ART.glowGold);
    c.set(lx, topY + 30, ART.sunGold);
  }
  // arch ring with rune carvings and a keystone
  const rOuter = gap + pillarW * 0.5;
  const rInner = gap - pillarW * 0.5;
  const cy = topY + 2;
  for (let y = cy - rOuter; y <= cy; y++) {
    for (let x = cx - rOuter; x <= cx + rOuter; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d > rOuter || d < rInner) continue;
      const ang = Math.atan2(dy, dx);
      const lit = dx < 0;
      let col = lit ? ART.rockHi : ART.rockWarm;
      if (Math.abs(Math.sin(ang * 6)) < 0.12) col = ART.rockDark;
      if (d > rOuter - 2 && lit) col = ART.rockRimHi;
      // rune glyphs around the ring
      const seg = Math.floor(((ang + Math.PI) / Math.PI) * 14);
      const mid = d > (rOuter + rInner) / 2 - 2 && d < (rOuter + rInner) / 2 + 2;
      if (mid && seg % 2 === 0 && Math.abs(dy) > 6) col = ART.runeCyan;
      c.set(x, y, col);
    }
  }
  // keystone at the top of the ring
  const ksY = cy - rOuter - 2;
  c.rect(cx - 7, ksY, 14, 12, ART.rockHi);
  c.rect(cx - 7, ksY, 14, 2, ART.rockRimHi);
  c.rect(cx - 7, ksY + 10, 14, 2, ART.rockDark);
  c.rect(cx - 2, ksY + 3, 4, 6, ART.runeCyan);
  c.set(cx, ksY + 5, ART.foam);
  // hanging rune banners from the ring
  for (const bx of [cx - gap * 0.62, cx + gap * 0.62]) {
    const bw = 11;
    const bh = 30;
    const by = cy - rInner + 2;
    for (let y = 0; y < bh; y++) {
      for (let dx = 0; dx < bw; dx++) {
        const u = dx / (bw - 1);
        let col = u < 0.3 ? ART.clothRed : u < 0.7 ? ART.clothRedDark : ART.waxRed;
        if (y > bh - 6) col = y === bh - 1 ? ART.gold : ART.clothRedDark;
        if (y > 8 && y < 18 && Math.abs(dx - 5) <= 1 && y % 4 !== 0) col = ART.gold;
        if (y === 12 && (dx === 3 || dx === 7)) col = ART.gold;
        c.set(Math.round(bx - bw / 2 + dx), by + y, col);
      }
    }
  }
  // glowing portal inside the arch
  for (let y = cy - rInner + 2; y <= baseY - 2; y++) {
    for (let x = cx - rInner + 2; x <= cx + rInner - 2; x++) {
      const dx = (x - cx) / (rInner - 2);
      const dy = (y - (cy + 4)) / (rInner + 2);
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d > 1) continue;
      const swirl = Math.sin(Math.atan2(dy, dx) * 3 + d * 7);
      let col = swirl > 0.2 ? ART.portalViolet : swirl > -0.4 ? ART.runeCyan : ART.foam;
      if (d > 0.82) col = ART.portalViolet;
      c.set(x, y, col);
    }
  }
}

function drawTower(c: PixelArt, cx: number, baseY: number, h: number, w: number): void {
  const topY = baseY - h;
  const lrH = 14;
  const lrY = topY - lrH;
  const roofH = Math.round(w * 0.62);
  // narrow warm light beams sweeping out from the lantern room
  for (const side of [-1, 1]) {
    const beamLen = 56;
    for (let k = 0; k < beamLen; k++) {
      const spread = Math.round(k * 0.16) + 1;
      const drop = Math.round(k * 0.22);
      for (let dy = -spread; dy <= spread; dy++) {
        const x = cx + side * (Math.round(w * 0.42) + k);
        const y = lrY + 7 + dy + drop;
        const t = k / beamLen;
        if (t > 0.5 && Math.abs(dy) > spread * (1 - (t - 0.5) * 1.9)) continue;
        c.set(x, y, t < 0.18 ? ART.cloudSun : t < 0.45 ? ART.glowGold : ART.cloudPeach);
      }
    }
  }
  // soft glow halo around the lantern room
  for (let dy = -10; dy <= 10; dy++) {
    for (let dx = -16; dx <= 16; dx++) {
      const d = Math.sqrt(dx * dx + dy * dy * 1.4);
      if (d > 15 || d < 6) continue;
      const x = cx + dx;
      const y = lrY + 7 + dy;
      if (c.get(x, y)) continue;
      if (d > 11) continue;
      c.set(x, y, d < 10 ? ART.glowGold : ART.cloudPeach);
    }
  }
  // tapered stone tower with a spiral stripe
  for (let y = topY; y <= baseY; y++) {
    const t = (y - topY) / Math.max(1, h);
    const ww = Math.round(w * (0.56 + t * 0.5));
    const x0 = cx - Math.round(ww / 2);
    for (let x = x0; x < x0 + ww; x++) {
      const u = (x - x0) / ww;
      let col: string;
      if (u < 0.18) col = ART.rockHi;
      else if (u < 0.46) col = ART.rockWarm;
      else if (u < 0.74) col = ART.rockMid;
      else col = ART.rockDark;
      const course = Math.floor((y - topY) / 9);
      if ((y - topY) % 9 === 0) col = ART.rockDark;
      if ((x - x0 + (course % 2) * 5) % 10 === 0 && (y - topY) % 9 !== 0) col = ART.rockDark;
      const band = Math.floor((y + (x - x0) * 1.6) / 13) % 4;
      if (band === 0 && u > 0.12 && u < 0.88) col = u < 0.45 ? ART.rockHi : u < 0.75 ? ART.rockWarm : ART.rockMid;
      c.set(x, y, col);
    }
  }
  // base plinth
  c.rect(cx - Math.round(w * 0.62), baseY - 5, Math.round(w * 1.24), 6, ART.rockDark);
  c.rect(cx - Math.round(w * 0.62), baseY - 5, Math.round(w * 1.24), 2, ART.rockHi);
  // gallery with railing posts
  const galW = Math.round(w * 1.16);
  c.rect(cx - Math.round(galW / 2), topY - 5, galW, 6, ART.rockDark);
  c.rect(cx - Math.round(galW / 2), topY - 5, galW, 2, ART.rockHi);
  for (let px = cx - Math.round(galW / 2) + 2; px <= cx + Math.round(galW / 2) - 2; px += 5) {
    c.rect(px, topY - 10, 2, 5, ART.rockMid);
  }
  c.rect(cx - Math.round(galW / 2), topY - 11, galW, 2, ART.rockHi);
  // lantern room: dark frame, glowing glass panes with mullions
  const lrW = Math.round(w * 0.78);
  const lrX = cx - Math.round(lrW / 2);
  c.rect(lrX, lrY, lrW, lrH, ART.rockDark);
  c.rect(lrX + 2, lrY + 2, lrW - 4, lrH - 4, ART.glowGold);
  c.rect(lrX + 2, lrY + 2, lrW - 4, 3, ART.sunGold);
  c.rect(lrX + 2, lrY + lrH - 4, lrW - 4, 2, ART.cloudPeach);
  for (let mx = lrX + 5; mx < lrX + lrW - 3; mx += 6) c.rect(mx, lrY + 2, 2, lrH - 4, ART.rockDark);
  c.rect(cx - 2, lrY + 4, 4, lrH - 8, ART.foam);
  // teal domed roof
  for (let k = 0; k < roofH; k++) {
    const half = Math.round((lrW / 2 + 3) * Math.cos((k / roofH) * Math.PI * 0.5));
    for (let dx = -half; dx <= half; dx++) {
      const u = (dx + half) / Math.max(1, half * 2);
      let col = u < 0.3 ? ART.aqua : u < 0.62 ? ART.deepTealRoof : ART.deepTeal;
      if (k > roofH - 3) col = ART.deepTeal;
      if (k === 0) col = ART.foam;
      c.set(cx + dx, lrY - 1 - k, col);
    }
  }
  // finial + flag
  const finY = lrY - 1 - roofH;
  c.rect(cx - 1, finY - 8, 2, 9, ART.gold);
  c.rect(cx + 1, finY - 7, 8, 5, ART.waxRed);
  c.set(cx + 8, finY - 5, ART.terracotta);
  // windows + door
  for (let i = 0; i < 3; i++) {
    const wy = topY + Math.round(h * (0.26 + i * 0.2));
    c.rect(cx - 2, wy, 4, 6, ART.glowGold);
    c.set(cx - 1, wy + 1, ART.sunGold);
  }
  c.rect(cx - 4, baseY - 13, 8, 13, ART.barkDark);
  c.rect(cx - 3, baseY - 12, 6, 12, ART.sepia);
  c.set(cx, baseY - 6, ART.gold);
}

function drawHouse(c: PixelArt, cx: number, baseY: number, w: number, h: number, roof: 'teal' | 'red'): void {
  const x0 = cx - Math.round(w / 2);
  for (let y = baseY - h; y <= baseY; y++) {
    for (let x = x0; x < x0 + w; x++) {
      const u = (x - x0) / w;
      let col = u < 0.3 ? ART.rockHi : u < 0.65 ? ART.rockWarm : ART.rockMid;
      if (y % 8 === 0) col = ART.rockDark;
      c.set(x, y, col);
    }
  }
  // gable roof
  const roofH = Math.round(h * 0.62);
  for (let k = 0; k < roofH; k++) {
    const half = Math.round((w / 2 + 4) * (1 - k / roofH));
    for (let dx = -half; dx <= half; dx++) {
      const u = (dx + half) / Math.max(1, half * 2);
      let col: string;
      if (roof === 'teal') col = u < 0.35 ? ART.aqua : u < 0.7 ? ART.deepTealRoof : ART.deepTeal;
      else col = u < 0.35 ? ART.horizonPeach : u < 0.7 ? ART.terracotta : ART.waxRed;
      if (k === roofH - 1) col = ART.rockDark;
      c.set(cx + dx, baseY - h - k, col);
    }
  }
  // door + window
  c.rect(cx - 3, baseY - 10, 6, 10, ART.barkDark);
  c.rect(cx - 2, baseY - 9, 4, 9, ART.sepia);
  c.rect(cx + 6, baseY - 14, 5, 6, ART.glowGold);
  c.set(cx + 7, baseY - 13, ART.sunGold);
  // chimney
  c.rect(cx + Math.round(w * 0.22), baseY - h - roofH + 2, 5, 10, ART.rockMid);
  c.rect(cx + Math.round(w * 0.22), baseY - h - roofH + 2, 5, 2, ART.rockHi);
}

function drawBook(c: PixelArt, cx: number, baseY: number, w: number): void {
  const pageH = Math.round(w * 0.28);
  for (const side of [-1, 1]) {
    for (let k = 0; k < pageH; k++) {
      const x0 = cx + side * 2;
      const x1 = cx + side * Math.round(w / 2);
      const lift = Math.round(k * 0.5);
      for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) {
        const u = Math.abs(x - cx) / (w / 2);
        let col = u > 0.86 ? ART.rockHi : ART.parchment;
        if (k === pageH - 1) col = ART.waxRed;
        if (k > pageH - 4) col = ART.rockWarm;
        c.set(x, baseY - k - lift + (side < 0 ? 1 : 0), col);
      }
    }
    // text lines
    for (let l = 0; l < 3; l++) {
      const ly = baseY - 4 - l * 4;
      for (let x = cx + side * 8; Math.abs(x - cx) < w * 0.36; x += side) {
        if ((x + l) % 3 !== 0) c.set(x, ly, ART.ink);
      }
    }
  }
  c.rect(cx - 2, baseY - pageH + 2, 4, pageH - 2, ART.waxRed);
}

function drawPillars(c: PixelArt, cx: number, baseY: number, r: number, count: number): void {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const px = cx + Math.round(Math.cos(a) * r);
    const py = baseY + Math.round(Math.sin(a) * r * 0.35);
    const h = 14 + Math.round(Math.sin(a) * 4);
    for (let y = py - h; y <= py; y++) {
      for (let dx = -2; dx <= 2; dx++) {
        const lit = dx < 0;
        let col = lit ? ART.rockHi : ART.rockWarm;
        if (y === py - h) col = ART.rockRimHi;
        if (y === py - h + 2) col = ART.runeCyan;
        c.set(px + dx, y, col);
      }
    }
  }
  // glowing orb
  for (let dy = -6; dy <= 6; dy++) {
    for (let dx = -6; dx <= 6; dx++) {
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d > 6) continue;
      let col = d < 2 ? ART.foam : d < 4 ? ART.runeCyan : ART.aqua;
      if (dx < 0 && dy < 0 && d < 4) col = ART.foam;
      c.set(cx + dx, baseY - 20 + dy, col);
    }
  }
}

function drawRuneStone(c: PixelArt, x: number, baseY: number, h: number): void {
  const w = Math.max(6, Math.round(h * 0.5));
  for (let y = baseY - h; y <= baseY; y++) {
    const t = (y - (baseY - h)) / Math.max(1, h);
    const ww = Math.round(w * (0.7 + t * 0.35));
    for (let dx = -Math.floor(ww / 2); dx <= Math.floor(ww / 2); dx++) {
      const u = (dx + ww / 2) / ww;
      let col = u < 0.3 ? ART.rockHi : u < 0.68 ? ART.rockWarm : ART.rockMid;
      if (y === baseY - h) col = ART.rockRimHi;
      if (y === baseY) col = ART.rockDark;
      c.set(x + dx, y, col);
    }
  }
  // cyan rune mark
  const ry = baseY - Math.round(h * 0.62);
  c.set(x, ry - 2, ART.runeCyan);
  c.set(x, ry - 1, ART.runeCyan);
  c.set(x - 1, ry, ART.runeCyan);
  c.set(x + 1, ry, ART.runeCyan);
  c.set(x, ry + 1, ART.runeCyan);
  c.set(x, ry + 2, ART.runeCyan);
  c.set(x, ry - 1, ART.foam);
}

function drawLantern(c: PixelArt, x: number, y: number): void {
  c.rect(x - 1, y - 2, 3, 4, ART.glowGold);
  c.set(x, y - 1, ART.sunGold);
  c.set(x, y - 3, ART.rockDark);
}

function drawSteppingStones(c: PixelArt, cx: number, baseY: number, n: number): void {
  for (let i = 0; i < n; i++) {
    const x = cx + (i - n / 2) * 14;
    const y = baseY + 4 + i * 3;
    c.ellipse(x, y, 6, 2, ART.rockHi);
    c.ellipse(x, y + 1, 6, 1, ART.rockWarm);
  }
}

function hazeCanvas(c: PixelArt, amount: number): void {
  if (amount <= 0) return;
  for (let i = 0; i < c.data.length; i++) {
    const col = c.data[i];
    if (!col) continue;
    if (GLOW_KEYS.has(col)) continue;
    c.data[i] = hazeHex(col, amount, ART.horizonPeach);
  }
}

export interface IsleSpec {
  id: string;
  col: number;
  row: number;
  draw: () => PixelArt;
}

export const ISLE_SPRITES: IsleSpec[] = [
  {
    id: 'gate',
    col: 0,
    row: 0,
    draw: () => {
      const c = new PixelArt(ISLE_CELL_W, ISLE_CELL_H);
      drawIsleBase(c, { cx: 256, topY: 128, halfW: 224, depth: 140, seed: 3 });
      // dais
      c.ellipse(256, 128, 146, 10, ART.rockHi);
      c.ellipse(256, 131, 146, 7, ART.rockWarm);
      drawArch(c, 256, 126, 100, 70);
      drawMiniPine(c, 96, 128, 44);
      drawMiniBroadleaf(c, 134, 128, 17);
      drawMiniPine(c, 410, 128, 40);
      drawMiniBroadleaf(c, 372, 128, 16, true);
      drawLantern(c, 178, 116);
      drawLantern(c, 334, 116);
      drawRuneStone(c, 152, 128, 26);
      drawRuneStone(c, 366, 128, 22);
      drawSteppingStones(c, 256, 152, 5);
      drawWaterfall(c, 352, 130, 300, 9, 11);
      hazeCanvas(c, 0.02);
      return c;
    },
  },
  {
    id: 'archive',
    col: 1,
    row: 0,
    draw: () => {
      const c = new PixelArt(ISLE_CELL_W, ISLE_CELL_H);
      drawIsleBase(c, { cx: 256, topY: 128, halfW: 200, depth: 124, seed: 7 });
      drawBook(c, 232, 128, 150);
      drawMiniBroadleaf(c, 356, 128, 28);
      for (let i = 0; i < 5; i++) drawLantern(c, 326 + i * 13, 128 - 34 - Math.round(Math.sin(i * 1.3) * 10));
      drawMiniPine(c, 104, 128, 38);
      drawMiniBroadleaf(c, 140, 128, 15, true);
      drawWaterfall(c, 392, 130, 288, 8, 13);
      hazeCanvas(c, 0.08);
      return c;
    },
  },
  {
    id: 'workshop',
    col: 0,
    row: 1,
    draw: () => {
      const c = new PixelArt(ISLE_CELL_W, ISLE_CELL_H);
      drawIsleBase(c, { cx: 256, topY: 128, halfW: 190, depth: 116, seed: 11 });
      drawHouse(c, 228, 128, 96, 60, 'teal');
      // waterwheel
      for (let a = 0; a < 16; a++) {
        const ang = (a / 16) * Math.PI * 2;
        const wx = 312 + Math.round(Math.cos(ang) * 22);
        const wy = 104 + Math.round(Math.sin(ang) * 22);
        c.set(wx, wy, ART.barkLight);
        c.set(wx + 1, wy, ART.barkMid);
        c.set(wx, wy + 1, ART.barkDark);
      }
      c.circle(312, 104, 5, ART.barkWarm);
      drawMiniPine(c, 112, 128, 36);
      drawMiniBroadleaf(c, 148, 128, 14, true);
      drawWaterfall(c, 334, 130, 282, 8, 17);
      hazeCanvas(c, 0.08);
      return c;
    },
  },
  {
    id: 'sanctuary',
    col: 1,
    row: 1,
    draw: () => {
      const c = new PixelArt(ISLE_CELL_W, ISLE_CELL_H);
      drawIsleBase(c, { cx: 256, topY: 128, halfW: 196, depth: 120, seed: 13 });
      c.ellipse(256, 128, 124, 9, ART.rockHi);
      drawPillars(c, 256, 126, 78, 8);
      drawMiniPine(c, 100, 128, 38);
      drawMiniBroadleaf(c, 136, 128, 15);
      drawMiniPine(c, 412, 128, 36);
      drawWaterfall(c, 366, 130, 286, 8, 19);
      hazeCanvas(c, 0.1);
      return c;
    },
  },
  {
    id: 'journey-tower',
    col: 0,
    row: 2,
    draw: () => {
      const c = new PixelArt(ISLE_CELL_W, ISLE_CELL_H);
      drawIsleBase(c, { cx: 256, topY: 128, halfW: 180, depth: 128, seed: 17 });
      drawTower(c, 256, 128, 78, 30);
      drawMiniPine(c, 122, 128, 38);
      drawMiniBroadleaf(c, 160, 128, 15, true);
      drawMiniPine(c, 392, 128, 36);
      drawWaterfall(c, 344, 130, 300, 8, 23);
      hazeCanvas(c, 0.08);
      return c;
    },
  },
  {
    id: 'far-isle',
    col: 1,
    row: 2,
    draw: () => {
      const c = new PixelArt(ISLE_CELL_W, ISLE_CELL_H);
      drawIsleBase(c, { cx: 256, topY: 128, halfW: 220, depth: 104, seed: 23 });
      drawMiniPine(c, 150, 128, 44);
      drawMiniBroadleaf(c, 196, 128, 19);
      drawMiniPine(c, 320, 128, 40);
      drawMiniBroadleaf(c, 366, 128, 17, true);
      // small spire
      c.rect(250, 92, 8, 36, ART.rockWarm);
      c.rect(251, 78, 6, 14, ART.rockMid);
      c.rect(253, 66, 2, 12, ART.rockHi);
      c.set(253, 65, ART.glowGold);
      drawWaterfall(c, 396, 130, 276, 8, 29);
      hazeCanvas(c, 0.18);
      return c;
    },
  },
];

export function buildIsleAtlas(): PixelArt {
  const atlas = new PixelArt(ISLE_CELL_W * ISLE_ATLAS_COLS, ISLE_CELL_H * ISLE_ATLAS_ROWS);
  for (const spec of ISLE_SPRITES) {
    atlas.blit(spec.draw(), spec.col * ISLE_CELL_W, spec.row * ISLE_CELL_H);
  }
  return atlas;
}
