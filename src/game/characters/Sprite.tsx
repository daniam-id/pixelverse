import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { COLORS, sharedUniforms } from '@/game/scene/shared';
import { makeBlobShadowTexture, makeGlowTexture } from '@/game/scene/proceduralTextures';
import { directionFromFacing, type SpriteLibrary } from './spriteData';
import type { SpriteRuntime } from '@/game/state/runtime';

const PX = 2.3 / 64;

export interface SpriteProps {
  library: SpriteLibrary;
  character: string;
  runtime: SpriteRuntime;
  scale?: number;
  shadow?: boolean;
  lantern?: boolean;
}

export function Sprite({ library, character, runtime, scale = 1, shadow = true, lantern = false }: SpriteProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const shadowRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Sprite>(null);
  const poolRef = useRef<THREE.Mesh>(null);
  const ch = library.manifest.characters[character] ?? Object.values(library.manifest.characters)[0];
  const tex = library.textures.get(character) ?? library.textures.values().next().value;
  const fw = library.manifest.frameWidth;
  const fh = library.manifest.frameHeight;
  const columns = library.manifest.columns;
  const rows = library.manifest.rows;

  const material = useMemo(() => {
    const idle = ch.frames.idle_down;
    return new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: tex },
        uFrameOffset: { value: new THREE.Vector2(0, 0) },
        uFrameScale: { value: new THREE.Vector2(1 / columns, 1 / rows) },
        uAnchor: { value: new THREE.Vector2((fw * 0.5 - idle.ax) * PX * scale, (idle.ay - fh * 0.5) * PX * scale) },
        uSize: { value: new THREE.Vector2(fw * PX * scale, fh * PX * scale) },
        uAmbient: { value: new THREE.Color('#9a8fc0') },
        uSun: { value: new THREE.Color('#ffd08a') },
        uFogColor: { value: COLORS.horizonPeach },
        uFogDensity: { value: 0.0042 },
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
        uniform vec3 uAmbient;
        uniform vec3 uSun;
        uniform vec3 uFogColor;
        uniform float uFogDensity;
        uniform float uOpacity;
        varying vec2 vUv;
        varying vec3 vWorld;
        void main() {
          vec2 uv = vUv * uFrameScale + uFrameOffset;
          vec4 t = texture2D(uMap, uv);
          if (t.a < 0.5) discard;
          vec3 col = t.rgb * vec3(1.02, 0.97, 0.92);
          // silhouette rim light: warm on the sun side (left), cool violet on the shadow side (right)
          float aL = texture2D(uMap, uv - vec2(0.035, 0.0)).a;
          float aR = texture2D(uMap, uv + vec2(0.035, 0.0)).a;
          float aU = texture2D(uMap, uv + vec2(0.0, 0.035)).a;
          float edgeL = (1.0 - aL) * step(0.5, t.a);
          float edgeR = (1.0 - aR) * step(0.5, t.a);
          float edgeU = (1.0 - aU) * step(0.5, t.a);
          col += uSun * (edgeL * 0.85 + edgeU * 0.3) * 0.15;
          col = mix(col, col * vec3(0.74, 0.76, 0.96), edgeR * 0.26);
          col *= mix(0.9, 1.05, vUv.y);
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
        opacity: 0.95,
        color: '#140F22',
      }),
    [],
  );

  const glowMat = useMemo(
    () =>
      new THREE.SpriteMaterial({
        map: makeGlowTexture('#FFF3C4', '#FFB45A'),
        color: '#FFD08A',
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      }),
    [],
  );

  const poolMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: makeGlowTexture('#FFE2A8', '#FFB45A'),
        color: '#FFC070',
        transparent: true,
        opacity: 0.32,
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
    if (shadowRef.current) {
      shadowRef.current.visible = runtime.visible;
      shadowRef.current.position.set(runtime.x, runtime.y + 0.05, runtime.z);
    }
    if (lantern && glowRef.current && poolRef.current) {
      const t = sharedUniforms.uTime.value;
      const flicker = 0.86 + 0.14 * Math.sin(t * 7.3) * Math.sin(t * 13.1 + 1);
      const rx = Math.cos(camAz);
      const rz = -Math.sin(camAz);
      glowRef.current.visible = runtime.visible;
      glowRef.current.position.set(runtime.x + rx * 0.42 * scale, runtime.y + 0.82 * scale, runtime.z + rz * 0.42 * scale);
      (glowRef.current.material as THREE.SpriteMaterial).opacity = 0.42 * flicker;
      poolRef.current.visible = runtime.visible;
      poolRef.current.position.set(runtime.x + rx * 0.3 * scale, runtime.y + 0.06, runtime.z + rz * 0.3 * scale);
      (poolRef.current.material as THREE.MeshBasicMaterial).opacity = 0.32 * flicker;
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
        <>
          <sprite ref={glowRef} material={glowMat} scale={[1.05 * scale, 1.05 * scale, 1]} renderOrder={6} />
          <mesh ref={poolRef} rotation={[-Math.PI / 2, 0, 0]} material={poolMat} renderOrder={4}>
            <planeGeometry args={[2.6 * scale, 1.7 * scale]} />
          </mesh>
        </>
      )}
    </group>
  );
}
