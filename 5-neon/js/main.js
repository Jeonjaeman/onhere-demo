/* ON Here · 5-neon */
(function () {
  'use strict';

  window.__onhere = true;

  var win = window;
  var doc = document;
  var root = doc.documentElement;
  var reduced = !!(win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var finePointer = !!(win.matchMedia && win.matchMedia('(hover: hover) and (pointer: fine)').matches);
  var gsap = win.gsap;
  var ST = win.ScrollTrigger;
  var hasST = !!(gsap && ST);
  var hasIO = 'IntersectionObserver' in win;
  var raf = win.requestAnimationFrame ? win.requestAnimationFrame.bind(win) : function (f) { return setTimeout(function () { f(Date.now()); }, 16); };
  var lenis = null;

  if (hasST) { gsap.registerPlugin(ST); }

  /* ---------- helpers ---------- */
  function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function safe(name, fn) {
    try { fn(); } catch (err) { if (win.console && console.warn) { console.warn('[onhere] ' + name, err); } }
  }
  function debounce(fn, ms) {
    var t = null;
    return function () { clearTimeout(t); t = setTimeout(fn, ms); };
  }
  var resizeFns = [];
  function onResize(fn) { resizeFns.push(fn); }
  var lastW = win.innerWidth;
  win.addEventListener('resize', debounce(function () {
    var wChanged = win.innerWidth !== lastW;
    lastW = win.innerWidth;
    resizeFns.forEach(function (fn) { fn(wChanged); });
  }, 150));

  function fmt(n, dec) {
    var fixed = Math.abs(n).toFixed(dec || 0);
    var parts = fixed.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (n < 0 ? '-' : '') + parts.join('.');
  }
  function decimalsOf(str) {
    var m = String(str).split('.');
    return m[1] ? m[1].length : 0;
  }
  function countTo(el, from, to, dur, dec) {
    if (el._countId) { el._countId.stop = true; }
    var token = { stop: false };
    el._countId = token;
    var start = 0;
    function step(now) {
      if (token.stop) { return; }
      if (!start) { start = now; }
      var t = clamp((now - start) / dur, 0, 1);
      el.textContent = fmt(lerp(from, to, easeOut(t)), dec);
      if (t < 1) { raf(step); } else { el.textContent = fmt(to, dec); }
    }
    if (reduced) { el.textContent = fmt(to, dec); return; }
    raf(step);
  }

  /* run once when an element enters the viewport */
  function onView(el, fn, opts) {
    if (!el) { return; }
    if (!hasIO) { fn(el); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { io.unobserve(en.target); fn(en.target); }
      });
    }, { threshold: (opts && opts.threshold) || 0.2, rootMargin: (opts && opts.margin) || '0px 0px -8% 0px' });
    io.observe(el);
  }

  var refreshST = debounce(function () { if (hasST) { ST.refresh(); } }, 300);

  /* ==========================================================
     Hero entrance (first, so the title can never stay hidden)
     ========================================================== */
  var hero = $('[data-hero]');
  function heroReady() {
    if (hero) { hero.classList.add('is-ready'); }
  }
  raf(function () { raf(heroReady); });

  /* ==========================================================
     Lenis
     ========================================================== */
  function initLenis() {
    if (reduced || typeof win.Lenis === 'undefined') { return; }
    lenis = new win.Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 1 });
    if (hasST) {
      lenis.on('scroll', ST.update);
      gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
      gsap.ticker.lagSmoothing(0);
    } else {
      var loop = function (t) { lenis.raf(t); raf(loop); };
      raf(loop);
    }
  }

  function hdrH() {
    var h = $('[data-hdr]');
    return h ? h.offsetHeight : 70;
  }
  function scrollToTarget(target) {
    var y = target === 0 ? 0 : target;
    if (lenis) {
      lenis.scrollTo(y, { offset: y === 0 ? 0 : -hdrH() + 1, duration: 1.4 });
    } else if (y === 0) {
      win.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    } else {
      target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    }
  }

  /* ==========================================================
     Header, nav, progress, mobile menu, anchors
     ========================================================== */
  function initHeader() {
    var hdr = $('[data-hdr]');
    var bar = $('.progress span');
    var menuBtn = $('[data-menu]');
    var floatBox = $('[data-float]');
    var lastY = win.pageYOffset;
    var ticking = false;

    function update() {
      ticking = false;
      var y = win.pageYOffset;
      var max = Math.max(1, doc.documentElement.scrollHeight - win.innerHeight);
      if (bar) { bar.style.transform = 'scaleX(' + clamp(y / max, 0, 1).toFixed(4) + ')'; }
      if (hdr) {
        hdr.classList.toggle('is-solid', y > 40);
        var heroH = hero ? hero.offsetHeight : 600;
        if (!hdr.classList.contains('is-open')) {
          if (y > heroH * 0.6 && y > lastY + 2) { hdr.classList.add('is-hidden'); }
          else if (y < lastY - 2 || y <= heroH * 0.6) { hdr.classList.remove('is-hidden'); }
        }
      }
      if (floatBox) { floatBox.classList.toggle('is-top', y > 700); }
      lastY = y;
    }
    win.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; raf(update); }
    }, { passive: true });
    update();

    function setMenu(open) {
      if (!hdr || !menuBtn) { return; }
      hdr.classList.toggle('is-open', open);
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      $('.sr', menuBtn).textContent = open ? '메뉴 닫기' : '메뉴 열기';
      root.style.overflow = open ? 'hidden' : '';
      if (lenis) { if (open) { lenis.stop(); } else { lenis.start(); } }
    }
    if (menuBtn) {
      menuBtn.addEventListener('click', function () { setMenu(!hdr.classList.contains('is-open')); });
      doc.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && hdr.classList.contains('is-open')) { setMenu(false); menuBtn.focus(); }
      });
      onResize(function () { if (win.innerWidth > 1024) { setMenu(false); } });
    }

    doc.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!a) { return; }
      var id = a.getAttribute('href');
      if (id.length < 2) { return; }
      var target = id === '#top' ? 0 : doc.getElementById(id.slice(1));
      if (target === null) { return; }
      e.preventDefault();
      if (hdr && hdr.classList.contains('is-open')) { setMenu(false); }
      scrollToTarget(target);
      if (target !== 0 && history.replaceState) { history.replaceState(null, '', id); }
    });

    /* current section in nav */
    var links = $$('.hdr__nav a[href^="#"]');
    if (hasIO && links.length) {
      var map = {};
      links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting && map[en.target.id]) {
            links.forEach(function (l) { l.classList.remove('is-current'); });
            map[en.target.id].classList.add('is-current');
          }
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      Object.keys(map).forEach(function (id) { var s = doc.getElementById(id); if (s) { io.observe(s); } });
    }
  }

  /* ==========================================================
     Reveal system + counters + slot
     ========================================================== */
  function splitWords(el) {
    var idx = 0;
    function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var parts = child.textContent.split(/(\s+)/);
          var frag = doc.createDocumentFragment();
          parts.forEach(function (p) {
            if (!p) { return; }
            if (/^\s+$/.test(p)) { frag.appendChild(doc.createTextNode(p)); return; }
            var w = doc.createElement('span');
            w.className = 'w';
            var inner = doc.createElement('span');
            inner.textContent = p;
            inner.style.setProperty('--wi', idx++);
            w.appendChild(inner);
            frag.appendChild(w);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1 && child.tagName !== 'BR') {
          walk(child);
        }
      });
    }
    walk(el);
  }

  function initReveal() {
    var els = $$('[data-reveal]');
    els.forEach(function (el) {
      if (el.getAttribute('data-reveal') === 'words') { safe('split', function () { splitWords(el); }); }
    });
    if (!hasIO || reduced) {
      els.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    els.forEach(function (el) {
      onView(el, function (t) { t.classList.add('is-in'); }, { threshold: 0.12, margin: '0px 0px -6% 0px' });
    });
  }

  function initCounters() {
    var els = $$('[data-count]').filter(function (el) { return !el.closest('[data-hero]'); });
    els.forEach(function (el) {
      var raw = el.getAttribute('data-count');
      var to = parseFloat(raw);
      var dec = decimalsOf(raw);
      if (reduced || !hasIO) { el.textContent = fmt(to, dec); return; }
      el.textContent = fmt(0, dec);
      onView(el, function () { countTo(el, 0, to, 1800, dec); }, { threshold: 0.4 });
    });
  }

  function heroCounters() {
    $$('[data-hero] [data-count]').forEach(function (el, i) {
      var raw = el.getAttribute('data-count');
      var to = parseFloat(raw);
      if (reduced) { return; }
      el.textContent = '0';
      setTimeout(function () { countTo(el, 0, to, 2000, 0); }, 700 + i * 160);
    });
  }

  function initSlots() {
    $$('[data-slot]').forEach(function (el) {
      var text = el.getAttribute('data-slot');
      if (reduced) { return; }
      el.textContent = '';
      var di = 0;
      text.split('').forEach(function (ch) {
        if (!/\d/.test(ch)) {
          var sep = doc.createElement('span');
          sep.className = 'slot__sep';
          sep.setAttribute('aria-hidden', 'true');
          sep.textContent = ch;
          el.appendChild(sep);
          return;
        }
        var d = parseInt(ch, 10);
        var box = doc.createElement('span');
        box.className = 'slot__d';
        box.setAttribute('aria-hidden', 'true');
        var col = doc.createElement('span');
        col.className = 'slot__col';
        var spins = 10 + di * 10;
        for (var k = 0; k <= spins + d; k++) {
          var s = doc.createElement('span');
          s.textContent = String(k % 10);
          col.appendChild(s);
        }
        col.style.setProperty('--n', spins + d);
        col.style.setProperty('--i', di);
        box.appendChild(col);
        el.appendChild(box);
        di++;
      });
      var srText = doc.createElement('span');
      srText.className = 'sr';
      srText.textContent = text;
      el.appendChild(srText);
      onView(el, function () { el.classList.add('is-in'); }, { threshold: 0.5 });
    });
  }

  /* in-view classes for charts, donut, rings, PT, benefits, cost */
  function initInView() {
    var sel = '[data-chart], [data-donut], [data-ring], [data-pt], [data-rise], [data-cost]';
    $$(sel).forEach(function (el) {
      if (reduced || !hasIO) { el.classList.add('is-in'); return; }
      onView(el, function () {
        if (el.matches('[data-pt]')) { el.parentNode.classList.add('is-in'); }
        el.classList.add('is-in');
      }, { threshold: 0.35 });
    });
    if (reduced || !hasIO) { $$('.pt').forEach(function (p) { p.classList.add('is-in'); }); }
  }

  /* ==========================================================
     Hero : three.js orbit
     ========================================================== */
  function webglOK() {
    try {
      var c = doc.createElement('canvas');
      return !!(win.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
    } catch (err) { return false; }
  }

  var STAR_VERT = [
    'attribute float aSize;',
    'attribute float aPhase;',
    'attribute vec3 aColor;',
    'uniform float uTime;',
    'uniform float uPR;',
    'varying float vA;',
    'varying vec3 vC;',
    'void main() {',
    '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
    '  gl_Position = projectionMatrix * mv;',
    '  vA = 0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * (0.5 + aPhase * 1.8) + aPhase * 6.2831));',
    '  vC = aColor;',
    '  gl_PointSize = aSize * uPR * (34.0 / -mv.z);',
    '}'
  ].join('\n');
  var STAR_FRAG = [
    'varying float vA;',
    'varying vec3 vC;',
    'void main() {',
    '  float d = length(gl_PointCoord - vec2(0.5));',
    '  float a = smoothstep(0.5, 0.0, d);',
    '  a *= a;',
    '  gl_FragColor = vec4(vC, a * vA);',
    '}'
  ].join('\n');

  function canvasTex(T, w, h, draw) {
    var c = doc.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    var t = new T.CanvasTexture(c);
    return t;
  }

  function initHero3D() {
    if (!hero) { return; }
    var canvas = $('.hero__canvas', hero);
    var gap = $('.hero__gap', hero);
    var T = win.THREE;
    if (!canvas) { return; }
    if (reduced || !T || !webglOK()) { canvas.parentNode.removeChild(canvas); return; }

    var renderer;
    try {
      renderer = new T.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    } catch (err) { renderer = null; }
    if (!renderer) { canvas.parentNode.removeChild(canvas); return; }
    renderer.setClearColor(0x000000, 0);

    var mobile = win.innerWidth < 768;
    var FOV = 35;
    var CAMZ = 16;
    var scene = new T.Scene();
    var camera = new T.PerspectiveCamera(FOV, 1, 0.1, 200);
    camera.position.set(0, 0, CAMZ);

    var rootG = new T.Group();
    var orbitRoot = new T.Group();
    rootG.add(orbitRoot);
    scene.add(rootG);

    /* stars */
    var STARS = mobile ? 240 : 620;
    var sPos = new Float32Array(STARS * 3);
    var sSize = new Float32Array(STARS);
    var sPhase = new Float32Array(STARS);
    var sCol = new Float32Array(STARS * 3);
    var palette = [[1, 1, 1], [1, 1, 1], [0.78, 1, 0.24], [0.61, 0.36, 1], [1, 0.31, 0.64]];
    for (var i = 0; i < STARS; i++) {
      sPos[i * 3] = (Math.random() - 0.5) * 90;
      sPos[i * 3 + 1] = (Math.random() - 0.5) * 54;
      sPos[i * 3 + 2] = -6 - Math.random() * 40;
      sSize[i] = Math.random() < 0.06 ? 5 + Math.random() * 3 : 1.5 + Math.random() * 2.4;
      sPhase[i] = Math.random();
      var pc = palette[Math.floor(Math.random() * palette.length)];
      sCol[i * 3] = pc[0]; sCol[i * 3 + 1] = pc[1]; sCol[i * 3 + 2] = pc[2];
    }
    var sGeo = new T.BufferGeometry();
    sGeo.setAttribute('position', new T.BufferAttribute(sPos, 3));
    sGeo.setAttribute('aSize', new T.BufferAttribute(sSize, 1));
    sGeo.setAttribute('aPhase', new T.BufferAttribute(sPhase, 1));
    sGeo.setAttribute('aColor', new T.BufferAttribute(sCol, 3));
    var sUni = { uTime: { value: 0 }, uPR: { value: 1 } };
    var stars = new T.Points(sGeo, new T.ShaderMaterial({
      uniforms: sUni, vertexShader: STAR_VERT, fragmentShader: STAR_FRAG,
      transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending
    }));
    stars.renderOrder = -10;
    stars.frustumCulled = false;
    scene.add(stars);

    /* meteors */
    var trailTex = canvasTex(T, 256, 16, function (g, w, h) {
      var grd = g.createLinearGradient(0, 0, w, 0);
      grd.addColorStop(0, 'rgba(198,255,61,0)');
      grd.addColorStop(0.75, 'rgba(198,255,61,0.75)');
      grd.addColorStop(1, 'rgba(255,255,255,1)');
      g.fillStyle = grd;
      g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'destination-in';
      var v = g.createLinearGradient(0, 0, 0, h);
      v.addColorStop(0, 'rgba(0,0,0,0)');
      v.addColorStop(0.5, 'rgba(0,0,0,1)');
      v.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = v;
      g.fillRect(0, 0, w, h);
    });
    var meteors = [];
    for (var m = 0; m < 3; m++) {
      var mm = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({
        map: trailTex, transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, opacity: 0
      }));
      mm.visible = false;
      mm.renderOrder = -5;
      mm.userData = { life: 0, age: 0, vx: 0, vy: 0 };
      scene.add(mm);
      meteors.push(mm);
    }
    var nextMeteor = 1.2;

    /* glow behind the bowl */
    var glowTex = canvasTex(T, 256, 256, function (g, w, h) {
      var grd = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      grd.addColorStop(0, 'rgba(155,92,255,0.85)');
      grd.addColorStop(0.45, 'rgba(98,0,234,0.35)');
      grd.addColorStop(1, 'rgba(98,0,234,0)');
      g.fillStyle = grd;
      g.fillRect(0, 0, w, h);
    });
    var glow = new T.Sprite(new T.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending }));
    glow.renderOrder = 0;
    rootG.add(glow);

    /* textures */
    var base = '../assets/gen/';
    var defs = {
      bowl: ['m_salmon', 1100 / 1091],
      i_salmon: ['i_salmon', 1100 / 1050],
      i_avocado: ['i_avocado', 1100 / 969],
      i_lettuce: ['i_lettuce', 1100 / 1027],
      i_egg: ['i_egg', 1100 / 1087],
      i_tomato: ['i_tomato', 1100 / 1089],
      m_bulgogi: ['m_bulgogi', 1100 / 1085],
      m_tofu: ['m_tofu', 1100 / 1091]
    };
    var bowlOK = false;
    var texReady = false;
    var manager = new T.LoadingManager();
    manager.onLoad = function () {
      texReady = true;
      if (bowlOK) { hero.classList.add('is-3d'); introStart = 0; sync(); }
    };
    var loader = new T.TextureLoader(manager);
    var maxAniso = renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 1;
    function tex(key) {
      var t = loader.load(base + defs[key][0] + '.webp', function () { if (key === 'bowl') { bowlOK = true; } }, undefined, function () {});
      t.anisotropy = Math.min(4, maxAniso);
      return t;
    }
    function sprite(key) {
      var s = new T.Sprite(new T.SpriteMaterial({ map: tex(key), transparent: true, depthWrite: false, depthTest: false }));
      s.userData.aspect = defs[key][1];
      return s;
    }

    var bowl = sprite('bowl');
    bowl.renderOrder = 1000;
    rootG.add(bowl);

    var ORBITS = [
      { r: 0.8, tilt: 0.46, roll: -0.16, speed: 0.34, items: [['i_salmon', 0.3], ['i_egg', 0.27]] },
      { r: 1.1, tilt: 0.36, roll: 0.2, speed: -0.22, items: [['m_bulgogi', 0.36], ['i_avocado', 0.3], ['i_tomato', 0.27]] },
      { r: 1.42, tilt: 0.52, roll: -0.05, speed: 0.15, items: [['i_lettuce', 0.32], ['m_tofu', 0.34]] }
    ];
    var orbitObjs = [];
    var lineMatBack = new T.LineBasicMaterial({ color: 0xC6FF3D, transparent: true, opacity: 0.16, depthTest: false, depthWrite: false });
    var lineMatFront = new T.LineBasicMaterial({ color: 0xC6FF3D, transparent: true, opacity: 0.32, depthTest: false, depthWrite: false });
    function arcGeo(a0, a1) {
      var pts = [];
      for (var k = 0; k <= 64; k++) {
        var a = lerp(a0, a1, k / 64);
        pts.push(new T.Vector3(Math.cos(a), 0, Math.sin(a)));
      }
      return new T.BufferGeometry().setFromPoints(pts);
    }
    ORBITS.forEach(function (o, oi) {
      var g = new T.Group();
      g.rotation.x = o.tilt;
      g.rotation.z = o.roll;
      var back = new T.Line(arcGeo(Math.PI, Math.PI * 2), lineMatBack);
      var front = new T.Line(arcGeo(0, Math.PI), lineMatFront);
      back.renderOrder = 1;
      front.renderOrder = 1600;
      g.add(back);
      g.add(front);
      var items = o.items.map(function (it, k) {
        var s = sprite(it[0]);
        s.userData.size = it[1];
        s.userData.angle = (k / o.items.length) * Math.PI * 2 + oi * 1.1;
        s.userData.spin = (Math.random() - 0.5) * 0.6;
        g.add(s);
        return s;
      });
      orbitRoot.add(g);
      orbitObjs.push({ cfg: o, group: g, items: items, back: back, front: front });
    });

    /* layout */
    var W = 1;
    var H = 1;
    var B = 4;
    var visW0 = 1;
    var visH0 = 1;
    var baseY = 0;
    function visH(z) { return 2 * Math.tan((FOV * Math.PI / 180) / 2) * (CAMZ - z); }
    function layout() {
      W = hero.clientWidth || 1;
      H = hero.clientHeight || 1;
      mobile = win.innerWidth < 768;
      var pr = Math.min(win.devicePixelRatio || 1, mobile ? 1.5 : 2);
      renderer.setPixelRatio(pr);
      renderer.setSize(W, H, false);
      sUni.uPR.value = pr;
      camera.aspect = W / H;
      camera.updateProjectionMatrix();
      visH0 = visH(0);
      visW0 = visH0 * camera.aspect;
      var hr = hero.getBoundingClientRect();
      var gr = gap ? gap.getBoundingClientRect() : { top: hr.top + H * 0.3, height: H * 0.4 };
      var cy = gr.top - hr.top + gr.height / 2;
      baseY = (H / 2 - cy) / H * visH0;
      B = Math.min((gr.height * 1.12) / H * visH0, visW0 * (mobile ? 0.64 : 0.5));
      glow.scale.set(B * 2.6, B * 2.6, 1);
    }
    layout();
    onResize(layout);

    /* input */
    var mx = 0, my = 0, cmx = 0, cmy = 0;
    if (finePointer) {
      win.addEventListener('pointermove', function (e) {
        mx = (e.clientX / win.innerWidth - 0.5) * 2;
        my = (e.clientY / win.innerHeight - 0.5) * 2;
      }, { passive: true });
    }
    var scrollP = 0;
    function readScroll() { scrollP = clamp(win.pageYOffset / Math.max(1, H * 0.85), 0, 1); }
    win.addEventListener('scroll', readScroll, { passive: true });
    readScroll();

    /* loop */
    var v3 = new T.Vector3();
    var time = 0;
    var last = 0;
    var running = false;
    var inView = true;
    var lost = false;
    var introStart = -1;
    var intro = 0;

    function spawnMeteor() {
      for (var k = 0; k < meteors.length; k++) {
        var mt = meteors[k];
        if (mt.visible) { continue; }
        var z = -10 - Math.random() * 8;
        var vh = visH(z);
        var vw = vh * camera.aspect;
        var ang = (200 + Math.random() * 16) * Math.PI / 180;
        var speed = vh * (0.9 + Math.random() * 0.5);
        mt.position.set(lerp(-0.1, 0.55, Math.random()) * vw, vh * (0.38 + Math.random() * 0.12), z);
        mt.userData.vx = Math.cos(ang) * speed;
        mt.userData.vy = Math.sin(ang) * speed;
        mt.userData.life = 1 + Math.random() * 0.5;
        mt.userData.age = 0;
        mt.rotation.z = Math.atan2(mt.userData.vy, mt.userData.vx);
        mt.scale.set(vh * (0.16 + Math.random() * 0.1), vh * 0.012, 1);
        mt.visible = true;
        return;
      }
    }

    function frame(now) {
      if (!running) { return; }
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;
      time += dt;
      sUni.uTime.value = time;

      if (introStart >= 0) {
        introStart += dt;
        intro = easeOut(clamp(introStart / 1.8, 0, 1));
      }
      cmx += (mx - cmx) * 0.05;
      cmy += (my - cmy) * 0.05;

      var p = scrollP;
      var spread = lerp(0.15, 1, intro) * (1 + p * 1.9);
      var fade = clamp(1 - p * 1.15, 0, 1) * clamp(intro * 1.4, 0, 1);

      rootG.position.y = baseY + p * visH0 * 0.12;
      orbitRoot.rotation.x = cmy * 0.24;
      orbitRoot.rotation.y = cmx * 0.32;
      stars.position.x = -cmx * 1.2;
      stars.position.y = cmy * 0.8 + p * 6;
      stars.rotation.z += dt * 0.006;

      var bs = B * (1 - p * 0.28) * lerp(0.85, 1, intro);
      bowl.scale.set(bs * bowl.userData.aspect, bs, 1);
      bowl.position.y = Math.sin(time * 0.9) * B * 0.025;
      bowl.material.rotation += dt * 0.06;
      bowl.material.opacity = clamp(1 - p * 0.6, 0, 1) * clamp(intro * 2, 0, 1);
      glow.material.opacity = 0.75 * fade + 0.15;

      scene.updateMatrixWorld();
      orbitObjs.forEach(function (o) {
        var R = o.cfg.r * B * spread;
        var rx = Math.min(R, visW0 * 0.47 * (1 + p * 1.9));
        var rz = R;
        o.back.scale.set(rx, 1, rz);
        o.front.scale.set(rx, 1, rz);
        o.back.material.opacity = 0.16 * fade;
        o.front.material.opacity = 0.32 * fade;
        o.items.forEach(function (s) {
          s.userData.angle += o.cfg.speed * dt;
          var a = s.userData.angle;
          s.position.set(Math.cos(a) * rx, 0, Math.sin(a) * rz);
        });
      });
      scene.updateMatrixWorld();
      orbitObjs.forEach(function (o) {
        var R = Math.max(0.001, o.cfg.r * B * spread);
        o.items.forEach(function (s) {
          s.getWorldPosition(v3);
          var d = clamp(v3.z / R, -1, 1);
          var size = s.userData.size * B * (1 + d * 0.2);
          s.scale.set(size * s.userData.aspect, size, 1);
          var lum = 0.38 + 0.62 * (d + 1) / 2;
          s.material.color.setRGB(lum, lum, lum);
          s.material.opacity = fade;
          s.material.rotation += s.userData.spin * dt;
          s.renderOrder = 1000 + Math.round(v3.z * 100);
        });
      });

      nextMeteor -= dt;
      if (nextMeteor <= 0) { spawnMeteor(); nextMeteor = 2 + Math.random() * 3.5; }
      meteors.forEach(function (mt) {
        if (!mt.visible) { return; }
        var u = mt.userData;
        u.age += dt;
        mt.position.x += u.vx * dt;
        mt.position.y += u.vy * dt;
        mt.material.opacity = Math.sin(Math.PI * clamp(u.age / u.life, 0, 1)) * 0.9 * clamp(1 - p, 0, 1);
        if (u.age >= u.life) { mt.visible = false; }
      });

      renderer.render(scene, camera);
      raf(frame);
    }
    function sync() {
      var should = !lost && inView && !doc.hidden && texReady;
      if (should && !running) { running = true; last = 0; raf(frame); }
      if (!should) { running = false; }
    }
    if (hasIO) {
      new IntersectionObserver(function (entries) { inView = entries[0].isIntersecting; sync(); }).observe(hero);
    }
    doc.addEventListener('visibilitychange', sync);
    canvas.addEventListener('webglcontextlost', function (e) {
      e.preventDefault();
      lost = true;
      running = false;
      hero.classList.remove('is-3d');
    });
  }

  function initHeroLight() {
    var light = $('.hero__light');
    if (!light || !finePointer || reduced) { return; }
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      light.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      light.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
    });
  }

  /* ==========================================================
     01 Fan cards
     ========================================================== */
  function initFan() {
    var fan = $('[data-fan]');
    if (!fan || !hasST || reduced) { return; }
    var cards = $$('.fan__card', fan);
    var mm = gsap.matchMedia();
    mm.add('(min-width: 768px)', function () {
      gsap.fromTo(cards, {
        xPercent: function (i) { return [70, 0, -70][i]; },
        yPercent: function (i) { return [12, -6, 12][i]; },
        rotation: function (i) { return [-16, 0, 16][i]; },
        scale: 0.88,
        transformOrigin: '50% 100%'
      }, {
        xPercent: 0, yPercent: 0, rotation: 0, scale: 1, ease: 'none',
        scrollTrigger: { trigger: fan, start: 'top 95%', end: 'top 30%', scrub: 1 }
      });
    });
    mm.add('(max-width: 767px)', function () {
      cards.forEach(function (c, i) {
        gsap.from(c, {
          y: 90, rotation: i % 2 ? 5 : -5, opacity: 0, duration: 1.1, ease: 'power3.out',
          scrollTrigger: { trigger: c, start: 'top 90%', once: true }
        });
      });
    });
  }

  /* ==========================================================
     02 Sticky stack
     ========================================================== */
  function initStack() {
    var cards = $$('.stack__card');
    if (!cards.length || !hasST || reduced) { return; }
    var mm = gsap.matchMedia();
    mm.add('(min-width: 1025px) and (min-height: 700px), (min-width: 768px) and (min-height: 980px)', function () {
      cards.forEach(function (card, i) {
        var next = cards[i + 1];
        if (!next) { return; }
        var inner = $('.stack__inner', card);
        var dim = $('.stack__dim', card);
        gsap.timeline({
          scrollTrigger: {
            trigger: next,
            start: 'top bottom',
            end: function () { return 'top ' + (parseFloat(win.getComputedStyle(next).top) || 100) + 'px'; },
            scrub: true,
            invalidateOnRefresh: true
          }
        })
          .to(inner, { scale: 0.92, ease: 'none' }, 0)
          .to(dim, { opacity: 0.62, ease: 'none' }, 0);
      });
    });
    cards.forEach(function (card) {
      var bowl = $('.stack__bowl', card);
      if (!bowl) { return; }
      gsap.fromTo(bowl, { rotation: -50, y: 50 }, {
        rotation: 140, y: -40, ease: 'none',
        scrollTrigger: { trigger: card, start: 'top bottom', end: 'bottom top', scrub: 0.6 }
      });
    });
  }

  /* donut ↔ table */
  function initDonutLink() {
    var donut = $('[data-donut]');
    var table = $('.pl__table');
    if (!donut || !table) { return; }
    function hl(key) {
      donut.classList.toggle('is-hl', !!key);
      $$('.seg', donut).forEach(function (s) { s.classList.toggle('is-hl', s.getAttribute('data-seg') === key); });
      $$('tr[data-seg]', table).forEach(function (r) { r.classList.toggle('is-hl', r.getAttribute('data-seg') === key); });
    }
    $$('tr[data-seg]', table).forEach(function (r) {
      r.addEventListener('mouseenter', function () { hl(r.getAttribute('data-seg')); });
      r.addEventListener('mouseleave', function () { hl(null); });
    });
    $$('.seg', donut).forEach(function (s) {
      s.addEventListener('mouseenter', function () { hl(s.getAttribute('data-seg')); });
      s.addEventListener('mouseleave', function () { hl(null); });
    });
  }

  /* ==========================================================
     03 Formula : morph, neon, compare
     ========================================================== */
  function initFormula() {
    var eq = $('[data-eq]');
    var morph = $('[data-morph]');
    var neon = $('[data-neon]');
    var cmp = $('[data-compare]');
    var touched = false;

    function setMode(mode, instant) {
      if (!cmp) { return; }
      cmp.setAttribute('data-state', mode);
      $$('.seg-btn__b', cmp).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-mode') === mode ? 'true' : 'false'); });
      $$('.cmp__row', cmp).forEach(function (row) {
        var raw = row.getAttribute('data-' + mode);
        var to = parseFloat(raw);
        var dec = decimalsOf(raw);
        var w = row.getAttribute(mode === 'before' ? 'data-bw' : 'data-aw');
        var bar = $('.cmp__bar i', row);
        var val = $('.cmp__v b', row);
        if (bar) { bar.style.setProperty('--w', w + '%'); }
        if (!val) { return; }
        var from = parseFloat(val.textContent.replace(/,/g, '')) || 0;
        if (instant) { val.textContent = fmt(to, dec); } else { countTo(val, from, to, 900, dec); }
      });
    }

    if (cmp) {
      $$('.seg-btn__b', cmp).forEach(function (b) {
        b.addEventListener('click', function () { touched = true; setMode(b.getAttribute('data-mode')); });
      });
      if (reduced || !hasIO) { setMode('after', true); } else { setMode('before', true); }
    }

    if (reduced || !hasIO) {
      if (eq) { eq.classList.add('is-in'); }
      if (neon) { neon.classList.add('is-on'); }
      return;
    }
    if (morph) { morph.textContent = '3,020'; }
    onView(eq, function () {
      eq.classList.add('is-in');
      if (morph) {
        var parts = morph.getAttribute('data-morph').split(':');
        setTimeout(function () { countTo(morph, parseFloat(parts[0]), parseFloat(parts[1]), 1800, 0); }, 750);
      }
      setTimeout(function () { if (neon) { neon.classList.add('is-on'); } }, 1500);
    }, { threshold: 0.35 });
    onView(cmp, function () {
      setTimeout(function () { if (!touched) { setMode('after'); } }, 900);
    }, { threshold: 0.5 });
  }

  /* ==========================================================
     04 Frame scroll
     ========================================================== */
  function initFilm() {
    var sec = $('[data-film]');
    var canvas = sec ? $('.film__canvas', sec) : null;
    if (!sec || !canvas || !canvas.getContext) { return; }
    var ctx = canvas.getContext('2d');
    var N = 81;
    var prefix = win.innerWidth < 768 ? 'm_' : 'f_';
    var imgs = [];
    var ok = [];
    var proms = [];
    var target = 0;
    var drawn = -1;
    var ring = $('.film__ring', sec);
    var ringFg = $('.film__ring-fg', sec);
    var pctEl = $('[data-film-pct]', sec);
    var countEl = $('[data-film-count]', sec);
    var capEl = $('[data-film-cap]', sec);
    var steps = $$('.film__step', sec);
    var CAPS = ['로메인과 적채로 바닥을 깔아요', '옥수수, 풋콩, 아보카도를 올려요', '스테이크를 가지런히 얹어요', '반숙란과 깨로 마무리해요'];
    var BOUNDS = [0, 0.3, 0.56, 0.76];
    var curStep = -1;

    function src(i) { return '../assets/frames/' + prefix + ('00' + (i + 1)).slice(-3) + '.webp'; }
    function load(i) {
      if (proms[i]) { return proms[i]; }
      var img = new Image();
      img.decoding = 'async';
      imgs[i] = img;
      proms[i] = new Promise(function (resolve) {
        img.onload = function () {
          ok[i] = true;
          if (Math.abs(i - target) < Math.abs(drawn - target) || drawn < 0) { draw(target); }
          resolve();
        };
        img.onerror = function () { resolve(); };
      });
      img.src = src(i);
      return proms[i];
    }
    var started = false;
    function loadRest() {
      if (started) { return; }
      started = true;
      var next = 1;
      var active = 0;
      function pump() {
        while (active < 4 && next < N) {
          active++;
          load(next++).then(function () { active--; pump(); });
        }
      }
      pump();
    }
    function nearest(i) {
      if (ok[i]) { return i; }
      for (var d = 1; d < N; d++) {
        if (i - d >= 0 && ok[i - d]) { return i - d; }
        if (i + d < N && ok[i + d]) { return i + d; }
      }
      return -1;
    }
    function sizeRing() {
      if (!ring) { return; }
      var rr = ring.getBoundingClientRect();
      var w = Math.max(20, rr.width);
      var h = Math.max(20, rr.height);
      var rad = win.innerWidth < 768 ? 24 : 38;
      ring.setAttribute('viewBox', '0 0 ' + w.toFixed(1) + ' ' + h.toFixed(1));
      $$('rect', ring).forEach(function (rc) {
        rc.setAttribute('x', '3');
        rc.setAttribute('y', '3');
        rc.setAttribute('width', (w - 6).toFixed(1));
        rc.setAttribute('height', (h - 6).toFixed(1));
        rc.setAttribute('rx', String(rad));
        rc.setAttribute('ry', String(rad));
      });
    }
    function size() {
      sizeRing();
      var r = canvas.getBoundingClientRect();
      var dpr = Math.min(win.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(r.width * dpr));
      canvas.height = Math.max(1, Math.round(r.height * dpr));
      drawn = -1;
      draw(target);
    }
    function draw(i) {
      var k = nearest(i);
      if (k < 0) { return; }
      var img = imgs[k];
      var cw = canvas.width;
      var ch = canvas.height;
      var s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
      var w = img.naturalWidth * s;
      var h = img.naturalHeight * s;
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, cw, ch);
      ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
      drawn = k;
    }
    function update(p) {
      target = clamp(Math.round(p * (N - 1)), 0, N - 1);
      if (target !== drawn) { draw(target); }
      if (ringFg) { ringFg.style.strokeDashoffset = (1 - p).toFixed(4); }
      if (pctEl) { pctEl.textContent = Math.round(p * 100); }
      var st = 0;
      for (var k = 0; k < BOUNDS.length; k++) { if (p >= BOUNDS[k]) { st = k; } }
      if (st !== curStep) {
        curStep = st;
        steps.forEach(function (el, j) {
          el.classList.toggle('is-on', j === st);
          el.classList.toggle('is-done', j < st);
        });
        if (countEl) { countEl.textContent = '0' + (st + 1) + ' / 04'; }
        if (capEl) { capEl.textContent = CAPS[st]; }
      }
    }

    size();
    onResize(size);

    if (!hasST || reduced) {
      load(N - 1).then(function () { update(1); });
      update(1);
      return;
    }
    load(0).then(function () { draw(target); });
    update(0);
    if (hasIO) {
      var io = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) { io.disconnect(); loadRest(); }
      }, { rootMargin: '150% 0px 150% 0px' });
      io.observe(sec);
    }
    win.addEventListener('load', function () { setTimeout(loadRest, 1200); });

    ST.create({
      trigger: sec,
      start: 'top top',
      end: function () { return '+=' + Math.round(win.innerHeight * 2.6); },
      pin: true,
      scrub: 0.5,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: function (self) { update(self.progress); }
    });
  }

  /* ==========================================================
     05 Menu : horizontal pin
     ========================================================== */
  function initMenu() {
    var sec = $('[data-menu-sec]');
    var pin = $('[data-hpin]');
    var track = $('[data-htrack]');
    if (!sec || !pin || !track) { return; }
    var dishes = $$('[data-dish]', track);
    function upd() {
      var vw = win.innerWidth;
      dishes.forEach(function (d) {
        var r = d.getBoundingClientRect();
        var c = clamp((r.left + r.width / 2 - vw / 2) / vw, -1.2, 1.2);
        d.style.setProperty('--rot', (c * -80).toFixed(2) + 'deg');
        d.style.setProperty('--sc', (1 - Math.min(Math.abs(c), 1) * 0.24).toFixed(3));
        d.style.setProperty('--wx', (c * -220).toFixed(1) + 'px');
      });
    }
    var ticking = false;
    function onTrackScroll() { if (!ticking) { ticking = true; raf(function () { ticking = false; upd(); }); } }

    if (!hasST || reduced) {
      if (!reduced) { track.addEventListener('scroll', onTrackScroll, { passive: true }); upd(); }
      return;
    }
    var mm = gsap.matchMedia();
    mm.add('(min-width: 768px)', function () {
      sec.classList.add('menu--pin');
      function dist() {
        var last = dishes[dishes.length - 1];
        var padR = parseFloat(win.getComputedStyle(track).paddingRight) || 0;
        return Math.max(0, last.offsetLeft + last.offsetWidth + padR - win.innerWidth);
      }
      gsap.to(track, {
        x: function () { return -dist(); },
        ease: 'none',
        scrollTrigger: {
          trigger: pin,
          start: 'top top',
          end: function () { return '+=' + dist(); },
          pin: true,
          scrub: 0.8,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: upd,
          onRefresh: upd
        }
      });
      upd();
      return function () {
        sec.classList.remove('menu--pin');
        gsap.set(track, { clearProps: 'x' });
      };
    });
    mm.add('(max-width: 767px)', function () {
      track.addEventListener('scroll', onTrackScroll, { passive: true });
      upd();
      return function () { track.removeEventListener('scroll', onTrackScroll); };
    });
  }

  /* ==========================================================
     Reviews : Swiper
     ========================================================== */
  function initReviews() {
    var el = $('[data-review]');
    if (!el) { return; }
    if (typeof win.Swiper === 'undefined') { el.classList.add('no-swiper'); return; }
    var sw = new win.Swiper(el, {
      slidesPerView: 'auto',
      centeredSlides: true,
      loop: true,
      spaceBetween: 24,
      speed: 700,
      grabCursor: true,
      keyboard: { enabled: true, onlyInViewport: true },
      autoplay: reduced ? false : { delay: 3200, disableOnInteraction: false, pauseOnMouseEnter: true },
      pagination: { el: $('[data-rv-pag]', el), clickable: true },
      navigation: { prevEl: $('[data-rv-prev]'), nextEl: $('[data-rv-next]') },
      a11y: { prevSlideMessage: '이전 리뷰', nextSlideMessage: '다음 리뷰', paginationBulletMessage: '{{index}}번째 리뷰 보기' },
      breakpoints: { 0: { spaceBetween: 14 }, 768: { spaceBetween: 24 } }
    });
    if (hasIO && sw.autoplay && !reduced) {
      new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) { sw.autoplay.start(); } else { sw.autoplay.stop(); }
      }).observe(el);
    }
  }

  /* ==========================================================
     06 Stores : tabs, parallax
     ========================================================== */
  function initTabs() {
    var box = $('[data-tabs]');
    if (!box) { return; }
    var tabs = $$('[role="tab"]', box);
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.setAttribute('tabindex', on ? '0' : '-1');
        var panel = doc.getElementById(t.getAttribute('aria-controls'));
        if (panel) { panel.hidden = !on; panel.classList.toggle('is-active', on); }
      });
      if (focus) { tab.focus(); }
      refreshST();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t, false); });
      t.addEventListener('keydown', function (e) {
        var k = e.key;
        if (k === 'ArrowRight' || k === 'ArrowLeft') {
          e.preventDefault();
          var n = (i + (k === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
          select(tabs[n], true);
        }
      });
    });
  }

  function initParallax() {
    var els = $$('[data-speed]');
    if (!els.length || reduced) { return; }
    var ticking = false;
    function upd() {
      ticking = false;
      var vh = win.innerHeight;
      els.forEach(function (el) {
        var r = el.parentNode.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) { return; }
        var c = (r.top + r.height / 2) - vh / 2;
        var sp = parseFloat(el.getAttribute('data-speed')) || 0;
        el.style.transform = 'translate3d(0,' + (c * sp).toFixed(1) + 'px,0)';
      });
    }
    win.addEventListener('scroll', function () { if (!ticking) { ticking = true; raf(upd); } }, { passive: true });
    onResize(upd);
    upd();
  }

  /* ==========================================================
     Process line
     ========================================================== */
  function initSteps() {
    var box = $('[data-steps]');
    if (!box) { return; }
    var line = $('.steps__line', box);
    var items = $$('.step', box);
    function allOn() {
      if (line) { line.style.setProperty('--p', 1); }
      items.forEach(function (s) { s.classList.add('is-on'); });
    }
    if (!hasST || reduced) { allOn(); return; }
    ST.create({
      trigger: box,
      start: 'top 65%',
      end: 'bottom 55%',
      scrub: 0.4,
      onUpdate: function (self) {
        var p = self.progress;
        if (line) { line.style.setProperty('--p', p.toFixed(4)); }
        var tip = p * box.offsetHeight;
        items.forEach(function (s) {
          s.classList.toggle('is-on', s.offsetTop + 22 <= tip + 4);
        });
      }
    });
  }

  /* ==========================================================
     Videos
     ========================================================== */
  function initVideos() {
    $$('[data-video]').forEach(function (v) {
      v.muted = true;
      if (reduced) {
        v.removeAttribute('autoplay');
        v.pause();
        return;
      }
      function play() { var pr = v.play(); if (pr && pr.catch) { pr.catch(function () {}); } }
      if (!hasIO) { play(); return; }
      new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) { play(); } else { v.pause(); }
      }, { threshold: 0.1 }).observe(v);
    });
  }

  /* ==========================================================
     Tilt
     ========================================================== */
  function initTilt() {
    if (!finePointer || reduced) { return; }
    $$('[data-tilt]').forEach(function (el) {
      var host = el.closest('.fan__card') || el;
      host.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = 'perspective(900px) rotateX(' + (-y * 10).toFixed(2) + 'deg) rotateY(' + (x * 12).toFixed(2) + 'deg) translateZ(0)';
      });
      host.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  }

  /* ==========================================================
     Forms
     ========================================================== */
  function phoneFormat(v) {
    var d = v.replace(/\D/g, '').slice(0, 11);
    if (d.indexOf('02') === 0) {
      if (d.length <= 2) { return d; }
      if (d.length <= 5) { return d.slice(0, 2) + '-' + d.slice(2); }
      if (d.length <= 9) { return d.slice(0, 2) + '-' + d.slice(2, d.length - 4) + '-' + d.slice(d.length - 4); }
      return d.slice(0, 2) + '-' + d.slice(2, 6) + '-' + d.slice(6, 10);
    }
    if (d.length <= 3) { return d; }
    if (d.length <= 7) { return d.slice(0, 3) + '-' + d.slice(3); }
    if (d.length <= 10) { return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6); }
    return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
  }
  function phoneValid(v) {
    var d = v.replace(/\D/g, '');
    return /^01[016789]\d{7,8}$/.test(d) || /^0[2-6]\d{7,9}$/.test(d);
  }
  function nameValid(v) {
    var t = v.trim();
    return t.length >= 2 && t.length <= 20 && /^[가-힣a-zA-Z\s]+$/.test(t);
  }

  function initPhoneFields() {
    $$('[data-phone]').forEach(function (el) {
      el.addEventListener('input', function () {
        var pos = el.value.length;
        el.value = phoneFormat(el.value);
        if (doc.activeElement === el && el.setSelectionRange && pos >= el.value.length - 1) {
          el.setSelectionRange(el.value.length, el.value.length);
        }
      });
    });
  }

  function initForm() {
    var form = $('[data-form]');
    var done = $('[data-done]');
    if (!form) { return; }
    var rules = {
      name: { el: form.elements.name, test: function (el) { return nameValid(el.value); }, msg: '이름을 2자 이상, 한글 또는 영문으로 입력해 주세요.' },
      region: { el: form.elements.region, test: function (el) { return !!el.value; }, msg: '희망 지역을 선택해 주세요.' },
      phone: { el: form.elements.phone, test: function (el) { return phoneValid(el.value); }, msg: '연락 가능한 전화번호를 정확히 입력해 주세요.' },
      agree: { el: form.elements.agree, test: function (el) { return el.checked; }, msg: '개인정보 수집 및 이용에 동의해 주세요.' }
    };
    function check(key) {
      var r = rules[key];
      var okv = r.test(r.el);
      var err = doc.getElementById('e-' + key);
      r.el.setAttribute('aria-invalid', okv ? 'false' : 'true');
      if (err) { err.textContent = okv ? '' : r.msg; }
      return okv;
    }
    Object.keys(rules).forEach(function (key) {
      var el = rules[key].el;
      var evt = el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'blur';
      el.addEventListener(evt, function () { check(key); });
      el.addEventListener('input', function () {
        if (el.getAttribute('aria-invalid') === 'true') { check(key); }
      });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var first = null;
      Object.keys(rules).forEach(function (key) {
        if (!check(key) && !first) { first = rules[key].el; }
      });
      if (first) {
        first.focus();
        var btn = $('.form__submit', form);
        if (btn && !reduced) {
          btn.classList.remove('is-shake');
          void btn.offsetWidth;
          btn.classList.add('is-shake');
        }
        return;
      }
      var nm = $('[data-done-name]', done);
      if (nm) { nm.textContent = rules.name.el.value.trim(); }
      form.hidden = true;
      if (done) { done.hidden = false; done.focus(); }
      refreshST();
    });
    var reset = $('[data-reset]', done);
    if (reset) {
      reset.addEventListener('click', function () {
        form.reset();
        Object.keys(rules).forEach(function (key) {
          rules[key].el.removeAttribute('aria-invalid');
          var err = doc.getElementById('e-' + key);
          if (err) { err.textContent = ''; }
        });
        done.hidden = true;
        form.hidden = false;
        rules.name.el.focus();
        refreshST();
      });
    }
  }

  /* bottom bar + floating */
  function initBar() {
    var bar = $('[data-bar]');
    if (!bar) { return; }
    var form = $('[data-bar-form]', bar);
    var msg = $('[data-bar-msg]', bar);
    var closeBtn = $('[data-bar-close]', bar);
    var contact = $('#contact');
    var closed = false;
    var nearContact = false;
    var msgT = null;
    try { closed = win.sessionStorage.getItem('onhere-bar') === 'off'; } catch (err) { closed = false; }

    function apply() {
      var heroH = hero ? hero.offsetHeight : 600;
      var show = !closed && !nearContact && win.pageYOffset > heroH * 0.7;
      bar.classList.toggle('is-show', show);
      root.classList.toggle('bar-off', !show);
      bar.setAttribute('aria-hidden', show ? 'false' : 'true');
      if (show) { bar.removeAttribute('inert'); } else { bar.setAttribute('inert', ''); }
    }
    var ticking = false;
    win.addEventListener('scroll', function () { if (!ticking) { ticking = true; raf(function () { ticking = false; apply(); }); } }, { passive: true });
    if (contact && hasIO) {
      new IntersectionObserver(function (entries) { nearContact = entries[0].isIntersecting; apply(); }, { threshold: 0.15 }).observe(contact);
    }
    apply();

    if (closeBtn) {
      closeBtn.addEventListener('click', function () {
        closed = true;
        try { win.sessionStorage.setItem('onhere-bar', 'off'); } catch (err) { closed = true; }
        apply();
      });
    }
    function toast(text, isErr) {
      if (!msg) { return; }
      msg.textContent = text;
      msg.classList.toggle('is-err', !!isErr);
      msg.classList.add('is-show');
      clearTimeout(msgT);
      msgT = setTimeout(function () { msg.classList.remove('is-show'); }, 3200);
    }
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var n = form.elements.name;
        var p = form.elements.phone;
        var a = form.elements.agree;
        n.setAttribute('aria-invalid', 'false');
        p.setAttribute('aria-invalid', 'false');
        if (!nameValid(n.value)) { n.setAttribute('aria-invalid', 'true'); n.focus(); toast('이름을 2자 이상 입력해 주세요.', true); return; }
        if (!phoneValid(p.value)) { p.setAttribute('aria-invalid', 'true'); p.focus(); toast('연락처를 정확히 입력해 주세요.', true); return; }
        if (!a.checked) { a.focus(); toast('개인정보 수집·이용에 동의해 주세요.', true); return; }
        toast(n.value.trim() + '님, 신청이 접수됐어요. 곧 연락드릴게요.', false);
        form.reset();
      });
    }

    var topBtn = $('[data-top]');
    if (topBtn) {
      topBtn.addEventListener('click', function () {
        scrollToTarget(0);
        var logo = $('.hdr__logo');
        if (logo) { setTimeout(function () { logo.focus({ preventScroll: true }); }, reduced ? 0 : 900); }
      });
    }
  }

  /* ==========================================================
     Refresh after assets
     ========================================================== */
  function initRefresh() {
    if (!hasST) { return; }
    $$('img').forEach(function (img) {
      if (!img.complete) { img.addEventListener('load', refreshST, { once: true }); }
    });
    win.addEventListener('load', function () { ST.refresh(); });
    if (doc.fonts && doc.fonts.ready) { doc.fonts.ready.then(refreshST); }
    onResize(function (wChanged) { if (wChanged) { refreshST(); } });
  }

  /* ==========================================================
     Boot
     ========================================================== */
  safe('lenis', initLenis);
  safe('header', initHeader);
  safe('reveal', initReveal);
  safe('counters', initCounters);
  safe('heroCounters', heroCounters);
  safe('slots', initSlots);
  safe('inview', initInView);
  safe('hero3d', initHero3D);
  safe('heroLight', initHeroLight);
  safe('fan', initFan);
  safe('stack', initStack);
  safe('donut', initDonutLink);
  safe('formula', initFormula);
  safe('film', initFilm);
  safe('menu', initMenu);
  safe('reviews', initReviews);
  safe('tabs', initTabs);
  safe('parallax', initParallax);
  safe('steps', initSteps);
  safe('videos', initVideos);
  safe('tilt', initTilt);
  safe('phone', initPhoneFields);
  safe('form', initForm);
  safe('bar', initBar);
  safe('refresh', initRefresh);
})();
