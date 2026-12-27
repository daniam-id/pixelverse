'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import type { ArtLibrary } from '@/game/art/artData';
import { COLORS, sharedUniforms } from './shared';
import { makeBlobShadowTexture } from './proceduralTextures';
import { TREES, BUILDINGS, PROPS, groundY, type TreePlacement } from '@/game/world/village/layout';
import type { QualityTier } from '@/game/systems/quality';

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

function mulberry(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BILLBOARD_VERT = /* glsl */ `
  vec3 pvBillboardCenter() {
    return (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  }
  vec3 pvBillboardRight(vec3 center) {
    vec3 toCam = cameraPosition - center;
    toCam.y = 0.0;
    float len = length(toCam);
    vec3 fwd = len > 0.001 ? toCam / len : vec3(0.0, 0.0, 1.0);
    return normalize(cross(vec3(0.0, 1.0, 0.0), fwd));
  }
`;

function uvRectFor(art: ArtLibrary, atlas: 'trees' | 'isles' | 'signs', id: string): [number, number, number, number] {
  const m = art.manifest[atlas];
  const cell = m.sprites[id] ?? { col: 0, row: 0 };
  const u0 = cell.col / m.cols;
  const u1 = (cell.col + 1) / m.cols;
  const v1 = 1 - cell.row / m.rows;
  const v0 = 1 - (cell.row + 1) / m.rows;
  return [u0, v0, u1, v1];
}

// ── Trees ────────────────────────────────────────────────────────────────────

function treeSpriteFor(t: TreePlacement): string {
  const h = hashStr(t.id);
  if (t.variant === 'pine') return h < 0.5 ? 'pine-a' : 'pine-b';
  if (t.variant === 'willow') return 'willow-a';
  if (t.variant === 'autumn') return 'autumn-a';
  return h < 0.34 ? 'broadleaf-a' : h < 0.67 ? 'broadleaf-b' : 'broadleaf-c';
}

export function TreeField({ art, quality }: { art: ArtLibrary; quality: QualityTier }) {
  const tex = art.textures.get('trees');
  const { mesh, shadows } = useMemo(() => {
    const m = art.manifest.trees;
    const count = TREES.length;
    const geo = new THREE.PlaneGeometry(1, 1);
    geo.translate(0, 0.5, 0);
    const uvRects = new Float32Array(count * 4);
    const phases = new Float32Array(count);
    const flips = new Float32Array(count);
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: tex },
        uTime: sharedUniforms.uTime,
        uReduced: sharedUniforms.uReduced,
        uFogColor: { value: COLORS.horizonPeach },
        uFogDensity: { value: 0.0042 },
        uTint: { value: new THREE.Color('#FFF4E2') },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uReduced;
        attribute vec4 aUvRect;
        attribute float aPhase;
        attribute float aFlip;
        varying vec2 vUv;
        varying vec3 vWorld;
        varying float vV;
        ${BILLBOARD_VERT}
        void main() {
          vec3 center = pvBillboardCenter();
          float sx = length(instanceMatrix[0].xyz);
          float sy = length(instanceMatrix[1].xyz);
          vec3 right = pvBillboardRight(center);
          float u = position.x + 0.5;
          float v = position.y;
          float sway = sin(uTime * 1.05 + aPhase + center.x * 0.31 + center.z * 0.23) * 0.6 + sin(uTime * 2.4 + aPhase * 1.7) * 0.25;
          float bend = pow(v, 1.8) * 0.05 * sy * sway * (1.0 - uReduced * 0.85);
          vec3 world = center + right * ((u - 0.5) * sx + bend) + vec3(0.0, v * sy, 0.0);
          vWorld = world;
          vV = v;
          float uu = aFlip > 0.5 ? 1.0 - u : u;
          vUv = vec2(mix(aUvRect.x, aUvRect.z, uu), mix(aUvRect.y, aUvRect.w, v));
          gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform vec3 uFogColor;
        uniform float uFogDensity;
        uniform vec3 uTint;
        varying vec2 vUv;
        varying vec3 vWorld;
        varying float vV;
        void main() {
          vec4 t = texture2D(uMap, vUv);
          if (t.a < 0.5) discard;
          vec3 col = t.rgb * uTint;
          col *= mix(0.78, 1.0, smoothstep(0.0, 0.24, vV));
          float fogF = 1.0 - exp(-pow(distance(vWorld, cameraPosition) * uFogDensity, 2.0));
          col = mix(col, uFogColor, fogF);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    const dummy = new THREE.Object3D();
    const shadowGeo = new THREE.PlaneGeometry(1, 1);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: makeBlobShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
      color: '#1A1428',
    });
    const shadows = quality === 'low' ? null : new THREE.InstancedMesh(shadowGeo, shadowMat, count);
    TREES.forEach((t, i) => {
      const sprite = treeSpriteFor(t);
      const rect = uvRectFor(art, 'trees', sprite);
      uvRects.set(rect, i * 4);
      const h = hashStr(t.id + 'p');
      phases[i] = h * Math.PI * 2;
      flips[i] = hashStr(t.id + 'f') < 0.5 ? 1 : 0;
      const height = 6.2 * t.scale;
      const width = height * (m.cellW / m.cellH);
      const y = groundY(t.x, t.z);
      dummy.position.set(t.x, y, t.z);
      dummy.scale.set(width, height, 1);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      if (shadows) {
        dummy.position.set(t.x, y + 0.045, t.z);
        dummy.scale.set(width * 0.72, width * 0.44, 1);
        dummy.updateMatrix();
        shadows.setMatrixAt(i, dummy.matrix);
      }
    });
    geo.setAttribute('aUvRect', new THREE.InstancedBufferAttribute(uvRects, 4));
    geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));
    geo.setAttribute('aFlip', new THREE.InstancedBufferAttribute(flips, 1));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.frustumCulled = false;
    mesh.renderOrder = 1;
    if (shadows) {
      shadows.instanceMatrix.needsUpdate = true;
      shadows.frustumCulled = false;
      shadows.renderOrder = 2;
    }
    return { mesh, shadows };
  }, [art, tex, quality]);

  if (!tex) return null;
  return (
    <group>
      <primitive object={mesh} />
      {shadows ? <primitive object={shadows} /> : null}
    </group>
  );
}

