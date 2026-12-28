import type { Metadata, Viewport } from 'next';
import './globals.css';
import { SITE, SITE_URL } from '@/content/site';
import { asset } from '@/content/paths';

const TITLE = 'PIXELVERSE — Every Adventure Tells a Story';
const DESCRIPTION =
  'PIXELVERSE is a handcrafted HD-2D interactive portfolio world: a small archipelago above a sea of clouds, built as a playable indie RPG.';

const OG_IMAGE = {
  url: `${SITE_URL}/atlas/og-card.png`,
  width: 1200,
  height: 630,
  alt: 'The PIXELVERSE Atlas — a parchment map room with the chart of the Close Archipelago',
};

const JSON_LD = SITE_URL
  ? JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebSite',
          '@id': `${SITE_URL}/#website`,
          name: SITE.name,
          url: `${SITE_URL}/`,
          description: SITE.description,
        },
        {
          '@type': 'Person',
          '@id': `${SITE_URL}/#person`,
          name: SITE.owner,
          url: `${SITE_URL}/`,
        },
      ],
    })
  : null;

const UNICODE_RANGE =
  'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD';

const fontFace = (family: string, file: string, weight: string, style = 'normal') =>
  `@font-face{font-family:'${family}';font-style:${style};font-weight:${weight};font-display:swap;src:url('${asset(`/fonts/${file}`)}') format('woff2');unicode-range:${UNICODE_RANGE};}`;

const FONT_FACES = [
  fontFace('Pixelify Sans', 'PixelifySans-latin.woff2', '400 700'),
  fontFace('Alegreya', 'Alegreya-latin.woff2', '400 700'),
  fontFace('Alegreya', 'Alegreya-latin-italic.woff2', '400', 'italic'),
  fontFace('Inter', 'Inter-latin.woff2', '400 600'),
  fontFace('JetBrains Mono', 'JetBrainsMono-latin.woff2', '400 600'),
].join('');

export const metadata: Metadata = {
  metadataBase: SITE_URL ? new URL(SITE_URL) : undefined,
  title: TITLE,
  description: DESCRIPTION,
  ...(SITE_URL
    ? {
        openGraph: {
          type: 'website',
          siteName: SITE.name,
          title: TITLE,
          description: DESCRIPTION,
          url: `${SITE_URL}/`,
          images: [OG_IMAGE],
        },
        twitter: {
          card: 'summary_large_image',
          title: TITLE,
          description: DESCRIPTION,
          images: [OG_IMAGE.url],
        },
      }
    : {}),
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#1B1F3B',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <style dangerouslySetInnerHTML={{ __html: FONT_FACES }} />
        {JSON_LD ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON_LD }} /> : null}
      </head>
      <body>{children}</body>
    </html>
  );
}
