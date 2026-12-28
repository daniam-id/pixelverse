import * as THREE from 'three';

/** Crossed-quad grass tuft geometry (for InstancedMesh with an alpha-cutout blade texture). */
export function createGrassTuftGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const planes = 3;
  for (let p = 0; p < planes; p++) {
    const a = (p / planes) * Math.PI;
    const cx = Math.cos(a) * 0.42;
    const cz = Math.sin(a) * 0.42;
    const base = p * 4;
    positions.push(-cx, 0, -cz, cx, 0, cz, cx, 0.62, cz, -cx, 0.62, -cz);
    uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
