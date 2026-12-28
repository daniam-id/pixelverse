import { describe, expect, it } from 'vitest';
import {
  D_MAJOR_PITCH_CLASSES,
  allocateVoice,
  clamp,
  createRng,
  envelopeAt,
  exponentialDecay,
  generateNoiseBuffer,
  convolverNormalizationScale,
  generateReverbImpulse,
  humanize,
  isInDMajor,
  midiToFreq,
  noteToFreq,
  noteToMidi,
  softClip,
  softClipCurve,
  webAudioQ,
  type Envelope,
  type VoiceSlot,
} from '@/game/audio/theory';
import {
  analyzeSignal,
  applyBiquad,
  biquadCoefficients,
  compressChromium,
  convolve,
  encodeWav,
  fft,
  spectralCentroid,
} from '@/game/audio/dsp';
import {
  AudioEngine,
  type AudioBufferLike,
  type AudioBufferSourceNodeLike,
  type AudioContextLike,
  type AudioNodeLike,
  type AudioParamLike,
  type BiquadFilterNodeLike,
  type ConvolverNodeLike,
  type DelayNodeLike,
  type DynamicsCompressorNodeLike,
  type GainNodeLike,
  type OscillatorNodeLike,
  type StereoPannerNodeLike,
  type WaveShaperNodeLike,
} from '@/game/audio';
import {
  SFX_IDS,
  SFX_RECIPES,
  getSfxRecipe,
  layerEnd,
  renderSfxOffline,
} from '@/game/audio/sfx';
import {
  BEATS_PER_BAR,
  CHORDS,
  MUSIC_MIX,
  ORIGIN_VILLAGE_BARS,
  ORIGIN_VILLAGE_BPM,
  ORIGIN_VILLAGE_LOOP_SECONDS,
  ORIGIN_VILLAGE_MELODY,
  ORIGIN_VILLAGE_PROGRESSION,
  buildOriginVillageScore,
  generateAmbientEvents,
  renderPluck,
} from '@/game/audio/music';

describe('audio theory — pitch', () => {
  it('converts MIDI numbers to equal-tempered frequencies', () => {
    expect(midiToFreq(69)).toBeCloseTo(440, 6);
    expect(midiToFreq(60)).toBeCloseTo(261.6256, 3);
    expect(midiToFreq(81)).toBeCloseTo(880, 6);
    expect(midiToFreq(57)).toBeCloseTo(220, 6);
    expect(midiToFreq(69 + 12)).toBeCloseTo(880, 6);
    expect(midiToFreq(69 - 12)).toBeCloseTo(220, 6);
  });

  it('parses note names with sharps, flats, and octaves', () => {
    expect(noteToMidi('A4')).toBe(69);
    expect(noteToMidi('C4')).toBe(60);
    expect(noteToMidi('F#5')).toBe(78);
    expect(noteToMidi('Bb3')).toBe(58);
    expect(noteToMidi('Db4')).toBe(61);
    expect(noteToMidi('C-1')).toBe(0);
    expect(noteToMidi('G9')).toBe(127);
    expect(noteToFreq('A4')).toBeCloseTo(440, 6);
    expect(noteToFreq('D4')).toBeCloseTo(293.6648, 3);
  });

  it('rejects malformed note names', () => {
    for (const bad of ['', 'H4', 'A', 'A#', 'C##4', '4A', 'C4x']) {
      expect(() => noteToMidi(bad), bad).toThrow();
    }
  });

  it('knows the D major scale', () => {
    expect(D_MAJOR_PITCH_CLASSES).toEqual([2, 4, 6, 7, 9, 11, 1]);
    for (const midi of [62, 64, 66, 67, 69, 71, 73]) {
      expect(isInDMajor(midi), `midi ${midi}`).toBe(true);
    }
    for (const midi of [60, 63, 65, 68, 70, 72]) {
      expect(isInDMajor(midi), `midi ${midi}`).toBe(false);
    }
    expect(isInDMajor(62 + 12)).toBe(true);
    expect(isInDMajor(62 - 12)).toBe(true);
  });
});

