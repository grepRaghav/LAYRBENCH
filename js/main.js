/* =========================================================================
   LAYRBENCH — page shell: navigation, reveals, hero, dialogs, contact form
   ========================================================================= */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  window.LBReduced = function () { return reduced.matches; };

  /* Run cb(visible) whenever an element enters/leaves the viewport. */
  window.LBWatch = function (el, cb, margin) {
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { cb(e.isIntersecting, e); });
    }, { rootMargin: margin || '0px' }).observe(el);
  };

  /* ---------------- header / nav ---------------- */
  var header = document.getElementById('site-header');
  var toggle = document.getElementById('nav-toggle');
  var nav = document.getElementById('primary-nav');
  var progress = document.getElementById('scroll-progress');

  function closeMenu() {
    nav.classList.remove('open');
    header.classList.remove('menu-open');
    toggle.setAttribute('aria-expanded', 'false');
  }
  toggle.addEventListener('click', function () {
    var open = !nav.classList.contains('open');
    nav.classList.toggle('open', open);
    header.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
  });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) closeMenu(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var y = window.scrollY;
      header.classList.toggle('scrolled', y > 24);
      var h = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // active section highlighting
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav ul a'));
  var sectionMap = { technology: 'technology', how: 'how', modularity: 'modularity', software: 'modularity', applications: 'applications', validation: 'applications', about: 'about', contact: 'about' };
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var key = sectionMap[e.target.id];
        navLinks.forEach(function (a) { a.classList.toggle('active', key && a.getAttribute('href') === '#' + key); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('main > section').forEach(function (s) { io.observe(s); });
  }

  /* ---------------- reveal on scroll ---------------- */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduced.matches) {
    var rio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); rio.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    reveals.forEach(function (r) { rio.observe(r); });
  } else {
    reveals.forEach(function (r) { r.classList.add('in'); });
  }

  /* ---------------- hero product ---------------- */
  var heroSvg = document.getElementById('hero-product');
  var hero = LB.renderProduct(heroSvg, { cartridge: 'probe', material: 'wood', labels: 'hero' });
  var heroToggle = document.getElementById('hero-toggle');
  var readout = document.getElementById('hero-readout-text');
  var heroTimers = [];
  function clearHero() { heroTimers.forEach(clearTimeout); heroTimers = []; }
  function later(fn, ms) { heroTimers.push(setTimeout(fn, ms)); }

  function heroAssembled() {
    heroSvg.classList.add('sensing');
    readout.textContent = 'Cartridge PRB-3 detected · passive scan';
    later(function () {
      heroSvg.classList.remove('sensing');
      heroSvg.classList.add('touching');
      readout.textContent = 'Reference touch · recording response';
    }, 3600);
    later(function () {
      heroSvg.classList.remove('touching');
      readout.textContent = 'Profile ready · report available';
    }, 8000);
    later(heroAssembled, 11000);
  }
  function setHero(exploded) {
    clearHero();
    heroSvg.classList.remove('sensing', 'touching');
    hero.setExploded(exploded);
    heroToggle.setAttribute('aria-pressed', String(exploded));
    heroToggle.textContent = exploded ? 'Assemble' : 'Show exploded view';
    if (exploded) { readout.textContent = 'Exploded view · conceptual'; }
    else { readout.textContent = 'Assembling…'; later(heroAssembled, reduced.matches ? 0 : 1500); }
  }
  heroToggle.addEventListener('click', function () { setHero(!heroSvg.classList.contains('is-exploded')); });

  if (reduced.matches) {
    hero.setExploded(false);
    heroToggle.textContent = 'Show exploded view';
    readout.textContent = 'Assembled · conceptual';
  } else {
    readout.textContent = 'Exploded view · conceptual';
    setTimeout(function () { setHero(false); }, 1600);
  }
  // pause hero loop when off screen
  LBWatch(heroSvg, function (vis) {
    heroSvg.style.animationPlayState = vis ? 'running' : 'paused';
    heroSvg.classList.toggle('paused', !vis);
  });

  /* ---------------- section 3 labelled product ---------------- */
  LB.renderProduct(document.getElementById('tech-product'), { cartridge: 'matrix', material: 'wood', labels: 'full', spare: true });

  /* ---------------- dialogs ---------------- */
  function wireDialog(dlg) {
    dlg.addEventListener('click', function (e) {
      if (e.target === dlg || e.target.closest('[data-close]')) dlg.close();
    });
  }
  document.querySelectorAll('dialog').forEach(wireDialog);
  var privacy = document.getElementById('privacy-modal');
  document.getElementById('privacy-open').addEventListener('click', function () { privacy.showModal(); });

  /* ---------------- contact intents + form ---------------- */
  var intentSel = document.getElementById('f-intent');
  document.querySelectorAll('[data-intent]').forEach(function (a) {
    a.addEventListener('click', function () { intentSel.value = a.getAttribute('data-intent'); });
  });
  document.getElementById('talk-btn').addEventListener('click', function () {
    document.getElementById('contact-form').scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth', block: 'center' });
    setTimeout(function () { document.getElementById('f-name').focus({ preventScroll: true }); }, reduced.matches ? 0 : 500);
  });

  var form = document.getElementById('contact-form');
  var statusEl = document.getElementById('form-status');
  var out = document.getElementById('form-output');
  var pre = document.getElementById('form-pre');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = true;
    form.querySelectorAll('[required]').forEach(function (f) {
      var bad = !f.value.trim();
      f.setAttribute('aria-invalid', String(bad));
      if (bad) ok = false;
    });
    if (!ok) {
      statusEl.textContent = 'Please add your name and a short message.';
      statusEl.classList.add('err');
      return;
    }
    statusEl.classList.remove('err');
    var d = new FormData(form);
    var intentText = intentSel.options[intentSel.selectedIndex].text;
    var msg = [
      'Subject: LAYRBENCH — ' + intentText,
      '',
      'Name: ' + d.get('name'),
      'Organisation: ' + (d.get('org') || '—'),
      'Sector: ' + d.get('sector'),
      'Material stack: ' + (d.get('stack') || '—'),
      '',
      d.get('message')
    ].join('\n');
    pre.textContent = msg;
    out.hidden = false;
    statusEl.textContent = 'Message prepared. Not sent — this preview has no submission backend yet.';
  });
  document.getElementById('copy-msg').addEventListener('click', function () {
    var btn = this;
    var done = function () { btn.textContent = 'Copied'; setTimeout(function () { btn.textContent = 'Copy message'; }, 1600); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(pre.textContent).then(done, function () {});
    else {
      var r = document.createRange(); r.selectNodeContents(pre);
      var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
      try { document.execCommand('copy'); done(); } catch (err) { /* selection left for manual copy */ }
    }
  });
})();
