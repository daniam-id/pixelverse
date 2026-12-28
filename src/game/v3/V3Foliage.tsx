'use client';

import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { COLORS, sharedUniforms } from '@/game/scene/shared';
import { makeGlowTexture, makeSmokeTexture } from '@/game/scene/proceduralTextures';
import { createGrassTuftGeometry } from '@/game/world/kit/grassTuft';
import type { Collider } from '@/game/world/kit/types';
import { GREEN_CENTER, KINGDOM_CENTER, KINGDOM_Y, SANCTUARY_CENTER, SANCTUARY_RADIUS, nearestPath, nearestStream, terrainHeight, terrainNormal } from '@/game/world/terrain';
import { V3_FOG_COLOR, V3_FOG_DENSITY } from './V3Terrain';
import { asset } from '@/content/paths';

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function insideCollider(x: number, z: number, colliders: Collider[], pad = 0.3): boolean {
  for (const c of colliders) {
    if (c.type === 'circle') {
      if (Math.hypot(x - c.x, z - c.z) < c.r + pad) return true;
    } else {
      const dx = x - c.x;
      const dz = z - c.z;
      const cos = Math.cos(-c.rot);
      const sin = Math.sin(-c.rot);
      const lx = dx * cos + dz * sin;
      const lz = -dx * sin + dz * cos;
      if (Math.abs(lx) < c.w / 2 + pad && Math.abs(lz) < c.d / 2 + pad) return true;
    }
  }
  return false;
}

function scatter(count: number, seed: number, colliders: Collider[], minStream: number, region: 'village' | 'sanctuary' | 'kingdom' = 'village'): { x: number; z: number; y: number }[] {
  const rnd = rng(seed);
  const out: { x: number; z: number; y: number }[] = [];
  let guard = 0;
  while (out.length < count && guard < count * 40) {
    guard++;
    const x = region === 'village' ? -25 + rnd() * 51 : region === 'sanctuary' ? SANCTUARY_CENTER.x - 14 + rnd() * 28 : KINGDOM_CENTER.x - 16 + rnd() * 32;
    const z = region === 'village' ? -20 + rnd() * 37 : region === 'sanctuary' ? -14 + rnd() * 28 : KINGDOM_CENTER.z - 16 + rnd() * 32;
    const y = terrainHeight(x, z);
    if (y < -0.8) continue;
    const n = terrainNormal(x, z, 0.5);
    if (n.y < 0.86) continue;
    const s = nearestStream(x, z);
    if (s.dist < minStream) continue;
    const p = nearestPath(x, z);
    if (p.dist < p.width / 2 + 0.35) continue;
    if (region === 'village') {
      const gd = Math.hypot(x - GREEN_CENTER.x, z - GREEN_CENTER.z);
      if (gd < GREEN_CENTER.r + 0.2) continue;
    } else if (region === 'sanctuary') {
      const sd = Math.hypot(x - SANCTUARY_CENTER.x, z - SANCTUARY_CENTER.z);
      if (sd < 9.9 || sd > SANCTUARY_RADIUS - 0.6) continue;
    } else {
      const kd = Math.hypot(x - KINGDOM_CENTER.x, z - KINGDOM_CENTER.z);
      if (kd > 14.6 || y < KINGDOM_Y - 0.5) continue;
      // keep the paved courtyard, terrace and great hall clear
      if (x > 29.0 && x < 47.0 && z > -43.6 && z < -25.4) continue;
    }
    if (insideCollider(x, z, colliders, 0.25)) continue;
    out.push({ x, z, y });
  }
  return out;
}

