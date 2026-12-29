import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { gzipSync } from 'node:zlib';
import { readJson, validateManifest, validateBudgets, validateEvidence, evaluateBudgets, evaluateBundle, pixelDiff, publicAssetBytes, gzipScripts } from '../../scripts/pqf/core.mjs';

// Fixture manifest: the schema the v1.1.0 baseline will use (no baseline is pinned in v1.0.x).
const fixtureManifest = {
  schema: 1,
  approvedCommit: 'a'.repeat(40),
  route: '/v3/',
  visualThreshold: { channelDelta: 32, maxChangedFraction: 0.05, maxMeanDelta: 5 },
  scenarios: [
    { id: 'village-play-high', quality: 'high', width: 1920, height: 1080, hud: true, district: 'village' },
    { id: 'village-hero-medium', quality: 'medium', width: 1280, height: 720, hud: false, shot: 'benchmark', district: 'village' },
    { id: 'village-play-low', quality: 'low', width: 1280, height: 720, hud: true, district: 'village' },
    { id: 'sanctuary-play-high', quality: 'high', width: 1280, height: 720, hud: true, position: [44, 5.2], district: 'sanctuary' },
    { id: 'village-mobile', quality: 'low', width: 390, height: 844, hud: true, touch: true, district: 'village' },
    { id: 'sanctuary-mobile', quality: 'low', width: 390, height: 844, hud: true, touch: true, position: [44, 5.2], district: 'sanctuary' },
  ],
};
const manifest = validateManifest(fixtureManifest);
const budget = validateBudgets(readJson(new URL('../../scripts/pqf/budgets.json', import.meta.url)));
const commit = 'a'.repeat(40), runId = 'test-run', manifestHash = 'b'.repeat(64);
const opts = { commit, runId, manifestHash, manifest };
function evidence() {
  return {
    schema: 1, commit, runId, manifestHash, browser: 'test', rendererMode: 'software', runtimeAssetBytes: 100,
    scenarios: manifest.scenarios.map((s) => ({ ...s, drawCalls: 20, mainCalls: 20, triangles: 100, textures: 5, readyMs: 50, javascriptGzipBytes: 100, samples: 5, frameMs: { avg: 10, p95: 11 }, errors: [], screenshotSha256: 'c'.repeat(64) })),
  };
}

test('budgets match the accepted v1.0.0 limits (per-tier draw calls and triangles)', () => {
  assert.deepEqual(budget.drawCalls, { high: 150, medium: 100, low: 70 });
  assert.deepEqual(budget.triangles, { high: 400000, medium: 250000, low: 150000 });
  assert.equal(budget.textures, 120);
  assert.equal(budget.javascriptGzipBytes, 600 * 1024);
  assert.equal(budget.atlasJavascriptGzipBytes, 150 * 1024);
  assert.equal(budget.runtimeAssetBytes, 30 * 1024 * 1024);
  assert.throws(() => validateBudgets({ ...budget, warningFraction: 1 }), /Invalid/);
  assert.throws(() => validateBudgets({ ...budget, triangles: 150000 }), /Invalid/);
  assert.throws(() => validateBudgets({ ...budget, atlasJavascriptGzipBytes: 0 }), /Invalid/);
});

test('manifest and budgets include V3 desktop/mobile and all tiers', () => {
  assert.equal(manifest.route, '/v3/');
  assert.deepEqual(new Set(manifest.scenarios.map((s) => s.quality)), new Set(['high', 'medium', 'low']));
  assert.ok(manifest.scenarios.some((s) => s.touch && s.district === 'sanctuary'));
  assert.throws(() => validateManifest({ ...manifest, approvedCommit: 'main' }), /Invalid/);
  assert.throws(() => validateManifest({ ...manifest, scenarios: [manifest.scenarios[0], manifest.scenarios[0]] }), /duplicate/);
});

test('valid current evidence passes; wrong SHA/run/manifest/missing/duplicate/invalid cases fail', () => {
  assert.equal(validateEvidence(evidence(), opts).commit, commit);
  for (const [key, value] of [['commit', 'd'.repeat(40)], ['runId', 'stale'], ['manifestHash', 'old']]) {
    assert.throws(() => validateEvidence({ ...evidence(), [key]: value }, opts), /Stale/);
  }
  const r = evidence(); r.scenarios.pop(); assert.throws(() => validateEvidence(r, opts), /Missing/);
  const d = evidence(); d.scenarios[1] = d.scenarios[0]; assert.throws(() => validateEvidence(d, opts), /duplicate/);
  const wrong = evidence(); wrong.scenarios[0].quality = 'low'; assert.throws(() => validateEvidence(wrong, opts), /scenario/);
  const invalid = evidence(); invalid.scenarios[0].drawCalls = 0; assert.throws(() => validateEvidence(invalid, opts), /scenario/);
});

test('budget violations and runtime errors are hard fails; hardware stays pending', () => {
  const r = evidence();
  assert.equal(evaluateBudgets(r, budget).status, 'PASS');
  assert.equal(evaluateBudgets(r, budget).hardware, 'PENDING');
  r.scenarios[0].drawCalls = budget.drawCalls.high + 1;
  r.scenarios[1].javascriptGzipBytes = budget.javascriptGzipBytes + 1;
  r.scenarios[2].errors.push('uncaught');
  r.runtimeAssetBytes = budget.runtimeAssetBytes + 1;
  assert.equal(evaluateBudgets(r, budget).failures.length, 4);
  assert.equal(evaluateBudgets(r, budget).status, 'FAIL');
});

