'use client';

import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { sharedUniforms } from '@/game/scene/shared';
import { v2Runtime } from '@/game/v2/state';
import {
  JOURNEY_TOWER,
  KINGDOM,
  KINGDOM_BANNERS,
  KINGDOM_GATE,
  KINGDOM_PAVILIONS,
  KINGDOM_STANDARD,
  KINGDOM_TORCHES,
  kingdomPropY,
  type PavilionDef,
} from '@/game/world/kingdom/layout';
import { V3_FOG, V3_FOG_DENSITY } from './V3Terrain';
import { glowTexture } from './runeVfx';
/** The three pavilion miniatures are only ever seen up close — the module loads when the traveler reaches the Kingdom. */
const Dioramas = lazy(() => import('./dioramas').then((m) => ({ default: m.Dioramas })));

const BANNER_POLE_TOP = 4.8;
const STANDARD_TOP = 8.44;
const BEACON_Y = 46.9;

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000) / 1000;
}

function makeBannerAtlas(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const px = (x: number, y: number, w: number, h: number, col: string) => {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w, h);
  };
  const cells: { field: string; fieldDark: string; fieldHi: string; trim: string; trimHi: string; emblem: 'star' | 'chevron' | 'compass' | 'moon' }[] = [
    { field: '#B5533C', fieldDark: '#8A2E2A', fieldHi: '#C26C47', trim: '#F2C14E', trimHi: '#FFE9B0', emblem: 'star' },
    { field: '#2E6F6E', fieldDark: '#1E5F6E', fieldHi: '#3B898F', trim: '#F2C14E', trimHi: '#FFE9B0', emblem: 'chevron' },
    { field: '#D49A3A', fieldDark: '#A8742A', fieldHi: '#E7B455', trim: '#2E6F6E', trimHi: '#9FE3D8', emblem: 'compass' },
    { field: '#2A2F5E', fieldDark: '#1E2246', fieldHi: '#3A4180', trim: '#F2C14E', trimHi: '#FFE9B0', emblem: 'moon' },
  ];
  cells.forEach((cell, ci) => {
    const ox = ci * 32;
    px(ox, 0, 32, 64, cell.field);
    // vertical cloth folds
    for (let x = 0; x < 32; x++) {
      if (x % 8 === 2) px(ox + x, 0, 1, 64, cell.fieldHi);
      if (x % 8 === 6) px(ox + x, 0, 1, 64, cell.fieldDark);
    }
    // gold border
    px(ox, 0, 32, 2, cell.trim);
    px(ox, 0, 2, 64, cell.trim);
    px(ox + 30, 0, 2, 64, cell.trim);
    px(ox + 2, 0, 1, 64, cell.trimHi);
    px(ox, 0, 32, 1, cell.trimHi);
    // bottom fringe
    for (let x = 0; x < 32; x++) {
      px(ox + x, 61, 1, 3, x % 4 < 2 ? cell.trim : cell.fieldDark);
    }
    px(ox, 58, 32, 2, cell.trim);
    px(ox + 2, 59, 28, 1, cell.fieldDark);
    // emblem
    const cx = ox + 16;
    const cy = 28;
    if (cell.emblem === 'star') {
      px(cx - 1, cy - 11, 2, 22, cell.trim);
      px(cx - 11, cy - 1, 22, 2, cell.trim);
      for (let k = -5; k <= 5; k++) {
        px(cx + k, cy - 1 - Math.round(Math.abs(k) * 0.9), 1, 2, cell.trim);
        px(cx + k, cy + Math.round(Math.abs(k) * 0.9), 1, 2, cell.trim);
      }
      px(cx - 4, cy - 4, 8, 8, cell.trim);
      px(cx - 3, cy - 3, 6, 6, cell.trimHi);
      px(cx - 2, cy - 2, 4, 4, cell.field);
      px(cx - 1, cy - 1, 2, 2, cell.trimHi);
    } else if (cell.emblem === 'chevron') {
      for (let k = 0; k < 3; k++) {
        const yy = cy - 8 + k * 7;
        for (let i = 0; i < 9; i++) {
          px(cx - 9 + i, yy + Math.round(i * 0.55), 2, 2, cell.trim);
          px(cx + 8 - i, yy + Math.round(i * 0.55), 2, 2, cell.trim);
        }
      }
      px(cx - 2, cy - 12, 4, 4, cell.trimHi);
      px(cx - 1, cy - 11, 2, 2, cell.trim);
    } else if (cell.emblem === 'compass') {
      // eight-point compass: long cardinal rays, short diagonal rays, ring and hub
      for (let k = 1; k <= 12; k++) {
        const th = Math.max(1, 3 - Math.floor(k / 4));
        px(cx - th - 1, cy - k, th * 2 + 1, 1, cell.trim);
        px(cx - th - 1, cy + k, th * 2 + 1, 1, cell.trim);
        px(cx - k, cy - th - 1, 1, th * 2 + 1, cell.trim);
        px(cx + k, cy - th - 1, 1, th * 2 + 1, cell.trim);
      }
      for (let k = 1; k <= 6; k++) {
        px(cx - k, cy - k, 1, 1, cell.trimHi);
        px(cx + k, cy - k, 1, 1, cell.trimHi);
        px(cx - k, cy + k, 1, 1, cell.trimHi);
        px(cx + k, cy + k, 1, 1, cell.trimHi);
      }
      for (let a = 0; a < 24; a++) {
        const ang = (a / 24) * Math.PI * 2;
        px(cx + Math.round(Math.cos(ang) * 10), cy + Math.round(Math.sin(ang) * 10), 1, 1, cell.fieldDark);
      }
      px(cx - 2, cy - 2, 4, 4, cell.trimHi);
      px(cx - 1, cy - 1, 2, 2, cell.field);
    } else {
      // crescent moon with a small star field
      for (let y = -8; y <= 8; y++) {
        for (let x = -8; x <= 8; x++) {
          const d1 = Math.hypot(x, y);
          const d2 = Math.hypot(x - 4, y + 2);
          if (d1 <= 8.2 && d2 > 6.6) {
            px(cx + x, cy + y, 1, 1, d1 > 6.6 ? cell.trimHi : y < 0 ? '#FFF3C4' : cell.trim);
          }
        }
      }
      for (const [sx, sy] of [[7, -8], [8, -2], [5, 6], [9, 4]] as [number, number][]) {
        px(cx + sx, cy + sy, 2, 2, cell.trimHi);
      }
      px(cx - 1, cy - 2, 2, 2, cell.fieldHi);
    }
  });
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

