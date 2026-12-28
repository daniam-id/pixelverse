'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { sharedUniforms } from '@/game/scene/shared';
import { ART } from '@/game/theme/artPalette';
import { v2Runtime } from '@/game/v2/state';
import {
  SANCTUARY,
  SANCTUARY_ALTAR,
  SANCTUARY_ARCH,
  SANCTUARY_RUNES,
  SANCTUARY_SPRING,
  SANCTUARY_WATERFALL,
  type RuneId,
} from '@/game/world/sanctuary/layout';
import { terrainHeight } from '@/game/world/terrain';
import { V3_CONSTELLATION } from './layout';
import { loadV3Texture, makeGradientMap } from './V3Set';
import { RUNE_EFFECT_COLORS, glowTexture, makeRuneEffectAtlas } from './runeVfx';
import { asset } from '@/content/paths';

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

/** Merges flat-coloured primitives into one vertex-coloured geometry (one draw call). */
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

const GLYPH_CELL = 32;
const GLYPH_COUNT = 7;
const GLYPH_PLATE = '#232C4A';
const GLYPH_RIM_HI = '#3E4A74';
const GLYPH_RIM_LO = '#141A30';
const GLYPH_HI = '#E6F7F4';
const GLYPH_MID = '#8FE6E2';

type GlyphRect = [number, number, number, number];

const GLYPH_SHAPES: { bright: GlyphRect[]; mid?: GlyphRect[]; holes?: GlyphRect[] }[] = [
  {
    // light — sun with a diamond core
    bright: [
      [15, 4, 2, 5], [15, 23, 2, 5], [4, 15, 5, 2], [23, 15, 5, 2],
      [8, 8, 2, 2], [22, 8, 2, 2], [8, 22, 2, 2], [22, 22, 2, 2],
      [14, 14, 4, 4], [13, 15, 2, 2], [17, 15, 2, 2], [15, 13, 2, 2], [15, 17, 2, 2],
    ],
    mid: [[10, 10, 2, 2], [20, 10, 2, 2], [10, 20, 2, 2], [20, 20, 2, 2]],
  },
  {
    // motion — three chevrons
    bright: [
      [6, 9, 2, 2], [8, 11, 2, 2], [10, 13, 2, 2], [12, 15, 2, 2], [10, 17, 2, 2], [8, 19, 2, 2], [6, 21, 2, 2],
      [13, 9, 2, 2], [15, 11, 2, 2], [17, 13, 2, 2], [19, 15, 2, 2], [17, 17, 2, 2], [15, 19, 2, 2], [13, 21, 2, 2],
      [20, 9, 2, 2], [22, 11, 2, 2], [24, 13, 2, 2], [26, 15, 2, 2], [24, 17, 2, 2], [22, 19, 2, 2], [20, 21, 2, 2],
    ],
  },
  {
    // sound — crystal with two arcs each side
    bright: [
      [15, 13, 2, 6], [14, 14, 4, 4],
      [10, 10, 2, 2], [8, 12, 2, 2], [7, 14, 2, 2], [7, 16, 2, 2], [8, 18, 2, 2], [10, 20, 2, 2],
      [20, 10, 2, 2], [22, 12, 2, 2], [23, 14, 2, 2], [23, 16, 2, 2], [22, 18, 2, 2], [20, 20, 2, 2],
    ],
    mid: [
      [6, 8, 2, 2], [4, 10, 2, 2], [3, 13, 2, 2], [3, 17, 2, 2], [4, 20, 2, 2], [6, 22, 2, 2],
      [24, 8, 2, 2], [26, 10, 2, 2], [27, 13, 2, 2], [27, 17, 2, 2], [26, 20, 2, 2], [24, 22, 2, 2],
    ],
  },
  {
    // weather — cloud with rain
    bright: [
      [8, 13, 12, 5], [10, 11, 8, 2], [12, 10, 4, 2], [7, 15, 14, 3],
      [10, 20, 2, 4], [15, 21, 2, 4], [20, 20, 2, 4],
    ],
    mid: [[12, 24, 2, 2], [18, 24, 2, 2]],
  },
  {
    // making — blocky golem
    bright: [
      [12, 6, 8, 5], [11, 12, 10, 7], [7, 13, 3, 6], [22, 13, 3, 6], [12, 20, 3, 5], [17, 20, 3, 5],
    ],
    mid: [[15, 14, 2, 3]],
    holes: [[13, 8, 2, 2], [17, 8, 2, 2]],
  },
  {
    // gravity — pearl with an orbit ring
    bright: [
      [14, 14, 4, 4], [13, 15, 2, 2], [17, 15, 2, 2], [15, 13, 2, 2], [15, 17, 2, 2],
      [9, 12, 2, 2], [11, 10, 2, 2], [14, 9, 2, 2], [16, 9, 2, 2], [19, 10, 2, 2], [21, 12, 2, 2],
      [21, 18, 2, 2], [19, 20, 2, 2], [16, 21, 2, 2], [14, 21, 2, 2], [11, 20, 2, 2], [9, 18, 2, 2],
    ],
    mid: [[15, 5, 2, 2], [15, 25, 2, 2], [5, 15, 2, 2], [25, 15, 2, 2]],
  },
  {
    // sanctuary star — eight-point sigil for the arch keystone, pillars and altar
    bright: [
      [15, 4, 2, 6], [15, 22, 2, 6], [4, 15, 6, 2], [22, 15, 6, 2],
      [10, 10, 2, 2], [20, 10, 2, 2], [10, 20, 2, 2], [20, 20, 2, 2],
      [14, 14, 4, 4], [13, 15, 2, 2], [17, 15, 2, 2], [15, 13, 2, 2], [15, 17, 2, 2],
    ],
    mid: [[12, 12, 2, 2], [18, 12, 2, 2], [12, 18, 2, 2], [18, 18, 2, 2]],
  },
];

