'use client';

import { useMemo, useRef } from 'react';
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
  type RuneDef,
} from '@/game/world/sanctuary/layout';
import { V3_CONSTELLATION } from './layout';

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

function RuneEffect({ rune, lowDetail }: { rune: RuneDef; lowDetail: boolean }) {
  const group = useRef<THREE.Group>(null);
  const rays = useRef<THREE.InstancedMesh>(null);
  const motes = useRef<THREE.InstancedMesh>(null);
  const crystals = useRef<THREE.InstancedMesh>(null);
  const rings = useRef<THREE.Mesh[]>([]);
  const rain = useRef<THREE.InstancedMesh>(null);
  const blocks = useRef<THREE.InstancedMesh>(null);
  const baseY = SANCTUARY.y + 3.75;

  const built = useMemo(() => {
    const g = new THREE.Group();
    const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      g.add(m);
      return m;
    };
    const inst = (geo: THREE.BufferGeometry, mat: THREE.Material, count: number, colors: string[]) => {
      const m = new THREE.InstancedMesh(geo, mat, count);
      const c = new THREE.Color();
      for (let i = 0; i < count; i++) {
        m.setColorAt(i, c.set(colors[i % colors.length]));
        setInstance(m, i, 0, 0, 0);
      }
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      g.add(m);
      return m;
    };
    if (rune.id === 'rune-light') {
      const p = add(new THREE.OctahedronGeometry(0.46, 0), basic(ART.foam, { transparent: true, opacity: 0.9 }));
      p.name = 'prism';
      if (!lowDetail) rays.current = inst(new THREE.PlaneGeometry(0.09, 1.7), basic('#ffffff', { transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }), 3, [ART.glowCyan, ART.goldLight, ART.glowCyan]);
    } else if (rune.id === 'rune-motion') {
      add(new THREE.SphereGeometry(0.24, 8, 6), basic(ART.stoneHi));
      if (!lowDetail) motes.current = inst(new THREE.BoxGeometry(0.2, 0.2, 0.2), basic('#ffffff'), 5, [ART.stoneLight, ART.stoneMid]);
    } else if (rune.id === 'rune-sound') {
      crystals.current = inst(new THREE.ConeGeometry(0.17, 0.7, 5), basic('#ffffff', { transparent: true, opacity: 0.92 }), 3, [ART.foam, ART.glowCyan, ART.glowCyan]);
      if (!lowDetail) {
        for (let i = 0; i < 2; i++) {
          const m = add(new THREE.TorusGeometry(0.55, 0.035, 5, 18), basic(ART.glowCyan, { transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
          m.rotation.x = Math.PI / 2;
          rings.current.push(m);
        }
      }
    } else if (rune.id === 'rune-weather') {
      add(new THREE.SphereGeometry(0.9, 12, 10), basic(ART.foam, { transparent: true, opacity: 0.16, depthWrite: false }));
      const cloud = new ColorBatch();
      cloud.add(new THREE.SphereGeometry(0.26, 7, 5), ART.cloudCream, mat4(-0.2, 0.28, 0.05));
      cloud.add(new THREE.SphereGeometry(0.2, 7, 5), ART.cloudCream, mat4(0.16, 0.32, -0.08));
      cloud.add(new THREE.SphereGeometry(0.18, 7, 5), ART.cloudPeach, mat4(0.0, 0.24, 0.2));
      const cloudGeo = cloud.geometry();
      if (cloudGeo) add(cloudGeo, new THREE.MeshBasicMaterial({ vertexColors: true }));
      if (!lowDetail) rain.current = inst(new THREE.BoxGeometry(0.035, 0.24, 0.035), basic(ART.waterAqua, { transparent: true, opacity: 0.8 }), 5, [ART.waterAqua]);
    } else if (rune.id === 'rune-making') {
      blocks.current = inst(new THREE.BoxGeometry(0.24, 0.24, 0.24), basic('#ffffff'), 8, [ART.stoneHi, ART.stoneLight, ART.stoneMid]);
    } else {
      add(new THREE.SphereGeometry(0.34, 10, 8), basic(ART.midnightIndigo));
      if (!lowDetail) {
        add(new THREE.TorusGeometry(0.5, 0.03, 5, 20), basic(ART.portalViolet, { transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending })).rotation.x = Math.PI / 2;
        motes.current = inst(new THREE.SphereGeometry(0.075, 6, 5), basic('#ffffff'), 8, [ART.glowCyan, ART.foam]);
      }
    }
    g.traverse((o) => {
      const im = o as THREE.InstancedMesh;
      if (im.isInstancedMesh) {
        im.computeBoundingSphere();
        if (im.boundingSphere) im.boundingSphere.radius += 2.2;
      }
    });
    return g;
  }, [rune.id, lowDetail]);

  useFrame(() => {
    const t = sharedUniforms.uTime.value * (1 - sharedUniforms.uReduced.value * 0.85);
    const lit = v2Runtime.runesLit.includes(rune.id);
    const boost = lit ? 1.45 : 1;
    const g = group.current;
    if (g) g.position.y = baseY + Math.sin(t * 0.8 + rune.glyph) * 0.12;
    if (rune.id === 'rune-light') {
      const p = built.getObjectByName('prism') as THREE.Mesh | null;
      if (p) {
        p.rotation.y = t * 0.9 * boost;
        p.rotation.x = t * 0.4;
        p.scale.setScalar(1 + Math.sin(t * 2.2) * 0.06 + (lit ? 0.12 : 0));
      }
      const r = rays.current;
      if (r) {
        for (let i = 0; i < 3; i++) {
          const a = t * 0.7 * boost + (i * Math.PI * 2) / 3;
          setInstance(r, i, Math.cos(a) * 0.85, Math.sin(a * 1.3) * 0.25, Math.sin(a) * 0.85, 0.4, -a, a * 0.6);
        }
        r.instanceMatrix.needsUpdate = true;
      }
    } else if (rune.id === 'rune-motion') {
      const m = motes.current;
      if (m) {
        for (let i = 0; i < 5; i++) {
          const a = t * 0.9 * boost + (i * Math.PI * 2) / 5;
          const rad = 1.05 + Math.sin(t * 1.3 + i) * 0.12;
          setInstance(m, i, Math.cos(a) * rad, Math.sin(t * 1.6 + i * 1.3) * 0.32, Math.sin(a) * rad, t * 0.8 + i, t * 0.6, 0);
        }
        m.instanceMatrix.needsUpdate = true;
      }
    } else if (rune.id === 'rune-sound') {
      const c = crystals.current;
      if (c) {
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2;
          const s = 1 + Math.sin(t * 3.2 * boost + i * 2.1) * 0.16;
          setInstance(c, i, Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5, 0, t * 0.5 + i, 0, s);
        }
        c.instanceMatrix.needsUpdate = true;
      }
      rings.current.forEach((m, i) => {
        const p = ((t * 0.55 * boost + i * 0.5) % 1 + 1) % 1;
        m.scale.setScalar(0.6 + p * 1.7);
        (m.material as THREE.MeshBasicMaterial).opacity = (1 - p) * (lit ? 0.75 : 0.5);
      });
    } else if (rune.id === 'rune-weather') {
      const r = rain.current;
      if (r) {
        for (let i = 0; i < 5; i++) {
          const p = ((t * 0.9 * boost + i * 0.23) % 1 + 1) % 1;
          setInstance(r, i, (i - 2) * 0.16, 0.12 - p * 0.85, ((i % 3) - 1) * 0.12);
        }
        r.instanceMatrix.needsUpdate = true;
      }
    } else if (rune.id === 'rune-making') {
      const b = blocks.current;
      if (b) {
        const cycle = ((t * 0.22 * boost) % 1 + 1) % 1;
        const assemble = cycle < 0.5 ? Math.min(1, cycle * 2.4) : Math.max(0, 1 - (cycle - 0.5) * 2.4);
        const e = assemble * assemble * (3 - 2 * assemble);
        const targets: [number, number, number][] = [
          [0, 0.1, 0],
          [0, 0.42, 0],
          [0, 0.74, 0],
          [-0.36, 0.42, 0],
          [0.36, 0.42, 0],
          [-0.18, -0.2, 0],
          [0.18, -0.2, 0],
          [0, -0.05, 0.22],
        ];
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + t * 0.3;
          const sx = Math.cos(a) * 1.15;
          const sy = Math.sin(a * 1.7 + i) * 0.55;
          const sz = Math.sin(a) * 1.15;
          const [tx, ty, tz] = targets[i];
          setInstance(b, i, sx + (tx - sx) * e, sy + (ty - sy) * e, sz + (tz - sz) * e, (1 - e) * t * 0.8 + i, (1 - e) * t * 0.6, 0);
        }
        b.instanceMatrix.needsUpdate = true;
      }
    } else {
      const m = motes.current;
      if (m) {
        for (let i = 0; i < 8; i++) {
          const p = ((t * 0.35 * boost + i * 0.125) % 1 + 1) % 1;
          const a = t * 1.1 * boost + (i * Math.PI * 2) / 8 + p * 2.4;
          const rad = 1.55 - p * 0.95;
          setInstance(m, i, Math.cos(a) * rad, Math.sin(a * 1.4 + i) * 0.22, Math.sin(a) * rad, 0, 0, 0, 0.6 + (1 - p) * 0.7);
        }
        m.instanceMatrix.needsUpdate = true;
      }
    }
  });

  return (
    <group ref={group} position={[rune.x, baseY, rune.z]}>
      <primitive object={built} />
    </group>
  );
}

