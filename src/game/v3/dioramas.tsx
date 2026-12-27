'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { sharedUniforms } from '@/game/scene/shared';
import { v2Runtime } from '@/game/v2/state';
import { KINGDOM, KINGDOM_PAVILIONS, type PavilionDef } from '@/game/world/kingdom/layout';
import { makeGradientMap } from './V3Set';
import { glowTexture } from './runeVfx';

/* ───────────────────────── kit ───────────────────────── */

function nonIndexed(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  return geo.index ? geo.toNonIndexed() : geo.clone();
}

const mat4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

class Batch {
  private geos: THREE.BufferGeometry[] = [];

  add(geo: THREE.BufferGeometry, color: string, matrix: THREE.Matrix4) {
    const g = nonIndexed(geo);
    g.applyMatrix4(matrix);
    const c = new THREE.Color(color);
    const n = g.attributes.position.count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      arr[i * 3] = c.r;
      arr[i * 3 + 1] = c.g;
      arr[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    this.geos.push(g);
  }

  geometry(): THREE.BufferGeometry {
    const merged = mergeGeometries(this.geos, false) as THREE.BufferGeometry;
    for (const g of this.geos) g.dispose();
    return merged;
  }
}

const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const cyl = (rt: number, rb: number, h: number, seg = 8) => new THREE.CylinderGeometry(rt, rb, h, seg);
const cone = (r: number, h: number, seg = 8) => new THREE.ConeGeometry(r, h, seg);
const sph = (r: number, seg = 8) => new THREE.SphereGeometry(r, seg, Math.max(4, seg - 3));
const tor = (r: number, tube: number, rs = 6, ts = 18) => new THREE.TorusGeometry(r, tube, rs, ts);
const oct = (r: number) => new THREE.OctahedronGeometry(r, 0);

const C = {
  stone: '#D6C3A0',
  stoneHi: '#EADBB8',
  trim: '#A8957C',
  trimDark: '#7E6E5E',
  slate: '#46506A',
  slateDark: '#2F3550',
  navy: '#2A2F5E',
  teal: '#3A878A',
  tealHi: '#5FB4B8',
  tealDark: '#1F5F6A',
  mint: '#7FD5B8',
  sky: '#8FC7E8',
  gold: '#F2C14E',
  goldHi: '#FFE9B0',
  brass: '#D9A441',
  wood: '#8A5A3C',
  woodDark: '#5E3A28',
  glow: '#FFD27A',
  ember: '#FF8A3C',
  emberHi: '#FFE08A',
  star: '#FFF3C4',
  red: '#C2453F',
  pink: '#E8968E',
  iron: '#3F4052',
  cream: '#F3E6C9',
  moss: '#6E8A4E',
};

const ATLAS = 'pavilion-atlas';
const FORGE = 'pavilion-forge';
const ORRERY = 'pavilion-orrery';

/** Pulse envelope of the signature interaction for a pavilion (0 → 1 → decays over ~2.4 s). */
function pulseEnv(id: string, t: number): number {
  if (v2Runtime.project !== id) return 0;
  const age = t - v2Runtime.projectPulseAt;
  if (age < 0 || age > 2.8) return 0;
  return Math.exp(-age * 1.6);
}

/* ───────────────────────── Atlas Engine ───────────────────────── */

function buildAtlasBody(): THREE.BufferGeometry {
  const b = new Batch();
  // plinth
  b.add(cyl(0.7, 0.74, 0.06, 8), C.slateDark, mat4(0, 0.03, 0));
  b.add(cyl(0.62, 0.62, 0.02, 8), C.stone, mat4(0, 0.07, 0));
  b.add(tor(0.66, 0.018, 6, 28), C.gold, mat4(0, 0.06, 0, Math.PI / 2, 0, 0));
  // map tower (back-left)
  const tx = -0.2;
  const tz = -0.24;
  b.add(cyl(0.27, 0.3, 0.08, 10), C.trim, mat4(tx, 0.12, tz));
  b.add(cyl(0.225, 0.235, 0.3, 10), C.cream, mat4(tx, 0.31, tz));
  b.add(cyl(0.245, 0.245, 0.04, 10), C.trim, mat4(tx, 0.48, tz));
  b.add(cyl(0.215, 0.225, 0.26, 10), C.stone, mat4(tx, 0.63, tz));
  b.add(cyl(0.235, 0.235, 0.04, 10), C.trim, mat4(tx, 0.78, tz));
  b.add(cyl(0.2, 0.21, 0.16, 10), C.cream, mat4(tx, 0.88, tz));
  b.add(cyl(0.235, 0.235, 0.04, 10), C.stone, mat4(tx, 0.97, tz));
  // balcony ring + brackets
  b.add(tor(0.255, 0.016, 6, 20), C.gold, mat4(tx, 0.8, tz, Math.PI / 2, 0, 0));
  // door + arch on the front face
  b.add(box(0.09, 0.15, 0.03), C.woodDark, mat4(tx + 0.02, 0.18, tz + 0.225));
  b.add(cyl(0.05, 0.05, 0.024, 8), C.trim, mat4(tx + 0.02, 0.26, tz + 0.225, Math.PI / 2, 0, 0));
  // lit windows around the shaft
  for (const [a, yy] of [[0.35, 0.4], [2.1, 0.56], [4.3, 0.7], [5.6, 0.88]] as [number, number][]) {
    const wx = tx + Math.sin(a) * 0.215;
    const wz = tz + Math.cos(a) * 0.215;
    b.add(box(0.055, 0.09, 0.03), C.glow, mat4(wx, yy, wz, 0, a, 0));
  }
  // conical teal roof with gold ribs + finial + pennant
  b.add(cone(0.31, 0.34, 10), C.teal, mat4(tx, 1.17, tz));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    b.add(box(0.022, 0.3, 0.022), C.tealDark, mat4(tx + Math.sin(a) * 0.19, 1.15, tz + Math.cos(a) * 0.19, Math.cos(a) * 0.55, a, -Math.sin(a) * 0.55));
  }
  b.add(cyl(0.022, 0.022, 0.14, 6), C.gold, mat4(tx, 1.38, tz));
  b.add(sph(0.04), C.goldHi, mat4(tx, 1.46, tz));
  b.add(box(0.11, 0.07, 0.012), C.red, mat4(tx + 0.065, 1.42, tz));
  // scroll shelf (back-right)
  const sx = 0.4;
  const sz = -0.26;
  b.add(box(0.26, 0.42, 0.16), C.wood, mat4(sx, 0.26, sz));
  for (const yy of [0.16, 0.26, 0.36]) b.add(box(0.24, 0.03, 0.14), C.woodDark, mat4(sx, yy, sz));
  const books: [number, number, string][] = [
    [-0.06, 0.21, C.teal],
    [0.0, 0.21, C.red],
    [0.06, 0.21, C.gold],
    [-0.05, 0.31, C.cream],
    [0.03, 0.31, C.tealHi],
    [-0.04, 0.41, C.goldHi],
    [0.05, 0.41, C.pink],
  ];
  for (const [dx, yy, col] of books) b.add(box(0.045, 0.085, 0.1), col, mat4(sx + dx, yy + 0.02, sz + 0.02));
  // armillary stand on the shelf
  b.add(cyl(0.05, 0.07, 0.04, 8), C.brass, mat4(sx, 0.49, sz));
  b.add(cyl(0.016, 0.022, 0.18, 6), C.brass, mat4(sx, 0.58, sz));
  // chart table (front)
  const tz2 = 0.24;
  b.add(box(0.86, 0.05, 0.56), C.wood, mat4(0, 0.42, tz2));
  b.add(box(0.9, 0.03, 0.6), C.woodDark, mat4(0, 0.39, tz2));
  for (const lx of [-0.36, 0.36]) for (const lz of [-0.2, 0.2]) b.add(cyl(0.028, 0.036, 0.36, 6), C.woodDark, mat4(lx, 0.2, tz2 + lz));
  // parchment map on the table with coastline, route dots and a compass
  b.add(box(0.74, 0.02, 0.46), C.cream, mat4(0, 0.455, tz2));
  b.add(box(0.06, 0.022, 0.3), C.mint, mat4(-0.2, 0.457, tz2));
  b.add(box(0.2, 0.022, 0.06), C.mint, mat4(-0.12, 0.457, tz2 + 0.1));
  b.add(box(0.24, 0.022, 0.04), C.tealHi, mat4(0.1, 0.457, tz2 - 0.1));
  b.add(box(0.16, 0.022, 0.05), C.tealHi, mat4(0.2, 0.457, tz2 + 0.06));
  for (const [dx, dz] of [[-0.24, 0.16], [-0.06, 0.04], [0.08, -0.04], [0.26, 0.14]] as [number, number][]) b.add(sph(0.022, 6), C.red, mat4(dx, 0.47, tz2 + dz));
  b.add(cyl(0.07, 0.07, 0.02, 10), C.brass, mat4(0.3, 0.47, tz2 - 0.15));
  b.add(box(0.012, 0.012, 0.1), C.red, mat4(0.3, 0.482, tz2 - 0.15, 0, 0.6, 0));
  // scrolls, ink pot + quill, a brass spyglass
  for (const [dx, dz, ry] of [[-0.34, 0.44, 0.2], [-0.3, 0.49, 0.05], [-0.27, 0.52, 0.35]] as [number, number, number][]) b.add(cyl(0.026, 0.026, 0.2, 6), C.cream, mat4(dx, 0.5, dz, 0, ry, Math.PI / 2));
  b.add(cyl(0.032, 0.04, 0.06, 8), C.slateDark, mat4(0.36, 0.5, tz2 + 0.18));
  b.add(box(0.014, 0.16, 0.014), C.cream, mat4(0.37, 0.6, tz2 + 0.18, 0, 0, -0.25));
  b.add(cyl(0.03, 0.038, 0.24, 8), C.brass, mat4(0.3, 0.52, tz2 + 0.02, 0.1, 0, Math.PI / 2 - 0.2));
  // a small mossy rock at the rim
  b.add(sph(0.07, 6), C.moss, mat4(-0.5, 0.1, 0.32, 0, 0, 0, 1.2, 0.8, 1));
  b.add(sph(0.05, 6), C.trim, mat4(-0.56, 0.09, 0.24, 0, 0, 0, 1, 0.7, 1));
  return b.geometry();
}

