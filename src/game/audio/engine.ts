import { AmbientPlayer, MUSIC_MIX, MusicPlayer, NightLayer, buildOriginVillageScore, buildKingdomScore, buildSanctuaryScore } from './music';
import { getSfxRecipe, scheduleSfxRecipe } from './sfx';
import {
  allocateVoice,
  clamp,
  createRng,
  generateNoiseBuffer,
  generateReverbImpulse,
  softClipCurve,
  webAudioQ,
  type VoiceSlot,
} from './theory';
import {
  DEFAULT_VOLUME,
  MAX_SFX_VOICES,
  type AmbientId,
  type AudioBufferLike,
  type AudioContextLike,
  type AudioEngineState,
  type ConvolverNodeLike,
  type DelayNodeLike,
  type DynamicsCompressorNodeLike,
  type GainNodeLike,
  type SfxId,
  type ThemeId,
  type WaveShaperNodeLike,
} from './types';

interface TrackedNode {
  node: { stop(when: number): void };
  endsAt: number;
}

interface VoiceRecord {
  gain: GainNodeLike;
  sources: TrackedNode[];
}

interface EventTargetLike {
  addEventListener(type: string, fn: () => void, options?: unknown): void;
  removeEventListener(type: string, fn: () => void, options?: unknown): void;
}

interface DocumentLike extends EventTargetLike {
  hidden?: boolean;
  visibilityState?: string;
}

function safeTimeout(fn: () => void, ms: number): ReturnType<typeof setTimeout> {
  const timer = setTimeout(fn, ms);
  (timer as { unref?: () => void }).unref?.();
  return timer;
}

export class AudioEngine {
  private ctx: AudioContextLike | null = null;
  private ownsContext = false;
  private unlocked = false;
  private muted = false;
  private volume = DEFAULT_VOLUME;
  private theme: ThemeId = 'silence';
  private ambient: AmbientId = 'none';
  private nightMix = 0;
  private disposed = false;
  private graphBuilt = false;

  private masterGain: GainNodeLike | null = null;
  private compressor: DynamicsCompressorNodeLike | null = null;
  private limiter: WaveShaperNodeLike | null = null;
  private musicBus: GainNodeLike | null = null;
  private ambientBus: GainNodeLike | null = null;
  private sfxBus: GainNodeLike | null = null;
  private convolver: ConvolverNodeLike | null = null;
  private delayNode: DelayNodeLike | null = null;
  private noiseBuffer: AudioBufferLike | null = null;
  private ambientNoiseBuffer: AudioBufferLike | null = null;

  private musicPlayer: MusicPlayer | null = null;
  private ambientPlayer: AmbientPlayer | null = null;
  private nightLayer: NightLayer | null = null;

  private voices: VoiceSlot[] = [];
  private voiceNodes = new Map<string, VoiceRecord>();
  private voiceCounter = 0;
  private variationCounter = 0;

  private windowTarget: EventTargetLike | null = null;
  private documentTarget: DocumentLike | null = null;
  private gestureHandler: (() => void) | null = null;
  private visibilityHandler: (() => void) | null = null;

  constructor(ctx?: AudioContext | AudioContextLike) {
    if (ctx) {
      this.ctx = ctx as unknown as AudioContextLike;
      this.ownsContext = false;
    }
    this.attachBrowserHooks();
  }

  async unlock(): Promise<void> {
    if (this.disposed) return;
    if (!this.ctx) {
      const g = globalThis as unknown as {
        AudioContext?: new () => AudioContext;
        webkitAudioContext?: new () => AudioContext;
      };
      const Ctor = g.AudioContext ?? g.webkitAudioContext;
      if (!Ctor) return;
      try {
        this.ctx = new Ctor() as unknown as AudioContextLike;
        this.ownsContext = true;
      } catch {
        return;
      }
    }
    if (this.ctx.state === 'closed') return;
    if (!this.graphBuilt) this.buildGraph();
    if (this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch {
        // resume can be rejected without a user gesture; the next gesture retries
      }
    }
    if (this.disposed) return;
    this.unlocked = true;
    if (this.theme !== 'silence' && !this.musicPlayer) this.startMusic();
    if (this.ambient !== 'none' && !this.ambientPlayer) this.startAmbient();
  }

  setMuted(muted: boolean): void {
    this.muted = Boolean(muted);
    this.applyMasterGain();
  }

  setVolume(volume: number): void {
    if (!Number.isFinite(volume)) return;
    this.volume = clamp(volume, 0, 1);
    this.applyMasterGain();
  }

