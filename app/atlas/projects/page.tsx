import type { Metadata } from 'next';
import Link from 'next/link';
import { PROJECTS } from '@/content/projects';
import { DEMO_LABEL, DEMO_NOTE, SITE_URL } from '@/content/site';
import { AtlasKicker, AtlasSpread, DemoBand } from '../_components/AtlasSpread';

export const metadata: Metadata = {
  title: 'Projects',
  description: 'Case studies from the three project pavilions of Project Kingdom: Atlas Engine, Lantern Forge and Star Orrery.',
  alternates: { canonical: `${SITE_URL}/atlas/projects/` },
  openGraph: { title: 'Projects · PIXELVERSE Atlas', description: 'Three case studies from the pavilions of Project Kingdom.' },
};

export default function ProjectsPage() {
  const demo = PROJECTS.some((p) => p.demonstration);
  return (
    <AtlasSpread active="projects">
      <article className="atlas-room">
        <AtlasKicker numeral="II">Projects</AtlasKicker>
        <h1 className="atlas-display">Three pavilions, three case studies.</h1>
        <p className="atlas-lede">
          In the Kingdom each project is a place you can walk into. Here is the same work in reading order: the problem, the approach, the
          outcome, and the shelf it stands on.
        </p>
        {demo && <DemoBand label={DEMO_LABEL}>{DEMO_NOTE}</DemoBand>}

        {PROJECTS.map((p) => (
          <article key={p.id} id={p.id} className="atlas-case" aria-labelledby={`${p.id}-name`}>
            <header className="atlas-case-head">
              <p className="atlas-case-order">
                {p.order} · {p.kind}
              </p>
              <h2 className="atlas-case-name" id={`${p.id}-name`}>
                {p.name}
              </h2>
              <p className="atlas-case-tagline">{p.tagline}</p>
            </header>
            <div className="atlas-case-body">
              <section>
                <h3>Overview</h3>
                <p>{p.overview}</p>
              </section>
              <section>
                <h3>Problem</h3>
                <p>{p.problem}</p>
              </section>
              <section>
                <h3>Solution</h3>
                <p>{p.solution}</p>
              </section>
              <section>
                <h3>Technologies</h3>
                <ul className="atlas-chips">
                  {p.technologies.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </section>
              <section>
                <h3>Outcomes</h3>
                <ul className="atlas-outcomes">
                  {p.outcomes.map((o) => (
                    <li key={o}>{o}</li>
                  ))}
                </ul>
              </section>
              <section>
                <h3>In the world</h3>
                <p className="atlas-case-media">{p.mediaCaption}</p>
                <p className="atlas-case-find">
                  Find it in Project Kingdom — the <strong>{p.name}</strong> pavilion. <Link href="/v3/?shot=kingdom">Open the Kingdom view</Link>
                </p>
              </section>
              <section>
                <h3>Links</h3>
                <ul className="atlas-links">
                  {p.links.map((l) => (
                    <li key={l.label}>
                      {l.href ? (
                        <a href={l.href}>{l.label}</a>
                      ) : (
                        <span className="atlas-link-pending">
                          {l.label} <em>— add a link in src/content/projects.ts</em>
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </article>
        ))}

        <p className="atlas-next">
          Next in the Atlas: <Link href="/atlas/skills/">Skills — the six runes of the Sanctuary</Link>
        </p>
      </article>
    </AtlasSpread>
  );
}
