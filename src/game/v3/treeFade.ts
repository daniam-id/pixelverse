import { V3_TREES, type V3Tree } from './layout';

/** Half-width of a tree billboard's painted canopy (the cell is 128×192; the canopy fills ~72% of the cell width). */
export function treeHalfWidth(t: V3Tree): number {
  const isBush = t.cell[0] === 3 && t.cell[1] === 1;
  const height = (isBush ? 2.6 : 6.2) * t.scale;
  return height * (128 / 192) * 0.36;
}

export interface TreeFadeTree {
  id: string;
  x: number;
  z: number;
  halfW: number;
}

/** Sanctuary plateau trees (x > 30) — the rim cluster the play camera has to fade out of its line of sight. */
export const V3_FADE_TREES: TreeFadeTree[] = V3_TREES.filter((t) => t.x > 30).map((t) => ({ id: t.id, x: t.x, z: t.z, halfW: treeHalfWidth(t) }));

function smoothstep(a: number, b: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/**
 * 1 = full size, 0 = hidden. A tree shrinks when it sits between the camera and the traveler
 * (near the camera→traveler segment) or when the camera is inside its billboard footprint.
 * Mirrors the vertex shader in V3Trees.tsx.
 */
export function treeHide(tree: TreeFadeTree, camX: number, camZ: number, playerX: number, playerZ: number): number {
  const abx = playerX - camX;
  const abz = playerZ - camZ;
  const abLen2 = Math.max(abx * abx + abz * abz, 0.0001);
  const tSeg = Math.max(0, Math.min(1, ((tree.x - camX) * abx + (tree.z - camZ) * abz) / abLen2));
  const segDist = Math.hypot(tree.x - (camX + abx * tSeg), tree.z - (camZ + abz * tSeg));
  const between = smoothstep(0.02, 0.1, tSeg) * (1 - smoothstep(0.84, 0.96, tSeg));
  const lineHide = 1 + (smoothstep(tree.halfW * 0.85, tree.halfW * 1.9 + 0.25, segDist) - 1) * between;
  const camDist = Math.hypot(tree.x - camX, tree.z - camZ);
  const nearHide = smoothstep(tree.halfW + 1.2, tree.halfW + 3.0, camDist);
  return Math.min(lineHide, nearHide);
}

/** Trees that would still cover the traveler (visible and inside the camera→traveler corridor). */
export function sanctuaryTreeOcclusion(camX: number, camZ: number, playerX: number, playerZ: number): { blocked: string[]; minHide: number; camDist: number } {
  const blocked: string[] = [];
  let minHide = 1;
  const camDist = Math.hypot(camX - playerX, camZ - playerZ);
  const abx = playerX - camX;
  const abz = playerZ - camZ;
  const abLen2 = Math.max(abx * abx + abz * abz, 0.0001);
  for (const t of V3_FADE_TREES) {
    const h = treeHide(t, camX, camZ, playerX, playerZ);
    minHide = Math.min(minHide, h);
    if (h <= 0.5) continue;
    const tSeg = Math.max(0, Math.min(1, ((t.x - camX) * abx + (t.z - camZ) * abz) / abLen2));
    const segDist = Math.hypot(t.x - (camX + abx * tSeg), t.z - (camZ + abz * tSeg));
    if (tSeg > 0.05 && tSeg < 0.95 && segDist < t.halfW * 1.05) blocked.push(t.id);
  }
  return { blocked, minHide, camDist };
}
