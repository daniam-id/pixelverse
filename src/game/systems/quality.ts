export type QualityTier = 'high' | 'medium' | 'low';

export interface QualityBudget {
  tier: QualityTier;
  maxDrawCalls: number;
  maxTriangles: number;
  shadowMapSize: number;
  maxParticles: number;
  maxDpr: number;
  maxPointLights: number;
  post: string[];
}

export const QUALITY_BUDGETS: Record<QualityTier, QualityBudget> = {
  high: {
    tier: 'high',
    maxDrawCalls: 150,
    maxTriangles: 400_000,
    shadowMapSize: 2048,
    maxParticles: 600,
    maxDpr: 2,
    maxPointLights: 12,
    post: ['bloom', 'tilt-shift', 'grade', 'vignette', 'grain', 'god-rays'],
  },
  medium: {
    tier: 'medium',
    maxDrawCalls: 100,
    maxTriangles: 250_000,
    shadowMapSize: 1024,
    maxParticles: 300,
    maxDpr: 1.5,
    maxPointLights: 6,
    post: ['bloom', 'tilt-shift', 'grade', 'vignette', 'grain'],
  },
  low: {
    tier: 'low',
    maxDrawCalls: 70,
    maxTriangles: 150_000,
    shadowMapSize: 512,
    maxParticles: 120,
    maxDpr: 1,
    maxPointLights: 3,
    post: ['bloom', 'grade', 'vignette'],
  },
};

export function isSoftwareRenderer(rendererName: string): boolean {
  return /swiftshader|llvmpipe|software|basic render/i.test(rendererName);
}

export function detectQualityTier(opts: {
  rendererName?: string;
  isMobile?: boolean;
  viewportWidth?: number;
  deviceMemory?: number;
  override?: QualityTier | null;
}): QualityTier {
  if (opts.override) return opts.override;
  if (opts.rendererName && isSoftwareRenderer(opts.rendererName)) return 'low';
  if (opts.isMobile || (opts.viewportWidth ?? 1920) < 700) return 'low';
  if ((opts.deviceMemory ?? 8) <= 4) return 'medium';
  return 'high';
}

export function tierDpr(tier: QualityTier, devicePixelRatio: number): number {
  return Math.min(devicePixelRatio || 1, QUALITY_BUDGETS[tier].maxDpr);
}

/** Rolling frame-time monitor with hysteresis for adaptive quality. */
export class FrameMonitor {
  private samples: number[] = [];
  private lowStreak = 0;
  private highStreak = 0;
  constructor(private windowSize = 90) {}

  push(frameMs: number): 'down' | 'up' | null {
    this.samples.push(frameMs);
    if (this.samples.length > this.windowSize) this.samples.shift();
    if (this.samples.length < this.windowSize) return null;
    const sorted = [...this.samples].sort((a, b) => a - b);
    const p95 = sorted[Math.floor(sorted.length * 0.95)];
    if (p95 > 34) {
      this.lowStreak++;
      this.highStreak = 0;
    } else if (p95 < 18) {
      this.highStreak++;
      this.lowStreak = 0;
    } else {
      this.lowStreak = 0;
      this.highStreak = 0;
    }
    if (this.lowStreak >= 2) {
      this.lowStreak = 0;
      return 'down';
    }
    if (this.highStreak >= 4) {
      this.highStreak = 0;
      return 'up';
    }
    return null;
  }

  reset() {
    this.samples = [];
    this.lowStreak = 0;
    this.highStreak = 0;
  }
}
