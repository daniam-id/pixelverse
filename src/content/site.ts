/**
 * Site-wide identity shared by the Atlas (static pages) and the game.
 *
 * `SITE_URL` is optional: set NEXT_PUBLIC_SITE_URL at build time (e.g. the deployed
 * origin) and Open Graph cards get absolute URLs; without it the pages still carry
 * full title / description / type metadata.
 */
export const SITE = {
  name: 'PIXELVERSE',
  owner: 'Adam Dani',
  title: 'PIXELVERSE — Every Adventure Tells a Story',
  description:
    'PIXELVERSE is a handcrafted HD-2D interactive portfolio world: a small archipelago above a sea of clouds, built as a playable indie RPG.',
  tagline: 'Every adventure tells a story.',
} as const;

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? '').replace(/\/$/, '');

/** Shown wherever demonstration content stands in for real details. */
export const DEMO_LABEL = 'Demonstration content';
export const DEMO_NOTE =
  'Sample text and sample case studies stand in until the real details are supplied.';

/** Field journal sample flag: set false when the keepsakes, discoveries and threads are final. */
export const JOURNAL_DEMO = true;
