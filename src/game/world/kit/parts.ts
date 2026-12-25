import type { MaterialId } from '../materials';
import type { KitBuilder } from './builder';

export function rotXZ(lx: number, lz: number, ry: number): [number, number] {
  const c = Math.cos(ry);
  const s = Math.sin(ry);
  return [lx * c + lz * s, -lx * s + lz * c];
}

export interface WindowOpts {
  shutters?: MaterialId;
  flowerBox?: boolean;
  glow?: boolean;
  arch?: boolean;
  frameMat?: MaterialId;
  sill?: boolean;
}

/** Window on a wall whose outer surface is at local z=0, facing +Z, rotated by ry around (x,z). */
export function addWindow(
  b: KitBuilder,
  x: number,
  y: number,
  z: number,
  ry: number,
  w: number,
  h: number,
  opts: WindowOpts = {},
): void {
  const frameMat = opts.frameMat ?? 'timber';
  const at = (lx: number, ly: number, lz: number): [number, number, number] => {
    const [wx, wz] = rotXZ(lx, lz, ry);
    return [x + wx, y + ly, z + wz];
  };
  // outer frame
  const [fx, fy, fz] = at(0, 0, 0.05);
  b.box(frameMat, w + 0.26, h + 0.26, 0.12, fx, fy, fz, { ry });
  // recessed dark reveal
  const [rx, ry2, rz] = at(0, 0, 0.07);
  b.box('shadowStone' as MaterialId, w + 0.04, h + 0.04, 0.1, rx, ry2, rz, { ry, color: '#6a6a6a' });
  // glowing pane
  const [px, py, pz] = at(0, 0, 0.1);
  if (opts.glow !== false) {
    b.box('window_glow', w, h, 0.06, px, py, pz, { ry, tile: 1 });
  } else {
    b.box('deepTeal' as MaterialId, w, h, 0.06, px, py, pz, { ry, color: '#8a8a8a' });
  }
  // mullions
  const [mx, my, mz] = at(0, 0, 0.14);
  b.box(frameMat, 0.07, h, 0.05, mx, my, mz, { ry });
  const [mx2, my2, mz2] = at(0, 0, 0.14);
  b.box(frameMat, w, 0.07, 0.05, mx2, my2, mz2, { ry });
  // sill
  if (opts.sill !== false) {
    const [sx, sy, sz] = at(0, -h / 2 - 0.12, 0.14);
    b.box(frameMat, w + 0.44, 0.1, 0.26, sx, sy, sz, { ry });
  }
  // shutters
  if (opts.shutters) {
    for (const side of [-1, 1]) {
      const [shx, shy, shz] = at(side * (w / 2 + 0.24), 0, 0.1);
      b.box(opts.shutters, 0.34, h + 0.06, 0.07, shx, shy, shz, { ry });
      const [b1x, b1y, b1z] = at(side * (w / 2 + 0.24), h * 0.28, 0.15);
      b.box('timber', 0.3, 0.06, 0.04, b1x, b1y, b1z, { ry });
      const [b2x, b2y, b2z] = at(side * (w / 2 + 0.24), -h * 0.28, 0.15);
      b.box('timber', 0.3, 0.06, 0.04, b2x, b2y, b2z, { ry });
    }
  }
  // flower box
  if (opts.flowerBox) {
    const [bx, by, bz] = at(0, -h / 2 - 0.32, 0.24);
    b.box('wood_planks', w + 0.3, 0.24, 0.28, bx, by, bz, { ry });
    const colors = ['#FF8A3D', '#FFC857', '#F6E7C8', '#B5533C'];
    for (let i = 0; i < 5; i++) {
      const lx = -w / 2 + 0.12 + (i / 4) * (w - 0.24);
      const [lxw, lzw] = rotXZ(lx, 0.24, ry);
      b.sphere('foliage', 0.16, x + lxw, y - h / 2 - 0.16 + (i % 2) * 0.04, z + lzw, { ws: 6, hs: 4, tile: 1 });
      const [fxw, fzw] = rotXZ(lx + 0.04, 0.3, ry);
      b.sphere('gold', 0.07, x + fxw, y - h / 2 - 0.06 + (i % 2) * 0.05, z + fzw, { ws: 5, hs: 4, color: colors[i % colors.length] });
    }
  }
}

export interface DoorOpts {
  double?: boolean;
  mat?: MaterialId;
  frameMat?: MaterialId;
  arch?: boolean;
  steps?: number;
  canopy?: boolean;
  lintelRune?: boolean;
}

