import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import {
  analyzeSignal,
  applyBiquad,
  biquadCoefficients,
  compressChromium,
  convolve,
  encodeWav,
  type BiquadCoeffs,
  type SignalStats,
} from '../../src/game/audio/dsp';
import {
  MUSIC_MIX,
  buildOriginVillageScore,
  generateAmbientEvents,
  renderPluck,
  type InstrumentId,
  type Score,
  type ScoreEvent,
} from '../../src/game/audio/music';
import { SFX_IDS, renderSfxOffline } from '../../src/game/audio/sfx';
import {
  clamp,
  convolverNormalizationScale,
  createRng,
  envelopeAt,
  generateNoiseBuffer,
  generateReverbImpulse,
  midiToFreq,
  softClip,
} from '../../src/game/audio/theory';

const SAMPLE_RATE = 48000;
const MUSIC_TAIL_SECONDS = 3;
const AMBIENT_SECONDS = 30;

function panGains(pan: number): [number, number] {
  const angle = ((clamp(pan, -1, 1) + 1) * Math.PI) / 4;
  return [Math.cos(angle), Math.sin(angle)];
}

function bandLimitedTriangle(phase: number, freq: number, sampleRate: number): number {
  const maxHarmonic = Math.max(1, Math.min(15, Math.floor((0.45 * sampleRate) / Math.max(1, freq))));
  let sum = 0;
  for (let k = 1; k <= maxHarmonic; k += 2) {
    const sign = ((k - 1) / 2) % 2 === 0 ? 1 : -1;
    sum += (sign * Math.sin(k * phase)) / (k * k);
  }
  return (8 / (Math.PI * Math.PI)) * sum;
}

function renderHarpNote(
  left: Float32Array,
  right: Float32Array,
  sampleRate: number,
  event: ScoreEvent,
  startSample: number,
  brightness: number,
): void {
  const midi = event.midi ?? 60;
  const samples = renderPluck(midiToFreq(midi), sampleRate, {
    duration: 1.8,
    brightness,
    decay: 2.4,
    seed: midi * 17 + 3,
  });
  const [gl, gr] = panGains(event.pan);
  const gain = event.velocity;
  for (let i = 0; i < samples.length; i++) {
    const idx = startSample + i;
    if (idx >= left.length) break;
    const value = samples[i] * gain;
    left[idx] += value * gl;
    right[idx] += value * gr;
  }
}

function renderFluteNote(
  left: Float32Array,
  right: Float32Array,
  sampleRate: number,
  event: ScoreEvent,
  startSample: number,
): void {
  const freq = midiToFreq(event.midi ?? 69);
  const dur = Math.max(0.08, event.duration);
  const vel = event.velocity;
  const attack = 0.07;
  const decay = 0.12;
  const sustain = 0.82;
  const release = 0.22;
  const env = { attack, decay, sustain, release, peak: vel };
  const total = Math.ceil((dur + release + 0.03) * sampleRate);
  const [gl, gr] = panGains(event.pan);
  const raw = new Float32Array(total);
  let phase = 0;
  for (let i = 0; i < total; i++) {
    const t = i / sampleRate;
    let f = freq;
    if (t < 0.06) f = freq * 0.992 * Math.pow(1 / 0.992, t / 0.06);
    const vibRamp = clamp(t / 0.45, 0, 1);
    const cents = 7 * vibRamp * Math.sin(2 * Math.PI * 5.1 * t);
    f *= Math.pow(2, cents / 1200);
    phase += (2 * Math.PI * f) / sampleRate;
    raw[i] = Math.sin(phase) + 0.32 * bandLimitedTriangle(phase, f, sampleRate);
  }
  const filtered = applyBiquad(
    raw,
    biquadCoefficients('lowpass', 2200 + vel * 1400, 0.6, 0, sampleRate),
  );
  const rng = createRng((event.midi ?? 69) * 131 + Math.floor(event.time * 1000));
  const noise = new Float32Array(total);
  for (let i = 0; i < total; i++) noise[i] = rng() * 2 - 1;
  const breath = applyBiquad(
    noise,
    biquadCoefficients('bandpass', Math.min(8000, freq * 2.2), 1.1, 0, sampleRate),
  );
  const breathPeak = 0.07 * vel;
  for (let i = 0; i < total; i++) {
    const t = i / sampleRate;
    const envValue = envelopeAt(t, dur, env);
    let breathEnv: number;
    if (t < 0.035) breathEnv = breathPeak * (t / 0.035);
    else if (t < 0.18) breathEnv = breathPeak * (1 - 0.65 * ((t - 0.035) / 0.145));
    else if (t < dur) breathEnv = breathPeak * 0.35;
    else breathEnv = breathPeak * 0.35 * Math.max(0, 1 - (t - dur) / release);
    const idx = startSample + i;
    if (idx >= left.length) break;
    const sample = filtered[i] * envValue + breath[i] * breathEnv;
    left[idx] += sample * gl;
    right[idx] += sample * gr;
  }
}

