import { useMemo } from 'react';
import * as THREE from 'three';
import type { ArtLibrary } from '@/game/art/artData';
import { COLORS, GLSL_COMMON, sharedUniforms } from './shared';

export const CLOUD_SEA_Y = -17;

export function CloudSea({ art }: { art: ArtLibrary }) {
  const tex = art.textures.get('cloud-sea');
  const material = useMemo(() => {
    if (tex) {
      const t = tex.clone();
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(22, 22);
      t.needsUpdate = true;
      return new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: t },
          uTime: sharedUniforms.uTime,
          uHaze: { value: COLORS.horizonPeach },
        },
        vertexShader: /* glsl */ `
          varying vec3 vWorld;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorld = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform sampler2D uMap;
          uniform float uTime;
          uniform vec3 uHaze;
          varying vec3 vWorld;
          void main() {
            vec2 uv = vWorld.xz / 64.0 + vec2(uTime * 0.0014, uTime * 0.0008);
            vec3 col = texture2D(uMap, uv).rgb * 0.93;
            float dist = length(vWorld.xz);
            col = mix(col, uHaze, smoothstep(110.0, 520.0, dist) * 0.8);
            gl_FragColor = vec4(col, 1.0);
          }
        `,
        fog: false,
      });
    }
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: sharedUniforms.uTime,
        uSunDir: sharedUniforms.uSunDir,
        uShade: { value: new THREE.Color('#96729F') },
        uMid: { value: new THREE.Color('#F2A87C') },
        uLight: { value: new THREE.Color('#FFF3DC') },
        uSun: { value: new THREE.Color('#FFE6B4') },
        uHorizon: { value: new THREE.Color('#F6AE7C') },
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorld;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorld = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uSunDir;
        uniform vec3 uShade;
        uniform vec3 uMid;
        uniform vec3 uLight;
        uniform vec3 uSun;
        uniform vec3 uHorizon;
        varying vec3 vWorld;
        ${GLSL_COMMON}
        void main() {
          vec2 p = vWorld.xz * 0.02;
          float t = uTime * 0.01;
          vec2 q = vec2(p.x + t, p.y + t * 0.35);
          float w = pvFbm(q * 1.1 + pvFbm(q * 0.55 + t * 0.4) * 0.9);
          float n = pvFbm(q * 2.8 + vec2(w * 1.7, -t * 0.6));
          float density = smoothstep(0.2, 0.72, n * 0.52 + w * 0.58);
          float bands = 6.0;
          float d = density * bands + (pvBayer4(vWorld.xz * 0.34) - 0.5) * 0.55;
          float lvl = floor(d) / bands;
          vec3 col = mix(uShade, uMid, smoothstep(0.0, 0.34, lvl));
          col = mix(col, uLight, smoothstep(0.28, 0.8, lvl));
          float crest = smoothstep(0.68, 1.0, lvl);
          col = mix(col, uSun, crest * 0.5);
          float dist = length(vWorld.xz);
          col = mix(col, uHorizon, smoothstep(120.0, 520.0, dist));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      fog: false,
    });
  }, [tex]);

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, CLOUD_SEA_Y, 0]} material={material} renderOrder={-50} frustumCulled={false}>
      <planeGeometry args={[1400, 1400, 1, 1]} />
    </mesh>
  );
}
