'use client';

import dynamic from 'next/dynamic';

const PixelverseCanvas = dynamic(() => import('@/game/PixelverseCanvas'), {
  ssr: false,
  loading: () => (
    <main className="pv-loading" aria-busy="true">
      <p>Loading PIXELVERSE…</p>
    </main>
  ),
});

export default function GameLoader() {
  return <PixelverseCanvas />;
}
