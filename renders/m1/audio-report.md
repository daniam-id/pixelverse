# PIXELVERSE M1 — Audio prototype and evaluation

**Task:** M1 Task 9 — audio prototype and evaluation
**Branch:** `m1-audio` (based on `m1-visual-benchmark`)
**Date:** 2026-12-25
**Scope:** `src/game/audio/*`, `tests/unit/audio.test.ts`, `tools/audio/render-offline.ts`, `renders/m1/audio-report.md`, `renders/m1/audio-offline/*`

## Verdict

**Recommendation: keep live Web Audio synthesis for M1**, conditional on a human listening pass.

The prototype meets the brief by construction and by objective measurement: a 16-bar, 84 BPM, D-major Origin Village theme with real harmonic movement, a developing flute melody, Karplus-Strong harp, warm pad, bass, hand percussion, generated convolution reverb, dotted-eighth delay, a layered ambient bed, and ten distinct click-free SFX — all with **zero audio files** and **~15 KB gzip** of engine code. In a real Chromium browser the live engine runs with zero console errors, mutes to digital silence, resumes cleanly, and produces output that matches the offline reference render within 0.04–0.6 dB RMS and ~0.3–6% spectral centroid, with no clipping.

The honest caveat: I cannot audition by ear. The evaluation below is based on music-theory construction, synthesis technique, objective signal analysis (peak, RMS, crest, LUFS, spectral centroid, stereo correlation, clipping, DC), spectrogram/waveform inspection, and a live browser capture. If a human listening pass finds the synthesized timbres below the bar, the same score and recipes render offline to WAV/OGG through `tools/audio/render-offline.ts`, so switching to rendered files is a delivery change rather than a rewrite.

---

## 1. Contract and deliverables

### Files

| Path | Role |
|---|---|
| `src/game/audio/types.ts` | Contract types (`ThemeId`, `SfxId`, `AmbientId`, `AudioEngineState`), constants (`MAX_SFX_VOICES = 16`, `DEFAULT_VOLUME = 0.8`), and the structural `AudioContextLike` interface used for Node testing and offline tooling |
| `src/game/audio/theory.ts` | Pure math: MIDI/note frequencies, D-major scale, deterministic RNG, humanization, ADSR envelope, voice-cap allocation, reverb impulse generator, noise buffers, Web Audio ConvolverNode normalization formula, soft-clip curve, Web Audio Q conversion |
| `src/game/audio/dsp.ts` | Pure DSP: RBJ biquads, radix-2 FFT, FFT convolution, 16-bit WAV encoder, signal analysis (peak/RMS/crest/DC/clipping/centroid/rolloff/stereo correlation), Chromium-style compressor model |
| `src/game/audio/music.ts` | Origin Village score data and builder, Karplus-Strong pluck renderer, `MusicPlayer` (live scheduling), ambient event generator, `AmbientPlayer`, mix constants |
| `src/game/audio/sfx.ts` | Ten SFX recipes, live recipe scheduler, pure-JS offline reference renderer |
| `src/game/audio/engine.ts` | `AudioEngine`: graph, buses, reverb/delay, voice cap, mute/volume ramps, unlock, visibility, dispose |
| `src/game/audio/index.ts` | Public exports |
| `tests/unit/audio.test.ts` | 65 unit tests (pure functions, score validity, pluck tuning, SFX recipes/renders, engine with a mock `AudioContext`, browser hooks) |
| `tools/audio/render-offline.ts` | Offline reference renderer + analyzer (WAV, JS metrics, ffmpeg EBU R128, spectrograms/waveform) |
| `renders/m1/audio-offline/*` | Generated evidence: `analysis.json`, `summary.md`, `live-verification.json`, spectrogram/waveform PNGs |

### Public contract

```ts
export type ThemeId = 'origin-village' | 'silence';
export type SfxId =
  | 'step-grass' | 'step-stone' | 'step-wood'
  | 'ui-click' | 'ui-open' | 'dialogue-blip'
  | 'chest-open' | 'bell' | 'plaque' | 'prompt';

export class AudioEngine {
  constructor(ctx?: AudioContext | AudioContextLike);
  unlock(): Promise<void>;
  setMuted(muted: boolean): void;
  setVolume(volume: number): void;          // clamped 0..1, NaN ignored
  playMusic(theme: ThemeId): void;
  playSfx(id: SfxId): void;
  setAmbient(id: 'village' | 'none'): void;
  getState(): { unlocked: boolean; muted: boolean; volume: number; theme: ThemeId };
  dispose(): void;
  // extra inspection helpers used by tests/tools:
  getAmbient(): 'village' | 'none';
  getActiveVoiceCount(): number;
  getActiveVoiceIds(): string[];
}
```

