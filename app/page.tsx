import type { Metadata } from 'next';
import { SITE_URL } from '@/content/site';
import GameLoader from './GameLoader';

export const metadata: Metadata = SITE_URL ? { alternates: { canonical: `${SITE_URL}/` } } : {};

export default function Page() {
  return <GameLoader />;
}
