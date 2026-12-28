'use client';

import { useEffect, useRef, useState } from 'react';
import { v2Runtime, v2Subscribe, v2CloseDialogue } from '@/game/v2/state';
import { v2Input } from '@/game/v2/input';
import { DEMO_NOTE, getProject } from '@/content/projects';
import { PHASE_LABEL, dayState } from './dayNight';
import '@/game/ui/ui.css';
import './v3.css';
import { asset } from '@/content/paths';

type V3District = 'village' | 'sanctuary' | 'stair' | 'bridge' | 'kingdom';

const PLACES: Record<V3District, { title: string; sub: string; badge: string }> = {
  village: { title: 'Origin Village', sub: 'A Village Above the Clouds', badge: 'Art-first hybrid · bell · bridge' },
  sanctuary: { title: 'Skill Sanctuary', sub: 'Where the Runes Wake', badge: 'Art-first hybrid · runes · constellation' },
  stair: { title: 'The Cliff Stair', sub: 'The Way to the Sanctuary', badge: 'Art-first hybrid · cliff stair' },
  bridge: { title: 'The Gorge Bridge', sub: 'The Road to the Project Kingdom', badge: 'Art-first hybrid · gorge bridge' },
  kingdom: { title: 'Project Kingdom', sub: 'Where Projects Take Shape', badge: 'Art-first hybrid · banner wind · pavilions' },
};

export interface V3HUDProps {
  onInteract: () => void;
  onToggleHero: () => void;
  onToggleMute: () => void;
  onProjectAction: () => void;
  onCloseProject: () => void;
  onOpenAtlas: () => void;
  onOpenHelp: () => void;
  onOpenJournal: () => void;
  /** Keepsakes and discoveries found since the Journal was last opened. */
  journalNew: number;
}

const HINTS_KEY = 'pv-hints-seen';

function hintsWanted(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(HINTS_KEY) !== '1';
  } catch {
    return true;
  }
}

/** Pavilion inspection: the project presentation system (overview, problem, solution, stack, outcomes, media, links). */
function V3ProjectPanel({ id, onAction, onClose }: { id: string; onAction: () => void; onClose: () => void }) {
  const project = getProject(id);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
    return () => {
      document.querySelector<HTMLElement>('.v3-stage canvas')?.focus();
    };
  }, []);
  if (!project) return null;
  return (
    <div className="v3-project" role="dialog" aria-modal="false" aria-label={`${project.order} — ${project.name}`} data-testid="pv-project">
      <div className="v3-project-head">
        <div>
          <div className="v3-project-order">{project.order} · {project.kind}</div>
          <h2 className="v3-project-name">{project.name}</h2>
        </div>
        <button type="button" className="v3-project-close" ref={closeRef} aria-keyshortcuts="Escape" data-testid="pv-project-close" onPointerDown={(e) => e.stopPropagation()} onClick={onClose}>
          Close <kbd>Esc</kbd>
        </button>
      </div>
      <p className="v3-project-tagline">{project.tagline}</p>
      {project.demonstration && (
        <div className="v3-project-demo" data-testid="pv-project-demo">
          <span className="v3-chip">Demonstration case study</span>
          <span>{DEMO_NOTE}</span>
        </div>
      )}
      <div className="v3-project-body" role="region" aria-label="Project details" tabIndex={0}>
        <section data-section="overview">
          <h3>Overview</h3>
          <p>{project.overview}</p>
        </section>
        <section data-section="problem">
          <h3>Problem</h3>
          <p>{project.problem}</p>
        </section>
        <section data-section="solution">
          <h3>Solution</h3>
          <p>{project.solution}</p>
        </section>
        <section data-section="technologies">
          <h3>Technologies</h3>
          <ul className="v3-project-chips">
            {project.technologies.map((t) => (
              <li key={t} className="v3-chip">{t}</li>
            ))}
          </ul>
        </section>
        <section data-section="outcomes">
          <h3>Outcomes</h3>
          <ul className="v3-project-outcomes">
            {project.outcomes.map((o) => (
              <li key={o}>{o}</li>
            ))}
          </ul>
        </section>
        <section data-section="media">
          <h3>Media</h3>
          <figure className="v3-project-media">
            <span className="v3-project-media-live">Live miniature</span>
            <figcaption>{project.mediaCaption}</figcaption>
          </figure>
        </section>
        <section data-section="links">
          <h3>Links</h3>
          <ul className="v3-project-links">
            {project.links.map((l) =>
              l.href ? (
                <li key={l.label}>
                  <a href={l.href} target="_blank" rel="noreferrer">{l.label} ↗</a>
                </li>
              ) : (
                <li key={l.label} className="v3-project-link-idle">{l.label} — demonstration link</li>
              ),
            )}
          </ul>
        </section>
      </div>
      <div className="v3-project-foot">
        <button type="button" className="v3-project-action" data-testid="pv-project-action" onPointerDown={(e) => e.stopPropagation()} onClick={onAction}>
          {project.action}
        </button>
        <span className="v3-project-hint">Press E or USE to try it</span>
      </div>
    </div>
  );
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
      <div className="v3-perf-title">M5-V3 perf · {rt.quality} tier · {rt.heroShot ?? 'play'}</div>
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