function drawGlyph(ctx: CanvasRenderingContext2D, index: number, ox: number) {
  const rect = (x: number, y: number, w: number, h: number, col: string) => {
    ctx.fillStyle = col;
    ctx.fillRect(ox + x, y, w, h);
  };
  rect(2, 2, 28, 28, GLYPH_RIM_LO);
  rect(3, 3, 26, 26, GLYPH_RIM_HI);
  rect(4, 4, 24, 24, GLYPH_PLATE);
  rect(4, 4, 24, 1, GLYPH_RIM_LO);
  rect(4, 4, 1, 24, GLYPH_RIM_LO);
  rect(5, 5, 22, 22, GLYPH_PLATE);
  const shape = GLYPH_SHAPES[index] ?? GLYPH_SHAPES[0];
  const all = [...shape.bright, ...(shape.mid ?? [])];
  for (const [x, y, w, h] of all) rect(x + 1, y + 1, w, h, '#0B1224');
  for (const [x, y, w, h] of shape.mid ?? []) rect(x, y, w, h, GLYPH_MID);
  for (const [x, y, w, h] of shape.bright) rect(x, y, w, h, GLYPH_HI);
  for (const [x, y, w, h] of shape.holes ?? []) rect(x, y, w, h, GLYPH_PLATE);
}

function makeRuneGlyphAtlas(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = GLYPH_CELL * GLYPH_COUNT;
  c.height = GLYPH_CELL;
  const ctx = c.getContext('2d');
  if (!ctx) return new THREE.Texture();
  for (let i = 0; i < GLYPH_COUNT; i++) drawGlyph(ctx, i, i * GLYPH_CELL);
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
  for (let k = 0; k < uv.count; k++) uv.setX(k, (glyph + uv.getX(k)) / GLYPH_COUNT);
  return g;
}

interface GlyphQuad {
  glyph: number;
  size: number;
  matrix: THREE.Matrix4;
  rune?: RuneId;
  base: number;
}

function archLocal(lx: number, ly: number, lz: number): [number, number, number] {
  const c = Math.cos(SANCTUARY_ARCH.rotY);
  const s = Math.sin(SANCTUARY_ARCH.rotY);
  return [SANCTUARY_ARCH.x + lx * c + lz * s, SANCTUARY.y + ly, SANCTUARY_ARCH.z - lx * s + lz * c];
}

function buildGlyphQuads(): GlyphQuad[] {
  const quads: GlyphQuad[] = [];
  SANCTUARY_RUNES.forEach((rune, i) => {
    const yaw = -rune.angle + Math.PI / 2;
    const scale = [1.0, 0.96, 1.06][i % 3];
    for (const side of [1, -1]) {
      quads.push({
        glyph: rune.glyph,
        size: 0.7 * scale,
        matrix: mat4(rune.x, SANCTUARY.y + 1.45 * scale, rune.z, 0, yaw + (side < 0 ? Math.PI : 0), 0).multiply(mat4(0, 0, 0.305 * scale)),
        rune: rune.id,
        base: 0,
      });
    }
  });
  // arch: six lintel marks on both faces of the ring (one per rune), carved star panels on the pillars and keystone
  const R = 2.3;
  for (let i = 0; i < 6; i++) {
    const a = ((20 + i * 28) * Math.PI) / 180;
    const ly = 4.5 + Math.sin(a) * R;
    const lz = -Math.cos(a) * R;
    for (const sx of [-1, 1]) {
      const [wx, wy, wz] = archLocal(sx * 0.495, ly, lz);
      quads.push({ glyph: i, size: 0.46, matrix: mat4(wx, wy, wz, 0, SANCTUARY_ARCH.rotY + (sx * Math.PI) / 2, 0), rune: SANCTUARY_RUNES[i].id, base: 0 });
    }
  }
  const archPanels: [number, number, number, number, number][] = [
    [0, 2.6, 2.935, 0, 0.5],
    [0, 2.6, -2.935, Math.PI, 0.5],
    [0, 6.92, 0.395, 0, 0.62],
  ];
  for (const [lx, ly, lz, ry, base] of archPanels) {
    const [wx, wy, wz] = archLocal(lx, ly, lz);
    quads.push({ glyph: 6, size: 0.46, matrix: mat4(wx, wy, wz, 0, SANCTUARY_ARCH.rotY + ry, 0), base });
  }
  // altar: four framed rune panels on the pedestal sides + the star plate on top
  const pedestal: [number, number, number, number][] = [
    [1, 0, 1, Math.PI / 2],
    [-1, 0, 0, -Math.PI / 2],
    [0, 1, 2, Math.PI],
    [0, -1, 3, 0],
  ];
  for (const [sx, sy, glyph, ry] of pedestal) {
    quads.push({
      glyph,
      size: 0.4,
      matrix: mat4(SANCTUARY_ALTAR.x + sx * 0.545, SANCTUARY.y + 1.1, SANCTUARY_ALTAR.z - sy * 0.545, 0, ry, 0),
      rune: SANCTUARY_RUNES[glyph].id,
      base: 0,
    });
  }
  quads.push({ glyph: 6, size: 0.66, matrix: mat4(SANCTUARY_ALTAR.x, SANCTUARY.y + 1.835, SANCTUARY_ALTAR.z, -Math.PI / 2, 0, 0), base: 0.62 });
  return quads;
}