  playMusic(theme: ThemeId): void {
    if (this.disposed) return;
    if (theme !== 'origin-village' && theme !== 'sanctuary' && theme !== 'kingdom' && theme !== 'silence') return;
    if (this.theme === theme) return;
    this.theme = theme;
    if (!this.unlocked || !this.ctx) return;
    if (theme === 'silence') {
      this.stopMusic();
    } else {
      this.startMusic();
    }
  }

  playSfx(id: SfxId): void {
    if (this.disposed || !this.unlocked || this.muted) return;
    const ctx = this.ctx;
    const sfxBus = this.sfxBus;
    const noiseBuffer = this.noiseBuffer;
    if (!ctx || !sfxBus || !noiseBuffer) return;
    const recipe = getSfxRecipe(id);
    if (!recipe) return;
    const now = ctx.currentTime;
    const slot: VoiceSlot = {
      id: `sfx-${++this.voiceCounter}`,
      startedAt: now,
      endsAt: now + recipe.duration + 0.05,
    };
    const { voices, evicted } = allocateVoice(this.voices, MAX_SFX_VOICES, now, slot);
    this.voices = voices;
    if (evicted) this.stopVoice(evicted.id, now, 0.02);

    const voiceGain = ctx.createGain();
    voiceGain.gain.value = 1;
    voiceGain.connect(sfxBus);
    const sources: TrackedNode[] = [];
    scheduleSfxRecipe(ctx, recipe, now + 0.005, voiceGain, {
      variation: this.nextVariation(id),
      noiseBuffer,
      track: (node, endsAt) => sources.push({ node, endsAt }),
    });
    this.voiceNodes.set(slot.id, { gain: voiceGain, sources });

    for (const [voiceId, record] of [...this.voiceNodes]) {
      if (!voices.some((voice) => voice.id === voiceId)) {
        record.gain.disconnect();
        this.voiceNodes.delete(voiceId);
      }
    }
  }

  setAmbient(id: AmbientId): void {
    if (this.disposed) return;
    if (id !== 'village' && id !== 'none') return;
    if (this.ambient === id) return;
    this.ambient = id;
    if (!this.unlocked || !this.ctx) return;
    if (id === 'none') {
      this.stopAmbient();
    } else {
      this.startAmbient();
    }
  }

  /** 0 by day, 1 at night: slides the instrument mix and fades the warm night layer in. */
  setNightMix(mix: number): void {
    if (this.disposed || !Number.isFinite(mix)) return;
    this.nightMix = clamp(mix, 0, 1);
    this.musicPlayer?.setNightMix(this.nightMix);
    this.ambientPlayer?.setNightMix(this.nightMix);
    this.nightLayer?.setMix(this.nightMix);
  }

  getNightMix(): number {
    return this.nightMix;
  }

  getState(): AudioEngineState {
    return {
      unlocked: this.unlocked,
      muted: this.muted,
      volume: this.volume,
      theme: this.theme,
      nightMix: this.nightMix,
    };
  }

  getAmbient(): AmbientId {
    return this.ambient;
  }

  getActiveVoiceCount(): number {
    const now = this.ctx?.currentTime ?? 0;
    return this.voices.filter((voice) => voice.endsAt > now).length;
  }

  getActiveVoiceIds(): string[] {
    const now = this.ctx?.currentTime ?? 0;
    return this.voices.filter((voice) => voice.endsAt > now).map((voice) => voice.id);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.detachBrowserHooks();
    this.stopMusic();
    this.stopAmbient();
    this.nightLayer?.stop(0.1);
    this.nightLayer = null;
    const ctx = this.ctx;
    const now = ctx?.currentTime ?? 0;
    for (const id of [...this.voiceNodes.keys()]) this.stopVoice(id, now, 0.02);
    this.voices = [];
    this.voiceNodes.clear();
    if (ctx) {
      for (const node of [
        this.masterGain,
        this.compressor,
        this.limiter,
        this.convolver,
        this.delayNode,
        this.musicBus,
        this.ambientBus,
        this.sfxBus,
      ]) {
        try {
          node?.disconnect();
        } catch {
          // already disconnected
        }
      }
      if (this.ownsContext) {
        void ctx.close().catch(() => {});
      }
    }
    this.unlocked = false;
    this.theme = 'silence';
    this.ambient = 'none';
    this.musicPlayer = null;
    this.ambientPlayer = null;
  }

  private effectiveGain(): number {
    return this.muted ? 0 : this.volume;
  }

