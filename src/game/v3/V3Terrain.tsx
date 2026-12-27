'use client';

import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SUN_DIRECTION } from '@/game/scene/shared';
import type { PointLightDef } from '@/game/scene/Lighting';
import {
  GREEN_CENTER,
  PATHS,
  PATH_SAMPLES,
  SANCTUARY_CENTER,
  SANCTUARY_RADIUS,
  SANCTUARY_Y,
  buildRibbonGeometry,
  buildTerrainGeometry,
  nearestStream,
} from '@/game/world/terrain';
import { sharedUniforms } from '@/game/scene/shared';
import { loadV3Texture } from './V3Set';

const MAX_GROUND_LIGHTS = 12;
export const V3_FOG_COLOR = '#F2BE94';
export const V3_FOG_DENSITY = 0.006;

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
    uFogColor: { value: new THREE.Color(V3_FOG_COLOR) },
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

export function V3Terrain({ lights }: { lights: PointLightDef[] }) {
  const [tex, setTex] = useState<Record<string, THREE.Texture> | null>(null);

  useEffect(() => {
    let cancelled = false;
    const loader = new THREE.TextureLoader();
    const names = ['grass', 'dirt_path', 'cobblestone', 'cliff_rock', 'bank', 'water'];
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
    const pos = geo.getAttribute('position');
    const bank = new Float32Array(pos.count);
    const stream = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      const d = nearestStream(pos.getX(i), pos.getZ(i)).dist;
      bank[i] = 1 - Math.min(1, Math.max(0, (d - 0.9) / 1.5));
      stream[i] = 1 - Math.min(1, Math.max(0, (d - 0.3) / 0.6));
    }
    geo.setAttribute('aBank', new THREE.BufferAttribute(bank, 1));
    geo.setAttribute('aStream', new THREE.BufferAttribute(stream, 1));
    // The shared terrain masks mark everything east of x = 35 as cliff rock; the sanctuary
    // plateau top is grass with a cobblestone terrace, so restore its mask here.
    const mask = geo.getAttribute('aMask') as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const sd = Math.hypot(x - SANCTUARY_CENTER.x, z - SANCTUARY_CENTER.z);
      if (sd < SANCTUARY_RADIUS - 0.6 && y > SANCTUARY_Y - 1.4) {
        const t = Math.max(0, Math.min(1, (sd - 9.2) / 1.0));
        const cob = 1 - t * t * (3 - 2 * t);
        mask.setXYZW(i, 1 - cob, 0, cob, 0);
      }
    }
    mask.needsUpdate = true;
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
        varying vec4 vMask;
        varying float vBank;
        varying float vStream;
        varying vec3 vWPos;
        varying vec3 vWNormal;
        varying vec3 vCol;
        void main() {
          vMask = aMask;
          vBank = aBank;
          vStream = aStream;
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
          vec2 flow = normalize(vec2(-0.55, 0.83));
          vec2 wpos = vWPos.xz - flow * uTime * 1.1;
          vec2 wuv = (floor(wpos * 16.0) + 0.5) / 32.0;
          vec3 tWater = texture2D(uWater, wuv).rgb;
          float foam = smoothstep(0.3, 0.55, vStream) * (1.0 - smoothstep(0.55, 0.78, vStream));
          tWater = mix(tWater, vec3(0.82, 0.93, 0.92), foam * 0.5);
          float wm = smoothstep(0.5, 0.74, vStream);
          base = mix(base, mix(tWater, tBank, 0.12), wm);
          gl_FragColor = vec4(pvGroundLight(pvGroundVar(base)), 1.0);
        }
      `,
    });
    mat.customProgramCacheKey = () => 'pv-v3-terrain';
    return mat;
  }, [tex, lights]);

  const pathMats = useMemo(() => {
    if (!tex) return null;
    const make = (t: THREE.Texture, key: string) => {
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
            gl_FragColor = vec4(pvGroundLight(pvGroundVar(base)), 1.0);
          }
        `,
      });
      mat.customProgramCacheKey = () => `pv-v3-ground-${key}`;
      return mat;
    };
    return {
      dirt_path: make(tex.dirt_path, 'dirt'),
      cobblestone: make(tex.cobblestone, 'cobble'),
    } as Record<string, THREE.ShaderMaterial>;
  }, [tex, lights]);

  const overlays = useMemo(() => {
    const byMat = new Map<string, THREE.BufferGeometry[]>();
    const push = (material: string, geo: THREE.BufferGeometry) => {
      whiteColors(geo);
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
    const disc = (cx: number, cz: number, radius: number, y: number, rings: number, segs: number): THREE.BufferGeometry => {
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
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    };
    push('cobblestone', disc(GREEN_CENTER.x, GREEN_CENTER.z, GREEN_CENTER.r - 0.15, 0.055, 5, 28));
    push('cobblestone', disc(SANCTUARY_CENTER.x, SANCTUARY_CENTER.z, 9.6, SANCTUARY_Y + 0.06, 4, 32));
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
