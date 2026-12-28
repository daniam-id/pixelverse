import { applyBiquad, biquadCoefficients, type BiquadType } from './dsp';
import { clamp, createRng, envelopeAt, generateNoiseBuffer, webAudioQ, type Envelope } from './theory';
import type {
  AudioBufferLike,
  AudioContextLike,
  AudioNodeLike,
  AudioParamLike,
  OscillatorNodeLike,
  SfxId,
} from './types';

export type EnvelopeSpec = Envelope;

export interface FilterSpec {
  type: BiquadType;
  freq: number;
  freqEnd?: number;
  q?: number;
  gain?: number;
}

export interface VibratoSpec {
  rate: number;
  depth: number;
  delay?: number;
}

interface LayerBase {
  start?: number;
  duration: number;
  env: EnvelopeSpec;
  gain: number;
  pan?: number;
}

export interface ToneLayer extends LayerBase {
  kind: 'tone';
  wave: OscillatorType;
  freq: number;
  freqEnd?: number;
  glide?: number;
  detune?: number;
  vibrato?: VibratoSpec;
  filter?: FilterSpec;
}

export interface NoiseLayer extends LayerBase {
  kind: 'noise';
  filter: FilterSpec;
  seed?: number;
}

export interface PartialSpec {
  ratio: number;
  gain: number;
  decay: number;
  detune?: number;
}

export interface PartialsLayer extends LayerBase {
  kind: 'partials';
  base: number;
  partials: PartialSpec[];
}

export type SfxLayer = ToneLayer | NoiseLayer | PartialsLayer;

export interface SfxRecipe {
  id: SfxId;
  duration: number;
  layers: SfxLayer[];
  variationPitch: number;
  variationGain: number;
}

export const SFX_IDS: SfxId[] = [
  'step-grass',
  'step-stone',
  'step-wood',
  'ui-click',
  'ui-open',
  'dialogue-blip',
  'chest-open',
  'bell',
  'plaque',
  'prompt',
  'rune',
  'gust',
  'keepsake',
  'discovery',
  'waystone',
  'crystal-a',
  'crystal-b',
  'crystal-c',
  'music-box',
  'lantern-tide',
];

const env = (
  attack: number,
  decay: number,
  sustain: number,
  release: number,
  peak: number,
): EnvelopeSpec => ({ attack, decay, sustain, release, peak });

export function layerEnd(layer: SfxLayer): number {
  const start = layer.start ?? 0;
  if (layer.kind === 'partials') return start + layer.duration + layer.env.release;
  return start + Math.max(layer.duration, layer.env.attack + layer.env.decay) + layer.env.release;
}

function defineRecipe(
  id: SfxId,
  layers: SfxLayer[],
  variationPitch = 0,
  variationGain = 0,
): SfxRecipe {
  const maxEnd = layers.reduce((max, layer) => Math.max(max, layerEnd(layer)), 0);
  return {
    id,
    duration: Math.ceil(maxEnd * 1000) / 1000,
    layers,
    variationPitch,
    variationGain,
  };
}

