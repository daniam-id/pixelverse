import { terrainHeight } from '../terrain';
import {
  SANCTUARY_HERO_SHOT,
  SANCTUARY_ROCKS,
  SANCTUARY_TREES,
  sanctuaryStructureHeight,
} from '../sanctuary/layout';
import { kingdomStructureHeight } from '../kingdom/layout';

export type Facing = 'down' | 'up' | 'left' | 'right';

export interface PlacedPiece {
  id: string;
  kind: string;
  x: number;
  z: number;
  rotY: number;
  variant?: string;
  scale?: number;
}

export interface HeroShot {
  id: 'approach' | 'green' | 'windmill' | 'overlook' | 'sanctuary';
  title: string;
  subtitle: string;
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}

export interface InteractableDef {
  id: string;
  kind: 'plaque' | 'bell' | 'chest' | 'npc' | 'sign' | 'well' | 'rune' | 'pavilion';
  label: string;
  x: number;
  z: number;
  radius: number;
  title: string;
  body: string;
  placeholder?: boolean;
  npcId?: string;
}

export interface NpcDef {
  id: string;
  character: 'elder' | 'child' | 'traveler' | 'keeper' | 'herald' | 'stranger';
  name: string;
  x: number;
  z: number;
  facing: Facing;
  placeholder: boolean;
}

export const BRIDGE = { x: 4.6, z: 4.4, rotY: 1.015, y: 0.12 };
export const OVERLOOK = { x: 0.2, z: 15.3, rotY: 0, y: 0 };

export const BUILDINGS: PlacedPiece[] = [
  { id: 'elders-house', kind: 'elders-house', x: -9.6, z: -7.6, rotY: 0.8 },
  { id: 'inn', kind: 'inn', x: 5.6, z: -9.2, rotY: -0.69 },
  { id: 'cottage', kind: 'cottage', x: -14.6, z: 1.4, rotY: 1.62 },
  { id: 'workshop', kind: 'workshop', x: 13.2, z: -0.2, rotY: -1.45 },
  { id: 'storehouse', kind: 'storehouse', x: 17.5, z: 7.5, rotY: -2.3 },
  { id: 'windmill', kind: 'windmill', x: -15.6, z: 9.0, rotY: 1.35 },
];

export const PROPS: PlacedPiece[] = [
  { id: 'bell-frame', kind: 'bell-frame', x: -2.2, z: -0.9, rotY: 0.25 },
  { id: 'lamp-green', kind: 'lamp-post', x: -0.2, z: -1.6, rotY: -0.4 },
  { id: 'lamp-bridge', kind: 'lamp-post', x: 9.0, z: 5.0, rotY: 2.4 },
  { id: 'lamp-overlook', kind: 'lamp-post', x: 1.6, z: 12.0, rotY: 0.2 },
  { id: 'lamp-inn', kind: 'lamp-post', x: 5.1, z: -4.2, rotY: 0.9 },
  { id: 'lamp-windmill', kind: 'lamp-post', x: -10.4, z: 11.4, rotY: 1.2 },
  { id: 'well', kind: 'well', x: -6.4, z: 3.6, rotY: 0.3 },
  { id: 'signpost', kind: 'signpost', x: -0.6, z: 3.6, rotY: 0.4 },
  { id: 'sign-arrival', kind: 'sign-board', x: 16.4, z: 14.8, rotY: 0.7 },
  { id: 'runestone-green', kind: 'runestone', x: -7.2, z: -1.4, rotY: 0.5 },
  { id: 'flowerbed-2', kind: 'flowerbed', x: -10.8, z: 3.8, rotY: 1.5 },
  { id: 'flowerbed-3', kind: 'flowerbed', x: 5.0, z: -2.8, rotY: 0.05 },
  { id: 'flowerbed-4', kind: 'flowerbed', x: -12.0, z: 6.8, rotY: 1.5 },
  { id: 'flowerbed-5', kind: 'flowerbed', x: 18.6, z: 0.4, rotY: -0.5 },
  { id: 'bench-green', kind: 'bench', x: 0.6, z: -5.4, rotY: -Math.PI / 2 },
  { id: 'bench-green2', kind: 'bench', x: -3.2, z: 1.8, rotY: 1.2 },
  { id: 'cart-storehouse', kind: 'cart', x: 12.0, z: 9.2, rotY: 2.2 },
  { id: 'barrels-inn', kind: 'barrels-crates', x: -4.6, z: -10.4, rotY: 0.4 },
  { id: 'barrels-storehouse', kind: 'barrels-crates', x: 21.6, z: 10.6, rotY: 1.1 },
  { id: 'chest-overlook', kind: 'chest', x: -4.2, z: 15.0, rotY: 0.5 },
];