/** Carved glyph plates — rune stones (front + back), arch lintel marks, pillar/keystone panels and altar panels — one mesh, one draw call. */
function GlyphPlates() {
  const built = useMemo(() => {
    const quads = buildGlyphQuads();
    const geos: THREE.BufferGeometry[] = [];
    const lit: number[] = [];
    for (const q of quads) {
      const g = glyphPlaneGeometry(q.glyph, q.size);
      g.applyMatrix4(q.matrix);
      geos.push(g);
      for (let k = 0; k < 4; k++) lit.push(q.base);
    }
    const geo = mergeGeometries(geos, false) as THREE.BufferGeometry;
    geo.setAttribute('aLit', new THREE.BufferAttribute(new Float32Array(lit), 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uMap: { value: makeRuneGlyphAtlas() }, uTime: sharedUniforms.uTime },
      vertexShader: /* glsl */ `
        attribute float aLit;
        varying vec2 vUv;
        varying float vLit;
        void main() {
          vUv = uv;
          vLit = aLit;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform float uTime;
        varying vec2 vUv;
        varying float vLit;
        void main() {
          vec4 t = texture2D(uMap, vUv);
          if (t.a < 0.3) discard;
          float pulse = 0.9 + 0.1 * sin(uTime * 2.1 + vUv.x * 60.0);
          vec3 col = t.rgb * mix(0.86 * pulse, 1.22, vLit);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      transparent: true,
      depthWrite: false,
      fog: false,
    });
    return { geo, mat, quads };
  }, []);
  const litKey = useRef('');
  useFrame(() => {
    const key = v2Runtime.runesLit.join(',');
    if (key === litKey.current) return;
    litKey.current = key;
    const attr = built.geo.getAttribute('aLit') as THREE.BufferAttribute;
    built.quads.forEach((q, i) => {
      const v = q.rune ? (v2Runtime.runesLit.includes(q.rune) ? 1 : 0) : q.base;
      for (let k = 0; k < 4; k++) attr.setX(i * 4 + k, v);
    });
    attr.needsUpdate = true;
  });
  return <mesh geometry={built.geo} material={built.mat} renderOrder={6} />;
}

const RUNE_ORDER = SANCTUARY_RUNES.map((r) => r.id);

/** Merged billboard quads (one draw call) for the six pixel-art rune effects and their soft halos. */
function RuneBillboards({ kind }: { kind: 'sprite' | 'halo' }) {
  const built = useMemo(() => {
    const baseY = SANCTUARY.y + 3.85;
    const pos: number[] = [];
    const uv: number[] = [];
    const center: number[] = [];
    const rune: number[] = [];
    const lit: number[] = [];
    const col: number[] = [];
    const idx: number[] = [];
    SANCTUARY_RUNES.forEach((r, i) => {
      const o = i * 4;
      pos.push(-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0);
      uv.push(0, 0, 1, 0, 1, 1, 0, 1);
      for (let k = 0; k < 4; k++) {
        center.push(r.x, baseY, r.z);
        rune.push(r.glyph);
        lit.push(0);
        const c = new THREE.Color(RUNE_EFFECT_COLORS[r.id]);
        col.push(c.r, c.g, c.b);
      }
      idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute('aCenter', new THREE.Float32BufferAttribute(center, 3));
    geo.setAttribute('aRune', new THREE.Float32BufferAttribute(rune, 1));
    geo.setAttribute('aLit', new THREE.Float32BufferAttribute(lit, 1));
    geo.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(SANCTUARY.x, baseY, SANCTUARY.z), 14);
    const atlas = kind === 'sprite' ? makeRuneEffectAtlas(RUNE_ORDER) : glowTexture();
    const mat = new THREE.ShaderMaterial({
      uniforms: { uMap: { value: atlas }, uTime: sharedUniforms.uTime },
      vertexShader: /* glsl */ `
        attribute vec3 aCenter;
        attribute float aRune;
        attribute float aLit;
        attribute vec3 aColor;
        uniform float uTime;
        varying vec2 vUv;
        varying float vRune;
        varying float vLit;
        varying vec3 vColor;
        void main() {
          vUv = uv;
          vRune = aRune;
          vLit = aLit;
          vColor = aColor;
          float t = uTime;
          vec3 center = aCenter + vec3(0.0, sin(t * 0.8 + aRune * 1.3) * 0.12, 0.0);
          vec3 toCam = normalize(cameraPosition - center);
          vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), toCam));
          vec3 up = vec3(0.0, 1.0, 0.0);
          float dist = distance(cameraPosition, center);
          float size = ${kind === 'sprite' ? '2.4' : '3.2'} * clamp(dist / 15.0, 0.5, 1.0);
          float scale = mix(1.0, 1.14, aLit) * (1.0 + sin(t * 2.2 + aRune) * 0.035);
          vec3 wp = center + right * position.x * size * scale + up * position.y * size * scale;
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform float uTime;
        varying vec2 vUv;
        varying float vRune;
        varying float vLit;
        varying vec3 vColor;
        void main() {
          ${
            kind === 'sprite'
              ? `float frame = mod(floor(uTime * 6.0 + vRune * 1.7), 8.0);
          vec2 uv = vec2((frame + vUv.x) / 8.0, 1.0 - (vRune + 1.0 - vUv.y) / 6.0);
          vec4 t = texture2D(uMap, uv);
          if (t.a < 0.02) discard;
          vec3 col = t.rgb * mix(0.94, 1.12, vLit);
          gl_FragColor = vec4(col, t.a);`
              : `vec4 t = texture2D(uMap, vUv);
          float alpha = mix(0.2, 0.42, vLit) + sin(uTime * 1.7 + vRune) * 0.05;
          gl_FragColor = vec4(vColor * t.rgb, t.a * alpha);`
          }
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
      toneMapped: false,
      blending: kind === 'halo' ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    return { geo, mat };
  }, [kind]);
  const litKey = useRef('');
  useFrame(() => {
    const key = v2Runtime.runesLit.join(',');
    if (key === litKey.current) return;
    litKey.current = key;
    const attr = built.geo.getAttribute('aLit') as THREE.BufferAttribute;
    SANCTUARY_RUNES.forEach((r, i) => {
      const v = v2Runtime.runesLit.includes(r.id) ? 1 : 0;
      for (let k = 0; k < 4; k++) attr.setX(i * 4 + k, v);
    });
    attr.needsUpdate = true;
  });
  return <mesh geometry={built.geo} material={built.mat} renderOrder={kind === 'halo' ? 6 : 7} frustumCulled={false} />;
}

