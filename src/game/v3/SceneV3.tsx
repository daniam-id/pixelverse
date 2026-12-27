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
import { SANCTUARY } from '@/game/world/sanctuary/layout';
import { terrainHeight } from '@/game/world/terrain';
import { V3Set } from './V3Set';
import { V3Terrain, V3_FOG, V3_FOG_COLOR, V3_FOG_DENSITY } from './V3Terrain';
import { V3Trees } from './V3Trees';
import { V3Foliage } from './V3Foliage';
import { V3Sprite } from './V3Sprite';
import { V3Sanctuary } from './V3Sanctuary';
import { V3PostFX } from './V3PostFX';
import {
  V3_COLLIDERS,
  V3_HERO,
  V3_HERO_SANCTUARY,
  V3_NPCS,
  V3_OCCLUDERS,
  V3_PLAYER_START,
  inSanctuary,
  v3FindPath,
  v3NearestInteractable,
  v3WalkHeight,
  v3Walkable,
} from './layout';
import { v2Input, readMoveVector } from '@/game/v2/input';
import { v2Dialogue, v2LightRune, v2Runtime, v2SetDistrict, v2SetPrompt, v2SetSanctuaryWoken, v2Toast } from '@/game/v2/state';

const LIGHTS: PointLightDef[] = [
  { x: -0.2, y: 2.0, z: -1.6, color: '#FFB45A', intensity: 6, distance: 8.5 },
  { x: 5.1, y: 2.0, z: -4.2, color: '#FFB45A', intensity: 6, distance: 8.5 },
  { x: 9.0, y: 2.0, z: 5.0, color: '#FFB45A', intensity: 5, distance: 8 },
  { x: 1.6, y: 2.0, z: 12.0, color: '#FFB45A', intensity: 6, distance: 8.5 },
  { x: -2.2, y: 1.6, z: 2.2, color: '#FFD08A', intensity: 5, distance: 10 },
  { x: 5.6, y: 2.2, z: -6.4, color: '#FFB45A', intensity: 8, distance: 10 },
  { x: -11.8, y: 2.2, z: -2.6, color: '#FFB45A', intensity: 6, distance: 9 },
  { x: -6.4, y: 1.6, z: 3.6, color: '#FFD08A', intensity: 4, distance: 7 },
  // Skill Sanctuary: altar crystal, hut window, spring
  { x: SANCTUARY.x, y: SANCTUARY.y + 2.5, z: SANCTUARY.z, color: '#7FE3E0', intensity: 11, distance: 15 },
  { x: 50.45, y: SANCTUARY.y + 2.2, z: -6.5, color: '#FFC070', intensity: 6, distance: 9 },
  { x: 37.2, y: SANCTUARY.y + 1.0, z: -9.4, color: '#4FB3BF', intensity: 4, distance: 7 },
];

const COLLIDERS: Collider[] = V3_COLLIDERS.map((c) => ({ type: 'circle' as const, x: c.x, z: c.z, r: c.r }));
const SMOKE: THREE.Vector3[] = [new THREE.Vector3(8.6, 9.1, -7.9), new THREE.Vector3(-13.45, 5.9, -3.38), new THREE.Vector3(52.34, SANCTUARY.y + 5.72, -7.67)];
const WARM_FOG = new THREE.Color(V3_FOG_COLOR);
const COOL_FOG = new THREE.Color('#9AA6DC');

const PLAY_PITCH = 0.2;
const MAX_STEP_UP = 0.9;

function clamp(v: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, v));
}

