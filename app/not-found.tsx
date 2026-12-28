import type { Metadata } from 'next';
import { asset } from '@/content/paths';

export const metadata: Metadata = {
  title: 'Page not found — PIXELVERSE',
  description: 'This path leads off the island. Return to the world or open the Atlas.',
};

export default function NotFound() {
  return (
    <main className="nf">
      <div className="nf-card">
        <p className="nf-kicker">PIXELVERSE · 404</p>
        <h1 className="nf-title">This path leads off the island.</h1>
        <p className="nf-body">
          The page you were looking for is not here. The island is still where you left it — walk back in, or take the quiet door through the
          Atlas.
        </p>
        <div className="nf-links">
          <a href={asset('/v3/')} className="nf-btn nf-btn-primary">
            Enter the island
          </a>
          <a href={asset('/atlas/')} className="nf-btn">
            Open the Atlas
          </a>
        </div>
      </div>
    </main>
  );
}
