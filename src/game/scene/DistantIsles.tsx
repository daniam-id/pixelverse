import { useMemo } from 'react';
import * as THREE from 'three';
import { COLORS, GLSL_COMMON, sharedUniforms } from './shared';
import { archRingGeometry } from '@/game/world/kit/builder';
import { makeGlowTexture } from './proceduralTextures';

function mat(color: THREE.ColorRepresentation, opts: { emissive?: THREE.ColorRepresentation; emissiveIntensity?: number; flat?: boolean } = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.92,
    metalness: 0,
    flatShading: opts.flat ?? true,
    emissive: opts.emissive ?? '#000000',
    emissiveIntensity: opts.emissiveIntensity ?? 0,
  });
}

function addIslandBase(group: THREE.Group, radius: number, depth: number, rockColor: THREE.ColorRepresentation, grassColor: THREE.ColorRepresentation) {
  const rock = new THREE.Mesh(new THREE.ConeGeometry(radius, depth, 9, 2), mat(rockColor));
  rock.rotation.x = Math.PI;
  rock.position.y = -depth / 2;
  group.add(rock);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.02, radius * 0.94, 0.9, 9), mat(grassColor));
  cap.position.y = -0.35;
  group.add(cap);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.04, radius * 1.04, 0.35, 9), mat(rockColor));
  rim.position.y = -0.85;
  group.add(rim);
}

function addTree(group: THREE.Group, x: number, y: number, z: number, s: number, leaf: THREE.ColorRepresentation, trunk: THREE.ColorRepresentation) {
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * s, 0.3 * s, 2.2 * s, 6), mat(trunk));
  t.position.set(x, y + 1.1 * s, z);
  group.add(t);
  const c1 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.3 * s, 0), mat(leaf));
  c1.position.set(x, y + 2.8 * s, z);
  group.add(c1);
  const c2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95 * s, 0), mat(leaf));
  c2.position.set(x + 0.8 * s, y + 2.2 * s, z + 0.3 * s);
  group.add(c2);
}

function addTower(group: THREE.Group, x: number, y: number, z: number, h: number, r: number, body: THREE.ColorRepresentation, roof: THREE.ColorRepresentation, glow?: THREE.ColorRepresentation) {
  const base = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.78, r, h, 8), mat(body));
  base.position.set(x, y + h / 2, z);
  group.add(base);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 1.15, h * 0.32, 8), mat(roof));
  cap.position.set(x, y + h + h * 0.16, z);
  group.add(cap);
  if (glow) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(r * 0.4, r * 0.6, r * 0.2), new THREE.MeshBasicMaterial({ color: glow }));
    win.position.set(x, y + h * 0.62, z + r * 0.82);
    group.add(win);
  }
}

function addWaterfall(group: THREE.Group, x: number, y: number, z: number, w: number, h: number) {
  const geo = new THREE.PlaneGeometry(w, h, 1, 4);
  const m = new THREE.MeshBasicMaterial({ color: COLORS.foam, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false });
  const fall = new THREE.Mesh(geo, m);
  fall.position.set(x, y - h / 2, z);
  group.add(fall);
}

