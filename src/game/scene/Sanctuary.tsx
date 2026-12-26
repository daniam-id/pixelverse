'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ART } from '@/game/theme/artPalette';
import type { MaterialLibrary } from '@/game/world/materials';
import { sharedUniforms } from './shared';
import { useGameStore } from '@/game/state/store';
import {
  RAMP_HALF_WIDTH,
  SANCTUARY,
  SANCTUARY_ALTAR,
  SANCTUARY_ARCH,
  SANCTUARY_CONSTELLATION,
  SANCTUARY_HUT,
  SANCTUARY_RAMP,
  SANCTUARY_RUNES,
  SANCTUARY_SPRING,
  SANCTUARY_WATERFALL,
  type RuneDef,
} from '@/game/world/sanctuary/layout';
import { terrainHeight } from '@/game/world/terrain';

const basic = (color: string, opts: THREE.MeshBasicMaterialParameters = {}) => new THREE.MeshBasicMaterial({ color, ...opts });

const mat4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

const tmpMat = new THREE.Matrix4();
const tmpQuat = new THREE.Quaternion();
const tmpEuler = new THREE.Euler();
const tmpPos = new THREE.Vector3();
const tmpScale = new THREE.Vector3();

function setInstance(mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s = 1) {
  tmpPos.set(x, y, z);
  tmpEuler.set(rx, ry, rz);
  tmpQuat.setFromEuler(tmpEuler);
  tmpScale.set(s, s, s);
  tmpMat.compose(tmpPos, tmpQuat, tmpScale);
  mesh.setMatrixAt(i, tmpMat);
}

function nonIndexed(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  return geo.index ? geo.toNonIndexed() : geo.clone();
}

/** Merges many flat-coloured primitives into one vertex-coloured geometry (one draw call). */
class ColorBatch {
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

  geometry(): THREE.BufferGeometry | null {
    if (this.geos.length === 0) return null;
    return mergeGeometries(this.geos, false);
  }
}

function drawGlyph(ctx: CanvasRenderingContext2D, index: number, ox: number) {
  const px = (x: number, y: number, w = 1, h = 1, col = '#7FE3E0') => {
    ctx.fillStyle = col;
    ctx.fillRect(ox + x, y, w, h);
  };
  const hi = '#D9F2F0';
  if (index === 0) {
    px(7, 3, 2, 10, hi);
    px(3, 7, 10, 2, hi);
    px(5, 5, 2, 2);
    px(9, 5, 2, 2);
    px(5, 9, 2, 2);
    px(9, 9, 2, 2);
    px(7, 7, 2, 2, hi);
  } else if (index === 1) {
    for (let k = 0; k < 3; k++) {
      const x = 3 + k * 4;
      px(x, 4, 2, 2);
      px(x + 1, 6, 2, 2);
      px(x + 2, 8, 2, 2);
      px(x + 1, 10, 2, 2);
      px(x, 12, 2, 2);
    }
  } else if (index === 2) {
    px(3, 6, 2, 6, hi);
    px(7, 3, 2, 10, hi);
    px(11, 5, 2, 8, hi);
    px(2, 13, 12, 1);
  } else if (index === 3) {
    px(4, 5, 8, 4, hi);
    px(3, 6, 10, 2, hi);
    px(6, 4, 4, 1, hi);
    px(4, 11, 1, 2);
    px(8, 11, 1, 2);
    px(11, 11, 1, 2);
  } else if (index === 4) {
    px(5, 3, 6, 4, hi);
    px(4, 7, 8, 5, hi);
    px(3, 8, 1, 3);
    px(12, 8, 1, 3);
    px(5, 12, 2, 2);
    px(9, 12, 2, 2);
  } else {
    px(7, 2, 2, 2, hi);
    px(7, 12, 2, 2, hi);
    px(2, 7, 2, 2, hi);
    px(12, 7, 2, 2, hi);
    px(4, 4, 2, 2);
    px(10, 4, 2, 2);
    px(4, 10, 2, 2);
    px(10, 10, 2, 2);
    px(7, 7, 2, 2, hi);
  }
}

/** Six rune glyphs packed into one 96×16 strip so the low tier can merge them into a single mesh. */
function makeRuneGlyphAtlas(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 16;
  const ctx = c.getContext('2d');
  if (!ctx) return new THREE.Texture();
  for (let i = 0; i < 6; i++) drawGlyph(ctx, i, i * 16);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

function glyphPlaneGeometry(glyph: number, size: number): THREE.PlaneGeometry {
  const g = new THREE.PlaneGeometry(size, size);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let k = 0; k < uv.count; k++) uv.setX(k, (glyph + uv.getX(k)) / 6);
  return g;
}

