import { useMemo } from 'react';
import * as THREE from 'three';
import { COLORS, GLSL_COMMON, sharedUniforms } from './shared';
import { buildStreamGeometry, STREAM_SAMPLES } from '@/game/world/terrain';
import { makeGlowTexture, makeWaterfallTexture } from './proceduralTextures';
import { CLOUD_SEA_Y } from './CloudSea';

export function Water({ quality }: { quality: 'high' | 'medium' | 'low' }) {
  const streamGeo = useMemo(() => buildStreamGeometry(), []);

  const streamMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: sharedUniforms.uTime,
          uSunDir: sharedUniforms.uSunDir,
          uDeep: { value: new THREE.Color('#0F3F4C') },
          uAqua: { value: new THREE.Color('#256B78') },
          uFoam: { value: new THREE.Color('#E8F4EE') },
          uSun: { value: new THREE.Color('#FFD9A0') },
          uFog: { value: new THREE.Color('#F4B582') },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          varying vec3 vWorld;
          void main() {
            vUv = uv;
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorld = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform vec3 uSunDir;
          uniform vec3 uDeep;
          uniform vec3 uAqua;
          uniform vec3 uFoam;
          uniform vec3 uSun;
          uniform vec3 uFog;
          varying vec2 vUv;
          varying vec3 vWorld;
          ${GLSL_COMMON}
          void main() {
            float edge = abs(vUv.x - 0.5) * 2.0;
            vec2 flow = vec2(vUv.x * 3.0, vUv.y * 2.2 - uTime * 0.55);
            float n1 = pvFbm(flow * 2.0);
            float n2 = pvNoise(flow * 5.0 + vec2(0.0, -uTime * 0.9));
            float ripple = smoothstep(0.45, 0.72, n1 * 0.7 + n2 * 0.35);
            vec3 col = mix(uDeep, uAqua, smoothstep(0.15, 0.85, n1 * 0.55 + (1.0 - edge) * 0.4));
            float skyRefl = smoothstep(0.4, 0.9, n1 * 0.6 + n2 * 0.4);
            col = mix(col, uSun, skyRefl * 0.28);
            col = mix(col, uFoam, ripple * 0.22);
            float foamEdge = smoothstep(0.82, 0.99, edge + n2 * 0.12);
            col = mix(col, uFoam, foamEdge * 0.5);
            float sparkle = step(0.95, pvNoise(flow * 9.0 + vec2(uTime * 0.4, 0.0))) * (1.0 - edge);
            col += uSun * sparkle * 0.32;
            float dist = distance(vWorld, cameraPosition);
            float fogF = 1.0 - exp(-pow(dist * 0.0042, 2.0));
            col = mix(col, uFog, fogF * 0.85);
            gl_FragColor = vec4(col, 0.9);
          }
        `,
        transparent: true,
        depthWrite: false,
        fog: false,
      }),
    [],
  );

  const waterfall = useMemo(() => {
    const end = STREAM_SAMPLES[STREAM_SAMPLES.length - 1];
    const topY = end.y + 0.05;
    const bottomY = CLOUD_SEA_Y + 1.5;
    const height = topY - bottomY;
    const geo = new THREE.PlaneGeometry(2.8, height, 6, 18);
    const pos = geo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const t = Math.max(0, Math.min(1, (height / 2 - y) / height)); // 0 top -> 1 bottom
      const flare = 1 + t * 0.55;
      pos.setX(i, pos.getX(i) * flare);
      pos.setZ(i, Math.pow(t, 1.6) * 2.2 + Math.sin(pos.getX(i) * 1.2) * 0.12);
    }
    geo.computeVertexNormals();
    const tex = makeWaterfallTexture();
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: sharedUniforms.uTime,
        uMap: { value: tex },
        uFoam: { value: COLORS.foam },
        uAqua: { value: COLORS.aqua },
        uDeep: { value: COLORS.deepTeal },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vWorld;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorld = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform sampler2D uMap;
        uniform vec3 uFoam;
        uniform vec3 uAqua;
        uniform vec3 uDeep;
        varying vec2 vUv;
        varying vec3 vWorld;
        ${GLSL_COMMON}
        void main() {
          vec2 uv = vec2(vUv.x * 2.0, vUv.y * 3.0 + uTime * 0.85);
          vec3 t = texture2D(uMap, uv).rgb;
          float streak = pvNoise(vec2(vUv.x * 14.0, vUv.y * 6.0 + uTime * 2.2));
          vec3 col = mix(uDeep, t, 0.36);
          col = mix(col, uFoam, smoothstep(0.68, 0.95, streak) * 0.4);
          float topFoam = smoothstep(0.12, 0.0, vUv.y);
          float bottomFade = smoothstep(0.0, 0.22, vUv.y);
          col = mix(col, uFoam, topFoam * 0.6);
          float alpha = (0.86 - topFoam * 0.1) * mix(0.2, 1.0, bottomFade);
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(end.x, (topY + bottomY) / 2, end.z + 0.1);
    return mesh;
  }, []);

  const mist = useMemo(() => {
    const end = STREAM_SAMPLES[STREAM_SAMPLES.length - 1];
    const count = quality === 'high' ? 26 : quality === 'medium' ? 16 : 8;
    const tex = makeGlowTexture('#F6E7C8', '#D9F2F0');
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    const rnd = (i: number) => {
      const s = Math.sin(i * 91.3 + 2.1) * 43758.5453;
      return s - Math.floor(s);
    };
    for (let i = 0; i < count; i++) {
      positions[i * 3] = end.x + (rnd(i) - 0.5) * 5;
      positions[i * 3 + 1] = CLOUD_SEA_Y + 2 + rnd(i + 50) * 4;
      positions[i * 3 + 2] = end.z + 1.5 + rnd(i + 100) * 3;
      phases[i] = rnd(i + 150) * 6.28;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: sharedUniforms.uTime, uMap: { value: tex } },
      vertexShader: /* glsl */ `
        attribute float aPhase;
        uniform float uTime;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          p.y += sin(uTime * 0.5 + aPhase) * 0.8;
          p.x += cos(uTime * 0.3 + aPhase) * 0.8;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = (140.0 / max(1.0, -mv.z)) * 2.2;
          vAlpha = 0.35 + 0.25 * sin(uTime * 0.8 + aPhase);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        varying float vAlpha;
        void main() {
          vec4 t = texture2D(uMap, gl_PointCoord);
          gl_FragColor = vec4(t.rgb, t.a * vAlpha);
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
  }, [quality]);

  return (
    <group>
      <mesh geometry={streamGeo} material={streamMat} renderOrder={2} receiveShadow />
      <primitive object={waterfall} />
      <primitive object={mist} />
    </group>
  );
}
