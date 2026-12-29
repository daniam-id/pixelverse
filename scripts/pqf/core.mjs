import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
export const readJson = path => JSON.parse(readFileSync(path, 'utf8'));
export const isCommit = value => typeof value === 'string' && /^[a-f0-9]{40}$/.test(value);
export const isId = value => typeof value === 'string' && /^[a-z0-9][a-z0-9-]*$/.test(value);
const positive = value => Number.isFinite(value) && value > 0;
const nonnegative = value => Number.isFinite(value) && value >= 0;

export function validateManifest(manifest) {
  if (manifest.schema !== 1 || !isCommit(manifest.approvedCommit) || manifest.route !== '/v3/' ||
      !Array.isArray(manifest.scenarios) || !manifest.scenarios.length) throw new Error('Invalid baseline manifest');
  const t = manifest.visualThreshold;
  if (!t || !positive(t.channelDelta) || t.channelDelta > 255 ||
      !positive(t.maxChangedFraction) || t.maxChangedFraction > 1 || !positive(t.maxMeanDelta) || t.maxMeanDelta > 255) {
    throw new Error('Invalid visual thresholds');
  }
  const ids = new Set();
  if (!manifest.scenarios.some(s => !s.candidateOnly)) throw new Error('At least one golden scenario is required');
  for (const s of manifest.scenarios) {
    if (!isId(s.id) || ids.has(s.id) || !['high','medium','low'].includes(s.quality) ||
        !Number.isInteger(s.width) || !Number.isInteger(s.height) || s.width < 320 || s.height < 320 ||
        typeof s.hud !== 'boolean' || !isId(s.district) ||
        (s.candidateOnly !== undefined && typeof s.candidateOnly !== 'boolean') ||
        (s.shot && !isId(s.shot)) || (s.position && (!Array.isArray(s.position) || s.position.length !== 2 || !s.position.every(Number.isFinite)))) {
      throw new Error('Invalid or duplicate scenario: ' + s.id);
    }
    ids.add(s.id);
  }
  return manifest;
}

export function validateBudgets(b) {
  if (b.schema !== 1 || !positive(b.warningFraction) || b.warningFraction >= 1 ||
      !['high','medium','low'].every(t => positive(b.drawCalls?.[t]) && positive(b.triangles?.[t])) ||
      !['textures','javascriptGzipBytes','atlasJavascriptGzipBytes','runtimeAssetBytes'].every(k => positive(b[k]))) {
    throw new Error('Invalid structural budgets');
  }
  return b;
}

export function publicAssetBytes(publicRoot, outRoot) {
  // Every runtime public file (including GLBs, fonts, V2/V3 textures, etc.) must be exported.
  let total = 0;
  function walk(dir, prefix = '') {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const relative = join(prefix, entry.name);
      if (entry.isDirectory()) walk(join(dir, entry.name), relative);
      else if (entry.isFile()) {
        const source = readFileSync(join(publicRoot, relative));
        const exported = readFileSync(join(outRoot, relative));
        if (sha256(source) !== sha256(exported)) throw new Error('Missing or changed runtime asset: ' + relative);
        total += statSync(join(outRoot, relative)).size;
      } else throw new Error('Unexpected non-file runtime asset: ' + relative);
    }
  }
  walk(publicRoot);
  return total;
}

export function gzipScripts(outRoot, paths) {
  const unique = [...new Set(paths)].sort();
  if (!unique.length) throw new Error('No JavaScript resources observed before ready');
  let bytes = 0;
  for (const pathname of unique) {
    if (!pathname.startsWith('/_next/static/') || !/\.(?:js|mjs)$/.test(pathname) ||
        pathname.split('/').some(p => p === '..' || p === '.')) throw new Error('Unexpected script path: ' + pathname);
    bytes += gzipSync(readFileSync(join(outRoot, pathname))).length;
  }
  return { bytes, files: unique };
}