export const SFX_RECIPES: Record<SfxId, SfxRecipe> = {
  'step-grass': defineRecipe(
    'step-grass',
    [
      {
        kind: 'noise',
        filter: { type: 'lowpass', freq: 300, q: 0.7 },
        duration: 0.08,
        env: env(0.006, 0.07, 0, 0.05, 0.5),
        gain: 0.55,
        seed: 11,
      },
      {
        kind: 'tone',
        wave: 'sine',
        freq: 95,
        freqEnd: 58,
        glide: 0.07,
        duration: 0.07,
        env: env(0.005, 0.06, 0, 0.04, 0.45),
        gain: 0.5,
      },
      {
        kind: 'noise',
        filter: { type: 'bandpass', freq: 600, q: 0.7 },
        start: 0.005,
        duration: 0.065,
        env: env(0.012, 0.05, 0, 0.04, 0.08),
        gain: 0.18,
        seed: 12,
      },
    ],
    0.8,
    0.06,
  ),
  'step-stone': defineRecipe(
    'step-stone',
    [
      {
        kind: 'noise',
        filter: { type: 'bandpass', freq: 2400, q: 1.2 },
        duration: 0.014,
        env: env(0.001, 0.012, 0, 0.008, 0.5),
        gain: 0.5,
        seed: 21,
      },
      {
        kind: 'tone',
        wave: 'sine',
        freq: 150,
        freqEnd: 72,
        glide: 0.05,
        duration: 0.055,
        env: env(0.002, 0.05, 0, 0.03, 0.5),
        gain: 0.55,
      },
      {
        kind: 'noise',
        filter: { type: 'highpass', freq: 3500, q: 0.7 },
        start: 0.002,
        duration: 0.024,
        env: env(0.002, 0.02, 0, 0.015, 0.18),
        gain: 0.3,
        seed: 22,
      },
    ],
    0.8,
    0.06,
  ),
  'step-wood': defineRecipe(
    'step-wood',
    [
      {
        kind: 'tone',
        wave: 'triangle',
        freq: 240,
        freqEnd: 170,
        glide: 0.03,
        duration: 0.075,
        env: env(0.002, 0.07, 0, 0.04, 0.55),
        gain: 0.55,
      },
      {
        kind: 'noise',
        filter: { type: 'bandpass', freq: 900, q: 4 },
        duration: 0.055,
        env: env(0.002, 0.05, 0, 0.03, 0.35),
        gain: 0.5,
        seed: 31,
      },
      {
        kind: 'tone',
        wave: 'sine',
        freq: 460,
        duration: 0.04,
        env: env(0.002, 0.035, 0, 0.02, 0.2),
        gain: 0.35,
      },
    ],
    0.8,
    0.06,
  ),
  'ui-click': defineRecipe('ui-click', [
    {
      kind: 'tone',
      wave: 'sine',
      freq: 880,
      freqEnd: 820,
      glide: 0.02,
      duration: 0.035,
      env: env(0.002, 0.03, 0, 0.02, 0.35),
      gain: 0.45,
    },
    {
      kind: 'noise',
      filter: { type: 'bandpass', freq: 3200, q: 2 },
      duration: 0.01,
      env: env(0.001, 0.008, 0, 0.006, 0.2),
      gain: 0.3,
      seed: 41,
    },
  ]),
  'ui-open': defineRecipe('ui-open', [
    {
      kind: 'tone',
      wave: 'sine',
      freq: 523.25,
      freqEnd: 783.99,
      glide: 0.16,
      duration: 0.18,
      env: env(0.012, 0.12, 0.25, 0.12, 0.35),
      gain: 0.4,
    },
    {
      kind: 'tone',
      wave: 'triangle',
      freq: 783.99,
      freqEnd: 1046.5,
      glide: 0.16,
      start: 0.07,
      duration: 0.16,
      env: env(0.012, 0.1, 0.2, 0.12, 0.22),
      gain: 0.3,
    },
    {
      kind: 'noise',
      filter: { type: 'bandpass', freq: 2500, freqEnd: 5000, q: 1.2 },
      duration: 0.15,
      env: env(0.03, 0.12, 0, 0.08, 0.12),
      gain: 0.25,
      seed: 51,
    },
  ]),
  'dialogue-blip': defineRecipe(
    'dialogue-blip',
    [
      {
        kind: 'tone',
        wave: 'triangle',
        freq: 520,
        freqEnd: 500,
        glide: 0.02,
        duration: 0.05,
        env: env(0.004, 0.045, 0.15, 0.03, 0.4),
        gain: 0.45,
      },
      {
        kind: 'tone',
        wave: 'sine',
        freq: 1040,
        freqEnd: 1000,
        glide: 0.02,
        duration: 0.035,
        env: env(0.004, 0.03, 0.05, 0.02, 0.12),
        gain: 0.25,
      },
    ],
    2.5,
    0.05,
  ),
  'chest-open': defineRecipe('chest-open', [
    {
      kind: 'tone',
      wave: 'triangle',
      freq: 140,
      freqEnd: 210,
      glide: 0.3,
      filter: { type: 'bandpass', freq: 700, q: 3 },
      vibrato: { rate: 11, depth: 18 },
      duration: 0.3,
      env: env(0.03, 0.12, 0.35, 0.1, 0.3),
      gain: 0.35,
    },
    {
      kind: 'tone',
      wave: 'sawtooth',
      freq: 160,
      freqEnd: 240,
      glide: 0.22,
      start: 0.05,
      filter: { type: 'bandpass', freq: 1100, q: 4 },
      vibrato: { rate: 13, depth: 14 },
      duration: 0.22,
      env: env(0.02, 0.1, 0.25, 0.08, 0.18),
      gain: 0.18,
    },
    {
      kind: 'tone',
      wave: 'sine',
      freq: 120,
      freqEnd: 70,
      glide: 0.06,
      start: 0.28,
      duration: 0.085,
      env: env(0.003, 0.08, 0, 0.05, 0.4),
      gain: 0.45,
    },
    {
      kind: 'tone',
      wave: 'sine',
      freq: 1174.66,
      start: 0.32,
      duration: 0.25,
      env: env(0.004, 0.22, 0, 0.25, 0.22),
      gain: 0.3,
      pan: -0.3,
    },
    {
      kind: 'tone',
      wave: 'sine',
      freq: 1479.98,
      start: 0.39,
      duration: 0.25,
      env: env(0.004, 0.22, 0, 0.25, 0.22),
      gain: 0.3,
      pan: 0.3,
    },
    {
      kind: 'tone',
      wave: 'sine',
      freq: 1760,
      start: 0.46,
      duration: 0.25,
      env: env(0.004, 0.22, 0, 0.25, 0.22),
      gain: 0.3,
      pan: -0.3,
    },
    {
      kind: 'tone',
      wave: 'sine',
      freq: 2349.32,
      start: 0.53,
      duration: 0.25,
      env: env(0.004, 0.22, 0, 0.25, 0.22),
      gain: 0.3,
      pan: 0.3,
    },
  ]),
  bell: defineRecipe('bell', [
    {
      kind: 'partials',
      base: 440,
      duration: 2.6,
      env: env(0.004, 0.2, 0, 0.3, 0.5),
      gain: 0.55,
      partials: [
        { ratio: 0.5, gain: 0.35, decay: 1.6 },
        { ratio: 1, gain: 0.5, decay: 1.2 },
        { ratio: 1.19, gain: 0.25, decay: 0.9 },
        { ratio: 1.5, gain: 0.2, decay: 0.7 },
        { ratio: 2, gain: 0.18, decay: 0.55 },
        { ratio: 2.51, gain: 0.12, decay: 0.4 },
        { ratio: 2.66, gain: 0.1, decay: 0.35 },
        { ratio: 3.01, gain: 0.08, decay: 0.3 },
        { ratio: 4.1, gain: 0.05, decay: 0.22 },
        { ratio: 5.4, gain: 0.03, decay: 0.16 },
      ],
    },
    {
      kind: 'noise',
      filter: { type: 'bandpass', freq: 3000, q: 1 },
      duration: 0.018,
      env: env(0.001, 0.015, 0, 0.01, 0.25),
      gain: 0.3,
      seed: 81,
    },
  ]),
  plaque: defineRecipe('plaque', [
    {
      kind: 'noise',
      filter: { type: 'bandpass', freq: 3200, q: 0.9 },
      duration: 0.16,
      env: env(0.02, 0.12, 0.2, 0.1, 0.22),
      gain: 0.5,
      seed: 91,
    },
    {
      kind: 'noise',
      filter: { type: 'highpass', freq: 2000, q: 0.7 },
      start: 0.06,
      duration: 0.12,
      env: env(0.015, 0.1, 0.1, 0.08, 0.15),
      gain: 0.42,
      seed: 92,
    },
    {
      kind: 'tone',
      wave: 'sine',
      freq: 320,
      start: 0.01,
      duration: 0.035,
      env: env(0.003, 0.03, 0, 0.02, 0.12),
      gain: 0.3,
    },
  ]),
  prompt: defineRecipe('prompt', [
    {
      kind: 'tone',
      wave: 'sine',
      freq: 659.25,
      duration: 0.3,
      env: env(0.008, 0.25, 0, 0.25, 0.3),
      gain: 0.4,
    },
    {
      kind: 'tone',
      wave: 'sine',
      freq: 987.77,
      start: 0.06,
      duration: 0.25,
      env: env(0.008, 0.22, 0, 0.25, 0.2),
      gain: 0.32,
    },
    {
      kind: 'tone',
      wave: 'sine',
      freq: 1318.51,
      start: 0.12,
      duration: 0.2,
      env: env(0.006, 0.18, 0, 0.2, 0.1),
      gain: 0.25,
    },
  ]),
  rune: defineRecipe('rune', [
    {
      kind: 'partials',
      base: 523.25,
      duration: 1.9,
      env: env(0.006, 0.35, 0, 0.5, 0.5),
      gain: 0.5,
      partials: [
        { ratio: 1, gain: 0.5, decay: 1.1 },
        { ratio: 1.5, gain: 0.32, decay: 0.9 },
        { ratio: 2, gain: 0.24, decay: 0.7 },
        { ratio: 2.52, gain: 0.16, decay: 0.5 },
        { ratio: 3.01, gain: 0.1, decay: 0.35 },
      ],
    },
    {
      kind: 'tone',
      wave: 'sine',
      freq: 783.99,
      start: 0.09,
      duration: 0.9,
      env: env(0.01, 0.3, 0, 0.4, 0.22),
      gain: 0.3,
    },
    {
      kind: 'tone',
      wave: 'sine',
      freq: 1046.5,
      start: 0.18,
      duration: 0.8,
      env: env(0.01, 0.28, 0, 0.4, 0.18),
      gain: 0.26,
    },
    {
      kind: 'noise',
      filter: { type: 'highpass', freq: 5200, q: 0.8 },
      start: 0.02,
      duration: 0.3,
      env: env(0.02, 0.22, 0, 0.2, 0.12),
      gain: 0.22,
      seed: 111,
    },
  ]),
  gust: defineRecipe(
    'gust',
    [
      {
        kind: 'noise',
        filter: { type: 'bandpass', freq: 420, freqEnd: 1500, q: 0.9 },
        duration: 1.15,
        env: env(0.28, 0.42, 0.18, 0.5, 0.5),
        gain: 0.42,
        seed: 121,
      },
      {
        kind: 'noise',
        filter: { type: 'highpass', freq: 2400, q: 0.7 },
        start: 0.18,
        duration: 0.7,
        env: env(0.2, 0.3, 0, 0.35, 0.2),
        gain: 0.2,
        seed: 122,
      },
      {
        kind: 'tone',
        wave: 'sine',
        freq: 196,
        freqEnd: 147,
        glide: 0.9,
        duration: 0.9,
        env: env(0.2, 0.4, 0, 0.4, 0.16),
        gain: 0.2,
      },
    ],
    0.05,
    0.05,
  ),
  keepsake: defineRecipe(
    'keepsake',
    [
      {
        kind: 'partials',
        base: 1318.51,
        duration: 1.1,
        env: env(0.004, 0.25, 0, 0.45, 0.42),
        gain: 0.42,
        partials: [
          { ratio: 1, gain: 0.5, decay: 0.9 },
          { ratio: 1.5, gain: 0.3, decay: 0.7 },
          { ratio: 2, gain: 0.22, decay: 0.5 },
          { ratio: 3, gain: 0.1, decay: 0.3 },
        ],
      },
      {
        kind: 'tone',
        wave: 'sine',
        freq: 1975.53,
        start: 0.11,
        duration: 0.8,
        env: env(0.005, 0.22, 0, 0.4, 0.26),
        gain: 0.3,
        pan: 0.2,
      },
      {
        kind: 'tone',
        wave: 'sine',
        freq: 2637.02,
        start: 0.2,
        duration: 0.6,
        env: env(0.004, 0.18, 0, 0.35, 0.16),
        gain: 0.22,
        pan: -0.2,
      },
    ],
    0.02,
    0.04,
  ),
  discovery: defineRecipe(
    'discovery',
    [
      {
        kind: 'tone',
        wave: 'sine',
        freq: 587.33,
        duration: 0.5,
        env: env(0.02, 0.2, 0.2, 0.3, 0.3),
        gain: 0.34,
      },
      {
        kind: 'tone',
        wave: 'sine',
        freq: 739.99,
        start: 0.12,
        duration: 0.5,
        env: env(0.02, 0.2, 0.2, 0.3, 0.3),
        gain: 0.32,
      },
      {
        kind: 'tone',
        wave: 'sine',
        freq: 880,
        start: 0.24,
        duration: 0.7,
        env: env(0.02, 0.24, 0.15, 0.4, 0.3),
        gain: 0.3,
      },
      {
        kind: 'noise',
        filter: { type: 'highpass', freq: 4200, q: 0.7 },
        start: 0.1,
        duration: 0.5,
        env: env(0.12, 0.2, 0, 0.25, 0.1),
        gain: 0.16,
        seed: 131,
      },
    ],
    0.01,
    0.03,
  ),
  waystone: defineRecipe(
    'waystone',
    [
      {
        kind: 'tone',
        wave: 'sine',
        freq: 110,
        freqEnd: 164.81,
        glide: 0.8,
        duration: 1.3,
        env: env(0.12, 0.3, 0.4, 0.5, 0.4),
        gain: 0.4,
      },
      {
        kind: 'partials',
        base: 329.63,
        start: 0.08,
        duration: 1.2,
        env: env(0.1, 0.3, 0.2, 0.5, 0.34),
        gain: 0.32,
        partials: [
          { ratio: 1, gain: 0.5, decay: 1.0 },
          { ratio: 1.5, gain: 0.3, decay: 0.8 },
          { ratio: 2, gain: 0.2, decay: 0.6 },
          { ratio: 2.52, gain: 0.12, decay: 0.45 },
        ],
      },
      {
        kind: 'noise',
        filter: { type: 'bandpass', freq: 900, freqEnd: 3200, q: 1.1 },
        start: 0.05,
        duration: 0.9,
        env: env(0.3, 0.25, 0.1, 0.35, 0.2),
        gain: 0.22,
        seed: 141,
      },
    ],
    0.01,
    0.03,
  ),
  'crystal-a': defineRecipe(
    'crystal-a',
    [
      {
        kind: 'partials',
        base: 1174.66,
        duration: 1.4,
        env: env(0.004, 0.22, 0, 0.5, 0.44),
        gain: 0.44,
        partials: [
          { ratio: 1, gain: 0.5, decay: 1.1 },
          { ratio: 2.01, gain: 0.24, decay: 0.7 },
          { ratio: 3.02, gain: 0.12, decay: 0.45 },
          { ratio: 4.1, gain: 0.06, decay: 0.3 },
        ],
      },
      {
        kind: 'tone',
        wave: 'sine',
        freq: 587.33,
        duration: 0.9,
        env: env(0.006, 0.2, 0, 0.4, 0.16),
        gain: 0.2,
      },
    ],
  ),
  'crystal-b': defineRecipe(
    'crystal-b',
    [
      {
        kind: 'partials',
        base: 1479.98,
        duration: 1.4,
        env: env(0.004, 0.22, 0, 0.5, 0.44),
        gain: 0.44,
        partials: [
          { ratio: 1, gain: 0.5, decay: 1.1 },
          { ratio: 2.01, gain: 0.24, decay: 0.7 },
          { ratio: 3.02, gain: 0.12, decay: 0.45 },
          { ratio: 4.1, gain: 0.06, decay: 0.3 },
        ],
      },
      {
        kind: 'tone',
        wave: 'sine',
        freq: 739.99,
        duration: 0.9,
        env: env(0.006, 0.2, 0, 0.4, 0.16),
        gain: 0.2,
      },
    ],
  ),
  'crystal-c': defineRecipe(
    'crystal-c',
    [
      {
        kind: 'partials',
        base: 1760,
        duration: 1.4,
        env: env(0.004, 0.22, 0, 0.5, 0.44),
        gain: 0.44,
        partials: [
          { ratio: 1, gain: 0.5, decay: 1.1 },
          { ratio: 2.01, gain: 0.24, decay: 0.7 },
          { ratio: 3.02, gain: 0.12, decay: 0.45 },
          { ratio: 4.1, gain: 0.06, decay: 0.3 },
        ],
      },
      {
        kind: 'tone',
        wave: 'sine',
        freq: 880,
        duration: 0.9,
        env: env(0.006, 0.2, 0, 0.4, 0.16),
        gain: 0.2,
      },
    ],
  ),
  'music-box': defineRecipe(
    'music-box',
    [
      { kind: 'partials', base: 1174.66, duration: 0.5, env: env(0.003, 0.18, 0, 0.3, 0.34), gain: 0.34, partials: [{ ratio: 1, gain: 0.5, decay: 0.5 }, { ratio: 2.01, gain: 0.2, decay: 0.3 }, { ratio: 3.02, gain: 0.08, decay: 0.2 }] },
      { kind: 'partials', base: 880, start: 0.22, duration: 0.5, env: env(0.003, 0.18, 0, 0.3, 0.32), gain: 0.32, partials: [{ ratio: 1, gain: 0.5, decay: 0.5 }, { ratio: 2.01, gain: 0.2, decay: 0.3 }, { ratio: 3.02, gain: 0.08, decay: 0.2 }] },
      { kind: 'partials', base: 1479.98, start: 0.44, duration: 0.5, env: env(0.003, 0.18, 0, 0.3, 0.34), gain: 0.34, partials: [{ ratio: 1, gain: 0.5, decay: 0.5 }, { ratio: 2.01, gain: 0.2, decay: 0.3 }, { ratio: 3.02, gain: 0.08, decay: 0.2 }] },
      { kind: 'partials', base: 1318.51, start: 0.66, duration: 0.5, env: env(0.003, 0.18, 0, 0.3, 0.32), gain: 0.32, partials: [{ ratio: 1, gain: 0.5, decay: 0.5 }, { ratio: 2.01, gain: 0.2, decay: 0.3 }, { ratio: 3.02, gain: 0.08, decay: 0.2 }] },
      { kind: 'partials', base: 1174.66, start: 0.88, duration: 0.5, env: env(0.003, 0.18, 0, 0.3, 0.34), gain: 0.34, partials: [{ ratio: 1, gain: 0.5, decay: 0.5 }, { ratio: 2.01, gain: 0.2, decay: 0.3 }, { ratio: 3.02, gain: 0.08, decay: 0.2 }] },
      { kind: 'partials', base: 1760, start: 1.1, duration: 0.9, env: env(0.003, 0.22, 0, 0.5, 0.36), gain: 0.36, partials: [{ ratio: 1, gain: 0.5, decay: 0.9 }, { ratio: 2.01, gain: 0.2, decay: 0.5 }, { ratio: 3.02, gain: 0.08, decay: 0.3 }] },
      { kind: 'tone', wave: 'sine', freq: 587.33, start: 1.1, duration: 0.9, env: env(0.01, 0.25, 0, 0.5, 0.16), gain: 0.16 },
    ],
  ),
  'lantern-tide': defineRecipe(
    'lantern-tide',
    [
      {
        kind: 'tone',
        wave: 'triangle',
        freq: 293.66,
        duration: 1.8,
        env: env(0.5, 0.4, 0.5, 0.7, 0.24),
        gain: 0.24,
      },
      {
        kind: 'tone',
        wave: 'triangle',
        freq: 440,
        start: 0.15,
        duration: 1.7,
        env: env(0.5, 0.4, 0.5, 0.7, 0.22),
        gain: 0.22,
      },
      {
        kind: 'tone',
        wave: 'sine',
        freq: 739.99,
        start: 0.3,
        duration: 1.5,
        env: env(0.45, 0.35, 0.4, 0.6, 0.18),
        gain: 0.18,
      },
      {
        kind: 'noise',
        filter: { type: 'bandpass', freq: 600, freqEnd: 2400, q: 0.8 },
        duration: 1.6,
        env: env(0.6, 0.4, 0.2, 0.5, 0.16),
        gain: 0.16,
        seed: 151,
      },
    ],
    0.01,
    0.03,
  ),
};