function buildAtlasHolo(): THREE.BufferGeometry {
  const b = new Batch();
  // floating contour rings + small isles above the chart table
  b.add(tor(0.24, 0.007, 4, 20), '#8FF0E8', mat4(0, 0, 0, Math.PI / 2, 0, 0));
  b.add(tor(0.16, 0.006, 4, 18), '#B8FFF6', mat4(0, 0.03, 0, Math.PI / 2, 0, 0));
  b.add(tor(0.09, 0.005, 4, 16), '#8FF0E8', mat4(0, 0.06, 0, Math.PI / 2, 0, 0));
  for (const [a, r, col] of [[0.4, 0.2, '#FFE9B0'], [2.5, 0.14, '#8FF0E8'], [4.4, 0.22, '#7FD5B8']] as [number, number, string][]) {
    b.add(oct(0.04), col, mat4(Math.sin(a) * r, 0.07 + (a % 1) * 0.05, Math.cos(a) * r, 0, a, 0));
    b.add(box(0.012, 0.09, 0.012), '#8FF0E8', mat4(Math.sin(a) * r, 0.0, Math.cos(a) * r));
  }
  b.add(box(0.012, 0.12, 0.012), '#FFE9B0', mat4(0, 0.05, 0));
  b.add(oct(0.03), '#FFF3C4', mat4(0, 0.13, 0));
  return b.geometry();
}

