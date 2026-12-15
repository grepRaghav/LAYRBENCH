/* =========================================================================
   LAYRBENCH — isometric product renderer
   Draws the conceptual instrument (main unit, cartridge dock, electrode
   cartridge, sample holder, material coupon, reference stylus, USB) as SVG
   from simple 3D primitives, so every view stays geometrically consistent.
   ========================================================================= */
(function (global) {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  var C = 0.8660254;
  function P(x, y, z) { return [(x - y) * C, (x + y) * 0.5 - (z || 0)]; }
  function r1(n) { return Math.round(n * 10) / 10; }
  function S(list) { return list.map(function (p) { var q = P(p[0], p[1], p[2]); return r1(q[0]) + ',' + r1(q[1]); }).join(' '); }
  function el(tag, attrs, parent, text) {
    var e = document.createElementNS(NS, tag);
    if (attrs) for (var k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function poly(g, list, a) { a = a || {}; a.points = S(list); return el('polygon', a, g); }

  var EDGE = 'rgba(166,180,194,0.22)';
  function box(g, x, y, z, w, d, h, c) {
    var s = c.stroke || EDGE, sw = c.sw || 0.6;
    var grp = el('g', c.cls ? { 'class': c.cls } : null, g);
    var base = { stroke: s, 'stroke-width': sw, 'stroke-linejoin': 'round' };
    poly(grp, [[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]], Object.assign({ fill: c.right }, base));
    poly(grp, [[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]], Object.assign({ fill: c.left }, base));
    poly(grp, [[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], Object.assign({ fill: c.top }, base, c.topStroke ? { stroke: c.topStroke } : {}));
    if (c.hl) {
      el('polyline', { points: S([[x, y + d, z + h], [x + w, y + d, z + h], [x + w, y, z + h]]), fill: 'none', stroke: c.hl, 'stroke-width': 0.9 }, grp);
    }
    return grp;
  }
  function rectTop(g, x, y, w, d, z, a) { return poly(g, [[x, y, z], [x + w, y, z], [x + w, y + d, z], [x, y + d, z]], a); }
  function lineTop(g, x1, y1, x2, y2, z, a) {
    var p = P(x1, y1, z), q = P(x2, y2, z); a = a || {};
    a.x1 = r1(p[0]); a.y1 = r1(p[1]); a.x2 = r1(q[0]); a.y2 = r1(q[1]);
    return el('line', a, g);
  }
  function ellTop(g, cx, cy, r, z, a) {
    var l = [];
    for (var i = 0; i < 28; i++) { var t = i / 28 * Math.PI * 2; l.push([cx + r * Math.cos(t), cy + r * Math.sin(t), z]); }
    return poly(g, l, a);
  }
  function rectLeft(g, x, yc, w, z, h, a) { return poly(g, [[x, yc, z], [x + w, yc, z], [x + w, yc, z + h], [x, yc, z + h]], a); }
  function rectRight(g, xc, y, d, z, h, a) { return poly(g, [[xc, y, z], [xc, y + d, z], [xc, y + d, z + h], [xc, y, z + h]], a); }
  function mLeft(x, yc, z) { var p = P(x, yc, z); return 'matrix(0.866 0.5 0 1 ' + r1(p[0]) + ' ' + r1(p[1]) + ')'; }
  function mRight(xc, y, z) { var p = P(xc, y, z); return 'matrix(0.866 -0.5 0 1 ' + r1(p[0]) + ' ' + r1(p[1]) + ')'; }
  function mTop(x, y, z) { var p = P(x, y, z); return 'matrix(0.866 0.5 -0.866 0.5 ' + r1(p[0]) + ' ' + r1(p[1]) + ')'; }

  // deterministic pseudo-random for grain/speckle
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

  var MATS = {
    wood:    { name: 'Oak veneer', top: '#a07c55', right: '#7d5f40', left: '#654b32', hl: 'rgba(255,230,200,.35)', grain: 'rgba(70,45,20,.42)' },
    acrylic: { name: 'Cast acrylic', top: 'rgba(196,228,240,.34)', right: 'rgba(150,200,220,.42)', left: 'rgba(120,175,198,.45)', hl: 'rgba(235,250,255,.8)', stroke: 'rgba(220,240,250,.55)' },
    glass:   { name: 'Soda-lime glass', top: 'rgba(150,205,195,.30)', right: 'rgba(110,170,160,.48)', left: 'rgba(90,150,140,.5)', hl: 'rgba(220,255,245,.85)', stroke: 'rgba(200,240,230,.6)' },
    plastic: { name: 'ABS panel', top: '#d6dadd', right: '#b3b9be', left: '#979ea4', hl: 'rgba(255,255,255,.6)' },
    stone:   { name: 'Quartz composite', top: '#8e9297', right: '#6e7378', left: '#5a5e63', hl: 'rgba(255,255,255,.3)', speckle: true }
  };

  var STEEL = { top: '#7c8996', right: '#58636e', left: '#46505a' };
  var COPPER = { top: '#c99a6a', right: '#9c7247', left: '#7f5c38', stroke: 'rgba(0,0,0,.25)' };

  function defs(svg, id) {
    var d = el('defs', null, svg);
    var f = el('filter', { id: id + '-glow', x: '-50%', y: '-50%', width: '200%', height: '200%' }, d);
    el('feGaussianBlur', { stdDeviation: '2', result: 'b' }, f);
    var m = el('feMerge', null, f); el('feMergeNode', { 'in': 'b' }, m); el('feMergeNode', { 'in': 'SourceGraphic' }, m);
    var sh = el('filter', { id: id + '-shadow', x: '-40%', y: '-40%', width: '180%', height: '180%' }, d);
    el('feGaussianBlur', { stdDeviation: '12' }, sh);
    var lg = el('linearGradient', { id: id + '-deck', x1: 0, y1: 0, x2: 1, y2: 1 }, d);
    el('stop', { offset: 0, 'stop-color': '#27394c' }, lg); el('stop', { offset: 1, 'stop-color': '#1a2a3a' }, lg);
    return d;
  }

  /* ---------------- components ---------------- */
  function drawBase(g, id) {
    box(g, 0, 0, 0, 260, 170, 36, { top: '#203243', right: '#162432', left: '#111c27', hl: 'rgba(244,246,248,.2)' });
    // seam & feet line
    el('line', { x1: r1(P(0, 170, 30)[0]), y1: r1(P(0, 170, 30)[1]), x2: r1(P(260, 170, 30)[0]), y2: r1(P(260, 170, 30)[1]), stroke: 'rgba(0,0,0,.45)', 'stroke-width': 1 }, g);
    el('line', { x1: r1(P(260, 0, 30)[0]), y1: r1(P(260, 0, 30)[1]), x2: r1(P(260, 170, 30)[0]), y2: r1(P(260, 170, 30)[1]), stroke: 'rgba(0,0,0,.45)', 'stroke-width': 1 }, g);
    // deck
    box(g, 6, 6, 36, 248, 158, 3, { top: 'url(#' + id + '-deck)', right: '#1a2a39', left: '#142230', hl: 'rgba(244,246,248,.28)' });
    // sensor bed grid
    var grid = el('g', { stroke: 'rgba(166,180,194,.08)', 'stroke-width': .6 }, g);
    for (var gx = 30; gx <= 230; gx += 20) lineTop(grid, gx, 22, gx, 148, 39);
    for (var gy = 22; gy <= 148; gy += 18) lineTop(grid, 30, gy, 230, gy, 39);
    rectTop(g, 30, 22, 200, 126, 39, { fill: 'none', stroke: 'rgba(166,180,194,.28)', 'stroke-width': .7 });
    // corner brackets (copper)
    var cb = el('g', { stroke: '#BA8A59', 'stroke-width': 1.1, fill: 'none', opacity: .8 }, g);
    [[30, 22, 1, 1], [230, 22, -1, 1], [30, 148, 1, -1], [230, 148, -1, -1]].forEach(function (c) {
      el('polyline', { points: S([[c[0] + 10 * c[2], c[1], 39], [c[0], c[1], 39], [c[0], c[1] + 10 * c[3], 39]]) }, cb);
    });
    // dock recess
    rectTop(g, 68, 38, 124, 94, 39, { fill: '#0a1017', stroke: 'rgba(166,180,194,.35)', 'stroke-width': .7 });
    poly(g, [[68, 38, 39], [192, 38, 39], [192, 38, 35], [68, 38, 35]], { fill: '#1a2734' });
    poly(g, [[68, 38, 39], [68, 132, 39], [68, 132, 35], [68, 38, 35]], { fill: '#141f2a' });
    // rails
    box(g, 82, 40, 35, 106, 4, 2, { top: STEEL.top, right: STEEL.right, left: STEEL.left, sw: .3 });
    box(g, 82, 126, 35, 106, 4, 2, { top: STEEL.top, right: STEEL.right, left: STEEL.left, sw: .3 });
    // connector block + pogo pins
    box(g, 70, 54, 35, 8, 62, 3, { top: '#0d151d', right: '#0a1118', left: '#080e14', stroke: 'rgba(186,138,89,.55)' });
    var pins = el('g', { 'class': 'pogo' }, g);
    for (var py = 58; py <= 112; py += 6) ellTop(pins, 74, py, 1.3, 38, { fill: '#BA8A59', 'class': 'pin' });
    // alignment pins
    box(g, 80, 47, 35, 3, 3, 7, STEEL);
    box(g, 80, 120, 35, 3, 3, 7, STEEL);

    // front face (y = 170): display, LEDs, brand
    rectLeft(g, 20, 170, 96, 12, 14, { fill: '#071018', stroke: 'rgba(85,195,229,.35)', 'stroke-width': .6 });
    el('text', { transform: mLeft(25, 170, 21), 'font-family': 'JetBrains Mono, Consolas, monospace', 'font-size': 6, fill: '#55C3E5', 'letter-spacing': .6, 'class': 'lcd-text' }, g, 'CARTRIDGE · READY');
    rectLeft(g, 126, 170, 4, 18, 4, { fill: '#55C3E5', 'class': 'led-on' });
    rectLeft(g, 134, 170, 4, 18, 4, { fill: '#BA8A59', opacity: .8 });
    rectLeft(g, 142, 170, 4, 18, 4, { fill: '#3b4855' });
    el('text', { transform: mLeft(170, 170, 17), 'font-family': 'Segoe UI, Inter, sans-serif', 'font-size': 8, 'font-weight': 700, fill: 'rgba(166,180,194,.6)', 'letter-spacing': 2.6 }, g, 'LAYRBENCH');
    // right face (x = 260): vents, USB-C, ground jack
    var vents = el('g', { stroke: 'rgba(0,0,0,.55)', 'stroke-width': 1.6 }, g);
    for (var vy = 18; vy <= 86; vy += 7) {
      var a = P(260, vy, 12), b = P(260, vy, 26);
      el('line', { x1: r1(a[0]), y1: r1(a[1]), x2: r1(b[0]), y2: r1(b[1]) }, vents);
    }
    rectRight(g, 260, 116, 16, 14, 6, { fill: '#04080c', stroke: '#7c8996', 'stroke-width': .6 });
    el('text', { transform: mRight(260, 136, 8), 'font-family': 'JetBrains Mono, Consolas, monospace', 'font-size': 4.6, fill: 'rgba(166,180,194,.7)' }, g, 'USB-C');
    rectRight(g, 260, 146, 6, 15, 6, { fill: '#BA8A59', stroke: 'rgba(0,0,0,.4)' });
    el('text', { transform: mRight(260, 156, 10), 'font-family': 'JetBrains Mono, Consolas, monospace', 'font-size': 4.6, fill: 'rgba(166,180,194,.7)' }, g, 'GND');
  }

  function drawCartridge(g, type, opts) {
    opts = opts || {};
    var ox = opts.ox || 0, oy = opts.oy || 0, z = opts.z != null ? opts.z : 35;
    var zt = z + 6;
    box(g, 72 + ox, 42 + oy, z, 116, 86, 6, { top: '#1B3045', right: '#132333', left: '#0f1c29', hl: 'rgba(85,195,229,.35)' });
    // grip tab
    box(g, 188 + ox, 70 + oy, z, 12, 30, 7, { top: '#24384d', right: '#182a3a', left: '#122130', hl: 'rgba(244,246,248,.2)' });
    for (var gy = 76; gy <= 94; gy += 4) lineTop(g, 190 + ox, gy + oy, 198 + ox, gy + oy, z + 7, { stroke: 'rgba(0,0,0,.45)', 'stroke-width': .8 });
    rectTop(g, 80 + ox, 48 + oy, 102, 74, zt, { fill: '#17293b', stroke: 'rgba(166,180,194,.18)', 'stroke-width': .5 });
    // edge fingers (copper)
    var fingers = el('g', { stroke: '#BA8A59', 'stroke-width': 1.3, opacity: .85 }, g);
    for (var fy = 56; fy <= 114; fy += 6) lineTop(fingers, 72.5 + ox, fy + oy, 79 + ox, fy + oy, zt);
    // ID chip
    rectTop(g, 166 + ox, 108 + oy, 12, 9, zt, { fill: '#05080c', stroke: 'rgba(166,180,194,.3)', 'stroke-width': .4 });
    el('text', { transform: mTop(167 + ox, 112.8 + oy, zt), 'font-family': 'JetBrains Mono, Consolas, monospace', 'font-size': 3.4, fill: 'rgba(166,180,194,.8)' }, g, 'ID');

    var traces = el('g', { stroke: 'rgba(85,195,229,.28)', 'stroke-width': .6, fill: 'none' }, g);
    var eg = el('g', { 'class': 'electrodes' }, g);
    var E = { fill: '#55C3E5', 'fill-opacity': .18, stroke: '#55C3E5', 'stroke-width': .8, 'class': 'electrode' };
    function e(extra) { return Object.assign({}, E, extra || {}); }

    if (type === 'probe') {
      var gaps = [2.4, 6, 12], starts = [52, 72, 93], labels = ['2 mm', '5 mm', '10 mm'];
      gaps.forEach(function (gap, i) {
        var a = starts[i] + oy, bg = el('g', { 'class': 'band band-' + i }, eg);
        rectTop(bg, 92 + ox, a, 72, 5, zt, e());
        rectTop(bg, 92 + ox, a + 5 + gap, 72, 5, zt, e());
        lineTop(traces, 80 + ox, a + 2.5, 92 + ox, a + 2.5, zt);
        lineTop(traces, 80 + ox, a + 7.5 + gap, 92 + ox, a + 7.5 + gap, zt);
        el('text', { transform: mTop(167 + ox, a + 6 + gap / 2, zt), 'font-family': 'JetBrains Mono, Consolas, monospace', 'font-size': 4.2, fill: 'rgba(166,180,194,.9)' }, bg, labels[i]);
      });
    } else if (type === 'matrix') {
      var xs = [100, 121, 142, 163], ys = [58, 76, 94, 112];
      ys.forEach(function (yy) { lineTop(traces, 80 + ox, yy + oy, 163 + ox, yy + oy, zt); });
      xs.forEach(function (xx, i) {
        ys.forEach(function (yy) {
          var p = [[xx, yy - 7], [xx + 7, yy], [xx, yy + 7], [xx - 7, yy]].map(function (q) { return [q[0] + ox, q[1] + oy, zt]; });
          poly(eg, p, e());
        });
      });
    } else if (type === 'button') {
      [[108, 68], [150, 68], [108, 104], [150, 104]].forEach(function (c) {
        lineTop(traces, 80 + ox, c[1] + oy, c[0] - 13 + ox, c[1] + oy, zt);
        ellTop(eg, c[0] + ox, c[1] + oy, 12, zt, e());
      });
    } else if (type === 'slider') {
      for (var i = 0; i < 7; i++) {
        var x0 = 92 + i * 11.5 + ox, y0 = 70 + oy;
        poly(eg, [[x0, y0, zt], [x0 + 9, y0, zt], [x0 + 13, y0 + 15, zt], [x0 + 9, y0 + 30, zt], [x0, y0 + 30, zt], [x0 + 4, y0 + 15, zt]], e());
      }
      lineTop(traces, 80 + ox, 85 + oy, 92 + ox, 85 + oy, zt);
    }
    return eg;
  }

  function drawHolder(back, front) {
    var F = { top: '#34465a', right: '#26364a', left: '#1e2b3a', hl: 'rgba(244,246,248,.26)' };
    var z = 39, h = 8;
    box(back, 58, 28, z, 144, 18, h, F);
    box(back, 58, 46, z, 18, 78, h, F);
    box(back, 184, 46, z, 18, 78, h, F);
    box(back, 62, 32, z + h, 7, 7, 4, COPPER);
    box(back, 193, 32, z + h, 7, 7, 4, COPPER);
    // thumb-screw marks on side bars
    ellTop(back, 67, 85, 3, z + h, { fill: '#5b6b7b', stroke: 'rgba(0,0,0,.4)' });
    ellTop(back, 193, 85, 3, z + h, { fill: '#5b6b7b', stroke: 'rgba(0,0,0,.4)' });
    box(front, 58, 124, z, 144, 18, h, F);
    box(front, 62, 131, z + h, 7, 7, 4, COPPER);
    box(front, 193, 131, z + h, 7, 7, 4, COPPER);
    // thickness reference scale
    var sc = el('g', { stroke: 'rgba(244,246,248,.65)', 'stroke-width': .55 }, front);
    for (var i = 0; i <= 10; i++) lineTop(sc, 92 + i * 8, 127, 92 + i * 8, 127 + (i % 5 === 0 ? 7 : 4), z + h);
    lineTop(sc, 92, 127, 172, 127, z + h);
    ['0', '5', '10'].forEach(function (t, k) {
      el('text', { transform: mTop(91 + k * 40, 139.5, z + h), 'font-family': 'JetBrains Mono, Consolas, monospace', 'font-size': 4.2, fill: 'rgba(244,246,248,.75)' }, front, t);
    });
    el('text', { transform: mTop(178, 139.5, z + h), 'font-family': 'JetBrains Mono, Consolas, monospace', 'font-size': 3.8, fill: 'rgba(166,180,194,.8)' }, front, 'mm');
  }

  function drawCoupon(g, matKey, id) {
    var M = MATS[matKey] || MATS.wood;
    var grp = el('g', { 'class': 'coupon-body' }, g);
    box(grp, 78, 48, 41, 104, 74, 9, { top: M.top, right: M.right, left: M.left, hl: M.hl, stroke: M.stroke || 'rgba(0,0,0,.25)' });
    var R = rng(7);
    if (matKey === 'wood') {
      var gr = el('g', { stroke: M.grain, 'stroke-width': .7, fill: 'none' }, grp);
      for (var yy = 53; yy < 120; yy += 4.5 + R() * 3) {
        var pts = [];
        for (var x = 79; x <= 181; x += 6) pts.push([x, yy + Math.sin(x / 14 + yy) * 1.6 + (R() - .5), 50]);
        el('polyline', { points: S(pts) }, gr);
      }
      // end grain on right face
      for (var k = 0; k < 6; k++) {
        var yv = 52 + k * 12;
        var a = P(182, yv, 42), b = P(182, yv + 6, 49);
        el('line', { x1: r1(a[0]), y1: r1(a[1]), x2: r1(b[0]), y2: r1(b[1]), stroke: 'rgba(60,40,20,.35)', 'stroke-width': .6 }, grp);
      }
    } else if (M.speckle) {
      var sp = el('g', null, grp);
      for (var s = 0; s < 120; s++) ellTop(sp, 80 + R() * 100, 50 + R() * 70, .6 + R() * 1.2, 50, { fill: R() > .5 ? 'rgba(255,255,255,.35)' : 'rgba(30,30,30,.35)' });
    } else if (matKey === 'acrylic' || matKey === 'glass') {
      el('polyline', { points: S([[90, 56, 50], [120, 56, 50]]), stroke: 'rgba(255,255,255,.7)', 'stroke-width': 1 }, grp);
      el('polyline', { points: S([[92, 60, 50], [108, 60, 50]]), stroke: 'rgba(255,255,255,.45)', 'stroke-width': .8 }, grp);
    }
    el('text', { transform: mTop(86, 116, 50), 'font-family': 'JetBrains Mono, Consolas, monospace', 'font-size': 4, fill: matKey === 'wood' || matKey === 'stone' ? 'rgba(255,255,255,.75)' : 'rgba(16,23,32,.6)', 'letter-spacing': .4 }, grp, 'COUPON · ' + M.name.toUpperCase());
    return grp;
  }

  function drawStylus(g, id) {
    var T = P(130, 85, 50);
    var outer = el('g', { transform: 'translate(' + r1(T[0]) + ' ' + r1(T[1] - 16) + ') rotate(28)' }, g);
    var inner = el('g', { 'class': 'stylus-inner' }, outer);
    el('path', { d: 'M0 -126 C0 -152 30 -160 36 -140 S 50 -108 66 -118 S 90 -150 104 -128', stroke: '#2a3a4a', 'stroke-width': 2.4, fill: 'none', 'stroke-linecap': 'round' }, inner);
    el('rect', { x: 100, y: -131, width: 10, height: 6, fill: '#BA8A59', transform: 'rotate(40 105 -128)' }, inner);
    el('path', { d: 'M0 0 L-2.2 -10 L2.2 -10Z', fill: '#c7d0d8' }, inner);
    el('rect', { x: -3.6, y: -18, width: 7.2, height: 8, fill: '#BA8A59' }, inner);
    el('rect', { x: -5, y: -120, width: 10, height: 102, fill: '#1e2b38', stroke: 'rgba(166,180,194,.45)', 'stroke-width': .6 }, inner);
    el('line', { x1: -2.4, y1: -116, x2: -2.4, y2: -22, stroke: 'rgba(244,246,248,.25)', 'stroke-width': 1 }, inner);
    for (var i = 0; i < 6; i++) el('line', { x1: -5, x2: 5, y1: -28 - i * 4, y2: -28 - i * 4, stroke: 'rgba(0,0,0,.55)', 'stroke-width': 1 }, inner);
    el('rect', { x: -5, y: -66, width: 10, height: 2.2, fill: '#55C3E5', opacity: .85 }, inner);
    el('rect', { x: -4, y: -128, width: 8, height: 8, fill: '#2c3c4c', stroke: 'rgba(166,180,194,.4)', 'stroke-width': .5 }, inner);
  }

  function drawUSB(g) {
    var p = P(260, 124, 15);
    var x = r1(p[0]), y = r1(p[1]);
    el('path', { d: 'M' + (x + 10) + ' ' + (y + 6) + ' c 26 12 46 18 62 34 s 44 40 120 50', stroke: '#22303d', 'stroke-width': 4.5, fill: 'none', 'stroke-linecap': 'round' }, g);
    el('path', { d: 'M' + (x + 10) + ' ' + (y + 6) + ' c 26 12 46 18 62 34 s 44 40 120 50', stroke: 'rgba(166,180,194,.18)', 'stroke-width': 1, fill: 'none' }, g);
    el('line', { x1: x + 1, y1: y + 1, x2: x + 12, y2: y + 7, stroke: '#3a4a5a', 'stroke-width': 7, 'stroke-linecap': 'round' }, g);
  }

  /* ---------------- labels ---------------- */
  function layoutLabels(g, items, opts) {
    var colX = opts.colX, minGap = opts.gap || 34, top = opts.top, bottom = opts.bottom;
    var right = items.filter(function (i) { return i.side !== 'below'; }).sort(function (a, b) { return a.anchor[1] - b.anchor[1]; });
    var y = top;
    right.forEach(function (it) { it.ly = Math.max(it.anchor[1], y); y = it.ly + minGap; });
    var over = (right.length ? right[right.length - 1].ly : 0) - bottom;
    if (over > 0) right.forEach(function (it) { it.ly -= over; });
    for (var i = right.length - 2; i >= 0; i--) if (right[i].ly > right[i + 1].ly - minGap) right[i].ly = right[i + 1].ly - minGap;
    right.forEach(function (it) {
      var a = it.anchor;
      el('polyline', { points: [a[0], a[1], colX - 14, it.ly, colX - 4, it.ly].join(' '), 'class': 'lb-leader' }, g);
      el('circle', { cx: a[0], cy: a[1], r: 2, 'class': 'lb-anchor' }, g);
      el('text', { x: colX, y: it.ly + 1, 'class': 'lb-label-title' }, g, it.title);
      if (it.sub) el('text', { x: colX, y: it.ly + 13, 'class': 'lb-label-sub' }, g, it.sub);
    });
    items.filter(function (i) { return i.side === 'below'; }).forEach(function (it) {
      var a = it.anchor;
      el('polyline', { points: [a[0], a[1], a[0], it.ly - 14].join(' '), 'class': 'lb-leader' }, g);
      el('circle', { cx: a[0], cy: a[1], r: 2, 'class': 'lb-anchor' }, g);
      el('text', { x: it.lx, y: it.ly, 'class': 'lb-label-title' }, g, it.title);
      if (it.sub) el('text', { x: it.lx, y: it.ly + 12, 'class': 'lb-label-sub' }, g, it.sub);
    });
  }

  /* ---------------- main ---------------- */
  var EXPLODE = { cartridge: [0, -70], holder: [0, -125], coupon: [0, -185], stylus: [70, -60] };

  function renderProduct(svg, opts) {
    opts = opts || {};
    var id = svg.id || ('lb' + Math.random().toString(36).slice(2, 7));
    defs(svg, id);
    var root = el('g', { 'class': 'lb-root' }, svg);

    // ground shadow
    el('polygon', { points: S([[-10, -6, 0], [276, -6, 0], [290, 190, 0], [-10, 186, 0]]), fill: '#000', opacity: .55, filter: 'url(#' + id + '-shadow)', transform: 'translate(10 14)' }, root);

    // alignment guides (visible in exploded state)
    var guides = el('g', { 'class': 'ghost-guides', stroke: 'rgba(85,195,229,.28)', 'stroke-width': .7, 'stroke-dasharray': '3 4' }, root);
    [[78, 48], [182, 48], [78, 122], [182, 122]].forEach(function (c) {
      var p = P(c[0], c[1], 41);
      el('line', { x1: r1(p[0]), y1: r1(p[1]), x2: r1(p[0]), y2: r1(p[1] - 190) }, guides);
    });

    function part(name) {
      var g = el('g', { 'class': 'part part-' + name }, root);
      var ex = EXPLODE[name];
      if (ex) { g.style.setProperty('--dx', ex[0] + 'px'); g.style.setProperty('--dz', ex[1] + 'px'); }
      return g;
    }

    var parts = {};
    parts.base = part('base'); drawBase(parts.base, id);
    if (opts.spare) {
      parts.spare = el('g', { 'class': 'part part-spare' }, root);
      el('polygon', { points: S([[66, 206, 0], [206, 206, 0], [206, 300, 0], [66, 300, 0]]), fill: '#000', opacity: .45, filter: 'url(#' + id + '-shadow)' }, parts.spare);
      drawCartridge(parts.spare, 'probe', { ox: 0, oy: 168, z: 0 });
    }
    parts.usb = part('usb'); drawUSB(parts.usb);
    parts.cartridge = part('cartridge');
    var electrodes = drawCartridge(parts.cartridge, opts.cartridge || 'probe');
    parts.holderBack = part('holder');
    parts.coupon = part('coupon');
    parts.holderFront = part('holder');
    drawHolder(parts.holderBack, parts.holderFront);
    // coupon after back of holder, before front
    root.insertBefore(parts.coupon, parts.holderFront);
    parts.couponBody = drawCoupon(parts.coupon, opts.material || 'wood', id);
    parts.ripple = ellTop(parts.coupon, 130, 85, 14, 50, { fill: 'none', stroke: '#55C3E5', 'stroke-width': 1.4, 'class': 'ripple' });
    parts.stylus = part('stylus'); drawStylus(parts.stylus, id);

    if (opts.labels) {
      var lg = el('g', { 'class': 'lb-labels' }, root);
      var ex = function (name, x, y, z) { var p = P(x, y, z), o = EXPLODE[name] || [0, 0]; return [r1(p[0] + o[0]), r1(p[1] + o[1])]; };
      var full = opts.labels === 'full';
      var st = ex('stylus', 130, 85, 50); st = [r1(st[0] + 0.47 * 75), r1(st[1] - 16 - 0.88 * 75)];
      var items = [
        { title: 'Reference touch stylus', sub: full ? 'Grounded · repeatable touches' : 'Grounded', anchor: st },
        { title: 'Material coupon', sub: full ? 'Removable overlay sample' : 'Overlay under test', anchor: ex('coupon', 182, 90, 50) },
        { title: 'Sample holder', sub: full ? 'Spacers · thickness reference' : 'Repeatable positioning', anchor: ex('holder', 202, 90, 47) },
        { title: full ? 'Sensing electrodes' : 'Probe cartridge', sub: full ? 'Matrix cartridge · hot-swappable' : '2 / 5 / 10 mm gaps', anchor: ex('cartridge', 188, 90, 41) },
        { title: 'Cartridge dock', sub: full ? 'Keyed rails · spring contacts' : 'Standard interface', anchor: ex('base', 192, 100, 39) },
        { title: 'Main controller', sub: full ? 'Sensing electronics · ESP32-S3 prototype' : 'Sensing electronics', anchor: ex('base', 260, 50, 22) },
        { title: 'USB connection', sub: full ? 'Host software link' : 'To software', anchor: [196, 232] }
      ];
      if (full) items.push({ title: 'Probe strip', sub: 'Probe cartridge · swap-in', anchor: (function () { var p = P(100, 250, 0); return [r1(p[0]), r1(p[1])]; })(), side: 'below', lx: -205, ly: 286 });
      layoutLabels(lg, items, { colX: 296, top: -205, bottom: full ? 250 : 215, gap: 36 });
    }

    var api = {
      svg: svg, parts: parts, electrodes: electrodes, P: P,
      setExploded: function (on) {
        var order = ['cartridge', 'holder', 'coupon', 'stylus'];
        if (on) order = order.slice().reverse();
        order.forEach(function (n, i) {
          svg.querySelectorAll('.part-' + n).forEach(function (g) { g.style.setProperty('--delay', (i * 0.14) + 's'); });
        });
        svg.classList.toggle('is-exploded', !!on);
      },
      setMaterial: function (key) {
        if (parts.couponBody) parts.couponBody.remove();
        parts.couponBody = drawCoupon(parts.coupon, key, id);
        parts.coupon.insertBefore(parts.couponBody, parts.coupon.firstChild);
      }
    };
    return api;
  }

  /* ---------------- top-down cartridge art (modularity section) ---------------- */
  function cartridgeArt(type, opts) {
    opts = opts || {};
    var svg = el('svg', { viewBox: '0 0 500 192', 'aria-hidden': 'true', 'class': 'cart-art cart-' + type });
    var g = el('g', null, svg);
    // carrier
    el('rect', { x: 0, y: 0, width: 448, height: 192, fill: '#1B3045', stroke: 'rgba(85,195,229,.45)', 'stroke-width': 1.5 }, g);
    el('rect', { x: 448, y: 54, width: 52, height: 84, fill: '#24384d', stroke: 'rgba(166,180,194,.4)' }, g);
    for (var i = 0; i < 6; i++) el('line', { x1: 458, x2: 490, y1: 66 + i * 12, y2: 66 + i * 12, stroke: 'rgba(0,0,0,.5)', 'stroke-width': 2 }, g);
    // key notch + alignment holes
    el('rect', { x: 0, y: 16, width: 12, height: 18, fill: '#0a1017' }, g);
    el('circle', { cx: 30, cy: 14, r: 5, fill: '#0a1017', stroke: 'rgba(166,180,194,.5)' }, g);
    el('circle', { cx: 30, cy: 178, r: 5, fill: '#0a1017', stroke: 'rgba(166,180,194,.5)' }, g);
    // edge fingers
    for (var f = 0; f < 12; f++) el('rect', { x: 0, y: 40 + f * 10, width: 18, height: 6, fill: '#BA8A59', 'class': 'finger' }, g);
    // board
    el('rect', { x: 40, y: 22, width: 392, height: 148, fill: '#15273a', stroke: 'rgba(166,180,194,.18)' }, g);
    // ID chip
    el('rect', { x: 400, y: 140, width: 24, height: 20, fill: '#05080c', stroke: 'rgba(166,180,194,.4)' }, g);
    el('text', { x: 404, y: 153, 'font-family': 'JetBrains Mono, Consolas, monospace', 'font-size': 8, fill: '#A6B4C2' }, g, 'ID');
    var tr = el('g', { stroke: 'rgba(85,195,229,.3)', 'stroke-width': 1.2, fill: 'none' }, g);
    var E = { fill: '#55C3E5', 'fill-opacity': .18, stroke: '#55C3E5', 'stroke-width': 1.6, 'class': 'electrode' };
    var tag = { button: 'BTN-4', slider: 'SLD-7', matrix: 'MTX-4×4', probe: 'PRB-3' }[type];
    if (type === 'button') {
      [[150, 64], [270, 64], [150, 128], [270, 128]].forEach(function (c) {
        el('path', { d: 'M18 ' + c[1] + ' H' + (c[0] - 30) }, tr);
        el('circle', Object.assign({ cx: c[0], cy: c[1], r: 28 }, E), g);
      });
    } else if (type === 'slider') {
      el('path', { d: 'M18 96 H70' }, tr);
      for (var s = 0; s < 7; s++) {
        var x0 = 78 + s * 44;
        el('path', Object.assign({ d: 'M' + x0 + ' 56 h34 l14 40 l-14 40 h-34 l14 -40 z' }, E), g);
      }
    } else if (type === 'matrix') {
      var xs = [110, 175, 240, 305], ys = [46, 80, 114, 148];
      ys.forEach(function (y) { el('path', { d: 'M18 ' + y + ' H305' }, tr); });
      xs.forEach(function (x) { ys.forEach(function (y) { el('path', Object.assign({ d: 'M' + x + ' ' + (y - 15) + ' l15 15 l-15 15 l-15 -15 z' }, E), g); }); });
    } else if (type === 'probe') {
      var gaps = [6, 15, 30], starts = [36, 78, 118], lbl = ['2 mm', '5 mm', '10 mm'];
      gaps.forEach(function (gp, k) {
        var a = starts[k];
        el('rect', Object.assign({ x: 80, y: a, width: 260, height: 10, 'data-band': k }, E), g);
        el('rect', Object.assign({ x: 80, y: a + 10 + gp, width: 260, height: 10, 'data-band': k }, E), g);
        el('path', { d: 'M18 ' + (a + 5) + ' H80 M18 ' + (a + 15 + gp) + ' H80' }, tr);
        el('text', { x: 350, y: a + 14 + gp / 2, 'font-family': 'JetBrains Mono, Consolas, monospace', 'font-size': 11, fill: '#A6B4C2' }, g, lbl[k]);
      });
    }
    el('text', { x: 52, y: 40, 'font-family': 'JetBrains Mono, Consolas, monospace', 'font-size': 10, fill: 'rgba(166,180,194,.75)', 'letter-spacing': 1 }, g, tag);
    return svg;
  }

  global.LB = { renderProduct: renderProduct, cartridgeArt: cartridgeArt, P: P, el: el, MATS: MATS };
})(window);
