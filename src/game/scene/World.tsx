'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { MaterialLibrary } from '@/game/world/materials';
import type { SpriteLibrary } from '@/game/characters/spriteData';
import type { ArtLibrary } from '@/game/art/artData';
import { buildVillage } from '@/game/world/village/build';
import { Village } from '@/game/world/village/Village';
import { buildNavGrid } from '@/game/systems/nav';
import { cameraRuntime, facingToAngle, npcRuntimes, playerRuntime, resetPlayerRuntime } from '@/game/state/runtime';
import { useGameStore } from '@/game/state/store';
import { walkHeight } from '@/game/world/village/layout';
import { SkyDome } from './SkyDome';
import { CloudSea } from './CloudSea';
import { Terrain } from './Terrain';
import { Water } from './Water';
import { CloudBanks, IsleField, RidgeLayers, SignPlanes, TreeField } from './PixelArt';
import { BuildingField } from './BuildingSprites';
import { ModelField } from './ModelField';
import { Sanctuary } from './Sanctuary';
import { Foliage } from './Foliage';
import { Lighting } from './Lighting';
import { PostFX } from './PostFX';
import { CameraRig } from './CameraRig';
import { GameSystems, type AudioLike } from '@/game/systems/GameSystems';
import { Sprite } from '@/game/characters/Sprite';
import { sharedUniforms } from './shared';
import type { QualityTier } from '@/game/systems/quality';

export interface WorldProps {
  library: MaterialLibrary;
  sprites: SpriteLibrary;
  art: ArtLibrary;
  audio: AudioLike | null;
  quality: QualityTier;
  reducedMotion: boolean;
  frozenTime: number | null;
  heroShot: string | null;
  onReady: () => void;
}

function ReadySignal({ onReady }: { onReady: () => void }) {
  const frames = useRef(0);
  const fired = useRef(false);
  useFrame(() => {
    frames.current++;
    if (!fired.current && frames.current >= 4) {
      fired.current = true;
      onReady();
    }
  });
  return null;
}

export function World({ library, sprites, art, audio, quality, reducedMotion, frozenTime, heroShot, onReady }: WorldProps) {
  const useSprites = useMemo(() => (typeof window === 'undefined' ? true : new URLSearchParams(window.location.search).get('kit') !== '1'), []);
  const useModels = useMemo(() => (typeof window === 'undefined' ? false : new URLSearchParams(window.location.search).get('models') === '1'), []);
  const built = useMemo(() => buildVillage(library, art, { sprites: useSprites, models: useModels }), [library, art, useSprites, useModels]);
  const navGrid = useMemo(() => buildNavGrid(built.colliders), [built]);

  useEffect(() => {
    resetPlayerRuntime(built.playerStart.x, walkHeight(built.playerStart.x, built.playerStart.z), built.playerStart.z, facingToAngle(built.playerStart.facing));
    cameraRuntime.mode = 'follow';
    cameraRuntime.heroId = null;
  }, [built]);

  useEffect(() => {
    sharedUniforms.uReduced.value = reducedMotion ? 1 : 0;
  }, [reducedMotion]);

  useEffect(() => {
    if (heroShot) {
      cameraRuntime.mode = 'hero';
      cameraRuntime.heroId = heroShot;
    } else {
      cameraRuntime.mode = 'follow';
      cameraRuntime.heroId = null;
    }
  }, [heroShot]);

  return (
    <>
      <SkyDome art={art} />
      <RidgeLayers art={art} />
      <CloudSea art={art} />
      <IsleField art={art} />
      <CloudBanks art={art} quality={quality} />
      <Terrain library={library} lights={built.lights} />
      <Water quality={quality} />
      <TreeField art={art} quality={quality} />
      {useSprites ? <BuildingField art={art} quality={quality} exclude={useModels ? ['inn', 'bell-frame'] : undefined} /> : null}
      {useModels ? <ModelField library={library} /> : null}
      <SignPlanes art={art} />
      <Sanctuary library={library} />
      <Village built={built} reducedMotion={reducedMotion} />
      <Foliage quality={quality} colliders={built.colliders} smokeSources={built.smokeSources} />
      <Lighting quality={quality} lights={built.lights} />
      <CameraRig heroShots={built.heroShots} colliders={built.colliders} reducedMotion={reducedMotion} />
      <GameSystems built={built} navGrid={navGrid} audio={audio} frozenTime={frozenTime} reducedMotion={reducedMotion} />
      <PostFX quality={quality} reducedMotion={reducedMotion} />
      <Sprite library={sprites} character="traveler" runtime={playerRuntime} lantern />
      {built.npcs.map((npc) => {
        const rt = npcRuntimes[npc.id];
        if (!rt) return null;
        return <Sprite key={npc.id} library={sprites} character={npc.character} runtime={rt} />;
      })}
      <ReadySignal onReady={onReady} />
    </>
  );
}
