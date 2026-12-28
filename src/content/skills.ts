/**
 * The six Sanctuary runes and the skills they stand for.
 *
 * This file is the single source of truth: the game builds SANCTUARY_RUNES from it
 * (src/game/world/sanctuary/layout.ts) and the Atlas reads the same entries, so a
 * skill is described once.
 */
export type RuneId = 'rune-light' | 'rune-motion' | 'rune-sound' | 'rune-weather' | 'rune-making' | 'rune-gravity';

export interface SkillDef {
  id: RuneId;
  /** Rune name as it appears beside the stone in the Sanctuary. */
  name: string;
  /** The effect the rune demonstrates. */
  skill: string;
  /** Interaction prompt in the game. */
  label: string;
  /** Sanctuary dialogue and Atlas entry. */
  body: string;
  /** How the skill is practised — shown in the Atlas only. */
  craft: string;
  tools: string[];
  /** Rune glyph index in the Sanctuary rune atlas. */
  glyph: number;
}

/** Demonstration content: the six runes are sample copy until Adam's real skills land. Set false when they are real. */
export const SKILLS_DEMO = true;

export const SKILLS: SkillDef[] = [
  {
    id: 'rune-light',
    name: 'Rune of Light',
    skill: 'Light-bending prism',
    label: 'Touch the Rune of Light',
    body: 'A prism turns one lantern beam into a fan of colour. The Sanctuary keeps it as a reminder that the same fact can be shown in many lights.',
    craft: 'Shaders, colour grading and lighting that keep a scene legible in every zone.',
    tools: ['GLSL', 'Post-processing', 'Colour systems'],
    glyph: 0,
  },
  {
    id: 'rune-motion',
    name: 'Rune of Motion',
    skill: 'Orbiting stones',
    label: 'Touch the Rune of Motion',
    body: 'Five stones circle a quiet core, each on its own path. Motion here is not haste — it is balance.',
    craft: 'Camera, animation and state machines where nothing stutters and nothing overshoots.',
    tools: ['Canvas', 'Timelines', 'Camera rigs'],
    glyph: 1,
  },
  {
    id: 'rune-sound',
    name: 'Rune of Sound',
    skill: 'Singing crystals',
    label: 'Touch the Rune of Sound',
    body: 'Three crystals hum in a chord that changes with the wind. Listen closely and the Sanctuary answers.',
    craft: 'Audio synthesised in the browser: adaptive themes, ambience and cues with no sample files.',
    tools: ['Web Audio', 'Synthesis', 'Adaptive scores'],
    glyph: 2,
  },
  {
    id: 'rune-weather',
    name: 'Rune of Weather',
    skill: 'Weather bubble',
    label: 'Touch the Rune of Weather',
    body: 'A small rain cloud drifts inside a glass bubble. The Keeper says it has been drizzling there since the island first rose.',
    craft: 'Procedural atmosphere — sky, fog, drifting cloud banks and weather that reads without a photograph.',
    tools: ['Procedural art', 'Particles', 'Sky models'],
    glyph: 3,
  },
  {
    id: 'rune-making',
    name: 'Rune of Making',
    skill: 'Self-assembling golem',
    label: 'Touch the Rune of Making',
    body: 'Loose stones remember the shape of a helper and gather into it. When the work is done they rest again.',
    craft: 'Systems that assemble themselves from small typed parts, and stay easy to change.',
    tools: ['TypeScript', 'Design systems', 'Tooling'],
    glyph: 4,
  },
  {
    id: 'rune-gravity',
    name: 'Rune of Gravity',
    skill: 'Gravity well',
    label: 'Touch the Rune of Gravity',
    body: 'A dark pearl pulls a ring of motes into a slow spiral. Nothing falls in; everything finds its orbit.',
    craft: 'State, movement and interaction physics that feel inevitable rather than enforced.',
    tools: ['Interaction design', 'Kinematics', 'Accessibility'],
    glyph: 5,
  },
];

export const skillById = (id: RuneId): SkillDef => {
  const found = SKILLS.find((s) => s.id === id);
  if (!found) throw new Error(`Unknown rune ${id}`);
  return found;
};

export interface SkillGroupDef {
  id: string;
  title: string;
  blurb: string;
  runes: RuneId[];
}

/** Skills grouped for the Atlas. Every rune appears exactly once. */
export const SKILL_GROUPS: SkillGroupDef[] = [
  {
    id: 'craft',
    title: 'Craft of the surface',
    blurb: 'How a thing looks, moves and sounds when someone is standing in front of it.',
    runes: ['rune-light', 'rune-motion', 'rune-weather'],
  },
  {
    id: 'systems',
    title: 'Craft of the making',
    blurb: 'How it is put together so it can be changed without breaking what came before.',
    runes: ['rune-making', 'rune-gravity', 'rune-sound'],
  },
];