export function getSfxRecipe(id: SfxId): SfxRecipe {
  return SFX_RECIPES[id];
}

function hashString(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function panGains(pan: number): [number, number] {
  const angle = ((clamp(pan, -1, 1) + 1) * Math.PI) / 4;
  return [Math.cos(angle), Math.sin(angle)];
}

function oscillatorSample(wave: OscillatorType, phase: number): number {
  const turns = phase / (2 * Math.PI);
  const frac = turns - Math.floor(turns);
  switch (wave) {
    case 'triangle':
      return 1 - 4 * Math.abs(frac - 0.5);
    case 'sawtooth':
      return 2 * frac - 1;
    case 'square':
      return frac < 0.5 ? 1 : -1;
    default:
      return Math.sin(phase);
  }
}

function applyFilterSpec(
  input: Float32Array,
  filter: FilterSpec,
  sampleRate: number,
  pitch: number,
): Float32Array {
  const freq = filter.freq * pitch;
  const q = filter.q ?? 0.7;
  const gain = filter.gain ?? 0;
  if (filter.freqEnd === undefined) {
    return applyBiquad(input, biquadCoefficients(filter.type, freq, q, gain, sampleRate));
  }
  const freqEnd = filter.freqEnd * pitch;
  const out = new Float32Array(input.length);
  let z1 = 0;
  let z2 = 0;
  let coeffs = biquadCoefficients(filter.type, freq, q, gain, sampleRate);
  const block = 32;
  for (let i = 0; i < input.length; i++) {
    if (i % block === 0) {
      const k = Math.min(1, i / Math.max(1, input.length - 1));
      const f = freq * Math.pow(freqEnd / freq, k);
      coeffs = biquadCoefficients(filter.type, f, q, gain, sampleRate);
    }
    const x = input[i];
    const y = coeffs.b0 * x + z1;
    z1 = coeffs.b1 * x - coeffs.a1 * y + z2;
    z2 = coeffs.b2 * x - coeffs.a2 * y;
    out[i] = y;
  }
  return out;
}

export function renderSfxOffline(
  id: SfxId,
  sampleRate = 48000,
  variation = 0,
): [Float32Array, Float32Array] {
  const recipe = SFX_RECIPES[id];
  const length = Math.ceil(recipe.duration * sampleRate);
  const left = new Float32Array(length);
  const right = new Float32Array(length);
  const pitch = Math.pow(2, (variation * recipe.variationPitch) / 12);
  const gainMult = 1 + variation * recipe.variationGain;
  const baseSeed = hashString(id);

  recipe.layers.forEach((layer, layerIndex) => {
    const startSample = Math.floor((layer.start ?? 0) * sampleRate);
    const [gl, gr] = panGains(layer.pan ?? 0);

    if (layer.kind === 'tone') {
      const total = Math.ceil(
        (Math.max(layer.duration, layer.env.attack + layer.env.decay) + layer.env.release) * sampleRate,
      );
      const raw = new Float32Array(total);
      const f0 = layer.freq * pitch;
      const f1 = (layer.freqEnd ?? layer.freq) * pitch;
      const glide = layer.glide ?? layer.duration;
      let phase = 0;
      for (let i = 0; i < total; i++) {
        const t = i / sampleRate;
        let f = f0;
        if (layer.freqEnd !== undefined && glide > 0) {
          const k = Math.min(1, t / glide);
          f = f0 * Math.pow(f1 / f0, k);
        }
        if (layer.vibrato) {
          const delay = layer.vibrato.delay ?? 0;
          const ramp = clamp((t - delay) / 0.15, 0, 1);
          const cents = layer.vibrato.depth * ramp * Math.sin(2 * Math.PI * layer.vibrato.rate * t);
          f *= Math.pow(2, cents / 1200);
        }
        phase += (2 * Math.PI * f) / sampleRate;
        raw[i] = oscillatorSample(layer.wave, phase);
      }
      const filtered = layer.filter ? applyFilterSpec(raw, layer.filter, sampleRate, pitch) : raw;
      for (let i = 0; i < total; i++) {
        const idx = startSample + i;
        if (idx >= length) break;
        const t = i / sampleRate;
        const amp = envelopeAt(t, layer.duration, layer.env) * layer.gain * gainMult;
        left[idx] += filtered[i] * amp * gl;
        right[idx] += filtered[i] * amp * gr;
      }
    } else if (layer.kind === 'noise') {
      const total = Math.ceil(
        (Math.max(layer.duration, layer.env.attack + layer.env.decay) + layer.env.release) * sampleRate,
      );
      const rng = createRng(baseSeed + layerIndex * 7919 + (layer.seed ?? 0) * 104729);
      const raw = new Float32Array(total);
      for (let i = 0; i < total; i++) raw[i] = rng() * 2 - 1;
      const filtered = applyFilterSpec(raw, layer.filter, sampleRate, pitch);
      for (let i = 0; i < total; i++) {
        const idx = startSample + i;
        if (idx >= length) break;
        const t = i / sampleRate;
        const amp = envelopeAt(t, layer.duration, layer.env) * layer.gain * gainMult;
        left[idx] += filtered[i] * amp * gl;
        right[idx] += filtered[i] * amp * gr;
      }
    } else {
      for (const partial of layer.partials) {
        const naturalEnd = layer.env.attack + partial.decay * 6;
        const ringEnd = Math.min(layer.duration, naturalEnd);
        const fade = ringEnd === layer.duration ? layer.env.release : 0.02;
        const total = Math.ceil((ringEnd + fade) * sampleRate);
        const freq =
          layer.base * partial.ratio * pitch * Math.pow(2, (partial.detune ?? 0) / 1200);
        const peak = partial.gain * layer.gain * gainMult * layer.env.peak;
        let phase = 0;
        for (let i = 0; i < total; i++) {
          const idx = startSample + i;
          if (idx >= length) break;
          const t = i / sampleRate;
          phase += (2 * Math.PI * freq) / sampleRate;
          const attack = layer.env.attack > 0 ? Math.min(1, t / layer.env.attack) : 1;
          const decay = Math.exp(-t / partial.decay);
          const release = t > ringEnd ? Math.max(0, 1 - (t - ringEnd) / fade) : 1;
          const sample = Math.sin(phase) * peak * attack * decay * release;
          left[idx] += sample * gl;
          right[idx] += sample * gr;
        }
      }
    }
  });

  return [left, right];
}

export interface SfxScheduleOptions {
  variation?: number;
  noiseBuffer?: AudioBufferLike;
  track?: (node: { stop(when: number): void }, endsAt: number) => void;
}

function applyEnvelopeParam(
  param: AudioParamLike,
  when: number,
  layer: SfxLayer,
  gainMult: number,
): number {
  const envSpec = layer.env;
  const peak = envSpec.peak * layer.gain * gainMult;
  const holdEnd = when + Math.max(layer.duration, envSpec.attack + envSpec.decay);
  const end = holdEnd + envSpec.release;
  param.setValueAtTime(0, when);
  param.linearRampToValueAtTime(peak, when + envSpec.attack);
  if (envSpec.decay > 0) {
    param.linearRampToValueAtTime(peak * envSpec.sustain, when + envSpec.attack + envSpec.decay);
  } else {
    param.setValueAtTime(peak * envSpec.sustain, when + envSpec.attack);
  }
  param.setValueAtTime(peak * envSpec.sustain, holdEnd);
  param.linearRampToValueAtTime(0, end);
  return end;
}

function scheduleToneLayer(
  ctx: AudioContextLike,
  layer: ToneLayer,
  when: number,
  destination: AudioNodeLike,
  pitch: number,
  gainMult: number,
  track: (node: { stop(when: number): void }, endsAt: number) => void,
): void {
  const osc = ctx.createOscillator();
  osc.type = layer.wave;
  const f0 = layer.freq * pitch;
  const f1 = (layer.freqEnd ?? layer.freq) * pitch;
  osc.frequency.setValueAtTime(f0, when);
  if (layer.freqEnd !== undefined && layer.glide && layer.glide > 0) {
    osc.frequency.exponentialRampToValueAtTime(f1, when + layer.glide);
  }
  if (layer.detune) osc.detune.value = layer.detune;

  let vibratoNode: OscillatorNodeLike | null = null;
  if (layer.vibrato) {
    vibratoNode = ctx.createOscillator();
    vibratoNode.type = 'sine';
    vibratoNode.frequency.value = layer.vibrato.rate;
    const vibratoGain = ctx.createGain();
    const delay = layer.vibrato.delay ?? 0;
    vibratoGain.gain.setValueAtTime(0, when);
    vibratoGain.gain.linearRampToValueAtTime(layer.vibrato.depth, when + delay + 0.15);
    vibratoNode.connect(vibratoGain);
    vibratoGain.connect(osc.detune);
  }

  const envGain = ctx.createGain();
  const end = applyEnvelopeParam(envGain.gain, when, layer, gainMult);
  const pan = ctx.createStereoPanner();
  pan.pan.value = layer.pan ?? 0;

  let head: AudioNodeLike = osc;
  if (layer.filter) {
    const filter = ctx.createBiquadFilter();
    filter.type = layer.filter.type;
    filter.frequency.setValueAtTime(layer.filter.freq * pitch, when);
    if (layer.filter.freqEnd !== undefined) {
      filter.frequency.exponentialRampToValueAtTime(
        layer.filter.freqEnd * pitch,
        when + (layer.glide ?? layer.duration),
      );
    }
    filter.Q.value = webAudioQ(layer.filter.type, layer.filter.q ?? 0.7);
    filter.gain.value = layer.filter.gain ?? 0;
    osc.connect(filter);
    head = filter;
  }
  head.connect(envGain);
  envGain.connect(pan);
  pan.connect(destination);

  const stopAt = end + 0.02;
  osc.start(when);
  osc.stop(stopAt);
  track(osc, end);
  if (vibratoNode) {
    vibratoNode.start(when);
    vibratoNode.stop(stopAt);
    track(vibratoNode, end);
  }
}

function scheduleNoiseLayer(
  ctx: AudioContextLike,
  layer: NoiseLayer,
  when: number,
  destination: AudioNodeLike,
  pitch: number,
  gainMult: number,
  noiseBuffer: AudioBufferLike,
  track: (node: { stop(when: number): void }, endsAt: number) => void,
): void {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = layer.filter.type;
  filter.frequency.setValueAtTime(layer.filter.freq * pitch, when);
  if (layer.filter.freqEnd !== undefined) {
    filter.frequency.exponentialRampToValueAtTime(layer.filter.freqEnd * pitch, when + layer.duration);
  }
  filter.Q.value = webAudioQ(layer.filter.type, layer.filter.q ?? 0.7);
  filter.gain.value = layer.filter.gain ?? 0;
  const envGain = ctx.createGain();
  const end = applyEnvelopeParam(envGain.gain, when, layer, gainMult);
  const pan = ctx.createStereoPanner();
  pan.pan.value = layer.pan ?? 0;
  src.connect(filter);
  filter.connect(envGain);
  envGain.connect(pan);
  pan.connect(destination);
  const bufferDuration = noiseBuffer.duration > 0 ? noiseBuffer.duration : 1;
  const offset = ((layer.seed ?? 0) * 0.137) % Math.max(0.01, bufferDuration * 0.75);
  src.start(when, offset);
  src.stop(end + 0.02);
  track(src, end);
}

function schedulePartialsLayer(
  ctx: AudioContextLike,
  layer: PartialsLayer,
  when: number,
  destination: AudioNodeLike,
  pitch: number,
  gainMult: number,
  track: (node: { stop(when: number): void }, endsAt: number) => void,
): void {
  const pan = ctx.createStereoPanner();
  pan.pan.value = layer.pan ?? 0;
  pan.connect(destination);
  for (const partial of layer.partials) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value =
      layer.base * partial.ratio * pitch * Math.pow(2, (partial.detune ?? 0) / 1200);
    const g = ctx.createGain();
    const peak = partial.gain * layer.gain * gainMult * layer.env.peak;
    const naturalEnd = layer.env.attack + partial.decay * 6;
    const ringEnd = Math.min(layer.duration, naturalEnd);
    const fade = ringEnd === layer.duration ? layer.env.release : 0.02;
    const end = when + ringEnd + fade;
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(peak, when + layer.env.attack);
    g.gain.exponentialRampToValueAtTime(
      Math.max(0.0001, peak * Math.exp(-ringEnd / partial.decay)),
      when + ringEnd,
    );
    g.gain.linearRampToValueAtTime(0, end);
    osc.connect(g);
    g.connect(pan);
    osc.start(when);
    osc.stop(end + 0.02);
    track(osc, end);
  }
}

