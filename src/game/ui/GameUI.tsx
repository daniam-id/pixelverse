'use client';

import { useEffect, useRef } from 'react';
import { useGameStore } from '@/game/state/store';
import { inputState } from '@/game/systems/input';
import { HERO_SHOTS } from '@/game/world/village/layout';
import type { QualityTier } from '@/game/systems/quality';
import './ui.css';
import { asset } from '@/content/paths';

export interface GameUIProps {
  muted: boolean;
  volume: number;
  reducedMotion: boolean;
  quality: QualityTier;
  audioUnlocked: boolean;
  onToggleMute: () => void;
  onUnlockAudio: () => void;
  onSelectShot: (id: string | null) => void;
  onCloseOverlay: () => void;
  onQualityChange: (q: QualityTier) => void;
  onVolumeChange: (v: number) => void;
  onReducedMotionChange: (v: boolean) => void;
  onInteract: () => void;
}

function SpeakerIcon({ muted }: { muted: boolean }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" shapeRendering="crispEdges">
      <rect x="2" y="6" width="2" height="4" fill="currentColor" />
      <rect x="4" y="4" width="2" height="8" fill="currentColor" />
      <rect x="6" y="2" width="2" height="12" fill="currentColor" />
      {muted ? (
        <>
          <rect x="10" y="4" width="1" height="1" fill="#e2703a" />
          <rect x="11" y="5" width="1" height="1" fill="#e2703a" />
          <rect x="12" y="6" width="1" height="1" fill="#e2703a" />
          <rect x="13" y="7" width="1" height="1" fill="#e2703a" />
          <rect x="14" y="8" width="1" height="1" fill="#e2703a" />
          <rect x="10" y="11" width="1" height="1" fill="#e2703a" />
          <rect x="11" y="10" width="1" height="1" fill="#e2703a" />
          <rect x="12" y="9" width="1" height="1" fill="#e2703a" />
          <rect x="13" y="8" width="1" height="1" fill="#e2703a" />
          <rect x="14" y="7" width="1" height="1" fill="#e2703a" />
        </>
      ) : (
        <>
          <rect x="10" y="5" width="1" height="6" fill="currentColor" />
          <rect x="12" y="3" width="1" height="10" fill="currentColor" />
          <rect x="14" y="1" width="1" height="14" fill="currentColor" />
        </>
      )}
    </svg>
  );
}

function HelpIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" shapeRendering="crispEdges">
      <rect x="5" y="2" width="6" height="2" fill="currentColor" />
      <rect x="4" y="4" width="2" height="2" fill="currentColor" />
      <rect x="10" y="4" width="2" height="2" fill="currentColor" />
      <rect x="10" y="6" width="2" height="2" fill="currentColor" />
      <rect x="8" y="8" width="2" height="2" fill="currentColor" />
      <rect x="8" y="12" width="2" height="2" fill="currentColor" />
      <rect x="6" y="4" width="4" height="2" fill="currentColor" />
    </svg>
  );
}

function AtlasIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" shapeRendering="crispEdges">
      <rect x="2" y="3" width="5" height="10" fill="currentColor" />
      <rect x="9" y="3" width="5" height="10" fill="currentColor" />
      <rect x="7" y="4" width="2" height="9" fill="#f2c14e" />
      <rect x="3" y="4" width="3" height="1" fill="#1b1f3b" />
      <rect x="3" y="6" width="3" height="1" fill="#1b1f3b" />
      <rect x="3" y="8" width="3" height="1" fill="#1b1f3b" />
      <rect x="10" y="4" width="3" height="1" fill="#1b1f3b" />
      <rect x="10" y="6" width="3" height="1" fill="#1b1f3b" />
      <rect x="10" y="8" width="3" height="1" fill="#1b1f3b" />
      <rect x="6" y="1" width="4" height="2" fill="#f2c14e" />
    </svg>
  );
}