function renderPadChord(
  left: Float32Array,
  right: Float32Array,
  sampleRate: number,
  event: ScoreEvent,
  startSample: number,
): void {
  const dur = Math.max(0.2, event.duration);
  const attack = 0.9;
  const release = 1.4;
  const sustain = 0.78;
  const total = Math.ceil((dur + release + 0.05) * sampleRate);
  const raw = new Float32Array(total);
  for (const midi of event.midis ?? []) {
    const freq = midiToFreq(midi);
    for (const detune of [-6, 6]) {
      const f = freq * Math.pow(2, detune / 1200);
      let phase = 0;
      for (let i = 0; i < total; i++) {
        phase += (2 * Math.PI * f) / sampleRate;
        raw[i] += 0.22 * bandLimitedTriangle(phase, f, sampleRate);
      }
    }
  }
  const filtered = applyBiquad(raw, biquadCoefficients('lowpass', 1100, 0.5, 0, sampleRate));
  for (let i = 0; i < total; i++) {
    const t = i / sampleRate;
    let level: number;
    if (t < attack) level = event.velocity * (t / attack);
    else if (t < attack + 0.4) {
      level = event.velocity * (1 - (1 - sustain) * ((t - attack) / 0.4));
    } else if (t < dur) level = event.velocity * sustain;
    else level = event.velocity * sustain * Math.max(0, 1 - (t - dur) / release);
    const idx = startSample + i;
    if (idx >= left.length) break;
    left[idx] += filtered[i] * level;
    right[idx] += filtered[i] * level;
  }
}

function renderBassNote(
  left: Float32Array,
  right: Float32Array,
  sampleRate: number,
  event: ScoreEvent,
  startSample: number,
): void {
  const freq = midiToFreq(event.midi ?? 38);
  const dur = Math.max(0.08, event.duration);
  const env = { attack: 0.012, decay: 0.22, sustain: 0.58, release: 0.12, peak: event.velocity };
  const total = Math.ceil((dur + env.release + 0.03) * sampleRate);
  const raw = new Float32Array(total);
  let phase = 0;
  for (let i = 0; i < total; i++) {
    phase += (2 * Math.PI * freq) / sampleRate;
    raw[i] = bandLimitedTriangle(phase, freq, sampleRate) + 0.55 * Math.sin(phase);
  }
  const filtered = applyBiquad(raw, biquadCoefficients('lowpass', 340, 0.6, 0, sampleRate));
  for (let i = 0; i < total; i++) {
    const t = i / sampleRate;
    const level = envelopeAt(t, dur, env);
    const idx = startSample + i;
    if (idx >= left.length) break;
    left[idx] += filtered[i] * level;
    right[idx] += filtered[i] * level;
  }
}

function renderShaker(
  left: Float32Array,
  right: Float32Array,
  sampleRate: number,
  event: ScoreEvent,
  startSample: number,
): void {
  const total = Math.ceil(0.09 * sampleRate);
  const rng = createRng(Math.floor(event.time * 10000) + 17);
  const raw = new Float32Array(total);
  for (let i = 0; i < total; i++) raw[i] = rng() * 2 - 1;
  let filtered = applyBiquad(raw, biquadCoefficients('highpass', 4200, 0.7, 0, sampleRate));
  filtered = applyBiquad(filtered, biquadCoefficients('bandpass', 7200, 0.8, 0, sampleRate));
  const [gl, gr] = panGains(event.pan);
  const peak = event.velocity;
  for (let i = 0; i < total; i++) {
    const t = i / sampleRate;
    let level: number;
    if (t < 0.004) level = peak * (t / 0.004);
    else if (t < 0.069) level = peak * Math.pow(0.0005 / peak, (t - 0.004) / 0.065);
    else if (t < 0.079) level = 0.0005 * (1 - (t - 0.069) / 0.01);
    else level = 0;
    const idx = startSample + i;
    if (idx >= left.length) break;
    left[idx] += filtered[i] * level * gl;
    right[idx] += filtered[i] * level * gr;
  }
}

