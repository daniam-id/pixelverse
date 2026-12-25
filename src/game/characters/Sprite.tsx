import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { COLORS, sharedUniforms } from '@/game/scene/shared';
import { makeBlobShadowTexture } from '@/game/scene/proceduralTextures';
import { directionFromFacing, type SpriteLibrary } from './spriteData';
import type { SpriteRuntime } from '@/game/state/runtime';

const PX = 2 / 64;

export interface SpriteProps {
  library: SpriteLibrary;
  character: string;
  runtime: SpriteRuntime;
  scale?: number;
  shadow?: boolean;
}

export function Sprite({ library, character, runtime, scale = 1, shadow = true }: SpriteProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const shadowRef = useRef<THREE.Mesh>(null);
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
          vec3 col = t.rgb * (uAmbient * 0.85 + uSun * 0.72);
          float rim = smoothstep(0.62, 1.0, vUv.x) * (1.0 - vUv.y * 0.5);
          col += uSun * rim * 0.12;
          col *= mix(0.88, 1.06, vUv.y);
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
        opacity: 0.85,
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
  });

  return (
    <group>
      <mesh ref={meshRef} material={material} frustumCulled={false} renderOrder={5}>
        <planeGeometry args={[1, 1]} />
      </mesh>
      {shadow && (
        <mesh ref={shadowRef} rotation={[-Math.PI / 2, 0, 0]} material={shadowMat} renderOrder={3}>
          <planeGeometry args={[1.15 * scale, 0.62 * scale]} />
        </mesh>
      )}
    </group>
  );
}
