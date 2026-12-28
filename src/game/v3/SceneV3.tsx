'use client';

import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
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
import { districtNear, districtNearInitial } from './districtNear';
import { countVisibleMeshes } from './visibility';
import { KINGDOM, KINGDOM_GATE, KINGDOM_LOOKOUT, KINGDOM_PAVILIONS } from '@/game/world/kingdom/layout';
import { terrainHeight } from '@/game/world/terrain';
import { V3Set } from './V3Set';

/** District gameplay modules load when the traveler gets close (or a hero shot asks for them). */
const V3Kingdom = lazy(() => import('./V3Kingdom').then((m) => ({ default: m.V3Kingdom })));
const V3Sanctuary = lazy(() => import('./V3Sanctuary').then((m) => ({ default: m.V3Sanctuary })));
import { V3Terrain, V3_FOG, V3_FOG_COLOR, V3_FOG_DENSITY } from './V3Terrain';
import { V3Trees } from './V3Trees';
import { V3Foliage } from './V3Foliage';
import { V3Sprite } from './V3Sprite';
import { V3PostFX } from './V3PostFX';
import {
  V3_COLLIDERS,
  V3_HERO,
  V3_HERO_KINGDOM,
  V3_HERO_SANCTUARY,
  V3_NPCS,
  V3_OCCLUDERS,
  V3_PLAYER_START,
  inSanctuary,
  v3District,
  v3FindPath,
  v3NearestInteractable,
  v3NpcPos,
  v3WalkHeight,
  v3Walkable,
} from './layout';
import { v2Input, readMoveVector } from '@/game/v2/input';
import {
  v2CloseDialogue,
  v2Dialogue,
  v2Emit,
  v2LightRune,
  v2OpenProject,
  v2PulseProject,
  v2Runtime,
  v2SetDistrict,
  v2SetFocus,
  v2SetPrompt,
  v2SetSanctuaryWoken,
  v2Toast,
  v2TriggerBannerGust,
  v2VisitDistrict,
} from '@/game/v2/state';
import { inspectOccluders, inspectView, kingdomOccluders, resolveOrbit } from './cameraSolver';
import { v3AssetState, v3GlowState } from './V3Set';
import { DAY_SECONDS, dayState, lanternLevel, windowGlow, tideComplete, phaseOf } from './dayNight';
import { SKY_GARDEN, WAYSTONES, discover, grantKeepsake, nightNow, openChest, touchCrystal, waystoneForDistrict } from './journal';
import { V3Living } from './V3Living';
import { asset } from '@/content/paths';

/** The Journey Tower beacon sweeps every 12 s; the beam crosses the lookout in the first 4 s. */
function beaconPassing(): boolean {
  return (performance.now() / 1000) % 12 < 4;
}

const VILLAGE_LIGHTS: PointLightDef[] = [
  { x: -0.2, y: 2.0, z: -1.6, color: '#FFB45A', intensity: 6, distance: 8.5 },
  { x: 5.1, y: 2.0, z: -4.2, color: '#FFB45A', intensity: 6, distance: 8.5 },
  { x: 11.6, y: 2.0, z: 5.6, color: '#FFB45A', intensity: 5, distance: 8 },
  { x: 1.6, y: 2.0, z: 12.0, color: '#FFB45A', intensity: 6, distance: 8.5 },
  { x: -2.2, y: 1.6, z: 2.2, color: '#FFD08A', intensity: 5, distance: 10 },
  { x: 5.6, y: 2.2, z: -6.4, color: '#FFB45A', intensity: 8, distance: 10 },
  { x: -11.8, y: 2.2, z: -2.6, color: '#FFB45A', intensity: 6, distance: 9 },
  { x: -6.4, y: 1.6, z: 3.6, color: '#FFD08A', intensity: 4, distance: 7 },
];
const SANCTUARY_LIGHTS: PointLightDef[] = [
  // altar crystal, hut window, spring
  { x: SANCTUARY.x, y: SANCTUARY.y + 2.5, z: SANCTUARY.z, color: '#7FE3E0', intensity: 11, distance: 15 },
  { x: 50.45, y: SANCTUARY.y + 2.2, z: -6.5, color: '#FFC070', intensity: 6, distance: 9 },
  { x: 37.4, y: SANCTUARY.y + 1.0, z: -9.6, color: '#4FB3BF', intensity: 4, distance: 7 },
];
const KINGDOM_LIGHTS: PointLightDef[] = [
  // gate torches, courtyard standard, great hall doors, lookout brazier, atlas pavilion
  { x: KINGDOM_GATE.x, y: KINGDOM.y + 2.6, z: KINGDOM_GATE.z + 1.6, color: '#FFB45A', intensity: 8, distance: 11 },
  { x: KINGDOM.x, y: KINGDOM.y + 3.0, z: -38.0, color: '#FFC070', intensity: 8, distance: 12 },
  { x: KINGDOM.x, y: KINGDOM.y + 2.6, z: -42.6, color: '#FFB45A', intensity: 7, distance: 10 },
  { x: 28.6, y: KINGDOM.y + 2.2, z: -51.1, color: '#FFB45A', intensity: 7, distance: 10 },
  { x: 28.6, y: KINGDOM.y + 2.0, z: -31.0, color: '#FFD08A', intensity: 3.5, distance: 7 },
];
const LIGHTS: PointLightDef[] = [...VILLAGE_LIGHTS, ...SANCTUARY_LIGHTS, ...KINGDOM_LIGHTS];
type Mood = 'village' | 'sanctuary' | 'kingdom';

