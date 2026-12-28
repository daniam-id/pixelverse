import type { Metadata } from 'next';
import { pageMeta } from '../_components/pageMeta';

export const metadata: Metadata = pageMeta(
  'Adventure Mode — PIXELVERSE',
  'Walk Origin Village, wake the Skill Sanctuary and enter Project Kingdom in the playable HD-2D island above the clouds.',
  '/v3/',
);

export default function V3Layout({ children }: { children: React.ReactNode }) {
  return children;
}
