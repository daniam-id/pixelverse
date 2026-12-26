import { useMemo } from 'react';
import * as THREE from 'three';
import type { ArtLibrary } from '@/game/art/artData';
import { GLSL_COMMON, SUN_DIRECTION, sharedUniforms } from './shared';

const SUN_AZIMUTH_U = Math.atan2(SUN_DIRECTION.z, SUN_DIRECTION.x) / (Math.PI * 2) + 0.5;
const SKY_GLOW_U = 0.25;

export function SkyDome({ art }: { art: ArtLibrary }) {
  const skyTex = art.textures.get('sky') ?? null;
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: sharedUniforms.uTime,
          uSunDir: sharedUniforms.uSunDir,
          uSky: { value: skyTex },
          uHasSky: { value: skyTex ? 1 : 0 },
          uSkyOffset: { value: SKY_GLOW_U - SUN_AZIMUTH_U },
          uZenith: { value: new THREE.Color('#2B3163') },
          uMid: { value: new THREE.Color('#7A4E8C') },
          uHorizon: { value: new THREE.Color('#FFB877') },
          uSunColor: { value: new THREE.Color('#FFD98A') },
          uCloudColor: { value: new THREE.Color('#FFE9C8') },
        },
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main() {
            vDir = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform vec3 uSunDir;
          uniform sampler2D uSky;
          uniform float uHasSky;
          uniform float uSkyOffset;
          uniform vec3 uZenith;
          uniform vec3 uMid;
          uniform vec3 uHorizon;
          uniform vec3 uSunColor;
          uniform vec3 uCloudColor;
          varying vec3 vDir;
          ${GLSL_COMMON}
          void main() {
            vec3 dir = normalize(vDir);
            float h = dir.y;
            vec3 sunFlat = normalize(vec3(uSunDir.x, 0.0, uSunDir.z));
            vec3 col;
            if (uHasSky > 0.5) {
              float az = atan(dir.z, dir.x) / 6.2831853 + 0.5 + uSkyOffset;
              float v = pow(clamp(h / 0.30, 0.0, 1.0), 0.5);
              col = texture2D(uSky, vec2(fract(az), v)).rgb;
            } else {
              col = mix(uHorizon, uMid, smoothstep(0.02, 0.30, h));
              col = mix(col, uZenith, smoothstep(0.22, 0.72, h));
              float sunAz0 = pow(max(dot(normalize(vec3(dir.x, 0.0, dir.z)), sunFlat), 0.0), 3.0);
              col = mix(col, uSunColor * 0.85, sunAz0 * (1.0 - smoothstep(0.0, 0.38, abs(h))) * 0.38);
              col = mix(col, mix(uHorizon, uCloudColor, 0.35), smoothstep(0.0, -0.22, h));
            }
            float sunAz = pow(max(dot(normalize(vec3(dir.x, 0.0, dir.z)), sunFlat), 0.0), 3.0);
            col += uSunColor * sunAz * (1.0 - smoothstep(0.0, 0.42, abs(h))) * 0.2;
            float sd = max(dot(dir, normalize(uSunDir)), 0.0);
            float halo = pow(sd, 18.0) * 0.42 + pow(sd, 5.0) * 0.2;
            col += uSunColor * halo;
            float rayAz = atan(dir.z, dir.x);
            float raySunAz = atan(sunFlat.z, sunFlat.x);
            float rayDAz = rayAz - raySunAz;
            float shafts = pow(max(0.0, cos(rayDAz * 5.0 + 0.4)), 10.0) + pow(max(0.0, cos(rayDAz * 9.0 - 0.7)), 14.0) * 0.55;
            float shaftMask = smoothstep(0.02, 0.22, h) * (1.0 - smoothstep(0.3, 0.62, h)) * pow(max(0.0, dot(normalize(vec3(dir.x, 0.0, dir.z)), sunFlat)), 2.0);
            col += uSunColor * shafts * shaftMask * 0.16;
            float disk = smoothstep(0.99935, 0.99975, sd);
            col = mix(col, vec3(1.0, 0.93, 0.78) * 1.7, disk);
            gl_FragColor = vec4(col, 1.0);
          }
        `,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
      }),
    [skyTex],
  );
  return (
    <mesh material={material} frustumCulled={false} renderOrder={-100}>
      <sphereGeometry args={[600, 32, 24]} />
    </mesh>
  );
}
