'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import type { MaterialLibrary } from '@/game/world/materials';
import type { SpriteLibrary } from '@/game/characters/spriteData';
import type { ArtLibrary } from '@/game/art/artData';
import { AudioEngine } from '@/game/audio';
import type { AudioLike } from '@/game/systems/GameSystems';
import type { QualityTier } from '@/game/systems/quality';
import { V2HUD, V2Loading } from './V2HUD';
import { asset } from '@/content/paths';

const SceneA = dynamic(() => import('./SceneA').then((m) => m.SceneA), { ssr: false });
const Scene3D = dynamic(() => import('./Scene3D').then((m) => m.Scene3D), { ssr: false });
import { attachV2Input, v2Input } from './input';
import { v2Emit, v2Runtime, type V2Variant } from './state';
import { A_PLAYER_START, V2_PLAYER_START } from './layout';
import './v2.css';

interface Boot {
  hero: boolean;
  hud: boolean;
  mute: boolean;
  quality: QualityTier;
  frozenTime: number | null;
}

function readBoot(): Boot {
  if (typeof window === 'undefined') return { hero: false, hud: true, mute: false, quality: 'high', frozenTime: null };
  const q = new URLSearchParams(window.location.search);
  const qualityRaw = q.get('quality');
  const quality: QualityTier = qualityRaw === 'low' || qualityRaw === 'medium' ? qualityRaw : 'high';
  const tRaw = q.get('t');
  const t = tRaw !== null && tRaw !== '' && Number.isFinite(Number(tRaw)) ? Number(tRaw) : null;
  const shot = q.get('shot');
  const hero = shot === 'green' || shot === 'benchmark' || q.get('hero') === '1';
  return { hero, hud: q.get('hud') !== '0', mute: q.get('mute') === '1', quality, frozenTime: t };
}

export interface V2GameProps {
  variant: V2Variant;
}