function AtlasArt() {
  const armillary = useRef<THREE.Group>(null);
  const holo = useRef<THREE.Group>(null);
  const holoMat = useMemo(() => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.6, depthWrite: false, fog: false, toneMapped: false }), []);
  const body = useMemo(() => buildAtlasBody(), []);
  const holoGeo = useMemo(() => buildAtlasHolo(), []);
  const metal = useMemo(() => buildAtlasArmillary(), []);
  useFrame(() => {
    const t = sharedUniforms.uTime.value;
    const env = pulseEnv(ATLAS, t);
    if (armillary.current) {
      armillary.current.rotation.y = t * 0.55 + env * 4.2;
      armillary.current.rotation.x = 0.32 + Math.sin(t * 0.45) * 0.07;
    }
    if (holo.current) {
      holo.current.position.set(0, 0.64 + Math.sin(t * 1.35) * 0.022 + env * 0.1, 0.24);
      holo.current.rotation.y = t * 0.4 + env * 2.4;
      const s = 1 + env * 0.5 + Math.sin(t * 0.9) * 0.02;
      holo.current.scale.set(s, 1 + env * 0.35, s);
    }
    holoMat.opacity = 0.5 + env * 0.42 + 0.06 * Math.sin(t * 2.1);
  });
  return (
    <group>
      <mesh geometry={body} material={bodyMat()} castShadow />
      <group ref={armillary} position={[0.4, 0.93, -0.26]}>
        <mesh geometry={metal} material={bodyMat()} />
      </group>
      <group ref={holo} position={[0, 0.64, 0.24]}>
        <mesh geometry={holoGeo} material={holoMat} renderOrder={4} />
      </group>
    </group>
  );
}

function buildAtlasArmillary(): THREE.BufferGeometry {
  const b = new Batch();
  b.add(sph(0.06, 8), C.teal, mat4(0, 0, 0));
  b.add(tor(0.115, 0.011, 5, 20), C.gold, mat4(0, 0, 0, 0.35, 0, 0.2));
  b.add(tor(0.135, 0.009, 5, 20), C.brass, mat4(0, 0, 0, 0, 0.5, 1.15));
  b.add(tor(0.095, 0.008, 5, 18), C.goldHi, mat4(0, 0, 0, 1.1, 0, 0.6));
  b.add(oct(0.022), C.star, mat4(0.115, 0.02, 0));
  b.add(cyl(0.012, 0.012, 0.09, 5), C.brass, mat4(0, -0.17, 0));
  return b.geometry();
}

/* ───────────────────────── Lantern Forge ───────────────────────── */

