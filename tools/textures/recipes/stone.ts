import {
  P,
  bayer4,
  hash2,
  mulberry32,
  plot,
  tileNoise,
  wrap,
  type Recipe,
  type TextureCanvas,
} from '../palette';

interface AshlarOptions {
  courses: number;
  blockWidth: number;
  ramp: readonly number[];
  mortar: number;
  baseTone: number;
  darkChance: number;
  lightChance: number;
  chipChance: number;
  speckle: number;
  roughBlock: number;
  roughMortar: number;
  seedOffset: number;
}

function drawAshlar(c: TextureCanvas, o: AshlarOptions): void {
  const S = c.size;
  const courseH = S / o.courses;
  const seed = c.seed + o.seedOffset;

  for (let y = 0; y < S; y++) {
    const row = Math.floor(y / courseH);
    const ly = y - row * courseH;
    const offset = (row % 2) * (o.blockWidth / 2);
    for (let x = 0; x < S; x++) {
      const tx = wrap(x + offset, S);
      const col = Math.floor(tx / o.blockWidth);
      const lx = tx - col * o.blockWidth;
      const blockSeed = seed + row * 131 + col * 977;

      if (ly === 0 || lx === 0) {
        plot(c, x, y, o.mortar, 0.14 + hash2(x, y, seed + 5) * 0.06, o.roughMortar);
        continue;
      }

      const toneRoll = hash2(col, row, blockSeed);
      let tone = o.baseTone;
      if (toneRoll < o.darkChance) tone = o.baseTone - 1;
      else if (toneRoll > 1 - o.lightChance) tone = o.baseTone + 1;
      tone = Math.max(0, Math.min(o.ramp.length - 1, tone));

      let color = o.ramp[tone];
      let h = 0.68 + hash2(col, row, blockSeed + 3) * 0.08;
      let r = o.roughBlock + (hash2(col, row, blockSeed + 4) - 0.5) * 0.06;

      const isTop = ly === 1;
      const isLeft = lx === 1;
      const isBottom = ly === courseH - 1;
      const isRight = lx === o.blockWidth - 1;

      if (isTop || isLeft) {
        color = o.ramp[Math.min(o.ramp.length - 1, tone + 1)];
        h += 0.12;
      } else if (isBottom || isRight) {
        color = o.ramp[Math.max(0, tone - 1)];
        h -= 0.14;
      } else {
        const cx = Math.floor(lx / 2);
        const cy = Math.floor(ly / 2);
        const cluster = hash2(cx + col * 17, cy + row * 19, blockSeed + 11);
        if (cluster < o.speckle) {
          color = o.ramp[Math.max(0, tone - 1)];
          h -= 0.05;
        } else if (cluster > 1 - o.speckle * 0.7) {
          color = o.ramp[Math.min(o.ramp.length - 1, tone + 1)];
          h += 0.05;
        }
      }

      if (hash2(col, row, blockSeed + 21) < o.chipChance) {
        const corner = Math.floor(hash2(col, row, blockSeed + 22) * 4);
        const depth = 1 + Math.floor(hash2(col, row, blockSeed + 23) * 2);
        const corners: [number, number][] = [
          [1, 1],
          [o.blockWidth - 1, 1],
          [1, courseH - 1],
          [o.blockWidth - 1, courseH - 1],
        ];
        const [cx0, cy0] = corners[corner];
        const sx = cx0 === 1 ? 1 : -1;
        const sy = cy0 === 1 ? 1 : -1;
        for (let i = 0; i < depth; i++) {
          for (let j = 0; j < depth - i; j++) {
            if (lx === cx0 + sx * i && ly === cy0 + sy * j) {
              color = o.mortar;
              h = 0.2;
              r = o.roughMortar;
            }
          }
        }
      }

      plot(c, x, y, color, h, r);
    }
  }
}

