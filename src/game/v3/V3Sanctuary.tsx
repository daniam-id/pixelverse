'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { sharedUniforms } from '@/game/scene/shared';
import { ART } from '@/game/theme/artPalette';
import { v2Runtime } from '@/game/v2/state';
import {
  SANCTUARY,
  SANCTUARY_ALTAR,
  SANCTUARY_RUNES,
  SANCTUARY_SPRING,
  SANCTUARY_WATERFALL,
} from '@/game/world/sanctuary/layout';
import { terrainHeight } from '@/game/world/terrain';
import { V3_CONSTELLATION } from './layout';
import { loadV3Texture, makeGradientMap } from './V3Set';
import { RUNE_EFFECT_COLORS, glowTexture, makeRuneEffectAtlas } from './runeVfx';

const basic = (color: string, opts: THREE.MeshBasicMaterialParameters = {}) => new THREE.MeshBasicMaterial({ color, ...opts });

const mat4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

const tmpMat = new THREE.Matrix4();
const tmpQuat = new THREE.Quaternion();
const tmpEuler = new THREE.Euler();
const tmpPos = new THREE.Vector3();
const tmpScale = new THREE.Vector3();

function setInstance(mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s = 1) {
  tmpPos.set(x, y, z);
  tmpEuler.set(rx, ry, rz);
  tmpQuat.setFromEuler(tmpEuler);
  tmpScale.set(s, s, s);
  tmpMat.compose(tmpPos, tmpQuat, tmpScale);
  mesh.setMatrixAt(i, tmpMat);
}

function nonIndexed(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  return geo.index ? geo.toNonIndexed() : geo.clone();
}

/** Merges flat-coloured primitives into one vertex-coloured geometry (one draw call). */
class ColorBatch {
  private geos: THREE.BufferGeometry[] = [];