function currentMood(rt: typeof v2Runtime): Mood {
  if (rt.heroShot === 'sanctuary') return 'sanctuary';
  if (rt.heroShot === 'kingdom') return 'kingdom';
  if (rt.heroShot === 'green') return 'village';
  if (rt.district === 'sanctuary' || rt.district === 'stair') return 'sanctuary';
  if (rt.district === 'kingdom' || rt.district === 'bridge') return 'kingdom';
  return 'village';
}

const COLLIDERS: Collider[] = V3_COLLIDERS.map((c) => ({ type: 'circle' as const, x: c.x, z: c.z, r: c.r }));
const KINGDOM_OCCLUDERS = kingdomOccluders();
const INSPECT_OCCLUDERS = inspectOccluders();
const KINGDOM_ORBIT = { yawMin: -0.42, yawMax: 0.18, pitchMin: 0.5, pitchMax: 1.08, distMin: 12, distMax: 23 };
const SMOKE: THREE.Vector3[] = [
  new THREE.Vector3(8.6, 9.1, -7.9),
  new THREE.Vector3(-13.45, 5.9, -3.38),
  new THREE.Vector3(52.34, SANCTUARY.y + 5.72, -7.67),
  new THREE.Vector3(33.8, 33.3, -57.8),
];
const WARM_FOG = new THREE.Color(V3_FOG_COLOR);
const COOL_FOG = new THREE.Color('#9AA6DC');
const ROSE_FOG = new THREE.Color('#E9A98E');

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
  const prevDistrict = useRef<string>(v2Runtime.district);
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
    const pulseProject = () => {
      if (!v2Runtime.project) return;
      v2PulseProject(sharedUniforms.uTime.value);
      const kind = v2Runtime.project === 'pavilion-forge' ? 'bell' : v2Runtime.project === 'pavilion-orrery' ? 'rune' : 'ui-click';
      audio?.playSfx(kind);
    };
    (window as unknown as { __v3ProjectAction?: () => void }).__v3ProjectAction = pulseProject;
    (window as unknown as { __v3BeaconSweep?: () => boolean }).__v3BeaconSweep = beaconPassing;
    (window as unknown as { __v3CloseProject?: () => void }).__v3CloseProject = () => v2CloseDialogue();
    (window as unknown as { __v3Interact?: () => void }).__v3Interact = () => {
      if (v2Runtime.dialogue) {
        v2CloseDialogue();
        return;
      }
      if (v2Runtime.project) {
        pulseProject();
        return;
      }
      const p = player.current;
      const it = v3NearestInteractable(p.x, p.z, nightNow() > 0.45);
      if (!it) return;
      const sfx = (n: Parameters<NonNullable<typeof audio>['playSfx']>[0]) => audio?.playSfx(n);
      if (it.kind === 'pavilion') {
        const pav = KINGDOM_PAVILIONS.find((q) => q.id === it.id);
        if (pav) {
          const dx = pav.x - 0.75 * Math.sin(pav.rotY);
          const dz = pav.z - 0.75 * Math.cos(pav.rotY);
          // inspection framing: three-quarter front view of the miniature, solved clear of torches and banner poles
          const aim = { x: dx, y: KINGDOM.y + 1.42, z: dz };
          const view = inspectView(pav.focusYaw, aim, { x: dx, y: KINGDOM.y + 1.0, z: dz }, INSPECT_OCCLUDERS);
          v2SetFocus({ ...aim, yaw: view.yaw, pitch: view.pitch, dist: view.dist });
          v2OpenProject(pav.id);
          audio?.playSfx('ui-open');
          if (!v2Runtime.pavilionsInspected.includes(pav.id)) {
            v2Runtime.pavilionsInspected = [...v2Runtime.pavilionsInspected, pav.id];
            v2Emit();
            if (v2Runtime.pavilionsInspected.length >= KINGDOM_PAVILIONS.length) discover('pavilion-trio', sfx);
          }
        }
      } else if (it.id === 'kingdom-lookout') {
        // lookout panorama: the dais (telescope + brazier) in the foreground, Journey Tower beyond
        v2SetFocus({ x: 42, y: 40, z: -74, yaw: -0.635, pitch: 0.169, dist: 47.7, fov: 58 });
        discover('lookout', sfx);
        v2Toast(it.body ? it.body.split('. ')[0] + '.' : 'The Lookout');
        audio?.playSfx('ui-open');
      } else if (it.kind === 'bell') {
        v2Runtime.bellRung = true;
        v2Runtime.bellAt = performance.now() / 1000;
        audio?.playSfx('bell');
        if (phaseOf(v2Runtime.clock / DAY_SECONDS) === 'dusk') {
          v2Runtime.bellAtDusk = true;
          discover('bell-at-dusk', sfx);
        }
        v2Toast('The bell rings out across the valley.');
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
          discover('constellation', sfx);
          v2Toast('The Sanctuary wakes — the constellation is complete.');
        } else if (!already) {
          v2Toast(`${it.title ?? 'The rune'} wakes — look up at the constellation.`);
        }
        v2Dialogue({ title: it.title ?? 'Rune', body: it.body ?? '' });
      } else if (it.kind === 'chest') {
        openChest(it.id, sfx);
      } else if (it.kind === 'waystone') {
        const w = WAYSTONES.find((q) => q.id === it.id);
        if (w) {
          audio?.playSfx('waystone');
          v2Toast(`${w.name} waystone — open the Journal to travel.`);
          (window as unknown as { __v3OpenJournal?: (tab?: string) => void }).__v3OpenJournal?.('travel');
        }
      } else if (it.kind === 'crystal') {
        touchCrystal(it.id, sfx);
      } else if (it.kind === 'stranger') {
        v2Runtime.metStranger = true;
        discover('night-stranger', sfx);
        grantKeepsake('travelers-journal', sfx);
        v2Dialogue({ title: it.title ?? 'The Night Stranger', body: it.body ?? '' });
        audio?.playSfx('ui-open');
      } else if (it.kind === 'npc') {
        const npc = npcs.find((n) => n.id === it.npc);
        if (npc) npc.rt.facing = Math.atan2(p.x - npc.rt.x, p.z - npc.rt.z);
        if (it.npc === 'elder' && !v2Runtime.metElder) {
          v2Runtime.metElder = true;
          v2Emit();
        } else if (it.npc === 'keeper-sanctuary' && !v2Runtime.metKeeper) {
          v2Runtime.metKeeper = true;
          v2Emit();
          discover('keeper-met', sfx);
        } else if (it.npc === 'kingdom-herald' && !v2Runtime.metHerald) {
          v2Runtime.metHerald = true;
          v2Emit();
        }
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
      if (v2Runtime.project || v2Runtime.dialogue || v2Runtime.focus) {
        v2SetFocus(null);
        v2CloseDialogue();
      }
    };
    return () => {
      delete (window as unknown as { __v3Interact?: () => void }).__v3Interact;
      delete (window as unknown as { __v3Teleport?: (x: number, z: number) => void }).__v3Teleport;
      delete (window as unknown as { __v3ProjectAction?: () => void }).__v3ProjectAction;
      delete (window as unknown as { __v3BeaconSweep?: () => boolean }).__v3BeaconSweep;
      delete (window as unknown as { __v3CloseProject?: () => void }).__v3CloseProject;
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
    (window as unknown as { __v3scene?: THREE.Scene }).__v3scene = scene;
    const now = performance.now();
    const rawFrame = now - lastAt.current;
    lastAt.current = now;
    frameTimes.current.push(rawFrame);
    if (frameTimes.current.length > 240) frameTimes.current.shift();
    rt.frameTimes = frameTimes.current;

    if (frozenTime === null) {
      sharedUniforms.uTime.value += dt;
      rt.clock = (rt.clock + dt * rt.clockRate) % DAY_SECONDS;
    } else sharedUniforms.uTime.value = frozenTime;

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

    playerRt.current.visible = rt.project === null;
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
    const district = v3District(p.x, p.z);
    if (district !== rt.district) {
      const prev = rt.district;
      v2SetDistrict(district);
      const ws = waystoneForDistrict(district);
      if (ws) v2VisitDistrict(district, ws.id);
      const theme = district === 'sanctuary' || district === 'stair' ? 'sanctuary' : district === 'kingdom' || district === 'bridge' ? 'kingdom' : 'origin-village';
      audio?.playMusic(theme);
      if (district === 'kingdom' && prev !== 'kingdom') {
        v2TriggerBannerGust(sharedUniforms.uTime.value);
        audio?.playSfx('gust');
        if (!rt.kingdomEntered) {
          rt.kingdomEntered = true;
          discover('kingdom-entered', (n) => audio?.playSfx(n));
          v2Toast('The Banner Wind sweeps the courtyard — every banner answers.');
        }
      }
    }

    // ── living world: lantern tide, sky-garden, beacon path, night stranger, NPC night schedule ──
    const night = dayState(rt.clock).night;
    if (district === 'village' && tideComplete(rt.clock) && !rt.lanternTideSeen) {
      rt.lanternTideSeen = true;
      discover('lantern-tide', (n) => audio?.playSfx(n));
      audio?.playSfx('lantern-tide');
    }
    if (!rt.skyGardenFound && Math.hypot(p.x - SKY_GARDEN.x, p.z - SKY_GARDEN.z) < SKY_GARDEN.r) {
      rt.skyGardenFound = true;
      discover('sky-garden', (n) => audio?.playSfx(n));
    }
    if (!rt.beaconPathFound && night > 0.55 && Math.hypot(p.x - KINGDOM_LOOKOUT.x, p.z - KINGDOM_LOOKOUT.z) < 6.5 && beaconPassing()) {
      rt.beaconPathFound = true;
      discover('beacon-path', (n) => audio?.playSfx(n));
      v2Toast('The beacon sweeps past — a path of glowing stones appears below the lookout.');
    }
    for (const n of npcs) {
      if (n.nightOnly) {
        n.rt.visible = night > 0.45;
      } else if (n.night) {
        const tx2 = night > 0.5 ? n.night.x : n.x;
        const tz2 = night > 0.5 ? n.night.z : n.z;
        const dx2 = tx2 - n.rt.x;
        const dz2 = tz2 - n.rt.z;
        if (Math.hypot(dx2, dz2) > 0.05) {
          const kk = Math.min(1, dt * 1.6);
          n.rt.x += dx2 * kk;
          n.rt.z += dz2 * kk;
          n.rt.y = v3WalkHeight(n.rt.x, n.rt.z);
          n.rt.moving = true;
          n.rt.animTime += dt;
          n.rt.facing = Math.atan2(dx2, dz2);
        } else {
          n.rt.moving = false;
        }
      }
      v3NpcPos[n.id] = { x: n.rt.x, z: n.rt.z };
    }

    // ── camera: benchmark / sanctuary framing or constrained cinematic orbit ──
    const shot = rt.heroShot;
    if (shot) {
      const hero = shot === 'sanctuary' ? V3_HERO_SANCTUARY : shot === 'kingdom' ? V3_HERO_KINGDOM : V3_HERO;
      const portrait = size.width < size.height;
      const k = portrait ? (shot === 'sanctuary' ? 1.62 : shot === 'kingdom' ? 1.72 : 1.5) : 1;
      let tx = hero.target[0];
      let ty = hero.target[1];
      let tz = hero.target[2];
      let heroFov = portrait ? 44 : hero.fov;
      if (portrait && shot === 'sanctuary') {
        // portrait sanctuary: lean the framing toward the arch so it stays whole in the narrow frame
        tx += (35.4 - tx) * 0.22;
        ty += (SANCTUARY.y + 3.6 - ty) * 0.2;
        tz += (0.2 - tz) * 0.22;
      }
      if (portrait && shot === 'kingdom') {
        // portrait kingdom: back off and lift the camera so gate, courtyard, hall and beacon all fit the narrow frame
        tx = KINGDOM.x + 1.8;
        ty = KINGDOM.y + 4.0;
        tz = KINGDOM.z - 3.2;
        heroFov = 50;
      }
      cam.position.set(
        tx + (hero.position[0] - tx) * k,
        ty + (hero.position[1] - ty) * k,
        tz + (hero.position[2] - tz) * k,
      );
      camLook.current.set(tx, ty, tz);
      cam.lookAt(camLook.current);
      if (Math.abs(cam.fov - heroFov) > 0.01) {
        cam.fov = heroFov;
        cam.updateProjectionMatrix();
      }
      camPos.current.copy(cam.position);
    } else if (rt.focus) {
      const f = rt.focus;
      const [ox, oy, oz] = cameraOffset(f.yaw, f.pitch, f.dist);
      desired.current.set(f.x + ox, f.y + oy, f.z + oz);
      target.current.set(f.x, f.y, f.z);
      camPos.current.lerp(desired.current, 1 - Math.exp(-dt * 12));
      camLook.current.lerp(target.current, 1 - Math.exp(-dt * 14));
      cam.position.copy(camPos.current);
      cam.lookAt(camLook.current);
      const focusFov = f.fov ?? 38;
      if (Math.abs(cam.fov - focusFov) > 0.01) {
        cam.fov = focusFov;
        cam.updateProjectionMatrix();
      }
      if (Math.hypot(mv.x, mv.y) > 0.05) v2CloseDialogue();
    } else {
      // The walled Project Kingdom uses a high three-quarter diorama camera that frames the whole
      // courtyard and follows the traveler loosely; everywhere else keeps the constrained orbit.
      const kingdomView = district === 'kingdom';
      if (district !== prevDistrict.current) {
        if (kingdomView) {
          rt.targetYaw = -0.12;
          rt.targetPitch = 0.62;
          rt.targetDist = 19;
        } else if (prevDistrict.current === 'kingdom') {
          rt.targetYaw = Math.PI / 4;
          rt.targetPitch = 0.2;
          rt.targetDist = 17;
        }
        prevDistrict.current = district;
      }
      if (kingdomView) {
        rt.targetYaw = clamp(rt.targetYaw + v2Input.dragDX * 0.005, -0.42, 0.18);
        rt.targetPitch = clamp(rt.targetPitch + v2Input.dragDY * 0.004, 0.5, 0.74);
        rt.targetDist = clamp(rt.targetDist + v2Input.wheel * 2, 16, 23);
      } else {
        rt.targetYaw = clamp(rt.targetYaw + v2Input.dragDX * 0.005, Math.PI / 4 - 0.36, Math.PI / 4 + 0.36);
        rt.targetPitch = clamp(rt.targetPitch + v2Input.dragDY * 0.004, 0.16, 0.72);
        rt.targetDist = clamp(rt.targetDist + v2Input.wheel * 2, 13, 24);
      }
      const k = 1 - Math.exp(-dt * 10);
      rt.camYaw += (rt.targetYaw - rt.camYaw) * k;
      rt.camPitch += (rt.targetPitch - rt.camPitch) * k;
      rt.camDist += (rt.targetDist - rt.camDist) * k;
      const portrait = size.width < size.height;
      const sanct = inSanctuary(p.x, p.z);
      let tx = p.x + p.vx * 0.16;
      let tz = p.z + p.vz * 0.16;
      let ty = p.y + 1.25;
      if (kingdomView) {
        const kk = 0.55;
        tx = 38 + (tx - 38) * kk;
        tz = -34.5 + (tz + 34.5) * kk;
        ty = 23.4 + (ty - 23.4) * kk;
      } else if (portrait && sanct) {
        // portrait sanctuary: bias the frame toward the altar so the arch, altar and hut stay in view
        tx += (SANCTUARY.x - tx) * 0.34;
        tz += (SANCTUARY.z - tz) * 0.34;
      }
      target.current.set(tx, ty, tz);
      const dist = rt.camDist * (portrait ? (sanct ? 1.46 : kingdomView ? 1.22 : 1.12) : 1);
      // Keep the camera out of the sanctuary plateau and cliff: when the default orbit would put
      // it below the rock surface, swing it round to the outward side of the plateau (stair climb).
      let yawEff = rt.camYaw;
      let pitchEff = rt.camPitch;
      let distEff = dist;
      if (!kingdomView) {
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
      if (kingdomView) {
        // the walled kingdom: the diorama camera steps over the gatehouse / pavilion roofs whenever
        // the traveler would otherwise be hidden behind them
        const solved = resolveOrbit(target.current, { x: p.x, y: p.y + 0.7, z: p.z }, yawEff, pitchEff, dist, KINGDOM_OCCLUDERS, KINGDOM_ORBIT);
        yawEff = solved.yaw;
        pitchEff = solved.pitch;
        distEff = solved.dist;
      }
      const [ox, oy, oz] = cameraOffset(yawEff, pitchEff, distEff);
      const safe = kingdomView ? distEff : occludeDistance(tx, ty, tz, ox, oy, oz, distEff);
      const f = safe / distEff;
      desired.current.set(tx + ox * f, ty + oy * f, tz + oz * f);
      if (kingdomView) {
        // keep the diorama camera near the courtyard axis so the side walls never cut across the view
        desired.current.x = clamp(desired.current.x, 33.5, 42.5);
      }
      camPos.current.lerp(desired.current, 1 - Math.exp(-dt * 7));
      camLook.current.lerp(target.current, 1 - Math.exp(-dt * 9));
      cam.position.copy(camPos.current);
      cam.lookAt(camLook.current);
      const fov = portrait ? (sanct ? 56 : kingdomView ? 50 : 46) : 40;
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

    const it = v3NearestInteractable(p.x, p.z, night > 0.45);
    const prompt = it
      ? it.kind === 'rune' && rt.sanctuaryWoken
        ? (it.title ?? 'Rune') + ' \u2014 awake'
        : it.kind === 'chest' && rt.chestsOpened.includes(it.id)
          ? 'The chest is empty'
          : it.label
      : null;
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
      rt.mainCalls = countVisibleMeshes(scene);
    }
    onStats?.({ calls: rt.calls, mainCalls: rt.mainCalls, triangles: rt.triangles, textures: rt.textures, geometries: rt.geometries });

    frames.current++;
    const needKingdom = rt.heroShot === 'kingdom';
    if (!readyFired.current && frames.current >= 3 && v3AssetState.core && (!needKingdom || v3AssetState.kingdom)) {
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
  const lightRef = useRef<THREE.DirectionalLight>(null);
  const fillRef = useRef<THREE.DirectionalLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const ambRef = useRef<THREE.AmbientLight>(null);
  const pointRefs = useRef<(THREE.PointLight | null)[]>([]);
  const { scene } = useThree();
  const [mood, setMood] = useState<Mood>(() => currentMood(v2Runtime));
  const warmSun = useMemo(() => new THREE.Color('#FFF2E0'), []);
  const coolSun = useMemo(() => new THREE.Color('#D6E0FF'), []);
  const roseSun = useMemo(() => new THREE.Color('#FFD6B0'), []);
  const warmFill = useMemo(() => new THREE.Color('#9A88E0'), []);
  const coolFill = useMemo(() => new THREE.Color('#7E8EE6'), []);
  const roseFill = useMemo(() => new THREE.Color('#E08AA8'), []);
  const warmHemiSky = useMemo(() => new THREE.Color('#FFF2E4'), []);
  const coolHemiSky = useMemo(() => new THREE.Color('#C8D4FF'), []);
  const roseHemiSky = useMemo(() => new THREE.Color('#FFE0C8'), []);
  const warmHemiGround = useMemo(() => new THREE.Color('#8474C0'), []);
  const coolHemiGround = useMemo(() => new THREE.Color('#5A62A8'), []);
  const roseHemiGround = useMemo(() => new THREE.Color('#9A6A8E'), []);
  const daySun = useMemo(() => new THREE.Color('#FFFDF6'), []);
  const dawnSun = useMemo(() => new THREE.Color('#FFD2C4'), []);
  const dayFog = useMemo(() => new THREE.Color('#BFD8F2'), []);
  const dawnFog = useMemo(() => new THREE.Color('#E8B4C8'), []);
  const nightSun = useMemo(() => new THREE.Color('#8FA6E8'), []);
  const nightFill = useMemo(() => new THREE.Color('#5A6AB0'), []);
  const nightHemiSky = useMemo(() => new THREE.Color('#3E4E92'), []);
  const nightHemiGround = useMemo(() => new THREE.Color('#262C5C'), []);
  const nightAmb = useMemo(() => new THREE.Color('#3A4A8A'), []);
  const nightFog = useMemo(() => new THREE.Color('#1E2450'), []);
  const tmp = useMemo(() => new THREE.Color(), []);
  const shadowSize = quality === 'high' ? 2048 : 1024;
  const lights =
    quality === 'low'
      ? mood === 'sanctuary'
        ? SANCTUARY_LIGHTS.slice(0, 2)
        : mood === 'kingdom'
          ? KINGDOM_LIGHTS.slice(0, 2)
          : VILLAGE_LIGHTS.slice(0, 5)
      : mood === 'sanctuary'
        ? SANCTUARY_LIGHTS
        : mood === 'kingdom'
          ? KINGDOM_LIGHTS
          : VILLAGE_LIGHTS;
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
    const rt = v2Runtime;
    const m = currentMood(rt);
    if (m !== mood) setMood(m);
    const dn = dayState(rt.clock);
    const tx = m === 'sanctuary' ? SANCTUARY.x : m === 'kingdom' ? KINGDOM.x : 0;
    const ty = m === 'sanctuary' ? SANCTUARY.y : m === 'kingdom' ? KINGDOM.y : 0;
    const tz = m === 'sanctuary' ? SANCTUARY.z : m === 'kingdom' ? KINGDOM.z : 0;
    l.target.position.set(tx, ty, tz);
    l.position.set(tx + dn.sunDir[0] * 40, ty + dn.sunDir[1] * 40, tz + dn.sunDir[2] * 40);
    l.target.updateMatrixWorld();
    // moods: golden hour in the village, blue hour in the sanctuary, rose-gold sunset in the kingdom;
    // the clock then pulls every mood toward night or bright day.
    const k = 1 - Math.exp(-Math.min(delta, 0.1) * 2.2);
    const moodSun = m === 'sanctuary' ? coolSun : m === 'kingdom' ? roseSun : warmSun;
    tmp.copy(moodSun).lerp(nightSun, dn.night * 0.85);
    tmp.lerp(daySun, dn.daylight * 0.85);
    tmp.lerp(dawnSun, dn.dawn * 0.7);
    l.color.lerp(tmp, k);
    const baseIntensity = m === 'sanctuary' ? 1.85 : m === 'kingdom' ? 2.05 : 2.15;
    l.intensity += (baseIntensity * dn.sunScale - l.intensity) * k;
    if (fillRef.current) {
      tmp.copy(m === 'sanctuary' ? coolFill : m === 'kingdom' ? roseFill : warmFill).lerp(nightFill, dn.night * 0.8);
      fillRef.current.color.lerp(tmp, k);
      fillRef.current.intensity += (0.5 * (1 - dn.night * 0.45) - fillRef.current.intensity) * k;
    }
    if (hemiRef.current) {
      tmp.copy(m === 'sanctuary' ? coolHemiSky : m === 'kingdom' ? roseHemiSky : warmHemiSky).lerp(nightHemiSky, dn.night * 0.85);
      hemiRef.current.color.lerp(tmp, k);
      tmp.copy(m === 'sanctuary' ? coolHemiGround : m === 'kingdom' ? roseHemiGround : warmHemiGround).lerp(nightHemiGround, dn.night * 0.85);
      hemiRef.current.groundColor.lerp(tmp, k);
      hemiRef.current.intensity += (0.82 * dn.ambientScale - hemiRef.current.intensity) * k;
    }
    if (ambRef.current) {
      ambRef.current.color.lerp(tmp.copy(nightAmb), dn.night * 0.8);
      ambRef.current.intensity += (0.26 * dn.ambientScale - ambRef.current.intensity) * k;
    }
    tmp.copy(m === 'sanctuary' ? COOL_FOG : m === 'kingdom' ? ROSE_FOG : WARM_FOG).lerp(nightFog, dn.night * 0.82);
    tmp.lerp(dayFog, dn.daylight * 0.6);
    tmp.lerp(dawnFog, dn.dawn * 0.5);
    V3_FOG.color.lerp(tmp, k);
    const fog = scene.fog as THREE.FogExp2 | null;
    if (fog) fog.color.copy(V3_FOG.color);
    // lanterns: the Lantern Tide sweeps from the windmill to the shore at dusk
    for (let i = 0; i < lights.length; i += 1) {
      const def = lights[i];
      const pl = pointRefs.current[i];
      if (def && pl) pl.intensity = (def.intensity ?? 6) * lanternLevel(rt.clock, def.x, def.z);
    }
    if (v3GlowState.window) v3GlowState.window.emissiveIntensity = windowGlow(rt.clock);
    sharedUniforms.uNight.value = dn.night;
  });
  return (
    <>
      <directionalLight
        ref={lightRef}
        color="#FFF2E0"
        intensity={2.15}
        position={[SUN_DIRECTION.x * 40, SUN_DIRECTION.y * 40, SUN_DIRECTION.z * 40]}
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
      <ambientLight ref={ambRef} color="#7A6AB8" intensity={0.26} />
      {lights.map((l, i) => (
        <pointLight
          key={i}
          ref={(el) => {
            pointRefs.current[i] = el;
          }}
          position={[l.x, l.y, l.z]}
          color={l.color}
          intensity={l.intensity}
          distance={l.distance}
          decay={2}
        />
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
  reduced: boolean;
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
const HERO_KINGDOM = heroHorizon(V3_HERO_KINGDOM);

function PlateDriver({
  plateRefs,
  stageRef,
  veilRef,
  reduced,
}: {
  plateRefs: SceneV3Props['plateRefs'];
  stageRef: React.RefObject<HTMLDivElement | null>;
  veilRef: React.RefObject<HTMLDivElement | null>;
  reduced: boolean;
}) {
  const { camera, size } = useThree();
  useFrame(() => {
    const rt = v2Runtime;
    const cam = camera as THREE.PerspectiveCamera;
    const dn = dayState(rt.clock);
    if (veilRef.current) {
      veilRef.current.style.opacity = dn.veilOpacity.toFixed(3);
      veilRef.current.style.backgroundColor = dn.veil;
    }
    if (stageRef.current) {
      stageRef.current.style.setProperty('--dn-night', dn.night.toFixed(3));
      stageRef.current.style.setProperty('--dn-day', dn.daylight.toFixed(3));
      stageRef.current.style.setProperty('--dn-dawn', dn.dawn.toFixed(3));
    }
    if (reduced) {
      // static sky: no parallax drift, the plates stay where they are
      for (const el of [plateRefs.sky.current, plateRefs.clouds.current, plateRefs.haze.current, plateRefs.fore.current]) {
        if (el) el.style.transform = 'none';
      }
      return;
    }
    const yawN = (rt.camYaw - Math.PI / 4) / 0.36;
    const hero = rt.heroShot === 'sanctuary' ? HERO_SANCTUARY : rt.heroShot === 'kingdom' ? HERO_KINGDOM : rt.heroShot === 'green' ? HERO_VILLAGE : null;
    const pitch = hero ? hero.pitch : rt.camPitch;
    const horizon = 0.5 - 0.5 * Math.tan(pitch) / Math.tan((cam.fov * Math.PI) / 360);
    const baseHorizon = hero ? hero.horizon : HERO_VILLAGE.horizon;
    const shift = Math.max(-0.04, Math.min(0.12, horizon - baseHorizon)) * size.height;
    const pitchN = hero ? 0 : (rt.camPitch - PLAY_PITCH) / 0.25;
    const m = currentMood(rt);
    if (stageRef.current) {
      stageRef.current.classList.toggle('v3-play', rt.heroShot === null);
      stageRef.current.classList.toggle('v3-sanctuary', m === 'sanctuary');
      stageRef.current.classList.toggle('v3-kingdom', m === 'kingdom');
    }
    if (plateRefs.sky.current) plateRefs.sky.current.style.transform = `translate3d(${(-yawN * 40).toFixed(1)}px, ${(shift * 0.6 + pitchN * 6).toFixed(1)}px, 0) scale(1.08)`;
    if (plateRefs.clouds.current) plateRefs.clouds.current.style.transform = `translate3d(${(-yawN * 84).toFixed(1)}px, ${(shift + pitchN * 10).toFixed(1)}px, 0) scale(1.06)`;
    if (plateRefs.haze.current) plateRefs.haze.current.style.transform = `translate3d(${(-yawN * 60).toFixed(1)}px, ${(shift * 0.9 + pitchN * 8).toFixed(1)}px, 0) scale(1.06)`;
    if (plateRefs.fore.current) plateRefs.fore.current.style.transform = `translate3d(${(yawN * 110).toFixed(1)}px, ${(-pitchN * 18).toFixed(1)}px, 0)`;
  });
  return null;
}

/**
 * Tracks whether the traveler is in (or near) a district, or a hero shot frames it.
 * The module mounts on the first approach and then stays mounted, hidden when far:
 * unmounting would drop its memoised geometries and textures without disposing them.
 */
function useDistrictNear(which: 'sanctuary' | 'kingdom'): { loaded: boolean; near: boolean } {
  const [near, setNear] = useState(() => districtNearInitial(which, v2Runtime));
  const [loaded, setLoaded] = useState(near);
  useEffect(() => {
    const id = window.setInterval(() => setNear((was) => districtNear(which, v2Runtime, was)), 350);
    return () => window.clearInterval(id);
  }, [which]);
  useEffect(() => {
    if (near) setLoaded(true);
  }, [near]);
  return { loaded, near };
}

export function SceneV3({ sprites, quality, audio, frozenTime, onReady, onStats, reduced, plateRefs }: SceneV3Props) {
  const bellRef = useRef<THREE.Group | null>(null);
  const kingdom = useDistrictNear('kingdom');
  const sanctuary = useDistrictNear('sanctuary');
  const kingdomNear = kingdom.near;
  const sanctuaryNear = sanctuary.near;
  const doorRefs = useMemo(() => ({ left: { current: null } as React.RefObject<THREE.Group | null>, right: { current: null } as React.RefObject<THREE.Group | null> }), []);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const veilRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    sharedUniforms.uReduced.value = reduced ? 1 : 0;
  }, [reduced]);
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
        <img src={asset('/v3/sky.png?v=33')} alt="" draggable={false} />
      </div>
      <div ref={plateRefs.clouds} className="v3-plate v3-plate-clouds" aria-hidden="true">
        <img src={asset('/v3/clouds.png?v=33')} alt="" draggable={false} />
      </div>
      <div ref={plateRefs.haze} className="v3-plate v3-plate-haze" aria-hidden="true" />
      <div className="v3-skywash v3-skywash-day" aria-hidden="true" />
      <div className="v3-skywash v3-skywash-dawn" aria-hidden="true" />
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
          gl.domElement.setAttribute('role', 'img');
          gl.domElement.setAttribute('aria-label', 'PIXELVERSE island — a handcrafted HD-2D world above the clouds');
          gl.domElement.setAttribute('aria-describedby', 'v3-scene-desc');
          gl.domElement.setAttribute('tabindex', '-1');
        }}
      >
        <fogExp2 attach="fog" args={[V3_FOG_COLOR, V3_FOG_DENSITY]} />
        <V3Lights quality={quality} />
        <V3Terrain lights={LIGHTS} />
        <V3Trees quality={quality} />
        <V3Foliage quality={quality} colliders={COLLIDERS} smokeSources={SMOKE} />
        <V3Set bellRef={bellRef} doorRefs={doorRefs} quality={quality} />
        {kingdom.loaded && (
          <group visible={kingdomNear}>
            <Suspense fallback={null}>
              <V3Kingdom quality={quality} doorRefs={doorRefs} />
            </Suspense>
          </group>
        )}
        {sanctuary.loaded && (
          <group visible={sanctuaryNear}>
            <Suspense fallback={null}>
              <V3Sanctuary quality={quality} />
            </Suspense>
          </group>
        )}
        <V3Living sanctuaryNear={sanctuaryNear} kingdomNear={kingdomNear} quality={quality} />
        <V3Rig sprites={sprites} audio={audio} frozenTime={frozenTime} bellRef={bellRef} onReady={onReady} onStats={onStats} />
        <PlateDriver plateRefs={plateRefs} stageRef={stageRef} veilRef={veilRef} reduced={reduced} />
        <V3PostFX quality={quality} />
      </Canvas>
      <div ref={plateRefs.fore} className="v3-plate v3-plate-fore" aria-hidden="true">
        <img src={asset('/v3/fore.png?v=33')} alt="" draggable={false} />
      </div>
      <div ref={veilRef} className="v3-veil" aria-hidden="true" />
      <div className="v3-grade" aria-hidden="true" />
    </div>
  );
}
