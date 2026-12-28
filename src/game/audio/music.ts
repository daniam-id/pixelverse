import { applyBiquad, biquadCoefficients } from './dsp';
import { clamp, createRng, humanize, isInDMajor, midiToFreq, noteToMidi, webAudioQ } from './theory';
import type {
  AudioBufferLike,
  AudioContextLike,
  AudioNodeLike,
  GainNodeLike,
} from './types';

export const ORIGIN_VILLAGE_BPM = 84;
export const BEATS_PER_BAR = 4;
export const ORIGIN_VILLAGE_BARS = 16;
export const ORIGIN_VILLAGE_LOOP_SECONDS = (ORIGIN_VILLAGE_BARS * BEATS_PER_BAR * 60) / ORIGIN_VILLAGE_BPM;

export interface ChordDef {
  name: string;
  tones: number[];
  arpTones: number[];
  padVoicing: number[];
  bassRoot: number;
  bassFifth: number;
}

const chord = (
  name: string,
  tones: number[],
  arp: string[],
  pad: string[],
  bassRoot: string,
  bassFifth: string,
): ChordDef => ({
  name,
  tones,
  arpTones: arp.map(noteToMidi),
  padVoicing: pad.map(noteToMidi),
  bassRoot: noteToMidi(bassRoot),
  bassFifth: noteToMidi(bassFifth),
});

export const CHORDS: Record<string, ChordDef> = {
  Dmaj9: chord(
    'Dmaj9',
    [2, 6, 9, 1, 4],
    ['D3', 'A3', 'C#4', 'E4', 'F#4', 'A4', 'C#5', 'E5'],
    ['D3', 'A3', 'E4', 'C#5'],
    'D2',
    'A2',
  ),
  Bm7: chord(
    'Bm7',
    [11, 2, 6, 9],
    ['B2', 'F#3', 'A3', 'D4', 'F#4', 'A4', 'D5', 'F#5'],
    ['B2', 'F#3', 'D4', 'A4'],
    'B2',
    'F#3',
  ),
  Gmaj7: chord(
    'Gmaj7',
    [7, 11, 2, 6],
    ['G2', 'D3', 'F#3', 'B3', 'D4', 'F#4', 'B4', 'D5'],
    ['G2', 'D3', 'B3', 'F#4'],
    'G2',
    'D3',
  ),
  A6: chord(
    'A6',
    [9, 1, 4, 6],
    ['A2', 'E3', 'F#3', 'C#4', 'E4', 'F#4', 'C#5', 'E5'],
    ['A2', 'E3', 'C#4', 'F#4'],
    'A2',
    'E3',
  ),
  'F#m7': chord(
    'F#m7',
    [6, 9, 1, 4],
    ['F#2', 'C#3', 'E3', 'A3', 'C#4', 'E4', 'A4', 'C#5'],
    ['F#2', 'C#3', 'A3', 'E4'],
    'F#2',
    'C#3',
  ),
  Em9: chord(
    'Em9',
    [4, 7, 11, 2, 6],
    ['E2', 'B2', 'D3', 'F#3', 'G3', 'B3', 'D4', 'F#4'],
    ['E2', 'B2', 'G3', 'D4'],
    'E2',
    'B2',
  ),
  A7sus4: chord(
    'A7sus4',
    [9, 2, 4, 7],
    ['A2', 'E3', 'G3', 'D4', 'E4', 'G4', 'D5', 'E5'],
    ['A2', 'E3', 'G3', 'D4'],
    'A2',
    'E3',
  ),
  'Dmaj9/F#': chord(
    'Dmaj9/F#',
    [2, 6, 9, 1, 4],
    ['F#2', 'D3', 'A3', 'C#4', 'E4', 'F#4', 'A4', 'C#5'],
    ['F#2', 'D3', 'A3', 'E4'],
    'F#2',
    'C#3',
  ),
};

export const ORIGIN_VILLAGE_PROGRESSION: string[] = [
  'Dmaj9',
  'Bm7',
  'Gmaj7',
  'A6',
  'F#m7',
  'Bm7',
  'Em9',
  'A7sus4',
  'Gmaj7',
  'A6',
  'F#m7',
  'Bm7',
  'Em9',
  'A7sus4',
  'Dmaj9/F#',
  'A7sus4',
];

export interface MelodyNote {
  bar: number;
  beat: number;
  duration: number;
  midi: number;
  velocity: number;
}

const melody = (
  bar: number,
  entries: [beat: number, duration: number, note: string, velocity: number][],
): MelodyNote[] => entries.map(([beat, duration, note, velocity]) => ({ bar, beat, duration, midi: noteToMidi(note), velocity }));

export const ORIGIN_VILLAGE_MELODY: MelodyNote[] = [
  ...melody(1, [
    [0, 1.5, 'A4', 0.62],
    [1.5, 0.5, 'B4', 0.58],
    [2, 1, 'D5', 0.66],
    [3, 1, 'E5', 0.7],
  ]),
  ...melody(2, [
    [0, 1.5, 'F#5', 0.72],
    [1.5, 0.5, 'E5', 0.62],
    [2, 1, 'D5', 0.66],
    [3, 1, 'B4', 0.6],
  ]),
  ...melody(3, [
    [0, 1, 'B4', 0.6],
    [1, 1, 'D5', 0.64],
    [2, 1.5, 'F#5', 0.7],
    [3.5, 0.5, 'E5', 0.58],
  ]),
  ...melody(4, [
    [0, 1.5, 'E5', 0.68],
    [1.5, 0.5, 'C#5', 0.58],
    [2, 1, 'E5', 0.64],
    [3, 1, 'F#5', 0.68],
  ]),
  ...melody(5, [
    [0, 1, 'A4', 0.6],
    [1, 1, 'C#5', 0.64],
    [2, 1, 'E5', 0.68],
    [3, 1, 'C#5', 0.6],
  ]),
  ...melody(6, [
    [0, 1.5, 'D5', 0.68],
    [1.5, 0.5, 'C#5', 0.58],
    [2, 1, 'B4', 0.62],
    [3, 1, 'A4', 0.56],
  ]),
  ...melody(7, [
    [0, 1, 'B4', 0.6],
    [1, 1, 'D5', 0.64],
    [2, 1, 'E5', 0.68],
    [3, 1, 'F#5', 0.72],
  ]),
  ...melody(8, [
    [0, 1.5, 'E5', 0.68],
    [1.5, 0.5, 'D5', 0.58],
    [2, 2, 'E5', 0.64],
  ]),
  ...melody(9, [
    [0, 1, 'D5', 0.68],
    [1, 1, 'F#5', 0.72],
    [2, 1, 'G5', 0.76],
    [3, 1, 'F#5', 0.68],
  ]),
  ...melody(10, [
    [0, 1, 'E5', 0.68],
    [1, 1, 'F#5', 0.72],
    [2, 1, 'E5', 0.68],
    [3, 1, 'C#5', 0.62],
  ]),
  ...melody(11, [
    [0, 1, 'A4', 0.62],
    [1, 1, 'C#5', 0.66],
    [2, 1.5, 'F#5', 0.74],
    [3.5, 0.5, 'E5', 0.62],
  ]),
  ...melody(12, [
    [0, 1, 'D5', 0.68],
    [1, 1, 'F#5', 0.72],
    [2, 1, 'A5', 0.78],
    [3, 1, 'F#5', 0.7],
  ]),
  ...melody(13, [
    [0, 1, 'G5', 0.74],
    [1, 1, 'F#5', 0.7],
    [2, 1, 'E5', 0.68],
    [3, 1, 'D5', 0.64],
  ]),
  ...melody(14, [
    [0, 1.5, 'E5', 0.7],
    [1.5, 0.5, 'D5', 0.6],
    [2, 1, 'E5', 0.68],
    [3, 1, 'G5', 0.72],
  ]),
  ...melody(15, [
    [0, 1.5, 'F#5', 0.74],
    [1.5, 0.5, 'E5', 0.64],
    [2, 1, 'D5', 0.68],
    [3, 1, 'A4', 0.6],
  ]),
  ...melody(16, [
    [0, 1, 'B4', 0.62],
    [1, 1, 'D5', 0.66],
    [2, 2, 'E5', 0.68],
  ]),
];

export type InstrumentId =
  | 'harp'
  | 'harpHigh'
  | 'flute'
  | 'pad'
  | 'bass'
  | 'shaker'
  | 'frameDrum'
  | 'sparkle';

