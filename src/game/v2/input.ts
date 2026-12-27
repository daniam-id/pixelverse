export interface V2InputState {
  keys: Set<string>;
  joyX: number;
  joyY: number;
  interactQueued: boolean;
  click: { x: number; y: number } | null;
  dragDX: number;
  dragDY: number;
  wheel: number;
  pointerDown: boolean;
}

export const v2Input: V2InputState = {
  keys: new Set<string>(),
  joyX: 0,
  joyY: 0,
  interactQueued: false,
  click: null,
  dragDX: 0,
  dragDY: 0,
  wheel: 0,
  pointerDown: false,
};

export interface V2InputHandlers {
  onInteract: () => void;
  onToggleHero: () => void;
  onToggleMute: () => void;
  onEscape: () => void;
  onPointerWorld?: (clientX: number, clientY: number) => void;
}

export function attachV2Input(el: HTMLElement, handlers: V2InputHandlers): () => void {
  const onKeyDown = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(k)) {
      v2Input.keys.add(k);
      if (k.startsWith('arrow')) e.preventDefault();
    }
    if (k === 'e' && !e.repeat) {
      v2Input.interactQueued = true;
      handlers.onInteract();
    }
    if (k === 'b' && !e.repeat) handlers.onToggleHero();
    if (k === 'm' && !e.repeat) handlers.onToggleMute();
    if (k === 'escape') handlers.onEscape();
  };
  const onKeyUp = (e: KeyboardEvent) => {
    v2Input.keys.delete(e.key.toLowerCase());
  };
  const onBlur = () => v2Input.keys.clear();

  let downX = 0;
  let downY = 0;
  let lastX = 0;
  let lastY = 0;
  let moved = 0;
  let dragging = false;
  let pointerId = -1;

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    pointerId = e.pointerId;
    downX = e.clientX;
    downY = e.clientY;
    lastX = e.clientX;
    lastY = e.clientY;
    moved = 0;
    dragging = true;
    v2Input.pointerDown = true;
  };
  const onPointerMove = (e: PointerEvent) => {
    if (!dragging || e.pointerId !== pointerId) return;
    moved = Math.max(moved, Math.hypot(e.clientX - downX, e.clientY - downY));
    if (moved > 6) {
      v2Input.dragDX += e.clientX - lastX;
      v2Input.dragDY += e.clientY - lastY;
    }
    lastX = e.clientX;
    lastY = e.clientY;
  };
  const onPointerUp = (e: PointerEvent) => {
    if (e.pointerId !== pointerId) return;
    dragging = false;
    v2Input.pointerDown = false;
    pointerId = -1;
    if (moved <= 6) {
      v2Input.click = { x: e.clientX, y: e.clientY };
      handlers.onPointerWorld?.(e.clientX, e.clientY);
    }
  };
  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    v2Input.wheel += Math.sign(e.deltaY);
  };
  const onContext = (e: Event) => e.preventDefault();

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  el.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
  el.addEventListener('wheel', onWheel, { passive: false });
  el.addEventListener('contextmenu', onContext);

  return () => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onBlur);
    el.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
    el.removeEventListener('wheel', onWheel);
    el.removeEventListener('contextmenu', onContext);
  };
}

/** Keyboard + joystick movement vector in screen space (x right, y down). */
export function readMoveVector(): { x: number; y: number } {
  let x = 0;
  let y = 0;
  const k = v2Input.keys;
  if (k.has('a') || k.has('arrowleft')) x -= 1;
  if (k.has('d') || k.has('arrowright')) x += 1;
  if (k.has('w') || k.has('arrowup')) y -= 1;
  if (k.has('s') || k.has('arrowdown')) y += 1;
  x += v2Input.joyX;
  y += v2Input.joyY;
  const len = Math.hypot(x, y);
  if (len > 1) {
    x /= len;
    y /= len;
  }
  return { x, y };
}