/** Six floating rune heart crystals (one instanced draw call), tinted per rune and brightened when lit. */
function RuneHearts() {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => new THREE.OctahedronGeometry(0.17, 0), []);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }), []);
  const colors = useMemo(() => SANCTUARY_RUNES.map((r) => new THREE.Color(RUNE_EFFECT_COLORS[r.id])), []);
  const dims = useMemo(() => colors.map((c) => c.clone().multiplyScalar(0.55)), [colors]);
  useFrame(() => {
    const m = mesh.current;
    if (!m) return;
    const t = sharedUniforms.uTime.value * (1 - sharedUniforms.uReduced.value * 0.85);
    const c = new THREE.Color();
    SANCTUARY_RUNES.forEach((r, i) => {
      const lit = v2Runtime.runesLit.includes(r.id);
      setInstance(m, i, r.x, SANCTUARY.y + 2.95 + Math.sin(t * 1.6 + r.glyph) * 0.08, r.z, 0, t * 1.1 + r.glyph, 0, lit ? 1.35 + Math.sin(t * 3.1) * 0.12 : 0.9);
      m.setColorAt(i, c.copy(lit ? colors[i] : dims[i]));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });
  return <instancedMesh ref={mesh} args={[geo, mat, SANCTUARY_RUNES.length]} frustumCulled={false} />;
}

function makeBeamMaterial(color: string, opacity: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: sharedUniforms.uTime, uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vN;
      varying vec3 vV;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float bayer2(vec2 p) {
        vec2 q = mod(floor(p), 2.0);
        return (q.x + q.y * 2.0) * 0.25 + 0.125;
      }
      void main() {
        float facing = abs(dot(normalize(vN), normalize(vV)));
        float core = pow(facing, 1.5);
        float vfade = smoothstep(0.0, 0.08, vUv.y) * (1.0 - smoothstep(0.5, 1.0, vUv.y));
        float flow = 0.72 + 0.28 * sin(vUv.y * 30.0 - uTime * 3.0 + sin(vUv.x * 12.0 + uTime * 0.8) * 1.2);
        float streak = hash(floor(vec2(vUv.x * 18.0, vUv.y * 110.0 - uTime * 6.0)));
        float a = core * vfade * flow * (0.74 + 0.26 * streak) * uOpacity;
        float d = bayer2(gl_FragCoord.xy);
        a = mix(a, floor(a * 8.0 + d) / 8.0, 0.5);
        vec3 col = uColor * (0.78 + 0.42 * core);
        gl_FragColor = vec4(col, a);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
  });
}

const V3_EXTRA_STARS: [number, number, number][] = [
  [30.5, 23.4, -12.5],
  [33.0, 25.6, -17.0],
  [35.5, 27.2, -20.5],
  [38.5, 26.6, -22.0],
  [41.5, 24.8, -18.5],
  [44.0, 22.8, -13.0],
  [39.0, 23.2, -11.0],
  [31.5, 25.0, -8.5],
  [36.0, 24.2, -6.5],
  [42.0, 26.2, -15.5],
  [29.5, 24.4, -15.5],
  [34.5, 22.4, -10.5],
  [45.0, 25.0, -17.0],
  [37.5, 28.0, -16.0],
];
const STAR_DORMANT = new THREE.Color('#D2E0FF');
const STAR_FAINT = new THREE.Color('#B4C8F2');