export function validateEvidence(report, { commit, runId, manifestHash, manifest, baseline = false }) {
  if (report.schema !== 1 || !isCommit(commit) || report.commit !== commit || report.runId !== runId ||
      report.manifestHash !== manifestHash || !Array.isArray(report.scenarios) ||
      !positive(report.runtimeAssetBytes) || !report.browser || !report.rendererMode) {
    throw new Error('Stale, incomplete or mismatched evidence (SHA/run/manifest)');
  }
  const required = manifest.scenarios.filter(s => !baseline || !s.candidateOnly);
  const cases = new Map(report.scenarios.map(s => [s.id,s]));
  if (report.scenarios.length !== required.length || cases.size !== required.length) throw new Error('Missing or duplicate scenario');
  for (const expected of required) {
    const s = cases.get(expected.id);
    if (!s || s.quality !== expected.quality || s.width !== expected.width || s.height !== expected.height ||
        s.district !== expected.district || !positive(s.drawCalls) || !positive(s.triangles) || !positive(s.textures) ||
        !nonnegative(s.mainCalls) || !positive(s.readyMs) || !positive(s.javascriptGzipBytes) ||
        !Number.isInteger(s.samples) || s.samples < 5 || !positive(s.frameMs?.avg) || !positive(s.frameMs?.p95) ||
        !Array.isArray(s.errors) || !/^[a-f0-9]{64}$/.test(s.screenshotSha256 ?? '')) {
      throw new Error('Invalid or missing scenario evidence: ' + expected.id);
    }
  }
  return report;
}

export function evaluateBudgets(report, budgets) {
  const failures = [], warnings = [];
  function metric(name, measured, limit) {
    if (!nonnegative(measured) || measured > limit) failures.push({name, measured, limit});
    else if (measured >= limit * budgets.warningFraction) warnings.push({name, measured, limit});
  }
  metric('runtime assets bytes', report.runtimeAssetBytes, budgets.runtimeAssetBytes);
  for (const s of report.scenarios) {
    const p = s.id + ': ';
    metric(p+'total GPU draw calls', s.drawCalls, budgets.drawCalls[s.quality]);
    metric(p+'triangles', s.triangles, budgets.triangles[s.quality]);
    metric(p+'textures', s.textures, budgets.textures);
    metric(p+'JS gzip bytes (through settled ready)', s.javascriptGzipBytes, budgets.javascriptGzipBytes);
    for (const error of s.errors) failures.push({name:p+'runtime error',error});
  }
  return { status: failures.length ? 'FAIL' : 'PASS', failures, warnings, hardware: 'PENDING' };
}

export function evaluateBundle(bundle, budgets) {
  const failures = [];
  const routes = bundle?.routes ?? {};
  function jsLimit(name, route, limit) {
    const kb = routes[route]?.jsGzipKB;
    if (!Number.isFinite(kb) || kb < 0) {
      failures.push({ name, measured: kb ?? null, limit });
      return;
    }
    const bytes = Math.round(kb * 1024);
    if (bytes > limit) failures.push({ name, measured: bytes, limit });
  }
  jsLimit('game first visit JS gzip bytes', 'gameFirstVisit', budgets.javascriptGzipBytes);
  jsLimit('atlas cover JS gzip bytes', 'atlasCover', budgets.atlasJavascriptGzipBytes);
  jsLimit('atlas projects JS gzip bytes', 'atlasProjects', budgets.atlasJavascriptGzipBytes);
  for (const route of ['atlasCover', 'atlasProjects']) {
    if (routes[route]?.threeJs !== false) failures.push({ name: route + ': three.js loaded', measured: routes[route]?.threeJs ?? null, limit: false });
  }
  return { status: failures.length ? 'FAIL' : 'PASS', failures };
}

export function pixelDiff(a, b, threshold) {
  if (a.width !== b.width || a.height !== b.height || a.data.length !== b.data.length) throw new Error('Image dimensions differ');
  const count = a.width * a.height;
  if (!count || a.data.length !== count * 4) throw new Error('Invalid RGBA data');
  let changed = 0, total = 0;
  const diff = Buffer.alloc(a.data.length);
  for (let i=0;i<a.data.length;i+=4) {
    const d = [0,1,2].map(c=>Math.abs(a.data[i+c]-b.data[i+c]));
    total += d[0]+d[1]+d[2];
    const significant = Math.max(...d) > threshold.channelDelta;
    if (significant) changed++;
    diff[i]=significant?255:Math.round(a.data[i]*0.25);
    diff[i+1]=significant?30:Math.round(a.data[i+1]*0.25);
    diff[i+2]=significant?40:Math.round(a.data[i+2]*0.25);
    diff[i+3]=255;
  }
  const changedFraction = changed/count, meanDelta = total/(count*3);
  return {changedFraction,meanDelta,reviewRequired:changedFraction>threshold.maxChangedFraction||meanDelta>threshold.maxMeanDelta,diff};
}
