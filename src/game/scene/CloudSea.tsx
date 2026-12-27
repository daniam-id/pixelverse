import { useMemo } from 'react';
import * as THREE from 'three';
import type { ArtLibrary } from '@/game/art/artData';
import { GLSL_COMMON, sharedUniforms } from './shared';

export const CLOUD_SEA_Y = -17;

export function CloudSea({ art }: { art: ArtLibrary }) {
  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: sharedUniforms.uTime,
        uShade: { value: new THREE.Color('#9A78A8') },
        uMid: { value: new THREE.Color('#E8905A') },
        uLight: { value: new THREE.Color('#F2B27A') },
        uCream: { value: new THREE.Color('#F6E7C8') },
        uSun: { value: new THREE.Color('#FFE6A8') },
        uHaze: { value: new THREE.Color('#F6D9B0') },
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
        uniform vec3 uShade;
        uniform vec3 uMid;
        uniform vec3 uLight;
        uniform vec3 uCream;
        uniform vec3 uSun;
        uniform vec3 uHaze;
        varying vec3 vWorld;
        ${GLSL_COMMON}
        float pvSea(vec2 p) {
          float w = pvFbm(p * 0.5 + vec2(uTime * 0.004, uTime * 0.002));
          float n = pvFbm(p * 1.15 + vec2(w * 1.1, -uTime * 0.003));
          float r = 1.0 - abs(n * 2.0 - 1.0);
          return r * 0.62 + n * 0.38;
        }
        float pvSeaH(vec2 p) {
          return pvSea(p) * 0.7 + pvSea(p * 2.3 + vec2(3.7, 1.9)) * 0.3;
        }
        void main() {
          vec2 p = vWorld.xz * 0.075;
          vec2 sunAz = normalize(vec2(-0.83, 0.55));
          float n = pvSeaH(p);
          // billow slope toward the sun: sun-facing flanks lift one band, lee flanks drop one
          float nSun = pvSeaH(p + sunAz * 0.16);
          float slope = clamp((nSun - n) * 9.0, -1.0, 1.0);
          float h = clamp(n * 1.5 - 0.36 + slope * 0.3, 0.0, 0.999);
          float lvl = floor(h * 6.0) / 5.0;
          vec3 col = mix(uShade, uMid, smoothstep(0.0, 0.3, lvl));
          col = mix(col, uLight, smoothstep(0.22, 0.55, lvl));
          col = mix(col, uCream, smoothstep(0.5, 0.8, lvl));
          col = mix(col, uSun, smoothstep(0.78, 1.0, lvl) * 0.55);
          col = mix(col, uLight, 0.08);
          float dist = length(vWorld.xz);
          col = mix(col, uHaze, smoothstep(60.0, 380.0, dist) * 0.94);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      fog: false,
    });
  }, [art]);

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, CLOUD_SEA_Y, 0]} material={material} renderOrder={-50} frustumCulled={false}>
      <planeGeometry args={[1400, 1400, 1, 1]} />
    </mesh>
  );
}
