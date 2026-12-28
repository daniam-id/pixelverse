'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { KEEPSAKES } from '@/content/keepsakes';
import { DISCOVERIES } from '@/content/discoveries';
import { keepsakeGlyphPath } from '@/content/glyphPaths';
import { v2Runtime, v2Subscribe } from '@/game/v2/state';
import { JOURNAL_TOTALS, WAYSTONES, allThreadProgress, travelToWaystone, type PlaySfx } from './journal';
import { PHASE_LABEL, dayState } from './dayNight';
import './v3journal.css';

export type JournalTab = 'keepsakes' | 'discoveries' | 'threads' | 'travel';

const TABS: { id: JournalTab; label: string }[] = [
  { id: 'keepsakes', label: 'Keepsakes' },
  { id: 'discoveries', label: 'Discoveries' },
  { id: 'threads', label: 'Threads' },
  { id: 'travel', label: 'Travel' },
];

/**
 * The Journal (J): keepsakes, discoveries, threads and the waystone map. Loaded on
 * demand so its code never weighs on the first frame; everything it shows is read
 * from the same runtime the world writes to.
 */
export function V3Journal({
  initialTab = 'keepsakes',
  onClose,
  onSfx,
}: {
  initialTab?: JournalTab;
  onClose: () => void;
  onSfx?: PlaySfx;
}) {
  const [tab, setTab] = useState<JournalTab>(initialTab);
  const [, force] = useState(0);
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => v2Subscribe(() => force((n) => n + 1)), []);

  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  useEffect(() => {
    const el = panelRef.current;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key !== 'Tab') return;
      const nodes = Array.from(el.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter(
        (n) => n.offsetParent !== null,
      );
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    el.addEventListener('keydown', onKey);
    return () => el.removeEventListener('keydown', onKey);
  }, [onClose]);

  const rt = v2Runtime;
  const threads = allThreadProgress();
  const threadsDone = threads.filter((t) => t.progress.done).length;
  const phase = PHASE_LABEL[dayState(rt.clock).phase];
  const counts: Record<JournalTab, string> = {
    keepsakes: `${rt.keepsakes.length}/${JOURNAL_TOTALS.keepsakes}`,
    discoveries: `${rt.discoveries.length}/${JOURNAL_TOTALS.discoveries}`,
    threads: `${threadsDone}/${JOURNAL_TOTALS.threads}`,
    travel: `${rt.waystones.length}/${WAYSTONES.length}`,
  };

  return (
    <div className="v3-journal-scrim" data-testid="v3-journal" role="dialog" aria-modal="true" aria-label="The Journal">
      <div className="v3-journal" ref={panelRef}>
        <header className="v3-journal-head">
          <div className="v3-journal-title">
            <span className="v3-journal-kicker">Carried with you<span className="v3-journal-phase"> · {phase}</span></span>
            <h2>The Journal</h2>
          </div>
          <div className="v3-journal-head-actions">
            <Link className="v3-journal-full" href="/atlas/journal/" data-testid="v3-journal-full">
              Field journal ↗
            </Link>
            <button type="button" className="v3-journal-close" data-testid="v3-journal-close" ref={closeRef} onClick={onClose}>
              Close <kbd>Esc</kbd>
            </button>
          </div>
        </header>

        <div className="v3-journal-tabs" role="tablist" aria-label="Journal sections">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`v3-journal-tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls={`v3-journal-panel-${t.id}`}
              className="v3-journal-tab"
              data-testid={`v3-journal-tab-${t.id}`}
              onClick={() => {
                setTab(t.id);
                onSfx?.('ui-click');
              }}
            >
              {t.label} <span className="v3-journal-count">{counts[t.id]}</span>
            </button>
          ))}
        </div>

        <div
          className="v3-journal-body"
          role="tabpanel"
          tabIndex={0}
          id={`v3-journal-panel-${tab}`}
          aria-labelledby={`v3-journal-tab-${tab}`}
          data-testid={`v3-journal-panel-${tab}`}
        >
          {tab === 'keepsakes' && (
            <ul className="v3-journal-list">
              {KEEPSAKES.map((k) => {
                const held = rt.keepsakes.includes(k.id);
                return (
                  <li key={k.id} className="v3-journal-item" data-held={held ? 'true' : 'false'} data-testid={`v3-keepsake-${k.id}`}>
                    <svg className="v3-journal-glyph" viewBox="0 0 10 10" aria-hidden="true">
                      <path d={keepsakeGlyphPath(k.glyph)} />
                    </svg>
                    <div>
                      <div className="v3-journal-item-name">{held ? k.name : 'Not yet found'}</div>
                      <div className="v3-journal-item-where">{k.where}</div>
                      {held ? <p className="v3-journal-item-body">{k.body}</p> : <p className="v3-journal-item-body v3-journal-hint">{k.how}</p>}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {tab === 'discoveries' && (
            <ul className="v3-journal-list">
              {DISCOVERIES.map((d) => {
                const found = rt.discoveries.includes(d.id);
                return (
                  <li key={d.id} className="v3-journal-item" data-held={found ? 'true' : 'false'} data-testid={`v3-discovery-${d.id}`}>
                    <span className="v3-journal-dot" aria-hidden="true" />
                    <div>
                      <div className="v3-journal-item-name">{found ? d.name : 'Undiscovered'}</div>
                      <div className="v3-journal-item-where">{d.where}</div>
                      {found && <p className="v3-journal-item-body">{d.note}</p>}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {tab === 'threads' && (
            <ul className="v3-journal-list">
              {threads.map((t) => (
                <li key={t.id} className="v3-journal-thread" data-done={t.progress.done ? 'true' : 'false'} data-testid={`v3-thread-${t.id}`}>
                  <div className="v3-journal-thread-head">
                    <span className="v3-journal-item-name">{t.title}</span>
                    <span className="v3-journal-thread-state">{t.progress.done ? 'Complete' : `${t.progress.doneCount}/${t.progress.steps.length}`}</span>
                  </div>
                  <div className="v3-journal-item-where">From {t.giver}</div>
                  <p className="v3-journal-item-body">{t.intro}</p>
                  <ul className="v3-journal-steps">
                    {t.progress.steps.map((s) => (
                      <li key={s.id} data-done={s.done ? 'true' : 'false'}>
                        <span className="v3-journal-check" aria-hidden="true">
                          {s.done ? '✓' : '·'}
                        </span>
                        {s.text}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          )}

          {tab === 'travel' && (
            <>
              <p className="v3-journal-lead">Touch a waystone in a district to wake it. Once awake, the island folds to a single step.</p>
              <ul className="v3-journal-list">
                {WAYSTONES.map((w) => {
                  const unlocked = rt.waystones.includes(w.id);
                  return (
                    <li key={w.id} className="v3-journal-waystone" data-unlocked={unlocked ? 'true' : 'false'} data-testid={`v3-waystone-${w.id}`}>
                      <div>
                        <div className="v3-journal-item-name">{w.name}</div>
                        <div className="v3-journal-item-where">{unlocked ? 'Waystone awake' : 'Visit this district to wake its waystone'}</div>
                      </div>
                      <button
                        type="button"
                        className="v3-journal-travel"
                        disabled={!unlocked}
                        data-testid={`v3-travel-${w.id}`}
                        onClick={() => {
                          if (travelToWaystone(w.id, onSfx)) onClose();
                        }}
                      >
                        Travel
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>

        <footer className="v3-journal-foot">
          Keepsakes {rt.keepsakes.length}/{JOURNAL_TOTALS.keepsakes} · Discoveries {rt.discoveries.length}/{JOURNAL_TOTALS.discoveries} · Threads {threadsDone}/
          {JOURNAL_TOTALS.threads} · Waystones {rt.waystones.length}/{WAYSTONES.length}
        </footer>
      </div>
    </div>
  );
}
