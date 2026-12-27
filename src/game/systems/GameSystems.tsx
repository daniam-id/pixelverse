import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { cameraRuntime, npcRuntimes, playerRuntime } from '@/game/state/runtime';
import { useGameStore } from '@/game/state/store';
import { inputState, readMoveInput, screenMoveToWorld } from '@/game/systems/input';
import { followPath, movePlayer } from '@/game/systems/movement';
import { findPath, type NavGrid } from '@/game/systems/nav';
import { CAMERA_LIMITS, clamp } from '@/game/systems/camera';
import { sharedUniforms } from '@/game/scene/shared';
import { structureHeight, walkHeight, type InteractableDef } from '@/game/world/village/layout';
import type { BuiltVillage } from '@/game/world/village/build';
import { nearestPath, nearestStream } from '@/game/world/terrain';
import { inSanctuary } from '@/game/world/sanctuary/layout';

export type SfxId =
  | 'step-grass'
  | 'step-stone'
  | 'step-wood'
  | 'ui-click'
  | 'ui-open'
  | 'dialogue-blip'
  | 'chest-open'
  | 'bell'
  | 'plaque'
  | 'prompt'
  | 'rune'
  | 'gust';

export interface AudioLike {
  unlock(): Promise<void>;
  setMuted(muted: boolean): void;
  setVolume(v: number): void;
  playMusic(theme: 'origin-village' | 'sanctuary' | 'kingdom' | 'silence'): void;
  playSfx(id: SfxId): void;
  setAmbient?(id: 'village' | 'none'): void;
  getState?(): { unlocked: boolean; muted: boolean; volume: number; theme: string };
}

export interface GameSystemsProps {
  built: BuiltVillage;
  navGrid: NavGrid;
  audio: AudioLike | null;
  frozenTime: number | null;
  reducedMotion: boolean;
}

export interface PerfStats {
  frameTimes: number[];
  lastStatsAt: number;
}

export function findNearestInteractable(x: number, z: number, list: (InteractableDef & { y: number })[]): (InteractableDef & { y: number }) | null {
  let best: (InteractableDef & { y: number }) | null = null;
  let bestD = Infinity;
  for (const it of list) {
    const d = Math.hypot(x - it.x, z - it.z);
    if (d <= it.radius && d < bestD) {
      bestD = d;
      best = it;
    }
  }
  return best;
}

