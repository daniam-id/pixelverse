import type { Metadata } from 'next';
import { SITE, SITE_URL } from '@/content/site';

/** Open Graph card shared by every Atlas room (a 1200 × 630 capture of the cover). */
export const OG_IMAGE = {
  url: `${SITE_URL}/atlas/og-card.png`,
  width: 1200,
  height: 630,
  alt: 'The PIXELVERSE Atlas — a parchment map room with the chart of the Close Archipelago',
};

export const ATLAS_SITE_NAME = `${SITE.name} Atlas`;

/** Title, description, canonical, Open Graph and Twitter card for one Atlas room. */
export function atlasMeta(title: string, description: string, path: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: `${SITE_URL}${path}` },
    openGraph: {
      type: 'website',
      siteName: ATLAS_SITE_NAME,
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
  };
}
