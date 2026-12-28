import type { Metadata } from 'next';
import Link from 'next/link';
import { SKILLS, SKILL_GROUPS, skillById } from '@/content/skills';
import { DEMO_LABEL, DEMO_NOTE, SITE_URL } from '@/content/site';
import { RuneGlyph } from '../_components/AtlasGlyph';
import { AtlasKicker, AtlasSpread, DemoBand } from '../_components/AtlasSpread';

export const metadata: Metadata = {
  title: 'Skills',
  description: 'The six Sanctuary runes of PIXELVERSE — light, motion, sound, weather, making and gravity — and the craft each one stands for.',
  alternates: { canonical: `${SITE_URL}/atlas/skills/` },
  openGraph: { title: 'Skills · PIXELVERSE Atlas', description: 'Six runes, six crafts — the Sanctuary of PIXELVERSE.' },
};

export default function SkillsPage() {
  return (
    <AtlasSpread active="skills">
      <article className="atlas-room">
        <AtlasKicker numeral="III">Skills</AtlasKicker>
        <h1 className="atlas-display">Six runes, six crafts.</h1>
        <p className="atlas-lede">
          In the Skill Sanctuary each skill is a living effect on a rune stone. Here are the same six, grouped, with the craft each one
          stands for. The icons are the runes themselves.
        </p>
        <DemoBand label={DEMO_LABEL}>{DEMO_NOTE}</DemoBand>

        {SKILL_GROUPS.map((group) => (
          <section key={group.id} className="atlas-skill-group" aria-labelledby={`group-${group.id}`}>
            <header>
              <h2 className="atlas-h2" id={`group-${group.id}`}>
                {group.title}
              </h2>
              <p className="atlas-group-blurb">{group.blurb}</p>
            </header>
            <ul className="atlas-skills">
              {group.runes.map((id) => {
                const s = skillById(id);
                return (
                  <li key={s.id} className="atlas-skill">
                    <span className="atlas-skill-glyph" aria-hidden="true">
                      <RuneGlyph rune={s.id} size={34} />
                    </span>
                    <div className="atlas-skill-body">
                      <p className="atlas-skill-name">
                        {s.name} <span className="atlas-skill-effect">{s.skill}</span>
                      </p>
                      <p className="atlas-skill-text">{s.body}</p>
                      <p className="atlas-skill-craft">{s.craft}</p>
                      <ul className="atlas-chips" aria-label={`Tools for ${s.name}`}>
                        {s.tools.map((t) => (
                          <li key={t}>{t}</li>
                        ))}
                      </ul>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}

        <p className="atlas-note-line">
          All six runes, on one terrace: <Link href="/v3/?shot=sanctuary">open the Sanctuary view</Link>. {SKILLS.length} runes, one altitude, one
          constellation to wake.
        </p>
        <p className="atlas-next">
          Next in the Atlas: <Link href="/atlas/experience/">Experience — the road so far</Link>
        </p>
      </article>
    </AtlasSpread>
  );
}