export const BANNERS: PlacedPiece[] = [
  { id: 'banner-green', kind: 'banner', x: 3.6, z: 1.4, rotY: 0.5, variant: 'red' },
  { id: 'banner-inn', kind: 'banner', x: 8.8, z: -1.8, rotY: -0.4, variant: 'teal' },
  { id: 'banner-bridge', kind: 'banner', x: 7.0, z: 9.4, rotY: 1.0, variant: 'red' },
  { id: 'banner-overlook', kind: 'banner', x: -3.2, z: 16.2, rotY: 0.2, variant: 'teal' },
];

export const FENCES: PlacedPiece[] = [
  { id: 'fence-1', kind: 'fence', x: -18.2, z: -0.6, rotY: Math.PI / 2 },
  { id: 'fence-2', kind: 'fence', x: -18.2, z: 1.4, rotY: Math.PI / 2 },
  { id: 'fence-3', kind: 'fence', x: -18.2, z: 3.4, rotY: Math.PI / 2 },
  { id: 'fence-4', kind: 'fence', x: -18.2, z: 5.4, rotY: Math.PI / 2 },
  { id: 'fence-5', kind: 'fence', x: 4.0, z: 10.6, rotY: 0.05 },
  { id: 'fence-6', kind: 'fence', x: 6.4, z: 12.2, rotY: -0.05 },
  { id: 'fence-7', kind: 'fence', x: -10.6, z: 13.6, rotY: 1.2 },
  { id: 'fence-8', kind: 'fence', x: -21.5, z: 14.8, rotY: 1.3 },
  { id: 'fence-9', kind: 'fence', x: 20.6, z: 12.6, rotY: 1.9 },
  { id: 'fence-10', kind: 'fence', x: 18.8, z: 14.2, rotY: 2.2 },
];

export interface SpritePlacement {
  id: string;
  sprite: string;
  x: number;
  z: number;
  flip?: boolean;
  shadowW?: number;
  shadowD?: number;
  shadowX?: number;
  shadowZ?: number;
}

/**
 * M1-R hand-authored pixel-art village sprites (billboards in 3D space).
 * Positions mirror BUILDINGS / PROPS / BANNERS / FENCES; the 3D kit pieces for
 * these kinds are skipped in build.ts while their colliders and light sockets
 * are kept.
 */