describe('audio theory — deterministic randomness and humanization', () => {
  it('produces a deterministic sequence per seed in [0, 1)', () => {
    const a = createRng(1234);
    const b = createRng(1234);
    const c = createRng(1235);
    const seqA = Array.from({ length: 16 }, () => a());
    const seqB = Array.from({ length: 16 }, () => b());
    const seqC = Array.from({ length: 16 }, () => c());
    expect(seqA).toEqual(seqB);
    expect(seqA).not.toEqual(seqC);
    for (const v of seqA) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('humanizes within symmetric bounds', () => {
    const rng = createRng(7);
    for (let i = 0; i < 200; i++) {
      const h = humanize(rng, 0.01);
      expect(h).toBeGreaterThanOrEqual(-0.01);
      expect(h).toBeLessThanOrEqual(0.01);
    }
    expect(humanize(rng, 0)).toBe(0);
  });

  it('clamps values', () => {
    expect(clamp(5, 0, 1)).toBe(1);
    expect(clamp(-2, 0, 1)).toBe(0);
    expect(clamp(0.4, 0, 1)).toBe(0.4);
  });
});

describe('audio theory — envelopes', () => {
  const env: Envelope = { attack: 0.05, decay: 0.1, sustain: 0.5, release: 0.2, peak: 0.8 };

  it('starts and ends at silence', () => {
    expect(envelopeAt(0, 0.5, env)).toBe(0);
    expect(envelopeAt(-1, 0.5, env)).toBe(0);
    expect(envelopeAt(0.7, 0.5, env)).toBe(0);
    expect(envelopeAt(5, 0.5, env)).toBe(0);
  });

  it('rises through attack, decays to sustain, holds, and releases', () => {
    expect(envelopeAt(0.025, 0.5, env)).toBeCloseTo(0.4, 5);
    expect(envelopeAt(0.05, 0.5, env)).toBeCloseTo(0.8, 5);
    expect(envelopeAt(0.1, 0.5, env)).toBeCloseTo(0.6, 5);
    expect(envelopeAt(0.15, 0.5, env)).toBeCloseTo(0.4, 5);
    expect(envelopeAt(0.3, 0.5, env)).toBeCloseTo(0.4, 5);
    expect(envelopeAt(0.5, 0.5, env)).toBeCloseTo(0.4, 5);
    expect(envelopeAt(0.6, 0.5, env)).toBeCloseTo(0.2, 5);
    expect(envelopeAt(0.699, 0.5, env)).toBeGreaterThan(0);
  });

  it('stays bounded within [0, peak] across a dense sweep', () => {
    for (let t = -0.1; t <= 0.9; t += 0.001) {
      const v = envelopeAt(t, 0.5, env);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(env.peak + 1e-12);
    }
  });

  it('handles gates shorter than the attack without discontinuities', () => {
    const short = envelopeAt(0.02, 0.02, env);
    expect(short).toBeGreaterThan(0);
    expect(short).toBeLessThanOrEqual(env.peak);
    expect(envelopeAt(0.02 + env.release, 0.02, env)).toBe(0);
    for (let t = 0; t <= 0.25; t += 0.0005) {
      expect(envelopeAt(t, 0.02, env)).toBeGreaterThanOrEqual(0);
    }
  });

  it('computes exponential decay', () => {
    expect(exponentialDecay(0, 0.1)).toBe(1);
    expect(exponentialDecay(0.1, 0.1)).toBeCloseTo(Math.exp(-1), 6);
    expect(exponentialDecay(1, 0.1)).toBeLessThan(0.001);
  });
});

describe('audio theory — voice cap accounting', () => {
  const slot = (id: string, startedAt: number, endsAt: number): VoiceSlot => ({ id, startedAt, endsAt });

  it('appends voices while under the cap', () => {
    const voices = [slot('a', 0, 1), slot('b', 0.1, 1.1)];
    const result = allocateVoice(voices, 16, 0.2, slot('c', 0.2, 1.2));
    expect(result.evicted).toBeNull();
    expect(result.voices.map((v) => v.id)).toEqual(['a', 'b', 'c']);
  });

  it('evicts the oldest voice when the cap is reached', () => {
    const voices = Array.from({ length: 16 }, (_, i) => slot(`v${i}`, i * 0.01, 10));
    const result = allocateVoice(voices, 16, 0.5, slot('new', 0.5, 10));
    expect(result.evicted?.id).toBe('v0');
    expect(result.voices).toHaveLength(16);
    expect(result.voices.map((v) => v.id)).toContain('new');
    expect(result.voices.map((v) => v.id)).not.toContain('v0');
  });

  it('prunes expired voices before deciding whether to evict', () => {
    const voices = Array.from({ length: 16 }, (_, i) => slot(`v${i}`, i * 0.01, i === 0 ? 0.4 : 10));
    const result = allocateVoice(voices, 16, 0.5, slot('new', 0.5, 10));
    expect(result.evicted).toBeNull();
    expect(result.voices).toHaveLength(16);
    expect(result.voices.map((v) => v.id)).not.toContain('v0');
  });

  it('does not mutate the input array', () => {
    const voices = [slot('a', 0, 1)];
    const copy = [...voices];
    allocateVoice(voices, 1, 0.5, slot('b', 0.5, 2));
    expect(voices).toEqual(copy);
  });
});

describe('audio theory — convolver normalization and soft clip', () => {
  it('matches the Web Audio ConvolverNode normalization formula', () => {
    const [left, right] = generateReverbImpulse(48000, 2.8, 2.4, 7);
    const scale = convolverNormalizationScale([left, right], 48000);
    expect(scale).toBeGreaterThan(0.002);
    expect(scale).toBeLessThan(0.02);
    const silent = [new Float32Array(1000), new Float32Array(1000)];
    const silentScale = convolverNormalizationScale(silent, 48000);
    expect(silentScale).toBeCloseTo((1 / 0.000125) * 0.00125 * (44100 / 48000), 5);
    const four = [left, right, left, right];
    expect(convolverNormalizationScale(four, 48000)).toBeCloseTo(scale * 0.5, 8);
    const at44 = convolverNormalizationScale([left, right], 44100);
    expect(at44).toBeCloseTo(scale * (48000 / 44100), 6);
  });

  it('soft clips transparently below the knee and bounds output', () => {
    expect(softClip(0)).toBe(0);
    expect(softClip(0.5)).toBe(0.5);
    expect(softClip(-0.8)).toBe(-0.8);
    expect(softClip(0.8)).toBe(0.8);
    expect(softClip(1)).toBeGreaterThan(0.9);
    expect(softClip(1)).toBeLessThan(1);
    expect(softClip(5)).toBeLessThan(1);
    expect(softClip(-5)).toBeGreaterThan(-1);
    expect(softClip(-1.5)).toBeCloseTo(-softClip(1.5), 10);
    let previous = -Infinity;
    for (let x = -2; x <= 2; x += 0.01) {
      const y = softClip(x);
      expect(y).toBeGreaterThanOrEqual(previous);
      previous = y;
    }
    const curve = softClipCurve(1024);
    expect(curve).toHaveLength(1024);
    expect(curve[0]).toBeCloseTo(-softClip(1), 5);
    expect(curve[1023]).toBeCloseTo(softClip(1), 5);
    expect(Math.abs(curve[512])).toBeLessThan(0.002);
  });
});

describe('audio theory — Web Audio filter Q conversion', () => {
  it('converts linear Q to dB for lowpass and highpass only', () => {
    expect(webAudioQ('lowpass', 0.707)).toBeCloseTo(-3.01, 2);
    expect(webAudioQ('highpass', 0.5)).toBeCloseTo(-6.02, 2);
    expect(webAudioQ('bandpass', 4)).toBe(4);
    expect(webAudioQ('peaking', 1.2)).toBe(1.2);
  });
});

describe('audio dsp — Chromium-style compressor', () => {
  const sampleRate = 48000;
  const sine = (amp: number, seconds = 1.5) => {
    const out = new Float32Array(Math.floor(sampleRate * seconds));
    for (let i = 0; i < out.length; i++) out[i] = amp * Math.sin((2 * Math.PI * 440 * i) / sampleRate);
    return out;
  };
  const comp = { threshold: -10, knee: 12, ratio: 3, attack: 0.006, release: 0.22 };
  const peakAfter = (amp: number) => {
    const ch = sine(amp);
    compressChromium([ch], sampleRate, comp);
    let peak = 0;
    for (let i = Math.floor(sampleRate * 0.8); i < ch.length; i++) peak = Math.max(peak, Math.abs(ch[i]));
    return peak;
  };

  it('applies the Chromium makeup gain below threshold', () => {
    expect(peakAfter(0.1) / 0.1).toBeCloseTo(1.212, 2);
    expect(peakAfter(0.05) / 0.05).toBeCloseTo(1.212, 2);
  });

  it('compresses peaks above the knee within 3% of Chromium', () => {
    expect(Math.abs(peakAfter(0.9) / 0.9 - 0.943)).toBeLessThan(0.03);
    expect(Math.abs(peakAfter(0.5) / 0.5 - 1.155)).toBeLessThan(0.03);
  });

  it('matches the knee-free makeup gain', () => {
    const ch = sine(0.05);
    compressChromium([ch], sampleRate, { threshold: -10, knee: 0, ratio: 3, attack: 0.006, release: 0.22 });
    let peak = 0;
    for (let i = Math.floor(sampleRate * 0.8); i < ch.length; i++) peak = Math.max(peak, Math.abs(ch[i]));
    expect(peak / 0.05).toBeCloseTo(1.585, 2);
  });
});

describe('audio theory — generated buffers', () => {
  it('generates a deterministic stereo decaying reverb impulse', () => {
    const [left, right] = generateReverbImpulse(48000, 2.8, 2.4, 7);
    const [left2, right2] = generateReverbImpulse(48000, 2.8, 2.4, 7);
    const [leftOther] = generateReverbImpulse(48000, 2.8, 2.4, 8);
    expect(left.length).toBe(Math.floor(48000 * 2.8));
    expect(right.length).toBe(left.length);
    expect(Array.from(left.subarray(1000, 1200))).toEqual(Array.from(left2.subarray(1000, 1200)));
    expect(Array.from(right.subarray(1000, 1200))).toEqual(Array.from(right2.subarray(1000, 1200)));
    expect(Array.from(left.subarray(1000, 1200))).not.toEqual(Array.from(leftOther.subarray(1000, 1200)));
    expect(Array.from(left.subarray(1000, 1200))).not.toEqual(Array.from(right.subarray(1000, 1200)));

    const rms = (arr: Float32Array, from: number, to: number) => {
      let sum = 0;
      for (let i = from; i < to; i++) sum += arr[i] * arr[i];
      return Math.sqrt(sum / (to - from));
    };
    const head = rms(left, 4800, 9600);
    const tail = rms(left, left.length - 9600, left.length);
    expect(head).toBeGreaterThan(0.01);
    expect(tail).toBeLessThan(head * 0.2);

    let peak = 0;
    for (let i = 0; i < left.length; i++) {
      expect(Number.isFinite(left[i])).toBe(true);
      expect(Number.isFinite(right[i])).toBe(true);
      peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
    }
    expect(peak).toBeLessThanOrEqual(1);
    expect(peak).toBeGreaterThan(0.1);
    expect(Math.abs(left[0])).toBeLessThan(0.001);
  });

  it('generates deterministic bounded noise buffers', () => {
    const [mono] = generateNoiseBuffer(48000, 0.5, 42, 1);
    const [mono2] = generateNoiseBuffer(48000, 0.5, 42, 1);
    const [stereoL, stereoR] = generateNoiseBuffer(48000, 0.5, 42, 2);
    expect(mono.length).toBe(24000);
    expect(Array.from(mono.subarray(0, 100))).toEqual(Array.from(mono2.subarray(0, 100)));
    expect(Array.from(stereoL.subarray(0, 100))).not.toEqual(Array.from(stereoR.subarray(0, 100)));
    for (let i = 0; i < mono.length; i++) {
      expect(Math.abs(mono[i])).toBeLessThanOrEqual(1);
    }
  });
});

describe('audio dsp — filters, FFT, convolution, WAV, analysis', () => {
  const sampleRate = 48000;

  it('lowpass biquad attenuates high frequencies more than low frequencies', () => {
    const coeffs = biquadCoefficients('lowpass', 800, 0.707, 0, sampleRate);
    const rms = (freq: number) => {
      const n = 4800;
      const input = new Float32Array(n);
      for (let i = 0; i < n; i++) input[i] = Math.sin((2 * Math.PI * freq * i) / sampleRate);
      const out = applyBiquad(input, coeffs);
      let sum = 0;
      for (let i = 2400; i < n; i++) sum += out[i] * out[i];
      return Math.sqrt(sum / (n - 2400));
    };
    const low = rms(200);
    const high = rms(6000);
    expect(low).toBeGreaterThan(0.5);
    expect(high).toBeLessThan(low * 0.1);
  });

  it('bandpass biquad passes its center frequency and rejects far frequencies', () => {
    const coeffs = biquadCoefficients('bandpass', 1000, 4, 0, sampleRate);
    const rms = (freq: number) => {
      const n = 4800;
      const input = new Float32Array(n);
      for (let i = 0; i < n; i++) input[i] = Math.sin((2 * Math.PI * freq * i) / sampleRate);
      const out = applyBiquad(input, coeffs);
      let sum = 0;
      for (let i = 2400; i < n; i++) sum += out[i] * out[i];
      return Math.sqrt(sum / (n - 2400));
    };
    expect(rms(1000)).toBeGreaterThan(0.5);
    expect(rms(100)).toBeLessThan(0.1);
    expect(rms(8000)).toBeLessThan(0.1);
  });

  it('FFT and inverse FFT round-trip a signal', () => {
    const n = 1024;
    const re = new Float64Array(n);
    const im = new Float64Array(n);
    for (let i = 0; i < n; i++) re[i] = Math.sin((2 * Math.PI * 7 * i) / n) + 0.5 * Math.cos((2 * Math.PI * 31 * i) / n);
    const original = Float64Array.from(re);
    fft(re, im, false);
    fft(re, im, true);
    for (let i = 0; i < n; i++) {
      expect(re[i]).toBeCloseTo(original[i], 6);
      expect(im[i]).toBeCloseTo(0, 6);
    }
  });

  it('convolves signals to the correct length and matches direct convolution', () => {
    const signal = new Float32Array([1, 2, 3, 0, 0, 0, 0, 0]);
    const impulse = new Float32Array([1, 0.5, 0.25]);
    const out = convolve(signal, impulse);
    expect(out.length).toBe(signal.length + impulse.length - 1);
    expect(Array.from(out.subarray(0, 6)).map((v) => Number(v.toFixed(4)))).toEqual([1, 2.5, 4.25, 2, 0.75, 0]);
  });

  it('encodes a valid 16-bit PCM WAV file', () => {
    const left = new Float32Array([0, 0.5, -0.5, 1]);
    const right = new Float32Array([0, -0.25, 0.25, -1]);
    const wav = encodeWav([left, right], 48000);
    const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
    const ascii = (offset: number, len: number) =>
      String.fromCharCode(...Array.from(wav.subarray(offset, offset + len)));
    expect(ascii(0, 4)).toBe('RIFF');
    expect(ascii(8, 4)).toBe('WAVE');
    expect(ascii(12, 4)).toBe('fmt ');
    expect(ascii(36, 4)).toBe('data');
    expect(view.getUint16(20, true)).toBe(1);
    expect(view.getUint16(22, true)).toBe(2);
    expect(view.getUint32(24, true)).toBe(48000);
    expect(view.getUint16(34, true)).toBe(16);
    expect(view.getUint32(40, true)).toBe(4 * 2 * 2);
    expect(wav.byteLength).toBe(44 + 16);
    expect(view.getInt16(44 + 4, true)).toBe(Math.round(0.5 * 32767));
    expect(view.getInt16(44 + 6, true)).toBe(Math.round(-0.25 * 32767));
  });

  it('measures spectral centroid of pure tones', () => {
    const tone = (freq: number) => {
      const n = 8192;
      const out = new Float32Array(n);
      for (let i = 0; i < n; i++) out[i] = Math.sin((2 * Math.PI * freq * i) / sampleRate);
      return out;
    };
    expect(spectralCentroid(tone(1000), sampleRate)).toBeGreaterThan(900);
    expect(spectralCentroid(tone(1000), sampleRate)).toBeLessThan(1100);
    expect(spectralCentroid(tone(4000), sampleRate)).toBeGreaterThan(3700);
    expect(spectralCentroid(tone(4000), sampleRate)).toBeLessThan(4300);
  });

  it('analyzes peak, RMS, DC, clipping, and stereo correlation', () => {
    const n = 4800;
    const left = new Float32Array(n);
    const right = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      left[i] = 0.5 * Math.sin((2 * Math.PI * 440 * i) / sampleRate) + 0.1;
      right[i] = 0.5 * Math.sin((2 * Math.PI * 440 * i) / sampleRate) + 0.1;
    }
    left[10] = 1.2;
    const stats = analyzeSignal([left, right], sampleRate);
    expect(stats.durationSeconds).toBeCloseTo(0.1, 5);
    expect(stats.peak).toBeCloseTo(1.2, 5);
    expect(stats.clippedSamples).toBe(1);
    expect(stats.dcOffset).toBeGreaterThan(0.05);
    expect(stats.rms).toBeGreaterThan(0.3);
    expect(stats.rms).toBeLessThan(0.5);
    expect(stats.stereoCorrelation).toBeGreaterThan(0.999);
    expect(stats.spectralCentroidHz).toBeGreaterThan(380);
    expect(stats.spectralCentroidHz).toBeLessThan(500);
    expect(Number.isFinite(stats.peakDb)).toBe(true);
    expect(stats.crestDb).toBeGreaterThan(0);
  });
});


function estimateFreq(samples: Float32Array, sampleRate: number, minFreq = 80, maxFreq = 1200): number {
  const start = Math.floor(samples.length * 0.15);
  const len = Math.min(4096, samples.length - start);
  const minLag = Math.floor(sampleRate / maxFreq);
  const maxLag = Math.min(len - 2, Math.floor(sampleRate / minFreq));
  const corr = (lag: number) => {
    let sum = 0;
    for (let i = 0; i < len - lag; i++) sum += samples[start + i] * samples[start + i + lag];
    return sum;
  };
  let bestLag = minLag;
  let best = -Infinity;
  for (let lag = minLag; lag <= maxLag; lag++) {
    const value = corr(lag);
    if (value > best) {
      best = value;
      bestLag = lag;
    }
  }
  const y0 = corr(bestLag - 1);
  const y1 = best;
  const y2 = corr(bestLag + 1);
  const denom = y0 - 2 * y1 + y2;
  const delta = denom !== 0 ? (0.5 * (y0 - y2)) / denom : 0;
  return sampleRate / (bestLag + delta);
}

describe('audio music — Origin Village composition data', () => {
  it('declares a 16-bar, 4/4, 84 BPM loop', () => {
    expect(ORIGIN_VILLAGE_BPM).toBe(84);
    expect(ORIGIN_VILLAGE_BPM).toBeGreaterThanOrEqual(72);
    expect(ORIGIN_VILLAGE_BPM).toBeLessThanOrEqual(96);
    expect(ORIGIN_VILLAGE_BARS).toBe(16);
    expect(BEATS_PER_BAR).toBe(4);
    expect(ORIGIN_VILLAGE_LOOP_SECONDS).toBeCloseTo((16 * 4 * 60) / 84, 6);
  });

  it('has a 16-bar A/B progression with real harmonic movement', () => {
    expect(ORIGIN_VILLAGE_PROGRESSION).toHaveLength(16);
    expect(ORIGIN_VILLAGE_PROGRESSION.slice(0, 8)).toEqual([
      'Dmaj9',
      'Bm7',
      'Gmaj7',
      'A6',
      'F#m7',
      'Bm7',
      'Em9',
      'A7sus4',
    ]);
    expect(ORIGIN_VILLAGE_PROGRESSION.slice(8)).toEqual([
      'Gmaj7',
      'A6',
      'F#m7',
      'Bm7',
      'Em9',
      'A7sus4',
      'Dmaj9/F#',
      'A7sus4',
    ]);
    expect(ORIGIN_VILLAGE_PROGRESSION.slice(0, 8)).not.toEqual(ORIGIN_VILLAGE_PROGRESSION.slice(8));
  });

  it('keeps every chord tone inside D major and every voicing consistent', () => {
    for (const [name, chord] of Object.entries(CHORDS)) {
      expect(chord.name, name).toBe(name);
      expect(chord.tones.length, name).toBeGreaterThanOrEqual(4);
      for (const pc of chord.tones) {
        expect(isInDMajor(pc), `${name} tone ${pc}`).toBe(true);
      }
      expect(chord.arpTones, name).toHaveLength(8);
      for (let i = 0; i < chord.arpTones.length; i++) {
        const midi = chord.arpTones[i];
        expect(isInDMajor(midi), `${name} arp ${midi}`).toBe(true);
        expect(chord.tones, `${name} arp ${midi}`).toContain(((midi % 12) + 12) % 12);
        if (i > 0) expect(midi, `${name} arp ascending`).toBeGreaterThan(chord.arpTones[i - 1]);
      }
      expect(chord.padVoicing, name).toHaveLength(4);
      for (const midi of chord.padVoicing) {
        expect(isInDMajor(midi), `${name} pad ${midi}`).toBe(true);
        expect(chord.tones, `${name} pad ${midi}`).toContain(((midi % 12) + 12) % 12);
      }
      expect(isInDMajor(chord.bassRoot), `${name} bass root`).toBe(true);
      expect(isInDMajor(chord.bassFifth), `${name} bass fifth`).toBe(true);
      expect(chord.bassFifth - chord.bassRoot, `${name} fifth interval`).toBe(7);
    }
  });

  it('composes a singable melody that develops across the loop', () => {
    expect(ORIGIN_VILLAGE_MELODY.length).toBeGreaterThanOrEqual(48);
    for (const note of ORIGIN_VILLAGE_MELODY) {
      expect(note.bar).toBeGreaterThanOrEqual(1);
      expect(note.bar).toBeLessThanOrEqual(16);
      expect(note.beat).toBeGreaterThanOrEqual(0);
      expect(note.beat).toBeLessThan(4);
      expect(note.duration).toBeGreaterThan(0);
      expect(note.beat + note.duration).toBeLessThanOrEqual(4 + 1e-9);
      expect(isInDMajor(note.midi), `melody midi ${note.midi}`).toBe(true);
      expect(note.midi).toBeGreaterThanOrEqual(57);
      expect(note.midi).toBeLessThanOrEqual(86);
      expect(note.velocity).toBeGreaterThanOrEqual(0.4);
      expect(note.velocity).toBeLessThanOrEqual(0.9);
    }
    const aNotes = ORIGIN_VILLAGE_MELODY.filter((n) => n.bar <= 8);
    const bNotes = ORIGIN_VILLAGE_MELODY.filter((n) => n.bar >= 9);
    expect(aNotes.length).toBeGreaterThan(16);
    expect(bNotes.length).toBeGreaterThan(16);
    const mean = (notes: typeof aNotes) => notes.reduce((sum, n) => sum + n.midi, 0) / notes.length;
    expect(mean(bNotes)).toBeGreaterThan(mean(aNotes));
    expect(Math.max(...bNotes.map((n) => n.midi))).toBeGreaterThan(Math.max(...aNotes.map((n) => n.midi)));
    expect(ORIGIN_VILLAGE_MELODY[0].midi).toBe(noteToMidi('A4'));
  });

  it('builds a deterministic, sorted, humanized score with every instrument', () => {
    const score = buildOriginVillageScore(11);
    const again = buildOriginVillageScore(11);
    const other = buildOriginVillageScore(12);
    expect(score).toEqual(again);
    expect(score).not.toEqual(other);
    expect(score.theme).toBe('origin-village');
    expect(score.bpm).toBe(84);
    expect(score.beatsPerBar).toBe(4);
    expect(score.bars).toBe(16);
    expect(score.loopDuration).toBeCloseTo(ORIGIN_VILLAGE_LOOP_SECONDS, 6);

    let previous = -1;
    const counts: Record<string, number> = {};
    let offGrid = 0;
    for (const event of score.events) {
      expect(Number.isFinite(event.time)).toBe(true);
      expect(event.time).toBeGreaterThanOrEqual(0);
      expect(event.time).toBeLessThan(score.loopDuration);
      expect(event.time).toBeGreaterThanOrEqual(previous);
      previous = event.time;
      expect(event.duration).toBeGreaterThan(0);
      expect(event.velocity).toBeGreaterThan(0);
      expect(event.velocity).toBeLessThanOrEqual(1);
      expect(event.pan).toBeGreaterThanOrEqual(-1);
      expect(event.pan).toBeLessThanOrEqual(1);
      counts[event.instrument] = (counts[event.instrument] ?? 0) + 1;
      const beatPos = event.time / (60 / score.bpm);
      if (Math.abs(beatPos - Math.round(beatPos * 2) / 2) > 1e-4) offGrid++;
    }
    expect(counts.harp).toBe(128);
    expect(counts.shaker).toBe(192);
    expect(counts.pad).toBe(16);
    expect(counts.flute).toBe(ORIGIN_VILLAGE_MELODY.length);
    expect(counts.bass).toBe(56);
    expect(counts.frameDrum).toBe(80);
    expect(counts.harpHigh).toBe(40);
    expect(counts.sparkle).toBe(9);
    expect(offGrid).toBeGreaterThan(100);

    const padEvents = score.events.filter((e) => e.instrument === 'pad');
    for (let bar = 0; bar < 16; bar++) {
      const chord = CHORDS[ORIGIN_VILLAGE_PROGRESSION[bar]];
      expect(padEvents[bar].midis).toEqual(chord.padVoicing);
    }
    const fluteEvents = score.events.filter((e) => e.instrument === 'flute');
    expect(fluteEvents.map((e) => e.midi)).toEqual(ORIGIN_VILLAGE_MELODY.map((n) => n.midi));
    for (const event of score.events) {
      if (event.instrument === 'harp' || event.instrument === 'harpHigh' || event.instrument === 'sparkle') {
        expect(event.midi).toBeTypeOf('number');
        expect(isInDMajor(event.midi as number)).toBe(true);
      }
      if (event.instrument === 'bass') {
        expect(event.midi).toBeTypeOf('number');
        expect(isInDMajor(event.midi as number)).toBe(true);
      }
    }
  });

  it('exposes a balanced mix configuration', () => {
    expect(MUSIC_MIX.master).toBeGreaterThan(0);
    expect(MUSIC_MIX.master).toBeLessThanOrEqual(1);
    expect(MUSIC_MIX.musicBus).toBeGreaterThan(0);
    expect(MUSIC_MIX.musicBus).toBeLessThan(1);
    expect(MUSIC_MIX.ambientBus).toBeGreaterThan(0);
    expect(MUSIC_MIX.sfxBus).toBeGreaterThan(0);
    expect(MUSIC_MIX.reverbSend.ambient).toBeGreaterThan(0);
    expect(MUSIC_MIX.reverbSend.sfx).toBeGreaterThan(0);
    for (const gain of Object.values(MUSIC_MIX.instruments)) {
      expect(gain).toBeGreaterThan(0);
      expect(gain).toBeLessThanOrEqual(1);
    }
    for (const send of Object.values(MUSIC_MIX.sends)) {
      expect(send.reverb).toBeGreaterThanOrEqual(0);
      expect(send.delay).toBeGreaterThanOrEqual(0);
    }
    expect(MUSIC_MIX.sends.bass.reverb).toBeLessThan(MUSIC_MIX.sends.flute.reverb);
  });
});

describe('audio music — Karplus-Strong pluck', () => {
  it('renders a deterministic, bounded, decaying pluck', () => {
    const a = renderPluck(293.66, 48000);
    const b = renderPluck(293.66, 48000);
    expect(a.length).toBe(Math.floor(1.8 * 48000));
    expect(Array.from(a.subarray(0, 400))).toEqual(Array.from(b.subarray(0, 400)));
    let peak = 0;
    for (let i = 0; i < a.length; i++) {
      expect(Number.isFinite(a[i])).toBe(true);
      peak = Math.max(peak, Math.abs(a[i]));
    }
    expect(peak).toBeLessThanOrEqual(1);
    expect(peak).toBeGreaterThan(0.05);
    expect(Math.abs(a[0])).toBeLessThan(0.01);
    expect(Math.abs(a[a.length - 1])).toBeLessThan(0.002);
    const rms = (from: number, to: number) => {
      let sum = 0;
      for (let i = from; i < to; i++) sum += a[i] * a[i];
      return Math.sqrt(sum / (to - from));
    };
    const head = rms(Math.floor(0.05 * 48000), Math.floor(0.25 * 48000));
    const tail = rms(Math.floor(1.4 * 48000), Math.floor(1.7 * 48000));
    expect(head).toBeGreaterThan(0.01);
    expect(tail).toBeLessThan(head * 0.5);
  });

  it('tunes the pluck to the requested pitch', () => {
    for (const freq of [220, 293.66, 440, 739.99]) {
      const samples = renderPluck(freq, 48000, { duration: 1.2 });
      const estimated = estimateFreq(samples, 48000);
      expect(Math.abs(estimated - freq) / freq, `${freq} -> ${estimated}`).toBeLessThan(0.02);
    }
  });

  it('brightens the timbre with the brightness control', () => {
    const dark = renderPluck(440, 48000, { brightness: 0.15 });
    const bright = renderPluck(440, 48000, { brightness: 0.9 });
    expect(spectralCentroid(bright, 48000)).toBeGreaterThan(spectralCentroid(dark, 48000) * 1.2);
  });
});

describe('audio music — ambient event generator', () => {
  it('schedules deterministic, sorted birds and fireflies within the horizon', () => {
    const events = generateAmbientEvents(5, 60);
    const again = generateAmbientEvents(5, 60);
    expect(events).toEqual(again);
    expect(events.birds.length).toBeGreaterThanOrEqual(5);
    expect(events.fireflies.length).toBeGreaterThanOrEqual(10);
    let prev = -1;
    for (const bird of events.birds) {
      expect(bird.time).toBeGreaterThanOrEqual(0);
      expect(bird.time).toBeLessThan(60);
      expect(bird.time).toBeGreaterThanOrEqual(prev);
      prev = bird.time;
      expect(bird.pan).toBeGreaterThanOrEqual(-1);
      expect(bird.pan).toBeLessThanOrEqual(1);
      expect(bird.baseFreq).toBeGreaterThanOrEqual(1800);
      expect(bird.baseFreq).toBeLessThanOrEqual(4000);
      expect(bird.chirps).toBeGreaterThanOrEqual(2);
      expect(bird.chirps).toBeLessThanOrEqual(4);
    }
    prev = -1;
    for (const fly of events.fireflies) {
      expect(fly.time).toBeGreaterThanOrEqual(0);
      expect(fly.time).toBeLessThan(60);
      expect(fly.time).toBeGreaterThanOrEqual(prev);
      prev = fly.time;
      expect(fly.pan).toBeGreaterThanOrEqual(-1);
      expect(fly.pan).toBeLessThanOrEqual(1);
      expect(fly.freq).toBeGreaterThanOrEqual(2800);
      expect(fly.freq).toBeLessThanOrEqual(5200);
    }
  });
});


describe('audio sfx — recipes and envelopes', () => {
  it('defines exactly the contract sound effects', () => {
    expect(SFX_IDS).toEqual([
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
    ]);
    expect(Object.keys(SFX_RECIPES).sort()).toEqual([...SFX_IDS].sort());
    for (const id of SFX_IDS) {
      expect(getSfxRecipe(id).id).toBe(id);
    }
  });

  it('gives every layer a click-free envelope and a valid duration', () => {
    for (const id of SFX_IDS) {
      const recipe = SFX_RECIPES[id];
      expect(recipe.duration, id).toBeGreaterThan(0);
      expect(recipe.duration, id).toBeLessThanOrEqual(3.5);
      expect(recipe.layers.length, id).toBeGreaterThan(0);
      let maxEnd = 0;
      for (const layer of recipe.layers) {
        expect(layer.start ?? 0, id).toBeGreaterThanOrEqual(0);
        expect(layer.duration, id).toBeGreaterThan(0);
        expect(layer.gain, id).toBeGreaterThan(0);
        expect(layer.gain, id).toBeLessThanOrEqual(1);
        expect(layer.env.attack, id).toBeGreaterThanOrEqual(0.001);
        expect(layer.env.release, id).toBeGreaterThanOrEqual(0.005);
        expect(layer.env.peak, id).toBeGreaterThan(0);
        expect(layer.env.peak, id).toBeLessThanOrEqual(1);
        expect(layer.env.sustain, id).toBeGreaterThanOrEqual(0);
        expect(layer.env.sustain, id).toBeLessThanOrEqual(1);
        expect(layer.env.decay, id).toBeGreaterThanOrEqual(0);
        expect(layer.pan ?? 0, id).toBeGreaterThanOrEqual(-1);
        expect(layer.pan ?? 0, id).toBeLessThanOrEqual(1);
        const end = layerEnd(layer);
        expect(end, id).toBeLessThanOrEqual(recipe.duration + 1e-6);
        maxEnd = Math.max(maxEnd, end);
        if (layer.kind === 'tone') {
          expect(layer.freq, id).toBeGreaterThan(0);
          if (layer.freqEnd !== undefined) expect(layer.freqEnd, id).toBeGreaterThan(0);
          if (layer.filter) expect(layer.filter.freq, id).toBeGreaterThan(0);
        } else if (layer.kind === 'noise') {
          expect(layer.filter.freq, id).toBeGreaterThan(0);
        } else if (layer.kind === 'partials') {
          expect(layer.base, id).toBeGreaterThan(0);
          expect(layer.partials.length, id).toBeGreaterThanOrEqual(3);
          for (const partial of layer.partials) {
            expect(partial.ratio, id).toBeGreaterThan(0);
            expect(partial.gain, id).toBeGreaterThan(0);
            expect(partial.decay, id).toBeGreaterThan(0);
          }
        }
      }
      expect(recipe.duration - maxEnd, id).toBeLessThan(0.02);
    }
  });

  it('shapes each cue family to its intended length', () => {
    for (const id of ['step-grass', 'step-stone', 'step-wood'] as const) {
      expect(SFX_RECIPES[id].duration).toBeLessThan(0.25);
    }
    expect(SFX_RECIPES['ui-click'].duration).toBeLessThan(0.12);
    expect(SFX_RECIPES['dialogue-blip'].duration).toBeLessThan(0.15);
    expect(SFX_RECIPES['chest-open'].duration).toBeGreaterThan(0.8);
    expect(SFX_RECIPES.bell.duration).toBeGreaterThan(2.5);
    expect(SFX_RECIPES.prompt.duration).toBeGreaterThan(0.4);
    const bell = SFX_RECIPES.bell.layers.find((l) => l.kind === 'partials');
    expect(bell).toBeDefined();
    if (bell && bell.kind === 'partials') {
      expect(bell.partials.length).toBeGreaterThanOrEqual(6);
      const ratios = bell.partials.map((p) => p.ratio);
      expect(new Set(ratios).size).toBe(ratios.length);
      expect(ratios.some((r) => Math.abs(r - 1.19) < 0.01)).toBe(true);
    }
  });

  it('varies dialogue blips and footsteps through recipe metadata', () => {
    expect(SFX_RECIPES['dialogue-blip'].variationPitch).toBeGreaterThan(0);
    expect(SFX_RECIPES['step-grass'].variationPitch).toBeGreaterThan(0);
    expect(SFX_RECIPES.bell.variationPitch).toBe(0);
  });
});

describe('audio sfx — offline reference rendering', () => {
  const sampleRate = 48000;

  it('renders every cue cleanly: bounded, click-free, finite, and deterministic', () => {
    for (const id of SFX_IDS) {
      const recipe = SFX_RECIPES[id];
      const [left, right] = renderSfxOffline(id, sampleRate, 0);
      const [left2, right2] = renderSfxOffline(id, sampleRate, 0);
      const expectedLength = Math.ceil(recipe.duration * sampleRate);
      expect(left.length, id).toBe(expectedLength);
      expect(right.length, id).toBe(expectedLength);
      expect(Array.from(left.subarray(0, 200)), id).toEqual(Array.from(left2.subarray(0, 200)));
      expect(Array.from(right.subarray(0, 200)), id).toEqual(Array.from(right2.subarray(0, 200)));
      const stats = analyzeSignal([left, right], sampleRate);
      expect(stats.peak, id).toBeLessThanOrEqual(1);
      expect(stats.peak, id).toBeGreaterThan(0.01);
      expect(stats.clippedSamples, id).toBe(0);
      expect(stats.rms, id).toBeGreaterThan(0.0005);
      expect(Math.abs(stats.dcOffset), id).toBeLessThan(0.02);
      expect(Math.abs(left[0]), id).toBeLessThan(0.005);
      expect(Math.abs(right[0]), id).toBeLessThan(0.005);
      expect(Math.abs(left[left.length - 1]), id).toBeLessThan(0.002);
      expect(Math.abs(right[right.length - 1]), id).toBeLessThan(0.002);
      for (let i = 0; i < left.length; i++) {
        expect(Number.isFinite(left[i]), id).toBe(true);
        expect(Number.isFinite(right[i]), id).toBe(true);
      }
    }
  });

  it('keeps surface footsteps distinct in brightness', () => {
    const centroid = (id: (typeof SFX_IDS)[number]) => {
      const [left, right] = renderSfxOffline(id, sampleRate, 0);
      return analyzeSignal([left, right], sampleRate).spectralCentroidHz;
    };
    const grass = centroid('step-grass');
    const stone = centroid('step-stone');
    const wood = centroid('step-wood');
    expect(stone).toBeGreaterThan(grass * 1.4);
    expect(wood).toBeGreaterThan(grass);
    expect(wood).toBeLessThan(stone * 1.5);
    expect(centroid('plaque')).toBeGreaterThan(centroid('bell'));
    expect(centroid('ui-click')).toBeGreaterThan(grass);
  });

  it('renders stereo width where the recipe pans layers', () => {
    const [left, right] = renderSfxOffline('chest-open', sampleRate, 0);
    expect(Array.from(left.subarray(16000, 17000))).not.toEqual(Array.from(right.subarray(16000, 17000)));
    const [pl, pr] = renderSfxOffline('prompt', sampleRate, 0);
    expect(Array.from(pl.subarray(0, 500))).toEqual(Array.from(pr.subarray(0, 500)));
  });

  it('shifts dialogue blip pitch with variation', () => {
    const [baseL, baseR] = renderSfxOffline('dialogue-blip', sampleRate, 0);
    const [highL, highR] = renderSfxOffline('dialogue-blip', sampleRate, 1);
    const [lowL, lowR] = renderSfxOffline('dialogue-blip', sampleRate, -1);
    const base = analyzeSignal([baseL, baseR], sampleRate).spectralCentroidHz;
    const high = analyzeSignal([highL, highR], sampleRate).spectralCentroidHz;
    const low = analyzeSignal([lowL, lowR], sampleRate).spectralCentroidHz;
    expect(high).toBeGreaterThan(base * 1.08);
    expect(low).toBeLessThan(base * 0.94);
    expect(Array.from(baseL.subarray(0, 300))).not.toEqual(Array.from(highL.subarray(0, 300)));
  });

  it('keeps the bell warm and the chest sparkle bright', () => {
    const [bellL, bellR] = renderSfxOffline('bell', sampleRate, 0);
    const bell = analyzeSignal([bellL, bellR], sampleRate);
    expect(bell.spectralCentroidHz).toBeGreaterThan(250);
    expect(bell.spectralCentroidHz).toBeLessThan(1800);
    expect(bell.durationSeconds).toBeGreaterThan(2.5);
    const [chestL, chestR] = renderSfxOffline('chest-open', sampleRate, 0);
    const chest = analyzeSignal([chestL, chestR], sampleRate);
    expect(chest.spectralCentroidHz).toBeGreaterThan(500);
  });
});


class MockParam implements AudioParamLike {
  value: number;
  events: { type: string; value: number; time: number }[] = [];
  constructor(value = 0) {
    this.value = value;
  }
  setValueAtTime(value: number, time: number) {
    this.events.push({ type: 'set', value, time });
    this.value = value;
    return this;
  }
  linearRampToValueAtTime(value: number, time: number) {
    this.events.push({ type: 'linear', value, time });
    this.value = value;
    return this;
  }
  exponentialRampToValueAtTime(value: number, time: number) {
    this.events.push({ type: 'exp', value, time });
    this.value = value;
    return this;
  }
  setTargetAtTime(value: number, time: number) {
    this.events.push({ type: 'target', value, time });
    this.value = value;
    return this;
  }
  cancelScheduledValues(time: number) {
    this.events.push({ type: 'cancel', value: 0, time });
    return this;
  }
}

class MockNode implements AudioNodeLike {
  connections: (AudioNodeLike | AudioParamLike)[] = [];
  connect(destination: AudioNodeLike | AudioParamLike) {
    this.connections.push(destination);
    return destination;
  }
  disconnect() {
    this.connections = [];
  }
}

class MockGain extends MockNode implements GainNodeLike {
  gain = new MockParam(1);
}

class MockOscillator extends MockNode implements OscillatorNodeLike {
  type: OscillatorType = 'sine';
  frequency = new MockParam(440);
  detune = new MockParam(0);
  started: number | null = null;
  stopped: number | null = null;
  onended: (() => void) | null = null;
  start(when = 0) {
    this.started = when;
  }
  stop(when = 0) {
    this.stopped = when;
  }
}

class MockBufferSource extends MockNode implements AudioBufferSourceNodeLike {
  buffer: AudioBufferLike | null = null;
  loop = false;
  playbackRate = new MockParam(1);
  started: number | null = null;
  stopped: number | null = null;
  onended: (() => void) | null = null;
  start(when = 0) {
    this.started = when;
  }
  stop(when = 0) {
    this.stopped = when;
  }
}

class MockFilter extends MockNode implements BiquadFilterNodeLike {
  type: BiquadFilterType = 'lowpass';
  frequency = new MockParam(350);
  Q = new MockParam(1);
  gain = new MockParam(0);
}

class MockConvolver extends MockNode implements ConvolverNodeLike {
  buffer: AudioBufferLike | null = null;
}

class MockDelay extends MockNode implements DelayNodeLike {
  delayTime = new MockParam(0);
}

class MockCompressor extends MockNode implements DynamicsCompressorNodeLike {
  threshold = new MockParam(-24);
  knee = new MockParam(30);
  ratio = new MockParam(12);
  attack = new MockParam(0.003);
  release = new MockParam(0.25);
  reduction = 0;
}

class MockPanner extends MockNode implements StereoPannerNodeLike {
  pan = new MockParam(0);
}

class MockWaveShaper extends MockNode implements WaveShaperNodeLike {
  curve: Float32Array | null = null;
  oversample: OverSampleType = 'none';
}

class MockBuffer implements AudioBufferLike {
  numberOfChannels: number;
  length: number;
  sampleRate: number;
  duration: number;
  data: Float32Array[];
  constructor(channels: number, length: number, sampleRate: number) {
    this.numberOfChannels = channels;
    this.length = length;
    this.sampleRate = sampleRate;
    this.duration = length / sampleRate;
    this.data = Array.from({ length: channels }, () => new Float32Array(length));
  }
  getChannelData(channel: number) {
    return this.data[channel];
  }
}

class MockAudioContext implements AudioContextLike {
  static instances: MockAudioContext[] = [];
  currentTime = 0;
  sampleRate = 48000;
  state: 'suspended' | 'running' | 'closed' = 'suspended';
  destination = new MockNode();
  gains: MockGain[] = [];
  oscillators: MockOscillator[] = [];
  bufferSources: MockBufferSource[] = [];
  filters: MockFilter[] = [];
  convolvers: MockConvolver[] = [];
  delays: MockDelay[] = [];
  compressors: MockCompressor[] = [];
  panners: MockPanner[] = [];
  shapers: MockWaveShaper[] = [];
  buffers: MockBuffer[] = [];
  resumeCalls = 0;
  suspendCalls = 0;
  closeCalls = 0;
  constructor() {
    MockAudioContext.instances.push(this);
  }
  createGain() {
    const node = new MockGain();
    this.gains.push(node);
    return node;
  }
  createOscillator() {
    const node = new MockOscillator();
    this.oscillators.push(node);
    return node;
  }
  createBufferSource() {
    const node = new MockBufferSource();
    this.bufferSources.push(node);
    return node;
  }
  createBiquadFilter() {
    const node = new MockFilter();
    this.filters.push(node);
    return node;
  }
  createConvolver() {
    const node = new MockConvolver();
    this.convolvers.push(node);
    return node;
  }
  createDelay() {
    const node = new MockDelay();
    this.delays.push(node);
    return node;
  }
  createDynamicsCompressor() {
    const node = new MockCompressor();
    this.compressors.push(node);
    return node;
  }
  createStereoPanner() {
    const node = new MockPanner();
    this.panners.push(node);
    return node;
  }
  createWaveShaper() {
    const node = new MockWaveShaper();
    this.shapers.push(node);
    return node;
  }
  createBuffer(channels: number, length: number, sampleRate: number) {
    const buffer = new MockBuffer(channels, length, sampleRate);
    this.buffers.push(buffer);
    return buffer;
  }
  async resume() {
    this.resumeCalls++;
    this.state = 'running';
  }
  async suspend() {
    this.suspendCalls++;
    this.state = 'suspended';
  }
  async close() {
    this.closeCalls++;
    this.state = 'closed';
  }
}

const totalSources = (ctx: MockAudioContext) => ctx.oscillators.length + ctx.bufferSources.length;

describe('audio engine — SSR safety and lifecycle', () => {
  it('constructs safely without AudioContext and degrades gracefully', async () => {
    const engine = new AudioEngine();
    expect(engine.getState()).toEqual({ unlocked: false, muted: false, volume: 0.8, theme: 'silence', nightMix: 0 });
    await engine.unlock();
    expect(engine.getState().unlocked).toBe(false);
    expect(() => engine.playSfx('ui-click')).not.toThrow();
    engine.playMusic('origin-village');
    expect(engine.getState().theme).toBe('origin-village');
    engine.setAmbient('village');
    engine.setMuted(true);
    engine.setVolume(0.5);
    expect(engine.getState()).toMatchObject({ muted: true, volume: 0.5 });
    expect(() => engine.dispose()).not.toThrow();
  });

  it('lazily creates an AudioContext on unlock when none is injected', async () => {
    const g = globalThis as unknown as { AudioContext?: unknown };
    const previous = g.AudioContext;
    g.AudioContext = MockAudioContext;
    try {
      const engine = new AudioEngine();
      expect(MockAudioContext.instances).toHaveLength(0);
      await engine.unlock();
      expect(MockAudioContext.instances).toHaveLength(1);
      expect(engine.getState().unlocked).toBe(true);
      engine.dispose();
      expect(MockAudioContext.instances[0].closeCalls).toBe(1);
    } finally {
      g.AudioContext = previous;
    }
  });

  it('unlocks an injected context, resumes it, and builds the graph once', async () => {
    const ctx = new MockAudioContext();
    const engine = new AudioEngine(ctx);
    expect(ctx.gains.length).toBe(0);
    await engine.unlock();
    expect(ctx.resumeCalls).toBe(1);
    expect(ctx.state).toBe('running');
    expect(engine.getState().unlocked).toBe(true);
    expect(ctx.convolvers).toHaveLength(1);
    expect(ctx.convolvers[0].buffer).not.toBeNull();
    expect(ctx.convolvers[0].buffer?.numberOfChannels).toBe(2);
    expect(ctx.convolvers[0].buffer?.duration).toBeCloseTo(2.8, 1);
    expect(ctx.compressors).toHaveLength(1);
    expect(ctx.delays).toHaveLength(1);
    expect(ctx.gains.length).toBeGreaterThanOrEqual(8);
    await engine.unlock();
    expect(ctx.resumeCalls).toBe(1);
    expect(ctx.convolvers).toHaveLength(1);
    engine.dispose();
  });

  it('disposes an injected context without closing it and becomes inert', async () => {
    const ctx = new MockAudioContext();
    const engine = new AudioEngine(ctx);
    await engine.unlock();
    engine.playMusic('origin-village');
    engine.playSfx('ui-click');
    engine.dispose();
    expect(ctx.closeCalls).toBe(0);
    expect(engine.getState().unlocked).toBe(false);
    const sourcesBefore = totalSources(ctx);
    engine.playSfx('bell');
    engine.playMusic('origin-village');
    await engine.unlock();
    expect(totalSources(ctx)).toBe(sourcesBefore);
  });
});

describe('audio engine — SFX, voice cap, mute and volume', () => {
  it('plays SFX only when unlocked and not muted', async () => {
    const ctx = new MockAudioContext();
    const engine = new AudioEngine(ctx);
    engine.playSfx('ui-click');
    expect(totalSources(ctx)).toBe(0);
    await engine.unlock();
    const before = totalSources(ctx);
    engine.playSfx('ui-click');
    const after = totalSources(ctx);
    expect(after).toBeGreaterThan(before);
    engine.setMuted(true);
    engine.playSfx('ui-click');
    expect(totalSources(ctx)).toBe(after);
    engine.setMuted(false);
    engine.playSfx('ui-click');
    expect(totalSources(ctx)).toBeGreaterThan(after);
    engine.dispose();
  });

  it('plays every contract SFX id', async () => {
    const ctx = new MockAudioContext();
    const engine = new AudioEngine(ctx);
    await engine.unlock();
    for (const id of SFX_IDS) {
      const before = totalSources(ctx);
      engine.playSfx(id);
      expect(totalSources(ctx), id).toBeGreaterThan(before);
    }
    engine.dispose();
  });

  it('schedules SFX envelopes that start and end at zero', async () => {
    const ctx = new MockAudioContext();
    const engine = new AudioEngine(ctx);
    await engine.unlock();
    const gainsBefore = ctx.gains.length;
    engine.playSfx('bell');
    const envelopeGains = ctx.gains.slice(gainsBefore).filter((g) => g.gain.events.length > 0);
    expect(envelopeGains.length).toBeGreaterThan(0);
    for (const g of envelopeGains) {
      const events = g.gain.events;
      expect(events[0].value).toBe(0);
      expect(events[events.length - 1].value).toBe(0);
      expect(events[events.length - 1].type).toBe('linear');
    }
    engine.dispose();
  });

  it('caps simultaneous SFX voices at 16 and evicts the oldest', async () => {
    const ctx = new MockAudioContext();
    const engine = new AudioEngine(ctx);
    await engine.unlock();
    for (let i = 0; i < 16; i++) {
      ctx.currentTime = i * 0.01;
      engine.playSfx('bell');
    }
    expect(engine.getActiveVoiceCount()).toBe(16);
    const oldestId = engine.getActiveVoiceIds()[0];
    ctx.currentTime = 0.2;
    engine.playSfx('bell');
    expect(engine.getActiveVoiceCount()).toBe(16);
    expect(engine.getActiveVoiceIds()).not.toContain(oldestId);
    expect(engine.getActiveVoiceIds()).toHaveLength(16);
    ctx.currentTime = 10;
    engine.playSfx('ui-click');
    expect(engine.getActiveVoiceCount()).toBe(1);
    engine.dispose();
  });

  it('ramps master gain smoothly for mute and volume', async () => {
    const ctx = new MockAudioContext();
    const engine = new AudioEngine(ctx);
    engine.setVolume(0.6);
    await engine.unlock();
    const master = ctx.gains[0];
    expect(master.gain.value).toBeCloseTo(0.6, 5);
    engine.setMuted(true);
    expect(engine.getState().muted).toBe(true);
    const muteEvent = master.gain.events.at(-1);
    expect(muteEvent).toMatchObject({ type: 'linear', value: 0 });
    expect(muteEvent!.time).toBeGreaterThan(ctx.currentTime);
    engine.setVolume(0.5);
    expect(engine.getState().volume).toBe(0.5);
    expect(master.gain.value).toBe(0);
    engine.setMuted(false);
    expect(master.gain.events.at(-1)).toMatchObject({ type: 'linear', value: 0.5 });
    engine.setVolume(2);
    expect(engine.getState().volume).toBe(1);
    engine.setVolume(-1);
    expect(engine.getState().volume).toBe(0);
    engine.setVolume(Number.NaN);
    expect(engine.getState().volume).toBe(0);
    engine.setVolume(0.65);
    expect(engine.getState().volume).toBe(0.65);
    engine.dispose();
  });

  it('varies dialogue blips between plays', async () => {
    const ctx = new MockAudioContext();
    const engine = new AudioEngine(ctx);
    await engine.unlock();
    engine.playSfx('dialogue-blip');
    const first = ctx.oscillators.slice(-2).map((o) => o.frequency.events[0]?.value ?? o.frequency.value);
    engine.playSfx('dialogue-blip');
    const second = ctx.oscillators.slice(-2).map((o) => o.frequency.events[0]?.value ?? o.frequency.value);
    expect(second).not.toEqual(first);
    engine.dispose();
  });
});

describe('audio engine — music and ambient', () => {
  it('starts the Origin Village theme on unlock when requested earlier', async () => {
    const ctx = new MockAudioContext();
    const engine = new AudioEngine(ctx);
    engine.playMusic('origin-village');
    expect(engine.getState().theme).toBe('origin-village');
    expect(totalSources(ctx)).toBe(0);
    await engine.unlock();
    expect(ctx.bufferSources.length).toBeGreaterThan(50);
    expect(ctx.oscillators.length).toBeGreaterThan(20);
    engine.dispose();
  });

  it('does not restart the same theme and stops on silence', async () => {
    const ctx = new MockAudioContext();
    const engine = new AudioEngine(ctx);
    await engine.unlock();
    engine.playMusic('origin-village');
    const sources = totalSources(ctx);
    engine.playMusic('origin-village');
    expect(totalSources(ctx)).toBe(sources);
    engine.playMusic('silence');
    expect(engine.getState().theme).toBe('silence');
    ctx.currentTime = 60;
    await new Promise((resolve) => setTimeout(resolve, 320));
    expect(totalSources(ctx)).toBe(sources);
    engine.dispose();
  });

  it('starts and stops the village ambient bed', async () => {
    const ctx = new MockAudioContext();
    const engine = new AudioEngine(ctx);
    engine.setAmbient('village');
    await engine.unlock();
    expect(engine.getAmbient()).toBe('village');
    expect(ctx.bufferSources.length).toBeGreaterThanOrEqual(2);
    await new Promise((resolve) => setTimeout(resolve, 320));
    const afterStart = totalSources(ctx);
    ctx.currentTime = 2.5;
    await new Promise((resolve) => setTimeout(resolve, 320));
    expect(totalSources(ctx)).toBeGreaterThan(afterStart);
    engine.setAmbient('none');
    expect(engine.getAmbient()).toBe('none');
    const afterStop = totalSources(ctx);
    ctx.currentTime = 10;
    await new Promise((resolve) => setTimeout(resolve, 320));
    expect(totalSources(ctx)).toBe(afterStop);
    engine.dispose();
  });
});

describe('audio engine — browser integration hooks', () => {
  it('unlocks on the first user gesture and removes listeners on dispose', async () => {
    const listeners = new Map<string, Set<() => void>>();
    const fakeWindow = {
      addEventListener: (type: string, fn: () => void) => {
        if (!listeners.has(type)) listeners.set(type, new Set());
        listeners.get(type)!.add(fn);
      },
      removeEventListener: (type: string, fn: () => void) => {
        listeners.get(type)?.delete(fn);
      },
    };
    const g = globalThis as unknown as { window?: unknown };
    const previous = g.window;
    g.window = fakeWindow;
    try {
      const ctx = new MockAudioContext();
      const engine = new AudioEngine(ctx);
      expect(listeners.get('pointerdown')?.size).toBe(1);
      expect(listeners.get('touchend')?.size).toBe(1);
      expect(listeners.get('keydown')?.size).toBe(1);
      const handler = [...(listeners.get('pointerdown') ?? [])][0];
      handler();
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(engine.getState().unlocked).toBe(true);
      expect(ctx.resumeCalls).toBe(1);
      engine.dispose();
      expect(listeners.get('pointerdown')?.size).toBe(0);
      expect(listeners.get('touchend')?.size).toBe(0);
      expect(listeners.get('keydown')?.size).toBe(0);
    } finally {
      g.window = previous;
    }
  });

  it('suspends on hidden tabs and resumes on visible tabs', async () => {
    const docListeners = new Map<string, Set<() => void>>();
    const fakeDocument = {
      hidden: false,
      visibilityState: 'visible',
      addEventListener: (type: string, fn: () => void) => {
        if (!docListeners.has(type)) docListeners.set(type, new Set());
        docListeners.get(type)!.add(fn);
      },
      removeEventListener: (type: string, fn: () => void) => {
        docListeners.get(type)?.delete(fn);
      },
    };
    const g = globalThis as unknown as { document?: unknown };
    const previous = g.document;
    g.document = fakeDocument;
    try {
      const ctx = new MockAudioContext();
      const engine = new AudioEngine(ctx);
      await engine.unlock();
      const handler = [...(docListeners.get('visibilitychange') ?? [])][0];
      fakeDocument.hidden = true;
      fakeDocument.visibilityState = 'hidden';
      handler();
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(ctx.suspendCalls).toBe(1);
      expect(ctx.state).toBe('suspended');
      fakeDocument.hidden = false;
      fakeDocument.visibilityState = 'visible';
      handler();
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(ctx.resumeCalls).toBe(2);
      expect(ctx.state).toBe('running');
      engine.dispose();
      expect(docListeners.get('visibilitychange')?.size).toBe(0);
    } finally {
      g.document = previous;
    }
  });
});