function renderFrameDrum(
  left: Float32Array,
  right: Float32Array,
  sampleRate: number,
  event: ScoreEvent,
  startSample: number,
): void {
  const isTek = event.variant === 1;
  const total = Math.ceil((isTek ? 0.14 : 0.37) * sampleRate);
  const [gl, gr] = panGains(event.pan);
  const peak = event.velocity;
  const rng = createRng(Math.floor(event.time * 10000) + 29);
  const noise = new Float32Array(total);
  for (let i = 0; i < total; i++) noise[i] = rng() * 2 - 1;
  const noiseFiltered = applyBiquad(
    noise,
    isTek
      ? biquadCoefficients('bandpass', 1700, 1.4, 0, sampleRate)
      : biquadCoefficients('lowpass', 480, 0.7, 0, sampleRate),
  );
  const nPeak = peak * (isTek ? 0.35 : 0.28);
  const nDecay = isTek ? 0.055 : 0.045;
  let phase = 0;
  for (let i = 0; i < total; i++) {
    const t = i / sampleRate;
    let f: number;
    if (isTek) f = t < 0.04 ? 210 * Math.pow(150 / 210, t / 0.04) : 150;
    else f = t < 0.09 ? 112 * Math.pow(54 / 112, t / 0.09) : 54;
    phase += (2 * Math.PI * f) / sampleRate;
    let oscLevel: number;
    if (isTek) {
      const top = peak * 0.7;
      if (t < 0.003) oscLevel = top * (t / 0.003);
      else if (t < 0.1) oscLevel = top * Math.pow(0.0005 / top, (t - 0.003) / 0.097);
      else if (t < 0.11) oscLevel = 0.0005 * (1 - (t - 0.1) / 0.01);
      else oscLevel = 0;
    } else if (t < 0.004) oscLevel = peak * (t / 0.004);
    else if (t < 0.32) oscLevel = peak * Math.pow(0.0005 / peak, (t - 0.004) / 0.316);
    else if (t < 0.34) oscLevel = 0.0005 * (1 - (t - 0.32) / 0.02);
    else oscLevel = 0;
    let noiseLevel: number;
    if (t < 0.003) noiseLevel = nPeak * (t / 0.003);
    else if (t < 0.003 + nDecay) noiseLevel = nPeak * Math.pow(0.0005 / nPeak, (t - 0.003) / nDecay);
    else if (t < 0.003 + nDecay + 0.01) {
      noiseLevel = 0.0005 * (1 - (t - 0.003 - nDecay) / 0.01);
    } else noiseLevel = 0;
    const sample = Math.sin(phase) * oscLevel + noiseFiltered[i] * noiseLevel;
    const idx = startSample + i;
    if (idx >= left.length) break;
    left[idx] += sample * gl;
    right[idx] += sample * gr;
  }
}

function renderSparkle(
  left: Float32Array,
  right: Float32Array,
  sampleRate: number,
  event: ScoreEvent,
  startSample: number,
): void {
  const freq = midiToFreq(event.midi ?? 76);
  const total = Math.ceil(0.92 * sampleRate);
  const [gl, gr] = panGains(event.pan);
  const peak = event.velocity;
  let p1 = 0;
  let p2 = 0;
  for (let i = 0; i < total; i++) {
    const t = i / sampleRate;
    p1 += (2 * Math.PI * freq) / sampleRate;
    p2 += (2 * Math.PI * freq * 2.01) / sampleRate;
    let level: number;
    if (t < 0.005) level = peak * (t / 0.005);
    else if (t < 0.7) level = peak * Math.pow(0.0005 / peak, (t - 0.005) / 0.695);
    else if (t < 0.72) level = 0.0005 * (1 - (t - 0.7) / 0.02);
    else level = 0;
    const sample = (Math.sin(p1) + 0.22 * Math.sin(p2)) * level;
    const idx = startSample + i;
    if (idx >= left.length) break;
    left[idx] += sample * gl;
    right[idx] += sample * gr;
  }
}