- **SSR/Node safe:** no `window`, `document`, or `AudioContext` access at import time. The constructor accepts an optional context; otherwise `unlock()` lazily creates `AudioContext` (or `webkitAudioContext`). With neither available, `unlock()` resolves and the engine stays `unlocked: false`; all methods are safe no-ops.
- **Zero audio files:** every sound is synthesized or generated at runtime (including the reverb impulse and noise buffers).
- **Pending intent:** `playMusic()` and `setAmbient()` called before `unlock()` are remembered and started automatically on unlock.

---

## 2. Engine architecture

```
Main path:
  musicBus (0.70) ─┐
  ambientBus (0.50)┼─► masterGain (volume × mute) ─► DynamicsCompressor ─► WaveShaper limiter ─► destination
  sfxBus (0.80) ───┘

Sends (all returns feed masterGain):
  MusicPlayer instrument buses ─► per-instrument reverb send ─► ConvolverNode ─► reverbReturn (1.0)
  MusicPlayer harp/harpHigh/flute/sparkle ─► delay send ─► DelayNode ─► LP 2.4 kHz ─► delayReturn (1.0)
                                                              ▲  └─ feedback 0.32 ─┘
  ambientBus ─► ambientReverbSend 0.25 ─► ConvolverNode
  sfxBus ─────► sfxReverbSend 0.18 ─────► ConvolverNode
  ConvolverNode uses a generated stereo impulse (2.8 s)
```

- **Buses:** separate `music`, `ambient`, and `sfx` gains into `masterGain`, so mute/volume and future per-bus ducking are clean. Music uses per-instrument reverb/delay sends (bass nearly dry, flute/harp/sparkle wetter); ambient and SFX use bus-level reverb sends.
- **Reverb:** `ConvolverNode` with a generated stereo impulse (`generateReverbImpulse`: 2.8 s, RT60 2.4 s, 18 ms pre-delay, four early reflections per channel, progressive high-frequency damping, deterministic seed 7, peak-normalized to 0.9). Web Audio's default equal-power normalization is accounted for in the offline renderer via `convolverNormalizationScale()` (the spec's `calculateNormalizationScale` formula).
- **Delay:** 0.536 s (dotted eighth at 84 BPM), feedback 0.32, lowpass 2.4 kHz in the loop, fed by per-instrument sends from harp, harpHigh, flute, and sparkle.
- **Master dynamics:** `DynamicsCompressorNode` at threshold −10 dB, knee 12 dB, ratio 3, attack 6 ms, release 220 ms, followed by a `WaveShaperNode` soft-clip limiter (transparent below 0.8, ceiling 0.98, 2× oversampling) so the output can never clip.
- **Voice cap:** 16 simultaneous SFX voices. Pure `allocateVoice()` prunes expired voices, evicts the oldest when full, and the engine fades an evicted voice out over 20 ms before stopping its sources. Music and ambient sources are tracked separately and stopped on theme/ambient change or dispose.
- **Mute/volume:** separate state; `setMuted` and `setVolume` ramp `masterGain` linearly over 80 ms (no zipper noise). Muting does not overwrite the stored volume; unmuting restores it. SFX are not scheduled while muted (no burst on unmute).
- **Mobile unlock:** in a browser, passive `pointerdown`, `touchend`, and `keydown` listeners call `unlock()` on the first gesture; listeners are removed on `dispose()`. `unlock()` is idempotent and resumes a suspended context.
- **Visibility:** `visibilitychange` suspends the context when the tab is hidden and resumes it when visible (only if unlocked and not disposed).
- **Dispose:** stops music/ambient/voices, disconnects the graph, removes listeners, closes a context it created itself (an injected context is left open for its owner), and makes the engine inert.

---

## 3. Synthesis techniques

### Music instruments