function buildForgeBody(): THREE.BufferGeometry {
  const b = new Batch();
  // dark stone base
  b.add(cyl(0.7, 0.74, 0.06, 8), C.slateDark, mat4(0, 0.03, 0));
  b.add(cyl(0.62, 0.62, 0.02, 8), C.slate, mat4(0, 0.07, 0));
  b.add(tor(0.66, 0.018, 6, 28), C.gold, mat4(0, 0.06, 0, Math.PI / 2, 0, 0));
  // forge hearth (back-centre)
  const fx = -0.08;
  const fz = -0.24;
  b.add(box(0.94, 0.1, 0.56), C.trimDark, mat4(fx, 0.1, fz));
  b.add(box(0.88, 0.46, 0.5), C.trim, mat4(fx, 0.38, fz));
  for (const kx of [-0.3, -0.1, 0.1, 0.3]) b.add(box(0.05, 0.46, 0.04), C.trimDark, mat4(fx + kx, 0.38, fz + 0.26));
  b.add(box(0.98, 0.07, 0.58), C.stone, mat4(fx, 0.64, fz));
  // hearth mouth frame
  b.add(box(0.44, 0.05, 0.06), C.trimDark, mat4(fx, 0.5, fz + 0.26));
  for (const s of [-1, 1]) b.add(box(0.05, 0.32, 0.06), C.trimDark, mat4(fx + s * 0.22, 0.34, fz + 0.26));
  // stepped stone hood + chimney
  b.add(box(0.76, 0.14, 0.46), C.stone, mat4(fx, 0.74, fz));
  b.add(box(0.56, 0.14, 0.36), C.trim, mat4(fx, 0.88, fz));
  b.add(cyl(0.115, 0.135, 0.5, 8), C.stone, mat4(fx, 1.18, fz));
  b.add(cyl(0.15, 0.15, 0.05, 8), C.trimDark, mat4(fx, 1.15, fz));
  b.add(box(0.32, 0.06, 0.32), C.trim, mat4(fx, 1.46, fz));
  b.add(box(0.24, 0.05, 0.24), C.stone, mat4(fx, 1.51, fz));
  // stump + anvil in front of the hearth
  const ax = -0.08;
  const az = 0.34;
  b.add(cyl(0.095, 0.11, 0.26, 8), C.wood, mat4(ax, 0.13, az));
  b.add(cyl(0.12, 0.12, 0.03, 8), C.woodDark, mat4(ax, 0.27, az));
  b.add(box(0.14, 0.05, 0.14), C.iron, mat4(ax, 0.31, az));
  b.add(box(0.08, 0.08, 0.09), C.iron, mat4(ax, 0.37, az));
  b.add(box(0.28, 0.065, 0.12), C.iron, mat4(ax, 0.44, az));
  b.add(box(0.3, 0.02, 0.13), C.slate, mat4(ax, 0.475, az));
  b.add(cone(0.05, 0.14, 6), C.iron, mat4(ax + 0.2, 0.44, az, 0, 0, -Math.PI / 2));
  // quench bucket beside the anvil
  b.add(cyl(0.07, 0.06, 0.11, 8), C.wood, mat4(ax + 0.24, 0.11, az + 0.08));
  b.add(cyl(0.06, 0.06, 0.012, 8), C.tealHi, mat4(ax + 0.24, 0.168, az + 0.08));
  b.add(tor(0.07, 0.008, 4, 14), C.iron, mat4(ax + 0.24, 0.17, az + 0.08, Math.PI / 2, 0, 0));
  // bellows (left)
  b.add(box(0.12, 0.1, 0.2), C.red, mat4(-0.48, 0.26, 0.14, 0, 0.2, 0.12));
  b.add(box(0.04, 0.17, 0.24), C.wood, mat4(-0.52, 0.36, 0.12, 0, 0.2, 0.95));
  b.add(box(0.04, 0.17, 0.24), C.wood, mat4(-0.44, 0.3, 0.14, 0, 0.2, -0.75));
  b.add(cyl(0.022, 0.028, 0.16, 6), C.iron, mat4(-0.36, 0.3, 0.04, 0.2, 0, -1.05));
  // hanging ladle / tongs rack on the right
  b.add(box(0.03, 0.5, 0.03), C.woodDark, mat4(0.42, 0.4, 0.02));
  b.add(box(0.2, 0.03, 0.03), C.woodDark, mat4(0.42, 0.66, 0.02));
  b.add(box(0.02, 0.18, 0.02), C.iron, mat4(0.34, 0.56, 0.02));
  b.add(box(0.02, 0.2, 0.02), C.iron, mat4(0.5, 0.55, 0.02));
  // lantern post (right of the hearth) with the warm lantern the forge makes
  b.add(cyl(0.05, 0.06, 0.05, 8), C.trimDark, mat4(0.44, 0.1, 0.3));
  b.add(cyl(0.024, 0.03, 0.72, 6), C.wood, mat4(0.44, 0.46, 0.3));
  b.add(box(0.26, 0.035, 0.035), C.wood, mat4(0.34, 0.82, 0.3));
  b.add(cyl(0.008, 0.008, 0.05, 4), C.iron, mat4(0.24, 0.79, 0.3));
  b.add(cone(0.075, 0.05, 6), C.gold, mat4(0.24, 0.71, 0.3));
  b.add(cyl(0.045, 0.055, 0.02, 6), C.gold, mat4(0.24, 0.62, 0.3));
  // stacked firewood (back-left)
  for (const [dx, dy, rz] of [[0, 0, 0], [0.08, 0, 0], [0.04, 0.075, 0]] as [number, number, number][]) b.add(cyl(0.04, 0.04, 0.3, 6), C.wood, mat4(-0.44 + dx, 0.1 + dy, -0.32, 0, 0.25, Math.PI / 2 + rz));
  // small rocks + a bucket of coal at the foot
  b.add(sph(0.06, 6), C.trim, mat4(0.28, 0.1, 0.44, 0, 0, 0, 1.2, 0.8, 1));
  b.add(sph(0.045, 6), C.slateDark, mat4(0.36, 0.09, 0.38));
  return b.geometry();
}

function buildForgeEmber(): THREE.BufferGeometry {
  const b = new Batch();
  b.add(box(0.3, 0.16, 0.05), C.ember, mat4(0, 0, 0));
  b.add(box(0.2, 0.08, 0.05), C.emberHi, mat4(0, -0.02, 0.022));
  for (const kx of [-0.11, -0.04, 0.03, 0.1]) b.add(box(0.018, 0.18, 0.03), C.iron, mat4(kx, 0, 0.03));
  return b.geometry();
}

