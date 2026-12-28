import type { Metadata } from 'next';
import Link from 'next/link';
import { PROFILE } from '@/content/profile';
import { DEMO_LABEL, DEMO_NOTE, SITE_URL } from '@/content/site';
import { AtlasKicker, AtlasSpread, DemoBand } from '../_components/AtlasSpread';

export const metadata: Metadata = {
  title: 'Profile',
  description: 'Who Adam is and how he works — the About room of the PIXELVERSE Atlas.',
  alternates: { canonical: `${SITE_URL}/atlas/profile/` },
  openGraph: { title: 'Profile · PIXELVERSE Atlas', description: 'Who Adam is and how he works.' },
};

export default function ProfilePage() {
  return (
    <AtlasSpread active="profile">
      <article className="atlas-room">
        <AtlasKicker numeral="I">Profile</AtlasKicker>
        <h1 className="atlas-display">{PROFILE.headline}</h1>
        <p className="atlas-byline">
          <span className="atlas-byline-name">{PROFILE.name}</span>
          <span className="atlas-byline-role">{PROFILE.role}</span>
        </p>
        {PROFILE.demonstration && <DemoBand label={DEMO_LABEL}>{DEMO_NOTE}</DemoBand>}

        <div className="atlas-prose">
          {PROFILE.intro.map((para) => (
            <p key={para.slice(0, 24)}>{para}</p>
          ))}
        </div>

        <section aria-labelledby="atlas-facts">
          <h2 className="atlas-h2" id="atlas-facts">
            At a glance
          </h2>
          <dl className="atlas-facts">
            {PROFILE.facts.map((f) => (
              <div key={f.label}>
                <dt>{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="atlas-keepsakes">
          <h2 className="atlas-h2" id="atlas-keepsakes">
            Keepsakes in the world
          </h2>
          <ul className="atlas-keepsakes">
            {PROFILE.keepsakes.map((k) => (
              <li key={k.id}>
                <p className="atlas-keepsake-name">
                  {k.name} <span className="atlas-keepsake-where">{k.where}</span>
                </p>
                <p>{k.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <p className="atlas-next">
          Next in the Atlas: <Link href="/atlas/projects/">Projects — the three case studies from the Kingdom pavilions</Link>
        </p>
      </article>
    </AtlasSpread>
  );
}
