import type { Metadata } from 'next';
import { atlasMeta } from './_components/atlasMeta';
import Link from 'next/link';
import { ATLAS_SECTIONS } from '@/content/atlas';
import { SITE, SITE_URL } from '@/content/site';
import { AtlasGlyph } from './_components/AtlasGlyph';
import { AtlasSpread } from './_components/AtlasSpread';
import { asset } from '@/content/paths';

export const metadata: Metadata = atlasMeta('The Atlas — the quick-access map room', 'The PIXELVERSE Atlas: profile, projects, skills, experience and contact on one parchment spread. No WebGL, no waiting — the whole portfolio readable in seconds.', '/atlas/');

export default function AtlasCover() {
  return (
    <AtlasSpread active="cover">
      <article className="atlas-room atlas-cover">
        <p className="atlas-kicker">
          <span className="atlas-kicker-numeral">✦</span>
          <span className="atlas-kicker-rule" aria-hidden="true" />
          The map room
        </p>
        <svg className="atlas-seal" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
          <circle cx="32" cy="32" r="30" fill="#a63a32" />
          <circle cx="32" cy="32" r="25.5" fill="none" stroke="#f2c14e" strokeWidth="1.4" strokeDasharray="2.4 3.4" opacity="0.9" />
          <path d="M32 10 L36.4 25.2 L52 27.6 L40.4 36.2 L44.4 51 L32 42.6 L19.6 51 L23.6 36.2 L12 27.6 L27.6 25.2 Z" fill="#f2c14e" />
          <circle cx="32" cy="32" r="3" fill="#a63a32" />
        </svg>
        <img className="atlas-cover-wordmark" src={asset('/assets/ui/wordmark.svg')} alt="PIXELVERSE" width={710} height={168} />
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

        <p className="atlas-journal-link">
          <Link href="/atlas/journal/">Open the field journal →</Link> keepsakes, discoveries and threads from around the island.
        </p>

        <section className="atlas-note" aria-label="How the Atlas is made">
          <h2 className="atlas-h2">How it is made</h2>
          <ul className="atlas-note-list">
            <li>
              <strong>One content model.</strong> Every fact is typed once in a single content file and read by both the Atlas and the world.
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
