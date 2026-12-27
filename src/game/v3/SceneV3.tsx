'use client';

import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { SpriteLibrary } from '@/game/characters/spriteData';
import type { SpriteRuntime } from '@/game/state/runtime';
import type { Collider } from '@/game/world/kit/types';
import type { QualityTier } from '@/game/systems/quality';
import type { AudioLike } from '@/game/systems/GameSystems';
import type { PointLightDef } from '@/game/scene/Lighting';
import { sharedUniforms, SUN_DIRECTION } from '@/game/scene/shared';
import { cameraOffset } from '@/game/systems/camera';
import { V3Set } from './V3Set';
import { V3Terrain, V3_FOG_COLOR, V3_FOG_DENSITY } from './V3Terrain';
import { V3Trees } from './V3Trees';
import { V3Foliage } from './V3Foliage';
import { V3Sprite } from './V3Sprite';
import { V3PostFX } from './V3PostFX';
import {
  V3_COLLIDERS,
  V3_HERO,
  V3_NPCS,
  V3_PLAYER_START,
  v3GroundY,
  v3NearestInteractable,
  v3Walkable,
} from './layout';
import { v2Input, readMoveVector } from '@/game/v2/input';
import { v2Dialogue, v2Runtime, v2SetPrompt, v2Toast } from '@/game/v2/state';

const LIGHTS: PointLightDef[] = [
  { x: -0.2, y: 2.3, z: -1.6, color: '#FFB45A', intensity: 7, distance: 9 },
  { x: 5.1, y: 2.3, z: -4.2, color: '#FFB45A', intensity: 7, distance: 9 },
  { x: 9.0, y: 2.3, z: 5.0, color: '#FFB45A', intensity: 7, distance: 9 },
  { x: 1.6, y: 2.3, z: 12.0, color: '#FFB45A', intensity: 7, distance: 9 },
  { x: -2.2, y: 1.6, z: 2.2, color: '#FFD08A', intensity: 5, distance: 10 },
  { x: 5.6, y: 2.2, z: -6.4, color: '#FFB45A', intensity: 8, distance: 10 },
  { x: -11.8, y: 2.2, z: -2.6, color: '#FFB45A', intensity: 6, distance: 9 },
  { x: -6.4, y: 1.6, z: 3.6, color: '#FFD08A', intensity: 4, distance: 7 },
];

const COLLIDERS: Collider[] = V3_COLLIDERS.map((c) => ({ type: 'circle' as const, x: c.x, z: c.z, r: c.r }));
const SMOKE: THREE.Vector3[] = [new THREE.Vector3(8.6, 9.1, -7.9), new THREE.Vector3(-13.45, 5.9, -3.38)];

function clamp(v: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, v));
}

