/* PIXELVERSE lighting behavior diagram + six magical effect swatches, drawn in code. */
(function () {
  const C = {
    indigo: '#1B1F3B', violet: '#3A2E5C', peach: '#F2A65A', cream: '#F6E7C8', sun: '#FFC857',
    pine: '#1F4D3A', moss: '#3E7C4F', leaf: '#8FBF5A', amber: '#D98E3B', limestone: '#C9B48A',
    stone: '#8C7B5E', shadow: '#4A4038', terracotta: '#B5533C', tealRoof: '#2E6F6E', teal: '#1E5F6E',
    aqua: '#4FB3BF', foam: '#D9F2F0', cyan: '#7FE3E0', portal: '#9B6BFF', ember: '#FF8A3D',
    gold: '#F2C14E', parchment: '#F3E6C9', ink: '#2B2118', sepia: '#8A6A45', wax: '#A63A32',
  };
  const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];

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
        const dx = x - cx, dy = y - cy;
        if (dx * dx + dy * dy <= r * r) ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  function line(ctx, x0, y0, x1, y1, c, thick) {
    thick = thick || 1;
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      rect(ctx, x0, y0, thick, thick, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }
  function ditherBand(ctx, x0, x1, y0, y1, a, b) {
    for (let y = y0; y < y1; y++) {
      const t = (y - y0 + 0.5) / (y1 - y0);
      for (let x = x0; x < x1; x++) {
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

  // ---------- Lighting diagram: 200 x 130 ----------
  function drawLighting(ctx) {
    const W = 200, H = 130;
    // sky
    rect(ctx, 0, 0, W, 18, 'indigo');
    ditherBand(ctx, 0, W, 18, 30, 'indigo', 'violet');
    rect(ctx, 0, 30, W, 26, 'violet');
    ditherBand(ctx, 0, W, 56, 70, 'violet', 'peach');
    rect(ctx, 0, 70, W, 22, 'peach');
    ditherBand(ctx, 0, W, 92, 102, 'peach', 'sun');
    rect(ctx, 0, 102, W, H - 102, 'sun');
    // stars
    for (const [x, y] of [[150, 8], [172, 16], [188, 6], [120, 12], [160, 26], [184, 30]]) px(ctx, x, y, 'cream');
    // sun + rays
    const sx = 34, sy = 34;
    for (let a = 0; a < 12; a++) {
      const ang = (a / 12) * Math.PI * 2;
      for (let r = 17; r < 24; r += 2) px(ctx, Math.round(sx + Math.cos(ang) * r), Math.round(sy + Math.sin(ang) * r), 'sun');
    }
    circle(ctx, sx, sy, 13, 'sun');
    circle(ctx, sx, sy, 9, 'cream');
    circle(ctx, sx, sy, 4, 'foam');
    // cloud sea
    rect(ctx, 0, 104, W, H - 104, 'peach');
    ditherBand(ctx, 0, W, 104, 114, 'peach', 'cream');
    rect(ctx, 0, 114, W, H - 114, 'cream');
    for (const [cx, cy, w, h] of [[24, 118, 44, 10], [70, 122, 52, 12], [128, 118, 46, 10], [176, 122, 48, 12], [100, 128, 60, 10]]) {
      for (let i = 0; i < w; i++) {
        const u = i / (w - 1);
        const hh = Math.round(h * Math.pow(Math.sin(Math.PI * u), 0.7));
        for (let y = cy - hh; y <= cy; y++) {
          let c = 'cream';
          if (y > cy - 2) c = 'peach';
          if (y === cy) c = 'violet';
          px(ctx, cx - w / 2 + i, y, c);
        }
      }
    }
    // floating island chunk
    const ix0 = 76, ix1 = 184, iy = 86;
    for (let x = ix0; x <= ix1; x++) {
      const u = (x - ix0) / (ix1 - ix0);
      const top = iy + Math.round(2 * Math.sin(u * Math.PI * 2));
      const bottom = top + 10 + Math.round(14 * Math.pow(Math.sin(Math.PI * u), 0.8));
      for (let y = top; y <= bottom; y++) {
        let c = 'limestone';
        if (y - top < 4) c = y === top ? 'leaf' : y - top < 3 ? 'moss' : 'pine';
        else if (x > 140) c = 'stone';
        if (y - top >= 4 && (y - top) % 5 === 0) c = 'stone';
        if (y > bottom - 4) c = 'shadow';
        if (y > bottom - 2) c = 'violet';
        px(ctx, x, y, c);
      }
    }
    // house
    const hx = 104, hy = iy - 2;
    rect(ctx, hx, hy - 14, 26, 14, 'limestone');
    rect(ctx, hx, hy - 14, 2, 14, 'cream');
    rect(ctx, hx + 24, hy - 14, 2, 14, 'stone');
    rect(ctx, hx, hy - 14, 26, 1, 'shadow');
    rect(ctx, hx, hy - 3, 26, 3, 'stone');
    for (let i = 0; i < 11; i++) {
      const hw = Math.round(16 * (i + 1) / 11);
      for (let x = hx + 13 - hw; x <= hx + 13 + hw; x++) {
        let c = 'terracotta';
        if (x < hx + 13 - hw * 0.2) c = 'amber';
        if (x > hx + 13 + hw * 0.3) c = 'wax';
        px(ctx, x, hy - 25 + i, c);
      }
    }
    rect(ctx, hx + 16, hy - 30, 4, 8, 'stone');
    rect(ctx, hx + 16, hy - 30, 1, 8, 'limestone');
    for (const [dx, dy, r] of [[2, -3, 2], [5, -6, 2], [9, -8, 1]]) circle(ctx, hx + 18 + dx, hy - 32 + dy, r, 'cream');
    // windows (practicals)
    for (const wx of [hx + 5, hx + 18]) {
      rect(ctx, wx - 1, hy - 11, 5, 6, 'ink');
      rect(ctx, wx, hy - 10, 3, 4, 'ember');
      rect(ctx, wx, hy - 10, 3, 2, 'sun');
      px(ctx, wx + 1, hy - 9, 'cream');
    }
    rect(ctx, hx + 10, hy - 9, 5, 9, 'sepia');
    rect(ctx, hx + 10, hy - 9, 1, 9, 'shadow');
    px(ctx, hx + 13, hy - 5, 'gold');
    // windmill
    const wx = 88, wy = iy - 1;
    for (let i = 0; i < 22; i++) {
      const hw = Math.round(3 + (i / 21) * 3);
      for (let x = wx - hw; x <= wx + hw; x++) {
        let c = 'limestone';
        if (x === wx - hw) c = 'cream';
        if (x >= wx + hw - 1) c = 'stone';
        px(ctx, x, wy - 22 + i, c);
      }
    }
    for (let i = 0; i < 5; i++) {
      const hw = Math.round(5 * (1 - i / 5));
      rect(ctx, wx - hw, wy - 27 + i, hw * 2 + 1, 1, i < 2 ? 'aqua' : 'tealRoof');
    }
    const hubY = wy - 18;
    for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      line(ctx, wx, hubY, wx + dx * 9, hubY + dy * 9, 'shadow', 1);
      rect(ctx, wx + dx * 6 - 1, hubY + dy * 6 - 1, 3, 3, 'cream');
    }
    circle(ctx, wx, hubY, 2, 'gold');
    // tree
    const tx = 146, ty = iy + 1;
    rect(ctx, tx, ty - 8, 2, 8, 'sepia');
    circle(ctx, tx + 1, ty - 12, 6, 'pine');
    circle(ctx, tx, ty - 13, 5, 'moss');
    circle(ctx, tx - 1, ty - 14, 3, 'leaf');
    // lantern post
    const lx = 158, ly = iy + 2;
    rect(ctx, lx, ly - 12, 1, 12, 'shadow');
    rect(ctx, lx, ly - 12, 4, 1, 'shadow');
    rect(ctx, lx + 3, ly - 11, 3, 4, 'gold');
    rect(ctx, lx + 4, ly - 10, 1, 2, 'ember');
    px(ctx, lx + 4, ly - 10, 'sun');
    // rune stone (emissive)
    const rx = 170, ry = iy + 2;
    rect(ctx, rx, ry - 11, 6, 11, 'stone');
    rect(ctx, rx, ry - 11, 1, 11, 'limestone');
    rect(ctx, rx + 5, ry - 11, 1, 11, 'shadow');
    rect(ctx, rx + 2, ry - 8, 2, 2, 'cyan');
    rect(ctx, rx + 2, ry - 4, 2, 2, 'cyan');
    px(ctx, rx + 2, ry - 8, 'foam');
    // waterfall
    for (let y = iy + 2; y < 122; y++) {
      px(ctx, 182, y, y % 4 === 0 ? 'foam' : 'aqua');
      px(ctx, 183, y, y % 3 === 0 ? 'foam' : 'teal');
    }
    // cast shadows to the lower-right (violet, never black)
    for (let i = 0; i < 22; i++) {
      const y = iy + 2 + Math.round(i * 0.35);
      for (let x = hx + 26; x < hx + 26 + 22 - Math.round(i * 0.8); x++) {
        if ((x + y) % 2 === 0 || i < 8) px(ctx, x, y, 'violet');
      }
    }
    for (let i = 0; i < 12; i++) {
      const y = iy + 2 + Math.round(i * 0.4);
      for (let x = tx + 6; x < tx + 6 + 12 - Math.round(i * 0.7); x++) {
        if ((x + y) % 2 === 0) px(ctx, x, y, 'violet');
      }
    }
    // light arrows
    // key light: sun -> house
    line(ctx, 50, 44, 100, 66, 'gold', 1);
    line(ctx, 100, 66, 96, 62, 'gold', 1);
    line(ctx, 100, 66, 95, 67, 'gold', 1);
    // fill light: upper-right -> house
    line(ctx, 192, 14, 138, 62, 'portal', 1);
    line(ctx, 138, 62, 143, 60, 'portal', 1);
    line(ctx, 138, 62, 141, 66, 'portal', 1);
    // practical glow rings (dither)
    for (const [gx, gy, r] of [[hx + 6, hy - 8, 9], [hx + 19, hy - 8, 9], [lx + 4, ly - 9, 8]]) {
      for (let y = gy - r; y <= gy + r; y++) {
        for (let x = gx - r; x <= gx + r; x++) {
          const d = Math.hypot(x - gx, y - gy);
          if (d > r - 3 && d < r && (x + y) % 2 === 0) px(ctx, x, y, 'sun');
        }
      }
    }
    // emissive glow around rune stone
    for (let y = ry - 20; y <= ry + 4; y++) {
      for (let x = rx - 10; x <= rx + 16; x++) {
        const d = Math.hypot(x - (rx + 3), y - (ry - 6));
        if (d > 7 && d < 13 && (x + y) % 2 === 0) px(ctx, x, y, 'cyan');
        if (d > 13 && d < 17 && (x + y) % 3 === 0) px(ctx, x, y, 'portal');
      }
    }
    // fog band at horizon
    for (let y = 96; y < 108; y++) {
      for (let x = 0; x < W; x++) {
        const th = (BAYER[y & 3][x & 3] + 0.5) / 16;
        if ((y - 96) / 12 * 0.8 > th) px(ctx, x, y, 'cream');
      }
    }
  }

  // ---------- Effect swatches: 64 x 44 ----------
  function bg(ctx, top, bottom) {
    rect(ctx, 0, 0, 64, 44, top);
    if (bottom) ditherBand(ctx, 0, 64, 22, 44, top, bottom);
  }

  function runeGlow(ctx) {
    bg(ctx, 'indigo', 'violet');
    // ground
    rect(ctx, 0, 38, 64, 6, 'violet');
    for (let x = 0; x < 64; x += 3) px(ctx, x, 38, 'shadow');
    // glow rings
    for (let y = 0; y < 44; y++) {
      for (let x = 0; x < 64; x++) {
        const d = Math.hypot(x - 32, (y - 24) * 1.15);
        if (d > 15 && d < 21 && (x + y) % 2 === 0) px(ctx, x, y, 'portal');
        if (d > 11 && d < 15 && (x + y) % 2 === 0) px(ctx, x, y, 'cyan');
        if (d > 8 && d < 11 && (x + y) % 3 === 0) px(ctx, x, y, 'foam');
      }
    }
    // stone
    rect(ctx, 27, 12, 11, 27, 'stone');
    rect(ctx, 27, 12, 2, 27, 'limestone');
    rect(ctx, 36, 12, 2, 27, 'shadow');
    rect(ctx, 29, 10, 7, 2, 'limestone');
    rect(ctx, 29, 10, 7, 1, 'cream');
    rect(ctx, 25, 37, 15, 3, 'shadow');
    rect(ctx, 25, 37, 15, 1, 'stone');
    // runes
    const glyphs = [
      ['111', '010', '111'],
      ['101', '111', '101'],
      ['110', '011', '110'],
    ];
    for (let g = 0; g < 3; g++) {
      const gy = 15 + g * 7;
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
        if (glyphs[g][r][c] === '1') {
          px(ctx, 30 + c, gy + r, 'cyan');
          if (r === 0 && c === 0) px(ctx, 30 + c, gy + r, 'foam');
        }
      }
    }
    // motes
    for (const [x, y] of [[14, 16], [18, 28], [48, 14], [50, 30], [22, 8], [42, 6], [10, 34], [54, 22]]) {
      px(ctx, x, y, 'cyan');
      px(ctx, x + 1, y, 'foam');
    }
    // grass
    for (const [x, y] of [[8, 38], [12, 37], [18, 38], [46, 38], [52, 37], [58, 38]]) {
      px(ctx, x, y, 'moss');
      px(ctx, x, y - 1, 'leaf');
    }
  }

  function portalSwirl(ctx) {
    bg(ctx, 'indigo');
    const cx = 32, cy = 22;
    for (let y = 0; y < 44; y++) {
      for (let x = 0; x < 64; x++) {
        const dx = x - cx, dy = (y - cy) * 1.12;
        const r = Math.hypot(dx, dy);
        if (r > 21) continue;
        const a = Math.atan2(dy, dx);
        const s = Math.sin(a * 2 + r * 0.52);
        let c = null;
        if (r < 3.5) c = 'foam';
        else if (r < 7) c = (x + y) % 2 === 0 ? 'cyan' : 'foam';
        else if (r < 12) c = s > 0.1 ? 'cyan' : s > -0.5 ? 'portal' : 'violet';
        else if (r < 17) c = s > 0.25 ? 'portal' : s > -0.25 ? 'violet' : 'indigo';
        else c = s > 0.2 ? 'portal' : (x + y) % 2 === 0 ? 'violet' : 'indigo';
        if (r > 18 && (x + y) % 2 === 0) c = null;
        if (c) px(ctx, x, y, c);
      }
    }
    // sparkles
    for (const [x, y, c] of [[8, 8, 'cyan'], [54, 10, 'foam'], [50, 36, 'portal'], [12, 34, 'cyan'], [32, 2, 'foam'], [60, 24, 'cyan'], [4, 22, 'portal']]) {
      px(ctx, x, y, c);
      px(ctx, x - 1, y, c);
      px(ctx, x + 1, y, c);
      px(ctx, x, y - 1, c);
      px(ctx, x, y + 1, c);
    }
  }

  function fireflies(ctx) {
    bg(ctx, 'indigo', 'violet');
    // meadow silhouettes
    for (let x = 0; x < 64; x++) {
      const h = 6 + Math.round(3 * Math.sin(x / 5) + 2 * Math.sin(x / 2.3));
      for (let y = 44 - h; y < 44; y++) px(ctx, x, y, y < 41 ? 'pine' : 'moss');
    }
    // tree silhouette left
    rect(ctx, 8, 26, 2, 14, 'shadow');
    circle(ctx, 9, 22, 8, 'pine');
    circle(ctx, 7, 20, 5, 'moss');
    // fireflies
    const flies = [
      [18, 18, 1], [26, 12, 1], [34, 20, 1], [42, 14, 1], [50, 22, 1], [56, 16, 1],
      [22, 30, 1], [30, 28, 1], [40, 30, 1], [48, 32, 1], [58, 28, 1], [14, 34, 1],
      [36, 8, 1], [46, 6, 1], [54, 36, 1], [24, 22, 1],
    ];
    for (const [x, y] of flies) {
      px(ctx, x, y, 'sun');
      px(ctx, x + 1, y, 'ember');
      px(ctx, x, y - 1, 'gold');
      if ((x + y) % 3 === 0) {
        px(ctx, x - 1, y + 1, 'ember');
        px(ctx, x + 2, y - 1, 'sun');
      }
    }
    // big fireflies: 2x2 warm core with four diagonal halo pixels
    for (const [x, y] of [[28, 16], [44, 24], [52, 10]]) {
      px(ctx, x, y, 'cream');
      px(ctx, x + 1, y, 'sun');
      px(ctx, x, y + 1, 'sun');
      px(ctx, x + 1, y + 1, 'ember');
      px(ctx, x - 1, y - 1, 'ember');
      px(ctx, x + 2, y - 1, 'ember');
      px(ctx, x - 1, y + 2, 'ember');
      px(ctx, x + 2, y + 2, 'ember');
    }
    // grass blades
    for (const [x, h] of [[4, 5], [16, 4], [28, 6], [38, 4], [48, 5], [60, 4]]) {
      for (let i = 0; i < h; i++) px(ctx, x + (i > 2 ? 1 : 0), 43 - i, i < 2 ? 'moss' : 'leaf');
    }
  }

  function motes(ctx) {
    bg(ctx, 'indigo', 'violet');
    // sunbeam diagonal
    for (let y = 0; y < 44; y++) {
      for (let x = 0; x < 64; x++) {
        const d = x + y * 0.8;
        if (d > 26 && d < 58) {
          const edge = Math.min(d - 26, 58 - d);
          const th = (BAYER[y & 3][x & 3] + 0.5) / 16;
          if (edge / 8 > th) px(ctx, x, y, d < 36 ? 'peach' : d < 48 ? 'sun' : 'cream');
        }
      }
    }
    // foreground leaves bottom-left
    for (const [cx, cy, r, c] of [[4, 42, 8, 'pine'], [14, 44, 7, 'pine'], [8, 38, 5, 'moss'], [20, 42, 5, 'moss']]) circle(ctx, cx, cy, r, c);
    for (const [x, y] of [[6, 34], [12, 36], [18, 38], [2, 38]]) px(ctx, x, y, 'leaf');
    // motes
    const rand = rng(77);
    for (let i = 0; i < 26; i++) {
      const x = 8 + Math.floor(rand() * 52);
      const y = 2 + Math.floor(rand() * 36);
      const d = x + y * 0.8;
      if (d < 24 || d > 60) continue;
      px(ctx, x, y, i % 3 === 0 ? 'cream' : 'sun');
      if (i % 4 === 0) {
        px(ctx, x - 1, y + 1, 'peach');
        px(ctx, x + 1, y - 1, 'cream');
      }
    }
    // a few bright motes
    for (const [x, y] of [[30, 14], [40, 22], [24, 26], [46, 12], [36, 32]]) {
      px(ctx, x, y, 'foam');
      px(ctx, x - 1, y, 'sun');
      px(ctx, x + 1, y, 'sun');
      px(ctx, x, y - 1, 'sun');
      px(ctx, x, y + 1, 'sun');
    }
  }

  function lanternTide(ctx) {
    bg(ctx, 'indigo', 'violet');
    // horizon glow
    ditherBand(ctx, 0, 64, 26, 34, 'violet', 'peach');
    rect(ctx, 0, 34, 64, 10, 'peach');
    // cloud sea
    for (let x = 0; x < 64; x++) {
      const h = 3 + Math.round(2 * Math.sin(x / 4) + 1.5 * Math.sin(x / 1.9));
      for (let y = 40 - h; y < 44; y++) px(ctx, x, y, y < 42 ? 'cream' : 'peach');
    }
    // stars
    for (const [x, y] of [[6, 4], [18, 8], [30, 3], [44, 6], [56, 4], [50, 12], [12, 14]]) px(ctx, x, y, 'cream');
    // house row silhouettes
    const houses = [
      [4, 26, 10, 10, 'terracotta'], [16, 24, 12, 12, 'tealRoof'], [30, 27, 9, 9, 'terracotta'],
      [41, 25, 11, 11, 'tealRoof'], [54, 27, 8, 9, 'terracotta'],
    ];
    houses.forEach(([hx, hy, hw, hh, roof], idx) => {
      const lit = idx < 2 ? 2 : idx < 4 ? 1 : 0;
      rect(ctx, hx, hy, hw, hh, 'indigo');
      rect(ctx, hx, hy, 1, hh, 'violet');
      for (let i = 0; i < Math.round(hw * 0.55); i++) {
        const hwid = Math.round((hw / 2 + 2) * (i + 1) / Math.round(hw * 0.55));
        for (let x = hx + Math.floor(hw / 2) - hwid; x <= hx + Math.floor(hw / 2) + hwid; x++) {
          px(ctx, x, hy - Math.round(hw * 0.55) + i, x < hx + hw / 2 ? roof : 'indigo');
        }
      }
      // windows
      const wy = hy + 3;
      for (let w = 0; w < 2; w++) {
        const wx = hx + 2 + w * Math.floor(hw / 2);
        if (lit === 2) {
          rect(ctx, wx, wy, 2, 3, 'sun');
          px(ctx, wx, wy, 'cream');
          px(ctx, wx, wy + 2, 'ember');
        } else if (lit === 1 && w === 0) {
          rect(ctx, wx, wy, 2, 3, 'ember');
          px(ctx, wx, wy, 'sun');
        } else {
          rect(ctx, wx, wy, 2, 3, 'violet');
        }
      }
    });
    // lantern posts between houses
    for (const [lx, lit] of [[15, 2], [29, 2], [40, 1], [53, 0]]) {
      rect(ctx, lx, 29, 1, 9, 'indigo');
      if (lit === 2) {
        rect(ctx, lx, 28, 2, 2, 'sun');
        px(ctx, lx, 28, 'cream');
        px(ctx, lx - 1, 29, 'ember');
        px(ctx, lx + 2, 29, 'ember');
      } else if (lit === 1) {
        px(ctx, lx, 28, 'ember');
        px(ctx, lx + 1, 28, 'amber');
      } else {
        px(ctx, lx, 28, 'violet');
      }
    }
    // fireflies rising on the lit side
    for (const [x, y] of [[8, 18], [14, 14], [22, 16], [26, 10], [34, 14], [46, 18], [58, 20]]) {
      px(ctx, x, y, 'sun');
      if ((x + y) % 2 === 0) px(ctx, x + 1, y, 'ember');
    }
  }

  function beacon(ctx) {
    bg(ctx, 'indigo', 'violet');
    // stars
    for (const [x, y] of [[8, 6], [24, 4], [36, 10], [48, 6], [58, 12], [30, 16], [54, 20], [12, 16]]) px(ctx, x, y, 'cream');
    // cloud sea
    for (let x = 0; x < 64; x++) {
      const h = 5 + Math.round(3 * Math.sin(x / 5) + 2 * Math.sin(x / 2.1));
      for (let y = 42 - h; y < 44; y++) px(ctx, x, y, y < 40 ? 'violet' : 'indigo');
    }
    // tower silhouette
    const tx = 16, baseY = 40;
    for (let i = 0; i < 30; i++) {
      const hw = Math.round(2 + (i / 29) * 3);
      for (let x = tx - hw; x <= tx + hw; x++) {
        let c = 'indigo';
        if (x === tx - hw) c = 'violet';
        if (x === tx + hw) c = 'ink';
        px(ctx, x, baseY - 30 + i, c);
      }
    }
    rect(ctx, tx - 5, baseY - 32, 11, 2, 'violet');
    for (let i = 0; i < 6; i++) {
      const hw = Math.round(4 * (1 - i / 6));
      rect(ctx, tx - hw, baseY - 38 + i, hw * 2 + 1, 1, i < 2 ? 'violet' : 'indigo');
    }
    // beacon lamp
    rect(ctx, tx - 2, baseY - 42, 5, 4, 'gold');
    rect(ctx, tx - 1, baseY - 41, 3, 2, 'sun');
    px(ctx, tx, baseY - 41, 'cream');
    // sweeping beam to the right
    const bx = tx, by = baseY - 40;
    for (let x = bx; x < 64; x++) {
      const spread = 1 + (x - bx) * 0.34;
      const mid = by + (x - bx) * 0.08;
      for (let y = Math.round(mid - spread); y <= Math.round(mid + spread); y++) {
        if (y < 0 || y >= 44) continue;
        const edge = Math.abs(y - mid) / spread;
        if (edge < 0.35) px(ctx, x, y, x < bx + 14 ? 'cream' : 'sun');
        else if (edge < 0.7 && (x + y) % 2 === 0) px(ctx, x, y, 'gold');
        else if (edge < 1 && (x + y) % 3 === 0) px(ctx, x, y, 'gold');
      }
    }
    // lit cloud tops where the beam passes
    for (const [cx, cy, w] of [[40, 36, 16], [54, 32, 14], [30, 38, 12]]) {
      for (let i = 0; i < w; i++) {
        const u = i / (w - 1);
        const hh = Math.round(4 * Math.pow(Math.sin(Math.PI * u), 0.7));
        for (let y = cy - hh; y <= cy; y++) {
          px(ctx, cx - w / 2 + i, y, y === cy - hh ? 'sun' : y < cy - 1 ? 'cream' : 'peach');
        }
      }
    }
    // hidden path stones revealed at bottom right
    for (const [x, y] of [[44, 42], [50, 41], [56, 42], [60, 40]]) {
      px(ctx, x, y, 'gold');
      px(ctx, x + 1, y, 'sun');
      px(ctx, x, y - 1, 'sun');
    }
  }

  const EFFECTS = [
    { id: 'runeGlow', name: 'Rune Glow', sub: 'Skill Sanctuary · six runes', colors: ['runeCyan', 'foam', 'portalViolet'], motion: 'Pulse 2.4 s · glyphs brighten in sequence', blend: 'Additive · bloom 0.9 · 12 motes', draw: runeGlow },
    { id: 'portalSwirl', name: 'Portal Swirl', sub: 'Gate Islet · contact portal', colors: ['portalViolet', 'runeCyan', 'midnightIndigo'], motion: 'Rotate 8 s · two spiral arms · refraction', blend: 'Screen + refraction · 24 particles', draw: portalSwirl },
    { id: 'fireflies', name: 'Fireflies', sub: 'Origin Village · dusk meadow', colors: ['sunGold', 'emberOrange', 'sunlitLeaf'], motion: 'Drift 3–5 s · rise from the grass at dusk', blend: 'Additive · bloom 0.7 · 24–40 particles', draw: fireflies },
    { id: 'motes', name: 'Motes', sub: 'Sunbeams · pollen and dust', colors: ['cloudCream', 'sunGold', 'horizonPeach'], motion: 'Slow rise 6 s · sway with wind', blend: 'Additive · 30 particles · low tier 12', draw: motes },
    { id: 'lanternTide', name: 'Lantern Tide', sub: 'Dusk beat · windmill to shore', colors: ['emberOrange', 'gold', 'sunGold'], motion: 'Wave 0.18 s per building · 1.2 s total', blend: 'Emissive + bloom · music layer fades in', draw: lanternTide },
    { id: 'beacon', name: 'Beacon', sub: 'Journey Tower · night sweep', colors: ['gold', 'sunGold', 'cloudCream'], motion: 'Sweep 6 s · reveals hidden path stones', blend: 'Volumetric cone · bloom 1.0', draw: beacon },
  ];

  window.PV_LIGHTING = {
    effects: EFFECTS,
    drawLighting(canvas) {
      canvas.width = 200;
      canvas.height = 130;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, 200, 130);
      drawLighting(ctx);
    },
    drawEffect(canvas, id) {
      canvas.width = 64;
      canvas.height = 44;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, 64, 44);
      const fx = EFFECTS.find((e) => e.id === id);
      fx.draw(ctx);
    },
  };
})();