export const SPRITE_PIECES: SpritePlacement[] = [
  // buildings
  { id: 'inn', sprite: 'inn', x: 5.6, z: -9.2, shadowW: 7.2, shadowD: 3.4, shadowX: 2.4, shadowZ: 0.8 },
  { id: 'elders-house', sprite: 'elders-house', x: -8.4, z: -8.4, shadowW: 5.2, shadowD: 2.6, shadowX: 1.8, shadowZ: 0.6 },
  { id: 'tower', sprite: 'tower', x: -11.4, z: -5.6, shadowW: 3.2, shadowD: 1.8, shadowX: 1.2, shadowZ: 0.4 },
  { id: 'cottage', sprite: 'cottage', x: -14.6, z: 1.4, shadowW: 4.6, shadowD: 2.4, shadowX: 1.6, shadowZ: 0.5 },
  { id: 'workshop', sprite: 'workshop', x: 13.2, z: -0.2, shadowW: 5.6, shadowD: 2.8, shadowX: 1.9, shadowZ: 0.6 },
  { id: 'storehouse', sprite: 'storehouse', x: 17.5, z: 7.5, shadowW: 6.2, shadowD: 3.0, shadowX: 2.1, shadowZ: 0.7 },
  { id: 'windmill', sprite: 'windmill', x: -15.6, z: 9.0, shadowW: 5.0, shadowD: 2.6, shadowX: 1.8, shadowZ: 0.6 },
  // green focal point
  { id: 'bell-frame', sprite: 'bell-pavilion', x: -2.2, z: -0.9, shadowW: 4.0, shadowD: 2.0, shadowX: 1.3, shadowZ: 0.4 },
  // props
  { id: 'lamp-green', sprite: 'lamp-post', x: -0.2, z: -1.6, shadowW: 0.8, shadowD: 0.4, shadowX: 0.3, shadowZ: 0.1 },
  { id: 'lamp-bridge', sprite: 'lamp-post', x: 9.0, z: 5.0, shadowW: 0.8, shadowD: 0.4, shadowX: 0.3, shadowZ: 0.1 },
  { id: 'lamp-overlook', sprite: 'lamp-post', x: 1.6, z: 12.0, shadowW: 0.8, shadowD: 0.4, shadowX: 0.3, shadowZ: 0.1 },
  { id: 'lamp-inn', sprite: 'lamp-post', x: 5.1, z: -4.2, shadowW: 0.8, shadowD: 0.4, shadowX: 0.3, shadowZ: 0.1 },
  { id: 'lamp-windmill', sprite: 'lamp-post', x: -10.4, z: 11.4, shadowW: 0.8, shadowD: 0.4, shadowX: 0.3, shadowZ: 0.1 },
  { id: 'well', sprite: 'well', x: -6.4, z: 3.6, shadowW: 1.8, shadowD: 0.9, shadowX: 0.5, shadowZ: 0.2 },
  { id: 'signpost', sprite: 'signpost', x: -0.6, z: 3.6, shadowW: 1.0, shadowD: 0.5, shadowX: 0.3, shadowZ: 0.1 },
  { id: 'runestone-green', sprite: 'runestone', x: -7.2, z: -1.4, shadowW: 1.0, shadowD: 0.5, shadowX: 0.3, shadowZ: 0.1 },
  { id: 'flowerbed-2', sprite: 'flowerbed', x: -10.8, z: 3.8, shadowW: 1.8, shadowD: 0.9, shadowX: 0.4, shadowZ: 0.2 },
  { id: 'flowerbed-3', sprite: 'flowerbed', x: 5.0, z: -2.8, shadowW: 1.8, shadowD: 0.9, shadowX: 0.4, shadowZ: 0.2 },
  { id: 'flowerbed-4', sprite: 'flowerbed', x: -12.0, z: 6.8, shadowW: 1.8, shadowD: 0.9, shadowX: 0.4, shadowZ: 0.2 },
  { id: 'flowerbed-5', sprite: 'flowerbed', x: 18.6, z: 0.4, shadowW: 1.8, shadowD: 0.9, shadowX: 0.4, shadowZ: 0.2 },
  { id: 'bench-green', sprite: 'bench', x: 0.6, z: -5.4, shadowW: 1.4, shadowD: 0.7, shadowX: 0.3, shadowZ: 0.1 },
  { id: 'bench-green2', sprite: 'bench', x: -3.2, z: 1.8, shadowW: 1.4, shadowD: 0.7, shadowX: 0.3, shadowZ: 0.1 },
  { id: 'cart-storehouse', sprite: 'cart', x: 12.0, z: 9.2, shadowW: 2.0, shadowD: 1.0, shadowX: 0.5, shadowZ: 0.2 },
  { id: 'barrels-inn', sprite: 'barrels', x: -4.6, z: -10.4, shadowW: 1.6, shadowD: 0.8, shadowX: 0.4, shadowZ: 0.2 },
  { id: 'barrels-storehouse', sprite: 'barrels', x: 21.6, z: 10.6, shadowW: 1.6, shadowD: 0.8, shadowX: 0.4, shadowZ: 0.2 },
  // banners
  { id: 'banner-green', sprite: 'banner-red', x: 3.6, z: 1.4, shadowW: 0.6, shadowD: 0.3, shadowX: 0.2, shadowZ: 0.1 },
  { id: 'banner-inn', sprite: 'banner-teal', x: 8.8, z: -1.8, shadowW: 0.6, shadowD: 0.3, shadowX: 0.2, shadowZ: 0.1 },
  { id: 'banner-bridge', sprite: 'banner-red', x: 7.0, z: 9.4, shadowW: 0.6, shadowD: 0.3, shadowX: 0.2, shadowZ: 0.1 },
  { id: 'banner-overlook', sprite: 'banner-teal', x: -3.2, z: 16.2, shadowW: 0.6, shadowD: 0.3, shadowX: 0.2, shadowZ: 0.1 },
  // fences
  { id: 'fence-1', sprite: 'fence', x: -18.2, z: -0.6, shadowW: 1.8, shadowD: 0.5, shadowX: 0.3, shadowZ: 0.1 },
  { id: 'fence-2', sprite: 'fence', x: -18.2, z: 1.4, shadowW: 1.8, shadowD: 0.5, shadowX: 0.3, shadowZ: 0.1 },
  { id: 'fence-3', sprite: 'fence', x: -18.2, z: 3.4, shadowW: 1.8, shadowD: 0.5, shadowX: 0.3, shadowZ: 0.1 },
  { id: 'fence-4', sprite: 'fence', x: -18.2, z: 5.4, shadowW: 1.8, shadowD: 0.5, shadowX: 0.3, shadowZ: 0.1 },
  { id: 'fence-5', sprite: 'fence', x: 4.0, z: 10.6, shadowW: 1.8, shadowD: 0.5, shadowX: 0.3, shadowZ: 0.1 },
  { id: 'fence-6', sprite: 'fence', x: 6.4, z: 12.2, shadowW: 1.8, shadowD: 0.5, shadowX: 0.3, shadowZ: 0.1 },
  { id: 'fence-7', sprite: 'fence', x: -10.6, z: 13.6, shadowW: 1.8, shadowD: 0.5, shadowX: 0.3, shadowZ: 0.1 },
  { id: 'fence-8', sprite: 'fence', x: -21.5, z: 14.8, shadowW: 1.8, shadowD: 0.5, shadowX: 0.3, shadowZ: 0.1 },
  { id: 'fence-9', sprite: 'fence', x: 20.6, z: 12.6, shadowW: 1.8, shadowD: 0.5, shadowX: 0.3, shadowZ: 0.1 },
  { id: 'fence-10', sprite: 'fence', x: 18.8, z: 14.2, shadowW: 1.8, shadowD: 0.5, shadowX: 0.3, shadowZ: 0.1 },
];