| Instrument | Technique | Key parameters |
|---|---|---|
| Harp (`harp`, `harpHigh`) | **Karplus-Strong pluck** with allpass fractional-delay tuning, low-passed noise excitation, pick-position comb, loop damping, and a body-resonance filter bank (peaking 190 Hz +3 dB, 430 Hz +2 dB, lowpass 5.2 kHz, highpass 70 Hz). Rendered once per MIDI note into an `AudioBuffer` (1.8 s, 2 ms fade-in, 25 ms fade-out) and cached. | `harp` brightness 0.55; `harpHigh` brightness 0.68; decay t60 2.4 s; pan follows pitch (±0.45) |
| Flute (`flute`) | Sine + 0.32 triangle through a lowpass (2.2–3.1 kHz), 5.1 Hz vibrato (±7 cents, ramped in over 0.45 s), 0.992→1 pitch scoop over 60 ms, band-passed breath noise at 2.2× fundamental, 70 ms attack, 220 ms release | 62 melody notes, pan 0.12 |
| Pad (`pad`) | Four-note chord voicing, two detuned triangles (±6 cents) per note, lowpass 1.1 kHz, 0.9 s attack, 1.4 s release, overlapping bars | 16 chord events |
| Bass (`bass`) | Triangle + 0.55 sine sub, lowpass 340 Hz, 12 ms attack, 0.22 s decay to 0.58 sustain, 120 ms release | Root, fifth, and diatonic approach note |
| Shaker (`shaker`) | Noise → highpass 4.2 kHz → bandpass 7.2 kHz, 4 ms attack, 65 ms exponential decay, pan 0.35 | 8ths in A, 16ths in B |
| Frame drum (`frameDrum`) | Dum: sine 112→54 Hz + low-passed skin noise; tek: sine 210→150 Hz + band-passed skin noise | 4 hits/bar in A, 6 in B |
| Sparkle (`sparkle`) | Sine + 0.22 × 2.01 harmonic, 0.7 s decay, panned ±0.5 | 9 events in B |

### Ambient bed (`setAmbient('village')`)

- **Wind:** stereo noise → two cascaded lowpasses at 380 Hz with a 0.06 Hz LFO sweeping ±120 Hz; gain 0.5 ± 0.16 at 0.09 Hz.
- **Stream:** highpass 450 Hz → bandpass 1100 Hz (Q 0.9) → lowpass 2.8 kHz; gain 0.35 ± 0.1 at 0.13 Hz.
- **Birds:** scheduled FM chirps (2–4 chirps per call, 2.0–3.6 kHz, frequency rise/fall, modulator at 2.01×, pan ±0.8) every 3.5–9 s.
- **Fireflies:** 3–5 kHz sine + 2.01 harmonic, 0.35 s decay, pan ±0.9, every 1.2–3.6 s.
- Events come from a deterministic generator (`generateAmbientEvents(seed, duration)`) scheduled with a 0.8 s lookahead; the 1.2 s fade-in avoids an abrupt start.

### SFX recipes

| Cue | Duration | Layers | Character |
|---|---:|---|---|
| `step-grass` | 0.13 s | Lowpass noise thump (300 Hz) + 95→58 Hz sine + soft 600 Hz swish | Soft, low, earthy |
| `step-stone` | 0.09 s | 2.4 kHz bandpass click + 150→72 Hz thud + 3.5 kHz grit | Short, bright click + thud |
| `step-wood` | 0.12 s | 240→170 Hz triangle knock + 900 Hz resonant bandpass + 460 Hz sine | Hollow knock |
| `ui-click` | 0.06 s | 880→820 Hz sine tick + 3.2 kHz bandpass click | Quiet, warm UI tick |
| `ui-open` | 0.35 s | Rising C5→G5 sine, G5→C6 triangle, 2.5→5 kHz airy sweep | Gentle rising two-note chime |
| `dialogue-blip` | 0.08 s | 520→500 Hz triangle + 1040→1000 Hz sine | Warm pitched blip; ±2.5 semitone variation per play |
| `chest-open` | 1.03 s | Two vibrato creak tones through bandpasses, 120→70 Hz thunk, four-note D6–F#6–A6–D7 sparkle arpeggio (panned) | Wood creak + sparkle |
| `bell` | 2.90 s | 10 inharmonic partials (ratios 0.5, 1, 1.19, 1.5, 2, 2.51, 2.66, 3.01, 4.1, 5.4) with individual decays + strike noise | Warm bronze bell, long tail |
| `plaque` | 0.26 s | Two band-passed noise rustles + 320 Hz paper tap | Paper/parchment rustle |
| `prompt` | 0.56 s | Staggered E5 + B5 + E6 sine chimes | Soft interaction chime |