  add(geo: THREE.BufferGeometry, color: string, matrix: THREE.Matrix4) {
    const g = nonIndexed(geo);
    g.applyMatrix4(matrix);
    const c = new THREE.Color(color);
    const n = g.attributes.position.count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      arr[i * 3] = c.r;
      arr[i * 3 + 1] = c.g;
      arr[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    this.geos.push(g);
  }

  geometry(): THREE.BufferGeometry | null {
    if (this.geos.length === 0) return null;
    return mergeGeometries(this.geos, false);
  }
}

function drawGlyph(ctx: CanvasRenderingContext2D, index: number, ox: number) {
  const px = (x: number, y: number, w = 1, h = 1, col = '#7FE3E0') => {
    ctx.fillStyle = col;
    ctx.fillRect(ox + x, y, w, h);
  };
  const hi = '#D9F2F0';
  if (index === 0) {
    px(7, 3, 2, 10, hi);
    px(3, 7, 10, 2, hi);
    px(5, 5, 2, 2);
    px(9, 5, 2, 2);
    px(5, 9, 2, 2);
    px(9, 9, 2, 2);
    px(7, 7, 2, 2, hi);
  } else if (index === 1) {
    for (let k = 0; k < 3; k++) {
      const x = 3 + k * 4;
      px(x, 4, 2, 2);
      px(x + 1, 6, 2, 2);
      px(x + 2, 8, 2, 2);
      px(x + 1, 10, 2, 2);
      px(x, 12, 2, 2);
    }
  } else if (index === 2) {
    px(3, 6, 2, 6, hi);
    px(7, 3, 2, 10, hi);
    px(11, 5, 2, 8, hi);
    px(2, 13, 12, 1);
  } else if (index === 3) {
    px(4, 5, 8, 4, hi);
    px(3, 6, 10, 2, hi);
    px(6, 4, 4, 1, hi);
    px(4, 11, 1, 2);
    px(8, 11, 1, 2);
    px(11, 11, 1, 2);
  } else if (index === 4) {
    px(5, 3, 6, 4, hi);
    px(4, 7, 8, 5, hi);
    px(3, 8, 1, 3);
    px(12, 8, 1, 3);
    px(5, 12, 2, 2);
    px(9, 12, 2, 2);
  } else {
    px(7, 2, 2, 2, hi);
    px(7, 12, 2, 2, hi);
    px(2, 7, 2, 2, hi);
    px(12, 7, 2, 2, hi);
    px(4, 4, 2, 2);
    px(10, 4, 2, 2);
    px(4, 10, 2, 2);
    px(10, 10, 2, 2);
    px(7, 7, 2, 2, hi);
  }
}

function makeRuneGlyphAtlas(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 16;
  const ctx = c.getContext('2d');
  if (!ctx) return new THREE.Texture();
  for (let i = 0; i < 6; i++) drawGlyph(ctx, i, i * 16);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

function glyphPlaneGeometry(glyph: number, size: number): THREE.PlaneGeometry {
  const g = new THREE.PlaneGeometry(size, size);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let k = 0; k < uv.count; k++) uv.setX(k, (glyph + uv.getX(k)) / 6);
  return g;
}

/** Six glyph planes merged into one mesh; a per-vertex aLit attribute brightens lit runes. */
function RuneGlyphs() {
  const built = useMemo(() => {
    const geos: THREE.BufferGeometry[] = [];
    const lit: number[] = [];
    for (const rune of SANCTUARY_RUNES) {
      const g = glyphPlaneGeometry(rune.glyph, 0.72);
      const m = mat4(rune.x, SANCTUARY.y + 1.45, rune.z, 0, -rune.angle + Math.PI / 2, 0).multiply(mat4(0, 0, 0.305));
      g.applyMatrix4(m);
      geos.push(g);
      for (let k = 0; k < 4; k++) lit.push(0);
    }
    const geo = mergeGeometries(geos, false) as THREE.BufferGeometry;
    geo.setAttribute('aLit', new THREE.BufferAttribute(new Float32Array(lit), 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uMap: { value: makeRuneGlyphAtlas() }, uTime: sharedUniforms.uTime },
      vertexShader: /* glsl */ `
        attribute float aLit;
        varying vec2 vUv;
        varying float vLit;
        void main() {
          vUv = uv;
          vLit = aLit;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform float uTime;
        varying vec2 vUv;
        varying float vLit;
        void main() {
          vec4 t = texture2D(uMap, vUv);
          if (t.a < 0.3) discard;
          float pulse = 0.7 + 0.16 * sin(uTime * 2.1 + vUv.x * 60.0);
          float a = mix(pulse, 1.0, vLit);
          vec3 col = mix(t.rgb * 0.82, t.rgb * 1.3, vLit);
          gl_FragColor = vec4(col, t.a * a);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    });
    return { geo, mat };
  }, []);
  const litKey = useRef('');
  useFrame(() => {
    const key = v2Runtime.runesLit.join(',');
    if (key === litKey.current) return;
    litKey.current = key;
    const attr = built.geo.getAttribute('aLit') as THREE.BufferAttribute;
    SANCTUARY_RUNES.forEach((r, i) => {
      const v = v2Runtime.runesLit.includes(r.id) ? 1 : 0;
      for (let k = 0; k < 4; k++) attr.setX(i * 4 + k, v);
    });
    attr.needsUpdate = true;
  });
  return <mesh geometry={built.geo} material={built.mat} renderOrder={6} />;
}

const RUNE_ORDER = SANCTUARY_RUNES.map((r) => r.id);

/** Merged billboard quads (one draw call) for the six pixel-art rune effects and their soft halos. */
function RuneBillboards({ kind }: { kind: 'sprite' | 'halo' }) {
  const built = useMemo(() => {
    const baseY = SANCTUARY.y + 3.85;
    const pos: number[] = [];
    const uv: number[] = [];
    const center: number[] = [];
    const rune: number[] = [];
    const lit: number[] = [];
    const col: number[] = [];
    const idx: number[] = [];
    SANCTUARY_RUNES.forEach((r, i) => {
      const o = i * 4;
      pos.push(-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0);
      uv.push(0, 0, 1, 0, 1, 1, 0, 1);
      for (let k = 0; k < 4; k++) {
        center.push(r.x, baseY, r.z);
        rune.push(r.glyph);
        lit.push(0);
        const c = new THREE.Color(RUNE_EFFECT_COLORS[r.id]);
        col.push(c.r, c.g, c.b);
      }
      idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute('aCenter', new THREE.Float32BufferAttribute(center, 3));
    geo.setAttribute('aRune', new THREE.Float32BufferAttribute(rune, 1));
    geo.setAttribute('aLit', new THREE.Float32BufferAttribute(lit, 1));
    geo.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(SANCTUARY.x, baseY, SANCTUARY.z), 14);
    const atlas = kind === 'sprite' ? makeRuneEffectAtlas(RUNE_ORDER) : glowTexture();
    const mat = new THREE.ShaderMaterial({
      uniforms: { uMap: { value: atlas }, uTime: sharedUniforms.uTime },
      vertexShader: /* glsl */ `
        attribute vec3 aCenter;
        attribute float aRune;
        attribute float aLit;
        attribute vec3 aColor;
        uniform float uTime;
        varying vec2 vUv;
        varying float vRune;
        varying float vLit;
        varying vec3 vColor;
        void main() {
          vUv = uv;
          vRune = aRune;
          vLit = aLit;
          vColor = aColor;
          float t = uTime;
          vec3 center = aCenter + vec3(0.0, sin(t * 0.8 + aRune * 1.3) * 0.12, 0.0);
          vec3 toCam = normalize(cameraPosition - center);
          vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), toCam));
          vec3 up = vec3(0.0, 1.0, 0.0);
          float size = ${kind === 'sprite' ? '3.0' : '3.9'};
          float scale = mix(1.0, 1.14, aLit) * (1.0 + sin(t * 2.2 + aRune) * 0.035);
          vec3 wp = center + right * position.x * size * scale + up * position.y * size * scale;
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform float uTime;
        varying vec2 vUv;
        varying float vRune;
        varying float vLit;
        varying vec3 vColor;
        void main() {
          ${
            kind === 'sprite'
              ? `float frame = mod(floor(uTime * 6.0 + vRune * 1.7), 8.0);
          vec2 uv = vec2((frame + vUv.x) / 8.0, 1.0 - (vRune + 1.0 - vUv.y) / 6.0);
          vec4 t = texture2D(uMap, uv);
          if (t.a < 0.02) discard;
          vec3 col = t.rgb * mix(0.94, 1.12, vLit);
          gl_FragColor = vec4(col, t.a);`
              : `vec4 t = texture2D(uMap, vUv);
          float alpha = mix(0.2, 0.42, vLit) + sin(uTime * 1.7 + vRune) * 0.05;
          gl_FragColor = vec4(vColor * t.rgb, t.a * alpha);`
          }
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
      toneMapped: false,
      blending: kind === 'halo' ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    return { geo, mat };
  }, [kind]);
  const litKey = useRef('');
  useFrame(() => {
    const key = v2Runtime.runesLit.join(',');
    if (key === litKey.current) return;
    litKey.current = key;
    const attr = built.geo.getAttribute('aLit') as THREE.BufferAttribute;
    SANCTUARY_RUNES.forEach((r, i) => {
      const v = v2Runtime.runesLit.includes(r.id) ? 1 : 0;
      for (let k = 0; k < 4; k++) attr.setX(i * 4 + k, v);
    });
    attr.needsUpdate = true;
  });
  return <mesh geometry={built.geo} material={built.mat} renderOrder={kind === 'halo' ? 6 : 7} frustumCulled={false} />;
}

/** Six floating rune heart crystals (one instanced draw call), tinted per rune and brightened when lit. */
function RuneHearts() {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => new THREE.OctahedronGeometry(0.17, 0), []);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }), []);
  const colors = useMemo(() => SANCTUARY_RUNES.map((r) => new THREE.Color(RUNE_EFFECT_COLORS[r.id])), []);
  const dims = useMemo(() => colors.map((c) => c.clone().multiplyScalar(0.55)), [colors]);
  useFrame(() => {
    const m = mesh.current;
    if (!m) return;
    const t = sharedUniforms.uTime.value * (1 - sharedUniforms.uReduced.value * 0.85);
    const c = new THREE.Color();
    SANCTUARY_RUNES.forEach((r, i) => {
      const lit = v2Runtime.runesLit.includes(r.id);
      setInstance(m, i, r.x, SANCTUARY.y + 2.95 + Math.sin(t * 1.6 + r.glyph) * 0.08, r.z, 0, t * 1.1 + r.glyph, 0, lit ? 1.35 + Math.sin(t * 3.1) * 0.12 : 0.9);
      m.setColorAt(i, c.copy(lit ? colors[i] : dims[i]));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });
  return <instancedMesh ref={mesh} args={[geo, mat, SANCTUARY_RUNES.length]} frustumCulled={false} />;
}

function makeBeamMaterial(color: string, opacity: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: sharedUniforms.uTime, uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vN;
      varying vec3 vV;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float bayer2(vec2 p) {
        vec2 q = mod(floor(p), 2.0);
        return (q.x + q.y * 2.0) * 0.25 + 0.125;
      }
      void main() {
        float facing = abs(dot(normalize(vN), normalize(vV)));
        float core = pow(facing, 2.0);
        float vfade = smoothstep(0.0, 0.1, vUv.y) * (1.0 - smoothstep(0.76, 1.0, vUv.y));
        float flow = 0.7 + 0.3 * sin(vUv.y * 34.0 - uTime * 3.4 + sin(vUv.x * 14.0 + uTime * 0.8) * 1.4);
        float streak = hash(floor(vec2(vUv.x * 20.0, vUv.y * 120.0 - uTime * 7.0)));
        float a = core * vfade * flow * (0.72 + 0.28 * streak) * uOpacity;
        float d = bayer2(gl_FragCoord.xy);
        a = floor(a * 5.0 + d) / 5.0;
        vec3 col = uColor * (0.75 + 0.55 * core);
        gl_FragColor = vec4(col, a);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
  });
}

