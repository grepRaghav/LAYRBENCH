/* =========================================================================
   LAYRBENCH — demo dashboard, stack comparison, report & exports
   ALL VALUES ARE SYNTHETIC ILLUSTRATIVE DEMO DATA generated in the browser.
   They are not measurements from LAYRBENCH hardware and are not
   compatibility claims for any material.
   ========================================================================= */
(function () {
  'use strict';
  var reduced = window.LBReduced;
  var setup = window.LBCanvas;
  var MONO = '"JetBrains Mono","Cascadia Mono",Consolas,monospace';
  var CY = '#55C3E5', MI = '#A6B4C2', CU = '#BA8A59', PA = '#F4F6F8', FA = '#D8675C';

  var STACKS = [
    { id: 'oak', name: 'Oak veneer', thick: 4, cart: 'Matrix · MTX-4×4', snr: 24, noise: 0.9, drift: 2.1, xt: 6, uni: 86, tau: 1.6 },
    { id: 'acr', name: 'Cast acrylic', thick: 3, cart: 'Matrix · MTX-4×4', snr: 31, noise: 0.7, drift: 0.9, xt: 5, uni: 93, tau: 1.2 },
    { id: 'gls', name: 'Soda-lime glass', thick: 4, cart: 'Matrix · MTX-4×4', snr: 36, noise: 0.6, drift: 0.6, xt: 9.4, uni: 91, tau: 1.1 },
    { id: 'abs', name: 'ABS panel', thick: 2.5, cart: 'Matrix · MTX-4×4', snr: 28, noise: 0.8, drift: 1.1, xt: 5, uni: 92, tau: 1.3 },
    { id: 'qtz', name: 'Quartz composite', thick: 12, cart: 'Matrix · MTX-4×4', snr: 9, noise: 1.1, drift: 1.4, xt: 13, uni: 71, tau: 2.4 },
    { id: 'met', name: 'Metallised laminate', thick: 1, cart: 'Matrix · MTX-4×4', out: true }
  ];
  var METRICS = [
    { key: 'snr', label: 'Signal-to-noise', unit: ': 1', kind: 'min', crit: 'cr-snr', scale: [0, 50] },
    { key: 'drift', label: 'Drift', unit: ' %/h', kind: 'max', crit: 'cr-drift', scale: [0, 5] },
    { key: 'xt', label: 'Cross-talk', unit: ' %', kind: 'max', crit: 'cr-xt', scale: [0, 20] },
    { key: 'uni', label: 'Location consistency', unit: ' %', kind: 'min', crit: 'cr-uni', scale: [50, 100] }
  ];

  function criteria() {
    var c = {};
    METRICS.forEach(function (m) { var v = parseFloat(document.getElementById(m.crit).value); c[m.key] = isFinite(v) ? v : 0; });
    return c;
  }
  /* PASS: meets threshold with ≥10 % margin · WARN: within ±10 % of threshold · FAIL: misses by >10 % */
  function judge(m, value, thr) {
    if (value == null) return { status: 'na', margin: null };
    var margin = m.kind === 'min' ? (value - thr) / thr : (thr - value) / thr;
    return { status: margin >= 0.1 ? 'pass' : margin >= -0.1 ? 'warn' : 'fail', margin: margin };
  }
  function evaluate(s, c) {
    if (s.out) return { overall: 'fail', out: true, rows: METRICS.map(function (m) { return { m: m, value: null, thr: c[m.key], status: 'na', margin: null }; }) };
    var rank = { pass: 0, warn: 1, fail: 2 }, worst = 'pass';
    var rows = METRICS.map(function (m) {
      var j = judge(m, s[m.key], c[m.key]);
      if (rank[j.status] > rank[worst]) worst = j.status;
      return { m: m, value: s[m.key], thr: c[m.key], status: j.status, margin: j.margin };
    });
    return { overall: worst, rows: rows };
  }
  function pill(status, text) { return '<b class="v ' + status + '">' + (text || status.toUpperCase()) + '</b>'; }
  function fmt(v, k) { return v == null ? '—' : (k === 'drift' ? v.toFixed(1) : k === 'xt' ? (Math.round(v * 10) / 10).toString() : Math.round(v).toString()); }

  var sel = document.getElementById('dash-material');
  if (!sel) return;
  STACKS.forEach(function (s, i) {
    var o = document.createElement('option'); o.value = i; o.textContent = s.name + ' · ' + s.thick + ' mm' + (s.out ? ' (out-of-range example)' : '');
    sel.appendChild(o);
  });

  var cur = STACKS[0], disp = Object.assign({}, STACKS[0]), tweenT = 1, tweenFrom = null;

  /* ---------------- canvases ---------------- */
  var C = {};
  ['live', 'base', 'touch', 'drift', 'xt', 'map', 'cmp'].forEach(function (k) { C[k] = { el: document.getElementById('c-' + k) }; });
  function resizeAll() { Object.keys(C).forEach(function (k) { C[k].s = setup(C[k].el); }); drawStatic(); }

  function grid(ctx, W, H, nx, ny) {
    ctx.strokeStyle = 'rgba(166,180,194,.08)'; ctx.lineWidth = 1;
    for (var i = 1; i < nx; i++) { var x = Math.round(W * i / nx) + .5; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (var j = 1; j < ny; j++) { var y = Math.round(H * j / ny) + .5; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  }
  function label(ctx, t, x, y, color, align) { ctx.font = '9px ' + MONO; ctx.fillStyle = color || MI; ctx.textAlign = align || 'left'; ctx.fillText(t, x, y); }
  function seeded(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  function gauss(R) { return (R() + R() + R() + R() - 2) / 0.8; }

  // live channels (animated)
  var live = { t: 0, buf: [[], [], [], []], R: seeded(3), next: 900, active: -1, until: 0 };
  function drawLive(dt) {
    var c = C.live.s; if (!c) return;
    var ctx = c.ctx, W = c.w, H = c.h;
    ctx.clearRect(0, 0, W, H); grid(ctx, W, H, 10, 4);
    live.t += dt;
    if (live.t > live.next) { live.active = Math.floor(live.R() * 4); live.until = live.t + 900; live.next = live.t + 1800 + live.R() * 1400; }
    var amp = cur.out ? 0.6 : (cur.snr * cur.noise) / 40;
    var N = Math.floor(W / 3);
    var lane = H / 4, cols = [CY, MI, CU, '#e2e8ee'];
    for (var ch = 0; ch < 4; ch++) {
      var b = live.buf[ch];
      var touching = live.active === ch && live.t < live.until;
      var noise = (cur.out ? 0.5 : cur.noise) * 2.2;
      var target = touching ? amp * lane * 0.75 : 0;
      var prev = b.length ? b[b.length - 1].s : 0;
      var s = prev + (target - prev) * 0.25;
      b.push({ s: s, n: gauss(live.R) * noise });
      if (cur.out && live.active === ch) b[b.length - 1].s *= 0.05;
      while (b.length > N) b.shift();
      var y0 = lane * (ch + 0.72);
      ctx.beginPath();
      for (var i = 0; i < b.length; i++) ctx.lineTo(W - (b.length - i) * 3, y0 - b[i].s - b[i].n);
      ctx.strokeStyle = cols[ch]; ctx.globalAlpha = .9; ctx.lineWidth = 1.2; ctx.stroke(); ctx.globalAlpha = 1;
      label(ctx, 'CH' + ch, 6, lane * ch + 12, cols[ch]);
    }
    if (cur.out) label(ctx, 'NO USABLE TOUCH RESPONSE · OUTSIDE SUPPORTED RANGE', W - 8, H - 8, FA, 'right');
  }

  function lerpStack(a, b, t) {
    var o = Object.assign({}, b);
    ['snr', 'noise', 'drift', 'xt', 'uni', 'tau'].forEach(function (k) {
      if (a[k] != null && b[k] != null) o[k] = a[k] + (b[k] - a[k]) * t;
    });
    return o;
  }

  function drawStatic() {
    var s = disp, crit = criteria();
    // baseline & noise
    (function () {
      var c = C.base.s; if (!c) return; var ctx = c.ctx, W = c.w, H = c.h;
      ctx.clearRect(0, 0, W, H); grid(ctx, W, H, 6, 4);
      var R = seeded(21), mid = H * 0.5, sig = (s.out ? 1.4 : s.noise) * 9;
      ctx.fillStyle = 'rgba(85,195,229,.10)'; ctx.fillRect(0, mid - sig, W, sig * 2);
      ctx.strokeStyle = 'rgba(85,195,229,.45)'; ctx.setLineDash([3, 3]);
      [mid - sig, mid + sig].forEach(function (y) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); });
      ctx.setLineDash([]);
      ctx.beginPath();
      for (var x = 0; x <= W; x += 2) ctx.lineTo(x, mid + gauss(R) * sig * 0.9 + Math.sin(x / 50) * 2);
      ctx.strokeStyle = PA; ctx.lineWidth = 1; ctx.stroke();
      label(ctx, '±1σ', 6, mid - sig - 4, CY);
    })();
    // touch response (step, repeated)
    (function () {
      var c = C.touch.s; if (!c) return; var ctx = c.ctx, W = c.w, H = c.h;
      ctx.clearRect(0, 0, W, H); grid(ctx, W, H, 6, 4);
      var R = seeded(8), base = H - 16, top = 14;
      var full = s.out ? 0.04 : Math.min(1, s.snr / 40);
      var thrY = base - (base - top) * 0.5 * Math.min(1, 15 / 40) / 0.375 * 0.375;
      for (var r = 0; r < 7; r++) {
        ctx.beginPath();
        var amp = full * (0.92 + R() * 0.16);
        for (var x = 0; x <= W; x += 2) {
          var u = x / W, v = 0;
          if (u > 0.2 && u < 0.75) v = amp * (1 - Math.exp(-(u - 0.2) * 22 / (s.tau || 1.5)));
          else if (u >= 0.75) v = amp * Math.exp(-(u - 0.75) * 26 / (s.tau || 1.5));
          ctx.lineTo(x, base - v * (base - top) + gauss(R) * (s.out ? 2 : s.noise * 1.6));
        }
        ctx.strokeStyle = r === 0 ? CY : 'rgba(85,195,229,.22)'; ctx.lineWidth = r === 0 ? 1.5 : 1; ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(186,138,89,.7)'; ctx.setLineDash([2, 4]);
      ctx.beginPath(); ctx.moveTo(0, base - (base - top) * 0.45); ctx.lineTo(W, base - (base - top) * 0.45); ctx.stroke(); ctx.setLineDash([]);
      label(ctx, 'DETECT THRESHOLD', W - 6, base - (base - top) * 0.45 - 4, CU, 'right');
      label(ctx, 'TOUCH ×7', 6, 12);
      void thrY;
    })();
    // drift
    (function () {
      var c = C.drift.s; if (!c) return; var ctx = c.ctx, W = c.w, H = c.h;
      ctx.clearRect(0, 0, W, H); grid(ctx, W, H, 6, 4);
      var R = seeded(13), mid = H * 0.62, scale = (H * 0.5) / 5;
      var lim = crit.drift * scale;
      ctx.fillStyle = 'rgba(85,195,229,.06)'; ctx.fillRect(0, mid - lim, W, lim * 2);
      ctx.strokeStyle = 'rgba(186,138,89,.65)'; ctx.setLineDash([2, 4]);
      [mid - lim, mid + lim].forEach(function (y) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); });
      ctx.setLineDash([]);
      ctx.beginPath();
      var d = s.out ? 0.3 : s.drift;
      for (var x = 0; x <= W; x += 3) { var u = x / W; ctx.lineTo(x, mid - d * scale * (u * 0.85 + 0.15 * Math.sin(u * 6)) + gauss(R) * 1.2); }
      ctx.strokeStyle = PA; ctx.lineWidth = 1.2; ctx.stroke();
      label(ctx, 'LIMIT ±' + crit.drift + ' %/h', 6, mid - lim - 4, CU);
      label(ctx, '0', 4, H - 4); label(ctx, '60 min', W - 4, H - 4, MI, 'right');
    })();
    // cross-talk matrix
    (function () {
      var c = C.xt.s; if (!c) return; var ctx = c.ctx, W = c.w, H = c.h;
      ctx.clearRect(0, 0, W, H);
      var n = 4, size = Math.min(W - 20, H - 16), cell = size / n, ox = (W - size) / 2 + 6, oy = 4;
      for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) {
        var v = i === j ? 100 : (s.out ? 0 : s.xt / Math.pow(Math.abs(i - j), 1.3));
        var a = i === j ? 0.85 : Math.min(0.85, v / 20);
        ctx.fillStyle = i === j ? 'rgba(166,180,194,.25)' : (v > crit.xt ? 'rgba(216,103,92,' + (0.25 + a) + ')' : 'rgba(85,195,229,' + a + ')');
        ctx.fillRect(ox + j * cell + 1, oy + i * cell + 1, cell - 2, cell - 2);
        ctx.font = '9px ' + MONO; ctx.textAlign = 'center'; ctx.fillStyle = PA;
        ctx.fillText(i === j ? '—' : v.toFixed(v < 10 ? 1 : 0), ox + j * cell + cell / 2, oy + i * cell + cell / 2 + 3);
      }
      for (var k = 0; k < n; k++) label(ctx, 'C' + k, ox - 4, oy + k * cell + cell / 2 + 3, MI, 'right');
    })();
    // spatial map
    (function () {
      var c = C.map.s; if (!c) return; var ctx = c.ctx, W = c.w, H = c.h;
      ctx.clearRect(0, 0, W, H);
      var size = Math.min(W - 8, H - 8), ox = (W - size) / 2, oy = 4, res = 24, cs = size / res;
      var spread = s.out ? 1 : (100 - s.uni) / 100;
      for (var i = 0; i < res; i++) for (var j = 0; j < res; j++) {
        var u = i / (res - 1) - .5, v = j / (res - 1) - .5;
        var val = s.out ? 0.05 : 1 - spread * 5 * (u * u + v * v) - spread * 1.2 * (u + 0.25);
        val = Math.max(0, Math.min(1, val));
        ctx.fillStyle = 'rgba(' + Math.round(27 + (85 - 27) * val) + ',' + Math.round(48 + (195 - 48) * val) + ',' + Math.round(69 + (229 - 69) * val) + ',1)';
        ctx.fillRect(ox + i * cs, oy + j * cs, cs + .5, cs + .5);
      }
      ctx.strokeStyle = 'rgba(16,23,32,.6)';
      for (var a = 1; a < 4; a++) {
        ctx.beginPath(); ctx.moveTo(ox + a * size / 4, oy); ctx.lineTo(ox + a * size / 4, oy + size); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ox, oy + a * size / 4); ctx.lineTo(ox + size, oy + a * size / 4); ctx.stroke();
      }
      ctx.fillStyle = PA;
      for (var p = 0; p < 4; p++) for (var q = 0; q < 4; q++) { ctx.beginPath(); ctx.arc(ox + (p + .5) * size / 4, oy + (q + .5) * size / 4, 1.6, 0, 7); ctx.fill(); }
    })();
    // comparison bars
    (function () {
      var c = C.cmp.s; if (!c) return; var ctx = c.ctx, W = c.w, H = c.h;
      ctx.clearRect(0, 0, W, H);
      var lw = Math.min(150, W * 0.36), rows = STACKS.length, rh = (H - 16) / rows, max = 50;
      var thrX = lw + (W - lw - 40) * crit.snr / max;
      STACKS.forEach(function (st, i) {
        var y = 4 + i * rh, on = st.id === cur.id;
        label(ctx, st.name.toUpperCase(), 0, y + rh / 2 + 3, on ? PA : MI);
        ctx.fillStyle = '#1a2633'; ctx.fillRect(lw, y + rh * 0.3, W - lw - 40, rh * 0.4);
        if (!st.out) {
          var w = (W - lw - 40) * Math.min(1, (on ? s.snr : st.snr) / max);
          var stt = judge(METRICS[0], st.snr, crit.snr).status;
          ctx.fillStyle = stt === 'pass' ? CY : stt === 'warn' ? CU : FA;
          ctx.globalAlpha = on ? 1 : 0.45; ctx.fillRect(lw, y + rh * 0.3, w, rh * 0.4); ctx.globalAlpha = 1;
          label(ctx, Math.round(st.snr) + '', W - 2, y + rh / 2 + 3, on ? PA : MI, 'right');
        } else label(ctx, 'N/A', W - 2, y + rh / 2 + 3, FA, 'right');
      });
      ctx.fillStyle = PA; ctx.fillRect(thrX, 0, 1.5, H - 12);
      label(ctx, 'MIN ' + crit.snr, thrX + 4, H - 2, PA);
    })();
  }

  /* ---------------- text tiles + verdict ---------------- */
  var vList = document.getElementById('verdict-list');
  function updateText() {
    var s = cur, c = criteria(), ev = evaluate(s, c);
    document.getElementById('dash-thick').textContent = s.thick + ' mm';
    document.getElementById('dash-cart').textContent = s.cart;
    var vp = document.getElementById('dash-verdict');
    vp.className = 'verdict-pill v ' + ev.overall;
    vp.textContent = s.out ? 'FAIL · OUT OF RANGE' : ev.overall.toUpperCase();
    document.getElementById('snr-val').textContent = s.out ? '—' : Math.round(s.snr);
    var bar = document.getElementById('snr-bar');
    bar.style.width = (s.out ? 0 : Math.min(100, s.snr / 50 * 100)) + '%';
    bar.style.background = s.out ? FA : ev.rows[0].status === 'pass' ? CY : ev.rows[0].status === 'warn' ? CU : FA;
    document.getElementById('snr-mark').style.left = Math.min(100, c.snr / 50 * 100) + '%';
    document.getElementById('snr-note').textContent = s.out ? 'No usable touch response — conductive layer shields the field.' : 'Threshold ' + c.snr + ' : 1 · scale 0–50 · demo value';
    document.getElementById('noise-val').textContent = s.out ? '—' : 'σ ' + s.noise.toFixed(1) + ' counts';
    document.getElementById('resp-val').textContent = s.out ? 'none' : 'τ ≈ ' + s.tau.toFixed(1) + ' samples';
    document.getElementById('drift-val').textContent = s.out ? '—' : s.drift.toFixed(1) + ' %/h';
    document.getElementById('xt-val').textContent = s.out ? '—' : 'max ' + s.xt + ' %';
    document.getElementById('uni-val').textContent = s.out ? '—' : s.uni + ' %';
    vList.innerHTML = ev.rows.map(function (r) {
      return '<li><span>' + r.m.label + '</span><em>' + fmt(r.value, r.m.key) + (r.value == null ? '' : r.m.unit) + ' <span style="opacity:.6">' + (r.m.kind === 'min' ? '≥ ' : '≤ ') + r.thr + '</span></em>' + pill(r.status, r.status === 'na' ? 'N/A' : null) + '</li>';
    }).join('');
    renderCompare(c);
  }

  /* ---------------- section 8 comparison ---------------- */
  var table = document.getElementById('compare-table');
  function renderCompare(c) {
    if (!table) return;
    var html = '<div class="ct-row head" role="row"><div role="columnheader">Stack · demo</div>' +
      METRICS.map(function (m) { return '<div role="columnheader">' + m.label + ' (' + (m.kind === 'min' ? '≥ ' : '≤ ') + c[m.key] + m.unit.trim().replace(': 1', '') + ')</div>'; }).join('') +
      '<div role="columnheader">Verdict</div></div>';
    STACKS.forEach(function (s) {
      var ev = evaluate(s, c);
      html += '<div class="ct-row" role="row"><div class="stack" role="cell"><b>' + s.name + '</b><small>' + s.thick + ' mm · ' + s.cart + '</small></div>';
      ev.rows.forEach(function (r) {
        if (s.out) { html += '<div role="cell"><span class="mval">—</span></div>'; return; }
        var sc = r.m.scale, w = Math.max(0, Math.min(1, (r.value - sc[0]) / (sc[1] - sc[0]))) * 100;
        var tk = Math.max(0, Math.min(1, (r.thr - sc[0]) / (sc[1] - sc[0]))) * 100;
        var col = r.status === 'pass' ? CY : r.status === 'warn' ? CU : FA;
        html += '<div role="cell"><span class="mval">' + fmt(r.value, r.m.key) + r.m.unit.replace(': 1', '') + ' <span style="color:' + col + '">' + (r.margin >= 0 ? '+' : '') + Math.round(r.margin * 100) + '%</span></span><span class="mbar"><span style="width:' + w + '%;background:' + col + '"></span><i style="left:' + tk + '%"></i></span></div>';
      });
      html += '<div role="cell">' + (s.out ? pill('fail', 'OUT OF RANGE') : pill(ev.overall)) + '</div></div>';
    });
    table.innerHTML = html;
  }

  /* ---------------- interactions ---------------- */
  sel.addEventListener('change', function () {
    tweenFrom = Object.assign({}, disp);
    cur = STACKS[+sel.value];
    tweenT = reduced() ? 1 : 0;
    if (tweenT >= 1) disp = Object.assign({}, cur);
    updateText(); drawStatic();
  });
  document.getElementById('criteria').addEventListener('input', function () { updateText(); drawStatic(); });

  var visible = false, raf = 0, last = 0;
  function loop(ts) {
    var dt = last ? Math.min(64, ts - last) : 16; last = ts;
    drawLive(dt);
    if (tweenT < 1) {
      tweenT = Math.min(1, tweenT + dt / 600);
      var e = 1 - Math.pow(1 - tweenT, 3);
      disp = (cur.out || (tweenFrom && tweenFrom.out)) ? Object.assign({}, cur) : lerpStack(tweenFrom, cur, e);
      drawStatic();
    }
    if (visible) raf = requestAnimationFrame(loop); else { raf = 0; last = 0; }
  }
  var dashEl = document.getElementById('dashboard');
  LBWatch(dashEl, function (v) {
    visible = v && !reduced();
    if (visible && !raf) raf = requestAnimationFrame(loop);
    if (v && reduced()) { for (var i = 0; i < 200; i++) drawLive(16); }
  }, '100px');
  var rT;
  window.addEventListener('resize', function () { clearTimeout(rT); rT = setTimeout(resizeAll, 120); });
  resizeAll(); updateText();
  for (var pf = 0; pf < 320; pf++) drawLive(16);

  /* ---------------- report ---------------- */
  var modal = document.getElementById('report-modal');
  var page = document.getElementById('report-page');
  function recs(s, ev) {
    var out = [];
    if (s.out) {
      out.push('The conductive layer shields the sensing field. Treat this stack as incompatible with the selected configuration, or test a non-metallised variant.');
      return out;
    }
    var st = {}; ev.rows.forEach(function (r) { st[r.m.key] = r.status; });
    if (st.snr !== 'pass') out.push('Signal margin is limited: evaluate a thinner overlay or a larger-area electrode geometry (e.g. button cartridge) before committing.');
    if (st.drift !== 'pass') out.push('Repeat the drift run under controlled humidity and temperature; consider a sealed or finished coupon for moisture-sensitive materials.');
    if (st.xt !== 'pass') out.push('Increase electrode pitch or add grounded guard traces between channels to reduce cross-talk.');
    if (st.uni !== 'pass') out.push('Check coupon flatness and mounting gap; re-run with adjusted spacers.');
    out.push('Export the configuration profile for firmware tuning, and re-qualify whenever supplier, batch, adhesive or thickness changes.');
    return out;
  }
  function miniTouchSVG(s) {
    var pts = [], R = seeded(8), full = s.out ? 0.04 : Math.min(1, s.snr / 40);
    for (var x = 0; x <= 300; x += 3) {
      var u = x / 300, v = 0;
      if (u > .2 && u < .75) v = full * (1 - Math.exp(-(u - .2) * 22 / (s.tau || 1.5)));
      else if (u >= .75) v = full * Math.exp(-(u - .75) * 26 / (s.tau || 1.5));
      pts.push(x + ',' + (110 - v * 90 + gauss(R) * (s.noise || 1)).toFixed(1));
    }
    return '<svg viewBox="0 0 300 120"><line x1="0" y1="110" x2="300" y2="110" stroke="#ccd5dd"/><line x1="0" y1="70" x2="300" y2="70" stroke="#BA8A59" stroke-dasharray="3 3"/><polyline points="' + pts.join(' ') + '" fill="none" stroke="#2b7f9b" stroke-width="1.5"/><text x="6" y="14" font-family="monospace" font-size="9" fill="#4b5a69">TOUCH RESPONSE · ILLUSTRATIVE</text></svg>';
  }
  function miniMapSVG(s) {
    var cells = '', spread = s.out ? 1 : (100 - s.uni) / 100;
    for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) {
      var u = (i + .5) / 4 - .5, v = (j + .5) / 4 - .5;
      var val = s.out ? .05 : Math.max(0, Math.min(1, 1 - spread * 2.2 * (u * u + v * v) - spread * .4 * (u + .2)));
      cells += '<rect x="' + (60 + i * 45) + '" y="' + (12 + j * 25) + '" width="44" height="24" fill="rgb(' + Math.round(220 - 177 * val) + ',' + Math.round(232 - 105 * val) + ',' + Math.round(238 - 83 * val) + ')"/>';
      cells += '<text x="' + (82 + i * 45) + '" y="' + (28 + j * 25) + '" text-anchor="middle" font-family="monospace" font-size="8" fill="#17212b">' + Math.round(val * 100) + '</text>';
    }
    return '<svg viewBox="0 0 300 120">' + cells + '<text x="6" y="14" font-family="monospace" font-size="9" fill="#4b5a69">SPATIAL %</text></svg>';
  }
  function buildReport() {
    var s = cur, c = criteria(), ev = evaluate(s, c);
    var d = new Date().toISOString().slice(0, 10);
    var rows = ev.rows.map(function (r) {
      return '<tr><td>' + r.m.label + '</td><td>' + fmt(r.value, r.m.key) + (r.value == null ? '' : r.m.unit) + '</td><td>' + (r.m.kind === 'min' ? '≥ ' : '≤ ') + r.thr + r.m.unit + '</td><td>' + (r.margin == null ? '—' : (r.margin >= 0 ? '+' : '') + Math.round(r.margin * 100) + ' %') + '</td><td>' + pill(r.status, r.status === 'na' ? 'N/A' : null) + '</td></tr>';
    }).join('');
    page.innerHTML =
      '<div class="rp-watermark">SAMPLE · DEMO DATA</div>' +
      '<div class="rp-head"><div><div class="rp-brand">LAYRBENCH</div><h1 id="report-heading">Material qualification report</h1><div style="color:#4b5a69">' + s.name + ' · ' + s.thick + ' mm</div></div>' +
      '<div class="rp-meta">REPORT DEMO-' + s.id.toUpperCase() + '-001<br>GENERATED ' + d + '<br>SOFTWARE · STUDIO PREVIEW<br>INSTRUMENT · CONCEPT</div></div>' +
      '<p class="rp-banner"><strong>Sample report.</strong> All values are synthetic illustrative demo data generated in your browser. They are not measurements from LAYRBENCH hardware and are not a compatibility claim for this or any material.</p>' +
      '<h2>1 · Test configuration</h2><div class="rp-grid">' +
      '<div><span>Overlay</span><span>' + s.name + '</span></div><div><span>Thickness</span><span>' + s.thick + ' mm</span></div>' +
      '<div><span>Cartridge</span><span>' + s.cart + '</span></div><div><span>Passive probe</span><span>2 / 5 / 10 mm gaps</span></div>' +
      '<div><span>Touch method</span><span>Grounded reference stylus</span></div><div><span>Repetitions</span><span>7 per location</span></div>' +
      '<div><span>Mounting</span><span>Holder, spacers at nominal</span></div><div><span>Acceptance profile</span><span>Custom</span></div></div>' +
      '<h2>2 · Results against acceptance criteria</h2><table><thead><tr><th>Metric</th><th>Demo value</th><th>Criterion</th><th>Margin</th><th>Result</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<div class="rp-verdict">' + (s.out ? pill('fail', 'OUT OF RANGE') : pill(ev.overall)) + '<div><strong>Overall result for this configuration.</strong><br><span style="color:#4b5a69">PASS ≥ 10 % margin · WARN within ±10 % of a threshold · FAIL beyond. Relative to the selected cartridge and these criteria only.</span></div></div>' +
      '<h2>3 · Response plots</h2><div class="rp-charts">' + miniTouchSVG(s) + miniMapSVG(s) + '</div>' +
      '<h2>4 · Configuration recommendations</h2><ul>' + recs(s, ev).map(function (r) { return '<li>' + r + '</li>'; }).join('') + '</ul>' +
      '<h2>5 · Limitations</h2><ul><li>The bench characterises electrical behaviour of the stack; it does not identify materials by name.</li><li>Results apply to the tested coupon, cartridge geometry and conditions. Re-qualify when any of them change.</li><li>This preview report format is conceptual and may change.</li></ul>' +
      '<div class="rp-foot">LAYRBENCH · modular material qualification and capacitive touch calibration · product in development · sample document</div>';
  }
  document.querySelectorAll('[data-open-report]').forEach(function (b) {
    b.addEventListener('click', function () { buildReport(); modal.showModal(); modal.querySelector('.modal-scroll').scrollTop = 0; });
  });
  document.getElementById('report-print').addEventListener('click', function () {
    document.body.classList.add('printing-report');
    window.print();
  });
  window.addEventListener('afterprint', function () { document.body.classList.remove('printing-report'); });

  /* ---------------- exports ---------------- */
  function download(name, text, type) {
    var blob = new Blob([text], { type: type });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function csv() {
    var s = cur, c = criteria(), ev = evaluate(s, c);
    var lines = [
      '# LAYRBENCH demo export - ILLUSTRATIVE DEMO DATA - not measured hardware data',
      '# stack,' + s.name + ',' + s.thick + ' mm,' + s.cart,
      'metric,value,unit,criterion,threshold,margin_pct,result'
    ];
    ev.rows.forEach(function (r) {
      lines.push([r.m.key, r.value == null ? '' : r.value, r.m.key === 'snr' ? 'ratio' : r.m.unit.trim(), r.m.kind, r.thr, r.margin == null ? '' : Math.round(r.margin * 100), r.status.toUpperCase()].join(','));
    });
    lines.push('overall,,,,,,' + (s.out ? 'FAIL_OUT_OF_RANGE' : ev.overall.toUpperCase()));
    lines.push('');
    lines.push('# synthetic raw samples (relative counts)');
    lines.push('sample,ch0,ch1,ch2,ch3');
    var R = seeded(99);
    for (var i = 0; i < 64; i++) {
      var row = [i];
      for (var ch = 0; ch < 4; ch++) {
        var touch = !s.out && ch === 1 && i > 20 && i < 44 ? s.snr * s.noise : 0;
        row.push((1000 + touch + gauss(R) * (s.noise || 1)).toFixed(2));
      }
      lines.push(row.join(','));
    }
    return lines.join('\n');
  }
  function profile() {
    var s = cur, c = criteria(), ev = evaluate(s, c);
    return JSON.stringify({
      _notice: 'Illustrative demo profile generated by the LAYRBENCH website preview. Not derived from measured hardware data.',
      schema: 'layrbench.profile/preview',
      stack: { overlay: s.name, thicknessMm: s.thick },
      cartridge: s.cart,
      acceptanceCriteria: { minSnr: c.snr, maxDriftPctPerHour: c.drift, maxCrossTalkPct: c.xt, minUniformityPct: c.uni },
      results: ev.rows.reduce(function (o, r) { o[r.m.key] = { value: r.value, result: r.status }; return o; }, {}),
      overall: s.out ? 'FAIL_OUT_OF_RANGE' : ev.overall.toUpperCase(),
      suggestedStartingPoint: s.out ? null : { sensingMode: 'self-capacitance', touchThresholdPctOfDelta: 50, hysteresisPct: 10, debounceSamples: 3, baselineTracking: s.drift > 1.5 ? 'slow-with-humidity-compensation' : 'slow' }
    }, null, 2);
  }
  function both(id, fn) { var b = document.getElementById(id); if (b) b.addEventListener('click', fn); }
  both('export-csv', function () { download('layrbench-demo-' + cur.id + '.csv', csv(), 'text/csv'); });
  both('report-csv', function () { download('layrbench-demo-' + cur.id + '.csv', csv(), 'text/csv'); });
  both('export-profile', function () { download('layrbench-demo-profile-' + cur.id + '.json', profile(), 'application/json'); });
})();
