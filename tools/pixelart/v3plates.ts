/**
 * M1-V3 art assets for the Art-First HD-2D hybrid:
 *  - calm 2 m-tile material textures for the toon-shaded handcrafted 3D set
 *  - ground textures (grass, dirt, cobblestone, cliff rock, stream bank)
 *  - grass / flower tuft cutouts
 *  - rebuilt backdrop plates: sky (painted cottage island replaces the striped
 *    box), billowy cloud sea with a soft irregular top edge, corner-only
 *    foreground framing that leaves the stream open.
 *
 * Run: npx tsx tools/pixelart/v3plates.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';
import { PixelArt, mulberry32 } from './canvas';
import { ART, bayer } from './palette';
import { drawLampPost } from './buildings';
import { blit, drawSky, glow, isleCell, loadAssets, mixHex, type Assets } from './scene';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, 'public/v3');
const TEX = path.join(OUT, 'textures');

const T = 64;

function fill(c: PixelArt, col: string): void {
  for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) c.set(x, y, col);
}

function wrap(v: number, m: number): number {
  return ((v % m) + m) % m;
}

// ── material textures (64x64 = 2 m at 32 px/m) ───────────────────────────────

function texPlaster(): PixelArt {
  const c = new PixelArt(T, T);
  fill(c, ART.plasterHi);
  const rnd = mulberry32(11);
  const soft = mixHex(ART.plasterHi, ART.plasterShade, 0.32);
  for (let i = 0; i < 5; i++) {
    const cx = rnd() * T;
    const cy = rnd() * T;
    const r = 5 + rnd() * 8;
    for (let y = 0; y < T; y++) {
      for (let x = 0; x < T; x++) {
        const dx = Math.min(Math.abs(x - cx), T - Math.abs(x - cx));
        const dy = Math.min(Math.abs(y - cy), T - Math.abs(y - cy));
        if (dx * dx + dy * dy < r * r) c.set(x, y, soft);
      }
    }
  }
  for (let i = 0; i < 3; i++) {
    let x = Math.floor(rnd() * T);
    let y = Math.floor(rnd() * T);
    for (let k = 0; k < 7; k++) {
      c.set(wrap(x, T), wrap(y, T), ART.plasterViolet);
      x += rnd() > 0.5 ? 1 : -1;
      y += 1;
    }
  }
  return c;
}

function texTimber(): PixelArt {
  const c = new PixelArt(T, T);
  fill(c, ART.barkWarm);
  const rnd = mulberry32(21);
  for (let x = 0; x < T; x++) {
    const n = Math.sin(x * 0.42 + Math.sin(x * 0.13) * 1.8);
    const col = n > 0.62 ? ART.barkLight : n < -0.66 ? ART.barkMid : ART.barkWarm;
    for (let y = 0; y < T; y++) c.set(x, y, col);
  }
  for (let i = 0; i < 7; i++) {
    const x = Math.floor(rnd() * T);
    const y0 = Math.floor(rnd() * T);
    const len = 6 + Math.floor(rnd() * 14);
    for (let k = 0; k < len; k++) c.set(x, wrap(y0 + k, T), ART.barkDark);
  }
  for (let i = 0; i < 3; i++) {
    const cx = Math.floor(rnd() * T);
    const cy = Math.floor(rnd() * T);
    c.set(cx, cy, ART.barkDark);
    c.set(wrap(cx + 1, T), cy, ART.barkDark);
    c.set(cx, wrap(cy + 1, T), ART.barkDark);
  }
  return c;
}

function texWoodPlanks(): PixelArt {
  const c = new PixelArt(T, T);
  fill(c, ART.signWood);
  for (let p = 0; p < 4; p++) {
    const x0 = p * 16;
    for (let y = 0; y < T; y++) {
      for (let x = 0; x < 16; x++) {
        let col = ART.signWood;
        if (x === 0) col = ART.signWoodDark;
        else if (x === 1) col = ART.signWoodLight;
        else if (x === 15) col = ART.barkMid;
        else if ((y + p * 7) % 16 === 0) col = ART.barkWarm;
        else if (Math.sin((x + p * 5) * 0.9 + y * 0.12) > 0.86) col = ART.barkWarm;
        c.set(x0 + x, y, col);
      }
    }
  }
  return c;
}

function texRoof(base: string, hi: string, deep: string, shadow: string): PixelArt {
  const c = new PixelArt(T, T);
  fill(c, deep);
  const rnd = mulberry32(17);
  const tones = [base, mixHex(base, hi, 0.22), mixHex(base, deep, 0.18), mixHex(base, shadow, 0.14)];
  for (let row = 0; row < 4; row++) {
    const y0 = row * 16;
    const off = (row % 2) * 8;
    for (let col = -1; col < 5; col++) {
      const x0 = col * 16 + off;
      const tone = tones[Math.floor(rnd() * tones.length)];
      const tileHi = mixHex(tone, hi, 0.55);
      const tileDeep = mixHex(tone, deep, 0.6);
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          if (y >= 13 && (x < 2 || x > 13)) continue;
          if (y === 14 && (x < 4 || x > 11)) continue;
          if (y === 15 && (x < 6 || x > 9)) continue;
          let cc = tone;
          if (y === 0) cc = shadow;
          else if (y === 1 || y === 2) cc = tileHi;
          else if (y >= 11) cc = tileDeep;
          else if (x === 0) cc = tileDeep;
          else if (x === 1) cc = tileHi;
          else if (x === 15) cc = shadow;
          c.set(wrap(x0 + x, T), y0 + y, cc);
        }
      }
    }
  }
  return c;
}

function texRoofTerracotta(): PixelArt {
  const c = new PixelArt(T, T);
  const base = mixHex(ART.tileMid, ART.tileWarm, 0.45);
  const hi = mixHex(ART.tileLight, ART.tileMid, 0.4);
  const deep = ART.tileWarm;
  const shadow = mixHex(ART.tileShadow, ART.rockDark, 0.35);
  fill(c, shadow);
  const rnd = mulberry32(29);
  const tones = [base, mixHex(base, hi, 0.3), mixHex(base, deep, 0.28), mixHex(base, shadow, 0.2), mixHex(base, ART.tileLight, 0.18)];
  for (let row = 0; row < 4; row++) {
    const y0 = row * 16;
    const off = (row % 2) * 8;
    for (let col = -1; col < 5; col++) {
      const x0 = col * 16 + off;
      const tone = tones[Math.floor(rnd() * tones.length)];
      const tileHi = mixHex(tone, hi, 0.62);
      const tileDeep = mixHex(tone, deep, 0.66);
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          if (y >= 12 && (x < 2 || x > 13)) continue;
          if (y === 13 && (x < 4 || x > 11)) continue;
          if (y === 14 && (x < 6 || x > 9)) continue;
          if (y === 15) continue;
          let cc = tone;
          if (y === 0) cc = shadow;
          else if (y === 1 || y === 2) cc = tileHi;
          else if (y >= 10) cc = tileDeep;
          else if (x === 0) cc = tileDeep;
          else if (x === 1) cc = tileHi;
          else if (x === 15) cc = shadow;
          else if (y === 5 && x > 3 && x < 12 && rnd() > 0.72) cc = tileHi;
          c.set(wrap(x0 + x, T), y0 + y, cc);
        }
      }
    }
  }
  return c;
}

function texThatch(): PixelArt {
  const c = new PixelArt(T, T);
  const base = '#BFA066';
  const hi = '#DCC282';
  const lo = '#96794A';
  const seam = '#6B5A44';
  fill(c, base);
  for (let row = 0; row < 4; row++) {
    const y0 = row * 16;
    for (let x = 0; x < T; x++) {
      const wave = Math.round(Math.sin(x * 0.35 + row * 1.7) * 1.2);
      const bottom = y0 + 14 + wave;
      for (let y = y0; y <= bottom; y++) {
        let col = base;
        if (y === y0) col = seam;
        else if (y === y0 + 1 || y === y0 + 2) col = hi;
        else if (y >= bottom - 1) col = lo;
        else if ((x + row * 5) % 7 === 0) col = lo;
        else if ((x + row * 3) % 11 === 3) col = hi;
        c.set(x, y % T, col);
      }
    }
  }
  return c;
}

function texLimestone(): PixelArt {
  const c = new PixelArt(T, T);
  const mortar = mixHex(ART.stoneShade, ART.rockDark, 0.3);
  fill(c, mortar);
  const rnd = mulberry32(37);
  for (let row = 0; row < 4; row++) {
    const y0 = row * 16;
    const off = (row % 2) * 16;
    for (let col = -1; col < 3; col++) {
      const x0 = col * 32 + off;
      const tone = rnd() > 0.5 ? ART.stoneLight : mixHex(ART.stoneLight, ART.stoneMid, 0.45);
      const hi = mixHex(tone, ART.stoneHi, 0.7);
      const lo = mixHex(tone, ART.stoneMid, 0.6);
      for (let y = 0; y < 15; y++) {
        for (let x = 0; x < 31; x++) {
          let cc = tone;
          if (y === 0 || x === 0) cc = hi;
          else if (y === 13 || x === 29) cc = lo;
          else if (y === 14 || x === 30) cc = mortar;
          else if (rnd() > 0.94) cc = rnd() > 0.5 ? hi : lo;
          c.set(wrap(x0 + x + 1, T), wrap(y0 + y + 1, T), cc);
        }
      }
    }
  }
  return c;
}

function texWeatheredStone(): PixelArt {
  const c = new PixelArt(T, T);
  fill(c, ART.stoneViolet);
  const rnd = mulberry32(51);
  for (let row = 0; row < 3; row++) {
    const y0 = row * 21;
    const off = (row % 2) * 10;
    for (let col = -1; col < 4; col++) {
      const x0 = col * 21 + off;
      const tone = rnd() > 0.5 ? ART.stoneMid : mixHex(ART.stoneMid, ART.stoneLight, 0.45);
      for (let y = 0; y < 19; y++) {
        for (let x = 0; x < 19; x++) {
          let cc = tone;
          if (y === 0 || x === 0) cc = ART.stoneLight;
          else if (y === 18 || x === 18) cc = ART.stoneShade;
          c.set(wrap(x0 + x + 1, T), wrap(y0 + y + 1, T), cc);
        }
      }
    }
  }
  return c;
}

function texMossyStone(): PixelArt {
  const c = texWeatheredStone();
  const rnd = mulberry32(61);
  for (let i = 0; i < 10; i++) {
    const cx = rnd() * T;
    const cy = Math.floor(rnd() * 3) * 21 + 2 + rnd() * 3;
    const rx = 4 + rnd() * 7;
    const ry = 2 + rnd() * 2.5;
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        if (dx * dx + dy * dy > 1) continue;
        c.set(wrap(x, T), wrap(y, T), dy < -0.2 ? ART.leafMoss : ART.leafMid);
      }
    }
  }
  return c;
}

function texCliffRock(): PixelArt {
  const c = new PixelArt(T, T);
  const rnd = mulberry32(71);
  const warm = ART.rockWarm;
  const hi = ART.rockHi;
  const dark = ART.rockDark;
  const mid = ART.rockMid;
  const deep = ART.rockDeep;
  const bands = [7, 5, 9, 6, 8, 5, 7, 6, 5, 6];
  const tones = [
    mixHex(warm, hi, 0.36),
    mixHex(warm, dark, 0.24),
    mixHex(warm, hi, 0.16),
    mixHex(warm, mid, 0.3),
    mixHex(warm, dark, 0.4),
    mixHex(warm, hi, 0.28),
    mixHex(warm, mid, 0.18),
    mixHex(warm, dark, 0.3),
    mixHex(warm, hi, 0.2),
    mixHex(warm, dark, 0.46),
  ];
  let y0 = 0;
  for (let bi = 0; bi < bands.length; bi++) {
    const h = bands[bi];
    const tone = tones[bi];
    const lip = mixHex(tone, hi, 0.45);
    const seam = mixHex(tone, dark, 0.58);
    for (let y = y0; y < y0 + h; y++) {
      for (let x = 0; x < T; x++) {
        let col = tone;
        if (y === y0) col = lip;
        else if (y === y0 + h - 1) col = seam;
        else if (y === y0 + h - 2 && h > 5) col = mixHex(tone, dark, 0.3);
        else if (rnd() < 0.08) col = rnd() < 0.5 ? mixHex(tone, hi, 0.2) : mixHex(tone, dark, 0.24);
        c.set(x, y, col);
      }
    }
    // short vertical cracks, staggered per band
    const cracks = 1 + Math.floor(rnd() * 2);
    for (let j = 0; j < cracks; j++) {
      const jx = Math.floor(rnd() * T);
      const top = y0 + 1 + Math.floor(rnd() * Math.max(1, h - 3));
      for (let y = top; y < y0 + h - 1; y++) {
        c.set(jx, y, mixHex(tone, dark, 0.6));
        if (y > top) c.set(wrap(jx + 1, T), y, mixHex(tone, hi, 0.26));
      }
    }
    y0 += h;
  }
  return c;
}

function texBark(): PixelArt {
  const c = new PixelArt(T, T);
  fill(c, ART.barkMid);
  const rnd = mulberry32(81);
  for (let x = 0; x < T; x++) {
    const n = Math.sin(x * 0.55 + Math.sin(x * 0.13) * 2.2);
    const col = n > 0.5 ? ART.barkWarm : n < -0.5 ? ART.barkDark : ART.barkMid;
    for (let y = 0; y < T; y++) c.set(x, y, (y + Math.floor(Math.sin(x * 0.3) * 3) + T) % 16 === 0 ? ART.barkDark : col);
  }
  for (let i = 0; i < 8; i++) {
    const x = Math.floor(rnd() * T);
    for (let y = 0; y < T; y++) if (rnd() > 0.72) c.set(x, y, ART.barkLight);
  }
  return c;
}

function texFabric(base: string, dark: string, hi: string): PixelArt {
  const c = new PixelArt(T, T);
  fill(c, base);
  for (let x = 0; x < T; x++) {
    const n = Math.sin(x * 0.39 + Math.sin(x * 0.11) * 1.5);
    const col = n > 0.62 ? hi : n < -0.62 ? dark : base;
    for (let y = 0; y < T; y++) c.set(x, y, col);
  }
  return c;
}

function texGold(): PixelArt {
  const c = new PixelArt(T, T);
  fill(c, ART.goldShade);
  for (let y = 0; y < T; y++) {
    for (let x = 0; x < T; x++) {
      const n = Math.sin(x * 0.2 + Math.sin(y * 0.11) * 1.4);
      let cc = ART.goldShade;
      if (n > 0.72) cc = ART.goldLight;
      else if (n > 0.9) cc = ART.goldHi;
      else if (n < -0.55) cc = ART.goldDeep;
      else if (n < -0.85) cc = '#A87A2E';
      c.set(x, y, cc);
    }
  }
  return c;
}

function texMetalIron(): PixelArt {
  const c = new PixelArt(T, T);
  const base = mixHex(ART.metalIron, ART.metalDark, 0.5);
  fill(c, base);
  for (let y = 0; y < T; y++) {
    for (let x = 0; x < T; x++) {
      let cc = base;
      if (y % 16 === 0) cc = mixHex(base, ART.metalIron, 0.55);
      else if (y % 16 === 15) cc = ART.metalDark;
      else if ((x + y * 3) % 29 === 0) cc = mixHex(base, ART.metalDark, 0.45);
      c.set(x, y, cc);
    }
  }
  return c;
}

function texWindowGlow(): PixelArt {
  const c = new PixelArt(32, 32);
  const edge = mixHex(ART.glowWarm, ART.tileWarm, 0.45);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const d = Math.hypot(x - 15.5, y - 15.5) / 16;
      c.set(x, y, d < 0.3 ? ART.goldHi : d < 0.62 ? ART.glowGold : d < 0.86 ? ART.glowWarm : edge);
    }
  }
  return c;
}

function texRuneGlow(): PixelArt {
  const c = new PixelArt(32, 32);
  const edge = mixHex(ART.glowCyan, ART.waterAqua, 0.55);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const d = Math.hypot(x - 15.5, y - 15.5) / 16;
      c.set(x, y, d < 0.3 ? ART.foam : d < 0.62 ? ART.glowCyan : d < 0.86 ? mixHex(ART.glowCyan, ART.waterAqua, 0.3) : edge);
    }
  }
  return c;
}

function texRuneStone(): PixelArt {
  const c = new PixelArt(T, T);
  const base = mixHex(ART.stoneMid, ART.stoneLight, 0.42);
  fill(c, base);
  const rnd = mulberry32(91);
  const light = mixHex(ART.stoneMid, ART.stoneLight, 0.78);
  const shade = mixHex(ART.stoneMid, ART.stoneShade, 0.28);
  const deep = mixHex(ART.stoneShade, ART.stoneMid, 0.45);
  for (let i = 0; i < 7; i++) {
    const cx = rnd() * T;
    const cy = rnd() * T;
    const r = 5 + rnd() * 9;
    const tone = i % 2 === 0 ? light : shade;
    for (let y = 0; y < T; y++) {
      for (let x = 0; x < T; x++) {
        const dx = Math.min(Math.abs(x - cx), T - Math.abs(x - cx));
        const dy = Math.min(Math.abs(y - cy), T - Math.abs(y - cy));
        const d = Math.hypot(dx, dy);
        if (d < r && (d < r * 0.55 || rnd() < 0.35)) c.set(x, y, tone);
      }
    }
  }
  // chisel strokes: short horizontal tool marks
  for (let i = 0; i < 26; i++) {
    const x0 = Math.floor(rnd() * T);
    const y0 = Math.floor(rnd() * T);
    const len = 2 + Math.floor(rnd() * 4);
    const tone = rnd() < 0.5 ? light : shade;
    for (let k = 0; k < len; k++) c.set(wrap(x0 + k, T), y0, tone);
  }
  // hairline cracks
  for (let i = 0; i < 3; i++) {
    let x = Math.floor(rnd() * T);
    let y = Math.floor(rnd() * T);
    for (let k = 0; k < 9; k++) {
      c.set(wrap(x, T), wrap(y, T), deep);
      x += rnd() < 0.5 ? 1 : 0;
      y += 1;
    }
  }
  return c;
}

function texWaterfall(): PixelArt {
  const c = new PixelArt(64, 128);
  const rnd = mulberry32(131);
  const deep = mixHex(ART.waterAqua, ART.roofTealDeep, 0.55);
  const mid = mixHex(ART.waterAqua, ART.roofTealLight, 0.4);
  const light = mixHex(ART.waterFoam, ART.waterAqua, 0.45);
  const cols: { col: number; speed: number; phase: number; bright: boolean }[] = [];
  for (let x = 0; x < 64; x++) cols.push({ col: rnd(), speed: 0.5 + rnd() * 0.9, phase: rnd() * 6.28, bright: rnd() > 0.78 });
  for (let x = 0; x < 64; x++) {
    const cc = cols[x];
    const nb = cols[(x + 63) % 64];
    const na = cols[(x + 1) % 64];
    for (let y = 0; y < 128; y++) {
      const streak = Math.sin(y * 0.11 * cc.speed + cc.phase) + Math.sin(y * 0.27 * cc.speed + cc.phase * 1.7) * 0.5;
      let col = deep;
      if (streak > 0.85) col = light;
      else if (streak > 0.25) col = mid;
      else if (streak < -0.9) col = mixHex(deep, ART.roofTealDeep, 0.5);
      if (cc.bright && (y + Math.floor(cc.col * 9)) % 13 < 7) col = ART.waterFoam;
      if (cc.col < 0.14 && (cc.col < nb.col || cc.col < na.col)) col = mixHex(col, ART.roofTealDeep, 0.45);
      if (y < 4) col = y < 2 ? ART.waterFoam : mixHex(ART.waterFoam, ART.waterAqua, 0.35);
      if (y > 118) col = rnd() > 0.3 ? ART.waterFoam : light;
      c.set(x, y, col);
    }
  }
  return c;
}

function texWater(): PixelArt {
  const c = new PixelArt(T, T);
  const base = mixHex(ART.waterAqua, ART.roofTealDeep, 0.3);
  fill(c, base);
  const rnd = mulberry32(97);
  for (let y = 0; y < T; y++) {
    for (let x = 0; x < T; x++) {
      const n = Math.sin(y * 0.42 + Math.sin(x * 0.16) * 1.6) + Math.sin(x * 0.21 + y * 0.13) * 0.5;
      let cc = base;
      if (n > 1.05) cc = mixHex(ART.waterAqua, ART.waterFoam, 0.45);
      else if (n > 0.55) cc = mixHex(ART.waterAqua, ART.roofTealLight, 0.35);
      else if (n < -0.75) cc = mixHex(ART.roofTealDeep, ART.waterAqua, 0.25);
      c.set(x, y, cc);
    }
  }
  for (let i = 0; i < 14; i++) {
    const x = Math.floor(rnd() * T);
    const y = Math.floor(rnd() * T);
    const len = 2 + Math.floor(rnd() * 4);
    for (let k = 0; k < len; k++) c.set(wrap(x + k, T), y, mixHex(ART.waterFoam, ART.waterAqua, 0.35));
  }
  return c;
}

function texParchment(): PixelArt {
  const c = new PixelArt(T, T);
  fill(c, ART.clothCream);
  const rnd = mulberry32(101);
  for (let i = 0; i < 5; i++) {
    const y = 8 + i * 11;
    for (let x = 8; x < 56; x += 4) {
      if (rnd() > 0.25) {
        c.set(x, y, ART.signWoodDark);
        c.set(x + 1, y, ART.signWoodDark);
      }
    }
  }
  for (let x = 0; x < T; x++) {
    c.set(x, 0, ART.clothShade);
    c.set(x, T - 1, ART.clothShade);
  }
  return c;
}

function texFoliage(): PixelArt {
  const c = new PixelArt(T, T);
  fill(c, ART.leafDeep);
  const rnd = mulberry32(111);
  for (let i = 0; i < 26; i++) {
    const cx = rnd() * T;
    const cy = rnd() * T;
    const r = 4 + rnd() * 6;
    for (let y = Math.floor(cy - r); y <= cy + r; y++) {
      for (let x = Math.floor(cx - r); x <= cx + r; x++) {
        const dx = (x - cx) / r;
        const dy = (y - cy) / r;
        if (dx * dx + dy * dy > 1) continue;
        const l = -dx * 0.5 - dy * 0.8;
        c.set(wrap(x, T), wrap(y, T), l > 0.35 ? ART.leafSun : l > 0.05 ? ART.leafMoss : l > -0.35 ? ART.leafMid : ART.leafDeep);
      }
    }
  }
  return c;
}

// ── ground textures (128x128 = 4 m at 32 px/m) ───────────────────────────────

const G = 128;

function texGrass(): PixelArt {
  const c = new PixelArt(G, G);
  const base = mixHex(ART.leafMid, ART.leafMoss, 0.3);
  fill(c, base);
  const rnd = mulberry32(121);
  const patchA = mixHex(ART.leafMoss, ART.leafSun, 0.2);
  const patchB = mixHex(ART.leafMid, ART.leafDeep, 0.16);
  for (let i = 0; i < 7; i++) {
    const cx = rnd() * G;
    const cy = rnd() * G;
    const r = 18 + rnd() * 22;
    const tone = i % 2 === 0 ? patchA : patchB;
    for (let y = 0; y < G; y++) {
      for (let x = 0; x < G; x++) {
        const dx = Math.min(Math.abs(x - cx), G - Math.abs(x - cx));
        const dy = Math.min(Math.abs(y - cy), G - Math.abs(y - cy));
        const d = Math.hypot(dx, dy);
        if (d < r) {
          const e = 1 - d / r;
          if (rnd() < e * e * 0.9) c.set(x, y, tone);
        }
      }
    }
  }
  const blade = (x: number, y: number, h: number, tip: string, stem: string, shade: string) => {
    for (let k = 0; k < h; k++) c.set(wrap(x, G), wrap(y - k, G), k === h - 1 ? tip : stem);
    c.set(wrap(x + 1, G), wrap(y, G), shade);
  };
  for (let cl = 0; cl < 46; cl++) {
    const cx = Math.floor(rnd() * G);
    const cy = Math.floor(rnd() * G);
    const n = 3 + Math.floor(rnd() * 5);
    for (let b = 0; b < n; b++) {
      const x = cx + Math.floor((rnd() - 0.5) * 12);
      const y = cy + Math.floor((rnd() - 0.5) * 10);
      const h = 2 + Math.floor(rnd() * 3);
      const r = rnd();
      const tip = r > 0.66 ? ART.leafSun : r > 0.33 ? ART.leafLight : ART.leafMoss;
      const stem = r > 0.5 ? ART.leafMoss : mixHex(ART.leafMid, ART.leafDeep, 0.3);
      blade(x, y, h, tip, stem, mixHex(ART.leafDeep, ART.leafMid, 0.35));
    }
  }
  for (let i = 0; i < 16; i++) {
    const x = Math.floor(rnd() * G);
    const y = Math.floor(rnd() * G);
    c.set(x, y, rnd() > 0.5 ? ART.leafHi : ART.leafSun);
  }
  return c;
}

function texDirtPath(): PixelArt {
  const c = new PixelArt(G, G);
  const base = '#BE9660';
  fill(c, base);
  const rnd = mulberry32(131);
  const light = mixHex(base, '#D8B47E', 0.42);
  const dark = mixHex(base, '#9A7A4C', 0.38);
  for (let i = 0; i < 8; i++) {
    const cx = rnd() * G;
    const cy = rnd() * G;
    const r = 24 + rnd() * 34;
    const tone = i % 2 ? light : dark;
    for (let y = 0; y < G; y++) {
      for (let x = 0; x < G; x++) {
        const dx = Math.min(Math.abs(x - cx), G - Math.abs(x - cx));
        const dy = Math.min(Math.abs(y - cy), G - Math.abs(y - cy));
        const d = Math.hypot(dx, dy);
        if (d < r) {
          const e = (r - d) / r;
          if (e > 0.14 || rnd() < e * 3.4) c.set(x, y, tone);
        }
      }
    }
  }
  for (let i = 0; i < 5; i++) {
    const y0 = Math.floor(rnd() * G);
    for (let x = 0; x < G; x++) {
      const yy = wrap(y0 + Math.round(Math.sin(x * 0.07 + i) * 2), G);
      if (rnd() > 0.35) c.set(x, yy, mixHex(base, '#A9854F', 0.35));
    }
  }
  for (let i = 0; i < 7; i++) {
    const x = Math.floor(rnd() * G);
    const y = Math.floor(rnd() * G);
    c.set(x, y, mixHex(ART.stoneLight, base, 0.35));
    c.set(wrap(x + 1, G), y, mixHex(ART.stoneMid, base, 0.45));
    c.set(x, wrap(y + 1, G), mixHex(ART.stoneShade, base, 0.55));
  }
  return c;
}

function texCobblestone(): PixelArt {
  const c = new PixelArt(G, G);
  const rnd = mulberry32(141);
  const mortar = mixHex(ART.stoneMid, ART.stoneShade, 0.32);
  fill(c, mortar);
  const tones = [
    ART.stoneLight,
    ART.stoneHi,
    mixHex(ART.stoneLight, ART.stoneMid, 0.2),
    mixHex(ART.stoneHi, ART.stoneLight, 0.5),
    mixHex(ART.stoneLight, ART.plasterShade, 0.35),
    mixHex(ART.stoneHi, ART.plasterShade, 0.35),
  ];
  const rows = 5;
  const cols = 5;
  const cell = G / rows;
  for (let r = 0; r < rows; r++) {
    const y0 = Math.round(r * cell);
    const y1 = Math.round((r + 1) * cell);
    const rowOff = (r % 2) * (cell / 2);
    for (let k = -1; k < cols; k++) {
      const split = rnd() < 0.22;
      const parts = split ? 2 : 1;
      for (let p = 0; p < parts; p++) {
        const xa = rowOff + k * cell + (split ? (p * cell) / 2 : 0);
        const xb = rowOff + k * cell + (split ? ((p + 1) * cell) / 2 : cell);
        const jx0 = Math.round(xa) + 1 + Math.floor(rnd() * 2);
        const jx1 = Math.round(xb) - 1 - Math.floor(rnd() * 2);
        const jy0 = y0 + 1 + Math.floor(rnd() * 2);
        const jy1 = y1 - 1 - Math.floor(rnd() * 2);
        const base = tones[Math.floor(rnd() * tones.length)];
        const hi = mixHex(base, ART.stoneHi, 0.5);
        const lo = mixHex(base, ART.stoneMid, 0.45);
        const cut = rnd() < 0.5 ? 2 : 1;
        for (let y = jy0; y < jy1; y++) {
          for (let x = jx0; x < jx1; x++) {
            const lx = x - jx0;
            const rx = jx1 - 1 - x;
            const ly = y - jy0;
            const ry = jy1 - 1 - y;
            if ((lx < cut && ly < cut) || (rx < cut && ly < cut) || (lx < cut && ry < cut) || (rx < cut && ry < cut)) continue;
            let cc = base;
            if (ly === 0 || lx === 0) cc = hi;
            else if (ry === 0 || rx === 0) cc = lo;
            else if (ly === 1 && lx > 0 && lx < 6) cc = mixHex(base, ART.stoneHi, 0.28);
            else if (ry === 1) cc = mixHex(base, ART.stoneMid, 0.22);
            else if (rnd() < 0.035) cc = lo;
            else if (rnd() < 0.03) cc = hi;
            c.set(wrap(x, G), wrap(y, G), cc);
          }
        }
      }
    }
  }
  for (let i = 0; i < 40; i++) {
    const x = Math.floor(rnd() * G);
    const y = Math.floor(rnd() * G);
    if (c.get(x, y) === mortar) {
      c.set(x, y, rnd() > 0.5 ? ART.leafMoss : ART.leafDeep);
      if (rnd() > 0.5) c.set(wrap(x + 1, G), y, ART.leafDeep);
    }
  }
  return c;
}

function texCourtyard(): PixelArt {
  const c = new PixelArt(G, G);
  const rnd = mulberry32(171);
  const joint = mixHex(ART.stoneMid, ART.stoneShade, 0.42);
  fill(c, joint);
  const tones = [
    mixHex(ART.stoneHi, ART.plasterHi, 0.25),
    ART.stoneHi,
    mixHex(ART.stoneLight, ART.stoneHi, 0.55),
    mixHex(ART.stoneHi, ART.goldLight, 0.14),
    mixHex(ART.stoneLight, ART.plasterShade, 0.22),
  ];
  const rows = 4;
  const cols = 3;
  const rh = G / rows;
  const cw = G / cols;
  for (let r = 0; r < rows; r++) {
    const y0 = Math.round(r * rh);
    const y1 = Math.round((r + 1) * rh);
    const off = (r % 2) * (cw / 2);
    for (let k = -1; k <= cols; k++) {
      const xa = off + k * cw;
      const xb = xa + cw;
      const jx0 = Math.round(xa) + 2;
      const jx1 = Math.round(xb) - 2;
      const jy0 = y0 + 2;
      const jy1 = y1 - 2;
      const base = tones[Math.floor(rnd() * tones.length)];
      const hi = mixHex(base, ART.stoneHi, 0.55);
      const lo = mixHex(base, ART.stoneMid, 0.42);
      for (let y = jy0; y < jy1; y++) {
        for (let x = jx0; x < jx1; x++) {
          const lx = x - jx0;
          const rx = jx1 - 1 - x;
          const ly = y - jy0;
          const ry = jy1 - 1 - y;
          let cc = base;
          if (ly === 0 || lx === 0) cc = hi;
          else if (ry === 0 || rx === 0) cc = lo;
          else if (ly === 1 && lx > 1 && lx < 10) cc = mixHex(base, ART.stoneHi, 0.3);
          else if (ry === 1) cc = mixHex(base, ART.stoneMid, 0.24);
          else if (rnd() < 0.03) cc = lo;
          else if (rnd() < 0.03) cc = hi;
          c.set(wrap(x, G), wrap(y, G), cc);
        }
      }
      // a small gold inlay diamond in the middle of some slabs
      if (rnd() < 0.3) {
        const mx = Math.round((jx0 + jx1) / 2);
        const my = Math.round((jy0 + jy1) / 2);
        c.set(wrap(mx, G), wrap(my, G), ART.goldLight);
        c.set(wrap(mx - 1, G), wrap(my, G), ART.goldShade);
        c.set(wrap(mx + 1, G), wrap(my, G), ART.goldShade);
        c.set(wrap(mx, G), wrap(my - 1, G), ART.goldHi);
        c.set(wrap(mx, G), wrap(my + 1, G), ART.goldShade);
      }
    }
  }
  for (let i = 0; i < 26; i++) {
    const x = Math.floor(rnd() * G);
    const y = Math.floor(rnd() * G);
    if (c.get(x, y) === joint) c.set(x, y, rnd() > 0.5 ? ART.leafMoss : ART.leafDeep);
  }
  return c;
}

function texBank(): PixelArt {
  const c = new PixelArt(G, G);
  const base = '#7A7A4E';
  fill(c, base);
  const rnd = mulberry32(151);
  const tones = [ART.leafMoss, '#8A8456', mixHex(ART.leafMid, '#7A7A4E', 0.5), mixHex(ART.leafMoss, '#9A9460', 0.5)];
  for (let i = 0; i < 14; i++) {
    const cx = rnd() * G;
    const cy = rnd() * G;
    const r = 10 + rnd() * 20;
    const tone = tones[i % tones.length];
    for (let y = 0; y < G; y++) {
      for (let x = 0; x < G; x++) {
        const dx = Math.min(Math.abs(x - cx), G - Math.abs(x - cx));
        const dy = Math.min(Math.abs(y - cy), G - Math.abs(y - cy));
        const d = Math.hypot(dx, dy);
        if (d < r) {
          const e = (r - d) / r;
          if (e > 0.4 || rnd() < e * 1.4) c.set(x, y, tone);
        }
      }
    }
  }
  for (let i = 0; i < 12; i++) {
    const x = Math.floor(rnd() * G);
    const y = Math.floor(rnd() * G);
    c.set(x, y, mixHex(ART.stoneMid, base, 0.3));
    c.set(wrap(x + 1, G), y, mixHex(ART.stoneLight, base, 0.35));
    c.set(x, wrap(y + 1, G), mixHex(ART.stoneShade, base, 0.4));
  }
  for (let i = 0; i < 50; i++) {
    const x = Math.floor(rnd() * G);
    const y = Math.floor(rnd() * G);
    const h = 2 + Math.floor(rnd() * 3);
    for (let k = 0; k < h; k++) c.set(x, wrap(y - k, G), k === h - 1 ? ART.leafLight : ART.leafMoss);
  }
  return c;
}

// ── foliage cutouts (32x32) ──────────────────────────────────────────────────

function texGrassTuft(): PixelArt {
  const c = new PixelArt(32, 32);
  const rnd = mulberry32(161);
  for (let b = 0; b < 12; b++) {
    const bx = 3 + Math.floor(rnd() * 26);
    const h = 9 + Math.floor(rnd() * 17);
    const lean = (rnd() - 0.5) * 2;
    for (let i = 0; i < h; i++) {
      const t = i / h;
      const x = Math.round(bx + lean * t * t * 5);
      const col = t > 0.82 ? ART.leafSun : t > 0.55 ? ART.leafLight : t > 0.3 ? ART.leafMoss : ART.leafMid;
      c.set(x, 31 - i, col);
      if (t < 0.35) c.set(x + 1, 31 - i, ART.leafDeep);
    }
  }
  return c;
}

function texFlowerTuft(): PixelArt {
  const c = new PixelArt(32, 32);
  const rnd = mulberry32(171);
  for (let b = 0; b < 5; b++) {
    const bx = 5 + Math.floor(rnd() * 22);
    const h = 10 + Math.floor(rnd() * 12);
    for (let i = 0; i < h; i++) c.set(bx, 31 - i, i > h * 0.6 ? ART.leafMoss : ART.leafMid);
    const fy = 31 - h;
    const petal = [ART.clothCream, ART.goldLight, ART.clothRedHi][b % 3];
    c.set(bx, fy, ART.goldHi);
    c.set(bx - 1, fy, petal);
    c.set(bx + 1, fy, petal);
    c.set(bx, fy - 1, petal);
    c.set(bx, fy + 1, ART.goldShade);
  }
  return c;
}

// ── plates ───────────────────────────────────────────────────────────────────

const SKY_W = 2048;
const SKY_H = 512;
const SKY_HORIZON = 372;

function smoothSkyGradient(c: PixelArt, stops: [number, string][]): void {
  const last = stops[stops.length - 1][0];
  for (let y = 0; y < last; y++) {
    let i = 0;
    while (i < stops.length - 2 && y >= stops[i + 1][0]) i++;
    const [y0, c0] = stops[i];
    const [y1, c1] = stops[i + 1];
    const t = Math.max(0, Math.min(1, (y - y0) / Math.max(1, y1 - y0)));
    for (let x = 0; x < c.w; x++) c.set(x, y, t > bayer(x, y) ? c1 : c0);
  }
}

function paintCottageWall(c: PixelArt, x0: number, y0: number, x1: number, y1: number): void {
  const hz = (hex: string, amt = 0.22): string => mixHex(hex, ART.horizonPeach, amt);
  const plaster = hz(ART.plasterHi);
  const plasterSh = hz(ART.plasterShade);
  const timber = hz(ART.barkWarm, 0.18);
  const timberDk = hz(ART.barkDark, 0.18);
  const stone = hz(mixHex(ART.stoneLight, ART.stoneMid, 0.35));
  const w = x1 - x0 + 1;
  const h = y1 - y0 + 1;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const u = (x - x0) / w;
      const v = (y - y0) / h;
      let col = plaster;
      if (u > 0.62) col = mixHex(plaster, plasterSh, 0.55);
      else if (u > 0.4) col = mixHex(plaster, plasterSh, 0.25);
      if (v > 0.86) col = stone;
      c.set(x, y, col);
    }
  }
  const beam = (bx0: number, by0: number, bx1: number, by1: number, col = timber): void => {
    for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) c.set(x, y, col);
  };
  beam(x0, y0, x0 + 1, y1, timber);
  beam(x1 - 1, y0, x1, y1, timberDk);
  beam(x0, y0, x1, y0 + 1, timber);
  const midY = y0 + Math.round(h * 0.46);
  beam(x0, midY, x1, midY + 1, timber);
  beam(x0, y1 - 3, x1, y1 - 3, timberDk);
  const midX = x0 + Math.round(w * 0.52);
  beam(midX, y0, midX + 1, y1, timber);
  for (let k = 0; k < 10; k++) c.set(x0 + 3 + k, midY - 1 - Math.round(k * 0.9), timber);
  const dx0 = x0 + 6;
  const dx1 = x0 + 15;
  const dy0 = y1 - 14;
  for (let y = dy0; y <= y1 - 4; y++) {
    for (let x = dx0; x <= dx1; x++) c.set(x, y, x === dx0 || x === dx1 || y === dy0 ? timberDk : hz(ART.barkWarm, 0.1));
  }
  c.set(dx1 - 2, dy0 + 6, hz(ART.goldLight, 0.15));
  const wx0 = midX + 6;
  const wx1 = wx0 + 10;
  const wy0 = y0 + 6;
  const wy1 = wy0 + 10;
  for (let y = wy0; y <= wy1; y++) {
    for (let x = wx0; x <= wx1; x++) {
      const frame = x === wx0 || x === wx1 || y === wy0 || y === wy1;
      const mull = x === Math.round((wx0 + wx1) / 2) || y === Math.round((wy0 + wy1) / 2);
      c.set(x, y, frame || mull ? timberDk : y < wy0 + 4 ? hz(ART.goldHi, 0.12) : hz(ART.glowGold, 0.12));
    }
  }
}

function buildSkyV3(a: Assets): PixelArt {
  const c = new PixelArt(SKY_W, SKY_H);
  drawSky(c, a, SKY_HORIZON);
  smoothSkyGradient(c, [
    [0, '#1B1F3B'],
    [56, '#3A2E5C'],
    [104, '#5B4A86'],
    [140, '#7A5A96'],
    [170, '#9A78A8'],
    [196, '#C79AB0'],
    [212, '#F2B27A'],
    [234, '#F2A65A'],
  ]);
  glow(c, 360, 330, 420, 260, ART.glowGold, 0.3);
  glow(c, 360, 330, 170, 130, ART.sunGold, 0.34);
  const far = a.ridges.far;
  const mid = a.ridges.mid;
  const near = a.ridges.near;
  for (let x = -140; x < SKY_W + 120; x += 900) blit(c, far, x, SKY_HORIZON - far.h + 26, { haze: ART.cloudPeach, hazeAmt: 0.62 });
  for (let x = -60; x < SKY_W + 120; x += 940) blit(c, mid, x, SKY_HORIZON - mid.h + 44, { haze: ART.cloudPeach, hazeAmt: 0.46 });
  for (let x = -220; x < SKY_W + 120; x += 920) blit(c, near, x, SKY_HORIZON - near.h + 58, { haze: ART.cloudPeach, hazeAmt: 0.3 });
  const journey = isleCell(a, 0, 2);
  const workshop = isleCell(a, 0, 1);
  const farIsle = isleCell(a, 1, 2);
  blit(c, journey, 870, 152, { scale: 0.72, haze: ART.horizonPeach, hazeAmt: 0.18 });
  blit(c, workshop, 520, 214, { scale: 0.6, haze: ART.horizonPeach, hazeAmt: 0.26 });
  paintCottageWall(c, 520 + 108, 214 + 41, 520 + 165, 214 + 76);
  for (let y = 262; y <= 292; y++) {
    const bg = c.get(740, y);
    for (let x = 688; x <= 722; x++) if (bg) c.set(x, y, bg);
  }
  blit(c, farIsle, 1520, 206, { scale: 0.5, haze: ART.horizonPeach, hazeAmt: 0.3 });
  blit(c, farIsle, 1880, 150, { scale: 0.38, haze: ART.horizonPeach, hazeAmt: 0.38 });
  blit(c, farIsle, 30, 140, { scale: 0.34, haze: ART.horizonPeach, hazeAmt: 0.42 });
  blit(c, farIsle, 1260, 176, { scale: 0.36, haze: ART.horizonPeach, hazeAmt: 0.36 });
  for (let y = SKY_HORIZON - 90; y < SKY_H; y++) {
    const t = Math.min(1, (y - (SKY_HORIZON - 90)) / 150);
    for (let x = 0; x < SKY_W; x++) {
      const col = c.get(x, y);
      if (col) c.set(x, y, mixHex(col, ART.cloudCream, t * 0.8));
      else if (y >= SKY_HORIZON - 20) c.set(x, y, mixHex(ART.cloudPeach, ART.cloudCream, Math.min(1, t * 1.1)));
    }
  }
  return c;
}

const CLOUD_W = 2048;
const CLOUD_H = 420;

function drawCloudSeaV3(c: PixelArt, topBase: number): void {
  const w = c.w;
  const h = c.h;
  const rnd = mulberry32(2077);
  const top = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    top[x] = topBase + 18 * Math.sin(x * 0.0042 + 0.7) + 10 * Math.sin(x * 0.011 + 2.1) + 5 * Math.sin(x * 0.029 + 0.4);
  }
  const towers: [number, number, number][] = [
    [230, 170, 104],
    [520, 120, 58],
    [760, 90, 34],
    [1300, 110, 50],
    [1520, 150, 86],
    [1780, 180, 112],
    [1990, 110, 64],
    [40, 120, 76],
  ];
  for (const [tx, tr, th] of towers) {
    for (let x = Math.max(0, Math.floor(tx - tr)); x < Math.min(w, Math.ceil(tx + tr)); x++) {
      const dx = (x - tx) / tr;
      const bump = Math.sqrt(Math.max(0, 1 - dx * dx)) * th;
      top[x] = Math.min(top[x], topBase - bump + 12);
    }
  }
  for (let x = 0; x < w; x++) {
    const t0 = Math.round(top[x]);
    for (let y = Math.max(0, t0); y < h; y++) {
      const d = (y - t0) / Math.max(1, h - t0);
      const wob = 0.035 * Math.sin(x * 0.021 + y * 0.035) + 0.02 * Math.sin(x * 0.05 - y * 0.02);
      const dd = d + wob;
      let col: string;
      if (dd < 0.04) col = ART.cloudSun;
      else if (dd < 0.1) col = ART.cloudCream;
      else if (dd < 0.22) col = ART.cloudPeach;
      else if (dd < 0.38) col = ART.cloudPeachDeep;
      else if (dd < 0.6) col = ART.cloudVioletLight;
      else if (dd < 0.82) col = ART.cloudViolet;
      else col = ART.cloudVioletMid;
      c.set(x, y, col);
    }
  }
  const puffs: { x: number; y: number; rx: number; ry: number }[] = [];
  for (let x = -40; x < w + 40; x += 26 + Math.floor(rnd() * 22)) {
    const xi = Math.max(0, Math.min(w - 1, Math.round(x)));
    puffs.push({ x, y: top[xi] + 6 + rnd() * 10, rx: 26 + rnd() * 30, ry: 12 + rnd() * 12 });
  }
  for (let i = 0; i < 150; i++) {
    const x = rnd() * w;
    const xi = Math.round(x);
    const y = top[xi] + 20 + rnd() * (h - top[xi] - 30);
    const depth = (y - top[xi]) / (h - top[xi]);
    puffs.push({ x, y, rx: 22 + depth * 40 + rnd() * 22, ry: 8 + depth * 12 + rnd() * 6 });
  }
  puffs.sort((p, q) => p.y - q.y);
  for (const b of puffs) {
    for (let y = Math.floor(b.y - b.ry); y <= Math.ceil(b.y + b.ry); y++) {
      if (y < 0 || y >= h) continue;
      for (let x = Math.floor(b.x - b.rx); x <= Math.ceil(b.x + b.rx); x++) {
        if (x < 0 || x >= w) continue;
        const dx = (x - b.x) / b.rx;
        const dy = (y - b.y) / b.ry;
        if (dx * dx + dy * dy > 1) continue;
        const l = -dx * 0.45 - dy * 0.8;
        let col: string;
        if (l > 0.5) col = ART.cloudSun;
        else if (l > 0.2) col = ART.cloudCream;
        else if (l > -0.05) col = ART.cloudPeach;
        else if (l > -0.35) col = ART.cloudPeachDeep;
        else col = ART.cloudVioletLight;
        if (dy < 0.5 || l > -0.05) c.set(x, y, col);
      }
    }
  }
  for (let x = 0; x < w; x += 18 + Math.floor(rnd() * 16)) {
    const y = Math.round(top[x]) + 2;
    const rx = 10 + rnd() * 14;
    const ry = 4 + rnd() * 4;
    for (let yy = Math.floor(y - ry); yy <= y + ry; yy++) {
      for (let xx = Math.floor(x - rx); xx <= x + rx; xx++) {
        if (xx < 0 || xx >= w || yy < 0 || yy >= h) continue;
        const dx = (xx - x) / rx;
        const dy = (yy - y) / ry;
        if (dx * dx + dy * dy > 1) continue;
        const l = -dx * 0.4 - dy * 0.85;
        c.set(xx, yy, l > 0.3 ? ART.cloudSun : l > 0 ? ART.cloudCream : ART.cloudPeach);
      }
    }
  }
}

function featherTop(png: PNG, rows = 6): void {
  const { width: w, height: h, data } = png;
  for (let x = 0; x < w; x++) {
    let y0 = -1;
    for (let y = 0; y < h; y++) {
      if (data[(y * w + x) * 4 + 3] > 0) {
        y0 = y;
        break;
      }
    }
    if (y0 <= 0) continue;
    const o0 = (y0 * w + x) * 4;
    const r = data[o0];
    const g = data[o0 + 1];
    const b = data[o0 + 2];
    for (let k = 1; k <= rows; k++) {
      const y = y0 - k;
      if (y < 0) break;
      const o = (y * w + x) * 4;
      data[o] = r;
      data[o + 1] = g;
      data[o + 2] = b;
      data[o + 3] = Math.round(255 * Math.pow(1 - k / (rows + 1), 2.2) * 0.85);
    }
  }
}

function buildCloudsV3(): PixelArt {
  const c = new PixelArt(CLOUD_W, CLOUD_H);
  drawCloudSeaV3(c, 96);
  return c;
}

const FORE_W = 2048;
const FORE_H = 360;

function buildForeV3(): PixelArt {
  const c = new PixelArt(FORE_W, FORE_H);
  const rnd = mulberry32(4242);
  const blade = (x: number, h: number, lean: number, tone: number): void => {
    for (let i = 0; i < h; i++) {
      const t = i / h;
      const px = Math.round(x + lean * t * t * 16);
      const py = FORE_H - 1 - i;
      const col = t > 0.82 ? ART.leafSun : t > 0.55 ? ART.leafLight : t > 0.28 ? ART.leafMoss : tone > 0.5 ? ART.leafMid : ART.leafDeep;
      c.set(px, py, col);
      if (t < 0.5) c.set(px + 1, py, ART.leafDeep);
    }
  };
  const cluster = (x0: number, x1: number, dir: number): void => {
    const span = x1 - x0;
    for (let i = 0; i < 260; i++) {
      const u = rnd();
      const x = x0 + u * span;
      const corner = Math.pow(1 - u, 1.5);
      const h = Math.round(14 + corner * 150 + rnd() * 30);
      blade(x, h, dir * (0.4 + rnd() * 1.2), rnd());
    }
    for (let i = 0; i < 26; i++) {
      const u = rnd();
      const x = x0 + u * span * 0.8;
      const corner = Math.pow(1 - u, 1.4);
      const h = Math.round(40 + corner * 120 + rnd() * 20);
      const top = FORE_H - 1 - h;
      const petal = [ART.clothRedMid, ART.goldLight, ART.clothCream, ART.clothRedHi][i % 4];
      for (let k = -2; k <= 2; k++) {
        c.set(Math.round(x + k), top, petal);
        c.set(Math.round(x + k), top + 1, k === 0 ? ART.goldShade : petal);
      }
      c.set(Math.round(x), top - 1, ART.goldHi);
      for (let y = top + 2; y < FORE_H; y++) if (rnd() > 0.3) c.set(Math.round(x), y, ART.leafMid);
    }
  };
  cluster(0, 470, 1);
  cluster(FORE_W - 470, FORE_W, -1);
  // painted lamp post in the right foreground cluster
  const lamp = drawLampPost();
  const lx = FORE_W - 150;
  const ly = FORE_H - 6;
  blit(c, lamp.art, Math.round(lx - lamp.anchorX * 1.7), Math.round(ly - lamp.anchorY * 1.7), { scale: 1.7 });
  glow(c, lx + 8, ly - 52 * 1.7 + 12, 74, 74, ART.windowGlowMid, 0.42);
  // sparse grass tips along the bottom edge so it is not a hard line
  for (let i = 0; i < 120; i++) {
    const x = 470 + Math.floor(rnd() * (FORE_W - 940));
    const h = 3 + Math.floor(rnd() * 8);
    for (let k = 0; k < h; k++) c.set(x + Math.round(k * 0.3), FORE_H - 1 - k, k > h - 2 ? ART.leafMoss : ART.leafDeep);
  }
  return c;
}

// ── main ─────────────────────────────────────────────────────────────────────

function main(): void {
  const a = loadAssets();
  fs.mkdirSync(TEX, { recursive: true });

  const textures: Record<string, PixelArt> = {
    plaster: texPlaster(),
    timber: texTimber(),
    wood_planks: texWoodPlanks(),
    roof_teal: texRoof(ART.roofTealMid, ART.roofTealLight, ART.roofTealDeep, ART.roofTealShadow),
    roof_terracotta: texRoofTerracotta(),
    roof_thatch: texThatch(),
    limestone: texLimestone(),
    weathered_stone: texWeatheredStone(),
    mossy_stone: texMossyStone(),
    cliff_rock: texCliffRock(),
    bark: texBark(),
    fabric_red: texFabric(ART.clothRed, ART.clothRedDark, ART.clothRedHi),
    fabric_teal: texFabric(ART.clothTeal, ART.clothTealDark, ART.roofTealLight),
    fabric_cream: texFabric(ART.clothCream, ART.clothShade, ART.plasterHi),
    gold: texGold(),
    metal_iron: texMetalIron(),
    window_glow: texWindowGlow(),
    rune_glow: texRuneGlow(),
    rune_stone: texRuneStone(),
    water: texWater(),
    waterfall: texWaterfall(),
    parchment: texParchment(),
    foliage: texFoliage(),
    grass: texGrass(),
    dirt_path: texDirtPath(),
    cobblestone: texCobblestone(),
    courtyard: texCourtyard(),
    bank: texBank(),
    grass_tuft: texGrassTuft(),
    flower_tuft: texFlowerTuft(),
  };
  for (const [name, art] of Object.entries(textures)) art.save(path.join(TEX, `${name}.png`));

  buildSkyV3(a).save(path.join(OUT, 'sky.png'));
  const clouds = buildCloudsV3();
  const cloudsPng = clouds.toPNG();
  featherTop(cloudsPng, 6);
  fs.writeFileSync(path.join(OUT, 'clouds.png'), PNG.sync.write(cloudsPng));
  buildForeV3().save(path.join(OUT, 'fore.png'));

  console.log('wrote', Object.keys(textures).length, 'v3 textures + sky/clouds/fore plates to', OUT);
}

main();
