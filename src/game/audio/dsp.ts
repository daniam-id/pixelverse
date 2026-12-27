import { clamp } from './theory';

export interface BiquadCoeffs {
  b0: number;
  b1: number;
  b2: number;
  a1: number;
  a2: number;
}

export type BiquadType = 'lowpass' | 'highpass' | 'bandpass' | 'peaking';

export function biquadCoefficients(
  type: BiquadType,
  freq: number,
  q: number,
  gainDb: number,
  sampleRate: number,
): BiquadCoeffs {
  const safeFreq = clamp(freq, 10, sampleRate * 0.49);
  const safeQ = Math.max(0.0001, q);
  const w0 = (2 * Math.PI * safeFreq) / sampleRate;
  const cos = Math.cos(w0);
  const sin = Math.sin(w0);
  const alpha = sin / (2 * safeQ);
  let b0: number;
  let b1: number;
  let b2: number;
  let a0: number;
  let a1: number;
  let a2: number;
  if (type === 'lowpass') {
    b0 = (1 - cos) / 2;
    b1 = 1 - cos;
    b2 = (1 - cos) / 2;
    a0 = 1 + alpha;
    a1 = -2 * cos;
    a2 = 1 - alpha;
  } else if (type === 'highpass') {
    b0 = (1 + cos) / 2;
    b1 = -(1 + cos);
    b2 = (1 + cos) / 2;
    a0 = 1 + alpha;
    a1 = -2 * cos;
    a2 = 1 - alpha;
  } else if (type === 'bandpass') {
    b0 = alpha;
    b1 = 0;
    b2 = -alpha;
    a0 = 1 + alpha;
    a1 = -2 * cos;
    a2 = 1 - alpha;
  } else {
    const A = Math.pow(10, gainDb / 40);
    b0 = 1 + alpha * A;
    b1 = -2 * cos;
    b2 = 1 - alpha * A;
    a0 = 1 + alpha / A;
    a1 = -2 * cos;
    a2 = 1 - alpha / A;
  }
  return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: a1 / a0, a2: a2 / a0 };
}

export function applyBiquad(input: Float32Array, coeffs: BiquadCoeffs): Float32Array {
  const out = new Float32Array(input.length);
  let z1 = 0;
  let z2 = 0;
  for (let i = 0; i < input.length; i++) {
    const x = input[i];
    const y = coeffs.b0 * x + z1;
    z1 = coeffs.b1 * x - coeffs.a1 * y + z2;
    z2 = coeffs.b2 * x - coeffs.a2 * y;
    out[i] = y;
  }
  return out;
}

export function fft(re: Float64Array, im: Float64Array, inverse = false): void {
  const n = re.length;
  if (n !== im.length || n === 0 || (n & (n - 1)) !== 0) {
    throw new Error('FFT length must be a non-zero power of two');
  }
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const tr = re[i];
      re[i] = re[j];
      re[j] = tr;
      const ti = im[i];
      im[i] = im[j];
      im[j] = ti;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const angle = ((inverse ? 2 : -2) * Math.PI) / len;
    const wRe = Math.cos(angle);
    const wIm = Math.sin(angle);
    const half = len >> 1;
    for (let i = 0; i < n; i += len) {
      let curRe = 1;
      let curIm = 0;
      for (let j = 0; j < half; j++) {
        const a = i + j;
        const b = a + half;
        const uRe = re[a];
        const uIm = im[a];
        const vRe = re[b] * curRe - im[b] * curIm;
        const vIm = re[b] * curIm + im[b] * curRe;
        re[a] = uRe + vRe;
        im[a] = uIm + vIm;
        re[b] = uRe - vRe;
        im[b] = uIm - vIm;
        const nextRe = curRe * wRe - curIm * wIm;
        curIm = curRe * wIm + curIm * wRe;
        curRe = nextRe;
      }
    }
  }
  if (inverse) {
    for (let i = 0; i < n; i++) {
      re[i] /= n;
      im[i] /= n;
    }
  }
}

export function convolve(signal: Float32Array, impulse: Float32Array): Float32Array {
  if (signal.length === 0 || impulse.length === 0) return new Float32Array(0);
  const outLen = signal.length + impulse.length - 1;
  if (signal.length * impulse.length <= 1 << 20) {
    const out = new Float32Array(outLen);
    for (let i = 0; i < signal.length; i++) {
      const s = signal[i];
      if (s === 0) continue;
      for (let j = 0; j < impulse.length; j++) out[i + j] += s * impulse[j];
    }
    return out;
  }
  let n = 1;
  while (n < outLen) n <<= 1;
  const aRe = new Float64Array(n);
  const aIm = new Float64Array(n);
  const bRe = new Float64Array(n);
  const bIm = new Float64Array(n);
  aRe.set(signal);
  bRe.set(impulse);
  fft(aRe, aIm, false);
  fft(bRe, bIm, false);
  for (let i = 0; i < n; i++) {
    const re = aRe[i] * bRe[i] - aIm[i] * bIm[i];
    const im = aRe[i] * bIm[i] + aIm[i] * bRe[i];
    aRe[i] = re;
    aIm[i] = im;
  }
  fft(aRe, aIm, true);
  return Float32Array.from(aRe.subarray(0, outLen));
}

