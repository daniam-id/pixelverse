import type { Collider } from '@/game/world/kit/types';
import { cliffEdge, nearestStream, terrainHeight, terrainNormal } from '@/game/world/terrain';
import { structureHeight, walkHeight } from '@/game/world/village/layout';
import { isBlocked } from './collision';

export interface NavGrid {
  minX: number;
  minZ: number;
  cell: number;
  cols: number;
  rows: number;
  walkable: Uint8Array;
  /** Non-conservative walkability (cell centre only), used to finish on an exact target. */
  standable: Uint8Array;
  /** Walk height at each cell centre, so paths never step up a cliff or onto the side of the ramp. */
  height: Float32Array;
}

/** Largest height change allowed between neighbouring cells (ramp slope is ~0.47 per 0.5 m cell). */
const MAX_STEP = 0.8;

export const NAV_BOUNDS = { minX: -24, maxX: 60, minZ: -60, maxZ: 16.4 };
export const PLAYER_RADIUS = 0.38;

function terrainWalkable(x: number, z: number): boolean {
  if (x < NAV_BOUNDS.minX || x > NAV_BOUNDS.maxX || z < NAV_BOUNDS.minZ || z > NAV_BOUNDS.maxZ) return false;
  const onStructure = structureHeight(x, z) !== null;
  if (!onStructure) {
    if (z > cliffEdge(x) - 1.0) return false;
    const h = terrainHeight(x, z);
    if (h < -0.6) return false;
    const n = terrainNormal(x, z, 0.4);
    if (n.y < 0.74) return false;
    const s = nearestStream(x, z);
    if (s.dist < 1.55) return false;
  }
  return true;
}

export function isWalkablePoint(x: number, z: number, colliders: Collider[], radius = PLAYER_RADIUS): boolean {
  if (!terrainWalkable(x, z)) return false;
  if (isBlocked(x, z, radius, colliders)) return false;
  return true;
}

export function buildNavGrid(colliders: Collider[], cell = 0.5): NavGrid {
  const cols = Math.round((NAV_BOUNDS.maxX - NAV_BOUNDS.minX) / cell) + 1;
  const rows = Math.round((NAV_BOUNDS.maxZ - NAV_BOUNDS.minZ) / cell) + 1;
  const walkable = new Uint8Array(cols * rows);
  const standable = new Uint8Array(cols * rows);
  const height = new Float32Array(cols * rows);
  // Keep a body-width margin from terrain edges (cliffs, stream banks, ramp sides) so
  // smoothed paths never clip a corner the player cannot actually stand on.
  const m = PLAYER_RADIUS * 0.75;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = NAV_BOUNDS.minX + c * cell;
      const z = NAV_BOUNDS.minZ + r * cell;
      const centre = isWalkablePoint(x, z, colliders);
      standable[r * cols + c] = centre ? 1 : 0;
      const ok =
        centre &&
        terrainWalkable(x + m, z) &&
        terrainWalkable(x - m, z) &&
        terrainWalkable(x, z + m) &&
        terrainWalkable(x, z - m);
      walkable[r * cols + c] = ok ? 1 : 0;
      height[r * cols + c] = walkHeight(x, z);
    }
  }
  return { minX: NAV_BOUNDS.minX, minZ: NAV_BOUNDS.minZ, cell, cols, rows, walkable, standable, height };
}

function cellOf(grid: NavGrid, x: number, z: number): [number, number] {
  const c = Math.round((x - grid.minX) / grid.cell);
  const r = Math.round((z - grid.minZ) / grid.cell);
  return [c, r];
}

function centerOf(grid: NavGrid, c: number, r: number): { x: number; z: number } {
  return { x: grid.minX + c * grid.cell, z: grid.minZ + r * grid.cell };
}

function nearestWalkable(grid: NavGrid, x: number, z: number, maxRing = 8): [number, number] | null {
  const [c0, r0] = cellOf(grid, x, z);
  const inBounds = (c: number, r: number) => c >= 0 && r >= 0 && c < grid.cols && r < grid.rows;
  if (inBounds(c0, r0) && grid.walkable[r0 * grid.cols + c0]) return [c0, r0];
  let best: [number, number] | null = null;
  let bestD = Infinity;
  for (let ring = 1; ring <= maxRing; ring++) {
    for (let dr = -ring; dr <= ring; dr++) {
      for (let dc = -ring; dc <= ring; dc++) {
        if (Math.max(Math.abs(dr), Math.abs(dc)) !== ring) continue;
        const c = c0 + dc;
        const r = r0 + dr;
        if (!inBounds(c, r) || !grid.walkable[r * grid.cols + c]) continue;
        const p = centerOf(grid, c, r);
        const d = Math.hypot(p.x - x, p.z - z);
        if (d < bestD) {
          bestD = d;
          best = [c, r];
        }
      }
    }
    if (best) return best;
  }
  return null;
}