function Constellation() {
  const stars = useRef<THREE.InstancedMesh>(null);
  const lines = useRef<THREE.Mesh>(null);
  const beam = useRef<THREE.Group>(null);
  const motes = useRef<THREE.InstancedMesh>(null);
  const built = useMemo(() => {
    const geos: THREE.BufferGeometry[] = [];
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < V3_CONSTELLATION.length; i++) {
      const a = new THREE.Vector3(...V3_CONSTELLATION[i]);
      const b = new THREE.Vector3(...V3_CONSTELLATION[(i + 1) % V3_CONSTELLATION.length]);
      const mid = a.clone().add(b).multiplyScalar(0.5);
      const dir = b.clone().sub(a);
      const len = dir.length();
      const q = new THREE.Quaternion().setFromUnitVectors(up, dir.clone().normalize());
      const m = new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1));
      const g = new THREE.BoxGeometry(0.09, len, 0.09);
      g.applyMatrix4(m);
      const n = g.attributes.position.count;
      const col = new Float32Array(n * 3);
      const c = new THREE.Color(ART.glowCyan).multiplyScalar(0.08);
      for (let k = 0; k < n; k++) {
        col[k * 3] = c.r;
        col[k * 3 + 1] = c.g;
        col[k * 3 + 2] = c.b;
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      geos.push(g);
    }
    const geo = mergeGeometries(geos, false) as THREE.BufferGeometry;
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    return new THREE.Mesh(geo, mat);
  }, []);
  const starMat = useMemo(() => basic('#ffffff', { transparent: true, opacity: 0.95, fog: false }), []);
  const starGeo = useMemo(() => new THREE.OctahedronGeometry(0.42, 0), []);
  const beamCore = useMemo(() => makeBeamMaterial(ART.foam, 0.95), []);
  const beamHalo = useMemo(() => makeBeamMaterial(ART.glowCyan, 0.42), []);
  const moteGeo = useMemo(() => new THREE.BoxGeometry(0.13, 0.13, 0.13), []);
  const moteMat = useMemo(() => basic('#ffffff', { transparent: true, opacity: 0.9, fog: false, blending: THREE.AdditiveBlending, depthWrite: false }), []);
  useFrame(() => {
    const t = sharedUniforms.uTime.value;
    const lit = v2Runtime.runesLit;
    const woken = v2Runtime.sanctuaryWoken;
    const sm = stars.current;
    if (sm) {
      const c = new THREE.Color();
      for (let i = 0; i < V3_CONSTELLATION.length; i++) {
        const on = lit.includes(SANCTUARY_RUNES[i].id);
        const [x, y, z] = V3_CONSTELLATION[i];
        const s = on ? 1.15 + Math.sin(t * 2.4 + i) * 0.12 : 0.78;
        setInstance(sm, i, x, y, z, 0, t * 0.5 + i, 0, s);
        sm.setColorAt(i, c.set(on ? ART.goldHi : ART.stoneViolet));
      }
      sm.instanceMatrix.needsUpdate = true;
      if (sm.instanceColor) sm.instanceColor.needsUpdate = true;
    }
    const ln = lines.current;
    if (ln) {
      const col = ln.geometry.getAttribute('color') as THREE.BufferAttribute;
      const c = new THREE.Color();
      const per = col.count / V3_CONSTELLATION.length;
      for (let i = 0; i < V3_CONSTELLATION.length; i++) {
        const on = lit.includes(SANCTUARY_RUNES[i].id);
        const nextOn = lit.includes(SANCTUARY_RUNES[(i + 1) % SANCTUARY_RUNES.length].id);
        c.set(ART.glowCyan).multiplyScalar(on && nextOn ? 0.85 : 0.1);
        for (let k = 0; k < per; k++) col.setXYZ(i * per + k, c.r, c.g, c.b);
      }
      col.needsUpdate = true;
    }
    if (beam.current) beam.current.visible = woken;
    const mm = motes.current;
    if (mm) {
      mm.visible = woken;
      if (woken) {
        const c = new THREE.Color();
        for (let i = 0; i < 16; i++) {
          const p = ((t * 0.16 + i / 16) % 1 + 1) % 1;
          const a = t * 1.1 + i * 2.4;
          const rad = 0.55 + (1 - p) * 0.7;
          setInstance(mm, i, SANCTUARY_ALTAR.x + Math.cos(a) * rad, SANCTUARY.y + 1.2 + p * 22, SANCTUARY_ALTAR.z + Math.sin(a) * rad, 0, a, 0, 0.7 + (1 - p) * 0.8);
          mm.setColorAt(i, c.set(i % 2 === 0 ? ART.foam : ART.glowCyan));
        }
        mm.instanceMatrix.needsUpdate = true;
        if (mm.instanceColor) mm.instanceColor.needsUpdate = true;
      }
    }
  });
  return (
    <group>
      <instancedMesh ref={stars} args={[starGeo, starMat, V3_CONSTELLATION.length]} frustumCulled={false} />
      <primitive ref={lines} object={built} />
      <group ref={beam} position={[SANCTUARY_ALTAR.x, SANCTUARY.y + 16, SANCTUARY_ALTAR.z]} visible={false}>
        <mesh material={beamHalo} renderOrder={5}>
          <cylinderGeometry args={[0.5, 1.15, 30, 14, 1, true]} />
        </mesh>
        <mesh material={beamCore} renderOrder={6}>
          <cylinderGeometry args={[0.2, 0.46, 30, 12, 1, true]} />
        </mesh>
      </group>
      <instancedMesh ref={motes} args={[moteGeo, moteMat, 16]} frustumCulled={false} visible={false} />
    </group>
  );
}

