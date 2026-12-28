'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import type { SpriteLibrary } from '@/game/characters/spriteData';
import { AudioEngine } from '@/game/audio';
import type { AudioLike } from '@/game/systems/GameSystems';
import type { QualityTier } from '@/game/systems/quality';
import { V3HUD, V3Loading } from './V3HUD';

const SceneV3 = dynamic(() => import('./SceneV3').then((m) => m.SceneV3), { ssr: false });
const V3Intro = dynamic(() => import('./V3Intro').then((m) => m.V3Intro), { ssr: false });
const V3AtlasOverlay = dynamic(() => import('./V3AtlasOverlay').then((m) => m.V3AtlasOverlay), { ssr: false });
const V3Help = dynamic(() => import('./V3Help').then((m) => m.V3Help), { ssr: false });

const INTRO_KEY = 'pv-intro-seen';

/** The Cloud Parting plays on a first visit, and whenever ?intro=1 asks for it. */
function introWanted(shot: string | null, hud: boolean): boolean {
  if (typeof window === 'undefined') return false;
  const q = new URLSearchParams(window.location.search);
  if (q.get('intro') === '1') return true;
  if (q.get('intro') === '0' || shot !== null || !hud) return false;
  try {
    return window.localStorage.getItem(INTRO_KEY) !== '1';
  } catch {
    return true;
  }
}
import { attachV2Input, v2Input } from '@/game/v2/input';
import { v2Emit, v2Runtime, v2SetHeroShot, type V2HeroShot } from '@/game/v2/state';
import { V3_PLAYER_START } from './layout';
import { sanctuaryTreeOcclusion } from './treeFade';
import './v3.css';

interface Boot {
  heroShot: V2HeroShot | null;
  hud: boolean;
  mute: boolean;
  quality: QualityTier;
  frozenTime: number | null;
  intro: boolean;
}

function readBoot(): Boot {
  if (typeof window === 'undefined') return { heroShot: null, hud: true, mute: false, quality: 'high', frozenTime: null, intro: false };
  const q = new URLSearchParams(window.location.search);
  const qualityRaw = q.get('quality');
  const quality: QualityTier = qualityRaw === 'low' || qualityRaw === 'medium' ? qualityRaw : 'high';
  const tRaw = q.get('t');
  const t = tRaw !== null && tRaw !== '' && Number.isFinite(Number(tRaw)) ? Number(tRaw) : null;
  const shot = q.get('shot');
  const heroShot: V2HeroShot | null =
    shot === 'sanctuary' ? 'sanctuary' : shot === 'kingdom' ? 'kingdom' : shot === 'green' || shot === 'benchmark' || q.get('hero') === '1' ? 'green' : null;
  const hud = q.get('hud') !== '0';
  return { heroShot, hud, mute: q.get('mute') === '1', quality, frozenTime: t, intro: introWanted(shot, hud) };
}

