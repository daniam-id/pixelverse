'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import type { SpriteLibrary } from '@/game/characters/spriteData';
import type { AudioLike } from '@/game/systems/GameSystems';
import type { QualityTier } from '@/game/systems/quality';
import { V3HUD, V3Loading } from './V3HUD';

const SceneV3 = dynamic(() => import('./SceneV3').then((m) => m.SceneV3), { ssr: false });
const V3Intro = dynamic(() => import('./V3Intro').then((m) => m.V3Intro), { ssr: false });
const V3AtlasOverlay = dynamic(() => import('./V3AtlasOverlay').then((m) => m.V3AtlasOverlay), { ssr: false });
const V3Help = dynamic(() => import('./V3Help').then((m) => m.V3Help), { ssr: false });
const V3Journal = dynamic(() => import('./V3Journal').then((m) => m.V3Journal), { ssr: false });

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
import { v2Emit, v2Runtime, v2SetClock, v2SetHeroShot, v2VisitDistrict, type V2HeroShot } from '@/game/v2/state';
import { V3_PLAYER_START } from './layout';
import { dayState, parseClock } from './dayNight';
import type { JournalTab } from './V3Journal';
import { sanctuaryTreeOcclusion } from './treeFade';
import './v3.css';
import { asset } from '@/content/paths';

interface Boot {
  heroShot: V2HeroShot | null;
  hud: boolean;
  mute: boolean;
  quality: QualityTier;
  frozenTime: number | null;
  intro: boolean;
  clock: number;
  clockRate: number;
  reduced: boolean;
}

