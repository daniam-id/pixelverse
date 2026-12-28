import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/content/site';

export const dynamic = 'force-static';

const PATHS: { path: string; priority: number }[] = [
  { path: '/', priority: 1 },
  { path: '/v3/', priority: 0.9 },
  { path: '/atlas/', priority: 0.9 },
  { path: '/atlas/profile/', priority: 0.8 },
  { path: '/atlas/projects/', priority: 0.8 },
  { path: '/atlas/skills/', priority: 0.8 },
  { path: '/atlas/experience/', priority: 0.8 },
  { path: '/atlas/contact/', priority: 0.8 },
  { path: '/atlas/journal/', priority: 0.7 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  if (!SITE_URL) return [];
  return PATHS.map(({ path, priority }) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: 'monthly' as const,
    priority,
  }));
}
