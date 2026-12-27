'use client';

import { useEffect, useState } from 'react';
import { v2Runtime, v2Subscribe, v2Dialogue } from '@/game/v2/state';
import '@/game/ui/ui.css';
import './v3.css';

export interface V3HUDProps {
  onInteract: () => void;
  onToggleHero: () => void;
  onToggleMute: () => void;
}

export function V3HUD({ onInteract, onToggleHero, onToggleMute }: V3HUDProps) {
  const [, force] = useState(0);
  const [now, setNow] = useState(() => performance.now() / 1000);
  useEffect(() => v2Subscribe(() => force((n) => n + 1)), []);
  useEffect(() => {
    const id = window.setInterval(() => setNow(performance.now() / 1000), 120);
    return () => window.clearInterval(id);
  }, []);
  const rt = v2Runtime;
  const toastVisible = rt.toast && now - rt.toastAt < 3.4;
  const dialogue = rt.dialogue;
  if (!rt.hud) return null;

  return (
    <div className="pv-ui v3-ui" data-testid="pixelverse-ui">
      <div className="pv-hud-top">
        <div className="v3-top-left">
          <div className="pv-loc">
            <div className="pv-loc-mark" aria-hidden="true">
              <img src="/assets/ui/mark.svg" alt="" width={26} height={26} />
            </div>
            <div>
              <div className="pv-loc-title">Origin Village</div>
              <div className="pv-loc-sub">A Village Above the Clouds</div>
            </div>
          </div>
          <div className="v3-badge" data-testid="v3-badge">
            <span className="v3-badge-code">M1-V3</span>
            <span className="v3-badge-name">Art-First HD-2D Hybrid</span>
            <span className="v3-badge-sub">Handcrafted 3D set · painted plates · pixel-art characters</span>
          </div>
        </div>
        <div className="pv-actions">
          <button
            type="button"
            className="pv-icon-btn v3-text-btn"
            aria-pressed={rt.hero}
            title="Toggle benchmark framing"
            onClick={onToggleHero}
          >
            {rt.hero ? 'Play view' : 'Benchmark view'}
          </button>
          <button
            type="button"
            className="pv-icon-btn v3-text-btn"
            aria-label={rt.muted ? 'Unmute sound' : 'Mute sound'}
            aria-pressed={rt.muted}
            onClick={onToggleMute}
          >
            {rt.muted ? 'Sound off' : 'Sound on'}
          </button>
          <a className="pv-icon-btn v3-text-btn" href="/v2/" title="Compare with the M1-V2 experiments">
            Compare
          </a>
        </div>
      </div>

      {toastVisible && (
        <div className="pv-toast" role="status" data-testid="pv-toast">
          {rt.toast}
        </div>
      )}

      {rt.prompt && !dialogue && (
        <div className="pv-prompt" data-testid="pv-prompt">
          <kbd className="pv-prompt-key">E</kbd>
          <span className="pv-prompt-touch" aria-hidden="true">
            Tap USE
          </span>
          <span>{rt.prompt}</span>
        </div>
      )}

      {!dialogue && !rt.hero && (
        <div className="pv-hint" aria-hidden="true">
          <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> move · <kbd>Shift</kbd> sprint · click to walk
          <br />
          <kbd>E</kbd> interact · drag orbit · wheel zoom
        </div>
      )}

      {dialogue && (
        <div className="pv-dialogue" role="dialog" aria-modal="false" aria-label={dialogue.title} data-testid="pv-dialogue">
          <div className="pv-dialogue-head">
            <div className="pv-dialogue-title">{dialogue.title}</div>
          </div>
          <p className="pv-dialogue-body">{dialogue.body}</p>
          <div className="pv-dialogue-foot">
            <button type="button" className="pv-dialogue-close" onClick={() => v2Dialogue(null)}>
              Close <kbd>E</kbd>
            </button>
          </div>
        </div>
      )}

      {!dialogue && !rt.hero && (
        <button type="button" className="pv-mobile-interact" aria-label="Interact" onPointerDown={(e) => { e.preventDefault(); onInteract(); }}>
          USE
        </button>
      )}
    </div>
  );
}

export function V3Loading({ visible, note }: { visible: boolean; note?: string }) {
  if (!visible) return null;
  return (
    <div className="pv-loading-screen" role="status" aria-busy="true" data-testid="pv-loading">
      <div className="pv-loading-inner">
        <img className="pv-loading-logo" src="/assets/ui/wordmark.svg" alt="PIXELVERSE" width={710} height={168} />
        <div className="pv-loading-sub">Every Adventure Tells a Story</div>
        <div className="pv-loading-bar">
          <span />
        </div>
        <div className="pv-loading-note">{note ?? 'Painting Origin Village at golden hour…'}</div>
      </div>
    </div>
  );
}
