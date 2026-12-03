(function () {
  'use strict';

  var win = window;
  var doc = document;
  var root = doc.documentElement;
  var reduced = win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = typeof win.gsap !== 'undefined' && typeof win.ScrollTrigger !== 'undefined';
  var lenis = null;

  function $(s, c) { return (c || doc).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }
  function safe(name, fn) {
    try { fn(); } catch (err) { if (win.console && console.warn) { console.warn('[' + name + ']', err); } }
  }
  function pad(n, l) { n = String(n); while (n.length < l) { n = '0' + n; } return n; }
  function comma(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  if (hasGsap) { win.gsap.registerPlugin(win.ScrollTrigger); }

  /* ===== Smooth scroll ===== */
  function initLenis() {
    if (reduced || typeof win.Lenis === 'undefined') { return; }
    lenis = new win.Lenis({ lerp: 0.11, smoothWheel: true });
    if (hasGsap) {
      lenis.on('scroll', win.ScrollTrigger.update);
      win.gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
      win.gsap.ticker.lagSmoothing(0);
    } else {
      var loop = function (t) { lenis.raf(t); win.requestAnimationFrame(loop); };
      win.requestAnimationFrame(loop);
    }
  }

  function scrollToTarget(target) {
    var hdr = $('#hdr');
    var off = hdr ? -hdr.offsetHeight + 1 : 0;
    if (lenis) { lenis.scrollTo(target, { offset: off, duration: 1.2 }); return; }
    var y = typeof target === 'number' ? target : target.getBoundingClientRect().top + win.pageYOffset + off;
    win.scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
  }

  function initAnchors() {
    $$('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var id = a.getAttribute('href');
        if (id.length < 2) { return; }
        var t = $(id);
        if (!t) { return; }
        e.preventDefault();
        scrollToTarget(id === '#top' ? 0 : t);
        if (id === '#contact') {
          win.setTimeout(function () { var f = $('#fName'); if (f) { f.focus({ preventScroll: true }); } }, 1100);
        }
      });
    });
    var top = $('#toTop');
    if (top) { top.addEventListener('click', function () { scrollToTarget(0); }); }
  }

  /* ===== Header: progress, hide, active nav ===== */
  function initHeader() {
    var hdr = $('#hdr');
    var bar = $('#readBar');
    var toTop = $('#toTop');
    var qbar = $('#qbar');
    var hero = $('.hero');
    var contact = $('#contact');
    var ftr = $('.ftr');
    var lastY = 0;
    var contactIn = false;
    var ticking = false;

    function update() {
      ticking = false;
      var y = win.pageYOffset;
      var max = doc.documentElement.scrollHeight - win.innerHeight;
      if (bar) { bar.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')'; }
      if (hdr) {
        /* 방향이 바뀐 지점(lastY)에서 일정 거리 이상 움직였을 때만 상태를 바꾼다 */
        if (y <= 400) { hdr.classList.remove('is-hide'); lastY = y; }
        else if (y > lastY + 6) { hdr.classList.add('is-hide'); lastY = y; }
        else if (y < lastY - 40) { hdr.classList.remove('is-hide'); lastY = y; }
        else if (hdr.classList.contains('is-hide') ? y > lastY : y < lastY) { lastY = y; }
      }
      var past = hero ? y > hero.offsetHeight * 0.7 : y > 500;
      if (toTop) { toTop.classList.toggle('is-show', past); }
      if (qbar) { qbar.classList.toggle('is-show', past && !contactIn); }
    }
    function onScroll() { if (!ticking) { ticking = true; win.requestAnimationFrame(update); } }
    win.addEventListener('scroll', onScroll, { passive: true });
    update();

    if ('IntersectionObserver' in win) {
      var seen = {};
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { seen[en.target === contact ? 'c' : 'f'] = en.isIntersecting; });
        contactIn = !!(seen.c || seen.f);
        update();
      }, { threshold: 0.15 });
      if (contact) { io.observe(contact); }
      if (ftr) { io.observe(ftr); }

      var links = $$('.hdr__nav a');
      var map = {};
      links.forEach(function (l) { var s = $(l.getAttribute('href')); if (s) { map[s.id] = l; } });
      var navIo = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          var l = map[en.target.id];
          if (l && en.isIntersecting) {
            links.forEach(function (x) { x.classList.remove('is-on'); });
            l.classList.add('is-on');
          }
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      Object.keys(map).forEach(function (id) { navIo.observe(doc.getElementById(id)); });
    }
  }

  /* ===== Reveal on scroll (once) ===== */
  var revealSel = [
    '.sec-head', '.stat', '.pcard', '.vs', '.case__payback', '.ph', '.pw', '.menu__swiper',
    '.collab', '.bubbles', '.lunch', '.rcol', '.pt__in', '.bcard', '.ctable tbody tr',
    '.step', '.contact__photo', '.contact__form .field'
  ];
  function setIndexes() {
    ['.mcard', '.bubble', '.bcard', '.step', '.contact__form .field'].forEach(function (sel) {
      $$(sel).forEach(function (el) {
        var sibs = Array.prototype.filter.call(el.parentNode.children, function (c) { return c.className === el.className; });
        el.style.setProperty('--n', sibs.indexOf(el));
      });
    });
  }
  function initReveal() {
    setIndexes();
    var els = $$(revealSel.join(','));
    if (reduced || !('IntersectionObserver' in win)) {
      els.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (el) { io.observe(el); });
    /* failsafe: anything already passed (e.g. jump via anchor) becomes visible */
    win.addEventListener('scroll', function () {
      var vh = win.innerHeight;
      els.forEach(function (el) {
        if (!el.classList.contains('is-in') && el.getBoundingClientRect().bottom < vh) { el.classList.add('is-in'); }
      });
    }, { passive: true });
  }

  /* ===== Count-up ===== */
  function initCount() {
    var els = $$('[data-count]');
    function run(el) {
      var to = parseFloat(el.getAttribute('data-count')) || 0;
      var useComma = el.hasAttribute('data-comma');
      var fmt = function (v) { v = Math.round(v); return useComma ? comma(v) : String(v); };
      if (reduced) { el.textContent = fmt(to); return; }
      var start = null;
      var dur = 1700;
      el.textContent = fmt(0);
      function step(t) {
        if (!start) { start = t; }
        var p = Math.min(1, (t - start) / dur);
        var e = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
        el.textContent = fmt(to * e);
        if (p < 1) { win.requestAnimationFrame(step); }
      }
      win.requestAnimationFrame(step);
    }
    if (!('IntersectionObserver' in win)) { return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { run(en.target); io.unobserve(en.target); }
      });
    }, { threshold: 0.4 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ===== Hero: intro, slot, glitch ===== */
  function buildSlot(el) {
    var target = el.getAttribute('data-slot');
    var txt = $('.slot__txt', el);
    if (!txt || !target) { return []; }
    txt.textContent = '';
    txt.setAttribute('aria-hidden', 'true');
    var strips = [];
    target.split('').forEach(function (ch, i) {
      if (/\d/.test(ch)) {
        var col = doc.createElement('span');
        col.className = 'slot__col';
        var strip = doc.createElement('span');
        strip.className = 'slot__strip';
        var turns = 2 + (i % 3);
        for (var r = 0; r < turns; r++) {
          for (var d = 0; d < 10; d++) { var s = doc.createElement('span'); s.textContent = d; strip.appendChild(s); }
        }
        var last = doc.createElement('span');
        last.textContent = ch;
        strip.appendChild(last);
        strip.style.transitionDelay = (i * 0.06) + 's';
        col.appendChild(strip);
        txt.appendChild(col);
        strips.push({ el: strip, count: turns * 10 });
      } else {
        var sep = doc.createElement('span');
        sep.className = 'slot__sep';
        sep.textContent = ch;
        txt.appendChild(sep);
      }
    });
    return strips;
  }

  function initHero() {
    var hero = $('.hero');
    if (!hero) { return; }
    var strips = reduced ? [] : buildSlot($('.slot', hero));
    var glitches = $$('.hero .glitch');

    function rollSlot() {
      strips.forEach(function (s) { s.el.style.transform = 'translateY(-' + s.count + 'em)'; });
    }
    function glitchOnce() {
      glitches.forEach(function (g, i) {
        win.setTimeout(function () {
          g.classList.remove('is-glitch');
          void g.offsetWidth;
          g.classList.add('is-glitch');
        }, i * 140);
      });
    }

    win.requestAnimationFrame(function () {
      hero.classList.add('is-in');
      if (reduced) { return; }
      win.setTimeout(glitchOnce, 1500);
      win.setTimeout(rollSlot, 900);
      win.setInterval(function () {
        if (win.pageYOffset < win.innerHeight && !doc.hidden) { glitchOnce(); }
      }, 7000);
    });

    if (!reduced && hasGsap) {
      var gsap = win.gsap;
      gsap.to('.hero__bowl', { yPercent: 18, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
      gsap.to('.hero__title', { yPercent: -22, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
      gsap.to('.hero__vid', { scale: 1.15, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
    }
  }

  /* ===== Mouse tilt ===== */
  function initTilt() {
    if (reduced || !win.matchMedia('(hover: hover) and (pointer: fine)').matches) { return; }
    $$('[data-tilt]').forEach(function (el) {
      var inner = el.classList.contains('hero__bowl') ? $('.tear', el) : el;
      var max = el.classList.contains('hero__bowl') ? 14 : 8;
      var zone = el.classList.contains('hero__bowl') ? $('.hero') : el;
      zone.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        inner.style.transform = 'perspective(900px) rotateY(' + (x * max).toFixed(2) + 'deg) rotateX(' + (-y * max).toFixed(2) + 'deg)';
      });
      zone.addEventListener('mouseleave', function () { inner.style.transform = ''; });
    });
  }

  /* ===== Sticky stack cards ===== */
  function initStack() {
    var cards = $$('.pcard');
    var c2 = $('.pcard[data-card="2"]');
    if (c2 && !reduced && 'IntersectionObserver' in win) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { c2.classList.add('is-shake'); io.disconnect(); }
        });
      }, { threshold: 0.4 });
      io.observe(c2);
    }
    if (reduced || !hasGsap) { return; }
    var gsap = win.gsap;
    gsap.matchMedia().add('(min-width: 1024px) and (min-height: 761px)', function () {
      cards.forEach(function (card, i) {
        var next = cards[i + 1];
        if (!next) { return; }
        gsap.to(card, {
          scale: 0.92, filter: 'brightness(.55)', ease: 'none',
          scrollTrigger: { trigger: next, start: 'top bottom', end: 'top 20%', scrub: true }
        });
      });
    });
  }

  /* ===== Case before/after ===== */
  function initVs() {
    var vs = $('.vs');
    if (!vs) { return; }
    var val = $('.vs__val', vs);
    var when = $('.vs__when', vs);
    var btns = $$('.vs__btn', vs);
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        var st = b.getAttribute('data-vs');
        if (vs.getAttribute('data-state') === st) { return; }
        vs.setAttribute('data-state', st);
        btns.forEach(function (x) {
          var on = x === b;
          x.classList.toggle('is-on', on);
          x.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        when.textContent = b.textContent;
        val.textContent = val.getAttribute('data-' + st);
        val.classList.remove('is-flip');
        void val.offsetWidth;
        val.classList.add('is-flip');
      });
    });
  }

  /* ===== Frame scroll (recipe) ===== */
  function initRecipe() {
    var sec = $('#recipe');
    var canvas = $('#recipeCanvas');
    if (!sec || !canvas || !canvas.getContext) { return; }
    if (reduced || !hasGsap) { root.classList.add('no-pin'); return; }
    var ctx = canvas.getContext('2d');
    var TOTAL = 81;
    var mobile = win.innerWidth < 768;
    var prefix = mobile ? 'm_' : 'f_';
    var frames = new Array(TOTAL);
    var current = 0;
    var steps = $$('.ostep', sec);
    var words = steps.map(function (s) { return $('.ostep__w', s); });
    var navs = $$('.recipe__nav li', sec);
    var prog = $('#recipeProg');
    var bounds = [0, 0.3, 0.55, 0.8, 1];
    var activeStep = -1;

    function src(i) { return '../assets/frames/' + prefix + pad(i + 1, 3) + '.webp'; }

    function size() {
      var dpr = Math.min(win.devicePixelRatio || 1, 2);
      var w = canvas.clientWidth;
      var h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      draw(current);
    }

    function nearest(i) {
      for (var d = 0; d < TOTAL; d++) {
        if (frames[i - d] && frames[i - d].complete && frames[i - d].naturalWidth) { return frames[i - d]; }
        if (frames[i + d] && frames[i + d].complete && frames[i + d].naturalWidth) { return frames[i + d]; }
      }
      return null;
    }

    function draw(i) {
      var img = nearest(i);
      if (!img) { return; }
      var cw = canvas.width;
      var ch = canvas.height;
      var iw = img.naturalWidth;
      var ih = img.naturalHeight;
      var s = Math.max(cw / iw, ch / ih);
      var w = iw * s;
      var h = ih * s;
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, cw, ch);
      ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
    }

    function load(i) {
      return new Promise(function (resolve) {
        var img = new Image();
        img.decoding = 'async';
        img.onload = function () { resolve(); };
        img.onerror = function () { resolve(); };
        img.src = src(i);
        frames[i] = img;
      });
    }

    function loadAll() {
      var next = 1;
      function worker() {
        if (next >= TOTAL) { return Promise.resolve(); }
        var i = next++;
        return load(i).then(function () {
          if (Math.abs(i - current) < 3) { draw(current); }
          return worker();
        });
      }
      return Promise.all([worker(), worker(), worker(), worker()]);
    }

    function setStep(p) {
      var idx = 0;
      for (var k = 0; k < 4; k++) { if (p >= bounds[k]) { idx = k; } }
      var local = clamp((p - bounds[idx]) / (bounds[idx + 1] - bounds[idx]), 0, 1);
      if (words[idx]) { words[idx].style.setProperty('--fill', local.toFixed(3)); }
      if (idx !== activeStep) {
        activeStep = idx;
        steps.forEach(function (s, j) {
          s.classList.toggle('is-on', j === idx);
          if (j < idx && words[j]) { words[j].style.setProperty('--fill', '1'); }
          if (j > idx && words[j]) { words[j].style.setProperty('--fill', '0'); }
        });
        navs.forEach(function (n, j) {
          n.classList.toggle('is-on', j === idx);
          n.classList.toggle('is-done', j < idx);
        });
      }
    }

    load(0).then(function () {
      root.classList.add('has-canvas');
      size();
      loadAll();
    });

    win.ScrollTrigger.create({
      trigger: sec,
      start: 'top top',
      end: '+=280%',
      pin: true,
      scrub: 0.4,
      anticipatePin: 1,
      onUpdate: function (self) {
        var p = self.progress;
        var f = Math.min(TOTAL - 1, Math.round(p * (TOTAL - 1)));
        if (f !== current) { current = f; draw(f); }
        if (prog) { prog.style.transform = 'scaleX(' + p.toFixed(4) + ')'; }
        setStep(p);
      }
    });
    setStep(0);

    var rt;
    win.addEventListener('resize', function () { win.clearTimeout(rt); rt = win.setTimeout(size, 150); });
  }

  /* ===== Menu swiper ===== */
  function initMenu() {
    var el = $('.menu__swiper');
    if (!el || typeof win.Swiper === 'undefined') { return; }
    var bar = $('.menu__bar i');
    var sw = new win.Swiper(el, {
      slidesPerView: 'auto',
      spaceBetween: 22,
      grabCursor: true,
      speed: reduced ? 0 : 700,
      navigation: { prevEl: '.menu__prev', nextEl: '.menu__next' },
      keyboard: { enabled: true, onlyInViewport: true },
      a11y: { prevSlideMessage: '이전 메뉴', nextSlideMessage: '다음 메뉴' },
      on: {
        progress: function (s, p) {
          if (bar) { bar.style.transform = 'scaleX(' + (0.14 + 0.86 * clamp(p, 0, 1)).toFixed(3) + ')'; }
        }
      }
    });
    return sw;
  }

  /* ===== Store: three.js cylinder gallery or Swiper fallback ===== */
  function initStore() {
    var stage = $('#storeStage');
    var canvas = $('#storeGl');
    var cap = $('#storeCap');
    var tabs = $$('.store__tabs .tab');
    var slides = $$('#storeSwiper .swiper-slide');
    var items = slides.map(function (s) {
      var img = $('img', s);
      return { src: img.getAttribute('src'), group: s.getAttribute('data-group') };
    });
    var N = items.length;
    var groupFirst = { all: 0, ext: 0, int: items.map(function (i) { return i.group; }).indexOf('int') };
    var onTab = function () {};

    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        tabs.forEach(function (x) {
          var on = x === t;
          x.classList.toggle('is-on', on);
          x.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        onTab(t.getAttribute('data-group'));
      });
    });

    function fallback() {
      root.classList.remove('gl-on');
      if (typeof win.Swiper === 'undefined') { return; }
      var sw = new win.Swiper('#storeSwiper', {
        effect: 'coverflow',
        slidesPerView: 'auto',
        centeredSlides: true,
        grabCursor: true,
        speed: reduced ? 0 : 600,
        coverflowEffect: { rotate: 28, stretch: 0, depth: 160, modifier: 1, slideShadows: false },
        pagination: { el: '.store__pag', clickable: true },
        keyboard: { enabled: true, onlyInViewport: true }
      });
      onTab = function (g) { sw.slideTo(groupFirst[g] || 0); };
    }

    var useGl = !reduced && win.innerWidth >= 768 && typeof win.THREE !== 'undefined' && canvas;
    if (!useGl) { fallback(); return; }

    var probe = doc.createElement('canvas');
    var glOk = false;
    try { glOk = !!(probe.getContext('webgl2') || probe.getContext('webgl')); } catch (err) { glOk = false; }
    if (!glOk) { fallback(); return; }

    var THREE = win.THREE;
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (err) {
      renderer = null;
    }
    if (!renderer || !renderer.getContext()) { fallback(); return; }

    root.classList.add('gl-on');
    renderer.setPixelRatio(Math.min(win.devicePixelRatio || 1, 1.5));
    renderer.outputEncoding = THREE.sRGBEncoding;

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    var R = 5.4;
    var STEP = Math.PI * 2 / N;
    var PW = 2 * Math.PI * R / N * 0.84;
    var PH = PW * 0.75;
    var group = new THREE.Group();
    scene.add(group);

    var loader = new THREE.TextureLoader();
    var meshes = items.map(function (it, i) {
      var geo = new THREE.PlaneGeometry(PW, PH);
      var mat = new THREE.MeshBasicMaterial({ color: 0x333333, side: THREE.FrontSide });
      var m = new THREE.Mesh(geo, mat);
      var a = i * STEP;
      m.position.set(Math.sin(a) * R, 0, Math.cos(a) * R);
      m.rotation.y = a;
      m.userData = { angle: a, group: it.group, dim: 1 };
      loader.load(it.src, function (tex) {
        tex.encoding = THREE.sRGBEncoding;
        tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
        var iw = tex.image.width;
        var ih = tex.image.height;
        var target = PW / PH;
        var ar = iw / ih;
        if (ar > target) {
          tex.repeat.set(target / ar, 1);
          tex.offset.set((1 - target / ar) / 2, 0);
        } else {
          tex.repeat.set(1, ar / target);
          tex.offset.set(0, (1 - ar / target) / 2);
        }
        mat.map = tex;
        mat.needsUpdate = true;
        needRender = true;
      });
      group.add(m);
      return m;
    });

    /* green floor ring */
    var ringGeo = new THREE.RingGeometry(R + 0.2, R + 0.26, 128);
    var ringMat = new THREE.MeshBasicMaterial({ color: 0x2BCD1F, side: THREE.DoubleSide, transparent: true, opacity: 0.6 });
    var ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -PH / 2 - 0.5;
    scene.add(ring);

    camera.position.set(0, 0.45, R + 7.2);
    camera.lookAt(0, 0, R * 0.35);

    var base = 0;
    var vel = 0;
    var scrollPart = 0;
    var dragging = false;
    var lastX = 0;
    var visible = false;
    var running = false;
    var needRender = true;
    var activeGroup = 'all';
    var frontIdx = -1;
    var col = new THREE.Color();

    function resize() {
      var w = stage.clientWidth;
      var h = stage.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = w < 1024 ? 40 : 34;
      camera.updateProjectionMatrix();
      needRender = true;
    }

    function norm(a) {
      a = (a + Math.PI) % (Math.PI * 2);
      if (a < 0) { a += Math.PI * 2; }
      return a - Math.PI;
    }

    function tick() {
      if (!visible) { running = false; return; }
      win.requestAnimationFrame(tick);
      if (!dragging) {
        base += vel;
        vel *= 0.92;
        if (Math.abs(vel) < 0.0008) {
          vel = 0;
          var total0 = base + scrollPart;
          var snap = Math.round(total0 / STEP) * STEP;
          base += (snap - total0) * 0.07;
        }
      }
      var total = base + scrollPart;
      group.rotation.y = total;
      var best = 0;
      var bestD = 9;
      meshes.forEach(function (m, i) {
        var d = Math.abs(norm(m.userData.angle + total));
        if (d < bestD) { bestD = d; best = i; }
        var c = clamp(1 - d / (STEP * 1.2), 0, 1);
        var target = activeGroup === 'all' || m.userData.group === activeGroup ? 1 : 0.25;
        m.userData.dim += (target - m.userData.dim) * 0.1;
        var s = 1 + 0.16 * c;
        m.scale.set(s, s, 1);
        var b = (0.3 + 0.7 * c) * m.userData.dim;
        col.setRGB(b, b, b);
        m.material.color.copy(col);
        m.position.y = c * 0.12;
      });
      ring.rotation.z = -total * 0.5;
      if (best !== frontIdx) {
        frontIdx = best;
        if (cap) {
          cap.innerHTML = '<b>' + pad(best + 1, 2) + '</b> / ' + pad(N, 2) + ' · ' + (items[best].group === 'ext' ? '익스테리어' : '인테리어');
        }
      }
      renderer.render(scene, camera);
    }

    function start() { if (!running && visible) { running = true; win.requestAnimationFrame(tick); } }

    onTab = function (g) {
      activeGroup = g;
      var idx = groupFirst[g] || 0;
      var target = -idx * STEP;
      var total = base + scrollPart;
      base += norm(target - total);
      vel = 0;
      start();
    };

    canvas.addEventListener('pointerdown', function (e) {
      dragging = true;
      lastX = e.clientX;
      vel = 0;
      canvas.classList.add('is-drag');
      if (canvas.setPointerCapture) { canvas.setPointerCapture(e.pointerId); }
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!dragging) { return; }
      var dx = e.clientX - lastX;
      lastX = e.clientX;
      var d = dx * 0.006;
      base += d;
      vel = d;
    });
    function endDrag() { dragging = false; canvas.classList.remove('is-drag'); }
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { vel = -STEP * 0.12; start(); }
      if (e.key === 'ArrowRight') { vel = STEP * 0.12; start(); }
    });
    canvas.setAttribute('tabindex', '0');

    if (hasGsap) {
      win.ScrollTrigger.create({
        trigger: stage,
        start: 'top bottom',
        end: 'bottom top',
        onUpdate: function (self) { scrollPart = -self.progress * Math.PI * 1.1; }
      });
    }

    if ('IntersectionObserver' in win) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible) { start(); }
      }, { rootMargin: '100px 0px' }).observe(stage);
    } else {
      visible = true;
      start();
    }
    doc.addEventListener('visibilitychange', function () {
      if (doc.hidden) { visible = false; } else if (stage.getBoundingClientRect().top < win.innerHeight) { visible = true; start(); }
    });

    canvas.addEventListener('webglcontextlost', function (e) {
      e.preventDefault();
      visible = false;
      fallback();
    });

    var rt;
    win.addEventListener('resize', function () { win.clearTimeout(rt); rt = win.setTimeout(resize, 120); });
    resize();
    if (needRender) { renderer.render(scene, camera); }
  }

  /* ===== Reviews marquee ===== */
  function initReviews() {
    $$('.rcol').forEach(function (colEl) {
      var track = $('.rcol__track', colEl);
      if (!track) { return; }
      var speed = parseFloat(colEl.getAttribute('data-speed')) || 40;
      track.style.setProperty('--dur', speed + 's');
      if (reduced) { return; }
      $$('img', track).forEach(function (img) {
        var c = img.cloneNode(true);
        c.setAttribute('aria-hidden', 'true');
        c.setAttribute('alt', '');
        track.appendChild(c);
      });
    });
  }

  /* ===== PT timeline ===== */
  function initTimeline() {
    var tl = $('.tl');
    if (!tl) { return; }
    if (reduced || !hasGsap) { tl.style.setProperty('--tl', '1'); return; }
    win.ScrollTrigger.create({
      trigger: tl,
      start: 'top 85%',
      end: 'bottom 55%',
      scrub: true,
      onUpdate: function (self) { tl.style.setProperty('--tl', self.progress.toFixed(3)); }
    });
  }

  /* ===== Videos: pause offscreen ===== */
  function initVideos() {
    var vids = $$('video[data-autovideo]');
    vids.forEach(function (v) {
      v.muted = true;
      if (reduced) { v.removeAttribute('autoplay'); v.pause(); }
    });
    if (reduced || !('IntersectionObserver' in win)) { return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var v = en.target;
        if (en.isIntersecting) {
          var p = v.play();
          if (p && p.catch) { p.catch(function () {}); }
        } else {
          v.pause();
        }
      });
    }, { threshold: 0.05 });
    vids.forEach(function (v) { io.observe(v); });
  }

  /* ===== Forms ===== */
  function digits(v) { return (v || '').replace(/\D/g, ''); }
  function fmtTel(v) {
    var d = digits(v).slice(0, 11);
    if (d.length < 4) { return d; }
    if (d.length < 8) { return d.slice(0, 3) + '-' + d.slice(3); }
    if (d.length === 10) { return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6); }
    return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
  }
  function validTel(v) { return /^01[016789]\d{7,8}$/.test(digits(v)); }
  function validName(v) { return (v || '').trim().length >= 2; }

  function initTelFormat() {
    $$('input[type="tel"]').forEach(function (inp) {
      inp.addEventListener('input', function () { inp.value = fmtTel(inp.value); });
    });
  }

  function initMainForm() {
    var form = $('#mainForm');
    if (!form) { return; }
    var ok = $('.form__ok', form);
    var rules = [
      { el: $('#fName'), test: function (el) { return validName(el.value); }, msg: '이름을 2자 이상 입력해 주세요.' },
      { el: $('#fRegion'), test: function (el) { return !!el.value; }, msg: '희망 지역을 선택해 주세요.' },
      { el: $('#fTel'), test: function (el) { return validTel(el.value); }, msg: '휴대폰 번호를 정확히 입력해 주세요. 예) 010-1234-5678' },
      { el: $('#fAgree'), test: function (el) { return el.checked; }, msg: '개인정보 수집 및 이용에 동의해 주세요.' }
    ];
    function check(r) {
      var field = r.el.closest('.field');
      var err = $('.field__err', field);
      var pass = r.test(r.el);
      field.classList.toggle('is-err', !pass);
      r.el.setAttribute('aria-invalid', pass ? 'false' : 'true');
      err.textContent = pass ? '' : r.msg;
      return pass;
    }
    rules.forEach(function (r) {
      var ev = r.el.type === 'checkbox' || r.el.tagName === 'SELECT' ? 'change' : 'blur';
      r.el.addEventListener(ev, function () { check(r); });
      r.el.addEventListener('input', function () {
        if (r.el.closest('.field').classList.contains('is-err')) { check(r); }
      });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var first = null;
      rules.forEach(function (r) { if (!check(r) && !first) { first = r.el; } });
      if (first) {
        first.focus();
        ok.textContent = '';
        ok.classList.remove('is-on');
        return;
      }
      var name = $('#fName').value.trim();
      ok.textContent = name + '님, 상담 신청이 접수되었습니다. 담당자가 곧 연락드리겠습니다.';
      ok.classList.remove('is-on');
      void ok.offsetWidth;
      ok.classList.add('is-on');
      form.reset();
      rules.forEach(function (r) { r.el.removeAttribute('aria-invalid'); });
    });
  }

  function initBarForm() {
    var form = $('#barForm');
    if (!form) { return; }
    var msg = $('.qbar__msg', form);
    var timer;
    function say(text, good) {
      msg.textContent = text;
      msg.classList.toggle('is-ok', !!good);
      win.clearTimeout(timer);
      timer = win.setTimeout(function () { msg.textContent = ''; }, 3600);
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = $('#qName');
      var region = $('#qRegion');
      var tel = $('#qTel');
      var agree = $('#qAgree');
      var hidden = function (el) { return el.offsetParent === null; };
      var checks = [
        { el: name, pass: hidden(name) || validName(name.value), msg: '이름을 입력해 주세요.' },
        { el: region, pass: hidden(region) || !!region.value, msg: '희망 지역을 선택해 주세요.' },
        { el: tel, pass: validTel(tel.value), msg: '휴대폰 번호를 확인해 주세요.' },
        { el: agree, pass: hidden(agree) || agree.checked, msg: '개인정보 수집 및 이용에 동의해 주세요.', box: agree.parentNode }
      ];
      var fail = null;
      checks.forEach(function (c) {
        var target = c.box || c.el;
        target.classList.remove('is-err');
        c.el.setAttribute('aria-invalid', c.pass ? 'false' : 'true');
        if (!c.pass) {
          void target.offsetWidth;
          target.classList.add('is-err');
          if (!fail) { fail = c; }
        }
      });
      if (fail) { say(fail.msg, false); fail.el.focus(); return; }
      say('상담 신청이 접수되었습니다. 곧 연락드리겠습니다.', true);
      form.reset();
      checks.forEach(function (c) { c.el.removeAttribute('aria-invalid'); });
    });
    $$('input, select', form).forEach(function (el) {
      var clear = function () {
        el.classList.remove('is-err');
        if (el.type === 'checkbox') { el.parentNode.classList.remove('is-err'); }
      };
      el.addEventListener('input', clear);
      el.addEventListener('change', clear);
    });
  }

  /* ===== Refresh after load ===== */
  function initRefresh() {
    if (!hasGsap) { return; }
    var refresh = function () { win.ScrollTrigger.refresh(); };
    win.addEventListener('load', refresh);
    var pending;
    $$('img[loading="lazy"]').forEach(function (img) {
      if (img.complete) { return; }
      img.addEventListener('load', function () {
        win.clearTimeout(pending);
        pending = win.setTimeout(refresh, 250);
      }, { once: true });
    });
    if (doc.fonts && doc.fonts.ready) { doc.fonts.ready.then(refresh); }
  }

  safe('lenis', initLenis);
  safe('anchors', initAnchors);
  safe('header', initHeader);
  safe('reveal', initReveal);
  safe('count', initCount);
  safe('hero', initHero);
  safe('tilt', initTilt);
  safe('stack', initStack);
  safe('vs', initVs);
  safe('recipe', initRecipe);
  safe('menu', initMenu);
  safe('store', initStore);
  safe('reviews', initReviews);
  safe('timeline', initTimeline);
  safe('videos', initVideos);
  safe('tel', initTelFormat);
  safe('mainForm', initMainForm);
  safe('barForm', initBarForm);
  safe('refresh', initRefresh);
})();
