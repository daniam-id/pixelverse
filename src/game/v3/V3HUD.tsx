'use client';

import { useEffect, useRef, useState } from 'react';
import { v2Runtime, v2Subscribe, v2Dialogue } from '@/game/v2/state';
import '@/game/ui/ui.css';
import './v3.css';

export interface V3HUDProps {
  onInteract: () => void;
  onToggleHero: () => void;
  onToggleMute: () => void;
}

function V3PerfOverlay() {
  const [, force] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => force((n) => n + 1), 250);
    return () => window.clearInterval(id);
  }, []);
  const rt = v2Runtime;
  const times = rt.frameTimes.slice(-120);
  const sorted = [...times].sort((a, b) => a - b);
  const avg = times.length ? times.reduce((a, b) => a + b, 0) / times.length : 0;
  const p95 = sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] : 0;
  const fps = avg > 0 ? 1000 / avg : 0;
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio : 1;
  const vw = typeof window !== 'undefined' ? window.innerWidth : 0;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 0;
  const cv = typeof document !== 'undefined' ? (document.querySelector('.v3-stage canvas') as HTMLCanvasElement | null) : null;
  const res = cv ? `${cv.width}×${cv.height}` : '—';
  return (
    <div className="v3-perf" data-testid="v3-perf" role="status">
      <div className="v3-perf-title">M2-V3.3 perf · {rt.quality} tier · {rt.heroShot ?? 'play'}</div>
      <div className="v3-perf-row"><b>{fps.toFixed(1)}</b> fps · avg {avg.toFixed(1)} ms · p95 {p95.toFixed(1)} ms</div>
      <div className="v3-perf-row">calls {rt.calls} · tris {rt.triangles.toLocaleString()} · tex {rt.textures} · geo {rt.geometries}</div>
      <div className="v3-perf-row">{vw}×{vh} @{dpr}x · render {res}</div>
      <div className="v3-perf-hint">Screenshot this panel and send it with your device name.</div>
    </div>
  );
}

function perfEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('perf') === '1';
}

export function V3HUD({ onInteract, onToggleHero, onToggleMute }: V3HUDProps) {
  const [, force] = useState(0);
  const [now, setNow] = useState(() => performance.now() / 1000);
  const [perf] = useState(perfEnabled);
  useEffect(() => v2Subscribe(() => force((n) => n + 1)), []);
  useEffect(() => {
    const id = window.setInterval(() => setNow(performance.now() / 1000), 120);
    return () => window.clearInterval(id);
  }, []);
  const rt = v2Runtime;
  const toastVisible = rt.toast && now - rt.toastAt < 3.4;
  const dialogue = rt.dialogue;
  const sanctuary = rt.heroShot === 'sanctuary' || (rt.heroShot === null && rt.district === 'sanctuary');
  const viewLabel = rt.heroShot === null ? 'View: Play' : rt.heroShot === 'green' ? 'View: Benchmark' : 'View: Sanctuary';
  const openedAt = useRef(0);
  useEffect(() => {
    if (dialogue) openedAt.current = performance.now();
  }, [dialogue]);
  if (!rt.hud) return perf ? <V3PerfOverlay /> : null;

  return (
    <div className="pv-ui v3-ui" data-testid="pixelverse-ui" data-sanctuary={sanctuary ? 'true' : 'false'}>
      <div className="pv-hud-top">
        <div className="v3-top-left">
          <div className="pv-loc">
            <div className="pv-loc-mark" aria-hidden="true">
              <img src="/assets/ui/mark.svg" alt="" width={26} height={26} />
            </div>
            <div>
              <div className="pv-loc-title">{sanctuary ? 'Skill Sanctuary' : 'Origin Village'}</div>
              <div className="pv-loc-sub">{sanctuary ? 'Where the Runes Wake' : 'A Village Above the Clouds'}</div>
            </div>
          </div>
          <div className="v3-badge" data-testid="v3-badge">
            <span className="v3-badge-code">M2-V3.3</span>
            <span className="v3-badge-name">{sanctuary ? 'Skill Sanctuary · HD-2D Hybrid' : 'Origin Village · HD-2D Hybrid'}</span>
            <span className="v3-badge-sub">{sanctuary ? 'Art-first hybrid · runes · constellation' : 'Art-first hybrid · bell · bridge'}</span>
          </div>
          {sanctuary && (
            <div className="v3-runes" data-testid="v3-runes">
              Runes <span className="v3-runes-n">{rt.runesLit.length}</span> / 6{rt.sanctuaryWoken ? ' · Woken' : ''}
            </div>
          )}
        </div>
        <div className="pv-actions">
          <button
            type="button"
            className="pv-icon-btn v3-text-btn"
            aria-pressed={rt.heroShot !== null}
            title="Cycle view: play · benchmark · sanctuary"
            onClick={onToggleHero}
          >
            {viewLabel}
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
          <a className="pv-icon-btn v3-text-btn v3-compare" href="/v2/" title="Compare with the M1-V2 experiments">
            Compare
          </a>
        </div>
      </div>

      {toastVisible && (
        <div className="pv-toast" role="status" data-testid="pv-toast">
          {rt.toast}
        </div>
      )}

      {rt.prompt && !dialogue && !rt.hero && (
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
            <button
              type="button"
              className="pv-dialogue-close"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => {
                if (performance.now() - openedAt.current < 350) return;
                v2Dialogue(null);
              }}
            >
              Close <kbd>E</kbd>
            </button>
          </div>
        </div>
      )}

      {!dialogue && !rt.hero && (
        <div className="v3-touch-hint" aria-hidden="true">
          Tap the ground to walk · Tap USE to interact
        </div>
      )}
      {!dialogue && !rt.hero && (
        <button type="button" className="pv-mobile-interact" aria-label="Interact" onPointerDown={(e) => { e.preventDefault(); onInteract(); }}>
          USE
        </button>
      )}
      {perf && <V3PerfOverlay />}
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
