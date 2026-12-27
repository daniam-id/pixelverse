'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { sharedUniforms } from '@/game/scene/shared';
import { makeBlobShadowTexture, makeGlowTexture } from '@/game/scene/proceduralTextures';
import { directionFromFacing, type SpriteLibrary } from '@/game/characters/spriteData';
import type { SpriteRuntime } from '@/game/state/runtime';
import type { PointLightDef } from '@/game/scene/Lighting';
import { V3_FOG_COLOR, V3_FOG_DENSITY } from './V3Terrain';

const PX = 2.3 / 64;

export interface V3SpriteProps {
  library: SpriteLibrary;
  character: string;
  runtime: SpriteRuntime;
  scale?: number;
  shadow?: boolean;
  lantern?: boolean;
  lights?: PointLightDef[];
}

/**
 * Character billboard for the v3 hybrid: crisp pixel-art sprite, warm pickup
 * from nearby lanterns/windows, soft contact shadow, and only a small ground
 * pool for the traveler's lantern (no additive halo washing out the sprite).
 */
export function V3Sprite({ library, character, runtime, scale = 1, shadow = true, lantern = false, lights }: V3SpriteProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const shadowRef = useRef<THREE.Mesh>(null);
  const poolRef = useRef<THREE.Mesh>(null);
  const ch = library.manifest.characters[character] ?? Object.values(library.manifest.characters)[0];
  const tex = library.textures.get(character) ?? library.textures.values().next().value;
  const fw = library.manifest.frameWidth;
  const fh = library.manifest.frameHeight;
  const columns = library.manifest.columns;
  const rows = library.manifest.rows;

  const lightRgb = useMemo(
    () =>
      (lights ?? []).map((l) => {
        const c = new THREE.Color(l.color);
        return { x: l.x, z: l.z, r: l.distance ?? 9, cr: c.r, cg: c.g, cb: c.b };
      }),
    [lights],
  );

  const material = useMemo(() => {
    const idle = ch.frames.idle_down;
    return new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: tex },
        uFrameOffset: { value: new THREE.Vector2(0, 0) },
        uFrameScale: { value: new THREE.Vector2(1 / columns, 1 / rows) },
        uAnchor: { value: new THREE.Vector2((fw * 0.5 - idle.ax) * PX * scale, (idle.ay - fh * 0.5) * PX * scale) },
        uSize: { value: new THREE.Vector2(fw * PX * scale, fh * PX * scale) },
        uSun: { value: new THREE.Color('#ffd08a') },
        uWarm: { value: new THREE.Color(0, 0, 0) },
        uFogColor: { value: new THREE.Color(V3_FOG_COLOR) },
        uFogDensity: { value: V3_FOG_DENSITY },
        uOpacity: { value: 1 },
      },
      vertexShader: /* glsl */ `
        uniform vec2 uAnchor;
        uniform vec2 uSize;
        varying vec2 vUv;
        varying vec3 vWorld;
        void main() {
          vUv = uv;
          vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          mv.xy += position.xy * uSize + uAnchor;
          vWorld = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform vec2 uFrameOffset;
        uniform vec2 uFrameScale;
        uniform vec3 uSun;
        uniform vec3 uWarm;
        uniform vec3 uFogColor;
        uniform float uFogDensity;
        uniform float uOpacity;
        varying vec2 vUv;
        varying vec3 vWorld;
        void main() {
          vec2 uv = vUv * uFrameScale + uFrameOffset;
          vec4 t = texture2D(uMap, uv);
          if (t.a < 0.5) discard;
          vec3 col = t.rgb * vec3(1.04, 1.0, 0.95);
          // silhouette rim light: warm on the sun side (left), cool violet on the shadow side (right)
          float aL = texture2D(uMap, uv - vec2(0.035, 0.0)).a;
          float aR = texture2D(uMap, uv + vec2(0.035, 0.0)).a;
          float aU = texture2D(uMap, uv + vec2(0.0, 0.035)).a;
          float edgeL = (1.0 - aL) * step(0.5, t.a);
          float edgeR = (1.0 - aR) * step(0.5, t.a);
          float edgeU = (1.0 - aU) * step(0.5, t.a);
          col += uSun * (edgeL * 0.85 + edgeU * 0.3) * 0.08;
          col = mix(col, col * vec3(0.76, 0.78, 0.98), edgeR * 0.24);
          col = mix(vec3(dot(col, vec3(0.299, 0.587, 0.114))), col, 1.1);
          // warm pickup from nearby lanterns / windows, stronger on the lower body
          col += uWarm * (0.5 + 0.5 * (1.0 - vUv.y));
          float fogF = 1.0 - exp(-pow(distance(vWorld, cameraPosition) * uFogDensity, 2.0));
          col = mix(col, uFogColor, fogF);
          gl_FragColor = vec4(col, uOpacity);
        }
      `,
      transparent: false,
      depthWrite: true,
      depthTest: true,
      fog: false,
    });
  }, [tex, ch, fw, fh, columns, rows, scale]);

  const shadowMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: makeBlobShadowTexture(),
        transparent: true,
        depthWrite: false,
        opacity: 0.9,
        color: '#140F22',
      }),
    [],
  );

  const poolMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: makeGlowTexture('#FFE2A8', '#FFB45A'),
        color: '#FFC070',
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      }),
    [],
  );

  useFrame(({ camera }) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    mesh.visible = runtime.visible;
    mesh.position.set(runtime.x, runtime.y, runtime.z);
    const camAz = Math.atan2(camera.position.x - runtime.x, camera.position.z - runtime.z);
    const dir = directionFromFacing(runtime.facing, camAz);
    const anim = runtime.interacting ? 'interact' : runtime.moving ? `walk_${dir}` : `idle_${dir}`;
    const frame = ch.frames[anim as keyof typeof ch.frames] ?? ch.frames.idle_down;
    const slot = frame.start + (Math.floor(runtime.animTime * frame.fps) % frame.n);
    const col = slot % columns;
    const row = Math.floor(slot / columns);
    const u = material.uniforms;
    u.uFrameOffset.value.set(col / columns, 1 - (row + 1) / rows);
    u.uAnchor.value.set((fw * 0.5 - frame.ax) * PX * scale, (frame.ay - fh * 0.5) * PX * scale);
    let wr = 0;
    let wg = 0;
    let wb = 0;
    for (const l of lightRgb) {
      const d = Math.hypot(l.x - runtime.x, l.z - runtime.z);
      const a = Math.max(0, 1 - d / l.r);
      const k = a * a * 0.16;
      wr += l.cr * k;
      wg += l.cg * k;
      wb += l.cb * k;
    }
    (u.uWarm.value as THREE.Color).setRGB(Math.min(wr, 0.05), Math.min(wg, 0.04), Math.min(wb, 0.025));
    if (shadowRef.current) {
      shadowRef.current.visible = runtime.visible;
      shadowRef.current.position.set(runtime.x, runtime.y + 0.05, runtime.z);
    }
    if (lantern && poolRef.current) {
      const t = sharedUniforms.uTime.value;
      const flicker = 0.86 + 0.14 * Math.sin(t * 7.3) * Math.sin(t * 13.1 + 1);
      const rx = Math.cos(camAz);
      const rz = -Math.sin(camAz);
      poolRef.current.visible = runtime.visible;
      poolRef.current.position.set(runtime.x + rx * 0.3 * scale, runtime.y + 0.06, runtime.z + rz * 0.3 * scale);
      (poolRef.current.material as THREE.MeshBasicMaterial).opacity = 0.16 * flicker;
    }
  });

  return (
    <group>
      <mesh ref={meshRef} material={material} frustumCulled={false} renderOrder={5}>
        <planeGeometry args={[1, 1]} />
      </mesh>
      {shadow && (
        <mesh ref={shadowRef} rotation={[-Math.PI / 2, 0, 0]} material={shadowMat} renderOrder={3}>
          <planeGeometry args={[1.35 * scale, 0.74 * scale]} />
        </mesh>
      )}
      {lantern && (
        <mesh ref={poolRef} rotation={[-Math.PI / 2, 0, 0]} material={poolMat} renderOrder={4}>
          <planeGeometry args={[1.9 * scale, 1.2 * scale]} />
        </mesh>
      )}
    </group>
  );
}
