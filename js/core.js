/* CyngeneticMaster — outils communs : espace de noms CM, hasard, stockage, icônes, sons. */
(function () {
  'use strict';
  const CM = window.CM = {};
  CM.VERSION = '0.1.0';
  CM.D = window.CMDATA;
  CM.CYN_URL = 'https://azeleonze.github.io/cyngenetic/';

  CM.$ = function (s, r) { return (r || document).querySelector(s); };
  CM.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  CM.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  CM.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  CM.fmt = function (n) { return Math.round(n).toLocaleString('fr-FR'); };
  CM.plural = function (n, one, many) { return CM.fmt(n) + ' ' + (Math.abs(n) > 1 ? many : one); };
  CM.wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

  // hasard reproductible : le même texte donne toujours le même nombre (cartes, adversaires, marché)
  CM.hash = function (str) {
    let h = 2166136261 >>> 0;
    str = String(str);
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
    return h >>> 0;
  };
  CM.rng = function (seed) {
    let a = (typeof seed === 'number' ? seed : CM.hash(seed)) >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  CM.pick = function (a, r) { return a[Math.floor((r || Math.random)() * a.length)]; };
  CM.shuffle = function (a, r) {
    a = a.slice(); r = r || Math.random;
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  };
  CM.weighted = function (items, wfn, r) {
    let tot = 0;
    items.forEach(function (x) { tot += Math.max(0, wfn(x)); });
    let v = (r || Math.random)() * tot;
    for (let i = 0; i < items.length; i++) { v -= Math.max(0, wfn(items[i])); if (v < 0) return items[i]; }
    return items[items.length - 1];
  };

  // temps
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  CM.dayKey = function (d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  CM.dayDiff = function (a, b) {   // nombre de jours entre deux clés AAAA-MM-JJ
    const pa = a.split('-').map(Number), pb = b.split('-').map(Number);
    return Math.round((Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / 864e5);
  };
  CM.msToMidnight = function () { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1).getTime() - n.getTime(); };
  CM.dur = function (ms) {
    const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60;
    return h ? h + ' h ' + pad(m) : pad(m) + ':' + pad(ss);
  };
  CM.durLong = function (ms) {
    const m = Math.round(ms / 60000);
    if (m < 60) return m + ' min';
    const h = Math.floor(m / 60), r = m % 60;
    return h + ' h' + (r ? ' ' + pad(r) : '');
  };

  // stockage du navigateur (peut être bloqué : jamais d'erreur)
  CM.store = {
    get: function (k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
  };

  // petit bus d'évènements
  const subs = {};
  CM.on = function (ev, fn) { (subs[ev] = subs[ev] || []).push(fn); };
  CM.emit = function (ev, data) { (subs[ev] || []).forEach(function (fn) { try { fn(data); } catch (e) { console.error(e); } }); };

  /* ---------- icônes (celles de Cyngenetic + quelques-unes à nous) ---------- */
  const EXTRA = {
    check: '<path d="M9.5 16.2 5.3 12l-1.6 1.6 5.8 5.8L21 7.9l-1.6-1.6z"/>',
    close: '<path d="M6.4 5 5 6.4 10.6 12 5 17.6 6.4 19l5.6-5.6 5.6 5.6 1.4-1.4-5.6-5.6L19 6.4 17.6 5 12 10.6z"/>',
    env: '<path d="M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm1 2.3V17h16V7.3l-8 5.4zM5.6 7l6.4 4.3L18.4 7z"/>',
    cards: '<path d="M8 3h11a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm0 2v13h11V5zM3 7h1.5v13a1.5 1.5 0 0 0 1.5 1.5h11V23H6a3 3 0 0 1-3-3z"/>',
    play: '<path d="M7 4.5v15l12.5-7.5z"/>',
    shop: '<path d="M4 3h16l1.5 5a3 3 0 0 1-2.5 3.4V21H5v-9.6A3 3 0 0 1 2.5 8zm2.4 9.2V19h4v-5h3.2v5h4v-6.8a3 3 0 0 1-2.6-1.4 3 3 0 0 1-5 0 3 3 0 0 1-3.6 1.4z"/>',
    home: '<path d="M12 3 2 11.5l1.3 1.5L5 11.6V21h5.5v-6h3v6H19v-9.4l1.7 1.4 1.3-1.5z"/>',
    tower: '<path d="M6 2h3v2h2V2h2v2h2V2h3v6l-2 2v10h2v2H4v-2h2V10L4 8V2zm4 12v6h4v-6a2 2 0 0 0-4 0z"/>',
    duel: '<path d="M3 3h5l8 8-1.5 1.5L13 11l-6 6 1.5 1.5L7 20l-1.5-1.5L3 21l-1-1 2.5-2.5L3 16l1.5-1.5L6 16l6-6-1.5-1.5L12 7 5 3zm18 0v5l-3.5 3.5-3-3zM14 15.5l1.5-1.5 2 2 2.5-2.5 1 1-2.5 2.5 2 2-1.5 1.5-2-2L16.5 21l-1-1 2.5-2.5z"/>',
    quiz: '<path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm-.1 13.6a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8zM12 6c-2.2 0-3.8 1.3-4 3.4h2.3c.2-.9.8-1.4 1.7-1.4 1 0 1.6.6 1.6 1.4 0 .7-.4 1.1-1.3 1.7-1.2.7-1.7 1.5-1.6 2.9v.4h2.2v-.3c0-.8.3-1.2 1.3-1.8 1.1-.7 1.8-1.5 1.8-2.9C16 7.4 14.4 6 12 6z"/>',
    map: '<path d="M9 3 3 5.5v15.5l6-2.5 6 2.5 6-2.5V3l-6 2.5zm1 2.6 4 1.7v11.1l-4-1.7z"/>',
    fuse: '<path d="M12 2 4 6v6c0 5 3.4 9.3 8 10 4.6-.7 8-5 8-10V6zm-1 5h2v4h4v2h-4v4h-2v-4H7v-2h4z"/>',
    sell: '<path d="M21.4 11.6 12.4 2.6A2 2 0 0 0 11 2H4a2 2 0 0 0-2 2v7c0 .6.2 1.1.6 1.4l9 9a2 2 0 0 0 2.8 0l7-7a2 2 0 0 0 0-2.8zM6.5 8A1.5 1.5 0 1 1 6.5 5a1.5 1.5 0 0 1 0 3z"/>',
    gift: '<path d="M20 7h-2.2A3 3 0 0 0 12 4.4 3 3 0 0 0 6.2 7H4a1 1 0 0 0-1 1v3h8V7h2v4h8V8a1 1 0 0 0-1-1zM9 7a1 1 0 1 1 1-1v1zm5 0V6a1 1 0 1 1 1 1zM4 13v7a1 1 0 0 0 1 1h6v-8zm9 0v8h6a1 1 0 0 0 1-1v-7z"/>',
    sound: '<path d="M3 9v6h4l5 5V4L7 9zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/>',
    star: '<path d="m12 2 3 6.6 7.2.7-5.4 4.8 1.6 7.1L12 17.5l-6.4 3.7 1.6-7.1L1.8 9.3 9 8.6z"/>',
    link: '<path d="M14 3h7v7h-2V6.4l-9.3 9.3-1.4-1.4L17.6 5H14zM5 5h6v2H5v12h12v-6h2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/>',
    deck: '<path d="M4 4h7v7H4zm9 0h7v7h-7zM4 13h7v7H4zm9 0h7v7h-7z"/>'
  };
  CM.icon = function (name, cls) {
    const p = EXTRA[name] || (CM.D.icons && CM.D.icons[name]) || EXTRA.star;
    return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>';
  };
  CM.iconPath = function (name) { return EXTRA[name] || (CM.D.icons && CM.D.icons[name]) || EXTRA.star; };
  // le logo de Cyngenetic (bulle bleue, arc blanc, trois nœuds verts)
  CM.logo = function (size, mono) {
    const id = 'lg' + Math.floor(Math.random() * 1e9);
    return '<svg viewBox="0 0 64 64" width="' + (size || 40) + '" height="' + (size || 40) + '" aria-hidden="true">'
      + (mono ? '' : '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#00b8ff"/><stop offset="1" stop-color="#0074dc"/></linearGradient></defs>')
      + '<rect x="2" y="2" width="60" height="60" rx="16" fill="' + (mono ? mono : 'url(#' + id + ')') + '"/>'
      + '<path d="M44.14 20.51A15 15 0 1 0 44.14 43.49" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>'
      + '<g fill="#74e600" stroke="#fff" stroke-width="2.2"><circle cx="44.14" cy="20.51" r="5.4"/><circle cx="19.5" cy="32" r="5.4"/><circle cx="44.14" cy="43.49" r="5.4"/></g>'
      + (mono ? '' : '<rect x="7" y="5" width="50" height="20" rx="10" fill="#fff" opacity=".22"/>') + '</svg>';
  };
  // la monnaie Cyn : l'hélice d'ADN verte
  CM.cynIcon = function () { return CM.icon('dna'); };
  CM.cyn = function (n) { return '<span class="cynv">' + CM.icon('dna') + ' ' + CM.fmt(n) + '</span>'; };

  /* ---------- sons (synthétisés, aucun fichier) ---------- */
  const S = CM.Snd = { on: true, vol: 0.7 };
  let ctx = null, master = null;
  function ac() {
    if (!S.on) return null;
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
        master = ctx.createGain(); master.gain.value = S.vol * 0.6;
        const comp = ctx.createDynamicsCompressor();
        master.connect(comp); comp.connect(ctx.destination);
      } catch (e) { ctx = null; return null; }
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  S.setVol = function (v) { S.vol = v; if (master) master.gain.value = v * 0.6; };
  S.unlock = function () { ac(); };
  function tone(f, t0, dur, type, vol, slide) {
    const c = ac(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f, c.currentTime + t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, c.currentTime + t0 + dur);
    g.gain.setValueAtTime(0.0001, c.currentTime + t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, c.currentTime + t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t0 + dur);
    o.connect(g); g.connect(master);
    o.start(c.currentTime + t0); o.stop(c.currentTime + t0 + dur + 0.05);
  }
  let noiseBuf = null;
  function noise(t0, dur, f1, f2, vol, q) {
    const c = ac(); if (!c) return;
    if (!noiseBuf) {
      noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = noiseBuf; f.type = 'bandpass'; f.Q.value = q || 1.2;
    f.frequency.setValueAtTime(f1, c.currentTime + t0);
    if (f2) f.frequency.exponentialRampToValueAtTime(f2, c.currentTime + t0 + dur);
    g.gain.setValueAtTime(0.0001, c.currentTime + t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.3, c.currentTime + t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t0 + dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(c.currentTime + t0, Math.random() * 0.5); s.stop(c.currentTime + t0 + dur + 0.05);
  }
  const NOTE = function (n) { return 440 * Math.pow(2, (n - 69) / 12); };
  S.click = function () { tone(1400, 0, 0.05, 'triangle', 0.08); };
  S.tab = function () { noise(0, 0.08, 2400, 1800, 0.12, 2); tone(700, 0, 0.05, 'sine', 0.05); };
  S.paper = function () { noise(0, 0.35, 900, 3200, 0.35, 0.9); noise(0.12, 0.25, 2600, 1400, 0.2, 1.5); };
  S.seal = function () { tone(140, 0, 0.25, 'sine', 0.5, 60); noise(0, 0.18, 1800, 600, 0.5, 0.8); };
  S.whoosh = function (d) { noise(d || 0, 0.28, 500, 2400, 0.18, 0.7); };
  S.flip = function (rank) { noise(0, 0.12, 3000, 1500, 0.16, 1.5); tone(NOTE(72 + (rank || 0) * 2), 0.03, 0.12, 'triangle', 0.09); };
  S.tease = function () { tone(NOTE(55), 0, 0.4, 'sawtooth', 0.05, NOTE(67)); };
  S.reveal = function (rank) {
    const base = [72, 74, 76, 79, 81, 84][rank] || 72;
    const ch = rank >= 4 ? [0, 4, 7, 12, 16, 19] : rank >= 3 ? [0, 4, 7, 12] : rank >= 2 ? [0, 7, 12] : [0, 12];
    ch.forEach(function (k, i) { tone(NOTE(base + k), i * (rank >= 4 ? 0.07 : 0.06), 0.5 + rank * 0.15, 'triangle', 0.11); });
    if (rank >= 3) { tone(NOTE(base - 12), 0, 1.2, 'sine', 0.16); noise(0.05, 0.8, 5000, 9000, 0.06, 0.5); }
    if (rank >= 5) ch.forEach(function (k, i) { tone(NOTE(base + 12 + k), 0.5 + i * 0.08, 0.9, 'sine', 0.08); });
  };
  S.coin = function () { tone(NOTE(88), 0, 0.08, 'square', 0.05); tone(NOTE(95), 0.07, 0.18, 'square', 0.05); };
  S.good = function () { tone(NOTE(76), 0, 0.12, 'triangle', 0.12); tone(NOTE(83), 0.09, 0.2, 'triangle', 0.12); };
  S.bad = function () { tone(NOTE(52), 0, 0.25, 'sawtooth', 0.07, NOTE(47)); };
  S.win = function () { [0, 4, 7, 12].forEach(function (k, i) { tone(NOTE(67 + k), i * 0.1, 0.35, 'triangle', 0.12); }); tone(NOTE(79), 0.42, 0.7, 'triangle', 0.12); };
  S.lose = function () { [7, 4, 0].forEach(function (k, i) { tone(NOTE(60 + k), i * 0.16, 0.35, 'triangle', 0.1); }); };
  S.level = function () { [0, 4, 7, 12, 16, 19, 24].forEach(function (k, i) { tone(NOTE(64 + k), i * 0.07, 0.4, 'triangle', 0.1); }); };
  S.clash = function () { noise(0, 0.2, 3000, 800, 0.35, 0.9); tone(220, 0, 0.18, 'square', 0.06, 110); };
})();
