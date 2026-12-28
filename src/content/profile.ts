/**
 * Atlas — Profile (About).
 *
 * Demonstration content: replace with Adam's own words. Set `demonstration: false`
 * once every line is authentic; the "Demonstration content" band disappears with it.
 */
export interface ProfileFact {
  label: string;
  value: string;
}

export interface Keepsake {
  id: string;
  name: string;
  where: string;
  body: string;
}

export interface ProfileDef {
  demonstration: boolean;
  name: string;
  role: string;
  headline: string;
  intro: string[];
  facts: ProfileFact[];
  keepsakes: Keepsake[];
}

export const PROFILE: ProfileDef = {
  demonstration: true,
  name: 'Adam Dani',
  role: 'Design-minded builder',
  headline: 'A portfolio you can walk through.',
  intro: [
    'This is sample copy, written to show the shape of the About section: a few short paragraphs that say who you are, how you work, and what you want a visitor to leave with. Replace it with your own words in src/content/profile.ts and both the village and this page change together.',
    'The Origin Village keeps the long version — the Elder, the memory wall and the keepsakes you pick up on the way. The Atlas keeps the short one: the version a visitor can read in thirty seconds, on any device, without waiting for a scene to load.',
    'What the two share is the way they were made: the world is the argument. Every place in it shows a piece of the work rather than describing it, and every fact on this page is written once in a typed file and read wherever it belongs.',
  ],
  facts: [
    { label: 'Role', value: 'Design-minded builder' },
    { label: 'Working on', value: 'Interactive worlds, tools and interfaces' },
    { label: 'Based', value: 'Add your city in src/content/profile.ts' },
    { label: 'Open to', value: 'Collaborations and interesting problems' },
  ],
  keepsakes: [
    {
      id: 'keeper-bell',
      name: 'Village Bell Clapper',
      where: 'Origin Village green',
      body: 'The clapper that rings the village bell at dusk. It is the first thing a visitor can pick up, and the first proof that a place in this world answers back.',
    },
    {
      id: 'rune-keepsake',
      name: 'Rune of Light',
      where: 'Skill Sanctuary altar',
      body: 'One of six runes waiting on the terrace. Touching the first one wakes the constellation above the altar and starts the Sanctuary\'s song.',
    },
    {
      id: 'banner-keepsake',
      name: 'Kingdom Banner',
      where: 'Project Kingdom terrace',
      body: 'A banner from the terrace that lifts with the Banner Wind when you first walk through the gatehouse.',
    },
  ],
};
