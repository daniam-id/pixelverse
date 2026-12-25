/* PIXELVERSE Origin Village architectural elevations, drawn in code on a 110x84 pixel grid. */
(function () {
  const C = {
    indigo: '#1B1F3B', violet: '#3A2E5C', peach: '#F2A65A', cream: '#F6E7C8', sun: '#FFC857',
    pine: '#1F4D3A', moss: '#3E7C4F', leaf: '#8FBF5A', amber: '#D98E3B', limestone: '#C9B48A',
    stone: '#8C7B5E', shadow: '#4A4038', terracotta: '#B5533C', tealRoof: '#2E6F6E', teal: '#1E5F6E',
    aqua: '#4FB3BF', foam: '#D9F2F0', cyan: '#7FE3E0', portal: '#9B6BFF', ember: '#FF8A3D',
    gold: '#F2C14E', parchment: '#F3E6C9', ink: '#2B2118', sepia: '#8A6A45', wax: '#A63A32',
  };
  const W = 110;
  const H = 84;
  const GROUND = 76;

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
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      rect(ctx, x0, y0, thick, thick, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }

  function ground(ctx) {
    rect(ctx, 6, GROUND, W - 12, 1, 'shadow');
    rect(ctx, 6, GROUND + 1, W - 12, 1, 'stone');
    for (const [gx, gy] of [[12, GROUND - 1], [16, GROUND - 2], [20, GROUND - 1], [88, GROUND - 1], [94, GROUND - 2], [98, GROUND - 1]]) {
      px(ctx, gx, gy, 'moss');
      px(ctx, gx + 1, gy, 'leaf');
    }
  }

  function plinth(ctx, x, baseY, w) {
    rect(ctx, x - 1, baseY - 3, w + 2, 3, 'stone');
    rect(ctx, x - 1, baseY - 3, w + 2, 1, 'limestone');
    rect(ctx, x - 1, baseY - 1, w + 2, 1, 'shadow');
    for (let i = 2; i < w + 2; i += 4) px(ctx, x - 1 + i, baseY - 2, 'shadow');
  }

  function wall(ctx, x, topY, w, h, opts) {
    opts = opts || {};
    rect(ctx, x, topY, w, h, 'limestone');
    rect(ctx, x, topY, 2, h, 'cream');
    rect(ctx, x + w - 2, topY, 2, h, 'stone');
    // plaster grain
    for (let i = 0; i < w * h; i += 17) {
      const gx = x + 3 + ((i * 7) % Math.max(1, w - 6));
      const gy = topY + 2 + ((i * 5) % Math.max(1, h - 4));
      px(ctx, gx, gy, i % 2 ? 'cream' : 'stone');
    }
    // timber frame
    rect(ctx, x, topY, w, 1, 'shadow');
    rect(ctx, x, topY + h - 1, w, 1, 'shadow');
    for (const bx of [x, x + Math.floor(w / 2), x + w - 1]) rect(ctx, bx, topY, 1, h, 'shadow');
    const midY = topY + Math.round(h * 0.52);
    rect(ctx, x, midY, w, 1, 'sepia');
    // corner braces
    line(ctx, x + 1, topY + 4, x + 4, topY + 1, 'sepia');
    line(ctx, x + w - 2, topY + 4, x + w - 5, topY + 1, 'sepia');
    line(ctx, x + 1, midY - 3, x + 4, midY - 1, 'sepia');
    line(ctx, x + w - 2, midY - 3, x + w - 5, midY - 1, 'sepia');
    if (opts.twoStory) {
      const lowMid = topY + Math.round(h * 0.78);
      rect(ctx, x, lowMid, w, 1, 'sepia');
      line(ctx, x + 1, lowMid - 3, x + 4, lowMid - 1, 'sepia');
      line(ctx, x + w - 2, lowMid - 3, x + w - 5, lowMid - 1, 'sepia');
    }
  }

  function roof(ctx, cx, topY, baseY, halfW, kind) {
    const roofH = baseY - topY;
    const base = kind === 'teal' ? 'tealRoof' : 'terracotta';
    const hi = kind === 'teal' ? 'aqua' : 'amber';
    const lo = kind === 'teal' ? 'teal' : 'wax';
    for (let i = 0; i <= roofH; i++) {
      const hw = Math.round((halfW * (i + 1)) / roofH);
      const y = topY + i;
      for (let x = cx - hw; x <= cx + hw; x++) {
        let col = base;
        if (x < cx - hw * 0.2) col = hi;
        else if (x > cx + hw * 0.3) col = lo;
        if (i % 2 === 1 && (x + i) % 3 === 0) col = lo;
        if (i % 2 === 0 && (x + i) % 5 === 0) col = hi;
        px(ctx, x, y, col);
      }
      // bargeboard outline
      px(ctx, cx - hw - 1, y, 'shadow');
      px(ctx, cx + hw + 1, y, 'shadow');
    }
    // ridge cap
    rect(ctx, cx - 2, topY - 1, 5, 2, hi);
    px(ctx, cx - 2, topY - 1, 'cream');
    px(ctx, cx + 2, topY, 'shadow');
    // eave overhang
    rect(ctx, cx - halfW - 2, baseY + 1, halfW * 2 + 5, 1, 'shadow');
    rect(ctx, cx - halfW - 2, baseY, halfW * 2 + 5, 1, lo);
  }

  function windowBox(ctx, x, y, w, h, opts) {
    opts = opts || {};
    rect(ctx, x - 1, y - 1, w + 2, h + 2, 'ink');
    rect(ctx, x, y, w, h, 'ember');
    rect(ctx, x, y, w, Math.max(1, h - 2), 'sun');
    px(ctx, x + 1, y + 1, 'cream');
    rect(ctx, x + Math.floor(w / 2), y, 1, h, 'sepia');
    if (h >= 5) rect(ctx, x, y + Math.floor(h / 2), w, 1, 'sepia');
    rect(ctx, x - 1, y + h + 1, w + 2, 1, 'limestone');
    if (opts.flowerbox) {
      rect(ctx, x - 1, y + h + 2, w + 2, 2, 'sepia');
      px(ctx, x, y + h + 2, 'moss');
      px(ctx, x + 1, y + h + 1, 'leaf');
      px(ctx, x + 2, y + h + 2, 'wax');
      px(ctx, x + w - 2, y + h + 2, 'sun');
      px(ctx, x + w - 1, y + h + 1, 'leaf');
    }
  }

  function runeLintel(ctx, x, y, w) {
    rect(ctx, x - 2, y - 4, w + 4, 3, 'shadow');
    rect(ctx, x - 2, y - 4, w + 4, 1, 'sepia');
    const glyphs = [
      ['10', '01'],
      ['11', '10'],
      ['01', '11'],
    ];
    const startX = x + Math.floor((w - 8) / 2);
    for (let g = 0; g < 3; g++) {
      const gx = startX + g * 3;
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          if (glyphs[g][r][c] === '1') px(ctx, gx + c, y - 3 + r, 'cyan');
        }
      }
    }
  }

  function door(ctx, x, y, w, h, opts) {
    opts = opts || {};
    rect(ctx, x + 1, y - 1, w - 2, 1, 'ink');
    rect(ctx, x - 1, y, 1, h, 'ink');
    rect(ctx, x + w, y, 1, h, 'ink');
    rect(ctx, x, y, w, h, 'sepia');
    rect(ctx, x + 1, y, w - 2, 1, 'amber');
    for (let i = 2; i < w; i += 2) rect(ctx, x + i, y + 1, 1, h - 1, 'shadow');
    if (opts.double) {
      rect(ctx, x + Math.floor(w / 2), y, 1, h, 'ink');
      px(ctx, x + Math.floor(w / 2) - 2, y + Math.floor(h * 0.55), 'gold');
      px(ctx, x + Math.floor(w / 2) + 2, y + Math.floor(h * 0.55), 'gold');
      rect(ctx, x + 1, y + 2, w - 2, 1, 'shadow');
      rect(ctx, x + 1, y + h - 3, w - 2, 1, 'shadow');
      line(ctx, x + 1, y + 2, x + w - 2, y + h - 3, 'shadow');
      line(ctx, x + w - 2, y + 2, x + 1, y + h - 3, 'shadow');
    } else {
      px(ctx, x + w - 2, y + Math.floor(h * 0.55), 'gold');
    }
    rect(ctx, x - 1, y + h, w + 2, 1, 'limestone');
    if (opts.rune) runeLintel(ctx, x, y, w);
  }

  function lantern(ctx, x, y) {
    rect(ctx, x, y, 5, 1, 'shadow');
    px(ctx, x + 4, y + 1, 'shadow');
    px(ctx, x + 4, y + 2, 'shadow');
    rect(ctx, x + 3, y + 3, 3, 4, 'gold');
    rect(ctx, x + 4, y + 4, 1, 2, 'ember');
    px(ctx, x + 4, y + 4, 'sun');
    px(ctx, x + 3, y + 2, 'gold');
    px(ctx, x + 5, y + 2, 'gold');
    px(ctx, x + 2, y + 4, 'sun');
    px(ctx, x + 6, y + 4, 'sun');
    px(ctx, x + 4, y + 7, 'amber');
  }

  function banner(ctx, x, y, w, h, color) {
    rect(ctx, x, y - 3, 1, h + 5, 'shadow');
    px(ctx, x, y - 4, 'gold');
    rect(ctx, x + 1, y, w, h - 1, color);
    rect(ctx, x + 1, y, w, 1, 'gold');
    const mx = x + 1 + Math.floor(w / 2);
    px(ctx, mx, y + 2, 'gold');
    px(ctx, mx - 1, y + 3, 'gold');
    px(ctx, mx + 1, y + 3, 'gold');
    px(ctx, mx, y + 4, 'gold');
    rect(ctx, x + 1, y + h - 1, Math.floor(w / 2), 1, color);
    rect(ctx, x + 1 + Math.ceil(w / 2), y + h - 1, Math.floor(w / 2), 1, color);
  }

  function smoke(ctx, x, y) {
    const puffs = [[0, 0, 2], [3, -3, 2], [7, -5, 2], [11, -6, 1], [14, -7, 1]];
    for (const [dx, dy, r] of puffs) {
      circle(ctx, x + dx, y + dy, r, 'cream');
      if (r > 1) {
        px(ctx, x + dx + 1, y + dy + 1, 'peach');
        px(ctx, x + dx, y + dy - 1, 'foam');
      }
    }
  }

  function chimney(ctx, x, topY, h, opts) {
    opts = opts || {};
    if (opts.crooked) {
      rect(ctx, x, topY + 4, 4, h - 4, 'stone');
      rect(ctx, x, topY + 4, 1, h - 4, 'limestone');
      rect(ctx, x + 3, topY + 4, 1, h - 4, 'shadow');
      rect(ctx, x + 2, topY, 4, 5, 'stone');
      rect(ctx, x + 2, topY, 1, 5, 'limestone');
      rect(ctx, x + 5, topY, 1, 5, 'shadow');
      rect(ctx, x + 1, topY - 1, 6, 2, 'shadow');
      rect(ctx, x + 1, topY - 1, 6, 1, 'stone');
      smoke(ctx, x + 4, topY - 4);
    } else {
      rect(ctx, x, topY, 4, h, 'stone');
      rect(ctx, x, topY, 1, h, 'limestone');
      rect(ctx, x + 3, topY, 1, h, 'shadow');
      rect(ctx, x - 1, topY - 1, 6, 2, 'shadow');
      rect(ctx, x - 1, topY - 1, 6, 1, 'stone');
      smoke(ctx, x + 2, topY - 4);
    }
  }

  function crates(ctx, x, baseY) {
    rect(ctx, x, baseY - 5, 6, 5, 'sepia');
    rect(ctx, x, baseY - 5, 6, 1, 'amber');
    rect(ctx, x, baseY - 5, 1, 5, 'shadow');
    px(ctx, x + 3, baseY - 3, 'shadow');
    px(ctx, x + 2, baseY - 2, 'shadow');
    rect(ctx, x + 7, baseY - 4, 5, 4, 'amber');
    rect(ctx, x + 7, baseY - 4, 5, 1, 'sun');
    rect(ctx, x + 7, baseY - 1, 5, 1, 'shadow');
    px(ctx, x + 9, baseY - 2, 'sepia');
    rect(ctx, x + 13, baseY - 6, 4, 6, 'sepia');
    rect(ctx, x + 13, baseY - 6, 4, 1, 'amber');
    rect(ctx, x + 13, baseY - 4, 4, 1, 'gold');
    rect(ctx, x + 13, baseY - 2, 4, 1, 'gold');
  }

  function tower(ctx, cx, baseY, w, h, roofKind) {
    const topY = baseY - h;
    for (let i = 0; i < h; i++) {
      const y = topY + i;
      const hw = Math.round(w / 2);
      for (let x = cx - hw; x <= cx + hw; x++) {
        let col = 'limestone';
        if (x === cx - hw) col = 'cream';
        if (x >= cx + hw - 1) col = 'stone';
        if (i % 10 === 9) col = 'shadow';
        if ((x + i) % 13 === 0) col = 'stone';
        px(ctx, x, y, col);
      }
    }
    // conical roof
    const rw = Math.round(w / 2) + 3;
    const rh = 11;
    for (let i = 0; i < rh; i++) {
      const hw = Math.round(rw * (1 - i / rh));
      const y = topY - rh + i;
      for (let x = cx - hw; x <= cx + hw; x++) {
        let col = roofKind === 'teal' ? 'tealRoof' : 'terracotta';
        if (x < cx - hw * 0.2) col = roofKind === 'teal' ? 'aqua' : 'amber';
        if (x > cx + hw * 0.3) col = roofKind === 'teal' ? 'teal' : 'wax';
        px(ctx, x, y, col);
      }
    }
    rect(ctx, cx - rw - 1, topY, rw * 2 + 3, 1, 'shadow');
    rect(ctx, cx, topY - rh - 3, 1, 4, 'gold');
    px(ctx, cx, topY - rh - 4, 'sun');
    // round window
    circle(ctx, cx, topY + 12, 2, 'ink');
    px(ctx, cx, topY + 12, 'sun');
    px(ctx, cx, topY + 11, 'ember');
    // rune band
    for (let k = -2; k <= 2; k += 2) px(ctx, cx + k, topY + 20, 'cyan');
    // door
    door(ctx, cx - 3, baseY - 10, 6, 10, { rune: false });
  }

  // ---------- Buildings ----------
  function drawElder(ctx) {
    ground(ctx);
    // main hall
    const x = 26, w = 46, wallH = 22, baseY = GROUND;
    const topY = baseY - wallH;
    wall(ctx, x, topY, w, wallH);
    plinth(ctx, x, baseY, w);
    chimney(ctx, 62, topY - 22, 14);
    roof(ctx, x + w / 2, topY - 18, topY, 26, 'terracotta');
    // round gable window
    circle(ctx, x + w / 2, topY - 8, 3, 'ink');
    circle(ctx, x + w / 2, topY - 8, 2, 'ember');
    px(ctx, x + w / 2 - 1, topY - 9, 'sun');
    px(ctx, x + w / 2, topY - 8, 'cream');
    // door + rune lintel
    door(ctx, 42, baseY - 11, 7, 11, { rune: true });
    // windows
    windowBox(ctx, 30, topY + 6, 4, 5);
    windowBox(ctx, 58, topY + 6, 4, 5, { flowerbox: true });
    // lantern bracket
    lantern(ctx, 35, topY + 8);
    // round tower annex
    tower(ctx, 84, baseY, 14, 34, 'teal');
    // banner on tower
    banner(ctx, 92, topY - 4, 4, 8, 'wax');
  }

  function drawWindmill(ctx) {
    ground(ctx);
    const cx = 55, baseY = GROUND, h = 46, topY = baseY - h;
    for (let i = 0; i < h; i++) {
      const t = i / (h - 1);
      const hw = Math.round(8 + 5 * t);
      const y = topY + i;
      for (let x = cx - hw; x <= cx + hw; x++) {
        let col = 'limestone';
        if (x === cx - hw) col = 'cream';
        if (x >= cx + hw - 1) col = 'stone';
        if (i % 10 === 9) col = 'shadow';
        if ((x + i) % 15 === 0) col = 'stone';
        px(ctx, x, y, col);
      }
    }
    // timber gallery ring
    rect(ctx, cx - 13, topY + 24, 27, 2, 'shadow');
    rect(ctx, cx - 13, topY + 24, 27, 1, 'sepia');
    // plinth
    rect(ctx, cx - 15, baseY - 4, 31, 4, 'stone');
    rect(ctx, cx - 15, baseY - 4, 31, 1, 'limestone');
    rect(ctx, cx - 15, baseY - 1, 31, 1, 'shadow');
    for (let i = 2; i < 31; i += 4) px(ctx, cx - 15 + i, baseY - 2, 'shadow');
    // door + rune lintel
    door(ctx, cx - 4, baseY - 12, 8, 12, { rune: true });
    // windows
    windowBox(ctx, cx - 2, topY + 14, 4, 5);
    windowBox(ctx, cx - 2, topY + 34, 4, 4);
    // lantern
    lantern(ctx, cx + 10, topY + 15);
    // cap
    const capY = topY - 10;
    for (let i = 0; i < 11; i++) {
      const hw = Math.round(10 * (1 - i / 11));
      const y = capY + i;
      for (let x = cx - hw; x <= cx + hw; x++) {
        let col = 'tealRoof';
        if (x < cx - hw * 0.2) col = 'aqua';
        if (x > cx + hw * 0.3) col = 'teal';
        px(ctx, x, y, col);
      }
    }
    rect(ctx, cx - 11, topY, 23, 1, 'shadow');
    rect(ctx, cx, capY - 5, 1, 6, 'gold');
    px(ctx, cx, capY - 6, 'sun');
    // sails
    const hubX = cx, hubY = topY + 6, arm = 25;
    for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const ex = hubX + sx * arm, ey = hubY + sy * arm;
      line(ctx, hubX, hubY, ex, ey, 'shadow', 2);
      for (let k = 7; k <= 20; k += 4) {
        const px0 = Math.round(hubX + sx * k - sy * 3);
        const py0 = Math.round(hubY + sy * k + sx * 3);
        rect(ctx, px0 - 2, py0 - 2, 4, 4, 'cream');
        rect(ctx, px0 - 2, py0 - 2, 4, 1, 'foam');
        rect(ctx, px0 - 2, py0 + 1, 4, 1, 'peach');
        px(ctx, px0 + 1, py0, 'amber');
      }
      px(ctx, ex, ey, 'gold');
    }
    circle(ctx, hubX, hubY, 3, 'gold');
    circle(ctx, hubX, hubY, 2, 'sun');
    px(ctx, hubX - 1, hubY - 1, 'cream');
    px(ctx, hubX + 2, hubY + 2, 'amber');
  }

  function drawCottage(ctx) {
    ground(ctx);
    const x = 36, w = 36, wallH = 17, baseY = GROUND, topY = baseY - wallH;
    wall(ctx, x, topY, w, wallH);
    plinth(ctx, x, baseY, w);
    chimney(ctx, 62, topY - 17, 11);
    roof(ctx, x + w / 2, topY - 14, topY, 21, 'terracotta');
    // gable round window
    circle(ctx, x + w / 2, topY - 6, 2, 'ink');
    px(ctx, x + w / 2, topY - 6, 'sun');
    door(ctx, 50, baseY - 10, 6, 10, { rune: true });
    windowBox(ctx, 40, topY + 5, 4, 5, { flowerbox: true });
    windowBox(ctx, 62, topY + 5, 4, 5, { flowerbox: true });
    lantern(ctx, 45, topY + 6);
    // low garden wall + flowers
    rect(ctx, 24, baseY - 4, 10, 4, 'stone');
    rect(ctx, 24, baseY - 4, 10, 1, 'limestone');
    rect(ctx, 24, baseY - 1, 10, 1, 'shadow');
    for (const [fx, fy, col] of [[26, baseY - 5, 'wax'], [29, baseY - 6, 'sun'], [32, baseY - 5, 'cream']]) {
      px(ctx, fx, fy, col);
      px(ctx, fx, fy + 1, 'moss');
    }
  }

  function drawWorkshop(ctx) {
    ground(ctx);
    const x = 34, w = 42, wallH = 20, baseY = GROUND, topY = baseY - wallH;
    // lean-to annex on the left
    rect(ctx, 22, baseY - 13, 12, 13, 'limestone');
    rect(ctx, 22, baseY - 13, 2, 13, 'cream');
    rect(ctx, 22, baseY - 13, 12, 1, 'shadow');
    rect(ctx, 22, baseY - 1, 12, 1, 'shadow');
    rect(ctx, 22, baseY - 3, 12, 2, 'stone');
    for (let i = 0; i < 12; i++) {
      const hw = Math.round(8 * (i + 1) / 6);
      rect(ctx, 28 - hw, baseY - 19 + i, hw * 2 + 1, 1, i < 2 ? 'aqua' : i < 4 ? 'tealRoof' : 'teal');
    }
    // stacked planks in annex
    rect(ctx, 25, baseY - 8, 7, 1, 'amber');
    rect(ctx, 25, baseY - 6, 7, 1, 'sepia');
    rect(ctx, 25, baseY - 4, 7, 1, 'amber');
    wall(ctx, x, topY, w, wallH);
    plinth(ctx, x, baseY, w);
    chimney(ctx, 66, topY - 20, 14, { crooked: true });
    roof(ctx, x + w / 2, topY - 15, topY, 24, 'teal');
    // wide double door + rune lintel
    door(ctx, 40, baseY - 12, 11, 12, { double: true, rune: true });
    // big workshop window
    windowBox(ctx, 60, topY + 5, 8, 6);
    rect(ctx, 63, topY + 5, 1, 6, 'sepia');
    rect(ctx, 60, topY + 7, 8, 1, 'sepia');
    // hanging sign
    rect(ctx, 34, topY + 5, 5, 1, 'shadow');
    rect(ctx, 37, topY + 6, 5, 5, 'gold');
    rect(ctx, 38, topY + 7, 3, 3, 'sepia');
    px(ctx, 39, topY + 8, 'gold');
    lantern(ctx, 54, topY + 7);
  }

  function drawStorehouse(ctx) {
    ground(ctx);
    const x = 30, w = 48, wallH = 20, baseY = GROUND, topY = baseY - wallH;
    wall(ctx, x, topY, w, wallH);
    plinth(ctx, x, baseY, w);
    roof(ctx, x + w / 2, topY - 17, topY, 27, 'terracotta');
    // hayloft door in gable
    rect(ctx, 52, topY - 13, 6, 8, 'ink');
    rect(ctx, 53, topY - 12, 4, 7, 'sepia');
    rect(ctx, 53, topY - 12, 4, 1, 'amber');
    rect(ctx, 54, topY - 12, 1, 7, 'shadow');
    px(ctx, 56, topY - 8, 'gold');
    // hoist beam
    rect(ctx, 55, topY - 17, 1, 4, 'shadow');
    px(ctx, 55, topY - 18, 'gold');
    // big barn door + rune lintel
    door(ctx, 44, baseY - 14, 15, 14, { double: true, rune: true });
    // vent slits
    for (const vx of [36, 66]) {
      rect(ctx, vx, topY + 6, 2, 4, 'ink');
      rect(ctx, vx, topY + 7, 2, 2, 'shadow');
    }
    lantern(ctx, 38, topY + 7);
    crates(ctx, 72, baseY);
    // small banner
    banner(ctx, 34, topY + 1, 4, 8, 'wax');
  }

  function drawInn(ctx) {
    ground(ctx);
    const x = 28, w = 54, wallH = 28, baseY = GROUND, topY = baseY - wallH;
    wall(ctx, x, topY, w, wallH, { twoStory: true });
    plinth(ctx, x, baseY, w);
    chimney(ctx, 40, topY - 21, 14);
    chimney(ctx, 68, topY - 21, 14);
    roof(ctx, x + w / 2, topY - 19, topY, 30, 'teal');
    // dormer
    rect(ctx, 50, topY - 15, 10, 9, 'limestone');
    rect(ctx, 50, topY - 15, 2, 9, 'cream');
    rect(ctx, 58, topY - 15, 2, 9, 'stone');
    for (let i = 0; i < 5; i++) {
      const hw = Math.round(7 * (i + 1) / 5);
      rect(ctx, 55 - hw, topY - 20 + i, hw * 2 + 1, 1, i < 2 ? 'aqua' : i < 4 ? 'tealRoof' : 'teal');
    }
    windowBox(ctx, 53, topY - 13, 4, 5);
    // door + rune lintel
    door(ctx, 49, baseY - 12, 8, 12, { rune: true });
    // windows: upper and lower
    windowBox(ctx, 34, topY + 5, 4, 5);
    windowBox(ctx, 62, topY + 5, 4, 5);
    windowBox(ctx, 34, topY + 17, 4, 5, { flowerbox: true });
    windowBox(ctx, 62, topY + 17, 4, 5, { flowerbox: true });
    // balcony with banner
    rect(ctx, 42, topY + 14, 22, 1, 'shadow');
    rect(ctx, 42, topY + 15, 1, 4, 'shadow');
    rect(ctx, 63, topY + 15, 1, 4, 'shadow');
    for (let bx = 44; bx < 63; bx += 3) rect(ctx, bx, topY + 15, 1, 4, 'sepia');
    banner(ctx, 45, topY + 15, 5, 9, 'wax');
    banner(ctx, 56, topY + 15, 5, 9, 'wax');
    // hanging sign + lanterns
    rect(ctx, 30, topY + 18, 5, 1, 'shadow');
    rect(ctx, 33, topY + 19, 5, 5, 'gold');
    rect(ctx, 34, topY + 20, 3, 3, 'wax');
    px(ctx, 35, topY + 21, 'gold');
    lantern(ctx, 44, topY + 20);
    lantern(ctx, 60, topY + 20);
  }

  const DRAW = {
    elder: drawElder,
    windmill: drawWindmill,
    cottage: drawCottage,
    workshop: drawWorkshop,
    storehouse: drawStorehouse,
    inn: drawInn,
  };

  window.PV_BUILDINGS = {
    W, H, GROUND,
    order: ['elder', 'windmill', 'cottage', 'workshop', 'storehouse', 'inn'],
    data: {
      elder: {
        name: "Elder's House", tag: 'Memory & lore',
        note: 'The widest roof and the only round tower: the village memory wall lives here.',
        markers: [
          { n: 1, x: 30, y: 74 }, { n: 2, x: 34, y: 66 }, { n: 3, x: 40, y: 44 },
          { n: 4, x: 45, y: 61 }, { n: 5, x: 34, y: 56 }, { n: 6, x: 64, y: 36 }, { n: 7, x: 84, y: 46 },
        ],
        callouts: [
          ['Stone plinth', '3 px weathered base, 1 px proud of wall'],
          ['Timber frame', '1 px beams, corner braces, plaster infill'],
          ['Terracotta roof', '38° pitch, 2 px eave, amber left slope'],
          ['Rune lintel', '3 cyan glyphs over the door'],
          ['Lantern bracket', 'iron arm, 3x4 gold lantern'],
          ['Chimney & smoke', '4 px stack, 3 puffs drifting right'],
          ['Round tower', 'teal cone, rune band, banner'],
        ],
      },
      windmill: {
        name: 'Windmill', tag: 'Landmark & clock',
        note: 'The tallest silhouette in the village and the start of the Lantern Tide.',
        markers: [
          { n: 1, x: 46, y: 74 }, { n: 2, x: 45, y: 54 }, { n: 3, x: 55, y: 24 },
          { n: 4, x: 34, y: 30 }, { n: 5, x: 55, y: 61 }, { n: 6, x: 66, y: 46 },
        ],
        callouts: [
          ['Stone plinth', '4 px base, block joints every 4 px'],
          ['Timber gallery', '2 px ring at two-thirds height'],
          ['Teal cap', '11 px cone, gold finial'],
          ['Windmill sails', '4 diagonal spars, 4x4 cream cloth'],
          ['Rune lintel', '3 cyan glyphs over the door'],
          ['Lantern bracket', 'warm practical on the east face'],
        ],
      },
      cottage: {
        name: 'Cottage', tag: 'Villager home',
        note: 'The smallest footprint: one room, one chimney, flower boxes on every sill.',
        markers: [
          { n: 1, x: 38, y: 74 }, { n: 2, x: 38, y: 63 }, { n: 3, x: 46, y: 52 },
          { n: 4, x: 53, y: 61 }, { n: 5, x: 44, y: 68 }, { n: 6, x: 64, y: 44 },
        ],
        callouts: [
          ['Stone plinth', '3 px base, 1 px proud of wall'],
          ['Timber frame', '3 posts, 1 mid rail, corner braces'],
          ['Terracotta roof', '38° pitch, round gable window'],
          ['Door & rune lintel', '6x10 arched door, 3 glyphs'],
          ['Lantern bracket', 'beside the door at 2/3 height'],
          ['Flower box', '2 px box, wax red + sun gold blooms'],
        ],
      },
      workshop: {
        name: 'Workshop', tag: 'Craft & repair',
        note: 'A crooked chimney, a wide double door, and a lean-to for timber and tools.',
        markers: [
          { n: 1, x: 38, y: 74 }, { n: 2, x: 36, y: 62 }, { n: 3, x: 48, y: 50 },
          { n: 4, x: 69, y: 34 }, { n: 5, x: 45, y: 60 }, { n: 6, x: 64, y: 58 }, { n: 7, x: 28, y: 66 },
        ],
        callouts: [
          ['Stone plinth', '3 px base, block joints'],
          ['Timber frame', 'posts, rails, corner braces'],
          ['Teal slate roof', 'aqua left slope, deep teal shadow'],
          ['Crooked chimney', '2 px offset, 3 smoke puffs'],
          ['Double door + runes', '11 px wide, cross-braced, 3 glyphs'],
          ['Workshop window', '8x6 mullioned glow'],
          ['Lean-to annex', 'shed roof, stacked planks'],
        ],
      },
      storehouse: {
        name: 'Storehouse', tag: 'Harvest & goods',
        note: 'A barn-scale roof, a hayloft hoist, and a cross-braced double door.',
        markers: [
          { n: 1, x: 34, y: 74 }, { n: 2, x: 36, y: 62 }, { n: 3, x: 44, y: 48 },
          { n: 4, x: 51, y: 58 }, { n: 5, x: 55, y: 40 }, { n: 6, x: 78, y: 72 },
        ],
        callouts: [
          ['Stone plinth', '3 px base, 1 px proud of wall'],
          ['Timber frame', 'posts, rails, braces, vent slits'],
          ['Terracotta roof', '38° pitch, 2 px eave overhang'],
          ['Barn door + runes', '15 px double door, iron straps'],
          ['Hayloft & hoist', 'gable door, 1 px beam, gold pulley'],
          ['Crates & barrels', 'sepia, amber, gold bands'],
        ],
      },
      inn: {
        name: 'Inn', tag: 'Gathering place',
        note: 'Two stories, a dormer, twin chimneys, and banners over the balcony.',
        markers: [
          { n: 1, x: 32, y: 74 }, { n: 2, x: 32, y: 58 }, { n: 3, x: 46, y: 44 },
          { n: 4, x: 55, y: 34 }, { n: 5, x: 47, y: 58 }, { n: 6, x: 35, y: 65 }, { n: 7, x: 53, y: 60 },
        ],
        callouts: [
          ['Stone plinth', '3 px base, block joints'],
          ['Timber frame', 'two-story posts, rails, braces'],
          ['Teal slate roof', 'aqua left slope, deep teal shadow'],
          ['Dormer', 'gable window, 4x5 glow'],
          ['Balcony banners', 'swallowtail wax red, gold stripe'],
          ['Lanterns & sign', 'twin brackets, hanging gold sign'],
          ['Door + rune lintel', '8x12 arched door, 3 glyphs'],
        ],
      },
    },
  };

  window.drawElevation = function (canvas, type) {
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, W, H);
    DRAW[type](ctx);
  };

  // ---------- Shared grammar mini diagrams (28x24) ----------
  const GRAMMAR = {
    plinth(ctx) {
      rect(ctx, 3, 12, 22, 3, 'stone');
      rect(ctx, 3, 12, 22, 1, 'limestone');
      rect(ctx, 3, 14, 22, 1, 'shadow');
      for (let i = 5; i < 25; i += 4) px(ctx, i, 13, 'shadow');
      rect(ctx, 5, 6, 18, 6, 'limestone');
      rect(ctx, 5, 6, 2, 6, 'cream');
      rect(ctx, 21, 6, 2, 6, 'stone');
      rect(ctx, 5, 6, 18, 1, 'shadow');
      rect(ctx, 13, 6, 1, 6, 'shadow');
    },
    frame(ctx) {
      rect(ctx, 4, 4, 20, 16, 'limestone');
      rect(ctx, 4, 4, 2, 16, 'cream');
      rect(ctx, 22, 4, 2, 16, 'stone');
      rect(ctx, 4, 4, 20, 1, 'shadow');
      rect(ctx, 4, 19, 20, 1, 'shadow');
      rect(ctx, 4, 4, 1, 16, 'shadow');
      rect(ctx, 13, 4, 1, 16, 'shadow');
      rect(ctx, 23, 4, 1, 16, 'shadow');
      rect(ctx, 4, 11, 20, 1, 'sepia');
      line(ctx, 5, 8, 8, 5, 'sepia');
      line(ctx, 22, 8, 19, 5, 'sepia');
      line(ctx, 5, 18, 8, 15, 'sepia');
      line(ctx, 22, 18, 19, 15, 'sepia');
    },
    terracotta(ctx) {
      for (let i = 0; i < 14; i++) {
        const hw = Math.round(12 * (i + 1) / 14);
        for (let x = 14 - hw; x <= 14 + hw; x++) {
          let col = 'terracotta';
          if (x < 14 - hw * 0.2) col = 'amber';
          if (x > 14 + hw * 0.3) col = 'wax';
          if (i % 2 === 1 && (x + i) % 3 === 0) col = 'wax';
          if (i % 2 === 0 && (x + i) % 5 === 0) col = 'amber';
          px(ctx, x, 4 + i, col);
        }
      }
      rect(ctx, 1, 18, 27, 1, 'shadow');
      rect(ctx, 1, 17, 27, 1, 'wax');
      rect(ctx, 12, 3, 5, 2, 'amber');
    },
    teal(ctx) {
      for (let i = 0; i < 14; i++) {
        const hw = Math.round(12 * (i + 1) / 14);
        for (let x = 14 - hw; x <= 14 + hw; x++) {
          let col = 'tealRoof';
          if (x < 14 - hw * 0.2) col = 'aqua';
          if (x > 14 + hw * 0.3) col = 'teal';
          if (i % 2 === 1 && (x + i) % 3 === 0) col = 'teal';
          if (i % 2 === 0 && (x + i) % 5 === 0) col = 'aqua';
          px(ctx, x, 4 + i, col);
        }
      }
      rect(ctx, 1, 18, 27, 1, 'shadow');
      rect(ctx, 1, 17, 27, 1, 'teal');
      rect(ctx, 12, 3, 5, 2, 'aqua');
    },
    lantern(ctx) {
      rect(ctx, 6, 6, 16, 1, 'shadow');
      px(ctx, 21, 7, 'shadow');
      px(ctx, 21, 8, 'shadow');
      rect(ctx, 18, 9, 6, 8, 'gold');
      rect(ctx, 20, 11, 2, 4, 'ember');
      px(ctx, 20, 11, 'sun');
      px(ctx, 18, 8, 'gold');
      px(ctx, 23, 8, 'gold');
      rect(ctx, 17, 17, 8, 1, 'amber');
      px(ctx, 21, 18, 'gold');
      px(ctx, 15, 12, 'sun');
      px(ctx, 26, 12, 'sun');
      px(ctx, 21, 5, 'sun');
      rect(ctx, 4, 6, 2, 12, 'limestone');
      rect(ctx, 4, 6, 2, 1, 'shadow');
    },
    rune(ctx) {
      rect(ctx, 3, 8, 22, 3, 'shadow');
      rect(ctx, 3, 8, 22, 1, 'sepia');
      const glyphs = [['10', '01'], ['11', '10'], ['01', '11']];
      for (let g = 0; g < 3; g++) {
        const gx = 8 + g * 5;
        for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) if (glyphs[g][r][c] === '1') px(ctx, gx + c, 9 + r, 'cyan');
      }
      rect(ctx, 9, 13, 10, 8, 'sepia');
      rect(ctx, 10, 13, 8, 1, 'amber');
      rect(ctx, 13, 13, 1, 8, 'shadow');
      rect(ctx, 16, 13, 1, 8, 'shadow');
      px(ctx, 17, 17, 'gold');
    },
    sails(ctx) {
      const cx = 14, cy = 12, arm = 10;
      for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        line(ctx, cx, cy, cx + sx * arm, cy + sy * arm, 'shadow', 2);
        for (let k = 4; k <= 8; k += 4) {
          const px0 = Math.round(cx + sx * k - sy * 2);
          const py0 = Math.round(cy + sy * k + sx * 2);
          rect(ctx, px0 - 1, py0 - 1, 3, 3, 'cream');
          px(ctx, px0 - 1, py0 - 1, 'foam');
          px(ctx, px0 + 1, py0 + 1, 'peach');
        }
        px(ctx, cx + sx * arm, cy + sy * arm, 'gold');
      }
      circle(ctx, cx, cy, 2, 'gold');
      px(ctx, cx - 1, cy - 1, 'sun');
    },
    banner(ctx) {
      rect(ctx, 5, 3, 1, 19, 'shadow');
      px(ctx, 5, 2, 'gold');
      rect(ctx, 6, 5, 8, 11, 'wax');
      rect(ctx, 6, 5, 8, 1, 'gold');
      px(ctx, 10, 8, 'gold');
      px(ctx, 9, 9, 'gold');
      px(ctx, 11, 9, 'gold');
      px(ctx, 10, 10, 'gold');
      rect(ctx, 6, 15, 4, 1, 'wax');
      rect(ctx, 10, 15, 4, 1, 'wax');
      // pennant variant
      rect(ctx, 19, 3, 1, 19, 'shadow');
      px(ctx, 19, 2, 'gold');
      for (let i = 0; i < 8; i++) {
        const w = Math.round(6 * (1 - i / 8));
        rect(ctx, 20, 5 + i, w, 1, i < 1 ? 'gold' : 'terracotta');
      }
    },
    windowDoor(ctx) {
      // window
      rect(ctx, 3, 4, 8, 9, 'ink');
      rect(ctx, 4, 5, 6, 7, 'ember');
      rect(ctx, 4, 5, 6, 5, 'sun');
      px(ctx, 5, 6, 'cream');
      rect(ctx, 6, 5, 1, 7, 'sepia');
      rect(ctx, 4, 8, 6, 1, 'sepia');
      rect(ctx, 2, 13, 10, 1, 'limestone');
      // door
      rect(ctx, 16, 8, 9, 12, 'ink');
      rect(ctx, 17, 8, 7, 12, 'sepia');
      rect(ctx, 18, 8, 5, 1, 'amber');
      rect(ctx, 20, 9, 1, 11, 'shadow');
      rect(ctx, 23, 9, 1, 11, 'shadow');
      px(ctx, 22, 14, 'gold');
      rect(ctx, 15, 20, 11, 1, 'limestone');
    },
    chimney(ctx) {
      rect(ctx, 8, 8, 6, 14, 'stone');
      rect(ctx, 8, 8, 1, 14, 'limestone');
      rect(ctx, 13, 8, 1, 14, 'shadow');
      rect(ctx, 7, 7, 8, 2, 'shadow');
      rect(ctx, 7, 7, 8, 1, 'stone');
      for (const [dx, dy, r] of [[11, 4, 2], [14, 1, 2], [18, -1, 1]]) {
        circle(ctx, dx, dy, r, 'cream');
        if (r > 1) px(ctx, dx + 1, dy + 1, 'peach');
      }
      rect(ctx, 4, 22, 18, 1, 'shadow');
    },
  };

  window.drawGrammar = function (canvas, kind) {
    canvas.width = 28;
    canvas.height = 24;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 28, 24);
    GRAMMAR[kind](ctx);
  };
})();
