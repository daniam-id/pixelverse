import {
  P,
  bayer4,
  dither2,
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
  /** Dark -> light ramp; index 0 is the deepest crevice tone. */
  ramp: readonly number[];
  mortar: number;
  joint: number;
  baseTone: number;
  darkChance: number;
  lightChance: number;
  chipChance: number;
  crackChance: number;
  roughBlock: number;
  roughMortar: number;
  seedOffset: number;
}

function drawAshlar(c: TextureCanvas, o: AshlarOptions): void {
  const S = c.size;
  const courseH = S / o.courses;
  const seed = c.seed + o.seedOffset;
  const maxTone = o.ramp.length - 1;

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
        const isJoint = ly === 0 && lx === 0;
        plot(
          c,
          x,
          y,
          isJoint ? o.joint : o.mortar,
          0.12 + hash2(x, y, seed + 5) * 0.05,
          o.roughMortar,
        );
        continue;
      }

      const roll = hash2(col, row, blockSeed);
      let tone = o.baseTone;
      if (roll < o.darkChance) tone = o.baseTone - 1;
      else if (roll > 1 - o.lightChance) tone = o.baseTone + 1;
      tone = Math.max(1, Math.min(maxTone, tone));

      let color = o.ramp[tone];
      let h = 0.62 + hash2(col, row, blockSeed + 3) * 0.06;
      let r = o.roughBlock + (hash2(col, row, blockSeed + 4) - 0.5) * 0.06;

      const isTop = ly === 1;
      const isLeft = lx === 1;
      const isBottom = ly === courseH - 1;
      const isRight = lx === o.blockWidth - 1;

      if (isTop && isLeft) {
        color = o.ramp[Math.min(maxTone, tone + 1)];
        h += 0.16;
        r -= 0.05;
      } else if (isTop || isLeft) {
        color = o.ramp[Math.min(maxTone, tone + 1)];
        h += 0.13;
        r -= 0.04;
      } else if (isBottom && isRight) {
        color = o.ramp[Math.max(0, tone - 2)];
        h -= 0.15;
        r += 0.05;
      } else if (isBottom || isRight) {
        color = o.ramp[Math.max(0, tone - 1)];
        h -= 0.12;
        r += 0.04;
      } else {
        // 2x2 chisel clusters on the block face
        const cx = Math.floor(lx / 2);
        const cy = Math.floor(ly / 2);
        const cluster = hash2(cx + col * 17, cy + row * 19, blockSeed + 11);
        if (cluster < 0.08) {
          color = o.ramp[Math.max(0, tone - 1)];
          h -= 0.035;
        } else if (cluster > 0.92) {
          color = o.ramp[Math.min(maxTone, tone + 1)];
          h += 0.035;
        }
      }

      // chipped corner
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
              h = 0.18;
              r = o.roughMortar;
            }
          }
        }
      }

      // hairline crack through the block face
      if (hash2(col, row, blockSeed + 31) < o.crackChance) {
        const vertical = hash2(col, row, blockSeed + 32) < 0.5;
        const start = 2 + Math.floor(hash2(col, row, blockSeed + 33) * 5);
        if (vertical) {
          for (let yy = 1; yy < courseH - 1; yy++) {
            const wobble = yy > 3 && hash2(yy, col, blockSeed + 34) > 0.6 ? 1 : 0;
            if (lx === start + wobble) {
              color = yy <= 2 ? o.joint : o.mortar;
              h = 0.24;
              r = o.roughMortar;
            } else if (
              lx === start + wobble + 1 &&
              yy > 1 &&
              yy < courseH - 2 &&
              hash2(yy, col, blockSeed + 37) > 0.35
            ) {
              color = o.ramp[Math.min(maxTone, tone + 1)];
              h = 0.56;
            }
          }
        } else {
          const cy = 2 + Math.floor(hash2(col, row, blockSeed + 35) * (courseH - 4));
          for (let xx = 1; xx < o.blockWidth - 1; xx++) {
            const wobble = xx > 6 && hash2(xx, row, blockSeed + 36) > 0.6 ? 1 : 0;
            if (ly === cy + wobble) {
              color = xx <= 3 ? o.joint : o.mortar;
              h = 0.24;
              r = o.roughMortar;
            } else if (
              ly === cy + wobble + 1 &&
              xx > 1 &&
              xx < o.blockWidth - 2 &&
              hash2(xx, row, blockSeed + 38) > 0.35
            ) {
              color = o.ramp[Math.min(maxTone, tone + 1)];
              h = 0.56;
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
  vertical: boolean,
): void {
  let x = x0;
  let y = y0;
  for (let i = 0; i < length; i++) {
    plot(c, x, y, i < 2 ? color : P.shadowStone, 0.22, 0.96);
    if (vertical) {
      if (i > 0 && hash2(i, seed, 3) > 0.55) plot(c, x + 1, y, highlight, 0.58, 0.88);
      if (i > 1 && i < length - 1) {
        const step = hash2(i, seed, 7);
        if (step < 0.28) x -= 1;
        else if (step > 0.72) x += 1;
      }
      y += 1;
    } else {
      if (i > 0 && hash2(i, seed, 3) > 0.55) plot(c, x, y + 1, highlight, 0.58, 0.88);
      if (i > 1 && i < length - 1) {
        const step = hash2(i, seed, 7);
        if (step < 0.28) y -= 1;
        else if (step > 0.72) y += 1;
      }
      x += 1;
    }
  }
}

function drawPock(c: TextureCanvas, x: number, y: number, dark: number, light: number): void {
  plot(c, x, y, dark, 0.2, 0.96);
  plot(c, x + 1, y, P.shadowStone, 0.34, 0.94);
  plot(c, x, y + 1, P.shadowStone, 0.34, 0.94);
  plot(c, x + 1, y + 1, light, 0.62, 0.88);
}

export const limestone: Recipe = (c) => {
  const S = c.size;
  const seed = c.seed;
  drawAshlar(c, {
    courses: 4,
    blockWidth: 16,
    ramp: [P.ink, P.shadowStone, P.weatheredStone, P.warmLimestone, P.cloudCream],
    mortar: P.shadowStone,
    joint: P.ink,
    baseTone: 3,
    darkChance: 0.22,
    lightChance: 0.14,
    chipChance: 0.3,
    crackChance: 0.08,
    roughBlock: 0.84,
    roughMortar: 0.95,
    seedOffset: 11,
  });
  const rnd = mulberry32(seed + 61);
  drawCrack(
    c,
    Math.floor(rnd() * S),
    Math.floor(rnd() * S),
    7 + Math.floor(rnd() * 3),
    P.ink,
    P.cloudCream,
    seed + 62,
    true,
  );
  drawPock(c, Math.floor(rnd() * S), Math.floor(rnd() * S), P.shadowStone, P.cloudCream);
  drawPock(c, Math.floor(rnd() * S), Math.floor(rnd() * S), P.shadowStone, P.cloudCream);
  c.normalStrength = 2.4;
};

export const weatheredStone: Recipe = (c) => {
  const S = c.size;
  const seed = c.seed;
  drawAshlar(c, {
    courses: 4,
    blockWidth: 16,
    ramp: [P.ink, P.shadowStone, P.sepia, P.weatheredStone, P.warmLimestone],
    mortar: P.shadowStone,
    joint: P.ink,
    baseTone: 3,
    darkChance: 0.34,
    lightChance: 0.14,
    chipChance: 0.55,
    crackChance: 0.22,
    roughBlock: 0.88,
    roughMortar: 0.96,
    seedOffset: 23,
  });
  const rnd = mulberry32(seed + 77);
  for (let k = 0; k < 3; k++) {
    const vertical = k !== 1;
    drawCrack(
      c,
      Math.floor(rnd() * S),
      Math.floor(rnd() * S),
      6 + Math.floor(rnd() * 4),
      P.ink,
      P.warmLimestone,
      seed + k * 31,
      vertical,
    );
  }
  for (let k = 0; k < 3; k++) {
    drawPock(
      c,
      Math.floor(rnd() * S),
      Math.floor(rnd() * S),
      P.ink,
      P.warmLimestone,
    );
  }
  c.normalStrength = 2.5;
};

function drawMoss(c: TextureCanvas, courses: number, blockWidth: number, seed: number): void {
  const S = c.size;
  const courseH = S / courses;
  const moss = new Uint8Array(S * S);
  for (let y = 0; y < S; y++) {
    const row = Math.floor(y / courseH);
    const ly = y - row * courseH;
    const offset = (row % 2) * (blockWidth / 2);
    for (let x = 0; x < S; x++) {
      const tx = wrap(x + offset, S);
      const col = Math.floor(tx / blockWidth);
      const lx = tx - col * blockWidth;
      const minD = Math.min(ly, lx, courseH - ly, blockWidth - lx);
      const n = tileNoise(x, y, S, 4, seed + 31) * 0.65 + tileNoise(x, y, S, 8, seed + 32) * 0.35;
      const bias = minD === 0 ? 0.44 : minD === 1 ? 0.34 : minD === 2 ? 0.18 : minD === 3 ? 0.06 : 0;
      const m = n + bias + (hash2(x, y, seed + 33) - 0.5) * 0.12;
      if (m > 0.72) moss[y * S + x] = 1;
    }
  }
  const isMoss = (x: number, y: number) => moss[wrap(y, S) * S + wrap(x, S)] === 1;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      if (!isMoss(x, y)) continue;
      const top = !isMoss(x, y - 1);
      const bottom = !isMoss(x, y + 1);
      const left = !isMoss(x - 1, y);
      const right = !isMoss(x + 1, y);
      let color = P.moss;
      let h = 0.8;
      if (top || left) {
        color = hash2(x, y, seed + 43) > 0.3 ? P.sunlitLeaf : P.moss;
        h = 0.88;
      } else if (bottom || right) {
        color = P.deepPine;
        h = 0.72;
      } else {
        const cluster = hash2(x >> 1, y >> 1, seed + 41);
        if (cluster < 0.28) {
          color = P.deepPine;
          h = 0.76;
        } else if (cluster > 0.84) {
          color = P.sunlitLeaf;
          h = 0.86;
        }
      }
      plot(c, x, y, color, h, 0.96);
    }
  }
}

export const mossyStone: Recipe = (c) => {
  const S = c.size;
  const seed = c.seed;
  drawAshlar(c, {
    courses: 4,
    blockWidth: 16,
    ramp: [P.ink, P.shadowStone, P.sepia, P.weatheredStone, P.warmLimestone],
    mortar: P.shadowStone,
    joint: P.ink,
    baseTone: 3,
    darkChance: 0.28,
    lightChance: 0.12,
    chipChance: 0.45,
    crackChance: 0.22,
    roughBlock: 0.88,
    roughMortar: 0.96,
    seedOffset: 101,
  });
  drawMoss(c, 4, 16, seed);
  const rnd = mulberry32(seed + 91);
  drawCrack(
    c,
    Math.floor(rnd() * S),
    Math.floor(rnd() * S),
    6 + Math.floor(rnd() * 3),
    P.ink,
    P.warmLimestone,
    seed + 92,
    true,
  );
  c.normalStrength = 2.5;
};

export const cliffRock: Recipe = (c) => {
  const S = c.size;
  const seed = c.seed;
  const ramp = [P.ink, P.shadowStone, P.sepia, P.weatheredStone, P.warmLimestone, P.cloudCream];
  const maxTone = ramp.length - 1;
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
    } else if (thickness[i] > 5) {
      thickness[i]--;
      diff++;
    }
    guard++;
  }
  const cum: number[] = [0];
  for (let i = 0; i < bandCount; i++) cum.push(cum[i] + thickness[i]);

  const toneChoices = [1, 2, 2, 3, 3, 3, 4, 4, 5];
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
      2.0 * Math.sin((2 * Math.PI * 2 * x) / S + p1) +
        1.2 * Math.sin((2 * Math.PI * 3 * x) / S + p2) +
        0.8 * Math.sin((2 * Math.PI * 5 * x) / S + p3),
    );
  }
  const chunkW: number[] = [];
  const chunkOff: number[] = [];
  for (let b = 0; b < bandCount; b++) {
    chunkW.push(12 + Math.floor(rnd() * 8));
    chunkOff.push(Math.floor(rnd() * S));
  }

  interface Dash {
    x0: number;
    local: number;
    len: number;
    delta: number;
  }
  const dashes: Dash[][] = [];
  for (let b = 0; b < bandCount; b++) {
    const list: Dash[] = [];
    const th = thickness[b];
    const count = 4 + Math.floor(rnd() * 3);
    for (let k = 0; k < count; k++) {
      if (th < 5) break;
      list.push({
        x0: Math.floor(rnd() * S),
        local: 2 + Math.floor(rnd() * (th - 4)),
        len: 2 + Math.floor(rnd() * 4),
        delta: rnd() < 0.55 ? -1 : 1,
      });
    }
    dashes.push(list);
  }

  interface Fracture {
    x0: number;
    phase: number;
  }
  const fractures: Fracture[][] = [];
  for (let b = 0; b < bandCount; b++) {
    const list: Fracture[] = [];
    const count = 1 + Math.floor(rnd() * 2);
    for (let k = 0; k < count; k++) {
      list.push({ x0: Math.floor(rnd() * S), phase: rnd() * Math.PI * 2 });
    }
    fractures.push(list);
  }

  interface Pebble {
    x: number;
    y: number;
    w: number;
  }
  const pebbles: Pebble[] = [];
  for (let k = 0; k < 5; k++) {
    pebbles.push({ x: Math.floor(rnd() * S), y: Math.floor(rnd() * S), w: rnd() < 0.5 ? 2 : 3 });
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
      const tone = Math.max(1, Math.min(maxTone, baseTone + chunkShift));
      let h = 0.42 + 0.03 * b + (hash2(chunk, b, seed + 14) - 0.5) * 0.08;
      let r = 0.92 + (hash2(chunk, b, seed + 15) - 0.5) * 0.04;

      let color = ramp[tone];

      if (local === 0) {
        color = ramp[Math.min(maxTone, tone + 1)];
        h += 0.16;
        r -= 0.05;
      } else if (local === th - 1) {
        color = ramp[Math.max(0, tone - 1)];
        h -= 0.14;
        r += 0.04;
      } else {
        for (const d of dashes[b]) {
          if (d.local === local) {
            const dx = wrap(x - d.x0, S);
            if (dx < d.len) {
              color = ramp[Math.max(0, Math.min(maxTone, tone + d.delta))];
              h += d.delta * 0.035;
              break;
            }
          }
        }
      }

      const localChunkX = wrap(x + chunkOff[b], chunkW[b]);
      if (localChunkX === 0 && local > 0 && local < th - 1) {
        color = P.ink;
        h = 0.14;
        r = 0.97;
      } else if (localChunkX === 1 && local > 0 && local < th - 1) {
        color = ramp[Math.min(maxTone, tone + 1)];
        h = 0.6;
      }

      plot(c, x, y, color, h, r);
    }
  }

  // vertical fractures crossing each band
  for (let b = 0; b < bandCount; b++) {
    for (const f of fractures[b]) {
      for (let local = 0; local < thickness[b]; local++) {
        const x = wrap(Math.round(f.x0 + 0.8 * Math.sin(local * 1.1 + f.phase)), S);
        const y = wrap(cum[b] + local - wave[x], S);
        plot(c, x, y, P.ink, 0.12, 0.97);
        if (local > 0 && local < thickness[b] - 1) {
          plot(c, x + 1, y, ramp[Math.min(maxTone, bandTone[b] + 1)], 0.56, 0.9);
        }
      }
    }
  }

  // embedded quartz pebbles
  for (const pb of pebbles) {
    for (let dy = 0; dy < 2; dy++) {
      for (let dx = 0; dx < pb.w; dx++) {
        const lit = dx === 0 && dy === 0;
        const shade = dx === pb.w - 1 && dy === 1;
        plot(
          c,
          pb.x + dx,
          pb.y + dy,
          lit ? P.cloudCream : shade ? P.shadowStone : P.warmLimestone,
          lit ? 0.86 : shade ? 0.66 : 0.78,
          shade ? 0.86 : 0.78,
        );
      }
    }
  }
  c.normalStrength = 2.6;
};