/** All fixed Sanctuary architecture in a single vertex-coloured mesh. */
function buildStaticGeometry(): { solid: THREE.BufferGeometry | null; glyph: THREE.BufferGeometry | null } {
  const solid = new ColorBatch();
  const glyph = new ColorBatch();
  const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
  const y = SANCTUARY.y;

  // stone stair + bridge
  for (let i = 0; i < SANCTUARY_RAMP.length - 1; i++) {
    const a = SANCTUARY_RAMP[i];
    const c = SANCTUARY_RAMP[i + 1];
    const dx = c.x - a.x;
    const dz = c.z - a.z;
    const dh = c.h - a.h;
    const len = Math.hypot(dx, dz) + 0.25;
    const base = mat4((a.x + c.x) / 2, (a.h + c.h) / 2, (a.z + c.z) / 2, 0, Math.atan2(dx, dz), 0).multiply(mat4(0, 0, 0, -Math.atan2(dh, Math.hypot(dx, dz)), 0, 0));
    solid.add(box(RAMP_HALF_WIDTH * 2, 0.36, len), ART.stoneLight, base.clone().multiply(mat4(0, -0.18, 0)));
    solid.add(box(RAMP_HALF_WIDTH * 2 + 0.16, 0.2, len), ART.stoneMid, base.clone().multiply(mat4(0, -0.42, 0)));
    solid.add(box(0.24, 0.44, len), ART.stoneHi, base.clone().multiply(mat4(-RAMP_HALF_WIDTH + 0.12, 0.2, 0)));
    solid.add(box(0.24, 0.44, len), ART.stoneHi, base.clone().multiply(mat4(RAMP_HALF_WIDTH - 0.12, 0.2, 0)));
    const pillar = Math.max(0, a.h - terrainHeight(a.x, a.z));
    if (pillar > 0.8) solid.add(box(0.7, pillar + 0.4, 0.7), ART.stoneShade, mat4(a.x, (a.h + c.h) / 2 - pillar / 2 - 0.3, a.z));
  }

  // ruined arch
  const arch = mat4(SANCTUARY_ARCH.x, y, SANCTUARY_ARCH.z, 0, SANCTUARY_ARCH.rotY, 0);
  for (const z of [-2.3, 2.3]) {
    solid.add(box(1.1, 4.4, 1.1), ART.stoneMid, arch.clone().multiply(mat4(0, 2.2, z)));
    solid.add(box(0.14, 4.3, 1.0), ART.stoneLight, arch.clone().multiply(mat4(-0.5, 2.2, z)));
    solid.add(box(0.14, 4.3, 1.0), ART.stoneViolet, arch.clone().multiply(mat4(0.5, 2.2, z)));
    solid.add(box(1.3, 0.24, 1.3), ART.stoneShade, arch.clone().multiply(mat4(0, 4.5, z)));
    solid.add(box(1.4, 0.24, 1.4), ART.stoneShade, arch.clone().multiply(mat4(0, 0.12, z)));
    glyph.add(new THREE.PlaneGeometry(0.5, 0.5), ART.glowCyan, arch.clone().multiply(mat4(-0.57, 2.6, z, 0, -Math.PI / 2, 0)));
  }
  solid.add(new THREE.TorusGeometry(2.3, 0.42, 6, 14, Math.PI * 0.72), ART.stoneMid, arch.clone().multiply(mat4(0, 4.5, 0, 0, Math.PI / 2, 0)));
  solid.add(new THREE.TorusGeometry(2.3, 0.16, 5, 14, Math.PI * 0.72), ART.stoneLight, arch.clone().multiply(mat4(0, 4.5, 0, 0, Math.PI / 2, 0)));
  solid.add(box(0.9, 0.5, 0.9), ART.stoneShade, arch.clone().multiply(mat4(0, 6.9, 1.0)));

  // keeper's hut
  const hut = mat4(SANCTUARY_HUT.x, y, SANCTUARY_HUT.z, 0, SANCTUARY_HUT.rotY, 0);
  solid.add(new THREE.CylinderGeometry(2.5, 2.7, 0.5, 12), ART.stoneMid, hut.clone().multiply(mat4(0, 0.25, 0)));
  solid.add(new THREE.CylinderGeometry(2.3, 2.4, 2.8, 12), ART.plasterHi, hut.clone().multiply(mat4(0, 1.9, 0)));
  solid.add(new THREE.CylinderGeometry(2.36, 2.46, 2.8, 12, 1, true, Math.PI * 0.55, Math.PI * 0.9), ART.plasterShade, hut.clone().multiply(mat4(0, 1.9, 0, 0, 0.5, 0)));
  solid.add(new THREE.CylinderGeometry(3.15, 3.2, 0.22, 12), ART.roofTealShadow, hut.clone().multiply(mat4(0, 3.35, 0)));
  solid.add(new THREE.ConeGeometry(3.1, 2.1, 12), ART.roofTealMid, hut.clone().multiply(mat4(0, 4.35, 0)));
  solid.add(new THREE.ConeGeometry(3.12, 2.1, 12, 1, true, Math.PI * 0.95, Math.PI * 0.5), ART.roofTealLight, hut.clone().multiply(mat4(0, 4.35, 0, 0, 0.3, 0)));
  solid.add(new THREE.CylinderGeometry(0.16, 0.22, 0.5, 6), ART.stoneShade, hut.clone().multiply(mat4(0, 5.5, 0)));
  solid.add(box(0.95, 1.9, 0.16), ART.timberDark, hut.clone().multiply(mat4(0, 1.55, 2.36)));
  solid.add(new THREE.PlaneGeometry(0.8, 0.8), ART.windowGlowMid, hut.clone().multiply(mat4(-1.5, 2.1, 1.85, 0, -0.65, 0)));
  solid.add(new THREE.PlaneGeometry(0.8, 0.8), ART.windowGlowMid, hut.clone().multiply(mat4(1.55, 2.1, 1.8, 0, 0.7, 0)));

  // spring basin
  const spring = mat4(SANCTUARY_SPRING.x, y, SANCTUARY_SPRING.z);
  solid.add(new THREE.TorusGeometry(1.5, 0.34, 6, 16), ART.stoneMid, spring.clone().multiply(mat4(0, 0.3, 0)));
  solid.add(new THREE.TorusGeometry(1.5, 0.12, 5, 16), ART.stoneLight, spring.clone().multiply(mat4(0, 0.52, 0, Math.PI / 2, 0, 0)));
  solid.add(box(0.6, 0.9, 0.6), ART.stoneShade, spring.clone().multiply(mat4(0.9, 0.55, -0.9)));

  // altar dais
  const altar = mat4(SANCTUARY_ALTAR.x, y, SANCTUARY_ALTAR.z);
  solid.add(new THREE.CylinderGeometry(2.5, 2.7, 0.3, 16), ART.stoneMid, altar.clone().multiply(mat4(0, 0.15, 0)));
  solid.add(new THREE.CylinderGeometry(1.75, 1.9, 0.3, 16), ART.stoneLight, altar.clone().multiply(mat4(0, 0.45, 0)));
  solid.add(box(0.95, 1.0, 0.95), ART.stoneMid, altar.clone().multiply(mat4(0, 1.1, 0)));
  solid.add(box(1.25, 0.18, 1.25), ART.stoneLight, altar.clone().multiply(mat4(0, 1.68, 0)));
  solid.add(new THREE.PlaneGeometry(0.6, 0.6), ART.stoneViolet, altar.clone().multiply(mat4(0, 1.1, 0.49)));

  // rune lanterns
  for (const deg of [45, 135, 225, 315]) {
    const a = (deg * Math.PI) / 180;
    const l = mat4(SANCTUARY.x + Math.cos(a) * 8.7, y, SANCTUARY.z + Math.sin(a) * 8.7);
    solid.add(box(0.2, 2.2, 0.2), ART.timberDark, l.clone().multiply(mat4(0, 1.1, 0)));
    solid.add(box(0.44, 0.14, 0.44), ART.stoneShade, l.clone().multiply(mat4(0, 2.3, 0)));
    solid.add(box(0.34, 0.36, 0.34), ART.glowCyan, l.clone().multiply(mat4(0, 2.55, 0)));
  }

  // banners flanking the arch
  for (const side of [-1, 1]) {
    const b = mat4(SANCTUARY_ARCH.x - 0.6, y, SANCTUARY_ARCH.z + side * 3.6);
    solid.add(box(0.16, 3.4, 0.16), ART.timberDark, b.clone().multiply(mat4(0, 1.7, 0)));
    solid.add(new THREE.PlaneGeometry(0.9, 1.7), ART.clothTeal, b.clone().multiply(mat4(0, 2.5, 0.12)));
    solid.add(new THREE.PlaneGeometry(0.9, 0.12), ART.clothTealDark, b.clone().multiply(mat4(0, 1.62, 0.13)));
    solid.add(new THREE.PlaneGeometry(0.3, 0.3), ART.goldLight, b.clone().multiply(mat4(0, 2.6, 0.14)));
  }

  // terrace ring of standing stones
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.26;
    if (Math.abs(Math.sin(a)) < 0.2 && Math.cos(a) < 0) continue;
    const r = SANCTUARY.terraceR + 0.5;
    solid.add(box(0.5, 0.44, 1.5), i % 2 === 0 ? ART.stoneMid : ART.stoneLight, mat4(SANCTUARY.x + Math.cos(a) * r, y + 0.22, SANCTUARY.z + Math.sin(a) * r, 0, -a, 0));
  }

  // low-tier LOD: the six rune effects as static primaries merged into the world mesh
  const baseY = SANCTUARY.y + 3.75;
  for (const rune of SANCTUARY_RUNES) {
    const g = mat4(rune.x, baseY, rune.z);
    if (rune.id === 'rune-light') {
      solid.add(new THREE.OctahedronGeometry(0.46, 0), ART.foam, g.clone());
    } else if (rune.id === 'rune-motion') {
      solid.add(new THREE.SphereGeometry(0.24, 8, 6), ART.stoneHi, g.clone());
    } else if (rune.id === 'rune-sound') {
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        solid.add(new THREE.ConeGeometry(0.17, 0.7, 5), i === 0 ? ART.foam : ART.glowCyan, g.clone().multiply(mat4(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5)));
      }
    } else if (rune.id === 'rune-weather') {
      solid.add(new THREE.SphereGeometry(0.26, 7, 5), ART.cloudCream, g.clone().multiply(mat4(-0.2, 0.28, 0.05)));
      solid.add(new THREE.SphereGeometry(0.2, 7, 5), ART.cloudCream, g.clone().multiply(mat4(0.16, 0.32, -0.08)));
      solid.add(new THREE.SphereGeometry(0.18, 7, 5), ART.cloudPeach, g.clone().multiply(mat4(0.0, 0.24, 0.2)));
    } else if (rune.id === 'rune-making') {
      const targets: [number, number, number][] = [
        [0, 0.1, 0],
        [0, 0.42, 0],
        [0, 0.74, 0],
        [-0.36, 0.42, 0],
        [0.36, 0.42, 0],
        [-0.18, -0.2, 0],
        [0.18, -0.2, 0],
        [0, -0.05, 0.22],
      ];
      targets.forEach(([tx, ty, tz], i) => {
        solid.add(new THREE.BoxGeometry(0.24, 0.24, 0.24), i % 3 === 0 ? ART.stoneHi : i % 3 === 1 ? ART.stoneLight : ART.stoneMid, g.clone().multiply(mat4(tx, ty, tz)));
      });
    } else {
      solid.add(new THREE.SphereGeometry(0.34, 10, 8), ART.midnightIndigo, g.clone());
      solid.add(new THREE.TorusGeometry(0.5, 0.03, 5, 20), ART.portalViolet, g.clone().multiply(mat4(0, 0, 0, Math.PI / 2, 0, 0)));
    }
  }

  return { solid: solid.geometry(), glyph: glyph.geometry() };
}