export interface TreePlacement extends PlacedPiece {
  variant: 'broadleaf' | 'pine' | 'willow' | 'autumn';
  scale: number;
}

export const TREES: TreePlacement[] = [
  { id: 'tree-hero', kind: 'tree', x: -8.6, z: 5.8, rotY: 0.4, variant: 'broadleaf', scale: 1.25 },
  { id: 'tree-elder', kind: 'tree', x: -14.2, z: -5.2, rotY: 1.1, variant: 'broadleaf', scale: 1.05 },
  { id: 'tree-inn', kind: 'tree', x: 12.8, z: -12.0, rotY: 2.0, variant: 'broadleaf', scale: 1.1 },
  { id: 'tree-storehouse', kind: 'tree', x: 23.4, z: 5.0, rotY: 0.7, variant: 'broadleaf', scale: 1.0 },
  { id: 'tree-cottage', kind: 'tree', x: -20.4, z: 1.0, rotY: 2.6, variant: 'broadleaf', scale: 0.95 },
  { id: 'tree-windmill', kind: 'tree', x: -19.2, z: 12.6, rotY: 1.9, variant: 'broadleaf', scale: 1.0 },
  { id: 'tree-overlook-e', kind: 'tree', x: 8.8, z: 13.0, rotY: 0.2, variant: 'broadleaf', scale: 0.95 },
  { id: 'tree-overlook-w', kind: 'tree', x: -8.2, z: 17.0, rotY: 1.4, variant: 'autumn', scale: 0.9 },
  { id: 'tree-autumn-1', kind: 'tree', x: 20.4, z: 2.0, rotY: 0.9, variant: 'autumn', scale: 1.05 },
  { id: 'tree-autumn-2', kind: 'tree', x: -20.2, z: 6.8, rotY: 2.2, variant: 'autumn', scale: 0.9 },
  { id: 'tree-autumn-3', kind: 'tree', x: 10.2, z: 15.6, rotY: 0.3, variant: 'autumn', scale: 0.85 },
  { id: 'tree-willow-1', kind: 'tree', x: -16.2, z: 17.6, rotY: 0.5, variant: 'willow', scale: 1.0 },
  { id: 'tree-willow-2', kind: 'tree', x: 2.4, z: 10.9, rotY: 1.7, variant: 'willow', scale: 0.95 },
  { id: 'tree-willow-3', kind: 'tree', x: 9.0, z: 3.4, rotY: 2.4, variant: 'willow', scale: 0.9 },
  { id: 'tree-north-1', kind: 'tree', x: 6.4, z: -14.2, rotY: 0.8, variant: 'broadleaf', scale: 1.0 },
  { id: 'tree-north-2', kind: 'tree', x: -8.4, z: -13.4, rotY: 1.5, variant: 'broadleaf', scale: 1.05 },
  { id: 'tree-pine-1', kind: 'tree', x: 21.5, z: -9.0, rotY: 0.3, variant: 'pine', scale: 1.1 },
  { id: 'tree-pine-2', kind: 'tree', x: 25.5, z: -12.5, rotY: 1.2, variant: 'pine', scale: 1.25 },
  { id: 'tree-pine-3', kind: 'tree', x: 28.5, z: -14.5, rotY: 2.1, variant: 'pine', scale: 1.3 },
  { id: 'tree-pine-4', kind: 'tree', x: 17.2, z: -17.2, rotY: 0.6, variant: 'pine', scale: 1.15 },
  { id: 'tree-pine-5', kind: 'tree', x: -6.4, z: -16.4, rotY: 1.8, variant: 'pine', scale: 1.1 },
  { id: 'tree-pine-6', kind: 'tree', x: -10.6, z: -18.2, rotY: 0.9, variant: 'pine', scale: 1.2 },
  { id: 'tree-pine-7', kind: 'tree', x: -14.4, z: -15.2, rotY: 2.4, variant: 'pine', scale: 1.1 },
  { id: 'tree-pine-8', kind: 'tree', x: -22.2, z: -4.2, rotY: 0.2, variant: 'pine', scale: 1.15 },
  { id: 'tree-pine-9', kind: 'tree', x: -23.0, z: 6.2, rotY: 1.3, variant: 'pine', scale: 1.0 },
  { id: 'tree-pine-10', kind: 'tree', x: -20.4, z: -12.2, rotY: 2.7, variant: 'pine', scale: 1.2 },
  { id: 'tree-east-1', kind: 'tree', x: 20.4, z: -2.4, rotY: 0.5, variant: 'broadleaf', scale: 1.0 },
  { id: 'tree-east-2', kind: 'tree', x: 24.2, z: -8.6, rotY: 1.6, variant: 'pine', scale: 1.2 },
  { id: 'tree-hill-1', kind: 'tree', x: -16.5, z: -23.5, rotY: 0.4, variant: 'pine', scale: 1.35 },
  { id: 'tree-hill-2', kind: 'tree', x: -10.5, z: -27.5, rotY: 1.2, variant: 'broadleaf', scale: 1.15 },
  { id: 'tree-hill-3', kind: 'tree', x: -3.5, z: -25.5, rotY: 2.1, variant: 'pine', scale: 1.4 },
  { id: 'tree-hill-4', kind: 'tree', x: 3.5, z: -29.5, rotY: 0.8, variant: 'broadleaf', scale: 1.2 },
  { id: 'tree-hill-5', kind: 'tree', x: 10.5, z: -24.0, rotY: 1.7, variant: 'pine', scale: 1.3 },
  { id: 'tree-hill-6', kind: 'tree', x: 16.5, z: -28.5, rotY: 2.6, variant: 'broadleaf', scale: 1.15 },
  { id: 'tree-hill-7', kind: 'tree', x: -22.5, z: -19.5, rotY: 0.9, variant: 'pine', scale: 1.45 },
  { id: 'tree-hill-8', kind: 'tree', x: 22.5, z: -21.5, rotY: 1.4, variant: 'pine', scale: 1.35 },
  { id: 'tree-hill-9', kind: 'tree', x: -0.5, z: -35.5, rotY: 0.2, variant: 'pine', scale: 1.5 },
  { id: 'tree-hill-10', kind: 'tree', x: -8.5, z: -33.5, rotY: 1.9, variant: 'pine', scale: 1.4 },
  { id: 'tree-hill-11', kind: 'tree', x: 14.0, z: -34.0, rotY: 0.6, variant: 'pine', scale: 1.45 },
  { id: 'tree-hill-12', kind: 'tree', x: 26.5, z: -30.0, rotY: 2.3, variant: 'broadleaf', scale: 1.2 },
  { id: 'tree-east-3', kind: 'tree', x: 28.5, z: -4.0, rotY: 0.7, variant: 'broadleaf', scale: 1.15 },
  { id: 'tree-east-4', kind: 'tree', x: 46.5, z: 12.8, rotY: 1.8, variant: 'pine', scale: 1.3 },
  { id: 'tree-east-5', kind: 'tree', x: 24.5, z: 10.5, rotY: 2.5, variant: 'broadleaf', scale: 1.1 },
  { id: 'tree-east-6', kind: 'tree', x: 33.5, z: -14.5, rotY: 0.3, variant: 'pine', scale: 1.4 },
  { id: 'tree-west-1', kind: 'tree', x: -24.5, z: -8.0, rotY: 1.1, variant: 'pine', scale: 1.3 },
  { id: 'tree-west-2', kind: 'tree', x: -26.0, z: 2.0, rotY: 2.0, variant: 'broadleaf', scale: 1.1 },
  { id: 'tree-west-3', kind: 'tree', x: -25.0, z: 10.0, rotY: 0.5, variant: 'pine', scale: 1.25 },
];

