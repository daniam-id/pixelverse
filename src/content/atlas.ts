/**
 * The Atlas index — the five rooms of the map room, shared by the static Atlas
 * pages (app/atlas) and the in-game Atlas overlay (M).
 */
export type AtlasSectionId = 'profile' | 'projects' | 'skills' | 'experience' | 'contact';
export type AtlasIconId = 'compass' | 'keepsake' | 'rune' | 'road' | 'seal';

export interface AtlasSectionDef {
  id: AtlasSectionId;
  numeral: string;
  label: string;
  href: string;
  title: string;
  blurb: string;
  icon: AtlasIconId;
}

export const ATLAS_HOME = '/atlas/';

export const ATLAS_SECTIONS: AtlasSectionDef[] = [
  {
    id: 'profile',
    numeral: 'I',
    label: 'Profile',
    href: '/atlas/profile/',
    title: 'Profile',
    blurb: 'Who Adam is and how he works, in a few short paragraphs.',
    icon: 'compass',
  },
  {
    id: 'projects',
    numeral: 'II',
    label: 'Projects',
    href: '/atlas/projects/',
    title: 'Projects',
    blurb: 'Case studies from the three project pavilions in the Kingdom.',
    icon: 'keepsake',
  },
  {
    id: 'skills',
    numeral: 'III',
    label: 'Skills',
    href: '/atlas/skills/',
    title: 'Skills',
    blurb: 'The six Sanctuary runes, and the craft each one stands for.',
    icon: 'rune',
  },
  {
    id: 'experience',
    numeral: 'IV',
    label: 'Experience',
    href: '/atlas/experience/',
    title: 'Experience',
    blurb: 'A short timeline of the road so far.',
    icon: 'road',
  },
  {
    id: 'contact',
    numeral: 'V',
    label: 'Contact',
    href: '/atlas/contact/',
    title: 'Contact',
    blurb: 'Where to write, and what to expect back.',
    icon: 'seal',
  },
];

export const atlasSection = (id: AtlasSectionId): AtlasSectionDef => {
  const found = ATLAS_SECTIONS.find((s) => s.id === id);
  if (!found) throw new Error(`Unknown Atlas section ${id}`);
  return found;
};