const TUFT_VERT = /* glsl */ `
  attribute float aPhase;
  attribute float aTint;
  uniform float uTime;
  uniform float uReduced;
  varying vec2 vUv;
  varying float vTint;
  varying vec3 vWorld;
  void main() {
    vUv = uv;
    vTint = aTint;
    vec3 center = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    float sx = length(instanceMatrix[0].xyz);
    float sy = length(instanceMatrix[1].xyz);
    vec3 p = position * vec3(sx, sy, sx);
    float still = 1.0 - uReduced;
    float sway = sin(uTime * 1.8 + aPhase + center.x * 0.4) * 0.5 + sin(uTime * 3.1 + aPhase * 2.0) * 0.25;
    p.x += sway * uv.y * 0.18 * sy * still;
    p.z += cos(uTime * 1.4 + aPhase) * uv.y * 0.07 * sy * still;
    vec3 wp = center + p;
    vWorld = wp;
    gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
  }
`;

const TUFT_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec3 uSunColor;
  uniform vec3 uAmbient;
  uniform vec3 uFogColor;
  uniform float uFogDensity;
  varying vec2 vUv;
  varying float vTint;
  varying vec3 vWorld;
  void main() {
    vec4 t = texture2D(uMap, vUv);
    if (t.a < 0.45) discard;
    vec3 col = t.rgb * vTint;
    col *= mix(0.66, 1.12, vUv.y);
    col *= uAmbient + uSunColor * 0.6;
    float fogF = 1.0 - exp(-pow(distance(vWorld, cameraPosition) * uFogDensity, 2.0));
    col = mix(col, uFogColor, fogF);
    gl_FragColor = vec4(col, 1.0);
  }