function RuneEffect({ rune, lit, lowDetail }: { rune: RuneDef; lit: boolean; lowDetail: boolean }) {
  const group = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const rays = useRef<THREE.InstancedMesh>(null);
  const motes = useRef<THREE.InstancedMesh>(null);
  const crystals = useRef<THREE.InstancedMesh>(null);
  const rings = useRef<THREE.Mesh[]>([]);
  const rain = useRef<THREE.InstancedMesh>(null);
  const blocks = useRef<THREE.InstancedMesh>(null);
  const baseY = SANCTUARY.y + 3.75;

  const built = useMemo(() => {
    const g = new THREE.Group();
    const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      g.add(m);
      return m;
    };
    const inst = (geo: THREE.BufferGeometry, mat: THREE.Material, count: number, colors: string[]) => {
      const m = new THREE.InstancedMesh(geo, mat, count);
      m.frustumCulled = false;
      const c = new THREE.Color();
      for (let i = 0; i < count; i++) {
        m.setColorAt(i, c.set(colors[i % colors.length]));
        setInstance(m, i, 0, 0, 0);
      }
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      g.add(m);
      return m;
    };
    if (rune.id === 'rune-light') {
      const p = add(new THREE.OctahedronGeometry(0.46, 0), basic(ART.foam, { transparent: true, opacity: 0.88 }));
      p.name = 'prism';
      if (!lowDetail) rays.current = inst(new THREE.PlaneGeometry(0.09, 1.7), basic('#ffffff', { transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }), 3, [ART.glowCyan, ART.goldLight, ART.glowCyan]);
    } else if (rune.id === 'rune-motion') {
      add(new THREE.SphereGeometry(0.24, 8, 6), basic(ART.stoneHi));
      if (!lowDetail) motes.current = inst(new THREE.BoxGeometry(0.2, 0.2, 0.2), basic('#ffffff'), 5, [ART.stoneLight, ART.stoneMid]);
    } else if (rune.id === 'rune-sound') {
      crystals.current = inst(new THREE.ConeGeometry(0.17, 0.7, 5), basic('#ffffff', { transparent: true, opacity: 0.9 }), 3, [ART.foam, ART.glowCyan, ART.glowCyan]);
      if (!lowDetail) {
        for (let i = 0; i < 2; i++) {
          const m = add(new THREE.TorusGeometry(0.55, 0.035, 5, 18), basic(ART.glowCyan, { transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
          m.rotation.x = Math.PI / 2;
          rings.current.push(m);
        }
      }
    } else if (rune.id === 'rune-weather') {
      add(new THREE.SphereGeometry(0.9, 12, 10), basic(ART.foam, { transparent: true, opacity: 0.16, depthWrite: false }));
      const cloud = new ColorBatch();
      cloud.add(new THREE.SphereGeometry(0.26, 7, 5), ART.cloudCream, mat4(-0.2, 0.28, 0.05));
      cloud.add(new THREE.SphereGeometry(0.2, 7, 5), ART.cloudCream, mat4(0.16, 0.32, -0.08));
      cloud.add(new THREE.SphereGeometry(0.18, 7, 5), ART.cloudPeach, mat4(0.0, 0.24, 0.2));
      const cloudGeo = cloud.geometry();
      if (cloudGeo) add(cloudGeo, new THREE.MeshBasicMaterial({ vertexColors: true }));
      if (!lowDetail) rain.current = inst(new THREE.BoxGeometry(0.035, 0.24, 0.035), basic(ART.waterAqua, { transparent: true, opacity: 0.8 }), 5, [ART.waterAqua]);
    } else if (rune.id === 'rune-making') {
      blocks.current = inst(new THREE.BoxGeometry(0.24, 0.24, 0.24), basic('#ffffff'), 8, [ART.stoneHi, ART.stoneLight, ART.stoneMid]);
    } else {
      add(new THREE.SphereGeometry(0.34, 10, 8), basic(ART.midnightIndigo));
      if (!lowDetail) {
        add(new THREE.TorusGeometry(0.5, 0.03, 5, 20), basic(ART.portalViolet, { transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending })).rotation.x = Math.PI / 2;
        motes.current = inst(new THREE.SphereGeometry(0.075, 6, 5), basic('#ffffff'), 8, [ART.glowCyan, ART.foam]);
      }
    }
    return g;
  }, [rune.id, lowDetail]);

  useFrame(() => {
    const t = sharedUniforms.uTime.value * (1 - sharedUniforms.uReduced.value * 0.85);
    const boost = lit ? 1.45 : 1;
    const g = group.current;
    if (g) g.position.y = baseY + Math.sin(t * 0.8 + rune.glyph) * 0.12;
    if (rune.id === 'rune-light') {
      const p = built.getObjectByName('prism') as THREE.Mesh | null;
      if (p) {
        p.rotation.y = t * 0.9 * boost;
        p.rotation.x = t * 0.4;
        p.scale.setScalar(1 + Math.sin(t * 2.2) * 0.06 + (lit ? 0.12 : 0));
      }
      const r = rays.current;
      if (r) {
        for (let i = 0; i < 3; i++) {
          const a = t * 0.7 * boost + (i * Math.PI * 2) / 3;
          setInstance(r, i, Math.cos(a) * 0.85, Math.sin(a * 1.3) * 0.25, Math.sin(a) * 0.85, 0.4, -a, a * 0.6);
        }
        r.instanceMatrix.needsUpdate = true;
      }
    } else if (rune.id === 'rune-motion') {
      const m = motes.current;
      if (m) {
        for (let i = 0; i < 5; i++) {
          const a = t * 0.9 * boost + (i * Math.PI * 2) / 5;
          const rad = 1.05 + Math.sin(t * 1.3 + i) * 0.12;
          setInstance(m, i, Math.cos(a) * rad, Math.sin(t * 1.6 + i * 1.3) * 0.32, Math.sin(a) * rad, t * 0.8 + i, t * 0.6, 0);
        }
        m.instanceMatrix.needsUpdate = true;
      }
    } else if (rune.id === 'rune-sound') {
      const c = crystals.current;
      if (c) {
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2;
          const s = 1 + Math.sin(t * 3.2 * boost + i * 2.1) * 0.16;
          setInstance(c, i, Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5, 0, t * 0.5 + i, 0, s);
        }
        c.instanceMatrix.needsUpdate = true;
      }
      rings.current.forEach((m, i) => {
        const p = ((t * 0.55 * boost + i * 0.5) % 1 + 1) % 1;
        m.scale.setScalar(0.6 + p * 1.7);
        (m.material as THREE.MeshBasicMaterial).opacity = (1 - p) * (lit ? 0.75 : 0.5);
      });
    } else if (rune.id === 'rune-weather') {
      const r = rain.current;
      if (r) {
        for (let i = 0; i < 5; i++) {
          const p = ((t * 0.9 * boost + i * 0.23) % 1 + 1) % 1;
          setInstance(r, i, (i - 2) * 0.16, 0.12 - p * 0.85, ((i % 3) - 1) * 0.12);
        }
        r.instanceMatrix.needsUpdate = true;
      }
    } else if (rune.id === 'rune-making') {
      const b = blocks.current;
      if (b) {
        const cycle = ((t * 0.22 * boost) % 1 + 1) % 1;
        const assemble = cycle < 0.5 ? Math.min(1, cycle * 2.4) : Math.max(0, 1 - (cycle - 0.5) * 2.4);
        const e = assemble * assemble * (3 - 2 * assemble);
        const targets: [number, number, number][] = [
          [0, 0.1, 0],
          [0, 0.42, 0],
          [0, 0.74, 0],
          [-0.36, 0.42, 0],
          [0.36, 0.42, 0],
          [-0.18, -0.2, 0],
          [0.18, -0.2, 0],
          [0, -0.05, 0.22],
        ];
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + t * 0.3;
          const sx = Math.cos(a) * 1.15;
          const sy = Math.sin(a * 1.7 + i) * 0.55;
          const sz = Math.sin(a) * 1.15;
          const [tx, ty, tz] = targets[i];
          setInstance(b, i, sx + (tx - sx) * e, sy + (ty - sy) * e, sz + (tz - sz) * e, (1 - e) * t * 0.8 + i, (1 - e) * t * 0.6, 0);
        }
        b.instanceMatrix.needsUpdate = true;
      }
    } else {
      const m = motes.current;
      if (m) {
        for (let i = 0; i < 8; i++) {
          const p = ((t * 0.35 * boost + i * 0.125) % 1 + 1) % 1;
          const a = t * 1.1 * boost + (i * Math.PI * 2) / 8 + p * 2.4;
          const rad = 1.55 - p * 0.95;
          setInstance(m, i, Math.cos(a) * rad, Math.sin(a * 1.4 + i) * 0.22, Math.sin(a) * rad, 0, 0, 0, 0.6 + (1 - p) * 0.7);
        }
        m.instanceMatrix.needsUpdate = true;
      }
    }
    if (spin.current) spin.current.rotation.y = t * 0.2;
  });

  return (
    <group ref={group} position={[rune.x, baseY, rune.z]}>
      <group ref={spin}>
        <primitive object={built} />
      </group>
    </group>
  );
}