function buildHammer(): THREE.BufferGeometry {
  const b = new Batch();
  b.add(box(0.028, 0.36, 0.028), C.wood, mat4(0, -0.16, 0));
  b.add(box(0.15, 0.07, 0.075), C.iron, mat4(0, 0.03, 0));
  b.add(box(0.06, 0.075, 0.08), C.slate, mat4(0.065, 0.03, 0));
  return b.geometry();
}

const SPARKS = 22;

function ForgeArt() {
  const body = useMemo(() => buildForgeBody(), []);
  const emberGeo = useMemo(() => buildForgeEmber(), []);
  const hammerGeo = useMemo(() => buildHammer(), []);
  const sparks = useRef<THREE.InstancedMesh>(null);
  const hammer = useRef<THREE.Group>(null);
  const glow = useRef<THREE.Mesh>(null);
  const lantern = useRef<THREE.Mesh>(null);
  const sparkMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#FFE08A', toneMapped: false, fog: false }), []);
  const sparkGeo = useMemo(() => new THREE.OctahedronGeometry(0.016, 0), []);
  const tmp = useMemo(() => new THREE.Object3D(), []);
  const glowMat = useMemo(() => new THREE.MeshBasicMaterial({ map: glowTexture(), color: '#FFB050', transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }), []);
  const lanternMat = useMemo(() => new THREE.MeshBasicMaterial({ map: glowTexture(), color: '#FFD27A', transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }), []);
  // per-spark random constants (deterministic)
  const seeds = useMemo(
    () => Array.from({ length: SPARKS }, (_, i) => ({ a: (i * 2.399) % 6.283, r: 0.04 + ((i * 37) % 100) / 100 * 0.16, up: 0.35 + ((i * 53) % 100) / 100 * 0.5, t0: ((i * 71) % 100) / 100, chim: i % 5 === 0 })),
    [],
  );
  useFrame(() => {
    const t = sharedUniforms.uTime.value;
    const env = pulseEnv(FORGE, t);
    const age = v2Runtime.project === FORGE ? t - v2Runtime.projectPulseAt : 99;
    // hammer: wind up, slam, settle
    if (hammer.current) {
      let rot = -0.55 + Math.sin(t * 0.8) * 0.04;
      if (age >= 0 && age < 1.1) {
        if (age < 0.16) rot = -0.55 - 0.75 * (age / 0.16);
        else if (age < 0.28) rot = -1.3 + 1.75 * ((age - 0.16) / 0.12);
        else rot = 0.45 * Math.exp(-(age - 0.28) * 7) - 0.55 * (1 - Math.exp(-(age - 0.28) * 3));
      }
      hammer.current.rotation.x = rot;
    }
    if (glow.current) {
      const m = glow.current.material as THREE.MeshBasicMaterial;
      m.opacity = 0.34 + 0.08 * Math.sin(t * 7.3) + 0.06 * Math.sin(t * 11.1) + env * 0.45;
      const s = 1 + env * 0.5 + 0.05 * Math.sin(t * 8.1);
      glow.current.scale.set(s, s, 1);
    }
    if (lantern.current) {
      const m = lantern.current.material as THREE.MeshBasicMaterial;
      m.opacity = 0.5 + 0.08 * Math.sin(t * 3.1) + env * 0.4;
      const s = 1 + env * 0.5;
      lantern.current.scale.set(s, s, 1);
    }
    const im = sparks.current;
    if (im) {
      for (let i = 0; i < SPARKS; i++) {
        const s = seeds[i];
        let x = 0;
        let y = 0;
        let z = 0;
        let sc = 0;
        if (age >= 0 && age < 1.5) {
          // anvil burst: parabolic flight from the anvil head
          const tau = age;
          const speed = 1.1 + s.up * 1.5;
          x = -0.08 + Math.sin(s.a) * s.r * 2.2 + Math.sin(s.a) * tau * 0.5;
          z = 0.34 + Math.cos(s.a) * s.r * 2.0;
          y = 0.5 + speed * tau - 2.6 * tau * tau;
          sc = Math.max(0, 1.5 - tau * 1.1);
        } else if (s.chim) {
          // chimney embers, idle and always rising
          const cyc = (t * 0.5 + s.t0) % 1;
          x = -0.08 + Math.sin(s.a + cyc * 3) * 0.05 * (1 + cyc);
          z = -0.24 + Math.cos(s.a + cyc * 2) * 0.04;
          y = 1.56 + cyc * 0.55;
          sc = (1 - cyc) * 0.9;
        }
        tmp.position.set(x, y, z);
        tmp.rotation.set(t * 3 + i, t * 2 + i, 0);
        tmp.scale.setScalar(Math.max(0.0001, sc));
        tmp.updateMatrix();
        im.setMatrixAt(i, tmp.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
    }
  });
  return (
    <group>
      <mesh geometry={body} material={bodyMat()} castShadow />
      <mesh geometry={emberGeo} material={bodyMat()} position={[-0.08, 0.34, -0.24 + 0.24]} scale={[1, 1 + 0.04 * Math.sin(sharedUniforms.uTime.value * 6), 1]} />
      <mesh ref={glow} position={[-0.08, 0.36, -0.24 + 0.3]} material={glowMat} renderOrder={5}>
        <planeGeometry args={[0.9, 0.9]} />
      </mesh>
      <mesh ref={lantern} position={[0.24, 0.56, 0.3]} material={lanternMat} renderOrder={5}>
        <planeGeometry args={[0.5, 0.5]} />
      </mesh>
      <mesh position={[0.24, 0.56, 0.3]} material={bodyMat()}>
        <boxGeometry args={[0.075, 0.13, 0.075]} />
      </mesh>
      <group ref={hammer} position={[-0.08, 0.66, 0.34]}>
        <mesh geometry={hammerGeo} material={bodyMat()} />
      </group>
      <instancedMesh ref={sparks} args={[sparkGeo, sparkMat, SPARKS]} frustumCulled={false} />
    </group>
  );
}

/* ───────────────────────── Star Orrery ───────────────────────── */

function buildOrreryBody(): THREE.BufferGeometry {
  const b = new Batch();
  // navy plinth with a brass dial ring and 12 ticks
  b.add(cyl(0.7, 0.74, 0.06, 8), C.slateDark, mat4(0, 0.03, 0));
  b.add(cyl(0.62, 0.62, 0.02, 8), C.navy, mat4(0, 0.07, 0));
  b.add(tor(0.66, 0.018, 6, 28), C.gold, mat4(0, 0.06, 0, Math.PI / 2, 0, 0));
  b.add(tor(0.5, 0.01, 4, 28), C.brass, mat4(0, 0.085, 0, Math.PI / 2, 0, 0));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    b.add(box(0.03, 0.012, 0.09), i % 3 === 0 ? C.goldHi : C.brass, mat4(Math.sin(a) * 0.56, 0.085, Math.cos(a) * 0.56, 0, a, 0));
  }
  // turned brass column
  b.add(cyl(0.17, 0.22, 0.05, 10), C.brass, mat4(0, 0.105, 0));
  b.add(cyl(0.1, 0.13, 0.08, 10), C.gold, mat4(0, 0.16, 0));
  b.add(cyl(0.045, 0.06, 0.44, 8), C.brass, mat4(0, 0.42, 0));
  b.add(cyl(0.075, 0.075, 0.035, 10), C.gold, mat4(0, 0.34, 0));
  b.add(cyl(0.08, 0.05, 0.08, 10), C.gold, mat4(0, 0.66, 0));
  // sun glow stand
  b.add(sph(0.115, 12), C.goldHi, mat4(0, 0.86, 0));
  b.add(sph(0.07, 8), '#FFF8DC', mat4(0, 0.86, 0));
  // starry arch behind the orrery (half disc with dots)
  const R = 0.58;
  b.add(new THREE.CircleGeometry(R, 16, 0, Math.PI), C.navy, mat4(0, 0.86, -0.6));
  b.add(tor(R, 0.014, 4, 18), C.brass, mat4(0, 0.86, -0.6));
  const stars: [number, number, number, string][] = [];
  for (let i = 0; i < 26; i++) {
    const a = 0.12 + ((i * 0.618) % 1) * (Math.PI - 0.24);
    const r = 0.16 + ((i * 0.371) % 1) * (R - 0.22);
    stars.push([Math.cos(a) * r, 0.86 + Math.sin(a) * r, -0.585, i % 5 === 0 ? C.star : i % 3 === 0 ? C.sky : C.goldHi]);
  }
  for (const [sx, sy, sz, col] of stars) b.add(oct(0.016), col, mat4(sx, sy, sz));
  // lectern + open book (front-left)
  b.add(box(0.05, 0.2, 0.05), C.woodDark, mat4(-0.4, 0.18, 0.34));
  b.add(box(0.2, 0.03, 0.16), C.wood, mat4(-0.4, 0.29, 0.34, 0.35, 0, 0));
  b.add(box(0.09, 0.02, 0.14), C.cream, mat4(-0.445, 0.31, 0.345, 0.35, 0, 0.12));
  b.add(box(0.09, 0.02, 0.14), C.cream, mat4(-0.355, 0.31, 0.345, 0.35, 0, -0.12));
  // small brass telescope (front-right)
  b.add(cyl(0.02, 0.03, 0.22, 6), C.brass, mat4(0.4, 0.2, 0.32, 0, 0, 0.3));
  b.add(cyl(0.034, 0.05, 0.3, 8), C.brass, mat4(0.43, 0.4, 0.3, 0.2, 0, -0.9));
  b.add(cyl(0.03, 0.036, 0.05, 8), C.gold, mat4(0.56, 0.5, 0.27, 0.2, 0, -0.9));
  for (const [dx, dz] of [[-0.05, 0.03], [0.06, 0.05], [0.02, -0.06]] as [number, number][]) b.add(box(0.02, 0.14, 0.02), C.woodDark, mat4(0.4 + dx, 0.13, 0.32 + dz, dz * 1.4, 0, -dx * 1.4));
  // tiny constellation markers on the base
  for (const [dx, dz] of [[-0.3, 0.2], [0.28, 0.16]] as [number, number][]) b.add(oct(0.02), C.star, mat4(dx, 0.1, dz));
  return b.geometry();
}

interface OrbitSpec {
  r: number;
  tilt: [number, number, number];
  speed: number;
  planet: number;
  color: string;
  col: string;
}

const ORBITS: OrbitSpec[] = [
  { r: 0.26, tilt: [0.12, 0, 0.08], speed: 0.95, planet: 0.036, color: C.sky, col: C.brass },
  { r: 0.4, tilt: [0.34, 0.4, -0.14], speed: -0.62, planet: 0.046, color: C.pink, col: C.gold },
  { r: 0.54, tilt: [-0.2, 0.1, 0.3], speed: 0.44, planet: 0.04, color: C.tealHi, col: C.brass },
  { r: 0.68, tilt: [0.26, -0.5, 0.08], speed: -0.3, planet: 0.052, color: C.cream, col: C.gold },
];

function buildOrbitRing(spec: OrbitSpec): THREE.BufferGeometry {
  const b = new Batch();
  const g = tor(spec.r, 0.01, 5, 26);
  g.rotateX(Math.PI / 2);
  b.add(g, spec.col, mat4(0, 0, 0));
  return b.geometry();
}

function buildOrbitPlanet(spec: OrbitSpec): THREE.BufferGeometry {
  const b = new Batch();
  b.add(sph(spec.planet, 8), spec.color, mat4(spec.r, 0, 0));
  b.add(sph(spec.planet * 0.45, 6), C.cream, mat4(spec.r + spec.planet * 0.7, spec.planet * 0.4, 0));
  return b.geometry();
}

function OrreryArt() {
  const body = useMemo(() => buildOrreryBody(), []);
  const rings = useRef<(THREE.Group | null)[]>([]);
  const spins = useRef<(THREE.Group | null)[]>([]);
  const flare = useRef<THREE.Mesh>(null);
  const ringGeos = useMemo(() => ORBITS.map(buildOrbitRing), []);
  const planetGeos = useMemo(() => ORBITS.map(buildOrbitPlanet), []);
  const glowMat = useMemo(() => new THREE.MeshBasicMaterial({ map: glowTexture(), color: '#FFE9A8', transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }), []);
  useFrame(() => {
    const t = sharedUniforms.uTime.value;
    const env = pulseEnv(ORRERY, t);
    const age = v2Runtime.project === ORRERY ? t - v2Runtime.projectPulseAt : 99;
    ORBITS.forEach((spec, i) => {
      const g = rings.current[i];
      const s = spins.current[i];
      if (g) {
        // pulse: the rings flatten into one plane, then drift back
        const k = env;
        g.rotation.set(spec.tilt[0] * (1 - k * 0.92), spec.tilt[1] * (1 - k), spec.tilt[2] * (1 - k * 0.92));
      }
      if (s) {
        let ang = t * spec.speed + i * 1.7;
        if (age >= 0 && age < 1.6) {
          // ease the planets into a line pointing at the sun, then release
          const target = i * 0.5;
          const w = Math.min(1, age / 0.45);
          const back = Math.max(0, (age - 1.1) / 0.5);
          ang = ang + (target - ang) * w * (1 - back);
        }
        s.rotation.y = ang;
      }
    });
    if (flare.current) {
      const m = flare.current.material as THREE.MeshBasicMaterial;
      m.opacity = 0.3 + 0.06 * Math.sin(t * 2.3) + env * 0.5;
      const s = 1 + env * 0.9 + 0.04 * Math.sin(t * 1.9);
      flare.current.scale.set(s, s, 1);
    }
  });
  return (
    <group>
      <mesh geometry={body} material={bodyMat()} castShadow />
      <group position={[0, 0.86, 0]}>
        {ORBITS.map((spec, i) => (
          <group
            key={i}
            ref={(g) => {
              rings.current[i] = g;
            }}
            rotation={spec.tilt}
          >
            <group
              ref={(g) => {
                spins.current[i] = g;
              }}
            >
              <mesh geometry={ringGeos[i]} material={bodyMat()} />
              <mesh geometry={planetGeos[i]} material={bodyMat()} />
            </group>
          </group>
        ))}
        <mesh ref={flare} material={glowMat} renderOrder={5}>
          <planeGeometry args={[1.1, 1.1]} />
        </mesh>
      </group>
    </group>
  );
}

/* ───────────────────────── shared material + wrapper ───────────────────────── */

let toonMat: THREE.MeshToonMaterial | null = null;
function bodyMat(): THREE.MeshToonMaterial {
  if (!toonMat) toonMat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: makeGradientMap(), fog: true });
  return toonMat;
}

