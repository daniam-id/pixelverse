'use client';

import dynamic from 'next/dynamic';

const V2Game = dynamic(() => import('@/game/v2/V2Game').then((m) => m.V2Game), {
  ssr: false,
  loading: () => (
    <main className="pv-loading" aria-busy="true">
      <p>Loading PIXELVERSE experiment A…</p>
    </main>
  ),
});

export default function Page() {
  return <V2Game variant="a" />;
}