function angleDelta(a: number, b: number): number {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

interface RigProps {
  sprites: SpriteLibrary;
  audio: AudioLike | null;
  frozenTime: number | null;
  bellRef: React.RefObject<THREE.Group | null>;
  onReady: () => void;
  onStats?: (s: { calls: number; mainCalls: number; triangles: number; textures: number; geometries: number }) => void;
}

function V3Rig({ sprites, audio, frozenTime, bellRef, onReady, onStats }: RigProps) {
  const { camera, gl, scene, size } = useThree();
  const player = useRef({ x: V3_PLAYER_START.x, y: v3GroundY(V3_PLAYER_START.x, V3_PLAYER_START.z), z: V3_PLAYER_START.z, vx: 0, vz: 0, facing: 0, animTime: 0, moving: false });
  const playerRt = useRef<SpriteRuntime>({ x: V3_PLAYER_START.x, y: 0, z: V3_PLAYER_START.z, facing: 0, anim: 'idle_down', animTime: 0, moving: false, interacting: false, visible: true });
  const npcs = useMemo(
    () =>
      V3_NPCS.map((n) => ({
        ...n,
        rt: { x: n.x, y: v3GroundY(n.x, n.z), z: n.z, facing: n.facing, anim: 'idle_down', animTime: Math.random() * 3, moving: false, interacting: false, visible: true } as SpriteRuntime,
      })),
    [],
  );
  const camPos = useRef(new THREE.Vector3(...V3_HERO.position));
  const camLook = useRef(new THREE.Vector3(...V3_HERO.target));
  const desired = useRef(new THREE.Vector3());
  const target = useRef(new THREE.Vector3());
  const raycaster = useRef(new THREE.Raycaster());
  const plane = useRef(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0));
  const hit = useRef(new THREE.Vector3());
  const clickTarget = useRef<{ x: number; z: number } | null>(null);
  const lastPrompt = useRef<string | null>(null);
  const frames = useRef(0);
  const readyFired = useRef(false);
  const frameTimes = useRef<number[]>([]);
  const lastAt = useRef(performance.now());
  const acc = useRef(0);
  const count = useRef(0);
  const statTick = useRef(0);

  useEffect(() => {
    (window as unknown as { __v3Interact?: () => void }).__v3Interact = () => {
      if (v2Runtime.dialogue) {
        v2Dialogue(null);
        return;
      }
      const p = player.current;
      const it = v3NearestInteractable(p.x, p.z);
      if (!it) return;
      if (it.kind === 'bell') {
        v2Runtime.bellRung = true;
        v2Runtime.bellAt = performance.now() / 1000;
        v2Toast('The bell rings out across the valley.');
        audio?.playSfx('bell');
      } else if (it.kind === 'well') {
        v2Toast('The water is cold and clear.');
        audio?.playSfx('ui-click');
      } else {
        v2Dialogue({ title: it.title ?? 'Signpost', body: it.body ?? '' });
        audio?.playSfx('ui-open');
      }
    };
    (window as unknown as { __v3Teleport?: (x: number, z: number) => void }).__v3Teleport = (x: number, z: number) => {
      player.current.x = x;
      player.current.z = z;
      player.current.vx = 0;
      player.current.vz = 0;
      clickTarget.current = null;
    };
    return () => {
      delete (window as unknown as { __v3Interact?: () => void }).__v3Interact;
      delete (window as unknown as { __v3Teleport?: (x: number, z: number) => void }).__v3Teleport;
    };
  }, [audio]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    const rt = v2Runtime;
    rt.calls = gl.info.render.calls;
    rt.triangles = gl.info.render.triangles;
    gl.info.reset();
    const p = player.current;
    const cam = camera as THREE.PerspectiveCamera;
    (window as unknown as { __v3cam?: THREE.PerspectiveCamera }).__v3cam = cam;
    const now = performance.now();
    const rawFrame = now - lastAt.current;
    lastAt.current = now;
    frameTimes.current.push(rawFrame);
    if (frameTimes.current.length > 240) frameTimes.current.shift();
    rt.frameTimes = frameTimes.current;

    if (frozenTime === null) sharedUniforms.uTime.value += dt;
    else sharedUniforms.uTime.value = frozenTime;

    if (v2Input.click) {
      const rect = gl.domElement.getBoundingClientRect();
      const nx = ((v2Input.click.x - rect.left) / rect.width) * 2 - 1;
      const ny = -((v2Input.click.y - rect.top) / rect.height) * 2 + 1;
      raycaster.current.setFromCamera(new THREE.Vector2(nx, ny), cam);
      plane.current.constant = 0;
      if (raycaster.current.ray.intersectPlane(plane.current, hit.current)) {
        const wx = hit.current.x;
        const wz = hit.current.z;
        if (v3Walkable(wx, wz)) clickTarget.current = { x: wx, z: wz };
        else {
          for (let t = 0.9; t >= 0.2; t -= 0.1) {
            const cx = p.x + (wx - p.x) * t;
            const cz = p.z + (wz - p.z) * t;
            if (v3Walkable(cx, cz)) {
              clickTarget.current = { x: cx, z: cz };
              break;
            }
          }
        }
      }
      v2Input.click = null;
    }

    const mv = readMoveVector();
    const yaw = rt.camYaw;
    const fx = -Math.sin(yaw);
    const fz = -Math.cos(yaw);
    const rx = Math.cos(yaw);
    const rz = -Math.sin(yaw);
    let ix = rx * mv.x + fx * -mv.y;
    let iz = rz * mv.x + fz * -mv.y;
    if (Math.hypot(mv.x, mv.y) > 0.05) {
      clickTarget.current = null;
    } else if (clickTarget.current) {
      const dx = clickTarget.current.x - p.x;
      const dz = clickTarget.current.z - p.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.3) clickTarget.current = null;
      else {
        ix = dx / d;
        iz = dz / d;
      }
    }
    const sprint = v2Input.keys.has('shift');
    const maxSpeed = sprint ? 6.8 : 4.4;
    const wantVx = ix * maxSpeed;
    const wantVz = iz * maxSpeed;
    const dvx = wantVx - p.vx;
    const dvz = wantVz - p.vz;
    const dv = Math.hypot(dvx, dvz);
    const maxDelta = 34 * dt;
    if (dv <= maxDelta || dv < 1e-4) {
      p.vx = wantVx;
      p.vz = wantVz;
    } else {
      p.vx += (dvx / dv) * maxDelta;
      p.vz += (dvz / dv) * maxDelta;
    }
    if (Math.hypot(ix, iz) < 0.05) {
      const decel = 28 * dt;
      const sp = Math.hypot(p.vx, p.vz);
      if (sp <= decel) {
        p.vx = 0;
        p.vz = 0;
      } else {
        p.vx -= (p.vx / sp) * decel;
        p.vz -= (p.vz / sp) * decel;
      }
    }
    const nx = p.x + p.vx * dt;
    const nz = p.z + p.vz * dt;
    if (v3Walkable(nx, nz)) {
      p.x = nx;
      p.z = nz;
    } else if (v3Walkable(nx, p.z)) {
      p.x = nx;
      p.vz = 0;
    } else if (v3Walkable(p.x, nz)) {
      p.z = nz;
      p.vx = 0;
    } else {
      p.vx = 0;
      p.vz = 0;
    }
    p.y = v3GroundY(p.x, p.z);
    const speed = Math.hypot(p.vx, p.vz);
    p.moving = speed > 0.35;
    if (p.moving) {
      const want = Math.atan2(p.vx, p.vz);
      p.facing += angleDelta(want, p.facing) * Math.min(1, dt * 12);
    }
    p.animTime += dt;

    playerRt.current.x = p.x;
    playerRt.current.y = p.y;
    playerRt.current.z = p.z;
    playerRt.current.facing = p.facing;
    playerRt.current.moving = p.moving;
    playerRt.current.animTime = p.animTime;
    rt.x = p.x;
    rt.z = p.z;
    rt.vx = p.vx;
    rt.vz = p.vz;
    rt.facing = p.facing;
    rt.moving = p.moving;
    rt.animTime = p.animTime;

    // ── camera: benchmark framing or constrained cinematic orbit ──
    if (rt.hero) {
      const portrait = size.width < size.height;
      const k = portrait ? 1.5 : 1;
      cam.position.set(
        V3_HERO.target[0] + (V3_HERO.position[0] - V3_HERO.target[0]) * k,
        V3_HERO.target[1] + (V3_HERO.position[1] - V3_HERO.target[1]) * k,
        V3_HERO.target[2] + (V3_HERO.position[2] - V3_HERO.target[2]) * k,
      );
      camLook.current.set(V3_HERO.target[0], V3_HERO.target[1], V3_HERO.target[2]);
      cam.lookAt(camLook.current);
      const heroFov = portrait ? 44 : V3_HERO.fov;
      if (Math.abs(cam.fov - heroFov) > 0.01) {
        cam.fov = heroFov;
        cam.updateProjectionMatrix();
      }
      camPos.current.copy(cam.position);
    } else {
      rt.targetYaw = clamp(rt.targetYaw + v2Input.dragDX * 0.005, Math.PI / 4 - 0.36, Math.PI / 4 + 0.36);
      rt.targetPitch = clamp(rt.targetPitch + v2Input.dragDY * 0.004, 0.22, 0.72);
      rt.targetDist = clamp(rt.targetDist + v2Input.wheel * 2, 13, 24);
      const k = 1 - Math.exp(-dt * 10);
      rt.camYaw += (rt.targetYaw - rt.camYaw) * k;
      rt.camPitch += (rt.targetPitch - rt.camPitch) * k;
      rt.camDist += (rt.targetDist - rt.camDist) * k;
      const tx = p.x + p.vx * 0.16;
      const tz = p.z + p.vz * 0.16;
      const ty = p.y + 1.15;
      target.current.set(tx, ty, tz);
      const dist = rt.camDist * (size.width < size.height ? 1.32 : 1);
      const [ox, oy, oz] = cameraOffset(rt.camYaw, rt.camPitch, dist);
      desired.current.set(tx + ox, ty + oy, tz + oz);
      camPos.current.lerp(desired.current, 1 - Math.exp(-dt * 7));
      camLook.current.lerp(target.current, 1 - Math.exp(-dt * 9));
      cam.position.copy(camPos.current);
      cam.lookAt(camLook.current);
      const fov = size.width < size.height ? 46 : 40;
      if (Math.abs(cam.fov - fov) > 0.01) {
        cam.fov = fov;
        cam.updateProjectionMatrix();
      }
    }
    v2Input.dragDX = 0;
    v2Input.dragDY = 0;
    v2Input.wheel = 0;

    const bell = bellRef.current;
    if (bell) {
      const since = performance.now() / 1000 - rt.bellAt;
      if (since >= 0 && since < 2.4) {
        bell.rotation.x = Math.sin(since * 13) * 0.55 * Math.exp(-since * 2.2);
      } else {
        bell.rotation.x *= 0.9;
      }
    }

    const it = v3NearestInteractable(p.x, p.z);
    const prompt = it ? it.label : null;
    if (prompt !== lastPrompt.current) {
      lastPrompt.current = prompt;
      v2SetPrompt(prompt);
    }

    count.current++;
    acc.current += rawFrame / 1000;
    if (acc.current >= 0.5) {
      rt.fps = count.current / acc.current;
      count.current = 0;
      acc.current = 0;
    }
    const times = frameTimes.current;
    rt.frameMs = times.length ? times.reduce((a, b) => a + b, 0) / times.length : 0;
    rt.textures = gl.info.memory.textures;
    rt.geometries = gl.info.memory.geometries;
    statTick.current++;
    if (statTick.current % 6 === 0) {
      let mainCalls = 0;
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh && m.visible) mainCalls++;
      });
      rt.mainCalls = mainCalls;
    }
    onStats?.({ calls: rt.calls, mainCalls: rt.mainCalls, triangles: rt.triangles, textures: rt.textures, geometries: rt.geometries });

    frames.current++;
    if (!readyFired.current && frames.current >= 3) {
      readyFired.current = true;
      onReady();
    }
  });

  return (
    <>
      <V3Sprite library={sprites} character="traveler" runtime={playerRt.current} lantern lights={LIGHTS} />
      {npcs.map((n) => (
        <V3Sprite key={n.id} library={sprites} character={n.character} runtime={n.rt} lights={LIGHTS} />
      ))}
    </>
  );
}