function Joystick() {
  const baseRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const activeId = useRef<number | null>(null);

  const update = (clientX: number, clientY: number) => {
    const base = baseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const max = rect.width * 0.34;
    const len = Math.hypot(dx, dy);
    if (len > max) {
      dx = (dx / len) * max;
      dy = (dy / len) * max;
    }
    inputState.joystickX = dx / max;
    inputState.joystickY = dy / max;
    inputState.joystickActive = true;
    if (knobRef.current) knobRef.current.style.transform = `translate(${dx}px, ${dy}px)`;
  };

  const end = () => {
    activeId.current = null;
    inputState.joystickX = 0;
    inputState.joystickY = 0;
    inputState.joystickActive = false;
    if (knobRef.current) knobRef.current.style.transform = 'translate(0px, 0px)';
  };

  return (
    <div
      ref={baseRef}
      className="pv-joystick"
      aria-label="Movement joystick"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture?.(e.pointerId);
        activeId.current = e.pointerId;
        update(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (activeId.current === e.pointerId) update(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (activeId.current === e.pointerId) end();
      }}
      onPointerCancel={end}
    >
      <div ref={knobRef} className="pv-joystick-knob" />
    </div>
  );
}

export function GameUI({
  muted,
  volume,
  reducedMotion,
  quality,
  audioUnlocked,
  onToggleMute,
  onUnlockAudio,
  onSelectShot,
  onCloseOverlay,
  onQualityChange,
  onVolumeChange,
  onReducedMotionChange,
  onInteract,
}: GameUIProps) {
  const prompt = useGameStore((s) => s.prompt);
  const dialogue = useGameStore((s) => s.dialogue);
  const toast = useGameStore((s) => s.toast);
  const helpOpen = useGameStore((s) => s.helpOpen);
  const atlasOpen = useGameStore((s) => s.atlasOpen);
  const heroShot = useGameStore((s) => s.heroShot);
  const district = useGameStore((s) => s.district);
  const sanctuaryView = district === 'sanctuary' || heroShot === 'sanctuary';
  const hudVisible = useGameStore((s) => s.hudVisible);
  const closeDialogue = useGameStore((s) => s.closeDialogue);
  const clearToast = useGameStore((s) => s.clearToast);
  const setHelpOpen = useGameStore((s) => s.setHelpOpen);
  const setAtlasOpen = useGameStore((s) => s.setAtlasOpen);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => clearToast(), 3400);
    return () => window.clearTimeout(t);
  }, [toast, clearToast]);

  if (!hudVisible) return null;

  return (
    <div className="pv-ui" data-testid="pixelverse-ui">
      <div className="pv-hud-top">
        <div className="pv-loc">
          <div className="pv-loc-mark" aria-hidden="true">
            <img src={asset('/assets/ui/mark.svg')} alt="" width={26} height={26} />
          </div>
          <div>
            <div className="pv-loc-title">{sanctuaryView ? 'Skill Sanctuary' : 'Origin Village'}</div>
            <div className="pv-loc-sub">{sanctuaryView ? 'Where the Runes Wake' : 'A Village Above the Clouds'}</div>
          </div>
        </div>
        <div className="pv-actions">
          <button
            type="button"
            className="pv-icon-btn"
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            aria-pressed={muted}
            title={muted ? 'Unmute (M)' : 'Mute'}
            onClick={() => {
              onUnlockAudio();
              onToggleMute();
            }}
          >
            <SpeakerIcon muted={muted} />
          </button>
          <button
            type="button"
            className="pv-icon-btn"
            aria-label="Open help and settings"
            title="Help & settings (H)"
            onClick={() => {
              onUnlockAudio();
              setHelpOpen(true);
            }}
          >
            <HelpIcon />
          </button>
          <button
            type="button"
            className="pv-icon-btn"
            aria-label="Open Atlas (Milestone 2 placeholder)"
            title="Atlas (M) — Milestone 2 placeholder"
            onClick={() => {
              onUnlockAudio();
              setAtlasOpen(true);
            }}
          >
            <AtlasIcon />
          </button>
        </div>
      </div>

      {toast && (
        <div className="pv-toast" role="status" data-testid="pv-toast">
          {toast.text}
          {toast.tag && <span className="pv-toast-tag">{toast.tag}</span>}
        </div>
      )}

      {prompt && !dialogue && !helpOpen && !atlasOpen && (
        <div className="pv-prompt" data-testid="pv-prompt">
          <kbd className="pv-prompt-key">E</kbd>
          <span className="pv-prompt-touch" aria-hidden="true">
            Tap USE
          </span>
          <span>{prompt.label}</span>
        </div>
      )}

      {!dialogue && !helpOpen && !atlasOpen && heroShot === null && (
        <div className="pv-hint" aria-hidden="true">
          <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> move · <kbd>Shift</kbd> sprint · click to walk
          <br />
          <kbd>E</kbd> interact · <kbd>Q</kbd>/<kbd>R</kbd> orbit · wheel zoom · <kbd>H</kbd> help
        </div>
      )}

      {!dialogue && !helpOpen && !atlasOpen && heroShot === null && (
        <div className="pv-shots">
          <div className="pv-shots-label">Camera · Hero Shots</div>
          <div className="pv-shots-row" role="group" aria-label="Hero camera shots">
            <button type="button" className="pv-shot-btn" aria-pressed={heroShot === null} onClick={() => onSelectShot(null)}>
              Follow
            </button>
            {HERO_SHOTS.map((s) => (
              <button
                key={s.id}
                type="button"
                className="pv-shot-btn"
                aria-pressed={heroShot === s.id}
                onClick={() => {
                  onUnlockAudio();
                  onSelectShot(s.id);
                }}
              >
                {s.id === 'approach' ? 'Approach' : s.id === 'green' ? 'Green' : s.id === 'windmill' ? 'Windmill' : s.id === 'overlook' ? 'Overlook' : 'Sanctuary'}
              </button>
            ))}
          </div>
        </div>
      )}

      {dialogue && (
        <div className="pv-dialogue" role="dialog" aria-modal="false" aria-label={dialogue.title} data-testid="pv-dialogue">
          <div className="pv-dialogue-head">
            <div className="pv-dialogue-title">{dialogue.title}</div>
          </div>
          <p className="pv-dialogue-body">{dialogue.body}</p>
          <div className="pv-dialogue-foot">
            {dialogue.placeholder && <span className="pv-dialogue-placeholder">Placeholder content</span>}
            <button
              type="button"
              className="pv-dialogue-close"
              onClick={() => {
                onUnlockAudio();
                closeDialogue();
              }}
            >
              Close <kbd>E</kbd>
            </button>
          </div>
        </div>
      )}

      {helpOpen && (
        <div className="pv-overlay" role="dialog" aria-modal="true" aria-label="Help and settings" data-testid="pv-help">
          <div className="pv-panel">
            <button type="button" className="pv-panel-close" aria-label="Close help" onClick={() => setHelpOpen(false)}>
              ✕
            </button>
            <div className="pv-panel-kicker">PIXELVERSE · Milestone 1</div>
            <h2>Help &amp; Settings</h2>
            <p>Explore Origin Village and follow the stone stair up the east cliff to the Skill Sanctuary, where six runes wake a constellation. Every character, plaque and keepsake here is a clearly labeled placeholder.</p>
            <div className="pv-help-grid">
              <div>
                <span>Move</span>
                <span>
                  <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> / arrows
                </span>
              </div>
              <div>
                <span>Sprint</span>
                <span>
                  <kbd>Shift</kbd>
                </span>
              </div>
              <div>
                <span>Walk to point</span>
                <span>Click / tap ground</span>
              </div>
              <div>
                <span>Interact</span>
                <span>
                  <kbd>E</kbd> / <kbd>Space</kbd>
                </span>
              </div>
              <div>
                <span>Orbit camera</span>
                <span>
                  <kbd>Q</kbd> / <kbd>R</kbd> · right-drag
                </span>
              </div>
              <div>
                <span>Zoom</span>
                <span>Wheel · pinch · <kbd>+</kbd>/<kbd>-</kbd></span>
              </div>
              <div>
                <span>Atlas (placeholder)</span>
                <span>
                  <kbd>M</kbd>
                </span>
              </div>
              <div>
                <span>Close panels</span>
                <span>
                  <kbd>Esc</kbd>
                </span>
              </div>
            </div>
            <div className="pv-settings">
              <label className="pv-setting">
                <span>Quality</span>
                <select
                  value={quality}
                  onChange={(e) => {
                    onUnlockAudio();
                    onQualityChange(e.target.value as QualityTier);
                  }}
                >
                  <option value="high">High — full post-processing</option>
                  <option value="medium">Medium — lighter post</option>
                  <option value="low">Low — mobile / software</option>
                </select>
              </label>
              <label className="pv-setting">
                <span>Volume</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={volume}
                  aria-label="Volume"
                  onChange={(e) => {
                    onUnlockAudio();
                    onVolumeChange(Number(e.target.value));
                  }}
                />
              </label>
              <label className="pv-setting">
                <span>Reduced motion</span>
                <input type="checkbox" checked={reducedMotion} onChange={(e) => onReducedMotionChange(e.target.checked)} />
              </label>
              <div className="pv-setting">
                <span>Audio</span>
                <span style={{ fontWeight: 500 }}>{audioUnlocked ? (muted ? 'Muted' : 'On') : 'Tap to enable sound'}</span>
              </div>
            </div>
            <div className="pv-panel-note">
              Milestone 1 benchmark: the world, characters, dialogue and audio are original placeholders built to validate the visual identity. The Atlas, Skill Sanctuary and Adam&apos;s real story content arrive in later milestones.
            </div>
          </div>
        </div>
      )}

      {atlasOpen && (
        <div className="pv-overlay" role="dialog" aria-modal="true" aria-label="Atlas placeholder" data-testid="pv-atlas">
          <div className="pv-panel">
            <button type="button" className="pv-panel-close" aria-label="Close Atlas" onClick={() => setAtlasOpen(false)}>
              ✕
            </button>
            <div className="pv-panel-kicker">Coming in Milestone 2</div>
            <h2>The Atlas</h2>
            <p>
              The Atlas will be the living map of PIXELVERSE — every island, skill and story you unlock, drawn in the same hand-inked cartography as the world itself.
            </p>
            <p>
              For Milestone 1 it is a clearly labeled placeholder. The Origin Village benchmark scene is the only region available while the visual identity is being reviewed.
            </p>
            <div className="pv-panel-note">Placeholder: the Atlas, Skill Sanctuary and all real content are intentionally out of scope for Milestone 1.</div>
          </div>
        </div>
      )}

      {!dialogue && !helpOpen && !atlasOpen && heroShot === null && (
        <>
          <Joystick />
          <button
            type="button"
            className="pv-mobile-interact"
            aria-label="Interact"
            onPointerDown={(e) => {
              e.preventDefault();
              onUnlockAudio();
              inputState.interactQueued = true;
              onInteract();
            }}
          >
            USE
          </button>
        </>
      )}
    </div>
  );
}

export function LoadingScreen({ visible, note }: { visible: boolean; note?: string }) {
  if (!visible) return null;
  return (
    <div className="pv-loading-screen" role="status" aria-busy="true" data-testid="pv-loading">
      <div className="pv-loading-inner">
        <img className="pv-loading-logo" src={asset('/assets/ui/wordmark.svg')} alt="PIXELVERSE" width={710} height={168} />
        <div className="pv-loading-sub">Every Adventure Tells a Story</div>
        <div className="pv-loading-bar">
          <span />
        </div>
        <div className="pv-loading-note">{note ?? 'Painting Origin Village at golden hour…'}</div>
      </div>
    </div>
  );
}