export function DistantIsles({ quality }: { quality: 'high' | 'medium' | 'low' }) {
  const group = useMemo(() => {
    const g = new THREE.Group();
    g.name = 'distant-isles';

    // --- Gate Islet (west): stone arch + glowing portal ---
    const gate = new THREE.Group();
    addIslandBase(gate, 6.2, 9, COLORS.duskViolet, COLORS.moss);
    const arch = new THREE.Mesh(archRingGeometry(2.4, 3.3, 1.4, 10, 1), mat(COLORS.weatheredStone));
    arch.position.set(0, 0.1, 0);
    gate.add(arch);
    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.6, 1.5), mat(COLORS.warmLimestone));
      pillar.position.set(side * 3.0, 1.3, 0);
      gate.add(pillar);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.4, 1.8), mat(COLORS.weatheredStone));
      cap.position.set(side * 3.0, 2.8, 0);
      gate.add(cap);
    }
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
          vec3 col = mix(uA, uB, swirl * 0.7 + core * 0.3);
          col *= 0.7 + core * 1.3;
          gl_FragColor = vec4(col, core * 0.95);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      fog: false,
    });
    const portal = new THREE.Mesh(new THREE.CircleGeometry(2.35, 24), portalMat);
    portal.position.set(0, 2.35, 0);
    gate.add(portal);
    addTree(gate, -4.2, 0, 1.2, 1.0, COLORS.deepPine, COLORS.shadowStone);
    addTree(gate, 4.4, 0, -1.4, 0.8, COLORS.moss, COLORS.shadowStone);
    addWaterfall(gate, 1.2, -0.6, 5.6, 1.6, 9);
    gate.position.set(-50, 7, 10);
    gate.rotation.y = 0.5;
    g.add(gate);

    // --- Archive Islet (north-east): giant open book + tree with lanterns ---
    const archive = new THREE.Group();
    addIslandBase(archive, 7.4, 11, COLORS.duskViolet, COLORS.moss);
    for (const side of [-1, 1]) {
      const page = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.35, 4.6), mat(COLORS.parchment));
      page.position.set(side * 1.65, 1.5, 0);
      page.rotation.z = side * 0.22;
      archive.add(page);
      const cover = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.2, 4.9), mat(COLORS.waxRed));
      cover.position.set(side * 1.7, 1.25, 0);
      cover.rotation.z = side * 0.22;
      archive.add(cover);
    }
    addTree(archive, 0, 0.4, -2.6, 1.9, COLORS.deepPine, COLORS.shadowStone);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 5), new THREE.MeshBasicMaterial({ color: COLORS.sunGold }));
      lantern.position.set(Math.cos(a) * 2.6, 3.4 + Math.sin(a * 2) * 0.5, -2.6 + Math.sin(a) * 2.2);
      archive.add(lantern);
    }
    archive.position.set(46, 14, -50);
    archive.rotation.y = -0.6;
    g.add(archive);

    // --- Workshop Islet (east): crooked workshop + waterwheel + waterfall ---
    const workshop = new THREE.Group();
    addIslandBase(workshop, 6.4, 9.5, COLORS.duskViolet, COLORS.moss);
    const house = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.4, 3.6), mat(COLORS.warmLimestone));
    house.position.set(-0.6, 1.7, 0);
    house.rotation.z = 0.06;
    workshop.add(house);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.6, 2.4, 4), mat(COLORS.terracotta));
    roof.position.set(-0.6, 4.6, 0);
    roof.rotation.y = Math.PI / 4;
    roof.rotation.z = 0.06;
    workshop.add(roof);
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.4, 0.7), mat(COLORS.weatheredStone));
    chimney.position.set(1.2, 5.2, -0.6);
    workshop.add(chimney);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.22, 6, 12), mat(COLORS.timber));
    wheel.position.set(2.6, 1.4, 1.6);
    wheel.rotation.y = 0.4;
    workshop.add(wheel);
    addWaterfall(workshop, 3.0, -0.4, 4.6, 1.8, 9.5);
    workshop.position.set(60, 9, -12);
    workshop.rotation.y = -0.9;
    g.add(workshop);

    // --- Distant isles ---
    const isles: [number, number, number, number, number][] = [
      [-120, 22, -120, 16, 1.0],
      [130, 30, -160, 22, 1.2],
      [-180, 12, 40, 14, 0.9],
      [170, 18, 60, 18, 1.0],
      [40, 44, -240, 26, 1.3],
      [-80, 38, -220, 20, 1.1],
      [220, 10, -60, 12, 0.8],
      [-230, 26, -60, 16, 1.0],
    ];
    for (let i = 0; i < isles.length; i++) {
      const [x, y, z, r, s] = isles[i];
      const isle = new THREE.Group();
      addIslandBase(isle, r, r * 1.5, COLORS.duskViolet, i % 2 ? COLORS.moss : COLORS.deepPine);
      if (i % 3 === 0) addTower(isle, 0, 0, 0, r * 1.6, r * 0.22, COLORS.weatheredStone, COLORS.deepTealRoof, COLORS.sunGold);
      else if (i % 3 === 1) {
        addTree(isle, -r * 0.3, 0, 0, s * 1.6, COLORS.deepPine, COLORS.shadowStone);
        addTree(isle, r * 0.35, 0, r * 0.2, s * 1.2, COLORS.moss, COLORS.shadowStone);
      } else {
        addTree(isle, 0, 0, 0, s * 2.2, COLORS.deepPine, COLORS.shadowStone);
        addWaterfall(isle, r * 0.2, -0.5, r * 0.8, r * 0.25, r * 1.4);
      }
      isle.position.set(x, y, z);
      isle.rotation.y = i * 1.3;
      g.add(isle);
    }

    // --- World tree silhouette far away ---
    const wt = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(4, 7, 46, 7), mat(COLORS.duskViolet));
    trunk.position.y = 23;
    wt.add(trunk);
    for (let i = 0; i < 5; i++) {
      const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(13 - i * 1.2, 0), mat(COLORS.duskViolet));
      blob.position.set((i - 2) * 8, 50 + (i % 2) * 6, (i % 3) * 4 - 4);
      wt.add(blob);
    }
    wt.position.set(-150, -6, -230);
    g.add(wt);

    // --- Journey Tower on the north peak ---
    const tower = new THREE.Group();
    const peak = new THREE.Mesh(new THREE.ConeGeometry(11, 16, 8), mat(COLORS.weatheredStone));
    peak.position.y = 6;
    tower.add(peak);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 3.0, 20, 10), mat(COLORS.warmLimestone));
    body.position.y = 22;
    tower.add(body);
    const gallery = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.3, 0.7, 10), mat(COLORS.weatheredStone));
    gallery.position.y = 31.6;
    tower.add(gallery);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(3.0, 5.2, 10), mat(COLORS.deepTealRoof));
    cap.position.y = 34.6;
    tower.add(cap);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.0, 10, 8), new THREE.MeshBasicMaterial({ color: COLORS.sunGold }));
    beacon.position.y = 37.6;
    tower.add(beacon);
    const glowTex = makeGlowTexture('#FFF3C4', '#FFC857');
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#FFD98A', transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    glow.position.y = 37.6;
    glow.scale.set(16, 16, 1);
    tower.add(glow);
    for (let i = 0; i < 4; i++) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.1, 0.3), new THREE.MeshBasicMaterial({ color: COLORS.sunGold }));
      const a = (i / 4) * Math.PI * 2;
      win.position.set(Math.cos(a) * 2.3, 20 + i * 2.4, Math.sin(a) * 2.3);
      win.rotation.y = -a + Math.PI / 2;
      tower.add(win);
    }
    tower.position.set(8, 10, -56);
    g.add(tower);

    // --- Skill Sanctuary silhouette on the east hill ---
    const sanctuary = new THREE.Group();
    const terrace = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 7.2, 0.8, 12), mat(COLORS.weatheredStone));
    terrace.position.y = 0.4;
    sanctuary.add(terrace);
    const sArch = new THREE.Mesh(archRingGeometry(2.6, 3.5, 1.6, 10, 1), mat(COLORS.weatheredStone));
    sArch.position.y = 0.8;
    sanctuary.add(sArch);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const stone = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.8, 0.5), mat(COLORS.weatheredStone, { emissive: COLORS.runeCyan, emissiveIntensity: 0.5 }));
      stone.position.set(Math.cos(a) * 5.2, 2.4 + Math.sin(i * 1.7) * 0.5, Math.sin(a) * 5.2);
      stone.rotation.y = -a;
      sanctuary.add(stone);
    }
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 6), new THREE.MeshBasicMaterial({ color: COLORS.runeCyan }));
    orb.position.y = 3.6;
    sanctuary.add(orb);
    const orbGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#7FE3E0', transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    orbGlow.position.y = 3.6;
    orbGlow.scale.set(9, 9, 1);
    sanctuary.add(orbGlow);
    sanctuary.position.set(31, 9.2, -15);
    g.add(sanctuary);

    // --- Project Kingdom silhouette on the north plateau ---
    const kingdom = new THREE.Group();
    const wall = new THREE.Mesh(new THREE.BoxGeometry(18, 5, 2.2), mat(COLORS.weatheredStone));
    wall.position.y = 2.5;
    kingdom.add(wall);
    for (const side of [-1, 1]) {
      const t = new THREE.Mesh(new THREE.BoxGeometry(4.2, 10, 4.2), mat(COLORS.warmLimestone));
      t.position.set(side * 7.5, 5, 0);
      kingdom.add(t);
      const tr = new THREE.Mesh(new THREE.ConeGeometry(3.4, 3.4, 4), mat(COLORS.deepTealRoof));
      tr.position.set(side * 7.5, 11.7, 0);
      tr.rotation.y = Math.PI / 4;
      kingdom.add(tr);
      const banner = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 4.2), new THREE.MeshBasicMaterial({ color: COLORS.waxRed, side: THREE.DoubleSide }));
      banner.position.set(side * 4.2, 5.6, 1.3);
      kingdom.add(banner);
    }
    const gateArch = new THREE.Mesh(new THREE.BoxGeometry(5.2, 6.4, 2.4), mat(COLORS.shadowStone));
    gateArch.position.y = 3.2;
    kingdom.add(gateArch);
    const gateGlow = new THREE.Mesh(new THREE.BoxGeometry(3.0, 4.2, 0.4), new THREE.MeshBasicMaterial({ color: COLORS.emberOrange }));
    gateGlow.position.set(0, 2.4, 1.25);
    kingdom.add(gateGlow);
    kingdom.position.set(2, 12.4, -40);
    g.add(kingdom);

    return g;
  }, []);

  return <primitive object={group} />;
}