function RuneStone({ rune, lit, glyphMat, lowDetail }: { rune: RuneDef; lit: boolean; glyphMat: THREE.MeshBasicMaterial; lowDetail: boolean }) {
  const stone = useRef<THREE.Group>(null);
  const bodyMat = useMemo(() => new THREE.MeshBasicMaterial({ vertexColors: true }), []);
  const body = useMemo(() => {
    const b = new ColorBatch();
    b.add(new THREE.BoxGeometry(1.0, 2.3, 0.5), ART.stoneMid, mat4(0, 0, 0));
    b.add(new THREE.BoxGeometry(0.16, 2.1, 0.04), ART.stoneLight, mat4(-0.42, 0.05, 0.26));
    b.add(new THREE.BoxGeometry(0.16, 2.1, 0.04), ART.stoneViolet, mat4(0.42, 0.05, 0.26));
    b.add(new THREE.BoxGeometry(1.1, 0.2, 0.6), ART.stoneShade, mat4(0, -1.2, 0));
    return b.geometry();
  }, []);
  const glyphGeo = useMemo(() => glyphPlaneGeometry(rune.glyph, 0.72), [rune.glyph]);
  useFrame(() => {
    const t = sharedUniforms.uTime.value * (1 - sharedUniforms.uReduced.value * 0.85);
    const g = stone.current;
    if (!g) return;
    g.position.y = SANCTUARY.y + 1.55 + Math.sin(t * 0.9 + rune.glyph * 1.3) * 0.16;
    g.rotation.y = Math.sin(t * 0.35 + rune.glyph) * 0.18;
    glyphMat.opacity = lit ? 1 : 0.72 + Math.sin(t * 2 + rune.glyph) * 0.12;
  });
  if (lowDetail) return null;
  return (
    <group ref={stone} position={[rune.x, SANCTUARY.y + 1.55, rune.z]} rotation={[0, -rune.angle + Math.PI / 2, 0]}>
      {body ? <mesh geometry={body} material={bodyMat} /> : null}
      <mesh position={[0, 0.25, 0.27]} geometry={glyphGeo} material={glyphMat} />
    </group>
  );
}