export function encodeWav(channels: Float32Array[], sampleRate: number): Uint8Array {
  const numChannels = channels.length;
  const frames = channels[0]?.length ?? 0;
  const bytesPerSample = 2;
  const dataSize = frames * numChannels * bytesPerSample;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);
  const writeStr = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * bytesPerSample, true);
  view.setUint16(32, numChannels * bytesPerSample, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);
  let offset = 44;
  for (let i = 0; i < frames; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = clamp(channels[ch][i], -1, 1);
      view.setInt16(offset, Math.round(sample * 32767), true);
      offset += 2;
    }
  }
  return new Uint8Array(buffer);
}

const ANALYSIS_FRAME = 2048;
const ANALYSIS_HOP = 1024;

function monoMix(channels: Float32Array[]): Float32Array {
  if (channels.length === 1) return channels[0];
  const frames = channels[0].length;
  const mono = new Float32Array(frames);
  for (const ch of channels) {
    for (let i = 0; i < frames; i++) mono[i] += ch[i];
  }
  const scale = 1 / channels.length;
  for (let i = 0; i < frames; i++) mono[i] *= scale;
  return mono;
}

function spectrumStats(samples: Float32Array, sampleRate: number): { centroid: number; rolloff: number } {
  const frameSize = ANALYSIS_FRAME;
  const hop = ANALYSIS_HOP;
  const frames = Math.max(1, Math.ceil(Math.max(1, samples.length - frameSize) / hop) + 1);
  const re = new Float64Array(frameSize);
  const im = new Float64Array(frameSize);
  const window = new Float64Array(frameSize);
  for (let i = 0; i < frameSize; i++) window[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (frameSize - 1));
  let centroidSum = 0;
  let centroidWeight = 0;
  let rolloffSum = 0;
  let rolloffWeight = 0;
  const binHz = sampleRate / frameSize;

  for (let f = 0; f < frames; f++) {
    const start = f * hop;
    re.fill(0);
    im.fill(0);
    for (let i = 0; i < frameSize; i++) {
      const idx = start + i;
      re[i] = idx < samples.length ? samples[idx] * window[i] : 0;
    }
    fft(re, im, false);
    let magSum = 0;
    let weighted = 0;
    let energy = 0;
    const mags = new Float64Array(frameSize / 2);
    for (let k = 1; k < frameSize / 2; k++) {
      const mag = Math.hypot(re[k], im[k]);
      mags[k] = mag;
      magSum += mag;
      weighted += mag * k * binHz;
      energy += mag * mag;
    }
    if (magSum > 1e-9) {
      centroidSum += weighted / magSum;
      centroidWeight += 1;
    }
    if (energy > 1e-9) {
      let acc = 0;
      let rolloffBin = 1;
      for (let k = 1; k < frameSize / 2; k++) {
        acc += mags[k] * mags[k];
        if (acc >= energy * 0.85) {
          rolloffBin = k;
          break;
        }
      }
      rolloffSum += rolloffBin * binHz;
      rolloffWeight += 1;
    }
  }
  return {
    centroid: centroidWeight > 0 ? centroidSum / centroidWeight : 0,
    rolloff: rolloffWeight > 0 ? rolloffSum / rolloffWeight : 0,
  };
}

export function spectralCentroid(samples: Float32Array, sampleRate: number): number {
  return spectrumStats(samples, sampleRate).centroid;
}

export interface SignalStats {
  durationSeconds: number;
  peak: number;
  peakDb: number;
  rms: number;
  rmsDb: number;
  crestDb: number;
  dcOffset: number;
  clippedSamples: number;
  spectralCentroidHz: number;
  spectralRolloffHz: number;
  stereoCorrelation: number;
}