export const plaster: Recipe = (c) => {
  const S = c.size;
  const seed = c.seed;
  const rnd = mulberry32(seed + 17);

  // subtle two-tone cream wash: cloudCream light over parchment, ordered-dithered at the edges
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const n = tileNoise(x, y, S, 2, seed + 3) * 0.7 + tileNoise(x, y, S, 4, seed + 4) * 0.3;
      const color = dither2(x, y, P.parchment, P.cloudCream, (n - 0.42) / 0.16);
      const tooth = hash2(x >> 1, y >> 1, seed + 9) > 0.5 ? 0.035 : -0.035;
      const h = 0.5 + (n - 0.5) * 0.05 + tooth;
      plot(c, x, y, color, h, 0.87 + (n - 0.5) * 0.05);
    }
  }

  // shallow trowel sweeps: a lit arc with a soft shadow under its middle
  for (let k = 0; k < 2; k++) {
    const x0 = Math.floor(rnd() * S);
    const y0 = Math.floor(rnd() * S);
    const len = 10 + Math.floor(rnd() * 5);
    const dir = rnd() < 0.5 ? 1 : -1;
    for (let i = 0; i < len; i++) {
      const x = x0 + i * dir;
      const y = y0 - Math.round(Math.sin((Math.PI * i) / (len - 1)) * 2);
      plot(c, x, y, P.cloudCream, 0.54, 0.83);
      if (i >= 3 && i <= len - 4) plot(c, x, y + 1, P.warmLimestone, 0.47, 0.9);
    }
  }

  // zigzag hairline cracks with a lit lip
  for (let k = 0; k < 2; k++) {
    let x = Math.floor(rnd() * S);
    let y = Math.floor(rnd() * S);
    const len = 12 + Math.floor(rnd() * 5);
    const dirX = k === 0 ? 1 : -1;
    for (let i = 0; i < len; i++) {
      const end = i === 0 || i === len - 1;
      plot(c, x, y, end ? P.shadowStone : P.warmLimestone, 0.28, 0.95);
      if (i > 0 && i < len - 1 && hash2(i, k, seed + 71) > 0.45) {
        plot(c, x, y + 1, P.cloudCream, 0.58, 0.85);
      }
      if (i > 2 && i < len - 3 && hash2(i, k, seed + 72) < 0.16) {
        const bx = x + dirX;
        plot(c, bx, y, P.warmLimestone, 0.3, 0.94);
        plot(c, bx, y + 1, P.cloudCream, 0.56, 0.85);
      }
      if (i % 2 === 0) x += dirX;
      else y += 1;
    }
  }

  // soft moisture stain near the bottom, dithered rim
  {
    const sx = Math.floor(rnd() * S);
    const sy = S - 5 - Math.floor(rnd() * 3);
    const rx = 4 + Math.floor(rnd() * 2);
    const ry = 2.5 + Math.floor(rnd() * 2);
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -5; dx <= 5; dx++) {
        const d =
          (dx * dx) / (rx * rx) +
          (dy * dy) / (ry * ry) +
          (hash2(sx + dx, sy + dy, seed + 61) - 0.5) * 0.35;
        if (d > 1.2) continue;
        const t = (1.2 - d) / 0.45;
        if (t > bayer4(sx + dx, sy + dy)) {
          plot(c, sx + dx, sy + dy, P.warmLimestone, 0.47, 0.91);
        }
      }
    }
  }

  // drip streak from the top edge
  {
    const dx0 = Math.floor(rnd() * S);
    const len = 5 + Math.floor(rnd() * 4);
    for (let i = 0; i < len; i++) {
      const w = i < len - 2 ? 2 : 1;
      for (let j = 0; j < w; j++) {
        if (i >= len - 2 && bayer4(dx0 + j, i) > 0.5) continue;
        plot(c, dx0 + j, i, P.warmLimestone, 0.47, 0.91);
      }
    }
  }

  // a couple of tiny age specks
  for (let k = 0; k < 2; k++) {
    plot(c, Math.floor(rnd() * S), Math.floor(rnd() * S), P.sepia, 0.44, 0.93);
  }
  c.normalStrength = 2.6;
};
