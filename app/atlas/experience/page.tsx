import type { Metadata } from 'next';
import Link from 'next/link';
import { EXPERIENCE, EXPERIENCE_DEMO } from '@/content/experience';
import { DEMO_LABEL, DEMO_NOTE, SITE_URL } from '@/content/site';
import { AtlasKicker, AtlasSpread, DemoBand } from '../_components/AtlasSpread';

export const metadata: Metadata = {
  title: 'Experience',
  description: 'A short timeline of the road so far — the experience room of the PIXELVERSE Atlas.',
  alternates: { canonical: `${SITE_URL}/atlas/experience/` },
  openGraph: { title: 'Experience · PIXELVERSE Atlas', description: 'A short timeline of the road so far.' },
};

export default function ExperiencePage() {
  return (
    <AtlasSpread active="experience">
      <article className="atlas-room">
        <AtlasKicker numeral="IV">Experience</AtlasKicker>
        <h1 className="atlas-display">The road so far.</h1>
        <p className="atlas-lede">Short entries, newest first. Each one says what the work was and what came of it.</p>
        {EXPERIENCE_DEMO && <DemoBand label={DEMO_LABEL}>{DEMO_NOTE}</DemoBand>}

        <ol className="atlas-timeline">
          {EXPERIENCE.map((e) => (
            <li key={e.id}>
              <p className="atlas-timeline-period">{e.period}</p>
              <div className="atlas-timeline-body">
                <p className="atlas-timeline-role">
                  {e.role} <span className="atlas-timeline-org">{e.org}</span>
                </p>
                <p>{e.summary}</p>
                <ul className="atlas-outcomes">
                  {e.highlights.map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ol>

        <p className="atlas-next">
          Next in the Atlas: <Link href="/atlas/contact/">Contact — say hello</Link>
        </p>
      </article>
    </AtlasSpread>
  );
}
