/**
 * Deploy base path. Empty at the site root (local dev, the tunnel preview); set
 * NEXT_PUBLIC_BASE_PATH=/pixelverse at build time for a GitHub Pages project site.
 * Next.js prefixes <Link> and /_next assets itself; public/ files referenced by
 * root-absolute path go through asset().
 */
export const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH ?? '').replace(/\/+$/, '');

/** Prefixes a root-absolute public asset path with the deploy base path. */
export function asset(path: string): string {
  return `${BASE_PATH}${path}`;
}