function renderDelay(
  input: Float32Array,
  sampleRate: number,
  delaySeconds: number,
  feedback: number,
  toneHz: number,
): Float32Array {
  const out = new Float32Array(input.length);
  const delaySamples = Math.max(1, Math.round(delaySeconds * sampleRate));
  const coeff = 1 - Math.exp((-2 * Math.PI * toneHz) / sampleRate);
  let lp = 0;
  for (let n = 0; n < input.length; n++) {
    const delayed = n >= delaySamples ? input[n - delaySamples] + feedback * out[n - delaySamples] : 0;
    lp += (delayed - lp) * coeff;
    out[n] = lp;
  }
  return out;
}

function applyMasterAndCompressor(
  channels: Float32Array[],
  sampleRate: number,
  masterGain: number,
  comp: { threshold: number; knee: number; ratio: number; attack: number; release: number },
): void {
  for (const ch of channels) {
    for (let i = 0; i < ch.length; i++) ch[i] *= masterGain;
  }
  compressChromium(channels, sampleRate, comp);
  for (const ch of channels) {
    for (let i = 0; i < ch.length; i++) ch[i] = softClip(clamp(ch[i], -1, 1));
  }
}

interface StemStats {
  instrument: string;
  events: number;
  peak: number;
  rmsDb: number;
}

interface MusicRender {
  left: Float32Array;
  right: Float32Array;
  stems: StemStats[];
  score: Score;
}

function renderMusic(sampleRate: number): MusicRender {
  const score = buildOriginVillageScore(1);
  const totalSamples = Math.ceil((score.loopDuration + MUSIC_TAIL_SECONDS) * sampleRate);
  const dryL = new Float32Array(totalSamples);
  const dryR = new Float32Array(totalSamples);
  const reverbInL = new Float32Array(totalSamples);
  const reverbInR = new Float32Array(totalSamples);
  const delayInL = new Float32Array(totalSamples);
  const delayInR = new Float32Array(totalSamples);
  const instruments: InstrumentId[] = [
    'harp',
    'harpHigh',
    'flute',
    'pad',
    'bass',
    'shaker',
    'frameDrum',
    'sparkle',
  ];
  const stems: StemStats[] = [];

  for (const instrument of instruments) {
    const events = score.events.filter((event) => event.instrument === instrument);
    if (events.length === 0) continue;
    const stemL = new Float32Array(totalSamples);
    const stemR = new Float32Array(totalSamples);
    for (const event of events) {
      const startSample = Math.round(event.time * sampleRate);
      switch (instrument) {
        case 'harp':
          renderHarpNote(stemL, stemR, sampleRate, event, startSample, 0.55);
          break;
        case 'harpHigh':
          renderHarpNote(stemL, stemR, sampleRate, event, startSample, 0.68);
          break;
        case 'flute':
          renderFluteNote(stemL, stemR, sampleRate, event, startSample);
          break;
        case 'pad':
          renderPadChord(stemL, stemR, sampleRate, event, startSample);
          break;
        case 'bass':
          renderBassNote(stemL, stemR, sampleRate, event, startSample);
          break;
        case 'shaker':
          renderShaker(stemL, stemR, sampleRate, event, startSample);
          break;
        case 'frameDrum':
          renderFrameDrum(stemL, stemR, sampleRate, event, startSample);
          break;
        case 'sparkle':
          renderSparkle(stemL, stemR, sampleRate, event, startSample);
          break;
      }
    }
    const gain = MUSIC_MIX.instruments[instrument];
    const sends = MUSIC_MIX.sends[instrument];
    let peak = 0;
    let sumSq = 0;
    for (let i = 0; i < totalSamples; i++) {
      const l = stemL[i] * gain;
      const r = stemR[i] * gain;
      dryL[i] += l;
      dryR[i] += r;
      if (sends.reverb > 0) {
        reverbInL[i] += l * sends.reverb;
        reverbInR[i] += r * sends.reverb;
      }
      if (sends.delay > 0) {
        delayInL[i] += l * sends.delay;
        delayInR[i] += r * sends.delay;
      }
      peak = Math.max(peak, Math.abs(l), Math.abs(r));
      sumSq += l * l + r * r;
    }
    const rms = Math.sqrt(sumSq / (2 * totalSamples));
    stems.push({
      instrument,
      events: events.length,
      peak,
      rmsDb: 20 * Math.log10(Math.max(rms, 1e-12)),
    });
  }

  const [impulseL, impulseR] = generateReverbImpulse(sampleRate, 2.8, 2.4, 7);
  const normScale = convolverNormalizationScale([impulseL, impulseR], sampleRate);
  const wetL = convolve(reverbInL, impulseL);
  const wetR = convolve(reverbInR, impulseR);
  const delayL = renderDelay(
    delayInL,
    sampleRate,
    MUSIC_MIX.delayTime,
    MUSIC_MIX.delayFeedback,
    MUSIC_MIX.delayTone,
  );
  const delayR = renderDelay(
    delayInR,
    sampleRate,
    MUSIC_MIX.delayTime,
    MUSIC_MIX.delayFeedback,
    MUSIC_MIX.delayTone,
  );

  const left = new Float32Array(totalSamples);
  const right = new Float32Array(totalSamples);
  for (let i = 0; i < totalSamples; i++) {
    const wetLeft = i < wetL.length ? wetL[i] * normScale * MUSIC_MIX.reverbReturn : 0;
    const wetRight = i < wetR.length ? wetR[i] * normScale * MUSIC_MIX.reverbReturn : 0;
    left[i] = (dryL[i] + wetLeft + delayL[i]) * MUSIC_MIX.musicBus;
    right[i] = (dryR[i] + wetRight + delayR[i]) * MUSIC_MIX.musicBus;
  }
  applyMasterAndCompressor([left, right], sampleRate, MUSIC_MIX.master, MUSIC_MIX.compressor);
  return { left, right, stems, score };
}