function Constellation() {
  const stars = useRef<THREE.InstancedMesh>(null);
  const lines = useRef<THREE.Mesh>(null);
  const beam = useRef<THREE.Group>(null);
  const motes = useRef<THREE.InstancedMesh>(null);
  const vis = useRef(1);
  const built = useMemo(() => {
    const geos: THREE.BufferGeometry[] = [];
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < V3_CONSTELLATION.length; i++) {
      const a = new THREE.Vector3(...V3_CONSTELLATION[i]);
      const b = new THREE.Vector3(...V3_CONSTELLATION[(i + 1) % V3_CONSTELLATION.length]);
      const mid = a.clone().add(b).multiplyScalar(0.5);
      const dir = b.clone().sub(a);
      const len = dir.length();
      const q = new THREE.Quaternion().setFromUnitVectors(up, dir.clone().normalize());
      const m = new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1));
      const g = new THREE.BoxGeometry(0.05, len, 0.05);
      g.applyMatrix4(m);
      const n = g.attributes.position.count;
      const col = new Float32Array(n * 3);
      const c = new THREE.Color(ART.glowCyan).multiplyScalar(0.05);
      for (let k = 0; k < n; k++) {
        col[k * 3] = c.r;
        col[k * 3 + 1] = c.g;
        col[k * 3 + 2] = c.b;
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      geos.push(g);
    }
    const geo = mergeGeometries(geos, false) as THREE.BufferGeometry;
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    return new THREE.Mesh(geo, mat);
  }, []);
  const starMat = useMemo(() => basic('#ffffff', { transparent: true, opacity: 0.95, fog: false }), []);
  const starGeo = useMemo(() => new THREE.OctahedronGeometry(0.17, 0), []);
  const starCount = V3_CONSTELLATION.length + V3_EXTRA_STARS.length;
  const beamCore = useMemo(() => makeBeamMaterial(ART.foam, 0.72), []);
  const beamHalo = useMemo(() => makeBeamMaterial(ART.glowCyan, 0.5), []);
  const moteGeo = useMemo(() => new THREE.BoxGeometry(0.13, 0.13, 0.13), []);
  const moteMat = useMemo(() => basic('#ffffff', { transparent: true, opacity: 0.9, fog: false, blending: THREE.AdditiveBlending, depthWrite: false }), []);
  useFrame((_, delta) => {
    const t = sharedUniforms.uTime.value;
    const lit = v2Runtime.runesLit;
    const woken = v2Runtime.sanctuaryWoken;
    // the constellation belongs to the sanctuary sky: fade it out over the Project Kingdom
    const rt = v2Runtime;
    const hide = rt.heroShot === 'kingdom' || (rt.heroShot === null && (rt.district === 'kingdom' || rt.district === 'bridge'));
    vis.current += ((hide ? 0 : 1) - vis.current) * (1 - Math.exp(-Math.min(delta, 0.1) * 3));
    const v = vis.current;
    const sm = stars.current;
    if (sm) {
      sm.visible = v > 0.02;
      const c = new THREE.Color();
      for (let i = 0; i < V3_CONSTELLATION.length; i++) {
        const on = lit.includes(SANCTUARY_RUNES[i].id);
        const [x, y, z] = V3_CONSTELLATION[i];
        const twinkle = 0.82 + 0.18 * Math.sin(t * 1.7 + i * 1.9);
        const s = (on ? 1.55 + Math.sin(t * 2.4 + i) * 0.16 : 0.92 * twinkle) * v;
        setInstance(sm, i, x, y, z, 0, t * 0.5 + i, 0, s);
        sm.setColorAt(i, c.copy(on ? new THREE.Color(ART.goldHi) : STAR_DORMANT).multiplyScalar(on ? 1 : 0.86 + 0.2 * twinkle));
      }
      for (let j = 0; j < V3_EXTRA_STARS.length; j++) {
        const i = V3_CONSTELLATION.length + j;
        const [x, y, z] = V3_EXTRA_STARS[j];
        const tw = 0.55 + 0.45 * Math.sin(t * 1.1 + j * 2.3);
        setInstance(sm, i, x, y, z, 0, t * 0.3 + j, 0, (0.5 + 0.3 * tw) * v);
        sm.setColorAt(i, c.copy(STAR_FAINT).multiplyScalar(0.58 + 0.42 * tw));
      }
      sm.instanceMatrix.needsUpdate = true;
      if (sm.instanceColor) sm.instanceColor.needsUpdate = true;
    }
    const ln = lines.current;
    if (ln) {
      ln.visible = v > 0.02;
      (ln.material as THREE.MeshBasicMaterial).opacity = 0.95 * v;
      const col = ln.geometry.getAttribute('color') as THREE.BufferAttribute;
      const c = new THREE.Color();
      const per = col.count / V3_CONSTELLATION.length;
      for (let i = 0; i < V3_CONSTELLATION.length; i++) {
        const on = lit.includes(SANCTUARY_RUNES[i].id);
        const nextOn = lit.includes(SANCTUARY_RUNES[(i + 1) % SANCTUARY_RUNES.length].id);
        c.set(ART.glowCyan).multiplyScalar(on && nextOn ? 0.9 : 0.16);
        for (let k = 0; k < per; k++) col.setXYZ(i * per + k, c.r, c.g, c.b);
      }
      col.needsUpdate = true;
    }
    if (beam.current) beam.current.visible = woken && v > 0.02;
    const mm = motes.current;
    if (mm) {
      mm.visible = woken && v > 0.02;
      if (woken) {
        const c = new THREE.Color();
        for (let i = 0; i < 16; i++) {
          const p = ((t * 0.16 + i / 16) % 1 + 1) % 1;
          const a = t * 1.1 + i * 2.4;
          const rad = 0.55 + (1 - p) * 0.7;
          setInstance(mm, i, SANCTUARY_ALTAR.x + Math.cos(a) * rad, SANCTUARY.y + 1.2 + p * 22, SANCTUARY_ALTAR.z + Math.sin(a) * rad, 0, a, 0, 0.7 + (1 - p) * 0.8);
          mm.setColorAt(i, c.set(i % 2 === 0 ? ART.foam : ART.glowCyan));
        }
        mm.instanceMatrix.needsUpdate = true;
        if (mm.instanceColor) mm.instanceColor.needsUpdate = true;
      }
    }
  });
  return (
    <group>
      <instancedMesh ref={stars} args={[starGeo, starMat, starCount]} frustumCulled={false} />
      <primitive ref={lines} object={built} />
      <group ref={beam} position={[SANCTUARY_ALTAR.x, SANCTUARY.y + 16, SANCTUARY_ALTAR.z]} visible={false}>
        <mesh material={beamHalo} renderOrder={5}>
          <cylinderGeometry args={[0.75, 1.7, 30, 16, 1, true]} />
        </mesh>
        <mesh material={beamCore} renderOrder={6}>
          <cylinderGeometry args={[0.18, 0.4, 30, 12, 1, true]} />
        </mesh>
      </group>
      <instancedMesh ref={motes} args={[moteGeo, moteMat, 16]} frustumCulled={false} visible={false} />
    </group>
  );
}