  private applyMasterGain(ramp = 0.08): void {
    const master = this.masterGain;
    const ctx = this.ctx;
    if (!master || !ctx) return;
    const now = ctx.currentTime;
    const param = master.gain;
    param.cancelScheduledValues(now);
    param.setValueAtTime(param.value, now);
    param.linearRampToValueAtTime(this.effectiveGain(), now + ramp);
  }

  private buildGraph(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const master = ctx.createGain();
    master.gain.value = this.effectiveGain();
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = MUSIC_MIX.compressor.threshold;
    compressor.knee.value = MUSIC_MIX.compressor.knee;
    compressor.ratio.value = MUSIC_MIX.compressor.ratio;
    compressor.attack.value = MUSIC_MIX.compressor.attack;
    compressor.release.value = MUSIC_MIX.compressor.release;
    const limiter = ctx.createWaveShaper();
    limiter.curve = softClipCurve(2048);
    limiter.oversample = '2x';
    master.connect(compressor);
    compressor.connect(limiter);
    limiter.connect(ctx.destination);

    const musicBus = ctx.createGain();
    musicBus.gain.value = MUSIC_MIX.musicBus;
    const ambientBus = ctx.createGain();
    ambientBus.gain.value = MUSIC_MIX.ambientBus;
    const sfxBus = ctx.createGain();
    sfxBus.gain.value = MUSIC_MIX.sfxBus;
    musicBus.connect(master);
    ambientBus.connect(master);
    sfxBus.connect(master);

    const convolver = ctx.createConvolver();
    const [impulseL, impulseR] = generateReverbImpulse(ctx.sampleRate, 2.8, 2.4, 7);
    const impulse = ctx.createBuffer(2, impulseL.length, ctx.sampleRate);
    impulse.getChannelData(0).set(impulseL);
    impulse.getChannelData(1).set(impulseR);
    convolver.buffer = impulse;
    const reverbReturn = ctx.createGain();
    reverbReturn.gain.value = MUSIC_MIX.reverbReturn;
    convolver.connect(reverbReturn);
    reverbReturn.connect(master);

    const ambientReverbSend = ctx.createGain();
    ambientReverbSend.gain.value = MUSIC_MIX.reverbSend.ambient;
    ambientBus.connect(ambientReverbSend);
    ambientReverbSend.connect(convolver);
    const sfxReverbSend = ctx.createGain();
    sfxReverbSend.gain.value = MUSIC_MIX.reverbSend.sfx;
    sfxBus.connect(sfxReverbSend);
    sfxReverbSend.connect(convolver);

    const delayNode = ctx.createDelay(1.0);
    delayNode.delayTime.value = MUSIC_MIX.delayTime;
    const delayTone = ctx.createBiquadFilter();
    delayTone.type = 'lowpass';
    delayTone.frequency.value = MUSIC_MIX.delayTone;
    delayTone.Q.value = webAudioQ('lowpass', 0.5);
    const delayFeedback = ctx.createGain();
    delayFeedback.gain.value = MUSIC_MIX.delayFeedback;
    const delayReturn = ctx.createGain();
    delayReturn.gain.value = 1.0;
    delayNode.connect(delayTone);
    delayTone.connect(delayReturn);
    delayReturn.connect(master);
    delayTone.connect(delayFeedback);
    delayFeedback.connect(delayNode);

    const noiseData = generateNoiseBuffer(ctx.sampleRate, 2, 1337, 1)[0];
    const noiseBuffer = ctx.createBuffer(1, noiseData.length, ctx.sampleRate);
    noiseBuffer.getChannelData(0).set(noiseData);
    const ambientNoise = generateNoiseBuffer(ctx.sampleRate, 2, 2024, 2);
    const ambientNoiseBuffer = ctx.createBuffer(2, ambientNoise[0].length, ctx.sampleRate);
    ambientNoiseBuffer.getChannelData(0).set(ambientNoise[0]);
    ambientNoiseBuffer.getChannelData(1).set(ambientNoise[1]);

    this.masterGain = master;
    this.compressor = compressor;
    this.limiter = limiter;
    this.musicBus = musicBus;
    this.ambientBus = ambientBus;
    this.sfxBus = sfxBus;
    this.convolver = convolver;
    this.delayNode = delayNode;
    this.noiseBuffer = noiseBuffer;
    this.ambientNoiseBuffer = ambientNoiseBuffer;
    this.graphBuilt = true;
  }