function processTimeVarying(
  input: Float32Array,
  sampleRate: number,
  blockSize: number,
  coeffFn: (t: number) => BiquadCoeffs,
): Float32Array {
  const out = new Float32Array(input.length);
  let z1 = 0;
  let z2 = 0;
  let coeffs = coeffFn(0);
  for (let i = 0; i < input.length; i++) {
    if (i % blockSize === 0) coeffs = coeffFn(i / sampleRate);
    const x = input[i];
    const y = coeffs.b0 * x + z1;
    z1 = coeffs.b1 * x - coeffs.a1 * y + z2;
    z2 = coeffs.b2 * x - coeffs.a2 * y;
    out[i] = y;
  }
  return out;
}

function renderAmbient(sampleRate: number, duration: number): { left: Float32Array; right: Float32Array } {
  const total = Math.ceil(duration * sampleRate);
  const dryL = new Float32Array(total);
  const dryR = new Float32Array(total);
  const [noiseL, noiseR] = generateNoiseBuffer(sampleRate, duration, 2024, 2);

  const windCoeff = (t: number) =>
    biquadCoefficients('lowpass', 380 + 120 * Math.sin(2 * Math.PI * 0.06 * t), 0.5, 0, sampleRate);
  const windL = applyBiquad(
    processTimeVarying(noiseL, sampleRate, 64, windCoeff),
    biquadCoefficients('lowpass', 380, 0.5, 0, sampleRate),
  );
  const windR = applyBiquad(
    processTimeVarying(noiseR, sampleRate, 64, windCoeff),
    biquadCoefficients('lowpass', 380, 0.5, 0, sampleRate),
  );
  const streamHpL = applyBiquad(noiseL, biquadCoefficients('highpass', 450, 0.6, 0, sampleRate));
  const streamHpR = applyBiquad(noiseR, biquadCoefficients('highpass', 450, 0.6, 0, sampleRate));
  const streamBpL = applyBiquad(streamHpL, biquadCoefficients('bandpass', 1100, 0.9, 0, sampleRate));
  const streamBpR = applyBiquad(streamHpR, biquadCoefficients('bandpass', 1100, 0.9, 0, sampleRate));
  const streamL = applyBiquad(streamBpL, biquadCoefficients('lowpass', 2800, 0.7, 0, sampleRate));
  const streamR = applyBiquad(streamBpR, biquadCoefficients('lowpass', 2800, 0.7, 0, sampleRate));

  for (let i = 0; i < total; i++) {
    const t = i / sampleRate;
    const fadeIn = Math.min(1, t / 1.2);
    const windGain = (0.5 + 0.16 * Math.sin(2 * Math.PI * 0.09 * t)) * fadeIn;
    const streamGain = (0.35 + 0.1 * Math.sin(2 * Math.PI * 0.13 * t)) * fadeIn;
    dryL[i] += windL[i] * windGain + streamL[i] * streamGain;
    dryR[i] += windR[i] * windGain + streamR[i] * streamGain;
  }

  const events = generateAmbientEvents(1, duration);
  for (const bird of events.birds) {
    for (let c = 0; c < bird.chirps; c++) {
      const t0 = bird.time + c * 0.11;
      const f0 = bird.baseFreq * (c % 2 === 0 ? 1 : 1.08);
      const [gl, gr] = panGains(bird.pan);
      const startSample = Math.round(t0 * sampleRate);
      const length = Math.ceil(0.11 * sampleRate);
      let carrierPhase = 0;
      let modPhase = 0;
      for (let i = 0; i < length; i++) {
        const idx = startSample + i;
        if (idx >= total) break;
        const t = i / sampleRate;
        let f: number;
        if (t < 0.035) f = f0 * Math.pow(1.28, t / 0.035);
        else if (t < 0.085) f = f0 * 1.28 * Math.pow(0.94 / 1.28, (t - 0.035) / 0.05);
        else f = f0 * 0.94;
        modPhase += (2 * Math.PI * f0 * 2.01) / sampleRate;
        carrierPhase += (2 * Math.PI * (f + f0 * 0.25 * Math.sin(modPhase))) / sampleRate;
        let level: number;
        if (t < 0.012) level = 0.07 * (t / 0.012);
        else if (t < 0.09) level = 0.07 + (0.0001 - 0.07) * ((t - 0.012) / 0.078);
        else if (t < 0.1) level = 0.0001 * (1 - (t - 0.09) / 0.01);
        else level = 0;
        const sample = Math.sin(carrierPhase) * level;
        dryL[idx] += sample * gl;
        dryR[idx] += sample * gr;
      }
    }
  }

  for (const fly of events.fireflies) {
    const [gl, gr] = panGains(fly.pan);
    const startSample = Math.round(fly.time * sampleRate);
    const length = Math.ceil(0.4 * sampleRate);
    let p1 = 0;
    let p2 = 0;
    for (let i = 0; i < length; i++) {
      const idx = startSample + i;
      if (idx >= total) break;
      const t = i / sampleRate;
      p1 += (2 * Math.PI * fly.freq) / sampleRate;
      p2 += (2 * Math.PI * fly.freq * 2.01) / sampleRate;
      let level: number;
      if (t < 0.03) level = 0.02 * (t / 0.03);
      else if (t < 0.35) level = 0.02 * Math.pow(0.0003 / 0.02, (t - 0.03) / 0.32);
      else if (t < 0.37) level = 0.0003 * (1 - (t - 0.35) / 0.02);
      else level = 0;
      const sample = (Math.sin(p1) + 0.25 * Math.sin(p2)) * level;
      dryL[idx] += sample * gl;
      dryR[idx] += sample * gr;
    }
  }

  const reverbInL = new Float32Array(total);
  const reverbInR = new Float32Array(total);
  const left = new Float32Array(total);
  const right = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    const l = dryL[i] * MUSIC_MIX.ambientBus;
    const r = dryR[i] * MUSIC_MIX.ambientBus;
    left[i] = l;
    right[i] = r;
    reverbInL[i] = l * MUSIC_MIX.reverbSend.ambient;
    reverbInR[i] = r * MUSIC_MIX.reverbSend.ambient;
  }
  const [impulseL, impulseR] = generateReverbImpulse(sampleRate, 2.8, 2.4, 7);
  const normScale = convolverNormalizationScale([impulseL, impulseR], sampleRate);
  const wetL = convolve(reverbInL, impulseL);
  const wetR = convolve(reverbInR, impulseR);
  for (let i = 0; i < total; i++) {
    if (i < wetL.length) left[i] += wetL[i] * normScale * MUSIC_MIX.reverbReturn;
    if (i < wetR.length) right[i] += wetR[i] * normScale * MUSIC_MIX.reverbReturn;
  }
  applyMasterAndCompressor([left, right], sampleRate, MUSIC_MIX.master, MUSIC_MIX.compressor);
  return { left, right };
}

