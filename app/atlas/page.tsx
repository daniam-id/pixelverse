import type { Metadata } from 'next';
import Link from 'next/link';
import { ATLAS_SECTIONS } from '@/content/atlas';
import { SITE, SITE_URL } from '@/content/site';
import { AtlasGlyph } from './_components/AtlasGlyph';
import { AtlasSpread } from './_components/AtlasSpread';

export const metadata: Metadata = {
  title: 'The Atlas — the quick-access map room',
  description:
    'The PIXELVERSE Atlas: profile, projects, skills, experience and contact on one parchment spread. No WebGL, no waiting — the whole portfolio readable in seconds.',
  alternates: { canonical: `${SITE_URL}/atlas/` },
  openGraph: {
    title: `The Atlas — ${SITE.name}`,
    description: 'The quick-access map room of PIXELVERSE: profile, projects, skills, experience and contact.',
    ...(SITE_URL ? { url: `${SITE_URL}/atlas/`, images: [{ url: `${SITE_URL}/atlas/og-card.png`, width: 1200, height: 630, alt: 'The PIXELVERSE Atlas' }] } : {}),
  },
};

export default function AtlasCover() {
  return (
    <AtlasSpread active="cover">
      <article className="atlas-room atlas-cover">
        <p className="atlas-kicker">
          <span className="atlas-kicker-numeral">✦</span>
          <span className="atlas-kicker-rule" aria-hidden="true" />
          The map room
        </p>
        <img className="atlas-cover-wordmark" src="/assets/ui/wordmark.svg" alt="PIXELVERSE" width={710} height={168} />
        <h1 className="atlas-display">The whole world, on one page.</h1>
        <p className="atlas-lede">
          The Atlas is the quiet door into {SITE.name}: every fact the island tells, written down plainly. Read it in seconds on any device —
          no scene to load, no graphics card needed — or step into the world and see each of these rooms where it lives.
        </p>

        <div className="atlas-cover-actions">
          <Link href="/v3/" className="atlas-button atlas-button-primary">
            Enter Adventure Mode
          </Link>
          <Link href="/atlas/profile/" className="atlas-button">
            Start reading — Profile
          </Link>
        </div>

        <h2 className="atlas-h2">The five rooms</h2>
        <ol className="atlas-cards">
          {ATLAS_SECTIONS.map((s) => (
            <li key={s.id}>
              <Link href={s.href} className="atlas-card">
                <span className="atlas-card-head">
                  <AtlasGlyph icon={s.icon} size={26} />
                  <span className="atlas-card-numeral">{s.numeral}</span>
                </span>
                <span className="atlas-card-title">{s.label}</span>
                <span className="atlas-card-blurb">{s.blurb}</span>
                <span className="atlas-card-foot" aria-hidden="true">
                  Read {s.label.toLowerCase()} →
                </span>
              </Link>
            </li>
          ))}
        </ol>

        <section className="atlas-note" aria-label="How the Atlas is made">
          <h2 className="atlas-h2">How it is made</h2>
          <ul className="atlas-note-list">
            <li>
              <strong>One content model.</strong> Every fact is typed once in <code>src/content/</code> and read by both the Atlas and the world.
            </li>
            <li>
              <strong>Static by default.</strong> The Atlas is plain HTML and CSS — it reads with JavaScript switched off, and it ships no 3D engine.
            </li>
            <li>
              <strong>Keyboard and screen reader first.</strong> Skip link, landmarks, visible focus and AA contrast on every page.
            </li>
          </ul>
        </section>
      </article>
    </AtlasSpread>
  );
}
