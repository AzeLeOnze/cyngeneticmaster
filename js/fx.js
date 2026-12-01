/* CyngeneticMaster — effets (particules, rayons, hélice de lumière) et ouverture animée des enveloppes. */
(function (CM) {
  'use strict';
  const $ = CM.$, A = CM.Art, G = CM.G, S = CM.Snd;
  const FX = CM.FX = {};

  function calm() { return (G.settings().calm) || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function fast() { return !!G.settings().fast; }
  FX.calm = calm;
  // une animation Web qui se termine même si l'onglet est caché (les animations s'y figent)
  function anim(el, kf, opt) {
    let a = null;
    try { a = el.animate(kf, opt); } catch (e) { return Promise.resolve(); }
    return Promise.race([a.finished.catch(function () {}), CM.wait((opt.duration || 300) + (opt.delay || 0) + 150)]).then(function () { return a; });
  }
  FX.anim = anim;
  function hexRgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(function (x) { return x + x; }).join(''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }

  /* ---------- moteur de particules ---------- */
  let cvB = null, cvF = null, cxB = null, cxF = null, W = 0, H = 0, dpr = 1, raf = 0, last = 0;
  let parts = [], rays = null, helices = [];
  function resize() {
    if (!cvB) return;
    W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
    [cvB, cvF].forEach(function (c) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); });
    cxB.setTransform(dpr, 0, 0, dpr, 0, 0); cxF.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  FX.attach = function (back, front) {
    cvB = back; cvF = front; cxB = back.getContext('2d'); cxF = front.getContext('2d');
    parts = []; rays = null; helices = [];
    resize();
    addEventListener('resize', resize);
    last = performance.now();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
  };
  FX.detach = function () { cancelAnimationFrame(raf); removeEventListener('resize', resize); cvB = cvF = null; parts = []; rays = null; helices = []; };
  function loop(t) {
    const dt = Math.min(0.05, (t - last) / 1000); last = t;
    step(dt); draw();
    if (cvB) raf = requestAnimationFrame(loop);
  }
  function step(dt) {
    parts.forEach(function (p) {
      p.life -= dt;
      p.vy += (p.g || 0) * dt;
      p.vx *= p.drag || 1; p.vy *= p.drag || 1;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.rot = (p.rot || 0) + (p.vr || 0) * dt;
    });
    parts = parts.filter(function (p) { return p.life > 0; });
    if (rays) { rays.t += dt; rays.a += (rays.target - rays.a) * Math.min(1, dt * 4); rays.rot += dt * 0.35; if (rays.target === 0 && rays.a < 0.01) rays = null; }
    helices.forEach(function (h) { h.t += dt; });
    helices = helices.filter(function (h) { return h.t < h.dur; });
  }
  function draw() {
    if (!cxB) return;
    cxB.clearRect(0, 0, W, H); cxF.clearRect(0, 0, W, H);
    if (rays) {
      const c = cxB, R = Math.hypot(W, H);
      c.save(); c.translate(rays.x, rays.y); c.rotate(rays.rot);
      for (let i = 0; i < rays.n; i++) {
        c.rotate(Math.PI * 2 / rays.n);
        const g = c.createLinearGradient(0, 0, R * 0.7, 0);
        g.addColorStop(0, rgba(rays.c, 0.45 * rays.a)); g.addColorStop(1, rgba(rays.c, 0));
        c.fillStyle = g;
        c.beginPath(); c.moveTo(0, 0); c.lineTo(R, -R * 0.07); c.lineTo(R, R * 0.07); c.closePath(); c.fill();
      }
      c.restore();
      const g2 = cxB.createRadialGradient(rays.x, rays.y, 0, rays.x, rays.y, 260);
      g2.addColorStop(0, rgba(rays.c, 0.5 * rays.a)); g2.addColorStop(1, rgba(rays.c, 0));
      cxB.fillStyle = g2; cxB.fillRect(0, 0, W, H);
    }
    helices.forEach(function (h) {
      const c = h.front ? cxF : cxB, k = h.t / h.dur;
      const top = h.y - h.len * Math.min(1, k * 2.2);
      for (let i = 0; i < 34; i++) {
        const yy = h.y - i * (h.y - top) / 34;
        const ph = i * 0.42 - h.t * 9;
        const fade = (1 - k) * (1 - i / 40);
        [0, Math.PI].forEach(function (o, s) {
          const x = h.x + Math.sin(ph + o) * h.r * (1 - i / 60);
          const z = Math.cos(ph + o);
          c.fillStyle = rgba(s ? [0, 168, 255] : [116, 230, 0], Math.max(0, fade * (0.55 + 0.45 * z)));
          c.beginPath(); c.arc(x, yy, 3 + z * 1.4, 0, Math.PI * 2); c.fill();
        });
        if (i % 3 === 0) {
          c.strokeStyle = rgba([255, 255, 255], Math.max(0, fade * 0.35)); c.lineWidth = 1;
          c.beginPath(); c.moveTo(h.x + Math.sin(ph) * h.r * (1 - i / 60), yy); c.lineTo(h.x + Math.sin(ph + Math.PI) * h.r * (1 - i / 60), yy); c.stroke();
        }
      }
    });
    parts.forEach(function (p) {
      const c = p.back ? cxB : cxF, a = Math.max(0, Math.min(1, p.life / p.max * 1.4));
      if (p.k === 'spark') {
        c.strokeStyle = rgba(p.c, a); c.lineWidth = p.w || 2; c.lineCap = 'round';
        c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04); c.stroke();
      } else if (p.k === 'dot') {
        const tw = p.tw ? 0.5 + 0.5 * Math.sin(p.life * 18 + p.x) : 1;
        c.fillStyle = rgba(p.c, a * tw); c.beginPath(); c.arc(p.x, p.y, p.r, 0, Math.PI * 2); c.fill();
      } else if (p.k === 'conf') {
        c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = rgba(p.c, a);
        c.fillRect(-p.r, -p.r * 0.45, p.r * 2, p.r * 0.9 * Math.abs(Math.cos(p.rot * 1.7))); c.restore();
      } else if (p.k === 'ring') {
        const k = 1 - p.life / p.max;
        c.strokeStyle = rgba(p.c, (1 - k) * 0.8); c.lineWidth = p.w * (1 - k) + 0.5;
        c.beginPath(); c.arc(p.x, p.y, p.r0 + k * p.r1, 0, Math.PI * 2); c.stroke();
      } else if (p.k === 'chip') {
        c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = rgba(p.c, a);
        c.beginPath(); c.moveTo(-p.r, -p.r * 0.6); c.lineTo(p.r, -p.r * 0.2); c.lineTo(p.r * 0.2, p.r * 0.8); c.closePath(); c.fill(); c.restore();
      }
    });
  }
  const lim = function (n) { return calm() ? Math.ceil(n / 4) : n; };
  FX.sparks = function (x, y, hex, n, power, front) {
    const c = hexRgb(hex);
    for (let i = 0; i < lim(n); i++) {
      const a = Math.random() * Math.PI * 2, v = power * (0.35 + Math.random() * 0.8);
      parts.push({ k: 'spark', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 420, drag: 0.985, c: c, life: 0.5 + Math.random() * 0.6, max: 1, w: 1.5 + Math.random() * 2, back: !front });
    }
  };
  FX.glitter = function (x, y, n, spread, hexes) {
    for (let i = 0; i < lim(n); i++) {
      const c = hexRgb(hexes[i % hexes.length]);
      parts.push({ k: 'dot', tw: 1, x: x + (Math.random() - 0.5) * spread, y: y + (Math.random() - 0.5) * spread * 1.3, vx: (Math.random() - 0.5) * 40, vy: -20 - Math.random() * 50, g: 10, c: c, r: 1 + Math.random() * 2.2, life: 0.8 + Math.random() * 1.2, max: 2 });
    }
  };
  FX.confetti = function (x, y, n) {
    const cols = ['#74e600', '#00a8ff', '#ffd23a', '#ff5a7a', '#ffffff', '#c9853a'];
    for (let i = 0; i < lim(n); i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, v = 380 + Math.random() * 520;
      parts.push({ k: 'conf', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 620, drag: 0.982, vr: (Math.random() - 0.5) * 14, c: hexRgb(cols[i % cols.length]), r: 4 + Math.random() * 4, life: 1.8 + Math.random() * 1.2, max: 3 });
    }
  };
  FX.chips = function (x, y, hex, n) {
    for (let i = 0; i < lim(n); i++) {
      const a = Math.random() * Math.PI * 2, v = 160 + Math.random() * 260;
      parts.push({ k: 'chip', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, g: 900, drag: 0.99, vr: (Math.random() - 0.5) * 16, c: hexRgb(hex), r: 3 + Math.random() * 5, life: 1 + Math.random() * 0.5, max: 1.5 });
    }
  };
  FX.ring = function (x, y, hex, r1, w, life, front) { parts.push({ k: 'ring', x: x, y: y, c: hexRgb(hex), r0: 10, r1: r1, w: w || 6, life: life || 0.7, max: life || 0.7, back: !front }); };
  FX.rays = function (x, y, hex, n) { rays = { x: x, y: y, c: hexRgb(hex), n: n || 14, a: 0, target: 1, rot: 0, t: 0 }; };
  FX.raysOff = function () { if (rays) rays.target = 0; };
  FX.helix = function (x, y, len, r, dur, front) { if (!calm()) helices.push({ x: x, y: y, len: len, r: r || 26, dur: dur || 1.4, t: 0, front: !!front }); };

  /* ---------- ouverture d'une enveloppe ---------- */
  const O = CM.Open = { busy: false };
  let ov = null, res = null, slots = [], phase = 'idle', revealing = false;
  function center(el) { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; }
  function flash(color, a, ms) {
    if (calm()) return;
    const f = document.createElement('div'); f.className = 'flashW'; f.style.background = color || '#fff'; ov.appendChild(f);
    anim(f, [{ opacity: a || 0.8 }, { opacity: 0 }], { duration: ms || 500, easing: 'ease-out' }).then(function () { f.remove(); });
  }
  function shake(el, amp, ms) {
    if (calm()) return Promise.resolve();
    const kf = [];
    for (let i = 0; i <= 10; i++) { const k = 1 - i / 10; kf.push({ transform: 'translate(-50%,-50%) translate(' + ((Math.random() - 0.5) * amp * k).toFixed(1) + 'px,' + ((Math.random() - 0.5) * amp * k).toFixed(1) + 'px) rotate(' + ((Math.random() - 0.5) * amp * 0.3 * k).toFixed(1) + 'deg)' }); }
    return anim(el, kf, { duration: ms || 500 });
  }
  function stamp(text, color) {
    const s = document.createElement('div'); s.className = 'bigStamp'; s.textContent = text; s.style.color = color; ov.appendChild(s);
    setTimeout(function () { anim(s, [{ opacity: 1 }, { opacity: 0 }], { duration: 500 }).then(function () { s.remove(); }); }, 1600);
  }

  O.start = function (type) {
    if (O.busy) return;
    if (CM.Open.blocked && CM.Open.blocked()) return;
    res = G.open(type);
    if (!res) { G.toast('Plus d’enveloppe de ce type.', 'env', '#c63d2c'); return; }
    O.busy = true; phase = 'idle'; revealing = false; slots = [];
    S.unlock();
    ov = $('#ov');
    ov.innerHTML = '<canvas class="back"></canvas><div id="ovTop"></div><div id="ovStage"></div><div id="ovEnv"></div><div id="ovCards"></div><canvas class="front"></canvas><div id="ovHint"></div><div id="ovSum"></div><div id="ovBar"></div>';
    ov.hidden = false;
    document.body.style.overflow = 'hidden';
    FX.attach(ov.querySelector('canvas.back'), ov.querySelector('canvas.front'));
    const shown = res.secret ? res.orig : res.type;
    $('#ovTop').innerHTML = CM.esc(CM.PACKS[shown].name) + '<small>' + CM.PACKS[shown].size + ' cartes des Archives du Grand Arbre</small>';
    $('#ovEnv').innerHTML = A.envHTML(shown, null, 'idle');
    $('#ovHint').textContent = 'Touche l’enveloppe pour briser le sceau';
    $('#ovBar').innerHTML = '<button class="btn ghost" id="ovSkip" type="button" style="color:#cfe6d8">Tout révéler</button>';
    $('#ovSkip').onclick = skipAll;
    const env = $('#ovEnv');
    env.onclick = function () { if (phase === 'idle') tear(); };
    S.paper();
    anim(env, [{ transform: 'translate(-50%,-30%) scale(.6) rotate(-8deg)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1) rotate(0)', opacity: 1 }], { duration: 450, easing: 'cubic-bezier(.2,1.4,.4,1)' });
  };
  // l'enveloppe Lignée cachait une Master ou un coffret Hélice
  async function secretSwap() {
    const env = $('#ovEnv');
    $('#ovHint').textContent = '';
    S.tease();
    await shake(env, 26, 900);
    flash('#fff', 0.95, 600);
    const c = center(env);
    FX.ring(c.x, c.y, CM.PACKS[res.type].color, 300, 10, 0.9, true);
    FX.glitter(c.x, c.y, 60, 260, ['#74e600', '#00a8ff', '#ffffff']);
    env.innerHTML = A.envHTML(res.type, null, '');
    $('#ovTop').innerHTML = 'Surprise !<small>L’enveloppe cachait un ' + CM.esc(CM.PACKS[res.type].name) + '</small>';
    stamp('Surprise !', CM.PACKS[res.type].color);
    S.reveal(4);
    await CM.wait(fast() ? 300 : 900);
  }
  async function tear() {
    phase = 'tear';
    if (res.secret) await secretSwap();
    $('#ovHint').textContent = '';
    const env = $('#ovEnv');
    const best = res.pulls.reduce(function (m, p) { return Math.max(m, p.card.r); }, 0);
    const col = CM.rar(best).color;
    const seal = env.querySelector('.seal'), flap = env.querySelector('.flap'), envEl = env.querySelector('.env');
    envEl.classList.remove('idle');
    if (best >= 3 && !fast()) {
      seal.style.boxShadow = '0 0 0 4px ' + col + ',0 0 30px 10px ' + col;
      S.tease();
      await shake(env, 10 + best * 5, 650 + best * 120);
    } else await shake(env, 8, 260);
    const sc = center(seal);
    S.seal();
    FX.chips(sc.x, sc.y, '#c63d2c', 26);
    FX.sparks(sc.x, sc.y, best >= 2 ? col : '#ffd2a0', 30, 520, true);
    FX.ring(sc.x, sc.y, best >= 2 ? col : '#ffffff', 160, 8, 0.6, true);
    anim(seal, [{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1.8)', opacity: 0 }], { duration: 300, fill: 'forwards' });
    S.paper();
    await anim(flap, [{ transform: 'perspective(500px) rotateX(0)' }, { transform: 'perspective(500px) rotateX(-178deg)' }], { duration: 420, easing: 'cubic-bezier(.4,1.2,.5,1)', fill: 'forwards' });
    const ec = center(env);
    FX.helix(ec.x, ec.y - ec.h * 0.2, Math.min(innerHeight * 0.55, 420), 30, 1.5, false);
    if (best >= 2) FX.rays(ec.x, ec.y, best >= 2 ? col : '#ffffff', 16);
    deal(ec);
  }
  function layout() {
    const n = res.pulls.length, vw = innerWidth, vh = innerHeight;
    const out = [];
    if (vw >= 720) {
      const cw = Math.min(176, (vw - 80) / (n + 0.6), (vh - 240) * 5 / 7);
      const gap = cw * 0.14, tot = n * cw + (n - 1) * gap, x0 = (vw - tot) / 2, y = vh * 0.47 - cw * 0.7;
      for (let i = 0; i < n; i++) out.push({ x: x0 + i * (cw + gap), y: y, w: cw });
    } else {
      const cols = 3, cw = Math.min(134, (vw - 26) / 3.12, (vh - 260) / 2 * 5 / 7 / 1.06);
      const gap = cw * 0.1, rowH = cw * 1.4 + gap;
      const y0 = Math.max(70, (vh - 150 - rowH * 2) / 2 + 30);
      for (let i = 0; i < n; i++) {
        const row = i < cols ? 0 : 1, inRow = row ? n - cols : Math.min(cols, n), k = row ? i - cols : i;
        const tot = inRow * cw + (inRow - 1) * gap, x0 = (vw - tot) / 2;
        out.push({ x: x0 + k * (cw + gap), y: y0 + row * rowH, w: cw });
      }
    }
    return out;
  }
  function deal(ec) {
    phase = 'deal';
    const L = layout();
    const host = $('#ovCards');
    const back = G.back();
    res.pulls.forEach(function (p, i) {
      const d = document.createElement('div');
      d.className = 'slotc';
      d.style.setProperty('--cw', L[i].w + 'px');
      d.style.setProperty('--ac', CM.rar(p.card.r).color);
      d.innerHTML = '<div class="aura"></div><div class="flip">' + A.backHTML(back) + A.cardHTML(p.card, { fin: p.fin, isNew: p.isNew }) + '</div>';
      d.style.transform = 'translate(' + (ec.x - L[i].w / 2) + 'px,' + (ec.y - L[i].w * 0.7) + 'px) scale(.35)';
      d.style.opacity = '0';
      host.appendChild(d);
      const s = { el: d, p: p, i: i, revealed: false, L: L[i] };
      slots.push(s);
      d.addEventListener('click', function () { onCard(s); });
      setTimeout(function () {
        S.whoosh();
        anim(d, [
          { transform: 'translate(' + (ec.x - L[i].w / 2) + 'px,' + (ec.y - L[i].w * 0.7) + 'px) scale(.35) rotate(' + (i * 9 - 18) + 'deg)', opacity: 0 },
          { transform: 'translate(' + (ec.x - L[i].w / 2) + 'px,' + (ec.y - L[i].w * 1.6) + 'px) scale(.6) rotate(' + (i * 6 - 12) + 'deg)', opacity: 1, offset: 0.35 },
          { transform: 'translate(' + L[i].x + 'px,' + L[i].y + 'px) scale(1) rotate(0)', opacity: 1 }
        ], { duration: fast() ? 380 : 620, easing: 'cubic-bezier(.3,1.25,.5,1)', fill: 'forwards' }).then(function () {
          d.style.transform = 'translate(' + L[i].x + 'px,' + L[i].y + 'px)'; d.style.opacity = '1';
          d.getAnimations().forEach(function (a) { a.cancel(); });
          if (p.card.r >= 3) d.classList.add('glow');
          if (p.card.r >= 4 && !calm()) d.classList.add('tease');
        });
      }, 120 + i * (fast() ? 70 : 130));
    });
    anim($('#ovEnv'), [{ opacity: 1, transform: 'translate(-50%,-50%)' }, { opacity: 0, transform: 'translate(-50%,10%) scale(.9)' }], { duration: 600, delay: 250, fill: 'forwards' });
    setTimeout(function () {
      phase = 'reveal';
      FX.raysOff();
      $('#ovHint').textContent = 'Touche une carte pour la retourner';
    }, 300 + res.pulls.length * 130 + 500);
  }
  async function onCard(s) {
    if (phase === 'done' && s.revealed) { CM.UI && CM.UI.cardDetail(s.p.card.id); return; }
    if (phase !== 'reveal' || s.revealed || revealing) return;
    revealing = true;
    await reveal(s, true);
    revealing = false;
    check();
  }
  async function reveal(s, big) {
    s.revealed = true;
    const p = s.p, r = p.card.r, col = CM.rar(r).color;
    const flip = s.el.querySelector('.flip');
    s.el.classList.remove('tease');
    const c = center(s.el);
    if (big && r >= 4 && !fast()) {
      S.tease();
      FX.helix(c.x, c.y + c.h * 0.45, c.h * 1.3, c.w * 0.45, r >= 5 ? 1.6 : 1.1, true);
      await CM.wait(r >= 5 ? 1100 : 650);
    }
    flip.classList.add('on');
    S.flip(r);
    await CM.wait(240);
    s.el.classList.remove('glow');
    if (r >= 1) S.reveal(r);
    if (r <= 1) FX.glitter(c.x, c.y, 10, c.w, [col, '#ffffff']);
    if (r === 2) { FX.ring(c.x, c.y, col, c.w * 1.2, 6, 0.6, true); FX.sparks(c.x, c.y, col, 18, 380, true); }
    if (r >= 3 && big) {
      FX.ring(c.x, c.y, col, c.w * 2, 10, 0.9, true);
      FX.sparks(c.x, c.y, col, 40, 620, true);
      FX.rays(c.x, c.y, col, r >= 4 ? 18 : 12);
      setTimeout(FX.raysOff, r >= 4 ? 1600 : 900);
      flash(r >= 4 ? '#fff' : col, r >= 4 ? 0.85 : 0.35, 600);
      if (!calm()) anim(s.el, [{ transform: s.el.style.transform + ' scale(1)' }, { transform: s.el.style.transform + ' scale(1.12)' }, { transform: s.el.style.transform + ' scale(1)' }], { duration: 520, easing: 'ease-out' });
    }
    if (r >= 4 && big) { FX.confetti(c.x, c.y, r >= 5 ? 140 : 80); stamp(CM.rar(r).name, col); }
    if (p.fin > 0) FX.glitter(c.x, c.y, 30 + p.fin * 15, c.w, p.fin === 2 ? ['#ffe38a', '#fff'] : ['#74e600', '#00a8ff', '#ffffff', '#ff9ad5']);
    if (p.isNew) {
      const n = s.el.querySelector('.cNew');
      if (n) anim(n, [{ transform: 'rotate(-10deg) scale(2.2)', opacity: 0 }, { transform: 'rotate(-10deg) scale(1)', opacity: 1 }], { duration: 320, delay: 120, easing: 'cubic-bezier(.2,1.6,.4,1)', fill: 'backwards' });
    }
  }
  async function skipAll() {
    if (phase === 'idle') { await tear(); }
    if (phase === 'deal') { await CM.wait(900); }
    if (phase !== 'reveal' || revealing) return;
    revealing = true;
    const rest = slots.filter(function (s) { return !s.revealed; });
    const top = rest.reduce(function (m, s) { return Math.max(m, s.p.card.r); }, -1);
    let bigDone = false;
    for (let i = 0; i < rest.length; i++) {
      const s = rest[i];
      const big = !bigDone && s.p.card.r === top && top >= 3;
      if (big) bigDone = true;
      await reveal(s, big);
      await CM.wait(big ? 450 : 110);
    }
    revealing = false;
    check();
  }
  function check() {
    if (!slots.every(function (s) { return s.revealed; })) return;
    phase = 'done';
    $('#ovHint').textContent = '';
    G.finishOpen(res);
    const nNew = res.pulls.filter(function (p) { return p.isNew; }).length;
    const best = res.pulls.reduce(function (m, p) { return Math.max(m, p.card.r); }, 0);
    $('#ovSum').innerHTML = '<span>+' + res.xp + ' XP</span><span>' + nNew + ' nouvelle' + (nNew > 1 ? 's' : '') + '</span><span style="border-color:' + CM.rar(best).color + '">Meilleure : ' + CM.rar(best).name + '</span>';
    const again = G.inv(res.orig);
    $('#ovBar').innerHTML = (again > 0 ? '<button class="cta sm" id="ovAgain" type="button">Encore une (' + again + ')</button>' : '')
      + '<button class="btn" id="ovAlbum" type="button">' + CM.icon('album') + ' Album</button><button class="btn ink" id="ovClose" type="button">Fermer</button>';
    if (again > 0) $('#ovAgain').onclick = function () { const t = res.orig; O.close(); setTimeout(function () { O.start(t); }, 60); };
    $('#ovAlbum').onclick = function () { const id = res.pulls[res.pulls.length - 1].card.id; O.close(); CM.UI.go('album', { card: id }); };
    $('#ovClose').onclick = O.close;
    CM.emit('change');
  }
  O.close = function () {
    if (!ov) return;
    FX.detach();
    ov.hidden = true; ov.innerHTML = '';
    document.body.style.overflow = '';
    O.busy = false; res = null; slots = [];
    CM.emit('overlayclosed');
    CM.emit('change');
  };
  O.isOpen = function () { return O.busy; };
})(window.CM);