function SpringAndWaterfall({ lowDetail }: { lowDetail: boolean }) {
  const fallTex = useMemo(() => {
    const t = new THREE.TextureLoader().load('/v3/textures/waterfall.png?v=33');
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, 2);
    t.magFilter = THREE.NearestFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.needsUpdate = true;
    return t;
  }, []);
  const fallTex2 = useMemo(() => {
    const t = fallTex.clone();
    t.needsUpdate = true;
    t.repeat.set(1.4, 2.6);
    t.offset.set(0.3, 0.4);
    return t;
  }, [fallTex]);
  const poolTex = useMemo(() => {
    const t = new THREE.TextureLoader().load('/v3/textures/water.png?v=33');
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1.4, 1.4);
    t.magFilter = THREE.NearestFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.needsUpdate = true;
    return t;
  }, []);
  const fall = useMemo(() => {
    const top = new THREE.Vector3(SANCTUARY_WATERFALL.x, SANCTUARY_WATERFALL.topY, SANCTUARY_WATERFALL.z);
    const bot = new THREE.Vector3(SANCTUARY_WATERFALL.bottomX, SANCTUARY_WATERFALL.bottomY, SANCTUARY_WATERFALL.bottomZ);
    const mid = top.clone().add(bot).multiplyScalar(0.5);
    const dir = bot.clone().sub(top);
    const len = dir.length();
    return { mid, len, yaw: Math.atan2(dir.x, dir.z), pitch: Math.atan2(dir.y, Math.hypot(dir.x, dir.z)) };
  }, []);
  useFrame((_, dt) => {
    const step = Math.min(dt, 0.05) * (1 - sharedUniforms.uReduced.value * 0.8);
    fallTex.offset.y -= step * 1.1;
    fallTex2.offset.y -= step * 1.6;
    poolTex.offset.x += step * 0.12;
    poolTex.offset.y -= step * 0.08;
  });
  const foam = useMemo(() => {
    const b = new ColorBatch();
    b.add(new THREE.SphereGeometry(1.3, 8, 6), ART.foam, mat4(SANCTUARY_WATERFALL.bottomX, SANCTUARY_WATERFALL.bottomY + 0.5, SANCTUARY_WATERFALL.bottomZ, 0, 0, 0, 1.2, 0.7, 1.0));
    b.add(new THREE.SphereGeometry(0.8, 8, 6), ART.foam, mat4(SANCTUARY_WATERFALL.bottomX + 0.9, SANCTUARY_WATERFALL.bottomY + 0.2, SANCTUARY_WATERFALL.bottomZ - 0.6, 0, 0, 0, 1.1, 0.6, 1.0));
    b.add(new THREE.SphereGeometry(0.6, 8, 6), ART.waterFoam, mat4(SANCTUARY_WATERFALL.bottomX - 0.7, SANCTUARY_WATERFALL.bottomY + 0.1, SANCTUARY_WATERFALL.bottomZ + 0.5, 0, 0, 0, 1.1, 0.6, 1.0));
    return b.geometry();
  }, []);
  return (
    <group>
      <mesh position={[SANCTUARY_SPRING.x, SANCTUARY.y + 0.3, SANCTUARY_SPRING.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.3, 16]} />
        <meshBasicMaterial map={poolTex} color="#BFE8E4" transparent opacity={0.95} />
      </mesh>
      <mesh position={[fall.mid.x, fall.mid.y, fall.mid.z]} rotation={[fall.pitch, fall.yaw, 0]}>
        <planeGeometry args={[2.5, fall.len]} />
        <meshBasicMaterial map={fallTex} transparent opacity={0.95} side={THREE.DoubleSide} color="#E8F7F4" />
      </mesh>
      {!lowDetail && (
        <mesh position={[fall.mid.x + 0.12, fall.mid.y, fall.mid.z + 0.12]} rotation={[fall.pitch, fall.yaw, 0]}>
          <planeGeometry args={[2.9, fall.len]} />
          <meshBasicMaterial map={fallTex2} transparent opacity={0.45} side={THREE.DoubleSide} color="#BFE8E4" depthWrite={false} />
        </mesh>
      )}
      {foam && !lowDetail ? (
        <mesh geometry={foam}>
          <meshBasicMaterial vertexColors transparent opacity={0.6} depthWrite={false} />
        </mesh>
      ) : null}
    </group>
  );
}

