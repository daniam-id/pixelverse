/**
 * Discoveries — small moments tied to places and actions. No points, no grinding:
 * each one is a toast in the world and a line in the Journal and the Atlas field journal.
 */
export interface DiscoveryDef {
  id: string;
  name: string;
  /** One line of what happened, shown in the Journal. */
  note: string;
  /** Where it can be found — shown as a hint in the field journal. */
  where: string;
}

export const DISCOVERIES: DiscoveryDef[] = [
  { id: 'bell-at-dusk', name: 'Rang the village bell at dusk', note: 'The bell’s note hung in the cooling air and the lamps answered one by one.', where: 'Origin Village green, at dusk' },
  { id: 'lantern-tide', name: 'Watched the Lantern Tide', note: 'From the windmill to the shore, every window and lantern lit in a single wave.', where: 'Anywhere in the village at dusk' },
  { id: 'sky-garden', name: 'Found the sky-garden', note: 'Behind the waterfall, a quiet garden with one tree and a view of the cloud line.', where: 'Behind the Sanctuary waterfall' },
  { id: 'keeper-met', name: 'Met the Sanctuary Keeper', note: 'The Keeper keeps the runes and remembers the order the constellation was made in.', where: 'Skill Sanctuary' },
  { id: 'sanctuary-song', name: 'Listened to the Sanctuary’s song', note: 'Three crystals, played in the right order, hummed a chord the wind carried away.', where: 'The Keeper’s hut, Skill Sanctuary' },
  { id: 'constellation', name: 'Woke the constellation', note: 'Six runes lit and the stars above the altar joined into one figure.', where: 'Skill Sanctuary altar' },
  { id: 'kingdom-entered', name: 'Passed through the Kingdom gate', note: 'The Banner Wind swept the courtyard and every banner answered.', where: 'Project Kingdom gatehouse' },
  { id: 'pavilion-trio', name: 'Inspected all three pavilions', note: 'The map room, the light studio and the clockwork sky — three projects, one plan.', where: 'Project Kingdom courtyard' },
  { id: 'lookout', name: 'Reached the lookout', note: 'Journey Tower stands on its spire above the cloud sea, closer than it has ever looked.', where: 'Project Kingdom lookout' },
  { id: 'beacon-path', name: 'Found the beacon path', note: 'As the beacon swept past, a path of glowing stones appeared below the lookout.', where: 'Project Kingdom lookout, at night' },
  { id: 'night-stranger', name: 'Met the night stranger', note: 'A traveler who only visits after dark, and leaves a journal behind.', where: 'Origin Village overlook, at night' },
  { id: 'all-chests', name: 'Opened every chest', note: 'Five chests, five keepsakes — every corner of the island keeps something.', where: 'Every district' },
  { id: 'wayfarer', name: 'Took the fast way', note: 'A waystone answered, and the island folded to a single step.', where: 'Any waystone' },
  { id: 'music-box', name: 'Wound the music box', note: 'The Keeper’s music box played its tune to the end.', where: 'The Keeper’s hut, Skill Sanctuary' },
];

export const discoveryById = (id: string): DiscoveryDef | undefined => DISCOVERIES.find((d) => d.id === id);