// ── Cloud banks ──────────────────────────────────────────────────────────────

interface CloudLayer {
  id: 'horizon' | 'far' | 'mid' | 'near';
  count: number;
  rMin: number;
  rMax: number;
  yMin: number;
  yMax: number;
  wMin: number;
  wMax: number;
  hMin: number;
  hMax: number;
  driftMin: number;
  driftMax: number;
  order: number;
  opacity: number;
  wisps?: number;
  sector?: [number, number];
}

const CLOUD_LAYERS: CloudLayer[] = [
  { id: 'horizon', count: 10, rMin: 260, rMax: 340, yMin: -15, yMax: -12, wMin: 240, wMax: 340, hMin: 18, hMax: 28, driftMin: 4, driftMax: 9, order: -40, opacity: 0.96 },
  { id: 'far', count: 12, rMin: 150, rMax: 230, yMin: -15, yMax: -12, wMin: 130, wMax: 190, hMin: 16, hMax: 26, driftMin: 5, driftMax: 11, order: -36, opacity: 0.96, wisps: 5 },
  { id: 'mid', count: 12, rMin: 80, rMax: 140, yMin: -14, yMax: -10, wMin: 80, wMax: 120, hMin: 12, hMax: 20, driftMin: 6, driftMax: 13, order: -32, opacity: 0.96 },
  { id: 'near', count: 10, rMin: 56, rMax: 100, yMin: -13, yMax: -8, wMin: 46, wMax: 74, hMin: 10, hMax: 16, driftMin: 7, driftMax: 15, order: -28, opacity: 0.96 },
  { id: 'near', count: 18, rMin: 18, rMax: 58, yMin: -15, yMax: -11, wMin: 18, wMax: 36, hMin: 6, hMax: 11, driftMin: 3, driftMax: 6, order: -24, opacity: 0.98, sector: [Math.PI * 0.18, Math.PI * 0.82] },
  { id: 'near', count: 12, rMin: 30, rMax: 74, yMin: -15, yMax: -11, wMin: 20, wMax: 40, hMin: 6, hMax: 12, driftMin: 3, driftMax: 6, order: -24, opacity: 0.98, sector: [Math.PI * 0.78, Math.PI * 1.22] },
];