TREES.push(...SANCTUARY_TREES);

export interface RockPlacement extends PlacedPiece {
  variant: 'small' | 'medium' | 'large';
  scale: number;
}

export const ROCKS: RockPlacement[] = [
  { id: 'rock-stream-1', kind: 'rock', x: 6.6, z: 2.4, rotY: 0.4, variant: 'medium', scale: 1.0 },
  { id: 'rock-stream-2', kind: 'rock', x: 2.9, z: 6.2, rotY: 1.2, variant: 'small', scale: 1.1 },
  { id: 'rock-stream-3', kind: 'rock', x: -2.4, z: 9.8, rotY: 2.0, variant: 'medium', scale: 0.95 },
  { id: 'rock-stream-4', kind: 'rock', x: -6.2, z: 13.2, rotY: 0.8, variant: 'small', scale: 1.2 },
  { id: 'rock-stream-5', kind: 'rock', x: 18.0, z: -3.0, rotY: 1.5, variant: 'medium', scale: 1.0 },
  { id: 'rock-stream-6', kind: 'rock', x: 19.0, z: -5.8, rotY: 0.3, variant: 'large', scale: 0.9 },
  { id: 'rock-cliff-1', kind: 'rock', x: -13.0, z: 14.2, rotY: 0.6, variant: 'large', scale: 1.0 },
  { id: 'rock-cliff-2', kind: 'rock', x: 5.2, z: 16.9, rotY: 1.9, variant: 'medium', scale: 1.1 },
  { id: 'rock-cliff-3', kind: 'rock', x: -16.5, z: 13.5, rotY: 2.5, variant: 'large', scale: 1.1 },
  { id: 'rock-hill-1', kind: 'rock', x: 21.4, z: -4.2, rotY: 0.9, variant: 'large', scale: 1.0 },
  { id: 'rock-hill-2', kind: 'rock', x: 25.6, z: -7.4, rotY: 1.4, variant: 'medium', scale: 1.2 },
  { id: 'rock-west-1', kind: 'rock', x: -22.6, z: 3.4, rotY: 0.2, variant: 'medium', scale: 1.0 },
  { id: 'rock-north-1', kind: 'rock', x: -5.0, z: -15.0, rotY: 2.2, variant: 'medium', scale: 1.0 },
  { id: 'rock-small-1', kind: 'rock', x: -9.2, z: 11.2, rotY: 0.7, variant: 'small', scale: 1.0 },
  { id: 'rock-small-2', kind: 'rock', x: 9.6, z: 11.8, rotY: 1.1, variant: 'small', scale: 1.1 },
  { id: 'rock-small-3', kind: 'rock', x: -18.6, z: 6.6, rotY: 2.3, variant: 'small', scale: 0.9 },
  { id: 'rock-small-4', kind: 'rock', x: 17.0, z: 1.6, rotY: 0.5, variant: 'small', scale: 1.0 },
  { id: 'rock-small-5', kind: 'rock', x: -3.0, z: 12.0, rotY: 1.7, variant: 'small', scale: 0.9 },
];

