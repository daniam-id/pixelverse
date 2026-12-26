import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { COLORS, GLSL_COMMON, sharedUniforms } from './shared';
import {
  makeBirdTexture,
  makeButterflyTexture,
  makeFlowerTexture,
  makeGlowTexture,
  makeGrassBladeTexture,
  makeLeafTexture,
  makeSmokeTexture,
} from './proceduralTextures';
import { createGrassTuftGeometry } from '@/game/world/kit';
import type { Collider } from '@/game/world/kit';
import { GREEN_CENTER, nearestPath, nearestStream, terrainHeight, terrainNormal } from '@/game/world/terrain';
import { TREES, type TreePlacement } from '@/game/world/village/layout';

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

function scatter(count: number, seed: number, colliders: Collider[], minStream: number, allowPlaza: boolean): { x: number; z: number; y: number }[] {
  const rnd = rng(seed);
  const out: { x: number; z: number; y: number }[] = [];
  let guard = 0;
  while (out.length < count && guard < count * 30) {
    guard++;
    const x = -25 + rnd() * 51;
    const z = -20 + rnd() * 37;
    const y = terrainHeight(x, z);
    if (y < -0.8) continue;
    const n = terrainNormal(x, z, 0.5);
    if (n.y < 0.86) continue;
    const s = nearestStream(x, z);
    if (s.dist < minStream) continue;
    const p = nearestPath(x, z);
    if (p.dist < p.width / 2 + 0.35) continue;
    const gd = Math.hypot(x - GREEN_CENTER.x, z - GREEN_CENTER.z);
    if (!allowPlaza && gd < GREEN_CENTER.r + 0.2) continue;
    if (insideCollider(x, z, colliders, 0.25)) continue;
    out.push({ x, z, y });
  }
  return out;
}

const GRASS_VERT = /* glsl */ `
  attribute float aPhase;
  attribute float aTint;
  uniform float uTime;
  varying vec2 vUv;
  varying float vTint;
  varying vec3 vWorld;
  varying vec3 vColor;
  void main() {
    vUv = uv;
    vTint = aTint;
    #ifdef USE_INSTANCING_COLOR
      vColor = instanceColor;
    #else
      vColor = vec3(1.0);
    #endif
    vec3 center = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    float sx = length(instanceMatrix[0].xyz);
    float sy = length(instanceMatrix[1].xyz);
    vec3 p = position * vec3(sx, sy, sx);
    float sway = sin(uTime * 1.8 + aPhase + center.x * 0.4) * 0.5 + sin(uTime * 3.1 + aPhase * 2.0) * 0.25;
    p.x += sway * uv.y * 0.2 * sy;
    p.z += cos(uTime * 1.4 + aPhase) * uv.y * 0.08 * sy;
    vec3 wp = center + p;
    vWorld = wp;
    gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
  }
`;

const GRASS_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec3 uSunColor;
  uniform vec3 uAmbient;
  uniform vec3 uFogColor;
  uniform float uFogDensity;
  varying vec2 vUv;
  varying float vTint;
  varying vec3 vWorld;
  varying vec3 vColor;
  void main() {
    vec4 t = texture2D(uMap, vUv);
    if (t.a < 0.45) discard;
    vec3 col = t.rgb * vTint * vColor;
    col *= mix(0.62, 1.15, vUv.y);
    col *= uAmbient + uSunColor * 0.62;
    float fogF = 1.0 - exp(-pow(distance(vWorld, cameraPosition) * uFogDensity, 2.0));
    col = mix(col, uFogColor, fogF);
    gl_FragColor = vec4(col, 1.0);
  }
