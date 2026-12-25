export const A4_MIDI = 69;
export const A4_FREQ = 440;

export function midiToFreq(midi: number): number {
  if (!Number.isFinite(midi)) throw new Error(`Invalid MIDI note: ${midi}`);
  return A4_FREQ * Math.pow(2, (midi - A4_MIDI) / 12);
}

const NOTE_SEMITONES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function noteToMidi(note: string): number {
  const match = /^([A-G])([#b]?)(-?\d+)$/.exec(note);
  if (!match) throw new Error(`Invalid note name: ${note}`);
  const letter = match[1];
  const accidental = match[2];
  const octave = Number(match[3]);
  const base = NOTE_SEMITONES[letter];
  const offset = accidental === '#' ? 1 : accidental === 'b' ? -1 : 0;
  return (octave + 1) * 12 + base + offset;
}

export function noteToFreq(note: string): number {
  return midiToFreq(noteToMidi(note));
}

export const D_MAJOR_PITCH_CLASSES = [2, 4, 6, 7, 9, 11, 1] as const;

export function isInDMajor(midi: number): boolean {
  const pc = ((midi % 12) + 12) % 12;
  return (D_MAJOR_PITCH_CLASSES as readonly number[]).includes(pc);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function humanize(rng: () => number, amount: number): number {
  const value = (rng() * 2 - 1) * amount;
  return value === 0 ? 0 : value;
}

export interface Envelope {
  attack: number;
  decay: number;
  sustain: number;
  release: number;
  peak: number;
}

export function envelopeAt(t: number, duration: number, env: Envelope): number {
  if (!(t > 0)) return 0;
  const release = Math.max(0, env.release);
  const end = duration + release;
  if (t >= end) return 0;
  const peak = Math.max(0, env.peak);
  const attack = Math.max(0, env.attack);
  const decay = Math.max(0, env.decay);
  const sustain = clamp(env.sustain, 0, 1);
  let level: number;
  if (attack > 0 && t < attack) {
    level = peak * (t / attack);
  } else if (decay > 0 && t < attack + decay) {
    const k = (t - attack) / decay;
    level = peak * (1 - k * (1 - sustain));
  } else {
    level = peak * sustain;
  }
  if (t > duration) {
    if (release <= 0) return 0;
    const k = (t - duration) / release;
    level *= 1 - k;
  }
  return clamp(level, 0, peak);
}

export function exponentialDecay(t: number, tau: number): number {
  if (t <= 0) return 1;
  if (tau <= 0) return 0;
  return Math.exp(-t / tau);
}

export interface VoiceSlot {
  id: string;
  startedAt: number;
  endsAt: number;
}

export function allocateVoice(
  voices: VoiceSlot[],
  maxVoices: number,
  now: number,
  incoming: VoiceSlot,
): { voices: VoiceSlot[]; evicted: VoiceSlot | null } {
  const live = voices.filter((voice) => voice.endsAt > now);
  if (maxVoices <= 0) return { voices: live, evicted: incoming };
  let evicted: VoiceSlot | null = null;
  if (live.length >= maxVoices) {
    let oldest = 0;
    for (let i = 1; i < live.length; i++) {
      if (live[i].startedAt < live[oldest].startedAt) oldest = i;
    }
    evicted = live[oldest];
    live.splice(oldest, 1);
  }
  live.push(incoming);
  return { voices: live, evicted };
}

export function generateReverbImpulse(
  sampleRate: number,
  duration: number,
  decay: number,
  seed = 7,
): [Float32Array, Float32Array] {
  const length = Math.max(1, Math.floor(sampleRate * duration));
  const preDelay = Math.min(length, Math.floor(sampleRate * 0.018));
  const rng = createRng(seed);
  const channels: [Float32Array, Float32Array] = [new Float32Array(length), new Float32Array(length)];
  const rt60 = Math.max(0.05, decay);
  const tapTimes = [
    [0.011, 0.019, 0.031, 0.043],
    [0.013, 0.023, 0.037, 0.047],
  ];
  const tapGains = [0.5, 0.38, 0.28, 0.2];

  for (let ch = 0; ch < 2; ch++) {
    const out = channels[ch];
    let lp = 0;
    for (let i = preDelay; i < length; i++) {
      const t = (i - preDelay) / sampleRate;
      const env = Math.exp((-6.907755 * t) / rt60);
      const white = rng() * 2 - 1;
      const damp = 0.55 - 0.42 * Math.min(1, t / duration);
      lp += (white - lp) * damp;
      out[i] = lp * env;
    }
    for (let k = 0; k < tapTimes[ch].length; k++) {
      const idx = Math.floor(tapTimes[ch][k] * sampleRate);
      if (idx < length) out[idx] += tapGains[k] * (rng() * 2 - 1) * 0.6;
    }
  }

  let peak = 0;
  for (const out of channels) {
    for (let i = 0; i < out.length; i++) peak = Math.max(peak, Math.abs(out[i]));
  }
  if (peak > 0) {
    const scale = 0.9 / peak;
    for (const out of channels) {
      for (let i = 0; i < out.length; i++) out[i] *= scale;
    }
  }
  return channels;
}

export function generateNoiseBuffer(
  sampleRate: number,
  duration: number,
  seed = 1,
  channels = 1,
): Float32Array[] {
  const length = Math.max(1, Math.floor(sampleRate * duration));
  const rng = createRng(seed);
  const out: Float32Array[] = [];
  for (let ch = 0; ch < channels; ch++) {
    const data = new Float32Array(length);
    for (let i = 0; i < length; i++) data[i] = rng() * 2 - 1;
    out.push(data);
  }
  return out;
}

export function convolverNormalizationScale(channels: Float32Array[], sampleRate: number): number {
  const numberOfChannels = channels.length;
  const length = channels[0]?.length ?? 0;
  let power = 0;
  for (const channel of channels) {
    for (let i = 0; i < length; i++) power += channel[i] * channel[i];
  }
  power = Math.sqrt(power / Math.max(1, numberOfChannels * length));
  if (!Number.isFinite(power) || power < 0.000125) power = 0.000125;
  let scale = (1 / power) * 0.00125;
  if (sampleRate) scale *= 44100 / sampleRate;
  if (numberOfChannels === 4) scale *= 0.5;
  return scale;
}

export const SOFT_CLIP_KNEE = 0.8;
export const SOFT_CLIP_CEILING = 0.98;

export function softClip(x: number): number {
  const abs = Math.abs(x);
  if (abs <= SOFT_CLIP_KNEE) return x;
  const sign = x < 0 ? -1 : 1;
  const range = SOFT_CLIP_CEILING - SOFT_CLIP_KNEE;
  return sign * (SOFT_CLIP_KNEE + range * Math.tanh((abs - SOFT_CLIP_KNEE) / range));
}

export function softClipCurve(size = 2048): Float32Array {
  const curve = new Float32Array(size);
  for (let i = 0; i < size; i++) {
    const x = (i / (size - 1)) * 2 - 1;
    curve[i] = softClip(x);
  }
  return curve;
}

export function webAudioQ(type: 'lowpass' | 'highpass' | 'bandpass' | 'peaking', q: number): number {
  if (type === 'lowpass' || type === 'highpass') return 20 * Math.log10(Math.max(0.05, q));
  return q;
}