/** Low-tier LOD: all six rune stones merged into one solid mesh and one glyph mesh. */
function buildLowRuneStones(): { bodies: THREE.BufferGeometry | null; glyphs: THREE.BufferGeometry | null } {
  const bodies = new ColorBatch();
  const glyphs: THREE.BufferGeometry[] = [];
  for (const rune of SANCTUARY_RUNES) {
    const base = mat4(rune.x, SANCTUARY.y + 1.55, rune.z, 0, -rune.angle + Math.PI / 2, 0);
    bodies.add(new THREE.BoxGeometry(1.0, 2.3, 0.5), ART.stoneMid, base.clone());
    bodies.add(new THREE.BoxGeometry(0.16, 2.1, 0.04), ART.stoneLight, base.clone().multiply(mat4(-0.42, 0.05, 0.26)));
    bodies.add(new THREE.BoxGeometry(0.16, 2.1, 0.04), ART.stoneViolet, base.clone().multiply(mat4(0.42, 0.05, 0.26)));
    bodies.add(new THREE.BoxGeometry(1.1, 0.2, 0.6), ART.stoneShade, base.clone().multiply(mat4(0, -1.2, 0)));
    const g = glyphPlaneGeometry(rune.glyph, 0.72);
    g.applyMatrix4(base.clone().multiply(mat4(0, 0.25, 0.27)));
    glyphs.push(g);
  }
  return { bodies: bodies.geometry(), glyphs: glyphs.length ? mergeGeometries(glyphs, false) : null };
}