export function GameSystems({ built, navGrid, audio, frozenTime, reducedMotion }: GameSystemsProps) {
  const { camera, gl, scene } = useThree();
  const lastPromptId = useRef<string | null>(null);
  const lastInteractAt = useRef(0);
  const frameTimes = useRef<number[]>([]);
  const lastFrameAt = useRef(performance.now());
  const npcInteractUntil = useRef<Record<string, number>>({});

  useEffect(() => {
    for (const npc of built.npcs) {
      npcRuntimes[npc.id] = {
        x: npc.x,
        y: npc.y,
        z: npc.z,
        facing: npc.facing === 'down' ? 0 : npc.facing === 'up' ? Math.PI : npc.facing === 'right' ? Math.PI / 2 : -Math.PI / 2,
        anim: 'idle_down',
        animTime: Math.random() * 4,
        moving: false,
        interacting: false,
        visible: true,
      };
    }
  }, [built]);

  const triggerInteractable = (it: InteractableDef & { y: number }) => {
    const store = useGameStore.getState();
    if (it.kind === 'bell') {
      store.setBellRung(true);
      store.showToast('The village bell rings across the green.', 'Placeholder');
      audio?.playSfx('bell');
      return;
    }
    if (it.kind === 'chest') {
      if (!store.chestOpened) {
        store.setChestOpened(true);
        store.showToast("Keepsake found: Traveler's Compass", 'Placeholder');
        audio?.playSfx('chest-open');
      } else {
        audio?.playSfx('ui-open');
      }
      store.openDialogue({ title: it.title, body: it.body, placeholder: it.placeholder });
      return;
    }
    if (it.kind === 'rune') {
      const already = store.runesLit.includes(it.id);
      store.lightRune(it.id);
      audio?.playSfx('rune');
      const litCount = store.runesLit.includes(it.id) ? store.runesLit.length : store.runesLit.length + 1;
      if (litCount >= 6 && !store.sanctuaryWoken) {
        store.setSanctuaryWoken(true);
        store.showToast('The Sanctuary wakes — the constellation is complete.', 'Placeholder');
      } else if (!already) {
        store.showToast(`${it.title} wakes — look up at the constellation.`, 'Placeholder');
      }
      store.openDialogue({ title: it.title, body: it.body, placeholder: it.placeholder });
      return;
    }
    if (it.kind === 'npc' && it.npcId) {
      npcInteractUntil.current[it.npcId] = performance.now() + 1800;
      const npc = npcRuntimes[it.npcId];
      if (npc) {
        npc.facing = Math.atan2(playerRuntime.x - npc.x, playerRuntime.z - npc.z);
        npc.interacting = true;
      }
      audio?.playSfx('dialogue-blip');
      store.openDialogue({ title: it.title, body: it.body, placeholder: it.placeholder, npcId: it.npcId });
      return;
    }
    audio?.playSfx(it.kind === 'plaque' || it.kind === 'sign' ? 'plaque' : 'ui-open');
    store.openDialogue({ title: it.title, body: it.body, placeholder: it.placeholder });
  };

  useFrame((_, delta) => {
    gl.info.reset();
    const now = performance.now();
    const rawFrameMs = now - lastFrameAt.current;
    lastFrameAt.current = now;
    frameTimes.current.push(rawFrameMs);
    if (frameTimes.current.length > 240) frameTimes.current.shift();

    const dt = Math.min(delta, 0.05);
    if (frozenTime === null) sharedUniforms.uTime.value += dt;
    else sharedUniforms.uTime.value = frozenTime;

    const store = useGameStore.getState();
    const modalOpen = store.dialogue !== null || store.helpOpen || store.atlasOpen;

    // camera orbit / zoom input
    const keys = inputState.keys;
    if (!modalOpen) {
      if (keys.has('q')) cameraRuntime.targetYaw -= dt * 1.1;
      if (keys.has('r')) cameraRuntime.targetYaw += dt * 1.1;
    }
    if (inputState.orbitDX !== 0 || inputState.orbitDY !== 0) {
      cameraRuntime.targetYaw = clamp(
        cameraRuntime.targetYaw + inputState.orbitDX,
        CAMERA_LIMITS.defaultYaw - CAMERA_LIMITS.yawRange,
        CAMERA_LIMITS.defaultYaw + CAMERA_LIMITS.yawRange,
      );
      cameraRuntime.targetPitch = clamp(cameraRuntime.targetPitch + inputState.orbitDY, CAMERA_LIMITS.minPitch, CAMERA_LIMITS.maxPitch);
      inputState.orbitDX = 0;
      inputState.orbitDY = 0;
    }
    if (inputState.zoomDelta !== 0) {
      cameraRuntime.targetDistance = clamp(cameraRuntime.targetDistance + inputState.zoomDelta, CAMERA_LIMITS.minDistance, CAMERA_LIMITS.maxDistance);
      inputState.zoomDelta = 0;
    }

    // NPC idle animation
    for (const npc of built.npcs) {
      const rt = npcRuntimes[npc.id];
      if (!rt) continue;
      rt.animTime += dt;
      const until = npcInteractUntil.current[npc.id] ?? 0;
      if (until > 0 && now > until) {
        rt.interacting = false;
        npcInteractUntil.current[npc.id] = 0;
      }
      const d = Math.hypot(playerRuntime.x - rt.x, playerRuntime.z - rt.z);
      if (d < 3.2 && !rt.interacting) {
        const target = Math.atan2(playerRuntime.x - rt.x, playerRuntime.z - rt.z);
        let diff = target - rt.facing;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        rt.facing += diff * Math.min(1, dt * 5);
      }
    }

    if (frozenTime === null && !modalOpen) {
      const ctx = { colliders: built.colliders };
      if (inputState.clickTarget) {
        const target = inputState.clickTarget;
        inputState.clickTarget = null;
        const path = findPath({ x: playerRuntime.x, z: playerRuntime.z }, target, navGrid);
        if (path.length > 0) {
          playerRuntime.path = path;
          playerRuntime.pathIndex = 0;
        }
      }
      const raw = readMoveInput();
      const world = screenMoveToWorld(raw.moveX, raw.moveZ, cameraRuntime.yaw);
      const manual = Math.hypot(raw.moveX, raw.moveZ) > 0.1;
      const state = {
        x: playerRuntime.x,
        z: playerRuntime.z,
        vx: playerRuntime.vx,
        vz: playerRuntime.vz,
        facing: playerRuntime.facing,
        speed: playerRuntime.speed,
      };
      if (manual) {
        playerRuntime.path = [];
        playerRuntime.pathIndex = 0;
        const next = movePlayer(state, { moveX: world.x, moveZ: world.z, sprint: raw.sprint }, dt, ctx);
        Object.assign(playerRuntime, next);
      } else if (playerRuntime.pathIndex < playerRuntime.path.length) {
        const res = followPath(state, playerRuntime.path, playerRuntime.pathIndex, dt, ctx, raw.sprint);
        Object.assign(playerRuntime, res.state);
        playerRuntime.pathIndex = res.pathIndex;
        if (res.arrived) {
          playerRuntime.path = [];
          playerRuntime.pathIndex = 0;
        }
      } else {
        const next = movePlayer(state, { moveX: 0, moveZ: 0 }, dt, ctx);
        Object.assign(playerRuntime, next);
      }
      playerRuntime.y = walkHeight(playerRuntime.x, playerRuntime.z);
      playerRuntime.moving = playerRuntime.speed > 0.35;
      playerRuntime.animTime += dt;
      const onStructure = structureHeight(playerRuntime.x, playerRuntime.z) !== null;
      const p = nearestPath(playerRuntime.x, playerRuntime.z);
      const s = nearestStream(playerRuntime.x, playerRuntime.z);
      playerRuntime.surface = onStructure ? 'wood' : p.dist < p.width / 2 + 0.3 || s.dist < 2.2 ? 'stone' : 'grass';
      if (playerRuntime.moving) {
        playerRuntime.stepTimer -= dt;
        if (playerRuntime.stepTimer <= 0) {
          playerRuntime.stepTimer = playerRuntime.speed > 5 ? 0.25 : 0.34;
          audio?.playSfx(playerRuntime.surface === 'grass' ? 'step-grass' : playerRuntime.surface === 'wood' ? 'step-wood' : 'step-stone');
        }
      } else {
        playerRuntime.stepTimer = 0;
      }
    } else if (frozenTime === null) {
      playerRuntime.vx = 0;
      playerRuntime.vz = 0;
      playerRuntime.speed = 0;
      playerRuntime.moving = false;
      playerRuntime.animTime += dt;
    }

    // district + music theme
    const district: 'village' | 'sanctuary' = inSanctuary(playerRuntime.x, playerRuntime.z) ? 'sanctuary' : 'village';
    if (store.district !== district) {
      store.setDistrict(district);
      audio?.playMusic(district === 'sanctuary' ? 'sanctuary' : 'origin-village');
    }

    // interaction prompt + trigger
    const nearest = findNearestInteractable(playerRuntime.x, playerRuntime.z, built.interactables);
    const nearestId = nearest?.id ?? null;
    if (nearestId !== lastPromptId.current) {
      lastPromptId.current = nearestId;
      store.setPrompt(nearest ? { id: nearest.id, label: nearest.label } : null);
    }
    if (inputState.interactQueued) {
      inputState.interactQueued = false;
      if (!modalOpen && nearest && now - lastInteractAt.current > 250) {
        lastInteractAt.current = now;
        triggerInteractable(nearest);
      }
    }
  });

  // expose debug / test API
  useEffect(() => {
    const api = {
      ready: false,
      version: 'm1',
      setShot(id: string | null) {
        const store = useGameStore.getState();
        store.setHeroShot(id);
        if (id) {
          cameraRuntime.mode = 'hero';
          cameraRuntime.heroId = id;
        } else {
          cameraRuntime.mode = 'follow';
          cameraRuntime.heroId = null;
        }
      },
      teleport(x: number, z: number) {
        playerRuntime.x = x;
        playerRuntime.z = z;
        playerRuntime.y = walkHeight(x, z);
        playerRuntime.vx = 0;
        playerRuntime.vz = 0;
        playerRuntime.path = [];
        playerRuntime.pathIndex = 0;
      },
      interact() {
        inputState.interactQueued = true;
      },
      stats() {
        const info = gl.info;
        const times = frameTimes.current;
        const sorted = [...times].sort((a, b) => a - b);
        const avg = times.length ? times.reduce((a, b) => a + b, 0) / times.length : 0;
        const p95 = sorted.length ? sorted[Math.floor(sorted.length * 0.95)] : 0;
        const max = sorted.length ? sorted[sorted.length - 1] : 0;
        const store = useGameStore.getState();
        let mainCalls = 0;
        let casters = 0;
        scene.traverse((o) => {
          const m = o as THREE.Mesh;
          if (m.isMesh && m.visible) {
            mainCalls++;
            if (m.castShadow) casters++;
          }
        });
        return {
          calls: info.render.calls,
          mainCalls,
          casters,
          triangles: info.render.triangles,
          points: info.render.points,
          lines: info.render.lines,
          textures: info.memory.textures,
          geometries: info.memory.geometries,
          frameMs: { avg, p95, max, samples: times.length },
          fps: avg > 0 ? 1000 / avg : 0,
          quality: store.quality,
          player: { x: playerRuntime.x, y: playerRuntime.y, z: playerRuntime.z, speed: playerRuntime.speed, moving: playerRuntime.moving },
          camera: { x: camera.position.x, y: camera.position.y, z: camera.position.z, yaw: cameraRuntime.yaw, pitch: cameraRuntime.pitch, distance: cameraRuntime.distance },
          heroShot: cameraRuntime.heroId,
          loadMs: store.loadMs,
          sceneChildren: scene.children.length,
        };
      },
      getState() {
        const store = useGameStore.getState();
        return {
          dialogue: store.dialogue,
          prompt: store.prompt,
          chestOpened: store.chestOpened,
          bellRung: store.bellRung,
          runesLit: store.runesLit,
          sanctuaryWoken: store.sanctuaryWoken,
          district: store.district,
          quality: store.quality,
          reducedMotion: store.reducedMotion,
          muted: store.muted,
          volume: store.volume,
          heroShot: store.heroShot,
          toast: store.toast,
          audioUnlocked: store.audioUnlocked,
        };
      },
      frameTimes: frameTimes.current,
      audioState: () => (audio && typeof audio.getState === 'function' ? audio.getState() : null),
    };
    (window as unknown as { __pixelverse?: typeof api }).__pixelverse = api;
    return () => {
      delete (window as unknown as { __pixelverse?: typeof api }).__pixelverse;
    };
  }, [camera, gl, scene]);

  return null;
}