`;

function makeFieldMaterial(map: THREE.Texture, windScale: number) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: sharedUniforms.uTime,
      uMap: { value: map },
      uSunColor: { value: COLORS.sunGold },
      uAmbient: { value: new THREE.Color('#8A7AA8') },
      uFogColor: { value: COLORS.horizonPeach },
      uFogDensity: { value: 0.0042 },
      uWindScale: { value: windScale },
    },
    vertexShader: GRASS_VERT,
    fragmentShader: GRASS_FRAG,
    side: THREE.DoubleSide,
    fog: false,
  });
}

export function Foliage({ quality, colliders, smokeSources }: { quality: 'high' | 'medium' | 'low'; colliders: Collider[]; smokeSources: THREE.Vector3[] }) {
  const grassCount = quality === 'high' ? 1900 : quality === 'medium' ? 1000 : 420;
  const flowerCount = quality === 'high' ? 240 : quality === 'medium' ? 140 : 60;
  const fireflyCount = quality === 'high' ? 44 : quality === 'medium' ? 24 : 10;
  const pollenCount = quality === 'high' ? 90 : quality === 'medium' ? 50 : 18;
  const leafCount = quality === 'high' ? 26 : quality === 'medium' ? 14 : 6;
  const butterflyCount = quality === 'high' ? 8 : quality === 'medium' ? 5 : 3;
  const birdCount = quality === 'high' ? 12 : quality === 'medium' ? 8 : 4;

  const grass = useMemo(() => {
    const geo = createGrassTuftGeometry();
    const mat = makeFieldMaterial(makeGrassBladeTexture(), 1);
    const mesh = new THREE.InstancedMesh(geo, mat, grassCount);
    const pts = scatter(grassCount, 1337, colliders, 2.1, false);
    const phases = new Float32Array(grassCount);
    const tints = new Float32Array(grassCount);
    const dummy = new THREE.Object3D();
    const rnd = rng(99);
    for (let i = 0; i < grassCount; i++) {
      const p = pts[i] ?? { x: 0, z: 0, y: 0 };
      dummy.position.set(p.x, p.y - 0.02, p.z);
      dummy.rotation.set(0, rnd() * Math.PI, 0);
      const s = 0.75 + rnd() * 0.75;
      dummy.scale.set(s, s * (0.8 + rnd() * 0.5), s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      phases[i] = rnd() * 6.28;
      tints[i] = 0.82 + rnd() * 0.3;
    }
    geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));
    geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(tints, 1));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.frustumCulled = false;
    mesh.receiveShadow = false;
    return mesh;
  }, [grassCount, colliders]);

  const flowers = useMemo(() => {
    const geo = createGrassTuftGeometry();
    const mat = makeFieldMaterial(makeFlowerTexture(), 1);
    const mesh = new THREE.InstancedMesh(geo, mat, flowerCount);
    const pts = scatter(flowerCount, 4242, colliders, 2.6, false);
    const phases = new Float32Array(flowerCount);
    const tints = new Float32Array(flowerCount);
    const dummy = new THREE.Object3D();
    const rnd = rng(77);
    const palette = [
      [1, 1, 1],
      [1.0, 0.82, 0.5],
      [1.0, 0.62, 0.42],
      [0.72, 0.86, 1.0],
      [0.86, 0.72, 1.0],
    ];
    for (let i = 0; i < flowerCount; i++) {
      const p = pts[i] ?? { x: 0, z: 0, y: 0 };
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, rnd() * Math.PI, 0);
      const s = 0.6 + rnd() * 0.5;
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      phases[i] = rnd() * 6.28;
      const c = palette[Math.floor(rnd() * palette.length)];
      tints[i] = c[0];
      // pack tint via color attribute on geometry is shared; use per-instance color instead
      mesh.setColorAt(i, new THREE.Color(c[0], c[1], c[2]));
    }
    geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));
    geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(tints, 1));
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.frustumCulled = false;
    return mesh;
  }, [flowerCount, colliders]);

  const fireflies = useMemo(() => {
    const tex = makeGlowTexture('#FFF6C8', '#FFC857');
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
      uniforms: { uTime: sharedUniforms.uTime, uMap: { value: tex } },
      vertexShader: /* glsl */ `
        attribute float aPhase;
        uniform float uTime;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          p.x += sin(uTime * 0.5 + aPhase) * 1.4;
          p.y += sin(uTime * 0.8 + aPhase * 1.7) * 0.5;
          p.z += cos(uTime * 0.4 + aPhase * 0.8) * 1.4;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = (90.0 / max(1.0, -mv.z)) * 1.6;
          vAlpha = 0.25 + 0.75 * pow(max(0.0, sin(uTime * 1.6 + aPhase * 3.0)), 2.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        varying float vAlpha;
        void main() {
          vec4 t = texture2D(uMap, gl_PointCoord);
          gl_FragColor = vec4(t.rgb * 1.6, t.a * vAlpha);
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
    const tex = makeGlowTexture('#FFF3C4', '#FFD98A');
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
      uniforms: { uTime: sharedUniforms.uTime, uMap: { value: tex } },
      vertexShader: /* glsl */ `
        attribute float aPhase;
        uniform float uTime;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          p.x += sin(uTime * 0.22 + aPhase) * 1.8 + uTime * 0.12;
          p.y += sin(uTime * 0.4 + aPhase * 2.0) * 0.6;
          p.z += cos(uTime * 0.18 + aPhase * 1.3) * 1.4;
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
          gl_FragColor = vec4(t.rgb * 1.3, t.a * vAlpha);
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

  const leafData = useMemo(() => {
    const rnd = rng(2024);
    const trees = TREES.filter((t) => t.variant !== 'pine');
    return Array.from({ length: leafCount }, (_, i) => {
      const t = trees[i % trees.length] as TreePlacement;
      return {
        x: t.x + (rnd() - 0.5) * 4.5,
        z: t.z + (rnd() - 0.5) * 4.5,
        y0: terrainHeight(t.x, t.z) + 3.5 + rnd() * 2.5,
        speed: 0.35 + rnd() * 0.35,
        phase: rnd() * 10,
        tumble: 1.2 + rnd() * 2.2,
        drift: 0.5 + rnd() * 0.8,
      };
    });
  }, [leafCount]);

  const butterflies = useMemo(() => {
    const geo = new THREE.PlaneGeometry(0.42, 0.32);
    const tex = makeButterflyTexture();
    const phases = new Float32Array(butterflyCount);
    const anchors = new Float32Array(butterflyCount * 3);
    const rnd = rng(31337);
    const anchorsList: [number, number][] = [
      [3.4, -1.7],
      [-3.9, 3.4],
      [0.6, -3.6],
      [-11.2, 3.6],
      [8.6, -4.2],
      [-7.0, 5.2],
      [2.4, 10.9],
      [-5.2, 2.7],
    ];
    for (let i = 0; i < butterflyCount; i++) {
      const a = anchorsList[i % anchorsList.length];
      anchors[i * 3] = a[0];
      anchors[i * 3 + 1] = terrainHeight(a[0], a[1]) + 1.1 + rnd() * 0.6;
      anchors[i * 3 + 2] = a[1];
      phases[i] = rnd() * 6.28;
    }
    geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));
    geo.setAttribute('aAnchor', new THREE.InstancedBufferAttribute(anchors, 3));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: sharedUniforms.uTime, uMap: { value: tex } },
      vertexShader: /* glsl */ `
        attribute float aPhase;
        attribute vec3 aAnchor;
        uniform float uTime;
        varying vec2 vUv;
        varying float vFade;
        void main() {
          float t = uTime * 0.55 + aPhase;
          vec3 center = aAnchor + vec3(sin(t) * 1.5 + sin(t * 2.3) * 0.4, sin(t * 1.7) * 0.45, cos(t * 0.8) * 1.2);
          vec4 mv = modelViewMatrix * vec4(center, 1.0);
          mv.xy += position.xy;
          float frame = step(0.5, fract(uTime * 7.0 + aPhase * 3.0));
          vUv = vec2((uv.x + frame) * 0.5, uv.y);
          vFade = 1.0;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        varying vec2 vUv;
        void main() {
          vec4 t = texture2D(uMap, vUv);
          if (t.a < 0.4) discard;
          gl_FragColor = vec4(t.rgb * 1.15, 1.0);
        }
      `,
      side: THREE.DoubleSide,
      fog: false,
    });
    const mesh = new THREE.InstancedMesh(geo, mat, butterflyCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < butterflyCount; i++) {
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.frustumCulled = false;
    return mesh;
  }, [butterflyCount]);

  const birds = useMemo(() => {
    const geo = new THREE.PlaneGeometry(2.1, 1.05);
    const tex = makeBirdTexture();
    const phases = new Float32Array(birdCount);
    const anchors = new Float32Array(birdCount * 3);
    const radii = new Float32Array(birdCount);
    const rnd = rng(606);
    for (let i = 0; i < birdCount; i++) {
      const flock = i % 3;
      const cx = flock === 0 ? 2 : flock === 1 ? -34 : 26;
      const cy = flock === 0 ? 24 : flock === 1 ? 18 : 20;
      const cz = flock === 0 ? -34 : flock === 1 ? 26 : -6;
      anchors[i * 3] = cx + (rnd() - 0.5) * 10;
      anchors[i * 3 + 1] = cy + (rnd() - 0.5) * 5;
      anchors[i * 3 + 2] = cz + (rnd() - 0.5) * 10;
      radii[i] = 8 + rnd() * 14;
      phases[i] = rnd() * 6.28;
    }
    geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));
    geo.setAttribute('aAnchor', new THREE.InstancedBufferAttribute(anchors, 3));
    geo.setAttribute('aRadius', new THREE.InstancedBufferAttribute(radii, 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: sharedUniforms.uTime, uMap: { value: tex }, uTint: { value: new THREE.Color('#2B2118') } },
      vertexShader: /* glsl */ `
        attribute float aPhase;
        attribute vec3 aAnchor;
        attribute float aRadius;
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          float t = uTime * 0.16 + aPhase;
          vec3 center = aAnchor + vec3(cos(t) * aRadius, sin(t * 2.0) * 1.5, sin(t) * aRadius);
          vec4 mv = modelViewMatrix * vec4(center, 1.0);
          float flap = 0.65 + 0.35 * sin(uTime * 6.0 + aPhase * 5.0);
          mv.xy += position.xy * vec2(1.0, flap);
          vUv = uv;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform vec3 uTint;
        varying vec2 vUv;
        void main() {
          vec4 t = texture2D(uMap, vUv);
          if (t.a < 0.4) discard;
          gl_FragColor = vec4(mix(t.rgb, uTint, 0.75), 1.0);
        }
      `,
      side: THREE.DoubleSide,
      fog: false,
    });
    const mesh = new THREE.InstancedMesh(geo, mat, birdCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < birdCount; i++) {
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.frustumCulled = false;
    return mesh;
  }, [birdCount]);

  const smoke = useMemo(() => {
    const count = Math.max(1, smokeSources.length) * (quality === 'high' ? 7 : 4);
    const tex = makeSmokeTexture();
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
      uniforms: { uTime: sharedUniforms.uTime, uMap: { value: tex }, uTint: { value: COLORS.cloudCream } },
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
          vAlpha = smoothstep(0.0, 0.12, life) * (1.0 - smoothstep(0.55, 1.0, life)) * 0.55;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform vec3 uTint;
        varying float vAlpha;
        void main() {
          vec4 t = texture2D(uMap, gl_PointCoord);
          gl_FragColor = vec4(t.rgb * uTint, t.a * vAlpha);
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

  const leafMaterial = useMemo(() => new THREE.MeshBasicMaterial({ map: makeLeafTexture(), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide }), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const leavesRef = useRef<THREE.InstancedMesh>(null);
  useFrame(() => {
    const mesh = leavesRef.current;
    if (!mesh) return;
    const t = sharedUniforms.uTime.value;
    for (let i = 0; i < leafCount; i++) {
      const d = leafData[i];
      const cycle = 7.0;
      const life = ((t * d.speed + d.phase) % cycle) / cycle;
      const y = d.y0 - life * 5.5;
      dummy.position.set(
        d.x + Math.sin(t * d.drift + d.phase) * 1.3 + life * 2.2,
        y,
        d.z + Math.cos(t * d.drift * 0.8 + d.phase) * 1.1,
      );
      dummy.rotation.set(t * d.tumble + d.phase, t * d.tumble * 0.7, Math.sin(t * d.tumble * 0.5) * 0.8);
      const s = Math.sin(life * Math.PI);
      dummy.scale.setScalar(0.5 + s * 0.7);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <primitive object={grass} />
      <primitive object={flowers} />
      <primitive object={fireflies} />
      <primitive object={pollen} />
      <primitive object={butterflies} />
      <primitive object={birds} />
      <primitive object={smoke} />
      <instancedMesh ref={leavesRef} args={[undefined, undefined, leafCount]} material={leafMaterial} frustumCulled={false}>
        <planeGeometry args={[0.32, 0.32]} />
      </instancedMesh>
    </group>
  );
}
