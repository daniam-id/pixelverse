import type { Metadata } from 'next';
import { SITE, SITE_URL } from '@/content/site';

const OG_IMAGE = {
  url: `${SITE_URL}/atlas/og-card.png`,
  width: 1200,
  height: 630,
  alt: 'The PIXELVERSE Atlas — a parchment map room with the chart of the Close Archipelago',
};

/** Title, description, canonical, Open Graph and Twitter card for a non-Atlas route. */
export function pageMeta(title: string, description: string, path: string): Metadata {
  return {
    title,
    description,
    ...(SITE_URL
      ? {
          alternates: { canonical: `${SITE_URL}${path}` },
          openGraph: {
            type: 'website',
            siteName: SITE.name,
            title,
            description,
            url: `${SITE_URL}${path}`,
            images: [OG_IMAGE],
          },
          twitter: {
            card: 'summary_large_image',
            title,
            description,
            images: [OG_IMAGE.url],
          },
        }
      : {}),
  };
}
