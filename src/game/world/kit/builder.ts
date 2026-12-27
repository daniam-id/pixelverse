import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { MaterialId, MaterialProvider } from '../materials';
import { applyBoxUV, applyCylinderUV, applyPlaneUV } from '../materials';

export interface Part {
  geo: THREE.BufferGeometry;
  matId: MaterialId;
}

export interface TransformOpts {
  rx?: number;
  ry?: number;
  rz?: number;
  color?: string;
  tile?: number;
  keepUV?: boolean;
}

function hexToRgb01(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255];
}

function addColor(geo: THREE.BufferGeometry, color: [number, number, number]): void {
  const count = geo.getAttribute('position').count;
  const arr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    arr[i * 3] = color[0];
    arr[i * 3 + 1] = color[1];
    arr[i * 3 + 2] = color[2];
  }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
}

export class KitBuilder {
  readonly parts: Part[] = [];

  constructor(
    readonly materials: MaterialProvider,
    readonly tile: (id: MaterialId) => number = () => 1,
  ) {}

  private push(geo: THREE.BufferGeometry, matId: MaterialId, x: number, y: number, z: number, opts: TransformOpts = {}): this {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    if (opts.rx) g.rotateX(opts.rx);
    if (opts.ry) g.rotateY(opts.ry);
    if (opts.rz) g.rotateZ(opts.rz);
    g.translate(x, y, z);
    addColor(g, opts.color ? hexToRgb01(opts.color) : [1, 1, 1]);
    this.parts.push({ geo: g, matId });
    return this;
  }

  box(matId: MaterialId, w: number, h: number, d: number, x: number, y: number, z: number, opts: TransformOpts = {}): this {
    const geo = new THREE.BoxGeometry(w, h, d);
    if (!opts.keepUV) applyBoxUV(geo, w, h, d, opts.tile ?? this.tile(matId));
    return this.push(geo, matId, x, y, z, opts);
  }

  cyl(
    matId: MaterialId,
    rTop: number,
    rBottom: number,
    h: number,
    x: number,
    y: number,
    z: number,
    opts: TransformOpts & { seg?: number; open?: boolean } = {},
  ): this {
    const seg = opts.seg ?? 10;
    const geo = new THREE.CylinderGeometry(rTop, rBottom, h, seg, 1, opts.open ?? false);
    if (!opts.keepUV) applyCylinderUV(geo, Math.max(rTop, rBottom), h, opts.tile ?? this.tile(matId));
    return this.push(geo, matId, x, y, z, opts);
  }

  cone(matId: MaterialId, r: number, h: number, x: number, y: number, z: number, opts: TransformOpts & { seg?: number } = {}): this {
    const seg = opts.seg ?? 8;
    const geo = new THREE.ConeGeometry(r, h, seg);
    if (!opts.keepUV) applyCylinderUV(geo, r, h, opts.tile ?? this.tile(matId));
    return this.push(geo, matId, x, y, z, opts);
  }

  sphere(matId: MaterialId, r: number, x: number, y: number, z: number, opts: TransformOpts & { ws?: number; hs?: number } = {}): this {
    const geo = new THREE.SphereGeometry(r, opts.ws ?? 10, opts.hs ?? 8);
    if (!opts.keepUV) applyCylinderUV(geo, r, r * 2, opts.tile ?? this.tile(matId));
    return this.push(geo, matId, x, y, z, opts);
  }

  plane(matId: MaterialId, w: number, h: number, x: number, y: number, z: number, opts: TransformOpts = {}): this {
    const geo = new THREE.PlaneGeometry(w, h);
    if (!opts.keepUV) applyPlaneUV(geo, w, h, opts.tile ?? this.tile(matId));
    return this.push(geo, matId, x, y, z, opts);
  }

  /** Add a pre-built geometry whose UVs are already in tile units. Rotation is around its local origin. */
  custom(matId: MaterialId, geo: THREE.BufferGeometry, x: number, y: number, z: number, opts: TransformOpts = {}): this {
    return this.push(geo.clone(), matId, x, y, z, opts);
  }

  build(name: string): THREE.Group {
    const group = new THREE.Group();
    group.name = name;
    const byMat = new Map<MaterialId, THREE.BufferGeometry[]>();
    for (const p of this.parts) {
      const list = byMat.get(p.matId) ?? [];
      list.push(p.geo);
      byMat.set(p.matId, list);
    }
    for (const [matId, geos] of byMat) {
      const merged = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
      if (!merged) continue;
      if (geos.length > 1) for (const g of geos) g.dispose();
      merged.computeBoundingBox();
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, this.materials(matId));
      mesh.name = `${name}:${matId}`;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
    return group;
  }
}