function readBoot(): Boot {
  if (typeof window === 'undefined')
    return { heroShot: null, hud: true, mute: false, quality: 'high', frozenTime: null, intro: false, clock: 0, clockRate: 1, reduced: false };
  const q = new URLSearchParams(window.location.search);
  const qualityRaw = q.get('quality');
  const quality: QualityTier = qualityRaw === 'low' || qualityRaw === 'medium' ? qualityRaw : 'high';
  const tRaw = q.get('t');
  const t = tRaw !== null && tRaw !== '' && Number.isFinite(Number(tRaw)) ? Number(tRaw) : null;
  const shot = q.get('shot');
  const heroShot: V2HeroShot | null =
    shot === 'sanctuary' ? 'sanctuary' : shot === 'kingdom' ? 'kingdom' : shot === 'green' || shot === 'benchmark' || q.get('hero') === '1' ? 'green' : null;
  const hud = q.get('hud') !== '0';
  const clock = parseClock(q.get('clock')) ?? 0;
  const rateRaw = q.get('clockrate');
  const clockRate = rateRaw !== null && rateRaw !== '' && Number.isFinite(Number(rateRaw)) ? Math.max(0, Number(rateRaw)) : 1;
  const prefersReduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const reduced = q.get('reduced') === '1' || (q.get('reduced') !== '0' && prefersReduced);
  return { heroShot, hud, mute: q.get('mute') === '1', quality, frozenTime: t, intro: introWanted(shot, hud), clock, clockRate, reduced };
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
  const [journalOpen, setJournalOpen] = useState(false);
  const [journalTab, setJournalTab] = useState<JournalTab>('keepsakes');
  const [journalSeen, setJournalSeen] = useState(0);
  const modal = useRef({ atlas: false, help: false, intro: boot.intro, journal: false });
  modal.current.atlas = atlasOpen;
  modal.current.help = helpOpen;
  modal.current.intro = introOn;
  modal.current.journal = journalOpen;
  const audioRef = useRef<AudioLike | null>(null);
  const audioUnlocked = useRef(false);
  const [audio, setAudio] = useState<AudioLike | null>(null);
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
    v2Runtime.clock = boot.clock;
    v2Runtime.clockRate = boot.clockRate;
    v2VisitDistrict('village', 'waystone-village');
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
    return () => {
      cancelled = true;
      (audioRef.current as { dispose?: () => void } | null)?.dispose?.();
    };
  }, [boot]);

  // The audio engine (synthesis, scores, SFX) is a lazy chunk: it loads on the first gesture,
  // so none of it weighs on the first frame.
  const unlockAudio = useCallback(() => {
    if (audioUnlocked.current) return;
    audioUnlocked.current = true;
    void (async () => {
      try {
        if (!audioRef.current) {
          const { AudioEngine } = await import('@/game/audio');
          const engine = new AudioEngine();
          engine.setMuted(v2Runtime.muted);
          audioRef.current = engine;
          setAudio(engine);
        }
        const engine = audioRef.current;
        await engine.unlock?.();
        engine.playMusic('origin-village');
        engine.setAmbient?.('village');
      } catch (err) {
        console.error('[v3] audio engine failed', err);
      }
    })();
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

  const openJournal = useCallback((tab?: JournalTab) => {
    if (modal.current.intro || modal.current.atlas || modal.current.help) return;
    if (v2Runtime.dialogue || v2Runtime.project) return;
    setJournalTab(tab ?? 'keepsakes');
    setJournalSeen(v2Runtime.keepsakes.length + v2Runtime.discoveries.length);
    setJournalOpen(true);
  }, []);

  const onToggleJournal = useCallback(() => {
    if (modal.current.intro || modal.current.atlas || modal.current.help) return;
    if (v2Runtime.dialogue || v2Runtime.project) return;
    if (!modal.current.journal) setJournalSeen(v2Runtime.keepsakes.length + v2Runtime.discoveries.length);
    setJournalOpen((open) => !open);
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
        if (modal.current.intro || modal.current.journal || modal.current.help) return;
        if (v2Runtime.dialogue || v2Runtime.project) return;
        setAtlasOpen((open) => !open);
      },
      onToggleHelp: () => {
        if (modal.current.intro || modal.current.journal || modal.current.atlas) return;
        if (v2Runtime.dialogue || v2Runtime.project) return;
        setHelpOpen((open) => !open);
      },
      onToggleJournal,
      isBlocked: () => modal.current.atlas || modal.current.help || modal.current.journal || modal.current.intro,
      onEscape: () => {
        if (modal.current.journal) {
          setJournalOpen(false);
          return;
        }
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
  }, [onInteract, onToggleHero, onToggleMute, onToggleJournal, unlockAudio]);

  // The night mix follows the island clock: instrument balance, the warm night layer and the
  // evening insects all slide with the same value the lights read.
  useEffect(() => {
    const id = window.setInterval(() => {
      const engine = audioRef.current as (AudioLike & { setNightMix?: (mix: number) => void }) | null;
      engine?.setNightMix?.(dayState(v2Runtime.clock).night);
    }, 400);
    return () => window.clearInterval(id);
  }, []);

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
      setClock(clock: number | string) {
        const next = typeof clock === 'number' ? clock : parseClock(clock);
        if (next !== null) v2SetClock(next);
      },
      setCamera(yaw?: number, dist?: number) {
        if (typeof yaw === 'number') v2Runtime.targetYaw = Math.min(Math.PI / 4 + 0.36, Math.max(Math.PI / 4 - 0.36, yaw));
        if (typeof dist === 'number') v2Runtime.targetDist = Math.min(24, Math.max(13, dist));
      },
      openJournal(tab?: JournalTab) {
        openJournal(tab);
      },
      closeJournal() {
        setJournalOpen(false);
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
          journalOpen: modal.current.journal,
          clock: rt.clock,
          clockRate: rt.clockRate,
          phase: dayState(rt.clock).phase,
          night: dayState(rt.clock).night,
          keepsakes: rt.keepsakes,
          discoveries: rt.discoveries,
          chestsOpened: rt.chestsOpened,
          waystones: rt.waystones,
          visited: rt.visited,
          crystalSeq: rt.crystalSeq,
          crystalSolved: rt.crystalSolved,
          skyGardenFound: rt.skyGardenFound,
          beaconPathFound: rt.beaconPathFound,
          lanternTideSeen: rt.lanternTideSeen,
          bellAtDusk: rt.bellAtDusk,
          metElder: rt.metElder,
          metKeeper: rt.metKeeper,
          metHerald: rt.metHerald,
          metStranger: rt.metStranger,
          musicBox: rt.musicBox,
          pavilionsInspected: rt.pavilionsInspected,
          reduced: boot.reduced,
        };
      },
      treeOcclusion() {
        const cam = (window as unknown as { __v3cam?: { position: { x: number; z: number } } }).__v3cam;
        if (!cam) return null;
        return sanctuaryTreeOcclusion(cam.position.x, cam.position.z, v2Runtime.x, v2Runtime.z);
      },
      frameTimes: v2Runtime.frameTimes,
      audioState: () =>
        audioRef.current && typeof audioRef.current.getState === 'function'
          ? audioRef.current.getState()
          : { unlocked: false, muted: v2Runtime.muted, volume: 0.8, theme: 'silence', nightMix: 0 },
    };
    (window as unknown as { __pixelverse?: typeof api }).__pixelverse = api;
    return () => {
      delete (window as unknown as { __pixelverse?: typeof api }).__pixelverse;
    };
  }, [boot.reduced, openJournal]);

  useEffect(() => {
    const api = (window as unknown as { __pixelverse?: { ready: boolean } }).__pixelverse;
    if (api) api.ready = ready;
  }, [ready]);

  useEffect(() => {
    (window as unknown as { __v3OpenJournal?: (tab?: JournalTab) => void }).__v3OpenJournal = (tab?: JournalTab) => openJournal(tab);
    return () => {
      delete (window as unknown as { __v3OpenJournal?: (tab?: JournalTab) => void }).__v3OpenJournal;
    };
  }, [openJournal]);

  useEffect(() => () => {
    v2Input.keys.clear();
    v2Input.click = null;
    v2Input.dragDX = 0;
    v2Input.dragDY = 0;
    v2Input.wheel = 0;
  }, []);

  return (
    <main className="pv-root v3-root" data-testid="pixelverse-root" data-variant="v3" data-intro={introOn ? 'true' : 'false'}>
      <a className="v3-skip" href={asset('/atlas/')}>
        Skip the island — open the Atlas
      </a>
      <h1 className="v3-sr">PIXELVERSE — the island above the clouds</h1>
      <p id="v3-scene-desc" className="v3-sr">
        A handcrafted HD-2D island above the clouds: walk Origin Village, climb to the Skill Sanctuary and cross the gorge to Project Kingdom. Move with W A S D or the
        arrow keys, or click the ground; press E to interact, J for the Journal, M for the Atlas, H for help. The Atlas at /atlas/ has the profile, projects, skills,
        experience and contact pages in plain text.
      </p>
      <div ref={stageRef} className="v3-stage-wrap">
        {sprites && (
          <SceneV3
            sprites={sprites}
            quality={boot.quality}
            audio={audio}
            frozenTime={boot.frozenTime}
            onReady={onReady}
            onStats={onStats}
            reduced={boot.reduced}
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
          onOpenAtlas={() => {
            if (modal.current.intro || modal.current.journal || modal.current.help) return;
            if (v2Runtime.dialogue || v2Runtime.project) return;
            setAtlasOpen(true);
          }}
          onOpenHelp={() => {
            if (modal.current.intro || modal.current.journal || modal.current.atlas) return;
            if (v2Runtime.dialogue || v2Runtime.project) return;
            setHelpOpen(true);
          }}
          onOpenJournal={() => openJournal()}
          journalNew={Math.max(0, v2Runtime.keepsakes.length + v2Runtime.discoveries.length - journalSeen)}
        />
      )}
      {journalOpen && (
        <V3Journal
          initialTab={journalTab}
          onClose={() => setJournalOpen(false)}
          onSfx={(id) => {
            const engine = audioRef.current as (AudioLike & { playSfx?: (id: string) => void }) | null;
            engine?.playSfx?.(id);
          }}
        />
      )}
      {atlasOpen && <V3AtlasOverlay onClose={() => setAtlasOpen(false)} />}
      {helpOpen && (
        <V3Help
          onClose={() => setHelpOpen(false)}
          onOpenAtlas={() => {
            setHelpOpen(false);
            setAtlasOpen(true);
          }}
        />
      )}
      {sprites && (
        <span
          className="v3-hidden-state"
          data-muted={muted}
          data-hero={heroShot !== null}
          data-shot={heroShot ?? 'play'}
          data-reduced={boot.reduced ? 'true' : 'false'}
        />
      )}
    </main>
  );
}