test('triangle budgets are per tier: a medium-tier scene may exceed the low-tier limit', () => {
  const r = evidence();
  r.scenarios[1].triangles = budget.triangles.low + 1;
  assert.equal(evaluateBudgets(r, budget).status, 'PASS');
  r.scenarios[1].triangles = budget.triangles.medium + 1;
  assert.equal(evaluateBudgets(r, budget).status, 'FAIL');
});

test('90% is advisory; exact limit passes', () => {
  const r = evidence(); r.scenarios[0].drawCalls = budget.drawCalls.high;
  const g = evaluateBudgets(r, budget);
  assert.equal(g.status, 'PASS'); assert.equal(g.warnings.length, 1);
});

test('bundle gate fails on a game or Atlas JS breach and on three.js in the Atlas', () => {
  const bundle = {
    routes: {
      gameFirstVisit: { jsGzipKB: 600, threeJs: true },
      gameReturning: { jsGzipKB: 590, threeJs: true },
      atlasCover: { jsGzipKB: 150, threeJs: false },
      atlasProjects: { jsGzipKB: 139.2, threeJs: false },
    },
  };
  assert.equal(evaluateBundle(bundle, budget).status, 'PASS');
  const game = structuredClone(bundle); game.routes.gameFirstVisit.jsGzipKB = 600.1;
  assert.equal(evaluateBundle(game, budget).status, 'FAIL');
  const atlas = structuredClone(bundle); atlas.routes.atlasProjects.jsGzipKB = 150.1;
  assert.equal(evaluateBundle(atlas, budget).status, 'FAIL');
  const three = structuredClone(bundle); three.routes.atlasCover.threeJs = true;
  assert.equal(evaluateBundle(three, budget).status, 'FAIL');
  const missing = { routes: { gameFirstVisit: { jsGzipKB: 600, threeJs: true } } };
  assert.equal(evaluateBundle(missing, budget).failures.length, 4);
});

test('pixel comparator distinguishes identical and changed frames, rejects size mismatch', () => {
  const a = { width: 2, height: 1, data: Buffer.from([0, 0, 0, 255, 0, 0, 0, 255]) };
  const b = { ...a, data: Buffer.from([255, 255, 255, 255, 0, 0, 0, 255]) };
  assert.equal(pixelDiff(a, a, manifest.visualThreshold).reviewRequired, false);
  assert.equal(pixelDiff(a, b, manifest.visualThreshold).changedFraction, 0.5);
  assert.equal(pixelDiff(a, b, manifest.visualThreshold).reviewRequired, true);
  assert.throws(() => pixelDiff(a, { ...b, width: 1 }, manifest.visualThreshold), /dimensions/);
});

test('asset inventory includes models and fails on missing/altered bytes; JS deduplicates lazy chunks', () => {
  const dir = mkdtempSync(join(tmpdir(), 'pqf-'));
  try {
    for (const p of ['public/models', 'out/models', 'out/_next/static/chunks']) mkdirSync(join(dir, p), { recursive: true });
    const blob = Buffer.from('GLB fixture'); writeFileSync(join(dir, 'public/models/a.glb'), blob);
    assert.throws(() => publicAssetBytes(join(dir, 'public'), join(dir, 'out')));
    writeFileSync(join(dir, 'out/models/a.glb'), blob);
    assert.equal(publicAssetBytes(join(dir, 'public'), join(dir, 'out')), blob.length);
    writeFileSync(join(dir, 'out/models/a.glb'), 'wrong');
    assert.throws(() => publicAssetBytes(join(dir, 'public'), join(dir, 'out')), /changed/);
    const script = Buffer.from('console.log("test");');
    writeFileSync(join(dir, 'out/_next/static/chunks/a.js'), script);
    const p = '/_next/static/chunks/a.js';
    assert.equal(gzipScripts(join(dir, 'out'), [p, p]).bytes, gzipSync(script).length);
    assert.throws(() => gzipScripts(join(dir, 'out'), []), /No JavaScript/);
    assert.throws(() => gzipScripts(join(dir, 'out'), ['/_next/static/../../secret.js']), /Unexpected/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('new district is mandatory for candidate but not expected on prior golden commit', () => {
  const extra = { ...manifest.scenarios[0], id: 'kingdom-play-high', district: 'kingdom', candidateOnly: true };
  const extended = validateManifest({ ...manifest, scenarios: [...manifest.scenarios, extra] });
  const o = { ...opts, manifest: extended };
  assert.throws(() => validateEvidence(evidence(), o), /Missing/);
  assert.equal(validateEvidence(evidence(), { ...o, baseline: true }).scenarios.length, manifest.scenarios.length);
  const expanded = evidence(); expanded.scenarios.push({ ...expanded.scenarios[0], ...extra });
  assert.equal(validateEvidence(expanded, o).scenarios.length, extended.scenarios.length);
});