function SpringAndWaterfall({ lowDetail }: { lowDetail: boolean }) {
  const [flowTex, setFlowTex] = useState<{ fall: THREE.Texture; fall2: THREE.Texture; pool: THREE.Texture } | null>(null);
  useEffect(() => {
    let cancelled = false;
    const loader = new THREE.TextureLoader();
    const prep = (t: THREE.Texture, rx: number, ry: number) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
      t.magFilter = THREE.NearestFilter;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.needsUpdate = true;
      return t;
    };
    Promise.all([loader.loadAsync(asset('/v3/textures/waterfall.png?v=36')), loader.loadAsync(asset('/v3/textures/water.png?v=36'))])
      .then(([fall, water]) => {
        if (cancelled) return;
        const fallTex = prep(fall, 1, 3);
        const fall2 = fall.clone();
        fall2.repeat.set(1.4, 3.6);
        fall2.offset.set(0.3, 0.4);
        fall2.needsUpdate = true;
        setFlowTex({ fall: fallTex, fall2, pool: prep(water, 1.4, 1.4) });
      })
      .catch((err) => console.error('[v3] waterfall texture load failed', err));
    return () => {
      cancelled = true;
    };
  }, []);
  const [lipMat, setLipMat] = useState<THREE.MeshToonMaterial | null>(null);
  useEffect(() => {
    let cancelled = false;
    loadV3Texture(new THREE.TextureLoader(), 'limestone')
      .then((tex) => {
        if (!cancelled) setLipMat(new THREE.MeshToonMaterial({ map: tex, gradientMap: makeGradientMap(), fog: true, color: new THREE.Color('#D8C8B4') }));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);
  const fall = useMemo(() => {
    const top = new THREE.Vector3(SANCTUARY_WATERFALL.x, SANCTUARY_WATERFALL.topY, SANCTUARY_WATERFALL.z);
    const bot = new THREE.Vector3(SANCTUARY_WATERFALL.bottomX, SANCTUARY_WATERFALL.bottomY, SANCTUARY_WATERFALL.bottomZ);
    const mid = top.clone().add(bot).multiplyScalar(0.5);
    const dir = bot.clone().sub(top);
    const len = dir.length();
    const up = dir.clone().normalize();
    const out = new THREE.Vector3(top.x - SANCTUARY.x, 0, top.z - SANCTUARY.z).normalize();
    const side = new THREE.Vector3().crossVectors(out, up).normalize();
    const normal = new THREE.Vector3().crossVectors(side, up).normalize();
    const quat = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, up, normal));
    const lipQuat = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, new THREE.Vector3(0, 1, 0), out));
    return { top, mid, len, quat, lipQuat, out, side };
  }, []);
  useFrame((_, dt) => {
    if (!flowTex) return;
    const step = Math.min(dt, 0.05) * (1 - sharedUniforms.uReduced.value * 0.8);
    flowTex.fall.offset.y -= step * 1.1;
    flowTex.fall2.offset.y -= step * 1.6;
    flowTex.pool.offset.x += step * 0.12;
    flowTex.pool.offset.y -= step * 0.08;
  });
  const foam = useMemo(() => {
    const b = new ColorBatch();
    b.add(new THREE.SphereGeometry(1.3, 8, 6), ART.foam, mat4(SANCTUARY_WATERFALL.bottomX, SANCTUARY_WATERFALL.bottomY + 0.5, SANCTUARY_WATERFALL.bottomZ, 0, 0, 0, 1.2, 0.7, 1.0));
    b.add(new THREE.SphereGeometry(0.8, 8, 6), ART.foam, mat4(SANCTUARY_WATERFALL.bottomX + 0.9, SANCTUARY_WATERFALL.bottomY + 0.2, SANCTUARY_WATERFALL.bottomZ - 0.6, 0, 0, 0, 1.1, 0.6, 1.0));
    b.add(new THREE.SphereGeometry(0.6, 8, 6), ART.waterFoam, mat4(SANCTUARY_WATERFALL.bottomX - 0.7, SANCTUARY_WATERFALL.bottomY + 0.1, SANCTUARY_WATERFALL.bottomZ + 0.5, 0, 0, 0, 1.1, 0.6, 1.0));
    return b.geometry();
  }, []);
  const rill = useMemo(() => {
    const a = new THREE.Vector3(SANCTUARY_SPRING.x - 0.62 * 1.5, SANCTUARY.y + 0.08, SANCTUARY_SPRING.z - 0.78 * 1.5);
    const b = new THREE.Vector3(SANCTUARY_WATERFALL.x, SANCTUARY_WATERFALL.topY + 0.06, SANCTUARY_WATERFALL.z);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    return { mid, len: Math.hypot(dx, dz) + 0.3, yaw: Math.atan2(-dx, -dz) };
  }, []);
  const lx = fall.top.x + fall.out.x * 0.15;
  const lz = fall.top.z + fall.out.z * 0.15;
  const ly = fall.top.y - 0.05;
  const pools = useMemo(() => {
    const geos: THREE.BufferGeometry[] = [];
    const g1 = new THREE.CircleGeometry(1.3, 16);
    g1.rotateX(-Math.PI / 2);
    g1.translate(SANCTUARY_SPRING.x, SANCTUARY.y + 0.3, SANCTUARY_SPRING.z);
    geos.push(g1);
    const g2 = new THREE.PlaneGeometry(0.7, rill.len);
    g2.rotateX(-Math.PI / 2);
    g2.rotateY(rill.yaw);
    g2.translate(rill.mid.x, rill.mid.y, rill.mid.z);
    geos.push(g2);
    const g3 = new THREE.CircleGeometry(1.7, 16);
    g3.rotateX(-Math.PI / 2);
    g3.translate(SANCTUARY_WATERFALL.bottomX, SANCTUARY_WATERFALL.bottomY + 0.04, SANCTUARY_WATERFALL.bottomZ);
    geos.push(g3);
    const merged = mergeGeometries(geos, false) as THREE.BufferGeometry;
    for (const g of geos) g.dispose();
    return merged;
  }, [rill]);
  const lipGeo = useMemo(() => {
    const geos: THREE.BufferGeometry[] = [];
    const parts: [number, number, number, number, number, number][] = [
      [0, 0, 0, 2.3, 0.5, 0.6],
      [-1.05, -0.12, 0.05, 0.5, 0.62, 0.72],
      [1.05, -0.12, 0.05, 0.5, 0.62, 0.72],
    ];
    for (const [px, py, pz, sx, sy, sz] of parts) {
      const g = new THREE.BoxGeometry(1, 1, 1);
      g.scale(sx, sy, sz);
      g.translate(px, py, pz);
      geos.push(g);
    }
    const merged = mergeGeometries(geos, false) as THREE.BufferGeometry;
    for (const g of geos) g.dispose();
    return merged;
  }, []);
  if (!flowTex) return null;
  return (
    <group>
      <mesh geometry={pools}>
        <meshBasicMaterial map={flowTex.pool} color="#BFE8E4" transparent opacity={0.92} />
      </mesh>
      <mesh position={[fall.mid.x, fall.mid.y, fall.mid.z]} quaternion={fall.quat}>
        <planeGeometry args={[2.0, fall.len]} />
        <meshBasicMaterial map={flowTex.fall} transparent opacity={0.95} side={THREE.DoubleSide} color="#E8F7F4" />
      </mesh>
      {!lowDetail && (
        <mesh position={[fall.mid.x + fall.out.x * 0.12, fall.mid.y, fall.mid.z + fall.out.z * 0.12]} quaternion={fall.quat}>
          <planeGeometry args={[2.4, fall.len]} />
          <meshBasicMaterial map={flowTex.fall2} transparent opacity={0.4} side={THREE.DoubleSide} color="#BFE8E4" depthWrite={false} />
        </mesh>
      )}
      {lipMat && !lowDetail ? <mesh geometry={lipGeo} material={lipMat} position={[lx, ly, lz]} quaternion={fall.lipQuat} /> : null}
      {foam && !lowDetail ? (
        <mesh geometry={foam}>
          <meshBasicMaterial vertexColors transparent opacity={0.6} depthWrite={false} />
        </mesh>
      ) : null}
    </group>
  );
}