`;

function makeTuftMaterial(map: THREE.Texture): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: sharedUniforms.uTime,
      uReduced: sharedUniforms.uReduced,
      uMap: { value: map },
      uSunColor: { value: COLORS.sunGold },
      uAmbient: { value: new THREE.Color('#8A7AA8') },
      uFogColor: { value: new THREE.Color(V3_FOG_COLOR) },
      uFogDensity: { value: V3_FOG_DENSITY },
    },
    vertexShader: TUFT_VERT,
    fragmentShader: TUFT_FRAG,
    side: THREE.DoubleSide,
    fog: false,
  });
}

export function V3Foliage({
  quality,
  colliders,
  smokeSources,
}: {
  quality: 'high' | 'medium' | 'low';
  colliders: Collider[];
  smokeSources: THREE.Vector3[];
}) {
  const grassCount = quality === 'high' ? 760 : quality === 'medium' ? 420 : 180;
  const flowerCount = quality === 'high' ? 64 : quality === 'medium' ? 36 : 14;
  const fireflyCount = quality === 'high' ? 36 : quality === 'medium' ? 20 : 8;
  const pollenCount = quality === 'high' ? 70 : quality === 'medium' ? 40 : 16;
  const [tex, setTex] = useState<{ grass: THREE.Texture; flower: THREE.Texture } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const loader = new THREE.TextureLoader();
    Promise.all([loader.loadAsync(asset('/v3/textures/grass_tuft.png?v=33')), loader.loadAsync(asset('/v3/textures/flower_tuft.png?v=33'))])
      .then(([g, f]) => {
        if (cancelled) return;
        for (const t of [g, f]) {
          t.colorSpace = THREE.SRGBColorSpace;
          t.magFilter = THREE.NearestFilter;
          t.minFilter = THREE.LinearMipmapLinearFilter;
          t.needsUpdate = true;
        }
        setTex({ grass: g, flower: f });
      })
      .catch((err) => console.error('[v3] tuft texture load failed', err));
    return () => {
      cancelled = true;
    };
  }, []);

  const grass = useMemo(() => {
    if (!tex) return null;
    const geo = createGrassTuftGeometry();
    const mesh = new THREE.InstancedMesh(geo, makeTuftMaterial(tex.grass), grassCount);
    const sanCount = Math.round(grassCount * 0.2);
    const kinCount = Math.round(grassCount * 0.16);
    const pts = [
      ...scatter(grassCount - sanCount - kinCount, 1337, colliders, 2.1),
      ...scatter(sanCount, 7331, colliders, 2.1, 'sanctuary'),
      ...scatter(kinCount, 9331, colliders, 2.1, 'kingdom'),
    ];
    const phases = new Float32Array(grassCount);
    const tints = new Float32Array(grassCount);
    const dummy = new THREE.Object3D();
    const rnd = rng(99);
    for (let i = 0; i < grassCount; i++) {
      const p = pts[i] ?? { x: 0, z: 0, y: 0 };
      dummy.position.set(p.x, p.y - 0.02, p.z);
      dummy.rotation.set(0, rnd() * Math.PI, 0);
      const s = 0.55 + rnd() * rnd() * 1.05;
      dummy.scale.set(s, s * (0.75 + rnd() * 0.6), s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      phases[i] = rnd() * 6.28;
      tints[i] = 0.9 + rnd() * 0.2;
    }
    geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));
    geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(tints, 1));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.frustumCulled = false;
    return mesh;
  }, [tex, grassCount, colliders]);

  const flowers = useMemo(() => {
    if (!tex) return null;
    const geo = createGrassTuftGeometry();
    const mesh = new THREE.InstancedMesh(geo, makeTuftMaterial(tex.flower), flowerCount);
    const sanFlowers = Math.round(flowerCount * 0.18);
    const kinFlowers = Math.round(flowerCount * 0.14);
    const pts = [
      ...scatter(flowerCount - sanFlowers - kinFlowers, 4242, colliders, 2.6),
      ...scatter(sanFlowers, 6242, colliders, 2.6, 'sanctuary'),
      ...scatter(kinFlowers, 8242, colliders, 2.6, 'kingdom'),
    ];
    const phases = new Float32Array(flowerCount);
    const tints = new Float32Array(flowerCount);
    const dummy = new THREE.Object3D();
    const rnd = rng(77);
    for (let i = 0; i < flowerCount; i++) {
      const p = pts[i] ?? { x: 0, z: 0, y: 0 };
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, rnd() * Math.PI, 0);
      const s = 0.8 + rnd() * 0.5;
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      phases[i] = rnd() * 6.28;
      tints[i] = 0.92 + rnd() * 0.16;
    }
    geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));
    geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(tints, 1));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.frustumCulled = false;
    return mesh;
  }, [tex, flowerCount, colliders]);

  const fireflies = useMemo(() => {
    const t = makeGlowTexture('#FFF6C8', '#FFC857');
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(fireflyCount * 3);
    const phase = new Float32Array(fireflyCount);
    const rnd = rng(555);
    for (let i = 0; i < fireflyCount; i++) {
      const x = -16 + rnd() * 32;
      const z = -10 + rnd() * 26;
      pos[i * 3] = x;
      pos[i * 3 + 1] = terrainHeight(x, z) + 0.8 + rnd() * 2.4;
      pos[i * 3 + 2] = z;
      phase[i] = rnd() * 6.28;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: sharedUniforms.uTime, uMap: { value: t }, uNight: sharedUniforms.uNight, uReduced: sharedUniforms.uReduced },
      vertexShader: /* glsl */ `
        attribute float aPhase;
        uniform float uTime;
        uniform float uNight;
        uniform float uReduced;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          float sway = 1.0 - uReduced;
          p.x += sin(uTime * 0.5 + aPhase) * 1.4 * sway;
          p.y += sin(uTime * 0.8 + aPhase * 1.7) * 0.5 * sway + uNight * 1.5;
          p.z += cos(uTime * 0.4 + aPhase * 0.8) * 1.4 * sway;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = (90.0 / max(1.0, -mv.z)) * 1.6;
          float pulse = 0.25 + 0.75 * pow(max(0.0, sin(uTime * 1.6 + aPhase * 3.0)), 2.0);
          vAlpha = pulse * (0.12 + 0.88 * uNight);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        varying float vAlpha;
        void main() {
          vec4 t = texture2D(uMap, gl_PointCoord);
          gl_FragColor = vec4(pow(t.rgb, vec3(2.2)) * 2.2, t.a * vAlpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    return points;
  }, [fireflyCount]);

  const pollen = useMemo(() => {
    const t = makeGlowTexture('#FFF3C4', '#FFD98A');
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(pollenCount * 3);
    const phase = new Float32Array(pollenCount);
    const rnd = rng(888);
    for (let i = 0; i < pollenCount; i++) {
      const x = -18 + rnd() * 36;
      const z = -12 + rnd() * 28;
      pos[i * 3] = x;
      pos[i * 3 + 1] = terrainHeight(x, z) + 0.6 + rnd() * 5.5;
      pos[i * 3 + 2] = z;
      phase[i] = rnd() * 6.28;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: sharedUniforms.uTime, uReduced: sharedUniforms.uReduced, uMap: { value: t } },
      vertexShader: /* glsl */ `
        attribute float aPhase;
        uniform float uTime;
        uniform float uReduced;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          float still = 1.0 - uReduced;
          p.x += (sin(uTime * 0.22 + aPhase) * 1.8 + uTime * 0.12) * still;
          p.y += sin(uTime * 0.4 + aPhase * 2.0) * 0.6 * still;
          p.z += cos(uTime * 0.18 + aPhase * 1.3) * 1.4 * still;
          p.x = mod(p.x + 20.0, 40.0) - 20.0;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = (42.0 / max(1.0, -mv.z)) * 1.5;
          vAlpha = 0.35 + 0.35 * sin(uTime * 0.9 + aPhase * 2.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        varying float vAlpha;
        void main() {
          vec4 t = texture2D(uMap, gl_PointCoord);
          gl_FragColor = vec4(pow(t.rgb, vec3(2.2)) * 1.8, t.a * vAlpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    return points;
  }, [pollenCount]);

  const smoke = useMemo(() => {
    const count = Math.max(1, smokeSources.length) * (quality === 'high' ? 6 : 3);
    const t = makeSmokeTexture();
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const phase = new Float32Array(count);
    const src = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const s = smokeSources[i % Math.max(1, smokeSources.length)] ?? new THREE.Vector3(0, 8, 0);
      src[i * 3] = s.x;
      src[i * 3 + 1] = s.y;
      src[i * 3 + 2] = s.z;
      phase[i] = (i / count) * 6.28 + (i % 7) * 0.3;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    geo.setAttribute('aSrc', new THREE.BufferAttribute(src, 3));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: sharedUniforms.uTime, uMap: { value: t }, uTint: { value: COLORS.cloudCream } },
      vertexShader: /* glsl */ `
        attribute float aPhase;
        attribute vec3 aSrc;
        uniform float uTime;
        varying float vAlpha;
        void main() {
          float life = fract(uTime * 0.09 + aPhase);
          vec3 p = aSrc + vec3(sin(aPhase * 3.0 + life * 4.0) * 0.5 + life * 1.8, life * 4.2, cos(aPhase * 2.0 + life * 3.0) * 0.4);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = (60.0 + life * 130.0) / max(1.0, -mv.z) * 2.0;
          vAlpha = smoothstep(0.0, 0.12, life) * (1.0 - smoothstep(0.55, 1.0, life)) * 0.5;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform vec3 uTint;
        varying float vAlpha;
        void main() {
          vec4 t = texture2D(uMap, gl_PointCoord);
          gl_FragColor = vec4(pow(t.rgb * uTint, vec3(2.2)) * 1.4, t.a * vAlpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      fog: false,
    });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    return points;
  }, [smokeSources, quality]);

  return (
    <group name="v3-foliage">
      {grass && <primitive object={grass} />}
      {flowers && <primitive object={flowers} />}
      <primitive object={fireflies} />
      <primitive object={pollen} />
      <primitive object={smoke} />
    </group>
  );
}