  private nextVariation(id: SfxId): number {
    const recipe = getSfxRecipe(id);
    if (recipe.variationPitch === 0 && recipe.variationGain === 0) return 0;
    this.variationCounter++;
    const rng = createRng(this.variationCounter * 2654435761 + id.length * 97);
    return rng() * 2 - 1;
  }

  private stopVoice(id: string, now: number, fade: number): void {
    const record = this.voiceNodes.get(id);
    if (!record) return;
    this.voiceNodes.delete(id);
    const param = record.gain.gain;
    param.cancelScheduledValues(now);
    param.setValueAtTime(param.value, now);
    param.linearRampToValueAtTime(0, now + fade);
    const stopAt = now + fade + 0.01;
    for (const source of record.sources) {
      try {
        source.node.stop(stopAt);
      } catch {
        // source may already have ended
      }
    }
    safeTimeout(() => record.gain.disconnect(), (fade + 0.05) * 1000);
  }

  private startMusic(): void {
    const ctx = this.ctx;
    const musicBus = this.musicBus;
    const noiseBuffer = this.noiseBuffer;
    const convolver = this.convolver;
    const delayNode = this.delayNode;
    if (!ctx || !musicBus || !noiseBuffer || !convolver || !delayNode) return;
    if (this.musicPlayer) this.stopMusic();
    const score =
      this.theme === 'sanctuary' ? buildSanctuaryScore(1) : this.theme === 'kingdom' ? buildKingdomScore(1) : buildOriginVillageScore(1);
    const player = new MusicPlayer(ctx, musicBus, score, noiseBuffer, convolver, delayNode);
    player.setNightMix(this.nightMix);
    player.start();
    this.musicPlayer = player;
    if (!this.nightLayer) {
      const layer = new NightLayer(ctx, musicBus, convolver);
      layer.setMix(this.nightMix);
      layer.start();
      this.nightLayer = layer;
    }
  }

  private stopMusic(): void {
    if (this.musicPlayer) {
      this.musicPlayer.stop(0.5);
      this.musicPlayer = null;
    }
    if (this.nightLayer) {
      this.nightLayer.stop(0.5);
      this.nightLayer = null;
    }
  }

  private startAmbient(): void {
    const ctx = this.ctx;
    const ambientBus = this.ambientBus;
    const noiseBuffer = this.ambientNoiseBuffer;
    if (!ctx || !ambientBus || !noiseBuffer) return;
    if (this.ambientPlayer) this.stopAmbient();
    const player = new AmbientPlayer(ctx, ambientBus, noiseBuffer);
    player.setNightMix(this.nightMix);
    player.start();
    this.ambientPlayer = player;
  }

  private stopAmbient(): void {
    if (this.ambientPlayer) {
      this.ambientPlayer.stop(0.6);
      this.ambientPlayer = null;
    }
  }

  private attachBrowserHooks(): void {
    const g = globalThis as unknown as { window?: unknown; document?: unknown };
    const win = g.window as Partial<EventTargetLike> | undefined;
    if (win && typeof win.addEventListener === 'function' && typeof win.removeEventListener === 'function') {
      const target = win as EventTargetLike;
      this.windowTarget = target;
      this.gestureHandler = () => {
        void this.unlock();
      };
      for (const type of ['pointerdown', 'touchend', 'keydown']) {
        target.addEventListener(type, this.gestureHandler, { passive: true });
      }
    }
    const doc = g.document as Partial<DocumentLike> | undefined;
    if (doc && typeof doc.addEventListener === 'function' && typeof doc.removeEventListener === 'function') {
      const target = doc as DocumentLike;
      this.documentTarget = target;
      this.visibilityHandler = () => {
        if (this.disposed || !this.ctx || !this.unlocked) return;
        const hidden = target.hidden === true || target.visibilityState === 'hidden';
        if (hidden) {
          if (this.ctx.state === 'running') void this.ctx.suspend();
        } else if (this.ctx.state === 'suspended') {
          void this.ctx.resume();
        }
      };
      target.addEventListener('visibilitychange', this.visibilityHandler);
    }
  }

  private detachBrowserHooks(): void {
    if (this.windowTarget && this.gestureHandler) {
      for (const type of ['pointerdown', 'touchend', 'keydown']) {
        this.windowTarget.removeEventListener(type, this.gestureHandler, { passive: true });
      }
    }
    if (this.documentTarget && this.visibilityHandler) {
      this.documentTarget.removeEventListener('visibilitychange', this.visibilityHandler);
    }
    this.windowTarget = null;
    this.documentTarget = null;
    this.gestureHandler = null;
    this.visibilityHandler = null;
  }
}
