export interface OrbitState {
  yaw: number;
  pitch: number;
  distance: number;
  targetYaw: number;
  targetPitch: number;
  targetDistance: number;
}

export const CAMERA_LIMITS = {
  defaultYaw: Math.PI / 4,
  yawRange: (25 * Math.PI) / 180,
  minPitch: (25 * Math.PI) / 180,
  maxPitch: (50 * Math.PI) / 180,
  defaultPitch: (38 * Math.PI) / 180,
  zoomLevels: [14, 19, 25],
  defaultZoomIndex: 1,
  minDistance: 11,
  maxDistance: 28,
  fov: 32,
};

export function clamp(v: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, v));
}

export function createOrbitState(): OrbitState {
  return {
    yaw: CAMERA_LIMITS.defaultYaw,
    pitch: CAMERA_LIMITS.defaultPitch,
    distance: CAMERA_LIMITS.zoomLevels[CAMERA_LIMITS.defaultZoomIndex],
    targetYaw: CAMERA_LIMITS.defaultYaw,
    targetPitch: CAMERA_LIMITS.defaultPitch,
    targetDistance: CAMERA_LIMITS.zoomLevels[CAMERA_LIMITS.defaultZoomIndex],
  };
}

export function orbitBy(state: OrbitState, dYaw: number, dPitch: number): OrbitState {
  const targetYaw = clamp(state.targetYaw + dYaw, CAMERA_LIMITS.defaultYaw - CAMERA_LIMITS.yawRange, CAMERA_LIMITS.defaultYaw + CAMERA_LIMITS.yawRange);
  const targetPitch = clamp(state.targetPitch + dPitch, CAMERA_LIMITS.minPitch, CAMERA_LIMITS.maxPitch);
  return { ...state, targetYaw, targetPitch };
}

export function zoomBy(state: OrbitState, delta: number): OrbitState {
  const targetDistance = clamp(state.targetDistance + delta, CAMERA_LIMITS.minDistance, CAMERA_LIMITS.maxDistance);
  return { ...state, targetDistance };
}

export function stepZoomLevel(state: OrbitState, dir: 1 | -1): OrbitState {
  const levels = CAMERA_LIMITS.zoomLevels;
  let idx = 0;
  let best = Infinity;
  for (let i = 0; i < levels.length; i++) {
    const d = Math.abs(levels[i] - state.targetDistance);
    if (d < best) {
      best = d;
      idx = i;
    }
  }
  const next = clamp(idx + dir, 0, levels.length - 1);
  return { ...state, targetDistance: levels[next] };
}

export function dampOrbit(state: OrbitState, dt: number, reducedMotion = false): OrbitState {
  const k = reducedMotion ? 1 : 1 - Math.exp(-dt * 10);
  return {
    ...state,
    yaw: state.yaw + (state.targetYaw - state.yaw) * k,
    pitch: state.pitch + (state.targetPitch - state.pitch) * k,
    distance: state.distance + (state.targetDistance - state.distance) * k,
  };
}

export function cameraOffset(yaw: number, pitch: number, distance: number): [number, number, number] {
  const cp = Math.cos(pitch);
  return [Math.sin(yaw) * distance * cp, Math.sin(pitch) * distance, Math.cos(yaw) * distance * cp];
}

export function cameraPositionFor(target: [number, number, number], state: OrbitState): [number, number, number] {
  const [ox, oy, oz] = cameraOffset(state.yaw, state.pitch, state.distance);
  return [target[0] + ox, target[1] + oy, target[2] + oz];
}
