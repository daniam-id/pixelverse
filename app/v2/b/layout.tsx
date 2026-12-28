import type { Metadata } from 'next';
import { pageMeta } from '../../_components/pageMeta';

export const metadata: Metadata = pageMeta(
  'Experiment B — Handcrafted 3D · PIXELVERSE',
  'Blender-authored geometry with world-scaled pixel-art textures, 2D characters and cinematic lighting: the M1-V2 pipeline experiment B.',
  '/v2/b/',
);

export default function V2BLayout({ children }: { children: React.ReactNode }) {
  return children;
}