ROCKS.push(...SANCTUARY_ROCKS);

export const NPCS: NpcDef[] = [
  { id: 'elder', character: 'elder', name: 'Village Elder', x: -3.4, z: -2.2, facing: 'down', placeholder: true },
  { id: 'child', character: 'child', name: 'Village Child', x: -5.6, z: 2.8, facing: 'right', placeholder: true },
  { id: 'keeper', character: 'keeper', name: 'Innkeeper', x: 3.4, z: -6.0, facing: 'down', placeholder: true },
  { id: 'herald', character: 'herald', name: 'Bridge Herald', x: 7.4, z: 6.6, facing: 'left', placeholder: true },
  { id: 'stranger', character: 'stranger', name: 'Wandering Stranger', x: -12.4, z: 10.6, facing: 'right', placeholder: true },
];

export const PLAYER_START = { x: 1.4, z: 0.6, facing: 'down' as Facing };

export const HERO_SHOTS: HeroShot[] = [
  {
    id: 'approach',
    title: 'Origin Village',
    subtitle: 'Village Approach · Golden Hour',
    position: [20.0, 21.0, 44.0],
    target: [-4.0, 5.5, -5.0],
    fov: 34,
  },
  {
    id: 'green',
    title: 'The Village Green',
    subtitle: 'Bell, Well & Hearth',
    position: [11.5, 11.0, 17.0],
    target: [-1.5, 4.2, -2.8],
    fov: 38,
  },
  {
    id: 'windmill',
    title: 'Windmill & Stream',
    subtitle: 'Where the Water Meets the Clouds',
    position: [0.0, 12.5, 25.0],
    target: [-14.0, 5.5, 8.5],
    fov: 38,
  },
  {
    id: 'overlook',
    title: 'South Overlook',
    subtitle: 'The Cloud Sea & Gate Islet',
    position: [0.0, 9.0, 14.0],
    target: [-13.0, 3.0, 38.0],
    fov: 40,
  },
  SANCTUARY_HERO_SHOT,
];

