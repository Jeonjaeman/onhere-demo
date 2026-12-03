/* ON HERE · 2-POP */
(function () {
  'use strict';

  var win = window;
  var doc = document;
  var root = doc.documentElement;

  /* Utilities */
  function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function pad3(n) { n = String(n); while (n.length < 3) { n = '0' + n; } return n; }
  function comma(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function media(q) { return !!(win.matchMedia && win.matchMedia(q).matches); }
  function safe(name, fn) {
    try { return fn(); } catch (err) {
      if (win.console && console.warn) { console.warn('[onhere] ' + name + ' skipped', err); }
      return null;
    }
  }
  var raf = function (fn) { return win.requestAnimationFrame(fn); };
  var idle = win.requestIdleCallback
    ? function (fn) { win.requestIdleCallback(fn, { timeout: 1200 }); }
    : function (fn) { setTimeout(fn, 200); };

  var reduced = media('(prefers-reduced-motion: reduce)');
  var finePointer = media('(hover: hover) and (pointer: fine)');
  var hasGsap = typeof win.gsap !== 'undefined';
  var hasST = hasGsap && typeof win.ScrollTrigger !== 'undefined';
  var hasIO = 'IntersectionObserver' in win;
  var gsap = win.gsap;
  var ST = win.ScrollTrigger;
  if (hasST) { gsap.registerPlugin(ST); }

  var vw = win.innerWidth;
  var vh = win.innerHeight;
  var lenis = null;

  /* Scroll and resize hubs */
  var scrollFns = [];
  var resizeFns = [];
  var scrollQueued = false;
  function onScroll(fn) { scrollFns.push(fn); }
  function onResize(fn) { resizeFns.push(fn); }
  function runScroll() {
    scrollQueued = false;
    var y = win.pageYOffset || root.scrollTop || 0;
    for (var i = 0; i < scrollFns.length; i++) { scrollFns[i](y); }
  }
  function requestScroll() {
    if (!scrollQueued) { scrollQueued = true; raf(runScroll); }
  }
  win.addEventListener('scroll', requestScroll, { passive: true });
  var resizeTimer = 0;
  var lastW = vw;
  win.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      vw = win.innerWidth;
      vh = win.innerHeight;
      var widthChanged = vw !== lastW;
      lastW = vw;
      for (var i = 0; i < resizeFns.length; i++) { resizeFns[i](widthChanged); }
      requestScroll();
    }, 150);
  });

  function inView(el, cb, margin) {
    if (!hasIO) { cb(true); return null; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { cb(en.isIntersecting); });
    }, { rootMargin: margin || '0px' });
    io.observe(el);
    return io;
  }

  /* Smooth scroll */
  function initLenis() {
    if (reduced || typeof win.Lenis === 'undefined') { return; }
    lenis = new win.Lenis({ lerp: 0.11, smoothWheel: true });
    lenis.on('scroll', function () {
      if (hasST) { ST.update(); }
      requestScroll();
    });
    if (hasGsap) {
      gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
      gsap.ticker.lagSmoothing(0);
    } else {
      var loop = function (t) { lenis.raf(t); raf(loop); };
      raf(loop);
    }
  }

  function headH() { return parseFloat(getComputedStyle(root).getPropertyValue('--head-h')) || 76; }
  function scrollToTarget(target) {
    if (target === 0) {
      if (lenis) { lenis.scrollTo(0, { duration: 1.4 }); } else { win.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }); }
      return;
    }
    var noOffset = target.id === 'hero' || target.id === 'recipe' || target.id === 'edge';
    var off = noOffset ? 0 : -headH() - 6;
    if (lenis) { lenis.scrollTo(target, { offset: off, duration: 1.4 }); return; }
    var y = target.getBoundingClientRect().top + win.pageYOffset + off;
    win.scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
  }

  /* Header, spy, mobile menu, anchors */
  function initHeader() {
    onScroll(function (y) { root.classList.toggle('is-scrolled', y > 10); });

    var links = $$('.gnb a[data-spy]');
    var sections = links.map(function (a) { return doc.getElementById(a.getAttribute('data-spy')); });
    var current = -2;
    onScroll(function () {
      var line = vh * 0.4;
      var found = -1;
      for (var i = 0; i < sections.length; i++) {
        if (!sections[i]) { continue; }
        var r = sections[i].getBoundingClientRect();
        if (r.top <= line && r.bottom > line) { found = i; }
      }
      if (found === current) { return; }
      current = found;
      links.forEach(function (a, i) {
        a.classList.toggle('is-current', i === found);
        if (i === found) { a.setAttribute('aria-current', 'true'); } else { a.removeAttribute('aria-current'); }
      });
    });

    var burger = $('.burger');
    var mnav = $('#mnav');
    if (burger && mnav) {
      var setMenu = function (open) {
        root.classList.toggle('menu-open', open);
        burger.setAttribute('aria-expanded', String(open));
        burger.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
        mnav.setAttribute('aria-hidden', String(!open));
        if (lenis) { if (open) { lenis.stop(); } else { lenis.start(); } }
        if (open) {
          var first = $('a', mnav);
          if (first) { setTimeout(function () { first.focus({ preventScroll: true }); }, 300); }
        }
      };
      burger.addEventListener('click', function () { setMenu(!root.classList.contains('menu-open')); });
      doc.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && root.classList.contains('menu-open')) { setMenu(false); burger.focus(); }
      });
      $$('a', mnav).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
      onResize(function () { if (vw > 1180 && root.classList.contains('menu-open')) { setMenu(false); } });
    }

    doc.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!a) { return; }
      var id = a.getAttribute('href').slice(1);
      var target = id ? doc.getElementById(id) : null;
      if (!target) { return; }
      e.preventDefault();
      scrollToTarget(target);
      if (win.history && history.replaceState) { history.replaceState(null, '', '#' + id); }
      if (!target.hasAttribute('tabindex')) { target.setAttribute('tabindex', '-1'); }
      target.focus({ preventScroll: true });
    });

    var top = $('.fab--top');
    if (top) {
      top.addEventListener('click', function () {
        scrollToTarget(0);
        var logo = $('.hd__logo');
        if (logo) { logo.focus({ preventScroll: true }); }
      });
    }
  }

  /* Reveal system: class toggle, CSS owns the motion */
  var revealHooks = [];
  function onReveal(el, fn) { revealHooks.push({ el: el, fn: fn }); }
  function fireReveal(el) {
    if (el.classList.contains('is-in')) { return; }
    el.classList.add('is-in');
    for (var i = 0; i < revealHooks.length; i++) {
      if (revealHooks[i].el === el) { safe('reveal hook', revealHooks[i].fn); }
    }
  }
  function initReveals() {
    var groups = [
      ['.board', '.board__cell'],
      ['.cbars', '.cbars__item'],
      ['.menu__grid', '.mcard'],
      ['.bnf-grid', 'li'],
      ['.ctable', 'tbody tr'],
      ['.steps__list', '.stp']
    ];
    groups.forEach(function (g) {
      $$(g[0]).forEach(function (box) {
        $$(g[1], box).forEach(function (child, i) { child.style.setProperty('--i', i); });
      });
    });
    $$('.cbars__bar').forEach(function (bar, i) { bar.style.setProperty('--i', i); });

    var sel = [
      '.sec-head', '.board', '.cbars', '.season__mascot', '.season__big', '.profit__big', '.donut', '.donut__legend',
      '.receipt-wrap', '.game', '.rings', '.loyal__mascot', '.lv', '.menu__grid', '.rv-rows', '.store__deck',
      '.pt__hero-badge', '.pt__owner', '.pt__quote', '.bnf-grid', '.cost__box', '.ctable', '.steps__list', '.form-card'
    ].join(',');
    var els = $$(sel);
    if (!hasIO || reduced) {
      els.forEach(function (el) { fireReveal(el); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting || en.boundingClientRect.bottom < 0) {
          fireReveal(en.target);
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* Number count-up */
  function animateNumber(el, from, to, dur, format, done) {
    if (reduced || !dur) { el.textContent = format(to); if (done) { done(); } return; }
    var start = 0;
    function tick(now) {
      if (!start) { start = now; }
      var t = clamp((now - start) / dur, 0, 1);
      el.textContent = format(lerp(from, to, easeOut(t)));
      if (t < 1) { raf(tick); } else if (done) { done(); }
    }
    raf(tick);
  }
  function initCounts() {
    var els = $$('[data-count]');
    els.forEach(function (el) {
      var target = parseFloat(el.getAttribute('data-count'));
      if (isNaN(target)) { return; }
      var finalText = el.textContent;
      el.setAttribute('aria-label', finalText);
      var run = function () {
        animateNumber(el, 0, target, target > 1000 ? 1800 : 1400, function (v) { return comma(v); }, function () { el.textContent = finalText; });
      };
      if (!hasIO || reduced) { return; }
      el.textContent = '0';
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting || en.boundingClientRect.bottom < 0) { io.unobserve(el); run(); }
        });
      }, { rootMargin: '0px 0px -8% 0px' });
      io.observe(el);
    });
  }

  /* Slot reels for the score board */
  function initSlots() {
    var board = $('.board');
    var slots = $$('.slot[data-slot]');
    if (!slots.length) { return; }
    var reelIndex = 0;
    slots.forEach(function (slot) {
      var text = slot.getAttribute('data-slot');
      slot.setAttribute('aria-label', text);
      slot.textContent = '';
      text.split('').forEach(function (ch) {
        if (/\d/.test(ch)) {
          var reel = doc.createElement('span');
          reel.className = 'slot__reel';
          reel.setAttribute('aria-hidden', 'true');
          var strip = doc.createElement('span');
          strip.className = 'slot__strip';
          strip.style.setProperty('--i', reelIndex++ % 5);
          for (var k = 0; k < 20; k++) {
            var d = doc.createElement('span');
            d.textContent = String(k % 10);
            strip.appendChild(d);
          }
          strip.setAttribute('data-to', String(10 + parseInt(ch, 10)));
          reel.appendChild(strip);
          slot.appendChild(reel);
        } else {
          var sep = doc.createElement('span');
          sep.className = 'slot__sep';
          sep.setAttribute('aria-hidden', 'true');
          sep.textContent = ch;
          slot.appendChild(sep);
        }
      });
    });
    function roll() {
      $$('.slot__strip').forEach(function (strip) {
        strip.style.transform = 'translateY(-' + strip.getAttribute('data-to') + 'em)';
      });
    }
    if (board) { onReveal(board, roll); }
    if (board && board.classList.contains('is-in')) { roll(); }
  }

  /* Marquees: duplicate until the loop is seamless */
  function fillTrack(track, speed, cloneItems) {
    var items = Array.prototype.slice.call(track.children);
    if (!items.length) { return; }
    var guard = 0;
    while (track.scrollWidth < vw * 1.15 && guard < 8) {
      items.forEach(function (it) { track.appendChild(cloneItems(it)); });
      guard++;
    }
    var set = Array.prototype.slice.call(track.children);
    set.forEach(function (it) { track.appendChild(cloneItems(it)); });
    var half = track.scrollWidth / 2;
    track.style.setProperty('--dur', Math.max(12, half / speed).toFixed(1) + 's');
  }
  function initMarquees() {
    if (reduced) { return; }
    $$('.marquee__track').forEach(function (track) {
      fillTrack(track, 90, function (it) { return it.cloneNode(true); });
    });
    $$('.rv-track').forEach(function (track) {
      fillTrack(track, 45, function (it) {
        var c = it.cloneNode(true);
        c.setAttribute('aria-hidden', 'true');
        $$('img', c).forEach(function (img) { img.alt = ''; });
        return c;
      });
    });
  }

  /* Hero: split title, staged entrance, pointer and scroll parallax */
  function initHero() {
    var hero = $('#hero');
    if (!hero) { return; }
    var title = $('.hero__title', hero);
    var n = 0;
    $$('[data-split]', hero).forEach(function (el) {
      var text = el.textContent;
      el.setAttribute('aria-hidden', 'true');
      el.textContent = '';
      text.split('').forEach(function (ch) {
        var s = doc.createElement('span');
        s.className = 'ch';
        s.textContent = ch === ' ' ? ' ' : ch;
        s.style.setProperty('--i', n);
        s.style.setProperty('--rot', ((n % 2 ? 1 : -1) * (6 + (n * 7) % 10)) + 'deg');
        n++;
        el.appendChild(s);
      });
    });
    if (title && !title.querySelector('.sr')) {
      var sr = doc.createElement('span');
      sr.className = 'sr';
      sr.textContent = '365일 지속 가능한 매출';
      title.appendChild(sr);
    }
    raf(function () {
      raf(function () {
        if (title) { title.classList.add('is-in'); }
        hero.classList.add('is-ready');
      });
    });

    var items = $$('[data-depth]', hero);
    if (reduced || !items.length) { return; }
    var mx = 0;
    var my = 0;
    var cx = 0;
    var cy = 0;
    var sy = 0;
    var running = false;
    var visible = true;
    function frame() {
      if (!visible) { running = false; return; }
      cx += (mx - cx) * 0.07;
      cy += (my - cy) * 0.07;
      for (var i = 0; i < items.length; i++) {
        var d = parseFloat(items[i].getAttribute('data-depth')) || 0;
        var x = cx * d * 34;
        var y = cy * d * 34 - sy * d * 0.22;
        items[i].style.translate = x.toFixed(1) + 'px ' + y.toFixed(1) + 'px';
      }
      raf(frame);
    }
    function kick() { if (!running && visible) { running = true; raf(frame); } }
    if (finePointer) {
      hero.addEventListener('pointermove', function (e) {
        mx = (e.clientX / vw - 0.5) * 2;
        my = (e.clientY / vh - 0.5) * 2;
        kick();
      });
      hero.addEventListener('pointerleave', function () { mx = 0; my = 0; });
    }
    onScroll(function (y) { sy = y; kick(); });
    inView(hero, function (v) { visible = v; kick(); });
    kick();
  }

  /* Generic scroll parallax on decorative pieces */
  function initParallax() {
    if (reduced) { return; }
    var list = [
      ['.season__mascot', 0.12],
      ['.cost__mascot', 0.1],
      ['.pt__hero-badge', 0.14],
      ['.contact__video', -0.1],
      ['.lv-end', -0.08],
      ['.loyal__mascot', 0.08]
    ];
    var items = [];
    list.forEach(function (p) {
      $$(p[0]).forEach(function (el) {
        var it = { el: el, s: p[1], on: true };
        items.push(it);
        inView(el, function (v) { it.on = v; }, '20% 0px');
      });
    });
    onScroll(function () {
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        if (!it.on) { continue; }
        var r = it.el.getBoundingClientRect();
        var c = (r.top + r.height / 2 - vh / 2);
        it.el.style.translate = '0 ' + (c * it.s).toFixed(1) + 'px';
      }
    });
    requestScroll();
  }

  /* Pointer tilt */
  function initTilt() {
    if (!finePointer || reduced) { return; }
    $$('.tilt').forEach(function (el) {
      var max = el.classList.contains('lv') ? 4 : 9;
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty('--rx', (-py * max).toFixed(2) + 'deg');
        el.style.setProperty('--ry', (px * max).toFixed(2) + 'deg');
      });
      el.addEventListener('pointerleave', function () {
        el.style.setProperty('--rx', '0deg');
        el.style.setProperty('--ry', '0deg');
      });
    });
  }

  /* Season: three.js 3D bar chart */
  var SALES = [51791400, 51243880, 54946640, 51569800, 58247580, 62098260, 60282420, 54560320, 60407620];
  function webglOK() {
    try {
      var c = doc.createElement('canvas');
      return !!(win.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
    } catch (err) { return false; }
  }
  function initSeason() {
    var section = $('#season');
    var stage = $('.season__stage');
    var canvas = $('.season__canvas');
    var labelBox = $('.season__labels');
    var T = win.THREE;
    if (!section || !stage || !canvas || !labelBox) { return; }
    var small = vw < 768;
    var lowEnd = small && (((navigator.hardwareConcurrency || 8) <= 4) || ((navigator.deviceMemory || 8) <= 2));
    if (!T || lowEnd || !webglOK()) { return; }

    var renderer;
    try {
      renderer = new T.WebGLRenderer({ canvas: canvas, antialias: !small, alpha: true, powerPreference: 'high-performance' });
    } catch (err) { renderer = null; }
    if (!renderer) { return; }
    root.classList.add('has-3d');
    renderer.setClearColor(0x000000, 0);
    var shadows = !small;
    renderer.shadowMap.enabled = shadows;
    renderer.shadowMap.type = T.PCFSoftShadowMap;

    var scene = new T.Scene();
    scene.fog = new T.Fog(0x070707, 26, 48);
    var camera = new T.PerspectiveCamera(32, 1, 0.1, 100);

    scene.add(new T.AmbientLight(0xffffff, 0.55));
    var sun = new T.DirectionalLight(0xffffff, 0.95);
    sun.position.set(6, 12, 8);
    if (shadows) {
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.camera.left = -10;
      sun.shadow.camera.right = 10;
      sun.shadow.camera.top = 10;
      sun.shadow.camera.bottom = -10;
      sun.shadow.bias = -0.002;
    }
    scene.add(sun);
    var rim = new T.PointLight(0xff66b3, 0.9, 30);
    rim.position.set(-8, 4, 5);
    scene.add(rim);

    var grid = new T.GridHelper(24, 24, 0x3ddc84, 0x24402f);
    grid.material.transparent = true;
    grid.material.opacity = 0.55;
    scene.add(grid);
    var floor = new T.Mesh(new T.PlaneGeometry(40, 40), new T.ShadowMaterial({ opacity: 0.45 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0.001;
    floor.receiveShadow = true;
    scene.add(floor);

    var MAXH = 6;
    var maxV = Math.max.apply(null, SALES);
    var GAP = 1.55;
    var boxGeo = new T.BoxGeometry(0.95, 1, 0.95);
    boxGeo.translate(0, 0.5, 0);
    var edgeGeo = new T.EdgesGeometry(boxGeo);
    var outlineGeo = new T.BoxGeometry(1.13, 1.035, 1.13);
    outlineGeo.translate(0, 0.5, 0);
    var edgeMat = new T.LineBasicMaterial({ color: 0x0b0b0b });
    var outlineMat = new T.MeshBasicMaterial({ color: 0xff66b3, side: T.BackSide });

    var bars = [];
    var meshes = [];
    SALES.forEach(function (v, i) {
      var winter = i < 2;
      var group = new T.Group();
      group.position.x = (i - (SALES.length - 1) / 2) * GAP;
      var mat = new T.MeshStandardMaterial({ color: 0x3ddc84, roughness: 0.42, metalness: 0.05, emissive: 0x3ddc84, emissiveIntensity: 0 });
      var mesh = new T.Mesh(boxGeo, mat);
      mesh.castShadow = shadows;
      mesh.userData.index = i;
      group.add(mesh);
      group.add(new T.LineSegments(edgeGeo, edgeMat));
      if (winter) { group.add(new T.Mesh(outlineGeo, outlineMat)); }
      group.scale.set(1, 0.001, 1);
      scene.add(group);
      meshes.push(mesh);
      bars.push({ group: group, mesh: mesh, h: v / maxV * MAXH, grow: 0, hot: 0, winter: winter, value: v, sprite: null });
    });

    /* Bowl sprites ride on top of the bars */
    var bowlFiles = ['m_bulgogi', 'm_salmon', 'm_spicypork', 'm_chicken', 'm_tofu', 'm_pasta', 'm_yogurt'];
    var spriteIdx = small ? [0, 1, 5] : [0, 1, 2, 3, 4, 5, 6, 7, 8];
    var loader = new T.TextureLoader();
    var texCache = {};
    spriteIdx.forEach(function (i) {
      var file = bowlFiles[i % bowlFiles.length];
      var mat = new T.SpriteMaterial({ transparent: true, opacity: 0, depthWrite: false });
      var sprite = new T.Sprite(mat);
      sprite.scale.set(1.25, 1.25, 1);
      sprite.visible = false;
      scene.add(sprite);
      bars[i].sprite = sprite;
      var apply = function (tex) { mat.map = tex; mat.needsUpdate = true; sprite.visible = true; render(); };
      if (texCache[file]) { texCache[file].then(apply); return; }
      texCache[file] = new Promise(function (resolve) {
        loader.load('../assets/gen/' + file + '.webp', function (tex) {
          tex.anisotropy = 4;
          resolve(tex);
        }, undefined, function () { return null; });
      });
      texCache[file].then(apply);
    });

    /* HTML labels projected from 3D */
    var labels = bars.map(function (b, i) {
      var el = doc.createElement('div');
      el.className = 's3-label' + (b.winter ? ' is-winter' : '');
      var val = doc.createElement('span');
      val.className = 's3-label__val';
      val.textContent = comma(Math.floor(b.value / 10000)) + '만';
      var full = doc.createElement('span');
      full.className = 's3-label__full';
      full.textContent = comma(b.value) + '원';
      el.appendChild(val);
      el.appendChild(full);
      labelBox.appendChild(el);
      var m = doc.createElement('div');
      m.className = 's3-month' + (b.winter ? ' is-winter' : '');
      m.textContent = (i + 1) + '월';
      labelBox.appendChild(m);
      return { el: el, month: m };
    });

    var W = 1;
    var H = 1;
    function size() {
      W = stage.clientWidth || 1;
      H = stage.clientHeight || 1;
      renderer.setPixelRatio(Math.min(win.devicePixelRatio || 1, 1.5));
      renderer.setSize(W, H, false);
      camera.aspect = W / H;
      camera.updateProjectionMatrix();
      render();
    }

    var orbit = 0;
    var orbitTarget = 0;
    var mx = 0;
    var cmx = 0;
    var hovered = -1;
    var vec = new T.Vector3();
    function placeCamera() {
      var aspect = camera.aspect;
      var R = 19 * Math.max(1, 1.55 / aspect);
      var th = lerp(-0.5, 0.5, orbit) + cmx * 0.08;
      camera.position.set(Math.sin(th) * R, 6.6 + (aspect < 1 ? 3 : 0), Math.cos(th) * R);
      camera.lookAt(0, aspect < 1 ? 2.2 : 2.7, 0);
    }
    function updateLabels() {
      for (var i = 0; i < bars.length; i++) {
        var b = bars[i];
        var top = b.h * b.grow;
        vec.set(b.group.position.x, top + 0.25, 0).project(camera);
        var x = (vec.x * 0.5 + 0.5) * W;
        var y = (-vec.y * 0.5 + 0.5) * H;
        labels[i].el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-100%)';
        vec.set(b.group.position.x, 0, 0.9).project(camera);
        x = (vec.x * 0.5 + 0.5) * W;
        y = (-vec.y * 0.5 + 0.5) * H;
        labels[i].month.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,0)';
        labels[i].el.classList.toggle('is-on', b.grow > 0.6);
        labels[i].el.classList.toggle('is-hot', i === hovered);
      }
    }
    var clock = 0;
    function render() {
      placeCamera();
      for (var i = 0; i < bars.length; i++) {
        var b = bars[i];
        b.hot += ((i === hovered ? 1 : 0) - b.hot) * 0.18;
        var wide = 1 + b.hot * 0.1;
        b.group.scale.set(wide, Math.max(0.001, b.h * b.grow), wide);
        b.mesh.material.emissiveIntensity = b.hot * 0.55;
        if (b.sprite) {
          b.sprite.position.set(b.group.position.x, b.h * b.grow + 0.85 + Math.sin(clock * 2 + i) * 0.12, 0);
          b.sprite.material.opacity = clamp((b.grow - 0.85) / 0.15, 0, 1);
          b.sprite.material.rotation = Math.sin(clock * 1.3 + i) * 0.25;
        }
      }
      renderer.render(scene, camera);
      updateLabels();
    }

    var running = false;
    var visible = false;
    var lost = false;
    var last = 0;
    function frame(now) {
      if (!running) { return; }
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;
      clock += dt;
      orbit += (orbitTarget - orbit) * 0.08;
      cmx += (mx - cmx) * 0.06;
      render();
      raf(frame);
    }
    function sync() {
      var should = !reduced && !lost && visible && !doc.hidden;
      if (should && !running) { running = true; last = 0; raf(frame); }
      if (!should) { running = false; }
    }
    inView(stage, function (v) { visible = v; sync(); }, '10% 0px');
    doc.addEventListener('visibilitychange', sync);

    function pick(e) {
      var r = canvas.getBoundingClientRect();
      var ndc = new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      var ray = new T.Raycaster();
      ray.setFromCamera(ndc, camera);
      var hit = ray.intersectObjects(meshes, false);
      hovered = hit.length ? hit[0].object.userData.index : -1;
      if (reduced) { render(); }
    }
    canvas.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'mouse') {
        var r = canvas.getBoundingClientRect();
        mx = ((e.clientX - r.left) / r.width - 0.5) * 2;
        pick(e);
      }
    });
    canvas.addEventListener('pointerdown', pick);
    canvas.addEventListener('pointerleave', function () { hovered = -1; mx = 0; if (reduced) { render(); } });

    function rise() {
      if (reduced || !hasGsap) {
        bars.forEach(function (b) { b.grow = 1; });
        render();
        return;
      }
      bars.forEach(function (b, i) {
        gsap.to(b, { grow: 1, duration: 1.15, delay: 0.1 + i * 0.09, ease: 'back.out(1.8)', onUpdate: function () { if (!running) { render(); } } });
      });
    }
    if (hasST && !reduced) {
      ST.create({ trigger: stage, start: 'top 78%', once: true, onEnter: rise });
      ST.create({
        trigger: section, start: 'top bottom', end: 'bottom top',
        onUpdate: function (self) { orbitTarget = self.progress; }
      });
    } else if (hasIO && !reduced) {
      var io = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) { io.disconnect(); rise(); }
      }, { rootMargin: '0px 0px -20% 0px' });
      io.observe(stage);
    } else {
      orbit = orbitTarget = 0.5;
      rise();
    }

    canvas.addEventListener('webglcontextlost', function (e) {
      e.preventDefault();
      lost = true;
      running = false;
      root.classList.remove('has-3d');
      var cb = $('.cbars');
      if (cb) { cb.classList.add('is-in'); }
    });

    size();
    onResize(size);
  }

  /* Profit donut */
  function initDonut() {
    var donut = $('.donut');
    var g = $('.donut__segs');
    if (!donut || !g) { return; }
    var NS = 'http://www.w3.org/2000/svg';
    var parts = [
      ['순이익', 46, '#0B0B0B', true],
      ['매출원가', 25, '#FFE94A'],
      ['인건비', 10, '#FFFFFF'],
      ['배달수수료', 9, '#FF66B3'],
      ['임대료', 5, '#1F8F52'],
      ['카드수수료', 3, '#B9F5D0'],
      ['로열티', 2, '#8A8A8A']
    ];
    var C = 2 * Math.PI * 80;
    var acc = 0;
    var segs = parts.map(function (p, i) {
      var c = doc.createElementNS(NS, 'circle');
      c.setAttribute('cx', '100');
      c.setAttribute('cy', '100');
      c.setAttribute('r', '80');
      c.setAttribute('class', 'donut__seg' + (p[3] ? ' is-net' : ''));
      c.setAttribute('stroke', p[2]);
      c.setAttribute('transform', 'rotate(' + (acc / 100 * 360).toFixed(2) + ' 100 100)');
      c.style.transitionDelay = (i * 0.12) + 's';
      var t = doc.createElementNS(NS, 'title');
      t.textContent = p[0] + ' ' + p[1] + '%';
      c.appendChild(t);
      var len = Math.max(0.5, p[1] / 100 * C - 2.5);
      c.setAttribute('data-len', len.toFixed(2));
      c.style.strokeDasharray = '0 ' + C.toFixed(2);
      g.appendChild(c);
      acc += p[1];
      return c;
    });
    function draw() {
      segs.forEach(function (c) { c.style.strokeDasharray = c.getAttribute('data-len') + ' ' + C.toFixed(2); });
    }
    onReveal(donut, draw);
    if (donut.classList.contains('is-in')) { draw(); }
  }

  /* Level up game: before and after */
  function initLevelUp() {
    var game = $('.game');
    var list = $('.stats');
    if (!game || !list) { return; }
    var stats = $$('.stat', list);
    var btns = $$('.game__btn', game);
    var confettiBox = $('.confetti', game);
    var state = 'after';
    stats.forEach(function (s) {
      var max = parseFloat(s.getAttribute('data-max'));
      var before = parseFloat(s.getAttribute('data-before'));
      s.style.setProperty('--g', (before / max).toFixed(4));
      s.__cur = parseFloat(s.getAttribute('data-after'));
    });
    function setState(next, animate) {
      state = next;
      list.setAttribute('data-state', next);
      btns.forEach(function (b) {
        var on = b.getAttribute('data-state') === next;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-pressed', String(on));
      });
      stats.forEach(function (s) {
        var max = parseFloat(s.getAttribute('data-max'));
        var to = parseFloat(s.getAttribute('data-' + next));
        var kind = s.getAttribute('data-fmt');
        var b = $('.stat__val b', s);
        s.style.setProperty('--w', (to / max).toFixed(4));
        var from = s.__cur;
        s.__cur = to;
        var format = function (v) {
          if (kind === 'pct') { return Math.abs(v - 23.8) < 0.005 ? '23.80' : (Math.abs(v - Math.round(v)) < 0.005 ? String(Math.round(v)) : v.toFixed(2)); }
          return comma(v);
        };
        animateNumber(b, from, to, animate ? 1100 : 0, format);
      });
    }
    function burst() {
      if (reduced || !confettiBox || !confettiBox.animate) { return; }
      var colors = ['#3DDC84', '#FFE94A', '#FFFFFF', '#FF66B3', '#0B0B0B'];
      for (var i = 0; i < 34; i++) {
        var p = doc.createElement('i');
        p.style.background = colors[i % colors.length];
        if (i % 3 === 0) { p.style.borderRadius = '50%'; p.style.width = '12px'; p.style.height = '12px'; }
        confettiBox.appendChild(p);
        var ang = Math.random() * Math.PI * 2;
        var dist = 110 + Math.random() * 170;
        var dx = Math.cos(ang) * dist;
        var dy = Math.sin(ang) * dist - 60;
        var rot = (Math.random() * 720 - 360).toFixed(0);
        var anim = p.animate([
          { transform: 'translate(-50%,-50%) scale(.4) rotate(0deg)', opacity: 1 },
          { transform: 'translate(' + (dx * 0.8).toFixed(0) + 'px,' + dy.toFixed(0) + 'px) scale(1) rotate(' + (rot / 2) + 'deg)', opacity: 1, offset: 0.55 },
          { transform: 'translate(' + dx.toFixed(0) + 'px,' + (dy + 160).toFixed(0) + 'px) scale(.9) rotate(' + rot + 'deg)', opacity: 0 }
        ], { duration: 1300 + Math.random() * 700, easing: 'cubic-bezier(.2,.7,.3,1)' });
        anim.onfinish = (function (el) { return function () { if (el.parentNode) { el.parentNode.removeChild(el); } }; })(p);
      }
    }
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        var next = b.getAttribute('data-state');
        if (next === state) { if (next === 'after') { burst(); } return; }
        setState(next, true);
        if (next === 'after') { setTimeout(burst, 450); }
      });
    });
    if (reduced || !hasIO) { setState('after', false); return; }
    setState('before', false);
    onReveal(game, function () {
      setTimeout(function () { setState('after', true); setTimeout(burst, 700); }, 900);
    });
  }

  /* Edge: horizontal pinned track */
  function initEdge() {
    var edge = $('#edge');
    var pin = $('.edge__pin');
    var track = $('.edge__track');
    var bar = $('.edge__progress');
    if (!edge || !pin || !track || !hasST || reduced || !gsap.matchMedia) { return; }
    var mm = gsap.matchMedia();
    mm.add('(min-width: 901px)', function () {
      edge.classList.add('is-hpin');
      var dist = function () { return Math.max(0, track.scrollWidth - win.innerWidth); };
      var tw = gsap.to(track, {
        x: function () { return -dist(); },
        ease: 'none',
        scrollTrigger: {
          trigger: pin,
          pin: true,
          start: 'top top',
          end: function () { return '+=' + dist(); },
          scrub: 0.8,
          invalidateOnRefresh: true,
          onUpdate: function (self) { if (bar) { bar.style.setProperty('--ep', self.progress.toFixed(3)); } }
        }
      });
      return function () {
        edge.classList.remove('is-hpin');
        if (tw.scrollTrigger) { tw.scrollTrigger.kill(); }
        tw.kill();
        gsap.set(track, { clearProps: 'transform' });
      };
    });
  }

  /* Recipe: frame sequence on a pinned canvas */
  function initRecipe() {
    var section = $('#recipe');
    var pin = $('.recipe__pin');
    var canvas = $('.recipe__canvas');
    var steps = $$('.rstep');
    var final = $('.recipe__final');
    var bar = $('.recipe__bar');
    if (!section || !pin || !canvas) { return; }
    if (reduced || !hasST) {
      steps.forEach(function (s) { s.classList.add('is-done'); });
      return;
    }
    var ctx = canvas.getContext && canvas.getContext('2d', { alpha: false });
    if (!ctx) { return; }

    var N = 81;
    var prefix = vw < 768 ? 'm_' : 'f_';
    var imgs = [];
    var ok = [];
    var started = false;
    var failed = false;
    var cur = 0;
    var shown = -1;

    function src(i) { return '../assets/frames/' + prefix + pad3(i + 1) + '.webp'; }
    function load(i) {
      if (imgs[i]) { return; }
      var img = new Image();
      img.decoding = 'async';
      imgs[i] = img;
      img.onload = function () {
        ok[i] = true;
        if (i === 0 && !failed) { root.classList.add('has-frames'); size(); }
        if (Math.abs(i - cur) < 2) { draw(true); }
      };
      img.onerror = function () { if (i === 0) { failed = true; root.classList.remove('has-frames'); } };
      img.src = src(i);
    }
    function loadRest() {
      if (started) { return; }
      started = true;
      var next = 1;
      var active = 0;
      var pump = function () {
        while (active < 4 && next < N) {
          var i = next++;
          if (imgs[i]) { continue; }
          active++;
          load(i);
          var img = imgs[i];
          var settle = function () { active--; pump(); };
          img.addEventListener('load', settle, { once: true });
          img.addEventListener('error', settle, { once: true });
        }
      };
      idle(pump);
    }
    function nearest(i) {
      if (ok[i]) { return i; }
      for (var d = 1; d < N; d++) {
        if (i - d >= 0 && ok[i - d]) { return i - d; }
        if (i + d < N && ok[i + d]) { return i + d; }
      }
      return -1;
    }
    function size() {
      var dpr = Math.min(win.devicePixelRatio || 1, 2);
      var w = canvas.clientWidth || vw;
      var h = canvas.clientHeight || vh;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.imageSmoothingQuality = 'high';
      draw(true);
    }
    function draw(force) {
      var idx = nearest(cur);
      if (idx < 0 || (!force && idx === shown)) { return; }
      var img = imgs[idx];
      if (!img || !img.naturalWidth) { return; }
      var Wc = canvas.width;
      var Hc = canvas.height;
      var s = Math.max(Wc / img.naturalWidth, Hc / img.naturalHeight);
      var dw = img.naturalWidth * s;
      var dh = img.naturalHeight * s;
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, Wc, Hc);
      ctx.drawImage(img, (Wc - dw) / 2, (Hc - dh) / 2, dw, dh);
      shown = idx;
    }
    var RANGES = [0, 0.3, 0.6, 0.82];
    var stepNow = -1;
    function ui(p) {
      var s = 0;
      for (var k = 0; k < RANGES.length; k++) { if (p >= RANGES[k]) { s = k; } }
      if (s !== stepNow) {
        stepNow = s;
        steps.forEach(function (el, i) {
          el.classList.toggle('is-on', i === s);
          el.classList.toggle('is-done', i < s);
        });
      }
      if (final) { final.classList.toggle('is-on', p > 0.9); }
      if (bar) { bar.style.setProperty('--rp', p.toFixed(4)); }
    }

    load(0);
    onResize(function () { if (root.classList.contains('has-frames')) { size(); } });

    ST.create({
      trigger: pin,
      pin: true,
      start: 'top top',
      end: function () { return '+=' + Math.round(win.innerHeight * 2.8); },
      scrub: 0.4,
      invalidateOnRefresh: true,
      onUpdate: function (self) {
        var p = self.progress;
        cur = Math.round(p * (N - 1));
        draw(false);
        ui(p);
      }
    });
    ST.create({ trigger: section, start: 'top 300%', once: true, onEnter: loadRest });
    win.addEventListener('load', function () { setTimeout(loadRest, 1500); });
    ui(0);
  }

  /* Tabs (store and cost) */
  function initTabs(onChange) {
    $$('.tabs[role="tablist"]').forEach(function (list) {
      var tabs = $$('[role="tab"]', list);
      function select(tab, focus) {
        tabs.forEach(function (t) {
          var on = t === tab;
          t.classList.toggle('is-on', on);
          t.setAttribute('aria-selected', String(on));
          t.setAttribute('tabindex', on ? '0' : '-1');
          var panel = doc.getElementById(t.getAttribute('aria-controls'));
          if (panel) { panel.hidden = !on; }
        });
        if (focus) { tab.focus(); }
        if (onChange) { onChange(list, tab); }
        if (hasST) { ST.refresh(); }
      }
      tabs.forEach(function (t, i) {
        t.addEventListener('click', function () { select(t, false); });
        t.addEventListener('keydown', function (e) {
          var k = e.key;
          var n = -1;
          if (k === 'ArrowRight') { n = (i + 1) % tabs.length; }
          if (k === 'ArrowLeft') { n = (i - 1 + tabs.length) % tabs.length; }
          if (k === 'Home') { n = 0; }
          if (k === 'End') { n = tabs.length - 1; }
          if (n > -1) { e.preventDefault(); select(tabs[n], true); }
        });
      });
    });
  }

  /* Store: card deck swipers */
  var decks = [];
  function initStore() {
    var panels = $$('.store__deck .deck');
    if (!panels.length) { return; }
    var prev = $('.deck__prev');
    var next = $('.deck__next');
    if (typeof win.Swiper === 'undefined') {
      root.classList.add('no-swiper');
      return;
    }
    panels.forEach(function (panel) {
      var el = $('.deck__swiper', panel);
      var sw = new win.Swiper(el, {
        effect: 'cards',
        grabCursor: true,
        speed: reduced ? 0 : 500,
        cardsEffect: { perSlideOffset: 9, perSlideRotate: 3, rotate: true, slideShadows: false },
        keyboard: { enabled: true, onlyInViewport: true },
        a11y: { enabled: true, prevSlideMessage: '이전 사진', nextSlideMessage: '다음 사진', slideLabelMessage: '{{index}} / {{slidesLength}}' },
        observer: true,
        observeParents: true
      });
      decks.push({ panel: panel, sw: sw });
    });
    function active() {
      for (var i = 0; i < decks.length; i++) { if (!decks[i].panel.hidden) { return decks[i].sw; } }
      return null;
    }
    if (prev) { prev.addEventListener('click', function () { var s = active(); if (s) { s.slidePrev(); } }); }
    if (next) { next.addEventListener('click', function () { var s = active(); if (s) { s.slideNext(); } }); }
  }
  function onTabChange(list) {
    if (!list.classList.contains('store__tabs')) { return; }
    decks.forEach(function (d) { if (!d.panel.hidden) { d.sw.update(); } });
    syncVideos();
  }

  /* Videos: play only while visible */
  var videos = [];
  function syncVideos() {
    videos.forEach(function (v) {
      var hiddenPanel = v.el.closest('[hidden]');
      var should = !reduced && v.on && !hiddenPanel && !doc.hidden;
      if (should && v.el.paused) {
        var p = v.el.play();
        if (p && p.catch) { p.catch(function () { return null; }); }
      } else if (!should && !v.el.paused) {
        v.el.pause();
      }
    });
  }
  function initVideos() {
    $$('video.vid').forEach(function (el) {
      if (reduced) {
        el.removeAttribute('autoplay');
        el.pause();
        el.setAttribute('controls', '');
      }
      var v = { el: el, on: false };
      videos.push(v);
      inView(el, function (on) { v.on = on; syncVideos(); }, '10% 0px');
    });
    doc.addEventListener('visibilitychange', syncVideos);
  }

  /* PT road: mascot walks the dotted path */
  function initRoad() {
    var road = $('.road');
    var walker = $('.road__walker');
    var cards = $$('.rd', road || doc);
    if (!road || !walker) { return; }
    var marks = [0.1, 0.47, 0.84];
    var p = 0;
    function activePath() {
      var svgs = $$('.road__svg', road);
      for (var i = 0; i < svgs.length; i++) {
        if (svgs[i].getBoundingClientRect().width > 0) { return { svg: svgs[i], path: $('.road__line', svgs[i]) }; }
      }
      return null;
    }
    function place() {
      road.style.setProperty('--rp', p.toFixed(4));
      cards.forEach(function (c, i) { c.classList.toggle('is-on', p >= marks[i]); });
      var a = activePath();
      if (!a || !a.path || !a.path.getTotalLength) { return; }
      var len = a.path.getTotalLength();
      var pt = a.path.getPointAtLength(clamp(p, 0, 1) * len);
      var vb = a.svg.viewBox.baseVal;
      var sr = a.svg.getBoundingClientRect();
      var rr = road.getBoundingClientRect();
      var x = sr.left - rr.left + (pt.x - vb.x) / vb.width * sr.width;
      var y = sr.top - rr.top + (pt.y - vb.y) / vb.height * sr.height;
      walker.style.left = x.toFixed(1) + 'px';
      walker.style.top = y.toFixed(1) + 'px';
      walker.style.transform = p > 0.995 ? 'rotate(-6deg) scale(1.08)' : '';
    }
    onResize(place);
    if (reduced || !hasST) {
      p = 1;
      place();
      return;
    }
    ST.create({
      trigger: road,
      start: 'top 72%',
      end: 'bottom 55%',
      scrub: 0.6,
      onUpdate: function (self) { p = self.progress; place(); },
      onRefresh: function (self) { p = self.progress; place(); }
    });
    place();
  }

  /* Benefits: flip cards */
  function initBenefits() {
    $$('.bnf').forEach(function (b) {
      b.addEventListener('click', function () {
        var on = !b.classList.contains('is-flipped');
        b.classList.toggle('is-flipped', on);
        b.setAttribute('aria-pressed', String(on));
      });
    });
  }

  /* Forms */
  function digits(v) { return String(v || '').replace(/\D/g, ''); }
  function formatPhone(v) {
    var d = digits(v).slice(0, 11);
    if (d.length < 4) { return d; }
    if (d.length < 8) { return d.slice(0, 3) + '-' + d.slice(3); }
    if (d.length === 10) { return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6); }
    return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
  }
  function phoneOK(v) { return /^01[016789]\d{7,8}$/.test(digits(v)); }
  function nameMsg(v) {
    v = String(v || '').trim();
    if (!v) { return '이름을 입력해 주세요.'; }
    if (v.length < 2) { return '이름을 2자 이상 입력해 주세요.'; }
    return '';
  }
  function phoneMsg(v) {
    if (!digits(v)) { return '전화번호를 입력해 주세요.'; }
    if (!phoneOK(v)) { return '휴대폰 번호를 정확히 입력해 주세요. 예) 010-1234-5678'; }
    return '';
  }
  function bindPhone(input) {
    input.addEventListener('input', function () {
      var pos = input.value.length;
      input.value = formatPhone(input.value);
      if (doc.activeElement === input && input.setSelectionRange && pos >= input.value.length - 1) {
        input.setSelectionRange(input.value.length, input.value.length);
      }
    });
  }
  function initForm() {
    var form = $('#inquiry');
    var done = $('.form-done');
    if (!form) { return; }
    var fields = {
      name: { input: $('#f-name'), check: function (el) { return nameMsg(el.value); } },
      region: { input: $('#f-region'), check: function (el) { return el.value ? '' : '희망 지역을 선택해 주세요.'; } },
      phone: { input: $('#f-phone'), check: function (el) { return phoneMsg(el.value); } },
      agree: { input: $('#f-agree'), check: function (el) { return el.checked ? '' : '개인정보 수집 및 이용에 동의해 주세요.'; } }
    };
    bindPhone(fields.phone.input);
    function validate(key) {
      var f = fields[key];
      var msg = f.check(f.input);
      var wrap = f.input.closest('.field');
      var err = doc.getElementById(f.input.id + '-err');
      if (wrap) {
        wrap.classList.remove('is-error');
        if (msg) { void wrap.offsetWidth; wrap.classList.add('is-error'); }
      }
      if (err) { err.textContent = msg; }
      if (msg) { f.input.setAttribute('aria-invalid', 'true'); } else { f.input.removeAttribute('aria-invalid'); }
      return !msg;
    }
    Object.keys(fields).forEach(function (key) {
      var el = fields[key].input;
      var touched = false;
      el.addEventListener('blur', function () { if (key !== 'agree' && el.value) { touched = true; validate(key); } });
      el.addEventListener('input', function () { if (touched) { validate(key); } });
      el.addEventListener('change', function () { if (key === 'agree' || key === 'region') { touched = true; validate(key); } });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var firstBad = null;
      Object.keys(fields).forEach(function (key) {
        var good = validate(key);
        if (!good && !firstBad) { firstBad = fields[key].input; }
      });
      if (firstBad) { firstBad.focus(); return; }
      form.hidden = true;
      if (done) {
        done.hidden = false;
        done.setAttribute('tabindex', '-1');
        done.focus({ preventScroll: true });
      }
      if (hasST) { ST.refresh(); }
    });
  }
  function initQuickBar() {
    var bar = $('.qbar');
    var form = $('#quick');
    var msg = $('.qbar__msg');
    var hero = $('#hero');
    var contact = $('#contact');
    if (!bar) { return; }
    var contactOn = false;
    if (contact) { inView(contact, function (v) { contactOn = v; requestScroll(); }, '0px 0px -30% 0px'); }
    onScroll(function (y) {
      var start = hero ? hero.offsetHeight * 0.6 : 400;
      root.classList.toggle('qbar-on', y > start && !contactOn);
    });
    if (!form) { return; }
    var name = $('#q-name');
    var phone = $('#q-phone');
    var agree = $('#q-agree');
    bindPhone(phone);
    var timer = 0;
    function say(text, isErr) {
      if (!msg) { return; }
      msg.textContent = text;
      msg.classList.toggle('is-error', !!isErr);
      msg.classList.add('is-on');
      clearTimeout(timer);
      timer = setTimeout(function () { msg.classList.remove('is-on'); }, 3200);
    }
    function mark(el, bad) {
      el.classList.remove('is-error');
      if (bad) { void el.offsetWidth; el.classList.add('is-error'); el.setAttribute('aria-invalid', 'true'); } else { el.removeAttribute('aria-invalid'); }
    }
    [name, phone].forEach(function (el) { el.addEventListener('input', function () { mark(el, false); }); });
    agree.addEventListener('change', function () { agree.parentNode.classList.remove('is-error'); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var nm = nameMsg(name.value);
      var pm = phoneMsg(phone.value);
      mark(name, !!nm);
      mark(phone, !!pm);
      var ag = agree.checked;
      agree.parentNode.classList.remove('is-error');
      if (!ag) { void agree.parentNode.offsetWidth; agree.parentNode.classList.add('is-error'); }
      if (nm) { say(nm, true); name.focus(); return; }
      if (pm) { say(pm, true); phone.focus(); return; }
      if (!ag) { say('개인정보 수집 및 이용에 동의해 주세요.', true); agree.focus(); return; }
      form.reset();
      say('상담 신청이 접수됐어요! 곧 연락드릴게요.', false);
    });
  }

  /* Keep ScrollTrigger in sync with late layout changes */
  function initRefresh() {
    if (!hasST) { return; }
    var t = 0;
    var later = function () { clearTimeout(t); t = setTimeout(function () { ST.refresh(); }, 200); };
    win.addEventListener('load', function () { ST.refresh(); requestScroll(); });
    $$('img').forEach(function (img) { if (!img.complete) { img.addEventListener('load', later, { once: true }); } });
    if (doc.fonts && doc.fonts.ready) { doc.fonts.ready.then(later); }
  }

  /* Boot */
  safe('lenis', initLenis);
  safe('header', initHeader);
  safe('hero', initHero);
  safe('slots', initSlots);
  safe('reveals', initReveals);
  safe('counts', initCounts);
  safe('marquees', initMarquees);
  safe('parallax', initParallax);
  safe('tilt', initTilt);
  safe('season', initSeason);
  safe('donut', initDonut);
  safe('levelup', initLevelUp);
  safe('edge', initEdge);
  safe('recipe', initRecipe);
  safe('store', initStore);
  safe('tabs', function () { initTabs(onTabChange); });
  safe('videos', initVideos);
  safe('road', initRoad);
  safe('benefits', initBenefits);
  safe('form', initForm);
  safe('quickbar', initQuickBar);
  safe('refresh', initRefresh);
  if (hasST) { safe('sort', function () { ST.sort(); ST.refresh(); }); }
  requestScroll();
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