function V3Lights({ quality }: { quality: QualityTier }) {
  const sun = useMemo(() => SUN_DIRECTION.clone().multiplyScalar(40), []);
  const shadowSize = quality === 'high' ? 2048 : 1024;
  const lights = quality === 'low' ? LIGHTS.slice(0, 5) : LIGHTS;
  return (
    <>
      <directionalLight
        color="#FFF2E0"
        intensity={2.15}
        position={[sun.x, sun.y, sun.z]}
        castShadow={quality !== 'low'}
        shadow-mapSize-width={shadowSize}
        shadow-mapSize-height={shadowSize}
        shadow-camera-left={-26}
        shadow-camera-right={26}
        shadow-camera-top={26}
        shadow-camera-bottom={-26}
        shadow-camera-near={1}
        shadow-camera-far={90}
        shadow-bias={-0.0006}
        shadow-normalBias={0.05}
      />
      <directionalLight color="#9A88E0" intensity={0.5} position={[26, 14, -18]} />
      <hemisphereLight args={['#FFF2E4', '#8474C0', 0.82]} />
      <ambientLight color="#7A6AB8" intensity={0.26} />
      {lights.map((l, i) => (
        <pointLight key={i} position={[l.x, l.y, l.z]} color={l.color} intensity={l.intensity} distance={l.distance} decay={2} />
      ))}
    </>
  );
}

