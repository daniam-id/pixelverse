import { expect, type Page } from '@playwright/test';
import { appHref } from './basePath';

export interface PixelverseStats {
  calls: number;
  mainCalls: number;
  casters: number;
  triangles: number;
  points: number;
  textures: number;
  geometries: number;
  frameMs: { avg: number; p95: number; max: number; samples: number };
  fps: number;
  quality: 'high' | 'medium' | 'low';
  player: { x: number; y: number; z: number; speed: number; moving: boolean };
  camera: { x: number; y: number; z: number; yaw: number; pitch: number; distance: number };
  heroShot: string | null;
  loadMs: number;
  sceneChildren: number;
}

export interface PixelverseState {
  dialogue: { title: string; body: string; placeholder?: boolean; npcId?: string } | null;
  prompt: { id: string; label: string } | null;
  chestOpened: boolean;
  bellRung: boolean;
  runesLit: string[];
  sanctuaryWoken: boolean;
  district: 'village' | 'sanctuary' | 'stair' | 'bridge' | 'kingdom';
  bannerGustCount: number;
  kingdomEntered: boolean;
  focus: boolean;
  project: string | null;
  projectPulse: number;
  quality: string;
  reducedMotion: boolean;
  muted: boolean;
  volume: number;
  heroShot: string | null;
  toast: { id: number; text: string } | null;
  audioUnlocked: boolean;
}

export interface PixelverseApi {
  ready: boolean;
  version: string;
  setShot(id: string | null): void;
  teleport(x: number, z: number): void;
  interact(): void;
  setClock?(clock: number | string): void;
  setCamera?(yaw?: number, dist?: number): void;
  openJournal?(tab?: string): void;
  closeJournal?(): void;
  stats(): PixelverseStats;
  getState(): PixelverseState;
  treeOcclusion?(): { blocked: string[]; minHide: number; camDist: number } | null;
  audioState(): { unlocked: boolean; muted: boolean; volume: number; theme: string; nightMix?: number } | null;
  frameTimes: number[];
}

declare global {
  interface Window {
    __pixelverse?: PixelverseApi;
  }
}

export async function boot(page: Page, query: string): Promise<string[]> {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(String(err)));
  await page.goto(appHref(`/?${query}`), { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__pixelverse?.ready === true, null, { timeout: 120_000 });
  return errors;
}

export async function stats(page: Page): Promise<PixelverseStats> {
  return page.evaluate(() => window.__pixelverse!.stats());
}

export async function state(page: Page): Promise<PixelverseState> {
  return page.evaluate(() => window.__pixelverse!.getState());
}

export async function teleport(page: Page, x: number, z: number): Promise<void> {
  await page.evaluate(([px, pz]) => window.__pixelverse!.teleport(px, pz), [x, z] as const);
}

export async function waitForPrompt(page: Page, id: string): Promise<void> {
  await page.waitForFunction((pid) => window.__pixelverse?.getState().prompt?.id === pid, id, { timeout: 30_000 });
}

export async function waitForPlayer(page: Page, predicate: (p: PixelverseStats['player']) => boolean, timeout = 30_000): Promise<void> {
  await page.waitForFunction((src) => {
    const fn = new Function('p', `return (${src})(p);`) as (p: PixelverseStats['player']) => boolean;
    return fn(window.__pixelverse!.stats().player);
  }, predicate.toString(), { timeout });
}

export async function expectNoErrors(errors: string[]): Promise<void> {
  expect(errors, `console errors: ${errors.join(' | ')}`).toEqual([]);
}