function Art({ kind }: { kind: PavilionDef['diorama'] }) {
  return kind === 'tower' ? <AtlasArt /> : kind === 'arch' ? <ForgeArt /> : <OrreryArt />;
}

function easeOutCubic(x: number): number {
  const t = 1 - Math.max(0, Math.min(1, x));
  return 1 - t * t * t;
}

function easeOutBack(x: number): number {
  const t = Math.max(0, Math.min(1, x)) - 1;
  return 1 + 2.70158 * t * t * t + 1.70158 * t * t;
}

export function dioramaSpot(p: PavilionDef): { x: number; y: number; z: number } {
  return { x: p.x - 0.75 * Math.sin(p.rotY), y: KINGDOM.y + 0.92, z: p.z - 0.75 * Math.cos(p.rotY) };
}

/** Three pop-up project dioramas that unfold as the traveler approaches a pavilion. */
export function Dioramas() {
  const groups = useRef<(THREE.Group | null)[]>([]);
  const glows = useRef<THREE.Mesh>(null);
  const unfold = useRef([0, 0, 0]);
  const built = useMemo(() => {
    const glow = glowTexture();
    const pos: number[] = [];
    const uv: number[] = [];
    const at: number[] = [];
    const idx: number[] = [];
    const size: number[] = [];
    const which: number[] = [];
    KINGDOM_PAVILIONS.forEach((p, i) => {
      const s = dioramaSpot(p);
      const o = i * 4;
      for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        pos.push(0, 0, 0);
        uv.push(u, v);
        at.push(s.x, s.y + 0.82, s.z);
        size.push(1.8, 1.8);
        which.push(i);
      }
      idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    });
    const glowGeo = new THREE.BufferGeometry();
    glowGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    glowGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    glowGeo.setAttribute('aAt', new THREE.Float32BufferAttribute(at, 3));
    glowGeo.setAttribute('aSize', new THREE.Float32BufferAttribute(size, 2));
    glowGeo.setAttribute('aWhich', new THREE.Float32BufferAttribute(which, 1));
    glowGeo.setIndex(idx);
    glowGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(KINGDOM.x, KINGDOM.y + 2, KINGDOM.z), 20);
    const glowMat = new THREE.ShaderMaterial({
      uniforms: { uTime: sharedUniforms.uTime, uMap: { value: glow }, uUnfold: { value: new THREE.Vector3() } },
      vertexShader: /* glsl */ `
        attribute vec3 aAt;
        attribute vec2 aSize;
        attribute float aWhich;
        uniform vec3 uUnfold;
        uniform float uTime;
        varying vec2 vUv;
        varying float vAlpha;
        void main() {
          vUv = uv;
          float u = aWhich < 0.5 ? uUnfold.x : (aWhich < 1.5 ? uUnfold.y : uUnfold.z);
          vec3 toCam = normalize(cameraPosition - aAt);
          vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), toCam));
          vec3 wp = aAt + right * (position.x - 0.5) * aSize.x + vec3(0.0, 1.0, 0.0) * (position.y - 0.5) * aSize.y;
          vAlpha = u * (0.18 + 0.05 * sin(uTime * 2.1 + aWhich * 2.0));
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        varying vec2 vUv;
        varying float vAlpha;
        void main() {
          vec4 t = texture2D(uMap, vUv);
          gl_FragColor = vec4(t.rgb * vec3(1.0, 0.82, 0.55), t.a * vAlpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      toneMapped: false,
    });
    return { glowGeo, glowMat };
  }, []);
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const rt = v2Runtime;
    const t = sharedUniforms.uTime.value;
    const hero = rt.heroShot === 'kingdom';
    KINGDOM_PAVILIONS.forEach((p, i) => {
      const g = groups.current[i];
      if (!g) return;
      const d = Math.hypot(rt.x - p.x, rt.z - p.z);
      const focused = rt.project === p.id || (rt.focus !== null && Math.hypot(rt.focus.x - p.x, rt.focus.z - p.z) < 2.5);
      const want = hero || focused || d < 6.4 ? 1 : 0;
      const u = unfold.current[i] + (want - unfold.current[i]) * Math.min(1, dt * 3.4);
      unfold.current[i] = u;
      const s = dioramaSpot(p);
      const e = easeOutBack(u);
      const c = easeOutCubic(u);
      g.scale.setScalar(0.12 + 0.88 * e);
      // slow idle turn so each miniature shows all of its faces
      const spin = focused ? 0 : (1 - c) * -1.7;
      g.rotation.y = p.rotY + spin;
      g.position.set(s.x, s.y - (1 - c) * 0.28 + (u > 0.97 ? Math.sin(t * 1.3 + i * 2.1) * 0.012 : 0), s.z);
      g.visible = u > 0.01;
    });
    const gm = glows.current;
    if (gm) {
      const m = gm.material as THREE.ShaderMaterial;
      (m.uniforms.uUnfold.value as THREE.Vector3).set(unfold.current[0], unfold.current[1], unfold.current[2]);
      gm.visible = unfold.current[0] + unfold.current[1] + unfold.current[2] > 0.02;
    }
  });
  return (
    <group name="v3-dioramas">
      {KINGDOM_PAVILIONS.map((p, i) => {
        const s = dioramaSpot(p);
        return (
          <group
            key={p.id}
            position={[s.x, s.y, s.z]}
            rotation={[0, p.rotY, 0]}
            scale={0.12}
            ref={(g) => {
              groups.current[i] = g;
            }}
          >
            <Art kind={p.diorama} />
          </group>
        );
      })}
      <mesh ref={glows} geometry={built.glowGeo} material={built.glowMat} renderOrder={5} frustumCulled={false} />
    </group>
  );
}