class MinHeap {
  private items: { f: number; c: number; r: number }[] = [];
  push(item: { f: number; c: number; r: number }) {
    this.items.push(item);
    let i = this.items.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.items[p].f <= this.items[i].f) break;
      [this.items[p], this.items[i]] = [this.items[i], this.items[p]];
      i = p;
    }
  }
  pop() {
    const top = this.items[0];
    const last = this.items.pop()!;
    if (this.items.length > 0) {
      this.items[0] = last;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1;
        const r = l + 1;
        let m = i;
        if (l < this.items.length && this.items[l].f < this.items[m].f) m = l;
        if (r < this.items.length && this.items[r].f < this.items[m].f) m = r;
        if (m === i) break;
        [this.items[m], this.items[i]] = [this.items[i], this.items[m]];
        i = m;
      }
    }
    return top;
  }
  get size() {
    return this.items.length;
  }
}

export function findPath(from: { x: number; z: number }, to: { x: number; z: number }, grid: NavGrid): { x: number; z: number }[] {
  const start = nearestWalkable(grid, from.x, from.z);
  const goal = nearestWalkable(grid, to.x, to.z);
  if (!start || !goal) return [];
  const [sc, sr] = start;
  const [gc, gr] = goal;
  if (sc === gc && sr === gr) return [{ x: to.x, z: to.z }];
  const n = grid.cols * grid.rows;
  const gScore = new Float32Array(n).fill(Infinity);
  const came = new Int32Array(n).fill(-1);
  const closed = new Uint8Array(n);
  const idx = (c: number, r: number) => r * grid.cols + c;
  const h = (c: number, r: number) => {
    const dx = Math.abs(c - gc);
    const dz = Math.abs(r - gr);
    return Math.max(dx, dz) + 0.41421356 * Math.min(dx, dz);
  };
  const open = new MinHeap();
  const sIdx = idx(sc, sr);
  gScore[sIdx] = 0;
  open.push({ f: h(sc, sr), c: sc, r: sr });
  const dirs: [number, number, number][] = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, 1.41421356],
    [1, -1, 1.41421356],
    [-1, 1, 1.41421356],
    [-1, -1, 1.41421356],
  ];
  let found = false;
  while (open.size > 0) {
    const cur = open.pop();
    const ci = idx(cur.c, cur.r);
    if (closed[ci]) continue;
    closed[ci] = 1;
    if (cur.c === gc && cur.r === gr) {
      found = true;
      break;
    }
    for (const [dc, dr, cost] of dirs) {
      const nc = cur.c + dc;
      const nr = cur.r + dr;
      if (nc < 0 || nr < 0 || nc >= grid.cols || nr >= grid.rows) continue;
      if (!grid.walkable[idx(nc, nr)]) continue;
      if (dc !== 0 && dr !== 0) {
        if (!grid.walkable[idx(cur.c + dc, cur.r)] || !grid.walkable[idx(cur.c, cur.r + dr)]) continue;
      }
      const ni = idx(nc, nr);
      if (closed[ni]) continue;
      if (Math.abs(grid.height[ni] - grid.height[ci]) > MAX_STEP) continue;
      const tentative = gScore[ci] + cost;
      if (tentative < gScore[ni]) {
        gScore[ni] = tentative;
        came[ni] = ci;
        open.push({ f: tentative + h(nc, nr), c: nc, r: nr });
      }
    }
  }
  if (!found) return [];
  const raw: { x: number; z: number }[] = [];
  let cur = idx(gc, gr);
  while (cur !== -1) {
    const c = cur % grid.cols;
    const r = Math.floor(cur / grid.cols);
    raw.push(centerOf(grid, c, r));
    cur = came[cur];
  }
  raw.reverse();
  // Finish on the exact target when it is standable and in straight-line reach of the goal cell.
  const [tc, tr] = cellOf(grid, to.x, to.z);
  if (tc >= 0 && tr >= 0 && tc < grid.cols && tr < grid.rows && grid.standable[tr * grid.cols + tc]) {
    const last = raw[raw.length - 1];
    if (lineOfSight(grid, last, to, grid.standable)) raw.push({ x: to.x, z: to.z });
    else if (Math.hypot(last.x - to.x, last.z - to.z) < grid.cell * 1.5) raw[raw.length - 1] = { x: to.x, z: to.z };
  }
  // Line-of-sight smoothing
  const smoothed: { x: number; z: number }[] = [raw[0]];
  let anchor = 0;
  while (anchor < raw.length - 1) {
    let far = anchor + 1;
    for (let j = raw.length - 1; j > anchor + 1; j--) {
      if (lineOfSight(grid, raw[anchor], raw[j])) {
        far = j;
        break;
      }
    }
    smoothed.push(raw[far]);
    anchor = far;
  }
  smoothed.shift();
  return smoothed;
}

export function lineOfSight(grid: NavGrid, a: { x: number; z: number }, b: { x: number; z: number }, mask: Uint8Array = grid.walkable): boolean {
  const dist = Math.hypot(b.x - a.x, b.z - a.z);
  const steps = Math.max(1, Math.ceil(dist / (grid.cell * 0.5)));
  let prevH = walkHeight(a.x, a.z);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const x = a.x + (b.x - a.x) * t;
    const z = a.z + (b.z - a.z) * t;
    const [c, r] = cellOf(grid, x, z);
    if (c < 0 || r < 0 || c >= grid.cols || r >= grid.rows) return false;
    if (!mask[r * grid.cols + c]) return false;
    const h = walkHeight(x, z);
    if (Math.abs(h - prevH) > 0.5) return false;
    prevH = h;
  }
  return true;
}
