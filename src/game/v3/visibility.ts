export interface VisibleNode {
  isMesh?: boolean;
  visible: boolean;
  children: VisibleNode[];
}

/** Counts meshes that are effectively visible: the mesh and every ancestor must be visible. */
export function countVisibleMeshes(root: VisibleNode): number {
  let count = 0;
  const walk = (node: VisibleNode, parentVisible: boolean) => {
    const vis = parentVisible && node.visible;
    if (vis && node.isMesh) count++;
    for (const child of node.children) walk(child, vis);
  };
  walk(root, true);
  return count;
}