interface BannerSpec {
  id: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
  w: number;
  h: number;
  x0: number;
  top: number;
  cell: number;
  delay: number;
  phase: number;
}

function bannerSpecs(): BannerSpec[] {
  const out: BannerSpec[] = KINGDOM_BANNERS.map((b) => ({
    id: b.id,
    x: b.x,
    y: kingdomPropY(b.x, b.z),
    z: b.z,
    rotY: b.rotY,
    w: b.w,
    h: b.h,
    x0: 0.05,
    top: BANNER_POLE_TOP,
    cell: b.cell,
    delay: b.delay,
    phase: hashStr(b.id) * 6.28,
  }));
  const sy = kingdomPropY(KINGDOM_STANDARD.x, KINGDOM_STANDARD.z);
  out.push({
    id: 'standard',
    x: KINGDOM_STANDARD.x,
    y: sy,
    z: KINGDOM_STANDARD.z,
    rotY: KINGDOM_STANDARD.rotY,
    w: KINGDOM_STANDARD.w,
    h: KINGDOM_STANDARD.h,
    x0: 0.1,
    top: STANDARD_TOP,
    cell: KINGDOM_STANDARD.cell,
    delay: KINGDOM_STANDARD.delay,
    phase: 1.3,
  });
  return out;
}

/** All kingdom banners (13 poles + the central standard) in one draw call, rippling in the wind and snapping in a gust. */
function Banners() {
  const built = useMemo(() => {
    const specs = bannerSpecs();
    const pos: number[] = [];
    const uv: number[] = [];
    const pole: number[] = [];
    const rot: number[] = [];
    const cloth: number[] = [];
    const delay: number[] = [];
    const cell: number[] = [];
    const phase: number[] = [];
    const idx: number[] = [];
    specs.forEach((b, i) => {
      const o = i * 4;
      const corners: [number, number, number, number][] = [
        [0, 0, b.x0, b.top],
        [1, 0, b.x0 + b.w, b.top],
        [1, 1, b.x0 + b.w, b.top - b.h],
        [0, 1, b.x0, b.top - b.h],
      ];
      for (const [u, v, lx, ly] of corners) {
        pos.push(lx, ly, 0);
        uv.push(u, v);
        pole.push(b.x, b.y, b.z);
        rot.push(b.rotY);
        cloth.push(u * b.w, v * b.h);
        delay.push(b.delay);
        cell.push(b.cell);
        phase.push(b.phase);
      }
      idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute('aPole', new THREE.Float32BufferAttribute(pole, 3));
    geo.setAttribute('aRot', new THREE.Float32BufferAttribute(rot, 1));
    geo.setAttribute('aCloth', new THREE.Float32BufferAttribute(cloth, 2));
    geo.setAttribute('aDelay', new THREE.Float32BufferAttribute(delay, 1));
    geo.setAttribute('aCell', new THREE.Float32BufferAttribute(cell, 1));
    geo.setAttribute('aPhase', new THREE.Float32BufferAttribute(phase, 1));
    geo.setIndex(idx);
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(KINGDOM.x, KINGDOM.y + 4, KINGDOM.z), 26);
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: sharedUniforms.uTime,
        uReduced: sharedUniforms.uReduced,
        uGustAt: { value: -100 },
        uMap: { value: makeBannerAtlas() },
        uFogColor: { value: V3_FOG.color },
        uFogDensity: { value: V3_FOG_DENSITY },
      },
      vertexShader: /* glsl */ `
        attribute vec3 aPole;
        attribute float aRot;
        attribute vec2 aCloth;
        attribute float aDelay;
        attribute float aCell;
        attribute float aPhase;
        uniform float uTime;
        uniform float uGustAt;
        uniform float uReduced;
        varying vec2 vUv;
        varying float vCell;
        varying float vShade;
        varying float vGust;
        varying vec3 vWorld;
        void main() {
          vUv = uv;
          vCell = aCell;
          float t = uTime * (1.0 - uReduced * 0.85);
          float u = aCloth.x;
          float v = aCloth.y;
          float k = clamp(u / 1.0, 0.0, 1.0);
          float ph = t * 2.6 - u * 3.4 + v * 0.9 + aPhase;
          float wave = sin(ph) * 0.13 * k + sin(ph * 1.7 + 1.3) * 0.045 * k;
          float g = uTime - uGustAt - aDelay;
          float gust = 0.0;
          if (g > 0.0 && g < 2.4) {
            float env = exp(-g * 1.7) * smoothstep(0.0, 0.1, g);
            gust = env * (0.6 + 0.4 * sin(g * 13.0 - u * 4.2 + aPhase));
          }
          float lift = gust * 0.62 + sin(t * 1.3 + aPhase) * 0.05;
          float a = lift * k;
          float lx = position.x;
          float ly = position.y + v * (1.0 - cos(a));
          float lz = wave + v * sin(a) + gust * 0.3 * k;
          float c = cos(aRot);
          float s = sin(aRot);
          vec3 wp = aPole + vec3(lx * c + lz * s, ly, -lx * s + lz * c);
          vWorld = wp;
          vShade = 0.84 + 0.16 * sin(ph + 0.6) + gust * 0.22 - 0.08 * (v / 3.0);
          vGust = gust;
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform vec3 uFogColor;
        uniform float uFogDensity;
        varying vec2 vUv;
        varying float vCell;
        varying float vShade;
        varying float vGust;
        varying vec3 vWorld;
        void main() {
          vec2 cuv = vec2((vUv.x + vCell) * 0.25, vUv.y);
          vec4 t = texture2D(uMap, cuv);
          if (t.a < 0.4) discard;
          vec3 col = t.rgb * vShade;
          col += vec3(1.0, 0.86, 0.55) * vGust * 0.2;
          float fogF = 1.0 - exp(-pow(distance(vWorld, cameraPosition) * uFogDensity, 2.0));
          col = mix(col, uFogColor, fogF);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      side: THREE.DoubleSide,
      fog: false,
    });
    return { geo, mat };
  }, []);
  useFrame(() => {
    built.mat.uniforms.uGustAt.value = v2Runtime.bannerGustAt;
  });
  return <mesh geometry={built.geo} material={built.mat} frustumCulled={false} />;
}

function makeFlameTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 48;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(16, 34, 1, 16, 30, 22);
  g.addColorStop(0, 'rgba(255,250,220,1)');
  g.addColorStop(0.22, 'rgba(255,224,138,0.95)');
  g.addColorStop(0.5, 'rgba(255,150,60,0.72)');
  g.addColorStop(0.8, 'rgba(230,90,40,0.28)');
  g.addColorStop(1, 'rgba(180,50,30,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(16, 2);
  ctx.bezierCurveTo(24, 16, 29, 28, 26, 38);
  ctx.bezierCurveTo(23, 46, 9, 46, 6, 38);
  ctx.bezierCurveTo(3, 28, 10, 18, 16, 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

function flameSpots(): { x: number; y: number; z: number; s: number }[] {
  const out: { x: number; y: number; z: number; s: number }[] = [];
  for (const [x, z] of KINGDOM_TORCHES) out.push({ x, y: kingdomPropY(x, z) + 1.86, z, s: 1 });
  out.push({ x: KINGDOM_GATE.x - 2.6, y: KINGDOM.y + 3.26, z: KINGDOM_GATE.z + 1.46, s: 1.05 });
  out.push({ x: KINGDOM_GATE.x + 2.6, y: KINGDOM.y + 3.26, z: KINGDOM_GATE.z + 1.46, s: 1.05 });
  const lx = 27.8 + 1.55 * Math.sin(2.61);
  const lz = -49.8 + 1.55 * Math.cos(2.61);
  out.push({ x: lx, y: KINGDOM.y + 1.3, z: lz, s: 1.35 });
  return out;
}

/** Torch, gate-bowl and brazier flames as additive billboards (one draw call). */
function Flames() {
  const built = useMemo(() => {
    const spots = flameSpots();
    const pos: number[] = [];
    const uv: number[] = [];
    const at: number[] = [];
    const phase: number[] = [];
    const size: number[] = [];
    const alpha: number[] = [];
    const idx: number[] = [];
    let q = 0;
    const quad = (x: number, y: number, z: number, w: number, h: number, ph: number, a: number) => {
      const o = q * 4;
      for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        pos.push(0, 0, 0);
        uv.push(u, v);
        at.push(x, y, z);
        phase.push(ph);
        size.push(w, h);
        alpha.push(a);
      }
      idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
      q++;
    };
    spots.forEach((s, i) => {
      const ph = i * 1.7 + 0.4;
      quad(s.x, s.y + 0.36 * s.s, s.z, 0.78 * s.s, 1.2 * s.s, ph, 1);
      quad(s.x, s.y + 0.44 * s.s, s.z, 2.2 * s.s, 2.4 * s.s, ph + 2.1, 0.4);
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute('aAt', new THREE.Float32BufferAttribute(at, 3));
    geo.setAttribute('aPhase', new THREE.Float32BufferAttribute(phase, 1));
    geo.setAttribute('aSize', new THREE.Float32BufferAttribute(size, 2));
    geo.setAttribute('aAlpha', new THREE.Float32BufferAttribute(alpha, 1));
    geo.setIndex(idx);
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(KINGDOM.x, KINGDOM.y + 3, KINGDOM.z), 24);
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: sharedUniforms.uTime, uMap: { value: makeFlameTexture() } },
      vertexShader: /* glsl */ `
        attribute vec3 aAt;
        attribute float aPhase;
        attribute vec2 aSize;
        attribute float aAlpha;
        uniform float uTime;
        varying vec2 vUv;
        varying float vAlpha;
        void main() {
          vUv = uv;
          float t = uTime;
          vec3 c = aAt;
          c.y += sin(t * 9.0 + aPhase) * 0.035;
          c.x += sin(t * 5.3 + aPhase * 1.7) * 0.03;
          vec3 toCam = normalize(cameraPosition - c);
          vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), toCam));
          float flick = 1.0 + sin(t * 11.0 + aPhase) * 0.08 + sin(t * 17.0 + aPhase * 2.3) * 0.05;
          vec2 sz = aSize * vec2(1.0, flick);
          vec3 wp = c + right * (position.x - 0.5) * sz.x + vec3(0.0, 1.0, 0.0) * (position.y - 0.5) * sz.y;
          vAlpha = aAlpha * (0.86 + 0.14 * sin(t * 13.0 + aPhase * 3.1));
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        varying vec2 vUv;
        varying float vAlpha;
        void main() {
          vec4 t = texture2D(uMap, vUv);
          gl_FragColor = vec4(t.rgb * 1.25, t.a * vAlpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      toneMapped: false,
    });
    return { geo, mat };
  }, []);
  return <mesh geometry={built.geo} material={built.mat} renderOrder={5} frustumCulled={false} />;
}