export interface SceneV3Props {
  sprites: SpriteLibrary;
  quality: QualityTier;
  audio: AudioLike | null;
  frozenTime: number | null;
  onReady: () => void;
  onStats?: (s: { calls: number; mainCalls: number; triangles: number; textures: number; geometries: number }) => void;
  plateRefs: {
    sky: React.RefObject<HTMLDivElement | null>;
    clouds: React.RefObject<HTMLDivElement | null>;
    fore: React.RefObject<HTMLDivElement | null>;
    haze: React.RefObject<HTMLDivElement | null>;
  };
}

const HERO_PITCH = Math.atan2(
  V3_HERO.position[1] - V3_HERO.target[1],
  Math.hypot(V3_HERO.position[0] - V3_HERO.target[0], V3_HERO.position[2] - V3_HERO.target[2]),
);
const HERO_HORIZON = 0.5 - 0.5 * Math.tan(HERO_PITCH) / Math.tan((V3_HERO.fov * Math.PI) / 360);

function PlateDriver({ plateRefs, stageRef }: { plateRefs: SceneV3Props['plateRefs']; stageRef: React.RefObject<HTMLDivElement | null> }) {
  const { camera, size } = useThree();
  useFrame(() => {
    const rt = v2Runtime;
    const cam = camera as THREE.PerspectiveCamera;
    const yawN = (rt.camYaw - Math.PI / 4) / 0.36;
    const pitch = rt.hero ? HERO_PITCH : rt.camPitch;
    const horizon = 0.5 - 0.5 * Math.tan(pitch) / Math.tan((cam.fov * Math.PI) / 360);
    const shift = Math.max(-0.04, Math.min(0.12, horizon - HERO_HORIZON)) * size.height;
    const pitchN = rt.hero ? 0 : (rt.camPitch - 0.27) / 0.25;
    if (stageRef.current) stageRef.current.classList.toggle('v3-play', !rt.hero);
    if (plateRefs.sky.current) plateRefs.sky.current.style.transform = `translate3d(${(-yawN * 40).toFixed(1)}px, ${(shift * 0.6 + pitchN * 6).toFixed(1)}px, 0) scale(1.08)`;
    if (plateRefs.clouds.current) plateRefs.clouds.current.style.transform = `translate3d(${(-yawN * 84).toFixed(1)}px, ${(shift + pitchN * 10).toFixed(1)}px, 0) scale(1.06)`;
    if (plateRefs.haze.current) plateRefs.haze.current.style.transform = `translate3d(${(-yawN * 60).toFixed(1)}px, ${(shift * 0.9 + pitchN * 8).toFixed(1)}px, 0) scale(1.06)`;
    if (plateRefs.fore.current) plateRefs.fore.current.style.transform = `translate3d(${(yawN * 110).toFixed(1)}px, ${(-pitchN * 18).toFixed(1)}px, 0)`;
  });
  return null;
}