function drawCrack(
  c: TextureCanvas,
  x0: number,
  y0: number,
  length: number,
  color: number,
  highlight: number,
  seed: number,
): void {
  let x = x0;
  for (let i = 0; i < length; i++) {
    plot(c, x, y0 + i, color, 0.24, 0.97);
    if (i > 0 && hash2(i, seed, 3) > 0.55) plot(c, x + 1, y0 + i, highlight, 0.62, 0.9);
    const step = hash2(i, seed, 7);
    if (step < 0.3) x -= 1;
    else if (step > 0.7) x += 1;
  }
}

export const limestone: Recipe = (c) => {
  drawAshlar(c, {
    courses: 4,
    blockWidth: 16,
    ramp: [P.shadowStone, P.weatheredStone, P.warmLimestone, P.cloudCream],
    mortar: P.shadowStone,
    baseTone: 2,
    darkChance: 0.28,
    lightChance: 0.1,
    chipChance: 0.35,
    speckle: 0.1,
    roughBlock: 0.84,
    roughMortar: 0.95,
    seedOffset: 11,
  });
  c.normalStrength = 2.2;
};

export const weatheredStone: Recipe = (c) => {
  const S = c.size;
  const seed = c.seed;
  drawAshlar(c, {
    courses: 4,
    blockWidth: 16,
    ramp: [P.ink, P.shadowStone, P.weatheredStone, P.warmLimestone],
    mortar: P.shadowStone,
    baseTone: 2,
    darkChance: 0.35,
    lightChance: 0.18,
    chipChance: 0.55,
    speckle: 0.14,
    roughBlock: 0.88,
    roughMortar: 0.96,
    seedOffset: 23,
  });
  const rnd = mulberry32(seed + 77);
  for (let k = 0; k < 3; k++) {
    const x0 = Math.floor(rnd() * S);
    const y0 = Math.floor(rnd() * S);
    const len = 5 + Math.floor(rnd() * 4);
    drawCrack(c, x0, y0, len, P.ink, P.weatheredStone, seed + k * 31);
  }
  c.normalStrength = 2.4;
};

export const mossyStone: Recipe = (c) => {
  const S = c.size;
  const seed = c.seed;
  const courses = 4;
  const bw = 16;
  drawAshlar(c, {
    courses,
    blockWidth: bw,
    ramp: [P.ink, P.shadowStone, P.weatheredStone, P.warmLimestone],
    mortar: P.shadowStone,
    baseTone: 2,
    darkChance: 0.3,
    lightChance: 0.12,
    chipChance: 0.45,
    speckle: 0.12,
    roughBlock: 0.88,
    roughMortar: 0.96,
    seedOffset: 101,
  });
  const courseH = S / courses;
  const moss = new Uint8Array(S * S);
  for (let y = 0; y < S; y++) {
    const row = Math.floor(y / courseH);
    const ly = y - row * courseH;
    const offset = (row % 2) * (bw / 2);
    for (let x = 0; x < S; x++) {
      const tx = wrap(x + offset, S);
      const col = Math.floor(tx / bw);
      const lx = tx - col * bw;
      const minD = Math.min(ly, lx, courseH - ly, bw - lx);
      const n = tileNoise(x, y, S, 4, seed + 31);
      const bias = minD === 0 ? 0.45 : minD === 1 ? 0.36 : minD === 2 ? 0.14 : 0.08;
      const bottomBias = ly > courseH / 2 ? 0.06 : 0;
      const m = n * 0.66 + bias + bottomBias + (hash2(x, y, seed + 32) - 0.5) * 0.1;
      const threshold = 0.74 + (bayer4(x, y) - 0.5) * 0.06;
      if (m > threshold) moss[y * S + x] = 1;
    }
  }
  const isMoss = (x: number, y: number) => moss[wrap(y, S) * S + wrap(x, S)] === 1;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      if (!isMoss(x, y)) continue;
      const top = !isMoss(x, y - 1);
      const bottom = !isMoss(x, y + 1);
      const left = !isMoss(x - 1, y);
      let color = P.moss;
      let h = 0.8;
      if (top || left) {
        color = hash2(x, y, seed + 43) > 0.35 ? P.sunlitLeaf : P.moss;
        h = 0.88;
      } else if (bottom) {
        color = P.deepPine;
        h = 0.72;
      } else if (hash2(x >> 1, y >> 1, seed + 41) < 0.3) {
        color = P.deepPine;
        h = 0.76;
      } else if (hash2(x >> 1, y >> 1, seed + 42) > 0.9) {
        color = P.sunlitLeaf;
        h = 0.86;
      }
      plot(c, x, y, color, h, 0.96);
    }
  }
  c.normalStrength = 2.4;
};