export interface ScoreEvent {
  instrument: InstrumentId;
  time: number;
  duration: number;
  velocity: number;
  pan: number;
  midi?: number;
  midis?: number[];
  variant?: number;
}

export interface Score {
  theme: 'origin-village' | 'sanctuary' | 'kingdom';
  bpm: number;
  beatsPerBar: number;
  bars: number;
  loopDuration: number;
  events: ScoreEvent[];
}

export const MUSIC_MIX = {
  master: 0.8,
  musicBus: 0.7,
  ambientBus: 0.5,
  sfxBus: 0.8,
  reverbReturn: 1.0,
  reverbSend: { ambient: 0.25, sfx: 0.18 },
  delayTime: 0.536,
  delayFeedback: 0.32,
  delayTone: 2400,
  compressor: { threshold: -10, knee: 12, ratio: 3, attack: 0.006, release: 0.22 },
  instruments: {
    harp: 1.0,
    harpHigh: 1.0,
    flute: 0.3,
    pad: 0.48,
    bass: 0.24,
    shaker: 1.0,
    frameDrum: 0.85,
    sparkle: 1.0,
  },
  sends: {
    harp: { reverb: 0.32, delay: 0.16 },
    harpHigh: { reverb: 0.4, delay: 0.28 },
    flute: { reverb: 0.38, delay: 0.2 },
    pad: { reverb: 0.3, delay: 0 },
    bass: { reverb: 0.04, delay: 0 },
    shaker: { reverb: 0.12, delay: 0 },
    frameDrum: { reverb: 0.14, delay: 0 },
    sparkle: { reverb: 0.5, delay: 0.35 },
  },
} as const;

/** How each instrument's bus moves as night falls (1 = unchanged). */
export const NIGHT_INSTRUMENT_FACTOR: Record<InstrumentId, number> = {
  harp: 0.9,
  harpHigh: 1.22,
  flute: 0.42,
  pad: 1.38,
  bass: 1.0,
  shaker: 0.32,
  frameDrum: 0.55,
  sparkle: 1.35,
};

const HARP_A1 = [0, 1, 2, 3, 4, 5, 4, 2];
const HARP_A2 = [0, 2, 1, 3, 4, 6, 5, 3];
const HARP_B1 = [0, 2, 3, 4, 5, 6, 7, 6];
const HARP_B2 = [0, 1, 3, 4, 5, 6, 5, 3];
const SHAKER_A = [0.3, 0.58, 0.28, 0.66, 0.3, 0.58, 0.28, 0.7];
const SHAKER_B = [
  0.24, 0.14, 0.5, 0.18, 0.24, 0.14, 0.54, 0.2, 0.24, 0.14, 0.5, 0.18, 0.24, 0.14, 0.58, 0.22,
];

interface BassStep {
  beat: number;
  duration: number;
  kind: 'root' | 'fifth' | 'approach';
  velocity: number;
}

const BASS_A: BassStep[] = [
  { beat: 0, duration: 1.5, kind: 'root', velocity: 0.72 },
  { beat: 2, duration: 1.0, kind: 'fifth', velocity: 0.56 },
  { beat: 3.5, duration: 0.5, kind: 'approach', velocity: 0.46 },
];

function approachBelow(midi: number): number {
  if (isInDMajor(midi - 1)) return midi - 1;
  return midi - 2;
}

const BASS_B: BassStep[] = [
  { beat: 0, duration: 1.25, kind: 'root', velocity: 0.74 },
  { beat: 1.5, duration: 0.5, kind: 'root', velocity: 0.5 },
  { beat: 2.5, duration: 0.75, kind: 'fifth', velocity: 0.58 },
  { beat: 3.5, duration: 0.5, kind: 'approach', velocity: 0.48 },
];

interface DrumStep {
  beat: number;
  variant: 0 | 1;
  velocity: number;
}

const DRUM_A: DrumStep[] = [
  { beat: 0, variant: 0, velocity: 0.78 },
  { beat: 1.5, variant: 1, velocity: 0.3 },
  { beat: 2, variant: 0, velocity: 0.52 },
  { beat: 3.5, variant: 1, velocity: 0.36 },
];

const DRUM_B: DrumStep[] = [
  { beat: 0, variant: 0, velocity: 0.8 },
  { beat: 1, variant: 1, velocity: 0.28 },
  { beat: 1.5, variant: 1, velocity: 0.34 },
  { beat: 2, variant: 0, velocity: 0.56 },
  { beat: 2.5, variant: 1, velocity: 0.3 },
  { beat: 3.5, variant: 1, velocity: 0.4 },
];

export function buildOriginVillageScore(seed = 1): Score {
  const rng = createRng(seed);
  const beatDur = 60 / ORIGIN_VILLAGE_BPM;
  const barDur = beatDur * BEATS_PER_BAR;
  const events: ScoreEvent[] = [];
  const push = (event: ScoreEvent) => {
    event.time = clamp(event.time, 0, ORIGIN_VILLAGE_LOOP_SECONDS - 0.001);
    events.push(event);
  };

  for (let bar = 0; bar < ORIGIN_VILLAGE_BARS; bar++) {
    const section: 'A' | 'B' = bar < 8 ? 'A' : 'B';
    const chordName = ORIGIN_VILLAGE_PROGRESSION[bar];
    const current = CHORDS[chordName];
    const next = CHORDS[ORIGIN_VILLAGE_PROGRESSION[(bar + 1) % ORIGIN_VILLAGE_BARS]];
    const barStart = bar * barDur;

    push({
      instrument: 'pad',
      time: barStart + humanize(rng, 0.004),
      duration: barDur * 0.94,
      midis: [...current.padVoicing],
      velocity: clamp((section === 'A' ? 0.5 : 0.56) + humanize(rng, 0.025), 0.3, 0.8),
      pan: 0,
    });

    const bassPattern = section === 'A' ? BASS_A : BASS_B;
    for (const step of bassPattern) {
      const midi =
        step.kind === 'root'
          ? current.bassRoot
          : step.kind === 'fifth'
            ? current.bassFifth
            : approachBelow(next.bassRoot);
      push({
        instrument: 'bass',
        time: barStart + step.beat * beatDur + humanize(rng, 0.005),
        duration: step.duration * beatDur * 0.92,
        midi,
        velocity: clamp(step.velocity + humanize(rng, 0.035), 0.2, 0.95),
        pan: 0,
      });
    }

    const pattern =
      section === 'A' ? (bar % 2 === 0 ? HARP_A1 : HARP_A2) : bar % 2 === 0 ? HARP_B1 : HARP_B2;
    for (let i = 0; i < pattern.length; i++) {
      const midi = current.arpTones[pattern[i]];
      const accent = i === 0 ? 0.16 : i === 4 ? 0.1 : i % 2 === 1 ? 0.04 : 0;
      const base = (section === 'A' ? 0.5 : 0.55) + accent;
      push({
        instrument: 'harp',
        time: barStart + i * 0.5 * beatDur + humanize(rng, 0.006),
        duration: 0.5 * beatDur * 1.6,
        midi,
        velocity: clamp(base + humanize(rng, 0.05), 0.2, 0.95),
        pan: clamp((midi - 64) / 32, -0.45, 0.45),
      });
    }

    if (bar >= 6) {
      const highPattern = [6, 7, 6, 5];
      for (let i = 0; i < 4; i++) {
        push({
          instrument: 'harpHigh',
          time: barStart + i * beatDur + humanize(rng, 0.006),
          duration: beatDur * 0.9,
          midi: current.arpTones[highPattern[i]],
          velocity: clamp(0.26 + humanize(rng, 0.03), 0.15, 0.5),
          pan: 0.38,
        });
      }
    }

    for (const note of ORIGIN_VILLAGE_MELODY) {
      if (note.bar - 1 !== bar) continue;
      push({
        instrument: 'flute',
        time: barStart + note.beat * beatDur + humanize(rng, 0.008),
        duration: note.duration * beatDur * 0.93,
        midi: note.midi,
        velocity: clamp(note.velocity + humanize(rng, 0.035), 0.3, 0.95),
        pan: 0.12,
      });
    }

    const shakerPattern = section === 'A' ? SHAKER_A : SHAKER_B;
    const shakerStep = section === 'A' ? 0.5 : 0.25;
    for (let i = 0; i < shakerPattern.length; i++) {
      push({
        instrument: 'shaker',
        time: barStart + i * shakerStep * beatDur + humanize(rng, 0.005),
        duration: 0.06,
        velocity: clamp(shakerPattern[i] + humanize(rng, 0.04), 0.08, 0.9),
        pan: 0.35,
      });
    }

    const drumPattern = section === 'A' ? DRUM_A : DRUM_B;
    for (const step of drumPattern) {
      push({
        instrument: 'frameDrum',
        time: barStart + step.beat * beatDur + humanize(rng, 0.004),
        duration: step.variant === 0 ? 0.35 : 0.12,
        velocity: clamp(step.velocity + humanize(rng, 0.04), 0.15, 0.95),
        pan: step.variant === 0 ? -0.08 : 0.25,
        variant: step.variant,
      });
    }

    if (bar === 8 || bar === 10 || bar === 12 || bar === 14) {
      push({
        instrument: 'sparkle',
        time: barStart + 1.5 * beatDur + humanize(rng, 0.006),
        duration: beatDur * 0.8,
        midi: current.arpTones[7] + 12,
        velocity: clamp(0.3 + humanize(rng, 0.025), 0.15, 0.45),
        pan: -0.5,
      });
      push({
        instrument: 'sparkle',
        time: barStart + 3.5 * beatDur + humanize(rng, 0.006),
        duration: beatDur * 0.8,
        midi: current.arpTones[6] + 12,
        velocity: clamp(0.25 + humanize(rng, 0.025), 0.12, 0.4),
        pan: 0.5,
      });
    }
    if (bar === 15) {
      push({
        instrument: 'sparkle',
        time: barStart + 2.5 * beatDur + humanize(rng, 0.006),
        duration: beatDur * 0.8,
        midi: current.arpTones[7] + 12,
        velocity: 0.28,
        pan: 0,
      });
    }
  }

  events.sort((a, b) => a.time - b.time);
  return {
    theme: 'origin-village',
    bpm: ORIGIN_VILLAGE_BPM,
    beatsPerBar: BEATS_PER_BAR,
    bars: ORIGIN_VILLAGE_BARS,
    loopDuration: ORIGIN_VILLAGE_LOOP_SECONDS,
    events,
  };
}

