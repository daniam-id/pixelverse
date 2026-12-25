import { useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { MaterialLibrary } from '@/game/world/materials';
import { withWhiteColor } from '@/game/world/materials';
import {
  GREEN_CENTER,
  PATHS,
  PATH_SAMPLES,
  buildRibbonGeometry,
  buildTerrainGeometry,
  terrainHeight,
} from '@/game/world/terrain';

export function Terrain({ library }: { library: MaterialLibrary }) {
  const terrainGeo = useMemo(() => buildTerrainGeometry(1).geometry, []);

  const terrainMat = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.94,
      metalness: 0,
    });
    const grass = library.texture('grass');
    const dirt = library.texture('dirt_path');
    const cobble = library.texture('cobblestone');
    const rock = library.texture('cliff_rock');
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uGrass = { value: grass };
      shader.uniforms.uDirt = { value: dirt };
      shader.uniforms.uCobble = { value: cobble };
      shader.uniforms.uRock = { value: rock };
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
attribute vec4 aMask;
varying vec4 vMask;
varying vec3 vWPos;
varying vec3 vWNormal;`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
vMask = aMask;
vWPos = (modelMatrix * vec4(position, 1.0)).xyz;
vWNormal = normalize(mat3(modelMatrix) * normal);`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
uniform sampler2D uGrass;
uniform sampler2D uDirt;
uniform sampler2D uCobble;
uniform sampler2D uRock;
varying vec4 vMask;
varying vec3 vWPos;
varying vec3 vWNormal;
float pvB2(float a, float b) { return a * 2.0 + b * 3.0 - a * b * 4.0; }
float pvBayer4(vec2 p) {
  vec2 m = mod(floor(p), 4.0);
  float lo = pvB2(mod(m.x, 2.0), mod(m.y, 2.0));
  float hi = pvB2(floor(m.x / 2.0), floor(m.y / 2.0));
  return (lo * 4.0 + hi + 0.5) / 16.0;
}`,
        )
        .replace(
          '#include <map_fragment>',
          `vec3 tGrass = texture2D(uGrass, vWPos.xz / 2.0).rgb;
vec3 tDirt = texture2D(uDirt, vWPos.xz / 2.0).rgb;
vec3 tCobble = texture2D(uCobble, vWPos.xz / 2.0).rgb;
vec3 tRockTop = texture2D(uRock, vWPos.xz / 2.0).rgb;
vec3 tRockSide = texture2D(uRock, vec2(vWPos.x + vWPos.z, vWPos.y) / 2.0).rgb;
float sideMix = smoothstep(0.45, 0.8, 1.0 - abs(vWNormal.y));
vec3 tRock = mix(tRockTop, tRockSide, sideMix);
vec2 pvCell = floor(vWPos.xz * 5.0);
vec3 gPix = texture2D(uGrass, (pvCell + 0.5) / 10.0).rgb;
float gLum = max(dot(gPix, vec3(0.299, 0.587, 0.114)), 0.001);
float gQ = clamp(floor(gLum * 5.0 + pvBayer4(pvCell)) / 5.0, 0.0, 1.0);
tGrass = mix(tGrass, gPix * (gQ / gLum), 0.9);
vec3 tBlend = tGrass * vMask.x + tDirt * vMask.y + tCobble * vMask.z + tRock * vMask.w;
diffuseColor.rgb *= tBlend;`,
        );
    };
    mat.customProgramCacheKey = () => 'pv-terrain-v2';
    return mat;
  }, [library]);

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

  return (
    <group>
      <mesh geometry={terrainGeo} material={terrainMat} receiveShadow castShadow />
      {ribbons.map((r) => (
        <mesh key={r.material} geometry={r.geo} material={library.get(r.material as never)} receiveShadow />
      ))}
      <mesh geometry={plazaGeo} material={library.get('cobblestone')} receiveShadow />
    </group>
  );
}