interface FfmpegLoudness {
  integratedLufs: number | null;
  lra: number | null;
  truePeakDb: number | null;
}

function measureLoudness(wavPath: string): FfmpegLoudness {
  const result = spawnSync(
    'ffmpeg',
    ['-hide_banner', '-nostats', '-i', wavPath, '-filter_complex', 'ebur128=peak=true', '-f', 'null', '-'],
    { encoding: 'utf8' },
  );
  const output = `${result.stderr ?? ''}\n${result.stdout ?? ''}`;
  if (!output.includes('Integrated loudness')) {
    return { integratedLufs: null, lra: null, truePeakDb: null };
  }
  return parseEbur128(output);
}

function parseEbur128(text: string): FfmpegLoudness {
  const summaryIndex = text.lastIndexOf('Integrated loudness:');
  const summary = summaryIndex >= 0 ? text.slice(summaryIndex) : text;
  const integrated = /I:\s+(-?[\d.]+)\s+LUFS/.exec(summary);
  const lra = /LRA:\s+(-?[\d.]+)\s+LU/.exec(summary);
  const peak = /Peak:\s+(-?[\d.]+)\s+dBFS/.exec(summary);
  return {
    integratedLufs: integrated ? Number(integrated[1]) : null,
    lra: lra ? Number(lra[1]) : null,
    truePeakDb: peak ? Number(peak[1]) : null,
  };
}