/** Low-tier LOD: the six rune effects as static primaries merged into one vertex-coloured mesh. */
function LowRuneEffects() {
  const geo = useMemo(() => {
    const solid = new ColorBatch();
    const baseY = SANCTUARY.y + 3.75;
    for (const rune of SANCTUARY_RUNES) {
      const g = mat4(rune.x, baseY, rune.z);
      if (rune.id === 'rune-light') {
        solid.add(new THREE.OctahedronGeometry(0.46, 0), ART.foam, g.clone());
      } else if (rune.id === 'rune-motion') {
        solid.add(new THREE.SphereGeometry(0.24, 8, 6), ART.stoneHi, g.clone());
      } else if (rune.id === 'rune-sound') {
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2;
          solid.add(new THREE.ConeGeometry(0.17, 0.7, 5), i === 0 ? ART.foam : ART.glowCyan, g.clone().multiply(mat4(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5)));
        }
      } else if (rune.id === 'rune-weather') {
        solid.add(new THREE.SphereGeometry(0.26, 7, 5), ART.cloudCream, g.clone().multiply(mat4(-0.2, 0.28, 0.05)));
        solid.add(new THREE.SphereGeometry(0.2, 7, 5), ART.cloudCream, g.clone().multiply(mat4(0.16, 0.32, -0.08)));
        solid.add(new THREE.SphereGeometry(0.18, 7, 5), ART.cloudPeach, g.clone().multiply(mat4(0.0, 0.24, 0.2)));
      } else if (rune.id === 'rune-making') {
        const targets: [number, number, number][] = [
          [0, 0.1, 0],
          [0, 0.42, 0],
          [0, 0.74, 0],
          [-0.36, 0.42, 0],
          [0.36, 0.42, 0],
          [-0.18, -0.2, 0],
          [0.18, -0.2, 0],
          [0, -0.05, 0.22],
        ];
        targets.forEach(([tx, ty, tz], i) => {
          solid.add(new THREE.BoxGeometry(0.24, 0.24, 0.24), i % 3 === 0 ? ART.stoneHi : i % 3 === 1 ? ART.stoneLight : ART.stoneMid, g.clone().multiply(mat4(tx, ty, tz)));
        });
      } else {
        solid.add(new THREE.SphereGeometry(0.34, 10, 8), ART.midnightIndigo, g.clone());
        solid.add(new THREE.TorusGeometry(0.5, 0.03, 5, 20), ART.portalViolet, g.clone().multiply(mat4(0, 0, 0, Math.PI / 2, 0, 0)));
      }
    }
    return solid.geometry();
  }, []);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ vertexColors: true }), []);
  if (!geo) return null;
  return <mesh geometry={geo} material={mat} />;
}