export const cliffRock: Recipe = (c) => {
  const S = c.size;
  const seed = c.seed;
  const ramp = [P.ink, P.shadowStone, P.sepia, P.weatheredStone, P.warmLimestone];
  const rnd = mulberry32(seed + 5);
  const bandCount = 8;
  const thickness: number[] = [];
  let total = 0;
  for (let i = 0; i < bandCount; i++) {
    const t = 6 + Math.floor(rnd() * 5);
    thickness.push(t);
    total += t;
  }
  let diff = S - total;
  let guard = 0;
  while (diff !== 0 && guard < 1000) {
    const i = guard % bandCount;
    if (diff > 0) {
      thickness[i]++;
      diff--;
    } else if (thickness[i] > 4) {
      thickness[i]--;
      diff++;
    }
    guard++;
  }
  const cum: number[] = [0];
  for (let i = 0; i < bandCount; i++) cum.push(cum[i] + thickness[i]);

  const toneChoices = [1, 2, 2, 3, 3, 4];
  const bandTone: number[] = [];
  for (let i = 0; i < bandCount; i++) {
    bandTone.push(toneChoices[Math.floor(rnd() * toneChoices.length)]);
  }
  const p1 = rnd() * Math.PI * 2;
  const p2 = rnd() * Math.PI * 2;
  const p3 = rnd() * Math.PI * 2;
  const wave = new Int32Array(S);
  for (let x = 0; x < S; x++) {
    wave[x] = Math.round(
      2.2 * Math.sin((2 * Math.PI * 2 * x) / S + p1) +
        1.5 * Math.sin((2 * Math.PI * 3 * x) / S + p2) +
        1.0 * Math.sin((2 * Math.PI * 5 * x) / S + p3),
    );
  }
  const chunkW: number[] = [];
  const chunkOff: number[] = [];
  for (let b = 0; b < bandCount; b++) {
    chunkW.push(16 + Math.floor(rnd() * 14));
    chunkOff.push(Math.floor(rnd() * S));
  }

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const s = wrap(y + wave[x], S);
      let b = 0;
      while (b < bandCount - 1 && s >= cum[b + 1]) b++;
      const local = s - cum[b];
      const th = thickness[b];
      const baseTone = bandTone[b];

      const chunk = Math.floor((x + chunkOff[b]) / chunkW[b]);
      const chunkShift = Math.floor(hash2(chunk, b, seed + 13) * 3) - 1;
      const tone = Math.max(1, Math.min(4, baseTone + chunkShift));
      let h = 0.45 + 0.05 * b + (hash2(chunk, b, seed + 14) - 0.5) * 0.1;
      let r = 0.92;

      let color = ramp[tone];
      if (local === 0) {
        color = ramp[Math.min(4, tone + 1)];
        h += 0.18;
      } else if (local === th - 1) {
        color = ramp[Math.max(0, tone - 1)];
        h -= 0.15;
      } else {
        const cluster = hash2(x >> 1, y >> 1, seed + 19);
        if (cluster < 0.07) {
          color = ramp[Math.max(0, tone - 1)];
          h -= 0.05;
        } else if (cluster > 0.94) {
          color = ramp[Math.min(4, tone + 1)];
          h += 0.05;
        }
      }

      // vertical seam between chunks
      const localChunkX = wrap(x + chunkOff[b], chunkW[b]);
      if (localChunkX === 0 && local > 0 && local < th - 1) {
        color = P.ink;
        h = 0.14;
        r = 0.97;
      } else if (localChunkX === 1 && local > 0 && local < th - 1) {
        color = ramp[Math.min(4, tone + 1)];
        h = 0.62;
      }

      plot(c, x, y, color, h, r);
    }
  }

  // vertical fractures crossing each band
  for (let b = 0; b < bandCount; b++) {
    const cracks = 1 + Math.floor(rnd() * 2);
    for (let k = 0; k < cracks; k++) {
      const x0 = Math.floor(rnd() * S);
      const phase = rnd() * Math.PI * 2;
      for (let local = 0; local < thickness[b]; local++) {
        const x = wrap(Math.round(x0 + 0.7 * Math.sin(local * 1.1 + phase)), S);
        const y = wrap(cum[b] + local - wave[x], S);
        plot(c, x, y, P.ink, 0.12, 0.97);
        if (local > 0 && local < thickness[b] - 1) {
          plot(c, x + 1, y, ramp[Math.min(4, bandTone[b] + 1)], 0.56, 0.9);
        }
      }
    }
  }

  // embedded quartz pebbles
  for (let k = 0; k < 4; k++) {
    const px = Math.floor(rnd() * S);
    const py = Math.floor(rnd() * S);
    plot(c, px, py, P.warmLimestone, 0.86, 0.78);
    plot(c, px + 1, py, P.warmLimestone, 0.84, 0.78);
    plot(c, px, py + 1, P.weatheredStone, 0.8, 0.82);
    plot(c, px + 1, py + 1, P.shadowStone, 0.7, 0.88);
  }
  c.normalStrength = 2.6;
};