export function V3HUD({ onInteract, onToggleHero, onToggleMute, onProjectAction, onCloseProject, onOpenAtlas, onOpenHelp, onOpenJournal, journalNew }: V3HUDProps) {
  const [, force] = useState(0);
  const [now, setNow] = useState(() => performance.now() / 1000);
  const [perf] = useState(perfEnabled);
  const [hints, setHints] = useState(hintsWanted);
  const movedFor = useRef(0);
  useEffect(() => v2Subscribe(() => force((n) => n + 1)), []);
  useEffect(() => {
    const id = window.setInterval(() => setNow(performance.now() / 1000), 120);
    return () => window.clearInterval(id);
  }, []);
  // The control hint fades once the visitor has actually moved for a moment.
  useEffect(() => {
    if (!hints) return;
    const id = window.setInterval(() => {
      if (!v2Runtime.moving) {
        movedFor.current = 0;
        return;
      }
      movedFor.current += 0.25;
      if (movedFor.current > 1.6) {
        setHints(false);
        try {
          window.localStorage.setItem(HINTS_KEY, '1');
        } catch {
          /* ignore */
        }
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [hints]);
  const rt = v2Runtime;
  const dn = dayState(rt.clock);
  const toastVisible = rt.toast && now - rt.toastAt < 3.4;
  const dialogue = rt.dialogue;
  const project = rt.project;
  const view: V3District = rt.heroShot === 'sanctuary' ? 'sanctuary' : rt.heroShot === 'kingdom' ? 'kingdom' : rt.heroShot === 'green' ? 'village' : rt.district;
  const sanctuary = view === 'sanctuary';
  const place = PLACES[view];
  const viewLabel = rt.heroShot === null ? 'View: Play' : rt.heroShot === 'green' ? 'View: Benchmark' : rt.heroShot === 'sanctuary' ? 'View: Sanctuary' : 'View: Kingdom';
  const openedAt = useRef(0);
  const dialogueCloseRef = useRef<HTMLButtonElement>(null);
  const hadDialogue = useRef(false);
  useEffect(() => {
    if (dialogue) {
      openedAt.current = performance.now();
      hadDialogue.current = true;
      dialogueCloseRef.current?.focus();
    } else if (hadDialogue.current) {
      hadDialogue.current = false;
      document.querySelector<HTMLElement>('.v3-stage canvas')?.focus();
    }
  }, [dialogue]);
  if (!rt.hud) return perf ? <V3PerfOverlay /> : null;

  return (
    <div className="pv-ui v3-ui" data-testid="pixelverse-ui" data-sanctuary={sanctuary ? 'true' : 'false'} data-district={view}>
      <div className="pv-hud-top">
        <div className="v3-top-left">
          <div className="pv-loc">
            <div className="pv-loc-mark" aria-hidden="true">
              <img src={asset('/assets/ui/mark.svg')} alt="" width={26} height={26} />
            </div>
            <div>
              <div className="pv-loc-title">{place.title}</div>
              <div className="pv-loc-sub">{place.sub}</div>
            </div>
          </div>
          <div className="v3-badge" data-testid="v3-badge">
            <span className="v3-badge-code">M5-V3</span>
            <span className="v3-badge-name">{place.title} · HD-2D Hybrid</span>
            <span className="v3-badge-sub">{place.badge}</span>
          </div>
          <div className="v3-clock" data-testid="v3-clock" data-phase={dn.phase} title="The island's ten-minute day">
            <span className="v3-clock-dot" aria-hidden="true" />
            <span className="v3-clock-phase">{PHASE_LABEL[dn.phase]}</span>
            <span className="v3-clock-bar" aria-hidden="true">
              <span style={{ width: `${(dn.frac * 100).toFixed(1)}%` }} />
            </span>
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
            title="Cycle view: play · benchmark · sanctuary · kingdom"
            onClick={onToggleHero}
          >
            {viewLabel}
          </button>
          <button
            type="button"
            className="pv-icon-btn v3-text-btn"
            aria-label={rt.muted ? 'Sound off — turn sound on' : 'Sound on — mute sound'}
            aria-pressed={rt.muted}
            onClick={onToggleMute}
          >
            {rt.muted ? 'Sound off' : 'Sound on'}
          </button>
          <button
            type="button"
            className="pv-icon-btn v3-text-btn"
            aria-label={journalNew > 0 ? `Open the Journal (J) — ${journalNew} new` : 'Open the Journal (J)'}
            title="Journal (J) — keepsakes, discoveries, threads, travel"
            data-testid="v3-journal-btn"
            onClick={onOpenJournal}
          >
            Journal
            {journalNew > 0 && (
              <span className="v3-journal-badge" data-testid="v3-journal-badge" aria-hidden="true">
                {journalNew}
              </span>
            )}
          </button>
          <button
            type="button"
            className="pv-icon-btn v3-text-btn"
            aria-label="Open the Atlas (M)"
            title="Atlas (M) — profile, projects, skills, experience, contact"
            data-testid="v3-atlas-btn"
            onClick={onOpenAtlas}
          >
            Atlas
          </button>
          <button
            type="button"
            className="pv-icon-btn v3-text-btn v3-help-btn"
            aria-label="Open help and controls (H)"
            title="Help & controls (H)"
            data-testid="v3-help-btn"
            onClick={onOpenHelp}
          >
            ?
          </button>
          <a className="pv-icon-btn v3-text-btn v3-compare" href={asset('/v2/')} title="Compare with the M1-V2 experiments">
            Compare
          </a>
        </div>
      </div>

      {toastVisible && (
        <div className="pv-toast" role="status" data-testid="pv-toast">
          {rt.toast}
        </div>
      )}

      {rt.prompt && !dialogue && !project && !rt.hero && (
        <div className="pv-prompt" data-testid="pv-prompt">
          <kbd className="pv-prompt-key">E</kbd>
          <span className="pv-prompt-touch" aria-hidden="true">
            Tap USE
          </span>
          <span>{rt.prompt}</span>
        </div>
      )}

      {!dialogue && !project && !rt.hero && hints && (
        <div className="pv-hint" aria-hidden="true" data-testid="v3-hint">
          <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> move · <kbd>Shift</kbd> sprint · click to walk
          <br />
          <kbd>E</kbd> interact · <kbd>J</kbd> Journal · <kbd>M</kbd> Atlas · <kbd>H</kbd> help
        </div>
      )}

      {dialogue && (
        <div className="pv-dialogue" role="dialog" aria-modal="false" aria-label={dialogue.title} aria-describedby="pv-dialogue-body" data-testid="pv-dialogue">
          <div className="pv-dialogue-head">
            <div className="pv-dialogue-title">{dialogue.title}</div>
          </div>
          <p id="pv-dialogue-body" className="pv-dialogue-body">{dialogue.body}</p>
          <div className="pv-dialogue-foot">
            <button
              type="button"
              className="pv-dialogue-close"
              ref={dialogueCloseRef}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => {
                if (performance.now() - openedAt.current < 350) return;
                v2CloseDialogue();
              }}
            >
              Close <kbd>E</kbd>
            </button>
          </div>
        </div>
      )}

      {project && <V3ProjectPanel id={project} onAction={onProjectAction} onClose={onCloseProject} />}

      {!dialogue && !project && !rt.hero && (
        <div className="v3-touch-hint" aria-hidden="true">
          Drag the stick or tap the ground to walk · Tap USE to interact
        </div>
      )}
      {!dialogue && !project && !rt.hero && <V3Joystick />}
      {!dialogue && !rt.hero && (
        <button type="button" className="pv-mobile-interact" aria-label="Use — interact" onPointerDown={(e) => { e.preventDefault(); onInteract(); }}>
          USE
        </button>
      )}
      {perf && <V3PerfOverlay />}
    </div>
  );
}

/** Touch movement stick: drag to walk (feeds the same input vector as WASD). */
function V3Joystick() {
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
    v2Input.joyX = dx / max;
    v2Input.joyY = dy / max;
    if (knobRef.current) knobRef.current.style.transform = `translate(${dx}px, ${dy}px)`;
  };

  const end = () => {
    activeId.current = null;
    v2Input.joyX = 0;
    v2Input.joyY = 0;
    if (knobRef.current) knobRef.current.style.transform = 'translate(0px, 0px)';
  };

  useEffect(() => end, []);

  return (
    <div
      ref={baseRef}
      className="pv-joystick v3-joystick"
      role="group"
      aria-label="Movement joystick — drag to walk"
      data-testid="v3-joystick"
      onPointerDown={(e) => {
        try {
          e.currentTarget.setPointerCapture?.(e.pointerId);
        } catch {
          /* synthetic or already-released pointer: the drag still works without capture */
        }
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

export function V3Loading({ visible, note }: { visible: boolean; note?: string }) {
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