export const SANCTUARY_BPM = 66;
export const SANCTUARY_BARS = 8;
export const SANCTUARY_LOOP_SECONDS = (SANCTUARY_BARS * BEATS_PER_BAR * 60) / SANCTUARY_BPM;
export const SANCTUARY_PROGRESSION: string[] = ['Bm7', 'Gmaj7', 'Dmaj9', 'A6', 'Bm7', 'Gmaj7', 'Em9', 'A7sus4'];
export const SANCTUARY_MELODY: MelodyNote[] = [
  ...melody(1, [
    [0, 2, 'F#5', 0.5],
    [2, 1, 'E5', 0.46],
    [3, 1, 'D5', 0.5],
  ]),
  ...melody(2, [
    [0, 1.5, 'B4', 0.48],
    [1.5, 0.5, 'D5', 0.46],
    [2, 2, 'F#5', 0.52],
  ]),
  ...melody(3, [
    [0, 1, 'A4', 0.46],
    [1, 1, 'D5', 0.5],
    [2, 1.5, 'F#5', 0.54],
    [3.5, 0.5, 'E5', 0.46],
  ]),
  ...melody(4, [
    [0, 2, 'E5', 0.5],
    [2, 1, 'C#5', 0.46],
    [3, 1, 'E5', 0.5],
  ]),
  ...melody(5, [
    [0, 1.5, 'F#5', 0.52],
    [1.5, 0.5, 'E5', 0.46],
    [2, 2, 'D5', 0.5],
  ]),
  ...melody(6, [
    [0, 1, 'B4', 0.46],
    [1, 1, 'D5', 0.5],
    [2, 1, 'G5', 0.54],
    [3, 1, 'F#5', 0.5],
  ]),
  ...melody(7, [
    [0, 2, 'E5', 0.5],
    [2, 1, 'G5', 0.52],
    [3, 1, 'F#5', 0.48],
  ]),
  ...melody(8, [
    [0, 1.5, 'E5', 0.48],
    [1.5, 0.5, 'D5', 0.44],
    [2, 2, 'B4', 0.46],
  ]),
];

/** Skill Sanctuary — blue hour: slower, airier, harp-high and flute over a soft pad. */
export function buildSanctuaryScore(seed = 1): Score {
  const rng = createRng(seed);
  const beatDur = 60 / SANCTUARY_BPM;
  const barDur = beatDur * BEATS_PER_BAR;
  const events: ScoreEvent[] = [];
  const push = (event: ScoreEvent) => {
    event.time = clamp(event.time, 0, SANCTUARY_LOOP_SECONDS - 0.001);
    events.push(event);
  };
  for (let bar = 0; bar < SANCTUARY_BARS; bar++) {
    const current = CHORDS[SANCTUARY_PROGRESSION[bar]];
    const barStart = bar * barDur;
    push({
      instrument: 'pad',
      time: barStart + humanize(rng, 0.004),
      duration: barDur * 0.96,
      midis: [...current.padVoicing],
      velocity: clamp(0.46 + humanize(rng, 0.02), 0.3, 0.7),
      pan: 0,
    });
    push({
      instrument: 'bass',
      time: barStart + humanize(rng, 0.005),
      duration: beatDur * 3.6,
      midi: current.bassRoot,
      velocity: clamp(0.42 + humanize(rng, 0.03), 0.25, 0.7),
      pan: 0,
    });
    const pattern = bar % 2 === 0 ? [0, 2, 4, 6] : [1, 3, 5, 7];
    for (let i = 0; i < 4; i++) {
      const midi = current.arpTones[pattern[i]];
      push({
        instrument: 'harp',
        time: barStart + i * beatDur + humanize(rng, 0.006),
        duration: beatDur * 1.8,
        midi,
        velocity: clamp(0.4 + (i === 0 ? 0.1 : 0) + humanize(rng, 0.04), 0.2, 0.8),
        pan: clamp((midi - 64) / 32, -0.4, 0.4),
      });
    }
    for (const b of [1, 3]) {
      push({
        instrument: 'harpHigh',
        time: barStart + b * beatDur + humanize(rng, 0.006),
        duration: beatDur * 1.2,
        midi: current.arpTones[6 + (b === 3 ? 1 : 0)],
        velocity: clamp(0.24 + humanize(rng, 0.03), 0.12, 0.45),
        pan: 0.36,
      });
    }
    for (const note of SANCTUARY_MELODY) {
      if (note.bar - 1 !== bar) continue;
      push({
        instrument: 'flute',
        time: barStart + note.beat * beatDur + humanize(rng, 0.008),
        duration: note.duration * beatDur * 0.95,
        midi: note.midi,
        velocity: clamp(note.velocity + humanize(rng, 0.03), 0.3, 0.9),
        pan: 0.1,
      });
    }
    if (bar % 2 === 1) {
      push({
        instrument: 'sparkle',
        time: barStart + 2.5 * beatDur + humanize(rng, 0.006),
        duration: beatDur * 0.9,
        midi: current.arpTones[7] + 12,
        velocity: 0.26,
        pan: -0.45,
      });
      push({
        instrument: 'sparkle',
        time: barStart + 3.5 * beatDur + humanize(rng, 0.006),
        duration: beatDur * 0.9,
        midi: current.arpTones[6] + 12,
        velocity: 0.22,
        pan: 0.45,
      });
    }
  }
  events.sort((a, b) => a.time - b.time);
  return {
    theme: 'sanctuary',
    bpm: SANCTUARY_BPM,
    beatsPerBar: BEATS_PER_BAR,
    bars: SANCTUARY_BARS,
    loopDuration: SANCTUARY_LOOP_SECONDS,
    events,
  };
}