/** Triangular prism: base width w (x), height h (y), depth d (z), ridge along z, base at y=0. */
export function prismGeometry(w: number, h: number, d: number, tile: number): THREE.BufferGeometry {
  const hw = w / 2;
  const hd = d / 2;
  const slope = Math.hypot(hw, h);
  const pos: number[] = [];
  const uv: number[] = [];
  const pushQuad = (a: number[], b: number[], c: number[], e: number[], ua: number[], ub: number[], uc: number[], ue: number[]) => {
    pos.push(...a, ...b, ...c, ...a, ...c, ...e);
    uv.push(...ua, ...ub, ...uc, ...ua, ...uc, ...ue);
  };
  pos.push(-hw, 0, hd, hw, 0, hd, 0, h, hd);
  uv.push(0, 0, w / tile, 0, w / 2 / tile, h / tile);
  pos.push(hw, 0, -hd, -hw, 0, -hd, 0, h, -hd);
  uv.push(0, 0, w / tile, 0, w / 2 / tile, h / tile);
  pushQuad([-hw, 0, hd], [-hw, 0, -hd], [0, h, -hd], [0, h, hd], [0, 0], [d / tile, 0], [d / tile, slope / tile], [0, slope / tile]);
  pushQuad([hw, 0, -hd], [hw, 0, hd], [0, h, hd], [0, h, -hd], [0, 0], [d / tile, 0], [d / tile, slope / tile], [0, slope / tile]);
  pushQuad([-hw, 0, -hd], [hw, 0, -hd], [hw, 0, hd], [-hw, 0, hd], [0, 0], [w / tile, 0], [w / tile, d / tile], [0, d / tile]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return geo;
}

/** Extruded arch ring (semicircle) in the XY plane, thickness along Z. */
export function archRingGeometry(innerR: number, outerR: number, depth: number, segments: number, tile: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const hd = depth / 2;
  const quad = (a: number[], b: number[], c: number[], d: number[], uvs: number[]) => {
    pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    uv.push(...uvs);
  };
  for (let i = 0; i < segments; i++) {
    const a0 = (i / segments) * Math.PI;
    const a1 = ((i + 1) / segments) * Math.PI;
    const c0 = Math.cos(a0);
    const s0 = Math.sin(a0);
    const c1 = Math.cos(a1);
    const s1 = Math.sin(a1);
    const i0 = [innerR * c0, innerR * s0];
    const i1 = [innerR * c1, innerR * s1];
    const o0 = [outerR * c0, outerR * s0];
    const o1 = [outerR * c1, outerR * s1];
    const u0 = (a0 * innerR) / tile;
    const u1 = (a1 * innerR) / tile;
    const v0 = (outerR - innerR) / tile;
    quad([i0[0], i0[1], hd], [o0[0], o0[1], hd], [o1[0], o1[1], hd], [i1[0], i1[1], hd], [u0, 0, u0, v0, u1, v0, u1, 0]);
    quad([o0[0], o0[1], -hd], [i0[0], i0[1], -hd], [i1[0], i1[1], -hd], [o1[0], o1[1], -hd], [u0, 0, u0, v0, u1, v0, u1, 0]);
    quad([o0[0], o0[1], hd], [o0[0], o0[1], -hd], [o1[0], o1[1], -hd], [o1[0], o1[1], hd], [u0, 0, u0, depth / tile, u1, depth / tile, u1, 0]);
    quad([i0[0], i0[1], -hd], [i0[0], i0[1], hd], [i1[0], i1[1], hd], [i1[0], i1[1], -hd], [u0, 0, u0, depth / tile, u1, depth / tile, u1, 0]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return geo;
}

/** Gabled roof with two slabs, ridge cap, eave trim and bargeboards. Ridge runs along local Z. */
export function addGableRoof(
  b: KitBuilder,
  matId: MaterialId,
  w: number,
  d: number,
  rh: number,
  overhang: number,
  x: number,
  y: number,
  z: number,
  opts: { ry?: number; thickness?: number; ridgeMat?: MaterialId; trimMat?: MaterialId; color?: string } = {},
): void {
  const hw = w / 2 + overhang;
  const hd = d / 2 + overhang;
  const angle = Math.atan2(rh, w / 2);
  const slopeLen = Math.hypot(w / 2, rh) + overhang * 0.92;
  const thick = opts.thickness ?? 0.16;
  const ry = opts.ry ?? 0;
  const cos = Math.cos(ry);
  const sin = Math.sin(ry);
  const place = (lx: number, lz: number): [number, number] => [x + lx * cos + lz * sin, z - lx * sin + lz * cos];
  for (const side of [-1, 1]) {
    const cx = side * (hw / 2 - 0.02);
    const cy = y + rh - (hw / 2) * Math.tan(angle) + thick * 0.5;
    const [px, pz] = place(cx, 0);
    b.box(matId, slopeLen, thick, hd * 2, px, cy, pz, { rz: -side * angle, ry, color: opts.color });
  }
  const ridgeMat = opts.ridgeMat ?? matId;
  b.box(ridgeMat, 0.26, 0.2, hd * 2 + 0.08, x, y + rh + 0.06, z, { ry, color: opts.color });
  const trimMat = opts.trimMat ?? 'timber';
  for (const side of [-1, 1]) {
    const [px, pz] = place(side * (hw - 0.06), 0);
    b.box(trimMat, 0.12, 0.14, hd * 2 + 0.04, px, y + rh - hw * Math.tan(angle) - 0.02, pz, { ry });
  }
  for (const zs of [-1, 1]) {
    for (const side of [-1, 1]) {
      const [px, pz] = place(side * (hw / 2 - 0.02), zs * hd);
      b.box(trimMat, slopeLen, 0.12, 0.1, px, y + rh - (hw / 2) * Math.tan(angle) + 0.02, pz, { rz: -side * angle, ry });
    }
  }
}
