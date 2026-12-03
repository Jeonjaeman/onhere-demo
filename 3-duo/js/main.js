/* ON HERE · DUO */
(function () {
  'use strict';

  var root = document.documentElement;
  if (window.__duoSafety) clearTimeout(window.__duoSafety);

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var mq = function (q) { return window.matchMedia ? window.matchMedia(q).matches : false; };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var won = function (n) { return Math.round(n).toLocaleString('ko-KR'); };

  var reduce = mq('(prefers-reduced-motion: reduce)');
  var fine = mq('(hover: hover) and (pointer: fine)');
  var gsap = window.gsap;
  var ST = window.ScrollTrigger;
  var hasGsap = !!(gsap && ST);
  var motion = hasGsap && !reduce && root.classList.contains('anim');
  if (!motion) root.classList.remove('anim');
  if (hasGsap) gsap.registerPlugin(ST);

  var lenis = null;

  function run(name, fn) {
    try {
      fn();
    } catch (err) {
      root.classList.remove('anim');
      if (window.console && console.warn) console.warn('[duo] ' + name + ' skipped', err);
    }
  }

  function headerH() {
    var hd = $('.hd');
    return hd ? hd.offsetHeight : 0;
  }

  /* Smooth scroll */
  function initScroll() {
    if (!motion || typeof window.Lenis !== 'function') return;
    lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 1 });
    lenis.on('scroll', ST.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  function scrollToY(y) {
    if (lenis) lenis.scrollTo(y, { duration: 1.4, easing: function (t) { return 1 - Math.pow(1 - t, 4); } });
    else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  }

  function scrollToEl(el) {
    if (!el) return;
    var isSec = el.matches('section') || el.id === 'hero';
    var y = el.getBoundingClientRect().top + window.pageYOffset - (isSec ? 0 : headerH() + 20);
    if (el.id === 'hero') y = 0;
    scrollToY(Math.max(0, y));
  }

  function initAnchors() {
    $$('[data-scroll]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var id = a.getAttribute('href');
        if (!id || id.charAt(0) !== '#') return;
        var target = document.getElementById(id.slice(1));
        if (!target) return;
        e.preventDefault();
        closeNav();
        scrollToEl(target);
        if (id === '#contact') {
          setTimeout(function () { var f = $('#f-name'); if (f) f.focus({ preventScroll: true }); }, 1200);
        }
      });
    });
    $$('[data-top]').forEach(function (b) {
      b.addEventListener('click', function () { scrollToY(0); });
    });
  }

  /* Header */
  var hd = $('.hd');
  var burger = $('.hd__burger');

  function closeNav() {
    if (!hd || !hd.classList.contains('is-open')) return;
    hd.classList.remove('is-open');
    if (burger) { burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-label', '메뉴 열기'); }
  }

  function initHeader() {
    if (!hd) return;
    if (burger) {
      burger.addEventListener('click', function () {
        var open = !hd.classList.contains('is-open');
        hd.classList.toggle('is-open', open);
        burger.setAttribute('aria-expanded', String(open));
        burger.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
      });
    }
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && hd.classList.contains('is-open')) { closeNav(); if (burger) burger.focus(); }
    });

    var quick = $('.quick');
    var last = window.pageYOffset;
    var ticking = false;
    function update() {
      ticking = false;
      var y = window.pageYOffset;
      hd.classList.toggle('is-solid', y > 40);
      var down = y > last + 4;
      var up = y < last - 4;
      if (down && y > 700 && !hd.classList.contains('is-open') && !hd.contains(document.activeElement)) hd.classList.add('is-hidden');
      else if (up || y < 700) hd.classList.remove('is-hidden');
      last = y;
      if (quick) quick.classList.toggle('show-top', y > window.innerHeight * 0.9);
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }, { passive: true });
    hd.addEventListener('focusin', function () { hd.classList.remove('is-hidden'); });
    update();

    /* active link */
    var links = $$('.hd__nav ul a');
    if ('IntersectionObserver' in window && links.length) {
      var map = {};
      links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          var a = map[en.target.id];
          if (!a) return;
          if (en.isIntersecting) {
            links.forEach(function (l) { l.classList.remove('is-active'); });
            a.classList.add('is-active');
          }
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      Object.keys(map).forEach(function (id) { var s = document.getElementById(id); if (s) io.observe(s); });
    }
  }

  /* Dock */
  function initDock() {
    var dock = $('.dock');
    var hero = $('#hero');
    var contact = $('#contact');
    if (!dock) return;
    var inContact = false;
    function update() {
      var past = window.pageYOffset > (hero ? hero.offsetHeight * 0.7 : 400);
      dock.classList.toggle('is-on', past && !inContact);
    }
    if (contact && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        inContact = en[0].isIntersecting;
        update();
      }, { rootMargin: '0px 0px -30% 0px' }).observe(contact);
    }
    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  /* Count-up */
  function fmtCount(el, v) {
    var dec = parseInt(el.getAttribute('data-dec') || '0', 10);
    return dec ? v.toFixed(dec) : won(v);
  }

  function countUp(el, delay) {
    var target = parseFloat(el.getAttribute('data-count'));
    if (isNaN(target)) return;
    if (!motion) { el.textContent = fmtCount(el, target); return; }
    var o = { v: 0 };
    el.textContent = fmtCount(el, 0);
    gsap.to(o, {
      v: target, duration: target > 1000 ? 2.2 : 1.6, delay: delay || 0, ease: 'power3.out',
      onUpdate: function () { el.textContent = fmtCount(el, o.v); },
      onComplete: function () { el.textContent = fmtCount(el, target); }
    });
  }

  function initCounts() {
    $$('[data-count]').forEach(function (el) {
      if (el.closest('.hero')) return;
      if (!motion) return;
      el.textContent = fmtCount(el, 0);
      ST.create({ trigger: el, start: 'top 90%', once: true, onEnter: function () { countUp(el); } });
    });
  }

  /* Hero */
  function initHero() {
    var hero = $('#hero');
    if (!hero) return;
    var stats = $$('.hero [data-count]');
    if (!motion) return;
    stats.forEach(function (el) { el.textContent = fmtCount(el, 0); });
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () {
        hero.classList.add('is-ready');
        stats.forEach(function (el, i) { countUp(el, 0.9 + i * 0.1); });
        setTimeout(function () { hero.classList.add('is-settled'); }, 2200);
      });
    });
  }

  /* Parallax */
  function initParallax() {
    if (!motion) return;
    $$('[data-parallax]').forEach(function (el) {
      var f = parseFloat(el.getAttribute('data-parallax')) || 0;
      var sec = el.closest('section') || el;
      gsap.to(el, {
        yPercent: f * 60, ease: 'none',
        scrollTrigger: { trigger: sec, start: 'top top', end: 'bottom top', scrub: true }
      });
    });
  }

  /* Tilt */
  function initTilt() {
    if (!motion || !fine) return;
    $$('[data-tilt]').forEach(function (el) {
      var max = parseFloat(el.getAttribute('data-tilt')) || 6;
      var raf = 0;
      var nx = 0, ny = 0;
      function apply() {
        raf = 0;
        el.style.transform = 'perspective(900px) rotateX(' + (-ny * max).toFixed(2) + 'deg) rotateY(' + (nx * max).toFixed(2) + 'deg)';
      }
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
        ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
        if (!raf) raf = window.requestAnimationFrame(apply);
      });
      el.addEventListener('pointerleave', function () {
        if (raf) { window.cancelAnimationFrame(raf); raf = 0; }
        el.style.transform = '';
      });
    });
  }

  /* Reveal */
  function reveal(el) {
    if (el.classList.contains('is-in')) return;
    el.classList.add('is-in');
    el.dispatchEvent(new CustomEvent('reveal'));
    setTimeout(function () { el.classList.add('is-done'); }, 2200);
  }

  function initReveal() {
    var els = $$('[data-reveal]');
    if (!motion) {
      els.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    els.forEach(function (el) {
      ST.create({ trigger: el, start: 'top 88%', once: true, onEnter: function () { reveal(el); } });
    });
  }

  function sweepReveal() {
    if (!motion) return;
    var vh = window.innerHeight;
    $$('[data-reveal]:not(.is-in)').forEach(function (el) {
      if (el.getBoundingClientRect().top < vh * 0.92) reveal(el);
    });
  }

  /* Season chart */
  var SEASON = [51791400, 51243880, 54946640, 51569800, 58247580, 62098260, 60282420, 54560320, 60407620];

  function initSeason() {
    var sec = $('#season');
    if (!sec) return;
    var svg = $('.chart', sec);
    var NS = 'http://www.w3.org/2000/svg';
    var X0 = 70, X1 = 960, Y0 = 30, Y1 = 340, VMIN = 40e6, VMAX = 66e6;
    var pts = SEASON.map(function (v, i) {
      return { x: X0 + (X1 - X0) * i / (SEASON.length - 1), y: Y1 - (v - VMIN) / (VMAX - VMIN) * (Y1 - Y0) };
    });
    var grid = $('.chart__grid', svg);
    [40, 45, 50, 55, 60, 65].forEach(function (m) {
      var y = Y1 - (m * 1e6 - VMIN) / (VMAX - VMIN) * (Y1 - Y0);
      var ln = document.createElementNS(NS, 'line');
      ln.setAttribute('x1', X0 - 4); ln.setAttribute('x2', X1 + 20); ln.setAttribute('y1', y); ln.setAttribute('y2', y);
      grid.appendChild(ln);
      var tx = document.createElementNS(NS, 'text');
      tx.setAttribute('x', 8); tx.setAttribute('y', y + 5);
      tx.textContent = (m * 100).toLocaleString('ko-KR') + '만';
      grid.appendChild(tx);
    });
    pts.forEach(function (p, i) {
      var tx = document.createElementNS(NS, 'text');
      tx.setAttribute('x', p.x); tx.setAttribute('y', 384); tx.setAttribute('text-anchor', 'middle');
      tx.setAttribute('class', 'mlabel');
      tx.textContent = (i + 1) + '월';
      grid.appendChild(tx);
    });

    var d = 'M' + pts[0].x + ' ' + pts[0].y;
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i], xm = (a.x + b.x) / 2;
      d += ' C' + xm + ' ' + a.y + ' ' + xm + ' ' + b.y + ' ' + b.x + ' ' + b.y;
    }
    var line = $('.chart__line', svg);
    var area = $('.chart__area', svg);
    line.setAttribute('d', d);
    area.setAttribute('d', d + ' L' + pts[pts.length - 1].x + ' ' + (Y1 + 20) + ' L' + pts[0].x + ' ' + (Y1 + 20) + ' Z');

    var winter = $('.chart__winter', svg);
    winter.setAttribute('x', pts[0].x - 34); winter.setAttribute('y', Y0 - 14);
    winter.setAttribute('width', pts[1].x - pts[0].x + 68); winter.setAttribute('height', Y1 - Y0 + 34);
    winter.setAttribute('rx', 18);
    var tag = $('[data-winter-tag]', sec);
    if (tag) tag.style.left = ((pts[0].x - 30) / 1000 * 100) + '%';

    var dotsG = $('.chart__dots', svg);
    var dots = pts.map(function (p) {
      var c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', p.x); c.setAttribute('cy', p.y); c.setAttribute('r', 8);
      dotsG.appendChild(c);
      return c;
    });

    var pointer = $('.chart__pointer', svg);
    var pLine = $('.chart__pointer-line', svg);
    var pDot = $('.chart__pointer-dot', svg);
    var monthEl = $('[data-season-month]', sec);
    var valueEl = $('[data-season-value]', sec);
    var btns = $$('[data-month]', sec);
    var track = $('.season__track', sec);
    var chartBox = $('.season__chart', sec);
    var shownMonth = -1;
    var shown = { v: SEASON[0] };
    var valTween = null;

    function bez(a, b, s) {
      var xm = (a.x + b.x) / 2, u = 1 - s;
      return {
        x: u * u * u * a.x + 3 * u * u * s * xm + 3 * u * s * s * xm + s * s * s * b.x,
        y: a.y + (b.y - a.y) * (3 * s * s - 2 * s * s * s)
      };
    }

    function setMonth(m) {
      if (m === shownMonth) return;
      shownMonth = m;
      monthEl.textContent = String(m + 1);
      dots.forEach(function (c, i) { c.classList.toggle('is-on', i === m); });
      btns.forEach(function (b, i) { b.classList.toggle('is-on', i === m); b.setAttribute('aria-pressed', String(i === m)); });
      if (valTween) valTween.kill();
      if (motion) {
        valTween = gsap.to(shown, {
          v: SEASON[m], duration: 0.5, ease: 'power2.out',
          onUpdate: function () { valueEl.textContent = won(shown.v); }
        });
      } else {
        shown.v = SEASON[m];
        valueEl.textContent = won(SEASON[m]);
      }
    }

    function setPos(pos) {
      pos = clamp(pos, 0, pts.length - 1);
      var i = Math.min(Math.floor(pos), pts.length - 2);
      var p = bez(pts[i], pts[i + 1], pos - i);
      pLine.setAttribute('x1', p.x); pLine.setAttribute('x2', p.x);
      pLine.setAttribute('y1', p.y); pLine.setAttribute('y2', Y1 + 20);
      pDot.setAttribute('cx', p.x); pDot.setAttribute('cy', p.y);
      setMonth(Math.round(pos));
      var over = track.offsetWidth - chartBox.clientWidth;
      track.style.transform = over > 0 ? 'translate3d(' + (-over * pos / (pts.length - 1)) + 'px,0,0)' : '';
    }
    setPos(0);
    pointer.style.opacity = '1';

    var st = null;
    if (motion) {
      var len = line.getTotalLength();
      line.style.strokeDasharray = len;
      line.style.strokeDashoffset = len;
      pointer.style.opacity = '0';
      chartBox.addEventListener('reveal', function () {
        line.style.transition = 'stroke-dashoffset 1.8s cubic-bezier(.22,1,.36,1)';
        line.style.strokeDashoffset = '0';
        dots.forEach(function (c, k) { c.style.transitionDelay = (0.3 + k * 0.08) + 's'; });
        setTimeout(function () {
          pointer.style.transition = 'opacity .5s';
          pointer.style.opacity = '1';
          dots.forEach(function (c) { c.style.transitionDelay = ''; });
        }, 1200);
      });
      st = ST.create({
        trigger: sec, start: 'top top', end: '+=220%', pin: true, scrub: 0.6, anticipatePin: 1, invalidateOnRefresh: true,
        onUpdate: function (self) { setPos(self.progress * (pts.length - 1)); },
        onRefresh: function (self) { setPos(self.progress * (pts.length - 1)); }
      });
    }

    btns.forEach(function (b, i) {
      b.addEventListener('click', function () {
        if (st) scrollToY(st.start + (st.end - st.start) * i / (pts.length - 1) + 2);
        else setPos(i);
      });
    });
    window.addEventListener('resize', function () { setPos(st ? st.progress * (pts.length - 1) : shownMonth); });
  }

  /* K-POKE three.js exploded bowl */
  function webglOK() {
    try {
      var c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
    } catch (e) { return false; }
  }

  function initKpoke() {
    var sec = $('#kpoke');
    if (!sec) return;
    var canvas = $('.kpoke__canvas', sec);
    var stage = $('.kpoke__stage', sec);
    var THREE = window.THREE;
    function fail() { sec.classList.add('no-webgl'); }
    if (!THREE || !webglOK()) { fail(); return; }

    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (e) { fail(); return; }

    var mobile = window.innerWidth < 768;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.setClearColor(0x000000, 0);

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    var group = new THREE.Group();
    scene.add(group);

    var base = '../assets/gen/';
    var defs = [
      { src: 'm_salmon.webp', size: 3.7, ratio: 1091 / 1100, label: 0 },
      { src: 'i_lettuce.webp', size: 2.8, ratio: 1027 / 1100, label: 1 },
      { src: 'i_tomato.webp', size: 2.0, ratio: 1089 / 1100, label: 2 },
      { src: 'i_avocado.webp', size: 2.3, ratio: 969 / 1100, label: 3 },
      { src: 'i_salmon.webp', size: 2.2, ratio: 1050 / 1100, label: 4 },
      { src: 'i_egg.webp', size: 1.8, ratio: 1087 / 1100, label: 5 }
    ];
    if (mobile) {
      defs = defs.filter(function (d) { return d.label !== 2; });
      var tl = $('.kpoke__label[data-layer="2"]', sec);
      if (tl) tl.remove();
    }

    var loader = new THREE.TextureLoader();
    var aniso = renderer.capabilities.getMaxAnisotropy ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1;
    var dirty = true;
    var failed = false;

    var shadowTex = (function () {
      var c = document.createElement('canvas');
      c.width = c.height = 128;
      var g = c.getContext('2d');
      var grd = g.createRadialGradient(64, 64, 4, 64, 64, 64);
      grd.addColorStop(0, 'rgba(3,20,14,0.55)');
      grd.addColorStop(1, 'rgba(3,20,14,0)');
      g.fillStyle = grd;
      g.fillRect(0, 0, 128, 128);
      var t = new THREE.CanvasTexture(c);
      return t;
    })();
    var shadow = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.2), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.renderOrder = -1;
    group.add(shadow);

    var layers = defs.map(function (d, i) {
      var tex = loader.load(base + d.src, function () { dirty = true; }, undefined, function () {
        if (i === 0 && !failed) { failed = true; fail(); }
      });
      tex.encoding = THREE.sRGBEncoding;
      tex.anisotropy = aniso;
      var mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, alphaTest: 0.02 });
      var mesh = new THREE.Mesh(new THREE.PlaneGeometry(d.size, d.size * d.ratio), mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.renderOrder = i;
      var holder = new THREE.Group();
      holder.add(mesh);
      group.add(holder);
      var label = $('.kpoke__label[data-layer="' + d.label + '"]', sec);
      return { holder: holder, size: d.size, label: label, dir: i % 2 ? 1 : -1 };
    });

    var state = { p: reduce || !motion ? 0.85 : 0, mx: 0, my: 0, tx: 0, ty: 0 };
    var W = 1, H = 1;
    var camDist = 12;
    var v3 = new THREE.Vector3();
    var v3b = new THREE.Vector3();

    function resize() {
      var r = stage.getBoundingClientRect();
      W = Math.max(1, r.width); H = Math.max(1, r.height);
      renderer.setSize(W, H, false);
      var aspect = W / H;
      camera.aspect = aspect;
      var t = Math.tan(THREE.MathUtils.degToRad(15));
      camDist = Math.max(6.6 / (2 * t), 5.2 / (aspect * 2 * t));
      var el = THREE.MathUtils.degToRad(30);
      camera.position.set(0, Math.sin(el) * camDist, Math.cos(el) * camDist);
      camera.lookAt(0, 0.1, 0);
      camera.updateProjectionMatrix();
      dirty = true;
    }

    function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

    function layout(time) {
      var s = ease(clamp(state.p, 0, 1));
      var gap = 0.07 + s * 0.92;
      var n = layers.length;
      layers.forEach(function (L, i) {
        var bob = motion ? Math.sin(time * 0.0012 + i * 1.3) * 0.04 * s : 0;
        L.holder.position.y = i * gap + bob;
        L.holder.rotation.y = L.dir * s * 0.45 * (i ? 1 : 0.3);
      });
      group.position.y = -((n - 1) * gap) * 0.42;
      shadow.scale.setScalar(1 + s * 0.15);
      state.mx += (state.tx - state.mx) * 0.08;
      state.my += (state.ty - state.my) * 0.08;
      group.rotation.y = s * 0.35 + state.mx * 0.35;
      group.rotation.x = state.my * 0.12;
      group.rotation.z = -state.mx * 0.06;
      return s;
    }

    function placeLabels(s) {
      var op = clamp((s - 0.3) / 0.3, 0, 1);
      layers.forEach(function (L) {
        if (!L.label) return;
        L.holder.getWorldPosition(v3);
        v3b.copy(v3).project(camera);
        var cx = (v3b.x * 0.5 + 0.5) * W;
        v3.x += L.size * 0.42;
        v3.project(camera);
        var x = (v3.x * 0.5 + 0.5) * W;
        var y = (-v3.y * 0.5 + 0.5) * H;
        var maxX = W - (W < 768 ? 150 : 220);
        x = Math.min(Math.max(x, cx + 20), maxX);
        L.label.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + (y - 16).toFixed(1) + 'px,0)';
        L.label.style.opacity = op.toFixed(3);
      });
    }

    function render(time) {
      var s = layout(time || 0);
      renderer.render(scene, camera);
      placeLabels(s);
      dirty = false;
    }

    var running = false;
    var visible = false;
    var last = -1;
    function loop(time) {
      if (!running) return;
      var moving = Math.abs(state.tx - state.mx) > 0.001 || Math.abs(state.ty - state.my) > 0.001;
      if (motion || dirty || moving || state.p !== last) {
        render(time);
        last = state.p;
      }
      window.requestAnimationFrame(loop);
    }
    function setRun(on) {
      if (on && !running) { running = true; window.requestAnimationFrame(loop); }
      else if (!on) running = false;
    }

    resize();
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(stage);
    else window.addEventListener('resize', resize);

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        visible = en[0].isIntersecting;
        setRun(visible && !document.hidden);
      }, { rootMargin: '100px 0px' }).observe(sec);
    } else {
      setRun(true);
    }
    document.addEventListener('visibilitychange', function () { setRun(visible && !document.hidden); });

    if (fine && motion) {
      sec.addEventListener('pointermove', function (e) {
        var r = sec.getBoundingClientRect();
        state.tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
        state.ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
      });
      sec.addEventListener('pointerleave', function () { state.tx = 0; state.ty = 0; });
    }

    if (motion) {
      ST.create({
        trigger: sec, start: 'top top', end: '+=160%', pin: true, scrub: 0.8, anticipatePin: 1,
        onUpdate: function (self) { state.p = self.progress * 1.15; }
      });
    }
  }

  /* Menu */
  var MENU = [
    { ko: '불고기 포케', en: 'BULGOGI POKE', src: 'm_bulgogi.webp', w: 1100, h: 1085, desc: '달큰한 간장 불고기에 반숙란, 아보카도, 옥수수를 올린 온히어의 대표 K-포케입니다.' },
    { ko: '연어 포케', en: 'SALMON POKE', src: 'm_salmon.webp', w: 1100, h: 1091, desc: '큼직하게 썬 생연어에 아보카도, 풋콩, 오이를 듬뿍 담은 산뜻한 포케입니다.' },
    { ko: '제육 포케', en: 'SPICY PORK', src: 'm_spicypork.webp', w: 1100, h: 1098, desc: '매콤한 제육에 계란 프라이와 김치를 더해 한식 그대로의 감칠맛을 살렸습니다.' },
    { ko: '그릴드 치킨 샐러드', en: 'GRILLED CHICKEN', src: 'm_chicken.webp', w: 1100, h: 1090, desc: '불향 입힌 닭가슴살에 퀴노아, 병아리콩, 고구마를 더한 든든한 샐러드입니다.' },
    { ko: '두부 비빔 포케', en: 'TOFU BIBIM', src: 'm_tofu.webp', w: 1100, h: 1091, desc: '구운 두부와 나물, 버섯을 고추장 소스로 비벼 먹는 비빔밥 스타일 포케입니다.' },
    { ko: '스테이크 파스타 샐러드', en: 'STEAK PASTA', src: 'm_pasta.webp', w: 1100, h: 1088, desc: '스테이크와 푸실리, 루콜라, 방울토마토를 한 그릇에 담은 포만감 있는 샐러드입니다.' },
    { ko: '그릭요거트 볼', en: 'GREEK YOGURT', src: 'm_yogurt.webp', w: 1100, h: 1092, desc: '꾸덕한 그릭요거트에 블루베리, 그래놀라, 바나나를 올린 가벼운 한 끼입니다.' },
    { ko: '햇반 곤약밥 콜라보', en: 'CJ COLLAB', src: '../brand/cj_collab.webp', w: 1280, h: 768, desc: 'CJ제일제당 햇반 곤약밥과 함께한 콜라보 메뉴입니다. 더 가볍게 즐기는 K-포케를 선보입니다.', isNew: true }
  ];

  function initMenu() {
    var sec = $('#menu');
    if (!sec) return;
    var tabs = $$('[data-menu]', sec);
    var img = $('[data-menu-img]', sec);
    var spin = $('.menu__spin', sec);
    var plate = $('.menu__plate', sec);
    var nameEl = $('[data-menu-name]', sec);
    var descEl = $('[data-menu-desc]', sec);
    var noEl = $('[data-menu-no]', sec);
    var bg = $('[data-menu-bg]', sec);
    var cur = 0;
    var busy = false;
    var queued = null;
    var cache = {};

    function srcOf(m) { return '../assets/gen/' + m.src; }
    function preload() {
      MENU.forEach(function (m) {
        if (cache[m.src]) return;
        var im = new Image();
        im.decoding = 'async';
        im.src = srcOf(m);
        cache[m.src] = im;
      });
    }
    if ('IntersectionObserver' in window) {
      var pio = new IntersectionObserver(function (en) {
        if (en[0].isIntersecting) { preload(); pio.disconnect(); }
      }, { rootMargin: '600px 0px' });
      pio.observe(sec);
    } else preload();

    function applyData(i) {
      var m = MENU[i];
      img.src = srcOf(m);
      img.width = m.w; img.height = m.h;
      img.alt = m.ko;
      nameEl.textContent = m.ko;
      descEl.textContent = m.desc;
      noEl.textContent = (i < 9 ? '0' : '') + (i + 1);
      bg.textContent = m.en;
      plate.classList.toggle('is-new', !!m.isNew);
      plate.classList.toggle('is-flyer', !!m.isNew);
      tabs.forEach(function (t, k) {
        t.setAttribute('aria-selected', String(k === i));
        t.tabIndex = k === i ? 0 : -1;
      });
      var active = tabs[i];
      var list = active.closest('.menu__list');
      if (list && list.scrollWidth > list.clientWidth) {
        list.scrollTo({ left: active.parentNode.offsetLeft - 16, behavior: motion ? 'smooth' : 'auto' });
      }
    }

    function decode(i) {
      var im = cache[MENU[i].src];
      if (im && im.decode) return im.decode().catch(function () {});
      return Promise.resolve();
    }

    function go(i, dir) {
      i = (i + MENU.length) % MENU.length;
      if (i === cur) return;
      if (busy) { queued = [i, dir]; return; }
      dir = dir || (i > cur ? 1 : -1);
      if (!motion) { cur = i; applyData(i); return; }
      busy = true;
      preload();
      var tl = gsap.timeline({
        onComplete: function () {
          busy = false;
          if (queued) { var q = queued; queued = null; go(q[0], q[1]); }
        }
      });
      tl.to(spin, { rotation: dir * 150, scale: 0.45, xPercent: -dir * 30, opacity: 0, duration: 0.42, ease: 'power2.in' }, 0)
        .to(bg, { xPercent: -dir * 40, opacity: 0, duration: 0.42, ease: 'power2.in' }, 0)
        .to([nameEl, descEl], { y: -14, opacity: 0, duration: 0.3, ease: 'power2.in' }, 0)
        .add(function () {
          tl.pause();
          decode(i).then(function () {
            cur = i;
            applyData(i);
            tl.resume();
          });
        })
        .fromTo(spin, { rotation: -dir * 150, scale: 0.45, xPercent: dir * 30, opacity: 0 }, { rotation: 0, scale: 1, xPercent: 0, opacity: 1, duration: 0.95, ease: 'back.out(1.3)', immediateRender: false })
        .fromTo(bg, { xPercent: dir * 40, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 0.9, ease: 'power3.out', immediateRender: false }, '<')
        .fromTo([nameEl, descEl], { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.06, ease: 'power3.out', immediateRender: false }, '<0.1');
    }

    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { go(i); });
      t.addEventListener('keydown', function (e) {
        var k = e.key;
        var n = null;
        if (k === 'ArrowRight' || k === 'ArrowDown') n = i + 1;
        else if (k === 'ArrowLeft' || k === 'ArrowUp') n = i - 1;
        else if (k === 'Home') n = 0;
        else if (k === 'End') n = MENU.length - 1;
        if (n === null) return;
        e.preventDefault();
        n = (n + MENU.length) % MENU.length;
        tabs[n].focus();
        go(n, k === 'ArrowLeft' || k === 'ArrowUp' ? -1 : 1);
      });
    });
    var prev = $('[data-menu-prev]', sec);
    var next = $('[data-menu-next]', sec);
    if (prev) prev.addEventListener('click', function () { go(cur - 1, -1); });
    if (next) next.addEventListener('click', function () { go(cur + 1, 1); });

    var sx = null;
    plate.addEventListener('pointerdown', function (e) { sx = e.clientX; });
    plate.addEventListener('pointerup', function (e) {
      if (sx === null) return;
      var dx = e.clientX - sx;
      sx = null;
      if (Math.abs(dx) > 50) go(cur + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    });
    plate.addEventListener('pointercancel', function () { sx = null; });
  }

  /* Frame scroll */
  var STEPS = [
    '로메인과 적채를 먼저 깔아 한 그릇의 바탕을 만듭니다.',
    '옥수수, 풋콩, 아보카도를 정해진 자리에 올립니다.',
    '스테이크와 반숙란으로 든든함을 더합니다.',
    '깨를 뿌리면 매장 어디서나 같은 한 그릇이 완성됩니다.'
  ];

  function initBuild() {
    var sec = $('#build');
    if (!sec) return;
    var canvas = $('.build__canvas', sec);
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var N = 81;
    var small = window.innerWidth < 768;
    var prefix = '../assets/frames/' + (small ? 'm_' : 'f_');
    var imgs = new Array(N);
    var ok = new Array(N);
    var cur = 0;
    var drawn = -1;
    var steps = $$('.build__steps li', sec);
    var bar = $('.build__bar', sec);
    var cap = $('[data-build-caption]', sec);
    var curStep = -1;

    function src(i) { var n = String(i + 1); while (n.length < 3) n = '0' + n; return prefix + n + '.webp'; }

    function load(i) {
      return new Promise(function (res) {
        if (imgs[i]) { res(); return; }
        var im = new Image();
        im.decoding = 'async';
        im.onload = function () { ok[i] = true; res(); if (Math.abs(i - cur) < 3 || drawn < 0) paint(); };
        im.onerror = function () { res(); };
        im.src = src(i);
        imgs[i] = im;
      });
    }

    function nearest(i) {
      for (var d = 0; d < N; d++) {
        if (i - d >= 0 && ok[i - d]) return i - d;
        if (i + d < N && ok[i + d]) return i + d;
      }
      return -1;
    }

    function size() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = canvas.clientWidth, h = canvas.clientHeight;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      drawn = -1;
      paint();
    }

    function paint() {
      var k = nearest(cur);
      if (k < 0 || k === drawn) return;
      var im = imgs[k];
      var cw = canvas.width, ch = canvas.height;
      var s = Math.max(cw / im.naturalWidth, ch / im.naturalHeight);
      var dw = im.naturalWidth * s, dh = im.naturalHeight * s;
      var shift = window.innerWidth >= 1024 ? cw * 0.06 : 0;
      ctx.fillStyle = '#03140E';
      ctx.fillRect(0, 0, cw, ch);
      ctx.drawImage(im, (cw - dw) / 2 + shift, (ch - dh) / 2, dw, dh);
      drawn = k;
    }

    function setStep(n) {
      if (n === curStep) return;
      curStep = n;
      steps.forEach(function (li, i) {
        li.classList.toggle('is-on', i === n);
        li.classList.toggle('is-done', i < n);
      });
      cap.textContent = STEPS[n];
    }

    function setProgress(p) {
      cur = clamp(Math.round(p * (N - 1)), 0, N - 1);
      paint();
      bar.style.setProperty('--p', p.toFixed(4));
      setStep(p < 0.28 ? 0 : p < 0.58 ? 1 : p < 0.8 ? 2 : 3);
    }

    function loadRest(order) {
      var i = 0;
      var conc = 4;
      function next() {
        if (i >= order.length) return;
        var k = order[i++];
        load(k).then(next);
      }
      for (var c = 0; c < conc; c++) next();
    }

    window.addEventListener('resize', size);

    if (!motion) {
      cur = N - 1;
      load(N - 1).then(function () { size(); });
      steps.forEach(function (li) { li.classList.add('is-done'); });
      bar.style.setProperty('--p', 1);
      cap.textContent = STEPS[3];
      return;
    }

    setProgress(0);
    load(0).then(function () {
      size();
      var rest = [];
      for (var i = 1; i < N; i++) rest.push(i);
      if (document.readyState === 'complete') loadRest(rest);
      else window.addEventListener('load', function () { loadRest(rest); });
    });

    ST.create({
      trigger: sec, start: 'top top', end: '+=300%', pin: true, scrub: 0.4, anticipatePin: 1,
      onUpdate: function (self) { setProgress(self.progress); }
    });
  }

  /* Change (before → after) */
  function initChange() {
    var sec = $('#change');
    if (!sec) return;
    var nums = $$('[data-change]', sec).map(function (el) {
      var a = el.getAttribute('data-change').split(',');
      return { el: el, from: parseFloat(a[0]), to: parseFloat(a[1]), dec: parseInt(a[2], 10) || 0 };
    });
    var gauges = $$('[data-gauge]', sec).map(function (el) {
      var a = el.getAttribute('data-gauge').split(',');
      return { el: el, from: parseFloat(a[0]), to: parseFloat(a[1]) };
    });

    function set(p) {
      var e = p >= 1 ? 1 : 1 - Math.pow(1 - p, 2);
      nums.forEach(function (n) {
        var v = lerp(n.from, n.to, e);
        if (e >= 1) n.el.textContent = n.to % 1 ? n.to.toFixed(n.dec) : won(n.to);
        else n.el.textContent = n.dec ? v.toFixed(n.dec) : won(v);
      });
      gauges.forEach(function (g) { g.el.style.setProperty('--g', lerp(g.from, g.to, e).toFixed(4)); });
      sec.style.setProperty('--p', e.toFixed(4));
      sec.classList.toggle('is-done', p > 0.82);
    }

    if (!motion) { set(1); return; }
    set(0);
    if (window.innerWidth < 768) {
      ST.create({
        trigger: $('.change__rows', sec), start: 'top 80%', end: 'bottom 45%', scrub: 0.5,
        onUpdate: function (self) { set(self.progress); }
      });
      return;
    }
    ST.create({
      trigger: sec, start: 'top top', end: '+=130%', pin: true, scrub: 0.5, anticipatePin: 1,
      onUpdate: function (self) { set(clamp(self.progress / 0.85, 0, 1)); }
    });
  }

  /* Loyal slot */
  function initSlot() {
    $$('[data-slot]').forEach(function (wrap) {
      var cols = $$('.slot__col', wrap);
      cols.forEach(function (col, ci) {
        var d = parseInt(col.getAttribute('data-digit'), 10);
        var inner = document.createElement('span');
        var seq = [];
        for (var r = 0; r < 2; r++) for (var k = 0; k < 10; k++) seq.push(k);
        for (var j = 0; j <= d; j++) seq.push(j);
        seq.forEach(function (n) {
          var s = document.createElement('span');
          s.textContent = String(n);
          inner.appendChild(s);
        });
        col.textContent = '';
        col.appendChild(inner);
        var final = 'translateY(-' + (seq.length - 1) + 'em)';
        inner.style.transitionDuration = (2 + ci * 0.5) + 's';
        if (!motion) {
          inner.style.transition = 'none';
          inner.style.transform = final;
          return;
        }
        col.setAttribute('data-final', final);
      });
      if (!motion) return;
      ST.create({
        trigger: wrap, start: 'top 85%', once: true,
        onEnter: function () {
          cols.forEach(function (col) { col.firstChild.style.transform = col.getAttribute('data-final'); });
        }
      });
    });
  }

  /* Reviews */
  function initReviews() {
    var el = $('.review__swiper');
    if (!el || typeof window.Swiper !== 'function') return;
    var pager = $('.review__pager');
    var total = $$('.swiper-slide', el).length;
    var sw = new window.Swiper(el, {
      slidesPerView: 'auto',
      centeredSlides: true,
      spaceBetween: 24,
      speed: 700,
      rewind: true,
      grabCursor: true,
      keyboard: { enabled: true, onlyInViewport: true },
      a11y: { prevSlideMessage: '이전 리뷰', nextSlideMessage: '다음 리뷰', slideLabelMessage: '{{index}} / {{slidesLength}}' },
      navigation: { nextEl: $('[data-review-next]'), prevEl: $('[data-review-prev]') },
      autoplay: motion ? { delay: 3400, disableOnInteraction: false, pauseOnMouseEnter: true } : false,
      on: {
        init: function (s) { if (pager) pager.style.setProperty('--p', ((s.realIndex + 1) / total).toFixed(3)); },
        slideChange: function (s) { if (pager) pager.style.setProperty('--p', ((s.realIndex + 1) / total).toFixed(3)); }
      }
    });
    if (motion && sw.autoplay && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        if (en[0].isIntersecting) sw.autoplay.start(); else sw.autoplay.stop();
      }).observe(el);
    }
  }

  /* Store */
  function initStore() {
    var sec = $('#store');
    if (!sec) return;
    var pin = $('.store__pin', sec);
    if (motion) {
      sec.style.setProperty('--p', 0);
      ST.create({
        trigger: pin, start: 'top top', end: '+=130%', pin: true, scrub: 0.6, anticipatePin: 1,
        onUpdate: function (self) { sec.style.setProperty('--p', self.progress.toFixed(4)); }
      });
    }

    var tabs = $$('[role="tab"]', $('.tabs', sec));
    function select(i, focus) {
      tabs.forEach(function (t, k) {
        var on = k === i;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute('aria-controls'));
        if (!panel) return;
        panel.hidden = !on;
        panel.classList.toggle('is-on', on);
        $$('video', panel).forEach(function (v) {
          if (!on) v.pause();
          else if (motion) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); }
        });
      });
      if (focus) tabs[i].focus();
      if (hasGsap) ST.refresh();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(i); });
      t.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          select((i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length, true);
        }
      });
    });
  }

  /* Benefit drag */
  function initBenefit() {
    var vp = $('.benefit__viewport');
    if (!vp) return;
    var prog = $('.benefit__progress');
    var cards = $$('.bf', vp);
    function update() {
      var max = vp.scrollWidth - vp.clientWidth;
      var p = max > 0 ? (vp.scrollLeft + vp.clientWidth) / vp.scrollWidth : 1;
      if (prog) prog.style.setProperty('--p', clamp(p, 0.08, 1).toFixed(3));
    }
    vp.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();

    function step(dir) {
      var w = cards[0] ? cards[0].getBoundingClientRect().width + 20 : 300;
      vp.scrollBy({ left: dir * w, behavior: reduce ? 'auto' : 'smooth' });
    }
    var p = $('[data-bf-prev]');
    var n = $('[data-bf-next]');
    if (p) p.addEventListener('click', function () { step(-1); });
    if (n) n.addEventListener('click', function () { step(1); });
    vp.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    });

    var down = false, sx = 0, sl = 0, moved = 0;
    vp.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      down = true; sx = e.clientX; sl = vp.scrollLeft; moved = 0;
    });
    window.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - sx;
      moved = Math.max(moved, Math.abs(dx));
      if (moved > 4) vp.classList.add('is-drag');
      vp.scrollLeft = sl - dx;
    });
    function end() {
      if (!down) return;
      down = false;
      vp.classList.remove('is-drag');
    }
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    vp.addEventListener('dragstart', function (e) { e.preventDefault(); });
  }

  /* Process line */
  function initProcess() {
    var list = $('.process__list');
    if (!list) return;
    var items = $$('li', list);
    function set(p) {
      list.style.setProperty('--p', p.toFixed(4));
      items.forEach(function (li, i) { li.classList.toggle('is-on', p >= i / (items.length - 1) - 0.02); });
    }
    if (!motion) { set(1); return; }
    set(0);
    ST.create({
      trigger: list, start: 'top 78%', end: 'bottom 45%', scrub: 0.5,
      onUpdate: function (self) { set(self.progress); }
    });
  }

  /* Videos */
  function initVideos() {
    $$('video[data-auto]').forEach(function (v) {
      v.muted = true;
      if (!motion) {
        v.removeAttribute('autoplay');
        v.autoplay = false;
        v.pause();
        v.controls = true;
        return;
      }
      if (!('IntersectionObserver' in window)) return;
      new IntersectionObserver(function (en) {
        if (en[0].isIntersecting && !v.closest('[hidden]')) {
          var pr = v.play();
          if (pr && pr.catch) pr.catch(function () {});
        } else v.pause();
      }, { threshold: 0.15 }).observe(v);
    });
  }

  /* Forms */
  function fmtPhone(v) {
    var d = v.replace(/\D/g, '').slice(0, 11);
    if (d.indexOf('02') === 0) {
      d = d.slice(0, 10);
      if (d.length < 3) return d;
      if (d.length < 6) return d.slice(0, 2) + '-' + d.slice(2);
      if (d.length < 10) return d.slice(0, 2) + '-' + d.slice(2, 5) + '-' + d.slice(5);
      return d.slice(0, 2) + '-' + d.slice(2, 6) + '-' + d.slice(6);
    }
    if (d.length < 4) return d;
    if (d.length < 8) return d.slice(0, 3) + '-' + d.slice(3);
    if (d.length < 11) return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
    return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
  }
  var PHONE_RE = /^0\d{1,2}-\d{3,4}-\d{4}$/;
  var NAME_RE = /^[가-힣a-zA-Z\s]{2,20}$/;

  function nameError(v) {
    v = v.trim();
    if (!v) return '이름을 입력해 주세요.';
    if (!NAME_RE.test(v)) return '이름은 한글 또는 영문 2자 이상으로 입력해 주세요.';
    return '';
  }
  function phoneError(v) {
    v = v.trim();
    if (!v) return '연락받으실 전화번호를 입력해 주세요.';
    if (!PHONE_RE.test(v)) return '전화번호 형식을 확인해 주세요. 예: 010-1234-5678';
    return '';
  }

  function initForms() {
    $$('input[type="tel"]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        var pos = inp.value.length;
        inp.value = fmtPhone(inp.value);
        if (document.activeElement === inp && pos === inp.value.length) inp.setSelectionRange(pos, pos);
      });
    });

    var form = $('#contact-form');
    if (form) {
      var done = $('.form__done');
      var tried = false;
      var fName = $('#f-name'), fRegion = $('#f-region'), fPhone = $('#f-phone'), fAgree = $('#f-agree');
      var checks = {
        name: function () { return nameError(fName.value); },
        region: function () { return fRegion.value ? '' : '희망 지역을 선택해 주세요.'; },
        phone: function () { return phoneError(fPhone.value); },
        agree: function () { return fAgree.checked ? '' : '개인정보 수집 및 이용에 동의해 주세요.'; }
      };
      var fields = { name: '#f-name', region: '#f-region', phone: '#f-phone', agree: '#f-agree' };

      function show(key, msg) {
        var inp = $(fields[key]);
        var box = inp.closest('.field');
        var err = $('#' + inp.id + '-err');
        box.classList.toggle('is-error', !!msg);
        inp.setAttribute('aria-invalid', msg ? 'true' : 'false');
        if (err) err.textContent = msg;
      }
      function validate() {
        var first = null;
        Object.keys(checks).forEach(function (k) {
          var msg = checks[k]();
          show(k, msg);
          if (msg && !first) first = $(fields[k]);
        });
        return first;
      }
      Object.keys(fields).forEach(function (k) {
        var inp = $(fields[k]);
        var ev = inp.type === 'checkbox' || inp.tagName === 'SELECT' ? 'change' : 'blur';
        inp.addEventListener(ev, function () { if (tried) show(k, checks[k]()); });
        inp.addEventListener('input', function () { if (tried && inp.closest('.field').classList.contains('is-error')) show(k, checks[k]()); });
      });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        tried = true;
        var first = validate();
        if (first) { first.focus(); return; }
        var nm = $('[data-done-name]', done);
        if (nm) nm.textContent = fName.value.trim();
        form.hidden = true;
        done.hidden = false;
        done.focus();
        if (hasGsap) ST.refresh();
      });
      var again = $('[data-form-reset]');
      if (again) again.addEventListener('click', function () {
        form.reset();
        tried = false;
        Object.keys(fields).forEach(function (k) { show(k, ''); });
        done.hidden = true;
        form.hidden = false;
        $('#f-name').focus();
        if (hasGsap) ST.refresh();
      });
    }

    var dock = $('#dock-form');
    if (dock) {
      var msgEl = $('.dock__msg', dock);
      var hideT = 0;
      function say(t) {
        msgEl.textContent = t;
        msgEl.classList.add('is-show');
        clearTimeout(hideT);
        hideT = setTimeout(function () { msgEl.classList.remove('is-show'); }, 3600);
      }
      dock.addEventListener('submit', function (e) {
        e.preventDefault();
        var n = $('#d-name'), p = $('#d-phone'), a = $('#d-agree');
        var en = nameError(n.value), ep = phoneError(p.value), ea = a.checked ? '' : '개인정보 수집·이용에 동의해 주세요.';
        n.classList.toggle('is-error', !!en); n.setAttribute('aria-invalid', en ? 'true' : 'false');
        p.classList.toggle('is-error', !!ep); p.setAttribute('aria-invalid', ep ? 'true' : 'false');
        a.closest('label').classList.toggle('is-error', !!ea);
        var first = en ? n : ep ? p : ea ? a : null;
        if (first) { say(en || ep || ea); first.focus(); return; }
        say(n.value.trim() + '님, 상담 신청이 접수되었습니다. 곧 연락드리겠습니다.');
        dock.reset();
      });
      ['#d-name', '#d-phone'].forEach(function (s) {
        var el = $(s);
        el.addEventListener('input', function () { el.classList.remove('is-error'); el.removeAttribute('aria-invalid'); });
      });
      $('#d-agree').addEventListener('change', function () { this.closest('label').classList.remove('is-error'); });
    }
  }

  /* Boot */
  run('scroll', initScroll);
  run('anchors', initAnchors);
  run('header', initHeader);
  run('dock', initDock);
  run('hero', initHero);
  /* pinned sections in page order */
  run('season', initSeason);
  run('kpoke', initKpoke);
  run('menu', initMenu);
  run('build', initBuild);
  run('change', initChange);
  run('store', initStore);
  /* the rest */
  run('parallax', initParallax);
  run('tilt', initTilt);
  run('reveal', initReveal);
  run('counts', initCounts);
  run('slot', initSlot);
  run('reviews', initReviews);
  run('benefit', initBenefit);
  run('process', initProcess);
  run('videos', initVideos);
  run('forms', initForms);

  if (hasGsap) {
    var refresh = function () { ST.refresh(); };
    var refreshT = 0;
    var softRefresh = function () {
      clearTimeout(refreshT);
      refreshT = setTimeout(refresh, 400);
    };
    window.addEventListener('load', function () {
      refresh();
      setTimeout(function () { refresh(); sweepReveal(); }, 600);
    });
    $$('img').forEach(function (im) {
      if (!im.complete) im.addEventListener('load', softRefresh, { once: true });
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
    var sweepT = 0;
    window.addEventListener('scroll', function () {
      clearTimeout(sweepT);
      sweepT = setTimeout(sweepReveal, 250);
    }, { passive: true });
  }
})();