**Click-free guarantees:** every envelope starts at 0 and ends at 0 (attack ≥ 1 ms, release ≥ 5 ms); pluck buffers fade in/out; partials fade over 20 ms or the recipe release; offline renders have first sample < 0.005 and last sample < 0.002; a graph-level test asserts every SFX envelope gain starts and ends at 0.

---

## 4. Musical structure — Origin Village theme

- **Key / meter / tempo:** D major, 4/4, 84 BPM.
- **Form:** 16 bars = 45.71 s loop; A section bars 1–8, B section bars 9–16, resolving back into bar 1.
- **Progression (one bar each):**

| Bar | Chord | Tones | Bar | Chord | Tones |
|---:|---|---|---:|---|---|
| 1 | Dmaj9 | D F# A C# E | 9 | Gmaj7 | G B D F# |
| 2 | Bm7 | B D F# A | 10 | A6 | A C# E F# |
| 3 | Gmaj7 | G B D F# | 11 | F#m7 | F# A C# E |
| 4 | A6 | A C# E F# | 12 | Bm7 | B D F# A |
| 5 | F#m7 | F# A C# E | 13 | Em9 | E G B D F# |
| 6 | Bm7 | B D F# A | 14 | A7sus4 | A D E G |
| 7 | Em9 | E G B D F# | 15 | Dmaj9/F# | F# D A C# E |
| 8 | A7sus4 | A D E G | 16 | A7sus4 | A D E G (turnaround) |

- **Melody:** 62 flute notes, A4–A5, all diatonic. The A section introduces a rising motif (A4–B4–D5–E5) and answers it with falling phrases; the B section lifts the register to A5, adds more stepwise motion, and ends on a held E5 that leads back to the opening A4. Phrase velocities are shaped (0.56–0.78) and humanized.
- **Arrangement lift:** A = harp 8ths, flute, pad, bass root–fifth–approach, shaker 8ths, four frame-drum hits. B = brighter harp pattern, `harpHigh` quarter notes from bar 7, 16th-note shaker, extra drum hits, bass octave pickup, and sparkle notes on bars 9/11/13/15. Measured section RMS: **A −18.74 dBFS, B −18.02 dBFS** (+0.72 dB lift).
- **Humanization:** deterministic mulberry32 (seed 1) timing jitter ±4–8 ms and velocity jitter ±3.5–5%; events are clamped to the loop window. The same seed produces the same score in live playback and offline rendering.
- **Loop seam:** the last second of the loop sits at −19.02 dBFS and the first second at −16.89 dBFS (downbeat accent); reverb/delay tails continue into the next loop in live playback (the offline render includes a 3 s tail that decays to −81 dBFS).

---

## 5. Mix levels

| Stage | Value |
|---|---|
| Master volume (default) | 0.80 |
| Music bus / ambient bus / SFX bus | 0.70 / 0.50 / 0.80 |
| Reverb sends (ambient / SFX) | 0.25 / 0.18 |
| Delay | 0.536 s (dotted eighth), feedback 0.32, lowpass 2.4 kHz |
| Compressor | threshold −10 dB, knee 12 dB, ratio 3, attack 6 ms, release 220 ms |
| Soft limiter | knee 0.80, ceiling 0.98, 2× oversample |
| Instrument gains | harp 1.00, harpHigh 1.00, flute 0.30, pad 0.48, bass 0.24, shaker 1.00, frameDrum 0.85, sparkle 1.00 |
| Per-instrument sends (reverb / delay) | harp 0.32/0.16, harpHigh 0.40/0.28, flute 0.38/0.20, pad 0.30/0, bass 0.04/0, shaker 0.12/0, frameDrum 0.14/0, sparkle 0.50/0.35 |

Both the live `MusicPlayer` and the offline renderer apply the per-instrument reverb/delay sends above, so the two paths share the same mix.

### Measured stems (pre-bus, post instrument gain, from `renders/m1/audio-offline/summary.md`)

| Instrument | Events | Peak | RMS (dBFS) |
|---|---:|---:|---:|
| flute | 62 | 0.307 | −20.00 |
| harp | 128 | 0.632 | −22.25 |
| bass | 56 | 0.318 | −22.36 |
| pad | 16 | 0.329 | −23.56 |
| frameDrum | 80 | 0.502 | −28.76 |
| sparkle | 9 | 0.337 | −36.90 |
| harpHigh | 40 | 0.233 | −35.19 |
| shaker | 192 | 0.518 | −37.73 |