function CloudLayerMesh({ art, layer, quality }: { art: ArtLibrary; layer: CloudLayer; quality: QualityTier }) {
  const tex = art.textures.get(`cloud-${layer.id}`);
  const mesh = useMemo(() => {
    const scale = quality === 'high' ? 1 : quality === 'medium' ? 0.78 : 0.58;
    const count = Math.max(4, Math.round(layer.count * scale));
    const wisps = layer.wisps ? Math.max(2, Math.round(layer.wisps * scale)) : 0;
    const total = count + wisps;
    const geo = new THREE.PlaneGeometry(1, 1);
    geo.translate(0, 0.5, 0);
    const phases = new Float32Array(total);
    const drifts = new Float32Array(total);
    const speeds = new Float32Array(total);
    const opacities = new Float32Array(total);
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: tex },
        uTime: sharedUniforms.uTime,
        uHaze: { value: COLORS.horizonPeach },
        uFogDensity: { value: 0.0018 },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        attribute float aPhase;
        attribute float aDrift;
        attribute float aSpeed;
        attribute float aOpacity;
        varying vec2 vUv;
        varying vec3 vWorld;
        varying float vOpacity;
        varying float vU;
        ${BILLBOARD_VERT}
        void main() {
          vec3 center = pvBillboardCenter();
          float sx = length(instanceMatrix[0].xyz);
          float sy = length(instanceMatrix[1].xyz);
          vec3 right = pvBillboardRight(center);
          center += right * sin(uTime * aSpeed + aPhase) * aDrift;
          float u = position.x + 0.5;
          float v = position.y;
          vec3 world = center + right * ((u - 0.5) * sx) + vec3(0.0, v * sy, 0.0);
          vWorld = world;
          vOpacity = aOpacity;
          vU = u;
          vUv = vec2(u, v);
          gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform vec3 uHaze;
        uniform float uFogDensity;
        varying vec2 vUv;
        varying vec3 vWorld;
        varying float vOpacity;
        varying float vU;
        void main() {
          vec4 t = texture2D(uMap, vUv);
          if (t.a < 0.04) discard;
          vec3 col = t.rgb;
          float fogF = 1.0 - exp(-pow(distance(vWorld, cameraPosition) * uFogDensity, 2.0));
          col = mix(col, uHaze, clamp(fogF * 0.55, 0.0, 0.5));
          float edge = smoothstep(0.0, 0.12, vU) * smoothstep(1.0, 0.88, vU);
          gl_FragColor = vec4(col, t.a * vOpacity * edge);
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.InstancedMesh(geo, mat, total);
    const dummy = new THREE.Object3D();
    const rnd = mulberry(1000 + layer.id.length * 77 + layer.count * 13);
    for (let i = 0; i < total; i++) {
      const wisp = i >= count;
      const angle = layer.sector
        ? layer.sector[0] + ((i + 0.5) / count) * (layer.sector[1] - layer.sector[0]) + (rnd() - 0.5) * 0.12
        : (i / count) * Math.PI * 2 + (rnd() - 0.5) * 0.5;
      const radius = wisp ? 170 + rnd() * 90 : layer.rMin + rnd() * (layer.rMax - layer.rMin);
      const y = wisp ? 12 + rnd() * 20 : layer.yMin + rnd() * (layer.yMax - layer.yMin);
      const w = wisp ? 90 + rnd() * 60 : layer.wMin + rnd() * (layer.wMax - layer.wMin);
      const h = wisp ? 22 + rnd() * 12 : layer.hMin + rnd() * (layer.hMax - layer.hMin);
      dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      dummy.scale.set(w, h, 1);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      phases[i] = rnd() * 8;
      drifts[i] = layer.driftMin + rnd() * (layer.driftMax - layer.driftMin);
      speeds[i] = 0.05 + rnd() * 0.07;
      opacities[i] = wisp ? 0.72 : layer.opacity;
    }
    geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));
    geo.setAttribute('aDrift', new THREE.InstancedBufferAttribute(drifts, 1));
    geo.setAttribute('aSpeed', new THREE.InstancedBufferAttribute(speeds, 1));
    geo.setAttribute('aOpacity', new THREE.InstancedBufferAttribute(opacities, 1));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.frustumCulled = false;
    mesh.renderOrder = layer.order;
    return mesh;
  }, [art, layer, quality, tex]);

  if (!tex) return null;
  return <primitive object={mesh} />;
}

export function CloudBanks({ art, quality }: { art: ArtLibrary; quality: QualityTier }) {
  return (
    <group>
      {CLOUD_LAYERS.map((layer) => (
        <CloudLayerMesh key={layer.id} art={art} layer={layer} quality={quality} />
      ))}
    </group>
  );
}

// ── Distant isles ────────────────────────────────────────────────────────────

interface IsleInstance {
  sprite: string;
  x: number;
  y: number;
  z: number;
  width: number;
  haze: number;
}

