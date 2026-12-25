import { useMemo } from 'react';
import * as THREE from 'three';
import { COLORS, GLSL_COMMON, sharedUniforms } from './shared';
import { makeCloudPuffTexture } from './proceduralTextures';

export const CLOUD_SEA_Y = -17;

export function CloudSea({ quality }: { quality: 'high' | 'medium' | 'low' }) {
  const seaMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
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
            vec2 p = vWorld.xz * 0.013;
            float t = uTime * 0.01;
            vec2 q = vec2(p.x + t, p.y + t * 0.35);
            float w = pvFbm(q * 1.1 + pvFbm(q * 0.55 + t * 0.4) * 0.9);
            float n = pvFbm(q * 2.8 + vec2(w * 1.7, -t * 0.6));
            float density = smoothstep(0.24, 0.76, n * 0.52 + w * 0.58);
            float bands = 6.0;
            float d = density * bands + (pvBayer4(vWorld.xz * 0.34) - 0.5) * 0.55;
            float lvl = floor(d) / bands;
            vec3 col = mix(uShade, uMid, smoothstep(0.0, 0.42, lvl));
            col = mix(col, uLight, smoothstep(0.38, 0.92, lvl));
            float crest = smoothstep(0.68, 1.0, lvl);
            col = mix(col, uSun, crest * 0.5);
            vec2 sunFlat = normalize(uSunDir.xz);
            float sunGlow = pow(max(0.0, dot(normalize(vWorld.xz), sunFlat)), 4.0);
            col = mix(col, uSun, sunGlow * density * 0.45);
            float dist = length(vWorld.xz);
            col = mix(col, uHorizon, smoothstep(150.0, 560.0, dist));
            gl_FragColor = vec4(col, 1.0);
          }
        `,
        fog: false,
      }),
    [],
  );

  const puffCount = quality === 'high' ? 46 : quality === 'medium' ? 30 : 18;
  const puffs = useMemo(() => {
    const tex = makeCloudPuffTexture(3);
    const geo = new THREE.PlaneGeometry(1, 1);
    const phases = new Float32Array(puffCount);
    const tints = new Float32Array(puffCount * 3);
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: sharedUniforms.uTime,
        uMap: { value: tex },
        uSunDir: sharedUniforms.uSunDir,
        uCream: { value: COLORS.cloudCream },
        uPeach: { value: COLORS.horizonPeach },
        uViolet: { value: COLORS.duskViolet },
      },
      vertexShader: /* glsl */ `
        attribute float aPhase;
        attribute vec3 aTint;
        uniform float uTime;
        varying vec2 vUv;
        varying float vFade;
        varying vec3 vTint;
        void main() {
          vUv = uv;
          vTint = aTint;
          vec3 center = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          float sx = length(instanceMatrix[0].xyz);
          float sy = length(instanceMatrix[1].xyz);
          center.x += sin(uTime * 0.018 + aPhase) * 3.5;
          center.z += cos(uTime * 0.013 + aPhase * 1.7) * 2.0;
          vec4 mv = modelViewMatrix * vec4(center, 1.0);
          mv.xy += position.xy * vec2(sx, sy);
          float dist = -mv.z;
          vFade = smoothstep(2.0, 12.0, dist) * (1.0 - smoothstep(260.0, 520.0, dist));
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform vec3 uCream;
        uniform vec3 uPeach;
        uniform vec3 uViolet;
        varying vec2 vUv;
        varying float vFade;
        varying vec3 vTint;
        void main() {
          vec4 t = texture2D(uMap, vUv);
          if (t.a < 0.08) discard;
          vec3 col = t.rgb * vTint;
          gl_FragColor = vec4(col, t.a * vFade * 0.92);
        }
      `,
      transparent: true,
      depthWrite: false,
      fog: false,
    });
    const mesh = new THREE.InstancedMesh(geo, mat, puffCount);
    const dummy = new THREE.Object3D();
    const rnd = (i: number) => {
      const s = Math.sin(i * 127.3 + 5.7) * 43758.5453;
      return s - Math.floor(s);
    };
    for (let i = 0; i < puffCount; i++) {
      const ring = i < puffCount * 0.62;
      const angle = rnd(i) * Math.PI * 2;
      const radius = ring ? 26 + rnd(i + 100) * 110 : 150 + rnd(i + 100) * 180;
      const y = ring ? CLOUD_SEA_Y + 2 + rnd(i + 200) * 7 : 2 + rnd(i + 200) * 26;
      dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      const s = ring ? 14 + rnd(i + 300) * 22 : 34 + rnd(i + 300) * 46;
      dummy.scale.set(s, s * 0.5, 1);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      phases[i] = rnd(i + 400) * Math.PI * 2;
      const warm = rnd(i + 500);
      tints[i * 3] = 0.85 + warm * 0.25;
      tints[i * 3 + 1] = 0.82 + warm * 0.16;
      tints[i * 3 + 2] = 0.86 - warm * 0.08;
    }
    geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));
    geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(tints, 3));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.frustumCulled = false;
    mesh.renderOrder = -20;
    return mesh;
  }, [puffCount]);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, CLOUD_SEA_Y, 0]} material={seaMaterial} renderOrder={-30} frustumCulled={false}>
        <planeGeometry args={[1400, 1400, 1, 1]} />
      </mesh>
      <primitive object={puffs} />
    </group>
  );
}