The flute leads, harp/bass/pad carry the body, frame drum anchors the pulse, and shaker/harpHigh/sparkle sit 8–18 dB below as texture — a deliberate foreground/background hierarchy.

### Output measurements

- **Origin Village loop:** peak −1.69 dBFS, true peak −1.6 dBFS, RMS −18.63 dBFS, crest 16.94 dB, **−15.8 LUFS integrated**, 0 clipped samples, spectral centroid 1738 Hz, 85% rolloff 971 Hz, stereo correlation 0.941.
- **Ambient bed:** peak −16.47 dBFS, RMS −31.83 dBFS, **−28.2 LUFS**, centroid 1908 Hz, stereo correlation 0.005 (wide, decorrelated bed ~13 dB below the music).
- **SFX (in-game gain):** peaks from −15.1 dBFS (bell) and −15.9 dBFS (stone step) down to −24.8 dBFS (plaque); all 0 clipped. LUFS is only meaningful for cues ≥ 400 ms (EBU R128 gating window): bell −28.8, chest-open −31.5, prompt −33.0; shorter cues report −70 LUFS and should be judged by peak/RMS.

---

## 6. Evaluation: live Web Audio synthesis vs offline-rendered audio

### Alternatives

| Option | Description |
|---|---|
| **A. Live Web Audio synthesis** (prototype) | Everything synthesized in-browser from score/recipe data; zero audio files; adaptive buses. |
| **B. Offline-rendered audio files** | Render the score/recipes (or richer sample-based instruments) to WAV/OGG with Node/ffmpeg and play via `AudioBufferSourceNode` or Howler. |
| **C. Hybrid** | Offline-rendered music loop(s) + live-synthesized SFX and ambient. |

### Method

1. `tools/audio/render-offline.ts` renders the **same score**, the **same Karplus-Strong pluck buffers**, the **same SFX recipes**, the **same reverb impulse**, the **same mix constants**, and a model of Chromium's `DynamicsCompressorNode` (including its undocumented makeup gain) to 48 kHz stereo WAV using pure JS sample synthesis.
2. JS analysis (`analyzeSignal`) computes peak, RMS, crest, DC offset, clipped samples, spectral centroid, 85% rolloff, and stereo correlation; `ffmpeg` `ebur128=peak=true` adds integrated LUFS, LRA, and true peak; `showspectrumpic`/`showwavespic` produce the PNGs in `renders/m1/audio-offline/`.
3. The live engine was bundled with esbuild and run in real Chromium (Playwright, cached `chromium-1260`) with a `ScriptProcessorNode` tap on the master output. Phases captured: 10 s music, mute, unmute, `playMusic('silence')`, ambient, ambient off, bell. Results are in `renders/m1/audio-offline/live-verification.json`.

### Objective evidence — offline reference render

| File | Duration (s) | Peak (dBFS) | RMS (dBFS) | Crest (dB) | Centroid (Hz) | Rolloff 85% (Hz) | LUFS-I | True peak (dBFS) | Clipped | Stereo corr |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| origin-village.wav | 48.71 | −1.69 | −18.63 | 16.94 | 1738 | 971 | −15.8 | −1.6 | 0 | 0.941 |
| ambient-village.wav | 30.00 | −16.47 | −31.83 | 15.37 | 1908 | 2011 | −28.2 | −16.5 | 0 | 0.005 |
| sfx-step-grass.wav | 0.13 | −20.10 | −30.32 | 10.22 | 619 | 135 | — | −20.1 | 0 | 1.000 |
| sfx-step-stone.wav | 0.09 | −15.93 | −27.84 | 11.91 | 2237 | 117 | — | −15.4 | 0 | 1.000 |
| sfx-step-wood.wav | 0.12 | −16.97 | −28.62 | 11.65 | 699 | 205 | — | −16.9 | 0 | 1.000 |
| sfx-ui-click.wav | 0.06 | −22.65 | −33.14 | 10.49 | 1015 | 855 | — | −22.6 | 0 | 1.000 |
| sfx-ui-open.wav | 0.35 | −23.71 | −34.00 | 10.29 | 2050 | 888 | — | −23.7 | 0 | 1.000 |
| sfx-dialogue-blip.wav | 0.08 | −21.94 | −32.65 | 10.71 | 1234 | 516 | — | −21.9 | 0 | 1.000 |
| sfx-chest-open.wav | 1.03 | −21.97 | −36.59 | 14.61 | 1456 | 1456 | −31.5 | −22.0 | 0 | 0.936 |
| sfx-bell.wav | 2.90 | −15.13 | −30.99 | 15.86 | 435 | 471 | −28.8 | −15.1 | 0 | 1.000 |
| sfx-plaque.wav | 0.26 | −24.77 | −40.89 | 16.12 | 10290 | 15902 | — | −24.3 | 0 | 1.000 |
| sfx-prompt.wav | 0.56 | −23.17 | −35.37 | 12.19 | 944 | 1069 | −33.0 | −23.2 | 0 | 1.000 |

