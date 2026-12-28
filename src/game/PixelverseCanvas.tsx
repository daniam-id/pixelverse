'use client';

import { Canvas, useThree } from '@react-three/fiber';
import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { loadMaterialLibrary, type MaterialLibrary } from '@/game/world/materials';
import { asset } from '@/content/paths';
import { loadSpriteLibrary, type SpriteLibrary } from '@/game/characters/spriteData';
import { loadArtLibrary, type ArtLibrary } from '@/game/art/artData';
import { World } from '@/game/scene/World';
import { GameUI, LoadingScreen } from '@/game/ui/GameUI';
import { useGameStore } from '@/game/state/store';
import { detectQualityTier, type QualityTier } from '@/game/systems/quality';
import { attachInput, inputState } from '@/game/systems/input';
import { cameraRuntime } from '@/game/state/runtime';
import { CAMERA_LIMITS, stepZoomLevel } from '@/game/systems/camera';
import { HERO_SHOTS } from '@/game/world/village/layout';
import type { AudioLike } from '@/game/systems/GameSystems';
import { AudioEngine } from '@/game/audio';

function createAudioEngine(): AudioLike | null {
  try {
    return new AudioEngine();
  } catch {
    return null;
  }
}

interface BootParams {
  shot: string | null;
  quality: QualityTier | null;
  hud: boolean;
  frozenTime: number | null;
  reduced: boolean;
  muted: boolean;
}

function readBootParams(): BootParams {
  if (typeof window === 'undefined') {
    return { shot: null, quality: null, hud: true, frozenTime: null, reduced: false, muted: false };
  }
  const q = new URLSearchParams(window.location.search);
  const shotRaw = q.get('shot');
  const shot = HERO_SHOTS.some((s) => s.id === shotRaw) ? shotRaw : null;
  const qualityRaw = q.get('quality');
  const quality = qualityRaw === 'high' || qualityRaw === 'medium' || qualityRaw === 'low' ? qualityRaw : null;
  const tRaw = q.get('t');
  const t = tRaw !== null && tRaw !== '' && Number.isFinite(Number(tRaw)) ? Number(tRaw) : null;
  const camRaw = q.get('cam');
  if (camRaw) {
    const n = camRaw.split(',').map(Number);
    if (n.length >= 6 && n.every((v) => Number.isFinite(v))) {
      HERO_SHOTS[0] = { id: 'approach', title: 'Debug', subtitle: 'Debug', position: [n[0], n[1], n[2]], target: [n[3], n[4], n[5]], fov: n[6] ?? 32 };
      if (!shot) {
        return { shot: 'approach', quality, hud: q.get('hud') !== '0', frozenTime: t, reduced: q.get('reduced') === '1', muted: q.get('mute') === '1' };
      }
    }
  }
  return {
    shot,
    quality,
    hud: q.get('hud') !== '0',
    frozenTime: t,
    reduced: q.get('reduced') === '1',
    muted: q.get('mute') === '1',
  };
}

function probeRendererName(): string {
  try {
    const c = document.createElement('canvas');
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null;
    if (!gl) return '';
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = ext ? (gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) as string) : (gl.getParameter(gl.RENDERER) as string);
    const lose = gl.getExtension('WEBGL_lose_context');
    lose?.loseContext();
    return name ?? '';
  } catch {
    return '';
  }
}

function InputBridge({
  onInteract,
  onToggleHelp,
  onToggleAtlas,
  onEscape,
  onZoomStep,
}: {
  onInteract: () => void;
  onToggleHelp: () => void;
  onToggleAtlas: () => void;
  onEscape: () => void;
  onZoomStep: (dir: 1 | -1) => void;
}) {
  const { gl, camera } = useThree();
  useEffect(() => {
    return attachInput(gl.domElement, camera, { onInteract, onToggleHelp, onToggleAtlas, onEscape, onZoomStep });
  }, [gl, camera, onInteract, onToggleHelp, onToggleAtlas, onEscape, onZoomStep]);
  return null;
}