export function analyzeSignal(channels: Float32Array[], sampleRate: number): SignalStats {
  const frames = channels[0]?.length ?? 0;
  let peak = 0;
  let sumSquares = 0;
  let sum = 0;
  let clippedSamples = 0;
  let total = 0;
  for (const ch of channels) {
    for (let i = 0; i < ch.length; i++) {
      const v = ch[i];
      const abs = Math.abs(v);
      if (abs > peak) peak = abs;
      if (abs > 1) clippedSamples++;
      sumSquares += v * v;
      sum += v;
      total++;
    }
  }
  const rms = total > 0 ? Math.sqrt(sumSquares / total) : 0;
  const dcOffset = total > 0 ? sum / total : 0;
  const peakDb = 20 * Math.log10(Math.max(peak, 1e-12));
  const rmsDb = 20 * Math.log10(Math.max(rms, 1e-12));
  let stereoCorrelation = 1;
  if (channels.length >= 2) {
    const left = channels[0];
    const right = channels[1];
    let meanL = 0;
    let meanR = 0;
    for (let i = 0; i < frames; i++) {
      meanL += left[i];
      meanR += right[i];
    }
    meanL /= Math.max(1, frames);
    meanR /= Math.max(1, frames);
    let cov = 0;
    let varL = 0;
    let varR = 0;
    for (let i = 0; i < frames; i++) {
      const dl = left[i] - meanL;
      const dr = right[i] - meanR;
      cov += dl * dr;
      varL += dl * dl;
      varR += dr * dr;
    }
    const denom = Math.sqrt(varL * varR);
    stereoCorrelation = denom > 1e-12 ? cov / denom : 1;
  }
  const mono = monoMix(channels);
  const spectrum = spectrumStats(mono, sampleRate);
  return {
    durationSeconds: frames / sampleRate,
    peak,
    peakDb,
    rms,
    rmsDb,
    crestDb: peakDb - rmsDb,
    dcOffset,
    clippedSamples,
    spectralCentroidHz: spectrum.centroid,
    spectralRolloffHz: spectrum.rolloff,
    stereoCorrelation,
  };
}

export interface CompressorSettings {
  threshold: number;
  knee: number;
  ratio: number;
  attack: number;
  release: number;
}

export function compressChromium(
  channels: Float32Array[],
  sampleRate: number,
  settings: CompressorSettings,
): void {
  const dbToLin = (db: number) => Math.pow(10, db / 20);
  const linToDb = (x: number) => 20 * Math.log10(Math.max(x, 1e-12));
  const linearThreshold = dbToLin(settings.threshold);
  const kneeThresholdDb = settings.threshold + settings.knee;
  const kneeThreshold = dbToLin(kneeThresholdDb);
  const slope = 1 / Math.max(1, settings.ratio);
  const kneeCurve = (x: number, k: number) =>
    x < linearThreshold ? x : linearThreshold + (1 - Math.exp(-k * (x - linearThreshold))) / k;
  const slopeAt = (x: number, k: number) => {
    if (x < linearThreshold) return 1;
    const x2 = x * 1.001;
    return (linToDb(kneeCurve(x2, k)) - linToDb(kneeCurve(x, k))) / (linToDb(x2) - linToDb(x));
  };
  const xKnee = dbToLin(kneeThresholdDb);
  let minK = 0.1;
  let maxK = 10000;
  let k = 5;
  for (let i = 0; i < 15; i++) {
    const s = slopeAt(xKnee, k);
    if (s < slope) maxK = k;
    else minK = k;
    k = Math.sqrt(minK * maxK);
  }
  const yKneeThresholdDb = linToDb(kneeCurve(kneeThreshold, k));
  const saturate = (x: number) =>
    x < kneeThreshold
      ? kneeCurve(x, k)
      : dbToLin(yKneeThresholdDb + slope * (linToDb(x) - kneeThresholdDb));
  const makeup = Math.pow(1 / saturate(1), 0.6);
  const attackK = Math.exp(-1 / (Math.max(0.0001, settings.attack) * sampleRate));
  const releaseK = Math.exp(-1 / (Math.max(0.0001, settings.release) * sampleRate));
  const preDelay = Math.round(0.006 * sampleRate);
  const frames = channels[0]?.length ?? 0;
  const delayed = channels.map(() => new Float32Array(frames));
  let envelope = 0;
  let gainDb = 0;
  for (let i = 0; i < frames; i++) {
    let peak = 0;
    for (let c = 0; c < channels.length; c++) {
      const value = channels[c][i];
      delayed[c][i] = value;
      const abs = Math.abs(value);
      if (abs > peak) peak = abs;
    }
    if (peak > envelope) envelope = peak + (envelope - peak) * attackK;
    else envelope = peak + (envelope - peak) * releaseK;
    const envSafe = Math.max(envelope, 1e-6);
    const desiredGainDb = linToDb(saturate(envSafe) / envSafe);
    if (desiredGainDb < gainDb) gainDb = desiredGainDb + (gainDb - desiredGainDb) * attackK;
    else gainDb = desiredGainDb + (gainDb - desiredGainDb) * releaseK;
    const gain = Math.pow(10, gainDb / 20) * makeup;
    const sourceIndex = i - preDelay;
    for (let c = 0; c < channels.length; c++) {
      channels[c][i] = sourceIndex >= 0 ? delayed[c][sourceIndex] * gain : 0;
    }
  }
}
