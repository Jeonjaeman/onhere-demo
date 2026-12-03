(function () {
  'use strict';

  /* ========== Base ========== */
  var win = window;
  var doc = document;
  var root = doc.documentElement;
  var mq = function (q) { return !!(win.matchMedia && win.matchMedia(q).matches); };
  var reduced = mq('(prefers-reduced-motion: reduce)');
  var finePointer = mq('(hover: hover) and (pointer: fine)');
  var gsap = win.gsap;
  var ST = win.ScrollTrigger;
  var hasST = !!(gsap && ST);
  var hasIO = 'IntersectionObserver' in win;
  var raf = function (fn) { return win.requestAnimationFrame(fn); };
  var lenis = null;

  if (hasST) {
    try { gsap.registerPlugin(ST); } catch (err) { hasST = false; }
  }

  function $(s, c) { return (c || doc).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function easeInOut(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function fmt(n, dec) {
    var parts = n.toFixed(dec || 0).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return parts.join('.');
  }
  function pad3(n) { return ('00' + n).slice(-3); }
  function headerH() { var h = $('#hd'); return h ? h.offsetHeight : 0; }

  var refreshTimer = 0;
  function refreshSoon() {
    if (!hasST) { return; }
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(function () { ST.refresh(); }, 220);
  }

  /* ========== On view (ScrollTrigger once + sweep fallback) ========== */
  var pending = [];
  var sweepQueued = false;

  function sweep() {
    sweepQueued = false;
    var vh = win.innerHeight || 800;
    for (var i = pending.length - 1; i >= 0; i--) {
      var p = pending[i];
      var r = p.el.getBoundingClientRect();
      if (r.top < vh * p.ratio) {
        pending.splice(i, 1);
        p.fire();
      }
    }
  }
  function queueSweep() {
    if (sweepQueued || !pending.length) { return; }
    sweepQueued = true;
    raf(sweep);
  }

  function onView(el, cb, ratio) {
    if (!el) { return; }
    var done = false;
    function fire() {
      if (done) { return; }
      done = true;
      cb(el);
    }
    if (reduced || (!hasST && !hasIO)) { fire(); return; }
    var r = ratio || .88;
    pending.push({ el: el, fire: fire, ratio: r });
    if (hasST) {
      ST.create({ trigger: el, start: 'top ' + Math.round(r * 100) + '%', once: true, onEnter: fire });
    } else {
      var io = new IntersectionObserver(function (en) {
        if (en[0].isIntersecting) { io.disconnect(); fire(); }
      }, { rootMargin: '0px 0px -' + Math.round((1 - r) * 100) + '% 0px' });
      io.observe(el);
    }
  }

  /* ========== Smooth scroll ========== */
  function initLenis() {
    if (reduced || !win.Lenis) { return; }
    try {
      lenis = new win.Lenis({ duration: 1.1, smoothWheel: true, wheelMultiplier: 1 });
    } catch (err) { lenis = null; return; }
    if (hasST) {
      lenis.on('scroll', ST.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
    } else {
      var loop = function (t) { lenis.raf(t); raf(loop); };
      raf(loop);
    }
  }

  function scrollToTarget(target) {
    var y = 0;
    if (target && target !== 'top') {
      y = target.getBoundingClientRect().top + win.pageYOffset - (target.id === 'top' ? 0 : headerH() - 1);
    }
    if (lenis) {
      lenis.scrollTo(Math.max(0, y), { duration: 1.4 });
    } else {
      win.scrollTo({ top: Math.max(0, y), behavior: reduced ? 'auto' : 'smooth' });
    }
  }

  function initAnchors() {
    doc.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!a) { return; }
      var id = a.getAttribute('href').slice(1);
      if (!id) { return; }
      var target = doc.getElementById(id);
      if (!target) { return; }
      e.preventDefault();
      closeNav();
      scrollToTarget(id === 'top' ? 'top' : target);
      if (target.tabIndex < 0 && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(target.tagName)) {
        target.setAttribute('tabindex', '-1');
      }
      setTimeout(function () {
        try { target.focus({ preventScroll: true }); } catch (err) { target.focus(); }
      }, reduced ? 0 : 900);
    });
  }

  /* ========== Header ========== */
  var hd = $('#hd');
  function closeNav() {
    if (!hd || !hd.classList.contains('is-open')) { return; }
    hd.classList.remove('is-open');
    var b = $('.hd__burger', hd);
    if (b) { b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-label', '메뉴 열기'); }
  }
  function initHeader() {
    if (!hd) { return; }
    var burger = $('.hd__burger', hd);
    if (burger) {
      burger.addEventListener('click', function () {
        var open = !hd.classList.contains('is-open');
        hd.classList.toggle('is-open', open);
        burger.setAttribute('aria-expanded', open ? 'true' : 'false');
        burger.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
      });
    }
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && hd.classList.contains('is-open')) {
        closeNav();
        if (burger) { burger.focus(); }
      }
    });
    doc.addEventListener('click', function (e) {
      if (hd.classList.contains('is-open') && !hd.contains(e.target)) { closeNav(); }
    });

    var links = $$('.hd__nav ul a');
    if (hasIO && links.length) {
      var map = {};
      links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
      var io = new IntersectionObserver(function (en) {
        en.forEach(function (e) {
          var a = map[e.target.id];
          if (!a) { return; }
          if (e.isIntersecting) {
            links.forEach(function (l) { l.classList.toggle('is-active', l === a); });
          } else if (a.classList.contains('is-active')) {
            a.classList.remove('is-active');
          }
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      Object.keys(map).forEach(function (id) {
        var s = doc.getElementById(id);
        if (s) { io.observe(s); }
      });
    }
  }

  /* ========== Scroll-driven UI (header, bar, top) ========== */
  function initScrollUI() {
    var bar = $('#sbar');
    var topBtn = $('.fab__btn--top');
    var hero = $('.hero');
    var contact = $('#contact');
    var footer = $('.ft');
    var hideZone = false;
    var ticking = false;

    function update() {
      ticking = false;
      var y = win.pageYOffset;
      if (hd) { hd.classList.toggle('is-scrolled', y > 10); }
      if (bar) {
        var limit = hero ? hero.offsetHeight * .6 : 400;
        var focused = bar.contains(doc.activeElement);
        bar.classList.toggle('is-show', (y > limit && !hideZone) || focused);
      }
      if (topBtn) { topBtn.classList.toggle('is-show', y > 700); }
      queueSweep();
    }
    function onScroll() {
      if (ticking) { return; }
      ticking = true;
      raf(update);
    }
    win.addEventListener('scroll', onScroll, { passive: true });
    win.addEventListener('resize', onScroll);
    update();

    if (hasIO && bar) {
      var seen = { contact: false, footer: false };
      var io = new IntersectionObserver(function (en) {
        en.forEach(function (e) {
          if (e.target === contact) { seen.contact = e.isIntersecting; }
          if (e.target === footer) { seen.footer = e.isIntersecting; }
        });
        hideZone = seen.contact;
        onScroll();
      }, { threshold: .2 });
      if (contact) { io.observe(contact); }
      if (footer) { io.observe(footer); }
    }
    if (topBtn) {
      topBtn.addEventListener('click', function () {
        scrollToTarget('top');
        var logo = $('.hd__logo');
        if (logo) { setTimeout(function () { logo.focus({ preventScroll: true }); }, reduced ? 0 : 900); }
      });
    }
  }

  /* ========== Reveal ========== */
  function initReveal() {
    $$('[data-rv-group]').forEach(function (g) {
      $$('[data-rv]', g).forEach(function (el, i) { el.style.setProperty('--i', i); });
    });
    $$('[data-rv]').forEach(function (el) {
      onView(el, function () { el.classList.add('is-in'); });
    });
  }

  /* ========== Count up ========== */
  function countUp(el) {
    var to = parseFloat(el.getAttribute('data-count'));
    var dec = parseInt(el.getAttribute('data-dec') || '0', 10);
    if (isNaN(to)) { return; }
    if (reduced) { el.textContent = fmt(to, dec); return; }
    var dur = 1400 + Math.min(1000, String(Math.round(to)).length * 90);
    var t0 = 0;
    function step(t) {
      if (!t0) { t0 = t; }
      var p = clamp((t - t0) / dur, 0, 1);
      el.textContent = fmt(to * easeOut(p), dec);
      if (p < 1) { raf(step); }
    }
    raf(step);
  }
  function initCounts() {
    $$('[data-count]').forEach(function (el) {
      if (reduced) { return; }
      var dec = parseInt(el.getAttribute('data-dec') || '0', 10);
      el.textContent = fmt(0, dec);
      onView(el, function () { setTimeout(function () { countUp(el); }, el.closest('.hero') ? 450 : 0); }, .92);
    });
  }

  /* ========== Slot digits ========== */
  function initSlot() {
    var slot = $('[data-slot]');
    if (!slot) { return; }
    $$('.slot__s', slot).forEach(function (s, i) { s.style.setProperty('--k', i); });
    onView(slot, function () { slot.classList.add('is-in'); }, .8);
  }

  /* ========== Chart ========== */
  function initChart() {
    var chart = $('[data-chart]');
    if (!chart) { return; }
    var tip = $('.chart__tip', chart);
    var tm = $('.chart__tip-m', chart);
    var tv = $('.chart__tip-v', chart);
    var pts = $$('.chart__pt', chart);
    var cur = null;

    function show(pt) {
      cur = pt;
      pts.forEach(function (p) { p.classList.toggle('is-on', p === pt); });
      tm.textContent = pt.getAttribute('data-m');
      tv.textContent = pt.getAttribute('data-v');
      var x = parseFloat(pt.getAttribute('data-x')) / 900 * 100;
      var edge = x < 15 ? 22 : x > 85 ? 78 : 50;
      tip.style.setProperty('--tx', '-' + edge + '%');
      tip.style.setProperty('--ax', edge + '%');
      tip.style.left = x + '%';
      tip.style.top = (parseFloat(pt.getAttribute('data-y')) / 400 * 100) + '%';
      tip.classList.add('is-show');
    }
    function hide() {
      cur = null;
      pts.forEach(function (p) { p.classList.remove('is-on'); });
      tip.classList.remove('is-show');
    }
    pts.forEach(function (pt) {
      pt.addEventListener('mouseenter', function () { show(pt); });
      pt.addEventListener('mouseleave', hide);
      pt.addEventListener('focus', function () { show(pt); });
      pt.addEventListener('blur', hide);
      pt.addEventListener('click', function (e) {
        e.stopPropagation();
        if (cur === pt) { hide(); } else { show(pt); }
      });
      pt.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (cur === pt) { hide(); } else { show(pt); }
        } else if (e.key === 'Escape') { hide(); }
      });
    });
    doc.addEventListener('click', function (e) {
      if (cur && !chart.contains(e.target)) { hide(); }
    });
    onView(chart, function () { chart.classList.add('is-in'); }, .8);
  }

  /* ========== Donut + table ========== */
  function initProfit() {
    var donut = $('[data-donut]');
    if (donut) { onView(donut, function () { donut.classList.add('is-in'); }, .82); }
    var table = $('[data-ptable]');
    if (table) {
      $$('tbody tr', table).forEach(function (tr, i) { tr.style.setProperty('--i', i); });
      onView(table, function () { table.classList.add('is-in'); }, .85);
    }
  }

  /* ========== Before / after compare ========== */
  function initCompare() {
    var box = $('[data-compare]');
    if (!box) { return; }
    var handle = $('.compare__handle', box);
    var btns = $$('[data-compare-go]');
    var stamp = $('[data-stamp]');
    var pos = 50;
    var drag = false;
    var startX = 0;
    var startY = 0;
    var touchPending = false;
    var animId = 0;

    function set(p) {
      pos = clamp(p, 0, 100);
      box.style.setProperty('--pos', pos.toFixed(2));
      handle.setAttribute('aria-valuenow', String(Math.round(pos)));
      handle.setAttribute('aria-valuetext', pos > 70 ? '업종변경 전 위주로 보기' : pos < 30 ? '온히어로 바꾼 후 위주로 보기' : '전후 나란히 보기');
      btns.forEach(function (b) {
        b.classList.toggle('is-on', Math.abs(parseFloat(b.getAttribute('data-compare-go')) - pos) < 4);
      });
    }
    function stop() { animId++; }
    function tween(to, dur) {
      stop();
      var id = animId;
      var from = pos;
      if (reduced || !dur) { set(to); return; }
      var t0 = 0;
      function step(t) {
        if (id !== animId) { return; }
        if (!t0) { t0 = t; }
        var p = clamp((t - t0) / dur, 0, 1);
        set(from + (to - from) * easeInOut(p));
        if (p < 1) { raf(step); }
      }
      raf(step);
    }
    function fromX(x) {
      var r = box.getBoundingClientRect();
      return (x - r.left) / r.width * 100;
    }

    box.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) { return; }
      stop();
      startX = e.clientX;
      startY = e.clientY;
      if (e.pointerType === 'touch' && !e.target.closest('.compare__handle')) {
        touchPending = true;
        return;
      }
      drag = true;
      box.classList.add('is-drag');
      try { box.setPointerCapture(e.pointerId); } catch (err) { drag = true; }
      set(fromX(e.clientX));
    });
    box.addEventListener('pointermove', function (e) {
      if (touchPending) {
        var dx = Math.abs(e.clientX - startX);
        var dy = Math.abs(e.clientY - startY);
        if (dx > 8 && dx > dy) {
          touchPending = false;
          drag = true;
          box.classList.add('is-drag');
          try { box.setPointerCapture(e.pointerId); } catch (err) { drag = true; }
        } else if (dy > 8) {
          touchPending = false;
        }
      }
      if (!drag) { return; }
      set(fromX(e.clientX));
    });
    function end(e) {
      if (touchPending && e && e.type === 'pointerup') { set(fromX(e.clientX)); }
      touchPending = false;
      drag = false;
      box.classList.remove('is-drag');
    }
    box.addEventListener('pointerup', end);
    box.addEventListener('pointercancel', end);
    box.addEventListener('lostpointercapture', function () { drag = false; box.classList.remove('is-drag'); });

    handle.addEventListener('keydown', function (e) {
      var step = e.shiftKey ? 10 : 4;
      var k = e.key;
      if (k === 'ArrowLeft' || k === 'ArrowDown') { stop(); set(pos - step); e.preventDefault(); }
      else if (k === 'ArrowRight' || k === 'ArrowUp') { stop(); set(pos + step); e.preventDefault(); }
      else if (k === 'Home') { stop(); set(0); e.preventDefault(); }
      else if (k === 'End') { stop(); set(100); e.preventDefault(); }
    });
    btns.forEach(function (b) {
      b.addEventListener('click', function () { tween(parseFloat(b.getAttribute('data-compare-go')), 800); });
    });
    set(50);

    onView(box, function () {
      if (reduced) { return; }
      set(92);
      setTimeout(function () { tween(50, 1500); }, 700);
    }, .75);
    if (stamp) {
      onView(stamp, function () { setTimeout(function () { stamp.classList.add('is-in'); }, reduced ? 0 : 1600); }, .8);
    }
  }

  /* ========== Sequence groups (timeline, flow, tickets, cost) ========== */
  function initSequences() {
    var tl = $('[data-tl]');
    if (tl) {
      $$('.tl__step', tl).forEach(function (s, i) { s.style.setProperty('--i', i); });
      onView(tl, function () { tl.classList.add('is-in'); }, .82);
    }
    var flow = $('[data-flow]');
    if (flow) {
      $$('li', flow).forEach(function (s, i) { s.style.setProperty('--i', i); });
      onView(flow, function () { flow.classList.add('is-in'); }, .82);
    }
    var tickets = $('[data-tickets]');
    if (tickets) {
      var list = $$('.ticket', tickets);
      list.forEach(function (t, i) { t.style.setProperty('--i', i); });
      onView(tickets, function () {
        tickets.classList.add('is-in');
        setTimeout(function () { tickets.classList.add('is-settled'); }, list.length * 90 + 900);
      }, .82);
    }
    var cost = $('[data-cost]');
    if (cost) {
      $$('.cut', cost).forEach(function (c, i) { c.style.setProperty('--i', i); });
      onView(cost, function () { cost.classList.add('is-in'); }, .78);
    }
    $$('.store__grid--int li').forEach(function (li, i) { li.style.setProperty('--i', i); });
  }

  /* ========== Marquee (scroll-velocity reactive) ========== */
  function initMarquee() {
    var wrap = $('.marq');
    if (!wrap || reduced) { return; }
    var items = $$('[data-marq]', wrap).map(function (r) {
      return { track: $('.marq__track', r), dir: parseFloat(r.getAttribute('data-marq')) || 1, x: 0, w: 0 };
    });
    function measure() {
      items.forEach(function (it) {
        var first = it.track.children[0];
        it.w = first ? first.getBoundingClientRect().width : 0;
        if (it.w && it.x === 0) { it.x = -it.w * .5; }
      });
    }
    measure();
    win.addEventListener('resize', measure);
    if (doc.fonts && doc.fonts.ready) { doc.fonts.ready.then(measure); }

    var running = false;
    var inView = false;
    var last = 0;
    var lastY = win.pageYOffset;
    var boost = 0;
    var flip = 1;
    function frame(t) {
      if (!running) { return; }
      var dt = last ? Math.min(.05, (t - last) / 1000) : .016;
      last = t;
      var y = win.pageYOffset;
      var dy = y - lastY;
      lastY = y;
      if (Math.abs(dy) > .5) { flip = dy > 0 ? 1 : -1; }
      var v = Math.min(Math.abs(dy) / dt, 5000) / 5000;
      boost += (v * 7 - boost) * .1;
      var speed = 64 * (1 + boost);
      items.forEach(function (it) {
        if (!it.w) { return; }
        it.x += it.dir * flip * speed * dt;
        if (it.x <= -it.w) { it.x += it.w; }
        if (it.x > 0) { it.x -= it.w; }
        it.track.style.transform = 'translate3d(' + it.x.toFixed(2) + 'px,0,0)';
      });
      raf(frame);
    }
    function sync() {
      var should = inView && !doc.hidden;
      if (should && !running) { running = true; last = 0; lastY = win.pageYOffset; raf(frame); }
      if (!should) { running = false; }
    }
    if (hasIO) {
      new IntersectionObserver(function (en) { inView = en[0].isIntersecting; sync(); }, { rootMargin: '80px 0px' }).observe(wrap);
    } else { inView = true; }
    doc.addEventListener('visibilitychange', sync);
    sync();
  }

  /* ========== Frame scroll (pinned canvas) ========== */
  function initProcess() {
    var sec = $('#process');
    if (!sec) { return; }
    var canvas = $('.process__canvas', sec);
    var ctx = canvas && canvas.getContext ? canvas.getContext('2d', { alpha: false }) : null;
    var steps = $$('.process__steps li', sec);
    var bar = $('.process__bar span', sec);

    function setStatic() {
      sec.classList.add('is-static');
      steps.forEach(function (li) { li.classList.remove('is-on'); li.classList.remove('is-done'); });
    }
    if (reduced || !hasST || !ctx) { setStatic(); return; }

    var N = 81;
    var prefix = (win.innerWidth || 1024) < 768 ? 'm_' : 'f_';
    var imgs = new Array(N);
    var loaded = new Array(N);
    var errors = 0;
    var shown = -1;
    var failed = false;
    var started = false;
    var state = { f: 0 };
    var tw = null;
    var clipTw = null;
    var stepNow = -1;

    function src(i) { return '../assets/frames/' + prefix + pad3(i + 1) + '.webp'; }
    function nearest(i) {
      if (loaded[i]) { return i; }
      for (var d = 1; d < N; d++) {
        if (i - d >= 0 && loaded[i - d]) { return i - d; }
        if (i + d < N && loaded[i + d]) { return i + d; }
      }
      return -1;
    }
    function draw(i) {
      var img = imgs[i];
      var W = canvas.width;
      var H = canvas.height;
      var s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
      var dw = img.naturalWidth * s;
      var dh = img.naturalHeight * s;
      ctx.fillStyle = '#0D120F';
      ctx.fillRect(0, 0, W, H);
      ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
    }
    function render() {
      if (failed) { return; }
      var i = nearest(clamp(Math.round(state.f), 0, N - 1));
      if (i >= 0 && i !== shown) { draw(i); shown = i; }
      var p = state.f / (N - 1);
      if (bar) { bar.style.setProperty('--p', p.toFixed(4)); }
      var idx = p < .3 ? 0 : p < .58 ? 1 : p < .8 ? 2 : 3;
      if (idx !== stepNow) {
        stepNow = idx;
        steps.forEach(function (li, k) {
          li.classList.toggle('is-on', k === idx);
          li.classList.toggle('is-done', k < idx);
        });
      }
    }
    function size() {
      if (failed) { return; }
      var dpr = Math.min(win.devicePixelRatio || 1, 2);
      var w = canvas.clientWidth || 1;
      var h = canvas.clientHeight || 1;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      ctx.imageSmoothingQuality = 'high';
      ctx.fillStyle = '#0D120F';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      shown = -1;
      render();
    }
    function fail() {
      if (failed) { return; }
      failed = true;
      if (tw) { tw.scrollTrigger && tw.scrollTrigger.kill(true); tw.kill(); }
      if (clipTw) { clipTw.scrollTrigger && clipTw.scrollTrigger.kill(); clipTw.kill(); }
      $('.process__clip', sec).style.clipPath = 'none';
      setStatic();
      refreshSoon();
    }
    function load(i, cb) {
      var im = new Image();
      im.decoding = 'async';
      im.onload = function () {
        loaded[i] = true;
        imgs[i] = im;
        if (shown < 0 || Math.abs(i - Math.round(state.f)) < Math.abs(shown - Math.round(state.f))) { render(); }
        if (cb) { cb(); }
      };
      im.onerror = function () {
        errors++;
        if (i === 0 || errors > 20) { fail(); }
        if (cb) { cb(); }
      };
      im.src = src(i);
    }
    function start() {
      if (started) { return; }
      started = true;
      var next = 1;
      var active = 0;
      function pump() {
        while (active < 4 && next < N && !failed) {
          active++;
          load(next++, function () { active--; pump(); });
        }
      }
      load(0, pump);
    }

    clipTw = gsap.fromTo($('.process__clip', sec),
      { clipPath: 'circle(18% at 50% 60%)' },
      { clipPath: 'circle(80% at 50% 50%)', ease: 'none', scrollTrigger: { trigger: sec, start: 'top 90%', end: 'top top', scrub: true, refreshPriority: 2 } });

    tw = gsap.to(state, {
      f: N - 1,
      ease: 'none',
      onUpdate: render,
      scrollTrigger: {
        trigger: sec,
        start: 'top top',
        end: function () { return '+=' + Math.round((win.innerHeight || 800) * 2.6); },
        pin: true,
        scrub: .6,
        anticipatePin: 1,
        refreshPriority: 1,
        invalidateOnRefresh: true
      }
    });

    size();
    ST.addEventListener('refresh', size);
    ST.create({ trigger: sec, start: 'top 300%', once: true, onEnter: start });
    win.addEventListener('load', function () { setTimeout(start, 400); });
    render();
  }

  /* ========== Parallax ========== */
  function initParallax() {
    if (reduced || !hasST) { return; }
    $$('[data-speed-img]').forEach(function (img) {
      gsap.fromTo(img, { yPercent: -6 }, {
        yPercent: 6, ease: 'none',
        scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true }
      });
    });
    var hero = $('.hero');
    if (!hero) { return; }
    $$('[data-speed]', hero).forEach(function (el) {
      var sp = parseFloat(el.getAttribute('data-speed')) || 0;
      gsap.to(el, { yPercent: sp * 100, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
    });
    var a = $('.badge--a', hero);
    var b = $('.badge--b', hero);
    if (a) { gsap.to(a, { y: -160, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } }); }
    if (b) { gsap.to(b, { y: -60, x: 30, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } }); }
    var copy = $('.hero__copy', hero);
    if (copy) { gsap.to(copy, { y: 80, opacity: .2, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } }); }
  }

  /* ========== Mouse tilt ========== */
  function initTilt() {
    if (!finePointer || reduced) { return; }
    $$('[data-tilt]').forEach(function (el) {
      var max = el.classList.contains('menu__stage') ? 7 : 10;
      el.addEventListener('pointerenter', function () { el.classList.add('is-tilting'); });
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - .5;
        var y = (e.clientY - r.top) / r.height - .5;
        el.style.setProperty('--ry', (x * max).toFixed(2) + 'deg');
        el.style.setProperty('--rx', (-y * max).toFixed(2) + 'deg');
      });
      el.addEventListener('pointerleave', function () {
        el.classList.remove('is-tilting');
        el.style.setProperty('--rx', '0deg');
        el.style.setProperty('--ry', '0deg');
      });
    });
  }

  /* ========== Tabs helper ========== */
  function initTabs(list, onChange) {
    var tabs = $$('[role="tab"]', list);
    function activate(i, focus) {
      tabs.forEach(function (t, k) {
        var on = k === i;
        t.classList.toggle('is-on', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.setAttribute('tabindex', on ? '0' : '-1');
        var panel = doc.getElementById(t.getAttribute('aria-controls'));
        if (panel) { panel.classList.toggle('is-on', on); }
      });
      if (focus) { tabs[i].focus(); }
      if (onChange) { onChange(i, doc.getElementById(tabs[i].getAttribute('aria-controls'))); }
      refreshSoon();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () {
        if (t.classList.contains('is-on')) { return; }
        activate(i, false);
      });
      t.addEventListener('keydown', function (e) {
        var n = tabs.length;
        var k = -1;
        if (e.key === 'ArrowRight') { k = (i + 1) % n; }
        else if (e.key === 'ArrowLeft') { k = (i - 1 + n) % n; }
        else if (e.key === 'Home') { k = 0; }
        else if (e.key === 'End') { k = n - 1; }
        if (k >= 0) { e.preventDefault(); activate(k, true); }
      });
    });
  }

  /* ========== Menu ========== */
  function initMenu() {
    var box = $('[data-menu]');
    if (!box) { return; }
    var big = $('.menu__big', box);
    var nameEl = $('.menu__name', box);
    var descEl = $('.menu__desc', box);
    var items = $$('.menu__item', box);
    var timer = 0;

    items.forEach(function (b) { b.setAttribute('aria-pressed', b.classList.contains('is-on') ? 'true' : 'false'); });

    function swap(btn) {
      big.src = btn.getAttribute('data-src');
      big.width = parseInt(btn.getAttribute('data-w'), 10);
      big.height = parseInt(btn.getAttribute('data-h'), 10);
      big.alt = btn.getAttribute('data-name');
      nameEl.textContent = btn.getAttribute('data-name');
      descEl.textContent = btn.getAttribute('data-desc');
      big.classList.remove('is-out');
      if (!reduced) {
        void big.offsetWidth;
        big.classList.add('is-in');
      }
    }
    function pick(btn) {
      if (!btn || btn.classList.contains('is-on')) { return; }
      items.forEach(function (b) {
        var on = b === btn;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      clearTimeout(timer);
      if (reduced) { swap(btn); return; }
      big.classList.remove('is-in');
      big.classList.add('is-out');
      timer = setTimeout(function () { swap(btn); }, 360);
    }
    big.addEventListener('animationend', function (e) {
      if (e.animationName === 'bowlIn') { big.classList.remove('is-in'); }
    });
    items.forEach(function (b) { b.addEventListener('click', function () { pick(b); }); });
    initTabs($('.menu__tabs', box), function (i, panel) {
      if (panel) { pick($('.menu__item', panel)); }
    });
    win.addEventListener('load', function () {
      items.forEach(function (b) { var im = new Image(); im.src = b.getAttribute('data-src'); });
    });
  }

  /* ========== Store tabs ========== */
  function initStore() {
    var list = $('.store__tabs');
    if (list) { initTabs(list); }
  }

  /* ========== Reviews ========== */
  function initReviews() {
    var el = $('[data-reviews]');
    if (!el) { return; }
    onView(el, function () {
      el.classList.add('is-in');
      setTimeout(function () { el.classList.add('is-settled'); }, 1400);
    }, .85);
    if (!win.Swiper) { return; }
    try {
      new win.Swiper(el, {
        slidesPerView: 1.12,
        spaceBetween: 16,
        speed: 700,
        rewind: true,
        grabCursor: true,
        watchSlidesProgress: true,
        autoplay: reduced ? false : { delay: 3000, disableOnInteraction: false, pauseOnMouseEnter: true },
        pagination: { el: $('.review__pg', el), clickable: true },
        navigation: { prevEl: $('.review__prev', el), nextEl: $('.review__next', el) },
        a11y: { prevSlideMessage: '이전 리뷰', nextSlideMessage: '다음 리뷰', paginationBulletMessage: '{{index}}번째 리뷰로 이동' },
        breakpoints: {
          640: { slidesPerView: 2, spaceBetween: 20 },
          1100: { slidesPerView: 3, spaceBetween: 28 }
        }
      });
    } catch (err) { el.classList.add('is-in'); }
  }

  /* ========== Videos ========== */
  function initVideos() {
    $$('video[data-autovideo]').forEach(function (v) {
      v.muted = true;
      if (reduced) {
        v.removeAttribute('autoplay');
        v.pause();
        return;
      }
      if (!hasIO) { return; }
      new IntersectionObserver(function (en) {
        en.forEach(function (e) {
          if (e.isIntersecting) {
            var p = v.play();
            if (p && p.catch) { p.catch(function () { v.pause(); }); }
          } else {
            v.pause();
          }
        });
      }, { rootMargin: '120px 0px' }).observe(v);
    });
  }

  /* ========== Forms ========== */
  var PHONE = /^01[016789]-?\d{3,4}-?\d{4}$/;
  function fmtPhone(v) {
    var d = v.replace(/\D/g, '').slice(0, 11);
    if (d.length < 4) { return d; }
    if (d.length < 8) { return d.slice(0, 3) + '-' + d.slice(3); }
    if (d.length === 10) { return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6); }
    return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
  }
  function rules(form) {
    var f = form.elements;
    return [
      { el: f.name, ok: f.name.value.trim().length >= 2, msg: '이름을 2자 이상 입력해 주세요.' },
      { el: f.region, ok: !!f.region.value, msg: '희망 지역을 선택해 주세요.' },
      { el: f.phone, ok: PHONE.test(f.phone.value.trim()), msg: f.phone.value.trim() ? '전화번호 형식을 확인해 주세요. 예) 010-1234-5678' : '전화번호를 입력해 주세요.' },
      { el: f.agree, ok: f.agree.checked, msg: '개인정보 수집 및 이용에 동의해 주세요.' }
    ];
  }

  function initMainForm(form) {
    var tried = false;
    var done = $('.form__done', form);
    function mark(r) {
      var field = r.el.closest('.field');
      var err = field ? $('.field__err', field) : null;
      if (field) { field.classList.toggle('is-err', !r.ok); }
      r.el.setAttribute('aria-invalid', r.ok ? 'false' : 'true');
      if (err) {
        err.textContent = r.ok ? '' : r.msg;
        if (err.id) { r.el.setAttribute('aria-describedby', err.id); }
      }
    }
    function check() {
      var list = rules(form);
      list.forEach(mark);
      return list.filter(function (r) { return !r.ok; });
    }
    form.addEventListener('input', function (e) {
      if (e.target.name === 'phone') { e.target.value = fmtPhone(e.target.value); }
      if (tried) { check(); }
    });
    form.addEventListener('change', function () { if (tried) { check(); } });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      tried = true;
      var bad = check();
      if (bad.length) {
        bad[0].el.focus();
        return;
      }
      form.classList.add('is-done');
      form.reset();
      tried = false;
      if (done) { done.focus({ preventScroll: true }); }
      refreshSoon();
    });
  }

  function initMiniForm(form) {
    var msg = $('.sbar__msg', form);
    var timer = 0;
    function say(text, ok) {
      if (!msg) { return; }
      msg.textContent = text;
      msg.classList.toggle('is-ok', !!ok);
      msg.classList.add('is-show');
      clearTimeout(timer);
      timer = setTimeout(function () { msg.classList.remove('is-show'); }, ok ? 4200 : 3000);
    }
    function mark(r) {
      var target = r.el.type === 'checkbox' ? r.el.closest('label') : r.el;
      if (target) { target.classList.toggle('is-err', !r.ok); }
      r.el.setAttribute('aria-invalid', r.ok ? 'false' : 'true');
    }
    form.addEventListener('input', function (e) {
      if (e.target.name === 'phone') { e.target.value = fmtPhone(e.target.value); }
      var t = e.target.type === 'checkbox' ? e.target.closest('label') : e.target;
      if (t && t.classList.contains('is-err')) {
        rules(form).forEach(function (r) { if (r.el === e.target) { mark(r); } });
      }
    });
    form.addEventListener('change', function (e) {
      var t = e.target.type === 'checkbox' ? e.target.closest('label') : e.target;
      if (t && t.classList.contains('is-err')) {
        rules(form).forEach(function (r) { if (r.el === e.target) { mark(r); } });
      }
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var list = rules(form);
      list.forEach(mark);
      var bad = list.filter(function (r) { return !r.ok; });
      if (bad.length) {
        say(bad[0].msg, false);
        bad[0].el.focus();
        return;
      }
      form.reset();
      say('상담 신청이 접수되었어요. 곧 연락드릴게요.', true);
    });
  }

  function initForms() {
    $$('form[data-form]').forEach(function (form) {
      if (form.hasAttribute('data-mini')) { initMiniForm(form); } else { initMainForm(form); }
    });
  }

  /* ========== Hero three.js ingredients ========== */
  function initHeroGL() {
    var hero = $('.hero');
    var canvas = hero ? $('.hero__gl', hero) : null;
    var T = win.THREE;
    function off() {
      if (canvas && canvas.parentNode) { canvas.parentNode.removeChild(canvas); }
      root.classList.remove('gl-on');
      root.classList.add('no-gl');
    }
    if (!canvas || reduced || !T) { off(); return; }

    var renderer;
    try {
      var test = doc.createElement('canvas');
      if (!(test.getContext('webgl') || test.getContext('experimental-webgl'))) { off(); return; }
      renderer = new T.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    } catch (err) { off(); return; }
    renderer.setClearColor(0x000000, 0);
    renderer.outputEncoding = T.sRGBEncoding;

    var mobile = (win.innerWidth || 1024) < 768;
    var COUNT = mobile ? 16 : 30;
    var scene = new T.Scene();
    var camera = new T.PerspectiveCamera(40, 1, .1, 100);
    camera.position.set(0, 0, 14);
    var group = new T.Group();
    scene.add(group);

    var names = ['i_lettuce', 'i_tomato', 'i_avocado', 'i_egg', 'i_salmon'];
    var texs = [];
    var blurs = [];
    var left = names.length;
    var bad = 0;
    var sprites = [];
    var lastW = 0;
    var lost = false;

    function rand(a, b) { return a + Math.random() * (b - a); }
    function makeBlur(img) {
      try {
        var c = doc.createElement('canvas');
        var ar = img.width / img.height;
        c.width = 256;
        c.height = Math.round(256 / ar);
        var x = c.getContext('2d');
        if (!('filter' in x)) { return null; }
        x.filter = 'blur(8px)';
        x.drawImage(img, 18, 18, c.width - 36, c.height - 36);
        var t = new T.CanvasTexture(c);
        t.encoding = T.sRGBEncoding;
        return t;
      } catch (err) { return null; }
    }
    function visHalf(z) {
      var h = Math.tan(T.MathUtils.degToRad(camera.fov / 2)) * (camera.position.z - z);
      return { h: h, w: h * camera.aspect };
    }
    function place(sp) {
      var u = sp.userData;
      var v = visHalf(u.z);
      var r = Math.random();
      var xn = r < .5 ? rand(.12, 1) : r < .82 ? rand(-1, -.5) : rand(-.5, .12);
      u.bx = xn * v.w * 1.05;
      u.by = rand(-1, 1) * v.h * 1.02;
      if (xn < .08 && (hero.clientWidth || 0) >= 900) { u.by = rand(-1.08, -.9) * v.h; }
      else if ((hero.clientWidth || 0) >= 900) { u.by = rand(-1, .62) * v.h; }
      u.side = xn < 0 ? -1 : 1;
    }
    function layout() {
      var w = hero.clientWidth || 1;
      var h = hero.clientHeight || 1;
      renderer.setPixelRatio(Math.min(win.devicePixelRatio || 1, mobile ? 1.5 : 1.75));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (w !== lastW) {
        lastW = w;
        sprites.forEach(place);
      }
    }
    function build() {
      var avail = [];
      texs.forEach(function (t, k) { if (t) { avail.push(k); } });
      for (var i = 0; i < COUNT; i++) {
        var k = avail[i % avail.length];
        var z = rand(-10, 6.5);
        var near = z > 3.4;
        var far = z < -5;
        var mat = new T.SpriteMaterial({
          map: near && blurs[k] ? blurs[k] : texs[k],
          transparent: true,
          depthWrite: false,
          opacity: near ? .6 : far ? .5 : .95
        });
        mat.rotation = rand(0, Math.PI * 2);
        var sp = new T.Sprite(mat);
        var img = texs[k].image;
        var ar = img.width / img.height;
        var size = near ? rand(2.1, 3.2) : far ? rand(.7, 1.2) : rand(.9, 1.7);
        sp.scale.set(size * ar, size, 1);
        sp.userData = { z: z, bx: 0, by: 0, side: 1, ph: rand(0, 6.28), sp: rand(.3, .8), rs: rand(-.25, .25), fall: rand(.6, 1.4) };
        sprites.push(sp);
        group.add(sp);
      }
      lastW = 0;
      layout();
    }
    function done() {
      left--;
      if (left > 0) { return; }
      if (bad === names.length) { off(); return; }
      build();
      root.classList.add('gl-on');
      sync();
    }
    var loader = new T.TextureLoader();
    names.forEach(function (n, k) {
      loader.load('../assets/gen/' + n + '.webp', function (tex) {
        tex.encoding = T.sRGBEncoding;
        texs[k] = tex;
        blurs[k] = makeBlur(tex.image);
        done();
      }, undefined, function () { bad++; done(); });
    });

    var mx = 0;
    var my = 0;
    var cx = 0;
    var cy = 0;
    var time = 0;
    var last = 0;
    var running = false;
    var inView = true;
    function frame(now) {
      if (!running) { return; }
      var dt = last ? Math.min(.05, (now - last) / 1000) : .016;
      last = now;
      time += dt;
      cx += (mx - cx) * .05;
      cy += (my - cy) * .05;
      var hh = hero.offsetHeight || 1;
      var sp = clamp(win.pageYOffset / hh, 0, 1.2);
      for (var i = 0; i < sprites.length; i++) {
        var s = sprites[i];
        var u = s.userData;
        var depth = (u.z + 12) / 18.5;
        var fall = sp * sp * (3 + u.fall * 7) * (.5 + depth);
        s.position.set(
          u.bx + cx * depth * 1.5 + u.side * sp * u.fall * 2.6,
          u.by + Math.sin(time * u.sp + u.ph) * .28 + cy * depth * .9 - fall,
          u.z
        );
        s.material.rotation += u.rs * dt;
      }
      renderer.render(scene, camera);
      raf(frame);
    }
    function sync() {
      var should = !lost && inView && !doc.hidden && sprites.length > 0;
      if (should && !running) { running = true; last = 0; raf(frame); }
      if (!should) { running = false; }
    }
    if (hasIO) {
      new IntersectionObserver(function (en) { inView = en[0].isIntersecting; sync(); }).observe(hero);
    }
    doc.addEventListener('visibilitychange', sync);
    win.addEventListener('resize', function () { if (sprites.length) { layout(); } });
    canvas.addEventListener('webglcontextlost', function (e) {
      e.preventDefault();
      lost = true;
      running = false;
      off();
    });
    if (finePointer) {
      win.addEventListener('pointermove', function (e) {
        mx = (e.clientX / (win.innerWidth || 1) - .5) * 2;
        my = -(e.clientY / (win.innerHeight || 1) - .5) * 2;
      }, { passive: true });
    }
  }

  /* ========== Hero entrance ========== */
  function initHero() {
    var hero = $('.hero');
    if (!hero) { return; }
    raf(function () { raf(function () { hero.classList.add('is-ready'); }); });
  }

  /* ========== Boot ========== */
  function safe(fn) {
    try { fn(); } catch (err) {
      if (win.console && win.console.warn) { win.console.warn('[onhere]', err); }
    }
  }

  function boot() {
    root.classList.add('is-booted');
    safe(initLenis);
    safe(initHeader);
    safe(initAnchors);
    safe(initHero);
    safe(initHeroGL);
    safe(initReveal);
    safe(initCounts);
    safe(initSlot);
    safe(initChart);
    safe(initProfit);
    safe(initCompare);
    safe(initSequences);
    safe(initMarquee);
    safe(initProcess);
    safe(initParallax);
    safe(initTilt);
    safe(initMenu);
    safe(initStore);
    safe(initReviews);
    safe(initVideos);
    safe(initForms);
    safe(initScrollUI);

    $$('img').forEach(function (img) {
      if (!img.complete) { img.addEventListener('load', refreshSoon, { once: true }); }
    });
    if (doc.fonts && doc.fonts.ready) { doc.fonts.ready.then(refreshSoon); }
    win.addEventListener('load', function () {
      if (hasST) { ST.refresh(); }
      queueSweep();
    });
    if (hasST) {
      ST.addEventListener('refresh', queueSweep);
      if (ST.sort) { ST.sort(); }
      ST.refresh();
    }
    queueSweep();
  }

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();

/* 헤더: 내릴 때 숨김, 올릴 때 표시. 방향이 바뀐 지점에서 일정 거리 이상 움직였을 때만 바꾼다 */
(function () {
  var hd = document.querySelector('header.hd');
  if (!hd) { return; }
  var root = document.documentElement;
  var last = window.pageYOffset, ticking = false;
  function update() {
    ticking = false;
    var y = window.pageYOffset;
    var hidden = hd.classList.contains('is-hidden');
    var open = hd.classList.contains('is-open') || root.classList.contains('menu-open');
    if (y <= 400 || open) { hd.classList.remove('is-hidden'); last = y; }
    else if (y > last + 6) { hd.classList.add('is-hidden'); last = y; }
    else if (y < last - 40) { hd.classList.remove('is-hidden'); last = y; }
    else if (hidden ? y > last : y < last) { last = y; }
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
  }, { passive: true });
  hd.addEventListener('focusin', function () { hd.classList.remove('is-hidden'); last = window.pageYOffset; });
})();
