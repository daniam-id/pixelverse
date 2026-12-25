import * as THREE from 'three';
import { terrainHeight } from '@/game/world/terrain';

export interface InputState {
  keys: Set<string>;
  joystickX: number;
  joystickY: number;
  joystickActive: boolean;
  orbitDX: number;
  orbitDY: number;
  zoomDelta: number;
  clickTarget: { x: number; z: number } | null;
  interactQueued: boolean;
  pointerDownOnCanvas: boolean;
}

export function createInputState(): InputState {
  return {
    keys: new Set(),
    joystickX: 0,
    joystickY: 0,
    joystickActive: false,
    orbitDX: 0,
    orbitDY: 0,
    zoomDelta: 0,
    clickTarget: null,
    interactQueued: false,
    pointerDownOnCanvas: false,
  };
}

export const inputState = createInputState();

export function raycastGround(ndcX: number, ndcY: number, camera: THREE.Camera): { x: number; z: number } | null {
  const raycaster = new THREE.Raycaster();
  raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
  const origin = raycaster.ray.origin;
  const dir = raycaster.ray.direction;
  let prevT = 0;
  let prevDiff = origin.y - terrainHeight(origin.x, origin.z);
  for (let t = 0.5; t < 140; t += 0.5) {
    const x = origin.x + dir.x * t;
    const y = origin.y + dir.y * t;
    const z = origin.z + dir.z * t;
    const diff = y - terrainHeight(x, z);
    if (diff <= 0 && prevDiff > 0) {
      let lo = prevT;
      let hi = t;
      for (let i = 0; i < 10; i++) {
        const mid = (lo + hi) / 2;
        const mx = origin.x + dir.x * mid;
        const my = origin.y + dir.y * mid;
        const mz = origin.z + dir.z * mid;
        if (my - terrainHeight(mx, mz) <= 0) hi = mid;
        else lo = mid;
      }
      const ft = (lo + hi) / 2;
      return { x: origin.x + dir.x * ft, z: origin.z + dir.z * ft };
    }
    prevT = t;
    prevDiff = diff;
  }
  return null;
}

export interface InputCallbacks {
  onInteract: () => void;
  onToggleHelp: () => void;
  onToggleAtlas: () => void;
  onEscape: () => void;
  onZoomStep: (dir: 1 | -1) => void;
}

export function attachInput(canvas: HTMLCanvasElement, camera: THREE.Camera, callbacks: InputCallbacks): () => void {
  const pointers = new Map<number, { x: number; y: number; button: number; startX: number; startY: number; moved: boolean }>();
  let orbitPointer: number | null = null;
  let pinchDist = 0;

  const onKeyDown = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
    const key = e.key.toLowerCase();
    inputState.keys.add(key);
    if (key === 'e' || key === ' ') {
      if (!e.repeat) {
        inputState.interactQueued = true;
        callbacks.onInteract();
      }
      if (key === ' ') e.preventDefault();
    }
    if (key === 'h' || key === '?') callbacks.onToggleHelp();
    if (key === 'm') callbacks.onToggleAtlas();
    if (key === 'escape') callbacks.onEscape();
    if (key === '+' || key === '=') callbacks.onZoomStep(-1);
    if (key === '-' || key === '_') callbacks.onZoomStep(1);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) e.preventDefault();
  };
  const onKeyUp = (e: KeyboardEvent) => {
    inputState.keys.delete(e.key.toLowerCase());
  };
  const onBlur = () => inputState.keys.clear();

  const onPointerDown = (e: PointerEvent) => {
    canvas.setPointerCapture?.(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, button: e.button, startX: e.clientX, startY: e.clientY, moved: false });
    inputState.pointerDownOnCanvas = true;
    if (e.button === 2 || e.button === 1 || (e.pointerType === 'touch' && pointers.size === 2)) {
      orbitPointer = e.pointerId;
    }
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
      orbitPointer = e.pointerId;
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (Math.hypot(e.clientX - p.startX, e.clientY - p.startY) > 6) p.moved = true;
    p.x = e.clientX;
    p.y = e.clientY;
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchDist > 0) inputState.zoomDelta += (pinchDist - d) * 0.02;
      pinchDist = d;
      inputState.orbitDX += dx * 0.004;
      inputState.orbitDY += dy * 0.003;
      return;
    }
    if (orbitPointer === e.pointerId) {
      inputState.orbitDX += dx * 0.005;
      inputState.orbitDY += dy * 0.004;
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    const p = pointers.get(e.pointerId);
    pointers.delete(e.pointerId);
    if (orbitPointer === e.pointerId) orbitPointer = null;
    if (pointers.size < 2) pinchDist = 0;
    if (!p) return;
    if (p.button === 0 && !p.moved && pointers.size === 0) {
      const rect = canvas.getBoundingClientRect();
      const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      const hit = raycastGround(ndcX, ndcY, camera);
      if (hit) inputState.clickTarget = hit;
    }
    if (pointers.size === 0) inputState.pointerDownOnCanvas = false;
  };

  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    inputState.zoomDelta += Math.sign(e.deltaY) * 0.8;
  };

  const onContextMenu = (e: Event) => e.preventDefault();

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('contextmenu', onContextMenu);

  return () => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onBlur);
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerup', onPointerUp);
    canvas.removeEventListener('pointercancel', onPointerUp);
    canvas.removeEventListener('wheel', onWheel);
    canvas.removeEventListener('contextmenu', onContextMenu);
  };
}

export function readMoveInput(): { moveX: number; moveZ: number; sprint: boolean } {
  const k = inputState.keys;
  let ix = 0;
  let iz = 0;
  if (k.has('w') || k.has('arrowup')) iz -= 1;
  if (k.has('s') || k.has('arrowdown')) iz += 1;
  if (k.has('a') || k.has('arrowleft')) ix -= 1;
  if (k.has('d') || k.has('arrowright')) ix += 1;
  if (inputState.joystickActive) {
    ix += inputState.joystickX;
    iz += inputState.joystickY;
  }
  // camera-relative movement: camera forward on XZ = (-sin(yaw), -cos(yaw)); right = (cos(yaw), -sin(yaw))
  return { moveX: ix, moveZ: iz, sprint: k.has('shift') };
}

export function screenMoveToWorld(ix: number, iz: number, yaw: number): { x: number; z: number } {
  const fx = -Math.sin(yaw);
  const fz = -Math.cos(yaw);
  const rx = Math.cos(yaw);
  const rz = -Math.sin(yaw);
  return { x: rx * ix + fx * -iz, z: rz * ix + fz * -iz };
}
