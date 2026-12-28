'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import './v3atlas.css';

/**
 * Help & controls — always one key away (H or ?), from the first visit onward.
 * The inline control hint fades after the first time the visitor actually moves.
 */
export function V3Help({ onClose, onOpenAtlas }: { onClose: () => void; onOpenAtlas: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  useEffect(() => {
    const el = panelRef.current;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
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
  }, []);

  return (
    <div className="v3-help-scrim" data-testid="v3-help" role="dialog" aria-modal="true" aria-label="Help and controls">
      <div className="v3-help" ref={panelRef}>
        <div className="v3-help-head">
          <h2>Help &amp; Controls</h2>
          <button type="button" className="v3-help-close" ref={closeRef} data-testid="v3-help-close" onClick={onClose}>
            Close <kbd>Esc</kbd>
          </button>
        </div>
        <p>The island is yours to walk. Nothing here can be failed — follow the path, touch what glows, and read what the place tells you.</p>
        <dl className="v3-help-keys">
          <dt>Move</dt>
          <dd>
            <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> or arrows · click or tap the ground
          </dd>
          <dt>Sprint</dt>
          <dd>
            <kbd>Shift</kbd>
          </dd>
          <dt>Interact</dt>
          <dd>
            <kbd>E</kbd> or the USE button on touch
          </dd>
          <dt>Camera</dt>
          <dd>Drag to orbit · wheel to zoom</dd>
          <dt>Journal</dt>
          <dd>
            <kbd>J</kbd> — keepsakes, discoveries, threads and the waystone map
          </dd>
          <dt>Atlas</dt>
          <dd>
            <kbd>M</kbd> — the map room, from anywhere
          </dd>
          <dt>Help</dt>
          <dd>
            <kbd>H</kbd> — this panel, always available
          </dd>
          <dt>Close a panel</dt>
          <dd>
            <kbd>Esc</kbd>
          </dd>
        </dl>
        <div className="v3-help-links">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenAtlas();
            }}
            data-testid="v3-help-atlas"
          >
            Open the Atlas
          </button>
          <Link href="/atlas/">Full Atlas page ↗</Link>
          <Link href="/atlas/journal/">Field journal ↗</Link>
        </div>
      </div>
    </div>
  );
}
