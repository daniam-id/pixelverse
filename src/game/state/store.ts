import { create } from 'zustand';
import type { QualityTier } from '@/game/systems/quality';

export interface DialogueState {
  title: string;
  body: string;
  placeholder?: boolean;
  npcId?: string;
}

export interface PromptState {
  id: string;
  label: string;
}

export interface ToastState {
  id: number;
  text: string;
  tag?: string;
}

export interface GameStore {
  phase: 'loading' | 'ready';
  quality: QualityTier;
  qualityOverride: QualityTier | null;
  muted: boolean;
  volume: number;
  reducedMotion: boolean;
  dialogue: DialogueState | null;
  prompt: PromptState | null;
  toast: ToastState | null;
  helpOpen: boolean;
  atlasOpen: boolean;
  heroShot: string | null;
  hudVisible: boolean;
  chestOpened: boolean;
  bellRung: boolean;
  runesLit: string[];
  sanctuaryWoken: boolean;
  district: 'village' | 'sanctuary';
  audioUnlocked: boolean;
  loadMs: number;
  setPhase: (p: 'loading' | 'ready') => void;
  setQuality: (q: QualityTier, override?: boolean) => void;
  setMuted: (m: boolean) => void;
  setVolume: (v: number) => void;
  setReducedMotion: (r: boolean) => void;
  openDialogue: (d: DialogueState) => void;
  closeDialogue: () => void;
  setPrompt: (p: PromptState | null) => void;
  showToast: (text: string, tag?: string) => void;
  clearToast: () => void;
  setHelpOpen: (open: boolean) => void;
  setAtlasOpen: (open: boolean) => void;
  setHeroShot: (id: string | null) => void;
  setHudVisible: (v: boolean) => void;
  setChestOpened: (v: boolean) => void;
  setBellRung: (v: boolean) => void;
  lightRune: (id: string) => void;
  setSanctuaryWoken: (v: boolean) => void;
  setDistrict: (d: 'village' | 'sanctuary') => void;
  setAudioUnlocked: (v: boolean) => void;
  setLoadMs: (ms: number) => void;
}

let toastCounter = 1;

export const useGameStore = create<GameStore>((set) => ({
  phase: 'loading',
  quality: 'high',
  qualityOverride: null,
  muted: false,
  volume: 0.7,
  reducedMotion: false,
  dialogue: null,
  prompt: null,
  toast: null,
  helpOpen: false,
  atlasOpen: false,
  heroShot: null,
  hudVisible: true,
  chestOpened: false,
  bellRung: false,
  runesLit: [],
  sanctuaryWoken: false,
  district: 'village',
  audioUnlocked: false,
  loadMs: 0,
  setPhase: (phase) => set({ phase }),
  setQuality: (quality, override = false) => set(override ? { quality, qualityOverride: quality } : { quality }),
  setMuted: (muted) => set({ muted }),
  setVolume: (volume) => set({ volume: Math.max(0, Math.min(1, volume)) }),
  setReducedMotion: (reducedMotion) => set({ reducedMotion }),
  openDialogue: (dialogue) => set({ dialogue }),
  closeDialogue: () => set({ dialogue: null }),
  setPrompt: (prompt) => set({ prompt }),
  showToast: (text, tag) => set({ toast: { id: toastCounter++, text, tag } }),
  clearToast: () => set({ toast: null }),
  setHelpOpen: (helpOpen) => set({ helpOpen }),
  setAtlasOpen: (atlasOpen) => set({ atlasOpen }),
  setHeroShot: (heroShot) => set({ heroShot }),
  setHudVisible: (hudVisible) => set({ hudVisible }),
  setChestOpened: (chestOpened) => set({ chestOpened }),
  setBellRung: (bellRung) => set({ bellRung }),
  lightRune: (id) => set((s) => (s.runesLit.includes(id) ? s : { runesLit: [...s.runesLit, id] })),
  setSanctuaryWoken: (sanctuaryWoken) => set({ sanctuaryWoken }),
  setDistrict: (district) => set({ district }),
  setAudioUnlocked: (audioUnlocked) => set({ audioUnlocked }),
  setLoadMs: (loadMs) => set({ loadMs }),
}));