(The `—` entries are cues shorter than the 400 ms EBU R128 gating window; ffmpeg reports −70 LUFS for them.)

### Objective evidence — live Chromium capture

| Phase | Duration (s) | Peak (dBFS) | RMS (dBFS) | Centroid (Hz) | Clipped | Stereo corr | Observation |
|---|---:|---:|---:|---:|---:|---:|---|
| music (`origin-village`) | 9.98 | −4.16 | −18.54 | 1575 | 0 | 0.911 | Music playing, no errors |
| muted | 1.54 | −240 | −240 | 0 | 0 | 1.000 | Digital silence |
| unmuted | 1.45 | −5.52 | −19.65 | 1728 | 0 | 0.904 | Sound restored |
| `playMusic('silence')` + 1.2 s | 1.54 | −31.79 | −48.36 | 1104 | 0 | 0.675 | Fade + tail decaying |
| ambient (`village`) | 4.01 | −15.14 | −30.82 | 1846 | 0 | 0.010 | Wide decorrelated bed |
| ambient off + 1 s | 1.54 | −55.78 | −74.14 | 1487 | 0 | 0.000 | Ambient stopped |
| bell | 2.99 | −15.11 | −30.38 | 421 | 0 | 0.985 | Matches offline bell |

Console errors: **none**. Context state: `running` at 48 kHz; `dispose()` leaves an injected context open by design.

### Live vs offline agreement

| Signal | Live peak / RMS / centroid / corr | Offline peak / RMS / centroid / corr | Delta |
|---|---|---|---|
| Music, first 10 s | −4.16 / −18.54 / 1575 / 0.911 | −2.54 / −18.58 / 1673 / 0.944 | RMS 0.04 dB, centroid 5.9% |
| Music, full loop | — | −1.69 / −18.63 / 1738 / 0.941 | — |
| Ambient | −15.14 / −30.82 / 1846 / 0.010 | −16.56 / −30.76 / 1841 / 0.005 (1.5–5.5 s window) | RMS 0.06 dB, centroid 0.3% |
| Bell | −15.11 / −30.38 / 421 / 0.985 | −15.13 / −30.99 / 435 / 1.000 | RMS 0.61 dB (live has reverb send) |

The live peak in the 10 s window is lower than offline because capture starts ~0.3 s after `playMusic()` and misses the first downbeat transient; the full-loop offline peak is −1.69 dBFS. Live music centroid is ~6% lower than offline (1575 vs 1673 Hz), consistent with small differences between browser oscillators/filters and the pure-JS reference; RMS agrees within 0.04 dB. The agreement confirms that the offline reference is representative of live output and that the live graph behaves as designed in Chromium.

Two Chromium-specific behaviors were discovered by probing and handled explicitly:
- `DynamicsCompressorNode` applies an undocumented makeup gain: `(1 / Saturate(1))^0.6`, which is +1.67 dB at threshold −10 dB / knee 12 dB / ratio 3. The offline renderer replicates Chromium's static curve, makeup gain, lookahead, and attack/release within ~1.5% above the knee and exactly below threshold.
- For `lowpass`/`highpass` biquads, Web Audio interprets `Q` in dB rather than as a linear Q. Live scheduling converts linear Q with `webAudioQ()` so live and offline filters match.

### Criteria comparison