function angleDelta(a: number, b: number): number {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** Swings the camera yaw around a tall volume that would sit between camera and traveler. */
function avoidOccluders(tx: number, tz: number, yaw: number, dist: number): number {
  let y = yaw;
  for (const o of V3_OCCLUDERS) {
    const dx = o.x - tx;
    const dz = o.z - tz;
    const d = Math.hypot(dx, dz);
    if (d < 0.4 || d > dist + o.r + 1.0) continue;
    const ay = Math.atan2(dx, dz);
    const delta = angleDelta(y, ay);
    const along = d * Math.cos(delta);
    if (along < 0.2 || along > dist + o.r) continue;
    const perp = Math.abs(d * Math.sin(delta));
    const clear = o.r + 0.8;
    if (perp < clear) {
      if (d < clear) {
        // the traveler is right beside the volume: stand the camera on the far side of them
        y = ay + Math.PI;
      } else {
        const half = Math.asin(Math.min(1, clear / d));
        const side = delta >= 0 ? 1 : -1;
        y = ay + side * (half + 0.12);
      }
    }
  }
  return y;
}

/** Pulls the play camera in front of any tall volume still between it and the traveler. */
function occludeDistance(tx: number, ty: number, tz: number, ox: number, oy: number, oz: number, dist: number): number {
  let best = dist;
  const len = Math.hypot(ox, oz);
  if (len < 0.001) return dist;
  for (const o of V3_OCCLUDERS) {
    const dx = o.x - tx;
    const dz = o.z - tz;
    let t = (dx * ox + dz * oz) / (len * len);
    t = clamp(t, 0, 1);
    const px = tx + ox * t;
    const pz = tz + oz * t;
    const d = Math.hypot(o.x - px, o.z - pz);
    if (d < o.r + 0.5) {
      const rayY = ty + oy * t;
      if (rayY < o.h + 0.6 && t > 0.08) {
        const pull = Math.max(3.4, dist * t - o.r - 0.9);
        if (pull < best) best = pull;
      }
    }
  }
  return best;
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
  const player = useRef({ x: V3_PLAYER_START.x, y: v3WalkHeight(V3_PLAYER_START.x, V3_PLAYER_START.z), z: V3_PLAYER_START.z, vx: 0, vz: 0, facing: 0, animTime: 0, moving: false });
  const playerRt = useRef<SpriteRuntime>({ x: V3_PLAYER_START.x, y: 0, z: V3_PLAYER_START.z, facing: 0, anim: 'idle_down', animTime: 0, moving: false, interacting: false, visible: true });
  const npcs = useMemo(
    () =>
      V3_NPCS.map((n) => ({
        ...n,
        rt: { x: n.x, y: v3WalkHeight(n.x, n.z), z: n.z, facing: n.facing, anim: 'idle_down', animTime: Math.random() * 3, moving: false, interacting: false, visible: true } as SpriteRuntime,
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
  const pathRef = useRef<{ x: number; z: number }[]>([]);
  const pathIdx = useRef(0);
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
      } else if (it.kind === 'rune') {
        const already = v2Runtime.runesLit.includes(it.id);
        v2LightRune(it.id);
        audio?.playSfx('rune');
        const litCount = v2Runtime.runesLit.length;
        if (litCount >= 6 && !v2Runtime.sanctuaryWoken) {
          v2SetSanctuaryWoken(true);
          v2Toast('The Sanctuary wakes — the constellation is complete.');
        } else if (!already) {
          v2Toast(`${it.title ?? 'The rune'} wakes — look up at the constellation.`);
        }
        v2Dialogue({ title: it.title ?? 'Rune', body: it.body ?? '' });
      } else if (it.kind === 'npc') {
        const npc = npcs.find((n) => n.id === it.npc);
        if (npc) npc.rt.facing = Math.atan2(p.x - npc.x, p.z - npc.z);
        v2Dialogue({ title: it.title ?? 'Villager', body: it.body ?? '' });
        audio?.playSfx('ui-open');
      } else {
        v2Dialogue({ title: it.title ?? 'Signpost', body: it.body ?? '' });
        audio?.playSfx('ui-open');
      }
    };
    (window as unknown as { __v3Teleport?: (x: number, z: number) => void }).__v3Teleport = (x: number, z: number) => {
      player.current.x = x;
      player.current.z = z;
      player.current.y = v3WalkHeight(x, z);
      player.current.vx = 0;
      player.current.vz = 0;
      pathRef.current = [];
      pathIdx.current = 0;
    };
    return () => {
      delete (window as unknown as { __v3Interact?: () => void }).__v3Interact;
      delete (window as unknown as { __v3Teleport?: (x: number, z: number) => void }).__v3Teleport;
    };
  }, [audio, npcs]);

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
      plane.current.constant = -p.y;
      if (raycaster.current.ray.intersectPlane(plane.current, hit.current)) {
        const wx = hit.current.x;
        const wz = hit.current.z;
        let goal: { x: number; z: number } | null = null;
        if (v3Walkable(wx, wz)) goal = { x: wx, z: wz };
        else {
          for (let t = 0.9; t >= 0.2; t -= 0.1) {
            const cx = p.x + (wx - p.x) * t;
            const cz = p.z + (wz - p.z) * t;
            if (v3Walkable(cx, cz)) {
              goal = { x: cx, z: cz };
              break;
            }
          }
        }
        if (goal) {
          const path = v3FindPath({ x: p.x, z: p.z }, goal);
          if (path.length > 0) {
            pathRef.current = path;
            pathIdx.current = 0;
          } else {
            pathRef.current = [goal];
            pathIdx.current = 0;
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
      pathRef.current = [];
    } else if (pathRef.current.length > 0) {
      let wp = pathRef.current[pathIdx.current];
      while (wp && Math.hypot(wp.x - p.x, wp.z - p.z) < 0.4) {
        pathIdx.current++;
        wp = pathRef.current[pathIdx.current];
      }
      if (!wp) {
        pathRef.current = [];
        pathIdx.current = 0;
      } else {
        const dx = wp.x - p.x;
        const dz = wp.z - p.z;
        const d = Math.hypot(dx, dz);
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
    const h0 = v3WalkHeight(p.x, p.z);
    const canStep = (px: number, pz: number) => v3Walkable(px, pz) && Math.abs(v3WalkHeight(px, pz) - h0) <= MAX_STEP_UP;
    const nx = p.x + p.vx * dt;
    const nz = p.z + p.vz * dt;
    if (canStep(nx, nz)) {
      p.x = nx;
      p.z = nz;
    } else if (canStep(nx, p.z)) {
      p.x = nx;
      p.vz = 0;
    } else if (canStep(p.x, nz)) {
      p.z = nz;
      p.vx = 0;
    } else {
      p.vx = 0;
      p.vz = 0;
    }
    p.y = v3WalkHeight(p.x, p.z);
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

    // ── district + music theme ──
    const district = inSanctuary(p.x, p.z) ? 'sanctuary' : 'village';
    if (district !== rt.district) {
      v2SetDistrict(district);
      audio?.playMusic(district === 'sanctuary' ? 'sanctuary' : 'origin-village');
    }

    // ── camera: benchmark / sanctuary framing or constrained cinematic orbit ──
    const shot = rt.heroShot;
    if (shot) {
      const hero = shot === 'sanctuary' ? V3_HERO_SANCTUARY : V3_HERO;
      const portrait = size.width < size.height;
      const k = portrait ? 1.5 : 1;
      cam.position.set(
        hero.target[0] + (hero.position[0] - hero.target[0]) * k,
        hero.target[1] + (hero.position[1] - hero.target[1]) * k,
        hero.target[2] + (hero.position[2] - hero.target[2]) * k,
      );
      camLook.current.set(hero.target[0], hero.target[1], hero.target[2]);
      cam.lookAt(camLook.current);
      const heroFov = portrait ? 44 : hero.fov;
      if (Math.abs(cam.fov - heroFov) > 0.01) {
        cam.fov = heroFov;
        cam.updateProjectionMatrix();
      }
      camPos.current.copy(cam.position);
    } else {
      rt.targetYaw = clamp(rt.targetYaw + v2Input.dragDX * 0.005, Math.PI / 4 - 0.36, Math.PI / 4 + 0.36);
      rt.targetPitch = clamp(rt.targetPitch + v2Input.dragDY * 0.004, 0.16, 0.72);
      rt.targetDist = clamp(rt.targetDist + v2Input.wheel * 2, 13, 24);
      const k = 1 - Math.exp(-dt * 10);
      rt.camYaw += (rt.targetYaw - rt.camYaw) * k;
      rt.camPitch += (rt.targetPitch - rt.camPitch) * k;
      rt.camDist += (rt.targetDist - rt.camDist) * k;
      const portrait = size.width < size.height;
      const sanct = inSanctuary(p.x, p.z);
      let tx = p.x + p.vx * 0.16;
      let tz = p.z + p.vz * 0.16;
      if (portrait && sanct) {
        // portrait sanctuary: bias the frame toward the altar so the arch, altar and hut stay in view
        tx += (SANCTUARY.x - tx) * 0.34;
        tz += (SANCTUARY.z - tz) * 0.34;
      }
      const ty = p.y + 1.25;
      target.current.set(tx, ty, tz);
      const dist = rt.camDist * (portrait ? (sanct ? 1.46 : 1.12) : 1);
      const pitchEff = rt.camPitch;
      // Keep the camera out of the sanctuary plateau and cliff: when the default orbit would put
      // it below the rock surface, swing it round to the outward side of the plateau (stair climb).
      let yawEff = rt.camYaw;
      {
        const [ox0, oy0, oz0] = cameraOffset(rt.camYaw, pitchEff, dist);
        const cx = tx + ox0;
        const cy = ty + oy0;
        const cz = tz + oz0;
        const cr = Math.hypot(cx - SANCTUARY.x, cz - SANCTUARY.z);
        if (cr < 18.4 && cy < terrainHeight(cx, cz) + 0.9) {
          const a = Math.atan2(p.z - SANCTUARY.z, p.x - SANCTUARY.x);
          const outYaw = Math.PI / 2 - a;
          yawEff = rt.camYaw + angleDelta(outYaw, rt.camYaw);
        }
      }
      yawEff = avoidOccluders(tx, tz, yawEff, dist);
      const [ox, oy, oz] = cameraOffset(yawEff, pitchEff, dist);
      const safe = occludeDistance(tx, ty, tz, ox, oy, oz, dist);
      const f = safe / dist;
      desired.current.set(tx + ox * f, ty + oy * f, tz + oz * f);
      camPos.current.lerp(desired.current, 1 - Math.exp(-dt * 7));
      camLook.current.lerp(target.current, 1 - Math.exp(-dt * 9));
      cam.position.copy(camPos.current);
      cam.lookAt(camLook.current);
      const fov = portrait ? (sanct ? 56 : 46) : 40;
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
    const prompt = it ? (it.kind === 'rune' && rt.sanctuaryWoken ? (it.title ?? 'Rune') + ' \u2014 awake' : it.label) : null;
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
  const lightRef = useRef<THREE.DirectionalLight>(null);
  const fillRef = useRef<THREE.DirectionalLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const { scene, camera } = useThree();
  const warmSun = useMemo(() => new THREE.Color('#FFF2E0'), []);
  const coolSun = useMemo(() => new THREE.Color('#D6E0FF'), []);
  const warmFill = useMemo(() => new THREE.Color('#9A88E0'), []);
  const coolFill = useMemo(() => new THREE.Color('#7E8EE6'), []);
  const warmHemiSky = useMemo(() => new THREE.Color('#FFF2E4'), []);
  const coolHemiSky = useMemo(() => new THREE.Color('#C8D4FF'), []);
  const warmHemiGround = useMemo(() => new THREE.Color('#8474C0'), []);
  const coolHemiGround = useMemo(() => new THREE.Color('#5A62A8'), []);
  const shadowSize = quality === 'high' ? 2048 : 1024;
  const lights = quality === 'low' ? LIGHTS.slice(0, 5) : LIGHTS;
  useEffect(() => {
    const l = lightRef.current;
    if (!l) return;
    scene.add(l.target);
    return () => {
      scene.remove(l.target);
    };
  }, [scene]);
  useFrame((_, delta) => {
    const l = lightRef.current;
    if (!l) return;
    const inSanctuaryView = camera.position.x > 22;
    const tx = inSanctuaryView ? SANCTUARY.x : 0;
    const ty = inSanctuaryView ? SANCTUARY.y : 0;
    const tz = inSanctuaryView ? SANCTUARY.z : 0;
    l.target.position.set(tx, ty, tz);
    l.position.set(tx + sun.x, ty + sun.y, tz + sun.z);
    l.target.updateMatrixWorld();
    // blue-hour mood: cool the sun, fill, hemisphere and fog in the sanctuary
    const rt = v2Runtime;
    const mood = rt.heroShot === 'sanctuary' || (rt.heroShot === null && rt.district === 'sanctuary');
    const k = 1 - Math.exp(-Math.min(delta, 0.1) * 2.2);
    l.color.lerp(mood ? coolSun : warmSun, k);
    l.intensity += ((mood ? 1.85 : 2.15) - l.intensity) * k;
    if (fillRef.current) fillRef.current.color.lerp(mood ? coolFill : warmFill, k);
    if (hemiRef.current) {
      hemiRef.current.color.lerp(mood ? coolHemiSky : warmHemiSky, k);
      hemiRef.current.groundColor.lerp(mood ? coolHemiGround : warmHemiGround, k);
    }
    V3_FOG.color.lerp(mood ? COOL_FOG : WARM_FOG, k);
    const fog = scene.fog as THREE.FogExp2 | null;
    if (fog) fog.color.copy(V3_FOG.color);
  });
  return (
    <>
      <directionalLight
        ref={lightRef}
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
      <directionalLight ref={fillRef} color="#9A88E0" intensity={0.5} position={[26, 14, -18]} />
      <hemisphereLight ref={hemiRef} args={['#FFF2E4', '#8474C0', 0.82]} />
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

function heroHorizon(hero: { position: [number, number, number]; target: [number, number, number]; fov: number }): { pitch: number; horizon: number } {
  const pitch = Math.atan2(hero.position[1] - hero.target[1], Math.hypot(hero.position[0] - hero.target[0], hero.position[2] - hero.target[2]));
  const horizon = 0.5 - 0.5 * Math.tan(pitch) / Math.tan((hero.fov * Math.PI) / 360);
  return { pitch, horizon };
}

const HERO_VILLAGE = heroHorizon(V3_HERO);
const HERO_SANCTUARY = heroHorizon(V3_HERO_SANCTUARY);

function PlateDriver({ plateRefs, stageRef }: { plateRefs: SceneV3Props['plateRefs']; stageRef: React.RefObject<HTMLDivElement | null> }) {
  const { camera, size } = useThree();
  useFrame(() => {
    const rt = v2Runtime;
    const cam = camera as THREE.PerspectiveCamera;
    const yawN = (rt.camYaw - Math.PI / 4) / 0.36;
    const hero = rt.heroShot === 'sanctuary' ? HERO_SANCTUARY : rt.heroShot === 'green' ? HERO_VILLAGE : null;
    const pitch = hero ? hero.pitch : rt.camPitch;
    const horizon = 0.5 - 0.5 * Math.tan(pitch) / Math.tan((cam.fov * Math.PI) / 360);
    const baseHorizon = hero ? hero.horizon : HERO_VILLAGE.horizon;
    const shift = Math.max(-0.04, Math.min(0.12, horizon - baseHorizon)) * size.height;
    const pitchN = hero ? 0 : (rt.camPitch - PLAY_PITCH) / 0.25;
    const sanctuaryMood = rt.heroShot === 'sanctuary' || (rt.heroShot === null && rt.district === 'sanctuary');
    if (stageRef.current) {
      stageRef.current.classList.toggle('v3-play', rt.heroShot === null);
      stageRef.current.classList.toggle('v3-sanctuary', sanctuaryMood);
    }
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
        <img src="/v3/sky.png?v=33" alt="" draggable={false} />
      </div>
      <div ref={plateRefs.clouds} className="v3-plate v3-plate-clouds" aria-hidden="true">
        <img src="/v3/clouds.png?v=33" alt="" draggable={false} />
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
        <V3Sanctuary quality={quality} />
        <V3Rig sprites={sprites} audio={audio} frozenTime={frozenTime} bellRef={bellRef} onReady={onReady} onStats={onStats} />
        <PlateDriver plateRefs={plateRefs} stageRef={stageRef} />
        <V3PostFX quality={quality} />
      </Canvas>
      <div ref={plateRefs.fore} className="v3-plate v3-plate-fore" aria-hidden="true">
        <img src="/v3/fore.png?v=33" alt="" draggable={false} />
      </div>
      <div className="v3-grade" aria-hidden="true" />
    </div>
  );
}