function SpringAndWaterfall({ library, lowDetail }: { library: MaterialLibrary; lowDetail: boolean }) {
  const fallRef = useRef<THREE.Mesh>(null);
  const fallTex = useMemo(() => {
    const t = library.texture('water').clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, 3);
    t.needsUpdate = true;
    return t;
  }, [library]);
  const fall = useMemo(() => {
    const top = new THREE.Vector3(SANCTUARY_WATERFALL.x, SANCTUARY_WATERFALL.topY, SANCTUARY_WATERFALL.z);
    const bot = new THREE.Vector3(SANCTUARY_WATERFALL.bottomX, SANCTUARY_WATERFALL.bottomY, SANCTUARY_WATERFALL.bottomZ);
    const mid = top.clone().add(bot).multiplyScalar(0.5);
    const dir = bot.clone().sub(top);
    const len = dir.length();
    return { mid, len, yaw: Math.atan2(dir.x, dir.z), pitch: Math.atan2(dir.y, Math.hypot(dir.x, dir.z)) };
  }, []);
  useFrame((_, dt) => {
    fallTex.offset.y -= Math.min(dt, 0.05) * 0.9 * (1 - sharedUniforms.uReduced.value * 0.8);
  });
  const foam = useMemo(() => {
    const b = new ColorBatch();
    b.add(new THREE.SphereGeometry(1.1, 8, 6), ART.foam, mat4(SANCTUARY_WATERFALL.bottomX, SANCTUARY_WATERFALL.bottomY + 0.5, SANCTUARY_WATERFALL.bottomZ));
    b.add(new THREE.SphereGeometry(0.7, 8, 6), ART.foam, mat4(SANCTUARY_WATERFALL.bottomX + 0.7, SANCTUARY_WATERFALL.bottomY + 0.2, SANCTUARY_WATERFALL.bottomZ - 0.5));
    return b.geometry();
  }, []);
  return (
    <group>
      <mesh position={[SANCTUARY_SPRING.x, SANCTUARY.y + 0.3, SANCTUARY_SPRING.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.35, 16]} />
        <meshBasicMaterial color={ART.waterAqua} transparent opacity={0.9} />
      </mesh>
      <mesh ref={fallRef} position={[fall.mid.x, fall.mid.y, fall.mid.z]} rotation={[fall.pitch, fall.yaw, 0]}>
        <planeGeometry args={[1.9, fall.len]} />
        <meshBasicMaterial map={fallTex} transparent opacity={0.88} side={THREE.DoubleSide} color="#D9F2F0" />
      </mesh>
      {foam && !lowDetail ? (
        <mesh geometry={foam}>
          <meshBasicMaterial vertexColors transparent opacity={0.55} depthWrite={false} />
        </mesh>
      ) : null}
    </group>
  );
}

