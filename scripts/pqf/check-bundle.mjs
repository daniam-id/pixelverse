#!/usr/bin/env node
// Thin CLI gate over the bundle measurement: reads renders/m7/bundle.json (written by
// scripts/measure-bundle.mjs) and the single budget source scripts/pqf/budgets.json,
// and exits non-zero when a hard limit is breached.
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { evaluateBundle, readJson, validateBudgets } from './core.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const bundlePath = path.join(ROOT, 'renders/m7/bundle.json');
const budgetsPath = path.join(ROOT, 'scripts/pqf/budgets.json');

if (!existsSync(bundlePath)) {
  console.error('Missing renders/m7/bundle.json — run `node scripts/measure-bundle.mjs` first.');
  process.exit(1);
}

const budgets = validateBudgets(readJson(budgetsPath));
const bundle = readJson(bundlePath);
const result = evaluateBundle(bundle, budgets);
const routes = bundle.routes ?? {};
const kb = (value) => (value === undefined ? '?' : value);
console.log(`game first visit  ${kb(routes.gameFirstVisit?.jsGzipKB)} KB gzip (limit ${budgets.javascriptGzipBytes / 1024} KB)`);
console.log(`atlas cover       ${kb(routes.atlasCover?.jsGzipKB)} KB gzip (limit ${budgets.atlasJavascriptGzipBytes / 1024} KB, three=${routes.atlasCover?.threeJs})`);
console.log(`atlas projects    ${kb(routes.atlasProjects?.jsGzipKB)} KB gzip (limit ${budgets.atlasJavascriptGzipBytes / 1024} KB, three=${routes.atlasProjects?.threeJs})`);
for (const failure of result.failures) console.log(`FAIL ${failure.name}: measured ${failure.measured}, limit ${failure.limit}`);
console.log(result.status === 'PASS' ? 'BUNDLE BUDGETS PASSED' : `BUNDLE BUDGETS FAILED (${result.failures.length})`);
process.exit(result.status === 'PASS' ? 0 : 1);
