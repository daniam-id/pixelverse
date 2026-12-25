#!/usr/bin/env node
// Downloads the latin woff2 subsets and OFL license texts for PIXELVERSE's
// self-hosted typefaces from Google Fonts. Run from the repo root:
//   node tools/identity/fetch-fonts.mjs
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..');
const OUT = path.join(ROOT, 'public/fonts');
const LICENSES = path.join(OUT, 'licenses');
const UA =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';

const FAMILIES = [
  {
    name: 'Pixelify Sans',
    query: 'family=Pixelify+Sans:wght@400;600;700',
    slug: 'pixelifysans',
    files: { normal: 'PixelifySans-latin.woff2' },
  },
  {
    name: 'Alegreya',
    query: 'family=Alegreya:ital,wght@0,400;0,500;0,700;1,400',
    slug: 'alegreya',
    files: { normal: 'Alegreya-latin.woff2', italic: 'Alegreya-latin-italic.woff2' },
  },
  {
    name: 'Inter',
    query: 'family=Inter:wght@400;500;600',
    slug: 'inter',
    files: { normal: 'Inter-latin.woff2' },
  },
  {
    name: 'JetBrains Mono',
    query: 'family=JetBrains+Mono:wght@400;600',
    slug: 'jetbrainsmono',
    files: { normal: 'JetBrainsMono-latin.woff2' },
  },
];

function parseLatinBlocks(css) {
  const blocks = [];
  const re = /\/\*\s*([a-z-]+)\s*\*\/\s*@font-face\s*\{([^}]+)\}/g;
  let m;
  while ((m = re.exec(css))) {
    const subset = m[1];
    const body = m[2];
    if (subset !== 'latin') continue;
    const style = /font-style:\s*([a-z]+)/.exec(body)?.[1] ?? 'normal';
    const weight = /font-weight:\s*([^;]+)/.exec(body)?.[1]?.trim() ?? '400';
    const url = /url\((https:\/\/[^)]+)\)/.exec(body)?.[1];
    if (url) blocks.push({ style, weight, url });
  }
  return blocks;
}

async function fetchText(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.text();
}

async function fetchBinary(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

await fs.mkdir(LICENSES, { recursive: true });
let total = 0;

for (const family of FAMILIES) {
  const css = await fetchText(`https://fonts.googleapis.com/css2?${family.query}&display=swap`);
  const blocks = parseLatinBlocks(css);
  for (const style of Object.keys(family.files)) {
    const match = blocks.find((b) => b.style === style);
    if (!match) throw new Error(`No latin ${style} block for ${family.name}`);
    const bytes = await fetchBinary(match.url);
    const dest = path.join(OUT, family.files[style]);
    await fs.writeFile(dest, bytes);
    total += bytes.length;
    console.log(`${family.files[style]}  ${(bytes.length / 1024).toFixed(1)} KB  weights ${match.weight}`);
  }
  const license = await fetchText(
    `https://raw.githubusercontent.com/google/fonts/main/ofl/${family.slug}/OFL.txt`,
  );
  await fs.writeFile(path.join(LICENSES, `OFL-${family.slug}.txt`), license);
  console.log(`licenses/OFL-${family.slug}.txt`);
}

console.log(`Total woff2 payload: ${(total / 1024).toFixed(1)} KB`);
