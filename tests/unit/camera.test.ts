import { describe, expect, it } from 'vitest';
import {
  CAMERA_LIMITS,
  cameraPositionFor,
  clamp,
  createOrbitState,
  dampOrbit,
  orbitBy,
  stepZoomLevel,
  zoomBy,
} from '@/game/systems/camera';
import { FrameMonitor, QUALITY_BUDGETS, detectQualityTier, tierDpr } from '@/game/systems/quality';

describe('camera orbit and zoom', () => {
  it('starts at the design default yaw 45°, pitch 38°, mid zoom', () => {
    const s = createOrbitState();
    expect(s.yaw).toBeCloseTo(Math.PI / 4, 5);
    expect(s.pitch).toBeCloseTo((38 * Math.PI) / 180, 5);
    expect(s.distance).toBe(19);
  });

  it('clamps yaw to ±25° and pitch to 25–50°', () => {
    let s = createOrbitState();
    s = orbitBy(s, 10, 10);
    expect(s.targetYaw).toBeCloseTo(CAMERA_LIMITS.defaultYaw + CAMERA_LIMITS.yawRange, 5);
    expect(s.targetPitch).toBeCloseTo(CAMERA_LIMITS.maxPitch, 5);
    s = orbitBy(s, -20, -20);
    expect(s.targetYaw).toBeCloseTo(CAMERA_LIMITS.defaultYaw - CAMERA_LIMITS.yawRange, 5);
    expect(s.targetPitch).toBeCloseTo(CAMERA_LIMITS.minPitch, 5);
  });

  it('offers three zoom levels and clamps wheel zoom', () => {
    const s0 = createOrbitState();
    let s = s0;
    s = stepZoomLevel(s, -1);
    expect(s.targetDistance).toBe(14);
    s = stepZoomLevel(s, -1);
    expect(s.targetDistance).toBe(14);
    s = stepZoomLevel(s, 1);
    s = stepZoomLevel(s, 1);
    expect(s.targetDistance).toBe(25);
    s = zoomBy(s, 100);
    expect(s.targetDistance).toBe(CAMERA_LIMITS.maxDistance);
    s = zoomBy(s, -100);
    expect(s.targetDistance).toBe(CAMERA_LIMITS.minDistance);
  });

  it('damps toward targets and snaps under reduced motion', () => {
    const s = orbitBy(createOrbitState(), 0.3, 0.1);
    const damped = dampOrbit(s, 1 / 60);
    expect(damped.yaw).toBeGreaterThan(s.yaw);
    expect(damped.yaw).toBeLessThan(damped.targetYaw);
    const snapped = dampOrbit(s, 1 / 60, true);
    expect(snapped.yaw).toBe(snapped.targetYaw);
    expect(snapped.pitch).toBe(snapped.targetPitch);
  });

  it('places the camera above and behind the target', () => {
    const s = createOrbitState();
    const pos = cameraPositionFor([0, 1, 0], s);
    expect(pos[1]).toBeGreaterThan(1);
    expect(pos[0]).toBeGreaterThan(0);
    expect(pos[2]).toBeGreaterThan(0);
  });
});

describe('quality tiers', () => {
  it('defines budgets matching the design proposal', () => {
    expect(QUALITY_BUDGETS.high.maxDrawCalls).toBe(150);
    expect(QUALITY_BUDGETS.medium.maxDrawCalls).toBe(100);
    expect(QUALITY_BUDGETS.low.maxDrawCalls).toBe(70);
    expect(QUALITY_BUDGETS.high.maxTriangles).toBe(400_000);
    expect(QUALITY_BUDGETS.low.maxParticles).toBe(120);
  });

  it('selects low for software WebGL and mobile, high for capable desktop', () => {
    expect(detectQualityTier({ rendererName: 'Google SwiftShader' })).toBe('low');
    expect(detectQualityTier({ rendererName: 'llvmpipe (LLVM 15)' })).toBe('low');
    expect(detectQualityTier({ rendererName: 'NVIDIA GeForce RTX 3060', isMobile: false, viewportWidth: 1920, deviceMemory: 16 })).toBe('high');
    expect(detectQualityTier({ rendererName: 'Apple M2', isMobile: true, viewportWidth: 390 })).toBe('low');
    expect(detectQualityTier({ rendererName: 'Google SwiftShader', override: 'high' })).toBe('high');
  });

  it('caps DPR per tier', () => {
    expect(tierDpr('high', 3)).toBe(2);
    expect(tierDpr('medium', 3)).toBe(1.5);
    expect(tierDpr('low', 3)).toBe(1);
  });

  it('steps quality down after sustained slow frames and up after sustained fast frames', () => {
    const m = new FrameMonitor(10);
    for (let i = 0; i < 10; i++) expect(m.push(40)).toBeNull();
    expect(m.push(40)).toBe('down');
    const m2 = new FrameMonitor(10);
    for (let i = 0; i < 10; i++) m2.push(10);
    expect(m2.push(10)).toBeNull();
    expect(m2.push(10)).toBeNull();
    expect(m2.push(10)).toBe('up');
  });
});
