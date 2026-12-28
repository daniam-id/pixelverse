/**
 * Project Kingdom pavilion content.
 *
 * Every entry here is clearly marked demonstration content: sample copy that fills the
 * presentation system until real project notes are supplied. Swap the text, add `href`s to
 * the links, and set `demonstration: false` for a real case study.
 */

export interface ProjectLink {
  label: string;
  href?: string;
}

export interface ProjectDef {
  id: 'pavilion-atlas' | 'pavilion-forge' | 'pavilion-orrery';
  order: string;
  name: string;
  kind: string;
  tagline: string;
  overview: string;
  problem: string;
  solution: string;
  technologies: string[];
  outcomes: string[];
  mediaCaption: string;
  action: string;
  links: ProjectLink[];
  demonstration: boolean;
}

export const PROJECTS: ProjectDef[] = [
  {
    id: 'pavilion-atlas',
    order: 'Project I',
    name: 'Atlas Engine',
    kind: 'Map room',
    tagline: 'Every fact, one click from its place on the map.',
    overview:
      'Atlas Engine is the map room of the kingdom: a single place that keeps every note, landmark and source one click away. Open the atlas and the territory folds out in front of you — regions first, then the details that sit beneath them.',
    problem:
      'Notes, links and tools scatter across a dozen places. Finding a detail is hard; showing it to someone else is harder still, and the thread between a fact and where it lives is the first thing to disappear.',
    solution:
      'One layered map. Every entry is pinned to a place, every place opens its own notes, and the overview stays readable at a glance. Breadcrumbs keep the path back to a source, and the whole atlas works offline.',
    technologies: ['TypeScript', 'WebGL', 'Indexed search', 'Offline cache'],
    outcomes: [
      'Any entry is one click from its place on the map.',
      'The overview stays legible whether you show one region or the whole island.',
      'The atlas opens offline, from a cached copy of the last visit.',
    ],
    mediaCaption: 'The miniature unfolds on its pedestal as you approach — the map tower, the chart table and the floating isle.',
    action: 'Unfold the map',
    links: [{ label: 'Case study' }, { label: 'Source code' }],
    demonstration: true,
  },
  {
    id: 'pavilion-forge',
    order: 'Project II',
    name: 'Lantern Forge',
    kind: 'Light studio',
    tagline: 'A warm light for the dusk — forged from shaders and sparks.',
    overview:
      'Lantern Forge is where the kingdom’s light is made: shaders, particles and a little restraint pooled into a single lantern. Step up to the anvil and the forge answers — sparks lift, the coals flare, and the lantern warms the courtyard.',
    problem:
      'Small interfaces often feel cold at the edges: sudden light, hard cuts, no time to breathe. Hand-made warmth is easy to admire and hard to keep consistent from screen to screen.',
    solution:
      'A small kit of hand-tuned light: one flame, one glow, one spark burst, each with its own easing and colour ramp. Every piece is a parameter, so the whole village can light up from the same source.',
    technologies: ['GLSL shaders', 'Particles', 'Colour ramps', 'Motion'],
    outcomes: [
      'The forge lights at dusk, and every spark answers the bellows.',
      'One lighting kit drives every lantern in the village.',
      'Flames and glows fade gently instead of cutting out.',
    ],
    mediaCaption: 'The miniature forge: coals in the hearth, embers up the chimney, and the lantern that carries the light into the village.',
    action: 'Strike the forge',
    links: [{ label: 'Case study' }, { label: 'Source code' }],
    demonstration: true,
  },
  {
    id: 'pavilion-orrery',
    order: 'Project III',
    name: 'Star Orrery',
    kind: 'Clockwork sky',
    tagline: 'A model of the night sky that turns slowly enough to watch.',
    overview:
      'The Star Orrery is a brass model of the sky: orbits, timing, and the quiet pleasure of watching things line up. Step close and the rings wake, planets take their places, and the stars answer.',
    problem:
      'Schedules and cycles are hard to picture. A list of times says little about how a plan unfolds, where it overlaps, or when a quiet week is coming.',
    solution:
      'A model that moves at the pace of the plan. Rings turn at their own speeds, planets follow their orbits, and when the clock says so everything lines up in a single, readable moment.',
    technologies: ['Procedural geometry', 'Timeline', 'Canvas 2D', 'Accessibility'],
    outcomes: [
      'Planets and rings align when the plan says they should.',
      'A week, a season or a release cycle reads as a shape you can watch.',
      'The model can pause, slow down and be read without motion.',
    ],
    mediaCaption: 'The miniature orrery: a brass sun, four rings and five worlds, each turning at its own pace.',
    action: 'Align the stars',
    links: [{ label: 'Case study' }, { label: 'Source code' }],
    demonstration: true,
  },
];

export function getProject(id: string | null | undefined): ProjectDef | null {
  if (!id) return null;
  return PROJECTS.find((p) => p.id === id) ?? null;
}

export const DEMO_NOTE = 'Demonstration case study — sample content until the real project notes are added.';
