'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { sharedUniforms } from '@/game/scene/shared';
import { v2Runtime } from '@/game/v2/state';
import type { QualityTier } from '@/game/systems/quality';
import { glowTexture } from './runeVfx';
import { v3WalkHeight } from './layout';
import { CRYSTALS, WAYSTONES } from './journal';

/**
 * The living-world set pieces that are not part of a district module: the four
 * waystones, the Keeper's Song crystals, the sky-garden behind the waterfall and the
 * glowing stones of the beacon path. All procedural, merged into a handful of meshes.
 */

function paint(geo: THREE.BufferGeometry, hex: string): THREE.BufferGeometry {
  const c = new THREE.Color(hex);
  const n = geo.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 1) {
    arr[i * 3] = c.r;
    arr[i * 3 + 1] = c.g;
    arr[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}

function merge(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const flat = geos.map((g) => (g.index ? g.toNonIndexed() : g));
  const merged = mergeGeometries(flat, false) as THREE.BufferGeometry;
  for (const g of geos) g.dispose();
  for (const g of flat) if (!geos.includes(g)) g.dispose();
  return merged;
}

function groundRings(points: { x: number; z: number }[], inner: number, outer: number, y: number): THREE.BufferGeometry {
  const geos: THREE.BufferGeometry[] = [];
  for (const p of points) {
    const ring = new THREE.RingGeometry(inner, outer, 18);
    ring.rotateX(-Math.PI / 2);
    ring.translate(p.x, v3WalkHeight(p.x, p.z) + y, p.z);
    geos.push(ring);
  }
  return merge(geos);
}

function Waystones({ quality }: { quality: QualityTier }) {
  const stones = useMemo(() => {
    const geos: THREE.BufferGeometry[] = [];
    for (const w of WAYSTONES) {
      const y = v3WalkHeight(w.x, w.z);
      const plinth = new THREE.CylinderGeometry(0.5, 0.58, 0.2, 6);
      plinth.translate(w.x, y + 0.1, w.z);
      const body = new THREE.CylinderGeometry(0.24, 0.4, 1.5, 6);
      body.translate(w.x, y + 0.95, w.z);
      const cap = new THREE.CylinderGeometry(0.3, 0.26, 0.16, 6);
      cap.translate(w.x, y + 1.76, w.z);
      geos.push(plinth, body, cap);
    }
    return merge(geos);
  }, []);
  const bands = useMemo(() => {
    const geos: THREE.BufferGeometry[] = [];
    for (const w of WAYSTONES) {
      const y = v3WalkHeight(w.x, w.z);
      const band = new THREE.CylinderGeometry(0.31, 0.34, 0.12, 6);
      band.translate(w.x, y + 1.2, w.z);
      geos.push(band);
    }
    return merge(geos);
  }, []);
  const rings = useMemo(() => groundRings(WAYSTONES, 0.55, 0.78, 0.05), []);
  const runes = useRef<(THREE.Mesh | null)[]>([]);
  const ringMat = useRef<THREE.MeshBasicMaterial>(null);
  const lowRuneMat = useRef<THREE.MeshBasicMaterial>(null);
  const lowRunes = useMemo(() => {
    if (quality === 'high') return null;
    const geos = WAYSTONES.map((w) => {
      const g = new THREE.OctahedronGeometry(0.2, 0);
      g.translate(w.x, v3WalkHeight(w.x, w.z) + 2.15, w.z);
      return g;
    });
    return merge(geos);
  }, [quality]);
  useFrame(() => {
    const t = sharedUniforms.uTime.value;
    let unlockedCount = 0;
    WAYSTONES.forEach((w, i) => {
      const m = runes.current[i];
      if (!m) return;
      const unlocked = v2Runtime.waystones.includes(w.id);
      if (unlocked) unlockedCount += 1;
      const mat = m.material as THREE.MeshBasicMaterial;
      mat.opacity = unlocked ? 0.75 + 0.25 * Math.sin(t * 2.2 + i) : 0.22;
      m.rotation.y = t * (unlocked ? 0.9 : 0.2) + i;
      m.scale.setScalar(unlocked ? 1 + 0.08 * Math.sin(t * 2.2 + i) : 0.8);
    });
    if (lowRuneMat.current) lowRuneMat.current.opacity = unlockedCount > 0 ? 0.75 + 0.25 * Math.sin(t * 2.2) : 0.22;
    if (ringMat.current) ringMat.current.opacity = unlockedCount > 0 ? 0.34 + 0.1 * Math.sin(t * 1.6) : 0.12;
  });
  return (
    <group name="v3-waystones">
      <mesh geometry={stones}>
        <meshToonMaterial color="#8C7B5E" />
      </mesh>
      <mesh geometry={bands}>
        <meshBasicMaterial color="#7FE3E0" transparent opacity={0.5} fog={false} toneMapped={false} />
      </mesh>
      {lowRunes ? (
        <mesh geometry={lowRunes}>
          <meshBasicMaterial ref={lowRuneMat} color="#7FE3E0" transparent opacity={0.6} fog={false} toneMapped={false} />
        </mesh>
      ) : (
        WAYSTONES.map((w, i) => (
          <mesh
            key={w.id}
            ref={(el) => {
              runes.current[i] = el;
            }}
            position={[w.x, v3WalkHeight(w.x, w.z) + 2.15, w.z]}
          >
            <octahedronGeometry args={[0.2, 0]} />
            <meshBasicMaterial color="#7FE3E0" transparent opacity={0.6} fog={false} toneMapped={false} />
          </mesh>
        ))
      )}
      {quality !== 'low' && (
        <mesh geometry={rings}>
          <meshBasicMaterial ref={ringMat} color="#7FE3E0" transparent opacity={0.2} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
        </mesh>
      )}
    </group>
  );
}

function Crystals({ quality }: { quality: QualityTier }) {
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  const rings = useMemo(() => groundRings(CRYSTALS, 0.42, 0.62, 0.05), []);
  const glow = useMemo(() => glowTexture(), []);
  const pedestals = useMemo(() => {
    const geos: THREE.BufferGeometry[] = [];
    for (const c of CRYSTALS) {
      const y = v3WalkHeight(c.x, c.z);
      const base = new THREE.CylinderGeometry(0.3, 0.42, 0.5, 6);
      base.translate(c.x, y + 0.25, c.z);
      const lip = new THREE.CylinderGeometry(0.36, 0.32, 0.1, 6);
      lip.translate(c.x, y + 0.55, c.z);
      geos.push(base, lip);
    }
    return merge(geos);
  }, []);
  useFrame(() => {
    const t = sharedUniforms.uTime.value;
    CRYSTALS.forEach((c, i) => {
      const m = refs.current[i];
      if (!m) return;
      const solved = v2Runtime.crystalSolved;
      const seqIdx = v2Runtime.crystalSeq.indexOf(c.id);
      const lit = solved || seqIdx >= 0;
      m.rotation.y = t * 0.6 + i * 2.1;
      m.position.y = v3WalkHeight(c.x, c.z) + 1.3 + Math.sin(t * 1.4 + i) * 0.08;
      const mat = m.material as THREE.MeshBasicMaterial;
      mat.color.set(lit ? '#FFE9A8' : '#9B6BFF');
      mat.opacity = lit ? 0.95 : 0.7;
    });
  });
  return (
    <group name="v3-crystals">
      {quality !== 'low' && (
        <mesh geometry={pedestals}>
          <meshToonMaterial color="#6E6288" />
        </mesh>
      )}
      {quality !== 'low' &&
        CRYSTALS.map((c, i) => (
          <sprite key={`cg${i}`} position={[c.x, v3WalkHeight(c.x, c.z) + 1.35, c.z]} scale={[2.0, 2.0, 1]}>
            <spriteMaterial map={glow} color="#B48CFF" transparent opacity={0.5} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
          </sprite>
        ))}
      {CRYSTALS.map((c, i) => (
        <mesh
          key={c.id}
          ref={(el) => {
            refs.current[i] = el;
          }}
          position={[c.x, v3WalkHeight(c.x, c.z) + 1.3, c.z]}
        >
          <octahedronGeometry args={[0.36, 0]} />
          <meshBasicMaterial color="#9B6BFF" transparent opacity={0.7} fog={false} toneMapped={false} />
        </mesh>
      ))}
      {quality !== 'low' && (
        <mesh geometry={rings}>
          <meshBasicMaterial color="#C9A8FF" transparent opacity={0.45} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
        </mesh>
      )}
    </group>
  );
}

const GARDEN_TREE = { x: 32.4, z: -16.2 };

function SkyGarden({ quality }: { quality: QualityTier }) {
  const ty = v3WalkHeight(GARDEN_TREE.x, GARDEN_TREE.z);
  const tree = useMemo(() => {
    const treeX = GARDEN_TREE.x;
    const treeZ = GARDEN_TREE.z;
    const geos: THREE.BufferGeometry[] = [];
    const trunk = new THREE.CylinderGeometry(0.15, 0.26, 2.0, 6);
    trunk.translate(treeX, ty + 1.0, treeZ);
    geos.push(paint(trunk, '#5A4124'));
    const blobs: [number, number, number, number, string][] = [
      [treeX, ty + 2.75, treeZ, 1.15, '#F29BB8'],
      [treeX - 0.75, ty + 2.3, treeZ + 0.35, 0.72, '#FFD3C2'],
      [treeX + 0.7, ty + 2.45, treeZ - 0.3, 0.78, '#F7B7C8'],
      [treeX + 0.1, ty + 3.55, treeZ + 0.1, 0.62, '#FFE6D2'],
    ];
    for (const [x, y, z, r, color] of blobs) {
      const g = new THREE.IcosahedronGeometry(r, 1);
      g.translate(x, y, z);
      geos.push(paint(g, color));
    }
    if (quality === 'low') {
      const spots: [number, number][] = [
        [33.2, -15.0],
        [34.1, -15.6],
        [33.0, -16.0],
        [34.4, -16.4],
        [32.8, -14.6],
        [33.8, -14.4],
      ];
      spots.forEach(([fx, fz], i) => {
        const g = new THREE.SphereGeometry(0.2, 6, 5);
        g.translate(fx, v3WalkHeight(fx, fz) + 0.2, fz);
        geos.push(paint(g, i % 2 ? '#FFD98A' : '#FF9EC4'));
      });
    }
    const merged = merge(geos);
    merged.computeVertexNormals();
    return merged;
  }, [ty, quality]);
  const flowers = useMemo(() => {
    const spots: [number, number][] = [
      [33.2, -15.0],
      [34.1, -15.6],
      [33.0, -16.0],
      [34.4, -16.4],
      [32.8, -14.6],
      [33.8, -14.4],
    ];
    const geos = spots.map(([fx, fz], i) => {
      const g = new THREE.SphereGeometry(0.2, 6, 5);
      g.translate(fx, v3WalkHeight(fx, fz) + 0.2, fz);
      return paint(g, i % 2 ? '#FFD98A' : '#FF9EC4');
    });
    return merge(geos);
  }, []);
  return (
    <group name="v3-sky-garden">
      <mesh geometry={tree}>
        <meshToonMaterial vertexColors />
      </mesh>
      {quality !== 'low' && (
        <mesh geometry={flowers}>
          <meshBasicMaterial vertexColors fog={false} />
        </mesh>
      )}
    </group>
  );
}

/** The hidden path of glowing stones revealed at the lookout when the beacon sweeps past at night. */
function BeaconPath({ quality }: { quality: QualityTier }) {
  const glow = useMemo(() => glowTexture(), []);
  const group = useRef<THREE.Group>(null);
  const points = useMemo(() => {
    const out: { x: number; y: number; z: number }[] = [];
    const n = 12;
    for (let i = 0; i < n; i += 1) {
      const t = i / (n - 1);
      const x = 27.3 - t * 2.4 - Math.sin(t * Math.PI) * 0.4;
      const z = -49.3 + t * 9.0;
      out.push({ x, y: v3WalkHeight(x, z) + 0.14, z });
    }
    return out;
  }, []);
  const discs = useMemo(() => {
    const geos = points.map((p) => {
      const g = new THREE.CircleGeometry(0.42, 8);
      g.rotateX(-Math.PI / 2);
      g.translate(p.x, p.y, p.z);
      return g;
    });
    return merge(geos);
  }, [points]);
  const halos = useMemo(() => {
    const geos = points.map((p) => {
      const g = new THREE.CircleGeometry(0.78, 10);
      g.rotateX(-Math.PI / 2);
      g.translate(p.x, p.y - 0.01, p.z);
      return g;
    });
    return merge(geos);
  }, [points]);
  useFrame((_, delta) => {
    const g = group.current;
    if (!g) return;
    const want = v2Runtime.beaconPathFound ? 1 : 0;
    g.visible = want > 0 || g.scale.x > 0.01;
    const next = g.scale.x + (want - g.scale.x) * Math.min(1, delta * 2.2);
    g.scale.setScalar(Math.max(0.001, next));
  });
  return (
    <group ref={group} name="v3-beacon-path" visible={false}>
      <mesh geometry={discs}>
        <meshBasicMaterial color="#FFE9A8" transparent opacity={0.95} fog={false} toneMapped={false} depthWrite={false} />
      </mesh>
      {quality === 'low' && (
        <mesh geometry={halos}>
          <meshBasicMaterial color="#FFD98A" transparent opacity={0.32} fog={false} toneMapped={false} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      )}
      {quality !== 'low' &&
        points.map((p, i) =>
          i % 2 === 0 ? (
            <sprite key={`g${i}`} position={[p.x, p.y + 0.35, p.z]} scale={[2.3, 2.3, 1]}>
              <spriteMaterial map={glow} color="#FFD98A" transparent opacity={0.72} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
            </sprite>
          ) : null,
        )}
    </group>
  );
}

export function V3Living({ sanctuaryNear, kingdomNear, quality }: { sanctuaryNear: boolean; kingdomNear: boolean; quality: QualityTier }) {
  const [sanctuaryLoaded, setSanctuaryLoaded] = useState(sanctuaryNear);
  const [kingdomLoaded, setKingdomLoaded] = useState(kingdomNear);
  useEffect(() => {
    if (sanctuaryNear) setSanctuaryLoaded(true);
  }, [sanctuaryNear]);
  useEffect(() => {
    if (kingdomNear) setKingdomLoaded(true);
  }, [kingdomNear]);
  return (
    <>
      <Waystones quality={quality} />
      <SkyGarden quality={quality} />
      {sanctuaryLoaded && (
        <group visible={sanctuaryNear}>
          <Crystals quality={quality} />
        </group>
      )}
      {kingdomLoaded && (
        <group visible={kingdomNear}>
          <BeaconPath quality={quality} />
        </group>
      )}
    </>
  );
}