export function V2Game({ variant }: V2GameProps) {
  const [boot] = useState<Boot>(() => readBoot());
  const [assets, setAssets] = useState<{ library: MaterialLibrary | null; sprites: SpriteLibrary | null; art: ArtLibrary | null } | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [muted, setMuted] = useState(boot.mute);
  const [hero, setHero] = useState(boot.hero);
  const audioRef = useRef<AudioLike | null>(null);
  const audioUnlocked = useRef(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const skyRef = useRef<HTMLDivElement>(null);
  const cloudsRef = useRef<HTMLDivElement>(null);
  const foreRef = useRef<HTMLDivElement>(null);
  const bootAt = useRef(0);
  const statsRef = useRef({ calls: 0, mainCalls: 0, triangles: 0, textures: 0, geometries: 0 });

  useEffect(() => {
    bootAt.current = performance.now();
    v2Runtime.hero = boot.hero;
    v2Runtime.hud = boot.hud;
    v2Runtime.muted = boot.mute;
    v2Runtime.quality = boot.quality;
    v2Runtime.x = variant === 'a' ? A_PLAYER_START.x : V2_PLAYER_START.x;
    v2Runtime.z = variant === 'a' ? A_PLAYER_START.y : V2_PLAYER_START.z;
    let cancelled = false;
    (async () => {
      try {
        if (variant === 'a') {
          setAssets({ library: null, sprites: null, art: null });
          return;
        }
        const [{ loadMaterialLibrary }, { loadSpriteLibrary }, { loadArtLibrary }] = await Promise.all([
          import('@/game/world/materials'),
          import('@/game/characters/spriteData'),
          import('@/game/art/artData'),
        ]);
        const [library, sprites, art] = await Promise.all([
          loadMaterialLibrary(asset('/assets/textures')),
          loadSpriteLibrary(),
          variant === 'b' ? loadArtLibrary() : Promise.resolve(null),
        ]);
        if (cancelled) return;
        setAssets({ library, sprites, art });
      } catch (err) {
        console.error('[v2] asset load failed', err);
        setError(String(err));
      }
    })();
    try {
      audioRef.current = new AudioEngine();
      audioRef.current.setMuted(boot.mute);
    } catch {
      audioRef.current = null;
    }
    return () => {
      cancelled = true;
      (audioRef.current as { dispose?: () => void } | null)?.dispose?.();
    };
  }, [boot, variant]);

  const unlockAudio = useCallback(() => {
    if (audioUnlocked.current) return;
    audioUnlocked.current = true;
    const engine = audioRef.current;
    if (!engine) return;
    void engine.unlock?.().then(() => {
      engine.playMusic('origin-village');
      engine.setAmbient?.('village');
    });
  }, []);

  const onInteract = useCallback(() => {
    unlockAudio();
    (window as unknown as { __v2Interact?: () => void }).__v2Interact?.();
  }, [unlockAudio]);

  const onToggleHero = useCallback(() => {
    setHero((h) => {
      const next = !h;
      v2Runtime.hero = next;
      v2Emit();
      return next;
    });
  }, []);

  const onToggleMute = useCallback(() => {
    setMuted((m) => {
      const next = !m;
      v2Runtime.muted = next;
      audioRef.current?.setMuted?.(next);
      v2Emit();
      return next;
    });
  }, []);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const detach = attachV2Input(el, {
      onInteract,
      onToggleHero,
      onToggleMute,
      onEscape: () => {
        if (v2Runtime.dialogue) {
          v2Runtime.dialogue = null;
          v2Emit();
        }
      },
    });
    const gesture = () => unlockAudio();
    window.addEventListener('pointerdown', gesture, { once: true });
    window.addEventListener('keydown', gesture, { once: true });
    return () => {
      detach();
      window.removeEventListener('pointerdown', gesture);
      window.removeEventListener('keydown', gesture);
    };
  }, [onInteract, onToggleHero, onToggleMute, unlockAudio]);

  const onReady = useCallback(() => {
    v2Runtime.loadMs = performance.now() - bootAt.current;
    v2Runtime.ready = true;
    setReady(true);
    v2Emit();
  }, []);

  const onStats = useCallback((s: { calls: number; mainCalls: number; triangles: number; textures: number; geometries: number }) => {
    statsRef.current = s;
  }, []);

  useEffect(() => {
    const api = {
      ready: false,
      variant,
      setShot(id: string | null) {
        v2Runtime.hero = id === 'green' || id === 'benchmark';
        setHero(v2Runtime.hero);
        v2Emit();
      },
      teleport(x: number, z: number) {
        (window as unknown as { __v2Teleport?: (x: number, z: number) => void }).__v2Teleport?.(x, z);
      },
      interact() {
        (window as unknown as { __v2Interact?: () => void }).__v2Interact?.();
      },
      stats() {
        const rt = v2Runtime;
        return {
          calls: statsRef.current.calls,
          mainCalls: statsRef.current.mainCalls,
          triangles: statsRef.current.triangles,
          textures: statsRef.current.textures,
          geometries: statsRef.current.geometries,
          frameMs: rt.frameMs,
          fps: rt.fps,
          frameTimes: rt.frameTimes.slice(-180),
          quality: rt.quality,
          player: { x: rt.x, y: 0, z: rt.z, moving: rt.moving },
          camera: { x: rt.camX, yaw: rt.camYaw, pitch: rt.camPitch, distance: rt.camDist },
          heroShot: rt.hero ? 'green' : null,
          loadMs: Math.round(rt.loadMs),
        };
      },
      getState() {
        const rt = v2Runtime;
        return {
          variant,
          dialogue: rt.dialogue,
          prompt: rt.prompt,
          bellRung: rt.bellRung,
          toast: rt.toast,
          quality: rt.quality,
          muted: rt.muted,
          heroShot: rt.hero ? 'green' : null,
          ready: rt.ready,
          audioUnlocked: audioUnlocked.current,
        };
      },
      frameTimes: v2Runtime.frameTimes,
      audioState: () => (audioRef.current && typeof audioRef.current.getState === 'function' ? audioRef.current.getState() : null),
    };
    (window as unknown as { __pixelverse?: typeof api }).__pixelverse = api;
    return () => {
      delete (window as unknown as { __pixelverse?: typeof api }).__pixelverse;
    };
  }, [variant]);

  useEffect(() => {
    const api = (window as unknown as { __pixelverse?: { ready: boolean } }).__pixelverse;
    if (api) api.ready = ready;
  }, [ready]);

  // reset input when unmounting
  useEffect(() => () => {
    v2Input.keys.clear();
    v2Input.click = null;
    v2Input.dragDX = 0;
    v2Input.dragDY = 0;
    v2Input.wheel = 0;
  }, []);

  return (
    <main className="pv-root v2-root" data-testid="pixelverse-root" data-variant={variant}>
      <div ref={stageRef} className="v2-stage-wrap">
        {assets && variant === 'a' && <SceneA onReady={onReady} onStats={onStats} />}
        {assets && variant !== 'a' && assets.library && assets.sprites && (
          <Scene3D
            mode={variant}
            library={assets.library}
            sprites={assets.sprites}
            art={assets.art}
            quality={boot.quality}
            audio={audioRef.current}
            frozenTime={boot.frozenTime}
            onReady={onReady}
            onStats={onStats}
            plateRefs={variant === 'c' ? { sky: skyRef, clouds: cloudsRef, fore: foreRef } : undefined}
          />
        )}
      </div>
      {!ready && !error && <V2Loading visible note={variant === 'a' ? 'Laying the painted plates…' : 'Raising the handcrafted set…'} />}
      {error && (
        <div className="pv-loading-screen" role="alert">
          <div className="pv-loading-inner">
            <div className="pv-loading-wordmark">PIXELVERSE</div>
            <div className="pv-loading-note">The scene could not start: {error}</div>
          </div>
        </div>
      )}
      {assets && <V2HUD variant={variant} onInteract={onInteract} onToggleHero={onToggleHero} onToggleMute={onToggleMute} />}
      {assets && <span className="v2-hidden-state" data-muted={muted} data-hero={hero} />}
    </main>
  );
}
