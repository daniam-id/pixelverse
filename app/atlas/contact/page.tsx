import type { Metadata } from 'next';
import Link from 'next/link';
import { CONTACT } from '@/content/contact';
import { DEMO_LABEL, DEMO_NOTE, SITE, SITE_URL } from '@/content/site';
import { AtlasKicker, AtlasSpread, DemoBand } from '../_components/AtlasSpread';

export const metadata: Metadata = {
  title: 'Contact',
  description: 'Where to write to Adam — the contact room of the PIXELVERSE Atlas.',
  alternates: { canonical: `${SITE_URL}/atlas/contact/` },
  openGraph: { title: 'Contact · PIXELVERSE Atlas', description: 'Say hello.' },
};

export default function ContactPage() {
  return (
    <AtlasSpread active="contact">
      <article className="atlas-room">
        <AtlasKicker numeral="V">Contact</AtlasKicker>
        <h1 className="atlas-display">{CONTACT.headline}</h1>
        <p className="atlas-lede">{CONTACT.blurb}</p>
        {CONTACT.demonstration && <DemoBand label={DEMO_LABEL}>{DEMO_NOTE}</DemoBand>}

        <ul className="atlas-contact">
          {CONTACT.links.map((l) => (
            <li key={l.label}>
              <p className="atlas-contact-label">{l.label}</p>
              {l.href ? (
                <a className="atlas-contact-link" href={l.href}>
                  {l.detail}
                </a>
              ) : (
                <span className="atlas-contact-pending">{l.detail}</span>
              )}
              <p className="atlas-contact-note">{l.note}</p>
            </li>
          ))}
        </ul>

        <section className="atlas-note" aria-label="Before you write">
          <h2 className="atlas-h2">Before you write</h2>
          <p>
            If you are hiring or collaborating, the Projects room has the closest thing to a portfolio: three case studies, each one tied to
            the place in {SITE.name} where it lives.
          </p>
        </section>

        <p className="atlas-next">
          Back to the beginning: <Link href="/atlas/">the Atlas cover</Link>
        </p>
      </article>
    </AtlasSpread>
  );
}
