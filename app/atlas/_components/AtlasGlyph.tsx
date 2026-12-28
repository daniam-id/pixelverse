import type { AtlasIconId } from '@/content/atlas';
import type { RuneId } from '@/content/skills';
import { runeGlyphPath, sectionGlyphPath } from '@/content/glyphPaths';

/** Pixel glyphs (section icons and Sanctuary runes) rendered as crisp SVG. */

export function AtlasGlyph({
  icon,
  size = 22,
  className,
}: {
  icon: AtlasIconId;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      className={className ? `atlas-glyph ${className}` : 'atlas-glyph'}
      width={size}
      height={size}
      viewBox="0 0 10 10"
      aria-hidden="true"
      focusable="false"
      shapeRendering="crispEdges"
    >
      <path d={sectionGlyphPath(icon)} fill="currentColor" />
    </svg>
  );
}

export function RuneGlyph({ rune, size = 30, className }: { rune: RuneId; size?: number; className?: string }) {
  return (
    <svg
      className={className ? `atlas-glyph atlas-rune-glyph ${className}` : 'atlas-glyph atlas-rune-glyph'}
      width={size}
      height={size}
      viewBox="0 0 10 10"
      aria-hidden="true"
      focusable="false"
      shapeRendering="crispEdges"
    >
      <path d={runeGlyphPath(rune)} fill="currentColor" />
    </svg>
  );
}
