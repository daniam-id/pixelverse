export type ThemeId = 'origin-village' | 'sanctuary' | 'kingdom' | 'silence';

export type SfxId =
  | 'step-grass'
  | 'step-stone'
  | 'step-wood'
  | 'ui-click'
  | 'ui-open'
  | 'dialogue-blip'
  | 'chest-open'
  | 'bell'
  | 'plaque'
  | 'prompt'
  | 'rune'
  | 'gust'
  | 'keepsake'
  | 'discovery'
  | 'waystone'
  | 'crystal-a'
  | 'crystal-b'
  | 'crystal-c'
  | 'music-box'
  | 'lantern-tide';

export type AmbientId = 'village' | 'none';

export interface AudioEngineState {
  unlocked: boolean;
  muted: boolean;
  volume: number;
  theme: ThemeId;
  /** 0 by day, 1 at night: how far the warm night layer and the night instrument mix are in. */
  nightMix: number;
}

export const MAX_SFX_VOICES = 16;
export const DEFAULT_VOLUME = 0.8;

export interface AudioParamLike {
  value: number;
  setValueAtTime(value: number, startTime: number): unknown;
  linearRampToValueAtTime(value: number, endTime: number): unknown;
  exponentialRampToValueAtTime(value: number, endTime: number): unknown;
  setTargetAtTime(target: number, startTime: number, timeConstant: number): unknown;
  cancelScheduledValues(startTime: number): unknown;
}

export interface AudioNodeLike {
  connect(destination: AudioNodeLike | AudioParamLike): unknown;
  disconnect(): void;
}

export interface GainNodeLike extends AudioNodeLike {
  gain: AudioParamLike;
}

export interface OscillatorNodeLike extends AudioNodeLike {
  type: OscillatorType;
  frequency: AudioParamLike;
  detune: AudioParamLike;
  start(when?: number): void;
  stop(when?: number): void;
  onended: (() => void) | null;
}

export interface AudioBufferLike {
  numberOfChannels: number;
  length: number;
  sampleRate: number;
  duration: number;
  getChannelData(channel: number): Float32Array;
}

export interface AudioBufferSourceNodeLike extends AudioNodeLike {
  buffer: AudioBufferLike | null;
  loop: boolean;
  playbackRate: AudioParamLike;
  start(when?: number, offset?: number, duration?: number): void;
  stop(when?: number): void;
  onended: (() => void) | null;
}

export interface BiquadFilterNodeLike extends AudioNodeLike {
  type: BiquadFilterType;
  frequency: AudioParamLike;
  Q: AudioParamLike;
  gain: AudioParamLike;
}

export interface ConvolverNodeLike extends AudioNodeLike {
  buffer: AudioBufferLike | null;
}

export interface DelayNodeLike extends AudioNodeLike {
  delayTime: AudioParamLike;
}

export interface DynamicsCompressorNodeLike extends AudioNodeLike {
  threshold: AudioParamLike;
  knee: AudioParamLike;
  ratio: AudioParamLike;
  attack: AudioParamLike;
  release: AudioParamLike;
  reduction: number;
}

export interface StereoPannerNodeLike extends AudioNodeLike {
  pan: AudioParamLike;
}

export interface WaveShaperNodeLike extends AudioNodeLike {
  curve: Float32Array | null;
  oversample: OverSampleType;
}

export interface AudioContextLike {
  currentTime: number;
  sampleRate: number;
  state: 'suspended' | 'running' | 'closed';
  destination: AudioNodeLike;
  createGain(): GainNodeLike;
  createOscillator(): OscillatorNodeLike;
  createBufferSource(): AudioBufferSourceNodeLike;
  createBiquadFilter(): BiquadFilterNodeLike;
  createConvolver(): ConvolverNodeLike;
  createDelay(maxDelayTime?: number): DelayNodeLike;
  createDynamicsCompressor(): DynamicsCompressorNodeLike;
  createStereoPanner(): StereoPannerNodeLike;
  createWaveShaper(): WaveShaperNodeLike;
  createBuffer(channels: number, length: number, sampleRate: number): AudioBufferLike;
  resume(): Promise<void>;
  suspend(): Promise<void>;
  close(): Promise<void>;
}