const ISLE_INSTANCES: IsleInstance[] = [
  { sprite: 'gate', x: -42, y: -4, z: 70, width: 58, haze: 0.0 },
  { sprite: 'archive', x: 66, y: 8, z: -72, width: 58, haze: 0.02 },
  { sprite: 'workshop', x: 84, y: 5, z: -24, width: 54, haze: 0.02 },
  { sprite: 'sanctuary', x: 58, y: 8, z: -46, width: 56, haze: 0.04 },
  { sprite: 'journey-tower', x: -104, y: 16, z: -142, width: 74, haze: 0.04 },
  { sprite: 'far-isle', x: -160, y: 16, z: -80, width: 74, haze: 0.06 },
  { sprite: 'far-isle', x: 150, y: 18, z: -130, width: 84, haze: 0.06 },
  { sprite: 'far-isle', x: -180, y: 8, z: 70, width: 68, haze: 0.06 },
  { sprite: 'far-isle', x: 170, y: 10, z: 80, width: 76, haze: 0.06 },
  { sprite: 'far-isle', x: 44, y: 24, z: -220, width: 94, haze: 0.06 },
  { sprite: 'far-isle', x: -86, y: 20, z: -200, width: 80, haze: 0.06 },
  { sprite: 'far-isle', x: 210, y: 8, z: -44, width: 64, haze: 0.06 },
  { sprite: 'far-isle', x: -210, y: 12, z: -34, width: 68, haze: 0.06 },
];

