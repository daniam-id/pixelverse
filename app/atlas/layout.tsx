import type { Metadata } from 'next';
import Link from 'next/link';
import './atlas.css';
import { SITE, SITE_URL } from '@/content/site';
import { ATLAS_SECTIONS } from '@/content/atlas';
import { ATLAS_SITE_NAME, atlasMeta } from './_components/atlasMeta';
import { asset } from '@/content/paths';

const layoutMeta = atlasMeta(
  `The Atlas — ${SITE.name}`,
  `${SITE.description} The Atlas is the quick-access map room: profile, projects, skills, experience and contact, readable in seconds.`,
  '/atlas/',
);

export const metadata: Metadata = {
  title: { default: `The Atlas — ${SITE.name}`, template: `%s · ${SITE.name} Atlas` },
  description: layoutMeta.description,
  applicationName: ATLAS_SITE_NAME,
  metadataBase: SITE_URL ? new URL(SITE_URL) : undefined,
  openGraph: layoutMeta.openGraph,
  twitter: layoutMeta.twitter,
};

export default function AtlasLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="atlas-root">
      <a className="atlas-skip" href="#atlas-main">
        Skip to content
      </a>
      <header className="atlas-top">
        <Link href="/atlas/" className="atlas-brand">
          <img src={asset('/assets/ui/mark.svg')} alt="" width={30} height={30} />
          <span className="atlas-brand-name">
            PIXELVERSE <em>Atlas</em>
          </span>
        </Link>
        <nav className="atlas-top-nav" aria-label="Atlas rooms — top bar">
          {ATLAS_SECTIONS.map((s) => (
            <Link key={s.id} href={s.href}>
              {s.label}
            </Link>
          ))}
          <Link href="/atlas/journal/">Field journal</Link>
        </nav>
        <Link href="/v3/" className="atlas-enter">
          Enter the world
        </Link>
      </header>
      {children}
      <footer className="atlas-foot">
        <p className="atlas-foot-rule" aria-hidden="true" />
        <p>
          The Atlas is the quiet door into {SITE.name}. The other door is the island itself —{' '}
          <Link href="/v3/">walk Origin Village, wake the Sanctuary, enter Project Kingdom</Link>. What the island keeps is written down in the{' '}
          <Link href="/atlas/journal/">field journal</Link>.
        </p>
        <p className="atlas-foot-meta">
          {SITE.name} · {SITE.owner} · built by hand, written once, read anywhere.
        </p>
      </footer>
    </div>
  );
}
