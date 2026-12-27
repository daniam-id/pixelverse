'use client';

import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SUN_DIRECTION } from '@/game/scene/shared';
import type { PointLightDef } from '@/game/scene/Lighting';
import {
  GREEN_CENTER,
  KINGDOM_CENTER,
  KINGDOM_Y,
  PATHS,
  PATH_SAMPLES,
  SANCTUARY_CENTER,
  SANCTUARY_RADIUS,
  SANCTUARY_Y,
  buildRibbonGeometry,
  buildTerrainGeometry,
  nearestStream,
  terrainNormal,
} from '@/game/world/terrain';
import { KINGDOM_COURTYARD, KINGDOM_TERRACE } from '@/game/world/kingdom/layout';
import { sharedUniforms } from '@/game/scene/shared';
import { loadV3Texture } from './V3Set';

const MAX_GROUND_LIGHTS = 16;
export const V3_FOG_COLOR = '#F2BE94';
export const V3_FOG_DENSITY = 0.006;
/** Shared fog colour: warm golden hour in the village, cooled toward blue hour in the sanctuary. */
export const V3_FOG = { color: new THREE.Color(V3_FOG_COLOR) };

const GROUND_FRAG_COMMON = /* glsl */ `
uniform vec3 uSunDir;
uniform vec3 uFogColor;
uniform float uFogDensity;
uniform vec3 uLightPos[${MAX_GROUND_LIGHTS}];
uniform vec3 uLightCol[${MAX_GROUND_LIGHTS}];
uniform float uLightRad[${MAX_GROUND_LIGHTS}];
uniform int uLightCount;
uniform float uTime;
varying vec3 vWPos;
varying vec3 vWNormal;
varying vec3 vCol;

float pvHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float pvNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(pvHash(i), pvHash(i + vec2(1.0, 0.0)), u.x), mix(pvHash(i + vec2(0.0, 1.0)), pvHash(i + vec2(1.0, 1.0)), u.x), u.y);
}

vec3 pvGroundVar(vec3 base) {
  float n1 = pvNoise(vWPos.xz * 0.085);
  float n2 = pvNoise(vWPos.xz * 0.29 + 7.3);
  float v = 0.95 + n1 * 0.09 + (n2 - 0.5) * 0.05;
  return base * vec3(v, v * (0.99 + n1 * 0.02), v * (0.97 + n1 * 0.04));
}

vec3 pvGroundLight(vec3 base) {
  vec3 n = normalize(vWNormal);
  float ndl = dot(n, uSunDir);
  vec2 sunAz = normalize(uSunDir.xz);
  float side = clamp(dot(vWPos.xz, sunAz) * 0.045, -0.14, 0.14);
  float lit = clamp(0.56 + (ndl - 0.374) * 1.45 + side, 0.0, 1.0);
  vec3 shade = lit < 0.5
    ? mix(vec3(0.44, 0.44, 0.7), vec3(0.78, 0.76, 0.8), lit * 2.0)
    : mix(vec3(0.78, 0.76, 0.8), vec3(0.96, 0.95, 0.9), (lit - 0.5) * 2.0);
  vec3 col = base * vCol * shade;
  for (int i = 0; i < ${MAX_GROUND_LIGHTS}; i++) {
    if (i >= uLightCount) break;
    float d = distance(vWPos, uLightPos[i]);
    float a = max(0.0, 1.0 - d / uLightRad[i]);
    col += uLightCol[i] * (a * a) * 0.12;
  }
  float fogF = 1.0 - exp(-pow(distance(vWPos, cameraPosition) * uFogDensity, 2.0));
  return mix(col, uFogColor, fogF);
}
`;

function groundUniforms(lights: PointLightDef[]) {
  const pos: THREE.Vector3[] = [];
  const col: THREE.Color[] = [];
  const rad: number[] = [];
  for (let i = 0; i < MAX_GROUND_LIGHTS; i++) {
    const l = lights[i];
    pos.push(new THREE.Vector3(l?.x ?? 0, l?.y ?? -100, l?.z ?? 0));
    col.push(new THREE.Color(l?.color ?? '#FFB45A').multiplyScalar((l?.intensity ?? 9) / 15));
    rad.push(l?.distance ?? 9);
  }
  return {
    uSunDir: { value: SUN_DIRECTION.clone() },
    uFogColor: { value: V3_FOG.color },
    uFogDensity: { value: V3_FOG_DENSITY },
    uLightPos: { value: pos },
    uLightCol: { value: col },
    uLightRad: { value: rad },
    uLightCount: { value: Math.min(lights.length, MAX_GROUND_LIGHTS) },
    uTime: sharedUniforms.uTime,
  };
}

