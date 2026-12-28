'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ATLAS_SECTIONS, type AtlasSectionId } from '@/content/atlas';
import { PROFILE } from '@/content/profile';
import { PROJECTS } from '@/content/projects';
import { SKILLS, SKILLS_DEMO } from '@/content/skills';
import { EXPERIENCE, EXPERIENCE_DEMO } from '@/content/experience';
import { CONTACT } from '@/content/contact';
import { DEMO_LABEL, DEMO_NOTE } from '@/content/site';
import { runeGlyphPath, sectionGlyphPath } from '@/content/glyphPaths';
import './v3atlas.css';

/**
 * The Atlas in the game (M): the same typed content as the static /atlas pages, in a
 * sheet that opens over the world and closes back into it. Loaded on demand so its
 * code never weighs on the first frame.
 */
export function V3AtlasOverlay({ onClose }: { onClose: () => void }) {
  const [room, setRoom] = useState<AtlasSectionId>('profile');
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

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

  const active = ATLAS_SECTIONS.find((s) => s.id === room) ?? ATLAS_SECTIONS[0];
  const demo = PROFILE.demonstration || PROJECTS.some((p) => p.demonstration) || SKILLS_DEMO || EXPERIENCE_DEMO || CONTACT.demonstration;

  return (
    <div className="v3-atlas-scrim" data-testid="v3-atlas" role="dialog" aria-modal="true" aria-label="The Atlas">
      <div className="v3-atlas" ref={panelRef}>
        <header className="v3-atlas-head">
          <div className="v3-atlas-title">
            <span className="v3-atlas-kicker">The map room</span>
            <h2>The Atlas</h2>
          </div>
          <div className="v3-atlas-head-actions">
            <Link className="v3-atlas-full" href="/atlas/" data-testid="v3-atlas-full">
              Open the full Atlas ↗
            </Link>
            <button type="button" className="v3-atlas-close" data-testid="v3-atlas-close" ref={closeRef} onClick={onClose}>
              Close <kbd>Esc</kbd>
            </button>
          </div>
        </header>

        <div className="v3-atlas-body">
          <nav className="v3-atlas-nav" aria-label="Atlas rooms">
            {ATLAS_SECTIONS.map((s) => (
              <button
                key={s.id}
                type="button"
                className={s.id === room ? 'is-current' : undefined}
                aria-pressed={s.id === room}
                data-testid={`v3-atlas-tab-${s.id}`}
                onClick={() => setRoom(s.id)}
              >
                <svg width="16" height="16" viewBox="0 0 10 10" aria-hidden="true" shapeRendering="crispEdges">
                  <path d={sectionGlyphPath(s.icon)} fill="currentColor" />
                </svg>
                <span className="v3-atlas-nav-numeral">{s.numeral}</span>
                <span>{s.label}</span>
              </button>
            ))}
          </nav>

          <section className="v3-atlas-room" aria-label={active.title} data-testid={`v3-atlas-room-${active.id}`}>
            {demo && (
              <p className="v3-atlas-rule">
                <span className="v3-atlas-chip">{DEMO_LABEL}</span>
                <span>{DEMO_NOTE}</span>
              </p>
            )}

            {room === 'profile' && (
              <>
                <h3>{PROFILE.headline}</h3>
                <p className="v3-atlas-lede">
                  {PROFILE.name} · {PROFILE.role}
                </p>
                {PROFILE.intro.map((para) => (
                  <p key={para.slice(0, 20)}>{para}</p>
                ))}
                <dl className="v3-atlas-facts">
                  {PROFILE.facts.map((f) => (
                    <div key={f.label}>
                      <dt>{f.label}</dt>
                      <dd>{f.value}</dd>
                    </div>
                  ))}
                </dl>
              </>
            )}

            {room === 'projects' && (
              <>
                <h3>Three pavilions, three case studies</h3>
                {PROJECTS.map((p) => (
                  <article key={p.id} className="v3-atlas-case">
                    <p className="v3-atlas-case-order">
                      {p.order} · {p.kind}
                    </p>
                    <h4>{p.name}</h4>
                    <p className="v3-atlas-case-tag">{p.tagline}</p>
                    <p>{p.overview}</p>
                    <ul className="v3-atlas-tags">
                      {p.technologies.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                  </article>
                ))}
              </>
            )}

            {room === 'skills' && (
              <>
                <h3>Six runes, six crafts</h3>
                <ul className="v3-atlas-skills">
                  {SKILLS.map((s) => (
                    <li key={s.id}>
                      <span className="v3-atlas-rune" aria-hidden="true">
                        <svg width="24" height="24" viewBox="0 0 10 10" shapeRendering="crispEdges">
                          <path d={runeGlyphPath(s.id)} fill="currentColor" />
                        </svg>
                      </span>
                      <div>
                        <p className="v3-atlas-rune-name">
                          {s.name} <em>{s.skill}</em>
                        </p>
                        <p>{s.body}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}

            {room === 'experience' && (
              <>
                <h3>The road so far</h3>
                <ol className="v3-atlas-timeline">
                  {EXPERIENCE.map((e) => (
                    <li key={e.id}>
                      <span className="v3-atlas-when">{e.period}</span>
                      <div>
                        <p className="v3-atlas-role">
                          {e.role} <em>{e.org}</em>
                        </p>
                        <p>{e.summary}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </>
            )}

            {room === 'contact' && (
              <>
                <h3>{CONTACT.headline}</h3>
                <p>{CONTACT.blurb}</p>
                <ul className="v3-atlas-contact">
                  {CONTACT.links.map((l) => (
                    <li key={l.label}>
                      <span className="v3-atlas-contact-label">{l.label}</span>
                      {l.href ? <a href={l.href}>{l.detail}</a> : <span>{l.detail}</span>}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
