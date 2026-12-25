/* Shared pixel-map helpers for the PIXELVERSE identity sheets. */
(function () {
  const PV = (window.PV = window.PV || {});

  PV.hex = function (keyOrHex) {
    if (!keyOrHex) return 'transparent';
    if (keyOrHex[0] === '#') return keyOrHex;
    const p = window.PV_DATA && window.PV_DATA.palette;
    return (p && p[keyOrHex]) || keyOrHex;
  };

  /**
   * Convert an ASCII pixel map into crisp SVG rects.
   * map: string[] (rows), colors: { char: paletteKey | '#hex' }
   * opts: { scale = 1, cell = 1, x = 0, y = 0, merge = true, opacity = {} }
   */
  PV.mapToSvg = function (map, colors, opts) {
    opts = opts || {};
    const cell = opts.cell || 1;
    const scale = opts.scale || 1;
    const ox = opts.x || 0;
    const oy = opts.y || 0;
    const h = map.length;
    const w = Math.max.apply(null, map.map((r) => r.length));
    const rects = [];
    for (let y = 0; y < h; y++) {
      const row = map[y];
      let x = 0;
      while (x < row.length) {
        const ch = row[x];
        const fill = colors[ch];
        if (!fill || ch === '.' || ch === ' ') {
          x++;
          continue;
        }
        let run = 1;
        if (opts.merge !== false) {
          while (x + run < row.length && row[x + run] === ch) run++;
        }
        const op = opts.opacity && opts.opacity[ch] != null ? ` opacity="${opts.opacity[ch]}"` : '';
        rects.push(
          `<rect x="${ox + x * cell}" y="${oy + y * cell}" width="${run * cell}" height="${cell}" fill="${PV.hex(fill)}"${op}/>`,
        );
        x += run;
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${ox} ${oy} ${w * cell} ${h * cell}" width="${w * cell * scale}" height="${h * cell * scale}" shape-rendering="crispEdges" class="pixel">${rects.join('')}</svg>`;
  };

  PV.drawMap = function (el, map, colors, opts) {
    el.innerHTML = PV.mapToSvg(map, colors, opts);
    return el;
  };

  /** Draw a map into a <canvas> at integer scale (for large scenes). */
  PV.drawCanvas = function (canvas, map, colors, scale) {
    const h = map.length;
    const w = Math.max.apply(null, map.map((r) => r.length));
    canvas.width = w;
    canvas.height = h;
    canvas.style.width = w * scale + 'px';
    canvas.style.height = h * scale + 'px';
    canvas.style.imageRendering = 'pixelated';
    const ctx = canvas.getContext('2d');
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < map[y].length; x++) {
        const ch = map[y][x];
        const fill = colors[ch];
        if (!fill || ch === '.' || ch === ' ') continue;
        ctx.fillStyle = PV.hex(fill);
        ctx.fillRect(x, y, 1, 1);
      }
    }
  };

  /** Build a blank map of w x h filled with '.' */
  PV.blank = function (w, h) {
    return Array.from({ length: h }, () => '.'.repeat(w));
  };

  /** Paint a rect into a map (mutates and returns it). */
  PV.rect = function (map, x, y, w, h, ch) {
    for (let yy = y; yy < y + h; yy++) {
      if (yy < 0 || yy >= map.length) continue;
      const row = map[yy];
      const start = Math.max(0, x);
      const end = Math.min(row.length, x + w);
      if (end <= start) continue;
      map[yy] = row.slice(0, start) + ch.repeat(end - start) + row.slice(end);
    }
    return map;
  };

  /** Paint a pixel map onto another map at (x, y), skipping '.' and spaces. */
  PV.stamp = function (target, stamp, x, y) {
    for (let sy = 0; sy < stamp.length; sy++) {
      const row = stamp[sy];
      for (let sx = 0; sx < row.length; sx++) {
        const ch = row[sx];
        if (ch === '.' || ch === ' ') continue;
        const tx = x + sx;
        const ty = y + sy;
        if (ty < 0 || ty >= target.length || tx < 0 || tx >= target[ty].length) continue;
        target[ty] = target[ty].slice(0, tx) + ch + target[ty].slice(tx + 1);
      }
    }
    return target;
  };

  PV.ready = function () {
    const finish = () => {
      requestAnimationFrame(() => {
        window.__ready = true;
      });
    };
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(finish);
    } else {
      finish();
    }
  };
})();
