import type { Metadata } from 'next';
import { pageMeta } from '../../_components/pageMeta';

export const metadata: Metadata = pageMeta(
  'Experiment A — Hand-painted 2D · PIXELVERSE',
  'Layered pixel-art plates with parallax, y-sorted depth and occlusion: the M1-V2 pipeline experiment A.',
  '/v2/a/',
);

export default function V2ALayout({ children }: { children: React.ReactNode }) {
  return children;
}