function writeWav(filePath: string, channels: Float32Array[], sampleRate: number): void {
  writeFileSync(filePath, encodeWav(channels, sampleRate));
}

function renderSpectrogram(wavPath: string, pngPath: string): boolean {
  try {
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-hide_banner',
        '-loglevel',
        'error',
        '-i',
        wavPath,
        '-lavfi',
        'showspectrumpic=s=1400x420:legend=1:scale=log:color=fiery',
        pngPath,
      ],
      { stdio: 'ignore' },
    );
    return true;
  } catch {
    return false;
  }
}

function renderWaveform(wavPath: string, pngPath: string): boolean {
  try {
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-hide_banner',
        '-loglevel',
        'error',
        '-i',
        wavPath,
        '-lavfi',
        'showwavespic=s=1400x220:split_channels=1:colors=0xFFC857|0x4FB3BF',
        pngPath,
      ],
      { stdio: 'ignore' },
    );
    return true;
  } catch {
    return false;
  }
}

interface FileReport {
  file: string;
  kind: 'music' | 'ambient' | 'sfx';
  stats: SignalStats;
  loudness: FfmpegLoudness;
  stems?: StemStats[];
}

function formatDb(value: number): string {
  return value.toFixed(2);
}

function main(): void {
  const args = process.argv.slice(2);
  const outIndex = args.indexOf('--out');
  const wavIndex = args.indexOf('--wav-dir');
  const outDir = path.resolve(outIndex >= 0 ? args[outIndex + 1] : 'renders/m1/audio-offline');
  const wavDir = path.resolve(wavIndex >= 0 ? args[wavIndex + 1] : outDir);
  mkdirSync(outDir, { recursive: true });
  mkdirSync(wavDir, { recursive: true });

  const reports: FileReport[] = [];
  const started = Date.now();

  const music = renderMusic(SAMPLE_RATE);
  const musicWav = path.join(wavDir, 'origin-village.wav');
  writeWav(musicWav, [music.left, music.right], SAMPLE_RATE);
  const musicStats = analyzeSignal([music.left, music.right], SAMPLE_RATE);
  reports.push({
    file: 'origin-village.wav',
    kind: 'music',
    stats: musicStats,
    loudness: measureLoudness(musicWav),
    stems: music.stems,
  });
  renderSpectrogram(musicWav, path.join(outDir, 'origin-village-spectrum.png'));
  renderWaveform(musicWav, path.join(outDir, 'origin-village-waveform.png'));
  console.log(`rendered origin-village.wav (${musicStats.durationSeconds.toFixed(2)}s)`);

  const ambient = renderAmbient(SAMPLE_RATE, AMBIENT_SECONDS);
  const ambientWav = path.join(wavDir, 'ambient-village.wav');
  writeWav(ambientWav, [ambient.left, ambient.right], SAMPLE_RATE);
  const ambientStats = analyzeSignal([ambient.left, ambient.right], SAMPLE_RATE);
  reports.push({
    file: 'ambient-village.wav',
    kind: 'ambient',
    stats: ambientStats,
    loudness: measureLoudness(ambientWav),
  });
  renderSpectrogram(ambientWav, path.join(outDir, 'ambient-village-spectrum.png'));
  console.log(`rendered ambient-village.wav (${ambientStats.durationSeconds.toFixed(2)}s)`);

  const sfxGain = MUSIC_MIX.sfxBus * MUSIC_MIX.master;
  const demoGap = Math.ceil(0.35 * SAMPLE_RATE);
  const demoPartsL: Float32Array[] = [];
  const demoPartsR: Float32Array[] = [];
  let demoLength = 0;
  for (const id of SFX_IDS) {
    const [rawL, rawR] = renderSfxOffline(id, SAMPLE_RATE, 0);
    const left = new Float32Array(rawL.length);
    const right = new Float32Array(rawR.length);
    for (let i = 0; i < rawL.length; i++) {
      left[i] = rawL[i] * sfxGain;
      right[i] = rawR[i] * sfxGain;
    }
    const wavPath = path.join(wavDir, `sfx-${id}.wav`);
    writeWav(wavPath, [left, right], SAMPLE_RATE);
    const stats = analyzeSignal([left, right], SAMPLE_RATE);
    reports.push({
      file: `sfx-${id}.wav`,
      kind: 'sfx',
      stats,
      loudness: measureLoudness(wavPath),
    });
    demoPartsL.push(left, new Float32Array(demoGap));
    demoPartsR.push(right, new Float32Array(demoGap));
    demoLength += left.length + demoGap;
  }
  const demoL = new Float32Array(demoLength);
  const demoR = new Float32Array(demoLength);
  let offset = 0;
  for (let i = 0; i < demoPartsL.length; i++) {
    demoL.set(demoPartsL[i], offset);
    demoR.set(demoPartsR[i], offset);
    offset += demoPartsL[i].length;
  }
  const demoWav = path.join(wavDir, 'sfx-demo.wav');
  writeWav(demoWav, [demoL, demoR], SAMPLE_RATE);
  renderSpectrogram(demoWav, path.join(outDir, 'sfx-demo-spectrum.png'));
  console.log(`rendered ${SFX_IDS.length} sfx cues + sfx-demo.wav`);

  const payload = {
    generatedAt: new Date().toISOString(),
    sampleRate: SAMPLE_RATE,
    renderSeconds: Number(((Date.now() - started) / 1000).toFixed(2)),
    mix: MUSIC_MIX,
    score: {
      bpm: music.score.bpm,
      bars: music.score.bars,
      loopDuration: music.score.loopDuration,
      events: music.score.events.length,
    },
    files: reports,
  };
  writeFileSync(path.join(outDir, 'analysis.json'), JSON.stringify(payload, null, 2));

  const lines: string[] = [];
  lines.push('# Offline audio render analysis');
  lines.push('');
  lines.push(`Generated ${payload.generatedAt} at ${SAMPLE_RATE} Hz in ${payload.renderSeconds}s.`);
  lines.push('');
  lines.push('| File | Duration (s) | Peak (dBFS) | RMS (dBFS) | Crest (dB) | Centroid (Hz) | Rolloff 85% (Hz) | LUFS-I | True peak (dBFS) | Clipped | Stereo corr |');
  lines.push('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const report of reports) {
    const s = report.stats;
    lines.push(
      `| ${report.file} | ${s.durationSeconds.toFixed(2)} | ${formatDb(s.peakDb)} | ${formatDb(s.rmsDb)} | ${formatDb(s.crestDb)} | ${s.spectralCentroidHz.toFixed(0)} | ${s.spectralRolloffHz.toFixed(0)} | ${report.loudness.integratedLufs ?? 'n/a'} | ${report.loudness.truePeakDb ?? 'n/a'} | ${s.clippedSamples} | ${s.stereoCorrelation.toFixed(3)} |`,
    );
  }
  lines.push('');
  lines.push('## Music stems (pre-bus, post instrument gain)');
  lines.push('');
  lines.push('| Instrument | Events | Peak | RMS (dBFS) |');
  lines.push('|---|---:|---:|---:|');
  for (const stem of music.stems) {
    lines.push(`| ${stem.instrument} | ${stem.events} | ${stem.peak.toFixed(3)} | ${stem.rmsDb.toFixed(2)} |`);
  }
  lines.push('');
  writeFileSync(path.join(outDir, 'summary.md'), lines.join('\n'));
  console.log(lines.join('\n'));
  console.log(`analysis written to ${outDir}`);
}

main();