/** Rock outcrops around the sanctuary cliff face and rim (one merged toon mesh). */
function CliffRocks() {
  const [mat, setMat] = useState<THREE.MeshToonMaterial | null>(null);
  useEffect(() => {
    let cancelled = false;
    loadV3Texture(new THREE.TextureLoader(), 'cliff_rock')
      .then((tex) => {
        if (cancelled) return;
        setMat(new THREE.MeshToonMaterial({ map: tex, gradientMap: makeGradientMap(), fog: true, color: new THREE.Color('#D8C8B4') }));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);
  const geo = useMemo(() => {
    const geos: THREE.BufferGeometry[] = [];
    const base = new THREE.IcosahedronGeometry(1, 0);
    const rnd = (() => {
      let s = 1337;
      return () => {
        s = (s * 1664525 + 1013904223) % 4294967296;
        return s / 4294967296;
      };
    })();
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + 0.12;
      const deg = ((a * 180) / Math.PI + 360) % 360;
      if (deg > 112 && deg < 190) continue;
      if (deg > 220 && deg < 251) continue;
      const r = 15.6 + rnd() * 0.9;
      const x = SANCTUARY.x + Math.cos(a) * r;
      const z = SANCTUARY.z + Math.sin(a) * r;
      const h = terrainHeight(x, z);
      const y = Math.min(SANCTUARY.y - 0.8, h + 0.5 + rnd() * 1.4);
      const g = nonIndexed(base);
      g.applyMatrix4(mat4(x, y, z, rnd() * 0.5, rnd() * 6.28, rnd() * 0.5, 0.55 + rnd() * 0.5, 0.6 + rnd() * 0.7, 0.55 + rnd() * 0.5));
      geos.push(g);
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.5;
      const deg = ((a * 180) / Math.PI + 360) % 360;
      if (deg > 112 && deg < 190) continue;
      if (deg > 220 && deg < 251) continue;
      const r = 13.9 + rnd() * 0.6;
      const x = SANCTUARY.x + Math.cos(a) * r;
      const z = SANCTUARY.z + Math.sin(a) * r;
      const g = nonIndexed(base);
      g.applyMatrix4(mat4(x, SANCTUARY.y - 0.2, z, rnd() * 0.4, rnd() * 6.28, rnd() * 0.4, 0.5 + rnd() * 0.4, 0.35 + rnd() * 0.25, 0.5 + rnd() * 0.4));
      geos.push(g);
    }
    const merged = mergeGeometries(geos, false);
    for (const g of geos) g.dispose();
    return merged;
  }, []);
  if (!mat || !geo) return null;
  return <mesh geometry={geo} material={mat} castShadow receiveShadow />;
}

function makeCrystalMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: sharedUniforms.uTime, uWoken: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec3 vWPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uWoken;
      varying vec3 vWPos;
      void main() {
        vec3 n = normalize(cross(dFdx(vWPos), dFdy(vWPos)));
        vec3 v = normalize(cameraPosition - vWPos);
        if (dot(n, v) < 0.0) n = -n;
        float diff = clamp(dot(n, normalize(vec3(0.42, 0.82, 0.4))), 0.0, 1.0);
        float rim = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.0);
        float pulse = 0.88 + 0.12 * sin(uTime * 2.2);
        vec3 deep = vec3(0.14, 0.46, 0.6);
        vec3 mid = vec3(0.42, 0.86, 0.9);
        vec3 hi = vec3(0.9, 0.99, 0.98);
        vec3 col = mix(deep, mid, diff);
        col = mix(col, hi, smoothstep(0.7, 0.98, diff) * 0.85);
        col += vec3(0.5, 0.9, 0.95) * rim * 0.6;
        col *= pulse * (0.92 + 0.3 * uWoken);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    fog: false,
  });
}