function whiteColors(geo: THREE.BufferGeometry): void {
  const n = geo.getAttribute('position').count;
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
}

function cliffNoise(a: number, y: number): number {
  return 0.5 + 0.5 * Math.sin(a * 3.1 + Math.sin(y * 0.42 + a * 1.3) * 1.7) * Math.cos(y * 0.27 + a * 0.6);
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function V3Terrain({ lights }: { lights: PointLightDef[] }) {
  const [tex, setTex] = useState<Record<string, THREE.Texture> | null>(null);

  useEffect(() => {
    let cancelled = false;
    const loader = new THREE.TextureLoader();
    const names = ['grass', 'dirt_path', 'cobblestone', 'cliff_rock', 'bank', 'water', 'courtyard'];
    Promise.all(names.map((n) => loadV3Texture(loader, n).then((t) => [n, t] as const)))
      .then((entries) => {
        if (!cancelled) setTex(Object.fromEntries(entries));
      })
      .catch((err) => console.error('[v3] ground texture load failed', err));
    return () => {
      cancelled = true;
    };
  }, []);

  const terrainGeo = useMemo(() => {
    const geo = buildTerrainGeometry(1).geometry;
    const pos = geo.getAttribute('position') as THREE.BufferAttribute;
    const bank = new Float32Array(pos.count);
    const stream = new Float32Array(pos.count);
    const cliff = new Float32Array(pos.count);
    const cliffC = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const d = nearestStream(pos.getX(i), pos.getZ(i)).dist;
      bank[i] = 1 - Math.min(1, Math.max(0, (d - 1.0) / 1.6));
      stream[i] = 1 - Math.min(1, Math.max(0, (d - 0.35) / 0.75));
    }
    // The shared terrain masks mark everything east of x = 35 (or north of z = -43) as cliff rock; the
    // sanctuary and kingdom plateau tops are grass with paved terraces, so restore their masks here
    // (flat top only — the steep cliff rings stay rock and get the rock-strata shader below).
    const mask = geo.getAttribute('aMask') as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const sd = Math.hypot(x - SANCTUARY_CENTER.x, z - SANCTUARY_CENTER.z);
      const sCliff =
        clamp01((17.8 - sd) / 1.2) * clamp01((sd - 12.2) / 1.2) * clamp01((SANCTUARY_Y - 0.3 - y) / 0.9) * clamp01((y - 0.8) / 1.2);
      const kd = Math.hypot(x - KINGDOM_CENTER.x, z - KINGDOM_CENTER.z);
      const kCliff =
        clamp01((25.4 - kd) / 1.6) * clamp01((kd - 16.0) / 1.4) * clamp01((KINGDOM_Y - 0.3 - y) / 0.9) * clamp01((y - 0.8) / 1.2);
      const useK = kCliff > sCliff;
      const w = useK ? kCliff : sCliff;
      cliff[i] = w;
      if (useK) {
        cliffC[i * 3] = KINGDOM_CENTER.x;
        cliffC[i * 3 + 1] = KINGDOM_CENTER.z;
        cliffC[i * 3 + 2] = KINGDOM_Y;
      } else {
        cliffC[i * 3] = SANCTUARY_CENTER.x;
        cliffC[i * 3 + 1] = SANCTUARY_CENTER.z;
        cliffC[i * 3 + 2] = SANCTUARY_Y;
      }
      if (w > 0.02) {
        // pull the cliff face inward so the stair and bridge hug rock instead of a smooth green wall
        const cx = useK ? KINGDOM_CENTER.x : SANCTUARY_CENTER.x;
        const cz = useK ? KINGDOM_CENTER.z : SANCTUARY_CENTER.z;
        const ang = Math.atan2(z - cz, x - cx);
        const n = cliffNoise(ang, y);
        const r = (useK ? kd : sd) - (0.35 + 0.75 * n) * w;
        pos.setX(i, cx + Math.cos(ang) * r);
        pos.setZ(i, cz + Math.sin(ang) * r);
      }
      const nrm = terrainNormal(x, z, 0.5);
      if (sd < SANCTUARY_RADIUS - 0.6 && y > SANCTUARY_Y - 1.4 && nrm.y > 0.72) {
        const t = clamp01((sd - 9.2) / 1.0);
        const cob = 1 - t * t * (3 - 2 * t);
        mask.setXYZW(i, 1 - cob, 0, cob, 0);
      } else if (kd < 17.6 && y > KINGDOM_Y - 1.4 && nrm.y > 0.72) {
        mask.setXYZW(i, 1, 0, 0, 0);
      } else if (w > 0.05) {
        mask.setXYZW(i, 0, 0, 0, 1);
      }
    }
    mask.needsUpdate = true;
    pos.needsUpdate = true;
    geo.setAttribute('aBank', new THREE.BufferAttribute(bank, 1));
    geo.setAttribute('aStream', new THREE.BufferAttribute(stream, 1));
    geo.setAttribute('aCliff', new THREE.BufferAttribute(cliff, 1));
    geo.setAttribute('aCliffC', new THREE.BufferAttribute(cliffC, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);

  const terrainMat = useMemo(() => {
    if (!tex) return null;
    const mat = new THREE.ShaderMaterial({
      vertexColors: true,
      uniforms: {
        ...groundUniforms(lights),
        uGrass: { value: tex.grass },
        uDirt: { value: tex.dirt_path },
        uCobble: { value: tex.cobblestone },
        uRock: { value: tex.cliff_rock },
        uBank: { value: tex.bank },
        uWater: { value: tex.water },
      },
      vertexShader: /* glsl */ `
        attribute vec4 aMask;
        attribute float aBank;
        attribute float aStream;
        attribute float aCliff;
        attribute vec3 aCliffC;
        varying vec4 vMask;
        varying float vBank;
        varying float vStream;
        varying float vCliff;
        varying vec3 vCliffC;
        varying vec3 vWPos;
        varying vec3 vWNormal;
        varying vec3 vCol;
        void main() {
          vMask = aMask;
          vBank = aBank;
          vStream = aStream;
          vCliff = aCliff;
          vCliffC = aCliffC;
          vCol = color;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWPos = wp.xyz;
          vWNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uGrass;
        uniform sampler2D uDirt;
        uniform sampler2D uCobble;
        uniform sampler2D uRock;
        uniform sampler2D uBank;
        uniform sampler2D uWater;
        varying vec4 vMask;
        varying float vBank;
        varying float vStream;
        varying float vCliff;
        varying vec3 vCliffC;
        ${GROUND_FRAG_COMMON}
        void main() {
          vec2 pvPix = (floor(vWPos.xz * 32.0) + 0.5) / 64.0;
          vec2 pvPix4 = (floor(vWPos.xz * 32.0) + 0.5) / 128.0;
          vec3 tGrass = texture2D(uGrass, pvPix4).rgb;
          vec3 tDirt = texture2D(uDirt, pvPix4).rgb;
          vec3 tCobble = texture2D(uCobble, pvPix4).rgb;
          vec3 tRockTop = texture2D(uRock, pvPix).rgb;
          vec2 pvSide = (floor(vec2(vWPos.x + vWPos.z, vWPos.y) * 32.0) + 0.5) / 64.0;
          vec3 tRockSide = texture2D(uRock, pvSide).rgb;
          float sideMix = smoothstep(0.45, 0.8, 1.0 - abs(vWNormal.y));
          vec3 tRock = mix(tRockTop, tRockSide, sideMix);
          vec3 tBank = texture2D(uBank, pvPix4).rgb;
          vec3 base = tGrass * vMask.x + tDirt * vMask.y + tCobble * vMask.z + tRock * vMask.w;
          base = mix(base, tBank, vBank);
          // plateau cliffs: cylindrical rock strata with crevices and mossy ledges (sanctuary + kingdom)
          if (vCliff > 0.01) {
            float ang = atan(vWPos.z - vCliffC.y, vWPos.x - vCliffC.x);
            vec2 cuv = vec2(ang * 15.0 / 2.0, vWPos.y / 2.0);
            vec2 cpix = (floor(cuv * 32.0) + 0.5) / 64.0;
            vec3 rock = texture2D(uRock, cpix).rgb;
            // crisp stepped strata: thin warped ledges with a lit lip and a dark seam
            float outcrop = pvNoise(vec2(ang * 1.6, vWPos.y * 0.16) + 3.7);
            float buttress = pvNoise(vec2(ang * 3.3, 1.1));
            float warp = (pvNoise(vec2(ang * 2.2, 1.7)) - 0.5) * 2.4 + (pvNoise(vec2(ang * 6.0, 4.3)) - 0.5) * 0.7 + (outcrop - 0.5) * 1.6;
            float by = vWPos.y * 1.55 + warp;
            float band = floor(by);
            float bf = fract(by);
            rock *= 0.82 + 0.26 * pvNoise(vec2(band * 2.3, 5.1));
            // every fourth ledge is a deeper shelf with a heavier shadow
            float major = floor(by / 4.0);
            rock *= 0.88 + 0.2 * pvNoise(vec2(major * 1.9, 2.3));
            rock *= mix(0.72, 1.0, smoothstep(0.0, 0.12, bf));
            rock = mix(rock, rock * 1.2, smoothstep(0.8, 0.9, bf) * (1.0 - smoothstep(0.9, 0.98, bf)));
            // sparse vertical cracks, staggered per band
            float jf = fract(ang * 5.0 + band * 0.37);
            float joint = smoothstep(0.0, 0.014, jf) * (1.0 - smoothstep(0.014, 0.03, jf));
            joint *= step(0.42, pvNoise(vec2(band * 3.1, 7.7)));
            rock *= mix(0.66, 1.0, joint);
            // buttress shading, a darker base and mossy patches on the face
            rock *= 0.84 + 0.26 * buttress;
            rock *= mix(0.8, 1.06, smoothstep(vCliffC.z - 11.5, vCliffC.z, vWPos.y));
            float mossN = smoothstep(0.62, 0.84, pvNoise(vec2(ang * 4.2, vWPos.y * 0.55) + 9.0));
            rock = mix(rock, texture2D(uGrass, cpix).rgb * 0.82, mossN * 0.4);
            float ledge = smoothstep(0.5, 0.8, vWNormal.y);
            vec3 mossy = mix(rock, texture2D(uGrass, cpix).rgb * 0.92, 0.6);
            rock = mix(rock, mossy, ledge * 0.85);
            base = mix(base, rock, vCliff);
          }
          // stream: soft banks, depth gradient, moving ripples, edge foam and glints
          float wm = smoothstep(0.22, 0.86, vStream);
          vec2 flow = normalize(vec2(-0.55, 0.83));
          vec2 wpos = vWPos.xz - flow * uTime * 1.15;
          vec2 wuv = (floor(wpos * 16.0) + 0.5) / 32.0;
          vec3 tWater = texture2D(uWater, wuv).rgb;
          vec2 wuv2 = (floor((wpos * 1.7 + vec2(3.1, 1.7)) * 16.0) + 0.5) / 32.0;
          vec3 tWater2 = texture2D(uWater, wuv2).rgb;
          float depth = smoothstep(0.55, 1.0, vStream);
          vec3 deep = mix(tWater, tWater2, 0.35) * mix(0.62, 0.9, depth);
          deep = mix(deep, vec3(0.12, 0.3, 0.36), (1.0 - depth) * 0.45);
          float edgeFoam = smoothstep(0.3, 0.55, vStream) * (1.0 - smoothstep(0.6, 0.86, vStream));
          float ripple = smoothstep(0.72, 0.9, pvNoise(wpos * 1.3 + vec2(0.0, uTime * 0.6)));
          float streak = smoothstep(0.78, 0.92, pvNoise(vec2(wpos.x * 2.6 + wpos.y * 0.4, wpos.y * 0.7 - uTime * 0.9)));
          float glint = smoothstep(0.86, 0.96, pvNoise(wpos * 3.1 + vec2(uTime * 0.5, 0.0))) * depth;
          deep = mix(deep, vec3(0.85, 0.95, 0.94), edgeFoam * 0.5 + ripple * 0.24 * depth + streak * 0.3 * depth + glint * 0.35);
          float wet = smoothstep(0.05, 0.3, vStream) * (1.0 - wm);
          base = mix(base, base * vec3(0.72, 0.78, 0.8), wet * 0.7);
          base = mix(base, deep, wm);
          gl_FragColor = vec4(pvGroundLight(pvGroundVar(base)), 1.0);
        }
      `,
    });
    mat.customProgramCacheKey = () => 'pv-v3-terrain-2';
    return mat;
  }, [tex, lights]);

  const pathMats = useMemo(() => {
    if (!tex) return null;
    const make = (t: THREE.Texture, key: string) => {
      const mat = new THREE.ShaderMaterial({
        vertexColors: true,
        uniforms: { ...groundUniforms(lights), uMap: { value: t } },
        vertexShader: /* glsl */ `
          attribute float aTerrace;
          varying vec3 vWPos;
          varying vec3 vWNormal;
          varying vec3 vCol;
          varying float vTerrace;
          void main() {
            vCol = color;
            vTerrace = aTerrace;
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWPos = wp.xyz;
            vWNormal = normalize(mat3(modelMatrix) * normal);
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform sampler2D uMap;
          varying float vTerrace;
          ${GROUND_FRAG_COMMON}
          void main() {
            vec2 pvPix = (floor(vWPos.xz * 32.0) + 0.5) / 128.0;
            vec3 base = texture2D(uMap, pvPix).rgb;
            if (vTerrace > 0.5) {
              // concentric ring mosaic around the altar: per-stone tone, dark joints, moss, cracks, gold inlay
              vec2 d = vWPos.xz - vec2(44.0, 0.0);
              float rr = length(d);
              float aa = atan(d.y, d.x);
              float ringW = 1.05;
              float ring = floor(rr / ringW);
              float segs = 16.0 + ring * 4.0;
              float sa = aa / 6.2831853 * segs + ring * 0.5;
              float fi = floor(sa);
              float fa = fract(sa);
              float fr = fract(rr / ringW);
              float jointA = min(fa, 1.0 - fa) * (6.2831853 * max(rr, 0.6) / segs);
              float jointR = min(fr, 1.0 - fr) * ringW;
              float joint = min(jointA, jointR);
              float h = pvHash(vec2(fi, ring));
              vec3 stone = base * (0.86 + 0.26 * h);
              stone = mix(stone, stone * vec3(1.08, 1.04, 0.94), step(0.72, h));
              float mossN = pvNoise(vWPos.xz * 0.55 + 3.0);
              float moss = smoothstep(0.6, 0.82, mossN) * (1.0 - smoothstep(0.1, 0.24, joint));
              stone = mix(stone, vec3(0.24, 0.42, 0.3), moss * 0.75);
              float crackN = pvNoise(vWPos.xz * 2.3 + 11.0);
              stone *= mix(0.78, 1.0, smoothstep(0.18, 0.3, crackN));
              stone = mix(stone, vec3(0.3, 0.28, 0.33), smoothstep(0.085, 0.02, joint) * 0.85);
              // inlaid gold rings and eight radial spokes between them
              float ringA = smoothstep(0.11, 0.04, abs(rr - 3.05));
              float ringB = smoothstep(0.12, 0.05, abs(rr - 6.35));
              float spokeF = abs(fract(aa / 6.2831853 * 8.0 + 0.5) - 0.5) * (6.2831853 * rr / 8.0);
              float spoke = smoothstep(0.11, 0.03, spokeF) * step(3.05, rr) * step(rr, 6.35);
              float inlay = max(max(ringA, ringB), spoke);
              vec3 gold = vec3(0.86, 0.7, 0.38) * (0.86 + 0.24 * pvNoise(vWPos.xz * 4.0));
              stone = mix(stone, gold, inlay * 0.82);
              base = stone;
            }
            gl_FragColor = vec4(pvGroundLight(pvGroundVar(base)), 1.0);
          }
        `,
      });
      mat.customProgramCacheKey = () => `pv-v3-ground-${key}-2`;
      return mat;
    };
    const makeCourtyard = (t: THREE.Texture) => {
      const mat = new THREE.ShaderMaterial({
        vertexColors: true,
        uniforms: { ...groundUniforms(lights), uMap: { value: t } },
        vertexShader: /* glsl */ `
          varying vec3 vWPos;
          varying vec3 vWNormal;
          varying vec3 vCol;
          void main() {
            vCol = color;
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWPos = wp.xyz;
            vWNormal = normalize(mat3(modelMatrix) * normal);
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform sampler2D uMap;
          ${GROUND_FRAG_COMMON}
          void main() {
            vec2 pvPix = (floor(vWPos.xz * 32.0) + 0.5) / 128.0;
            vec3 base = texture2D(uMap, pvPix).rgb;
            // compass-rose mosaic inlaid at the courtyard centre
            vec2 d = vWPos.xz - vec2(38.0, -31.65);
            float rr = length(d);
            float aa = atan(d.y, d.x);
            float rose = 1.0 - smoothstep(4.74, 4.94, rr);
            if (rose > 0.0) {
              float th = pvHash(vec2(floor(aa / 6.2831853 * 40.0) * 1.7 + floor(rr / 0.34) * 13.0, floor(rr / 0.34)));
              float grain = 0.88 + 0.22 * th;
              vec3 cream = vec3(0.84, 0.78, 0.63) * grain;
              vec3 creamD = vec3(0.68, 0.59, 0.45) * grain;
              vec3 slate = vec3(0.22, 0.27, 0.36) * grain;
              vec3 teal = vec3(0.15, 0.40, 0.44) * grain;
              vec3 gold = vec3(0.96, 0.80, 0.42) * (0.86 + 0.24 * pvNoise(vWPos.xz * 4.0));
              vec3 bronze = vec3(0.46, 0.31, 0.15) * grain;
              // dark inlaid field so the gold rays read from gameplay distance
              vec3 col = mix(slate * 0.5, cream, smoothstep(3.3, 3.95, rr));
              // checked mosaic band around the field
              float bandA = smoothstep(3.95, 4.02, rr) * (1.0 - smoothstep(4.46, 4.53, rr));
              vec3 bandCol = mix(creamD, teal * 1.12, mod(floor(aa / 6.2831853 * 16.0 + 0.5), 2.0));
              col = mix(col, bandCol, bandA);
              float goldRing = smoothstep(0.07, 0.025, abs(rr - 4.04)) + smoothstep(0.07, 0.025, abs(rr - 4.48));
              col = mix(col, gold, clamp(goldRing, 0.0, 1.0));
              col = mix(col, slate * 0.78, smoothstep(4.48, 4.56, rr) * (1.0 - smoothstep(4.7, 4.78, rr)));
              // eight-point rose with split gold and dark facets, plus a minor ring of slender points
              float s4 = aa / 6.2831853 * 4.0;
              float f4 = fract(s4 + 0.5) - 0.5;
              float in4 = step(rr * sin(abs(f4) / 4.0 * 6.2831853), 0.82 * (1.0 - clamp((rr - 1.3) / 2.65, 0.0, 1.0)));
              in4 *= step(1.3, rr) * step(rr, 3.95);
              float s8 = aa / 6.2831853 * 8.0;
              float f8 = fract(s8 + 0.5) - 0.5;
              float in8 = step(rr * sin(abs(f8) / 8.0 * 6.2831853), 0.56 * (1.0 - clamp((rr - 1.3) / 1.7, 0.0, 1.0)));
              in8 *= step(1.3, rr) * step(rr, 3.0);
              float s16 = aa / 6.2831853 * 16.0;
              float f16 = fract(s16 + 0.5) - 0.5;
              float in16 = step(rr * sin(abs(f16) / 16.0 * 6.2831853), 0.3 * (1.0 - clamp((rr - 1.3) / 0.8, 0.0, 1.0)));
              in16 *= step(1.3, rr) * step(rr, 2.1);
              col = mix(col, mix(bronze, gold, step(f4, 0.0)), in4 * 0.97);
              col = mix(col, mix(teal * 1.25, gold * 0.92, step(f8, 0.0)), in8 * 0.92 * (1.0 - in4));
              col = mix(col, mix(creamD, bronze, step(f16, 0.0)), in16 * 0.88 * (1.0 - in4) * (1.0 - in8));
              // hub
              col = mix(col, gold, 1.0 - smoothstep(1.1, 1.2, rr));
              col = mix(col, teal, 1.0 - smoothstep(0.62, 0.72, rr));
              col = mix(col, gold, 1.0 - smoothstep(0.24, 0.32, rr));
              // tesserae joints
              float jr = abs(fract(rr / 0.34 + 0.5) - 0.5) * 0.34;
              float ja = abs(fract(aa / 6.2831853 * 40.0) - 0.5) * (6.2831853 * max(rr, 0.5) / 40.0);
              col *= mix(0.74, 1.0, smoothstep(0.02, 0.075, min(jr, ja)));
              base = mix(base, col, rose);
            }
            gl_FragColor = vec4(pvGroundLight(pvGroundVar(base)), 1.0);
          }
        `,
      });
      mat.customProgramCacheKey = () => 'pv-v3-ground-courtyard';
      return mat;
    };
    return {
      dirt_path: make(tex.dirt_path, 'dirt'),
      cobblestone: make(tex.cobblestone, 'cobble'),
      courtyard: makeCourtyard(tex.courtyard),
    } as Record<string, THREE.ShaderMaterial>;
  }, [tex, lights]);

  const overlays = useMemo(() => {
    const byMat = new Map<string, THREE.BufferGeometry[]>();
    const push = (material: string, geo: THREE.BufferGeometry) => {
      whiteColors(geo);
      if (!geo.getAttribute('aTerrace')) {
        geo.setAttribute('aTerrace', new THREE.BufferAttribute(new Float32Array(geo.getAttribute('position').count), 1));
      }
      const list = byMat.get(material) ?? [];
      list.push(geo);
      byMat.set(material, list);
    };
    for (const p of PATHS) {
      const samples = PATH_SAMPLES[p.id];
      const geo = buildRibbonGeometry(samples, p.width, {
        yOffset: 0.045,
        tile: 2,
        widthFn: (t) => 1 - 0.15 * Math.pow(Math.abs(t - 0.5) * 2, 3),
      });
      push(p.material, geo);
    }
    const disc = (cx: number, cz: number, radius: number, y: number, rings: number, segs: number, terrace = 0): THREE.BufferGeometry => {
      const positions: number[] = [];
      const uvs: number[] = [];
      const indices: number[] = [];
      for (let r = 0; r <= rings; r++) {
        const rad = (r / rings) * radius;
        for (let s = 0; s <= segs; s++) {
          const a = (s / segs) * Math.PI * 2;
          const x = cx + Math.cos(a) * rad;
          const z = cz + Math.sin(a) * rad;
          positions.push(x, y, z);
          uvs.push(x / 2, z / 2);
        }
      }
      for (let r = 0; r < rings; r++) {
        for (let s = 0; s < segs; s++) {
          const a = r * (segs + 1) + s;
          const b = a + 1;
          const c = a + segs + 1;
          const d = c + 1;
          indices.push(a, c, b, b, c, d);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setAttribute('aTerrace', new THREE.Float32BufferAttribute(new Float32Array(positions.length / 3).fill(terrace), 1));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    };
    const rect = (x0: number, x1: number, z0: number, z1: number, y: number, nx: number, nz: number): THREE.BufferGeometry => {
      const positions: number[] = [];
      const uvs: number[] = [];
      const indices: number[] = [];
      for (let j = 0; j <= nz; j++) {
        for (let i = 0; i <= nx; i++) {
          const x = x0 + ((x1 - x0) * i) / nx;
          const z = z0 + ((z1 - z0) * j) / nz;
          positions.push(x, y, z);
          uvs.push(x / 2, z / 2);
        }
      }
      for (let j = 0; j < nz; j++) {
        for (let i = 0; i < nx; i++) {
          const a = j * (nx + 1) + i;
          const b = a + 1;
          const c = a + nx + 1;
          const d = c + 1;
          indices.push(a, c, b, b, c, d);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    };
    push('cobblestone', disc(GREEN_CENTER.x, GREEN_CENTER.z, GREEN_CENTER.r - 0.15, 0.055, 5, 28, 0));
    push('cobblestone', disc(SANCTUARY_CENTER.x, SANCTUARY_CENTER.z, 9.6, SANCTUARY_Y + 0.06, 4, 32, 1));
    push('courtyard', rect(KINGDOM_COURTYARD.x0, KINGDOM_COURTYARD.x1, KINGDOM_COURTYARD.z0, KINGDOM_COURTYARD.z1, KINGDOM_Y + 0.05, 8, 6));
    push('courtyard', rect(KINGDOM_TERRACE.x0, KINGDOM_TERRACE.x1, KINGDOM_TERRACE.z0, KINGDOM_TERRACE.z1, KINGDOM_TERRACE.y + 0.05, 8, 3));
    return [...byMat.entries()].map(([material, geos]) => {
      const merged = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
      if (geos.length > 1) for (const g of geos) g.dispose();
      return { material, geo: merged as THREE.BufferGeometry };
    });
  }, []);

  if (!tex || !terrainMat || !pathMats) return null;
  return (
    <group name="v3-terrain">
      <mesh geometry={terrainGeo} material={terrainMat} />
      {overlays.map((o) => (
        <mesh key={o.material} geometry={o.geo} material={pathMats[o.material]} />
      ))}
    </group>
  );
}