export const plaster: Recipe = (c) => {
  const S = c.size;
  const seed = c.seed;
  const ramp = [P.weatheredStone, P.warmLimestone, P.parchment, P.cloudCream];
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const n = tileNoise(x, y, S, 2, seed + 3) * 0.8 + tileNoise(x, y, S, 4, seed + 4) * 0.2;
      let color = ramp[2];
      if (n < 0.28) color = ramp[1];
      else if (n < 0.31) color = bayer4(x, y) < (n - 0.28) / 0.03 ? ramp[2] : ramp[1];
      else if (n > 0.74) color = ramp[3];
      else if (n > 0.71) color = bayer4(x, y) < (n - 0.71) / 0.03 ? ramp[3] : ramp[2];
      const h = 0.5 + (n - 0.5) * 0.08;
      plot(c, x, y, color, h, 0.86 + (n - 0.5) * 0.04);
    }
  }
  const rnd = mulberry32(seed + 17);
  // trowel arcs
  for (let k = 0; k < 4; k++) {
    const x0 = Math.floor(rnd() * S);
    const y0 = Math.floor(rnd() * S);
    const len = 4 + Math.floor(rnd() * 3);
    for (let i = 0; i < len; i++) {
      plot(c, x0 + i, y0 - Math.floor((i * i) / 8), ramp[3], 0.54, 0.84);
    }
  }
  // hairline cracks with a lit edge
  for (let k = 0; k < 2; k++) {
    let x = Math.floor(rnd() * S);
    let y = Math.floor(rnd() * S);
    const len = 12 + Math.floor(rnd() * 5);
    for (let i = 0; i < len; i++) {
      plot(c, x, y, i < 2 ? P.shadowStone : P.weatheredStone, 0.24, 0.95);
      if (i > 0 && hash2(i, k, seed + 71) > 0.45) plot(c, x + 1, y, P.cloudCream, 0.62, 0.86);
      if (i > 2 && i < len - 2 && hash2(i, k, seed + 72) < 0.14) {
        const dir = hash2(i, k, seed + 73) < 0.5 ? 1 : -1;
        x += dir;
        plot(c, x, y, P.weatheredStone, 0.24, 0.95);
      }
      y += 1;
    }
  }
  // small moisture stain near the bottom
  const sx = Math.floor(rnd() * S);
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -3; dx <= 3; dx++) {
      const d = (dx * dx) / 9 + (dy * dy) / 4;
      if (d < 1 && bayer4(sx + dx, S - 3 + dy) > d * 0.7) {
        plot(c, sx + dx, S - 3 + dy, P.warmLimestone, 0.48, 0.9);
      }
    }
  }
  c.normalStrength = 3.0;
};
