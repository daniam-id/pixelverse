/**
 * Atlas — Experience (timeline).
 *
 * Demonstration content: the entries below are samples with the right shape.
 * Replace them with real roles, dates and outcomes and set `demonstration: false`.
 */
export interface ExperienceDef {
  id: string;
  period: string;
  role: string;
  org: string;
  summary: string;
  highlights: string[];
}

export const EXPERIENCE: ExperienceDef[] = [
  {
    id: 'exp-1',
    period: 'Now',
    role: 'Independent builder',
    org: 'Sample entry',
    summary: 'Sample timeline entry: two or three lines on what you do, what you are responsible for, and what "better" looked like when you finished.',
    highlights: ['One concrete outcome worth naming', 'A tool, system or habit you introduced'],
  },
  {
    id: 'exp-2',
    period: 'Before',
    role: 'Product engineer',
    org: 'Sample entry',
    summary: 'Sample timeline entry: the role that taught you the craft. Keep the sentence plain — the Atlas reads fastest when the timeline sounds like a person.',
    highlights: ['A shipped feature a visitor can imagine using', 'A time you made something simpler'],
  },
  {
    id: 'exp-3',
    period: 'Earlier',
    role: 'First steps',
    org: 'Sample entry',
    summary: 'Sample timeline entry: where it started. A short honest line about the first thing you built and what it led to.',
    highlights: ['The project that made it real'],
  },
];

export const EXPERIENCE_DEMO = true;