/** Door on a wall at local z=0 facing +Z, rotated by ry around (x,z). Bottom of door at y. */
export function addDoor(b: KitBuilder, x: number, y: number, z: number, ry: number, w: number, h: number, opts: DoorOpts = {}): void {
  const mat = opts.mat ?? 'wood_planks';
  const frameMat = opts.frameMat ?? 'timber';
  const at = (lx: number, ly: number, lz: number): [number, number, number] => {
    const [wx, wz] = rotXZ(lx, lz, ry);
    return [x + wx, y + ly, z + wz];
  };
  const cy = y + h / 2;
  // frame posts + lintel
  for (const side of [-1, 1]) {
    const [fx, fy, fz] = at(side * (w / 2 + 0.12), cy, 0.06);
    b.box(frameMat, 0.24, h + 0.24, 0.2, fx, fy, fz, { ry });
  }
  const [lx, ly, lz] = at(0, y + h + 0.14, 0.06);
  b.box(frameMat, w + 0.56, 0.26, 0.24, lx, ly, lz, { ry });
  if (opts.lintelRune) {
    const [rx, ryy, rz] = at(0, y + h + 0.14, 0.2);
    b.box('rune_stone', w + 0.3, 0.2, 0.06, rx, ryy, rz, { ry });
  }
  // door leaf(s)
  if (opts.double) {
    for (const side of [-1, 1]) {
      const [dx, dy, dz] = at(side * (w / 4 + 0.02), cy, 0.08);
      b.box(mat, w / 2 - 0.06, h, 0.1, dx, dy, dz, { ry });
      for (const hy of [-h * 0.3, h * 0.3]) {
        const [hx, hyy, hz] = at(side * (w / 4 + 0.02), cy + hy, 0.14);
        b.box('metal_iron', w / 2 - 0.1, 0.1, 0.05, hx, hyy, hz, { ry });
      }
      const [kx, ky, kz] = at(side * 0.16, cy, 0.16);
      b.sphere('gold', 0.07, kx, ky, kz, { ws: 6, hs: 4 });
    }
  } else {
    const [dx, dy, dz] = at(0, cy, 0.08);
    b.box(mat, w, h, 0.1, dx, dy, dz, { ry });
    for (const hy of [-h * 0.3, h * 0.3]) {
      const [hx, hyy, hz] = at(0, cy + hy, 0.14);
      b.box('metal_iron', w - 0.1, 0.1, 0.05, hx, hyy, hz, { ry });
    }
    const [kx, ky, kz] = at(w * 0.32, cy, 0.16);
    b.sphere('gold', 0.07, kx, ky, kz, { ws: 6, hs: 4 });
  }
  // steps
  const steps = opts.steps ?? 2;
  for (let i = 0; i < steps; i++) {
    const [sx, sy, sz] = at(0, y - 0.12 - i * 0.18, 0.35 + i * 0.32);
    b.box('weathered_stone', w + 0.7 + i * 0.3, 0.2, 0.42, sx, sy, sz, { ry });
  }
  // canopy
  if (opts.canopy) {
    const [cx, cyy, cz] = at(0, y + h + 0.5, 0.5);
    b.box('roof_terracotta', w + 0.9, 0.14, 1.1, cx, cyy, cz, { ry, rx: 0.18 });
    for (const side of [-1, 1]) {
      const [bx, by, bz] = at(side * (w / 2 + 0.3), y + h + 0.2, 0.42);
      b.box('timber', 0.12, 0.5, 0.12, bx, by, bz, { ry });
    }
  }
}

