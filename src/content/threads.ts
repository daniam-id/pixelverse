/**
 * Threads — light quests from the people of the island. They update as you explore and
 * never gate content or fail: each step is a fact about the world, read from the same
 * runtime the scene writes to.
 */
export interface ThreadStepDef {
  id: string;
  text: string;
}

export interface ThreadDef {
  id: string;
  title: string;
  giver: string;
  intro: string;
  steps: ThreadStepDef[];
}

export const THREADS: ThreadDef[] = [
  {
    id: 'find-keeper',
    title: 'Find the Keeper',
    giver: 'Village Elder',
    intro: 'The Elder says the Keeper of the Sanctuary has been quiet lately. Climb the cliff stair and see how the runes are doing.',
    steps: [
      { id: 'talk-elder', text: 'Talk to the Village Elder on the green' },
      { id: 'talk-keeper', text: 'Climb to the Skill Sanctuary and talk to the Keeper' },
    ],
  },
  {
    id: 'wake-sanctuary',
    title: 'Wake the Sanctuary',
    giver: 'Sanctuary Keeper',
    intro: 'Six runes ring the altar. Touch them and the constellation above the terrace remembers its shape.',
    steps: [
      { id: 'light-three', text: 'Light three runes on the terrace' },
      { id: 'light-six', text: 'Light all six runes and wake the constellation' },
    ],
  },
  {
    id: 'keepers-song',
    title: 'The Keeper’s Song',
    giver: 'Sanctuary Keeper',
    intro: 'Three crystals stand behind the Keeper’s hut. They hum in a chord when they are touched in the right order — the Keeper will not say which.',
    steps: [
      { id: 'find-crystals', text: 'Find the three crystals behind the Keeper’s hut' },
      { id: 'solve-song', text: 'Play them in the right order' },
    ],
  },
  {
    id: 'kingdom-built',
    title: 'See what the Kingdom has built',
    giver: 'Kingdom Herald',
    intro: 'The Herald at the gatehouse says the three pavilions in the courtyard each hold a project. Walk in and look at all three.',
    steps: [
      { id: 'enter-kingdom', text: 'Pass through the Kingdom gatehouse' },
      { id: 'inspect-one', text: 'Inspect a project pavilion' },
      { id: 'inspect-three', text: 'Inspect all three pavilions' },
    ],
  },
];

/** The facts about the world that thread progress is read from. */
export interface JournalState {
  metElder: boolean;
  metKeeper: boolean;
  runesLit: number;
  sanctuaryWoken: boolean;
  crystalFound: boolean;
  crystalSolved: boolean;
  kingdomEntered: boolean;
  pavilionsInspected: number;
}

export interface ThreadProgress {
  done: boolean;
  steps: { id: string; text: string; done: boolean }[];
  doneCount: number;
}

export function threadProgress(thread: ThreadDef, s: JournalState): ThreadProgress {
  const check: Record<string, boolean> = {
    'talk-elder': s.metElder,
    'talk-keeper': s.metKeeper,
    'light-three': s.runesLit >= 3,
    'light-six': s.sanctuaryWoken,
    'find-crystals': s.crystalFound,
    'solve-song': s.crystalSolved,
    'enter-kingdom': s.kingdomEntered,
    'inspect-one': s.pavilionsInspected >= 1,
    'inspect-three': s.pavilionsInspected >= 3,
  };
  const steps = thread.steps.map((st) => ({ ...st, done: check[st.id] ?? false }));
  const doneCount = steps.filter((st) => st.done).length;
  return { done: doneCount === steps.length, steps, doneCount };
}

export const threadById = (id: string): ThreadDef | undefined => THREADS.find((t) => t.id === id);
