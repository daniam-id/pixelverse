'use client';

import dynamic from 'next/dynamic';
import '@/game/__budgetProbe';

const V3Game = dynamic(() => import('@/game/v3/V3Game').then((m) => m.V3Game), {
  ssr: false,
  loading: () => (
    <main className="pv-loading" aria-busy="true">
      <p>Loading PIXELVERSE M1-V3…</p>
    </main>
  ),
});

export default function Page() {
  return <V3Game />;
}
