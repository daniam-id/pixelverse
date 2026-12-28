import type { AtlasSectionId } from '@/content/atlas';
import { AtlasMap } from './AtlasMap';

/** The open book: the chart and index on the left, the room's content on the right. */
export function AtlasSpread({ active, children }: { active: AtlasSectionId | 'cover' | 'journal'; children: React.ReactNode }) {
  return (
    <div className="atlas-spread">
      <aside className="atlas-page atlas-page-left" aria-label="Island chart and index">
        <AtlasMap active={active} />
      </aside>
      <div className="atlas-gutter" aria-hidden="true" />
      <main id="atlas-main" className="atlas-page atlas-page-right" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}

export function AtlasKicker({ numeral, children }: { numeral: string; children: React.ReactNode }) {
  return (
    <p className="atlas-kicker">
      <span className="atlas-kicker-numeral">{numeral}</span>
      <span className="atlas-kicker-rule" aria-hidden="true" />
      {children}
    </p>
  );
}

export function DemoBand({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <p className="atlas-demo">
      <span className="atlas-demo-chip">{label}</span>
      <span className="atlas-demo-text">{children}</span>
    </p>
  );
}