export function IsleField({ art }: { art: ArtLibrary }) {
  const tex = art.textures.get('isles');
  const mesh = useMemo(() => {
    const m = art.manifest.isles;
    const count = ISLE_INSTANCES.length;
    const geo = new THREE.PlaneGeometry(1, 1);
    const anchorV = m.anchorY / m.cellH;
    geo.translate(0, 0.5 - anchorV, 0);
    const uvRects = new Float32Array(count * 4);
    const hazes = new Float32Array(count);
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: tex },
        uHaze: { value: COLORS.horizonPeach },
        uFogDensity: { value: 0.0016 },
      },
      vertexShader: /* glsl */ `
        attribute vec4 aUvRect;
        attribute float aHaze;
        varying vec2 vUv;
        varying vec3 vWorld;
        varying float vHaze;
        ${BILLBOARD_VERT}
        void main() {
          vec3 center = pvBillboardCenter();
          float sx = length(instanceMatrix[0].xyz);
          float sy = length(instanceMatrix[1].xyz);
          vec3 right = pvBillboardRight(center);
          float u = position.x + 0.5;
          float v = position.y + ${anchorV.toFixed(4)};
          vec3 world = center + right * ((u - 0.5) * sx) + vec3(0.0, position.y * sy, 0.0);
          vWorld = world;
          vHaze = aHaze;
          vUv = vec2(mix(aUvRect.x, aUvRect.z, u), mix(aUvRect.y, aUvRect.w, v));
          gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform vec3 uHaze;
        uniform float uFogDensity;
        varying vec2 vUv;
        varying vec3 vWorld;
        varying float vHaze;
        void main() {
          vec4 t = texture2D(uMap, vUv);
          if (t.a < 0.5) discard;
          vec3 col = t.rgb;
          float fogF = 1.0 - exp(-pow(distance(vWorld, cameraPosition) * uFogDensity, 2.0));
          col = mix(col, uHaze, clamp(fogF * 0.55 + vHaze, 0.0, 0.42));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    const dummy = new THREE.Object3D();
    ISLE_INSTANCES.forEach((inst, i) => {
      uvRects.set(uvRectFor(art, 'isles', inst.sprite), i * 4);
      hazes[i] = inst.haze;
      const height = inst.width * (m.cellH / m.cellW);
      dummy.position.set(inst.x, inst.y, inst.z);
      dummy.scale.set(inst.width, height, 1);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    geo.setAttribute('aUvRect', new THREE.InstancedBufferAttribute(uvRects, 4));
    geo.setAttribute('aHaze', new THREE.InstancedBufferAttribute(hazes, 1));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.frustumCulled = false;
    mesh.renderOrder = -45;
    return mesh;
  }, [art, tex]);

  if (!tex) return null;
  return <primitive object={mesh} />;
}

// ── Horizon ridges ───────────────────────────────────────────────────────────

export function RidgeLayers({ art }: { art: ArtLibrary }) {
  const far = art.textures.get('ridge-far');
  const mid = art.textures.get('ridge-mid');
  const near = art.textures.get('ridge-near');
  const layers = useMemo(
    () => [
      { tex: far, radius: 380, height: 134, y: 8, repeat: 3, order: -60 },
      { tex: mid, radius: 200, height: 104, y: 2, repeat: 4, order: -58 },
      { tex: near, radius: 92, height: 104, y: -12, repeat: 6, order: -56 },
    ],
    [far, mid, near],
  );
  return (
    <group>
      {layers.map((l, i) => {
        if (!l.tex) return null;
        const t = l.tex.clone();
        t.wrapS = THREE.RepeatWrapping;
        t.repeat.set(l.repeat, 1);
        t.needsUpdate = true;
        return (
          <mesh key={i} position={[0, l.y, 0]} renderOrder={l.order} frustumCulled={false}>
            <cylinderGeometry args={[l.radius, l.radius, l.height, 48, 1, true]} />
            <meshBasicMaterial map={t} transparent alphaTest={0.5} side={THREE.BackSide} depthWrite={false} fog={false} />
          </mesh>
        );
      })}
    </group>
  );
}

// ── Signs ────────────────────────────────────────────────────────────────────

interface SignPlacement {
  sprite: string;
  x: number;
  y: number;
  z: number;
  ry: number;
  w: number;
  h: number;
}

function buildingSign(buildingId: string, lx: number, ly: number, lz: number, ry: number, w: number, h: number, sprite: string): SignPlacement | null {
  const b = BUILDINGS.find((x) => x.id === buildingId);
  if (!b) return null;
  const cos = Math.cos(b.rotY);
  const sin = Math.sin(b.rotY);
  const y = groundY(b.x, b.z) - 0.06;
  const nx = lx + 0.09 * Math.sin(ry);
  const nz = lz + 0.09 * Math.cos(ry);
  return {
    sprite,
    x: b.x + nx * cos + nz * sin,
    y: y + ly,
    z: b.z - nx * sin + nz * cos,
    ry: b.rotY + ry,
    w,
    h,
  };
}

function buildSignPlacements(): SignPlacement[] {
  const out: SignPlacement[] = [];
  const elder = buildingSign('elders-house', -2.95, 2.25, 2.9 + 0.06, 0, 0.95, 0.63, 'elder');
  const inn = buildingSign('inn', 3.4, 2.72, 3.4 + 0.96, Math.PI / 2, 1.15, 0.77, 'inn');
  const workshop = buildingSign('workshop', -2.3, 2.85, 2.6 - 0.02, 0, 1.0, 0.67, 'workshop');
  for (const s of [elder, inn, workshop]) if (s) out.push(s);
  const board = PROPS.find((p) => p.id === 'sign-arrival');
  if (board) {
    const cos = Math.cos(board.rotY);
    const sin = Math.sin(board.rotY);
    const y = groundY(board.x, board.z);
    out.push({ sprite: 'arrival', x: board.x + 0.46 * sin, y: y + 1.55, z: board.z + 0.46 * cos, ry: board.rotY, w: 1.3, h: 0.87 });
  }
  const post = PROPS.find((p) => p.id === 'signpost');
  if (post) {
    const y = groundY(post.x, post.z);
    const boards: [number, number, number, string][] = [
      [2.35, 0.35, 1.15, 'windmill'],
      [1.95, -0.75, 1.0, 'green'],
      [1.55, 1.9, 0.95, 'elder'],
    ];
    for (const [by, ry, w, sprite] of boards) {
      const cos = Math.cos(ry);
      const sin = Math.sin(ry);
      out.push({ sprite, x: post.x + 0.08 * sin, y: y + by, z: post.z + 0.08 * cos, ry: post.rotY + ry, w, h: w * (64 / 96) });
    }
  }
  return out;
}

export function SignPlanes({ art }: { art: ArtLibrary }) {
  const tex = art.textures.get('signs');
  const mesh = useMemo(() => {
    if (!tex) return null;
    const placements = buildSignPlacements();
    const pos: number[] = [];
    const uvs: number[] = [];
    const idx: number[] = [];
    placements.forEach((p, i) => {
      const rect = uvRectFor(art, 'signs', p.sprite);
      const cos = Math.cos(p.ry);
      const sin = Math.sin(p.ry);
      const corners: [number, number][] = [
        [-p.w / 2, -p.h / 2],
        [p.w / 2, -p.h / 2],
        [p.w / 2, p.h / 2],
        [-p.w / 2, p.h / 2],
      ];
      for (const [lx, ly] of corners) {
        pos.push(p.x + lx * cos, p.y + ly, p.z - lx * sin);
        uvs.push(rect[0] + (lx / p.w + 0.5) * (rect[2] - rect[0]), rect[1] + (ly / p.h + 0.5) * (rect[3] - rect[1]));
      }
      const b = i * 4;
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, color: '#F2E6D2' });
    const m = new THREE.Mesh(geo, mat);
    m.renderOrder = 3;
    return m;
  }, [art, tex]);
  if (!mesh) return null;
  return <primitive object={mesh} />;
}