export function scheduleSfxRecipe(
  ctx: AudioContextLike,
  recipe: SfxRecipe,
  when: number,
  destination: AudioNodeLike,
  opts: SfxScheduleOptions = {},
): void {
  const variation = clamp(opts.variation ?? 0, -1, 1);
  const pitch = Math.pow(2, (variation * recipe.variationPitch) / 12);
  const gainMult = 1 + variation * recipe.variationGain;
  const track = opts.track ?? (() => {});
  let noiseBuffer = opts.noiseBuffer;
  if (!noiseBuffer) {
    const data = generateNoiseBuffer(ctx.sampleRate, 1, 99, 1)[0];
    const buffer = ctx.createBuffer(1, data.length, ctx.sampleRate);
    buffer.getChannelData(0).set(data);
    noiseBuffer = buffer;
  }
  for (const layer of recipe.layers) {
    const layerWhen = when + (layer.start ?? 0);
    if (layer.kind === 'tone') {
      scheduleToneLayer(ctx, layer, layerWhen, destination, pitch, gainMult, track);
    } else if (layer.kind === 'noise') {
      scheduleNoiseLayer(ctx, layer, layerWhen, destination, pitch, gainMult, noiseBuffer, track);
    } else {
      schedulePartialsLayer(ctx, layer, layerWhen, destination, pitch, gainMult, track);
    }
  }
}
