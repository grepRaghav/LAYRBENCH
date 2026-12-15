/* =========================================================================
   LAYRBENCH — section visuals
   B material lab · stepper · D probe scan · E touch test · C cartridge swap
   interface close-up · G report flow · closing field
   ========================================================================= */
(function () {
  'use strict';
  var reduced = window.LBReduced;
  var el = LB.el;

  function setupCanvas(cv) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var r = cv.getBoundingClientRect();
    cv.width = Math.max(1, Math.round(r.width * dpr));
    cv.height = Math.max(1, Math.round(r.height * dpr));
    var ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: r.width, h: r.height };
  }
  window.LBCanvas = setupCanvas;
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  var MONO = '"JetBrains Mono","Cascadia Mono",Consolas,monospace';

  /* =====================================================================
     B · Material lab (section 2)
     ===================================================================== */
  (function materialLab() {
    var cv = document.getElementById('material-canvas');
    if (!cv) return;
    var LAB = [
      { key: 'acrylic', name: 'Acrylic', stack: 'Cast acrylic (PMMA)', er: [2.6, 3.5], sw: '#bfe0ec' },
      { key: 'wood', name: 'Wood', stack: 'Oak veneer on substrate', er: [2, 5], note: 'strongly moisture-dependent', sw: '#b8905f' },
      { key: 'glass', name: 'Glass', stack: 'Soda-lime glass', er: [5, 8], sw: '#a6d3c9' },
      { key: 'plastic', name: 'Plastic', stack: 'ABS / PC panel', er: [2.4, 3.2], sw: '#d9dde0' },
      { key: 'stone', name: 'Stone', stack: 'Quartz composite / granite', er: [4, 9], note: 'varies by composition', sw: '#8e9297' },
      { key: 'metal', name: 'Metallised', stack: 'Laminate with metallic film', er: null, sw: '#9aa3ab' }
    ];
    var tabs = document.getElementById('material-tabs');
    var slider = document.getElementById('thickness');
    var outEl = document.getElementById('thickness-out');
    var stackEl = document.getElementById('lab-stack');
    var erEl = document.getElementById('lab-er');
    var meter = document.getElementById('lab-meter');
    var noteEl = document.getElementById('lab-note');
    var R = rng(11), specks = [];
    for (var i = 0; i < 260; i++) specks.push([R(), R(), R()]);

    var st = { cur: LAB[0], prev: null, t: 1, thick: 4, thickDisp: 4, dash: 0, visible: false, auto: true, size: null };

    LAB.forEach(function (m, idx) {
      var b = document.createElement('button');
      b.type = 'button'; b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', idx === 0 ? 'true' : 'false');
      b.tabIndex = idx === 0 ? 0 : -1;
      b.innerHTML = '<i style="background:' + m.sw + '"></i>' + m.name;
      b.addEventListener('click', function () { select(idx, true); });
      b.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        var n = (idx + d + LAB.length) % LAB.length;
        select(n, true); tabs.children[n].focus();
      });
      tabs.appendChild(b);
    });

    function erMid(m) { return m.er ? (m.er[0] + m.er[1]) / 2 : 0; }
    function coupling(m, t) {
      if (!m.er) return 0;
      var reach = Math.exp(-t / 4.2);
      var v = reach * (erMid(m) / (erMid(m) + 1.5)) / (Math.exp(-1 / 4.2) * (6.5 / 8));
      return Math.max(0, Math.min(1, v));
    }
    function readouts() {
      var m = st.cur;
      stackEl.textContent = m.stack + ' · ' + st.thick + ' mm';
      erEl.textContent = m.er ? '≈ ' + m.er[0] + '–' + m.er[1] + (m.note ? ' (' + m.note + ')' : '') : 'Conductive — not a dielectric';
      var c = coupling(m, st.thick);
      meter.style.width = (c * 100).toFixed(0) + '%';
      noteEl.textContent = !m.er ? 'Field is shielded by the conductive film — outside the supported range; treat as a compatibility test, not a supported overlay.'
        : c > .6 ? 'Illustration: strong coupling to the surface.'
        : c > .35 ? 'Illustration: moderate coupling.'
        : c > .15 ? 'Illustration: weak coupling — margin needs measuring.'
        : 'Illustration: marginal — likely outside a usable configuration.';
    }
    function select(i, user) {
      if (user) st.auto = false;
      Array.prototype.forEach.call(tabs.children, function (b, k) { b.setAttribute('aria-checked', k === i ? 'true' : 'false'); b.tabIndex = k === i ? 0 : -1; });
      if (LAB[i] === st.cur) return;
      st.prev = st.cur; st.cur = LAB[i]; st.t = reduced() ? 1 : 0;
      readouts();
      if (reduced() || !st.visible) draw(0);
    }
    slider.addEventListener('input', function () {
      st.thick = +slider.value; outEl.textContent = st.thick + ' mm'; st.auto = false;
      readouts();
      if (reduced() || !st.visible) { st.thickDisp = st.thick; draw(0); }
    });

    function overlayPath(ctx, m, x0, top, bottom, W) {
      var h = bottom - top;
      ctx.save();
      ctx.beginPath(); ctx.rect(x0, top, W, h); ctx.clip();
      if (m.key === 'wood') {
        var g = ctx.createLinearGradient(0, top, 0, bottom); g.addColorStop(0, '#c09865'); g.addColorStop(1, '#a37b4f');
        ctx.fillStyle = g; ctx.fillRect(x0, top, W, h);
        ctx.strokeStyle = 'rgba(90,58,28,.32)'; ctx.lineWidth = 1;
        for (var y = top + 4; y < bottom; y += 5) {
          ctx.beginPath();
          for (var x = 0; x <= W; x += 12) ctx.lineTo(x0 + x, y + Math.sin(x / 40 + y) * 1.6);
          ctx.stroke();
        }
      } else if (m.key === 'acrylic' || m.key === 'glass') {
        ctx.fillStyle = m.key === 'acrylic' ? 'rgba(160,212,232,.42)' : 'rgba(128,196,180,.42)';
        ctx.fillRect(x0, top, W, h);
        ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(x0, top, W, 1.5);
        ctx.fillStyle = m.key === 'acrylic' ? 'rgba(60,140,170,.5)' : 'rgba(40,120,100,.6)'; ctx.fillRect(x0, bottom - 1.5, W, 1.5);
      } else if (m.key === 'plastic') {
        ctx.fillStyle = '#d5d9dc'; ctx.fillRect(x0, top, W, h);
        ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(x0, top, W, 1.5);
      } else if (m.key === 'stone') {
        ctx.fillStyle = '#979ba0'; ctx.fillRect(x0, top, W, h);
        specks.forEach(function (s) {
          ctx.fillStyle = s[2] > .5 ? 'rgba(255,255,255,.45)' : 'rgba(40,40,40,.4)';
          ctx.fillRect(x0 + s[0] * W, top + s[1] * h, 1.2 + s[2] * 2, 1.2 + s[2] * 1.5);
        });
      } else if (m.key === 'metal') {
        ctx.fillStyle = '#d3d8dc'; ctx.fillRect(x0, top, W, h);
        var mg = ctx.createLinearGradient(x0, 0, x0 + W, 0);
        mg.addColorStop(0, '#7e868d'); mg.addColorStop(.5, '#e7ebee'); mg.addColorStop(1, '#868e95');
        ctx.fillStyle = mg; ctx.fillRect(x0, top, W, 5);
      }
      ctx.strokeStyle = 'rgba(16,23,32,.35)'; ctx.lineWidth = 1;
      ctx.strokeRect(x0 + .5, top + .5, W - 1, h - 1);
      ctx.restore();
    }

    function draw(dt) {
      var s = st.size; if (!s) return;
      var ctx = s.ctx, W = s.w, H = s.h;
      ctx.clearRect(0, 0, W, H);
      var k = Math.min(13, (H - 150) / 12.5);
      var baseTop = H - 46, pcbTop = baseTop - 18, elecTop = pcbTop - 4, adhTop = elecTop - 3;
      var cx = W < 560 ? W * 0.5 : W * 0.42;
      var tpx = st.thickDisp * k, top = adhTop - tpx;
      var small = W < 560;

      // faint grid
      ctx.strokeStyle = 'rgba(27,48,69,.06)'; ctx.lineWidth = 1;
      for (var gx = 0; gx < W; gx += 32) { ctx.beginPath(); ctx.moveTo(gx + .5, 0); ctx.lineTo(gx + .5, H); ctx.stroke(); }
      for (var gy = 0; gy < H; gy += 32) { ctx.beginPath(); ctx.moveTo(0, gy + .5); ctx.lineTo(W, gy + .5); ctx.stroke(); }

      // main unit
      ctx.fillStyle = '#101720'; ctx.fillRect(0, baseTop, W, H - baseTop);
      ctx.fillStyle = '#1B3045'; ctx.fillRect(cx - 34, baseTop + 10, 68, 20);
      ctx.strokeStyle = '#A6B4C2'; ctx.lineWidth = 1;
      for (var p = 0; p < 7; p++) { ctx.beginPath(); ctx.moveTo(cx - 28 + p * 9, baseTop + 30); ctx.lineTo(cx - 28 + p * 9, baseTop + 35); ctx.stroke(); }
      ctx.font = '9px ' + MONO; ctx.fillStyle = '#A6B4C2'; ctx.textAlign = 'left';
      ctx.fillText(small ? 'MAIN UNIT' : 'MAIN UNIT · SENSING ELECTRONICS', 12, baseTop + 24);
      // cartridge PCB
      ctx.fillStyle = '#1B3045'; ctx.fillRect(0, pcbTop, W, 18);
      ctx.fillStyle = 'rgba(85,195,229,.7)'; ctx.font = '8px ' + MONO;
      ctx.fillText('ELECTRODE CARTRIDGE', 12, pcbTop + 12);
      ctx.strokeStyle = '#BA8A59'; ctx.setLineDash([2, 2]);
      ctx.beginPath(); ctx.moveTo(cx, pcbTop + 2); ctx.lineTo(cx, baseTop + 10); ctx.stroke(); ctx.setLineDash([]);
      // electrodes
      var ew = Math.min(W * 0.14, 96), gap = 16, gw = Math.min(W * 0.16, 110);
      ctx.fillStyle = '#BA8A59'; ctx.fillRect(cx - ew / 2, elecTop, ew, 4);
      ctx.fillStyle = '#6f7b86';
      ctx.fillRect(cx - ew / 2 - gap - gw, elecTop, gw, 4);
      ctx.fillRect(cx + ew / 2 + gap, elecTop, gw, 4);
      // adhesive
      ctx.fillStyle = 'rgba(186,138,89,.35)'; ctx.fillRect(0, adhTop, W, 3);

      // overlay with swap transition
      if (st.t < 1) {
        st.t = Math.min(1, st.t + dt / 1100);
        var t = st.t;
        if (t < .5) overlayPath(ctx, st.prev, -ease(t * 2) * W, top, adhTop, W);
        else overlayPath(ctx, st.cur, (1 - ease((t - .5) * 2)) * W, top, adhTop, W);
      } else overlayPath(ctx, st.cur, 0, top, adhTop, W);
      var m = (st.t < .5 && st.prev) ? st.prev : st.cur;
      var fieldAlpha = st.t < 1 ? Math.abs(st.t - .5) * 2 : 1;

      // field lines
      var er = erMid(m), N = m.er ? Math.round(4 + er * 0.9) : 7;
      var aMin = gap / 2 + 3, aMax = Math.min(ew, gw) + gap / 2 - 4;
      st.dash = (st.dash + dt * 0.02) % 20;
      ctx.save();
      if (!m.er) { ctx.beginPath(); ctx.rect(0, top + 5, W, H); ctx.clip(); }
      [-1, 1].forEach(function (sd) {
        var gxc = cx + sd * (ew / 2 + gap / 2);
        for (var i = 0; i < N; i++) {
          var a = aMin + (aMax - aMin) * (i / (N - 1));
          var b = a * 0.95;
          var reaches = m.er && b > tpx;
          ctx.beginPath();
          ctx.ellipse(gxc, elecTop, a, b, 0, Math.PI, 2 * Math.PI);
          if (reaches) {
            ctx.strokeStyle = 'rgba(43,127,155,' + (0.55 + 0.35 * (er / 8)) * fieldAlpha + ')';
            ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]); ctx.lineDashOffset = -st.dash;
          } else {
            ctx.strokeStyle = 'rgba(27,48,69,' + 0.32 * fieldAlpha + ')';
            ctx.lineWidth = 1; ctx.setLineDash([]);
          }
          ctx.stroke();
        }
      });
      ctx.restore();
      ctx.setLineDash([]);

      // stylus resting on the surface
      var c = coupling(m, st.thickDisp);
      ctx.fillStyle = '#2b3a49'; ctx.fillRect(cx - 7, 8, 14, top - 30);
      ctx.fillStyle = '#BA8A59'; ctx.fillRect(cx - 5, top - 22, 10, 10);
      ctx.fillStyle = '#9aa6b1';
      ctx.beginPath(); ctx.moveTo(cx - 4, top - 12); ctx.lineTo(cx + 4, top - 12); ctx.lineTo(cx, top - 1); ctx.closePath(); ctx.fill();
      if (m.er && c > .02) {
        var rg = ctx.createRadialGradient(cx, top, 0, cx, top, 30 + 30 * c);
        rg.addColorStop(0, 'rgba(85,195,229,' + (0.55 * c * fieldAlpha) + ')'); rg.addColorStop(1, 'rgba(85,195,229,0)');
        ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(cx, top, 30 + 30 * c, 0, Math.PI * 2); ctx.fill();
      }
      // ground symbol
      ctx.strokeStyle = '#2b3a49'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(cx + 7, 28); ctx.lineTo(cx + 30, 28); ctx.lineTo(cx + 30, 40); ctx.stroke();
      [16, 10, 4].forEach(function (w, j) { ctx.beginPath(); ctx.moveTo(cx + 30 - w / 2, 40 + j * 4); ctx.lineTo(cx + 30 + w / 2, 40 + j * 4); ctx.stroke(); });
      ctx.font = '9px ' + MONO; ctx.fillStyle = '#4b5a69'; ctx.textAlign = 'left';
      ctx.fillText('REFERENCE STYLUS (GND)', cx + 40, 46);

      // layer labels
      ctx.textAlign = small ? 'left' : 'right';
      var lx = small ? 10 : W - 12;
      ctx.fillStyle = '#101720'; ctx.font = '600 11px ' + MONO;
      ctx.fillText(st.cur.name.toUpperCase() + ' · ' + st.thick + ' MM', lx, Math.max(top + 14, top + tpx / 2 + 4));
      if (!small) {
        ctx.font = '9px ' + MONO; ctx.fillStyle = '#4b5a69';
        ctx.fillText('ADHESIVE', lx, adhTop - 3 > top + 30 ? adhTop - 4 : adhTop + 2);
      }
    }

    var last = 0, raf = 0;
    function loop(ts) {
      var dt = last ? Math.min(64, ts - last) : 16; last = ts;
      st.thickDisp += (st.thick - st.thickDisp) * Math.min(1, dt / 120);
      draw(dt);
      if (st.visible) raf = requestAnimationFrame(loop); else { raf = 0; last = 0; }
    }
    function resize() { st.size = setupCanvas(cv); draw(0); }
    window.addEventListener('resize', resize);
    resize(); readouts();
    LBWatch(cv, function (vis) {
      st.visible = vis && !reduced();
      if (st.visible && !raf) raf = requestAnimationFrame(loop);
      if (!st.visible) { st.t = 1; st.thickDisp = st.thick; draw(0); }
    }, '100px');
    var idx = 0;
    setInterval(function () {
      if (!st.auto || !st.visible || reduced()) return;
      idx = (LAB.indexOf(st.cur) + 1) % (LAB.length - 1); // auto-cycle skips the metallised example
      select(idx, false);
    }, 3800);
  })();

  /* =====================================================================
     How it works — sticky stepper
     ===================================================================== */
  (function stepper() {
    var svg = document.getElementById('how-product');
    if (!svg) return;
    LB.renderProduct(svg, { cartridge: 'probe', material: 'wood' });
    var chip = document.getElementById('step-chip');
    var card = document.getElementById('verdict-card');
    var dots = document.getElementById('step-dots');
    var steps = Array.prototype.slice.call(document.querySelectorAll('.step'));
    var names = ['01 — Insert', '02 — Connect', '03 — Characterise · passive, no touch', '04 — Test · reference stylus', '05 — Qualify'];
    steps.forEach(function (s, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.setAttribute('role', 'tab');
      b.textContent = '0' + (i + 1);
      b.setAttribute('aria-label', 'Step ' + (i + 1) + ': ' + names[i]);
      b.addEventListener('click', function () {
        setStep(i + 1);
        s.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'center' });
      });
      dots.appendChild(b);
    });
    var cur = 0;
    function setStep(n) {
      if (n === cur) return;
      cur = n;
      svg.setAttribute('data-step', n);
      chip.textContent = names[n - 1];
      card.classList.toggle('show', n === 5);
      card.setAttribute('aria-hidden', n === 5 ? 'false' : 'true');
      steps.forEach(function (s, i) { s.classList.toggle('active', i === n - 1); });
      Array.prototype.forEach.call(dots.children, function (b, i) { b.setAttribute('aria-selected', i === n - 1 ? 'true' : 'false'); });
    }
    setStep(1);
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting) setStep(+e.target.getAttribute('data-step')); });
      }, { rootMargin: '-45% 0px -45% 0px' });
      steps.forEach(function (s) { io.observe(s); });
    }
    LBWatch(svg, function (vis) { svg.classList.toggle('paused', !vis); });
  })();

  /* =====================================================================
     D · Passive probe scan
     ===================================================================== */
  (function probe() {
    var svg = document.getElementById('probe-svg');
    if (!svg) return;
    var gaps = [5, 12, 24], lbl = ['2 mm', '5 mm', '10 mm'], ys = [52, 92, 132];
    var vals = [0.84, 0.62, 0.41]; // illustrative relative responses
    var g = el('g', null, svg);
    // Panel A: top view
    el('text', { x: 24, y: 24, 'class': 'svg-mono' }, g, 'Top view · probe cartridge');
    el('rect', { x: 24, y: 34, width: 280, height: 140, fill: '#132333', stroke: 'rgba(166,180,194,.25)' }, g);
    for (var f = 0; f < 9; f++) el('rect', { x: 24, y: 46 + f * 14, width: 8, height: 5, fill: '#BA8A59' }, g);
    var pairs = [], packets = [];
    gaps.forEach(function (gp, i) {
      var pg = el('g', { 'class': 'pr-pair' }, g);
      var y = ys[i] - 10 - gp / 2;
      el('rect', { x: 62, y: y, width: 190, height: 8, fill: '#55C3E5', 'fill-opacity': .18, stroke: '#55C3E5', 'stroke-width': 1 }, pg);
      el('rect', { x: 62, y: y + 8 + gp, width: 190, height: 8, fill: '#55C3E5', 'fill-opacity': .18, stroke: '#55C3E5', 'stroke-width': 1 }, pg);
      el('path', { d: 'M32 ' + (y + 4) + ' H62 M32 ' + (y + 12 + gp) + ' H62', stroke: 'rgba(85,195,229,.35)', fill: 'none' }, pg);
      el('text', { x: 260, y: y + 10 + gp / 2, 'class': 'svg-mono-sm' }, pg, lbl[i]);
      pairs.push(pg);
      // trace to software
      el('path', { d: 'M304 ' + ys[i] + ' H342', stroke: 'rgba(166,180,194,.3)', 'stroke-dasharray': '2 3' }, g);
      packets.push(el('rect', { x: 296, y: ys[i] - 3, width: 6, height: 6, fill: '#55C3E5', 'class': 'pr-packet' }, g));
    });
    var sweep = el('rect', { x: 62, y: 38, width: 2, height: 132, fill: '#BA8A59', opacity: 0, 'class': 'pr-sweep' }, g);

    // Panel B: section field depth
    el('text', { x: 24, y: 206, 'class': 'svg-mono' }, g, 'Section · field depth vs. gap');
    el('rect', { x: 24, y: 222, width: 280, height: 26, fill: 'rgba(85,195,229,.03)' }, g);
    el('rect', { x: 24, y: 248, width: 280, height: 52, fill: 'rgba(186,138,89,.18)', stroke: 'rgba(186,138,89,.45)' }, g);
    el('text', { x: 28, y: 260, 'class': 'svg-mono-sm' }, g, 'OVERLAY');
    el('text', { x: 28, y: 236, 'class': 'svg-mono-sm' }, g, 'AIR');
    el('rect', { x: 24, y: 300, width: 280, height: 10, fill: '#1B3045' }, g);
    var arcs = [];
    [[70, 5], [160, 12], [250, 24]].forEach(function (c, i) {
      var x = c[0], gp = c[1] * 1.2;
      el('rect', { x: x - gp / 2 - 18, y: 298, width: 18, height: 4, fill: '#55C3E5' }, g);
      el('rect', { x: x + gp / 2, y: 298, width: 18, height: 4, fill: '#55C3E5' }, g);
      var depth = [22, 42, 70][i];
      var a = el('g', null, g);
      [1, .7, .45].forEach(function (s) {
        var hw = gp / 2 + 9 * s + 4, d = depth * s;
        arcs.push({ i: i, p: el('path', { d: 'M' + (x - hw) + ' 298 C ' + (x - hw) + ' ' + (298 - d * 1.33) + ' ' + (x + hw) + ' ' + (298 - d * 1.33) + ' ' + (x + hw) + ' 298', 'class': 'pr-arc' }, a) });
      });
      el('text', { x: x, y: 326, 'text-anchor': 'middle', 'class': 'svg-mono-sm' }, g, lbl[i]);
    });

    // Panel C: software
    el('rect', { x: 342, y: 34, width: 196, height: 276, fill: '#0b1118', stroke: 'rgba(166,180,194,.3)' }, g);
    el('rect', { x: 342, y: 34, width: 196, height: 20, fill: '#121c27' }, g);
    el('text', { x: 352, y: 48, 'class': 'svg-mono-sm' }, g, 'STUDIO · PASSIVE PROFILE');
    var bars = [];
    [80, 112, 144].forEach(function (y, i) {
      el('text', { x: 352, y: y - 4, 'class': 'svg-mono-sm' }, g, 'GAP ' + lbl[i].toUpperCase());
      el('rect', { x: 352, y: y + 2, width: 170, height: 6, fill: '#1a2633' }, g);
      bars.push(el('rect', { x: 352, y: y + 2, width: 0, height: 6, fill: '#55C3E5', 'class': 'pr-bar' }, g));
    });
    el('text', { x: 352, y: 178, 'class': 'svg-mono-sm' }, g, 'RESPONSE PROFILE');
    el('rect', { x: 352, y: 184, width: 176, height: 70, fill: 'none', stroke: 'rgba(166,180,194,.15)' }, g);
    var px = [372, 440, 508], pts = vals.map(function (v, i) { return px[i] + ',' + (250 - v * 60); }).join(' ');
    var prof = el('polyline', { points: pts, 'class': 'pr-profile' }, g);
    var dotsG = el('g', { 'class': 'pr-status' }, g);
    vals.forEach(function (v, i) { el('circle', { cx: px[i], cy: 250 - v * 60, r: 3, fill: '#BA8A59' }, dotsG); el('text', { x: px[i], y: 266, 'text-anchor': 'middle', 'class': 'svg-mono-sm' }, dotsG, lbl[i]); });
    var status = el('text', { x: 352, y: 292, 'class': 'svg-mono-sm pr-status', fill: '#55C3E5' }, g, '✓ PROFILE CAPTURED · NO TOUCH');
    el('text', { x: 352, y: 304, 'class': 'svg-mono-sm', opacity: .7 }, g, 'ILLUSTRATIVE VALUES');

    var timers = [];
    function reset() {
      timers.forEach(clearTimeout); timers = [];
      pairs.forEach(function (p) { p.classList.remove('active'); });
      arcs.forEach(function (a) { a.p.classList.remove('on'); });
      bars.forEach(function (b) { b.setAttribute('width', 0); b.style.width = '0px'; });
      packets.forEach(function (p) { p.classList.remove('go'); p.style.transform = ''; });
      prof.classList.remove('on'); dotsG.classList.remove('on'); status.classList.remove('on');
      sweep.style.transition = 'none'; sweep.style.transform = 'translateX(0)'; sweep.setAttribute('opacity', 0);
    }
    function at(ms, fn) { timers.push(setTimeout(fn, ms)); }
    function finalState() {
      reset();
      arcs.forEach(function (a) { a.p.classList.add('on'); });
      bars.forEach(function (b, i) { b.style.width = (170 * vals[i]) + 'px'; });
      prof.classList.add('on'); dotsG.classList.add('on'); status.classList.add('on');
    }
    function run() {
      if (reduced()) { finalState(); return; }
      reset();
      [0, 1, 2].forEach(function (i) {
        var t0 = 300 + i * 1500;
        at(t0, function () {
          pairs.forEach(function (p, k) { p.classList.toggle('active', k === i); });
          sweep.setAttribute('opacity', 1);
          sweep.style.transition = 'none'; sweep.style.transform = 'translate(0,' + (ys[i] - 92) + 'px) scaleY(.32)';
          sweep.style.transformOrigin = '0 104px';
          requestAnimationFrame(function () { requestAnimationFrame(function () {
            sweep.style.transition = 'transform 1s linear';
            sweep.style.transform = 'translate(190px,' + (ys[i] - 92) + 'px) scaleY(.32)';
          }); });
          arcs.forEach(function (a) { if (a.i === i) a.p.classList.add('on'); });
        });
        at(t0 + 900, function () { packets[i].classList.add('go'); packets[i].style.transform = 'translateX(48px)'; });
        at(t0 + 1500, function () { packets[i].classList.remove('go'); bars[i].style.width = (170 * vals[i]) + 'px'; });
      });
      at(4900, function () { pairs.forEach(function (p) { p.classList.remove('active'); }); sweep.setAttribute('opacity', 0); prof.classList.add('on'); dotsG.classList.add('on'); });
      at(5600, function () { status.classList.add('on'); });
      at(10500, function () { if (visible) run(); });
    }
    var visible = false, started = false;
    LBWatch(svg, function (vis) {
      visible = vis;
      if (vis && !started) { started = true; run(); }
      if (!vis) { started = false; timers.forEach(clearTimeout); finalState(); }
    });
    document.getElementById('probe-replay').addEventListener('click', run);
  })();

  /* =====================================================================
     E · Touch test cross-section
     ===================================================================== */
  (function touch() {
    var svg = document.getElementById('touch-svg');
    if (!svg) return;
    var g = el('g', null, svg);
    // left: stack labels with arrows
    var stackLabels = [['Material overlay', 175], ['Capacitive electrode', 228], ['Sensing electronics', 292]];
    stackLabels.forEach(function (l, i) {
      el('text', { x: 20, y: l[1], fill: '#F4F6F8', 'font-size': 12, 'font-family': 'Segoe UI, Inter, sans-serif', 'font-weight': 600 }, g, l[0]);
      if (i < 2) el('text', { x: 20, y: l[1] + 26, 'class': 'svg-mono', fill: '#55C3E5' }, g, '↓');
    });
    var X0 = 160, X1 = 330, cx = 245;
    // overlay
    el('rect', { x: X0, y: 150, width: X1 - X0, height: 48, fill: 'rgba(160,124,85,.55)', stroke: 'rgba(186,138,89,.6)' }, g);
    for (var y = 156; y < 196; y += 7) el('path', { d: 'M' + X0 + ' ' + y + ' q 40 -3 85 0 t 85 0', stroke: 'rgba(60,40,20,.35)', fill: 'none' }, g);
    el('rect', { x: X0, y: 198, width: X1 - X0, height: 5, fill: 'rgba(186,138,89,.3)' }, g);
    // electrode + grounds
    el('rect', { x: cx - 30, y: 203, width: 60, height: 6, fill: '#BA8A59' }, g);
    el('rect', { x: X0 + 4, y: 203, width: 34, height: 6, fill: '#6f7b86' }, g);
    el('rect', { x: X1 - 38, y: 203, width: 34, height: 6, fill: '#6f7b86' }, g);
    el('rect', { x: X0, y: 209, width: X1 - X0, height: 16, fill: '#1B3045', stroke: 'rgba(166,180,194,.25)' }, g);
    el('line', { x1: cx, y1: 225, x2: cx, y2: 268, stroke: '#BA8A59', 'stroke-dasharray': '3 2' }, g);
    el('rect', { x: cx - 40, y: 268, width: 80, height: 34, fill: '#101720', stroke: 'rgba(85,195,229,.5)' }, g);
    el('text', { x: cx, y: 289, 'text-anchor': 'middle', 'class': 'svg-mono-sm' }, g, 'AFE · MCU');
    // field lines
    var fieldG = el('g', { fill: 'none', 'stroke-width': 1.2 }, g);
    var lines = [];
    for (var i = 0; i < 6; i++) lines.push(el('path', { stroke: '#55C3E5' }, fieldG));
    // stylus
    var sty = el('g', null, g);
    el('path', { d: 'M0 0 L-4 -14 L4 -14 Z', fill: '#c7d0d8' }, sty);
    el('rect', { x: -5, y: -24, width: 10, height: 10, fill: '#BA8A59' }, sty);
    el('rect', { x: -7, y: -140, width: 14, height: 116, fill: '#1e2b38', stroke: 'rgba(166,180,194,.45)' }, sty);
    el('path', { d: 'M7 -120 H34 V-108', stroke: '#A6B4C2', fill: 'none' }, sty);
    [16, 10, 4].forEach(function (w, j) { el('line', { x1: 34 - w / 2, x2: 34 + w / 2, y1: -108 + j * 4, y2: -108 + j * 4, stroke: '#A6B4C2' }, sty); });
    el('text', { x: 46, y: -102, 'class': 'svg-mono-sm' }, sty, 'GND');
    var glow = el('circle', { cx: cx, cy: 150, r: 16, fill: '#55C3E5', opacity: 0 }, g);

    // right: trace panel
    var TX = 360, TY = 60, TW = 180, TH = 240;
    el('rect', { x: TX, y: TY, width: TW, height: TH, fill: '#0b1118', stroke: 'rgba(166,180,194,.3)' }, g);
    el('text', { x: TX + 10, y: TY + 16, 'class': 'svg-mono-sm' }, g, 'CH0 · Δ FROM BASELINE');
    var baseY = TY + 170, stepH = 100;
    el('line', { x1: TX + 8, x2: TX + TW - 8, y1: baseY, y2: baseY, stroke: 'rgba(166,180,194,.35)', 'stroke-dasharray': '3 3' }, g);
    el('text', { x: TX + TW - 10, y: baseY + 14, 'text-anchor': 'end', 'class': 'svg-mono-sm' }, g, 'BASELINE');
    el('line', { x1: TX + 8, x2: TX + TW - 8, y1: baseY - stepH * .5, y2: baseY - stepH * .5, stroke: 'rgba(186,138,89,.6)', 'stroke-dasharray': '2 4' }, g);
    el('text', { x: TX + TW - 10, y: baseY - stepH * .5 - 4, 'text-anchor': 'end', 'class': 'svg-mono-sm', fill: '#BA8A59' }, g, 'TOUCH THRESHOLD');
    var trace = el('polyline', { fill: 'none', stroke: '#55C3E5', 'stroke-width': 1.5 }, g);
    var evt = el('text', { x: TX + 10, y: TY + TH - 14, 'class': 'svg-mono-sm', fill: '#55C3E5', opacity: 0 }, g, 'TOUCH EVENT RECORDED');
    el('text', { x: TX + 10, y: TY + TH + 16, 'class': 'svg-mono-sm', opacity: .7 }, g, 'ILLUSTRATIVE TRACE SHAPE');

    var R = rng(5), samples = [], T = 0, CYCLE = 6000, visible = false, raf = 0, last = 0;
    function stylusPos(t) {
      var u = t % CYCLE;
      if (u < 1400) return ease(u / 1400);
      if (u < 3800) return 1;
      if (u < 4800) return 1 - ease((u - 3800) / 1000);
      return 0;
    }
    function render(p) {
      var tipY = 150 - (1 - p) * 90;
      sty.setAttribute('transform', 'translate(' + cx + ' ' + tipY + ')');
      var contact = p > .98 ? 1 : Math.pow(p, 3) * .6;
      glow.setAttribute('opacity', (contact * .35).toFixed(2));
      lines.forEach(function (ln, i) {
        var side = i < 3 ? -1 : 1, k2 = (i % 3) + 1;
        var sx = cx + side * (8 + k2 * 6), sy = 203;
        var gx = side < 0 ? X0 + 20 - k2 * 3 : X1 - 20 + k2 * 3;
        var h = 18 + k2 * 16;
        var ex = gx + (cx + side * 3 - gx) * contact, ey = 203 + (tipY - 203) * contact;
        var c1y = sy - h - contact * 20;
        ln.setAttribute('d', 'M' + sx + ' ' + sy + ' C ' + sx + ' ' + c1y + ' ' + ex + ' ' + (ey - h * (1 - contact)) + ' ' + ex + ' ' + ey);
        ln.setAttribute('opacity', (0.35 + contact * 0.55).toFixed(2));
      });
      evt.setAttribute('opacity', contact > .9 ? 1 : 0);
    }
    function sample(p) {
      var contact = p > .98 ? 1 : Math.pow(p, 3) * .25;
      samples.push(baseY - contact * stepH + (R() - .5) * 6);
      var max = Math.floor((TW - 16) / 2);
      if (samples.length > max) samples.shift();
      trace.setAttribute('points', samples.map(function (v, i) { return (TX + 8 + i * 2) + ',' + v.toFixed(1); }).join(' '));
    }
    var acc = 0;
    function loop(ts) {
      var dt = last ? Math.min(64, ts - last) : 16; last = ts;
      T += dt; acc += dt;
      var p = stylusPos(T);
      render(p);
      while (acc > 40) { sample(p); acc -= 40; }
      if (visible) raf = requestAnimationFrame(loop); else { raf = 0; last = 0; }
    }
    function staticFrame() {
      samples = [];
      for (var i = 0; i < 82; i++) { var p = i > 25 && i < 60 ? 1 : 0; samples.push(baseY - p * stepH + (R() - .5) * 6); }
      trace.setAttribute('points', samples.map(function (v, i) { return (TX + 8 + i * 2) + ',' + v.toFixed(1); }).join(' '));
      render(1);
    }
    staticFrame();
    LBWatch(svg, function (vis) {
      visible = vis && !reduced();
      if (visible && !raf) raf = requestAnimationFrame(loop);
    });
    document.getElementById('touch-replay').addEventListener('click', function () {
      if (reduced()) { staticFrame(); return; }
      T = 0; samples = [];
    });
  })();

  /* =====================================================================
     C · Cartridge swap + cartridge rows + interface close-up
     ===================================================================== */
  var CARTS = {
    button: { letter: 'A', name: 'Button cartridge', geo: '4 × discrete round pads', ch: '4 sense channels', plan: 'Zone response · SNR per button', desc: 'Tests individual capacitive touch zones.', tests: 'Per-zone response · SNR · neighbour interference' },
    slider: { letter: 'B', name: 'Slider cartridge', geo: '7-segment interleaved strip', ch: '7 sense channels', plan: 'Continuity · position consistency', desc: 'Tests continuous touch interaction along a strip.', tests: 'Segment hand-over · position consistency' },
    matrix: { letter: 'C', name: 'Matrix cartridge', geo: '4 × 4 row / column diamonds', ch: '8 lines (4 rows + 4 columns)', plan: 'Localisation · cross-talk map', desc: 'Tests two-dimensional touch localisation and cross-talk.', tests: 'Spatial map · cross-talk · location consistency' },
    probe: { letter: 'D', name: 'Probe cartridge', geo: '3 electrode pairs · 2 / 5 / 10 mm gaps', ch: '3 passive pairs', plan: 'Passive overlay characterisation', desc: 'Contains three electrode-gap geometries (2 mm, 5 mm and 10 mm) for passive overlay characterisation.', tests: 'Multi-gap response profile · no touch required' }
  };
  var ORDER = ['button', 'slider', 'matrix', 'probe'];

  (function rows() {
    var wrap = document.getElementById('cartridge-rows');
    if (!wrap) return;
    ORDER.forEach(function (k) {
      var c = CARTS[k];
      var row = document.createElement('article');
      row.className = 'cart-row reveal';
      row.innerHTML = '<span class="mono letter">' + c.letter + ' · Cartridge</span>';
      row.appendChild(LB.cartridgeArt(k));
      var h = document.createElement('h3'); h.textContent = c.name; row.appendChild(h);
      var p = document.createElement('p'); p.textContent = c.desc; row.appendChild(p);
      var t = document.createElement('p'); t.className = 'mono tests'; t.textContent = c.tests; row.appendChild(t);
      wrap.appendChild(row);
      if (reduced()) row.classList.add('in');
      else LBWatch(row, function (v) { if (v) row.classList.add('in'); });
    });
  })();

  (function swap() {
    var slot = document.getElementById('swap-slot');
    if (!slot) return;
    var conn = document.getElementById('dock-connector');
    for (var i = 0; i < 12; i++) conn.appendChild(document.createElement('i'));
    var picker = document.getElementById('cart-picker');
    var dot = document.getElementById('detect-dot');
    var stateEl = document.getElementById('detect-state');
    var fields = { name: document.getElementById('detect-name'), geo: document.getElementById('detect-geo'), ch: document.getElementById('detect-ch'), plan: document.getElementById('detect-plan') };
    var els = {}, current = null, timers = [], busy = false;
    ORDER.forEach(function (k, idx) {
      var d = document.createElement('div');
      d.className = 'swap-cart out';
      d.appendChild(LB.cartridgeArt(k));
      slot.appendChild(d); els[k] = d;
      var b = document.createElement('button');
      b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false');
      b.appendChild(LB.cartridgeArt(k));
      var s = document.createElement('span'); s.textContent = CARTS[k].letter + ' · ' + k; b.appendChild(s);
      b.addEventListener('click', function () { stopSeq(); swapTo(k); });
      picker.appendChild(b);
    });
    function at(ms, fn) { timers.push(setTimeout(fn, ms)); }
    function setFields(k) {
      var c = k ? CARTS[k] : null;
      fields.name.textContent = c ? c.name : '—';
      fields.geo.textContent = c ? c.geo : '—';
      fields.ch.textContent = c ? c.ch : '—';
      fields.plan.textContent = c ? c.plan : '—';
    }
    function mark(k) {
      Array.prototype.forEach.call(picker.children, function (b, i) { b.setAttribute('aria-checked', ORDER[i] === k ? 'true' : 'false'); });
    }
    function swapTo(k, done) {
      if (k === current) { if (done) done(); return; }
      timers.forEach(clearTimeout); timers = [];
      mark(k);
      var fast = reduced();
      var outDelay = 0;
      if (current) {
        var old = els[current];
        old.classList.remove('in'); old.classList.add('out');
        conn.classList.remove('mated');
        dot.className = 'status-dot';
        stateEl.textContent = 'Removing ' + CARTS[current].name.toLowerCase() + '…';
        setFields(null);
        outDelay = fast ? 0 : 900;
      }
      current = k;
      at(outDelay, function () {
        var n = els[k];
        n.classList.remove('out'); n.classList.add('in');
        stateEl.textContent = 'Inserting…';
      });
      at(outDelay + (fast ? 0 : 1000), function () {
        conn.classList.add('mated');
        dot.className = 'status-dot amber';
        stateEl.textContent = 'Contacts mated · reading ID…';
      });
      at(outDelay + (fast ? 0 : 1600), function () {
        dot.className = 'status-dot on';
        stateEl.textContent = 'Cartridge detected';
        setFields(k);
        if (done) done();
      });
    }
    var seqTimers = [];
    function stopSeq() { seqTimers.forEach(clearTimeout); seqTimers = []; }
    function sequence() {
      stopSeq();
      swapTo('button', function () {
        seqTimers.push(setTimeout(function () {
          swapTo('slider', function () {
            seqTimers.push(setTimeout(function () { swapTo('probe'); }, 1800));
          });
        }, 1500));
      });
    }
    document.getElementById('swap-sequence').addEventListener('click', sequence);
    var played = false;
    LBWatch(slot, function (v) { if (v && !played) { played = true; sequence(); } }, '-10% 0px');
  })();

  (function iface() {
    var svg = document.getElementById('interface-svg');
    if (!svg) return;
    var g = el('g', null, svg);
    el('text', { x: 20, y: 26, 'class': 'svg-mono' }, g, 'Interface detail · proposed');
    // rail
    el('rect', { x: 20, y: 252, width: 580, height: 12, fill: '#4a5560', stroke: 'rgba(166,180,194,.4)' }, g);
    el('rect', { x: 20, y: 248, width: 580, height: 4, fill: '#2c3640' }, g);
    // dock connector block
    el('rect', { x: 40, y: 70, width: 80, height: 168, fill: '#0c131b', stroke: 'rgba(186,138,89,.6)' }, g);
    el('text', { x: 80, y: 160, 'text-anchor': 'middle', 'class': 'svg-mono-sm', transform: 'rotate(-90 80 156)' }, g, 'DOCK CONNECTOR');
    // alignment pins (fixed to dock)
    [84, 224].forEach(function (y) {
      el('rect', { x: 120, y: y - 4, width: 90, height: 8, fill: '#8d99a4' }, g);
      el('path', { d: 'M210 ' + (y - 4) + ' l8 4 l-8 4 z', fill: '#8d99a4' }, g);
    });
    // springs + heads
    var pinsY = [112, 128, 144, 160, 176, 192];
    pinsY.forEach(function (y) {
      var zz = 'M120 ' + y;
      for (var s = 0; s < 6; s++) zz += ' l3 -4 l3 8 l3 -4';
      el('path', { d: zz + ' h4', stroke: '#BA8A59', fill: 'none', 'stroke-width': 1.2, 'class': 'iface-spring' }, g);
    });
    var heads = el('g', { 'class': 'iface-head' }, g);
    pinsY.forEach(function (y) { el('rect', { x: 178, y: y - 3, width: 12, height: 6, fill: '#c99a6a' }, heads); });
    // cartridge
    var cart = el('g', { 'class': 'iface-cart' }, g);
    el('rect', { x: 192, y: 70, width: 400, height: 168, fill: '#1B3045', stroke: 'rgba(85,195,229,.5)' }, cart);
    el('rect', { x: 192, y: 238, width: 400, height: 10, fill: '#24384d' }, cart);
    el('rect', { x: 192, y: 238, width: 30, height: 14, fill: '#24384d' }, cart);
    [84, 224].forEach(function (y) { el('circle', { cx: 222, cy: y, r: 7, fill: '#0a1017', stroke: 'rgba(166,180,194,.6)' }, cart); });
    pinsY.forEach(function (y) { el('rect', { x: 192, y: y - 4, width: 22, height: 8, fill: '#BA8A59' }, cart); });
    el('rect', { x: 250, y: 100, width: 250, height: 108, fill: '#15273a', stroke: 'rgba(166,180,194,.18)' }, cart);
    for (var d = 0; d < 4; d++) for (var e = 0; e < 3; e++) el('path', { d: 'M' + (290 + d * 56) + ' ' + (118 + e * 32) + ' l12 12 l-12 12 l-12 -12 z', fill: '#55C3E5', 'fill-opacity': .18, stroke: '#55C3E5' }, cart);
    el('rect', { x: 520, y: 170, width: 52, height: 30, fill: '#05080c', stroke: 'rgba(166,180,194,.5)' }, cart);
    el('text', { x: 546, y: 189, 'text-anchor': 'middle', 'class': 'svg-mono-sm' }, cart, 'ID MEM');
    el('circle', { cx: 560, cy: 90, r: 4, 'class': 'iface-led' }, cart);
    // labels
    var L = [
      [140, 46, 'Spring contacts', 150, 112],
      [300, 46, 'Alignment pins ×2', 205, 84],
      [430, 46, 'Edge contacts', 205, 120],
      [470, 290, 'ID memory', 546, 200],
      [40, 290, 'Keyed rail', 120, 258]
    ];
    L.forEach(function (l) {
      el('line', { x1: l[3], y1: l[4], x2: l[0] + 4, y2: l[1] + (l[1] < 100 ? 6 : -12), stroke: 'rgba(166,180,194,.5)', 'stroke-width': .8 }, g);
      el('text', { x: l[0], y: l[1], fill: '#F4F6F8', 'font-size': 12, 'font-family': 'Segoe UI, Inter, sans-serif', 'font-weight': 600 }, g, l[2]);
    });
  })();

  /* =====================================================================
     G · Report flow
     ===================================================================== */
  (function reportFlow() {
    var vis = document.querySelector('.rf-visual');
    if (!vis) return;
    var stream = document.getElementById('rf-stream');
    var chips = ['Baseline', 'Noise σ', 'SNR', 'Drift', 'Cross-talk', 'Spatial map', 'Criteria'];
    chips.forEach(function (c, i) {
      var s = document.createElement('span');
      s.className = 'rf-chip'; s.textContent = c;
      s.style.top = (8 + i * 12.5) + '%';
      s.style.setProperty('--d', (i * 0.55) + 's');
      stream.appendChild(s);
    });
    function measure() {
      var doc = document.getElementById('rf-doc');
      var to = doc.getBoundingClientRect().left - vis.getBoundingClientRect().left;
      vis.style.setProperty('--to', Math.max(80, to) + 'px');
      Array.prototype.forEach.call(stream.children, function (c) { c.style.setProperty('--to', Math.max(80, to - 10) + 'px'); });
    }
    window.addEventListener('resize', measure);
    LBWatch(vis, function (v) { if (v) { measure(); vis.classList.add('run'); } else vis.classList.remove('run'); });
  })();

  /* =====================================================================
     Closing field (section 10 background)
     ===================================================================== */
  (function finalField() {
    var cv = document.getElementById('final-canvas');
    if (!cv) return;
    var size, visible = false, raf = 0, t = 0, last = 0;
    function draw() {
      var ctx = size.ctx, W = size.w, H = size.h;
      ctx.clearRect(0, 0, W, H);
      var px = W * (0.72 + 0.08 * Math.sin(t / 5200)), py = H * (0.55 + 0.1 * Math.cos(t / 6100));
      for (var i = 0; i < 26; i++) {
        var y0 = (i + 0.5) * H / 26;
        ctx.beginPath();
        for (var x = 0; x <= W; x += 14) {
          var dx = x - px, dy = y0 - py, d2 = dx * dx + dy * dy;
          var pull = 9000 / (d2 + 9000);
          ctx.lineTo(x, y0 - dy * pull * 0.85);
        }
        ctx.strokeStyle = 'rgba(85,195,229,' + (0.05 + 0.05 * Math.sin(i * 0.7 + t / 1500)) + ')';
        ctx.lineWidth = 1; ctx.stroke();
      }
      ctx.fillStyle = 'rgba(85,195,229,.25)';
      ctx.beginPath(); ctx.arc(px, py, 3, 0, Math.PI * 2); ctx.fill();
    }
    function loop(ts) { var dt = last ? Math.min(64, ts - last) : 16; last = ts; t += dt; draw(); if (visible) raf = requestAnimationFrame(loop); else { raf = 0; last = 0; } }
    function resize() { size = setupCanvas(cv); draw(); }
    window.addEventListener('resize', resize);
    resize();
    LBWatch(cv, function (v) { visible = v && !reduced(); if (visible && !raf) raf = requestAnimationFrame(loop); });
  })();
})();