export function SceneV3({ sprites, quality, audio, frozenTime, onReady, onStats, plateRefs }: SceneV3Props) {
  const bellRef = useRef<THREE.Group | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dpr = useMemo(() => {
    if (typeof window === 'undefined') return 0.5;
    const q = new URLSearchParams(window.location.search).get('res');
    const n = q !== null ? Number(q) : NaN;
    if (Number.isFinite(n) && n > 0.2 && n <= 2) return n;
    return 0.5;
  }, []);
  return (
    <div ref={stageRef} className="v3-stage">
      <div ref={plateRefs.sky} className="v3-plate v3-plate-sky" aria-hidden="true">
        <img src="/v3/sky.png?v=31" alt="" draggable={false} />
      </div>
      <div ref={plateRefs.clouds} className="v3-plate v3-plate-clouds" aria-hidden="true">
        <img src="/v3/clouds.png?v=31" alt="" draggable={false} />
      </div>
      <div ref={plateRefs.haze} className="v3-plate v3-plate-haze" aria-hidden="true" />
      <Canvas
        style={{ position: 'absolute', inset: 0, zIndex: 2 }}
        shadows={quality === 'low' ? false : 'percentage'}
        dpr={dpr}
        camera={{ fov: 38, near: 0.3, far: 900, position: V3_HERO.position }}
        gl={{ antialias: false, powerPreference: 'high-performance', alpha: true, stencil: false, depth: true }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.NoToneMapping;
          gl.outputColorSpace = THREE.SRGBColorSpace;
          gl.info.autoReset = false;
          gl.setClearColor(0x000000, 0);
        }}
      >
        <fogExp2 attach="fog" args={[V3_FOG_COLOR, V3_FOG_DENSITY]} />
        <V3Lights quality={quality} />
        <V3Terrain lights={LIGHTS} />
        <V3Trees quality={quality} />
        <V3Foliage quality={quality} colliders={COLLIDERS} smokeSources={SMOKE} />
        <V3Set bellRef={bellRef} />
        <V3Rig sprites={sprites} audio={audio} frozenTime={frozenTime} bellRef={bellRef} onReady={onReady} onStats={onStats} />
        <PlateDriver plateRefs={plateRefs} stageRef={stageRef} />
        <V3PostFX quality={quality} />
      </Canvas>
      <div ref={plateRefs.fore} className="v3-plate v3-plate-fore" aria-hidden="true">
        <img src="/v3/fore.png?v=31" alt="" draggable={false} />
      </div>
      <div className="v3-grade" aria-hidden="true" />
    </div>
  );
}
