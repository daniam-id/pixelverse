import type { Metadata } from 'next';
import { pageMeta } from '../../_components/pageMeta';

export const metadata: Metadata = pageMeta(
  'Experiment C — Hybrid 2.5D · PIXELVERSE',
  'Hand-painted backdrop plates and depth layers behind an interactive 3D set with pixel-art characters: the M1-V2 pipeline experiment C.',
  '/v2/c/',
);

export default function V2CLayout({ children }: { children: React.ReactNode }) {
  return children;
}