function Constellation() {
  const stars = useRef<THREE.InstancedMesh>(null);
  const lines = useRef<THREE.Mesh>(null);
  const beam = useRef<THREE.Mesh>(null);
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
    if (beam.current) {
      beam.current.visible = woken;
      (beam.current.material as THREE.MeshBasicMaterial).opacity = 0.2 + Math.sin(t * 1.6) * 0.05;
    }
  });
  return (
    <group>
      <instancedMesh ref={stars} args={[starGeo, starMat, V3_CONSTELLATION.length]} frustumCulled={false} />
      <primitive ref={lines} object={built} />
      <mesh ref={beam} position={[SANCTUARY_ALTAR.x, SANCTUARY.y + 16, SANCTUARY_ALTAR.z]} visible={false}>
        <cylinderGeometry args={[0.22, 0.5, 30, 8, 1, true]} />
        <meshBasicMaterial color={ART.glowCyan} transparent opacity={0.22} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} fog={false} />
      </mesh>
    </group>
  );
}

function SpringAndWaterfall({ lowDetail }: { lowDetail: boolean }) {
  const fallRef = useRef<THREE.Mesh>(null);
  const fallTex = useMemo(() => {
    const t = new THREE.TextureLoader().load('/v3/textures/water.png?v=32');
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, 3);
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
    fallTex.offset.y -= Math.min(dt, 0.05) * 0.9 * (1 - sharedUniforms.uReduced.value * 0.8);
  });
  const foam = useMemo(() => {
    const b = new ColorBatch();
    b.add(new THREE.SphereGeometry(1.1, 8, 6), ART.foam, mat4(SANCTUARY_WATERFALL.bottomX, SANCTUARY_WATERFALL.bottomY + 0.5, SANCTUARY_WATERFALL.bottomZ));
    b.add(new THREE.SphereGeometry(0.7, 8, 6), ART.foam, mat4(SANCTUARY_WATERFALL.bottomX + 0.7, SANCTUARY_WATERFALL.bottomY + 0.2, SANCTUARY_WATERFALL.bottomZ - 0.5));
    return b.geometry();
  }, []);
  return (
    <group>
      <mesh position={[SANCTUARY_SPRING.x, SANCTUARY.y + 0.3, SANCTUARY_SPRING.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.3, 16]} />
        <meshBasicMaterial color={ART.waterAqua} transparent opacity={0.9} />
      </mesh>
      <mesh ref={fallRef} position={[fall.mid.x, fall.mid.y, fall.mid.z]} rotation={[fall.pitch, fall.yaw, 0]}>
        <planeGeometry args={[1.9, fall.len]} />
        <meshBasicMaterial map={fallTex} transparent opacity={0.88} side={THREE.DoubleSide} color="#D9F2F0" />
      </mesh>
      {foam && !lowDetail ? (
        <mesh geometry={foam}>
          <meshBasicMaterial vertexColors transparent opacity={0.55} depthWrite={false} />
        </mesh>
      ) : null}
    </group>
  );
}

