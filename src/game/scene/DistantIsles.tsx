import { useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { COLORS, GLSL_COMMON, sharedUniforms } from './shared';
import { archRingGeometry } from '@/game/world/kit/builder';
import { makeGlowTexture } from './proceduralTextures';

const HAZE = new THREE.Color('#F4B582');

function haze(hex: string, amount: number): THREE.Color {
  const q = Math.round(amount * 3) / 3;
  return new THREE.Color(hex).lerp(HAZE, q);
}

class SilhouetteBuilder {
  private geos: THREE.BufferGeometry[] = [];

  add(
    geo: THREE.BufferGeometry,
    color: THREE.Color,
    x: number,
    y: number,
    z: number,
    opts: { ry?: number; rx?: number; rz?: number; sx?: number; sy?: number; sz?: number } = {},
  ): void {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (g !== geo) geo.dispose();
    g.scale(opts.sx ?? 1, opts.sy ?? 1, opts.sz ?? 1);
    if (opts.rx) g.rotateX(opts.rx);
    if (opts.ry) g.rotateY(opts.ry);
    if (opts.rz) g.rotateZ(opts.rz);
    g.translate(x, y, z);
    const count = g.getAttribute('position').count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.deleteAttribute('uv');
    this.geos.push(g);
  }

  build(): THREE.Group {
    const group = new THREE.Group();
    group.name = 'distant-isles';
    const merged = mergeGeometries(this.geos, false);
    for (const g of this.geos) g.dispose();
    if (merged) {
      const mesh = new THREE.Mesh(merged, new THREE.MeshBasicMaterial({ vertexColors: true, fog: true }));
      mesh.frustumCulled = false;
      group.add(mesh);
    }
    return group;
  }
}

function addIslandBase(b: SilhouetteBuilder, x: number, y: number, z: number, radius: number, depth: number, h: number, ry = 0) {
  b.add(new THREE.ConeGeometry(radius, depth, 9, 2), haze('#3A2E5C', h), x, y - depth / 2, z, { rx: Math.PI, ry });
  b.add(new THREE.CylinderGeometry(radius * 1.02, radius * 0.94, 0.9, 9), haze('#3E7C4F', h), x, y - 0.35, z, { ry });
  b.add(new THREE.CylinderGeometry(radius * 1.04, radius * 1.04, 0.35, 9), haze('#8C7B5E', h), x, y - 0.85, z, { ry });
}

function addTree(b: SilhouetteBuilder, x: number, y: number, z: number, s: number, h: number) {
  b.add(new THREE.CylinderGeometry(0.18 * s, 0.3 * s, 2.2 * s, 6), haze('#4A4038', h), x, y + 1.1 * s, z);
  b.add(new THREE.IcosahedronGeometry(1.3 * s, 0), haze('#1F4D3A', h), x, y + 2.8 * s, z);
  b.add(new THREE.IcosahedronGeometry(0.95 * s, 0), haze('#3E7C4F', h), x + 0.8 * s, y + 2.2 * s, z + 0.3 * s);
}

function addTower(b: SilhouetteBuilder, x: number, y: number, z: number, height: number, r: number, h: number) {
  b.add(new THREE.CylinderGeometry(r * 0.78, r, height, 8), haze('#C9B48A', h), x, y + height / 2, z);
  b.add(new THREE.ConeGeometry(r * 1.15, height * 0.32, 8), haze('#2E6F6E', h), x, y + height + height * 0.16, z);
}

function addWaterfall(b: SilhouetteBuilder, x: number, y: number, z: number, w: number, height: number, h: number) {
  b.add(new THREE.PlaneGeometry(w, height, 1, 2), haze('#D9F2F0', h * 0.7), x, y - height / 2, z);
}

export function DistantIsles({ quality }: { quality: 'high' | 'medium' | 'low' }) {
  const group = useMemo(() => {
    const b = new SilhouetteBuilder();
    const glows: THREE.Object3D[] = [];
    const glowTex = makeGlowTexture('#FFF3C4', '#FFC857');
    const cyanTex = makeGlowTexture('#E8FFFE', '#7FE3E0');

    // --- Gate Islet (south-west): stone arch + glowing portal ---
    {
      const gx = -25;
      const gy = -2.5;
      const gz = 48;
      const h = 0.12;
      const gr = 2.65;
      const cs = Math.cos(gr);
      const sn = Math.sin(gr);
      const at = (lx: number, lz: number): [number, number] => [gx + lx * cs + lz * sn, gz - lx * sn + lz * cs];
      addIslandBase(b, gx, gy, gz, 7.6, 10.5, h);
      b.add(archRingGeometry(2.4, 3.3, 1.4, 10, 1), haze('#8C7B5E', 0.08), gx, gy + 0.1, gz, { ry: gr });
      for (const side of [-1, 1]) {
        const [px, pz] = at(side * 3.0, 0);
        b.add(new THREE.BoxGeometry(1.1, 2.6, 1.5), haze('#C9B48A', h), px, gy + 1.3, pz, { ry: gr });
        b.add(new THREE.BoxGeometry(1.4, 0.4, 1.8), haze('#8C7B5E', h), px, gy + 2.8, pz, { ry: gr });
      }
      const [t1x, t1z] = at(-4.2, 1.2);
      const [t2x, t2z] = at(4.4, -1.4);
      addTree(b, t1x, gy, t1z, 1.0, h);
      addTree(b, t2x, gy, t2z, 0.8, h);
      const [wfx, wfz] = at(1.2, 5.6);
      addWaterfall(b, wfx, gy - 0.6, wfz, 1.6, 9, h);
      const portalMat = new THREE.ShaderMaterial({
        uniforms: { uTime: sharedUniforms.uTime, uA: { value: COLORS.portalViolet }, uB: { value: COLORS.runeCyan } },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `
          uniform float uTime; uniform vec3 uA; uniform vec3 uB; varying vec2 vUv;
          ${GLSL_COMMON}
          void main() {
            vec2 p = vUv - 0.5;
            float r = length(p) * 2.0;
            float a = atan(p.y, p.x);
            float swirl = sin(a * 3.0 + r * 7.0 - uTime * 1.6) * 0.5 + 0.5;
            float core = smoothstep(1.0, 0.15, r);
            vec3 col = mix(uA, uB, swirl * 0.8 + core * 0.2);
            col *= 0.5 + core * 0.7;
            gl_FragColor = vec4(col, core * 0.92);
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        fog: false,
      });
      const portal = new THREE.Mesh(new THREE.CircleGeometry(2.35, 24), portalMat);
      const [px, pz] = at(0, 0.25);
      portal.position.set(px, gy + 2.35, pz);
      portal.rotation.y = gr;
      glows.push(portal);
    }

    // --- Archive Islet (north-east): giant open book + tree with lanterns ---
    {
      const ax = 58;
      const ay = 7;
      const az = -64;
      const h = 0.34;
      addIslandBase(b, ax, ay, az, 7.4, 11, h);
      for (const side of [-1, 1]) {
        b.add(new THREE.BoxGeometry(3.4, 0.35, 4.6), haze('#F3E6C9', h), ax + side * 1.65, ay + 1.5, az, { rz: side * 0.22, ry: -0.6 });
        b.add(new THREE.BoxGeometry(3.7, 0.2, 4.9), haze('#A63A32', h), ax + side * 1.7, ay + 1.25, az, { rz: side * 0.22, ry: -0.6 });
      }
      addTree(b, ax, ay + 0.4, az - 2.6, 1.9, h);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        b.add(new THREE.SphereGeometry(0.26, 6, 5), haze('#FFC857', h * 0.4), ax + Math.cos(a) * 2.6, ay + 3.4 + Math.sin(a * 2) * 0.5, az - 2.6 + Math.sin(a) * 2.2);
      }
    }

    // --- Workshop Islet (east): crooked workshop + waterwheel + waterfall ---
    {
      const wx = 74;
      const wy = 4;
      const wz = -20;
      const h = 0.34;
      addIslandBase(b, wx, wy, wz, 6.4, 9.5, h);
      b.add(new THREE.BoxGeometry(4.2, 3.4, 3.6), haze('#C9B48A', h), wx - 0.6, wy + 1.7, wz, { rz: 0.06, ry: -0.9 });
      b.add(new THREE.ConeGeometry(3.6, 2.4, 4), haze('#B5533C', h), wx - 0.6, wy + 4.6, wz, { rz: 0.06, ry: -0.9 + Math.PI / 4 });
      b.add(new THREE.BoxGeometry(0.7, 2.4, 0.7), haze('#8C7B5E', h), wx + 1.2, wy + 5.2, wz - 0.6);
      b.add(new THREE.TorusGeometry(1.5, 0.22, 6, 12), haze('#8A6A45', h), wx + 2.6, wy + 1.4, wz + 1.6, { ry: -0.5 });
      addWaterfall(b, wx + 3.0, wy - 0.4, wz + 4.6, 1.8, 9.5, h);
    }

    // --- Distant isles scattered near the horizon ---
    const isles: [number, number, number, number, number][] = [
      [-128, 16, -96, 15, 1.0],
      [126, 20, -128, 20, 1.2],
      [-168, 8, 30, 13, 0.9],
      [158, 12, 44, 16, 1.0],
      [44, 30, -196, 24, 1.3],
      [-84, 26, -178, 18, 1.1],
      [196, 6, -48, 11, 0.8],
      [-196, 18, -52, 14, 1.0],
    ];
    for (let i = 0; i < isles.length; i++) {
      const [x, y, z, r, s] = isles[i];
      const h = 0.56;
      addIslandBase(b, x, y, z, r, r * 1.5, h, i * 1.3);
      if (i % 3 === 0) addTower(b, x, y, z, r * 1.6, r * 0.22, h);
      else if (i % 3 === 1) {
        addTree(b, x - r * 0.3, y, z, s * 1.6, h);
        addTree(b, x + r * 0.35, y, z + r * 0.2, s * 1.2, h);
      } else {
        addTree(b, x, y, z, s * 2.2, h);
        addWaterfall(b, x + r * 0.2, y - 0.5, z + r * 0.8, r * 0.25, r * 1.4, h);
      }
    }

    // --- Journey Tower on the north peak ---
    {
      const h = 0.52;
      const tx = 12;
      const ty = 4;
      const tz = -112;
      b.add(new THREE.ConeGeometry(11, 16, 8), haze('#8C7B5E', h), tx, ty + 6, tz);
      b.add(new THREE.CylinderGeometry(2.0, 3.0, 20, 10), haze('#C9B48A', h), tx, ty + 22, tz);
      b.add(new THREE.CylinderGeometry(3.3, 3.3, 0.7, 10), haze('#8C7B5E', h), tx, ty + 31.6, tz);
      b.add(new THREE.ConeGeometry(3.0, 5.2, 10), haze('#2E6F6E', h), tx, ty + 34.6, tz);
      b.add(new THREE.SphereGeometry(1.1, 10, 8), haze('#FFD98A', 0.15), tx, ty + 37.8, tz);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#FFD98A', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      glow.position.set(tx, ty + 37.8, tz);
      glow.scale.set(22, 22, 1);
      glows.push(glow);
    }

    // --- Skill Sanctuary silhouette on the east hill ---
    {
      const h = 0.4;
      const sx = 52;
      const sy = 7;
      const sz = -40;
      b.add(new THREE.CylinderGeometry(6.5, 7.2, 0.8, 12), haze('#8C7B5E', h), sx, sy + 0.4, sz);
      b.add(archRingGeometry(2.6, 3.5, 1.6, 10, 1), haze('#8C7B5E', h), sx, sy + 0.8, sz);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        b.add(new THREE.BoxGeometry(0.9, 1.8, 0.5), haze('#8C7B5E', h), sx + Math.cos(a) * 5.2, sy + 2.4 + Math.sin(i * 1.7) * 0.5, sz + Math.sin(a) * 5.2, { ry: -a });
      }
      b.add(new THREE.SphereGeometry(0.85, 8, 6), haze('#7FE3E0', 0.15), sx, sy + 3.6, sz);
      const orbGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: cyanTex, color: '#7FE3E0', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      orbGlow.position.set(sx, sy + 3.6, sz);
      orbGlow.scale.set(12, 12, 1);
      glows.push(orbGlow);
    }

    // --- Project Kingdom silhouette on the north plateau ---
    {
      const h = 0.5;
      const kx = -6;
      const ky = 8;
      const kz = -96;
      b.add(new THREE.BoxGeometry(18, 5, 2.2), haze('#8C7B5E', h), kx, ky + 2.5, kz);
      for (const side of [-1, 1]) {
        b.add(new THREE.BoxGeometry(4.2, 10, 4.2), haze('#C9B48A', h), kx + side * 7.5, ky + 5, kz);
        b.add(new THREE.ConeGeometry(3.4, 3.4, 4), haze('#2E6F6E', h), kx + side * 7.5, ky + 11.7, kz, { ry: Math.PI / 4 });
        b.add(new THREE.PlaneGeometry(1.4, 4.2), haze('#A63A32', h), kx + side * 4.2, ky + 5.6, kz + 1.3);
      }
      b.add(new THREE.BoxGeometry(5.2, 6.4, 2.4), haze('#4A4038', h), kx, ky + 3.2, kz);
      b.add(new THREE.BoxGeometry(3.0, 4.2, 0.4), haze('#FF8A3D', 0.2), kx, ky + 2.4, kz + 1.25);
    }

    const g = b.build();
    for (const o of glows) g.add(o);
    return g;
  }, [quality]);

  return <primitive object={group} />;
}