/** Hanging lantern on an iron bracket. Returns the local light position offset. */
export function addLantern(
  b: KitBuilder,
  x: number,
  y: number,
  z: number,
  ry: number,
  opts: { bracket?: boolean; arm?: number; scale?: number } = {},
): [number, number, number] {
  const s = opts.scale ?? 1;
  const arm = opts.arm ?? 0.55;
  const at = (lx: number, ly: number, lz: number): [number, number, number] => {
    const [wx, wz] = rotXZ(lx, lz, ry);
    return [x + wx, y + ly, z + wz];
  };
  if (opts.bracket !== false) {
    const [ax, ay, az] = at(0, 0.28 * s, arm * 0.5);
    b.box('metal_iron', 0.08, 0.08, arm, ax, ay, az, { ry });
    const [dx, dy, dz] = at(0, 0.1 * s, arm * 0.5);
    b.box('metal_iron', 0.06, 0.06, arm * 0.7, dx, dy, dz, { ry, rx: 0.7 });
    const [px, py, pz] = at(0, 0, 0.02);
    b.box('metal_iron', 0.16, 0.4, 0.06, px, py, pz, { ry });
  }
  const lx = arm;
  const [hx, hy, hz] = at(lx, 0.28 * s, 0);
  b.box('metal_iron', 0.05, 0.2 * s, 0.05, hx, hy, hz, { ry });
  const [cx, cy, cz] = at(lx, 0.12 * s, 0);
  b.cone('metal_iron', 0.2 * s, 0.16 * s, cx, cy, cz, { seg: 6, ry });
  const [gx, gy, gz] = at(lx, -0.1 * s, 0);
  b.box('window_glow', 0.24 * s, 0.3 * s, 0.24 * s, gx, gy, gz, { ry, tile: 1 });
  for (const [ox, oz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    const [px, py, pz] = at(lx + ox * 0.13 * s, -0.1 * s, oz * 0.13 * s);
    b.box('metal_iron', 0.045, 0.34 * s, 0.045, px, py, pz, { ry });
  }
  const [bx, by, bz] = at(lx, -0.28 * s, 0);
  b.box('metal_iron', 0.28 * s, 0.06, 0.28 * s, bx, by, bz, { ry });
  const [wx, wy, wz] = at(lx, -0.1 * s, 0);
  return [wx, wy, wz];
}

export function addChimney(b: KitBuilder, x: number, y: number, z: number, h: number, w = 0.8, mat: MaterialId = 'weathered_stone'): [number, number, number] {
  b.box(mat, w, h, w, x, y + h / 2, z);
  b.box('shadowStone' as MaterialId, w + 0.18, 0.16, w + 0.18, x, y + h + 0.04, z);
  b.box(mat, w * 0.55, 0.22, w * 0.55, x, y + h + 0.2, z);
  return [x, y + h + 0.35, z];
}

export function addBarrel(b: KitBuilder, x: number, y: number, z: number, s = 1): void {
  b.cyl('wood_planks', 0.34 * s, 0.3 * s, 0.86 * s, x, y + 0.43 * s, z, { seg: 10 });
  b.cyl('metal_iron', 0.355 * s, 0.355 * s, 0.08 * s, x, y + 0.24 * s, z, { seg: 10 });
  b.cyl('metal_iron', 0.37 * s, 0.37 * s, 0.08 * s, x, y + 0.64 * s, z, { seg: 10 });
  b.cyl('wood_planks', 0.3 * s, 0.3 * s, 0.04 * s, x, y + 0.87 * s, z, { seg: 10, color: '#c8c8c8' });
}

export function addCrate(b: KitBuilder, x: number, y: number, z: number, s = 1, ry = 0): void {
  b.box('wood_planks', 0.72 * s, 0.72 * s, 0.72 * s, x, y + 0.36 * s, z, { ry });
  for (const side of [-1, 1]) {
    const [dx, dz] = rotXZ(side * 0.36 * s, 0, ry);
    b.box('timber', 0.08 * s, 0.76 * s, 0.08 * s, x + dx, y + 0.36 * s, z + dz, { ry });
  }
  const [fx, fz] = rotXZ(0, 0.37 * s, ry);
  b.box('timber', 0.74 * s, 0.08 * s, 0.05 * s, x + fx, y + 0.36 * s, z + fz, { ry });
}

export function addSack(b: KitBuilder, x: number, y: number, z: number, s = 1): void {
  b.sphere('fabric_cream', 0.32 * s, x, y + 0.28 * s, z, { ws: 8, hs: 6 });
  b.cyl('fabric_cream', 0.1 * s, 0.16 * s, 0.2 * s, x, y + 0.6 * s, z, { seg: 6 });
  b.cyl('sepia' as MaterialId, 0.12 * s, 0.12 * s, 0.05 * s, x, y + 0.64 * s, z, { seg: 6 });
}

export function addHayBale(b: KitBuilder, x: number, y: number, z: number, ry = 0, s = 1): void {
  b.box('roof_thatch', 1.1 * s, 0.62 * s, 0.72 * s, x, y + 0.31 * s, z, { ry });
  b.box('timber', 0.06, 0.66 * s, 0.76 * s, x, y + 0.31 * s, z, { ry });
}

export function addWoodpile(b: KitBuilder, x: number, y: number, z: number, ry = 0, rows = 3): void {
  for (let r = 0; r < rows; r++) {
    const n = rows - r + 1;
    for (let i = 0; i < n; i++) {
      const lx = (i - (n - 1) / 2) * 0.24;
      const [wx, wz] = rotXZ(lx, 0, ry);
      b.cyl('bark', 0.11, 0.11, 0.9, x + wx, y + 0.12 + r * 0.2, z + wz, { rx: Math.PI / 2, ry, seg: 7 });
    }
  }
}

export function addBench(b: KitBuilder, x: number, y: number, z: number, ry = 0, w = 1.7): void {
  b.box('wood_planks', w, 0.1, 0.46, x, y + 0.46, z, { ry });
  for (const side of [-1, 1]) {
    const [lx, lz] = rotXZ(side * (w / 2 - 0.16), 0, ry);
    b.box('timber', 0.12, 0.46, 0.42, x + lx, y + 0.23, z + lz, { ry });
    const [bx, bz] = rotXZ(side * (w / 2 - 0.16), -0.2, ry);
    b.box('timber', 0.1, 0.62, 0.1, x + bx, y + 0.78, z + bz, { ry });
  }
  const [bx, bz] = rotXZ(0, -0.2, ry);
  b.box('wood_planks', w, 0.34, 0.08, x + bx, y + 0.86, z + bz, { ry });
}

export function addSignBoard(b: KitBuilder, x: number, y: number, z: number, ry: number, w = 1.2, h = 0.7, mat: MaterialId = 'parchment'): void {
  const at = (lx: number, ly: number, lz: number): [number, number, number] => {
    const [wx, wz] = rotXZ(lx, lz, ry);
    return [x + wx, y + ly, z + wz];
  };
  const [fx, fy, fz] = at(0, 0, 0);
  b.box('timber', w + 0.14, h + 0.14, 0.08, fx, fy, fz, { ry });
  const [px, py, pz] = at(0, 0, 0.05);
  b.box(mat, w, h, 0.04, px, py, pz, { ry, tile: 1 });
  // painted glyph marks
  const [gx, gy, gz] = at(-w * 0.22, 0.08, 0.08);
  b.box('ink' as MaterialId, w * 0.28, 0.08, 0.02, gx, gy, gz, { ry, tile: 1 });
  const [g2x, g2y, g2z] = at(-w * 0.12, -0.1, 0.08);
  b.box('ink' as MaterialId, w * 0.5, 0.07, 0.02, g2x, g2y, g2z, { ry, tile: 1 });
  const [g3x, g3y, g3z] = at(w * 0.26, 0.1, 0.08);
  b.box('waxRed' as MaterialId, 0.16, 0.16, 0.03, g3x, g3y, g3z, { ry, tile: 1 });
}

/** Timber framing on a wall face at local z=0 facing +Z, rotated by ry around (x,z). */
export function addTimberFrame(
  b: KitBuilder,
  x: number,
  y: number,
  z: number,
  ry: number,
  w: number,
  h: number,
  opts: { posts?: number; braces?: boolean; midBeam?: boolean; mat?: MaterialId } = {},
): void {
  const mat = opts.mat ?? 'timber';
  const at = (lx: number, ly: number, lz: number): [number, number, number] => {
    const [wx, wz] = rotXZ(lx, lz, ry);
    return [x + wx, y + ly, z + wz];
  };
  // corner posts
  for (const side of [-1, 1]) {
    const [px, py, pz] = at(side * (w / 2 - 0.1), 0, 0.06);
    b.box(mat, 0.22, h, 0.16, px, py, pz, { ry });
  }
  // top & bottom beams
  for (const sy of [-1, 1]) {
    const [bx, by, bz] = at(0, sy * (h / 2 - 0.11), 0.06);
    b.box(mat, w, 0.22, 0.16, bx, by, bz, { ry });
  }
  if (opts.midBeam) {
    const [mx, my, mz] = at(0, 0, 0.06);
    b.box(mat, w, 0.16, 0.14, mx, my, mz, { ry });
  }
  const posts = opts.posts ?? 0;
  for (let i = 1; i <= posts; i++) {
    const lx = -w / 2 + (i / (posts + 1)) * w;
    const [px, py, pz] = at(lx, 0, 0.06);
    b.box(mat, 0.16, h, 0.14, px, py, pz, { ry });
  }
  if (opts.braces) {
    for (const side of [-1, 1]) {
      const [bx, by, bz] = at(side * (w / 2 - 0.55), h / 2 - 0.55, 0.06);
      b.box(mat, 0.14, 1.1, 0.12, bx, by, bz, { ry, rz: side * 0.78 });
    }
  }
}