export const KINGDOM_BPM = 76;
export const KINGDOM_BARS = 8;
export const KINGDOM_LOOP_SECONDS = (KINGDOM_BARS * BEATS_PER_BAR * 60) / KINGDOM_BPM;
export const KINGDOM_PROGRESSION: string[] = ['Dmaj9', 'Gmaj7', 'A6', 'Dmaj9', 'Bm7', 'Gmaj7', 'Em9', 'A7sus4'];
export const KINGDOM_MELODY: MelodyNote[] = [
  ...melody(1, [
    [0, 1.5, 'D5', 0.56],
    [1.5, 0.5, 'E5', 0.52],
    [2, 1, 'F#5', 0.6],
    [3, 1, 'A5', 0.62],
  ]),
  ...melody(2, [
    [0, 2, 'G5', 0.58],
    [2, 1, 'F#5', 0.52],
    [3, 1, 'D5', 0.54],
  ]),
  ...melody(3, [
    [0, 1, 'E5', 0.54],
    [1, 1, 'F#5', 0.56],
    [2, 1.5, 'A5', 0.62],
    [3.5, 0.5, 'F#5', 0.5],
  ]),
  ...melody(4, [
    [0, 2, 'D5', 0.56],
    [2, 1, 'A4', 0.5],
    [3, 1, 'D5', 0.54],
  ]),
  ...melody(5, [
    [0, 1.5, 'F#5', 0.58],
    [1.5, 0.5, 'E5', 0.52],
    [2, 2, 'D5', 0.56],
  ]),
  ...melody(6, [
    [0, 1, 'B4', 0.52],
    [1, 1, 'D5', 0.56],
    [2, 1, 'G5', 0.6],
    [3, 1, 'F#5', 0.56],
  ]),
  ...melody(7, [
    [0, 2, 'E5', 0.56],
    [2, 1, 'G5', 0.58],
    [3, 1, 'E5', 0.52],
  ]),
  ...melody(8, [
    [0, 1.5, 'D5', 0.54],
    [1.5, 0.5, 'E5', 0.5],
    [2, 2, 'A4', 0.52],
  ]),
];

/** Project Kingdom — rose-gold sunset: stately harp arpeggios, flute lead, frame drum and a warm pad. */
export function buildKingdomScore(seed = 1): Score {
  const rng = createRng(seed);
  const beatDur = 60 / KINGDOM_BPM;
  const barDur = beatDur * BEATS_PER_BAR;
  const events: ScoreEvent[] = [];
  const push = (event: ScoreEvent) => {
    event.time = clamp(event.time, 0, KINGDOM_LOOP_SECONDS - 0.001);
    events.push(event);
  };
  for (let bar = 0; bar < KINGDOM_BARS; bar++) {
    const current = CHORDS[KINGDOM_PROGRESSION[bar]];
    const barStart = bar * barDur;
    push({
      instrument: 'pad',
      time: barStart + humanize(rng, 0.004),
      duration: barDur * 0.96,
      midis: [...current.padVoicing],
      velocity: clamp(0.5 + humanize(rng, 0.02), 0.34, 0.72),
      pan: 0,
    });
    push({
      instrument: 'bass',
      time: barStart + humanize(rng, 0.005),
      duration: beatDur * 3.6,
      midi: current.bassRoot,
      velocity: clamp(0.46 + humanize(rng, 0.03), 0.28, 0.72),
      pan: 0,
    });
    const pattern = bar % 2 === 0 ? [0, 2, 4, 6] : [1, 3, 5, 7];
    for (let i = 0; i < 4; i++) {
      const midi = current.arpTones[pattern[i]];
      push({
        instrument: 'harp',
        time: barStart + i * beatDur + humanize(rng, 0.006),
        duration: beatDur * 1.8,
        midi,
        velocity: clamp(0.44 + (i === 0 ? 0.1 : 0) + humanize(rng, 0.04), 0.22, 0.82),
        pan: clamp((midi - 64) / 32, -0.4, 0.4),
      });
    }
    for (const b of [0, 2]) {
      push({
        instrument: 'frameDrum',
        time: barStart + b * beatDur + humanize(rng, 0.006),
        duration: beatDur * 0.5,
        midi: current.bassRoot + 12,
        velocity: clamp((b === 0 ? 0.5 : 0.36) + humanize(rng, 0.03), 0.2, 0.7),
        pan: -0.12,
      });
    }
    for (const b of [1, 3]) {
      push({
        instrument: 'shaker',
        time: barStart + b * beatDur + humanize(rng, 0.006),
        duration: beatDur * 0.4,
        midi: current.arpTones[6 + (b === 3 ? 1 : 0)],
        velocity: clamp(0.22 + humanize(rng, 0.03), 0.1, 0.4),
        pan: 0.3,
      });
    }
    for (const note of KINGDOM_MELODY) {
      if (note.bar - 1 !== bar) continue;
      push({
        instrument: 'flute',
        time: barStart + note.beat * beatDur + humanize(rng, 0.008),
        duration: note.duration * beatDur * 0.95,
        midi: note.midi,
        velocity: clamp(note.velocity + humanize(rng, 0.03), 0.32, 0.9),
        pan: 0.08,
      });
    }
    if (bar % 2 === 1) {
      push({
        instrument: 'sparkle',
        time: barStart + 2.5 * beatDur + humanize(rng, 0.006),
        duration: beatDur * 0.9,
        midi: current.arpTones[7] + 12,
        velocity: 0.24,
        pan: -0.42,
      });
    }
  }
  events.sort((a, b) => a.time - b.time);
  return {
    theme: 'kingdom',
    bpm: KINGDOM_BPM,
    beatsPerBar: BEATS_PER_BAR,
    bars: KINGDOM_BARS,
    loopDuration: KINGDOM_LOOP_SECONDS,
    events,
  };
}

export interface PluckOptions {
  duration?: number;
  brightness?: number;
  decay?: number;
  seed?: number;
}

export function renderPluck(freq: number, sampleRate: number, opts: PluckOptions = {}): Float32Array {
  const duration = clamp(opts.duration ?? 1.8, 0.1, 4);
  const brightness = clamp(opts.brightness ?? 0.55, 0, 1);
  const decay = Math.max(0.2, opts.decay ?? 2.4);
  const seed = opts.seed ?? Math.round(freq * 100) + Math.round(brightness * 1000);
  const total = Math.max(1, Math.floor(duration * sampleRate));
  const delay = sampleRate / freq;
  const N = Math.max(2, Math.floor(delay));
  const frac = delay - N;
  const allpassCoeff = (1 - frac) / (1 + frac);
  const rng = createRng(seed);

  const raw = new Float32Array(N);
  let lp = 0;
  const excCoeff = 0.12 + 0.7 * brightness;
  for (let i = 0; i < N; i++) {
    const white = rng() * 2 - 1;
    lp += (white - lp) * excCoeff;
    raw[i] = lp;
  }
  const pick = Math.max(1, Math.floor(N * 0.18));
  const exc = new Float32Array(N);
  let peakExc = 0;
  for (let i = 0; i < N; i++) {
    const value = raw[i] - 0.55 * raw[(i + N - pick) % N];
    exc[i] = value;
    peakExc = Math.max(peakExc, Math.abs(value));
  }
  if (peakExc > 0) {
    const scale = 0.85 / peakExc;
    for (let i = 0; i < N; i++) exc[i] *= scale;
  }

  const line = new Float32Array(N);
  line.set(exc);
  const loopGain = Math.pow(10, -3 / (freq * decay));
  const damp = 0.5 - 0.32 * brightness;
  const out = new Float32Array(total);
  let idx = 0;
  let prevOut = 0;
  let apPrevIn = 0;
  let apPrevOut = 0;
  for (let n = 0; n < total; n++) {
    const delayed = line[idx];
    out[n] = delayed;
    const filtered = loopGain * ((1 - damp) * delayed + damp * prevOut);
    prevOut = delayed;
    const apOut = allpassCoeff * filtered + apPrevIn - allpassCoeff * apPrevOut;
    apPrevIn = filtered;
    apPrevOut = apOut;
    line[idx] = apOut;
    idx++;
    if (idx >= N) idx = 0;
  }

  let shaped = applyBiquad(out, biquadCoefficients('peaking', 190, 1.1, 3, sampleRate));
  shaped = applyBiquad(shaped, biquadCoefficients('peaking', 430, 1.4, 2, sampleRate));
  shaped = applyBiquad(shaped, biquadCoefficients('lowpass', 5200, 0.7, 0, sampleRate));
  shaped = applyBiquad(shaped, biquadCoefficients('highpass', 70, 0.7, 0, sampleRate));

  const fadeIn = Math.min(total, Math.floor(sampleRate * 0.002));
  const fadeOut = Math.min(total, Math.floor(sampleRate * 0.025));
  for (let i = 0; i < fadeIn; i++) shaped[i] *= i / fadeIn;
  for (let i = 0; i < fadeOut; i++) shaped[total - 1 - i] *= i / fadeOut;

  let peak = 0;
  for (let i = 0; i < total; i++) peak = Math.max(peak, Math.abs(shaped[i]));
  if (peak > 0) {
    const scale = 0.9 / peak;
    for (let i = 0; i < total; i++) shaped[i] *= scale;
  }
  return shaped;
}

export interface BirdEvent {
  time: number;
  pan: number;
  baseFreq: number;
  chirps: number;
}

export interface FireflyEvent {
  time: number;
  pan: number;
  freq: number;
}

