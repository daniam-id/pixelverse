/* PIXELVERSE moodboard diorama: 480x270 pixel-art scene drawn in code, scaled 4x. */
(function () {
  const W = 480;
  const H = 270;
  const C = {
    indigo: '#1B1F3B',
    violet: '#3A2E5C',
    peach: '#F2A65A',
    cream: '#F6E7C8',
    sun: '#FFC857',
    pine: '#1F4D3A',
    moss: '#3E7C4F',
    leaf: '#8FBF5A',
    amber: '#D98E3B',
    limestone: '#C9B48A',
    stone: '#8C7B5E',
    shadow: '#4A4038',
    terracotta: '#B5533C',
    tealRoof: '#2E6F6E',
    teal: '#1E5F6E',
    aqua: '#4FB3BF',
    foam: '#D9F2F0',
    cyan: '#7FE3E0',
    portal: '#9B6BFF',
    ember: '#FF8A3D',
    gold: '#F2C14E',
    parchment: '#F3E6C9',
    ink: '#2B2118',
    sepia: '#8A6A45',
    wax: '#A63A32',
  };
  const BAYER = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5],
  ];

  function px(ctx, x, y, c) {
    ctx.fillStyle = C[c] || c;
    ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
  }
  function rect(ctx, x, y, w, h, c) {
    ctx.fillStyle = C[c] || c;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function circle(ctx, cx, cy, r, c) {
    ctx.fillStyle = C[c] || c;
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        const dx = x - cx;
        const dy = y - cy;
        if (dx * dx + dy * dy <= r * r) ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  function line(ctx, x0, y0, x1, y1, c, thick) {
    thick = thick || 1;
    x0 = Math.round(x0);
    y0 = Math.round(y0);
    x1 = Math.round(x1);
    y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      rect(ctx, x0, y0, thick, thick, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x0 += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y0 += sy;
      }
    }
  }
  function ditherBand(ctx, y0, y1, a, b) {
    for (let y = y0; y < y1; y++) {
      const t = (y - y0 + 0.5) / (y1 - y0);
      for (let x = 0; x < W; x++) {
        const th = (BAYER[y & 3][x & 3] + 0.5) / 16;
        px(ctx, x, y, t > th ? b : a);
      }
    }
  }
  function rng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  // ---------- Sky, sun, stars ----------
  function drawSky(ctx) {
    rect(ctx, 0, 0, W, 36, 'indigo');
    ditherBand(ctx, 36, 50, 'indigo', 'violet');
    rect(ctx, 0, 50, W, 36, 'violet');
    ditherBand(ctx, 86, 98, 'violet', 'peach');
    rect(ctx, 0, 98, W, 174, 'peach');
    // warm radial glow around the sun, dithered
    const sx = 116;
    const sy = 134;
    for (let y = 60; y < 200; y++) {
      for (let x = 30; x < 200; x++) {
        const d = Math.hypot(x - sx, y - sy);
        if (d > 66) continue;
        const t = Math.pow(1 - d / 66, 1.6);
        const th = (BAYER[y & 3][x & 3] + 0.5) / 16;
        if (t * 0.85 > th) px(ctx, x, y, 'sun');
        if (d < 36 && t * 1.0 > th) px(ctx, x, y, 'cream');
      }
    }
    const stars = [
      [22, 12], [58, 24], [96, 8], [140, 18], [188, 6], [232, 22], [280, 10], [322, 26],
      [366, 14], [410, 6], [446, 20], [470, 34], [74, 40], [258, 38], [392, 36], [170, 30],
    ];
    for (const [x, y] of stars) px(ctx, x, y, y < 22 ? 'cream' : 'peach');
  }

  function drawSun(ctx) {
    const cx = 116;
    const cy = 134;
    circle(ctx, cx, cy, 23, 'sun');
    circle(ctx, cx, cy, 16, 'cream');
    circle(ctx, cx, cy, 6, 'foam');
    // pixel rim shimmer
    for (let a = 0; a < 16; a++) {
      const ang = (a / 16) * Math.PI * 2;
      px(ctx, Math.round(cx + Math.cos(ang) * 25), Math.round(cy + Math.sin(ang) * 25), 'sun');
    }
  }

  // ---------- Clouds ----------
  function makeBumps(seed, count, x0, x1, rMin, rMax, hMin, hMax) {
    const rand = rng(seed);
    const bumps = [];
    const span = (x1 - x0) / count;
    for (let i = 0; i < count; i++) {
      const cx = x0 + (i + 0.5) * span + (rand() - 0.5) * span * 0.5;
      bumps.push({ cx, r: rMin + rand() * (rMax - rMin), h: hMin + rand() * (hMax - hMin) });
    }
    return bumps;
  }

  function cloudField(ctx, x0, x1, baseY, bumps, tones, depth) {
    const palette = [tones.hi, tones.light, tones.mid, tones.shade, tones.deep || tones.shade];
    for (let x = x0; x <= x1; x++) {
      let best = null;
      let bestH = 0;
      for (const b of bumps) {
        const u = (x - b.cx) / b.r;
        if (Math.abs(u) < 1) {
          const h = b.h * Math.sqrt(1 - u * u);
          if (h > bestH) {
            bestH = h;
            best = { u, h, hmax: b.h };
          }
        }
      }
      if (!best) continue;
      const top = Math.round(baseY - best.h);
      const bottom = Math.min(H, baseY + depth);
      for (let y = top; y < bottom; y++) {
        const d = y - top;
        let level = d / 12 + (best.u > 0.1 ? 0.5 : 0) + (best.h < best.hmax * 0.45 ? 0.6 : 0);
        const base = Math.floor(level);
        const frac = level - base;
        const th = (BAYER[y & 3][x & 3] + 0.5) / 16;
        const idx = Math.max(0, Math.min(palette.length - 1, base + (frac > th ? 1 : 0)));
        px(ctx, x, y, palette[idx]);
      }
    }
  }

  function smallCloud(ctx, cx, baseY, w, h, seed) {
    const bumps = makeBumps(seed, 3, cx - w / 2, cx + w / 2, w * 0.2, w * 0.3, h * 0.6, h);
    cloudField(ctx, Math.round(cx - w / 2), Math.round(cx + w / 2), baseY, bumps, {
      hi: 'sun', light: 'cream', mid: 'peach', shade: 'peach', deep: 'peach',
    }, 4);
  }

  function drawCloudSea(ctx) {
    rect(ctx, 0, 150, W, H - 150, 'peach');
    ditherBand(ctx, 150, 164, 'peach', 'cream');
    rect(ctx, 0, 164, W, H - 164, 'cream');
    // back bank: small bright puffs along the horizon
    cloudField(
      ctx, 0, W, 178,
      makeBumps(101, 17, 0, W, 18, 30, 10, 21),
      { hi: 'sun', light: 'cream', mid: 'peach', shade: 'amber', deep: 'amber' },
      48,
    );
    // sky wisps near the horizon
    smallCloud(ctx, 40, 132, 56, 10, 91);
    smallCloud(ctx, 214, 128, 46, 9, 92);
    smallCloud(ctx, 438, 130, 62, 11, 93);
  }

  function drawCloudSeaMid(ctx) {
    cloudField(
      ctx, 0, W, 214,
      makeBumps(202, 12, 0, W, 28, 44, 10, 20),
      { hi: 'sun', light: 'cream', mid: 'peach', shade: 'violet', deep: 'violet' },
      44,
    );
    // soft shadow cast by the floating island onto the cloud sea
    for (let y = 192; y < 210; y++) {
      for (let x = 190; x < 400; x++) {
        const u = (x - 190) / 210;
        const fall = Math.sin(Math.PI * u);
        const th = (BAYER[y & 3][x & 3] + 0.5) / 16;
        if (fall * 0.5 > th) px(ctx, x, y, 'peach');
      }
    }
  }

  function drawCloudSeaFront(ctx) {
    cloudField(
      ctx, 0, W, 256,
      makeBumps(303, 9, 0, W, 40, 60, 20, 34),
      { hi: 'sun', light: 'cream', mid: 'peach', shade: 'violet', deep: 'violet' },
      44,
    );
  }

  // ---------- Distant islets ----------
  function islet(ctx, cx, topY, w, h, opts) {
    opts = opts || {};
    const body = opts.body || 'violet';
    const shade = opts.shade || 'indigo';
    const rim = opts.rim || 'peach';
    const x0 = Math.round(cx - w / 2);
    for (let i = 0; i < w; i++) {
      const u = i / (w - 1);
      const top = topY + Math.round(1.5 * Math.sin(u * Math.PI * 2));
      const depth = Math.round(h * Math.pow(Math.sin(Math.PI * u), 0.65) * (0.78 + 0.22 * Math.sin(i * 1.7)));
      for (let y = top; y <= top + depth; y++) {
        let col = body;
        if (y === top) col = rim;
        else if (i > w * 0.58) col = shade;
        else if (i < w * 0.2 && y < top + 4) col = rim;
        px(ctx, x0 + i, y, col);
      }
    }
    if (opts.waterfall) {
      const wx = x0 + Math.round(w * (opts.waterfallAt || 0.62));
      const wfTop = topY + 2;
      const wfBot = topY + h + 8;
      for (let y = wfTop; y < wfBot; y++) {
        px(ctx, wx, y, y % 5 === 0 ? 'foam' : 'aqua');
        if (y % 3 === 0) px(ctx, wx + 1, y, 'foam');
      }
      smallCloud(ctx, wx + 3, wfBot + 2, 26, 8, 5);
    }
    if (opts.trees) {
      for (const [dx, th] of opts.trees) {
        const tx = x0 + dx;
        rect(ctx, tx, topY - th, 2, th, shade);
        circle(ctx, tx + 1, topY - th - 1, 3, body);
        px(ctx, tx, topY - th - 2, rim);
      }
    }
    if (opts.spire) {
      const sx = x0 + Math.round(w * 0.42);
      rect(ctx, sx, topY - 18, 4, 18, body);
      rect(ctx, sx + 1, topY - 24, 2, 6, body);
      rect(ctx, sx + 1, topY - 28, 1, 4, rim);
      px(ctx, sx + 1, topY - 29, 'gold');
      px(ctx, sx + 2, topY - 29, 'sun');
    }
  }

  function drawIslets(ctx) {
    islet(ctx, 62, 96, 54, 15, {
      body: 'violet', shade: 'indigo', rim: 'peach', waterfall: true, waterfallAt: 0.7,
      trees: [[12, 6], [22, 8], [34, 5]],
    });
    islet(ctx, 352, 76, 36, 11, { body: 'violet', shade: 'indigo', rim: 'peach', waterfall: true, waterfallAt: 0.72, trees: [[12, 5], [20, 7]] });
    islet(ctx, 452, 82, 58, 17, {
      body: 'violet', shade: 'indigo', rim: 'peach', waterfall: true, waterfallAt: 0.3,
      trees: [[38, 7], [46, 9]], spire: true,
    });
  }

  // ---------- Main island ----------
  const ISLE_X0 = 158;
  const ISLE_X1 = 424;
  function topAt(x) {
    const u = (x - ISLE_X0) / (ISLE_X1 - ISLE_X0);
    return Math.round(132 - 5 * Math.sin(Math.PI * Math.min(1, Math.max(0, u))) + 1.2 * Math.sin((x - ISLE_X0) / 11));
  }
  function cliffBottomAt(x) {
    const u = (x - ISLE_X0) / (ISLE_X1 - ISLE_X0);
    return Math.round(topAt(x) + 11 + 3 * Math.sin(Math.PI * Math.min(1, Math.max(0, u))) + 1.5 * Math.sin(x / 5.3));
  }
  function baseAt(x) {
    const u = (x - ISLE_X0) / (ISLE_X1 - ISLE_X0);
    return Math.round(cliffBottomAt(x) + 8 + 26 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, u))), 1.1) + 3 * Math.sin(x / 8.3) + 1.5 * Math.sin(x / 3.1));
  }
  function inIsland(x, y) {
    const inset = Math.max(0, y - 138) * 0.78;
    return x >= ISLE_X0 + inset && x <= ISLE_X1 - inset;
  }

  function drawIsland(ctx) {
    // underside rock envelope
    for (let x = ISLE_X0; x <= ISLE_X1; x++) {
      const cb = cliffBottomAt(x);
      const bb = baseAt(x);
      for (let y = cb; y <= bb; y++) {
        if (!inIsland(x, y)) continue;
        const t = (y - cb) / Math.max(1, bb - cb);
        let col = 'shadow';
        if (t > 0.5) col = 'violet';
        if (t > 0.85) col = 'indigo';
        if (x > 320 && t > 0.25) col = t > 0.6 ? 'violet' : 'shadow';
        px(ctx, x, y, col);
      }
    }
    // sculpted rock chunks hanging from the cliff, lit from the left
    const chunks = [
      [170, 16, 10], [184, 20, 15], [200, 16, 11], [214, 22, 19], [232, 18, 13], [248, 24, 23],
      [268, 18, 15], [284, 26, 27], [304, 20, 18], [322, 24, 22], [342, 18, 14], [358, 22, 18],
      [376, 16, 12], [392, 18, 14], [408, 14, 10],
    ];
    for (const [cx, w, len] of chunks) {
      const topY = cliffBottomAt(cx) - 2;
      const lit = cx < 292;
      for (let i = 0; i < len; i++) {
        const hw = Math.max(1, Math.round((w / 2) * (1 - i / len)));
        for (let x = cx - hw; x <= cx + hw; x++) {
          let col;
          if (x < cx) col = lit ? 'stone' : 'shadow';
          else if (x === cx) col = 'shadow';
          else col = lit ? 'shadow' : 'violet';
          if (x === cx - hw && lit) col = 'limestone';
          if (x === cx - hw && !lit) col = 'stone';
          if (i > len * 0.74) col = lit ? 'shadow' : 'violet';
          if (i > len * 0.9) col = 'violet';
          if (i % 7 === 5 && x < cx) col = lit ? 'shadow' : 'violet';
          px(ctx, x, topY + i, col);
        }
      }
    }
    // small hanging spires at the edges
    for (const [sx, len] of [[164, 6], [178, 8], [414, 7], [424, 5]]) {
      const b = cliffBottomAt(sx) - 1;
      for (let i = 0; i < len; i++) {
        const w = Math.max(1, Math.round((1 - i / len) * 4));
        rect(ctx, sx - Math.floor(w / 2), b + i, w, 1, i > len * 0.6 ? 'violet' : 'shadow');
      }
    }
    // cliff face
    for (let x = ISLE_X0; x <= ISLE_X1; x++) {
      const t = topAt(x);
      const cb = cliffBottomAt(x);
      for (let y = t; y <= cb; y++) {
        if (!inIsland(x, y)) continue;
        const dy = y - t;
        // dithered light-to-shadow terminator around x=284..304
        let lit;
        if (x < 284) lit = true;
        else if (x > 304) lit = false;
        else lit = (BAYER[y & 3][x & 3] + 0.5) / 16 < (304 - x) / 20;
        let col = lit ? 'limestone' : 'stone';
        // horizontal strata, broken
        if (dy > 5 && dy % 5 === 0 && (x + dy) % 11 < 7) col = lit ? 'stone' : 'shadow';
        // vertical cracks
        if (dy > 4 && (x * 5 + dy) % 41 === 0) col = 'shadow';
        if (dy > 4 && (x * 3 + dy * 2) % 47 === 0) col = lit ? 'cream' : 'stone';
        // deep shadow at the bottom of the cliff
        if (dy > cb - t - 2) col = lit ? 'stone' : 'shadow';
        // moss drapes
        if (dy < 8 && (x * 7 + dy * 3) % 37 === 0) col = 'moss';
        if (dy < 6 && (x * 5 + dy) % 31 === 0) col = 'pine';
        if (dy < 4 && (x * 11 + dy) % 53 === 0) col = 'leaf';
        px(ctx, x, y, col);
      }
      // grass cap
      const lit = x < 294;
      px(ctx, x, t, lit ? 'leaf' : 'moss');
      px(ctx, x, t + 1, 'moss');
      px(ctx, x, t + 2, 'moss');
      px(ctx, x, t + 3, 'pine');
      px(ctx, x, t + 4, 'pine');
      if (x % 4 === 0) px(ctx, x, t + 5, 'pine');
    }
    // warm rim light on the left cliff edge
    for (let x = ISLE_X0; x < 284; x++) {
      const t = topAt(x);
      if (x % 3 !== 0) px(ctx, x, t + 6, 'cream');
    }
    // hanging vines
    for (const [vx, len] of [[164, 9], [186, 6], [214, 11], [242, 7], [270, 10], [318, 8], [346, 12], [376, 7], [408, 10]]) {
      const t = topAt(vx) + 5;
      for (let i = 0; i < len; i++) px(ctx, vx + (i % 3 === 2 ? 1 : 0), t + i, i < 3 ? 'moss' : 'pine');
    }
  }

  // ---------- Buildings ----------
  function gableRoof(ctx, cx, topY, baseY, halfW, roof, hi, lo) {
    const h = baseY - topY;
    for (let i = 0; i <= h; i++) {
      const hw = Math.round((halfW * (i + 1)) / h);
      const y = topY + i;
      for (let x = cx - hw; x <= cx + hw; x++) {
        let col = roof;
        if (x < cx - hw * 0.15) col = hi;
        else if (x > cx + hw * 0.35) col = lo;
        if (i % 2 === 1 && (x + i) % 3 === 0) col = lo;
        if (i % 2 === 0 && (x + i) % 5 === 0) col = hi;
        px(ctx, x, y, col);
      }
    }
    rect(ctx, cx - halfW - 1, baseY + 1, halfW * 2 + 3, 1, 'shadow');
    rect(ctx, cx - 1, topY, 3, 1, hi);
  }

  function windowGlow(ctx, x, y, w, h, glowList) {
    rect(ctx, x - 1, y - 1, w + 2, h + 2, 'ink');
    rect(ctx, x, y, w, h, 'ember');
    rect(ctx, x, y, w, Math.max(1, h - 2), 'sun');
    px(ctx, x + 1, y + 1, 'cream');
    rect(ctx, x + Math.floor(w / 2), y, 1, h, 'sepia');
    glowList.push({ x: x + w / 2, y: y + h / 2, r: 9, color: 'sun' });
  }

  function smoke(ctx, x, y) {
    const puffs = [
      [0, 0, 2], [3, -3, 2], [7, -5, 2], [11, -6, 1], [14, -7, 1],
    ];
    for (const [dx, dy, r] of puffs) {
      circle(ctx, x + dx, y + dy, r, 'cream');
      if (r > 1) {
        px(ctx, x + dx + 1, y + dy + 1, 'peach');
        px(ctx, x + dx, y + dy - 1, 'foam');
      }
    }
  }

  function house(ctx, x, baseY, w, wallH, opts, glowList) {
    opts = opts || {};
    const roof = opts.roof || 'terracotta';
    const roofHi = roof === 'terracotta' ? 'amber' : 'aqua';
    const roofLo = roof === 'terracotta' ? 'wax' : 'teal';
    const roofH = Math.round(w * 0.42);
    const topY = baseY - wallH - roofH;
    const cx = x + Math.floor(w / 2);
    if (opts.chimney) {
      const chx = x + Math.round(w * 0.68);
      rect(ctx, chx, topY - 2, 4, roofH + 4, 'stone');
      rect(ctx, chx, topY - 2, 1, roofH + 4, 'limestone');
      rect(ctx, chx + 3, topY - 2, 1, roofH + 4, 'shadow');
      rect(ctx, chx - 1, topY - 3, 6, 1, 'shadow');
      smoke(ctx, chx + 2, topY - 6);
    }
    // wall
    rect(ctx, x + 1, baseY - wallH, w - 2, wallH, 'limestone');
    rect(ctx, x + 1, baseY - wallH, 2, wallH, 'cream');
    rect(ctx, x + w - 3, baseY - wallH, 2, wallH, 'stone');
    // timber frame
    rect(ctx, x + 1, baseY - wallH, w - 2, 1, 'shadow');
    rect(ctx, x + 1, baseY - Math.round(wallH * 0.55), w - 2, 1, 'sepia');
    for (const bx of [x + 1, x + Math.floor(w / 2), x + w - 2]) {
      rect(ctx, bx, baseY - wallH, 1, wallH - 2, 'shadow');
    }
    // stone plinth
    rect(ctx, x, baseY - 3, w, 3, 'stone');
    rect(ctx, x, baseY - 3, w, 1, 'limestone');
    rect(ctx, x, baseY - 1, w, 1, 'shadow');
    for (let i = 0; i < w; i += 4) px(ctx, x + i, baseY - 2, 'shadow');
    // door
    const dx = opts.doorX != null ? x + opts.doorX : x + Math.round(w * 0.42);
    rect(ctx, dx, baseY - 9, 5, 6, 'sepia');
    rect(ctx, dx + 1, baseY - 10, 3, 1, 'sepia');
    rect(ctx, dx, baseY - 9, 1, 6, 'shadow');
    rect(ctx, dx + 4, baseY - 9, 1, 6, 'ink');
    px(ctx, dx + 3, baseY - 6, 'gold');
    rect(ctx, dx - 1, baseY - 1, 7, 1, 'limestone');
    // windows
    if (opts.windows !== false) {
      const wy = baseY - wallH + Math.round(wallH * 0.26);
      windowGlow(ctx, x + 4, wy, 3, 4, glowList);
      windowGlow(ctx, x + w - 8, wy, 3, 4, glowList);
      if (w >= 28) windowGlow(ctx, cx - 1, wy - 1, 3, 4, glowList);
    }
    // roof
    gableRoof(ctx, cx, topY, baseY - wallH, Math.floor(w / 2) + 2, roof, roofHi, roofLo);
    // gable window
    if (opts.gableWindow) {
      const gy = topY + Math.round(roofH * 0.55);
      rect(ctx, cx - 1, gy, 3, 3, 'ink');
      px(ctx, cx, gy + 1, 'sun');
      px(ctx, cx, gy, 'ember');
    }
    // banner
    if (opts.banner) {
      const bx = x + w - 4;
      rect(ctx, bx, baseY - wallH - 2, 1, 12, 'shadow');
      rect(ctx, bx + 1, baseY - wallH - 1, 4, 7, 'wax');
      rect(ctx, bx + 1, baseY - wallH - 1, 4, 1, 'gold');
      rect(ctx, bx + 2, baseY - wallH + 1, 2, 2, 'gold');
      px(ctx, bx + 1, baseY - wallH + 6, 'wax');
      px(ctx, bx + 4, baseY - wallH + 6, 'wax');
    }
    // hanging sign (inn)
    if (opts.sign) {
      const sx = x + 3;
      rect(ctx, sx, baseY - wallH + 2, 5, 1, 'shadow');
      rect(ctx, sx + 3, baseY - wallH + 3, 4, 4, 'gold');
      rect(ctx, sx + 4, baseY - wallH + 4, 2, 2, 'wax');
    }
    // hanging lantern by the door
    if (opts.lantern !== false) {
      const lx = dx - 3;
      rect(ctx, lx, baseY - 12, 3, 1, 'shadow');
      rect(ctx, lx + 1, baseY - 11, 2, 3, 'gold');
      px(ctx, lx + 1, baseY - 10, 'ember');
      px(ctx, lx + 2, baseY - 10, 'sun');
      glowList.push({ x: lx + 2, y: baseY - 9, r: 11, color: 'ember' });
    }
  }

  function windmill(ctx, cx, baseY, glowList) {
    const towerH = 30;
    const topY = baseY - towerH;
    for (let i = 0; i < towerH; i++) {
      const t = i / (towerH - 1);
      const hw = Math.round(4 + 3.5 * t);
      const y = topY + i;
      for (let x = cx - hw; x <= cx + hw; x++) {
        let col = 'limestone';
        if (x === cx - hw) col = 'cream';
        if (x >= cx + hw - 1) col = 'stone';
        if (i % 8 === 7) col = 'shadow';
        if ((x + i) % 13 === 0) col = 'stone';
        px(ctx, x, y, col);
      }
    }
    rect(ctx, cx - 8, baseY - 3, 17, 3, 'stone');
    rect(ctx, cx - 8, baseY - 3, 17, 1, 'limestone');
    rect(ctx, cx - 8, baseY - 1, 17, 1, 'shadow');
    rect(ctx, cx - 2, baseY - 9, 4, 6, 'sepia');
    rect(ctx, cx - 2, baseY - 9, 1, 6, 'shadow');
    px(ctx, cx + 1, baseY - 6, 'gold');
    windowGlow(ctx, cx - 1, topY + 12, 3, 4, glowList);
    // cap
    for (let i = 0; i < 6; i++) {
      const hw = Math.round(6 * (1 - i / 6));
      rect(ctx, cx - hw, topY - 6 + i, hw * 2 + 1, 1, i < 2 ? 'aqua' : i < 4 ? 'tealRoof' : 'teal');
    }
    rect(ctx, cx - 6, topY, 13, 1, 'teal');
    // sails: four diagonal arms with cloth panels on one side
    const hubY = topY + 4;
    const arm = 15;
    for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const ex = cx + sx * arm;
      const ey = hubY + sy * arm;
      line(ctx, cx, hubY, ex, ey, 'shadow', 2);
      for (let k = 5; k <= 11; k += 3) {
        const px0 = Math.round(cx + sx * k - sy * 2);
        const py0 = Math.round(hubY + sy * k + sx * 2);
        rect(ctx, px0 - 1, py0 - 1, 3, 3, 'cream');
        px(ctx, px0 - 1, py0 - 1, 'foam');
        px(ctx, px0 + 1, py0 + 1, 'peach');
      }
      px(ctx, ex, ey, 'gold');
    }
    circle(ctx, cx, hubY, 2, 'gold');
    px(ctx, cx - 1, hubY - 1, 'sun');
    px(ctx, cx + 1, hubY + 1, 'amber');
  }

  function roundTree(ctx, x, baseY, size, kind) {
    const trunkH = Math.max(3, Math.round(size * 0.35));
    rect(ctx, x, baseY - trunkH, 2, trunkH, 'sepia');
    rect(ctx, x + 1, baseY - trunkH, 1, trunkH, 'shadow');
    const cy = baseY - trunkH - Math.round(size * 0.28);
    const r = Math.max(3, Math.round(size * 0.34));
    const dark = kind === 'amber' ? 'terracotta' : 'pine';
    const mid = kind === 'amber' ? 'amber' : 'moss';
    const hi = kind === 'amber' ? 'sun' : 'leaf';
    circle(ctx, x + 1, cy + 1, r, dark);
    circle(ctx, x, cy, r, mid);
    circle(ctx, x - 1, cy - 1, Math.max(2, r - 2), hi);
    px(ctx, x - r + 1, cy - 1, kind === 'amber' ? 'cream' : 'leaf');
    px(ctx, x + r, cy + 2, dark);
  }

  function pineTree(ctx, x, baseY, size) {
    const trunkH = Math.max(3, Math.round(size * 0.3));
    rect(ctx, x, baseY - trunkH, 2, trunkH, 'sepia');
    const tiers = 3;
    for (let t = 0; t < tiers; t++) {
      const ty = baseY - trunkH - Math.round((size * 0.7 * t) / tiers);
      const hw = Math.round(size * 0.34 * (1 - t * 0.22));
      const tierH = Math.round(size * 0.42);
      for (let i = 0; i < tierH; i++) {
        const w = Math.max(1, Math.round((hw * (i + 1)) / tierH));
        rect(ctx, x + 1 - w, ty - i, w * 2, 1, 'pine');
        if (w > 1) {
          px(ctx, x + 1 - w, ty - i, 'moss');
          if (i > 1) px(ctx, x + 1 - w + 1, ty - i, 'leaf');
        }
      }
    }
  }

  function lanternPost(ctx, x, baseY, glowList) {
    rect(ctx, x, baseY - 9, 1, 9, 'shadow');
    rect(ctx, x, baseY - 9, 3, 1, 'shadow');
    rect(ctx, x + 2, baseY - 8, 2, 3, 'gold');
    px(ctx, x + 2, baseY - 7, 'ember');
    px(ctx, x + 3, baseY - 7, 'sun');
    px(ctx, x + 2, baseY - 6, 'sun');
    glowList.push({ x: x + 3, y: baseY - 7, r: 12, color: 'ember' });
  }

  function drawVillage(ctx, glowList) {
    // path along the plateau
    for (let x = ISLE_X0 + 4; x < 398; x++) {
      const y = topAt(x) + 2 + Math.round(Math.sin((x - ISLE_X0) / 17) * 0.8);
      px(ctx, x, y, 'cream');
      px(ctx, x, y + 1, 'limestone');
      if (x % 4 === 0) px(ctx, x, y + 2, 'stone');
    }
    // stream and bridge on the right
    for (let x = 368; x <= 398; x++) {
      const y = topAt(x) + 1;
      px(ctx, x, y, 'aqua');
      px(ctx, x, y + 1, x % 2 ? 'foam' : 'aqua');
      px(ctx, x, y + 2, 'teal');
    }
    // waterfall off the right edge
    const wfX = 398;
    const wfTop = topAt(wfX) + 1;
    for (let y = wfTop; y < 216; y++) {
      const wob = Math.round(Math.sin(y / 4) * 1.2);
      px(ctx, wfX + wob - 1, y, y % 6 === 0 ? 'foam' : 'aqua');
      px(ctx, wfX + wob, y, y % 4 === 0 ? 'foam' : 'aqua');
      px(ctx, wfX + wob + 1, y, y % 3 === 0 ? 'foam' : 'aqua');
      px(ctx, wfX + wob + 2, y, y % 5 === 0 ? 'foam' : 'teal');
      px(ctx, wfX + wob + 3, y, 'teal');
      if (y % 5 === 0) px(ctx, wfX + wob - 2, y, 'foam');
    }
    smallCloud(ctx, wfX + 2, 218, 34, 10, 55);
    smallCloud(ctx, wfX - 6, 224, 44, 11, 56);
    // bridge
    for (let i = 0; i < 12; i++) {
      const bx = 374 + i;
      const by = topAt(bx) - 2 - Math.round(Math.sin((i / 11) * Math.PI) * 4);
      px(ctx, bx, by, 'cream');
      px(ctx, bx, by + 1, 'limestone');
      px(ctx, bx, by + 2, 'stone');
      if (i % 3 === 0) px(ctx, bx, by - 1, 'shadow');
    }
    // trees behind buildings
    pineTree(ctx, 160, topAt(160) + 3, 15);
    pineTree(ctx, 196, topAt(196) + 2, 17);
    roundTree(ctx, 234, topAt(234) + 3, 12, 'amber');
    pineTree(ctx, 277, topAt(277) + 3, 12);
    roundTree(ctx, 304, topAt(304) + 3, 11, 'amber');
    pineTree(ctx, 335, topAt(335) + 3, 13);
    roundTree(ctx, 370, topAt(370) + 3, 11, 'amber');
    pineTree(ctx, 390, topAt(390) + 3, 13);
    pineTree(ctx, 422, topAt(422) + 3, 12);

    // windmill
    windmill(ctx, 180, topAt(180) + 3, glowList);
    // Elder's house
    house(ctx, 200, topAt(214) + 3, 30, 13, { roof: 'terracotta', chimney: true, gableWindow: true }, glowList);
    // Inn (two-story, teal roof)
    house(ctx, 238, topAt(256) + 3, 36, 19, { roof: 'tealRoof', chimney: true, banner: true, sign: true, doorX: 15 }, glowList);
    // Cottage
    house(ctx, 280, topAt(290) + 3, 22, 10, { roof: 'terracotta', chimney: false, gableWindow: true }, glowList);
    // Workshop
    house(ctx, 308, topAt(320) + 3, 24, 12, { roof: 'tealRoof', chimney: true, banner: false }, glowList);
    // Storehouse
    house(ctx, 338, topAt(352) + 3, 28, 11, { roof: 'terracotta', chimney: false, doorX: 11, lantern: false }, glowList);
    // crates outside the storehouse
    rect(ctx, 366, topAt(366) - 1, 4, 4, 'sepia');
    rect(ctx, 366, topAt(366) - 1, 4, 1, 'amber');
    px(ctx, 368, topAt(366) + 1, 'shadow');
    // Journey Tower spire on the far right peak
    const tx = 410;
    const tBase = topAt(tx) + 3;
    for (let i = 0; i < 40; i++) {
      const hw = Math.round(2 + (i / 40) * 3);
      const y = tBase - 40 + i;
      rect(ctx, tx - hw, y, hw * 2 + 1, 1, i < 8 ? 'stone' : 'limestone');
      px(ctx, tx - hw, y, 'cream');
      px(ctx, tx + hw, y, 'shadow');
      if (i % 9 === 4) rect(ctx, tx - hw, y, hw * 2 + 1, 1, 'stone');
    }
    // balcony and conical roof
    rect(ctx, tx - 5, tBase - 42, 11, 2, 'stone');
    rect(ctx, tx - 5, tBase - 42, 11, 1, 'limestone');
    for (let i = 0; i < 7; i++) {
      const hw = Math.round(4 * (1 - i / 7));
      rect(ctx, tx - hw, tBase - 49 + i, hw * 2 + 1, 1, i < 2 ? 'aqua' : i < 4 ? 'tealRoof' : 'teal');
    }
    rect(ctx, tx, tBase - 54, 1, 5, 'gold');
    px(ctx, tx, tBase - 55, 'sun');
    glowList.push({ x: tx, y: tBase - 54, r: 16, color: 'gold' });
    // lantern posts along the path
    for (const lx of [196, 234, 278, 306, 336, 366, 390]) {
      lanternPost(ctx, lx, topAt(lx) + 3, glowList);
    }
    // flower pixels on the green
    for (const [fx, fy, col] of [[192, 136, 'wax'], [206, 137, 'sun'], [232, 136, 'cream'], [272, 137, 'wax'], [302, 136, 'sun'], [334, 137, 'cream'], [364, 136, 'wax'], [384, 137, 'sun']]) {
      px(ctx, fx, fy, col);
    }
  }

  // ---------- Foreground, birds, fireflies ----------
  function drawForeground(ctx, glowList) {
    // bottom-left dark canopy and lantern
    for (const [cx, cy, r, col] of [
      [4, 238, 28, 'indigo'], [30, 248, 24, 'indigo'], [56, 254, 20, 'pine'], [16, 220, 18, 'pine'],
      [42, 226, 14, 'moss'], [8, 206, 12, 'pine'], [64, 236, 12, 'pine'],
    ]) {
      circle(ctx, cx, cy, r, col);
    }
    for (const [x, y] of [[10, 200], [18, 208], [26, 214], [6, 216], [34, 218], [46, 224], [54, 232], [14, 228], [38, 236], [22, 222], [30, 230], [48, 216], [58, 240]]) {
      px(ctx, x, y, 'moss');
      px(ctx, x + 1, y, 'leaf');
      if (x % 3 === 0) px(ctx, x, y - 1, 'leaf');
    }
    // foreground lantern post
    rect(ctx, 62, 184, 2, 62, 'shadow');
    rect(ctx, 62, 184, 1, 62, 'sepia');
    rect(ctx, 62, 184, 16, 2, 'shadow');
    rect(ctx, 62, 184, 16, 1, 'sepia');
    rect(ctx, 76, 186, 1, 4, 'shadow');
    // lantern cap, glass, base
    rect(ctx, 72, 190, 8, 2, 'gold');
    rect(ctx, 73, 190, 6, 1, 'sun');
    rect(ctx, 71, 192, 10, 8, 'gold');
    rect(ctx, 72, 193, 8, 6, 'ember');
    rect(ctx, 73, 194, 6, 4, 'sun');
    rect(ctx, 75, 194, 2, 4, 'cream');
    rect(ctx, 71, 200, 10, 1, 'amber');
    rect(ctx, 73, 201, 6, 1, 'gold');
    px(ctx, 76, 203, 'gold');
    glowList.push({ x: 76, y: 196, r: 40, color: 'ember' });
    // bottom-right rocky outcrop
    for (const [cx, cy, r, col] of [
      [472, 250, 28, 'indigo'], [450, 258, 20, 'shadow'], [484, 228, 18, 'indigo'], [464, 236, 12, 'shadow'],
    ]) {
      circle(ctx, cx, cy, r, col);
    }
    for (const [x, y] of [[440, 242], [448, 238], [456, 240], [464, 232], [472, 228], [480, 224]]) {
      px(ctx, x, y, 'moss');
      px(ctx, x + 1, y, 'leaf');
    }
    // grass tufts along the bottom edge
    for (const [gx, gy] of [[86, 244], [96, 246], [108, 244], [120, 248], [132, 246], [420, 242], [430, 244]]) {
      px(ctx, gx, gy, 'moss');
      px(ctx, gx, gy - 1, 'leaf');
      px(ctx, gx + 2, gy, 'pine');
    }
  }

  function drawBirds(ctx) {
    const birds = [[204, 78], [216, 70], [228, 82], [242, 66], [256, 76], [398, 58], [410, 64]];
    for (const [x, y] of birds) {
      px(ctx, x - 1, y - 1, 'indigo');
      px(ctx, x, y, 'indigo');
      px(ctx, x + 1, y - 1, 'indigo');
      px(ctx, x - 2, y - 2, 'violet');
      px(ctx, x + 2, y - 2, 'violet');
    }
  }

  function drawFireflies(ctx) {
    const flies = [
      [70, 178], [84, 194], [56, 212], [36, 196], [102, 174], [130, 188],
      [436, 214], [452, 204], [466, 220], [420, 226], [150, 166], [268, 112],
      [312, 104], [350, 118], [390, 108], [92, 160], [160, 152],
    ];
    for (const [x, y] of flies) {
      px(ctx, x, y, 'sun');
      if ((x + y) % 2 === 0) px(ctx, x + 1, y, 'ember');
    }
  }

  function drawGlow(glowCanvas, glowList) {
    const g = glowCanvas.getContext('2d');
    glowCanvas.width = W;
    glowCanvas.height = H;
    g.clearRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighter';
    const add = (x, y, r, color, alpha) => {
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      const hex = C[color] || color;
      const rr = parseInt(hex.slice(1, 3), 16);
      const gg = parseInt(hex.slice(3, 5), 16);
      const bb = parseInt(hex.slice(5, 7), 16);
      grad.addColorStop(0, `rgba(${rr},${gg},${bb},${alpha})`);
      grad.addColorStop(0.45, `rgba(${rr},${gg},${bb},${alpha * 0.45})`);
      grad.addColorStop(1, `rgba(${rr},${gg},${bb},0)`);
      g.fillStyle = grad;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    };
    add(118, 128, 90, 'sun', 0.5);
    add(118, 128, 48, 'cream', 0.35);
    for (const l of glowList) add(l.x, l.y, l.r, l.color, 0.55);
  }

  window.drawMoodboard = function (canvas, glowCanvas) {
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const glowList = [];
    drawSky(ctx);
    drawSun(ctx);
    drawIslets(ctx);
    drawCloudSea(ctx);
    drawIsland(ctx);
    drawVillage(ctx, glowList);
    drawCloudSeaMid(ctx);
    drawCloudSeaFront(ctx);
    drawForeground(ctx, glowList);
    drawBirds(ctx);
    drawFireflies(ctx);
    drawGlow(glowCanvas, glowList);
  };
})();