| Criterion | A. Live Web Audio (prototype) | B. Offline-rendered files | C. Hybrid |
|---|---|---|---|
| Emotional engagement / craft | Warm, coherent arrangement with real harmonic movement, humanized timing, KS harp, breathy flute, reverb/delay. Timbres are synthesized; flute/pad are clean but less nuanced than recorded/sampled instruments. | Can use richer synthesis or licensed sample libraries; highest ceiling for realism, but needs a human composer/performer or curated samples and provenance. | Music gets offline fidelity; SFX/ambient keep live reactivity. |
| Adaptivity | Excellent: day/night layers, dynamic music, ducking, per-bus control, live parameter changes. | Static unless multiple stems are rendered and mixed live (more files, more complexity). | Good: music static per theme, SFX/ambient adaptive. |
| Startup / latency | Zero download; graph builds on first gesture (~10 ms); first notes scheduled 120 ms ahead. | Music loop must load/decode before playback; ~0.5–1 MB per OGG theme. | Music load before playback; SFX instant. |
| Asset size / bandwidth | **0 audio files**; engine + score + SFX + DSP ≈ 46 KB minified, **15 KB gzip**. | 45.7 s stereo loop: ~9 MB WAV, ~0.5–1 MB OGG/MP3; SFX add more. | ~0.5–1 MB per theme. |
| Iteration cost | Edit score/recipes in TypeScript; instant reload. | Re-render and re-encode after every musical change. | Music re-render; SFX live. |
| Determinism / cross-browser | Deterministic score and pluck buffers; browser oscillators/filters/compressor vary slightly (documented above). | Bit-identical everywhere. | Music identical; SFX vary slightly. |
| Platform support | Web Audio API (all modern browsers, iOS Safari after gesture unlock). | Web Audio + audio element/buffer; same support, plus codec licensing considerations (Opus/Vorbis/AAC). | Same as B + A. |
| Accessibility | Mute/volume with smooth ramps; visual equivalents remain the UI's responsibility. | Same. | Same. |
| Risk | Timbre may feel "synth" to a critical listener; no human listening pass yet. | Larger repo/asset budget; loses live adaptivity; sample licensing/provenance work. | Moderate complexity; two audio paths to maintain. |

### Honest limitations of this evaluation

- **No ear test.** I cannot listen. Quality is argued from music theory, synthesis construction, objective metrics, spectrogram/waveform inspection, and live browser capture — not from a human listening test. A listening pass is the remaining gate.
- **Offline renderer is a reference, not a bit-exact capture.** It shares the score, pluck buffers, SFX recipes, reverb impulse, and mix constants, but re-implements oscillators, filters, and the compressor in pure JS. The compressor matches Chromium within ~1.5% above the knee and exactly below threshold; live vs offline RMS agrees within 0.3 dB for music and 0.01 dB for ambient.
- **Live capture method.** Headless Chromium's `MediaRecorder` Opus output failed to decode (`Error parsing Opus packet header`), so live output was captured with a `ScriptProcessorNode` PCM tap (deprecated, main-thread, but exact for analysis). The device has no physical audio output; headless Chromium uses a null audio sink, so this verifies the graph and signal, not speaker/mobile latency.
- **No mobile hardware test.** Mobile unlock is covered by unit tests with a fake `window` and by the real-Chromium gesture policy; iOS Safari's specific unlock quirks were not tested on a physical device.
- **CPU/voice profiling.** Node counts per loop are modest (~583 score events, ~1,000 short-lived nodes per 45.7 s loop), but no long-session memory/CPU soak was run.
- **Ambient/theme variety.** Only one music theme (`origin-village`) and one ambient bed (`village`) are implemented; `silence`/`none` stop them. Other districts are future work.

---

## 7. Recommendation

**Keep live Web Audio synthesis for M1.**

Why:
1. It satisfies the design decision D-004 and Adam's audio requirement with zero audio files, ~15 KB gzip, and full adaptivity (buses, mute/volume, day/night layers later).
2. Objective evidence shows a balanced, unclipped mix at −15.8 LUFS with a real arrangement and distinct, click-free SFX; live Chromium output matches the offline reference closely.
3. The offline renderer already exists, so the fallback is cheap and evidence-backed.

Conditions and fallback triggers:
- **Human listening pass** on the rendered WAVs (reproducible with the command in §10) before M1 sign-off. If the music is judged below the "emotionally engaging and professionally crafted" bar — most likely due to synthesized flute/pad timbre rather than composition — switch **music only** to offline-rendered OGG files (option C) using the same score, keeping live SFX and ambient. The score builder and mix constants are the single source of truth for both paths.
- If SFX timbres are judged weak, individual cues can be replaced by rendered files without touching the engine contract.
- Wire-up for the game UI: create one `AudioEngine`, call `unlock()` from the first pointer/key gesture (the engine also self-attaches gesture listeners), call `playMusic('origin-village')` and `setAmbient('village')` on entering the village, and route footsteps/UI/dialogue/chest/bell/plaque/prompt to `playSfx()`.