export function V3Game() {
  const [boot] = useState<Boot>(() => readBoot());
  const [sprites, setSprites] = useState<SpriteLibrary | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [muted, setMuted] = useState(boot.mute);
  const [heroShot, setHeroShot] = useState<V2HeroShot | null>(boot.heroShot);
  const [introOn, setIntroOn] = useState(boot.intro);
  const [atlasOpen, setAtlasOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const modal = useRef({ atlas: false, help: false, intro: boot.intro });
  modal.current.atlas = atlasOpen;
  modal.current.help = helpOpen;
  modal.current.intro = introOn;
  const audioRef = useRef<AudioLike | null>(null);
  const audioUnlocked = useRef(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const skyRef = useRef<HTMLDivElement>(null);
  const cloudsRef = useRef<HTMLDivElement>(null);
  const foreRef = useRef<HTMLDivElement>(null);
  const hazeRef = useRef<HTMLDivElement>(null);
  const bootAt = useRef(0);
  const statsRef = useRef({ calls: 0, mainCalls: 0, triangles: 0, textures: 0, geometries: 0 });

  useEffect(() => {
    bootAt.current = performance.now();
    v2Runtime.heroShot = boot.heroShot;
    v2Runtime.hero = boot.heroShot !== null;
    v2Runtime.hud = boot.hud;
    v2Runtime.muted = boot.mute;
    v2Runtime.quality = boot.quality;
    v2Runtime.x = V3_PLAYER_START.x;
    v2Runtime.z = V3_PLAYER_START.z;
    v2Runtime.targetPitch = 0.2;
    v2Runtime.camPitch = 0.2;
    v2Runtime.targetDist = 17;
    v2Runtime.camDist = 17;
    let cancelled = false;
    (async () => {
      try {
        const { loadSpriteLibrary } = await import('@/game/characters/spriteData');
        const lib = await loadSpriteLibrary();
        if (cancelled) return;
        setSprites(lib);
      } catch (err) {
        console.error('[v3] asset load failed', err);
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
  }, [boot]);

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
    (window as unknown as { __v3Interact?: () => void }).__v3Interact?.();
  }, [unlockAudio]);

  const onProjectAction = useCallback(() => {
    unlockAudio();
    (window as unknown as { __v3ProjectAction?: () => void }).__v3ProjectAction?.();
  }, [unlockAudio]);

  const onCloseProject = useCallback(() => {
    (window as unknown as { __v3CloseProject?: () => void }).__v3CloseProject?.();
  }, []);

  const onToggleHero = useCallback(() => {
    setHeroShot((h) => {
      const next: V2HeroShot | null = h === null ? 'green' : h === 'green' ? 'sanctuary' : h === 'sanctuary' ? 'kingdom' : null;
      v2SetHeroShot(next);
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
      onToggleAtlas: () => {
        if (!modal.current.intro) setAtlasOpen((open) => !open);
      },
      onToggleHelp: () => {
        if (!modal.current.intro) setHelpOpen((open) => !open);
      },
      isBlocked: () => modal.current.atlas || modal.current.help || modal.current.intro,
      onEscape: () => {
        if (modal.current.atlas) {
          setAtlasOpen(false);
          return;
        }
        if (modal.current.help) {
          setHelpOpen(false);
          return;
        }
        if (v2Runtime.dialogue || v2Runtime.project) {
          v2Runtime.dialogue = null;
          v2Runtime.focus = null;
          v2Runtime.project = null;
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
      variant: 'v3',
      setShot(id: string | null) {
        const next: V2HeroShot | null = id === 'sanctuary' ? 'sanctuary' : id === 'kingdom' ? 'kingdom' : id === 'green' || id === 'benchmark' ? 'green' : null;
        v2SetHeroShot(next);
        setHeroShot(next);
      },
      teleport(x: number, z: number) {
        (window as unknown as { __v3Teleport?: (x: number, z: number) => void }).__v3Teleport?.(x, z);
      },
      interact() {
        (window as unknown as { __v3Interact?: () => void }).__v3Interact?.();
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
          heroShot: rt.heroShot,
          district: rt.district,
          loadMs: Math.round(rt.loadMs),
        };
      },
      getState() {
        const rt = v2Runtime;
        return {
          variant: 'v3',
          dialogue: rt.dialogue,
          prompt: rt.prompt,
          bellRung: rt.bellRung,
          toast: rt.toast,
          quality: rt.quality,
          muted: rt.muted,
          heroShot: rt.heroShot,
          runesLit: rt.runesLit,
          sanctuaryWoken: rt.sanctuaryWoken,
          district: rt.district,
          bannerGustCount: rt.bannerGustCount,
          kingdomEntered: rt.kingdomEntered,
          focus: rt.focus !== null,
          project: rt.project,
          projectPulse: rt.projectPulse,
          ready: rt.ready,
          audioUnlocked: audioUnlocked.current,
          intro: modal.current.intro,
          atlas: modal.current.atlas,
          help: modal.current.help,
        };
      },
      treeOcclusion() {
        const cam = (window as unknown as { __v3cam?: { position: { x: number; z: number } } }).__v3cam;
        if (!cam) return null;
        return sanctuaryTreeOcclusion(cam.position.x, cam.position.z, v2Runtime.x, v2Runtime.z);
      },
      frameTimes: v2Runtime.frameTimes,
      audioState: () => (audioRef.current && typeof audioRef.current.getState === 'function' ? audioRef.current.getState() : null),
    };
    (window as unknown as { __pixelverse?: typeof api }).__pixelverse = api;
    return () => {
      delete (window as unknown as { __pixelverse?: typeof api }).__pixelverse;
    };
  }, []);

  useEffect(() => {
    const api = (window as unknown as { __pixelverse?: { ready: boolean } }).__pixelverse;
    if (api) api.ready = ready;
  }, [ready]);

  useEffect(() => () => {
    v2Input.keys.clear();
    v2Input.click = null;
    v2Input.dragDX = 0;
    v2Input.dragDY = 0;
    v2Input.wheel = 0;
  }, []);

  return (
    <main className="pv-root v3-root" data-testid="pixelverse-root" data-variant="v3" data-intro={introOn ? 'true' : 'false'}>
      <div ref={stageRef} className="v3-stage-wrap">
        {sprites && (
          <SceneV3
            sprites={sprites}
            quality={boot.quality}
            audio={audioRef.current}
            frozenTime={boot.frozenTime}
            onReady={onReady}
            onStats={onStats}
            plateRefs={{ sky: skyRef, clouds: cloudsRef, fore: foreRef, haze: hazeRef }}
          />
        )}
      </div>
      {!ready && !error && !introOn && <V3Loading visible note="Raising the handcrafted set…" />}
      {introOn && (
        <V3Intro
          sceneReady={ready}
          onDone={() => {
            setIntroOn(false);
            try {
              window.localStorage.setItem(INTRO_KEY, '1');
            } catch {
              /* private mode: the opening simply plays again next visit */
            }
          }}
        />
      )}
      {error && (
        <div className="pv-loading-screen" role="alert">
          <div className="pv-loading-inner">
            <div className="pv-loading-wordmark">PIXELVERSE</div>
            <div className="pv-loading-note">The scene could not start: {error}</div>
          </div>
        </div>
      )}
      {sprites && !introOn && (
        <V3HUD
          onInteract={onInteract}
          onToggleHero={onToggleHero}
          onToggleMute={onToggleMute}
          onProjectAction={onProjectAction}
          onCloseProject={onCloseProject}
          onOpenAtlas={() => setAtlasOpen(true)}
          onOpenHelp={() => setHelpOpen(true)}
        />
      )}
      {atlasOpen && <V3AtlasOverlay onClose={() => setAtlasOpen(false)} />}
      {helpOpen && <V3Help onClose={() => setHelpOpen(false)} onOpenAtlas={() => setAtlasOpen(true)} />}
      {sprites && <span className="v3-hidden-state" data-muted={muted} data-hero={heroShot !== null} data-shot={heroShot ?? 'play'} />}
    </main>
  );
}
