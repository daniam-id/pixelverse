/* PIXELVERSE cast concept sheet: 48x64 pixel characters drawn in code. */
(function () {
  const C = {
    indigo: '#1B1F3B', violet: '#3A2E5C', peach: '#F2A65A', cream: '#F6E7C8', sun: '#FFC857',
    pine: '#1F4D3A', moss: '#3E7C4F', leaf: '#8FBF5A', amber: '#D98E3B', limestone: '#C9B48A',
    stone: '#8C7B5E', shadow: '#4A4038', terracotta: '#B5533C', tealRoof: '#2E6F6E', teal: '#1E5F6E',
    aqua: '#4FB3BF', foam: '#D9F2F0', cyan: '#7FE3E0', portal: '#9B6BFF', ember: '#FF8A3D',
    gold: '#F2C14E', parchment: '#F3E6C9', ink: '#2B2118', sepia: '#8A6A45', wax: '#A63A32',
  };
  const W = 48;
  const H = 64;

  function px(ctx, x, y, c) {
    if (!c) return;
    ctx.fillStyle = C[c] || c;
    ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
  }
  function rect(ctx, x, y, w, h, c) {
    if (!c) return;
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

  function shadow(ctx, footY) {
    for (let y = footY + 1; y <= footY + 3; y++) {
      const t = (y - footY - 1) / 2;
      const hw = Math.round(13 - t * 4);
      for (let x = 24 - hw; x <= 24 + hw; x++) {
        if ((x + y) % 2 === 0 || t < 0.5) px(ctx, x, y, y === footY + 3 ? 'indigo' : 'violet');
      }
    }
  }

  function legs(ctx, spec, legTop, footY, narrow) {
    const lx0 = narrow ? 19 : 18, lx1 = narrow ? 22 : 22;
    const rx0 = narrow ? 25 : 25, rx1 = narrow ? 28 : 29;
    const bootTop = footY - 5;
    // pants
    for (let y = legTop; y < bootTop; y++) {
      for (let x = lx0; x <= lx1; x++) {
        let c = spec.pants.base;
        if (x === lx0) c = spec.pants.hi || spec.pants.base;
        if (x === lx1) c = spec.pants.shade;
        px(ctx, x, y, c);
      }
      for (let x = rx0; x <= rx1; x++) {
        let c = spec.pants.base;
        if (x === rx0) c = spec.pants.hi || spec.pants.base;
        if (x === rx1) c = spec.pants.shade;
        px(ctx, x, y, c);
      }
    }
    // boots
    for (let y = bootTop; y <= footY; y++) {
      const toe = y >= footY - 2;
      const l0 = toe ? lx0 - 1 : lx0, r1 = toe ? rx1 + 1 : rx1;
      for (let x = l0; x <= lx1; x++) {
        let c = spec.boots.base;
        if (y === bootTop) c = spec.boots.hi;
        if (x === l0) c = spec.boots.hi;
        if (x === lx1) c = spec.boots.shade;
        if (y === footY) c = 'ink';
        px(ctx, x, y, c);
      }
      for (let x = rx0; x <= r1; x++) {
        let c = spec.boots.base;
        if (y === bootTop) c = spec.boots.hi;
        if (x === rx0) c = spec.boots.base;
        if (x === r1) c = spec.boots.shade;
        if (y === footY) c = 'ink';
        px(ctx, x, y, c);
      }
    }
  }

  function body(ctx, spec, bodyTop, bodyBottom) {
    const cx = 24;
    const span = bodyBottom - bodyTop;
    // cloak trapezoid
    for (let y = bodyTop; y <= bodyBottom; y++) {
      const t = (y - bodyTop) / span;
      const hw = Math.round(7 + t * 5);
      for (let x = cx - hw; x <= cx + hw; x++) {
        let c = spec.cloak.base;
        if (x === cx - hw) c = spec.cloak.hi;
        else if (x === cx - hw + 1) c = spec.cloak.hi2 || spec.cloak.base;
        else if (x === cx + hw) c = spec.cloak.deep;
        else if (x === cx + hw - 1) c = spec.cloak.shade;
        // folds
        if ((x === cx - 5 || x === cx + 4) && y > bodyTop + 6 && y % 5 !== 0) c = spec.cloak.shade;
        if (y === bodyBottom) c = spec.cloak.deep;
        if (y === bodyBottom - 1 && x > cx + 1) c = spec.cloak.shade;
        px(ctx, x, y, c);
      }
    }
    // shoulder rounding
    for (let x = cx - 7; x <= cx + 7; x++) {
      if (x < cx - 4 || x > cx + 4) px(ctx, x, bodyTop - 1, x < cx ? spec.cloak.hi : spec.cloak.shade);
    }
    // tunic opening
    const tunicTop = bodyTop + 2;
    const tunicBot = bodyTop + 17;
    for (let y = tunicTop; y <= tunicBot; y++) {
      const w = y < tunicTop + 2 ? 4 : 6;
      const x0 = cx - Math.floor(w / 2);
      for (let x = x0; x < x0 + w; x++) {
        let c = spec.tunic.base;
        if (x === x0) c = spec.tunic.hi;
        if (x === x0 + w - 1) c = spec.tunic.shade;
        if (x === cx && y > tunicTop + 2) c = spec.tunic.shade;
        px(ctx, x, y, c);
      }
    }
    // collar / clasp
    rect(ctx, cx - 2, bodyTop + 1, 4, 1, spec.cloak.deep);
    rect(ctx, cx - 1, bodyTop + 3, 2, 2, spec.trim || 'gold');
    px(ctx, cx - 1, bodyTop + 3, 'sun');
    // belt
    rect(ctx, cx - 4, tunicBot + 1, 8, 2, 'sepia');
    rect(ctx, cx - 4, tunicBot + 1, 8, 1, 'amber');
    rect(ctx, cx - 1, tunicBot + 1, 2, 2, spec.trim || 'gold');
    // cloak trim line
    if (spec.trimLine) {
      for (let x = cx - 10; x <= cx + 10; x++) {
        if (x >= cx - 9 && x <= cx + 9) px(ctx, x, bodyBottom - 2, spec.trimLine);
      }
    }
    // satchel strap + bag
    if (spec.satchel) {
      for (let i = 0; i < 18; i++) {
        const sx = cx - 6 + Math.round((i / 17) * 13);
        const sy = bodyTop + 2 + i;
        px(ctx, sx, sy, 'sepia');
        px(ctx, sx + 1, sy, 'shadow');
      }
      const bx = cx + 6, by = bodyTop + 16;
      rect(ctx, bx, by, 8, 8, 'sepia');
      rect(ctx, bx, by, 8, 1, 'amber');
      rect(ctx, bx, by, 1, 8, 'amber');
      rect(ctx, bx + 7, by, 1, 8, 'shadow');
      rect(ctx, bx, by + 7, 8, 1, 'shadow');
      rect(ctx, bx, by + 3, 8, 1, 'shadow');
      rect(ctx, bx + 3, by + 3, 2, 2, spec.trim || 'gold');
      px(ctx, bx + 1, by + 1, 'cream');
    }
    // scarf
    if (spec.scarf) {
      const sc = spec.scarf;
      rect(ctx, cx - 7, 18, 14, 3, sc.base);
      rect(ctx, cx - 7, 18, 14, 1, sc.hi);
      rect(ctx, cx - 7, 20, 14, 1, sc.shade);
      rect(ctx, cx - 8, 20, 3, 9, sc.base);
      rect(ctx, cx - 8, 20, 1, 9, sc.hi);
      rect(ctx, cx - 6, 20, 1, 9, sc.shade);
      px(ctx, cx - 7, 26, sc.hi);
      px(ctx, cx - 7, 28, sc.shade);
    }
  }

  function arms(ctx, spec, bodyTop) {
    // left arm (viewer's left)
    for (let y = bodyTop + 3; y <= bodyTop + 19; y++) {
      const t = (y - (bodyTop + 3)) / 16;
      const x = 14 - Math.round(t * 3);
      for (let k = 0; k < 4; k++) {
        let c = spec.cloak.base;
        if (k === 0) c = spec.cloak.hi;
        if (k === 3) c = spec.cloak.shade;
        px(ctx, x + k, y, c);
      }
    }
    // right arm
    for (let y = bodyTop + 3; y <= bodyTop + 19; y++) {
      const t = (y - (bodyTop + 3)) / 16;
      const x = 31 + Math.round(t * 3);
      for (let k = 0; k < 4; k++) {
        let c = spec.cloak.base;
        if (k === 0) c = spec.cloak.shade;
        if (k === 3) c = spec.cloak.deep;
        px(ctx, x + k, y, c);
      }
    }
    // hands
    const hy = bodyTop + 20;
    rect(ctx, 10, hy, 3, 3, spec.skin.base);
    px(ctx, 10, hy, spec.skin.hi);
    px(ctx, 12, hy + 2, spec.skin.shade);
    rect(ctx, 35, hy, 3, 3, spec.skin.base);
    px(ctx, 35, hy, spec.skin.hi);
    px(ctx, 37, hy + 2, spec.skin.shade);
  }

  function face(ctx, spec, headTop, chinY) {
    const cx = 24;
    // neck
    rect(ctx, cx - 3, chinY - 2, 6, 3, spec.skin.shade);
    // face block
    const fy0 = headTop + 4;
    const fy1 = chinY;
    for (let y = fy0; y <= fy1; y++) {
      const inset = y === fy0 || y === fy1 ? 1 : 0;
      for (let x = 18 + inset; x <= 29 - inset; x++) {
        let c = spec.skin.base;
        if (x === 18 + inset) c = spec.skin.hi;
        if (x >= 28 - inset) c = spec.skin.shade;
        if (y === fy1) c = spec.skin.shade;
        px(ctx, x, y, c);
      }
    }
    // ears
    px(ctx, 17, fy0 + 4, spec.skin.shade);
    px(ctx, 17, fy0 + 5, spec.skin.base);
    px(ctx, 30, fy0 + 4, spec.skin.shade);
    px(ctx, 30, fy0 + 5, spec.skin.shade);
    // eyes
    const ey = fy0 + 4;
    if (spec.eyes === 'glow') {
      rect(ctx, 21, ey, 2, 2, 'cyan');
      rect(ctx, 26, ey, 2, 2, 'cyan');
      px(ctx, 21, ey, 'foam');
      px(ctx, 26, ey, 'foam');
    } else {
      rect(ctx, 21, ey, 2, 2, 'ink');
      rect(ctx, 26, ey, 2, 2, 'ink');
      px(ctx, 21, ey, 'cream');
      px(ctx, 26, ey, 'cream');
    }
    // brows
    if (spec.brows) {
      rect(ctx, 20, ey - 2, 3, 1, spec.brows);
      rect(ctx, 25, ey - 2, 3, 1, spec.brows);
    }
    // nose + mouth
    px(ctx, 24, ey + 2, spec.skin.shade);
    px(ctx, 24, ey + 3, spec.skin.shade);
    rect(ctx, 23, fy1 - 2, 2, 1, spec.mouth || 'sepia');
  }

  function hood(ctx, spec, headTop, chinY) {
    const cx = 24;
    const c = spec.cloak;
    // hood peak and top
    rect(ctx, cx - 3, headTop - 1, 6, 1, c.base);
    rect(ctx, cx - 5, headTop, 10, 2, c.base);
    rect(ctx, cx - 6, headTop + 2, 12, 2, c.base);
    // sides
    for (let y = headTop + 4; y <= chinY + 1; y++) {
      for (let x = 16; x <= 17; x++) {
        let col = c.base;
        if (x === 16) col = c.hi;
        if (x === 17) col = c.hi2 || c.base;
        px(ctx, x, y, col);
      }
      for (let x = 30; x <= 31; x++) {
        let col = c.base;
        if (x === 30) col = c.shade;
        if (x === 31) col = c.deep;
        px(ctx, x, y, col);
      }
    }
    // inner rim shadow
    for (let y = headTop + 4; y <= chinY; y++) {
      px(ctx, 18, y, c.deep);
      px(ctx, 29, y, c.deep);
    }
    rect(ctx, cx - 5, headTop + 3, 10, 1, c.deep);
    // highlight on top-left
    px(ctx, cx - 4, headTop, c.hi);
    px(ctx, cx - 5, headTop + 1, c.hi);
    px(ctx, cx - 6, headTop + 2, c.hi);
    px(ctx, 16, headTop + 4, c.hi);
    px(ctx, 16, headTop + 5, c.hi);
    // trim
    if (spec.hoodTrim) {
      px(ctx, 16, chinY + 1, spec.hoodTrim);
      px(ctx, 31, chinY + 1, spec.hoodTrim);
      px(ctx, cx - 3, headTop - 1, spec.hoodTrim);
    }
  }

  function deepHood(ctx, spec, headTop, chinY) {
    const cx = 24;
    const c = spec.cloak;
    // tall pointed hood
    rect(ctx, cx - 1, headTop - 3, 2, 2, c.base);
    rect(ctx, cx - 3, headTop - 1, 6, 2, c.base);
    rect(ctx, cx - 5, headTop + 1, 10, 2, c.base);
    rect(ctx, cx - 6, headTop + 3, 12, 2, c.base);
    for (let y = headTop + 5; y <= chinY + 2; y++) {
      for (let x = 15; x <= 17; x++) px(ctx, x, y, x === 15 ? c.hi : c.base);
      for (let x = 30; x <= 32; x++) px(ctx, x, y, x === 32 ? c.deep : c.shade);
    }
    // shadowed face void
    for (let y = headTop + 5; y <= chinY; y++) {
      for (let x = 18; x <= 29; x++) {
        let col = 'indigo';
        if (x === 18 || x === 29) col = c.deep;
        if (y === chinY) col = c.deep;
        px(ctx, x, y, col);
      }
    }
    // glowing eyes
    rect(ctx, 21, headTop + 9, 2, 2, 'cyan');
    rect(ctx, 26, headTop + 9, 2, 2, 'cyan');
    px(ctx, 21, headTop + 9, 'foam');
    px(ctx, 26, headTop + 9, 'foam');
    // trim
    px(ctx, 15, chinY + 2, spec.hoodTrim || 'portal');
    px(ctx, 32, chinY + 2, spec.hoodTrim || 'portal');
    px(ctx, cx - 1, headTop - 3, spec.hoodTrim || 'portal');
    px(ctx, cx - 4, headTop + 1, c.hi);
    px(ctx, cx - 5, headTop + 2, c.hi);
    px(ctx, 15, headTop + 5, c.hi);
    px(ctx, 15, headTop + 6, c.hi);
  }

  function wideHat(ctx, spec, headTop, chinY) {
    const cx = 24;
    const hat = spec.hat;
    // hair sides
    for (let y = headTop + 4; y <= chinY - 1; y++) {
      px(ctx, 17, y, 'cream');
      px(ctx, 18, y, 'cream');
      px(ctx, 29, y, 'limestone');
      px(ctx, 30, y, 'limestone');
    }
    // tall crown with a bent tip
    for (let i = 0; i < 9; i++) {
      const y = headTop + 3 - i;
      const hw = Math.max(2, Math.round(6 - i * 0.45));
      for (let x = cx - hw; x <= cx + hw; x++) {
        let c = hat.base;
        if (x === cx - hw) c = hat.hi;
        if (x === cx + hw) c = hat.shade;
        px(ctx, x, y, c);
      }
    }
    rect(ctx, cx + 1, headTop - 7, 5, 2, hat.base);
    px(ctx, cx + 1, headTop - 7, hat.hi);
    px(ctx, cx + 5, headTop - 6, hat.shade);
    rect(ctx, cx + 5, headTop - 8, 3, 2, hat.base);
    px(ctx, cx + 7, headTop - 8, hat.hi);
    // gold band
    rect(ctx, cx - 6, headTop + 1, 13, 1, 'gold');
    px(ctx, cx - 6, headTop + 1, 'sun');
    // wide brim with upturned ends
    rect(ctx, cx - 12, headTop + 4, 25, 2, hat.base);
    rect(ctx, cx - 12, headTop + 4, 25, 1, hat.hi);
    rect(ctx, cx - 12, headTop + 5, 25, 1, hat.shade);
    px(ctx, cx - 13, headTop + 3, hat.base);
    px(ctx, cx - 12, headTop + 3, hat.hi);
    px(ctx, cx + 12, headTop + 3, hat.base);
    px(ctx, cx + 13, headTop + 3, hat.shade);
    // hair fringe under brim
    rect(ctx, cx - 6, headTop + 6, 12, 1, 'cream');
    // beard
    const by = chinY - 1;
    rect(ctx, cx - 5, by, 10, 3, 'cream');
    rect(ctx, cx - 4, by + 3, 8, 3, 'cream');
    rect(ctx, cx - 3, by + 6, 6, 3, 'cream');
    rect(ctx, cx - 1, by + 9, 2, 2, 'cream');
    rect(ctx, cx - 5, by, 1, 3, 'foam');
    rect(ctx, cx - 4, by + 3, 1, 3, 'foam');
    rect(ctx, cx - 3, by + 6, 1, 3, 'foam');
    rect(ctx, cx + 4, by, 1, 3, 'limestone');
    rect(ctx, cx + 3, by + 3, 1, 3, 'limestone');
    rect(ctx, cx + 2, by + 6, 1, 3, 'limestone');
    // mustache
    rect(ctx, cx - 3, chinY - 2, 6, 1, 'foam');
    px(ctx, cx - 4, chinY - 1, 'cream');
    px(ctx, cx + 3, chinY - 1, 'cream');
    // bushy brows
    rect(ctx, 20, headTop + 7, 3, 1, 'cream');
    rect(ctx, 25, headTop + 7, 3, 1, 'cream');
  }

  function circlet(ctx, spec, headTop, chinY) {
    const cx = 24;
    // hair
    rect(ctx, cx - 6, headTop, 12, 4, spec.hair.base);
    rect(ctx, cx - 6, headTop, 12, 1, spec.hair.hi);
    rect(ctx, cx + 3, headTop, 3, 4, spec.hair.shade);
    for (let y = headTop + 4; y <= chinY - 2; y++) {
      px(ctx, 17, y, spec.hair.base);
      px(ctx, 18, y, spec.hair.hi);
      px(ctx, 29, y, spec.hair.shade);
      px(ctx, 30, y, spec.hair.shade);
    }
    // circlet band
    rect(ctx, cx - 6, headTop + 4, 12, 1, 'gold');
    rect(ctx, cx - 6, headTop + 4, 12, 1, 'gold');
    px(ctx, cx - 6, headTop + 4, 'sun');
    rect(ctx, cx - 1, headTop + 3, 2, 3, 'cyan');
    px(ctx, cx - 1, headTop + 3, 'foam');
  }

  function plume(ctx, spec, headTop, chinY) {
    const cx = 24;
    // hair
    rect(ctx, cx - 6, headTop + 1, 12, 3, spec.hair.base);
    rect(ctx, cx - 6, headTop + 1, 12, 1, spec.hair.hi);
    for (let y = headTop + 4; y <= chinY - 2; y++) {
      px(ctx, 17, y, spec.hair.base);
      px(ctx, 18, y, spec.hair.hi);
      px(ctx, 29, y, spec.hair.shade);
      px(ctx, 30, y, spec.hair.shade);
    }
    // gold helm cap
    rect(ctx, cx - 6, headTop, 12, 2, 'gold');
    rect(ctx, cx - 6, headTop, 12, 1, 'sun');
    rect(ctx, cx + 3, headTop, 3, 2, 'amber');
    rect(ctx, cx - 6, headTop + 2, 12, 1, 'amber');
    // curved plume
    for (let i = 0; i < 8; i++) {
      const px0 = cx + 2 + Math.round(i * 0.75);
      const py0 = headTop - 1 - i;
      px(ctx, px0, py0, i < 2 ? 'ember' : 'wax');
      px(ctx, px0 + 1, py0, i < 3 ? 'terracotta' : 'wax');
      if (i > 1 && i < 6) px(ctx, px0 + 2, py0, 'terracotta');
    }
    px(ctx, cx + 8, headTop - 7, 'ember');
    px(ctx, cx + 9, headTop - 6, 'wax');
    px(ctx, cx + 9, headTop - 5, 'terracotta');
    px(ctx, cx - 1, headTop + 1, 'cyan');
  }

  function cap(ctx, spec, headTop, chinY) {
    const cx = 24;
    // messy hair
    rect(ctx, cx - 6, headTop + 2, 12, 4, spec.hair.base);
    rect(ctx, cx - 6, headTop + 2, 12, 1, spec.hair.hi);
    rect(ctx, cx + 3, headTop + 2, 3, 4, spec.hair.shade);
    for (let y = headTop + 6; y <= chinY - 2; y++) {
      px(ctx, 17, y, spec.hair.base);
      px(ctx, 18, y, spec.hair.hi);
      px(ctx, 29, y, spec.hair.shade);
      px(ctx, 30, y, spec.hair.shade);
    }
    // tufts
    px(ctx, 16, headTop + 3, spec.hair.base);
    px(ctx, 15, headTop + 4, spec.hair.hi);
    px(ctx, 31, headTop + 3, spec.hair.shade);
    px(ctx, 32, headTop + 4, spec.hair.base);
    // cap
    rect(ctx, cx - 6, headTop, 12, 3, spec.cap.base);
    rect(ctx, cx - 6, headTop, 12, 1, spec.cap.hi);
    rect(ctx, cx + 3, headTop, 3, 3, spec.cap.shade);
    rect(ctx, cx - 7, headTop + 2, 14, 1, spec.cap.shade);
    px(ctx, cx, headTop, 'sun');
  }

  function accessory(ctx, spec) {
    if (spec.accessory === 'lantern') {
      // handle
      px(ctx, 11, 42, 'gold');
      px(ctx, 11, 43, 'gold');
      // cap
      rect(ctx, 8, 44, 7, 1, 'gold');
      rect(ctx, 9, 43, 5, 1, 'sun');
      // frame
      rect(ctx, 7, 45, 9, 9, 'gold');
      rect(ctx, 8, 46, 7, 7, 'ember');
      rect(ctx, 9, 47, 5, 5, 'sun');
      rect(ctx, 10, 48, 3, 3, 'cream');
      px(ctx, 11, 49, 'foam');
      // posts
      rect(ctx, 7, 45, 1, 9, 'sun');
      rect(ctx, 15, 45, 1, 9, 'amber');
      // base
      rect(ctx, 8, 54, 7, 1, 'amber');
      rect(ctx, 10, 55, 3, 1, 'gold');
      // glow pixels
      px(ctx, 5, 48, 'sun');
      px(ctx, 17, 48, 'sun');
      px(ctx, 6, 52, 'ember');
      px(ctx, 16, 52, 'ember');
      px(ctx, 11, 41, 'sun');
    }
    if (spec.accessory === 'voidLantern') {
      px(ctx, 11, 42, 'portal');
      px(ctx, 11, 43, 'portal');
      rect(ctx, 8, 44, 7, 1, 'violet');
      rect(ctx, 9, 43, 5, 1, 'portal');
      rect(ctx, 7, 45, 9, 9, 'violet');
      rect(ctx, 8, 46, 7, 7, 'portal');
      rect(ctx, 9, 47, 5, 5, 'cyan');
      rect(ctx, 10, 48, 3, 3, 'foam');
      rect(ctx, 7, 45, 1, 9, 'portal');
      rect(ctx, 15, 45, 1, 9, 'indigo');
      rect(ctx, 8, 54, 7, 1, 'indigo');
      px(ctx, 5, 48, 'cyan');
      px(ctx, 17, 48, 'cyan');
      px(ctx, 6, 52, 'portal');
      px(ctx, 16, 52, 'portal');
    }
    if (spec.accessory === 'staff') {
      // pole
      rect(ctx, 37, 22, 2, 38, 'sepia');
      rect(ctx, 37, 22, 1, 38, 'amber');
      rect(ctx, 38, 22, 1, 38, 'shadow');
      rect(ctx, 37, 32, 2, 1, 'gold');
      rect(ctx, 37, 46, 2, 1, 'gold');
      // ring head
      circle(ctx, 37.5, 19, 4, 'gold');
      circle(ctx, 37.5, 19, 3, 'indigo');
      circle(ctx, 37.5, 19, 2, 'cyan');
      px(ctx, 37, 18, 'foam');
      px(ctx, 36, 17, 'sun');
      // glow
      px(ctx, 33, 19, 'cyan');
      px(ctx, 42, 19, 'cyan');
      px(ctx, 37, 14, 'cyan');
    }
    if (spec.accessory === 'orbStaff') {
      rect(ctx, 37, 22, 2, 38, 'teal');
      rect(ctx, 37, 22, 1, 38, 'aqua');
      rect(ctx, 38, 22, 1, 38, 'indigo');
      rect(ctx, 37, 30, 2, 1, 'gold');
      rect(ctx, 37, 48, 2, 1, 'gold');
      // claw
      rect(ctx, 35, 21, 6, 2, 'gold');
      rect(ctx, 36, 20, 1, 1, 'sun');
      rect(ctx, 39, 20, 1, 1, 'amber');
      // orb
      circle(ctx, 37.5, 17, 4, 'cyan');
      circle(ctx, 37.5, 17, 3, 'portal');
      circle(ctx, 36.5, 16, 2, 'cyan');
      px(ctx, 36, 15, 'foam');
      px(ctx, 38, 18, 'violet');
      // glow
      px(ctx, 32, 17, 'cyan');
      px(ctx, 43, 17, 'cyan');
      px(ctx, 37, 11, 'cyan');
      px(ctx, 37, 23, 'cyan');
    }
    if (spec.accessory === 'banner') {
      // pole
      rect(ctx, 37, 12, 2, 48, 'sepia');
      rect(ctx, 37, 12, 1, 48, 'amber');
      rect(ctx, 38, 12, 1, 48, 'shadow');
      // finial
      rect(ctx, 36, 10, 4, 2, 'gold');
      px(ctx, 37, 9, 'sun');
      px(ctx, 38, 9, 'sun');
      // banner cloth
      for (let y = 14; y <= 30; y++) {
        const wave = Math.round(Math.sin((y - 14) / 4) * 1.2);
        const w = y > 27 ? 9 - (y - 27) * 2 : 9;
        for (let x = 39; x < 39 + w; x++) {
          let c = 'wax';
          if (y === 14 || y === 15) c = 'gold';
          if (x === 39) c = 'terracotta';
          if (y > 26) c = 'terracotta';
          if (y === 22 && x > 41 && x < 46) c = 'gold';
          if (y === 23 && (x === 42 || x === 45)) c = 'gold';
          px(ctx, x + wave, y, c);
        }
      }
      // swallowtail notch
      for (let y = 28; y <= 30; y++) {
        const wave = Math.round(Math.sin((y - 14) / 4) * 1.2);
        const cx0 = 43 + wave;
        px(ctx, cx0, y, null);
      }
    }
    if (spec.accessory === 'pinwheel') {
      // stick
      line(ctx, 13, 40, 9, 25, 'sepia', 1);
      // blades
      const hx = 9, hy = 23;
      rect(ctx, hx - 1, hy - 1, 3, 3, 'gold');
      px(ctx, hx, hy, 'sun');
      // 4 blades
      rect(ctx, hx + 1, hy - 5, 3, 4, 'sun');
      rect(ctx, hx + 2, hy - 6, 2, 2, 'cream');
      rect(ctx, hx + 2, hy + 2, 4, 3, 'terracotta');
      px(ctx, hx + 5, hy + 4, 'wax');
      rect(ctx, hx - 5, hy + 1, 4, 3, 'leaf');
      px(ctx, hx - 5, hy + 1, 'foam');
      rect(ctx, hx - 4, hy - 5, 3, 4, 'aqua');
      px(ctx, hx - 4, hy - 5, 'foam');
    }
  }

  const SPECS = {
    traveler: {
      name: 'Traveler', role: 'Player · the visitor', height: 'adult',
      skin: { base: 'peach', hi: 'cream', shade: 'amber' },
      cloak: { base: 'tealRoof', hi: 'aqua', hi2: 'tealRoof', shade: 'teal', deep: 'indigo' },
      tunic: { base: 'cream', hi: 'foam', shade: 'limestone' },
      pants: { base: 'sepia', hi: 'amber', shade: 'shadow' },
      boots: { base: 'shadow', hi: 'sepia', shade: 'ink' },
      scarf: { base: 'terracotta', hi: 'amber', shade: 'wax' },
      satchel: true, accessory: 'lantern', trim: 'gold', trimLine: 'gold',
      ramp: ['deepTealRoof', 'aqua', 'terracotta', 'cloudCream', 'sepia', 'gold', 'emberOrange'],
      anchors: 'Hood peak, scarf tail, satchel bulge, hanging lantern.',
    },
    elder: {
      name: 'Elder', role: 'Village memory', height: 'adult',
      skin: { base: 'amber', hi: 'peach', shade: 'sepia' },
      cloak: { base: 'sepia', hi: 'amber', hi2: 'sepia', shade: 'shadow', deep: 'ink' },
      tunic: { base: 'limestone', hi: 'cream', shade: 'stone' },
      pants: { base: 'shadow', hi: 'sepia', shade: 'ink' },
      boots: { base: 'shadow', hi: 'sepia', shade: 'ink' },
      hat: { base: 'violet', hi: 'portal', shade: 'indigo', deep: 'indigo' },
      hair: 'cream', brows: 'cream', accessory: 'staff', trim: 'gold', trimLine: 'gold',
      ramp: ['duskViolet', 'sepia', 'warmLimestone', 'cloudCream', 'gold', 'autumnAmber'],
      anchors: 'Wide hat brim, long beard, staff ring.',
    },
    keeper: {
      name: 'Keeper', role: 'Sanctuary guardian', height: 'adult',
      skin: { base: 'limestone', hi: 'cream', shade: 'peach' },
      cloak: { base: 'teal', hi: 'aqua', hi2: 'tealRoof', shade: 'indigo', deep: 'indigo' },
      tunic: { base: 'tealRoof', hi: 'aqua', shade: 'deepTeal' },
      pants: { base: 'indigo', hi: 'violet', shade: 'indigo' },
      boots: { base: 'indigo', hi: 'violet', shade: 'ink' },
      hair: { base: 'violet', hi: 'portal', shade: 'indigo' },
      accessory: 'orbStaff', trim: 'cyan', trimLine: 'cyan', hoodTrim: 'cyan',
      ramp: ['midnightIndigo', 'deepTeal', 'runeCyan', 'foam', 'gold', 'portalViolet'],
      anchors: 'Hood, circlet gem, tall orb staff.',
    },
    herald: {
      name: 'Herald', role: 'Kingdom voice', height: 'adult',
      skin: { base: 'peach', hi: 'cream', shade: 'amber' },
      cloak: { base: 'wax', hi: 'terracotta', hi2: 'wax', shade: 'terracotta', deep: 'shadow' },
      tunic: { base: 'gold', hi: 'sun', shade: 'amber' },
      pants: { base: 'shadow', hi: 'sepia', shade: 'ink' },
      boots: { base: 'sepia', hi: 'amber', shade: 'ink' },
      hair: { base: 'amber', hi: 'sun', shade: 'terracotta' },
      accessory: 'banner', trim: 'gold', trimLine: 'gold',
      ramp: ['waxRed', 'terracotta', 'gold', 'sunGold', 'cloudCream', 'ink'],
      anchors: 'Plume, banner pole, swallowtail flag.',
    },
    child: {
      name: 'Child', role: 'Village spark', height: 'child',
      skin: { base: 'peach', hi: 'cream', shade: 'amber' },
      cloak: { base: 'moss', hi: 'leaf', hi2: 'moss', shade: 'pine', deep: 'pine' },
      tunic: { base: 'sun', hi: 'cream', shade: 'amber' },
      pants: { base: 'sepia', hi: 'amber', shade: 'shadow' },
      boots: { base: 'shadow', hi: 'sepia', shade: 'ink' },
      hair: { base: 'amber', hi: 'sun', shade: 'terracotta' },
      cap: { base: 'leaf', hi: 'sunlitLeaf', shade: 'moss' },
      accessory: 'pinwheel', trim: 'gold',
      ramp: ['moss', 'sunlitLeaf', 'sunGold', 'autumnAmber', 'cloudCream', 'terracotta'],
      anchors: 'Round cap, messy tufts, pinwheel.',
    },
    stranger: {
      name: 'Stranger', role: 'Night visitor', height: 'tall',
      skin: { base: 'indigo', hi: 'violet', shade: 'indigo' },
      cloak: { base: 'indigo', hi: 'violet', hi2: 'violet', shade: 'indigo', deep: 'ink' },
      tunic: { base: 'violet', hi: 'portal', shade: 'indigo' },
      pants: { base: 'indigo', hi: 'violet', shade: 'ink' },
      boots: { base: 'ink', hi: 'shadow', shade: 'ink' },
      accessory: 'voidLantern', trim: 'portal', trimLine: 'portal', hoodTrim: 'portal', eyes: 'glow',
      ramp: ['midnightIndigo', 'duskViolet', 'portalViolet', 'runeCyan', 'shadowStone', 'cloudCream'],
      anchors: 'Tall pointed hood, glowing eyes, void lantern.',
    },
  };

  function drawFront(ctx, id) {
    const spec = SPECS[id];
    const child = spec.height === 'child';
    const tall = spec.height === 'tall';
    const footY = child ? 53 : tall ? 61 : 60;
    const bodyTop = 21;
    const bodyBottom = child ? 43 : tall ? 50 : 46;
    const headTop = child ? 7 : tall ? 4 : 5;
    const chinY = 20;

    shadow(ctx, footY);
    legs(ctx, spec, bodyBottom - 1, footY, child);
    body(ctx, spec, bodyTop, bodyBottom);
    arms(ctx, spec, bodyTop);
    face(ctx, spec, headTop, chinY);

    if (id === 'traveler' || id === 'keeper') hood(ctx, spec, headTop, chinY);
    if (id === 'stranger') deepHood(ctx, spec, headTop, chinY);
    if (id === 'elder') wideHat(ctx, spec, headTop, chinY);
    if (id === 'keeper') circlet(ctx, spec, headTop, chinY);
    if (id === 'herald') plume(ctx, spec, headTop, chinY);
    if (id === 'child') cap(ctx, spec, headTop, chinY);

    accessory(ctx, spec);
  }

  // ---------- Four-direction silhouettes (Traveler) ----------
  function silhouette(ctx, dir) {
    const ink = 'ink';
    const rim = 'peach';
    const rim2 = 'violet';
    const rput = (x, y) => px(ctx, x, y, rim);
    const s = (x, y, w, h) => rect(ctx, x, y, w, h, ink);

    if (dir === 'front' || dir === 'back') {
      // shadow
      for (let x = 12; x <= 36; x++) { px(ctx, x, 61, 'indigo'); px(ctx, x, 62, 'indigo'); }
      // legs + boots
      s(18, 46, 5, 14); s(25, 46, 5, 14);
      s(16, 57, 7, 4); s(25, 57, 7, 4);
      // cloak
      for (let y = 21; y <= 46; y++) {
        const t = (y - 21) / 25;
        const hw = Math.round(7 + t * 5);
        s(24 - hw, y, hw * 2 + 1, 1);
      }
      // arms
      s(11, 24, 4, 17); s(33, 24, 4, 17);
      s(10, 40, 3, 3); s(35, 40, 3, 3);
      // head + hood
      s(18, 5, 12, 3); s(16, 8, 16, 12); s(18, 20, 12, 2);
      // lantern (left hand)
      s(7, 44, 9, 11); s(9, 43, 5, 1); s(11, 42, 1, 1);
      if (dir === 'back') {
        // satchel slung across the back-left
        s(17, 36, 8, 9);
      } else {
        // satchel at right hip
        s(30, 37, 8, 8);
      }
      // rim light on the left edges
      for (let y = 8; y <= 19; y++) rput(16, y);
      for (let y = 22; y <= 45; y++) {
        const t = (y - 21) / 25;
        const hw = Math.round(7 + t * 5);
        rput(24 - hw, y);
      }
      for (let y = 24; y <= 39; y++) rput(11, y);
      for (let y = 45; y <= 53; y++) rput(7, y);
      rput(18, 5); rput(19, 5); rput(20, 5);
      // cool rim on the right
      for (let y = 9; y <= 19; y++) px(ctx, 31, y, rim2);
      for (let y = 23; y <= 45; y++) {
        const t = (y - 21) / 25;
        const hw = Math.round(7 + t * 5);
        px(ctx, 24 + hw, y, rim2);
      }
    } else {
      const flip = dir === 'right' ? -1 : 1;
      const X = (x) => (flip === 1 ? x : 47 - x);
      const sx = (x, y, w, h) => rect(ctx, flip === 1 ? x : 47 - x - w + 1, y, w, h, ink);
      // shadow
      for (let x = 13; x <= 35; x++) { px(ctx, x, 61, 'indigo'); px(ctx, x, 62, 'indigo'); }
      // legs (profile)
      sx(20, 46, 6, 14);
      sx(23, 46, 5, 14);
      sx(18, 57, 9, 4);
      // cloak profile: back trailing, front narrower
      for (let y = 21; y <= 46; y++) {
        const t = (y - 21) / 25;
        const back = Math.round(3 + t * 6);
        const front = Math.round(4 + t * 2);
        sx(24 - back, y, back + front + 1, 1);
      }
      // arm in front
      sx(22, 24, 4, 17);
      sx(21, 40, 3, 3);
      // head profile with nose bump
      sx(18, 5, 11, 3);
      sx(16, 8, 14, 12);
      sx(17, 20, 11, 2);
      // nose
      sx(30, 13, 2, 3);
      // lantern held in front
      sx(27, 44, 8, 11);
      sx(29, 43, 4, 1);
      sx(30, 42, 1, 1);
      // satchel on back hip
      sx(13, 37, 7, 8);
      // rim light on the facing side (left for left-facing, right for right-facing)
      for (let y = 8; y <= 19; y++) px(ctx, X(29), y, rim);
      for (let y = 22; y <= 45; y++) {
        const t = (y - 21) / 25;
        const front = Math.round(4 + t * 2);
        px(ctx, X(24 + front), y, rim);
      }
      for (let y = 24; y <= 39; y++) px(ctx, X(25), y, rim);
      for (let y = 45; y <= 53; y++) px(ctx, X(34), y, rim);
      px(ctx, X(30), 13, rim);
      // cool rim on the back
      for (let y = 9; y <= 19; y++) px(ctx, X(16), y, rim2);
      for (let y = 23; y <= 45; y++) {
        const t = (y - 21) / 25;
        const back = Math.round(3 + t * 6);
        px(ctx, X(24 - back), y, rim2);
      }
    }
  }

  window.PV_CAST = {
    W, H,
    order: ['traveler', 'elder', 'keeper', 'herald', 'child', 'stranger'],
    specs: SPECS,
    drawCharacter(canvas, id) {
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, W, H);
      drawFront(ctx, id);
    },
    drawSilhouette(canvas, dir) {
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, W, H);
      silhouette(ctx, dir);
    },
  };
})();