function Constellation() {
  const lit = useGameStore((s) => s.runesLit);
  const woken = useGameStore((s) => s.sanctuaryWoken);
  const stars = useRef<THREE.InstancedMesh>(null);
  const lines = useRef<THREE.LineSegments>(null);
  const built = useMemo(() => {
    const positions: number[] = [];
    for (let i = 0; i < SANCTUARY_CONSTELLATION.length; i++) {
      const a = SANCTUARY_CONSTELLATION[i];
      const b = SANCTUARY_CONSTELLATION[(i + 1) % SANCTUARY_CONSTELLATION.length];
      positions.push(a[0], a[1], a[2], b[0], b[1], b[2]);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(positions.length), 3));
    const mat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending });
    return { line: new THREE.LineSegments(geo, mat) };
  }, []);
  const starMat = useMemo(() => basic('#ffffff', { transparent: true, opacity: 0.95 }), []);
  const starGeo = useMemo(() => new THREE.SphereGeometry(0.26, 8, 6), []);
  useFrame(() => {
    const t = sharedUniforms.uTime.value;
    const sm = stars.current;
    if (sm) {
      const c = new THREE.Color();
      for (let i = 0; i < SANCTUARY_CONSTELLATION.length; i++) {
        const on = lit.includes(SANCTUARY_RUNES[i].id);
        const [x, y, z] = SANCTUARY_CONSTELLATION[i];
        const s = on ? 1.15 + Math.sin(t * 2.4 + i) * 0.12 : 0.8;
        setInstance(sm, i, x, y, z, 0, 0, 0, s);
        sm.setColorAt(i, c.set(on ? ART.goldHi : ART.stoneViolet));
      }
      sm.instanceMatrix.needsUpdate = true;
      if (sm.instanceColor) sm.instanceColor.needsUpdate = true;
    }
    const ln = lines.current;
    if (ln) {
      const col = ln.geometry.getAttribute('color') as THREE.BufferAttribute;
      const c = new THREE.Color();
      for (let i = 0; i < SANCTUARY_CONSTELLATION.length; i++) {
        const on = lit.includes(SANCTUARY_RUNES[i].id);
        const nextOn = lit.includes(SANCTUARY_RUNES[(i + 1) % SANCTUARY_RUNES.length].id);
        c.set(ART.glowCyan).multiplyScalar(on && nextOn ? 0.72 : 0.08);
        col.setXYZ(i * 2, c.r, c.g, c.b);
        col.setXYZ(i * 2 + 1, c.r, c.g, c.b);
      }
      col.needsUpdate = true;
    }
  });
  return (
    <group>
      <instancedMesh ref={stars} args={[starGeo, starMat, SANCTUARY_CONSTELLATION.length]} frustumCulled={false} />
      <primitive ref={lines} object={built.line} />
      {woken ? (
        <mesh position={[SANCTUARY_ALTAR.x, SANCTUARY.y + 16, SANCTUARY_ALTAR.z]}>
          <cylinderGeometry args={[0.22, 0.5, 30, 8, 1, true]} />
          <meshBasicMaterial color={ART.glowCyan} transparent opacity={0.22} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
        </mesh>
      ) : null}
    </group>
  );
}

