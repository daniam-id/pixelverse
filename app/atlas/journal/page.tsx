import type { Metadata } from 'next';
import Link from 'next/link';
import { atlasMeta } from '../_components/atlasMeta';
import { KEEPSAKES } from '@/content/keepsakes';
import { DISCOVERIES } from '@/content/discoveries';
import { THREADS } from '@/content/threads';
import { keepsakeGlyphPath } from '@/content/glyphPaths';
import { DEMO_LABEL, DEMO_NOTE, JOURNAL_DEMO } from '@/content/site';
import { AtlasKicker, AtlasSpread, DemoBand } from '../_components/AtlasSpread';

export const metadata: Metadata = atlasMeta(
  'Field journal',
  'The island’s field journal: every keepsake, discovery and thread in PIXELVERSE — where each one is found and what it says.',
  '/atlas/journal/',
);

export default function JournalPage() {
  return (
    <AtlasSpread active="journal">
      <article className="atlas-room">
        <AtlasKicker numeral="✦">Field journal</AtlasKicker>
        <h1 className="atlas-display">What the island keeps.</h1>
        <p className="atlas-lede">
          Nothing here is a score. Keepsakes are small things you pick up while walking; discoveries are moments the island notices you were there for;
          threads are light errands the people of the island mention in passing. In the world, the Journal (<kbd>J</kbd>) ticks them off as you go —
          this page is the whole field guide, readable without loading the scene.
        </p>
        {JOURNAL_DEMO && <DemoBand label={DEMO_LABEL}>{DEMO_NOTE}</DemoBand>}

        <section className="atlas-journal-section" aria-labelledby="journal-keepsakes">
          <h2 className="atlas-h2" id="journal-keepsakes">
            Keepsakes <span className="atlas-journal-count">{KEEPSAKES.length}</span>
          </h2>
          <ul className="atlas-journal-list">
            {KEEPSAKES.map((k) => (
              <li key={k.id} className="atlas-journal-item" id={k.id}>
                <svg className="atlas-journal-glyph" viewBox="0 0 10 10" aria-hidden="true">
                  <path d={keepsakeGlyphPath(k.glyph)} />
                </svg>
                <div>
                  <h3>{k.name}</h3>
                  <p className="atlas-journal-where">
                    {k.where} · {k.how}
                  </p>
                  <p>{k.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="atlas-journal-section" aria-labelledby="journal-discoveries">
          <h2 className="atlas-h2" id="journal-discoveries">
            Discoveries <span className="atlas-journal-count">{DISCOVERIES.length}</span>
          </h2>
          <ul className="atlas-journal-list atlas-journal-list-compact">
            {DISCOVERIES.map((d) => (
              <li key={d.id} className="atlas-journal-item" id={d.id}>
                <span className="atlas-journal-dot" aria-hidden="true" />
                <div>
                  <h3>{d.name}</h3>
                  <p className="atlas-journal-where">{d.where}</p>
                  <p>{d.note}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="atlas-journal-section" aria-labelledby="journal-threads">
          <h2 className="atlas-h2" id="journal-threads">
            Threads <span className="atlas-journal-count">{THREADS.length}</span>
          </h2>
          <ul className="atlas-journal-list">
            {THREADS.map((t) => (
              <li key={t.id} className="atlas-journal-item" id={t.id}>
                <span className="atlas-journal-dot" aria-hidden="true" />
                <div>
                  <h3>{t.title}</h3>
                  <p className="atlas-journal-where">From {t.giver}</p>
                  <p>{t.intro}</p>
                  <ol className="atlas-journal-steps">
                    {t.steps.map((s) => (
                      <li key={s.id}>{s.text}</li>
                    ))}
                  </ol>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <p className="atlas-case-find">
          The Journal opens in the world with <kbd>J</kbd> — or touch any waystone to open the travel map. <Link href="/v3/">Step into the island</Link>
        </p>
      </article>
    </AtlasSpread>
  );
}