export function V3Sanctuary({ quality }: { quality: 'high' | 'medium' | 'low' }) {
  const lowDetail = quality === 'low';
  const crystal = useRef<THREE.Mesh>(null);
  const crystalCore = useRef<THREE.Mesh>(null);
  useFrame(() => {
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
  });
  const y = SANCTUARY.y;
  return (
    <group name="v3-sanctuary">
      <RuneGlyphs />
      <SpringAndWaterfall lowDetail={lowDetail} />
      <Constellation />
      <mesh ref={crystal} position={[SANCTUARY_ALTAR.x, y + 2.35, SANCTUARY_ALTAR.z]}>
        <octahedronGeometry args={[0.5, 0]} />
        <meshBasicMaterial color={ART.glowCyan} fog={false} />
      </mesh>
      {!lowDetail ? (
        <mesh ref={crystalCore} position={[SANCTUARY_ALTAR.x, y + 2.35, SANCTUARY_ALTAR.z]}>
          <octahedronGeometry args={[0.24, 0]} />
          <meshBasicMaterial color={ART.foam} fog={false} />
        </mesh>
      ) : null}
      {lowDetail ? (
        <LowRuneEffects />
      ) : (
        SANCTUARY_RUNES.map((r) => <RuneEffect key={r.id} rune={r} lowDetail={lowDetail} />)
      )}
    </group>
  );
}