export default function PixelverseCanvas() {
  const [assets, setAssets] = useState<{ library: MaterialLibrary; sprites: SpriteLibrary; art: ArtLibrary } | null>(null);
  const [bootError, setBootError] = useState<string | null>(null);
  const [frozenTime, setFrozenTime] = useState<number | null>(null);
  const [audio, setAudio] = useState<AudioLike | null>(null);
  const bootRef = useRef<BootParams | null>(null);
  const bootAt = useRef<number>(0);
  const audioRef = useRef<AudioLike | null>(null);

  const quality = useGameStore((s) => s.quality);
  const reducedMotion = useGameStore((s) => s.reducedMotion);
  const muted = useGameStore((s) => s.muted);
  const volume = useGameStore((s) => s.volume);
  const audioUnlocked = useGameStore((s) => s.audioUnlocked);
  const heroShot = useGameStore((s) => s.heroShot);
  const phase = useGameStore((s) => s.phase);

  useEffect(() => {
    const boot = readBootParams();
    bootRef.current = boot;
    bootAt.current = performance.now();
    const store = useGameStore.getState();
    const rendererName = probeRendererName();
    const tier = detectQualityTier({
      rendererName,
      isMobile: typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches,
      viewportWidth: typeof window !== 'undefined' ? window.innerWidth : 1920,
      deviceMemory: (navigator as unknown as { deviceMemory?: number }).deviceMemory,
      override: boot.quality,
    });
    store.setQuality(tier, boot.quality !== null);
    store.setReducedMotion(boot.reduced || (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches));
    store.setMuted(boot.muted);
    store.setHudVisible(boot.hud);
    store.setHeroShot(boot.shot);
    setFrozenTime(boot.frozenTime);
    if (boot.shot) {
      cameraRuntime.mode = 'hero';
      cameraRuntime.heroId = boot.shot;
    }

    let cancelled = false;
    (async () => {
      try {
        const [library, sprites, art] = await Promise.all([loadMaterialLibrary(asset('/assets/textures')), loadSpriteLibrary(), loadArtLibrary()]);
        if (cancelled) return;
        setAssets({ library, sprites, art });
      } catch (err) {
        if (!cancelled) setBootError(String(err));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const engine = createAudioEngine();
    if (engine) {
      audioRef.current = engine;
      setAudio(engine);
    }
    return () => {
      (audioRef.current as AudioEngine | null)?.dispose?.();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    audioRef.current?.setMuted(muted);
  }, [muted, audio]);

  useEffect(() => {
    audioRef.current?.setVolume(volume);
  }, [volume, audio]);

  const unlockAudio = useCallback(() => {
    const engine = audioRef.current;
    if (!engine) return;
    const store = useGameStore.getState();
    if (store.audioUnlocked) return;
    void engine.unlock().then(() => {
      store.setAudioUnlocked(true);
      engine.playMusic('origin-village');
      engine.setAmbient?.('village');
    });
  }, []);

  useEffect(() => {
    const onGesture = () => unlockAudio();
    window.addEventListener('pointerdown', onGesture, { passive: true });
    window.addEventListener('keydown', onGesture);
    return () => {
      window.removeEventListener('pointerdown', onGesture);
      window.removeEventListener('keydown', onGesture);
    };
  }, [unlockAudio]);

  const onInteract = useCallback(() => {
    const store = useGameStore.getState();
    if (store.dialogue) {
      store.closeDialogue();
      inputState.interactQueued = false;
      audioRef.current?.playSfx('ui-click');
      return;
    }
    if (store.helpOpen) {
      store.setHelpOpen(false);
      inputState.interactQueued = false;
    }
    if (store.atlasOpen) {
      store.setAtlasOpen(false);
      inputState.interactQueued = false;
    }
  }, []);

  const onToggleHelp = useCallback(() => {
    const store = useGameStore.getState();
    store.setAtlasOpen(false);
    store.setHelpOpen(!store.helpOpen);
    audioRef.current?.playSfx('ui-open');
  }, []);

  const onToggleAtlas = useCallback(() => {
    const store = useGameStore.getState();
    store.setHelpOpen(false);
    store.setAtlasOpen(!store.atlasOpen);
    audioRef.current?.playSfx('ui-open');
  }, []);

  const onEscape = useCallback(() => {
    const store = useGameStore.getState();
    if (store.dialogue) store.closeDialogue();
    if (store.helpOpen) store.setHelpOpen(false);
    if (store.atlasOpen) store.setAtlasOpen(false);
  }, []);

  const onZoomStep = useCallback((dir: 1 | -1) => {
    cameraRuntime.targetDistance = stepZoomLevel(cameraRuntime, dir).targetDistance;
  }, []);

  const onSelectShot = useCallback((id: string | null) => {
    const store = useGameStore.getState();
    store.setHeroShot(id);
    if (id) {
      cameraRuntime.mode = 'hero';
      cameraRuntime.heroId = id;
    } else {
      cameraRuntime.mode = 'follow';
      cameraRuntime.heroId = null;
    }
    audioRef.current?.playSfx('ui-click');
  }, []);

  const onReady = useCallback(() => {
    const store = useGameStore.getState();
    const api = (window as unknown as { __pixelverse?: { ready: boolean } }).__pixelverse;
    if (api) api.ready = true;
    store.setLoadMs(Math.round(performance.now() - bootAt.current));
    store.setPhase('ready');
  }, []);

  const onQualityChange = useCallback((q: QualityTier) => {
    useGameStore.getState().setQuality(q, true);
  }, []);

  const onVolumeChange = useCallback((v: number) => {
    useGameStore.getState().setVolume(v);
  }, []);

  const onReducedMotionChange = useCallback((v: boolean) => {
    useGameStore.getState().setReducedMotion(v);
  }, []);

  const onToggleMute = useCallback(() => {
    const store = useGameStore.getState();
    store.setMuted(!store.muted);
  }, []);

  const [pixelScale, setPixelScale] = useState(() => (typeof window !== 'undefined' && window.innerWidth >= 1200 ? 3 : 2));
  useEffect(() => {
    const onResize = () => setPixelScale(window.innerWidth >= 1200 ? 3 : 2);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  const dpr = 1 / pixelScale;

  return (
    <main className="pv-root" data-testid="pixelverse-root" aria-label="PIXELVERSE — Origin Village interactive 3D scene">
      {assets && (
        <Canvas
          shadows="percentage"
          dpr={dpr}
          camera={{ fov: CAMERA_LIMITS.fov, near: 0.3, far: 900, position: [13, 12, 16] }}
          gl={{ antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false, depth: true }}
          onCreated={({ gl }) => {
            gl.toneMapping = THREE.NoToneMapping;
            gl.outputColorSpace = THREE.SRGBColorSpace;
            gl.info.autoReset = false;
          }}
        >
          <World
            library={assets.library}
            sprites={assets.sprites}
            art={assets.art}
            audio={audio}
            quality={quality}
            reducedMotion={reducedMotion}
            frozenTime={frozenTime}
            heroShot={heroShot}
            onReady={onReady}
          />
          <InputBridge
            onInteract={onInteract}
            onToggleHelp={onToggleHelp}
            onToggleAtlas={onToggleAtlas}
            onEscape={onEscape}
            onZoomStep={onZoomStep}
          />
        </Canvas>
      )}
      {!assets && !bootError && <LoadingScreen visible note="Painting Origin Village at golden hour…" />}
      {bootError && (
        <div className="pv-loading-screen" role="alert">
          <div className="pv-loading-inner">
            <div className="pv-loading-wordmark">PIXELVERSE</div>
            <div className="pv-loading-note">The scene could not start: {bootError}</div>
          </div>
        </div>
      )}
      {assets && phase === 'loading' && <LoadingScreen visible note="Lighting the lanterns…" />}
      {assets && (
        <GameUI
          muted={muted}
          volume={volume}
          reducedMotion={reducedMotion}
          quality={quality}
          audioUnlocked={audioUnlocked}
          onToggleMute={onToggleMute}
          onUnlockAudio={unlockAudio}
          onSelectShot={onSelectShot}
          onCloseOverlay={onEscape}
          onQualityChange={onQualityChange}
          onVolumeChange={onVolumeChange}
          onReducedMotionChange={onReducedMotionChange}
          onInteract={onInteract}
        />
      )}
    </main>
  );
}