export const INTERACTABLES: InteractableDef[] = [
  {
    id: 'plaque-elder',
    kind: 'plaque',
    label: 'Read the plaque',
    x: -6.4,
    z: -4.6,
    radius: 2.4,
    title: "Elder's House",
    body: "A carved plaque beside the door: this will introduce Adam's background and the story of Origin Village when the content pass arrives.",
    placeholder: true,
  },
  {
    id: 'bell',
    kind: 'bell',
    label: 'Ring the village bell',
    x: -2.2,
    z: 0.4,
    radius: 2.6,
    title: 'The Village Bell',
    body: 'The bell will ring at dusk to mark the Lantern Tide. Ring it now and a warm chime crosses the green.',
    placeholder: true,
  },
  {
    id: 'chest-overlook',
    kind: 'chest',
    label: 'Open the keepsake chest',
    x: -4.2,
    z: 15.0,
    radius: 2.2,
    title: 'Keepsake Chest',
    body: '"Traveler\'s Compass" — a small brass compass that always points toward the next story.',
    placeholder: true,
  },
  {
    id: 'signpost',
    kind: 'sign',
    label: 'Read the signpost',
    x: -0.6,
    z: 3.6,
    radius: 2.2,
    title: 'Signpost',
    body: '← Windmill & Overlook · ↑ Village Green · → Skill Sanctuary · ↖ Project Kingdom',
    placeholder: true,
  },
  {
    id: 'well',
    kind: 'well',
    label: 'Look into the well',
    x: -6.4,
    z: 3.6,
    radius: 2.6,
    title: 'The Old Well',
    body: 'The well reflects the sky and, on quiet evenings, a hint of the floating isles above.',
    placeholder: true,
  },
  {
    id: 'inn-sign',
    kind: 'plaque',
    label: 'Read the inn sign',
    x: 3.4,
    z: -6.2,
    radius: 2.6,
    title: "The Wayfarer's Rest",
    body: "The inn will host notes on Adam's experience and the people met along the way.",
    placeholder: true,
  },
  {
    id: 'windmill-plaque',
    kind: 'plaque',
    label: 'Read the windmill plaque',
    x: -13.6,
    z: 11.8,
    radius: 2.6,
    title: 'The Windmill',
    body: "The windmill keeps time for the village and will link to Adam's timeline in Journey Tower.",
    placeholder: true,
  },
  {
    id: 'npc-elder',
    kind: 'npc',
    label: 'Talk to the Village Elder',
    x: -3.4,
    z: -2.2,
    radius: 2.4,
    title: 'Village Elder',
    body: '"Welcome to Origin Village, traveler. Every path here tells a story — start with the green, then follow the stream to the overlook."',
    placeholder: true,
    npcId: 'elder',
  },
  {
    id: 'npc-child',
    kind: 'npc',
    label: 'Talk to the Village Child',
    x: -5.6,
    z: 2.8,
    radius: 2.2,
    title: 'Village Child',
    body: '"Did you see the windmill? Its sails turn even when the wind is shy. I think the lanterns whisper to it."',
    placeholder: true,
    npcId: 'child',
  },
];

