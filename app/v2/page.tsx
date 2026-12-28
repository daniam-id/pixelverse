import type { Metadata } from 'next';
import './index.css';
import { asset } from '@/content/paths';
import { pageMeta } from '../_components/pageMeta';

export const metadata: Metadata = pageMeta(
  'PIXELVERSE — M1-V2 Pipeline Experiments',
  'Three playable approaches to the Origin Village green: hand-painted 2D, handcrafted 3D, and hybrid 2.5D.',
  '/v2/',
);

const CARDS = [
  {
    href: '/v2/a/',
    code: 'A',
    name: 'Hand-painted 2D',
    desc: 'Layered pixel-art plates with parallax, y-sorted depth and occlusion. A pure 2D renderer.',
    tone: 'gold',
  },
  {
    href: '/v2/b/',
    code: 'B',
    name: 'Handcrafted 3D',
    desc: 'Blender-authored geometry with world-scaled pixel-art textures, 2D characters and cinematic lighting.',
    tone: 'ember',
  },
  {
    href: '/v2/c/',
    code: 'C',
    name: 'Hybrid 2.5D',
    desc: 'Hand-painted backdrop plates and depth layers behind an interactive 3D set with pixel-art characters.',
    tone: 'teal',
  },
];

export default function Page() {
  return (
    <main className="v2-index">
      <div className="v2-index-inner">
        <div className="v2-index-kicker">PIXELVERSE · M1-V2 Artistic Pipeline Redesign</div>
        <h1 className="v2-index-title">The Village Green, three ways</h1>
        <p className="v2-index-lede">
          The same location, the same traveler, the same camera framing and golden-hour light — built through three different production pipelines.
          Each build is fully playable: walk with WASD or click, press <kbd>E</kbd> at the bell, the well, the signpost and the villagers.
        </p>
        <div className="v2-index-grid">
          {CARDS.map((c) => (
            <a key={c.href} href={asset(c.href)} className={`v2-index-card v2-index-${c.tone}`}>
              <span className="v2-index-code">Experiment {c.code}</span>
              <span className="v2-index-name">{c.name}</span>
              <span className="v2-index-desc">{c.desc}</span>
              <span className="v2-index-go">Play →</span>
            </a>
          ))}
        </div>
        <p className="v2-index-foot">
          Benchmark framing: open any experiment and press <kbd>B</kbd> (or the “Benchmark view” button) to lock the camera to the shared comparison shot.
        </p>
      </div>
    </main>
  );
}