export function V3Sanctuary({ quality }: { quality: 'high' | 'medium' | 'low' }) {
  const lowDetail = quality === 'low';
  const crystal = useRef<THREE.Mesh>(null);
  const crystalSpark = useRef<THREE.Mesh>(null);
  const crystalHalo = useRef<THREE.Mesh>(null);
  const glow = useMemo(() => glowTexture(), []);
  const crystalGeo = useMemo(() => {
    const g = new THREE.OctahedronGeometry(0.5, 0);
    g.scale(1, 1.75, 1);
    return g;
  }, []);
  const crystalMat = useMemo(() => makeCrystalMaterial(), []);
  useFrame(({ camera }) => {
    const t = sharedUniforms.uTime.value * (1 - sharedUniforms.uReduced.value * 0.85);
    const woken = v2Runtime.sanctuaryWoken;
    crystalMat.uniforms.uWoken.value = woken ? 1 : 0;
    if (crystal.current) {
      crystal.current.rotation.y = t * 0.6;
      crystal.current.scale.setScalar(1 + Math.sin(t * 1.8) * 0.06 + (woken ? 0.22 : 0));
    }
    if (crystalSpark.current) {
      crystalSpark.current.quaternion.copy(camera.quaternion);
      const tw = Math.pow(Math.max(0, Math.sin(t * 1.9 + 0.6)), 6);
      const s = 0.5 + tw * 1.1 + (woken ? 0.3 : 0);
      crystalSpark.current.scale.set(s, s, 1);
      (crystalSpark.current.material as THREE.MeshBasicMaterial).opacity = 0.35 + tw * 0.65;
    }
    if (crystalHalo.current) {
      crystalHalo.current.rotation.y = Math.atan2(camera.position.x - SANCTUARY_ALTAR.x, camera.position.z - SANCTUARY_ALTAR.z);
      (crystalHalo.current.material as THREE.MeshBasicMaterial).opacity = (woken ? 0.6 : 0.42) + Math.sin(t * 1.9) * 0.06;
    }
  });
  const y = SANCTUARY.y;
  return (
    <group name="v3-sanctuary">
      <GlyphPlates />
      <SpringAndWaterfall lowDetail={lowDetail} />
      <Constellation />
      <CliffRocks />
      <mesh ref={crystal} geometry={crystalGeo} material={crystalMat} position={[SANCTUARY_ALTAR.x, y + 2.42, SANCTUARY_ALTAR.z]} />
      {!lowDetail ? (
        <mesh ref={crystalSpark} position={[SANCTUARY_ALTAR.x + 0.42, y + 3.42, SANCTUARY_ALTAR.z + 0.1]} renderOrder={6}>
          <planeGeometry args={[1.5, 1.5]} />
          <meshBasicMaterial map={glow} color="#EAFBFA" transparent opacity={0.8} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} fog={false} toneMapped={false} />
        </mesh>
      ) : null}
      {!lowDetail ? (
        <mesh ref={crystalHalo} position={[SANCTUARY_ALTAR.x, y + 2.42, SANCTUARY_ALTAR.z]} renderOrder={5}>
          <planeGeometry args={[3.4, 3.4]} />
          <meshBasicMaterial map={glow} color={ART.glowCyan} transparent opacity={0.42} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} fog={false} toneMapped={false} />
        </mesh>
      ) : null}
      <RuneBillboards kind="sprite" />
      {!lowDetail && <RuneBillboards kind="halo" />}
      {!lowDetail && <RuneHearts />}
    </group>
  );
}