/** Journey Tower beacon: glowing lantern, pulsing halo and two sweeping beams. */
function Beacon() {
  const halo = useRef<THREE.Mesh>(null);
  const beam = useRef<THREE.Group>(null);
  const glow = useMemo(() => glowTexture(), []);
  const beamMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uTime: sharedUniforms.uTime, uColor: { value: new THREE.Color('#FFE2A0') } },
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
          varying vec2 vUv;
          varying vec3 vN;
          varying vec3 vV;
          void main() {
            float along = vUv.y;
            float fade = smoothstep(0.0, 0.06, along) * pow(1.0 - along, 1.6);
            float facing = abs(dot(normalize(vN), normalize(vV)));
            float core = pow(facing, 1.4);
            float sweep = 0.72 + 0.28 * sin(uTime * 0.9 + along * 12.0);
            float a = fade * core * sweep * 0.26;
            gl_FragColor = vec4(uColor * (0.8 + 0.4 * core), a);
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        fog: false,
      }),
    [],
  );
  const beamGeo = useMemo(() => {
    const geos: THREE.BufferGeometry[] = [];
    for (const a of [0, Math.PI]) {
      const g = new THREE.CylinderGeometry(0.35, 3.4, 62, 10, 1, true);
      g.rotateZ(-Math.PI / 2);
      g.rotateY(a);
      geos.push(g);
    }
    const merged = mergeGeometries(geos, false) as THREE.BufferGeometry;
    for (const g of geos) g.dispose();
    return merged;
  }, []);
  useFrame(({ camera }, delta) => {
    const t = sharedUniforms.uTime.value;
    if (beam.current) beam.current.rotation.y += Math.min(delta, 0.1) * 0.34;
    if (halo.current) {
      halo.current.quaternion.copy(camera.quaternion);
      const m = halo.current.material as THREE.MeshBasicMaterial;
      m.opacity = 0.24 + 0.07 * Math.sin(t * 1.6);
      const s = 1 + 0.06 * Math.sin(t * 1.6);
      halo.current.scale.set(s, s, 1);
    }
  });
  return (
    <group position={[JOURNEY_TOWER.x, BEACON_Y, JOURNEY_TOWER.z]}>
      <mesh>
        <icosahedronGeometry args={[1.55, 1]} />
        <meshBasicMaterial color="#FFE9A8" fog={false} />
      </mesh>
      <mesh ref={halo} renderOrder={4}>
        <planeGeometry args={[11, 11]} />
        <meshBasicMaterial map={glow} color="#FFD98A" transparent opacity={0.4} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} toneMapped={false} />
      </mesh>
      <group ref={beam} rotation={[0.05, 0.6, 0]}>
        <mesh geometry={beamGeo} material={beamMat} renderOrder={4} />
      </group>
    </group>
  );
}

