import { useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { MaterialLibrary } from '@/game/world/materials';
import { withWhiteColor } from '@/game/world/materials';
import { SUN_DIRECTION } from './shared';
import type { PointLightDef } from './Lighting';
import {
  GREEN_CENTER,
  PATHS,
  PATH_SAMPLES,
  SANCTUARY_CENTER,
  SANCTUARY_Y,
  buildRibbonGeometry,
  buildTerrainGeometry,
  terrainHeight,
} from '@/game/world/terrain';

const MAX_GROUND_LIGHTS = 16;

const GROUND_FRAG_COMMON = /* glsl */ `
uniform vec3 uSunDir;
uniform vec3 uFogColor;
uniform float uFogDensity;
uniform vec3 uLightPos[${MAX_GROUND_LIGHTS}];
uniform vec3 uLightCol[${MAX_GROUND_LIGHTS}];
uniform float uLightRad[${MAX_GROUND_LIGHTS}];
uniform int uLightCount;
varying vec3 vWPos;
varying vec3 vWNormal;
varying vec3 vCol;

vec3 pvGroundLight(vec3 base) {
  vec3 n = normalize(vWNormal);
  float ndl = dot(n, uSunDir);
  vec2 sunAz = normalize(uSunDir.xz);
  float side = dot(vWPos.xz, sunAz);
  float lit = clamp(0.56 + (ndl - 0.374) * 1.45 + side * 0.045, 0.0, 1.0);
  vec3 shade = lit < 0.5
    ? mix(vec3(0.52, 0.50, 0.78), vec3(0.86, 0.82, 0.84), lit * 2.0)
    : mix(vec3(0.86, 0.82, 0.84), vec3(1.12, 1.05, 0.92), (lit - 0.5) * 2.0);
  vec3 col = base * vCol * shade;
  for (int i = 0; i < ${MAX_GROUND_LIGHTS}; i++) {
    if (i >= uLightCount) break;
    float d = distance(vWPos, uLightPos[i]);
    float a = max(0.0, 1.0 - d / uLightRad[i]);
    col += uLightCol[i] * (a * a) * 0.22;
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
    uFogColor: { value: new THREE.Color('#F4B582') },
    uFogDensity: { value: 0.0072 },
    uLightPos: { value: pos },
    uLightCol: { value: col },
    uLightRad: { value: rad },
    uLightCount: { value: Math.min(lights.length, MAX_GROUND_LIGHTS) },
  };
}

export function Terrain({ library, lights }: { library: MaterialLibrary; lights: PointLightDef[] }) {
  const terrainGeo = useMemo(() => buildTerrainGeometry(1).geometry, []);

  const terrainMat = useMemo(() => {
    const mat = new THREE.ShaderMaterial({
      vertexColors: true,
      uniforms: {
        ...groundUniforms(lights),
        uGrass: { value: library.texture('grass') },
        uDirt: { value: library.texture('dirt_path') },
        uCobble: { value: library.texture('cobblestone') },
        uRock: { value: library.texture('cliff_rock') },
      },
      vertexShader: /* glsl */ `
        attribute vec4 aMask;
        varying vec4 vMask;
        varying vec3 vWPos;
        varying vec3 vWNormal;
        varying vec3 vCol;
        void main() {
          vMask = aMask;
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
        varying vec4 vMask;
        ${GROUND_FRAG_COMMON}
        void main() {
          vec2 pvPix = (floor(vWPos.xz * 32.0) + 0.5) / 64.0;
          vec3 tGrass = texture2D(uGrass, pvPix).rgb;
          vec3 tDirt = texture2D(uDirt, pvPix).rgb;
          vec3 tCobble = texture2D(uCobble, pvPix).rgb;
          vec3 tRockTop = texture2D(uRock, pvPix).rgb;
          vec2 pvSide = (floor(vec2(vWPos.x + vWPos.z, vWPos.y) * 32.0) + 0.5) / 64.0;
          vec3 tRockSide = texture2D(uRock, pvSide).rgb;
          float sideMix = smoothstep(0.45, 0.8, 1.0 - abs(vWNormal.y));
          vec3 tRock = mix(tRockTop, tRockSide, sideMix);
          vec3 base = tGrass * vMask.x + tDirt * vMask.y + tCobble * vMask.z + tRock * vMask.w;
          gl_FragColor = vec4(pvGroundLight(base), 1.0);
        }
      `,
    });
    mat.customProgramCacheKey = () => 'pv-terrain-v4';
    return mat;
  }, [library, lights]);

  const pathMats = useMemo(() => {
    const make = (tex: THREE.Texture, key: string) => {
      const mat = new THREE.ShaderMaterial({
        vertexColors: true,
        uniforms: {
          ...groundUniforms(lights),
          uMap: { value: tex },
        },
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
            vec2 pvPix = (floor(vWPos.xz * 32.0) + 0.5) / 64.0;
            vec3 base = texture2D(uMap, pvPix).rgb;
            gl_FragColor = vec4(pvGroundLight(base), 1.0);
          }
        `,
      });
      mat.customProgramCacheKey = () => `pv-ground-${key}`;
      return mat;
    };
    return {
      dirt_path: make(library.texture('dirt_path'), 'dirt'),
      cobblestone: make(library.texture('cobblestone'), 'cobble'),
    } as Record<string, THREE.ShaderMaterial>;
  }, [library, lights]);

  const ribbons = useMemo(() => {
    const byMat = new Map<string, THREE.BufferGeometry[]>();
    for (const p of PATHS) {
      const samples = PATH_SAMPLES[p.id];
      const geo = buildRibbonGeometry(samples, p.width, {
        yOffset: 0.045,
        tile: 2,
        widthFn: (t) => 1 - 0.15 * Math.pow(Math.abs(t - 0.5) * 2, 3),
      });
      withWhiteColor(geo);
      const list = byMat.get(p.material) ?? [];
      list.push(geo);
      byMat.set(p.material, list);
    }
    return [...byMat.entries()].map(([material, geos]) => {
      const merged = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
      if (geos.length > 1) for (const g of geos) g.dispose();
      return { material, geo: merged as THREE.BufferGeometry };
    });
  }, []);

  const plazaGeo = useMemo(() => {
    const rings = 5;
    const segs = 28;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    for (let r = 0; r <= rings; r++) {
      const rad = (r / rings) * (GREEN_CENTER.r - 0.15);
      for (let s = 0; s <= segs; s++) {
        const a = (s / segs) * Math.PI * 2;
        const x = GREEN_CENTER.x + Math.cos(a) * rad;
        const z = GREEN_CENTER.z + Math.sin(a) * rad;
        positions.push(x, terrainHeight(x, z) + 0.055, z);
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
    withWhiteColor(geo);
    return geo;
  }, []);

  const terraceGeo = useMemo(() => {
    const rings = 4;
    const segs = 32;
    const radius = 9.6;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    for (let r = 0; r <= rings; r++) {
      const rad = (r / rings) * radius;
      for (let s = 0; s <= segs; s++) {
        const a = (s / segs) * Math.PI * 2;
        const x = SANCTUARY_CENTER.x + Math.cos(a) * rad;
        const z = SANCTUARY_CENTER.z + Math.sin(a) * rad;
        positions.push(x, SANCTUARY_Y + 0.06, z);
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
    withWhiteColor(geo);
    return geo;
  }, []);

  return (
    <group>
      <mesh geometry={terrainGeo} material={terrainMat} />
      {ribbons.map((r) => (
        <mesh key={r.material} geometry={r.geo} material={pathMats[r.material]} />
      ))}
      <mesh geometry={plazaGeo} material={pathMats.cobblestone} />
      <mesh geometry={terraceGeo} material={pathMats.cobblestone} />
    </group>
  );
}
