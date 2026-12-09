/* THE RENEILWE EXPERIENCE — interaction layer.
   Small independent modules; all content comes from content.js (window.RM). */
(function () {
  'use strict';
  var RM = window.RM;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  /* on desktop, motion always runs (the Pause motion button is the control); phones keep honouring the system setting */
  var reduce = false;   /* motion always runs, at every window size, whatever the device setting; the Pause motion button is the control (requested) */
  /* Character animation is content, so it plays for everyone and has its own pause control.
     'reduce' still switches off parallax, pointer-follow, scroll drift, the marquee and big transitions. */
  var paused = false;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var store = { get: function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  var ph = function (label) { return '<div class="ph"><span>' + esc(label) + '</span></div>'; };
  var tag = function (t, fill) { return '<span class="tag' + (fill ? ' fill' : '') + '">' + esc(t) + '</span>'; };

  /* ---------- loader: never holds the visitor longer than the page needs ---------- */
  function loader() {
    /* the old splash is retired: the hero's own opening sequence starts on the first frame */
    $('#loader').classList.add('done');
    requestAnimationFrame(function () { $('#top').classList.add('ready'); });
  }

  /* ---------- nav ---------- */
  function nav() {
    var navEl = $('#nav'), links = $$('.nav-links a'), secs = $$('main > section');
    var menu = $('#menu');
    $('#menu-open').addEventListener('click', function () { menu.showModal(); });
    $('#menu-close').addEventListener('click', function () { menu.close(); });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { menu.close(); }); });
    var ticking = false;
    var update = function () {
      ticking = false;
      var y = 34, cur = null;
      secs.forEach(function (s) { var r = s.getBoundingClientRect(); if (r.top <= y && r.bottom > y) cur = s; });
      var dark = false;
      if (cur) {
        dark = cur.classList.contains('dark') || cur.classList.contains('social-on');
        var b = $('#dd-build'); if (cur.id === 'digital-desk' && b) { var br = b.getBoundingClientRect(); if (br.top <= y && br.bottom > y) dark = true; }
      }
      navEl.classList.toggle('on-dark', dark);
      navEl.classList.toggle('scrolled', window.scrollY > 40);
      var mid = window.innerHeight * 0.4, active = null;
      secs.forEach(function (s) { var r = s.getBoundingClientRect(); if (s.id && r.top <= mid && r.bottom > mid) active = s.id; });
      links.forEach(function (a) { a.setAttribute('aria-current', a.getAttribute('href') === '#' + active ? 'true' : 'false'); });
    };
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener('resize', update);
    update();
    return update;
  }

  /* ---------- reveal ---------- */
  /* Split a headline into letters (words on phones) for the Editorial Dissolve.
     The original phrase stays in the page as one hidden string for screen readers. */
  function splitDissolve(el) {
    if (el.dataset.split) return; el.dataset.split = '1';
    var phrase = el.textContent.replace(/\s+/g, ' ').trim(), i = 0, byWord = window.innerWidth < 821;
    var walk = function (node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (tok) {
            if (!tok) return; if (/^\s+$/.test(tok)) { frag.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span'); w.className = 'dw';
            if (byWord) { w.className = 'dw dl'; w.style.setProperty('--i', i++); w.textContent = tok; }
            else tok.split('').forEach(function (ch) { var l = document.createElement('span'); l.className = 'dl'; l.style.setProperty('--i', i++); l.textContent = ch; w.appendChild(l); });
            frag.appendChild(w);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== 'BR' && n.tagName !== 'SVG') walk(n);
      });
    };
    var inner = document.createElement('span'); inner.className = 'dz'; inner.setAttribute('aria-hidden', 'true');
    while (el.firstChild) inner.appendChild(el.firstChild);
    walk(inner); el.appendChild(inner);
    var sr = document.createElement('span'); sr.className = 'sr'; sr.textContent = phrase; el.appendChild(sr);
  }
  /* Reveal by content type: headlines dissolve, lead paragraphs uncover line by line, images use one of
     three image modes, everything else gets a short fade. Each reveal runs once. */
  function reveal(root) {
    var scope = root || document, inDialog = root && root.tagName === 'DIALOG';
    $$('.rv', scope).forEach(function (e) {
      if (e.dataset.rv) return;
      if (e.classList.contains('impact')) { e.dataset.rv = 'dissolve'; if (!reduce) splitDissolve(e); }
      else if (e.classList.contains('serif')) e.dataset.rv = 'line';
      else e.dataset.rv = 'fade';
    });
    var els = $$('[data-rv],.ir-uncover,.ir-crop,.ir-focus', scope).filter(function (e) { return !e.classList.contains('in'); });
    if (!('IntersectionObserver' in window) || reduce) { els.forEach(function (e) { e.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { root: inDialog ? root : null, rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (e) { io.observe(e); });
  }

  /* ---------- character layer: one container per slot, replaceable source ----------
     Phase 1: 2D renders animated three ways: continuous idle motion, pose-to-pose cycling while
     in view, and pointer / scroll response. A slot can also take a transparent video loop.
     Phase 2: a { type:'glb' } source mounts here; the 2D render stays as the fallback. */
  var cycles = {};

  /* ---------- hybrid character media ----------
     Per slot, in order of preference: rigged GLB (real-time 3D) > transparent video loop > 2D pose animation.
     The 2D layer always renders first and stays as the fallback if a file is missing, WebGL is
     unavailable or the visitor prefers reduced motion. three.js is only downloaded when a GLB is configured. */
  var LIB = { three: 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', gltf: 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js' };
  var libP = null, ptr = { x: 0 };
  function loadScript(src) { return new Promise(function (res, rej) { var t = document.createElement('script'); t.src = src; t.onload = res; t.onerror = rej; document.head.appendChild(t); }); }
  function loadThree() { if (!libP) libP = loadScript(LIB.three).then(function () { return loadScript(LIB.gltf); }); return libP; }
  function hasWebGL() { try { var c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } }
  function mediaReady(el, slot, cls) { el.classList.remove('await-3d'); el.classList.add('has-media'); if (cls) el.classList.add(cls); if (cycles[slot] && !cycles[slot].onStep) cycles[slot].hold = Infinity; }

  function mountVideo(el, c, slot) {
    var v = document.createElement('video');
    v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.preload = 'metadata';
    v.setAttribute('aria-label', c.alt);
    /* Safari needs HEVC-with-alpha (.mov); everything else plays VP9-with-alpha (.webm) */
    [['mov', 'video/mp4; codecs="hvc1"'], ['webm', 'video/webm']].forEach(function (t) { if (c.video[t[0]]) { var so = document.createElement('source'); so.src = c.video[t[0]]; so.type = t[1]; v.appendChild(so); } });
    v.addEventListener('playing', function () { v.classList.add('on'); mediaReady(el, slot, 'has-video'); }, { once: true });
    $('.ch-tilt', el).appendChild(v);
    return { show: function (on) { if (on && !paused) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } else v.pause(); } };
  }

  function mountGLB(el, c, slot) {
    var st = { on: false, loading: false, ready: false, raf: 0 }, T, renderer, scene, camera, mixer, model, clock, actions = {}, cur = null, drag = 0, dragging = false, lastX = 0;
    var ratio = c.glb.ratio || 1, seqT = 0, seqI = 0, rest = null, lifts = [], liftOn = false, liftW = 0, qT, eT;
    var narrow = window.matchMedia('(max-width:900px)').matches, grow = (!narrow && c.glb.grow) || 1;
    var resize = function () { var h = (el.clientHeight || 400) * grow, w = h * ratio; renderer.setSize(w, h, false); camera.aspect = ratio; camera.updateProjectionMatrix(); };
    var loop = function () {
      if (!st.on || !st.ready) return; st.raf = requestAnimationFrame(loop);
      var dt = Math.min(clock.getDelta(), 0.1);
      lifts.forEach(function (l) { if (l.base) l.bone.quaternion.copy(l.base); });
      if (mixer) mixer.update(paused ? 0 : dt);
      if (lifts.length) {   /* raises the phone: an extra bend layered over whatever clip is playing */
        liftW += ((liftOn ? 1 : 0) - liftW) * Math.min(1, dt * 5);
        lifts.forEach(function (l) { l.base = l.base || new T.Quaternion(); l.base.copy(l.bone.quaternion); if (liftW > 0.002) { qT.setFromEuler(eT.set(l.rot[0] * liftW, l.rot[1] * liftW, l.rot[2] * liftW)); l.bone.quaternion.multiply(qT); } });
      }
      if (c.glb.sequence && cur && !paused) { seqT += dt; if (seqT > cur.getClip().duration * (seqI === 0 ? 2 : 1)) { seqT = 0; seqI = (seqI + 1) % c.glb.sequence.length; api.clip(c.glb.sequence[seqI]); } }   /* plays through named clips, resting on the first one */
      if (!dragging) drag *= 0.95;
      model.rotation.y += (((reduce ? 0 : ptr.x * 0.45) + drag) - model.rotation.y) * 0.08;   /* restrained: follows the pointer, eases back after a drag */
      renderer.render(scene, camera);
    };
    var api = {
      screen: function (src) { api._scr = src; },
      lift: function (on) { liftOn = !!on; },
      _lifts: function (a) { lifts = []; (a || []).forEach(function (x) { var bn = model.getObjectByName(x[0]); if (bn) lifts.push({ bone: bn, rot: x[1] }); }); },
      show: function (on) { st.on = on; if (!on) { cancelAnimationFrame(st.raf); return; } if (!st.loading) start(); else if (st.ready) { clock.getDelta(); cancelAnimationFrame(st.raf); loop(); } },
      /* name may list fallbacks ('Frame|Present'): the first clip the model actually has is used.
         once = play the gesture a single time, then settle back into the resting clip. */
      clip: function (name, once) {
        var list = String(name || '').split('|'), a = null; for (var i = 0; i < list.length && !a; i++) a = actions[list[i].trim().toLowerCase()];
        if (!a) return false; if (a === rest) once = false; if (a === cur && !once) return true;
        a.reset(); a.setLoop(once ? T.LoopOnce : T.LoopRepeat, once ? 1 : Infinity); a.clampWhenFinished = !!once;
        if (a === cur) a.play(); else { a.fadeIn(0.4).play(); if (cur) cur.fadeOut(0.4); }
        cur = a; return true;
      }
    };
    var start = function () {
      st.loading = true;
      loadThree().then(function () {
        T = window.THREE;
        var canvas = document.createElement('canvas'); canvas.className = 'ch-3d' + (grow > 1 ? ' grown' : ''); canvas.style.aspectRatio = String(ratio); if (grow > 1) canvas.style.height = (grow * 100) + '%'; canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', c.alt + ' (interactive 3D, drag to turn)');
        renderer = new T.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true }); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.outputEncoding = T.sRGBEncoding;
        scene = new T.Scene(); camera = new T.PerspectiveCamera(28, ratio, 0.05, 200); clock = new T.Clock();
        scene.add(new T.HemisphereLight(0xffffff, 0x3a3835, 1.05)); var key = new T.DirectionalLight(0xffffff, 1.15); key.position.set(1.5, 3, 4); scene.add(key);
        if (c.glb.light === 'dark') {   /* on black: a soft rim and a Fashion Pink accent from behind pick out hair, shoulders and legs */
          var rim = new T.DirectionalLight(0xffffff, 1.5); rim.position.set(-2.4, 2.6, -3); scene.add(rim);
          var acc = new T.DirectionalLight(0xE94B87, 1.9); acc.position.set(2.8, 1.4, -2.4); scene.add(acc);
        }
        /* the loader's default texture path fetches blob URLs, which locked-down hosts block; make it use plain images */
        var cib = window.createImageBitmap; try { window.createImageBitmap = undefined; } catch (x) {}
        var restore = function () { try { window.createImageBitmap = cib; } catch (x) {} };
        new T.GLTFLoader().load(c.glb.src, function (g) {
          restore();
          model = g.scene; scene.add(model);
          var box = new T.Box3().setFromObject(model), size = box.getSize(new T.Vector3()), ctr = box.getCenter(new T.Vector3());
          model.position.x -= ctr.x; model.position.z -= ctr.z; model.position.y -= box.min.y;      /* feet on the floor, centred */
          var h = size.y || 1, dist;
          var aim = function () {
          narrow = window.matchMedia('(max-width:900px)').matches; dist = (h / 2) / Math.tan(T.MathUtils.degToRad(camera.fov / 2)) * 1.06;
          var frame = (narrow && c.glb.frameMobile) || c.glb.frame;
          if (frame === 'threeq') { var th = h * 0.72; dist = (th / 2) / Math.tan(T.MathUtils.degToRad(camera.fov / 2)) * 1.04; camera.position.set(0, h * 0.635, dist); camera.lookAt(0, h * 0.635, 0); }
          else if (frame === 'half') { var hh = h * 0.62; dist = (hh / 2) / Math.tan(T.MathUtils.degToRad(camera.fov / 2)); camera.position.set(0, h * 0.71, dist); camera.lookAt(0, h * 0.71, 0); }   /* waist-up, with room either side for arm gestures */
          else if (frame === 'bust') { var bh = h * 0.44; dist = (bh / 2) / Math.tan(T.MathUtils.degToRad(camera.fov / 2)); camera.position.set(0, h * 0.8, dist); camera.lookAt(0, h * 0.8, 0); }
          else { camera.position.set(0, h / 2, dist); camera.lookAt(0, h / 2, 0); }
          }; aim(); window.addEventListener('resize', aim);
          if (g.animations && g.animations.length) { mixer = new T.AnimationMixer(model); g.animations.forEach(function (a) { actions[a.name.toLowerCase()] = mixer.clipAction(a); });
            rest = actions[String(c.glb.clip || 'idle').toLowerCase()] || null;
            mixer.addEventListener('finished', function (e) { if (e.action === cur && rest) api.clip(c.glb.clip || 'Idle'); }); api.clip(actions[String(c.glb.clip || '').toLowerCase()] ? c.glb.clip : g.animations[0].name); }
          if (c.glb.prop) {   /* a phone in her hand; its screen shows whatever the section last shot */
            var pr = c.glb.prop, bone = model.getObjectByName(pr.bone);
            if (bone) {
              model.updateMatrixWorld(true); var u = h / (bone.getWorldScale(new T.Vector3()).y || 1), bw = u * 0.058, bh = u * 0.118, bd = u * 0.006;
              var phone = new T.Group(); phone.add(new T.Mesh(new T.BoxGeometry(bw, bh, bd), new T.MeshStandardMaterial({ color: 0x141414, roughness: 0.35, metalness: 0.4 })));
              var scrM = new T.MeshBasicMaterial({ color: 0xffffff }), scrP = new T.Mesh(new T.PlaneGeometry(bw * 0.9, bh * 0.94), scrM); scrP.position.z = bd * 0.56; phone.add(scrP);
              phone.position.set(pr.pos[0] * u, pr.pos[1] * u, pr.pos[2] * u); phone.rotation.set(pr.rot[0], pr.rot[1], pr.rot[2]); bone.add(phone);
              var paint = function (src) { new T.TextureLoader().load(src, function (tx) { tx.encoding = T.sRGBEncoding; var a = tx.image.width / tx.image.height, sa = (bw * 0.9) / (bh * 0.94); if (a > sa) { tx.repeat.set(sa / a, 1); tx.offset.set((1 - sa / a) / 2, 0); } else { tx.repeat.set(1, a / sa); tx.offset.set(0, (1 - a / sa) / 2); } scrM.map = tx; scrM.needsUpdate = true; }); };
              api.screen = paint; if (api._scr) paint(api._scr); api._phone = phone; phone.userData.u = u;

            }
          }
          qT = new T.Quaternion(); eT = new T.Euler(); api._lifts(c.glb.lift || (c.glb.prop && c.glb.prop.lift));
          $('.ch-tilt', el).appendChild(canvas); resize(); st.ready = true; mediaReady(el, slot, 'has-3d');
          /* drag on the figure itself (the canvas ignores the pointer so it never blocks nearby controls) */
          if (finePointer) {   /* drag-to-turn is desktop only so it never competes with touch scrolling */
          el.dataset.cursor = 'DRAG'; el.style.touchAction = 'pan-y';
          el.addEventListener('pointerdown', function (e) { dragging = true; lastX = e.clientX; try { el.setPointerCapture(e.pointerId); } catch (x) {} });
          el.addEventListener('pointermove', function (e) { if (!dragging) return; drag += (e.clientX - lastX) * 0.012; drag = Math.max(-3.2, Math.min(3.2, drag)); lastX = e.clientX; });
          var end = function () { dragging = false; }; el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
          }
          window.addEventListener('resize', resize);
          if (st.on) loop();
        }, undefined, function (e) { restore(); el.classList.remove('await-3d'); if (window.console) console.warn('3D character not loaded, 2D stays:', e && e.message || e); });
      }).catch(function () { el.classList.remove('await-3d'); });
    };
    return api;
  }
  function setPose(slot, idx) {
    var c = cycles[slot]; if (!c) return;
    if (typeof idx === 'string') { idx = c.keys.indexOf(idx); if (idx < 0) return; }
    c.i = idx; c.imgs.forEach(function (im, k) { im.classList.toggle('on', k === idx); });
  }
  /* ---------- the continuous editorial presence ----------
     Five still figures, one per 2D section. On wide screens only the figure nearest the middle of the viewport is shown:
     the outgoing one is wiped away behind a Fashion Pink rule, then the incoming one is revealed. First appearance is
     animated once; a revisit simply restores it. Phones show every figure in place with one quiet reveal. */
  var presence = { lock: function () {}, replay: function () {}, restore: function () {} };
  function journey() {
    var figs = $$('.character.cj'); if (!figs.length) return;
    var mob = window.matchMedia('(max-width:820px)');
    var still = function () { return reduce || paused; };
    var show = function (f, animate) {
      if (f._in) return; f._in = true; f._tok = (f._tok || 0) + 1; f.classList.remove('cj-leave');
      if (animate && !f._seen && !still()) { f.classList.add('cj-go'); var t = f._tok; setTimeout(function () { if (f._tok === t) f.classList.remove('cj-go'); }, 1150); }
      f._seen = true; f.classList.add('is-in');
    };
    var hide = function (f, animate, done) {
      if (!f || !f._in) { if (done) done(); return; }
      f._in = false; var t = f._tok = (f._tok || 0) + 1; f.classList.remove('cj-go');
      if (animate && !still()) { f.classList.add('cj-leave'); setTimeout(function () { if (f._tok === t) f.classList.remove('is-in', 'cj-leave'); if (done) done(); }, 330); }
      else { f.classList.remove('is-in', 'cj-leave'); if (done) done(); }
    };
    var vis = function (f) { var r = f.getBoundingClientRect(), vh = innerHeight; return r.height ? (Math.min(r.bottom, vh) - Math.max(r.top, 0)) / r.height : 0; };
    var active = null, pending, pt = 0, raf = false;
    var pick = function () {
      var vh = innerHeight, best = null, bd = 1e9;
      figs.forEach(function (f) { if (f._lock || vis(f) < 0.25) return; var r = f.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - vh / 2) - (f === active ? 80 : 0); if (d < bd) { bd = d; best = f; } });
      return best;
    };
    var commit = function (t) { if (t === active) return; var prev = active; active = t; hide(prev, prev && vis(prev) > 0.05, function () { if (active === t && t) show(t, true); }); };
    var check = function () {
      raf = false; if (mob.matches) return;
      var t = pick(); if (t === active) { clearTimeout(pt); pending = undefined; return; }
      if (t === pending) return; pending = t; clearTimeout(pt);
      pt = setTimeout(function () { pending = undefined; commit(pick()); }, still() ? 0 : 180);
    };
    var ask = function () { if (!raf) { raf = true; requestAnimationFrame(check); } };
    window.addEventListener('scroll', ask, { passive: true }); window.addEventListener('resize', ask);
    if ('IntersectionObserver' in window) { var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (mob.matches && e.isIntersecting && !e.target._lock) show(e.target, true); }); }, { threshold: 0.25 }); figs.forEach(function (f) { io.observe(f); }); }
    else figs.forEach(function (f) { show(f, false); });
    var onMob = function () { if (mob.matches) { active = null; figs.forEach(function (f) { if (f._seen && !f._lock) show(f, false); }); } else { figs.forEach(function (f) { hide(f, false); }); active = null; ask(); } };
    if (mob.addEventListener) mob.addEventListener('change', onMob);
    ask();
    presence.lock = function (f, on) { f._lock = on; if (on) { if (active === f) active = null; hide(f, true); } else { f._seen = false; if (mob.matches) show(f, true); else ask(); } };
    presence.restore = function (f) { if (!f._in || still()) return; f.classList.remove('cj-restore'); void f.offsetWidth; f.classList.add('cj-restore'); setTimeout(function () { f.classList.remove('cj-restore'); }, 500); };
    /* the hero's 3D figure gives way as the black editorial band arrives */
    var heroEl = $('#top'), hs = $('#hero-stage'), hr = false;
    if (heroEl && hs) window.addEventListener('scroll', function () { if (hr) return; hr = true; requestAnimationFrame(function () { hr = false; var r = heroEl.getBoundingClientRect(); var p = Math.min(1, Math.max(0, (-r.top / r.height - 0.5) / 0.4)); hs.style.setProperty('--hf', (1 - p * 0.9).toFixed(2)); }); }, { passive: true });
  }

  function characters() {
    $$('.character[data-slot]').forEach(function (el, n) {
      var slot = el.dataset.slot, c = RM.character[slot]; if (!c) return;
      if (c.type === 'glb') c = { type: 'image', poses: [{ src: c.fallback }], alt: c.alt, ar: c.ar };
      if (c.type === 'image' && !c.glb && !el.classList.contains('hero-char')) {   /* 2D section figure: one still pose on a stage, no cycle */
        if (c.ar) el.style.aspectRatio = c.ar;
        el.classList.add('cj'); el.dataset.enter = c.enter || 'rule'; el.setAttribute('aria-hidden', 'true');
        el.innerHTML = '<div class="cj-stage"><div class="cj-mask"><img decoding="async" src="' + esc(c.poses[0].src) + '" alt=""></div><i class="cj-rule"></i></div>';
        $('img', el).addEventListener('error', function () { el.classList.add('cj-broken'); });
        return;
      }
      if (c.type === 'placeholder') { el.innerHTML = ph(c.label); return; }
      if (c.ar) el.style.aspectRatio = c.ar;
      el.style.setProperty('--idle', (4.4 + (n % 4) * 0.5) + 's');
      var isHero = el.classList.contains('hero-char');
      el.innerHTML = '<div class="ch-tilt"><div class="ch-idle">' + c.poses.map(function (p, i) { return '<img class="' + (i === 0 ? 'on' : '') + '" style="--h:' + ((p.h || 1) * 100) + '%" ' + (isHero && i === 0 ? 'fetchpriority="high"' : 'loading="lazy"') + ' decoding="async" src="' + esc(p.src) + '" alt="' + (i === 0 ? esc(c.alt) : '') + '">'; }).join('') + '</div></div>';
      var cy = cycles[slot] = { el: el, imgs: $$('img', el), keys: c.poses.map(function (p) { return p.key; }), i: 0, every: c.every || 2800, visible: isHero, hold: 0, onStep: null, media: null, clips: (c.glb && c.glb.clips) || null };
      {
        /* reduced motion still gets the 3D model, held still; video loops are skipped */
        if (c.glb && c.glb.src && hasWebGL()) { cy.media = mountGLB(el, c, slot); el.classList.add('await-3d'); setTimeout(function () { el.classList.remove('await-3d'); }, 7000); }   /* hold the 2D stand-in back so the 3D model is the first thing seen; show it only if 3D is slow or fails */
        else if (c.video && (c.video.webm || c.video.mov)) cy.media = mountVideo(el, c, slot);
        if (cy.media && isHero) cy.media.show(true);
      }
    });
    var figs = $$('.character.cut:not(.hero-char):not(.cj)');
    var seen = function (f, on) { var c = cycles[f.dataset.slot]; if (c) { c.visible = on; if (c.media) c.media.show(on); } };
    if (!('IntersectionObserver' in window)) figs.forEach(function (f) { f.classList.add('present'); seen(f, true); });
    else {
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) e.target.classList.add('present'); seen(e.target, e.isIntersecting); }); }, { threshold: 0.15 });
      figs.forEach(function (f) { io.observe(f); });
      var hio = new IntersectionObserver(function (es) { var hc = cycles.reneilwe_hero; hc.visible = es[0].isIntersecting; if (hc.media) hc.media.show(hc.visible); }); if (cycles.reneilwe_hero) hio.observe(cycles.reneilwe_hero.el);
    }
    journey();
    if (reduce) return;
    /* scroll drift (all devices) */
    var st = false;
    var drift = function () { st = false; var vh = innerHeight; Object.keys(cycles).forEach(function (k) { var c = cycles[k]; if (!c.visible) return; var r = c.el.getBoundingClientRect(); var p = ((r.top + r.height / 2) - vh / 2) / vh; c.el.style.setProperty('--sy', (p * -34).toFixed(1) + 'px'); }); };
    window.addEventListener('scroll', function () { if (!st) { st = true; requestAnimationFrame(drift); } }, { passive: true });
    if (!finePointer) return;
    var tx = 0, ty = 0, cx = 0, cy = 0, running = false, root = document.documentElement;
    var loop = function () { cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08; ptr.x = cx; root.style.setProperty('--px', cx.toFixed(3)); root.style.setProperty('--py', cy.toFixed(3)); if (Math.abs(tx - cx) + Math.abs(ty - cy) > 0.002) requestAnimationFrame(loop); else running = false; };
    document.addEventListener('mousemove', function (e) { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; if (!running) { running = true; requestAnimationFrame(loop); } }, { passive: true });
  }

  /* ---------- hero: THINK / CREATE / CONNECT (auto-plays until the visitor takes over) ---------- */
  function hero() {
    var out = $('#tcc-out'), btns = $$('.h2-seg button'), ind = $('.h2-ind'), c = cycles.reneilwe_hero;
    var heroEl = $('#top'), name = $('#hero-name'), order = ['THINK', 'CREATE', 'CONNECT'];
    /* headline letters: per-letter delays for the dissolve (Marketing first, Portfolio 120 ms later and quicker, full stop last) */
    var bigs = $$('.ht-big', name), letters = [];
    $$('.sp', name).forEach(function (v) {
      var wi = bigs.indexOf(v); if (wi < 0) return;
      var t = v.textContent; v.textContent = '';
      t.split('').forEach(function (chr, k) { var sp = document.createElement('span'); sp.className = 'ch' + (chr === '.' ? ' dot' : ''); sp.textContent = chr; sp.setAttribute('aria-hidden', 'true'); sp.style.setProperty('--k', k);
        var dk = window.innerWidth >= 1024, sd = Math.sin((wi * 17 + k + 1) * 12.9898) * 43758.5453, rn = sd - Math.floor(sd), rn2 = (rn * 7.13) % 1;
        if (dk) { sp.style.setProperty('--sx', Math.round((rn - 0.5) * 150)); sp.style.setProperty('--sy', Math.round((rn2 - 0.5) * 130)); sp.style.setProperty('--sr', Math.round((rn2 - 0.5) * 50)); }
        sp.style.setProperty('--d', (dk ? (wi === 0 ? 0.25 + k * 0.034 : 0.5 + k * 0.03) : (wi === 0 ? 1.0 + k * 0.026 : 1.12 + k * 0.022)).toFixed(3) + 's'); sp.style.setProperty('--t', wi === 0 ? '.55s' : '.48s'); v.appendChild(sp); if (chr !== '.') letters.push(sp); });
    });
    var dot = $('.dot', name), port = bigs[1];
    var place = function () { var b = btns.filter(function (x) { return x.getAttribute('aria-pressed') === 'true'; })[0]; if (!b) return; ind.style.setProperty('--x', b.offsetLeft + 'px'); ind.style.setProperty('--w', b.offsetWidth + 'px'); };

    /* ----- a step changes three things only: the indicator, the sentence, her gesture ----- */
    var cur = 'THINK', tT = 0, nextAt = Infinity;
    var gesture = function (k) { if (c && c.media && c.media.clip && c.clips) c.media.clip(c.clips[k], true); };
    var go = function (k, user) {
      var changed = k !== cur; cur = k;
      btns.forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.k === k ? 'true' : 'false'); x.classList.remove('peek'); });
      ind.style.setProperty('--nudge', '0px'); place();
      if (changed) { clearTimeout(tT); if (reduce) out.textContent = RM.story[k].line; else { out.classList.add('out'); tT = setTimeout(function () { out.textContent = RM.story[k].line; out.classList.remove('out'); }, 300); } }
      if (c) setPose('reneilwe_hero', k);
      gesture(k);
      var hw = $('#h2-word'), WD = { THINK: 'thinks.', CREATE: 'creates.', CONNECT: 'connects.' }; if (hw && changed) { hw.classList.add('out'); setTimeout(function () { hw.textContent = WD[cur]; hw.classList.remove('out'); }, 270); }
      nextAt = Date.now() + (user ? 9000 : 6000);   /* manual choice pauses the sequence for 9 s */
    };

    /* ----- opening sequence: CSS carries the timing of what appears; these are the few moments that need code ----- */
    var timers = [], over = false;
    var live = function () { heroEl.classList.add('steps-live'); };
    var say = function () { out.textContent = RM.story[cur].line; out.classList.remove('out'); };
    var navOn = function () { document.body.classList.add('nav-full'); };
    var endIntro = function () {   /* called at 6 s, or the moment the visitor acts */
      if (over) return; over = true; timers.forEach(clearTimeout);
      heroEl.classList.add('ready', 'intro-over'); live(); say(); navOn();
      if (nextAt === Infinity) nextAt = Date.now() + 2750;
    };
    out.classList.add('out'); place();
    if (c) c.manual = true;
    if (reduce) { endIntro(); nextAt = Date.now() + 8750; }
    else {
      var at = function (ms, fn) { timers.push(setTimeout(fn, ms)); };
      at(900, live);
      at(1500, function () { gesture('THINK'); });
      at(1100, say);
      at(700, navOn);
      at(2500, endIntro);
      nextAt = Date.now() + 6500;   /* THINK holds until about 8.75 s from load, then every 6 s */
      ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(function (ev) { window.addEventListener(ev, endIntro, { passive: true, once: true }); });
    }
    setInterval(function () { if (paused || document.hidden || !c || !c.visible || Date.now() < nextAt) return; go(order[(order.indexOf(cur) + 1) % 3], false); }, 250);

    btns.forEach(function (b) {
      b.addEventListener('click', function () { endIntro(); go(b.dataset.k, true); });
      if (finePointer) {
        b.addEventListener('mouseenter', function () { if (b.dataset.k === cur) return; b.classList.add('peek'); ind.style.setProperty('--nudge', (order.indexOf(b.dataset.k) > order.indexOf(cur) ? 10 : -10) + 'px'); });
        b.addEventListener('mouseleave', function () { b.classList.remove('peek'); ind.style.setProperty('--nudge', '0px'); });
      }
    });
    window.addEventListener('resize', place); if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);

    /* ----- after the opening: quiet headline response (desktop only) ----- */
    if (finePointer && !reduce) {
      var raf = 0, mx = 0, my = 0;
      var lean = function () { raf = 0; if (!over) return; letters.forEach(function (l) { var r = l.getBoundingClientRect(), dx = mx - (r.left + r.width / 2), dy = my - (r.top + r.height / 2), k = Math.max(0, 1 - Math.hypot(dx, dy) / 150); l.style.setProperty('--ly', (-2 * k).toFixed(2)); l.style.setProperty('--lr', ((dx > 0 ? -0.6 : 0.6) * k).toFixed(2)); }); };
      heroEl.addEventListener('mousemove', function (e) { mx = e.clientX; my = e.clientY; if (!raf) raf = requestAnimationFrame(lean); });
      heroEl.addEventListener('mouseleave', function () { letters.forEach(function (l) { l.style.setProperty('--ly', 0); l.style.setProperty('--lr', 0); }); });
      if (dot && port) dot.addEventListener('mouseenter', function () { if (!over) return; port.classList.remove('ripple'); void port.offsetWidth; port.classList.add('ripple'); setTimeout(function () { port.classList.remove('ripple'); }, 450); });
    }
  }

  /* ---------- 01 digital desk ---------- */
  function digitalDesk() {
    var informs = ['Industry relevance and industry keywords', 'Customer language and service positioning', 'Business outcome storytelling', 'Service positioning', 'Credibility', 'Case study presentation and credibility'];
    $('#q-deck').innerHTML = RM.flexi.questions.map(function (q, i) {
      return '<div class="q-item"><button aria-expanded="false" aria-controls="qa' + i + '" data-cursor="OPEN"><span class="label"><b class="pink">0' + (i + 1) + '</b></span><span class="q serif">' + esc(q) + '</span><span class="q-act label">Open +</span></button><p class="a" id="qa' + i + '" hidden><span class="label mute">Informed</span><br>' + esc(informs[i]) + '</p></div>';
    }).join('');
    $$('#q-deck button').forEach(function (b) { b.addEventListener('click', function () { var open = b.getAttribute('aria-expanded') === 'true'; b.setAttribute('aria-expanded', String(!open)); document.getElementById(b.getAttribute('aria-controls')).hidden = open; $('.q-act', b).textContent = open ? 'Open +' : 'Close \u00d7'; }); });

    /* ----- live infographics. They run on every device; the Pause motion button stops them. ----- */
    var F = RM.flexi, ddEl = $('#digital-desk');
    var near = function (el, fn) { if (!('IntersectionObserver' in window)) { fn(true); return; } new IntersectionObserver(function (es) { fn(es[0].isIntersecting); }, { rootMargin: '30% 0px 30% 0px' }).observe(el); };
    /* a set that advances by itself: step(i) shows item i, bar(p) reports progress, hover or focus holds it */
    var auto = function (root, n, ms, step, bar, max) {
      var i = 0, p = 0, on = false, run = false, last = 0, hold = false, count = 0, done = false;
      var tick = function (t) { if (!on) { run = false; return; } var dt = Math.min(60, t - (last || t)); last = t; if (!paused && !hold && !document.hidden) { p += dt / ms; if (bar) bar(i, Math.min(1, p)); if (p >= 1) { if (max && ++count >= max) { on = false; done = true; root.classList.add('auto-done'); return; } i = (i + 1) % n; p = 0; step(i); } } requestAnimationFrame(tick); };
      near(root, function (v) { if (done) return; on = v; if (v && !run) { run = true; last = 0; requestAnimationFrame(tick); } });
      root.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') hold = true; }); root.addEventListener('pointerleave', function () { hold = false; });
      root.addEventListener('focusin', function () { hold = true; }); root.addEventListener('focusout', function () { hold = false; });
      return { go: function (k) { i = k; p = 0; step(i); if (max) { done = true; on = false; if (bar) bar(i, 1); root.classList.add('auto-done'); } } };
    };
    /* stage pipeline: a pulse keeps travelling the line; the stage on screen lights up; click to jump */
    var pipe = $('#dd-pipe'), stEls = $$('.chapter', ddEl).concat([$('#dd-build')]);
    pipe.innerHTML = '<i class="pipe-fill"></i><span class="pipe-run" aria-hidden="true"><i></i></span>' + F.stages.map(function (s, i) { return '<button type="button" data-i="' + i + '"><span class="d">' + (i + 1) + '</span><span class="label">' + esc(s) + '</span></button>'; }).join('');
    var ddp = $$('#dd-pills button'), ddBar = $('.dd-pills-bar'), grpOf = function (k) { return k < 3 ? 0 : k < 5 ? 1 : 2; };
    ddp.forEach(function (b) { b.addEventListener('click', function () { var el = stEls[[0, 3, 5][+b.dataset.g]]; if (el) el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); }); });
    var pbs = $$('button', pipe), setStage = function (k) { var g = grpOf(k); ddp.forEach(function (b, i) { if (i === g) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); ddEl.dataset.phase = g; if (ddBar) ddBar.classList.toggle('on-dark', k === 5); pipe.style.setProperty('--at', k); pbs.forEach(function (b, i) { b.classList.toggle('done', i < k); b.classList.toggle('now', i === k); if (i === k) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); }); };
    /* the 3D guide: a gesture and a tag for each stage; hover or focus a stage to ask for it, otherwise she walks through all six */
    (function () {
      var G = F.guide, say = $('#dd-say'), fig = $('.dd-guide .character'); if (!G || !say || !fig) return;
      var at = -1, held = false, seen = false, lt = 0, st = 0;
      var show = function (k) {
        if (k === at) return; at = k; pbs.forEach(function (b, i) { b.classList.toggle('g-on', i === k); });
        clearTimeout(st); say.classList.add('swap'); st = setTimeout(function () { say.innerHTML = '<b>0' + (k + 1) + '</b><span>' + esc(F.stages[k]) + '</span>'; say.classList.remove('swap'); }, 200);
        var c = cycles.reneilwe_desk3d, m = c && c.media;
        if (ai && F.banter) {   /* the AI makes its pitch and points at her; she answers without looking up */
          clearTimeout(bt); ai.textContent = F.banter[k][0]; pop(ai); hu.innerHTML = DOTS;
          bt = setTimeout(function () { hu.textContent = F.banter[k][1]; pop(hu); }, 1300);
          if (m && m.clip) { clearTimeout(lt); m.lift(false); m.clip(G[k][0], true); }
          return;
        }
        if (!m || !m.clip) return;
        clearTimeout(lt); m.lift(!!G[k][1]); if (G[k][1]) lt = setTimeout(function () { m.lift(false); }, 2400); else m.clip(G[k][0], true);
      };
      var ai = $('#duo-ai'), hu = $('#duo-hu'), human = $('#duo-human'), bt = 0, bz = 0, DOTS = '<i class="dots"><b></b><b></b><b></b></i>';
      var pop = function (el) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); };
      ddEl._say = show;   /* lets the summary pane drive the conversation while the case study is closed */
      if (human) human.addEventListener('click', function () {   /* interrupt her: she huffs, the AI has a think about it */
        clearTimeout(bt); held = true; setTimeout(function () { held = false; }, 3200);
        hu.textContent = F.busy[bz++ % F.busy.length]; pop(hu); ai.textContent = '\u2026noted.'; pop(ai);
        human.classList.remove('huff'); void human.offsetWidth; human.classList.add('huff');
        var c = cycles.reneilwe_desk3d, m = c && c.media; if (m && m.clip) m.clip('Think', true);
      });
      pbs.forEach(function (b, i) { var on = function () { held = true; show(i); }, off = function () { held = false; }; b.addEventListener('mouseenter', on); b.addEventListener('focus', on); b.addEventListener('mouseleave', off); b.addEventListener('blur', off); b.addEventListener('touchstart', on, { passive: true }); });
      fig.addEventListener('click', function () { show((at + 1) % G.length); });
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[0].isIntersecting; }, { threshold: 0.4 }).observe(fig); else seen = true;
      show(0);
      /* story state: the stage on screen decides the gesture; each plays once and returns to Idle */
      if ('IntersectionObserver' in window) { var sio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting && !held) { var k = stEls.indexOf(e.target); if (k > -1) show(k); } }); }, { rootMargin: '-45% 0px -45% 0px' }); stEls.forEach(function (el) { if (el) sio.observe(el); }); }
    })();
    pbs.forEach(function (b) { b.addEventListener('click', function () { if (ddEl._go) { ddEl._go(+b.dataset.i, true); return; } var el = stEls[+b.dataset.i]; if (el) el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); }); });
    ddEl._setStage = function (k) { setStage(k); };
    setStage(0);
    var pst = false; window.addEventListener('scroll', function () { if (pst) return; pst = true; requestAnimationFrame(function () { pst = false; if (ddEl._go) return; var k = 0, mid = innerHeight * 0.55; stEls.forEach(function (el, i) { if (el && el.getBoundingClientRect().top < mid) k = i; }); setStage(k); }); }, { passive: true });
    /* stage 1: a highlight walks through the focus areas */
    var chips = $('.chapter .chips', ddEl), cl = chips ? $$('li', chips) : [];
    if (cl.length) { chips.classList.add('walk'); cl[0].classList.add('hot'); auto(chips, cl.length, 1500, function (i) { cl.forEach(function (c, k) { c.classList.toggle('hot', k === i); }); }); }
    /* stage 2: benchmark findings, changing by themselves */
    var bn = $('#bench'), B = F.bench;
    bn.innerHTML = '<p class="label mute">What the benchmark showed · plays by itself, hover to hold</p><div class="bn-tabs" role="tablist" aria-label="Benchmark findings">' + B.map(function (b, i) { return '<button role="tab" type="button" aria-selected="' + (i === 0) + '" data-i="' + i + '">' + esc(b.tab) + '</button>'; }).join('') + '</div>' +
      '<div class="bn-stage"><div class="bn-shot">' + B.map(function (b, i) { return '<img' + (i ? ' loading="lazy"' : '') + ' class="' + (i ? '' : 'on') + '" src="' + b.img + '" alt="' + esc(b.alt) + '">'; }).join('') + '<span class="label">From Reneilwe’s benchmarking deck · cegeka.com screenshots used for analysis</span></div><div class="bn-text" aria-live="polite"></div></div>';
    var bt = $$('.bn-tabs button', bn), bi = $$('.bn-shot img', bn), btx = $('.bn-text', bn), bshot = $('.bn-shot', bn), bcur = 0;
    var bText = function (i) { var b = B[i]; btx.innerHTML = '<div><p class="label k">What Cegeka does well</p><p class="serif s-m">' + esc(b.insight) + '</p></div><div><p class="label k">Applied to FlexiSolutions</p><p class="body">' + esc(b.apply) + '</p>' + (b.points ? '<ul>' + b.points.map(function (x, n) { return '<li style="--i:' + n + '">' + esc(x) + '</li>'; }).join('') + '</ul>' : '') + '</div>'; };
    var bStep = function (i) { bt.forEach(function (x, k) { x.setAttribute('aria-selected', String(k === i)); x.style.setProperty('--tp', 0); }); if (i !== bcur) { bi.forEach(function (im, k) { im.classList.toggle('was', k === bcur); im.classList.remove('on'); }); void bi[i].offsetWidth; bi[i].classList.remove('was'); bi[i].style.transform = 'none'; bi[i].classList.add('on'); } bcur = i; bText(i); };
    bText(0);
    var ba = auto(bn, B.length, 6500, bStep, function (i, p) { bt[i].style.setProperty('--tp', p.toFixed(3)); var im = bi[i], extra = Math.max(0, im.offsetHeight - bshot.clientHeight), e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; im.style.transform = 'translateY(' + (-extra * e).toFixed(1) + 'px)'; });
    bt.forEach(function (x) { x.addEventListener('click', function () { ba.go(+x.dataset.i); }); });
    /* stage 4: keyword engine. The bar types each example; its chip, its framework category and its principle light up together */
    var seo = $('#seo-live'), sl = seo ? $$('li', seo) : [], kw = $('#kw-live'), K = F.keywords, R = F.keywordRules;
    var gear = function (r, n) {   /* gear outline: n teeth around pitch radius r */
      var d = '', ro = r + 8, ri = r - 7, step = Math.PI * 2 / n;
      for (var t = 0; t < n; t++) { var a = t * step, pts = [[ri, a - step * 0.25], [ro, a - step * 0.14], [ro, a + step * 0.14], [ri, a + step * 0.25], [ri, a + step * 0.75]]; pts.forEach(function (p, q) { d += (t === 0 && q === 0 ? 'M' : 'L') + (p[0] * Math.cos(p[1])).toFixed(1) + ' ' + (p[0] * Math.sin(p[1])).toFixed(1); }); }
      return d + 'Z';
    };
    var gearEl = function (cls, x, y, r, n, label, id) { return '<g transform="translate(' + x + ' ' + y + ')"><g class="g ' + cls + '" data-gear="' + id + '"><path d="' + gear(r, n) + '"/><circle class="hub" r="' + (r * 0.36) + '"/><path id="gp' + id + '" d="M' + (-(r * 0.66)) + ' 0A' + (r * 0.66) + ' ' + (r * 0.66) + ' 0 1 1 ' + (r * 0.66) + ' 0" fill="none" stroke="none"/><text text-anchor="middle"><textPath href="#gp' + id + '" startOffset="50%">' + label + '</textPath></text></g><circle class="ring" r="' + (r + 6) + '"/></g>'; };
    var groups = []; K.forEach(function (x) { if (groups.indexOf(x.group) < 0) groups.push(x.group); });
    var mag = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg>';
    kw.innerHTML = '<div class="kw-top"><p class="label">From search to strategy</p><p class="try kw-hint">Try a keyword category <i>\u2192</i></p></div>' +
      '<div class="kw-stage"><div class="kw-fw"></div>' +
      '<div class="phone"><div class="ph-screen"><div class="ph-status" aria-hidden="true"><span>9:41</span><i></i><span class="ph-sig"><b></b><b></b><b></b></span></div>' +
      '<div class="kw-bar">' + mag + '<span class="t" aria-live="off"></span><span class="c" aria-hidden="true"></span></div>' +
      '<div class="kw-groups">' + groups.map(function (g) { return '<div><p class="label mute">' + esc(g) + '</p><div class="kw-chips">' + K.map(function (x, i) { return x.group === g ? '<button type="button" aria-pressed="false" data-k="' + i + '">' + mag + esc(x.k) + '</button>' : ''; }).join('') + '</div></div>'; }).join('') + '</div>' +
      '<div class="ph-result"><p class="label mute">Keyword type</p><p class="hit"></p></div><i class="ph-home" aria-hidden="true"></i></div></div>' +
      '<div class="kw-now" aria-live="polite"><p class="label">What this search demonstrates</p><p class="impact kw-no"></p><h4 class="serif kw-ttl"></h4><p class="kw-txt"></p>' +
      '<ol class="kw-rules" aria-label="Four principles">' + R.map(function (r, i) { return '<li data-r="' + i + '"><button type="button" aria-label="Principle ' + (i + 1) + ': ' + esc(r[0]) + '">0' + (i + 1) + '</button></li>'; }).join('') + '</ol>' +
      '<svg class="kw-gears" viewBox="-10 -10 330 300" role="img" aria-label="Three turning gears labelled Research, Innovation and Success">' + gearEl('g1', 88, 190, 70, 14, 'RESEARCH', 0) + gearEl('g2', 176, 82, 62, 12, 'INNOVATION', 1) + gearEl('g3', 262, 196, 60, 12, 'SUCCESS', 2) + '</svg></div></div>' +
      '<div class="kw-think"></div>';
    /* the framework list and the "thinking covered" chips move into the stage */
    var cols = $('.seo-cols', ddEl); if (cols) { var cd = cols.children; $('.kw-fw', kw).appendChild(cd[1]); $('.kw-think', kw).appendChild(cd[0]); cols.remove(); } kw.parentNode.insertBefore($('.kw-think', kw), kw);
    var kNo = $('.kw-no', kw), kTtl = $('.kw-ttl', kw), kTxt = $('.kw-txt', kw), kNow = $('.kw-now', kw);
    var showRule = function (r) { kr.forEach(function (c, n) { c.classList.toggle('hot', n === r); }); kNo.textContent = '0' + (r + 1); kTtl.textContent = R[r][0]; kTxt.textContent = R[r][1]; kNow.classList.remove('pop'); void kNow.offsetWidth; kNow.classList.add('pop'); };
    var kT = $('.kw-bar .t', kw), kBar = $('.kw-bar', kw), kHit = $('.hit', kw), kb = $$('[data-k]', kw), kr = $$('.kw-rules li', kw);
    sl.forEach(function (li) { li.tabIndex = 0; });
    var kStep = function (i) {
      var x = K[i];
      kb.forEach(function (b, n) { b.setAttribute('aria-pressed', String(n === i)); });
      sl.forEach(function (c, n) { c.classList.toggle('hot', n === x.cat); c.classList.toggle('prev', n === x.cat - 1); c.classList.toggle('next', n === x.cat + 1); });
      showRule(x.rule);
      kHit.textContent = F.seo[x.cat][0]; kBar.classList.remove('done'); kT.textContent = '';
      kw.classList.remove('kick'); void kw.offsetWidth; kw.classList.add('kick');
    };
    var kType = function (i, p) { var s = K[i].k, n = Math.ceil(Math.min(1, p * 2.6) * s.length); if (kT.textContent.length !== n) kT.textContent = s.slice(0, n); if (p * 2.6 >= 1) kBar.classList.add('done'); };
    kStep(0);
    var ka = auto(kw, K.length, 3200, kStep, kType, 2);
    kb.forEach(function (b) { var go = function () { ka.go(+b.dataset.k); }; b.addEventListener('click', go); b.addEventListener('mouseenter', go); b.addEventListener('focus', go); });
    /* a framework category or a gear jumps to the first keyword that belongs to it */
    var firstOf = function (test) { for (var n = 0; n < K.length; n++) if (test(K[n])) return n; return -1; };
    sl.forEach(function (li, c) { var go = function () { var n = firstOf(function (x) { return x.cat === c; }); if (n >= 0) ka.go(n); else { sl.forEach(function (z, q) { z.classList.toggle('hot', q === c); z.classList.toggle('prev', q === c - 1); z.classList.toggle('next', q === c + 1); }); kb.forEach(function (b) { b.setAttribute('aria-pressed', 'false'); }); kr.forEach(function (r) { r.classList.remove('hot'); }); kT.textContent = ''; kHit.textContent = F.seo[c][0]; kNo.textContent = '0' + (c + 1); kTtl.textContent = F.seo[c][0]; kTxt.textContent = 'No approved keyword example for this category yet.'; } }; li.addEventListener('mouseenter', go); li.addEventListener('focus', go); li.addEventListener('click', go); });
    kr.forEach(function (li, r) { $('button', li).addEventListener('click', function () { var n = firstOf(function (x) { return x.rule === r; }); if (n >= 0) ka.go(n); else showRule(r); }); });
    $$('[data-gear]', kw).forEach(function (g) { var gi = +g.dataset.gear, go = function () { var n = firstOf(function (x) { return x.rule === gi; }); if (n >= 0) ka.go(n); }; g.addEventListener('mouseenter', go); g.addEventListener('click', go); });

    /* before / live revamp on a laptop screen: the handle sweeps by itself, the visitor can take over at any time */
    var cmp = $('#compare'), range = $('#cmp-range'), lap = cmp.closest('.laptop') || cmp;
    var set = function (v) { cmp.style.setProperty('--pos', v + '%'); };
    var seen = false, holdUntil = 0, phase = 0, last = 0, running = false;
    var take = function (ms) { holdUntil = performance.now() + (ms || 4500); lap.classList.add('is-user'); };
    range.addEventListener('input', function () { set(range.value); take(); });
    ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { range.addEventListener(ev, function () { take(); }, { passive: true }); });
    /* runs on every device, including ones set to reduce motion (requested); the Pause motion button still stops it */
    {
      set(96); range.value = 96;
      var tick = function (t) {
        if (!seen) { running = false; return; }
        var dt = Math.min(60, t - (last || t)); last = t;
        if (!paused && !document.hidden && t > holdUntil) {
          if (lap.classList.contains('is-user')) { lap.classList.remove('is-user'); phase = Math.acos(Math.max(-1, Math.min(1, (range.value - 50) / 42))); }   /* resume from where the visitor left the handle */
          phase += dt / 1000 * (2 * Math.PI / 7.5);                         /* one full sweep there and back every 7.5 s */
          var v = 50 + 42 * Math.cos(phase); set(v); range.value = v;
        }
        requestAnimationFrame(tick);
      };
      var start = function () { seen = true; lap.classList.add('in'); if (!running) { running = true; last = 0; requestAnimationFrame(tick); } };
      if (!('IntersectionObserver' in window)) start();
      else new IntersectionObserver(function (es) { if (es[0].isIntersecting) start(); else seen = false; }, { rootMargin: '60% 0px 60% 0px', threshold: 0 }).observe(lap);   /* already sweeping before it scrolls into view */
    }

    /* browser */
    var tabs = $('#br-tabs'), view = $('#br-view'), data = RM.flexi.browser;
    tabs.innerHTML = data.map(function (t, i) { return '<button role="tab" id="brt-' + t.id + '" aria-selected="' + (i === 0) + '" tabindex="' + (i === 0 ? 0 : -1) + '" data-i="' + i + '">' + esc(t.tab) + '</button>'; }).join('');
    /* every tab is a real screenshot that scrolls slowly down the page; when it reaches the bottom the next tab takes over */
    view.innerHTML = data.map(function (t, i) { return t.img ? '<img class="br-shot' + (i ? '' : ' on') + '"' + (i ? ' loading="lazy"' : '') + ' decoding="async" src="' + t.img + '" alt="' + esc(t.alt || t.tab) + '">' : '<div class="br-shot' + (i ? '' : ' on') + '">' + ph(t.ph) + '</div>'; }).join('') + '<span class="br-note label" hidden></span>';
    var shots = $$('.br-shot', view), note = $('.br-note', view), btns = $$('button', tabs), curI = 0, prog = 0, brHold = 0, brSeen = false, brRun = false, brLast = 0;
    var pick = function (i, focus) {
      var t = data[i];
      btns.forEach(function (b, k) { b.setAttribute('aria-selected', String(k === i)); b.tabIndex = k === i ? 0 : -1; b.style.setProperty('--tp', 0); if (k === i && focus) b.focus(); });
      if (btns[i].scrollIntoView && tabs.scrollWidth > tabs.clientWidth) tabs.scrollLeft = btns[i].offsetLeft - tabs.clientWidth / 2 + btns[i].offsetWidth / 2;
      view.setAttribute('aria-labelledby', 'brt-' + t.id);
      if (i !== curI) { shots.forEach(function (s, k) { s.classList.toggle('was', k === curI); s.classList.remove('on'); }); void shots[i].offsetWidth; shots[i].classList.remove('was'); shots[i].style.transform = 'translateY(0)'; shots[i].classList.add('on'); }
      note.hidden = !t.note; note.textContent = t.note || '';
      curI = i; prog = 0;
    };
    var brTick = function (now) {
      if (!brSeen) { brRun = false; return; }
      var dt = Math.min(60, now - (brLast || now)); brLast = now;
      if (!paused && !document.hidden) {
        var s = shots[curI], extra = Math.max(0, s.offsetHeight - view.clientHeight), dur = 2600 + extra * 9;   /* longer pages scroll for longer */
        if (now > brHold) prog = Math.min(1.18, prog + dt / dur);                                               /* the last 18% is a short rest at the bottom */
        var p = Math.min(1, prog), e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        s.style.transform = 'translateY(' + (-extra * e).toFixed(1) + 'px)';
        btns[curI].style.setProperty('--tp', Math.min(1, prog / 1.18).toFixed(3));
        if (prog >= 1.18) pick((curI + 1) % data.length);
      }
      requestAnimationFrame(brTick);
    };
    var brStart = function () { brSeen = true; if (!brRun) { brRun = true; brLast = 0; requestAnimationFrame(brTick); } };
    if (!('IntersectionObserver' in window)) brStart();
    else new IntersectionObserver(function (es) { if (es[0].isIntersecting) brStart(); else brSeen = false; }, { rootMargin: '40% 0px 40% 0px' }).observe(view);
    view.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') brHold = Infinity; });   /* hover to read; leaving carries on */
    view.addEventListener('pointerleave', function () { brHold = 0; });
    pick(0);
    tabs.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) pick(+b.dataset.i); });
    tabs.addEventListener('keydown', function (e) {
      var cur = +document.activeElement.dataset.i; if (isNaN(cur)) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); pick((cur + 1) % data.length, true); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); pick((cur - 1 + data.length) % data.length, true); }
    });
    pick(0);
    var brGo = $('#br-go'); if (brGo) brGo.addEventListener('click', function () { pick((curI + 1) % data.length); });
  }

  /* ---------- takeover transitions (shared timing, different character) ---------- */
  function takeover(style, theme, text, origin, mid) {
    var el = $('#takeover');
    if (reduce) { mid(); return; }
    el.className = 'takeover run'; el.style.background = style === 'type' ? theme.accent : theme.bg; el.style.color = style === 'type' ? theme.onAccent : theme.accent;
    el.innerHTML = text ? '<span class="impact">' + esc(text) + '</span>' : '';
    var x = origin ? origin.x : innerWidth / 2, y = origin ? origin.y : innerHeight / 2;
    var from = style === 'type' ? 'inset(100% 0 0 0)' : 'circle(0px at ' + x + 'px ' + y + 'px)';
    var to = style === 'type' ? 'inset(0 0 0 0)' : 'circle(150vmax at ' + x + 'px ' + y + 'px)';
    var a = el.animate([{ clipPath: from }, { clipPath: to }], { duration: 750, easing: 'cubic-bezier(.2,.7,.1,1)', fill: 'forwards' });
    a.onfinish = function () {
      mid();
      setTimeout(function () { a.cancel(); el.className = 'takeover'; el.innerHTML = ''; }, 380);
    };
  }

  /* ---------- 02 concept lab ---------- */
  var worldArt = {
    clover: '<span class="frag" style="left:4%;top:3%;width:45%;aspect-ratio:4/5;--r:-2deg"><img loading="lazy" src="assets/concept-lab/clover/can-hero.webp" alt=""></span>' +
            '<span class="frag" style="left:54%;top:12%;width:33%;aspect-ratio:2/3;--r:2deg"><img loading="lazy" src="assets/concept-lab/clover/merch-fridge.webp" alt=""></span>' +
            '<span class="frag" style="left:26%;top:45%;width:36%;aspect-ratio:1/1;--r:-1.5deg"><img loading="lazy" src="assets/concept-lab/clover/store-layout.webp" alt=""></span>',
    graduate: '<span class="frag" style="left:3%;top:5%;width:56%;aspect-ratio:1/1;--r:-2deg;background:#0A0A0A;color:#C8A04A;display:grid;place-items:center;text-align:center"><span class="impact" style="font-size:clamp(1.8rem,4.4vw,4rem)">Add a<br>degree.</span></span>' +
              '<span class="frag" style="left:55%;top:16%;width:33%;aspect-ratio:2/3;--r:2deg"><img loading="lazy" src="assets/concept-lab/graduate/bottle-packaging.webp" alt=""></span>' +
              '<span class="frag" style="left:20%;top:47%;width:36%;aspect-ratio:1/1;--r:1.5deg"><img loading="lazy" src="assets/concept-lab/graduate/activation-booth.webp" alt=""></span>',
    superm: '<span class="frag" style="left:6%;top:2%;width:54%;aspect-ratio:2/3;--r:-2deg"><img loading="lazy" src="assets/concept-lab/superm/poster.webp" alt=""></span>' +
            '<span class="frag" style="left:57%;top:9%;width:35%;aspect-ratio:1/1;--r:2deg;background:#0B3FA8;color:#FFD400;display:grid;place-items:center;text-align:center"><span class="impact" style="font-size:clamp(1.3rem,2.6vw,2.4rem);line-height:.9">Fill up.<br>Fuel up.</span></span>' +
            '<span class="frag" style="left:56%;top:55%;width:37%;aspect-ratio:1/1;--r:-1.5deg"><img loading="lazy" src="assets/concept-lab/superm/bottles.webp" alt=""></span>',
    marc: '<span class="frag" style="left:4%;top:2%;width:50%;aspect-ratio:3/4;--r:-2deg"><img loading="lazy" src="assets/concept-lab/marc/01-t.webp" alt=""></span>' +
          '<span class="frag" style="left:46%;top:16%;width:50%;aspect-ratio:4/3;--r:2deg"><img loading="lazy" src="assets/concept-lab/marc/03-t.webp" alt=""></span>' +
          '<span class="frag" style="left:30%;top:54%;width:46%;aspect-ratio:4/3;--r:-1.5deg"><img loading="lazy" src="assets/concept-lab/marc/07-t.webp" alt=""></span>'
  };
  function lab() {
    var labEl = $('#lab'), shelf = $('#lab-shelf'), viewed = store.get('rm-viewed') || [];
    labEl.innerHTML = RM.projects.map(function (p) {
      var no = '0' + (RM.projects.indexOf(p) + 1);
      return '<button class="world" data-id="' + p.id + '" data-cursor="CASE:' + no + '" aria-label="Open case study ' + no + ': ' + esc(p.title) + ', ' + esc((p.kind || 'Academic project').toLowerCase()) + '">' +
        '<span class="w-art">' + (worldArt[p.id] || '') + '<span class="w-br tl"></span><span class="w-br br"></span></span>' +
        '<span class="w-title"><span class="label w-no"><span><b>' + no + '</b> / ' + esc(p.kind || 'Academic project') + '</span><span class="w-viewed">Viewed ' + no + ' <b>\u2713\uFE0E</b></span></span><span class="impact">' + esc(p.title) + '</span><span class="w-tags label mute">' + p.descriptors.map(function (d) { return '<span>' + esc(d) + '</span>'; }).join('') + '</span><span class="w-act label">Open case study <i>\u2197\uFE0E</i></span></span></button>';
    }).join('');
    var labTry = $('#lab-try'), labUsed = false;
    var labDemo = function () {   /* once: brackets open, the main image nudges, the action underline grows, everything returns */
      if (reduce || paused || window.innerWidth >= 1024) return; if (labTry) labTry.classList.add('go');
      $$('.world', labEl).forEach(function (w, n) { setTimeout(function () { if (labUsed) return; w.classList.add('demo'); setTimeout(function () { w.classList.remove('demo'); }, 900); }, 900 + n * 260); });
    };
    if (reduce || window.innerWidth >= 1024 || !('IntersectionObserver' in window)) labEl.classList.add('in');
    else { var lio = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { labEl.classList.add('in'); lio.disconnect(); labDemo(); } }, { threshold: 0.25 }); lio.observe(labEl); }
    var worlds = $$('.world', labEl);
    var mark = function (id, animate) {
      var w = $('.world[data-id="' + id + '"]', labEl); if (!w || w.classList.contains('viewed')) return;
      w.classList.add('viewed');
      var p = RM.projects.filter(function (x) { return x.id === id; })[0];
      var s = document.createElement('span'); s.className = 'slot'; s.title = 'From ' + p.title;
      s.innerHTML = '<img src="' + esc(p.artefact) + '" alt="Artefact from ' + esc(p.title) + '"' + (animate ? '' : ' style="animation:none"') + '>';
      shelf.appendChild(s);
    };
    viewed.forEach(function (id) { mark(id, false); });
    worlds.forEach(function (w) {
      var lc = $('#lab-char');
      var on = function () { labUsed = true; w.classList.remove('demo'); labEl.classList.add('has-hover'); w.classList.add('is-hover'); if (lc) lc.classList.add('recede'); };
      var off = function () { labEl.classList.remove('has-hover'); w.classList.remove('is-hover'); if (lc) lc.classList.remove('recede'); };
      w.addEventListener('mouseenter', on); w.addEventListener('mouseleave', off);
      w.addEventListener('focus', on); w.addEventListener('blur', off);
      w.addEventListener('click', function (e) {
        var p = RM.projects.filter(function (x) { return x.id === w.dataset.id; })[0];
        openCase(p, e.clientX ? { x: e.clientX, y: e.clientY } : null, function () {
          if (viewed.indexOf(p.id) < 0) { viewed.push(p.id); store.set('rm-viewed', viewed); }
          mark(p.id, true); off(); w.focus();
        });
      });
    });
  }

  /* ---------- 03 Content Studio ----------
     The 3D figure holds a phone. Each shot: she gestures, the screen flashes, the next MARC frame lands on the
     phone beside her (and on the one in her hand) and the previous frame drops out as a print. */
  function contentStudio() {
    var p = RM.content, set = $('#cn-set'); if (!p || !set) return;
    var P = p.photos, shots = p.studio.shots, at = 0, busy = false, seen = false;
    var src = function (i, t) { return 'assets/concept-lab/marc/' + P[i].no + (t ? '-t' : '') + '.webp'; };
    var scr = $('#cn-screen'), noEl = $('[data-cn-no]', set), capEl = $('[data-cn-cap]', set), prints = $('#cn-prints'), flash = $('.cn-flash', set), foc = $('.cn-foc', set), sh = $('#cn-shutter'), opener = $('#cn-open');
    $$('[data-cn-count]').forEach(function (e) { e.textContent = P.length; });
    var media = function () { var c = cycles.reneilwe_content; return c && c.media; };
    var put = function (i) {
      var old = $$('img', scr).filter(function (x) { return x.parentNode === scr; }), nx = new Image(); nx.alt = ''; nx.src = src(i, 1); scr.insertBefore(nx, scr.firstChild);
      requestAnimationFrame(function () { requestAnimationFrame(function () { nx.classList.add('on'); }); });
      setTimeout(function () { old.forEach(function (o) { o.remove(); }); }, 460);
      noEl.textContent = P[i].no; capEl.textContent = P[i].cap; var m = media(); if (m && m.screen) m.screen(src(i, 1));
    };
    var open = function (e) { openCase(p, e && e.clientX ? { x: e.clientX, y: e.clientY } : null, function () { opener.focus(); }); };
    var shoot = function () {
      if (busy) return; busy = true; sh.classList.remove('nudge');
      var m = media(); if (m && m.clip) { m.lift(true); clearTimeout(shoot._t); shoot._t = setTimeout(function () { m.lift(false); }, 2600); }
      setTimeout(function () {
        var prev = shots[at]; at = (at + 1) % shots.length;
        flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go');
        foc.classList.remove('lock'); void foc.offsetWidth; foc.classList.add('lock');
        put(shots[at]);
        var b = document.createElement('button'); b.type = 'button'; b.className = 'cn-print'; b.style.setProperty('--r', (((at * 37) % 13) - 6) + 'deg'); b.dataset.cursor = 'OPEN';
        b.setAttribute('aria-label', 'Frame ' + P[prev].no + ': ' + P[prev].cap + '. Open the full shoot');
        b.innerHTML = '<img src="' + src(prev, 1) + '" alt=""><span>' + P[prev].no + '</span>'; b.addEventListener('click', open);
        prints.insertBefore(b, prints.firstChild); while (prints.children.length > 3) prints.lastChild.remove();
        setTimeout(function () { busy = false; }, 700);
      }, 260);
    };
    var wall = $('#cn-wall');
    if (wall) { var cols = 5, html = ''; for (var c = 0; c < cols; c++) { var set1 = ''; for (var k = 0; k < 7; k++) { var i = (c * 7 + k * 3 + c) % P.length; set1 += '<img loading="lazy" src="' + src(i, 1) + '" alt="" width="' + P[i].w + '" height="' + P[i].h + '">'; } html += '<div class="cn-col" style="--d:' + (70 + c * 9) + 's">' + set1 + set1 + '</div>'; } wall.innerHTML = html; }
    put(shots[0]);
    sh.addEventListener('click', shoot); opener.addEventListener('click', open);
    $('.cn-char', set).addEventListener('click', shoot);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[0].isIntersecting; if (seen && !sh._n) { sh._n = 1; sh.classList.add('nudge'); var m = media(); if (m && m.screen) m.screen(src(shots[at], 1)); } }, { threshold: 0.35 }).observe(set); else seen = true;
    setInterval(function () { if (seen && !paused && !document.hidden && !$('dialog[open]')) shoot(); }, 4600);   /* keeps shooting on its own while the section is on screen */
  }

  /* ---------- case study engine ---------- */
  var caseDlg, onCaseClose;
  function openCase(p, origin, onClose) {
    var labS = $('#lab'); if (labS) labS.classList.add('exploring');
    caseDlg = $('#case'); onCaseClose = onClose;
    var t = p.theme;
    takeover(p.transitionStyle, t, p.takeoverText, origin, function () {
      caseDlg.style.cssText = '--bg:' + t.bg + ';--fg:' + t.fg + ';--accent:' + t.accent + ';--accent2:' + t.accent2 + ';--on-accent:' + t.onAccent;
      caseDlg.classList.toggle('dim', p.id === 'graduate'); caseDlg.classList.toggle('mc-on', p.id === 'marc');
      caseDlg.setAttribute('aria-label', p.title + ', ' + (p.kind ? p.kind.toLowerCase() : 'academic') + ' case study');
      caseDlg.innerHTML = caseShell(p, (renderers[p.id] || function () { return ''; })(p));
      caseDlg.appendChild($('#cursor'));
      caseDlg.showModal(); caseDlg.scrollTop = 0;
      $$('img', caseDlg).forEach(function (im) { if (p.id !== 'marc' && !im.closest('.fridge') && !im.closest('.drag') && !im.closest('.video') && !im.closest('[data-gal]') && !im.closest('.reel') && !im.closest('.gr-hero-fig') && !im.closest('.tilt3') && !im.closest('.tr-cans')) im.classList.add('ir-focus'); });
      wireCase(p); if (p.id === 'marc') marcLive(p); reveal(caseDlg);
    });
  }
  /* The MARC content case: viewfinder slideshow, film strip, filters, lightbox, palette */
  function marcLive(p) {
    var P = p.photos, N = P.length, root = caseDlg, src = function (i, t) { return 'assets/concept-lab/marc/' + P[i].no + (t ? '-t' : '') + '.webp'; };
    var alive = function () { return root.open && !!$('.mc-hero', root); };
    /* hero: the shutter blinks, the next frame develops, the focus box finds a new subject */
    var slides = $$('.mc-slides img', root), shut = $('.mc-shut', root), focus = $('.mc-focus', root), noEl = $('[data-mc-no]', root), capEl = $('[data-mc-cap]', root), cur = 0;
    var spots = [[62, 38], [34, 46], [70, 56], [48, 34], [26, 40], [58, 50]];
    var next = function () {
      if (!alive()) { clearInterval(tm); return; } if (paused || lbOpen) return;
      var n = (cur + 1) % slides.length; slides[cur].classList.remove('on'); slides[n].classList.add('on'); cur = n;
      shut.classList.remove('go'); void shut.offsetWidth; shut.classList.add('go');
      var i = +slides[n].dataset.i; noEl.textContent = P[i].no; capEl.textContent = P[i].cap;
      focus.style.setProperty('--fx', spots[n % spots.length][0] + '%'); focus.style.setProperty('--fy', spots[n % spots.length][1] + '%');
      focus.classList.remove('lock'); void focus.offsetWidth; focus.classList.add('lock');
    };
    var lbOpen = false, tm = setInterval(next, 4200);
    /* lightbox */
    var lb = $('.mc-lb', root), stage = $('.mc-lb-stage', lb), lbNo = $('.mc-lb-no', lb), lbCap = $('.mc-lb-cap', lb), at = 0, from = null, list = [];
    var show = function (i) {
      at = i; var old = $('img', stage); if (old) old.remove();
      var im = new Image(); im.alt = 'Photograph by Reneilwe at The MARC: ' + P[i].cap; im.src = src(i); stage.insertBefore(im, stage.firstChild);
      lbNo.textContent = 'Frame ' + P[i].no + ' / ' + N; lbCap.textContent = P[i].cap;
    };
    var visible = function () { var v = $$('.mc-frame:not([hidden])', root).map(function (b) { return +b.dataset.open; }); return v.length ? v : P.map(function (x, i) { return i; }); };
    var open = function (i, el) { list = visible(); if (list.indexOf(i) < 0) list = P.map(function (x, k) { return k; }); from = el; lb.hidden = false; lbOpen = true; root._lbClose = close; show(i); $('[data-lb-close]', lb).focus(); };
    var close = function () { lb.hidden = true; lbOpen = false; root._lbClose = null; if (from && from.focus) from.focus(); };
    var step = function (d) { var k = list.indexOf(at); show(list[(k + d + list.length) % list.length]); };
    $$('[data-open]', root).forEach(function (b) { b.addEventListener('click', function () { open(+b.dataset.open, b); }); });
    $('[data-lb-close]', lb).addEventListener('click', close);
    $$('[data-lb-step]', lb).forEach(function (b) { b.addEventListener('click', function () { step(+b.dataset.lbStep); }); });
    lb.addEventListener('click', function (e) { if (e.target === lb || e.target === stage) close(); });
    lb.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1);
      else if (e.key === 'Tab') { var f = $$('button', lb), a = document.activeElement; if (e.shiftKey && a === f[0]) { f[f.length - 1].focus(); e.preventDefault(); } else if (!e.shiftKey && a === f[f.length - 1]) { f[0].focus(); e.preventDefault(); } }
    });
    var sx = null; stage.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    stage.addEventListener('touchend', function (e) { if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 44) step(dx < 0 ? 1 : -1); }, { passive: true });
    /* filters: the set re-deals itself */
    var fb = $$('.mc-filter button', root), fr = $$('.mc-frame', root);
    fb.forEach(function (b) { b.addEventListener('click', function () {
      fb.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); var g = b.dataset.f, n = 0;
      fr.forEach(function (f) { var on = g === 'all' || f.dataset.g === g; f.hidden = !on; if (on) { f.style.setProperty('--i', n++); f.style.animation = 'none'; void f.offsetWidth; f.style.animation = ''; } });
    }); });
    /* palette: steps through the colours until someone picks one */
    var sw = $$('.mc-sw button', root), out = $('.mc-pal-out', root), swAt = 0, swUser = false;
    var pick = function (k) {
      swAt = k; sw.forEach(function (b, i) { b.setAttribute('aria-pressed', String(i === k)); });
      out.innerHTML = p.swatches[k].frames.map(function (i, n) { return '<button type="button" data-open="' + i + '" style="--i:' + n + '" aria-label="Open frame ' + P[i].no + ': ' + esc(P[i].cap) + '"><img loading="lazy" src="' + src(i, 1) + '" alt=""></button>'; }).join('') + '<p class="label mute">' + p.swatches[k].hex + ' · strongest in frames ' + p.swatches[k].frames.map(function (i) { return P[i].no; }).join(', ') + '</p>';
      $$('[data-open]', out).forEach(function (b) { b.addEventListener('click', function () { open(+b.dataset.open, b); }); });
    };
    sw.forEach(function (b, i) { b.addEventListener('click', function () { swUser = true; pick(i); }); });
    pick(0);
    var st = setInterval(function () { if (!alive()) { clearInterval(st); return; } if (swUser || paused || lbOpen) return; var r = out.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) pick((swAt + 1) % sw.length); }, 3200);
  }

  function closeCase() {
    if (!caseDlg || !caseDlg.open) return;
    var fin = function () { document.body.appendChild($('#cursor')); caseDlg.close(); caseDlg.innerHTML = ''; if (onCaseClose) onCaseClose(); };
    if (reduce) { fin(); return; }
    var a = caseDlg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: 'ease' }); a.onfinish = fin;
  }
  function caseShell(p, body) {
    var steps = p.stages.map(function (s) { return '<a href="#" data-to="cs-' + s.toLowerCase().replace(/\s+/g, '-') + '">' + esc(s) + '</a>'; }).join('');
    return '<div class="cs-bar"><div class="cs-bar-in wrap"><button class="cs-back label" data-close autofocus>&larr; Back to ' + esc(p.back || 'Concept Lab') + '</button><nav class="cs-steps label" aria-label="Case study stages">' + steps + '</nav></div></div>' +
      '<div class="cs-disc"><p class="wrap label">' + esc(p.disclosure) + '</p></div>' + body +
      '<section class="cs-sec"><div class="wrap" style="justify-items:start"><button class="btn" data-close>&larr; Back to ' + esc(p.back || 'Concept Lab') + '</button></div></section>';
  }
  function wireCase(p) {
    $$('[data-close]', caseDlg).forEach(function (b) { b.addEventListener('click', closeCase); });
    $$('.cs-steps a', caseDlg).forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); var t = caseDlg.querySelector('#' + a.dataset.to); if (t) t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); }); });
    /* generic pressed/selected groups */
    $$('[data-group]', caseDlg).forEach(function (g) {
      var attr = g.dataset.attr || 'aria-pressed', btns = $$('[data-pick]', g.dataset.scope ? caseDlg : g).filter(function (b) { return b.dataset.group2 === g.dataset.group; });
      btns.forEach(function (b) { b.addEventListener('click', function () { pickIn(g.dataset.group, b.dataset.pick); }); if (g.dataset.hover && finePointer) b.addEventListener('mouseenter', function () { pickIn(g.dataset.group, b.dataset.pick); }); });
    });
    $$('.drag', caseDlg).forEach(dragScroll);
    liveCase();
    caseLife(p);
  }
  /* Life inside a case study: progress line, current stage, section reveals, self-playing tab bars with a clear "tap" cue, and a next-stage button */
  function caseLife(p) {
    var dlg = caseDlg, bar = $('.cs-bar', dlg); if (!bar) return;
    dlg.classList.add('cs-fx');
    var prog = document.createElement('i'); prog.className = 'cs-prog'; prog.setAttribute('aria-hidden', 'true'); bar.appendChild(prog);
    var now = document.createElement('span'); now.className = 'cs-now label'; now.setAttribute('aria-hidden', 'true'); $('.cs-bar-in', dlg).appendChild(now);
    var links = $$('.cs-steps a', dlg), secs = links.map(function (a) { return dlg.querySelector('#' + a.dataset.to); });
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    /* next-stage button at the foot of each stage */
    secs.forEach(function (sec, i) {
      var real = function (x) { return x && x.classList && x.classList.contains('cs-sec'); }; if (!real(sec)) return; var nx = null, j = i + 1; while (j < secs.length && !nx) { if (real(secs[j])) nx = secs[j]; j++; } if (!nx) return;
      var w = $('.wrap', sec) || sec, b = document.createElement('button'); b.type = 'button'; b.className = 'cs-next'; b.setAttribute('data-cursor', 'NEXT');
      b.innerHTML = '<span class="cs-next-k">Next &middot; ' + pad(j) + ' / ' + pad(secs.length) + '</span><b>' + esc(links[j - 1].textContent) + '</b><i aria-hidden="true">&darr;&#xFE0E;</i>';
      b.addEventListener('click', function () { nx.scrollIntoView({ behavior: 'smooth', block: 'start' }); }); w.appendChild(b);
    });
    /* progress + current stage */
    var cur = -1, q = false;
    var run = function () { q = false; if (!dlg.open) return;
      var max = dlg.scrollHeight - dlg.clientHeight; prog.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, dlg.scrollTop / max) : 0).toFixed(4) + ')';
      var at = -1, line = dlg.clientHeight * 0.42; secs.forEach(function (s2, i) { if (s2 && s2.getBoundingClientRect().top <= line) at = i; });
      if (at !== cur) { cur = at; links.forEach(function (a, i) { a.classList.toggle('on', i === at); }); now.textContent = at < 0 ? '' : pad(at + 1) + ' / ' + pad(secs.length) + ' \u00b7 ' + links[at].textContent; now.classList.remove('nflip'); void now.offsetWidth; now.classList.add('nflip'); if (at >= 0 && links[at].scrollIntoView && window.innerWidth > 820) { var st = links[at].parentNode; st.scrollLeft = links[at].offsetLeft - st.clientWidth / 2; } }
    };
    dlg.addEventListener('scroll', function () { if (!q) { q = true; requestAnimationFrame(run); } }, { passive: true }); run();
    /* section reveals */
    var all = $$('.cs-sec', dlg);
    if ('IntersectionObserver' in window) {
      var sio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { sio.unobserve(e.target); e.target.classList.add('cs-in'); } }); }, { root: dlg, threshold: 0, rootMargin: '0px 0px -12% 0px' });
      all.forEach(function (s2) { sio.observe(s2); });
    } else all.forEach(function (s2) { s2.classList.add('cs-in'); });
    /* self-playing tab bars and steppers: they move on their own while in view, and hand over the moment someone taps */
    $$('[data-group]', dlg).forEach(function (g) {
      var name = g.dataset.group, btns = $$('[data-pick]', dlg).filter(function (b) { return b.dataset.group2 === name; }), vals = [];
      btns.forEach(function (b) { if (vals.indexOf(b.dataset.pick) < 0) vals.push(b.dataset.pick); });
      if (vals.length < 2 || g.dataset.hover) return;
      var panes = $$('[data-pane="' + name + '"]', dlg), seen = false, user = false, hold = false, T = 4200, timer = 0;
      g.classList.add('ap');
      var cue = document.createElement('span'); cue.className = 'cs-tap label'; cue.setAttribute('aria-hidden', 'true'); cue.innerHTML = '<i></i>Playing &middot; tap any to explore';
      if (g.parentNode && !g.closest('.fridge')) g.parentNode.insertBefore(cue, g);
      var curVal = function () { var b = btns.filter(function (x) { return x.getAttribute('aria-selected') === 'true' || x.getAttribute('aria-pressed') === 'true'; })[0]; return b ? b.dataset.pick : vals[0]; };
      var stop = function () { if (user) return; user = true; g.classList.remove('ap'); g.classList.add('ap-done'); cue.innerHTML = '<i></i>Tap any to explore'; cue.classList.add('held'); clearInterval(timer); };
      btns.forEach(function (b) { b.addEventListener('pointerdown', stop); b.addEventListener('keydown', stop); });
      panes.forEach(function (pn) { pn.addEventListener('pointerenter', function () { hold = true; g.classList.add('ap-hold'); }); pn.addEventListener('pointerleave', function () { hold = false; g.classList.remove('ap-hold'); }); });
      timer = setInterval(function () { if (!dlg.open || !dlg.contains(g)) { clearInterval(timer); return; } if (user || hold || paused || !seen || !g.offsetParent) return; var i = vals.indexOf(curVal()), nv = vals[(i + 1) % vals.length], nb = btns.filter(function (x) { return x.dataset.pick === nv; })[0]; if (nb) nb.click(); }, T);
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[0].isIntersecting; g.classList.toggle('ap-seen', seen); }, { root: dlg, threshold: 0.6 }).observe(g); else seen = true;
    });
  }
  /* galleries, count-ups and draw-on-view infographics inside a case study */
  function liveCase() {
    $$('[data-reel]', caseDlg).forEach(function (rl) {   /* the mock-up reel: scenes play through on their own, like a story */
      var sc = $$('.reel-sc', rl), bars = $$('.reel-bars i', rl), pb = $('[data-reel-play]', rl), at = 0, t = 0, DUR = 3400, on = true, seen = false, last = 0, dlg = caseDlg;
      var show = function (n) { at = (n + sc.length) % sc.length; t = 0; sc.forEach(function (x, i) { x.classList.toggle('on', i === at); }); bars.forEach(function (b, i) { b.firstChild.style.transform = 'scaleX(' + (i < at ? 1 : 0) + ')'; }); };
      var tick = function (now) { if (!dlg.open || !dlg.contains(rl)) return; requestAnimationFrame(tick); var dt = Math.min(100, now - last); last = now; if (!on || paused || !seen) return; t += dt; bars[at].firstChild.style.transform = 'scaleX(' + Math.min(1, t / DUR).toFixed(3) + ')'; if (t >= DUR) show(at + 1); };
      pb.addEventListener('click', function () { on = !on; pb.textContent = on ? 'Pause' : 'Play'; pb.setAttribute('aria-pressed', String(on)); rl.classList.toggle('held', !on); });
      $$('[data-reel-step]', rl).forEach(function (b) { b.addEventListener('click', function () { show(at + (+b.dataset.reelStep)); }); });
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[0].isIntersecting; }, { root: dlg, threshold: 0.4 }).observe(rl); else seen = true;
      requestAnimationFrame(function (n) { last = n; tick(n); });
    });
    $$('[data-gal]', caseDlg).forEach(function (g) {
      var ims = $$('.gal-stage img', g), ths = $$('[data-g]', g), cap = $('[data-gcap]', g), cnt = $('[data-gcount]', g), cur = 0;
      var go = function (n) {
        n = (n + ims.length) % ims.length; if (n === cur) return;
        ims.forEach(function (im, i) { im.classList.toggle('was', i === cur); im.classList.remove('on'); });
        void ims[n].offsetWidth; ims[n].classList.remove('was'); ims[n].classList.add('on'); cur = n;
        ths.forEach(function (t, i) { t.setAttribute('aria-pressed', String(i === n)); });
        if (ths[n] && ths[n].scrollIntoView && g.classList.contains('gal-c')) { var tr = ths[n].parentNode; tr.scrollLeft = ths[n].offsetLeft - tr.clientWidth / 2 + ths[n].offsetWidth / 2; }
        if (cap) cap.textContent = ims[n].dataset.cap; if (cnt) cnt.textContent = ('0' + (n + 1)).slice(-2) + ' / ' + ('0' + ims.length).slice(-2);
      };
      ths.forEach(function (t) { t.addEventListener('click', function () { go(+t.dataset.g); }); });
      $$('[data-gstep]', g).forEach(function (b) { b.addEventListener('click', function () { go(cur + (+b.dataset.gstep)); }); });
      g.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { go(cur + 1); e.preventDefault(); } if (e.key === 'ArrowLeft') { go(cur - 1); e.preventDefault(); } });
      var sx = null; g.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
      g.addEventListener('touchend', function (e) { if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 44) go(cur + (dx < 0 ? 1 : -1)); }, { passive: true });
    });
    $$('.roll-track', caseDlg).forEach(function (rt) { $$('button', rt).forEach(function (b) { b.addEventListener('click', function () { rt.style.setProperty('--at', b.dataset.pick); }); }); });
    $$('[data-flip]', caseDlg).forEach(function (b) { b.addEventListener('click', function () { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); }); });
    /* films: muted loop while on screen; "Play with sound" restarts that film with audio and silences the others */
    var films = $$('.film', caseDlg);
    films.forEach(function (f) {
      var v = $('video', f), sb = $('[data-sound]', f), pb = $('[data-play]', f), sl = $('[data-slabel]', f), userPaused = false;
      var sync = function () { f.classList.toggle('is-loud', !v.muted && !v.paused); sb.setAttribute('aria-pressed', String(!v.muted)); sl.textContent = v.muted ? 'Play with sound' : 'Sound on · mute'; pb.textContent = v.paused ? 'Play' : 'Pause'; pb.setAttribute('aria-label', (v.paused ? 'Play' : 'Pause') + ' film'); };
      var play = function () { var pr = v.play(); if (pr && pr.catch) pr.catch(function () { v.muted = true; sync(); }); };
      sb.addEventListener('click', function () { if (v.muted) { films.forEach(function (o) { var ov = $('video', o); if (ov !== v) { ov.muted = true; } }); v.muted = false; v.currentTime = 0; userPaused = false; play(); } else v.muted = true; sync(); });
      pb.addEventListener('click', function () { if (v.paused) { userPaused = false; play(); } else { userPaused = true; v.pause(); } });
      ['play', 'pause', 'volumechange'].forEach(function (ev) { v.addEventListener(ev, sync); });
      v.addEventListener('error', function () { f.classList.add('film-err'); });
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { if (es[0].isIntersecting) { if (!userPaused && !paused && !reduce) play(); } else { v.pause(); v.muted = true; } sync(); }, { root: caseDlg, threshold: 0.35 }).observe(f);
      sync();
    });
    /* cinematic hero: the film is the section. Scroll pushes into it, the pointer shifts the title, flavours tint the light */
    var cine = $('[data-cine]', caseDlg);
    if (cine) {
      var cans = $$('.tr-cans .cset', cine), tints = $$('[data-tint]', cine), pinned = -1;
      var showCan = function (n) { cans.forEach(function (c, i) { c.classList.toggle('on', i === n); }); tints.forEach(function (t, i) { t.setAttribute('aria-pressed', String(i === n)); }); if (n < 0) cine.classList.remove('tinted'); else { cine.style.setProperty('--tint', tints[n].dataset.tint); cine.classList.add('tinted'); } };
      tints.forEach(function (b, n) {
        b.addEventListener('mouseenter', function () { showCan(n); }); b.addEventListener('focus', function () { showCan(n); });
        b.addEventListener('mouseleave', function () { showCan(pinned); }); b.addEventListener('blur', function () { showCan(pinned); });
        b.addEventListener('click', function () { pinned = pinned === n ? -1 : n; showCan(pinned); });   /* a tap or click keeps the can on screen */
      });
      if (!reduce) {
        var cr = false;
        caseDlg.addEventListener('scroll', function () { if (cr || paused) return; cr = true; requestAnimationFrame(function () { cr = false; if (!cine.isConnected) return; cine.style.setProperty('--sp', Math.min(1, Math.max(0, caseDlg.scrollTop / (cine.offsetHeight || 1))).toFixed(3)); }); }, { passive: true });
        if (finePointer) { cine.addEventListener('pointermove', function (e) { if (paused) return; var r = cine.getBoundingClientRect(); cine.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3)); cine.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5).toFixed(3)); }); cine.addEventListener('pointerleave', function () { cine.style.setProperty('--mx', 0); cine.style.setProperty('--my', 0); }); }
      }
    }
    /* gentle 3D tilt toward the pointer */
    if (finePointer && !reduce) $$('[data-tilt]', caseDlg).forEach(function (t) {
      t.addEventListener('pointermove', function (e) { if (paused) return; var r = t.getBoundingClientRect(); t.style.setProperty('--ry', (((e.clientX - r.left) / r.width - 0.5) * 6).toFixed(2) + 'deg'); t.style.setProperty('--rx', (((e.clientY - r.top) / r.height - 0.5) * -5).toFixed(2) + 'deg'); });
      t.addEventListener('pointerleave', function () { t.style.removeProperty('--ry'); t.style.removeProperty('--rx'); });
    });
    var count = function (el) {
      var txt = el.textContent, m = txt.match(/^(\D*)([\d,]+)(.*)$/); if (!m || reduce || paused || /:/.test(txt)) return;
      var end = +m[2].replace(/,/g, ''), t0 = performance.now(), dur = 1300;
      var step = function (t) { var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = k === 1 ? txt : m[1] + String(Math.round(end * e)).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + m[3]; if (k < 1 && caseDlg.contains(el)) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    };
    var lives = $$('[data-live]', caseDlg);
    var fire = function (el) { el.classList.add('live'); $$('[data-count]', el).forEach(count); };
    if (!('IntersectionObserver' in window)) { lives.forEach(fire); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); fire(e.target); } }); }, window.innerWidth >= 1024 ? { root: caseDlg, threshold: 0, rootMargin: '0px 0px -6% 0px' } : { root: caseDlg, threshold: 0.25 });   /* desktop: tall blocks (timelines, budgets) could never reach 25% in view, so they fire as they enter */
    lives.forEach(function (el) { io.observe(el); });
  }
  function pickIn(group, val) {
    $$('[data-group2="' + group + '"]', caseDlg).forEach(function (b) { var on = b.dataset.pick === val; if (b.hasAttribute('aria-selected')) b.setAttribute('aria-selected', String(on)); else b.setAttribute('aria-pressed', String(on)); });
    $$('[data-pane="' + group + '"]', caseDlg).forEach(function (pn) { var on = pn.dataset.val === val; pn.classList.toggle('on', on); if (pn.dataset.hide !== undefined) pn.hidden = !on; });
    if (!reduce) $$('.fridge', caseDlg).forEach(function (f) { if (f.offsetParent && !f.dataset.pulsed) { f.dataset.pulsed = '1'; $$('button', f).forEach(function (b, i) { b.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 600, delay: i * 90, easing: 'ease-in-out' }); }); } });
  }
  function dragScroll(el) {
    var down = false, sx = 0, sl = 0;
    el.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') return; down = true; sx = e.clientX; sl = el.scrollLeft; el.classList.add('grabbing'); });
    window.addEventListener('pointermove', function (e) { if (down) el.scrollLeft = sl - (e.clientX - sx); });
    window.addEventListener('pointerup', function () { down = false; el.classList.remove('grabbing'); });
  }
  var sec = function (id, kicker, inner, cls) { return '<section class="cs-sec ' + (cls || '') + '" id="cs-' + id + '"><div class="wrap"><p class="label cs-kicker">' + esc(kicker) + '</p>' + inner + '</div></section>'; };

  var gal = function (items, cls, extra) {   /* stacked images, one visible, changed with a wipe */
    return '<div class="gal ' + cls + '" data-gal><div class="gal-stage">' + items.map(function (m, i) { return '<img' + (i ? ' loading="lazy"' : '') + ' class="' + (i ? '' : 'on') + '" src="' + m.src + '" alt="' + esc(m.alt || m.cap) + '" data-cap="' + esc(m.cap) + '">'; }).join('') + '</div>' + (extra || '') +
      (items.length > 1 ? '<div class="gal-thumbs" role="group" aria-label="Choose an image">' + items.map(function (m, i) { return '<button type="button" aria-pressed="' + (i === 0) + '" data-g="' + i + '" aria-label="' + esc(m.cap) + ', image ' + (i + 1) + ' of ' + items.length + '"><img loading="lazy" src="' + m.src + '" alt=""></button>'; }).join('') + '</div>' : '') + '</div>';
  };
  var film = function (f, cls) {   /* muted loop that plays in view; one tap gives it sound */
    return '<figure class="film ' + (cls || '') + '"><div class="film-frame"><video muted loop playsinline preload="metadata" poster="' + f.poster + '" src="' + f.src + '" aria-label="' + esc(f.title) + ', concept film"></video>' +
      '<div class="film-ui"><button type="button" class="film-sound label" data-sound aria-pressed="false"><span class="eq" aria-hidden="true"><i></i><i></i><i></i></span><span data-slabel>Play with sound</span></button><button type="button" class="film-play label" data-play aria-label="Pause film">Pause</button></div></div>' +
      '<figcaption class="label">' + esc(f.cap) + '</figcaption></figure>';
  };
  var flip = function (front, back, cls) { return '<button type="button" class="flip ' + (cls || '') + '" aria-pressed="false" data-flip data-cursor="FLIP"><span class="flip-in"><span class="flip-f">' + front + '<span class="flip-hint label">Turn over &#8635;</span></span><span class="flip-b">' + back + '</span></span></button>'; };
  var w3 = function (t) { return t.split(' ').map(function (w, i) { return '<span class="w3" style="--i:' + i + '"><span>' + esc(w) + '</span></span>'; }).join(' '); };

  var renderers = {
    clover: function (p) {
      var z = p.zoom, x = p.execution, F = p.films, pr = p.profile;
      var flav = [['Pineapple', '#F2B705', 'pineapple', ['pineapple']], ['Mango & Peach', '#F2703A', 'mango-peach', ['mango', 'peach']], ['Orange', '#F28C05', 'orange', ['orange-a', 'orange-a']]];   /* the three flavours named on the cans in the team's visuals */
      var hero = '<section class="cs-hero tr-hero tr-cine" data-live data-cine>' + film(F.campaign, 'film-bg') + '<div class="tr-scrim" aria-hidden="true"></div><div class="tr-cans" aria-hidden="true">' + flav.map(function (f) { return '<span class="cset cs-' + f[2] + '">' + f[3].map(function (fr, n) { return '<img class="fr fr' + n + '" src="assets/concept-lab/clover/fruit-' + fr + '.webp" alt="">'; }).join('') + '<img class="can" src="assets/concept-lab/clover/can-' + f[2] + '.webp" alt=""></span>'; }).join('') + '</div>' +
        '<div class="wrap tr-cine-in"><div class="tr-cine-top"><p class="label tr-cine-k">Concept campaign film · AI-generated visuals</p></div>' +
        '<div class="tr-cine-main"><h2 class="impact tr-title" data-live aria-label="Clover × Tropika × Red Square"><span aria-hidden="true">' + ['Clover ×', 'Tropika ×', 'Red Square'].map(function (l, i) { return '<span class="l3" style="--i:' + i + '"><span>' + esc(l).replace('×', '<span class="x">×</span>') + '</span></span>'; }).join('') + '</span></h2>' +
        '<p class="serif s-l tr-cine-line">' + esc(p.line) + '</p>' +
        '<ul class="tr-flav" aria-label="Three flavours in the range">' + flav.map(function (f, i) { return '<li><button type="button" class="label" aria-pressed="false" data-can="' + i + '" data-tint="' + f[1] + '"><i style="background:' + f[1] + '"></i>' + esc(f[0]) + '</button></li>'; }).join('') + '</ul></div>' +
        '<dl class="cs-facts tr-glass"><div><dt class="label">Reneilwe’s role</dt><dd>' + esc(p.role) + '</dd></div><div><dt class="label">Team</dt><dd>' + esc(p.team) + '</dd></div><div><dt class="label">Type</dt><dd>Academic group project, ' + esc(p.year) + '</dd></div><div><dt class="label">Focus</dt><dd>' + p.descriptors.map(esc).join(', ') + '</dd></div></dl></div></section>';
      var brief = sec('brief', 'Brief', '<p class="serif s-l" style="max-width:30ch">' + esc(p.challenge) + '</p><p class="body mute">Every decision had to answer three commercial tests.</p><ul class="grid3 tr-tests" data-live>' + p.tests.map(function (t, i) { return '<li class="mission" style="--i:' + i + '"><span class="impact tr-no">0' + (i + 1) + '</span><h3 class="impact t-s">' + esc(t[0]) + '</h3><p>' + esc(t[1]) + '</p></li>'; }).join('') + '</ul>');
      var channel = sec('channel', 'Channel', '<h3 class="impact t-l h3d" data-live>' + w3('Four channels. One priority.') + '</h3><p class="label mute">Turn each card over for the reasoning</p><ul class="grid4 tr-flips" data-live>' + p.channels.map(function (c, i) { var win = c.verdict === 'Priority'; return '<li style="--i:' + i + '">' + flip('<span class="tag v">' + esc(c.verdict) + '</span><span class="impact tr-no">' + esc(c.n) + '</span><span class="impact fl-h">' + esc(c.name) + '</span><span class="serif s-m">' + esc(c.line) + '</span>', '<span class="label">Why</span><span class="fl-t">' + esc(c.why) + '</span>', win ? 'win' : '') + '</li>'; }).join('') + '</ul>');
      var shopper = sec('shopper', 'Shopper', '<h3 class="impact t-l h3d" data-live>' + w3('Who she is. Why she walks in.') + '</h3>' +
        '<div class="prof"><figure class="prof-fig tilt3" data-tilt><img loading="lazy" src="' + pr.img + '" alt="Concept visual from the team’s customer profile: a woman in sunglasses holding a Tropika Red Square can"><figcaption class="label mute">Concept visual from the team’s customer profile</figcaption></figure>' +
        '<div class="prof-main"><p class="label cs-kicker">Target customer profile</p><h4 class="impact prof-name">' + esc(pr.name) + '</h4><p class="serif s-m">' + esc(pr.line) + '</p><blockquote class="serif prof-q">“' + esc(pr.quote) + '”</blockquote>' +
        '<dl class="prof-facts" data-live>' + pr.facts.map(function (f, i) { return '<div style="--i:' + i + '"><dt class="label">' + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd></div>'; }).join('') + '</dl></div></div>' +
        '<div class="prof-tabs" role="tablist" aria-label="Customer profile detail" data-group="prof" data-scope="1">' + pr.tabs.map(function (t, i) { return '<button role="tab" aria-selected="' + (i === 0) + '" data-group2="prof" data-pick="' + i + '">' + esc(t[0]) + '</button>'; }).join('') + '</div>' +
        pr.tabs.map(function (t, i) { return '<ul class="prof-pane" data-pane="prof" data-val="' + i + '" data-hide' + (i ? ' hidden' : '') + '>' + t[1].map(function (r, n) { return '<li style="--i:' + n + '"><span class="impact tr-no">0' + (n + 1) + '</span><b>' + esc(r[0]) + '</b>' + (r[1] ? '<span>' + esc(r[1]) + '</span>' : '') + '</li>'; }).join('') + '</ul>'; }).join('') +
        '<h4 class="impact t-s" style="margin-top:clamp(20px,3vw,40px)">Four shopper missions</h4><p class="label mute">Front: what gets in her way · back: the in-store response</p><ul class="grid4 tr-flips" data-live>' + p.missions.map(function (m, i) { return '<li style="--i:' + i + '">' + flip('<span class="impact tr-no">0' + (i + 1) + '</span><span class="impact fl-h">' + esc(m.name) + '</span><span class="label">Barrier</span><span class="fl-t">' + esc(m.barrier) + '</span>', '<span class="label">Response</span><span class="serif s-m">' + esc(m.response) + '</span>', 'alt') + '</li>'; }).join('') + '</ul>');
      var levels = z.shelf.levels;
      var zoom = '<section class="cs-sec zoom" id="cs-shelf"><div class="wrap">' +
        '<p class="label" style="opacity:.8">Shelf and store · choose a level</p>' +
        '<div class="zoom-tabs impact" role="tablist" data-group="zoom" data-scope="1">' +
          '<button role="tab" aria-selected="true" data-group2="zoom" data-pick="product" data-cursor="EXPLORE">Product</button><span class="to">to</span>' +
          '<button role="tab" aria-selected="false" data-group2="zoom" data-pick="shelf" data-cursor="EXPLORE">Shelf</button><span class="to">to</span>' +
          '<button role="tab" aria-selected="false" data-group2="zoom" data-pick="store" data-cursor="EXPLORE" id="cs-store">Store</button></div>' +
        '<div class="zoom-stage">' +
          '<div class="zoom-pane zp-product on" data-pane="zoom" data-val="product"><img loading="lazy" src="' + z.product.img + '" alt="' + esc(z.product.alt) + '"><p class="serif s-m">' + esc(z.product.note) + '</p></div>' +
          '<div class="zoom-pane zp-shelf" data-pane="zoom" data-val="shelf"><div class="fridge" data-group="level" data-scope="1"><img loading="lazy" src="' + z.shelf.img + '" alt="' + esc(z.shelf.alt) + '">' +
            levels.map(function (l, i) { return '<button style="top:' + l.y + '%" aria-pressed="' + (i === 0) + '" data-group2="level" data-pick="' + i + '" aria-label="' + esc(l.name) + '">' + (i + 1) + '</button>'; }).join('') + '</div>' +
            '<div class="level-out"><p class="label" style="opacity:.8">Proposed primary-shelf planogram · why each level sits where it does</p><ul class="level-list">' +
            levels.map(function (l, i) { return '<li><button aria-pressed="' + (i === 0) + '" data-group2="level" data-pick="' + i + '"><span class="label">' + (i + 1) + '</span><h4>' + esc(l.name) + '</h4><span class="d"><span class="label" style="opacity:.8">' + esc(l.tag) + '</span><span>' + esc(l.text) + '</span></span></button></li>'; }).join('') + '</ul>' +
            '<ul class="deflist">' + z.shelf.principles.map(function (pr) { return '<li><b>' + esc(pr[0]) + '</b><span style="opacity:.85">' + esc(pr[1]) + '</span></li>'; }).join('') + '</ul></div></div>' +
          '<div class="zoom-pane zp-store" data-pane="zoom" data-val="store"><div style="display:grid;gap:14px"><img loading="lazy" src="' + z.store.img + '" alt="' + esc(z.store.alt) + '"><img loading="lazy" src="' + z.store.env + '" alt="' + esc(z.store.envAlt) + '"></div>' +
            '<div><p class="label" style="opacity:.8;margin-bottom:8px">Proposed store layout · key</p><ol class="keylist">' + z.store.key.map(function (k) { return '<li>' + esc(k) + '</li>'; }).join('') + '</ol></div></div>' +
        '</div></div></section>';
      var walk = '<section class="cs-sec tr-walk" id="cs-walk"><div class="wrap"><div class="tr-walk-grid"><div style="display:grid;gap:16px;align-content:center"><p class="label cs-kicker">Step inside</p><h3 class="impact t-l h3d" data-live>' + w3('The Tropika Experience.') + '</h3><p class="serif s-m" style="max-width:26ch">The branded fridge, seen the way a shopper would meet it: from the aisle, then up close.</p></div><div class="tilt3" data-tilt>' + film(F.store, 'film-store') + '</div></div></div></section>';
      var campaign = sec('campaign', 'Campaign', '<h3 class="impact t-xl h3d" data-live>' + w3('From shelf to story.') + '</h3>' +
        '<div class="roll" data-live style="margin-top:0;border-top:0;padding-top:0"><div class="roll-track" data-group="jour" data-scope="1" style="--n:' + p.journey.length + ';--at:0"><i class="roll-fill"></i>' + p.journey.map(function (jn, i) { return '<button type="button" aria-pressed="' + (i === 0) + '" data-group2="jour" data-pick="' + i + '"><span class="dot"></span><span class="label">' + esc(jn[0]) + '</span></button>'; }).join('') + '</div><div class="roll-out" aria-live="polite">' + p.journey.map(function (jn, i) { return '<div data-pane="jour" data-val="' + i + '" data-hide' + (i ? ' hidden' : '') + '><p class="impact roll-no">0' + (i + 1) + '</p><div style="display:grid;gap:10px"><h4 class="impact t-s">' + esc(jn[0]) + '</h4><p class="serif s-l">' + esc(jn[1]) + '</p><p class="label">' + esc(jn[2]) + '</p></div></div>'; }).join('') + '</div></div>' +
        '<div class="sb"><div class="roll-head"><h4 class="impact t-s">Storyboard: Your Tropika Story</h4><p class="label mute">Planned 1:18 film · scripted, fictional testimonials · AI-generated visuals</p></div>' + gal(p.storyboard.map(function (f, i) { return { src: f.src, cap: f.time + ' · ' + f.cap, alt: 'Storyboard frame ' + (i + 1) + ', ' + f.time }; }), 'gal-sb', '<div class="gal-bar"><p class="serif s-m" data-gcap>' + esc(p.storyboard[0].time + ' · ' + p.storyboard[0].cap) + '</p><div class="gal-nav"><button type="button" class="label" data-gstep="-1" aria-label="Previous frame">&larr;</button><span class="label" data-gcount>01 / ' + p.storyboard.length + '</span><button type="button" class="label" data-gstep="1" aria-label="Next frame">&rarr;</button></div></div>') + '</div>');
      var execution = sec('execution', 'Execution',
        '<div class="exec2"><div><h3 class="impact t-m">Integrated creative moments</h3><ul class="deflist">' + x.moments.map(function (m) { return '<li><b>' + esc(m[0]) + '</b><span class="mute">' + esc(m[1]) + '</span></li>'; }).join('') + '</ul></div>' +
        '<div><h3 class="impact t-m">Social rhythm</h3><ul class="deflist">' + x.social.map(function (m) { return '<li><b>' + esc(m[0]) + ' <span class="mute" style="font-weight:400">' + esc(m[1]) + '</span></b><span class="mute">' + esc(m[2]) + '</span></li>'; }).join('') + '</ul><p class="callout">' + esc(x.socialRule) + '</p></div></div>' +
        '<div class="tr-island" data-live><div><h3 class="impact t-l h3d" data-live>' + w3('Win Your Own Island') + '</h3><p class="callout">' + esc(x.islandNote) + '</p></div><ol class="tr-steps">' + x.island.map(function (m, i) { return '<li style="--i:' + i + '"><span class="impact tr-no">0' + (i + 1) + '</span><span>' + esc(m) + '</span></li>'; }).join('') + '</ol></div>' +
        '<div class="exec2"><div><h3 class="impact t-m">How it would be measured</h3><ul class="deflist">' + p.kpis.map(function (k) { return '<li>' + esc(k) + '</li>'; }).join('') + '</ul></div>' +
        '<div><h3 class="impact t-m">Scenario</h3><div class="scen scen-live" data-live>' + p.metrics.map(function (m, i) { return '<div class="fig" style="--h:' + (+m.value / 5) + ';--i:' + i + '">' + tag(m.metricType, true) + '<i class="col" aria-hidden="true"></i><b data-count>' + esc(m.value) + '</b><span class="label">' + esc(m.unit) + '</span><span class="mute">' + esc(m.label) + '</span></div>'; }).join('') + '</div><p class="callout">' + esc(p.metricsNote) + '</p>' +
        '<h3 class="impact t-s" style="margin-top:10px">Safeguards</h3><ul class="deflist">' + p.safeguards.map(function (k) { return '<li>' + esc(k) + '</li>'; }).join('') + '</ul></div></div>');
      return hero + brief + channel + shopper + zoom + walk + campaign + execution;
    },

    superm: function (p) {
      var c = p.channel, pd = p.product;
      var hero = '<section class="cs-hero sm-hero"><div class="wrap sm-hero-grid"><div style="display:grid;gap:22px;align-content:center"><p class="label cs-kicker">' + p.descriptors.map(esc).join(' · ') + '</p>' +
        '<h2 class="impact sm-title h3d" data-live aria-label="Fill Up. Fuel Up.">' + w3('Fill Up.') + '<br><span class="y">' + w3('Fuel Up.') + '</span></h2><p class="serif s-l" style="max-width:28ch">A forecourt promotion for Clover Super M at Engen Quickshop, built through five rounds of AI prompting.</p>' +
        '<dl class="cs-facts"><div><dt class="label">Type</dt><dd>' + esc(p.role) + ', ' + esc(p.year) + '</dd></div><div><dt class="label">Channel</dt><dd>' + esc(c.name) + '</dd></div><div><dt class="label">Product</dt><dd>' + esc(pd.name) + ', ' + esc(pd.size) + '</dd></div><div><dt class="label">Proposed offer</dt><dd>' + esc(p.offer) + '</dd></div></dl></div>' +
        '<figure class="sm-poster tilt3" data-tilt><img src="' + p.poster.src + '" alt="' + esc(p.poster.alt) + '"><figcaption class="label">AI-generated concept poster · final iteration</figcaption></figure></div></section>';
      var channel = sec('channel', 'Channel', '<h3 class="impact t-l h3d" data-live>' + w3('Why the forecourt.') + '</h3><p class="serif s-l" style="max-width:32ch">' + esc(p.challenge) + '</p>' +
        '<div class="sm-stat" data-live><span class="impact sm-fig" data-count>' + esc(c.stat.fig) + '</span><div style="display:grid;gap:8px"><p class="serif s-m">' + esc(c.stat.text) + '</p><p class="label mute">' + esc(c.stat.src) + '</p></div></div>' +
        '<ul class="grid3 tr-tests" data-live>' + c.points.map(function (pt, i) { return '<li class="mission" style="--i:' + i + '"><span class="impact tr-no">0' + (i + 1) + '</span><h4 class="impact t-s">' + esc(pt[0]) + '</h4><p>' + esc(pt[1]) + '</p>' + (pt[2] ? '<p class="label mute">' + esc(pt[2]) + ', as cited</p>' : '') + '</li>'; }).join('') + '</ul>');
      var product = sec('product', 'Product', '<h3 class="impact t-l h3d" data-live>' + w3(pd.name + '.') + '</h3><div class="sm-prod"><div style="display:grid;gap:14px;align-content:start"><p class="label mute">Ready-to-drink ' + esc(pd.size) + ' variants</p><ul class="sm-flav" data-live>' + pd.flavours.map(function (f, i) { return '<li style="--i:' + i + '" class="f' + i + '">' + esc(f) + '</li>'; }).join('') + '</ul><p class="body">' + esc(pd.also) + '</p><p class="label mute">' + esc(pd.src) + '</p></div>' +
        '<ul class="prof-pane" style="grid-template-columns:1fr">' + pd.fit.map(function (f, i) { return '<li style="--i:' + i + '"><span class="impact tr-no">0' + (i + 1) + '</span><b>' + esc(f[0]) + '</b><span>' + esc(f[1]) + '</span></li>'; }).join('') + '</ul></div>');
      var shopper = sec('shopper', 'Shopper', '<p class="label mute">Shopper mission</p><h3 class="impact t-l h3d" data-live>' + w3(p.mission.name + '.') + '</h3><p class="serif s-l" style="max-width:34ch">' + esc(p.mission.text) + '</p>' +
        '<h4 class="impact t-s" style="margin-top:clamp(18px,3vw,36px)">Two sales drivers</h4><p class="label mute">Turn each card over for the reasoning</p><ul class="sm-drivers tr-flips" data-live>' + p.drivers.map(function (d, i) { return '<li style="--i:' + i + '">' + flip('<span class="impact tr-no">0' + (i + 1) + '</span><span class="impact fl-h" style="font-size:clamp(2rem,4vw,3.4rem)">' + esc(d[0]) + '</span>', '<span class="fl-t">' + esc(d[1]) + '</span><span class="label">' + esc(d[2]) + ', as cited</span>', i ? 'alt' : '') + '</li>'; }).join('') +
        '<li style="--i:2" class="sm-offer"><span class="label">Proposed promotion</span><span class="impact">Buy 2<br>Super M<br>for <b>R35</b></span></li></ul>');
      var prompts = sec('prompts', 'Prompts', '<h3 class="impact t-l h3d" data-live>' + w3('Five prompts. One poster.') + '</h3><p class="body mute" style="max-width:60ch">The exact prompts entered, what the AI returned, and why each refinement was made. Only the final poster is shown.</p>' +
        '<div class="roll" data-live style="margin-top:0;border-top:0;padding-top:0"><div class="roll-track" data-group="pr" data-scope="1" style="--n:' + p.prompts.length + ';--at:0"><i class="roll-fill"></i>' + p.prompts.map(function (q, i) { return '<button type="button" aria-pressed="' + (i === 0) + '" data-group2="pr" data-pick="' + i + '"><span class="dot"></span><span class="label">' + esc(q.tag) + '</span></button>'; }).join('') + '</div>' +
        '<div class="roll-out" aria-live="polite">' + p.prompts.map(function (q, i) { return '<div class="sm-prompt" data-pane="pr" data-val="' + i + '" data-hide' + (i ? ' hidden' : '') + '><p class="impact roll-no">0' + (i + 1) + '</p><div style="display:grid;gap:16px"><div class="sm-code"><p class="label">Exact prompt entered</p><p>' + esc(q.prompt) + '</p></div><div class="sm-two"><div><p class="label mute">Outcome from AI</p><p class="serif s-m">' + esc(q.outcome) + '</p></div><div><p class="label mute">Why this prompt</p><p class="serif s-m">' + esc(q.why) + '</p></div></div></div></div>'; }).join('') + '</div></div>');
      var poster = sec('poster', 'Poster', '<h3 class="impact t-l h3d" data-live>' + w3('The final poster.') + '</h3><div class="sm-final"><figure class="tilt3" data-tilt style="margin:0"><img loading="lazy" src="' + p.poster.src + '" alt="' + esc(p.poster.alt) + '" style="width:100%;border-radius:14px;box-shadow:0 30px 60px -24px rgba(3,20,60,.55)"></figure><div style="display:grid;gap:16px;align-content:start"><ul class="deflist">' + p.posterNotes.map(function (n) { return '<li><b>' + esc(n[0]) + '</b><span class="mute">' + esc(n[1]) + '</span></li>'; }).join('') + '</ul>' +
        '<p class="callout">AI-generated concept visual for an academic assignment. The Engen and Clover branding is illustrative; this is not an approved advertisement, and the R35 offer is a proposal.</p>' +
        '<details class="sm-refs"><summary class="label">Sources cited in the assignment</summary><ul>' + p.refs.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul></details></div></div>');
      return hero + channel + product + shopper + prompts + poster;
    },

    marc: function (p) {
      var P = p.photos, N = P.length, src = function (i, t) { return 'assets/concept-lab/marc/' + P[i].no + (t ? '-t' : '') + '.webp'; };
      var alt = function (i) { return 'Photograph by Reneilwe at The MARC: ' + P[i].cap; };
      var hero = '<section class="cs-hero mc-hero"><div class="mc-slides">' + p.heroPicks.map(function (i, n) { return '<img' + (n ? ' loading="lazy"' : '') + ' class="' + (n ? '' : 'on') + '" src="' + src(i) + '" alt="' + esc(alt(i)) + '" data-i="' + i + '">'; }).join('') + '</div><div class="mc-scrim"></div><i class="mc-shut"></i>' +
        '<div class="mc-hud" aria-hidden="true"><i class="c tl"></i><i class="c tr"></i><i class="c bl"></i><i class="c br"></i><span class="mc-rec label"><b></b>Frame <span data-mc-no>' + P[p.heroPicks[0]].no + '</span> / ' + N + '</span><span class="mc-kit label">iPhone 16 · Lightroom</span><i class="mc-focus"></i></div>' +
        '<div class="wrap mc-hero-in"><p class="label mc-k">Content creation · precinct photography</p><h2 class="impact mc-title h3d" data-live aria-label="The MARC">' + w3('The MARC') + '</h2>' +
        '<p class="serif s-l mc-sub">The precinct in ' + N + ' frames, shot and retouched by Reneilwe.</p><p class="label mc-cap" data-mc-cap>' + esc(P[p.heroPicks[0]].cap) + '</p>' +
        '<dl class="cs-facts mc-facts">' + p.facts.map(function (f) { return '<div><dt class="label">' + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd></div>'; }).join('') + '</dl></div></section>';
      var cell = function (i, dup) { return '<button type="button" data-open="' + i + '"' + (dup ? ' tabindex="-1" aria-hidden="true"' : ' aria-label="Open frame ' + P[i].no + ': ' + esc(P[i].cap) + '"') + '><img loading="lazy" src="' + src(i, 1) + '" alt="" width="' + P[i].w + '" height="' + P[i].h + '"><span>' + P[i].no + '</span></button>'; };
      var strip = '<div class="mc-strip"><div class="mc-track">' + P.map(function (x, i) { return cell(i); }).join('') + P.map(function (x, i) { return cell(i, 1); }).join('') + '</div></div>';
      var brief = sec('brief', 'Brief', '<div class="mc-brief"><div style="display:grid;gap:18px"><h3 class="impact t-l h3d" data-live>' + w3('Make the precinct look like somewhere you want to be.') + '</h3><p class="serif s-l">' + esc(p.description) + '</p><p class="body">Assisting <a href="' + esc(p.credit.url) + '" target="_blank" rel="noopener" style="color:var(--accent)">' + esc(p.credit.name) + ' \u2197\uFE0E</a>, ' + esc(p.credit.role) + '.</p><p class="body mute">' + esc(p.note) + '</p></div>' +
        '<div style="display:grid;gap:10px" data-live><p class="impact mc-count"><span data-count>' + N + '</span></p><p class="label">Frames in the set</p><ul class="mc-specs" data-live>' + p.specs.map(function (s, i) { return '<li style="--i:' + i + '"><span class="label mute">' + esc(s[0]) + '</span><b>' + esc(s[1]) + '</b></li>'; }).join('') + '</ul></div></div>');
      var groups = [['all', 'All frames']].concat(p.groups);
      var frames = sec('frames', 'Frames', '<h3 class="impact t-l h3d" data-live>' + w3('Every frame, sorted.') + '</h3><p class="try">Choose a set, then open any frame <i>↗︎</i></p>' +
        '<div class="mc-filter" role="group" aria-label="Filter frames">' + groups.map(function (g, n) { var c = g[0] === 'all' ? N : P.filter(function (x) { return x.g === g[0]; }).length; return '<button type="button" aria-pressed="' + (n === 0) + '" data-f="' + g[0] + '">' + esc(g[1]) + ' <i>' + c + '</i></button>'; }).join('') + '</div>' +
        '<div class="mc-grid">' + P.map(function (x, i) { return '<button type="button" class="mc-frame" data-open="' + i + '" data-g="' + x.g + '" style="--i:' + i + '" aria-label="Open frame ' + x.no + ': ' + esc(x.cap) + '"><img loading="lazy" src="' + src(i, 1) + '" alt="' + esc(alt(i)) + '" width="' + x.w + '" height="' + x.h + '"><span class="n">' + x.no + '</span><span class="t">' + esc(x.cap) + '</span></button>'; }).join('') +
        '</div>');
      var palette = sec('palette', 'Palette', '<h3 class="impact t-l h3d" data-live>' + w3('The colour of the place.') + '</h3><p class="body mute">Six colours sampled from the photographs by this page, not a brand palette. Pick one to see the frames that carry it most.</p>' +
        '<div class="mc-pal"><div class="mc-sw" role="group" aria-label="Sampled colours">' + p.swatches.map(function (s, i) { return '<button type="button" aria-pressed="' + (i === 0) + '" data-sw="' + i + '" style="background:' + s.hex + '" aria-label="Colour ' + s.hex + '"><span>' + s.hex + '</span></button>'; }).join('') + '</div><div class="mc-pal-out" aria-live="polite"></div></div>');
      var lb = '<div class="mc-lb" hidden role="dialog" aria-modal="true" aria-label="Photograph viewer"><div class="mc-lb-top"><span class="mc-lb-no"></span><button type="button" class="label" data-lb-close>Close ×</button></div><div class="mc-lb-stage"><button type="button" class="mc-lb-nav p" data-lb-step="-1" aria-label="Previous frame">←</button><button type="button" class="mc-lb-nav n" data-lb-step="1" aria-label="Next frame">→</button></div><div class="mc-lb-bot"><p class="serif s-m mc-lb-cap"></p><p class="label mute">iPhone 16 · Lightroom</p></div></div>';
      return hero + strip + brief + frames + palette + lb;
    },

    graduate: function (p) {
      var hero = '<section class="cs-hero gr-hero"><div class="wrap"><div style="display:grid;gap:24px;align-content:center"><p class="label cs-kicker">' + p.descriptors.map(esc).join(' · ') + '</p><h2 class="impact t-xl">How do you build a celebration brand for Gen Z?</h2><p class="serif s-l" style="max-width:32ch">' + esc(p.description) + '</p></div><figure class="gr-hero-fig"><img src="' + p.heroImg.src + '" alt="' + esc(p.heroImg.alt) + '"><figcaption class="label mute">Concept visual from the plan</figcaption></figure></div></section>';
      var discover = sec('discover', 'Discover', '<ul class="gr-insights" data-live>' + p.research.map(function (r, i) { return '<li style="--i:' + i + '"><svg class="dial" viewBox="0 0 100 100" aria-hidden="true" style="--p:' + r.dial + '"><circle cx="50" cy="50" r="44"/><circle class="v" cx="50" cy="50" r="44"/></svg><div><span class="impact fig" data-count>' + esc(r.fig) + '</span><p class="serif s-m">' + esc(r.text) + '</p><p class="label mute">' + esc(r.src) + '</p></div></li>'; }).join('') + '</ul><p class="serif s-l rv" data-rv="line" style="max-width:34ch">' + esc(p.insight) + '</p>');
      var define = sec('define', 'Define', '<p class="serif s-l" style="max-width:34ch">' + esc(p.audience) + '</p><p class="label mute">Three research personas (fictional) · concept images</p><div class="persona-tabs" role="tablist" data-group="persona" data-scope="1">' + p.personas.map(function (pe, i) { return '<button role="tab" aria-selected="' + (i === 0) + '" data-group2="persona" data-pick="' + i + '">' + esc(pe.tag) + '</button>'; }).join('') + '</div>' +
        p.personas.map(function (pe, i) { return '<div class="persona" data-pane="persona" data-val="' + i + '" data-hide' + (i ? ' hidden' : '') + '>' + gal(pe.imgs.map(function (m) { return { src: m.src, cap: m.cap, alt: 'Concept image for the persona ' + pe.name + ': ' + m.cap }; }), 'gal-p') + '<div style="display:grid;gap:16px"><p class="serif q">“' + esc(pe.quote) + '”</p><p class="label">' + esc(pe.name) + ', ' + pe.age + ' · ' + esc(pe.place) + '</p><p class="body">' + esc(pe.bio) + '</p><p class="body mute">' + esc(pe.behaviour) + '</p></div></div>'; }).join(''));
      var lo = Math.log(700), hi = Math.log(12000), pos = function (v) { return ((Math.log(v) - lo) / (hi - lo) * 100).toFixed(1); };
      var fmt = function (v) { return 'R' + String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
      var position = sec('position', 'Position', '<h3 class="impact t-l">' + esc(p.positioning.statement) + '</h3><div class="ladder" data-live role="list" aria-label="Price per 750ml bottle, as benchmarked in the plan">' + p.positioning.ladder.map(function (b, n) {
        var l = pos(b.lo), r = pos(b.hi);
        return '<div class="ladder-row' + (b.own ? ' own' : '') + '" role="listitem" style="--i:' + n + '"><div><h4>' + esc(b.brand) + '</h4><p style="font-size:.9rem;opacity:.75">' + esc(b.pos) + '</p></div><div class="track" aria-label="' + fmt(b.lo) + ' to ' + fmt(b.hi) + (b.plus ? ' and above' : '') + '"><i style="left:' + l + '%;width:' + (r - l) + '%"></i><em style="left:' + ((+l + +r) / 2) + '%">' + fmt(b.lo) + ' to ' + fmt(b.hi) + (b.plus ? '+' : '') + '</em></div></div>';
      }).join('') + '</div><p class="label mute">Price per 750ml as benchmarked in the plan · logarithmic scale</p><ul class="grid3">' + p.positioning.pillars.map(function (pl) { return '<li class="mission"><h4 class="impact t-s">' + esc(pl[0]) + ' value</h4><p>' + esc(pl[1]) + '</p></li>'; }).join('') + '</ul>');
      var idea = '<section class="cs-sec bigidea" id="cs-big-idea"><div class="wrap" style="justify-items:center"><p class="label cs-kicker">Big idea</p><h3 class="impact a rv">' + esc(p.idea[0]) + '</h3><hr><p class="impact b rv">' + esc(p.idea[1]) + '</p><p class="serif s-m mute" style="max-width:30ch">' + esc(p.positioning.promise) + '</p></div></section>';
      var create = sec('create', 'Create', gal(p.media, 'gal-c', '<div class="gal-bar"><p class="label" data-gcap>' + esc(p.media[0].cap) + '</p><div class="gal-nav"><button type="button" class="label" data-gstep="-1" aria-label="Previous image">&larr;</button><span class="label" data-gcount>01 / ' + ('0' + p.media.length).slice(-2) + '</span><button type="button" class="label" data-gstep="1" aria-label="Next image">&rarr;</button></div></div>') +
        '<div class="reel" data-reel><div class="reel-stage">' + p.reel.map(function (r, i) { return '<figure class="reel-sc' + (i ? '' : ' on') + '"><img loading="lazy" src="' + esc(r.src) + '" alt=""><figcaption><span class="label">' + esc(r.k) + '</span>' + (r.big ? '<b class="impact">' + esc(r.big) + '</b>' : '') + '</figcaption></figure>'; }).join('') +
        '<span class="reel-tag label">Mock-up reel · ' + ('0' + p.reel.length).slice(-2) + ' scenes</span><div class="reel-bars" aria-hidden="true">' + p.reel.map(function () { return '<i><b></b></i>'; }).join('') + '</div>' +
        '<div class="reel-ctl"><button type="button" class="label" data-reel-step="-1" aria-label="Previous scene">&larr;</button><button type="button" class="label" data-reel-play aria-pressed="true">Pause</button><button type="button" class="label" data-reel-step="1" aria-label="Next scene">&rarr;</button></div></div>' +
        '<p class="body mute">Mock-up reel assembled on this page from the plan\u2019s campaign stills, lines and hashtags. It is not a filmed advert. ' + esc(p.mediaNote) + '</p></div>');
      var total = p.budget.reduce(function (a, b) { return a + b[2]; }, 0), top = p.budget[0][2];
      var activate = sec('activate', 'Activate', '<div class="eco"><ul class="eco-list impact" data-group="eco" data-scope="1" data-hover="1">' + p.channels.map(function (c, i) { return '<li><button aria-pressed="' + (i === 0) + '" data-group2="eco" data-pick="' + i + '">' + esc(c[0]) + '</button></li>'; }).join('') + '</ul><div class="eco-out" aria-live="polite">' + p.channels.map(function (c, i) { return '<div data-pane="eco" data-val="' + i + '" data-hide' + (i ? ' hidden' : '') + '><p class="label cs-kicker">' + esc(c[0]) + '</p><p class="serif s-l">' + esc(c[1]) + '</p></div>'; }).join('') + '</div></div>' +
        /* roll-out: six planned months */
        '<div class="roll" data-live><div class="roll-head"><h3 class="impact t-m">The planned roll-out</h3><p class="label mute">' + esc(p.plan.window) + ' · proposed in the plan, not executed</p></div><div class="roll-track" data-group="roll" data-scope="1" style="--n:' + p.timeline.length + ';--at:0"><i class="roll-fill"></i>' + p.timeline.map(function (t, i) { return '<button type="button" aria-pressed="' + (i === 0) + '" data-group2="roll" data-pick="' + i + '"><span class="dot"></span><span class="label">' + esc(t.m) + '</span></button>'; }).join('') + '</div><div class="roll-out" aria-live="polite">' + p.timeline.map(function (t, i) { return '<div data-pane="roll" data-val="' + i + '" data-hide' + (i ? ' hidden' : '') + '><p class="impact roll-no">' + ('0' + (i + 1)).slice(-2) + '</p><div style="display:grid;gap:10px"><p class="serif s-l">' + esc(t.act) + '</p><p class="label mute">Touchpoints · ' + esc(t.ch) + '</p></div></div>'; }).join('') + '</div></div>' +
        /* budget: where the planned R100,000 goes */
        '<div class="bud" data-live><div class="roll-head"><h3 class="impact t-m">Where the ' + esc(p.plan.budget) + ' goes</h3><p class="label mute">Planned budget allocation from the plan · hover or tap a line</p></div><div class="bud-bar" aria-hidden="true">' + p.budget.map(function (b, i) { return '<i data-pane="bud" data-val="' + i + '" class="' + (i ? '' : 'on') + '" style="flex:' + b[2] + ' 0 0;--i:' + i + '"></i>'; }).join('') + '</div><ul class="bud-list" data-group="bud" data-scope="1" data-hover="1">' + p.budget.map(function (b, i) { return '<li style="--i:' + i + '"><button type="button" aria-pressed="' + (i === 0) + '" data-group2="bud" data-pick="' + i + '"><span class="n">' + esc(b[0]) + '</span><span class="bar"><i style="width:' + (b[2] / top * 100).toFixed(1) + '%"></i></span><span class="amt">' + fmt(b[2]) + '</span><span class="pc label">' + Math.round(b[2] / total * 100) + '%</span><span class="d">' + esc(b[1]) + '</span></button></li>'; }).join('') + '</ul></div>');
      var measure = sec('measure', 'Measure', '<p class="callout">' + esc(p.metricsNote) + '</p><ul class="targets" data-live>' + p.metrics.map(function (m) { return '<li><span class="impact v" data-count>' + esc(m.value) + '</span><span class="serif s-m">' + esc(m.label) + '</span>' + tag(m.metricType, true) + '</li>'; }).join('') + '</ul>' + p.documents.map(function (d) { return '<a class="btn" style="justify-self:start" href="' + d.href + '" target="_blank" rel="noopener" data-cursor="OPEN">' + esc(d.label) + '</a>'; }).join(''));
      return hero + discover + define + position + idea + create + activate + measure;
    }
  };

  /* ---------- 03 brand wall + stories ---------- */
  function wall() {
    var A = RM.activations, wallEl = $('#wall'), sizes = ['10.5vw', '7.6vw', '5.6vw'], durs = [80, 95, 110];
    var featIx = {}, fn = 0; A.rows.forEach(function (row) { row.forEach(function (id) { if (A.brands[id].featured) featIx[id] = '0' + (++fn); }); });
    wallEl.innerHTML = A.rows.map(function (row, ri) {
      var set = function (hidden) { return '<div class="wall-set"' + (hidden ? ' aria-hidden="true"' : '') + '>' + [0].map(function (rep) { return row.map(function (id) { var b = A.brands[id], hide = hidden || rep, ix = featIx[id]; return '<button class="brand impact' + (b.featured ? ' feat' : '') + '" data-id="' + id + '" data-cursor="VIEW"' + (hide ? ' tabindex="-1" aria-hidden="true"' : ' aria-label="' + esc(b.name) + ', open story"') + '><span class="b-name">' + esc(b.name) + '</span>' + (ix && !hide ? '<span class="b-ix">' + ix + ' \u2197\uFE0E</span>' : '') + '<span class="b-view">' + (ix ? ix + ' \u00b7 ' : '') + 'View activation \u2197\uFE0E</span></button>'; }).join(''); }).join('') + '</div>'; };
      return '<div class="wall-row" style="--fs:' + sizes[ri] + ';--dur:' + durs[ri] + 's"><div class="wall-track">' + set(false) + '</div></div>';
    }).join('');
    /* only the row nearest the middle of the screen drifts */
    var rowsEl = $$('.wall-row', wallEl), wt = false;
    var pickRow = function () { wt = false; var mid = innerHeight / 2, best = null, bd = 1e9; rowsEl.forEach(function (r) { var b = r.getBoundingClientRect(), d = Math.abs((b.top + b.height / 2) - mid); if (b.bottom > 0 && b.top < innerHeight && d < bd) { bd = d; best = r; } }); rowsEl.forEach(function (r) { r.classList.toggle('drift', r === best); }); };
    window.addEventListener('scroll', function () { if (!wt) { wt = true; requestAnimationFrame(pickRow); } }, { passive: true }); pickRow();
    var pv = $('#wall-preview'), pvImg = $('#wall-preview-img'), pvImg2 = $('#wall-preview-img2'), tx = 0, ty = 0, cx = 0, cy = 0, raf = null;
    var follow = function () { cx += (tx - cx) * 0.22; cy += (ty - cy) * 0.22; pv.style.transform = 'translate3d(' + cx + 'px,' + cy + 'px,0)'; raf = pv.classList.contains('on') ? requestAnimationFrame(follow) : null; };
    if (finePointer) {
      /* the photograph sits beside the pointer, never under it, and keeps clear of the screen edges */
      wallEl.addEventListener('mousemove', function (e) { var w = pv.offsetWidth || 300, hh = pv.offsetHeight || 400; tx = e.clientX + 40 + w > innerWidth - 12 ? e.clientX - 40 - w : e.clientX + 40; ty = e.clientY - 56 - hh > 70 ? e.clientY - 56 - hh : Math.min(e.clientY + 40, innerHeight - hh - 12); });
      wallEl.addEventListener('mouseover', function (e) { var b = e.target.closest('.brand'), src = b && A.brands[b.dataset.id].cover; if (!b || !src) { pv.classList.remove('on'); return; } pvImg.src = src; pvImg2.src = src; if (!pv.classList.contains('on')) { cx = tx; cy = ty; } pv.classList.add('on'); if (!raf && !paused) raf = requestAnimationFrame(follow); else if (paused) pv.style.transform = 'translate3d(' + tx + 'px,' + ty + 'px,0)'; });
      wallEl.addEventListener('mouseleave', function () { pv.classList.remove('on'); });
    }
    /* one dock explains the marked brand in focus; the instruction retires after the first interaction */
    var dock = $('#b-dock'), wTry = $('#wall-try'), dockId = null;
    var setDock = function (id) { var br = A.brands[id]; if (!br || !br.featured) return; dockId = id; $('#bd-ix').textContent = 'Index ' + featIx[id]; $('#bd-name').textContent = br.name; $('#bd-ev').textContent = (br.stories[0] && br.stories[0].event) || 'Brand activation and event experience'; dock.hidden = false; dock.classList.add('on'); $$('.brand.sel', wallEl).forEach(function (b) { b.classList.remove('sel'); }); $$('.brand[data-id="' + id + '"]', wallEl).forEach(function (b) { b.classList.add('sel'); }); if (wTry) wTry.classList.add('used'); };
    wallEl.addEventListener('mouseover', function (e) { var b = e.target.closest('.brand.feat'); if (b) setDock(b.dataset.id); });
    wallEl.addEventListener('focusin', function (e) { var b = e.target.closest('.brand.feat'); if (b) setDock(b.dataset.id); });
    $('#bd-go').addEventListener('click', function () { var b = dockId && $('.brand[data-id="' + dockId + '"]:not([aria-hidden])', wallEl); if (b) b.click(); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { if (!es[0].isIntersecting) { dock.classList.remove('on'); } else { if (dockId) dock.classList.add('on'); if (wTry) wTry.classList.add('go'); } }, { threshold: 0.2 }).observe(wallEl);
    var dlg = $('#story'), last = null;
    var close = function () { pv.classList.remove('on'); document.body.appendChild($('#cursor')); dlg.close(); if (last) last.focus(); var bc = $('.cj[data-slot=reneilwe_brands]'); if (bc) presence.restore(bc); };
    wallEl.addEventListener('click', function (e) {
      var b = e.target.closest('.brand'); if (!b) return; if (wTry) wTry.classList.add('used'); dock.classList.remove('on'); pv.classList.remove('on');
      last = $('.brand[data-id="' + b.dataset.id + '"]:not([aria-hidden])', wallEl);
      var br = A.brands[b.dataset.id];
      dlg.setAttribute('aria-label', br.name + ', activation story');
      dlg.innerHTML = '<div class="cs-bar"><div class="cs-bar-in wrap"><button class="cs-back label" data-close autofocus>&larr; Back to the wall</button><span class="label mute" style="margin-left:auto">Brand activation and event experience</span></div></div>' +
        '<div class="wrap" style="padding-block:clamp(36px,6vw,80px)"><h2 class="impact t-xl">' + esc(br.name) + '</h2>' + (br.overview ? '<p class="serif s-m st-over">' + esc(br.overview) + '</p>' : '<p class="st-over"></p>') +
        br.stories.map(function (s, si) {
          var f = [['Event', s.event], ['Date', s.date], ['Location', s.location], ['Role', s.role]].filter(function (x) { return x[1]; }).map(function (x) { return '<div><dt class="label">' + x[0] + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join('');
          if (s.contribution && s.contribution.length) f += '<div><dt class="label">Contribution</dt><dd><ul>' + s.contribution.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul></dd></div>';
          return '<article class="st-entry">' + (s.img ? '<div class="st-media"><figure class="pass' + (si % 2 ? ' alt' : '') + '" tabindex="0"><i class="pass-strap" aria-hidden="true"></i><div class="pass-card"><p class="pass-top label"><span><b>' + ('0' + (si + 1)).slice(-2) + '</b> / In the room</span><span>' + esc(br.name) + '</span></p><div class="pass-photo"><img' + (s.full ? ' class="st-full"' : '') + ' loading="lazy" src="' + s.img + '" alt="' + esc(s.alt) + '"><i class="pass-shine" aria-hidden="true"></i></div>' + (s.role ? '<figcaption class="label">' + esc(s.role) + '</figcaption>' : '') + '</div></figure>' + (s.extra ? '<div class="st-extra">' + s.extra.map(function (x) { return '<button type="button" class="st-x" data-full="' + x.src + '" aria-label="View photograph full size"><img loading="lazy" src="' + x.src + '" alt="' + esc(x.alt) + '"></button>'; }).join('') + '</div>' : '') + '</div>' : ph('[Add approved photograph: ' + s.event + ']')) + '<div><h3 class="impact t-m" style="margin-bottom:18px">' + esc(s.event) + '</h3><dl class="st-fields">' + f + '</dl></div></article>';
        }).join('') + (br.video ? '<section class="st-more st-vid"><i class="st-glow" aria-hidden="true"></i><figure class="st-vid-fig"><video controls playsinline muted loop preload="metadata" poster="' + br.video.poster + '" src="' + br.video.src + '" aria-label="' + esc(br.video.label) + '"></video></figure>' +
          '<div class="st-vid-side"><p class="label mute">Video from the ' + esc(br.name) + ' activations</p><h3 class="impact t-xl">' + esc(br.video.title) + '</h3><p class="serif s-m">' + esc(br.video.cap) + '.</p><p class="try">Pick a scene to jump to it <i>\u2193</i></p>' +
          '<div class="st-scenes">' + br.video.scenes.map(function (t, i) { return '<button type="button" data-seek="' + t + '" style="--i:' + i + '" aria-label="Jump to scene ' + (i + 1) + '"><img loading="lazy" src="' + br.video.src.replace('-video.mp4', '-s' + t + '.webp') + '" alt=""><span class="label">0' + (i + 1) + '</span></button>'; }).join('') + '</div>' +
          '<p class="label mute">Plays muted. Use the player controls for sound.</p></div></section>' : '') + (br.more ? '<section class="st-more"><p class="label mute">More from the ' + esc(br.name) + ' activations</p><div class="st-more-grid">' + br.more.map(function (m, i) { return '<figure style="--i:' + i + '"><img class="ir-uncover" loading="lazy" src="' + m.src + '" alt="' + esc(m.alt) + '"><figcaption class="label">' + esc(m.cap) + '</figcaption></figure>'; }).join('') + '</div></section>' : '') + '</div>';
      $('[data-close]', dlg).addEventListener('click', close);
      if (!dlg._fx) { dlg._fx = 1; dlg.addEventListener('click', function (e) { var o = e.target.closest('.wx-full'); if (o) { o.remove(); return; } var b = e.target.closest('[data-full]'); if (!b) return; var v = document.createElement('div'); v.className = 'wx-full'; v.innerHTML = '<span class="label">Close \u00d7</span><img src="' + b.dataset.full + '" alt="' + esc($('img', b).alt) + '">'; dlg.appendChild(v); }); }
      dlg.appendChild($('#cursor'));
      dlg.showModal(); dlg.scrollTop = 0; reveal(dlg);
      $$('[data-seek]', dlg).forEach(function (b) { b.addEventListener('click', function () { var v = $('video', dlg); if (!v) return; v.currentTime = +b.dataset.seek; var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); }); });
      (function () { var v = $('.st-vid video', dlg), bs = $$('[data-seek]', dlg); if (v) v.addEventListener('timeupdate', function () { var k = -1; bs.forEach(function (b, i) { if (v.currentTime >= +b.dataset.seek - 0.3) k = i; }); bs.forEach(function (b, i) { b.classList.toggle('on', i === k); }); }); })();
      $$('video', dlg).forEach(function (v) { if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { if (es[0].isIntersecting && !paused) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } else v.pause(); }, { root: dlg, threshold: 0.5 }).observe(v); });
    });
    dlg.addEventListener('cancel', function (e) { e.preventDefault(); close(); });
  }

  /* ---------- 04 social mode ---------- */
  function social(navUpdate) {
    var S = RM.social, secEl = $('#after-hours'), btn = $('#social-toggle'), built = false;
    /* Social Mode player: one phone, playing her posts back to back like a feed you are scrolling right now.
       No invented numbers anywhere: no like counts, no comments, no viewer counts. Hearts are the visitor's own taps. */
    var SM = {}, smBuild = function () {
      var all = S.feed.filter(function (t) { return t.src || t.video; }).map(function (t) { t.plat = /\._/.test(t.handle) ? 'Instagram' : 'TikTok'; return t; });
      var URL = { Instagram: 'https://www.instagram.com/reneilwe._mm/', TikTok: 'https://www.tiktok.com/@reneilwe_mm' };
      var box = $('#feed'); box.className = 'sm';
      box.innerHTML = '<div class="sm-phone" tabindex="0" aria-label="Social player. Arrow keys change post."><div class="sm-stage"></div><div class="sm-shade"></div><div class="sm-bars"></div>' +
        '<div class="sm-top"><span class="sm-now label"><b></b>Now playing</span><span class="sm-plat label"></span></div>' +
        '<div class="sm-rail"><button type="button" data-sm="like" aria-label="Send a heart"><svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-9.6A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7 2.4C19 15.600 12 20 12 20z"/></svg></button><button type="button" data-sm="sound" aria-pressed="false" aria-label="Turn sound on"><svg viewBox="0 0 24 24"><path d="M4 10v4h4l5 4V6L8 10H4z"/><path class="w" d="M16 9c1.300 1.600 1.300 4.400 0 6M18.500 6.500c2.800 3 2.800 8 0 11"/><path class="x" d="M16 9l5 6M21 9l-5 6"/></svg></button><i class="sm-disc" aria-hidden="true"></i></div>' +
        '<div class="sm-cap"><b class="sm-handle"></b><span class="sm-text"></span></div><div class="sm-hearts" aria-hidden="true"></div>' +
        '<button type="button" class="sm-nav p" data-sm="prev" aria-label="Previous post">↑︎</button><button type="button" class="sm-nav n" data-sm="next" aria-label="Next post">↓︎</button><span class="sm-tap label">Tap for sound</span></div>' +
        '<div class="sm-side"><div class="sm-tabs" role="group" aria-label="Choose a platform">' + ['All', 'Instagram', 'TikTok'].map(function (p, i) { return '<button type="button" class="label" data-plat="' + p + '" aria-pressed="' + (i === 0) + '">' + p + '</button>'; }).join('') + '</div>' +
        '<p class="label mute">Up next</p><div class="sm-list"></div><div class="sm-links"></div><p class="label mute sm-note">Her own posts, playing here. Hearts you send stay on this page.</p></div>';
      var phone = $('.sm-phone', box), stage = $('.sm-stage', box), bars = $('.sm-bars', box), list = $('.sm-list', box), links = $('.sm-links', box), hearts = $('.sm-hearts', box), sndB = $('[data-sm=sound]', box);
      var items = all, at = 0, sound = false, t0 = 0, seen = false, active = true, cur = null, IMG = 5200;
      var fill = function (k) { var b = bars.children[at]; if (b) b.firstChild.style.transform = 'scaleX(' + Math.min(1, k).toFixed(3) + ')'; };
      var show = function (n, dir) {
        at = (n + items.length) % items.length; var t = items[at], old = cur, el;
        if (t.video) { el = document.createElement('video'); el.playsInline = true; el.muted = !sound; el.poster = t.src; el.src = t.video; el.setAttribute('aria-label', t.alt); el.addEventListener('ended', function () { show(at + 1, 1); }); }
        else { el = new Image(); el.src = t.src; el.alt = t.alt; el.className = 'still'; }
        el.classList.add(dir < 0 ? 'in-d' : 'in-u'); stage.appendChild(el); cur = el; t0 = performance.now();
        if (old) { if (old.pause) old.pause(); old.classList.add(dir < 0 ? 'out-d' : 'out-u'); setTimeout(function () { old.remove(); }, 520); }
        $$('i', bars).forEach(function (b, i) { b.firstChild.style.transform = 'scaleX(' + (i < at ? 1 : 0) + ')'; });
        $('.sm-plat', box).textContent = t.plat; $('.sm-handle', box).textContent = t.handle; $('.sm-text', box).textContent = (t.cap || '').replace(/^(Instagram|TikTok) · /, '');
        phone.classList.toggle('is-video', !!t.video); $$('button', list).forEach(function (b, i) { b.classList.toggle('on', i === at); });
        if (t.video && seen && active && !paused) { var p = el.play(); if (p && p.catch) p.catch(function () {}); }
      };
      var setList = function (plat) {
        items = plat === 'All' ? all : all.filter(function (t) { return t.plat === plat; });
        bars.innerHTML = items.map(function () { return '<i><b></b></i>'; }).join('');
        list.innerHTML = items.map(function (t, i) { return '<button type="button" data-i="' + i + '" aria-label="Play: ' + esc(t.cap || t.alt) + '"><img loading="lazy" src="' + t.src + '" alt=""><span><b>' + esc((t.cap || 'Post').replace(/^(Instagram|TikTok) · /, '')) + '</b><em class="label">' + t.plat + (t.video ? ' · video' : ' · photo') + '</em></span></button>'; }).join('');
        links.innerHTML = (plat === 'All' ? ['Instagram', 'TikTok'] : [plat]).map(function (p) { return '<a class="btn" href="' + URL[p] + '" target="_blank" rel="noopener" data-cursor="OPEN">Open ' + p + ' ↗︎</a>'; }).join('');
        $$('button', list).forEach(function (b) { b.addEventListener('click', function () { show(+b.dataset.i, 1); }); });
        if (cur) { cur.remove(); cur = null; } show(0, 1);
      };
      var heart = function (n) { for (var i = 0; i < (n || 6); i++) { var h = document.createElement('i'); h.textContent = '♥︎'; h.style.setProperty('--x', (Math.random() * 70 - 35).toFixed(0) + 'px'); h.style.setProperty('--s', (0.8 + Math.random() * 0.9).toFixed(2)); h.style.animationDelay = (i * 70) + 'ms'; hearts.appendChild(h); (function (h) { setTimeout(function () { h.remove(); }, 2100); })(h); } };
      var setSound = function (v) { sound = v; if (cur && cur.pause) cur.muted = !v; sndB.setAttribute('aria-pressed', String(v)); sndB.setAttribute('aria-label', v ? 'Turn sound off' : 'Turn sound on'); phone.classList.toggle('snd', v); };
      box.addEventListener('click', function (e) {
        var b = e.target.closest('[data-sm]'), p = e.target.closest('[data-plat]');
        if (p) { $$('[data-plat]', box).forEach(function (x) { x.setAttribute('aria-pressed', String(x === p)); }); setList(p.dataset.plat); return; }
        if (!b) { if (e.target.closest('.sm-stage,.sm-shade,.sm-tap')) setSound(!sound); return; }
        var k = b.dataset.sm; if (k === 'like') heart(); else if (k === 'sound') setSound(!sound); else show(at + (k === 'prev' ? -1 : 1), k === 'prev' ? -1 : 1);
      });
      phone.addEventListener('dblclick', function () { heart(9); });
      phone.addEventListener('keydown', function (e) { if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); show(at + 1, 1); } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); show(at - 1, -1); } });
      var sy = null; phone.addEventListener('touchstart', function (e) { sy = e.touches[0].clientY; }, { passive: true });
      phone.addEventListener('touchend', function (e) { if (sy === null) return; var d = e.changedTouches[0].clientY - sy; sy = null; if (Math.abs(d) > 50) show(at + (d < 0 ? 1 : -1), d < 0 ? 1 : -1); }, { passive: true });
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[0].isIntersecting; if (cur && cur.pause) { if (seen && active && !paused) { var p = cur.play(); if (p && p.catch) p.catch(function () {}); } else cur.pause(); } }, { threshold: 0.35 }).observe(phone); else seen = true;
      var tick = function (now) { requestAnimationFrame(tick); if (!active || !seen || !cur) return;
        if (cur.pause) { if (paused && !cur.paused) cur.pause(); if (cur.duration) fill(cur.currentTime / cur.duration); }
        else { if (paused) { t0 += 16; return; } var k = (now - t0) / IMG; fill(k); if (k >= 1) show(at + 1, 1); } };
      requestAnimationFrame(tick);
      SM.stop = function () { active = false; if (cur && cur.pause) cur.pause(); };
      SM.resume = function () { active = true; t0 = performance.now(); if (cur && cur.pause && seen && !paused) { var p = cur.play(); if (p && p.catch) p.catch(function () {}); } };
      setList('All');
    };
    btn.addEventListener('click', function () {
      var on = !secEl.classList.contains('social-on');
      if (on && !built) {
        built = true;
        $('#social-stats').innerHTML = S.stats.map(function (s) { return '<div><b>' + esc(s.value) + '</b><span class="label">' + esc(s.label) + '</span> ' + tag(s.metricType) + '</div>'; }).join('') + '<p class="label mute" style="flex-basis:100%">' + esc(S.statsNote) + '</p>';
        smBuild();
      }
      if (on) { if (SM.resume) SM.resume(); } else if (SM.stop) SM.stop();
      var sc = $('.cj[data-slot=reneilwe_social]');
      if (sc) { if (on) { sc.classList.add('soc-shift'); setTimeout(function () { if (secEl.classList.contains('social-on')) presence.lock(sc, true); }, reduce || paused ? 0 : 350); } else { sc.classList.remove('soc-shift'); presence.lock(sc, false); } }
      secEl.classList.toggle('social-on', on);
      btn.setAttribute('aria-expanded', String(on));
      btn.textContent = on ? 'Exit Social Mode' : 'Enter Social Mode';
      navUpdate();
      if (on) $('#social').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    });
  }

  /* ---------- 05 marketing DNA ---------- */
  function dna() {
    var nodesEl = $('#dna-nodes'), svg = $('#dna-svg'), panel = $('#dna-panel'), D = RM.dna, sel = 0;
    var typeName = { PROFESSIONAL: 'Professional', ACADEMIC: 'Academic', ACTIVATION: 'Activation', PERSONAL: 'Personal', CERTIFICATION: 'Certification' };
    var ANG = [-90, -36, 14, 166, -144], pts = D.map(function (d, i) { var a = (ANG[i] !== undefined ? ANG[i] : -90 + i * 360 / D.length) * Math.PI / 180; return { x: 50 + Math.cos(a) * 39, y: 42 + Math.sin(a) * 38 }; });   /* thoughts sit in an arc around her head, not her body */
    nodesEl.innerHTML = D.map(function (d, i) { return '<button class="node" style="left:' + pts[i].x + '%;top:' + pts[i].y + '%" aria-pressed="' + (i === 0) + '" data-i="' + i + '" data-cursor="EXPLORE"><b>0' + (i + 1) + '</b>' + esc(d.name) + '<i aria-hidden="true">+</i></button>'; }).join('');
    svg.innerHTML = pts.map(function (p, i) { return '<line pathLength="1" x1="50" y1="40" x2="' + p.x + '" y2="' + p.y + '" data-i="' + i + '"/>'; }).join('');
    var lean = $('.dna-char');
    var light = function (i) {
      if (lean && !reduce) { lean.style.setProperty('--lx', ((pts[i].x - 50) / 41 * 9).toFixed(1) + 'px'); lean.style.setProperty('--ly', ((pts[i].y - 50) / 42 * 5).toFixed(1) + 'px'); }
      $$('line', svg).forEach(function (l, j) { l.classList.toggle('on', j === i); });
      var where = D[i].ev.map(function (e) { return e[2]; });
      $$('.dna-where a', panel).forEach(function (a) { a.classList.toggle('on', where.indexOf(a.dataset.s) >= 0); });
    };
    var render = function (i) {
      sel = i; var d = D[i];
      $$('.node', nodesEl).forEach(function (n, j) { n.setAttribute('aria-pressed', String(j === i)); });
      panel.innerHTML = '<p class="label mute"><b class="pink">0' + (i + 1) + '</b> / Capability</p><h3 class="impact">' + esc(d.name) + '</h3><ul class="dna-sub">' + (d.sub || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul><p class="label mute" style="margin-top:6px">Evidence</p><ul class="ev">' + d.ev.map(function (e) { return '<li><a href="#' + e[2] + '">' + esc(e[0]) + '</a>' + tag(typeName[e[1]]) + '</li>'; }).join('') + '</ul>' +
        '<div class="dna-where"><span class="label mute" style="margin-right:6px">Shown in</span>' + Object.keys(RM.sectionNo).map(function (s) { return '<a href="#' + s + '" data-s="' + s + '" aria-label="Section ' + RM.sectionNo[s] + '">' + RM.sectionNo[s] + '</a>'; }).join('') + '</div>';
      light(i);
    };
    var touched = false, demoSeen = false;
    nodesEl.addEventListener('click', function (e) { var n = e.target.closest('.node'); if (!n) return; if (e.isTrusted) touched = true; panel.classList.remove('swap'); void panel.offsetWidth; panel.classList.add('swap'); render(+n.dataset.i); var dc = cycles.reneilwe_dna, d = D[+n.dataset.i]; if (d.clip && dc && dc.media && dc.media.clip) { dc.media.clip(d.clip, true); clearTimeout(dc._lt); dc.media.lift(!!d.lift); if (d.lift) dc._lt = setTimeout(function () { dc.media.lift(false); }, 2600); } });
    if (finePointer) { nodesEl.addEventListener('mouseover', function (e) { var n = e.target.closest('.node'); if (n) light(+n.dataset.i); }); nodesEl.addEventListener('mouseleave', function () { light(sel); }); }
    nodesEl.addEventListener('focusin', function (e) { var n = e.target.closest('.node'); if (n) light(+n.dataset.i); });
    render(0);
    /* until someone taps a thought, she walks through them herself so it is obvious they do something */
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { demoSeen = es[0].isIntersecting; }, { threshold: 0.35 }).observe(nodesEl);
    setInterval(function () { if (touched || paused || !demoSeen || document.hidden) return; var nx = $$('.node', nodesEl)[(sel + 1) % D.length]; if (nx) nx.click(); }, 4200);

    var C = RM.cv;
    /* Recruiter Shortcut infographics: counts of what is listed below, and a timeline drawn from the listed dates */
    (function () {
      var grid = $('#sc-grid'); if (!grid) return;
      var MON = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 }, now = new Date(), nowV = now.getFullYear() + now.getMonth() / 12;
      var val = function (t, end) { if (/present/i.test(t)) return nowV; var m = t.trim().split(' '); return +m[1] + (MON[m[0].toLowerCase().slice(0, 3)] + (end ? 1 : 0)) / 12; };
      var rows = C.education.map(function (e) { return { n: e[0], o: e[1], d: e[2], k: 'study' }; }).reverse().concat(C.experience.map(function (e) { return { n: e[0], o: e[1], d: e[2], k: 'work' }; }).reverse());
      rows.forEach(function (r) { var p = r.d.split(' to '); r.a = val(p[0]); r.b = val(p[1], true); r.live = /present/i.test(r.d); });
      var y0 = Math.floor(Math.min.apply(null, rows.map(function (r) { return r.a; }))), y1 = now.getFullYear() + 1, span = y1 - y0, pc = function (v) { return ((v - y0) / span * 100).toFixed(2); };
      var years = ''; for (var y = y0; y <= y1; y++) years += '<i style="left:' + pc(y) + '%"><span>' + ((y % 2 === 0 || span < 7) && y < now.getFullYear() ? y : '') + '</span></i>';
      var tiles = [[C.education.length, 'Qualifications listed', 'one in progress'], [C.experience.length, 'Roles', 'one current'], [C.certifications.length, 'Certifications', ''], [C.tools.length, 'Tools and skills', '']];
      var box = document.createElement('div'); box.className = 'sc-info';
      box.innerHTML = '<ul class="sc-tiles">' + tiles.map(function (t, i) { return '<li style="--i:' + i + '"><b class="impact" data-n="' + t[0] + '">' + t[0] + '</b><span class="label">' + t[1] + '</span>' + (t[2] ? '<em>' + t[2] + '</em>' : '') + '</li>'; }).join('') + '</ul>' +
        '<div class="sc-time" role="img" aria-label="Timeline of study and work from ' + y0 + ' to today, drawn from the dates listed below"><p class="label mute sc-key"><span><i class="k-study"></i>Study</span><span><i class="k-work"></i>Work</span><span>Drawn from the dates listed below</span></p>' +
        '<div class="sc-rows"><div class="sc-axis">' + years + '<u style="left:' + pc(nowV) + '%"><span>Now</span></u><b class="sc-ph"><span></span></b></div>' + rows.map(function (r, i) { return '<div class="sc-row ' + r.k + (r.live ? ' live' : '') + '" style="--i:' + i + '"><span class="sc-name"><b>' + esc(r.n) + '</b><em>' + esc(r.o) + '</em><small>' + esc(r.d.replace(' to ', ' \u2013 ')) + '</small></span><span class="sc-track"><i style="left:' + pc(r.a) + '%;width:' + (pc(r.b) - pc(r.a)).toFixed(2) + '%"></i></span></div>'; }).join('') + '</div></div>';
      grid.parentNode.insertBefore(box, grid);
      /* plays like a loading sequence: the four counts tick up one after another, then each bar loads in date order */
      var tl = $$('.sc-tiles li', box), rw = $$('.sc-row', box), ph = $('.sc-ph', box), phT = $('.sc-ph span', box), timers = [], T = function (ms, fn) { timers.push(setTimeout(fn, ms)); };
      var count = function (el) { var end = +el.dataset.n, t0 = performance.now(); var st = function (t) { var k = Math.min(1, (t - t0) / 700); el.textContent = Math.round(end * k); if (k < 1) requestAnimationFrame(st); }; requestAnimationFrame(st); };
      var reset = function () { timers.forEach(clearTimeout); timers = []; tl.forEach(function (li) { li.classList.remove('on'); $('b', li).textContent = '0'; }); rw.forEach(function (r) { r.classList.remove('go'); }); if (ph) { ph.classList.remove('on'); ph.style.left = '0%'; } box.classList.remove('done'); };
      var play = function () {
        reset(); box.classList.add('in');
        if (paused) { tl.forEach(function (li) { li.classList.add('on'); $('b', li).textContent = $('b', li).dataset.n; }); rw.forEach(function (r) { r.classList.add('go'); }); box.classList.add('done'); return; }
        tl.forEach(function (li, i) { T(250 + i * 520, function () { li.classList.add('on'); count($('b', li)); }); });
        var base = 250 + tl.length * 520 + 300;
        rw.forEach(function (r, i) { T(base + i * 1000, function () { r.classList.add('go'); if (ph) { ph.classList.add('on'); ph.style.left = pc(rows[i].b) + '%'; phT.textContent = rows[i].live ? 'Now' : Math.floor(rows[i].b - 0.01); } }); });
        T(base + rw.length * 1000 + 600, function () { box.classList.add('done'); if (ph) ph.classList.remove('on'); });
      };
      var rp = document.createElement('button'); rp.type = 'button'; rp.className = 'sc-replay'; rp.innerHTML = '<i aria-hidden="true">↻︎</i> Replay'; rp.addEventListener('click', play); var hd = $('.shortcut .sc-head'); if (hd) hd.appendChild(rp);
      if ('IntersectionObserver' in window) { var seenS = false; new IntersectionObserver(function (es) { var v = es[0].isIntersecting; if (v && !seenS) play(); seenS = v; }, { threshold: 0.25 }).observe(box); } else play();
      /* everything is linked: a tile lights its list, a list item lights its bar, and a bar lights its item */
      setTimeout(function () {
        var cols = $$('#sc-grid>div'); cols.forEach(function (c, i) { var h3 = $('h3', c); if (h3 && !$('i', h3)) h3.insertAdjacentHTML('beforeend', '<i>' + $$('li', c).length + '</i>'); c.dataset.c = i; });
        tl.forEach(function (li, i) { li.tabIndex = 0; li.setAttribute('role', 'button'); var go = function () { cols.forEach(function (c, n) { c.classList.toggle('hot', n === i); }); tl.forEach(function (x, n) { x.classList.toggle('sel', n === i); }); if (cols[i] && window.innerWidth < 701) cols[i].scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' }); }; li.addEventListener('click', go); li.addEventListener('pointerenter', go); li.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }); });
        var items = $$('li', cols[0] || document.createElement('div')).concat($$('li', cols[1] || document.createElement('div')));
        var link = function (name, on) { rw.forEach(function (r) { if ($('.sc-name b', r).textContent === name) r.classList.toggle('hot', on); }); items.forEach(function (li) { var bb = $('b', li); if (bb && bb.textContent === name) li.classList.toggle('hot', on); }); };
        items.forEach(function (li) { var nm = $('b', li).textContent; li.addEventListener('pointerenter', function () { link(nm, true); }); li.addEventListener('pointerleave', function () { link(nm, false); }); });
        rw.forEach(function (r) { var nm = $('.sc-name b', r).textContent; r.addEventListener('pointerenter', function () { link(nm, true); }); r.addEventListener('pointerleave', function () { link(nm, false); }); });
      }, 0);
    })();
    var col = function (title, items) { return '<div><h3 class="label">' + title + '</h3><ul>' + items + '</ul></div>'; };
    $('#sc-grid').innerHTML =
      col('Education', C.education.map(function (e) { return '<li><b>' + esc(e[0]) + '</b><span>' + esc(e[1]) + '</span><span>' + esc(e[2]) + '</span></li>'; }).join('')) +
      col('Experience', C.experience.map(function (e) { return '<li><b>' + esc(e[0]) + '</b><span>' + esc(e[1]) + '</span><span>' + esc(e[2]) + '</span></li>'; }).join('')) +
      col('Certifications', C.certifications.map(function (e) { return '<li><b>' + esc(e[0]) + '</b><span>' + esc(e[1]) + '</span></li>'; }).join('')) +
      col('Tools', C.tools.map(function (e) { return '<li>' + esc(e) + '</li>'; }).join(''));
  }

  /* ---------- 06 contact ---------- */
  function contact() {
    var btn = $('#ct-copy'), mail = $('#ct-email');
    btn.addEventListener('click', function () {
      var ok = function () { btn.textContent = 'Copied'; setTimeout(function () { btn.textContent = 'Copy address'; }, 1800); };
      var fallback = function () { var r = document.createRange(); r.selectNodeContents(mail); var s = getSelection(); s.removeAllRanges(); s.addRange(r); btn.textContent = 'Selected: press copy'; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(mail.textContent).then(ok, fallback); else fallback();
    });
    if (RM.person.linkedin) { var l = $('#ct-linkedin'), a = document.createElement('a'); a.className = 'tx-link'; a.href = RM.person.linkedin; a.target = '_blank'; a.rel = 'noopener'; a.innerHTML = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="12" cy="10" r="3"/><path d="M6.5 18.5c1-3 3-4 5.500-4s4.500 1 5.500 4"/></svg>LinkedIn'; a.dataset.cursor = 'OPEN'; l.replaceWith(a); }
  }

  /* ---------- context-aware cursor (fine pointers only) ---------- */
  function cursor() {
    return;   /* custom cursor removed (9 Dec): the normal system pointer is used everywhere */
    if (!finePointer) return;
    var el = $('#cursor'), x = 0, y = 0, cx = 0, cy = 0, started = false, last = null, spin = 0, down = false, lastX = 0;
    el.innerHTML = '<i class="c-ring"></i><i class="c-corners"><b></b><b></b><b></b><b></b></i><i class="c-dot"></i><span class="c-label"></span>';
    var label = $('.c-label', el), ring = $('.c-ring', el);
    /* what the pointer is over decides the lens state; every message here is also written on the component */
    var read = function (t) {
      var c = t.closest ? t.closest('[data-cursor]') : null, v = c ? c.dataset.cursor : '';
      if (v.indexOf('CASE:') === 0) return ['is-case', '[ ' + v.slice(5) + ' ]  OPEN'];
      if (v === 'DRAG') return c.classList.contains('character') ? ['', '\u2194\uFE0E ROTATE'] : ['', '\u2190 DRAG \u2192'];
      if (v === 'VIEW') return ['is-image', 'VIEW'];
      if (v === 'PLAY') return ['is-image', 'PLAY'];
      var ctl = t.closest ? t.closest('a,button,[role="tab"],summary') : null;
      if (ctl) return ctl.matches('.btn,.hero-cta,.h2-cta,.ct-primary,.motion-toggle') ? ['is-button', ''] : ['is-link', '\u2192'];
      if (t.tagName === 'IMG' && !t.closest('.character')) return ['is-image', ''];
      return ['', ''];
    };
    var loop = function () {
      /* the dot and label sit exactly on the pointer (moved in the mousemove handler); only the ring trails, and only slightly */
      var k = paused ? 1 : 0.55;
      cx += (x - cx) * k; cy += (y - cy) * k; ring.style.translate = (cx - x).toFixed(1) + 'px ' + (cy - y).toFixed(1) + 'px';
      if (!down) spin *= 0.9; el.style.setProperty('--spin', spin.toFixed(1) + 'deg');
      requestAnimationFrame(loop);
    };
    document.addEventListener('mousemove', function (e) {
      x = e.clientX; y = e.clientY; el.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
      if (down) { spin = Math.max(-60, Math.min(60, spin + (e.clientX - lastX) * 0.6)); lastX = e.clientX; }
      if (!started) { started = true; cx = x; cy = y; document.documentElement.classList.add('has-cursor'); loop(); }
      if (e.target === last) return; last = e.target;
      var st = read(e.target);
      el.className = 'cursor ' + st[0] + (st[1] ? ' has-label' : ''); label.textContent = st[1];
    }, { passive: true });
    document.addEventListener('mousedown', function (e) { down = true; lastX = e.clientX; });
    document.addEventListener('mouseup', function () { down = false; });
    document.addEventListener('mouseleave', function () { el.style.opacity = 0; });
    document.addEventListener('mouseenter', function () { el.style.opacity = 1; });
  }

  /* ---------- pause / play for all character motion ---------- */
  function motionToggle() {
    var b = document.createElement('button'); b.className = 'motion-toggle label'; b.id = 'motion-toggle'; b.type = 'button';
    var set = function (p) { paused = p; document.documentElement.classList.toggle('motion-paused', p); b.setAttribute('aria-pressed', String(p)); b.textContent = p ? 'Play motion' : 'Pause motion'; $$('.character video').forEach(function (v) { if (p) v.pause(); else { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } }); store.set('rm-motion-paused', p); };
    b.addEventListener('click', function () { set(!paused); });
    var bar = $('.nav-in'); bar.insertBefore(b, $('#menu-open')); set(store.get('rm-motion-paused') === true);
  }

  /* ---------- kinetic typography, desktop only (1024px and wider) ----------
     Extends the reveal system: entrances play once, scroll-linked effects follow the scroll both ways,
     and everything stops (shown in its final state) while Pause motion is on. Mobile is untouched. */
  function kinetic() {
    if (reduce) return;
    var desk = window.innerWidth >= 1024, root = document.documentElement; root.classList.add('kin');
    var split = function (el, mode) {
      if (!el) return 0; var txt = el.textContent.replace(/\s+/g, ' ').trim(); el.setAttribute('aria-label', txt); el.classList.remove('rv');
      el.innerHTML = txt.split(' ').map(function (w) { return '<span class="kwd" aria-hidden="true">' + (mode === 'char' ? w.split('').map(function (c) { return '<span class="kc">' + esc(c) + '</span>'; }).join('') : '<span class="ki">' + esc(w) + '</span>') + '</span>'; }).join(' ');
      var n = 0; $$(mode === 'char' ? '.kc' : '.ki', el).forEach(function (c) { c.style.setProperty('--i', n++); }); return n;
    };
    var once = [], enter = function (el, fn) { if (el) once.push([el, fn]); };
    /* 01 Digital Desk: typewriter heading and stage labels, paragraphs rise */
    var type = function (el) { var n = split(el, 'char'); if (!n) return; el.classList.add('k-type'); enter(el, function () { setTimeout(function () { el.classList.add('done'); }, n * 32 + 900); }); };
    type($('#dd-h')); $$('#digital-desk .ch-mark .label.n').forEach(type);
    var rise = function (list, cap) { list.forEach(function (e, i) { if (e.dataset.rv || e.classList.contains('rv')) return; e.classList.add('k-rise'); e.style.setProperty('--i', Math.min(i, cap || 8)); enter(e); }); };
    $$('#digital-desk .chapter .ch-body').forEach(function (b) { rise($$('p', b).filter(function (x) { return x.parentNode === b; })); });
    /* 02 Concept Lab: words rise from behind a line */
    /* 02 Concept Lab: left as it was */
    /* 03 Content Studio: the heading is exposed in three shutter steps */
    var cn = $('#cn-h'); if (cn) { cn.classList.remove('rv'); cn.innerHTML = '<span class="k-shut-in">' + cn.innerHTML + '</span>'; cn.classList.add('k-shut'); enter(cn); }
    /* 05 After Hours: letters shuffle, then settle in under a second */
    var ah = $('#ah-h');
    if (ah) { split(ah, 'char'); ah.classList.add('k-scr'); enter(ah, function () {
      var cs = $$('.kc', ah), n = cs.length, t0 = performance.now(), last = 0, A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      cs.forEach(function (c) { c.dataset.f = c.textContent; c.style.width = c.offsetWidth + 'px'; });
      var tick = function (now) { var t = now - t0, done = true, swap = now - last > 45; if (swap) last = now;
        cs.forEach(function (c, i) { if (t >= 160 + i * (600 / n) || paused) { if (c.textContent !== c.dataset.f) c.textContent = c.dataset.f; } else { done = false; if (swap && /[A-Za-z]/.test(c.dataset.f)) c.textContent = A.charAt((Math.random() * 26) | 0); } });
        if (!done) requestAnimationFrame(tick); else cs.forEach(function (c) { c.style.width = ''; }); };
      requestAnimationFrame(tick);
    }); }
    /* 06 Marketing DNA: only the Recruiter Shortcut lines rise */
    $$('#sc-grid>div').forEach(function (col) { rise($$('li', col), 10); });
    /* editorial band: the ledger rises in order */
    rise($$('.ledger li'), 6);
    /* scroll-linked fills: the four editorial words, and the Contact question */
    var fx = [], iw = $('.inter-words');
    if (iw && !iw.classList.contains('thesis')) { iw.classList.remove('rv'); iw.classList.add('k-words'); fx.push({ el: iw, items: $$('span', iw).filter(function (s) { return s.parentNode === iw; }), a: 0.9, span: 0.55 }); }
    var ch = $('#ct-h'), talk = $('.ct-talk');
    if (ch) { split(ch, 'word'); ch.classList.add('k-fill'); if (talk) { talk.classList.remove('rv'); talk.classList.add('k-land'); }
      fx.push({ el: ch, items: $$('.ki', ch), a: 0.92, span: 0.42, done: function () { if (talk) talk.classList.add('landed'); } }); }
    /* a thin progress line under the navigation */
    var prog = document.createElement('i'); prog.className = 'nav-prog'; prog.setAttribute('aria-hidden', 'true'); $('#nav').appendChild(prog);
    /* 04 Brands in Motion: rows drift slowly all the time; scrolling speeds them up and sets the direction */
    var rows = [], phase = 0, dir = 1, push = 0, lastY = window.scrollY, wallEl = $('#wall'), wallOn = false, lastT = 0;
    var fill = function () {
      var vh = window.innerHeight, max = document.documentElement.scrollHeight - vh;
      prog.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, window.scrollY / max) : 0).toFixed(4) + ')';
      fx.forEach(function (f) {
        var P = paused ? 1 : Math.min(1, Math.max(0, (vh * f.a - f.el.getBoundingClientRect().top) / (vh * f.span))), n = f.items.length;
        f.items.forEach(function (it, i) { it.style.setProperty('--p', Math.min(1, Math.max(0, P * n - i)).toFixed(3)); });
        if (P >= 1 && f.done && !f._d) { f._d = 1; f.done(); }
      });
    };
    var q = false; window.addEventListener('scroll', function () { var y = window.scrollY, dy = y - lastY; lastY = y; if (dy) { dir = dy > 0 ? 1 : -1; push = Math.min(4, push + Math.abs(dy) * 0.012); } if (!q) { q = true; requestAnimationFrame(function () { q = false; fill(); }); } }, { passive: true });
    window.addEventListener('resize', fill); setInterval(fill, 700); fill();
    var drift = function (now) {
      requestAnimationFrame(drift); var dt = Math.min(0.05, (now - lastT) / 1000 || 0); lastT = now;
      if (!wallOn || paused || !wallEl) return; if (!rows.length) rows = $$('.wall-track', wallEl); if (wallEl.matches(':hover')) { push *= 0.9; return; }
      phase += dt * dir * (0.28 + push); push *= 0.94;
      rows.forEach(function (r, i) { r.style.transform = 'translate3d(' + ((i % 2 ? -1 : 1) * (46 + i * 22) * Math.sin(phase + i * 1.3)).toFixed(1) + 'px,0,0)'; });
    };
    if (desk && wallEl && 'IntersectionObserver' in window) { new IntersectionObserver(function (es) { wallOn = es[0].isIntersecting; }).observe(wallEl); requestAnimationFrame(drift); }
    /* entrances */
    if (!('IntersectionObserver' in window)) { once.forEach(function (o) { o[0].classList.add('in'); if (o[1]) o[1](); }); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) return; io.unobserve(e.target); e.target.classList.add('in'); var o = once.filter(function (x) { return x[0] === e.target; })[0]; if (o && o[1]) o[1](); }); }, { rootMargin: '0px 0px -10% 0px', threshold: 0.2 });
    once.forEach(function (o) { io.observe(o[0]); });
    /* the navigation arrives last in the landing intro */
    var nav = $('#nav'), heroEl = $('#top');
    if (desk && nav && heroEl && !heroEl.classList.contains('ready')) { nav.classList.add('k-late'); var mo = new MutationObserver(function () { if (heroEl.classList.contains('ready')) { mo.disconnect(); setTimeout(function () { nav.classList.remove('k-late'); }, 500); } }); mo.observe(heroEl, { attributes: true, attributeFilter: ['class'] }); setTimeout(function () { nav.classList.remove('k-late'); }, 6000); }
  }

  /* chapter cuts: a short statement and a pink rule between sections; they resolve once when scrolled to, with no scroll capture */
  function cuts() {
    var cs = $$('[data-cut]'); if (!cs.length) return;
    if (!reduce && window.matchMedia('(min-width:821px)').matches) cs.forEach(function (c) { var n = 0; $$('.chap-say span', c).forEach(function (line) { var t = line.textContent; line.setAttribute('aria-label', t); line.classList.add('spell'); line.innerHTML = t.split(' ').map(function (w) { return '<span class="sw" aria-hidden="true">' + w.split('').map(function (ch) { return '<i style="--n:' + (n++) + '">' + ch + '</i>'; }).join('') + '</span>'; }).join(' '); n += 4; }); });
    if (reduce || !('IntersectionObserver' in window)) { cs.forEach(function (c) { c.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: 0.45 });
    cs.forEach(function (c) { io.observe(c); });
    /* the pills only show while the Digital Desk body is on screen */
    var bar = $('.dd-pills-bar'), dd = $('#digital-desk');
    if (bar && dd) { var t = false; var chk = function () { t = false; var r = dd.getBoundingClientRect(); bar.classList.toggle('show', r.top < -260 && r.bottom > innerHeight * 0.6); }; window.addEventListener('scroll', function () { if (!t) { t = true; requestAnimationFrame(chk); } }, { passive: true }); chk(); }
  }

  /* ---------- landing backdrop ----------
     A field of small registration dots. A slow wave keeps passing through it; the dots near the pointer
     swell, turn Fashion Pink and link up; with no pointer a roaming point of attention does the same.
     Choosing Think, Create or Connect sends a ring out from the character. One 2D canvas, paused off screen. */
  function heroBackdrop() {
    var cv = $('#hero-bg'), hero = $('#top'); if (!cv || !hero || !cv.getContext) return;
    var ctx = cv.getContext('2d'), W = 0, H = 0, dpr = 1, dots = [], GAP = 34, t0 = performance.now();
    var mx = -9999, my = -9999, hasPtr = false, lastMove = 0, rings = [], vis = true, raf = 0, mode = 0;
    var size = function () {
      var r = hero.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, 2); W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sparks = []; for (var i = 0; i < (W < 700 ? 16 : 38); i++) sparks.push({ x: Math.random(), y: Math.random(), s: 0.4 + Math.random() * 0.9, p: Math.random() * 6.28, k: Math.random() < 0.3 });
    };
    var sparks = [], sm = function (v) { v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * (3 - 2 * v); };
    /* Silk in motion: two bundles of fine threads cross the scene and twist over themselves like a ribbon of satin,
       Fashion Pink over ink. They bow away from the pointer, ripple when clicked, and change temper with Think / Create / Connect. */
    var P = { tw: 0.0042, sp: 0.2, cv: 0 }, small0 = false;
    var draw = function (now) {
      raf = 0; if (!vis) return;
      var t = (now - t0) / 1000, small = W < 700, N = small ? 26 : 46, step = small ? 12 : 14;
      var T = mode === 1 ? { tw: 0.0075, sp: 0.3, cv: 0 } : mode === 2 ? { tw: 0.0034, sp: 0.2, cv: 1 } : { tw: 0.0042, sp: 0.2, cv: 0 };
      P.tw += (T.tw - P.tw) * 0.03; P.sp += (T.sp - P.sp) * 0.03; P.cv += (T.cv - P.cv) * 0.03;
      var ptr = hasPtr && now - lastMove < 2600, fx = W * 0.76;
      ctx.clearRect(0, 0, W, H); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (var b = 0; b < 2; b++) {
        var ink = b === 1, n = ink ? Math.round(N * 0.45) : N, ph = ink ? 2.1 : 0, sc = ink ? 0.62 : 1;
        var g = ctx.createLinearGradient(0, 0, W, 0);
        if (ink) { g.addColorStop(0, 'rgba(20,16,14,.05)'); g.addColorStop(0.5, 'rgba(20,16,14,.2)'); g.addColorStop(1, 'rgba(20,16,14,.3)'); }
        else { g.addColorStop(0, 'rgba(233,75,135,.1)'); g.addColorStop(0.42, 'rgba(233,75,135,.3)'); g.addColorStop(1, 'rgba(233,75,135,.62)'); }
        ctx.strokeStyle = g;
        for (var i = 0; i < n; i++) {
          var o = i / (n - 1) - 0.5; ctx.beginPath(); ctx.lineWidth = ink ? 0.8 : 0.7 + 1.5 * Math.abs(Math.sin(i * 0.9 + t * 0.3));
          for (var x = -20; x <= W + 20; x += step) {
            var cy = H * (ink ? 0.62 : 0.56) + H * 0.17 * Math.sin(x * 0.0017 + t * 0.22 + ph) + H * 0.05 * Math.sin(x * 0.0046 - t * 0.31 + ph);
            var conv = 1 - P.cv * 0.8 * Math.exp(-Math.pow((x - fx) / (W * 0.16), 2));
            var spread = H * sc * (0.06 + P.sp * (0.55 + 0.45 * Math.sin(x * 0.0029 - t * 0.27 + ph))) * conv;
            var y = cy + spread * o * Math.cos(x * P.tw + t * 0.42 + ph) + 5 * Math.sin(i * 1.7 + x * 0.012 + t * 1.1);
            if (ptr) { var dx = x - mx, dy = y - my, k = Math.exp(-(dx * dx) / 26000 - (dy * dy) / 16000); y += (dy >= 0 ? 1 : -1) * k * 46; }
            for (var q = 0; q < rings.length; q++) { var rg = rings[q], d = Math.abs(Math.abs(x - rg.x) - rg.r); if (d < 90) y += Math.sin((1 - d / 90) * 3.1416) * 26 * rg.a * (i % 2 ? 1 : -1); }
            if (x === -20) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }
      for (var z = rings.length - 1; z >= 0; z--) { rings[z].r += 9; rings[z].a *= 0.985; if (rings[z].r > W * 1.3 || rings[z].a < 0.04) rings.splice(z, 1); }
      if (!paused) raf = requestAnimationFrame(draw);
    };
    var kick = function () { if (!raf && vis) raf = requestAnimationFrame(draw); };
    size(); window.addEventListener('resize', function () { size(); kick(); });
    hero.addEventListener('pointermove', function (e) { var r = hero.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; hasPtr = true; lastMove = performance.now(); kick(); }, { passive: true });
    hero.addEventListener('pointerleave', function () { hasPtr = false; });
    hero.addEventListener('pointerdown', function (e) { var r = hero.getBoundingClientRect(); rings.push({ x: e.clientX - r.left, y: e.clientY - r.top, r: 0, a: 0.9 }); kick(); }, { passive: true });
    /* Think / Create / Connect each change how the wave moves, and send a ring out from the character */
    var btns = $$('.tcc-btns button', hero);
    if (btns.length && 'MutationObserver' in window) { var mo = new MutationObserver(function () { btns.forEach(function (b, i) { if (b.getAttribute('aria-pressed') === 'true' && mode !== i) { mode = i; rings.push({ x: W * 0.76, y: H * 0.52, r: 0, a: 0.75 }); kick(); } }); }); btns.forEach(function (b) { mo.observe(b, { attributes: true, attributeFilter: ['aria-pressed'] }); }); }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { vis = es[0].isIntersecting; kick(); }).observe(hero);
    document.addEventListener('visibilitychange', kick);
    setInterval(function () { if (!paused) kick(); }, 600);   /* resumes after Pause motion is released */
    kick();
  }


  /* ---------- landing v3: breathing variable type, glass highlights, the living background ---------- */
  function landing() {
    var top = $('#top'), name = $('#hero-name'); if (!top || !name) return;
    var L = [], i = 0;
    $$('.h2-l', name).forEach(function (line) {
      Array.prototype.slice.call(line.childNodes).forEach(function (nd) {
        if (nd.nodeType !== 3) { nd.style.setProperty('--i', i++); return; }
        var f = document.createDocumentFragment(); nd.textContent.split('').forEach(function (ch) { var s = document.createElement('span'); s.className = 'c'; s.textContent = ch; s.style.setProperty('--i', i++); f.appendChild(s); L.push({ el: s, k: 0 }); }); line.replaceChild(f, nd);
      });
    });
    var px = -1e4, py = -1e4, hasP = false, vis = true;
    top.addEventListener('pointermove', function (e) { if (e.pointerType === 'touch') return; px = e.clientX; py = e.clientY; hasP = true; }, { passive: true });
    top.addEventListener('pointerleave', function () { hasP = false; });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { vis = es[0].isIntersecting; }).observe(top);
    var last = 0, rects = null, rt = 0;
    var tick = function (now) {
      requestAnimationFrame(tick); if (!vis || now - last < 50) return; last = now;
      if (paused) { L.forEach(function (l) { l.el.style.setProperty('--w', 700); l.el.style.setProperty('--wd', 90); }); return; }
      if (!rects || now - rt > 400) { rects = L.map(function (l) { var r = l.el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); rt = now; }
      var t = now / 1000, R = Math.max(180, window.innerWidth * 0.2);
      L.forEach(function (l, n) {
        var k;
        if (hasP) { var d = Math.hypot(px - rects[n][0], py - rects[n][1]); k = Math.max(0, 1 - d / R); k = k * k * (3 - 2 * k); k = 0.14 + 0.86 * k; }
        else { k = 0.5 + 0.5 * Math.sin(t * 1.25 - n * 0.55); k = 0.1 + 0.9 * k * k; }
        l.el.style.setProperty('--w', Math.round(240 + 560 * k)); l.el.style.setProperty('--wd', Math.round(80 + 20 * k));
      });
    };
    requestAnimationFrame(tick);
    /* glass: the highlight follows the pointer across each pane */
    $$('.gls').forEach(function (g) { g.addEventListener('pointermove', function (e) { var r = g.getBoundingClientRect(); g.style.setProperty('--gx0', (e.clientX - r.left) + 'px'); g.style.setProperty('--gy0', (e.clientY - r.top) + 'px'); }, { passive: true }); g.addEventListener('pointerleave', function () { g.style.removeProperty('--gx0'); g.style.removeProperty('--gy0'); }); });

    /* peek dock: the image inside each tile leans with the pointer */
    $$('.pk').forEach(function (t) { t.addEventListener('pointermove', function (e) { var r = t.getBoundingClientRect(); t.style.setProperty('--px', (((e.clientX - r.left) / r.width - 0.5) * -24).toFixed(1)); }, { passive: true }); });
    /* locator: a dotted globe that drills, on its own, from the world to South Africa to Johannesburg to Auckland Park.
       The same window shows a section preview while an index row is hovered. */
    (function () {
      var cv = $('#h2-globe'), G = window.RMGEO, box = $('#h2-map'); if (!cv || !G || !cv.getContext) return;
      var ctx = cv.getContext('2d'), W = 0, H = 0, dpr = 1, D = Math.PI / 180;
      var JHB = [28.0473, -26.2041], APK = [27.999, -26.184];
      var LV = [{ t: 'The world', s: 'Earth', c: [20, -8], z: 1, d: 3200 }, { t: 'South Africa', s: 'Southern Africa', c: [24.6, -28.8], z: 5.4, d: 3600 }, { t: 'Johannesburg', s: 'Gauteng, South Africa', c: [28.0, -26.17], z: 400, d: 4200 }, { t: 'Auckland Park', s: 'Johannesburg · 26.18° S, 28.00° E', c: [28.006, -26.186], z: 1900, d: 5200 }];
      /* approximate, hand-placed geography for the city levels (illustrative, not survey data) */
      var CITY = {
        edge: [[27.84, -26.30], [27.83, -26.20], [27.86, -26.12], [27.95, -26.05], [28.06, -26.03], [28.14, -26.08], [28.17, -26.18], [28.15, -26.27], [28.05, -26.31], [27.93, -26.32]],
        parks: [[28.0, -26.158, 0.012], [28.04, -26.165, 0.008], [27.985, -26.172, 0.006], [28.078, -26.19, 0.008]],
        motor: [
          { n: 'N1', at: [27.948, -26.16], p: [[27.925, -26.285], [27.94, -26.22], [27.948, -26.16], [27.97, -26.105], [28.02, -26.065], [28.09, -26.045]] },
          { n: 'N3', at: [28.128, -26.17], p: [[28.105, -26.285], [28.13, -26.22], [28.128, -26.17], [28.118, -26.10], [28.09, -26.045]] },
          { n: 'N12', at: [28.02, -26.268], p: [[27.925, -26.285], [27.97, -26.27], [28.02, -26.268], [28.07, -26.272], [28.105, -26.285]] },
          { n: 'M1', at: [28.037, -26.172], p: [[28.03, -26.268], [28.034, -26.215], [28.036, -26.19], [28.037, -26.172], [28.045, -26.14], [28.058, -26.10], [28.09, -26.045]] }],
        main: [
          { n: 'Kingsway Ave', at: [27.992, -26.1835], p: [[27.972, -26.181], [27.99, -26.1832], [28.002, -26.1845], [28.012, -26.1855]] },
          { n: 'Empire Rd', at: [28.024, -26.187], p: [[28.012, -26.1855], [28.024, -26.187], [28.036, -26.1868]] },
          { n: 'Beyers Naudé Dr', at: [27.991, -26.166], p: [[28.004, -26.191], [27.998, -26.178], [27.991, -26.166], [27.978, -26.145], [27.962, -26.12]] },
          { n: 'Main Rd', at: [28.008, -26.176], p: [[28.004, -26.1845], [28.008, -26.176], [28.012, -26.168]] },
          { n: '', at: [28.0, -26.2], p: [[27.975, -26.199], [28.0, -26.1995], [28.03, -26.201], [28.047, -26.204]] },
          { n: '', at: [28.05, -26.145], p: [[28.036, -26.186], [28.042, -26.165], [28.043, -26.146], [28.052, -26.12], [28.057, -26.107]] }],
        local: [[[27.99, -26.176], [27.992, -26.19]], [[27.996, -26.175], [27.998, -26.192]], [[28.002, -26.177], [28.003, -26.193]], [[28.008, -26.182], [28.009, -26.196]], [[27.984, -26.178], [28.004, -26.18]], [[27.986, -26.188], [28.012, -26.19]], [[27.988, -26.193], [28.014, -26.195]], [[28.014, -26.176], [28.016, -26.192]], [[28.02, -26.178], [28.021, -26.196]], [[28.01, -26.172], [28.024, -26.174]], [[28.014, -26.18], [28.03, -26.182]]],
        far: [['Sandton', 28.057, -26.107], ['Randburg', 28.004, -26.094], ['Soweto', 27.87, -26.262], ['Roodepoort', 27.875, -26.162]],
        near: [['Melville', 28.009, -26.1755], ['Westdene', 27.988, -26.1795], ['Brixton', 28.003, -26.193], ['Richmond', 28.016, -26.1825], ['Braamfontein', 28.033, -26.193], ['Parktown', 28.031, -26.1795]]
      };
      var lv = 0, lon = 20, lat = -8, lz = 0, spin = 20, t0 = performance.now() - 1400, dwell = LV[0].d, vis = true, lastT = 0, peek = false, tour = -1, tourT = 0, hovering = false, ixs = [];
      var tourBar = $('.h2-tour i', box), tEl = $('#h2-map-t'), sEl = $('#h2-map-s'), now = $('.h2-map-now', box), steps = $$('.h2-prog button', box), tag = $('#h2-win-tag'), pvs = $$('.pv', box);
      var tex = null, tw = 0, th = 0, bc = document.createElement('canvas'), bx = bc.getContext('2d'), bimg = null, bkey = '';
      var ti = new Image(); ti.onload = function () { try { var c = document.createElement('canvas'); tw = c.width = ti.naturalWidth; th = c.height = ti.naturalHeight; var x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(ti, 0, 0); tex = x.getImageData(0, 0, tw, th).data; box.classList.add('sat'); bkey = ''; } catch (err) { tex = null; } };
      /* satellite texture switched off at the user's request: the crisp dotted globe is used at every level */
      var paint = function (R, z) {   /* satellite imagery wrapped on the sphere, sampled per pixel */
        var q = (lv === 0 || Math.abs(Math.log(LV[lv].z) - lz) > 0.03) ? 0.62 : 1, bw = Math.max(2, Math.round(W * q)), bh = Math.max(2, Math.round(H * q)); R = R * q; var key = lon.toFixed(3) + '|' + lat.toFixed(3) + '|' + R.toFixed(1) + '|' + bw + 'x' + bh;
        if (key !== bkey) {
          bkey = key; if (bc.width !== bw || bc.height !== bh || !bimg) { bc.width = bw; bc.height = bh; bimg = bx.createImageData(bw, bh); }
          var d = bimg.data, cx = bw / 2, cy = bh / 2, s0 = Math.sin(lat * D), c0 = Math.cos(lat * D), l0 = lon * D, TWO = Math.PI * 2, x, y, o = 0, dx, dy, r2, cz, la, lo, u, v, sh, flat = Math.min(1, Math.max(0, (z - 2) / 4)), smooth = z > 2.2, u0, v0, u1, v1, fu, fv, a, b, c, e, k;
          for (y = 0; y < bh; y++) { dy = (cy - (y + 0.5)) / R; for (x = 0; x < bw; x++, o += 4) {
            dx = (x + 0.5 - cx) / R; r2 = dx * dx + dy * dy; if (r2 > 1) { d[o + 3] = 0; continue; }
            cz = Math.sqrt(1 - r2); la = Math.asin(cz * s0 + dy * c0); lo = l0 + Math.atan2(dx, cz * c0 - dy * s0);
            u = (lo / TWO + 0.5) % 1; if (u < 0) u += 1; u *= tw; v = (0.5 - la / Math.PI) * th; if (v > th - 1.001) v = th - 1.001; if (v < 0) v = 0;
            sh = (0.42 + 0.72 * cz) * (1 - flat) + flat; if (sh > 1.08) sh = 1.08;
            if (smooth) { u0 = Math.floor(u); v0 = Math.floor(v); fu = u - u0; fv = v - v0; u1 = (u0 + 1) % tw; u0 = u0 % tw; v1 = v0 + 1; a = (v0 * tw + u0) * 4; b = (v0 * tw + u1) * 4; c = (v1 * tw + u0) * 4; e = (v1 * tw + u1) * 4;
              for (k = 0; k < 3; k++) d[o + k] = ((tex[a + k] * (1 - fu) + tex[b + k] * fu) * (1 - fv) + (tex[c + k] * (1 - fu) + tex[e + k] * fu) * fv) * sh; }
            else { a = ((v | 0) * tw + ((u | 0) % tw)) * 4; d[o] = tex[a] * sh; d[o + 1] = tex[a + 1] * sh; d[o + 2] = tex[a + 2] * sh; }
            d[o + 3] = r2 > 0.985 ? 255 * (1 - r2) / 0.015 : 255;
          } }
          bx.putImageData(bimg, 0, 0);
        }
        R = R / q;
        if (z < 4) { var g2 = ctx.createRadialGradient(W / 2, H / 2, R * 0.96, W / 2, H / 2, R * 1.16); g2.addColorStop(0, 'rgba(120,185,255,.55)'); g2.addColorStop(1, 'rgba(120,185,255,0)'); ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(W / 2, H / 2, R * 1.16, 0, 7); ctx.fill(); }
        ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(bc, 0, 0, W, H);
      };
      var size = function () { var r = cv.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, 2); W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); };
      var say = function (a, b) { now.classList.add('out'); setTimeout(function () { tEl.textContent = a; sEl.textContent = b; now.classList.remove('out'); }, 230); };
      var set = function (n, user) {
        lv = (n + 4) % 4; steps.forEach(function (b, i) { b.setAttribute('aria-pressed', String(i === lv)); });
        if (!peek) say(LV[lv].t, LV[lv].s);
        t0 = performance.now(); dwell = user ? 9000 : LV[lv].d;
      };
      steps.forEach(function (b) { b.addEventListener('click', function () { if (tour >= 0) hide(); set(+b.dataset.l, true); }); });
      $('#h2-map-go').addEventListener('click', function () { set(lv + 1, true); });
      /* the window also tours the six sections by itself after the map has zoomed home */
      var show = function (k, tail) { var a = ixs[k]; peek = true; pvs.forEach(function (v, i) { v.classList.toggle('on', i === k); }); ixs.forEach(function (x, i) { if (x) x.classList.toggle('auto', i === k && tour >= 0); }); box.classList.add('peek'); tag.textContent = 'Preview'; if (a) say($('span', a).textContent, 'Section ' + $('b', a).textContent + (tail || '')); };
      var hide = function () { peek = false; tour = -1; pvs.forEach(function (v) { v.classList.remove('on'); }); ixs.forEach(function (x) { if (x) x.classList.remove('auto'); }); box.classList.remove('peek'); tag.textContent = 'Based in'; };
      var TOUR = 2400, tourStep = function (t) { tour += 1; tourT = t; if (tour >= pvs.length) { hide(); set(0, false); return; } show(tour, ''); };
      $$('.ix', box).forEach(function (a) {
        ixs[+a.dataset.pv] = a;
        var on = function () { hovering = true; tour = -1; show(+a.dataset.pv, ' · click to open'); };
        var off = function () { hovering = false; hide(); set(0, false); };
        if (finePointer) { a.addEventListener('pointerenter', on); a.addEventListener('pointerleave', off); }
        a.addEventListener('focus', on); a.addEventListener('blur', off);
      });
      var P = function (lo, la, R) { var l = (lo - lon) * D, p = la * D, p0 = lat * D, cp = Math.cos(p), c = Math.sin(p0) * Math.sin(p) + Math.cos(p0) * cp * Math.cos(l); return [W / 2 + R * cp * Math.sin(l), H / 2 - R * (Math.cos(p0) * Math.sin(p) - Math.sin(p0) * cp * Math.cos(l)), c]; };
      var pin = function (pt, label, big, t, left) {
        var a = (t / 1400) % 1; ctx.strokeStyle = 'rgba(233,75,135,' + (0.7 * (1 - a)).toFixed(3) + ')'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(pt[0], pt[1], (big ? 8 : 5) + a * (big ? 24 : 12), 0, 7); ctx.stroke();
        ctx.fillStyle = '#E94B87'; ctx.beginPath(); ctx.arc(pt[0], pt[1], big ? 6 : 4, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(pt[0], pt[1], big ? 2.2 : 1.4, 0, 7); ctx.fill();
        if (label) { ctx.font = (big ? '700 15px' : '600 12px') + ' "Inter Tight",Arial,sans-serif'; ctx.fillStyle = tex ? '#fff' : '#0A0A0A'; if (tex) { ctx.shadowColor = 'rgba(0,0,0,.85)'; ctx.shadowBlur = 6; } ctx.textBaseline = 'middle'; ctx.textAlign = left ? 'right' : 'left'; if (!tex) { ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,.92)'; ctx.strokeText(label, pt[0] + (left ? -1 : 1) * (big ? 14 : 10), pt[1] + 1); } ctx.fillText(label, pt[0] + (left ? -1 : 1) * (big ? 14 : 10), pt[1] + 1); ctx.shadowBlur = 0; }
      };
      var draw = function (t) {
        requestAnimationFrame(draw); if (!vis || !W) return; var dt = Math.min(80, t - (lastT || t)); lastT = t;
        if (tour >= 0) { if (paused) tourT += dt; else if (t - tourT > TOUR) tourStep(t); } else if (paused || peek) t0 += dt; else if (t - t0 > dwell) { if (lv === 3 && pvs.length) { tour = -1; tourStep(t); } else set(lv + 1, false); }
        steps.forEach(function (b, i) { b.firstElementChild.style.setProperty('--p', tour >= 0 ? 1 : i < lv ? 1 : i === lv ? Math.max(0, Math.min(1, (t - t0) / dwell)).toFixed(3) : 0); }); if (tourBar) tourBar.style.setProperty('--p', tour >= 0 ? Math.min(1, (tour + (t - tourT) / TOUR) / pvs.length).toFixed(3) : 0);
        if (peek) return;
        var L = LV[lv], e = 1 - Math.pow(0.001, dt / 1100);
        if (!paused) spin += dt * 0.006;
        var tl = lv === 0 ? spin : L.c[0], dl = ((tl - lon + 540) % 360) - 180; lon += dl * (lv === 0 ? Math.min(1, e * 1.4) : e); lat += (L.c[1] - lat) * e; lz += (Math.log(L.z) - lz) * e;
        var z = Math.exp(lz), M = Math.min(W, H), R = M * 0.44 * z, cx = W / 2, cy = H / 2;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
        if (tex) paint(R, z); else if (z < 6) { ctx.globalAlpha = Math.max(0, Math.min(1, (3 - z) / 1.6)); var g = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.1, cx, cy, R); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(233,75,135,.12)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(10,10,10,.14)'; ctx.lineWidth = 1; ctx.stroke(); ctx.globalAlpha = 1; }
        var i, p, dr = Math.min(2.6, 1.1 + z * 0.22), wa = tex ? 0 : Math.max(0, Math.min(1, (40 - z) / 30));
        if (wa > 0) { ctx.fillStyle = '#0A0A0A'; for (i = 0; i < G.dots.length; i += 2) { p = P(G.dots[i], G.dots[i + 1], R); if (p[2] <= 0.02 || p[0] < -4 || p[0] > W + 4 || p[1] < -4 || p[1] > H + 4) continue; ctx.globalAlpha = wa * (0.25 + 0.6 * p[2]); ctx.beginPath(); ctx.arc(p[0], p[1], dr * (0.6 + 0.4 * p[2]), 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
        if (z < 8 && !tex) {   /* globe: latitude and longitude lines so it reads as a planet, not a disc */
          ctx.strokeStyle = 'rgba(10,10,10,' + (0.09 * Math.max(0, Math.min(1, (8 - z) / 4))).toFixed(3) + ')'; ctx.lineWidth = 1; var g1, g2, q0, on2;
          for (g1 = -150; g1 <= 180; g1 += 30) { ctx.beginPath(); on2 = false; for (g2 = -84; g2 <= 84; g2 += 6) { q0 = P(g1, g2, R); if (q0[2] > 0.02) { if (on2) ctx.lineTo(q0[0], q0[1]); else ctx.moveTo(q0[0], q0[1]); on2 = true; } else on2 = false; } ctx.stroke(); }
          for (g2 = -60; g2 <= 60; g2 += 30) { ctx.beginPath(); on2 = false; for (g1 = -180; g1 <= 180; g1 += 6) { q0 = P(g1, g2, R); if (q0[2] > 0.02) { if (on2) ctx.lineTo(q0[0], q0[1]); else ctx.moveTo(q0[0], q0[1]); on2 = true; } else on2 = false; } ctx.stroke(); }
          if (z < 2.4) { var hz = ctx.createRadialGradient(cx, cy, R * 0.98, cx, cy, R * 1.22); hz.addColorStop(0, 'rgba(233,75,135,.28)'); hz.addColorStop(1, 'rgba(233,75,135,0)'); ctx.fillStyle = hz; ctx.beginPath(); ctx.arc(cx, cy, R * 1.22, 0, 7); ctx.arc(cx, cy, R, 0, 7, true); ctx.fill(); }
        }
        var zc = P(25, -29, R);
        if (zc[2] > 0.25) {
          var za = Math.max(0, Math.min(1, (zc[2] - 0.25) * 3)) * Math.max(0, Math.min(1, (300 - z) / 200));
          if (za > 0) { ctx.beginPath(); G.za.forEach(function (poly) { poly.forEach(function (ring) { ring.forEach(function (c, n) { var q = P(c[0], c[1], R); if (n) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.closePath(); }); }); ctx.globalAlpha = za; ctx.fillStyle = 'rgba(233,75,135,' + (tex ? (lv === 0 ? 0.35 : 0.12) : (lv === 0 ? 0.5 : 0.2)) + ')'; ctx.fill('evenodd'); ctx.strokeStyle = tex ? '#FF7FB0' : '#E94B87'; ctx.lineWidth = z > 2 ? 1.8 : 1.2; ctx.stroke(); ctx.globalAlpha = 1; }
          var da = Math.max(0, Math.min(1, (z - 2) / 2)) * Math.max(0, Math.min(1, (120 - z) / 80));
          if (da > 0 && !tex) { ctx.fillStyle = '#E94B87'; ctx.globalAlpha = da * 0.55; for (i = 0; i < G.zd.length; i += 2) { p = P(G.zd[i], G.zd[i + 1], R); ctx.beginPath(); ctx.arc(p[0], p[1], Math.min(2.4, 1 + z * 0.08), 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
        }
        if (z > 2.2 && z < 60 && !tex) {   /* country level: oceans, neighbours and main cities, in the same hand as the city map */
          var ca = Math.max(0, Math.min(1, (z - 2.2) / 0.8)) * Math.max(0, Math.min(1, (40 - z) / 25)), lab = function (s, lo, la, font, col, dy) { var q = P(lo, la, R); if (q[2] < 0.2 || q[0] < 20 || q[0] > W - 20 || q[1] < 12 || q[1] > H - 12) return null; ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.strokeText(s, q[0], q[1] + (dy || 0)); ctx.fillStyle = col; ctx.fillText(s, q[0], q[1] + (dy || 0)); return q; };
          ctx.globalAlpha = ca;
          [['Atlantic Ocean', 12.5, -31], ['Indian Ocean', 36.5, -33]].forEach(function (o) { lab(o[0], o[1], o[2], 'italic 500 11px "Newsreader",Georgia,serif', 'rgba(40,90,150,.8)'); });
          [['NAMIBIA', 17.6, -23.6], ['BOTSWANA', 24, -22.8], ['MOZAMBIQUE', 34, -23.4]].forEach(function (o) { lab(o[0], o[1], o[2], '600 8.5px "Inter Tight",Arial,sans-serif', 'rgba(10,10,10,.5)'); });
          [['Cape Town', 18.42, -33.92], ['Durban', 31.03, -29.86], ['Gqeberha', 25.6, -33.96]].forEach(function (o) { var q = P(o[1], o[2], R); if (q[2] < 0.2) return; ctx.fillStyle = '#0A0A0A'; ctx.beginPath(); ctx.arc(q[0], q[1], 2.6, 0, 7); ctx.fill(); lab(o[0], o[1], o[2], '600 10px "Inter Tight",Arial,sans-serif', '#0A0A0A', -10); });
          ctx.globalAlpha = ca * 0.8; ctx.fillStyle = '#0A0A0A'; ctx.font = '700 9px "Inter Tight",Arial,sans-serif'; ctx.textAlign = 'center'; ctx.fillText('N', W - 16, H - 30); ctx.beginPath(); ctx.moveTo(W - 16, H - 24); ctx.lineTo(W - 20, H - 12); ctx.lineTo(W - 16, H - 15); ctx.lineTo(W - 12, H - 12); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
        }
        if (z > 60) {   /* city level: a hand-drawn schematic of Johannesburg (ring roads, the M1, named areas), then the streets around Auckland Park */
          var ga = Math.min(1, (z - 60) / 120), near = Math.max(0, Math.min(1, (z - 700) / 500)), far = 1 - near, pt;
          ctx.fillStyle = 'rgba(247,244,239,' + (0.9 * ga).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H);
          var line = function (pts, w, col, dash) { ctx.beginPath(); pts.forEach(function (c, n) { var q = P(c[0], c[1], R); if (n) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]); };
          var text = function (s, lo, la, size, bold, col, dx, dy) { var q = P(lo, la, R), x = q[0] + (dx || 0), y = q[1] + (dy || 0); if (x < -40 || x > W + 40 || y < 6 || y > H - 6) return; ctx.font = (bold ? '700 ' : '500 ') + size + 'px "Inter Tight",Arial,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; var hw = ctx.measureText(s).width / 2 + 4; x = Math.max(hw, Math.min(W - hw, x)); ctx.lineJoin = 'round'; ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(247,244,239,.95)'; ctx.strokeText(s, x, y); ctx.fillStyle = col; ctx.fillText(s, x, y); };
          ctx.globalAlpha = ga;
          ctx.fillStyle = 'rgba(233,75,135,.07)'; ctx.beginPath(); CITY.edge.forEach(function (c, n) { var q = P(c[0], c[1], R); if (n) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.closePath(); ctx.fill();
          ctx.fillStyle = 'rgba(70,150,100,.16)'; CITY.parks.forEach(function (pk) { var q = P(pk[0], pk[1], R), rr = pk[2] * R * D; ctx.beginPath(); ctx.ellipse(q[0], q[1], rr * 1.5, rr, -0.3, 0, 7); ctx.fill(); });
          CITY.motor.forEach(function (m) { line(m.p, 5 + near * 3, 'rgba(10,10,10,.14)'); line(m.p, 2 + near * 1.5, '#0A0A0A'); });
          CITY.main.forEach(function (m) { line(m.p, 1.4 + near * 2.6, 'rgba(10,10,10,' + (0.35 + near * 0.3) + ')'); });
          if (near > 0.02) { ctx.globalAlpha = ga * near; CITY.local.forEach(function (m) { line(m, 1.2, 'rgba(10,10,10,.22)'); }); CITY.main.forEach(function (m) { if (m.n) text(m.n, m.at[0], m.at[1], 9.5, false, 'rgba(10,10,10,.62)', 0, -8); }); ctx.globalAlpha = ga; }
          CITY.motor.forEach(function (m) { var q = P(m.at[0], m.at[1], R); if (q[0] < 12 || q[0] > W - 12 || q[1] < 10 || q[1] > H - 10) return; ctx.fillStyle = '#0A0A0A'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(q[0] - 11, q[1] - 7, 22, 14, 4); else ctx.rect(q[0] - 11, q[1] - 7, 22, 14); ctx.fill(); ctx.font = '700 9px "Inter Tight",Arial,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#F7F4EF'; ctx.fillText(m.n, q[0], q[1] + 0.5); });
          ctx.globalAlpha = ga * far; CITY.far.forEach(function (c) { pt = P(c[1], c[2], R); ctx.fillStyle = 'rgba(10,10,10,.55)'; ctx.beginPath(); ctx.arc(pt[0], pt[1], 2.4, 0, 7); ctx.fill(); text(c[0], c[1], c[2], 10.5, true, '#0A0A0A', 0, c[3] || -10); });
          ctx.globalAlpha = ga * near; CITY.near.forEach(function (c) { text(c[0], c[1], c[2], 10.5, true, 'rgba(10,10,10,.72)', 0, 0); });
          ctx.globalAlpha = ga;
          var j1 = P(JHB[0], JHB[1], R), s1 = P(APK[0], APK[1], R);
          if (far > 0.05) { ctx.globalAlpha = ga * far; pin(j1, '', false, t, false); text('Joburg CBD', JHB[0], JHB[1], 10.5, true, '#0A0A0A', 0, 12); ctx.globalAlpha = ga; }
          ctx.fillStyle = 'rgba(233,75,135,.14)'; ctx.beginPath(); ctx.arc(s1[0], s1[1], 16 + near * 26 + Math.sin(t / 600) * 2, 0, 7); ctx.fill();
          pin(s1, '', true, t + 500, false);
          ctx.font = '700 11.5px "Inter Tight",Arial,sans-serif'; var lb = 'Auckland Park', lw = ctx.measureText(lb).width + 16, lx = Math.max(4, Math.min(W - lw - 4, s1[0] - lw / 2)), ly = s1[1] - 34; if (ly < 30) ly = s1[1] + 14;
          ctx.fillStyle = '#E94B87'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(lx, ly, lw, 20, 10); else ctx.rect(lx, ly, lw, 20); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(lb, lx + 8, ly + 10.5);
          ctx.globalAlpha = ga * 0.8; ctx.fillStyle = '#0A0A0A'; ctx.font = '700 9px "Inter Tight",Arial,sans-serif'; ctx.textAlign = 'center'; ctx.fillText('N', W - 16, H - 30); ctx.beginPath(); ctx.moveTo(W - 16, H - 24); ctx.lineTo(W - 20, H - 12); ctx.lineTo(W - 16, H - 15); ctx.lineTo(W - 12, H - 12); ctx.closePath(); ctx.fill();
          ctx.font = '500 8.5px "Inter Tight",Arial,sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(10,10,10,.55)'; ctx.fillText('Illustrative map, not to scale', 10, H - 12); ctx.globalAlpha = 1;
        } else { var jp = P(JHB[0], JHB[1], R); if (jp[2] > 0.1) pin(jp, z > 2.2 ? 'Johannesburg' : '', z > 6, t, z < 6); }
      };
      size(); window.addEventListener('resize', size); if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { vis = es[0].isIntersecting; if (vis) size(); }).observe(cv);
      requestAnimationFrame(draw);
    })();
    /* living background: colours follow the section in view, the lights travel with the scroll */
    var amb = $('#amb'); if (!amb) return;
    var zones = $$('[data-amb]'), sr = false;
    var upd = function () { sr = false; var mid = window.innerHeight * 0.5, z = null; zones.forEach(function (s) { var r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom >= mid) z = s.dataset.amb; }); if (z && amb.dataset.z !== z) amb.dataset.z = z; var max = document.documentElement.scrollHeight - window.innerHeight; if (!paused) amb.style.setProperty('--sp', (max > 0 ? Math.sin(window.scrollY / window.innerHeight * 0.9) * 0.5 + 0.5 : 0).toFixed(3)); };
    window.addEventListener('scroll', function () { if (!sr) { sr = true; requestAnimationFrame(upd); } }, { passive: true }); upd();
  }

  /* ---------- Digital Desk stage tracker + section announcer ---------- */
  function wayfinding() {
    var dd = $('#digital-desk'), bar = $('.dd-pills-bar'), pipe = $('#dd-pipe');
    if (dd && bar && pipe) {
      var names = RM.flexi.stages, pbs = $$('button', pipe), stEls = $$('.chapter', dd).concat([$('#dd-build')]);
      var t = document.createElement('div'); t.className = 'dd-track';
      t.innerHTML = '<span class="dd-track-k">Digital Desk</span><span class="dd-track-now" aria-live="polite"><b>Stage 1 of 6</b><strong>' + esc(names[0]) + '</strong></span><span class="dd-steps">' + names.map(function (n, i) { return '<button type="button" aria-label="Go to stage ' + (i + 1) + ': ' + esc(n) + '"><span>' + (i + 1) + ' · ' + esc(n) + '</span></button>'; }).join('') + '</span><span class="dd-nav"><button type="button" aria-label="Previous stage">←︎</button><button type="button" aria-label="Next stage">→︎</button></span>';
      bar.appendChild(t); dd.classList.add('dd-tracked');
      var sb = $$('.dd-steps button', t), nb = $$('.dd-nav button', t), lab = $('.dd-track-now b', t), nm = $('.dd-track-now strong', t), cur = -1;
      var go = function (i) { if (pbs[i]) pbs[i].click(); };
      sb.forEach(function (b, i) { b.addEventListener('click', function () { go(i); }); });
      nb[0].addEventListener('click', function () { go(Math.max(0, cur - 1)); }); nb[1].addEventListener('click', function () { go(Math.min(5, cur + 1)); });
      var sync = function () {
        var k = 0; pbs.forEach(function (b, i) { if (b.classList.contains('now')) k = i; }); if (k === cur) return; cur = k;
        sb.forEach(function (b, i) { b.classList.toggle('done', i < k); b.classList.toggle('now', i === k); });
        stEls.forEach(function (el, i) { if (el) el.classList.toggle('st-now', i === k); });
        nb[0].disabled = k === 0; nb[1].disabled = k === 5; lab.textContent = 'Stage ' + (k + 1) + ' of 6';
        nm.classList.add('out'); setTimeout(function () { nm.textContent = names[k]; nm.classList.remove('out'); }, 200);
      };
      new MutationObserver(sync).observe(pipe, { attributes: true, subtree: true, attributeFilter: ['class'] }); sync();
    }

    /* story player: one chapter on stage at a time; the pipe, the sticky bar and each chapter's own buttons all drive it */
    if (false) (function () {   /* click-through player retired: the story is scroll-driven again */
      var sc = $$('.chapter', dd).concat([$('#dd-build')]), K = ['The problem', 'The yardstick', 'The questions', 'The plan', 'The voice', 'The result'], at = -1;
      sc.forEach(function (el, i) {
        var f = document.createElement('nav'); f.className = 'sc-foot'; f.setAttribute('aria-label', 'Chapter navigation');
        f.innerHTML = '<button type="button" class="sc-prev"' + (i ? '' : ' hidden') + '>←︎ <span><small>Back</small><br>' + (i ? '0' + i + ' · ' + K[i - 1] : '') + '</span></button><span class="sc-n">' + (i + 1) + ' / 6</span><button type="button" class="sc-next"><span><small>' + (i < 5 ? 'Next chapter' : 'That’s the story') + '</small><br>' + (i < 5 ? '0' + (i + 2) + ' · ' + K[i + 1] : 'Replay from the start') + '</span> ' + (i < 5 ? '→︎' : '↺︎') + '</button>';
        ($('.ch-body', el) || $('.wrap', el) || el).appendChild(f);
        $('.sc-prev', f).addEventListener('click', function () { go(i - 1, true); }); $('.sc-next', f).addEventListener('click', function () { go(i < 5 ? i + 1 : 0, true); });
      });
      var go = function (k, user) {
        k = Math.max(0, Math.min(5, k)); if (k === at) return; dd.dataset.dir = k < at ? -1 : 1; at = k; dd.dataset.stage = k;
        sc.forEach(function (el, i) { el.classList.toggle('sc-on', i === k); });
        if (dd._setStage) dd._setStage(k);
        window.dispatchEvent(new Event('resize'));
        if (user) { var top = sc[k].getBoundingClientRect().top; if (top < 100 || top > window.innerHeight * 0.4) window.scrollTo({ top: window.scrollY + top - 124, behavior: 'smooth' }); }
      };
      dd.classList.add('dd-player'); dd._go = go; go(0, false);
    })();
    $$('#digital-desk details.sc-more').forEach(function (d) { d.addEventListener('toggle', function () { window.dispatchEvent(new Event('resize')); }); });
    /* phones: the chapters are a sideways swipe, so the stage follows the card in view (and the finale below it) */
    (function () {
      var rail = $('.dd-scenes'), build = $('#dd-build'); if (true) return;   /* phones scroll the chapters vertically inside the case-study screen now */
      var cards = $$('.chapter.scene', rail), tick = false;
      var cur = function () { var x = rail.scrollLeft + rail.clientWidth * 0.4, k = 0; cards.forEach(function (c, i) { if (c.offsetLeft <= x) k = i; }); return k; };
      var upd = function () { tick = false; if (dd._setStage) dd._setStage(build.getBoundingClientRect().top < window.innerHeight * 0.55 ? 5 : cur()); };
      var req = function () { if (!tick) { tick = true; requestAnimationFrame(upd); } };
      dd._go = function (k) { if (k >= 5) { build.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; } rail.scrollTo({ left: cards[k].offsetLeft - 20, behavior: 'smooth' }); var t = rail.getBoundingClientRect().top; if (t < 90 || t > window.innerHeight * 0.6) (function (sc) { if (sc) sc.scrollTo({ top: sc.scrollTop + t - 130, behavior: 'smooth' }); })($('#ddx')); };
      rail.addEventListener('scroll', req, { passive: true }); window.addEventListener('scroll', req, { passive: true }); upd();
    })();
    /* FlexiSolutions: a short road map on the page; the full story opens as its own screen */
    (function () {
      var x = $('#ddx'), road = $('#ddr'); if (!dd || !x || !road) return;
      var stops = $$('.ddr-road button', road), cap = $('#ddr-cap'), lastFocus = null, k = 0, held = false, urlEl = $('#ddx-url'), prog = $('#ddx-prog'), SLUG = ['01-identify', '02-benchmark', '03-discover', '04-strategise', '05-write', '06-build'];
      x.addEventListener('scroll', function () { window.dispatchEvent(new Event('scroll')); if (prog) prog.style.transform = 'scaleX(' + (x.scrollTop / Math.max(1, x.scrollHeight - x.clientHeight)).toFixed(4) + ')'; }, { passive: true });
      /* the address bar follows the stage, like moving through pages of a site */
      var pp = $('#dd-pipe'); if (pp && urlEl) new MutationObserver(function () { var n = 0; $$('button', pp).forEach(function (b, i) { if (b.classList.contains('now')) n = i; }); var top = x.scrollTop < 260; var t = top ? 'the-revamp-story' : SLUG[n]; if (urlEl.textContent !== t) { urlEl.textContent = t; urlEl.classList.remove('uflip'); void urlEl.offsetWidth; urlEl.classList.add('uflip'); } }).observe(pp, { attributes: true, subtree: true, attributeFilter: ['class'] });
      var pane = $('#ddw'); if (pane) pane.addEventListener('click', function (e) { if (!e.target.closest('button,a,.ddw-ba')) open(0); });
      var open = function (i) {
        lastFocus = document.activeElement; place(true); dd.classList.add('dd-open'); document.documentElement.classList.add('ddx-lock'); x.setAttribute('aria-hidden', 'false'); x.scrollTop = 0;
        window.dispatchEvent(new Event('resize')); window.dispatchEvent(new Event('scroll'));
        setTimeout(function () { var c = $('#ddx-close'); if (c) c.focus({ preventScroll: true }); if (i > 0) { var pb = $$('#dd-pipe button')[i]; if (pb) pb.click(); } }, 520);
      };
      var close = function () { place(false); dd.classList.remove('dd-open'); document.documentElement.classList.remove('ddx-lock'); x.setAttribute('aria-hidden', 'true'); if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true }); };
      stops.forEach(function (b, i) { b.addEventListener('click', function () { open(i); }); b.addEventListener('pointerenter', function () { held = true; mark(i); }); b.addEventListener('pointerleave', function () { held = false; }); });
      $('#ddr-open').addEventListener('click', function () { open(0); });
      $$('.ddx-close,.ddx-back', x).forEach(function (b) { b.addEventListener('click', close); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && dd.classList.contains('dd-open')) close(); });
      /* the road walks itself: one stop lights at a time, problem to solution, then starts again */
      var mark = function (n) { k = n; stops.forEach(function (b, i) { b.classList.toggle('on', i === n); b.classList.toggle('done', i < n); }); road.style.setProperty('--rp', (n / (stops.length - 1)).toFixed(3)); if (cap) { $('b', cap).textContent = $('.ddr-t', stops[n]).textContent; $('span', cap).textContent = $('.ddr-d', stops[n]).textContent; } if (!dd.classList.contains('dd-open')) { if (dd._setStage) dd._setStage(n); if (dd._say) dd._say(n); typeUrl(SLUG[n]); } };
      /* case study: things arrive as you reach them, and the page tint shifts with the stage */
      x.classList.add('rvl');
      var scn = $$('.scene', x), K2 = ['The problem', 'The yardstick', 'The questions', 'The plan', 'The voice', 'The result'];
      scn.forEach(function (s, i) { if (i < 5) s.dataset.next = 'Next · 0' + (i + 2) + ' ' + K2[i + 1]; });
      if ('IntersectionObserver' in window) {
        var rio = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); rio.unobserve(en.target); } }); }, { root: x, rootMargin: '0px 0px -14% 0px', threshold: 0.08 });
        $$('.ddx-hero .label,.ddx-hero .ddx-h,.ddx-hero .dd-meta>div,.ddx-scroll,.scene .sc-k,.scene .sc-h,.scene .sc-p,.scene .chips,.scene .sc-vis,.scene .sc-more,.build .build-type,.build .laptop,.dd-end', x).forEach(function (el, i) { el.classList.add('rv2'); rio.observe(el); });
      } 
      var pp2 = $('#dd-pipe'); if (pp2) new MutationObserver(function () { var n = 0; $$('button', pp2).forEach(function (b, i) { if (b.classList.contains('now')) n = i; }); x.dataset.s = n; }).observe(pp2, { attributes: true, subtree: true, attributeFilter: ['class'] });
      /* the two characters live in the summary pane and move into the case study when it opens */
      var duo = $('.dd-guide.duo', dd), dHome = $('#ddw-duo'), rail = $('.dd-rail', dd);
      var place = function (inside) { if (!duo) return; if (inside && rail) rail.insertBefore(duo, rail.firstChild); else if (dHome) dHome.appendChild(duo); window.dispatchEvent(new Event('resize')); };
      place(false);
      /* the address in the entry bar types the stage you are looking at */
      var gt = $('#go-type'), tt = 0, typeUrl = function (s) { if (!gt) return; clearInterval(tt); var i = 0; gt.textContent = ''; tt = setInterval(function () { gt.textContent = s.slice(0, ++i); if (i >= s.length) clearInterval(tt); }, 34); };
      /* before / after: sweeps by itself until someone drags it */
      var ba = $('#ddw-ba'); if (ba) { var mine = false, drag = false, t0 = performance.now();
        var setX = function (cx) { var r = ba.getBoundingClientRect(); ba.style.setProperty('--x', Math.max(4, Math.min(96, (cx - r.left) / r.width * 100)).toFixed(1) + '%'); };
        ba.addEventListener('pointerdown', function (e) { mine = true; drag = true; ba.classList.add('used'); try { ba.setPointerCapture(e.pointerId); } catch (er) {} setX(e.clientX); e.preventDefault(); });
        ba.addEventListener('pointermove', function (e) { if (drag) setX(e.clientX); });
        ['pointerup', 'pointercancel'].forEach(function (ev) { ba.addEventListener(ev, function () { drag = false; }); });
        ba.addEventListener('click', function (e) { e.stopPropagation(); });
        var sweep = function (t) { requestAnimationFrame(sweep); if (mine || paused || dd.classList.contains('dd-open')) return; ba.style.setProperty('--x', (50 + Math.sin((t - t0) / 1500) * 34).toFixed(1) + '%'); }; requestAnimationFrame(sweep); }
      mark(0); setInterval(function () { if (paused || held || document.hidden || dd.classList.contains('dd-open')) return; mark((k + 1) % stops.length); }, 3200);
    })();
    /* contents guide: a marker travels the route and each card lights in turn until someone takes over */
    (function () { var cards = $$('.ledger.lg2 li'), route = $('.lg-route'); if (!cards.length || !route) return; var n = -1, hold = false, seen = false, dots = $$('b', route);
      var lg = $('.ledger.lg2'); lg.addEventListener('pointerenter', function () { hold = true; cards.forEach(function (c) { c.classList.remove('on'); }); }); lg.addEventListener('pointerleave', function () { hold = false; });
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[0].isIntersecting; }, { threshold: 0.2 }).observe(lg); else seen = true;
      setInterval(function () { if (paused || hold || !seen || document.hidden) return; n = (n + 1) % cards.length; cards.forEach(function (c, i) { c.classList.toggle('on', i === n); }); dots.forEach(function (d, i) { d.classList.toggle('on', i === n); d.classList.toggle('done', i < n); }); route.style.setProperty('--rp', (n / (cards.length - 1)).toFixed(3)); }, 1500); })();
    var box = $('#sec-say'), sw = $('#sec-sweep'); if (!box) return;
    var S = [['digital-desk', '01', 'Digital Desk'], ['concept-lab', '02', 'Concept Lab'], ['content', '03', 'Content Studio'], ['brands', '04', 'Brands in Motion'], ['after-hours', '05', 'After Hours'], ['dna', '06', 'Marketing DNA'], ['contact', '07', 'Contact']];
    var now = '', hide = 0, sr = false;
    var check = function () {
      sr = false; var mid = window.innerHeight * 0.42, id = '';
      S.forEach(function (s) { var el = document.getElementById(s[0]); if (!el) return; var r = el.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) id = s[0]; });
      if (id === now) return; var first = now === '' && !id; now = id; if (!id || first) { box.classList.remove('on'); return; }
      var s = S.filter(function (x) { return x[0] === id; })[0], el = document.getElementById(id);
      $('b', box).textContent = s[1]; $('strong', box).textContent = s[2]; box.classList.add('on'); clearTimeout(hide); hide = setTimeout(function () { box.classList.remove('on'); }, 1900);
      if (!paused) { sw.classList.remove('go'); void sw.offsetWidth; sw.classList.add('go'); el.classList.remove('sec-arrive'); void el.offsetWidth; el.classList.add('sec-arrive'); setTimeout(function () { el.classList.remove('sec-arrive'); }, 1000); }
    };
    window.addEventListener('scroll', function () { if (!sr) { sr = true; requestAnimationFrame(check); } }, { passive: true });
  }

  function boot() {
    characters(); motionToggle(); loader();
    var navUpdate = nav();
    hero(); landing(); heroBackdrop(); digitalDesk(); wayfinding(); lab(); contentStudio(); wall(); social(navUpdate); dna(); contact(); cursor();
    (function () {   /* stage 5: the headline swaps between the technical version and the customer-friendly one */
      var box = $('#wx-swap'); if (!box) return; var line = $('.wx-line', box), tag = $('[data-wx-tag]', box), txt = $('[data-wx-text]', box), on = 0;
      var bodyEl = $('[data-wx-body]', box);
      var set = [['Before', 'Power Platform Solutions, Tailored for Your Business', 'We design and maintain Microsoft Power Platform applications that integrate with Microsoft 365 and Dynamics 365 \u2014 delivering Power Apps, Power Automate workflows, Power BI dashboards, Power Virtual Agents, and Power Pages that streamline operations and automate work.'],
        ['After', 'Operational Excellence, Enterprise Software Engineering & Automation Experts', 'From optimising supply chains and transforming business operations to building custom enterprise software and intelligent automations... we deliver end-to-end solutions that eliminate inefficiencies, connect your systems, and give your business the foundation to scale with confidence.']];
      $$('.wx-shot').forEach(function (s) { s.tabIndex = 0; s.setAttribute('role', 'button'); s.setAttribute('aria-label', 'View this screenshot full size');
        var openFull = function () { var im = $('img', s), o = document.createElement('div'); o.className = 'wx-full'; o.tabIndex = 0; o.innerHTML = '<span class="label">Close \u00d7</span><img src="' + im.src + '" alt="' + esc(im.alt) + '">'; var shut = function () { o.remove(); s.focus(); }; o.addEventListener('click', shut); o.addEventListener('keydown', function (e) { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); shut(); } }); document.body.appendChild(o); o.focus(); };
        s.addEventListener('click', openFull); s.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openFull(); } }); });
      setInterval(function () { if (paused || document.hidden) return; var r = box.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
        line.classList.add('out'); setTimeout(function () { on = 1 - on; tag.textContent = set[on][0]; txt.textContent = set[on][1]; bodyEl.textContent = set[on][2]; line.classList.toggle('after', on === 1); line.classList.remove('out'); }, 340); }, 5200);
    })();
    /* the custom cursor has to live inside whichever dialog is open, or it is hidden behind it */
    if ('MutationObserver' in window) $$('dialog').forEach(function (d) { new MutationObserver(function () { var c = $('#cursor'); if (!c) return; if (d.open) { if (c.parentNode !== d) d.appendChild(c); } else if (c.parentNode === d) { var o = $('dialog[open]'); (o || document.body).appendChild(c); } }).observe(d, { attributes: true, attributeFilter: ['open'] }); });
    kinetic(); cuts(); reveal(document);
    /* heading accents: after the headings are split into letters, mark the key phrase in each so it can carry colour and its own motion */
    (function () {
      var mark = function (sel, phrase, cls) {
        var el = $(sel); if (!el) return; var leaves = $$('.kc,.dl,.ki', el); if (!leaves.length) return;
        var txt = '', map = []; leaves.forEach(function (l, i) { var t = l.textContent.replace(/\s+/g, ''); for (var k = 0; k < t.length; k++) map.push(i); txt += t; });
        var p = phrase.replace(/\s+/g, ''), at = txt.toLowerCase().indexOf(p.toLowerCase()); if (at < 0) return;
        var first = map[at], last = map[at + p.length - 1]; el.classList.add('hm');
        for (var i = first; i <= last; i++) { cls.split(' ').forEach(function (c) { leaves[i].classList.add(c); }); leaves[i].style.setProperty('--j', i - first); }
      };
      mark('#dd-h', 'AI generated', 'hm-strike'); mark('#dd-h', 'human led.', 'hm-pink hm-under');
      mark('#cl-h', 'thinking', 'hm-pink');
      mark('#br-h', 'room.', 'hm-pink hm-glow');
      mark('#ah-h', '5pm.', 'hm-pink hm-tick');
      mark('#dna-h', 'marketing brain?', 'hm-pink hm-under');
    })();
    /* ---------- LIVING WORDS ----------
       The statements between sections are loose letters adrift in the band. Scrolling pulls them together: they fly in,
       scramble through other characters and lock into the sentence. Scroll back and they come apart again.
       Once assembled, letters shy away from the pointer. Section taglines type themselves; heading letters are magnetic. */
    (function () {
      if (reduce) return;
      var GL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#/&?', chaps = [];
      $$('.chap').forEach(function (c, ci) {
        var say = $('.chap-say', c); if (!say) return; var L = [], n = 0;
        $$('span', say).filter(function (s) { return s.parentNode === say; }).forEach(function (line) {
          var txt = (line.getAttribute('aria-label') || line.textContent).replace(/\s+/g, ' ').trim(); line.setAttribute('aria-label', txt); line.classList.remove('spell');
          line.innerHTML = txt.split(' ').map(function (w) { return '<span class="fw" aria-hidden="true">' + w.split('').map(function (ch) { return '<b class="fl">' + esc(ch) + '</b>'; }).join('') + '</span>'; }).join(' ');
        });
        $$('.fl', say).forEach(function (el) { var s = Math.sin((ci * 53 + n + 1) * 12.9898) * 43758.5453, r = s - Math.floor(s), r2 = (r * 7.13) % 1, r3 = (r * 13.7) % 1, r4 = (r * 29.3) % 1; L.push({ el: el, ch: el.textContent, rx: r - 0.5, ry: r2 - 0.5, rr: (r3 - 0.5) * 220, ph: r4 * 6.28, sp: 0.4 + r3 * 0.9, st: -1 }); n++; });
        c.classList.add('swarm'); chaps.push({ c: c, say: say, L: L, on: false, px: -9999, py: -9999 });
      });
      chaps.forEach(function (k) {
        k.c.addEventListener('pointermove', function (e) { k.px = e.clientX; k.py = e.clientY; }, { passive: true });
        k.c.addEventListener('pointerleave', function () { k.px = k.py = -9999; });
        if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { k.on = es[0].isIntersecting; if (k.on) measure(k); }).observe(k.c); else k.on = true;
      });
      var measure = function (k) { k.L.forEach(function (l) { l.el.style.width = ''; }); k.L.forEach(function (l) { l.w = l.el.offsetWidth; }); k.L.forEach(function (l) { l.el.style.width = l.w + 'px'; }); k.W = k.c.clientWidth; k.H = k.c.clientHeight; };
      window.addEventListener('resize', function () { chaps.forEach(function (k) { if (k.on) measure(k); }); });
      var tick = function (now) {
        requestAnimationFrame(tick); var t = now / 1000, vh = innerHeight;
        chaps.forEach(function (k) {
          if (!k.on) return; var r = k.c.getBoundingClientRect(), n = k.L.length;
          var p = paused ? 1 : Math.min(1, Math.max(0, (vh - r.top) / (vh * 0.42 + r.height * 0.5)));
          var sr = k.say.getBoundingClientRect(), near = k.px > -9000;
          k.L.forEach(function (l, i) {
            var e = Math.min(1, Math.max(0, p * 1.7 - (i / n) * 0.7)); e = e * e * (3 - 2 * e); var f = 1 - e, x = 0, y = 0, rot = 0;
            if (f > 0.001) { x = (l.rx * k.W * 0.9 + Math.sin(t * l.sp + l.ph) * 46) * f; y = (l.ry * k.H * 0.8 + Math.cos(t * l.sp * 0.8 + l.ph) * 34) * f; rot = l.rr * f; }
            else if (near) { var b = l.el.getBoundingClientRect(), dx = b.left + b.width / 2 - k.px, dy = b.top + b.height / 2 - k.py, d = Math.sqrt(dx * dx + dy * dy); if (d < 130 && d > 0.1) { var m = (130 - d) * 0.45; x = dx / d * m; y = dy / d * m; rot = dx * 0.12; } }
            l.el.style.transform = (x || y || rot) ? 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) rotate(' + rot.toFixed(1) + 'deg)' : '';
            l.el.style.opacity = (0.22 + 0.78 * e).toFixed(2);
            var st = e >= 0.999 ? 2 : e > 0.55 ? 1 : 0;   /* 1 = scrambling on the way in */
            if (st === 1) { if (((now / 70) | 0) % 2 === i % 2) l.el.textContent = GL.charAt((Math.random() * GL.length) | 0); l.el.classList.add('scr'); }
            else if (l.st === 1 || l.el.textContent !== l.ch) { l.el.textContent = l.ch; l.el.classList.remove('scr'); }
            l.st = st;
          });
        });
      };
      requestAnimationFrame(tick);
      /* taglines type themselves as each section arrives */
      $$('.sec-no .anchor').forEach(function (a) {
        var txt = a.textContent; a.setAttribute('aria-label', txt); a.textContent = ''; a.classList.add('ty');
        var go = function () { var i = 0, iv = setInterval(function () { if (paused) i = txt.length; a.textContent = txt.slice(0, ++i); if (i >= txt.length) { clearInterval(iv); a.classList.add('done'); } }, 42); };
        if ('IntersectionObserver' in window) { var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); setTimeout(go, 350); } }, { threshold: 0.6 }); io.observe(a); } else a.textContent = txt;
      });
      /* magnetic headings: letters lean away from the pointer and spring back */
      if (finePointer) $$('#dd-h,#br-h,#ah-h,#dna-h,#ct-h').forEach(function (h) {
        var lv = $$('.kc,.dl,.ki', h).filter(function (x) { return !x.closest('.spot-lit'); }); if (!lv.length) return; h.classList.add('mag');
        h.addEventListener('pointermove', function (e) { lv.forEach(function (l) { var b = l.getBoundingClientRect(), dx = b.left + b.width / 2 - e.clientX, dy = b.top + b.height / 2 - e.clientY, d = Math.sqrt(dx * dx + dy * dy); if (d < 150 && d > 0.1) { var m = (150 - d) * 0.3; l.style.translate = (dx / d * m).toFixed(1) + 'px ' + (dy / d * m).toFixed(1) + 'px'; l.style.rotate = (dx * 0.1).toFixed(1) + 'deg'; } else if (l.style.translate) { l.style.translate = ''; l.style.rotate = ''; } }); }, { passive: true });
        h.addEventListener('pointerleave', function () { lv.forEach(function (l) { l.style.translate = ''; l.style.rotate = ''; }); });
      });
    })();
    /* Living Words in the hero: "Marketing Portfolio." arrives as letters adrift that find each other; scrolling away sets them adrift again */
    (function () {
      var hero = $('#top'), name = $('#hero-name'); if (!hero || !name) return; var els = $$('.ht-big .ch', name); if (!els.length) return;
      var GL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#/&?', L = els.map(function (el, i) { var s = Math.sin((i + 3) * 12.9898) * 43758.5453, r = s - Math.floor(s), r2 = (r * 7.13) % 1, r3 = (r * 13.7) % 1, r4 = (r * 29.3) % 1; return { el: el, ch: el.textContent, dot: el.classList.contains('dot'), rx: r - 0.5, ry: r2 - 0.5, rr: (r3 - 0.5) * 200, ph: r4 * 6.28, sp: 0.5 + r3, st: -1 }; });
      var t0 = 0, px = -9999, py = -9999, W = 0, H = 0, n = L.length;
      var measure = function () { L.forEach(function (l) { l.el.textContent = l.ch; l.el.style.width = ''; }); L.forEach(function (l) { l.w = l.el.offsetWidth; }); L.forEach(function (l) { if (l.w) l.el.style.width = l.w + 'px'; }); var r = name.getBoundingClientRect(); W = Math.max(320, r.width * 1.5); H = hero.clientHeight * 0.7; };
      hero.classList.add('hl'); measure(); window.addEventListener('resize', measure); if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
      hero.addEventListener('pointermove', function (e) { px = e.clientX; py = e.clientY; }, { passive: true }); hero.addEventListener('pointerleave', function () { px = py = -9999; });
      var tick = function (now) {
        requestAnimationFrame(tick); if (window.scrollY > hero.offsetHeight) return;
        if (!t0) { if (!hero.classList.contains('ready')) return; t0 = now + 250; }
        var t = now / 1000, a = paused ? 1 : Math.min(1, Math.max(0, (now - t0) / 2000)), s = paused ? 1 : 1 - Math.min(1, Math.max(0, (window.scrollY - 30) / (hero.offsetHeight * 0.5))), p = Math.min(a, s);
        L.forEach(function (l, i) {
          var e = Math.min(1, Math.max(0, p * 1.7 - (i / n) * 0.7)); e = e * e * (3 - 2 * e); var f = 1 - e, x = 0, y = 0, rot = 0;
          if (f > 0.001) { x = (l.rx * W + Math.sin(t * l.sp + l.ph) * 40) * f; y = (l.ry * H + Math.cos(t * l.sp * 0.8 + l.ph) * 30) * f; rot = l.rr * f; }
          else if (px > -9000) { var b = l.el.getBoundingClientRect(), dx = b.left + b.width / 2 - px, dy = b.top + b.height / 2 - py, d = Math.sqrt(dx * dx + dy * dy); if (d < 140 && d > 0.1) { var m = (140 - d) * 0.4; x = dx / d * m; y = dy / d * m; rot = dx * 0.1; } }
          l.el.style.transform = (x || y || rot) ? 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) rotate(' + rot.toFixed(1) + 'deg)' : 'none';
          l.el.style.opacity = (0.2 + 0.8 * e).toFixed(2);
          var st = e >= 0.999 ? 2 : e > 0.55 ? 1 : 0;
          if (st === 1 && !l.dot) { if (((now / 70) | 0) % 2 === i % 2) l.el.textContent = GL.charAt((Math.random() * GL.length) | 0); l.el.classList.add('scr'); }
          else if (l.st === 1 || l.el.textContent !== l.ch) { l.el.textContent = l.ch; l.el.classList.remove('scr'); }
          if (st === 2 && l.st !== 2) l.el.style.width = ''; else if (st !== 2 && l.st === 2 && l.w) l.el.style.width = l.w + 'px';   /* settled letters keep their natural spacing */
          l.st = st;
        });
      };
      requestAnimationFrame(tick);
    })();
    /* hero name as magazine cut-out letters with sparkles, and a marketing-studio backdrop of drifting line icons */
    (function () {
      var nm = $('.hero .ht-name'), hero = $('#top'); if (!nm || !hero) return;
      var txt = nm.textContent.trim(), k = 0;
      nm.innerHTML = txt.split(' ').map(function (w) { return '<span class="nw">' + w.split('').map(function (ch) { var i = k++; return '<b class="nc c' + (i * 7 % 6) + '" style="--r:' + (((i * 37) % 9) - 4) + 'deg;--i:' + i + '">' + esc(ch) + '</b>'; }).join('') + '</span>'; }).join(' ') + '<i class="sp s1">✦︎</i><i class="sp s2">✦︎</i><i class="sp s3">✧︎</i>';
      nm.classList.add('cut');
      var IC0 = { mega: '<svg viewBox="0 0 48 48"><path d="M8 20v8h7l15 9V11l-15 9H8zM35 18c2 2 2 10 0 12M15 28l3 10h5l-3-10"/></svg>', bars: '<svg viewBox="0 0 48 48"><path d="M8 40h32M13 40V26M23 40V14M33 40V20"/><path d="M11 18l10-9 8 6 9-9M38 6h-6M38 6v6"/></svg>', chat: '<svg viewBox="0 0 48 48"><path d="M8 10h32v22H22l-9 8v-8H8z"/><path d="M16 18h16M16 24h10"/></svg>', play: '<svg viewBox="0 0 48 48"><rect x="6" y="10" width="36" height="28" rx="6"/><path d="M21 18l9 6-9 6z"/></svg>', cur: '<svg viewBox="0 0 48 48"><path d="M12 6l22 20-10 1 6 13-5 2-6-13-7 7z"/></svg>', tgt: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="17"/><circle cx="24" cy="24" r="9"/><circle cx="24" cy="24" r="2.4"/></svg>' };
      var lay = document.createElement('div'); lay.className = 'hero-mk'; lay.setAttribute('aria-hidden', 'true');
      lay.innerHTML = '<i class="mk-grain"></i><i class="mk-edge label">Marketing in motion \u00b7 Johannesburg</i><i class="mk-crop tl"></i><i class="mk-crop tr"></i><i class="mk-crop bl"></i><i class="mk-crop br"></i><i class="mk-bar"><b></b><b></b><b></b><b></b><b></b></i>';
      hero.insertBefore(lay, hero.firstChild);
      /* the intro line: key words get a highlighter stroke, one after another */
      var pos = $('.hero-pos', hero);
      if (pos) { var t = pos.textContent, n = 0; ['digital', 'strategy', 'content', 'brand experiences'].forEach(function (w) { t = t.replace(w, '\u0001' + w + '\u0002'); }); pos.setAttribute('aria-label', pos.textContent); pos.innerHTML = esc(t).replace(/\u0001/g, function () { return '<mark class="hi" style="--i:' + (n++) + '">'; }).replace(/\u0002/g, '</mark>'); pos.classList.add('hp2'); }
      /* the study line becomes a small ladder of the three marketing qualifications listed in the CV section */
      var info = $('.hero-info p.hl-label', hero), ED = RM.cv && RM.cv.education;
      if (info && ED && ED.length >= 3) { var steps = ED.slice(0, 3).reverse(); info.setAttribute('aria-label', info.textContent.trim()); info.classList.add('hq');
        info.innerHTML = steps.map(function (e, i) { var yr = (e[2].match(/\d{4}/) || [''])[0], live = /present/i.test(e[2]); return '<span class="hq-s' + (live ? ' live' : '') + '" style="--i:' + i + '"><i></i><b>' + esc(e[0].replace(' in Marketing', '')) + '</b><em>' + yr + (live ? ' · now' : '') + '</em></span>'; }).join('') + '<span class="hq-u">in Marketing · ' + esc(steps[2][1]) + '</span>'; }
      var fl = $('.hero-flourish', hero); if (fl) fl.classList.add('stamp');
    })();
    /* ---------- FINAL REFINEMENT: story-state systems ---------- */
    (function () {
      var once = function (el, fn, th) { if (!el) return; if (!('IntersectionObserver' in window)) { fn(); return; } var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); fn(); } }, { threshold: th || 0.4 }); io.observe(el); };
      $$('[data-once]').forEach(function (el) { once(el, function () { el.classList.add('in'); }); });
      var gest = function (slot, clip) { var c = cycles[slot], m = c && c.media; if (m && m.clip && !paused) m.clip(clip, true); };

      /* HERO / Behind the idea: one hidden collage, revealed through a soft aperture that follows the pointer */
      var hero = $('#top'), mk = $('.hero-mk');
      if (hero && mk) {
        var base = document.createElement('i'), rev = document.createElement('i'); base.className = 'hm-base'; rev.className = 'hm-rev'; mk.insertBefore(rev, mk.firstChild); mk.insertBefore(base, mk.firstChild);
        var hint = null, used = false; try { used = sessionStorage.getItem('rm-mask') === '1'; } catch (e) {}
        if (finePointer && !used) { hint = document.createElement('p'); hint.className = 'hm-hint'; hint.textContent = 'Move to reveal ↗︎'; hero.appendChild(hint); }
        var tx = 0, ty = 0, x = 0, y = 0, r = 0, tr = 0, big = false, live = false, raf = 0, cta = $('.hero-cta', hero);
        var step = function () { raf = 0; x += (tx - x) * 0.22; y += (ty - y) * 0.22; r += (tr - r) * (tr > r ? 0.09 : 0.12); rev.style.setProperty('--hx', x.toFixed(1) + 'px'); rev.style.setProperty('--hy', y.toFixed(1) + 'px'); rev.style.setProperty('--hr', r.toFixed(1) + 'px'); if (!paused && (Math.abs(tx - x) > 0.4 || Math.abs(ty - y) > 0.4 || Math.abs(tr - r) > 0.4)) raf = requestAnimationFrame(step); };
        var kick = function () { if (!raf) raf = requestAnimationFrame(step); };
        var size = function () { tr = !live ? 0 : big ? Math.min(325, innerWidth * 0.36) : 165; };
        hero.addEventListener('pointermove', function (e) { if (e.pointerType === 'touch') return; var b = hero.getBoundingClientRect(); tx = e.clientX - b.left; ty = e.clientY - b.top; if (!live) { live = true; x = tx; y = ty; } size(); kick();
          if (hint && !used) { used = true; setTimeout(function () { hint.classList.add('gone'); }, 1400); try { sessionStorage.setItem('rm-mask', '1'); } catch (e2) {} } }, { passive: true });
        hero.addEventListener('pointerleave', function () { live = false; size(); kick(); });
        if (cta) { var grow = function (v) { big = v; if (v && !live) { var b = hero.getBoundingClientRect(), c = cta.getBoundingClientRect(); tx = x = c.left - b.left + c.width / 2; ty = y = c.top - b.top + c.height / 2; live = true; cta._k = 1; } else if (!v && cta._k) { cta._k = 0; live = false; } size(); kick(); };
          cta.addEventListener('mouseenter', function () { grow(true); }); cta.addEventListener('mouseleave', function () { big = false; size(); kick(); }); cta.addEventListener('focus', function () { grow(true); }); cta.addEventListener('blur', function () { grow(false); }); }
      }

      /* EDITORIAL THESIS: one keyword is active at a time as the band scrolls through; the figure gestures once per keyword */
      var th = $('.inter-words.thesis');
      if (th) { var ln = $$('.tz', th), G = ['Think', 'Point', 'Smile', 'Welcome'], sec = th.closest('.interlude'), cur = -1, q = false, lastUser = 0, seen = false;
        var setK = function (k) { if (k === cur) return; cur = k; ln.forEach(function (l, i) { l.classList.toggle('on', i === k); }); if (sec) sec.dataset.k = k; var b = th.getBoundingClientRect(); if (b.top < innerHeight && b.bottom > 0) gest('reneilwe_editorial', G[k]); };
        var run = function () { q = false; var b = th.getBoundingClientRect(), vh = innerHeight; if (b.top > vh || b.bottom < 0) return; var p = Math.min(0.999, Math.max(0, (vh * 0.78 - b.top) / (vh * 0.5 + b.height))); lastUser = Date.now(); setK(paused ? (cur < 0 ? 0 : cur) : Math.floor(p * 4)); };
        window.addEventListener('scroll', function () { if (!q) { q = true; requestAnimationFrame(run); } }, { passive: true });
        /* each line is also a control; left alone, the band keeps cycling so it is never still */
        ln.forEach(function (l, i) { l.style.cursor = 'pointer'; var pick = function () { lastUser = Date.now() + 2500; setK(i); }; l.addEventListener('click', pick); if (finePointer) l.addEventListener('pointerenter', pick); });
        if (sec && 'IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[0].isIntersecting; }, { threshold: 0.3 }).observe(sec); else seen = true;
        setInterval(function () { if (paused || !seen || document.hidden || Date.now() - lastUser < 2400) return; setK((cur + 1) % 4); }, 2600);
        setK(0); }

      /* AFTER HOURS: gravity tag pile. Drops once, stays where it lands, can be dragged or nudged with arrow keys. */
      var gv = $('#grav');
      if (gv) { var tags = $$('button', gv), B = [], W = 0, H = 0, on = false, drag = null, gh = $('.grav-hint'), settled = 0;
        var lay = function () { W = gv.clientWidth; H = gv.clientHeight; };
        var start = function () { lay(); tags.forEach(function (t, i) { var w = t.offsetWidth, h = t.offsetHeight; B.push({ el: t, w: w, h: h, x: 20 + ((i * 137) % Math.max(40, W - w - 40)), y: -h - i * 46, vx: (i % 2 ? 1 : -1) * 0.6, vy: 0, r: ((i * 53) % 17) - 8 }); t.classList.add('live'); }); on = true; requestAnimationFrame(tick); };
        var tick = function () { if (!on) return; requestAnimationFrame(tick); if (paused) return; var moving = 0;
          B.forEach(function (b) { if (b === drag) return; b.vy += 0.55; b.vx *= 0.985; b.x += b.vx; b.y += b.vy;
            if (b.y + b.h > H) { b.y = H - b.h; b.vy *= -0.18; b.vx *= 0.8; if (Math.abs(b.vy) < 0.7) b.vy = 0; } if (b.x < 0) { b.x = 0; b.vx *= -0.3; } if (b.x + b.w > W) { b.x = W - b.w; b.vx *= -0.3; } });
          for (var n = 0; n < 2; n++) for (var i = 0; i < B.length; i++) for (var j = i + 1; j < B.length; j++) { var a = B[i], c = B[j], ox = Math.min(a.x + a.w, c.x + c.w) - Math.max(a.x, c.x), oy = Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y); if (ox <= 0 || oy <= 0) continue;
            var af = a === drag ? 0 : c === drag ? 1 : 0.5, cf = 1 - af; if (oy < ox) { var d = a.y < c.y ? -1 : 1; a.y += d * oy * af; c.y -= d * oy * cf; var t2 = (a.vy + c.vy) / 2 * 0.3; a.vy = c.vy = t2; } else { var e = a.x < c.x ? -1 : 1; a.x += e * ox * af; c.x -= e * ox * cf; a.vx = e * 0.4; c.vx = -e * 0.4; } }
          B.forEach(function (b) { if (b.y + b.h > H) b.y = H - b.h; b.x = Math.max(0, Math.min(W - b.w, b.x)); moving += Math.abs(b.vx) + Math.abs(b.vy); b.el.style.transform = 'translate(' + b.x.toFixed(1) + 'px,' + b.y.toFixed(1) + 'px) rotate(' + b.r + 'deg)'; });
          if (!drag && moving < 0.6) { if (++settled > 50) on = false; } else settled = 0; };
        var wake = function () { settled = 0; if (!on) { on = true; requestAnimationFrame(tick); } };
        tags.forEach(function (t, i) {
          t.addEventListener('pointerdown', function (e) { var b = B[i]; if (!b) return; drag = b; b._ox = e.clientX - b.x; b._oy = e.clientY - b.y; b._lx = e.clientX; b._ly = e.clientY; t.setPointerCapture(e.pointerId); t.classList.add('held'); wake(); if (gh) gh.classList.add('gone'); });
          t.addEventListener('pointermove', function (e) { var b = B[i]; if (drag !== b) return; b.vx = (e.clientX - b._lx) * 0.6; b.vy = (e.clientY - b._ly) * 0.6; b._lx = e.clientX; b._ly = e.clientY; b.x = e.clientX - b._ox; b.y = Math.min(H - b.h, e.clientY - b._oy); });
          var up = function () { if (drag === B[i]) { drag = null; t.classList.remove('held'); wake(); } }; t.addEventListener('pointerup', up); t.addEventListener('pointercancel', up);
          t.addEventListener('keydown', function (e) { var b = B[i], k = { ArrowLeft: [-9, 0], ArrowRight: [9, 0], ArrowUp: [0, -14] }[e.key]; if (!b || !k) return; e.preventDefault(); b.vx += k[0]; b.vy += k[1]; wake(); if (gh) gh.classList.add('gone'); }); });
        window.addEventListener('resize', function () { lay(); wake(); });
        once(gv, function () { start(); gest('reneilwe_social', 'Present'); }, 0.35); }

      /* CONTACT: the eyes on the main button follow the pointer a little, and look at the arrow on keyboard focus */
      var ey = $('.ct-primary .eyes');
      if (ey) {
        var ct = $('#contact'), look = function (dx, dy) { ey.style.setProperty('--ex', dx.toFixed(1)); ey.style.setProperty('--ey', dy.toFixed(1)); }, inView = false, lastMove = 0, said = -1;
        var say = document.createElement('span'); say.className = 'ct-eye-say'; say.setAttribute('aria-hidden', 'true'); var act = ey.closest('.ct-actions') || ey.parentNode.parentNode; act.parentNode.insertBefore(say, act.nextSibling);
        var LINES = ['I can see you.', 'The button is right here.', 'Still not emailing her?', 'She replies fast. Just saying.'];
        window.addEventListener('pointermove', function (e) { if (paused || !inView) return; lastMove = Date.now(); var b = ey.getBoundingClientRect(), dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2), d = Math.sqrt(dx * dx + dy * dy) || 1, m = Math.min(4, d / 40); look(dx / d * m, dy / d * m); }, { passive: true });
        if (ct && 'IntersectionObserver' in window) new IntersectionObserver(function (es) { inView = es[0].isIntersecting; if (!inView) { say.classList.remove('on'); said = -1; } }, { threshold: 0.3 }).observe(ct); else inView = true;
        /* no pointer (touch) or an idle one: the eyes wander on their own; every few seconds she says something */
        var t0 = 0; setInterval(function () { if (paused || !inView) return; t0 += 1; if (Date.now() - lastMove > 2500) { var a = t0 * 0.9; look(Math.cos(a) * 3.2, Math.sin(a * 1.7) * 2); } if (t0 % 5 === 4) { said = (said + 1) % LINES.length; say.classList.remove('on'); setTimeout(function () { say.textContent = LINES[said]; say.classList.add('on'); }, 350); } }, 900);
        var cp = ey.parentNode; cp.addEventListener('focus', function () { look(-4, 0); }); cp.addEventListener('click', function () { say.textContent = 'Good choice.'; say.classList.add('on'); });
      }
    })();
    /* heading motifs: a small moving illustration beside each heading that belongs to its section. Decorative, hidden from screen readers. */
    (function () {
      var add = function (sel, html, cls) { var h = $(sel); if (!h) return; var s = document.createElement('span'); s.className = 'hx ' + cls; s.setAttribute('aria-hidden', 'true'); s.innerHTML = html; h.appendChild(s); h.classList.add('has-hx'); };
      /* 04 In the room: two stage lights sweep behind the words, and a sound-level meter beats beside them */
      add('#br-h', '<i></i><i></i>', 'hx-beams');
      /* 05 After Hours: a clock that races round, with likes rising off it */
      void ('#ah-h', '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" fill="none" stroke="currentColor" stroke-width="3"/><path class="hh" d="M24 24V13" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/><path class="mh" d="M24 24V8" stroke="#E94B87" stroke-width="2.6" stroke-linecap="round"/><circle cx="24" cy="24" r="2.6" fill="#E94B87"/></svg><b>\u2665\uFE0E</b><b>\u2665\uFE0E</b><b>\u2665\uFE0E</b>', 'hx-clock');
      /* 06 Marketing DNA: five connected points, one per capability, firing in turn */
      void ('#dna-h', '<svg viewBox="0 0 64 48"><g fill="none" stroke="currentColor" stroke-width="1.4" opacity=".45"><path d="M32 24L10 10M32 24L54 9M32 24L8 38M32 24L56 37M32 24L32 44"/></g><circle class="c0" cx="32" cy="24" r="6"/><circle class="n n1" cx="10" cy="10" r="4"/><circle class="n n2" cx="54" cy="9" r="4"/><circle class="n n3" cx="56" cy="37" r="4"/><circle class="n n4" cx="32" cy="44" r="4"/><circle class="n n5" cx="8" cy="38" r="4"/></svg>', 'hx-net');
      /* 07 Contact: a message on its way */
      var tk = null; if (tk) { var s = document.createElement('span'); s.className = 'hx hx-chat'; s.setAttribute('aria-hidden', 'true'); s.innerHTML = '<i></i><i></i><i></i>'; tk.appendChild(s); }
      /* 01 Digital Desk: "AI generated" keeps glitching into code under its strike-through */
      var gl = $$('#dd-h .hm-strike');
      if (gl.length) { var gOn = false, GC = '01#/<>_%'; if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { gOn = es[0].isIntersecting; }).observe($('#dd-h')); else gOn = true;
        setInterval(function () { if (!gOn || paused) return; var l = gl[(Math.random() * gl.length) | 0]; if (l._g || !l.textContent.trim()) return; l._g = 1; var o = l.textContent; l.style.width = l.offsetWidth + 'px'; l.style.textAlign = 'center'; l.textContent = GC.charAt((Math.random() * GC.length) | 0); setTimeout(function () { l.textContent = o; l._g = 0; }, 110); }, 240); }
    })();
    /* scroll-told headings: each heading assembles as you scroll toward its section, in a way that tells that section's story */
    (function () {
      if (reduce) return;
      var hs = ['#br-h', '#ah-h', '#dna-h'].map(function (s) { return $(s); }).filter(Boolean); if (!hs.length) return;
      hs.forEach(function (h, hi) {
        var lv = $$('.kc,.dl,.ki', h); h.classList.add('sx'); h.style.setProperty('--n', lv.length);
        lv.forEach(function (l, i) { var a = Math.sin((hi * 31 + i + 1) * 12.9898) * 43758.5453, r = a - Math.floor(a), r2 = (r * 7.13) % 1, r3 = (r * 13.7) % 1; l.style.setProperty('--i', i); l.style.setProperty('--rx', Math.round((r - 0.5) * 520)); l.style.setProperty('--ry', Math.round((r2 - 0.5) * 300)); l.style.setProperty('--rr', Math.round((r3 - 0.5) * 120)); });
      });
      var q = false, run = function () { q = false; var vh = innerHeight; hs.forEach(function (h) { var p = paused ? 1 : Math.min(1, Math.max(0, (vh * 0.98 - h.getBoundingClientRect().top) / (vh * 0.5))); p = 1 - Math.pow(1 - p, 2); h.style.setProperty('--p', p.toFixed(3)); h.classList.toggle('sx-done', p > 0.995); }); };
      window.addEventListener('scroll', function () { if (!q) { q = true; requestAnimationFrame(run); } }, { passive: true }); window.addEventListener('resize', run); setInterval(run, 800); run();
    })();
    $('#case').addEventListener('cancel', function (e) { e.preventDefault(); var c = $('#case'); if (c._lbClose) c._lbClose(); else closeCase(); });
  }
  /* Soft scroll reveal for the main block of each section. One-shot, no scroll-jacking; classes are removed afterwards so nothing stays transformed. */
  function softReveal() {
    if (!('IntersectionObserver' in window)) return;
    var els = [].slice.call(document.querySelectorAll('#ddw, #lab, .cn, #wall, .wall-foot, .dest, .ah-cta, .dna, #recruiter, .ct-grid, .lg-head, .ledger.lg2'));
    var done = function (e) { e.classList.remove('fxr', 'fxr-on'); };
    var io = new IntersectionObserver(function (es) { es.forEach(function (x) { if (!x.isIntersecting) return; var e = x.target; io.unobserve(e); e.classList.add('fxr-on'); setTimeout(function () { done(e); }, 900); }); }, { rootMargin: '0px 0px -8% 0px', threshold: 0.04 });
    els.forEach(function (e) { var r = e.getBoundingClientRect(); if (r.top < window.innerHeight * 0.95) return; e.classList.add('fxr'); io.observe(e); });
    setTimeout(function () { els.forEach(function (e) { if (e.classList.contains('fxr') && e.getBoundingClientRect().top < window.innerHeight) { io.unobserve(e); e.classList.add('fxr-on'); setTimeout(function () { done(e); }, 900); } }); }, 2500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { boot(); softReveal(); }); else { boot(); softReveal(); }
})();