export function groundY(x: number, z: number): number {
  return terrainHeight(x, z);
}

/** Height override for walkable structures (bridge deck, overlook deck). */
export function structureHeight(x: number, z: number): number | null {
  // bridge
  const dx = x - BRIDGE.x;
  const dz = z - BRIDGE.z;
  const lx = dx * Math.cos(BRIDGE.rotY) - dz * Math.sin(BRIDGE.rotY);
  const lz = dx * Math.sin(BRIDGE.rotY) + dz * Math.cos(BRIDGE.rotY);
  if (Math.abs(lx) <= 1.2 && Math.abs(lz) <= 3.35) {
    const t = Math.min(1, Math.abs(lz) / 3.3);
    return BRIDGE.y + 0.74 - 0.66 * t * t;
  }
  // overlook deck
  const ox = x - OVERLOOK.x;
  const oz = z - OVERLOOK.z;
  if (Math.abs(ox) <= 2.8 && Math.abs(oz) <= 1.7) {
    return terrainHeight(OVERLOOK.x, OVERLOOK.z) + 0.34;
  }
  // Skill Sanctuary stone stair + bridge
  const san = sanctuaryStructureHeight(x, z);
  if (san !== null) return san;
  // Project Kingdom gorge bridge, banner terrace and lookout
  const king = kingdomStructureHeight(x, z);
  if (king !== null) return king;
  return null;
}

export function walkHeight(x: number, z: number): number {
  const s = structureHeight(x, z);
  return s !== null ? s : terrainHeight(x, z);
}