/** Rock outcrops around the sanctuary cliff face and rim (one merged toon mesh). */
function CliffRocks() {
  const [mat, setMat] = useState<THREE.MeshToonMaterial | null>(null);
  useEffect(() => {
    let cancelled = false;
    loadV3Texture(new THREE.TextureLoader(), 'cliff_rock')
      .then((tex) => {
        if (cancelled) return;
        setMat(new THREE.MeshToonMaterial({ map: tex, gradientMap: makeGradientMap(), fog: true, color: new THREE.Color('#D8C8B4') }));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);
  const geo = useMemo(() => {
    const geos: THREE.BufferGeometry[] = [];
    const base = new THREE.IcosahedronGeometry(1, 0);
    const rnd = (() => {
      let s = 1337;
      return () => {
        s = (s * 1664525 + 1013904223) % 4294967296;
        return s / 4294967296;
      };
    })();
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + 0.12;
      const deg = ((a * 180) / Math.PI + 360) % 360;
      if (deg > 112 && deg < 190) continue;
      const r = 15.6 + rnd() * 0.9;
      const x = SANCTUARY.x + Math.cos(a) * r;
      const z = SANCTUARY.z + Math.sin(a) * r;
      const h = terrainHeight(x, z);
      const y = Math.min(SANCTUARY.y - 0.8, h + 0.5 + rnd() * 1.4);
      const g = nonIndexed(base);
      g.applyMatrix4(mat4(x, y, z, rnd() * 0.5, rnd() * 6.28, rnd() * 0.5, 0.55 + rnd() * 0.5, 0.6 + rnd() * 0.7, 0.55 + rnd() * 0.5));
      geos.push(g);
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.5;
      const deg = ((a * 180) / Math.PI + 360) % 360;
      if (deg > 112 && deg < 190) continue;
      const r = 13.9 + rnd() * 0.6;
      const x = SANCTUARY.x + Math.cos(a) * r;
      const z = SANCTUARY.z + Math.sin(a) * r;
      const g = nonIndexed(base);
      g.applyMatrix4(mat4(x, SANCTUARY.y - 0.2, z, rnd() * 0.4, rnd() * 6.28, rnd() * 0.4, 0.5 + rnd() * 0.4, 0.35 + rnd() * 0.25, 0.5 + rnd() * 0.4));
      geos.push(g);
    }
    const merged = mergeGeometries(geos, false);
    for (const g of geos) g.dispose();
    return merged;
  }, []);
  if (!mat || !geo) return null;
  return <mesh geometry={geo} material={mat} castShadow receiveShadow />;
}

export function V3Sanctuary({ quality }: { quality: 'high' | 'medium' | 'low' }) {
  const lowDetail = quality === 'low';
  const crystal = useRef<THREE.Mesh>(null);
  const crystalCore = useRef<THREE.Mesh>(null);
  const crystalHalo = useRef<THREE.Mesh>(null);
  const glow = useMemo(() => glowTexture(), []);
  useFrame(({ camera }) => {
    const t = sharedUniforms.uTime.value * (1 - sharedUniforms.uReduced.value * 0.85);
    const woken = v2Runtime.sanctuaryWoken;
    if (crystal.current) {
      crystal.current.rotation.y = t * 0.6;
      crystal.current.scale.setScalar(1 + Math.sin(t * 1.8) * 0.08 + (woken ? 0.25 : 0));
    }
    if (crystalCore.current) {
      crystalCore.current.rotation.y = -t * 0.9;
      crystalCore.current.scale.setScalar(1 + Math.sin(t * 2.6) * 0.1);
    }
    if (crystalHalo.current) {
      crystalHalo.current.rotation.y = Math.atan2(camera.position.x - SANCTUARY_ALTAR.x, camera.position.z - SANCTUARY_ALTAR.z);
      (crystalHalo.current.material as THREE.MeshBasicMaterial).opacity = (woken ? 0.6 : 0.42) + Math.sin(t * 1.9) * 0.06;
    }
  });
  const y = SANCTUARY.y;
  return (
    <group name="v3-sanctuary">
      <RuneGlyphs />
      <SpringAndWaterfall lowDetail={lowDetail} />
      <Constellation />
      <CliffRocks />
      <mesh ref={crystal} position={[SANCTUARY_ALTAR.x, y + 2.35, SANCTUARY_ALTAR.z]}>
        <octahedronGeometry args={[0.52, 0]} />
        <meshBasicMaterial color={ART.glowCyan} fog={false} />
      </mesh>
      {!lowDetail ? (
        <mesh ref={crystalCore} position={[SANCTUARY_ALTAR.x, y + 2.35, SANCTUARY_ALTAR.z]}>
          <octahedronGeometry args={[0.26, 0]} />
          <meshBasicMaterial color={ART.foam} fog={false} />
        </mesh>
      ) : null}
      {!lowDetail ? (
        <mesh ref={crystalHalo} position={[SANCTUARY_ALTAR.x, y + 2.35, SANCTUARY_ALTAR.z]} renderOrder={5}>
          <planeGeometry args={[3.4, 3.4]} />
          <meshBasicMaterial map={glow} color={ART.glowCyan} transparent opacity={0.42} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} fog={false} toneMapped={false} />
        </mesh>
      ) : null}
      <RuneBillboards kind="sprite" />
      {!lowDetail && <RuneBillboards kind="halo" />}
      <RuneHearts />
    </group>
  );
}