export function Sanctuary({ library }: { library: MaterialLibrary }) {
  const runesLit = useGameStore((s) => s.runesLit);
  const woken = useGameStore((s) => s.sanctuaryWoken);
  const lowDetail = useGameStore((s) => s.quality === 'low');
  const crystal = useRef<THREE.Mesh>(null);
  const staticGeo = useMemo(() => buildStaticGeometry(), []);
  const lowStones = useMemo(() => buildLowRuneStones(), []);
  const solidMat = useMemo(() => new THREE.MeshBasicMaterial({ vertexColors: true }), []);
  const glyphMat = useMemo(() => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }), []);
  const runeGlyphMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: makeRuneGlyphAtlas(),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        color: '#FFFFFF',
      }),
    [],
  );
  useFrame(() => {
    const t = sharedUniforms.uTime.value * (1 - sharedUniforms.uReduced.value * 0.85);
    if (crystal.current) {
      crystal.current.rotation.y = t * 0.6;
      crystal.current.scale.setScalar(1 + Math.sin(t * 1.8) * 0.08 + (woken ? 0.25 : 0));
    }
  });
  const y = SANCTUARY.y;
  return (
    <group>
      {staticGeo.solid ? <mesh geometry={staticGeo.solid} material={solidMat} /> : null}
      {staticGeo.glyph && !lowDetail ? <mesh geometry={staticGeo.glyph} material={glyphMat} /> : null}
      <SpringAndWaterfall library={library} lowDetail={lowDetail} />
      <Constellation />
      <mesh ref={crystal} position={[SANCTUARY_ALTAR.x, y + 2.35, SANCTUARY_ALTAR.z]}>
        <octahedronGeometry args={[0.5, 0]} />
        <meshBasicMaterial color={ART.glowCyan} />
      </mesh>
      {!lowDetail ? (
        <mesh position={[SANCTUARY_ALTAR.x, y + 2.35, SANCTUARY_ALTAR.z]}>
          <octahedronGeometry args={[0.24, 0]} />
          <meshBasicMaterial color={ART.foam} />
        </mesh>
      ) : null}
      {lowDetail ? (
        <>
          {lowStones.bodies ? <mesh geometry={lowStones.bodies} material={solidMat} /> : null}
          {lowStones.glyphs ? <mesh geometry={lowStones.glyphs} material={runeGlyphMat} /> : null}
        </>
      ) : null}
      {!lowDetail &&
        SANCTUARY_RUNES.map((r) => (
          <group key={r.id}>
            <RuneStone rune={r} lit={runesLit.includes(r.id)} glyphMat={runeGlyphMat} lowDetail={lowDetail} />
            <RuneEffect rune={r} lit={runesLit.includes(r.id)} lowDetail={lowDetail} />
          </group>
        ))}
    </group>
  );
}