export interface AmbientEvents {
  birds: BirdEvent[];
  fireflies: FireflyEvent[];
}

export function generateAmbientEvents(seed: number, duration: number): AmbientEvents {
  const rng = createRng(seed);
  const birds: BirdEvent[] = [];
  let t = 1.2 + rng() * 2.5;
  while (t < duration) {
    birds.push({
      time: t,
      pan: rng() * 1.6 - 0.8,
      baseFreq: 2000 + rng() * 1600,
      chirps: 2 + Math.floor(rng() * 3),
    });
    t += 3.5 + rng() * 5.5;
  }
  const fireflies: FireflyEvent[] = [];
  t = 0.4 + rng() * 1.4;
  while (t < duration) {
    fireflies.push({
      time: t,
      pan: rng() * 1.8 - 0.9,
      freq: 3000 + rng() * 2000,
    });
    t += 1.2 + rng() * 2.4;
  }
  birds.sort((a, b) => a.time - b.time);
  fireflies.sort((a, b) => a.time - b.time);
  return { birds, fireflies };
}

function safeInterval(fn: () => void, ms: number): ReturnType<typeof setInterval> {
  const timer = setInterval(fn, ms);
  (timer as { unref?: () => void }).unref?.();
  return timer;
}

function safeTimeout(fn: () => void, ms: number): ReturnType<typeof setTimeout> {
  const timer = setTimeout(fn, ms);
  (timer as { unref?: () => void }).unref?.();
  return timer;
}

interface TrackedSource {
  node: { stop(when: number): void };
  endsAt: number;
}

function trackSource(list: TrackedSource[], node: { stop(when: number): void }, endsAt: number): void {
  list.push({ node, endsAt });
}