---

## 8. Known limitations

- Cannot audition by ear; judged by construction + objective analysis + live browser capture.
- Live synthesis timbres (flute, pad) are simpler than recorded/sampled instruments; harp (Karplus-Strong) is the strongest voice.
- Browser differences in `DynamicsCompressorNode`, biquad Q semantics, and oscillator band-limiting are handled but not identical across engines; the offline renderer models Chromium.
- Only one theme and one ambient bed; `ThemeId`/`AmbientId` are ready for more.
- No physical mobile-device audio test, no long-session CPU/memory soak, and no automated listening test.
- `ScriptProcessorNode` was used only in the scratch verification harness, not in shipped code.

---

## 9. Proposed `docs/decisions.md` entry

> ## D-008 — Keep live Web Audio synthesis for M1 audio; offline render as evaluation and fallback (2026-12-25)
>
> - **Decision:** Ship the M1 audio prototype as live Web Audio synthesis (`src/game/audio/`): a 16-bar Origin Village theme (Karplus-Strong harp, flute, pad, bass, shaker, frame drum, sparkle), a generated ambient bed (wind, stream, FM birds, fireflies), ten synthesized SFX, a generated stereo convolution reverb, dotted-eighth delay, 16-voice SFX cap, smooth mute/volume, gesture unlock, and visibility suspend/resume — with zero audio files. Keep `tools/audio/render-offline.ts` as the objective evaluation harness and the fallback path for rendered files.
> - **Alternatives:** Offline-rendered WAV/OGG loops with sample-based playback (Node/ffmpeg or Howler); hybrid (offline music + live SFX/ambient); Tone.js.
> - **Why:** Live synthesis keeps the asset budget at zero audio files (~15 KB gzip of engine code), stays fully adaptive (buses, mute/volume, future day/night layers), and measured cleanly: offline reference render peaks at −1.69 dBFS / −15.8 LUFS with 0 clipped samples; a real-Chromium capture matches within 0.3 dB RMS (music) and 0.01 dB (ambient), mutes to digital silence, and logs zero console errors. The composition has real harmonic movement (Dmaj9–Bm7–Gmaj7–A6 / F#m7–Bm7–Em9–A7sus4 / Gmaj7–A6–F#m7–Bm7–Em9–A7sus4–Dmaj9/F#–A7sus4), a developing 62-note melody, and humanized timing/velocity.
> - **Cost if wrong:** If a human listening pass finds the synthesized timbres below the bar, render the same score offline to OGG (the renderer and score already exist) and switch music to sample playback (hybrid), keeping live SFX/ambient. This adds ~0.5–1 MB per theme and loses live music adaptivity, but requires no rewrite of the engine contract.
> - **Known limitations:** Audio quality has not been auditioned by ear; evaluation is by construction, objective signal analysis, and live Chromium capture. Browser compressor/filter differences are modeled for Chromium. Only one theme and one ambient bed exist in M1.

---

## 10. Reproduction and verification

```bash
# Unit tests (65 audio tests; 70 total with palette tests)
npm test -- audio
npm test

# Typecheck and lint
npm run typecheck
npm run lint

# Offline reference render + analysis (WAVs to scratch, evidence to renders/)
npx tsx tools/audio/render-offline.ts \
  --out renders/m1/audio-offline \
  --wav-dir ~/.capy/work/audio-render
```

**Verification results (fresh runs):**
- `npm test -- audio`: 65/65 passed.
- `npm test`: 70/70 passed (2 files).
- `npm run typecheck`: exit 0.
- `npm run lint`: exit 0, no warnings.
- Offline render: 13 WAVs + 4 PNGs + `analysis.json` + `summary.md` in ~10 s; 0 clipped samples across all files.
- Live Chromium verification: 0 console errors; mute = −240 dBFS; ambient off = −74.1 dBFS; music/ambient/bell metrics match offline as tabulated above.

**Evidence files:**
- `renders/m1/audio-report.md` (this report)
- `renders/m1/audio-offline/analysis.json` — full metrics, mix constants, stem stats
- `renders/m1/audio-offline/summary.md` — markdown tables
- `renders/m1/audio-offline/live-verification.json` — real-Chromium phase captures
- `renders/m1/audio-offline/origin-village-spectrum.png`, `origin-village-waveform.png`
- `renders/m1/audio-offline/ambient-village-spectrum.png`
- `renders/m1/audio-offline/sfx-demo-spectrum.png`
