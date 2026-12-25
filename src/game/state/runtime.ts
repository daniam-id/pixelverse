import type { Facing } from '@/game/world/village/layout';

export interface SpriteRuntime {
  x: number;
  y: number;
  z: number;
  facing: number;
  anim: string;
  animTime: number;
  moving: boolean;
  interacting: boolean;
  visible: boolean;
}

export interface PlayerRuntime extends SpriteRuntime {
  vx: number;
  vz: number;
  speed: number;
  path: { x: number; z: number }[];
  pathIndex: number;
  surface: 'grass' | 'stone' | 'wood';
  stepTimer: number;
}

export const playerRuntime: PlayerRuntime = {
  x: 13.5,
  y: 0,
  z: 13.8,
  vx: 0,
  vz: 0,
  speed: 0,
  facing: -2.45,
  anim: 'idle_up',
  animTime: 0,
  moving: false,
  interacting: false,
  visible: true,
  path: [],
  pathIndex: 0,
  surface: 'grass',
  stepTimer: 0,
};

export const npcRuntimes: Record<string, SpriteRuntime> = {};

export function facingToAngle(f: Facing): number {
  switch (f) {
    case 'down':
      return 0;
    case 'up':
      return Math.PI;
    case 'right':
      return Math.PI / 2;
    case 'left':
      return -Math.PI / 2;
  }
}

export function resetPlayerRuntime(x: number, y: number, z: number, facing: number): void {
  playerRuntime.x = x;
  playerRuntime.y = y;
  playerRuntime.z = z;
  playerRuntime.vx = 0;
  playerRuntime.vz = 0;
  playerRuntime.speed = 0;
  playerRuntime.facing = facing;
  playerRuntime.anim = 'idle_up';
  playerRuntime.animTime = 0;
  playerRuntime.moving = false;
  playerRuntime.interacting = false;
  playerRuntime.path = [];
  playerRuntime.pathIndex = 0;
}

export interface CameraRuntime {
  yaw: number;
  pitch: number;
  distance: number;
  targetYaw: number;
  targetPitch: number;
  targetDistance: number;
  effectiveDistance: number;
  mode: 'follow' | 'hero';
  heroId: string | null;
}

const DEFAULT_PITCH = (38 * Math.PI) / 180;

export const cameraRuntime: CameraRuntime = {
  yaw: Math.PI / 4,
  pitch: DEFAULT_PITCH,
  distance: 19,
  targetYaw: Math.PI / 4,
  targetPitch: DEFAULT_PITCH,
  targetDistance: 19,
  effectiveDistance: 19,
  mode: 'follow',
  heroId: null,
};