function makePluckBuffer(
  ctx: AudioContextLike,
  cache: Map<string, AudioBufferLike>,
  midi: number,
  brightness: number,
): AudioBufferLike {
  const key = `${midi}:${brightness}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const samples = renderPluck(midiToFreq(midi), ctx.sampleRate, {
    duration: 1.8,
    brightness,
    decay: 2.4,
    seed: midi * 17 + 3,
  });
  const buffer = ctx.createBuffer(1, samples.length, ctx.sampleRate);
  buffer.getChannelData(0).set(samples);
  cache.set(key, buffer);
  return buffer;
}

function scheduleHarpNote(
  ctx: AudioContextLike,
  bus: AudioNodeLike,
  buffer: AudioBufferLike,
  event: ScoreEvent,
  when: number,
  tracked: TrackedSource[],
): void {
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const gain = ctx.createGain();
  gain.gain.value = event.velocity;
  const pan = ctx.createStereoPanner();
  pan.pan.value = event.pan;
  src.connect(gain);
  gain.connect(pan);
  pan.connect(bus);
  const endsAt = when + buffer.duration;
  src.start(when);
  src.stop(endsAt + 0.02);
  trackSource(tracked, src, endsAt);
}

function scheduleFluteNote(
  ctx: AudioContextLike,
  bus: AudioNodeLike,
  noiseBuffer: AudioBufferLike,
  event: ScoreEvent,
  when: number,
  tracked: TrackedSource[],
): void {
  const freq = midiToFreq(event.midi ?? 69);
  const dur = Math.max(0.08, event.duration);
  const vel = event.velocity;
  const attack = 0.07;
  const decay = 0.12;
  const sustain = 0.82;
  const release = 0.22;
  const end = when + dur + release;

  const osc1 = ctx.createOscillator();
  osc1.type = 'sine';
  osc1.frequency.value = freq;
  const osc2 = ctx.createOscillator();
  osc2.type = 'triangle';
  osc2.frequency.value = freq;
  const osc2Gain = ctx.createGain();
  osc2Gain.gain.value = 0.32;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 2200 + vel * 1400;
  filter.Q.value = webAudioQ('lowpass', 0.6);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, when);
  env.gain.linearRampToValueAtTime(vel, when + attack);
  env.gain.linearRampToValueAtTime(vel * sustain, when + attack + decay);
  env.gain.setValueAtTime(vel * sustain, when + dur);
  env.gain.linearRampToValueAtTime(0, end);
  const pan = ctx.createStereoPanner();
  pan.pan.value = event.pan;
  osc1.connect(filter);
  osc2.connect(osc2Gain);
  osc2Gain.connect(filter);
  filter.connect(env);
  env.connect(pan);
  pan.connect(bus);

  osc1.frequency.setValueAtTime(freq * 0.992, when);
  osc1.frequency.exponentialRampToValueAtTime(freq, when + 0.06);
  osc2.frequency.setValueAtTime(freq * 0.992, when);
  osc2.frequency.exponentialRampToValueAtTime(freq, when + 0.06);

  const lfo = ctx.createOscillator();
  lfo.type = 'sine';
  lfo.frequency.value = 5.1;
  const lfoGain = ctx.createGain();
  lfoGain.gain.setValueAtTime(0, when);
  lfoGain.gain.linearRampToValueAtTime(7, when + 0.45);
  lfo.connect(lfoGain);
  lfoGain.connect(osc1.detune);
  lfoGain.connect(osc2.detune);

  const breath = ctx.createBufferSource();
  breath.buffer = noiseBuffer;
  breath.loop = true;
  const breathFilter = ctx.createBiquadFilter();
  breathFilter.type = 'bandpass';
  breathFilter.frequency.value = Math.min(8000, freq * 2.2);
  breathFilter.Q.value = 1.1;
  const breathGain = ctx.createGain();
  const breathPeak = 0.07 * vel;
  breathGain.gain.setValueAtTime(0, when);
  breathGain.gain.linearRampToValueAtTime(breathPeak, when + 0.035);
  breathGain.gain.linearRampToValueAtTime(breathPeak * 0.35, when + 0.18);
  breathGain.gain.setValueAtTime(breathPeak * 0.35, when + dur);
  breathGain.gain.linearRampToValueAtTime(0, end);
  breath.connect(breathFilter);
  breathFilter.connect(breathGain);
  breathGain.connect(pan);

  osc1.start(when);
  osc2.start(when);
  lfo.start(when);
  breath.start(when, 0.1);
  const stopAt = end + 0.03;
  osc1.stop(stopAt);
  osc2.stop(stopAt);
  lfo.stop(stopAt);
  breath.stop(stopAt);
  trackSource(tracked, osc1, end);
  trackSource(tracked, osc2, end);
  trackSource(tracked, lfo, end);
  trackSource(tracked, breath, end);
}

function schedulePadChord(
  ctx: AudioContextLike,
  bus: AudioNodeLike,
  event: ScoreEvent,
  when: number,
  tracked: TrackedSource[],
): void {
  const dur = Math.max(0.2, event.duration);
  const attack = 0.9;
  const release = 1.4;
  const sustain = 0.78;
  const end = when + dur + release;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1100;
  filter.Q.value = webAudioQ('lowpass', 0.5);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, when);
  env.gain.linearRampToValueAtTime(event.velocity, when + attack);
  env.gain.linearRampToValueAtTime(event.velocity * sustain, when + attack + 0.4);
  env.gain.setValueAtTime(event.velocity * sustain, when + dur);
  env.gain.linearRampToValueAtTime(0, end);
  filter.connect(env);
  env.connect(bus);
  const notes = event.midis ?? [];
  for (const midi of notes) {
    const freq = midiToFreq(midi);
    for (const detune of [-6, 6]) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      osc.detune.value = detune;
      const g = ctx.createGain();
      g.gain.value = 0.22;
      osc.connect(g);
      g.connect(filter);
      osc.start(when);
      osc.stop(end + 0.05);
      trackSource(tracked, osc, end);
    }
  }
}

function scheduleBassNote(
  ctx: AudioContextLike,
  bus: AudioNodeLike,
  event: ScoreEvent,
  when: number,
  tracked: TrackedSource[],
): void {
  const freq = midiToFreq(event.midi ?? 38);
  const dur = Math.max(0.08, event.duration);
  const attack = 0.012;
  const decay = 0.22;
  const sustain = 0.58;
  const release = 0.12;
  const end = when + dur + release;
  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.value = freq;
  const sub = ctx.createOscillator();
  sub.type = 'sine';
  sub.frequency.value = freq;
  const subGain = ctx.createGain();
  subGain.gain.value = 0.55;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 340;
  filter.Q.value = webAudioQ('lowpass', 0.6);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, when);
  env.gain.linearRampToValueAtTime(event.velocity, when + attack);
  env.gain.linearRampToValueAtTime(event.velocity * sustain, when + attack + decay);
  env.gain.setValueAtTime(event.velocity * sustain, when + dur);
  env.gain.linearRampToValueAtTime(0, end);
  osc.connect(filter);
  sub.connect(subGain);
  subGain.connect(filter);
  filter.connect(env);
  env.connect(bus);
  osc.start(when);
  sub.start(when);
  osc.stop(end + 0.03);
  sub.stop(end + 0.03);
  trackSource(tracked, osc, end);
  trackSource(tracked, sub, end);
}

function scheduleShaker(
  ctx: AudioContextLike,
  bus: AudioNodeLike,
  noiseBuffer: AudioBufferLike,
  event: ScoreEvent,
  when: number,
  tracked: TrackedSource[],
): void {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  src.loop = true;
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 4200;
  hp.Q.value = webAudioQ('highpass', 0.7);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 7200;
  bp.Q.value = 0.8;
  const env = ctx.createGain();
  const decay = 0.065;
  env.gain.setValueAtTime(0, when);
  env.gain.linearRampToValueAtTime(event.velocity, when + 0.004);
  env.gain.exponentialRampToValueAtTime(0.0005, when + 0.004 + decay);
  env.gain.setValueAtTime(0, when + 0.004 + decay + 0.01);
  const pan = ctx.createStereoPanner();
  pan.pan.value = event.pan;
  src.connect(hp);
  hp.connect(bp);
  bp.connect(env);
  env.connect(pan);
  pan.connect(bus);
  src.start(when, (when * 0.37) % 1.5);
  src.stop(when + 0.1);
  trackSource(tracked, src, when + 0.1);
}

function scheduleFrameDrum(
  ctx: AudioContextLike,
  bus: AudioNodeLike,
  noiseBuffer: AudioBufferLike,
  event: ScoreEvent,
  when: number,
  tracked: TrackedSource[],
): void {
  const isTek = event.variant === 1;
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  const env = ctx.createGain();
  const pan = ctx.createStereoPanner();
  pan.pan.value = event.pan;
  const peak = event.velocity;
  const oscEnd = when + (isTek ? 0.13 : 0.36);
  if (isTek) {
    osc.frequency.setValueAtTime(210, when);
    osc.frequency.exponentialRampToValueAtTime(150, when + 0.04);
    env.gain.setValueAtTime(0, when);
    env.gain.linearRampToValueAtTime(peak * 0.7, when + 0.003);
    env.gain.exponentialRampToValueAtTime(0.0005, when + 0.1);
    env.gain.setValueAtTime(0, when + 0.11);
  } else {
    osc.frequency.setValueAtTime(112, when);
    osc.frequency.exponentialRampToValueAtTime(54, when + 0.09);
    env.gain.setValueAtTime(0, when);
    env.gain.linearRampToValueAtTime(peak, when + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0005, when + 0.32);
    env.gain.setValueAtTime(0, when + 0.34);
  }
  osc.connect(env);
  env.connect(pan);
  pan.connect(bus);
  osc.start(when);
  osc.stop(oscEnd);
  trackSource(tracked, osc, oscEnd);

  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuffer;
  noise.loop = true;
  const nf = ctx.createBiquadFilter();
  nf.type = isTek ? 'bandpass' : 'lowpass';
  nf.frequency.value = isTek ? 1700 : 480;
  nf.Q.value = isTek ? 1.4 : webAudioQ('lowpass', 0.7);
  const ng = ctx.createGain();
  const nPeak = peak * (isTek ? 0.35 : 0.28);
  const nDecay = isTek ? 0.055 : 0.045;
  ng.gain.setValueAtTime(0, when);
  ng.gain.linearRampToValueAtTime(nPeak, when + 0.003);
  ng.gain.exponentialRampToValueAtTime(0.0005, when + 0.003 + nDecay);
  ng.gain.setValueAtTime(0, when + 0.003 + nDecay + 0.01);
  noise.connect(nf);
  nf.connect(ng);
  ng.connect(pan);
  noise.start(when, (when * 0.53) % 1.5);
  noise.stop(when + 0.12);
  trackSource(tracked, noise, when + 0.12);
}

function scheduleSparkle(
  ctx: AudioContextLike,
  bus: AudioNodeLike,
  event: ScoreEvent,
  when: number,
  tracked: TrackedSource[],
): void {
  const freq = midiToFreq(event.midi ?? 76);
  const end = when + 0.9;
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, when);
  env.gain.linearRampToValueAtTime(event.velocity, when + 0.005);
  env.gain.exponentialRampToValueAtTime(0.0005, when + 0.7);
  env.gain.setValueAtTime(0, when + 0.72);
  const pan = ctx.createStereoPanner();
  pan.pan.value = event.pan;
  env.connect(pan);
  pan.connect(bus);
  const partials: [number, number][] = [
    [1, 1],
    [2.01, 0.22],
  ];
  for (const [mult, level] of partials) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq * mult;
    const g = ctx.createGain();
    g.gain.value = level;
    osc.connect(g);
    g.connect(env);
    osc.start(when);
    osc.stop(end);
    trackSource(tracked, osc, end);
  }
}

export class MusicPlayer {
  private readonly ctx: AudioContextLike;
  private readonly score: Score;
  private readonly noiseBuffer: AudioBufferLike;
  private readonly playerGain: GainNodeLike;
  private readonly reverbInput: AudioNodeLike;
  private readonly delayInput: AudioNodeLike;
  private readonly buses = new Map<InstrumentId, GainNodeLike>();
  private readonly sendGains: GainNodeLike[] = [];
  private readonly pluckCache = new Map<string, AudioBufferLike>();
  private readonly tracked: TrackedSource[] = [];
  private timer: ReturnType<typeof setInterval> | null = null;
  private nextLoopStart = 0;
  private loopIndex = 0;
  private stopped = false;

  constructor(
    ctx: AudioContextLike,
    destination: AudioNodeLike,
    score: Score,
    noiseBuffer: AudioBufferLike,
    reverbInput: AudioNodeLike,
    delayInput: AudioNodeLike,
  ) {
    this.ctx = ctx;
    this.score = score;
    this.noiseBuffer = noiseBuffer;
    this.reverbInput = reverbInput;
    this.delayInput = delayInput;
    this.playerGain = ctx.createGain();
    this.playerGain.gain.value = 0;
    this.playerGain.connect(destination);
    for (const instrument of Object.keys(MUSIC_MIX.instruments) as InstrumentId[]) {
      const bus = ctx.createGain();
      bus.gain.value = MUSIC_MIX.instruments[instrument];
      bus.connect(this.playerGain);
      const sends = MUSIC_MIX.sends[instrument];
      if (sends.reverb > 0) {
        const send = ctx.createGain();
        send.gain.value = sends.reverb;
        bus.connect(send);
        send.connect(this.reverbInput);
        this.sendGains.push(send);
      }
      if (sends.delay > 0) {
        const send = ctx.createGain();
        send.gain.value = sends.delay;
        bus.connect(send);
        send.connect(this.delayInput);
        this.sendGains.push(send);
      }
      this.buses.set(instrument, bus);
    }
  }

  start(): void {
    if (this.stopped) return;
    const now = this.ctx.currentTime;
    this.playerGain.gain.setValueAtTime(0, now);
    this.playerGain.gain.linearRampToValueAtTime(1, now + 0.4);
    const loopStart = now + 0.12;
    this.scheduleLoop(loopStart);
    this.nextLoopStart = loopStart + this.score.loopDuration;
    this.loopIndex = 1;
    this.timer = safeInterval(() => this.tick(), 250);
  }

  private tick(): void {
    if (this.stopped) return;
    const horizon = this.ctx.currentTime + 1.5;
    while (this.nextLoopStart < horizon) {
      this.scheduleLoop(this.nextLoopStart);
      this.nextLoopStart += this.score.loopDuration;
      this.loopIndex++;
    }
    const cutoff = this.ctx.currentTime - 1;
    while (this.tracked.length > 0 && this.tracked[0].endsAt < cutoff) this.tracked.shift();
  }

  private scheduleLoop(loopStart: number): void {
    for (const event of this.score.events) {
      const when = loopStart + event.time;
      const bus = this.buses.get(event.instrument);
      if (!bus) continue;
      switch (event.instrument) {
        case 'harp':
        case 'harpHigh': {
          const brightness = event.instrument === 'harp' ? 0.55 : 0.68;
          const buffer = makePluckBuffer(this.ctx, this.pluckCache, event.midi ?? 60, brightness);
          scheduleHarpNote(this.ctx, bus, buffer, event, when, this.tracked);
          break;
        }
        case 'flute':
          scheduleFluteNote(this.ctx, bus, this.noiseBuffer, event, when, this.tracked);
          break;
        case 'pad':
          schedulePadChord(this.ctx, bus, event, when, this.tracked);
          break;
        case 'bass':
          scheduleBassNote(this.ctx, bus, event, when, this.tracked);
          break;
        case 'shaker':
          scheduleShaker(this.ctx, bus, this.noiseBuffer, event, when, this.tracked);
          break;
        case 'frameDrum':
          scheduleFrameDrum(this.ctx, bus, this.noiseBuffer, event, when, this.tracked);
          break;
        case 'sparkle':
          scheduleSparkle(this.ctx, bus, event, when, this.tracked);
          break;
      }
    }
  }

  /** Slides every instrument bus toward its night level (0 = day, 1 = night). */
  setNightMix(mix: number): void {
    if (this.stopped) return;
    const v = clamp(mix, 0, 1);
    const now = this.ctx.currentTime;
    for (const [instrument, bus] of this.buses) {
      const base = MUSIC_MIX.instruments[instrument];
      const target = base * (1 + (NIGHT_INSTRUMENT_FACTOR[instrument] - 1) * v);
      bus.gain.cancelScheduledValues(now);
      bus.gain.setValueAtTime(bus.gain.value, now);
      bus.gain.linearRampToValueAtTime(target, now + 1.4);
    }
  }

  stop(fadeSeconds = 0.5): void {
    if (this.stopped) return;
    this.stopped = true;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    const now = this.ctx.currentTime;
    this.playerGain.gain.cancelScheduledValues(now);
    this.playerGain.gain.setValueAtTime(this.playerGain.gain.value, now);
    this.playerGain.gain.linearRampToValueAtTime(0, now + fadeSeconds);
    const stopAt = now + fadeSeconds + 0.02;
    for (const source of this.tracked) {
      if (source.endsAt > now) {
        try {
          source.node.stop(stopAt);
        } catch {
          // source may already have ended
        }
      }
    }
    this.tracked.length = 0;
    safeTimeout(() => {
      for (const bus of this.buses.values()) bus.disconnect();
      for (const send of this.sendGains) send.disconnect();
      this.playerGain.disconnect();
    }, (fadeSeconds + 0.15) * 1000);
  }

  get isStopped(): boolean {
    return this.stopped;
  }
}

export class AmbientPlayer {
  private readonly ctx: AudioContextLike;
  private readonly destination: AudioNodeLike;
  private readonly noiseBuffer: AudioBufferLike;
  private outputGain: GainNodeLike | null = null;
  private readonly tracked: TrackedSource[] = [];
  private timer: ReturnType<typeof setInterval> | null = null;
  private events: AmbientEvents = { birds: [], fireflies: [] };
  private birdCursor = 0;
  private fireflyCursor = 0;
  private segmentStart = 0;
  private segmentSeed = 1;
  private stopped = false;
  private nightMix = 0;

  constructor(ctx: AudioContextLike, destination: AudioNodeLike, noiseBuffer: AudioBufferLike) {
    this.ctx = ctx;
    this.destination = destination;
    this.noiseBuffer = noiseBuffer;
  }

  /** Birds quiet down and the evening insects come forward as night falls. */
  setNightMix(mix: number): void {
    this.nightMix = clamp(mix, 0, 1);
  }

  start(): void {
    if (this.stopped) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const startTime = now + 0.1;
    const output = ctx.createGain();
    output.gain.setValueAtTime(0, now);
    output.gain.linearRampToValueAtTime(1, now + 1.2);
    output.connect(this.destination);
    this.outputGain = output;

    const wind = ctx.createBufferSource();
    wind.buffer = this.noiseBuffer;
    wind.loop = true;
    const windFilterA = ctx.createBiquadFilter();
    windFilterA.type = 'lowpass';
    windFilterA.frequency.value = 380;
    windFilterA.Q.value = webAudioQ('lowpass', 0.5);
    const windFilterB = ctx.createBiquadFilter();
    windFilterB.type = 'lowpass';
    windFilterB.frequency.value = 380;
    windFilterB.Q.value = webAudioQ('lowpass', 0.5);
    const windGain = ctx.createGain();
    windGain.gain.value = 0.5;
    const windLfo = ctx.createOscillator();
    windLfo.type = 'sine';
    windLfo.frequency.value = 0.06;
    const windLfoGain = ctx.createGain();
    windLfoGain.gain.value = 120;
    windLfo.connect(windLfoGain);
    windLfoGain.connect(windFilterA.frequency);
    windLfoGain.connect(windFilterB.frequency);
    const windAmpLfo = ctx.createOscillator();
    windAmpLfo.type = 'sine';
    windAmpLfo.frequency.value = 0.09;
    const windAmpGain = ctx.createGain();
    windAmpGain.gain.value = 0.16;
    windAmpLfo.connect(windAmpGain);
    windAmpGain.connect(windGain.gain);
    wind.connect(windFilterA);
    windFilterA.connect(windFilterB);
    windFilterB.connect(windGain);
    windGain.connect(output);

    const stream = ctx.createBufferSource();
    stream.buffer = this.noiseBuffer;
    stream.loop = true;
    const streamHp = ctx.createBiquadFilter();
    streamHp.type = 'highpass';
    streamHp.frequency.value = 450;
    streamHp.Q.value = webAudioQ('highpass', 0.6);
    const streamBp = ctx.createBiquadFilter();
    streamBp.type = 'bandpass';
    streamBp.frequency.value = 1100;
    streamBp.Q.value = 0.9;
    const streamLp = ctx.createBiquadFilter();
    streamLp.type = 'lowpass';
    streamLp.frequency.value = 2800;
    streamLp.Q.value = webAudioQ('lowpass', 0.7);
    const streamGain = ctx.createGain();
    streamGain.gain.value = 0.35;
    const streamLfo = ctx.createOscillator();
    streamLfo.type = 'sine';
    streamLfo.frequency.value = 0.13;
    const streamLfoGain = ctx.createGain();
    streamLfoGain.gain.value = 0.1;
    streamLfo.connect(streamLfoGain);
    streamLfoGain.connect(streamGain.gain);
    stream.connect(streamHp);
    streamHp.connect(streamBp);
    streamBp.connect(streamLp);
    streamLp.connect(streamGain);
    streamGain.connect(output);

    wind.start(now, 0);
    stream.start(now, 0.7);
    windLfo.start(now);
    windAmpLfo.start(now);
    streamLfo.start(now);
    trackSource(this.tracked, wind, Infinity);
    trackSource(this.tracked, stream, Infinity);
    trackSource(this.tracked, windLfo, Infinity);
    trackSource(this.tracked, windAmpLfo, Infinity);
    trackSource(this.tracked, streamLfo, Infinity);

    this.segmentStart = startTime;
    this.segmentSeed = 1;
    this.events = generateAmbientEvents(this.segmentSeed, 120);
    this.birdCursor = 0;
    this.fireflyCursor = 0;
    this.timer = safeInterval(() => this.tick(), 250);
  }

  private tick(): void {
    if (this.stopped) return;
    const now = this.ctx.currentTime;
    const horizon = now + 0.8;
    while (this.birdCursor < this.events.birds.length) {
      const ev = this.events.birds[this.birdCursor];
      const when = this.segmentStart + ev.time;
      if (when > horizon) break;
      if (when > now - 0.1) this.scheduleBird(when, ev);
      this.birdCursor++;
    }
    while (this.fireflyCursor < this.events.fireflies.length) {
      const ev = this.events.fireflies[this.fireflyCursor];
      const when = this.segmentStart + ev.time;
      if (when > horizon) break;
      if (when > now - 0.1) this.scheduleFirefly(when, ev);
      this.fireflyCursor++;
    }
    if (
      this.birdCursor >= this.events.birds.length &&
      this.fireflyCursor >= this.events.fireflies.length
    ) {
      this.segmentStart += 120;
      this.segmentSeed += 1;
      this.events = generateAmbientEvents(this.segmentSeed, 120);
      this.birdCursor = 0;
      this.fireflyCursor = 0;
    }
    const cutoff = now - 1;
    while (this.tracked.length > 0 && this.tracked[0].endsAt < cutoff) this.tracked.shift();
  }

  private scheduleBird(when: number, ev: BirdEvent): void {
    const ctx = this.ctx;
    const output = this.outputGain;
    if (!output) return;
    const chirpGap = 0.11;
    for (let c = 0; c < ev.chirps; c++) {
      const t0 = when + c * chirpGap;
      const f0 = ev.baseFreq * (c % 2 === 0 ? 1 : 1.08);
      const carrier = ctx.createOscillator();
      carrier.type = 'sine';
      carrier.frequency.setValueAtTime(f0, t0);
      carrier.frequency.exponentialRampToValueAtTime(f0 * 1.28, t0 + 0.035);
      carrier.frequency.exponentialRampToValueAtTime(f0 * 0.94, t0 + 0.085);
      const mod = ctx.createOscillator();
      mod.type = 'sine';
      mod.frequency.value = f0 * 2.01;
      const modGain = ctx.createGain();
      modGain.gain.value = f0 * 0.25;
      mod.connect(modGain);
      modGain.connect(carrier.frequency);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0, t0);
      env.gain.linearRampToValueAtTime(0.07 * (1 - 0.8 * this.nightMix), t0 + 0.012);
      env.gain.linearRampToValueAtTime(0.0001, t0 + 0.09);
      env.gain.setValueAtTime(0, t0 + 0.1);
      const pan = ctx.createStereoPanner();
      pan.pan.value = ev.pan;
      carrier.connect(env);
      env.connect(pan);
      pan.connect(output);
      carrier.start(t0);
      mod.start(t0);
      carrier.stop(t0 + 0.11);
      mod.stop(t0 + 0.11);
      trackSource(this.tracked, carrier, t0 + 0.11);
      trackSource(this.tracked, mod, t0 + 0.11);
    }
  }

  private scheduleFirefly(when: number, ev: FireflyEvent): void {
    const ctx = this.ctx;
    const output = this.outputGain;
    if (!output) return;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = ev.freq;
    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.value = ev.freq * 2.01;
    const g2 = ctx.createGain();
    g2.gain.value = 0.25;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, when);
    env.gain.linearRampToValueAtTime(0.02 * (0.35 + 0.85 * this.nightMix), when + 0.03);
    env.gain.exponentialRampToValueAtTime(0.0003, when + 0.35);
    env.gain.setValueAtTime(0, when + 0.37);
    const pan = ctx.createStereoPanner();
    pan.pan.value = ev.pan;
    osc.connect(env);
    osc2.connect(g2);
    g2.connect(env);
    env.connect(pan);
    pan.connect(output);
    osc.start(when);
    osc2.start(when);
    osc.stop(when + 0.4);
    osc2.stop(when + 0.4);
    trackSource(this.tracked, osc, when + 0.4);
    trackSource(this.tracked, osc2, when + 0.4);
  }

  stop(fadeSeconds = 0.6): void {
    if (this.stopped) return;
    this.stopped = true;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    const now = this.ctx.currentTime;
    const output = this.outputGain;
    if (output) {
      output.gain.cancelScheduledValues(now);
      output.gain.setValueAtTime(output.gain.value, now);
      output.gain.linearRampToValueAtTime(0, now + fadeSeconds);
    }
    const stopAt = now + fadeSeconds + 0.02;
    for (const source of this.tracked) {
      try {
        source.node.stop(stopAt);
      } catch {
        // source may already have ended
      }
    }
    this.tracked.length = 0;
    safeTimeout(() => {
      output?.disconnect();
    }, (fadeSeconds + 0.15) * 1000);
  }

  get isStopped(): boolean {
    return this.stopped;
  }
}

/** Warm night layer: a slow pad progression and soft lantern bells that fade in with the dark. */
export class NightLayer {
  private readonly ctx: AudioContextLike;
  private readonly destination: AudioNodeLike;
  private readonly reverbInput: AudioNodeLike;
  private outputGain: GainNodeLike | null = null;
  private readonly tracked: TrackedSource[] = [];
  private timer: ReturnType<typeof setInterval> | null = null;
  private nextChordAt = 0;
  private chordIndex = 0;
  private mix = 0;
  private stopped = false;

  constructor(ctx: AudioContextLike, destination: AudioNodeLike, reverbInput: AudioNodeLike) {
    this.ctx = ctx;
    this.destination = destination;
    this.reverbInput = reverbInput;
  }

  start(): void {
    if (this.stopped) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const output = ctx.createGain();
    output.gain.setValueAtTime(0, now);
    output.gain.linearRampToValueAtTime(this.mix * NIGHT_LAYER_LEVEL, now + 1.5);
    output.connect(this.destination);
    const send = ctx.createGain();
    send.gain.value = 0.4;
    output.connect(send);
    send.connect(this.reverbInput);
    this.outputGain = output;
    this.nextChordAt = now + 0.2;
    this.chordIndex = 0;
    this.timer = safeInterval(() => this.tick(), 250);
  }

  setMix(mix: number): void {
    this.mix = clamp(mix, 0, 1);
    const output = this.outputGain;
    if (!output || this.stopped) return;
    const now = this.ctx.currentTime;
    output.gain.cancelScheduledValues(now);
    output.gain.setValueAtTime(output.gain.value, now);
    output.gain.linearRampToValueAtTime(this.mix * NIGHT_LAYER_LEVEL, now + 1.6);
  }

  private tick(): void {
    if (this.stopped) return;
    const horizon = this.ctx.currentTime + 1.5;
    while (this.nextChordAt < horizon) {
      this.scheduleChord(this.nextChordAt, this.chordIndex);
      this.nextChordAt += NIGHT_CHORD_SECONDS;
      this.chordIndex++;
    }
    const cutoff = this.ctx.currentTime - 1;
    while (this.tracked.length > 0 && this.tracked[0].endsAt < cutoff) this.tracked.shift();
  }

  private scheduleChord(when: number, index: number): void {
    const ctx = this.ctx;
    const output = this.outputGain;
    if (!output) return;
    const notes = NIGHT_CHORDS[index % NIGHT_CHORDS.length];
    const dur = NIGHT_CHORD_SECONDS;
    const attack = 1.6;
    const release = 2.4;
    const end = when + dur + release;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 820;
    filter.Q.value = webAudioQ('lowpass', 0.5);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, when);
    env.gain.linearRampToValueAtTime(0.5, when + attack);
    env.gain.setValueAtTime(0.5, when + dur);
    env.gain.linearRampToValueAtTime(0, end);
    filter.connect(env);
    env.connect(output);
    for (const midi of notes) {
      const freq = midiToFreq(midi);
      for (const detune of [-5, 5]) {
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        osc.detune.value = detune;
        const g = ctx.createGain();
        g.gain.value = 0.2;
        osc.connect(g);
        g.connect(filter);
        osc.start(when);
        osc.stop(end + 0.05);
        trackSource(this.tracked, osc, end);
      }
    }
    const bell = ctx.createOscillator();
    bell.type = 'sine';
    bell.frequency.value = midiToFreq(notes[notes.length - 1] + 24);
    const bellEnv = ctx.createGain();
    bellEnv.gain.setValueAtTime(0, when + 0.6);
    bellEnv.gain.linearRampToValueAtTime(0.12, when + 0.66);
    bellEnv.gain.exponentialRampToValueAtTime(0.0005, when + 2.4);
    bellEnv.gain.setValueAtTime(0, when + 2.45);
    bell.connect(bellEnv);
    bellEnv.connect(output);
    bell.start(when + 0.6);
    bell.stop(when + 2.5);
    trackSource(this.tracked, bell, when + 2.5);
  }

  stop(fadeSeconds = 0.6): void {
    if (this.stopped) return;
    this.stopped = true;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    const now = this.ctx.currentTime;
    const output = this.outputGain;
    if (output) {
      output.gain.cancelScheduledValues(now);
      output.gain.setValueAtTime(output.gain.value, now);
      output.gain.linearRampToValueAtTime(0, now + fadeSeconds);
    }
    const stopAt = now + fadeSeconds + 0.02;
    for (const source of this.tracked) {
      try {
        source.node.stop(stopAt);
      } catch {
        // source may already have ended
      }
    }
    this.tracked.length = 0;
    safeTimeout(() => {
      output?.disconnect();
    }, (fadeSeconds + 0.15) * 1000);
  }

  get isStopped(): boolean {
    return this.stopped;
  }
}

const NIGHT_LAYER_LEVEL = 0.42;
const NIGHT_CHORD_SECONDS = 6;
/** Dmaj9 · Bm7 · Gmaj7 · A6 — the same progression the village score resolves to, an octave lower. */
const NIGHT_CHORDS: number[][] = [
  [50, 57, 62, 66],
  [47, 54, 62, 69],
  [43, 50, 59, 66],
  [45, 52, 61, 66],
];