export interface V3KingdomProps {
  quality: 'high' | 'medium' | 'low';
  doorRefs: { left: React.RefObject<THREE.Group | null>; right: React.RefObject<THREE.Group | null> };
}

/** Project Kingdom life: banners + gust, great doors, pop-up dioramas, torches and the Journey Tower beacon. */
export function V3Kingdom({ doorRefs }: V3KingdomProps) {
  const open = useRef(0);
  const [near, setNear] = useState(false);
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const rt = v2Runtime;
    const d = Math.hypot(rt.x - KINGDOM_GATE.x, rt.z - KINGDOM_GATE.z);
    const want = d < 8.6 || rt.district === 'kingdom' ? 1 : 0;
    open.current += (want - open.current) * Math.min(1, dt * 2.8);
    const a = open.current * 1.72;
    const l = doorRefs.left.current;
    const r = doorRefs.right.current;
    if (l) l.rotation.y = a;
    if (r) r.rotation.y = Math.PI - a;
  });
  useEffect(() => {
    if (near) return;
    const check = () => {
      const rt = v2Runtime;
      if (rt.district === 'kingdom' || rt.district === 'bridge' || rt.heroShot === 'kingdom' || Math.hypot(rt.x - KINGDOM.x, rt.z - KINGDOM.z) < 30) {
        setNear(true);
      }
    };
    const id = window.setInterval(check, 400);
    return () => window.clearInterval(id);
  }, [near]);
  return (
    <group name="v3-kingdom">
      <Banners />
      <Flames />
      <Beacon />
      {near && (
        <Suspense fallback={null}>
          <Dioramas />
        </Suspense>
      )}
    </group>
  );
}
