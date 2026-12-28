/**
 * Keepsakes — the small portfolio artifacts a visitor picks up while exploring.
 *
 * No weight, no slots, no management: each one is a readable entry in the Journal and
 * on the Atlas field-journal page. `glyph` names a pixel glyph from src/content/glyphPaths.ts.
 */
export interface KeepsakeDef {
  id: string;
  name: string;
  /** Where in the world it is found. */
  where: string;
  /** How it is earned, in one line (shown in the field journal). */
  how: string;
  body: string;
  glyph: string;
}

export const KEEPSAKES: KeepsakeDef[] = [
  {
    id: 'bell-clapper',
    name: 'Village Bell Clapper',
    where: 'Origin Village overlook',
    how: 'Open the chest above the cloud sea',
    body: 'The clapper that rings the village bell at dusk. It is the first thing a visitor can carry, and the first proof that a place in this world answers back.',
    glyph: 'compass',
  },
  {
    id: 'rune-light',
    name: 'Rune of Light',
    where: 'Skill Sanctuary altar',
    how: 'Touch the first rune stone',
    body: 'One of six runes waiting on the terrace. Touching the first one wakes the constellation above the altar and starts the Sanctuary’s song.',
    glyph: 'rune-light',
  },
  {
    id: 'keeper-lens',
    name: 'Keeper’s Lens',
    where: 'Skill Sanctuary, behind the Keeper’s hut',
    how: 'Open the chest by the spring',
    body: 'A small brass lens the Keeper uses to read the runes up close. Hold it to the light and the terrace’s carving looks freshly cut.',
    glyph: 'rune',
  },
  {
    id: 'kingdom-banner',
    name: 'Kingdom Banner',
    where: 'Project Kingdom courtyard',
    how: 'Open the chest beside the gatehouse',
    body: 'A banner from the terrace that lifts with the Banner Wind when you first walk through the gatehouse.',
    glyph: 'keepsake',
  },
  {
    id: 'gorge-stone',
    name: 'Gorge Stone',
    where: 'The gorge bridge',
    how: 'Open the chest at the bridge’s south post',
    body: 'A smooth stone from the bottom of the gorge, worn round by wind that never reaches the bottom. It is heavier than it looks.',
    glyph: 'seal',
  },
  {
    id: 'cloud-feather',
    name: 'Cloud Feather',
    where: 'The sky-garden behind the waterfall',
    how: 'Find the hidden garden',
    body: 'A feather that fell from a bird circling above the cloud line. It weighs nothing at all, and it is the only proof the garden exists.',
    glyph: 'road',
  },
  {
    id: 'project-blueprint',
    name: 'Project Blueprint',
    where: 'Project Kingdom pavilions',
    how: 'Inspect all three project pavilions',
    body: 'Three sheets folded into one: the map room, the light studio and the clockwork sky. Each pavilion keeps its own copy; together they read as a single plan.',
    glyph: 'keepsake',
  },
  {
    id: 'travelers-journal',
    name: 'Traveler’s Journal',
    where: 'Origin Village overlook, after dark',
    how: 'Talk to the stranger who only visits at night',
    body: 'A half-filled journal left by someone who walked the island before you. The last written line reads: “the beacon shows the way to those who wait for it.”',
    glyph: 'rune',
  },
  {
    id: 'star-chart',
    name: 'Star Chart',
    where: 'Project Kingdom lookout',
    how: 'Stand at the lookout as the beacon sweeps past at night',
    body: 'A chart of the night sky over Journey Tower, drawn from the lookout. The glowing stones on the path below match the chart’s brightest marks.',
    glyph: 'compass',
  },
  {
    id: 'lantern-wick',
    name: 'Lantern Wick',
    where: 'Origin Village',
    how: 'Watch the Lantern Tide at dusk',
    body: 'A spare wick from the first lantern the tide lights. It still smells of warm oil and the last hour of daylight.',
    glyph: 'rune-light',
  },
];

export const keepsakeById = (id: string): KeepsakeDef | undefined => KEEPSAKES.find((k) => k.id === id);
