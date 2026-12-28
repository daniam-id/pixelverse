'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { sharedUniforms } from '@/game/scene/shared';
import { makeBlobShadowTexture } from '@/game/scene/proceduralTextures';
import { v2Runtime } from '@/game/v2/state';
import { V3_TREES, v3GroundY } from './layout';
import { treeHalfWidth } from './treeFade';
import { V3_FOG, V3_FOG_COLOR, V3_FOG_DENSITY } from './V3Terrain';
import { asset } from '@/content/paths';

const ATLAS_COLS = 4;
const ATLAS_ROWS = 2;
const CELL_W = 128;
const CELL_H = 192;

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

/** Painted pixel-art tree billboards placed in the 3D world (replaces 3D canopy blobs). */
export function V3Trees({ quality }: { quality: 'high' | 'medium' | 'low' }) {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  const mood = useRef({ value: 0 });
  const player = useRef({ value: new THREE.Vector3() });
  const matRef = useRef<THREE.ShaderMaterial | null>(null);
  const warmTint = useMemo(() => new THREE.Color('#FFF4E2'), []);
  const roseTint = useMemo(() => new THREE.Color('#FFE4CC'), []);
  useFrame((_, delta) => {
    const rt = v2Runtime;
    const k = 1 - Math.exp(-Math.min(delta, 0.1) * 2.2);
    const target = rt.heroShot === 'sanctuary' || (rt.heroShot === null && (rt.district === 'sanctuary' || rt.district === 'stair')) ? 1 : 0;
    mood.current.value += (target - mood.current.value) * k;
    player.current.value.set(rt.x, 0, rt.z);
    const mat = matRef.current;
    if (mat) {
      (mat.uniforms.uFogColor.value as THREE.Color).copy(V3_FOG.color);
      const rose = rt.heroShot === 'kingdom' || (rt.heroShot === null && (rt.district === 'kingdom' || rt.district === 'bridge'));
      (mat.uniforms.uTint.value as THREE.Color).lerp(rose ? roseTint : warmTint, k);
    }
  });
  useEffect(() => {
    let cancelled = false;
    new THREE.TextureLoader()
      .loadAsync(asset('/art/trees.png'))
      .then((t) => {
        if (cancelled) return;
        t.colorSpace = THREE.SRGBColorSpace;
        t.magFilter = THREE.NearestFilter;
        t.minFilter = THREE.LinearMipmapLinearFilter;
        t.generateMipmaps = true;
        t.needsUpdate = true;
        setTex(t);
      })
      .catch((err) => console.error('[v3] tree atlas load failed', err));
    return () => {
      cancelled = true;
    };
  }, []);

  const { mesh, shadows } = useMemo(() => {
    if (!tex) return { mesh: null, shadows: null };
    const count = V3_TREES.length;
    const geo = new THREE.PlaneGeometry(1, 1);
    geo.translate(0, 0.5, 0);
    const uvRects = new Float32Array(count * 4);
    const phases = new Float32Array(count);
    const flips = new Float32Array(count);
    const halves = new Float32Array(count);
    const fades = new Float32Array(count);
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: tex },
        uTime: sharedUniforms.uTime,
        uReduced: sharedUniforms.uReduced,
        uFogColor: { value: new THREE.Color(V3_FOG_COLOR) },
        uFogDensity: { value: V3_FOG_DENSITY },
        uTint: { value: new THREE.Color('#FFF4E2') },
        uMood: mood.current,
        uPlayer: player.current,
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uReduced;
        uniform vec3 uPlayer;
        attribute vec4 aUvRect;
        attribute float aPhase;
        attribute float aFlip;
        attribute float aHalf;
        attribute float aFade;
        varying vec2 vUv;
        varying vec3 vWorld;
        varying float vV;
        varying float vHide;
        ${BILLBOARD_VERT}
        void main() {
          vec3 center = pvBillboardCenter();
          float sx = length(instanceMatrix[0].xyz);
          float sy = length(instanceMatrix[1].xyz);
          vec3 right = pvBillboardRight(center);
          float u = position.x + 0.5;
          float v = position.y;
          // camera-aware foliage: shrink trees that sit between the camera and the traveler, or that the camera is inside
          float hide = 1.0;
          if (aFade > 0.5) {
            vec2 camXZ = cameraPosition.xz;
            vec2 ab = uPlayer.xz - camXZ;
            float abLen2 = max(dot(ab, ab), 0.0001);
            float tSeg = clamp(dot(center.xz - camXZ, ab) / abLen2, 0.0, 1.0);
            float segDist = length(center.xz - (camXZ + ab * tSeg));
            float between = smoothstep(0.02, 0.1, tSeg) * (1.0 - smoothstep(0.84, 0.96, tSeg));
            float lineHide = mix(1.0, smoothstep(aHalf * 0.85, aHalf * 1.9 + 0.25, segDist), between);
            float camDist = length(center.xz - camXZ);
            float nearHide = smoothstep(aHalf + 1.2, aHalf + 3.0, camDist);
            hide = min(lineHide, nearHide);
          }
          float sway = sin(uTime * 1.05 + aPhase + center.x * 0.31 + center.z * 0.23) * 0.6 + sin(uTime * 2.4 + aPhase * 1.7) * 0.25;
          float bend = pow(v, 1.8) * 0.05 * sy * sway * (1.0 - uReduced) * hide;
          vec3 world = center + right * ((u - 0.5) * sx * hide + bend) + vec3(0.0, v * sy * hide, 0.0);
          vWorld = world;
          vV = v;
          vHide = hide;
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
        uniform float uMood;
        varying vec2 vUv;
        varying vec3 vWorld;
        varying float vV;
        varying float vHide;
        void main() {
          if (vHide < 0.02) discard;
          vec4 t = texture2D(uMap, vUv);
          if (t.a < 0.5) discard;
          vec3 col = t.rgb * uTint;
          // blue hour: pull the warm rim light toward a cool moonlit edge
          float warm = smoothstep(0.0, 0.35, col.r - col.b);
          col = mix(col, vec3(0.72, 0.86, 0.95) * (0.55 + 0.45 * col.g), uMood * warm * 0.8);
          col *= mix(0.8, 1.0, smoothstep(0.0, 0.24, vV));
          float fogF = 1.0 - exp(-pow(distance(vWorld, cameraPosition) * uFogDensity, 2.0));
          col = mix(col, uFogColor, fogF);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      side: THREE.DoubleSide,
    });
    matRef.current = mat;
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    const dummy = new THREE.Object3D();
    const shadowGeo = new THREE.PlaneGeometry(1, 1);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.ShaderMaterial({
      uniforms: { uMap: { value: makeBlobShadowTexture() }, uPlayer: player.current, uColor: { value: new THREE.Color('#1A1428') }, uOpacity: { value: 0.7 } },
      vertexShader: /* glsl */ `
        uniform vec3 uPlayer;
        attribute float aHalf;
        attribute float aFade;
        varying vec2 vUv;
        varying float vHide;
        void main() {
          vec3 center = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          float hide = 1.0;
          if (aFade > 0.5) {
            vec2 camXZ = cameraPosition.xz;
            vec2 ab = uPlayer.xz - camXZ;
            float abLen2 = max(dot(ab, ab), 0.0001);
            float tSeg = clamp(dot(center.xz - camXZ, ab) / abLen2, 0.0, 1.0);
            float segDist = length(center.xz - (camXZ + ab * tSeg));
            float between = smoothstep(0.02, 0.1, tSeg) * (1.0 - smoothstep(0.84, 0.96, tSeg));
            float lineHide = mix(1.0, smoothstep(aHalf * 0.85, aHalf * 1.9 + 0.25, segDist), between);
            float camDist = length(center.xz - camXZ);
            float nearHide = smoothstep(aHalf + 1.2, aHalf + 3.0, camDist);
            hide = min(lineHide, nearHide);
          }
          vHide = hide;
          vUv = uv;
          vec3 p = position * vec3(hide, 1.0, hide);
          gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec2 vUv;
        varying float vHide;
        void main() {
          float a = texture2D(uMap, vUv).a * uOpacity * vHide;
          if (a < 0.01) discard;
          gl_FragColor = vec4(uColor, a);
        }
      `,
      transparent: true,
      depthWrite: false,
    });
    const shadows = quality === 'low' ? null : new THREE.InstancedMesh(shadowGeo, shadowMat, count);
    V3_TREES.forEach((t, i) => {
      const [col, row] = t.cell;
      const u0 = col / ATLAS_COLS;
      const u1 = (col + 1) / ATLAS_COLS;
      const v1 = 1 - row / ATLAS_ROWS;
      const v0 = 1 - (row + 1) / ATLAS_ROWS;
      uvRects.set([u0, v0, u1, v1], i * 4);
      phases[i] = (i * 1.7 + t.x * 0.31) % 6.28;
      flips[i] = t.flip ? 1 : 0;
      halves[i] = treeHalfWidth(t);
      fades[i] = t.x > 30 ? 1 : 0;
      const isBush = col === 3 && row === 1;
      const height = (isBush ? 2.6 : 6.2) * t.scale;
      const width = height * (CELL_W / CELL_H);
      const y = v3GroundY(t.x, t.z);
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
    geo.setAttribute('aHalf', new THREE.InstancedBufferAttribute(halves, 1));
    geo.setAttribute('aFade', new THREE.InstancedBufferAttribute(fades, 1));
    shadowGeo.setAttribute('aHalf', new THREE.InstancedBufferAttribute(halves, 1));
    shadowGeo.setAttribute('aFade', new THREE.InstancedBufferAttribute(fades, 1));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.frustumCulled = false;
    mesh.renderOrder = 1;
    if (shadows) {
      shadows.instanceMatrix.needsUpdate = true;
      shadows.frustumCulled = false;
      shadows.renderOrder = 2;
    }
    return { mesh, shadows };
  }, [tex, quality]);

  if (!mesh) return null;
  return (
    <group name="v3-trees">
      <primitive object={mesh} />
      {shadows ? <primitive object={shadows} /> : null}
    </group>
  );
}
