/* CyngeneticMaster — les écrans : enveloppes (accueil), album, jouer, expéditions, marché, profil,
 * fenêtres (fiche de carte, choix de cartes, niveau, confirmation) et notifications. */
(function (CM) {
  'use strict';
  const $ = CM.$, $$ = CM.$$, G = CM.G, A = CM.Art, S = CM.Snd, esc = CM.esc;
  const UI = CM.UI = {};
  const VIEWS = ['home', 'album', 'play', 'tower', 'duel', 'quiz', 'exp', 'deck', 'market', 'profile'];
  const NAV = [['home', 'env', 'Enveloppes'], ['album', 'album', 'Album'], ['play', 'play', 'Jouer'], ['market', 'shop', 'Marché'], ['profile', 'user', 'Profil']];
  const PARENT = { tower: 'play', duel: 'play', quiz: 'play', exp: 'play', deck: 'play' };
  let cur = 'home', params = {}, tickFn = null;
  const ui = { pack: 'lignee', album: 'anc', set: null, filter: 'all', rar: -1, page: 0, q: '' };

  /* ---------- navigation ---------- */
  UI.go = function (name, p) {
    if (VIEWS.indexOf(name) < 0) name = 'home';
    if (name === 'quiz' && !G.unlocked('quiz')) { G.toast('Le quiz s’ouvre au niveau ' + CM.UNLOCK.quiz + '.', 'lock', '#c63d2c'); name = 'play'; }
    if (name === 'exp' && !G.unlocked('exp')) { G.toast('Les expéditions s’ouvrent au niveau ' + CM.UNLOCK.exp + '.', 'lock', '#c63d2c'); name = 'play'; }
    if (name === 'market' && !G.unlocked('market')) { G.toast('Le marché s’ouvre au niveau ' + CM.UNLOCK.market + '.', 'lock', '#c63d2c'); name = 'home'; }
    if (cur === 'quiz' && name !== 'quiz' && CM.Quiz) CM.Quiz.stop();
    cur = name; params = p || {};
    tickFn = null;
    if (name === 'album' && params.card) {
      const c = CM.card(params.card);
      if (c) { ui.album = c.album; ui.set = c.set; ui.filter = 'all'; ui.rar = -1; ui.q = ''; ui.page = Math.floor(CM.set(c.set).cards.indexOf(c.id) / pageSize()); }
    }
    render();
    try { if (location.hash.slice(1) !== name && name !== 'duel') { UI._hash = name; location.hash = name; } } catch (e) {}
    window.scrollTo(0, 0);
  };
  UI.current = function () { return cur; };
  function render() {
    const v = $('#view');
    const el = document.createElement('div');
    el.className = 'view';
    v.innerHTML = '';
    v.appendChild(el);
    ({ home: home, album: album, play: play, tower: CM.Duel.towerView, duel: CM.Duel.view, quiz: CM.Quiz.view, exp: exps, deck: CM.Duel.deckView, market: market, profile: profile })[cur](el, params);
    navUpdate();
  }
  UI.refresh = function () { if (cur !== 'duel' && cur !== 'quiz') render(); else navUpdate(); };
  function navUpdate() {
    const p = PARENT[cur] || cur;
    $('#navIn').innerHTML = NAV.map(function (n) {
      let dot = 0;
      if (n[0] === 'album') dot = G.freshCount();
      if (n[0] === 'home') dot = G.daily().can ? 1 : 0;
      if (n[0] === 'play') dot = G.exps().filter(function (e) { return Date.now() >= e.end; }).length;
      return '<button type="button" data-v="' + n[0] + '" aria-current="' + (p === n[0]) + '">' + CM.icon(n[1]) + '<span>' + n[2] + '</span>' + (dot ? '<i class="dot">' + (dot > 99 ? '99+' : dot) + '</i>' : '') + '</button>';
    }).join('');
    $$('#navIn button').forEach(function (b) { b.onclick = function () { S.tab(); UI.go(b.dataset.v); }; });
    topUpdate();
  }
  function topUpdate() {
    const xi = G.xpInfo();
    $('#chipCyn').innerHTML = CM.icon('dna') + CM.fmt(G.cyn());
    $('#chipEnv').innerHTML = A.envMini() + CM.fmt(G.totalPacks());
    const k = xi.into / xi.need, R = 20, L = 2 * Math.PI * R;
    $('#chipLv').innerHTML = '<svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="' + R + '" fill="none" stroke="#08201a" stroke-width="4"/><circle cx="22" cy="22" r="' + R + '" fill="none" stroke="#74e600" stroke-width="4" stroke-linecap="round" stroke-dasharray="' + (L * k).toFixed(1) + ' ' + L.toFixed(1) + '"/></svg><b>' + xi.level + '</b>';
    $('#chipLv').title = 'Niveau ' + xi.level + ' · ' + CM.fmt(xi.into) + ' / ' + CM.fmt(xi.need) + ' XP';
  }
  UI.topUpdate = topUpdate;

  /* ---------- petites aides ---------- */
  UI.rewardsHTML = function (rw) {
    const out = [];
    if (rw.cyn) out.push('<span>' + CM.icon('dna') + ' ' + CM.fmt(rw.cyn) + ' Cyn</span>');
    if (rw.xp) out.push('<span>' + CM.icon('star') + ' ' + CM.fmt(rw.xp) + ' XP</span>');
    Object.keys(rw.packs || {}).forEach(function (t) { if (rw.packs[t]) out.push('<span>' + A.envMini(CM.PACKS[t].color) + ' ' + rw.packs[t] + ' ' + esc(CM.PACKS[t].name) + '</span>'); });
    return out.join('') || '<span>Rien cette fois</span>';
  };
  function rarPill(r) { const R = CM.rar(r); return '<span class="pill" style="background:' + R.color + ';color:' + (r === 4 || r === 5 || r === 1 ? '#1c2420' : '#fff') + '">' + R.name + '</span>'; }
  function famPill(f) { return '<span class="pill" style="background:' + CM.FAMS[f].color + '">' + CM.icon(CM.FAMS[f].icon) + ' ' + CM.FAMS[f].name + '</span>'; }
  function pct(a, b) { return b ? Math.floor(a / b * 1000) / 10 : 0; }
  function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }

  // petites explosions de points sur la page (hors ouverture d'enveloppe)
  UI.burst = function (x, y, color) {
    if (CM.FX.calm()) return;
    for (let i = 0; i < 14; i++) {
      const d = document.createElement('i');
      const a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 70;
      d.style.cssText = 'position:fixed;left:' + x + 'px;top:' + y + 'px;width:7px;height:7px;border-radius:50%;background:' + color + ';z-index:95;pointer-events:none';
      document.body.appendChild(d);
      CM.FX.anim(d, [{ transform: 'translate(-50%,-50%)', opacity: 1 }, { transform: 'translate(' + (Math.cos(a) * v - 3) + 'px,' + (Math.sin(a) * v - 3) + 'px) scale(.3)', opacity: 0 }], { duration: 600, easing: 'cubic-bezier(.2,.8,.4,1)' }).then(function () { d.remove(); });
    }
  };
  UI.confetti = function (x, y) {
    if (CM.FX.calm()) return;
    const cols = ['#74e600', '#00a8ff', '#ffd23a', '#ff5a7a', '#ffffff'];
    for (let i = 0; i < 46; i++) {
      const d = document.createElement('i');
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, v = 120 + Math.random() * 260;
      d.style.cssText = 'position:fixed;left:' + x + 'px;top:' + y + 'px;width:8px;height:5px;background:' + cols[i % 5] + ';z-index:95;pointer-events:none';
      document.body.appendChild(d);
      const dx = Math.cos(a) * v, dy = Math.sin(a) * v;
      CM.FX.anim(d, [{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) rotate(' + (Math.random() * 720) + 'deg)', opacity: 1, offset: 0.45 }, { transform: 'translate(' + dx * 1.3 + 'px,' + (dy + 380) + 'px) rotate(' + (Math.random() * 1080) + 'deg)', opacity: 0 }], { duration: 1600 + Math.random() * 600, easing: 'cubic-bezier(.2,.7,.5,1)' }).then(function () { d.remove(); });
    }
  };

  /* ---------- notifications ---------- */
  CM.on('toast', function (t) {
    const box = $('#toasts');
    const el = document.createElement('div');
    el.className = 'toast';
    if (t.color) el.style.setProperty('--tc', t.color);
    el.innerHTML = CM.icon(t.icon) + '<span>' + esc(t.text) + '</span>';
    box.appendChild(el);
    while (box.children.length > 4) box.firstChild.remove();
    setTimeout(function () { el.classList.add('out'); setTimeout(function () { el.remove(); }, 320); }, 3600);
  });
  CM.on('change', function () { topUpdate(); });

  /* ---------- fenêtres ---------- */
  let modalQueue = [], modalOpen = false;
  UI.modal = function (html, cls) {
    const m = $('#modal');
    m.innerHTML = '<div class="box ' + (cls || '') + '"><button class="x" type="button" aria-label="Fermer">' + CM.icon('close') + '</button>' + html + '</div>';
    m.hidden = false; modalOpen = true;
    m.querySelector('.x').onclick = UI.closeModal;
    m.onclick = function (e) { if (e.target === m) UI.closeModal(); };
    return m.querySelector('.box');
  };
  UI.closeModal = function () {
    const m = $('#modal');
    m.hidden = true; m.innerHTML = ''; modalOpen = false;
    if (UI._onClose) { const f = UI._onClose; UI._onClose = null; f(); }
    setTimeout(flushQueue, 120);
  };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modalOpen) UI.closeModal(); });
  function queue(fn) { modalQueue.push(fn); flushQueue(); }
  function flushQueue() {
    if (modalOpen || CM.Open.isOpen() || !modalQueue.length) return;
    if (cur === 'duel' && CM.Duel.active()) return;
    modalQueue.shift()();
  }
  CM.on('overlayclosed', function () { setTimeout(flushQueue, 200); });
  UI.flush = flushQueue;
  UI.confirm = function (title, text, ok, fn) {
    UI.modal('<div class="sheet plain" style="display:grid;gap:14px"><h2 style="font:normal 20px/1.2 var(--display);padding-right:40px">' + esc(title) + '</h2><p style="margin:0">' + esc(text) + '</p>'
      + '<div class="row"><button class="btn red" type="button" id="cOk">' + esc(ok) + '</button><button class="btn" type="button" id="cNo">Annuler</button></div></div>', 'narrow');
    $('#cOk').onclick = function () { UI.closeModal(); fn(); };
    $('#cNo').onclick = UI.closeModal;
  };

  CM.on('levelup', function (e) {
    queue(function () {
      const r = e.rewards;
      const un = { quiz: 'Le quiz Mémoire de Cyn est ouvert !', exp: 'Les expéditions sont ouvertes !', market: 'Le Marché est ouvert : Comptoir, enveloppes et vente des doublons.', expslot: 'Une place d’expédition en plus.' };
      UI.modal('<div class="sheet plain levelUp"><div class="lv">' + e.level + '</div><h3 style="font:normal 24px/1.2 var(--display)">Niveau ' + e.level + '</h3>'
        + '<p style="margin:0;font:700 20px/1.2 var(--hand);color:#0074dc">' + esc(G.title(e.level)) + '</p>'
        + '<div class="rewards">' + UI.rewardsHTML({ cyn: r.cyn, packs: r.packs }) + (r.slot ? '<span>+1 place de réserve</span>' : '') + '</div>'
        + r.unlock.map(function (u) { return '<p style="margin:0;font-weight:700">' + esc(un[u] || '') + '</p>'; }).join('')
        + (r.back ? '<p style="margin:0;font-weight:700">Nouveau dos de carte : ' + esc(r.back.name) + '</p><div style="--cw:90px">' + A.backHTML(r.back.id) + '</div>' : '')
        + '<button class="cta sm" type="button" id="lvOk">Continuer</button></div>', 'narrow');
      $('#lvOk').onclick = UI.closeModal;
      const b = $('#modal .lv').getBoundingClientRect();
      UI.confetti(b.left + b.width / 2, b.top + b.height / 2);
      UI.refresh();
    });
  });
  CM.on('setdone', function (e) {
    queue(function () {
      UI.modal('<div class="sheet plain levelUp"><span class="stampx" style="font-size:24px;color:#2c7400">Série complète</span><h3 style="font:normal 22px/1.2 var(--display)">' + esc(e.set.name) + '</h3>'
        + '<p style="margin:0">Toutes les cartes de cette série sont dans ton album.</p><div class="rewards">' + UI.rewardsHTML({ cyn: e.rewards.cyn, xp: e.rewards.xp, packs: e.rewards.pack ? { [e.rewards.pack]: 1 } : {} }) + '</div>'
        + '<button class="cta sm" type="button" id="sdOk">Bravo !</button></div>', 'narrow');
      $('#sdOk').onclick = UI.closeModal;
      const b = $('#modal .box').getBoundingClientRect();
      UI.confetti(b.left + b.width / 2, b.top + 40);
      S.win();
    });
  });

  /* ---------- fiche d'une carte ---------- */
  function sparkline(c) {
    const C = CM.D.countries[c.country], n = c.ranks.length, w = 300, h = 90, px = 8, py = 10;
    const X = function (i) { return px + i * (w - 2 * px) / (n - 1); }, Y = function (r) { return py + r / 17 * (h - 2 * py); };
    let d = '', pts = '';
    let pen = false;
    c.ranks.forEach(function (r, i) {
      if (r < 0) { pen = false; return; }
      d += (pen ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(r).toFixed(1); pen = true;
      pts += '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(r).toFixed(1) + '" r="3" fill="#c63d2c"><title>' + CM.eraLabel(C.names, i) + ' : n°' + (r + 1) + '</title></circle>';
    });
    return '<div><div class="kv" style="margin-bottom:4px"><span>Popularité du prénom (n°1 en haut)</span><b>' + C.names[0][0] + ' → ' + C.names[n - 1][0] + '</b></div>'
      + '<svg viewBox="0 0 ' + w + ' ' + h + '" style="width:100%;height:auto;background:#fffaf0;border:2px solid rgba(28,36,32,.15);border-radius:4px" aria-label="Rang du prénom par époque">'
      + [0, 5, 10, 15].map(function (r) { return '<path d="M' + px + ' ' + Y(r) + 'H' + (w - px) + '" stroke="#a9c9e8" stroke-width=".8"/><text x="' + (w - px) + '" y="' + (Y(r) - 2) + '" text-anchor="end" font-size="8" fill="#56615a" font-family="Courier Prime,monospace">n°' + (r + 1) + '</text>'; }).join('')
      + '<path d="' + d + '" fill="none" stroke="#1c2420" stroke-width="2" stroke-linejoin="round"/>' + pts + '</svg></div>';
  }
  UI.cardDetail = function (id, readOnly) {
    const c = CM.card(id);
    if (!c) return;
    const own = G.own(id);
    const lv = G.lv(id);
    let fin = G.bestFin(id);
    G.markSeen(id);
    const chance = CM.chanceOf(c);
    const inDeck = G.deck().indexOf(id) >= 0;
    const html = '<div class="sheet plain"><div class="detail">'
      + '<div class="big" id="dBig"></div>'
      + '<div style="display:grid;gap:12px;min-width:0">'
      + '<div><h3 style="padding-right:40px">' + esc(c.name) + '</h3><div class="muted" style="font-weight:600;margin-top:3px">' + esc(c.sub) + '</div></div>'
      + '<div class="row">' + rarPill(c.r) + famPill(c.fam) + '<span class="pill" style="background:#56615a">' + esc(CM.set(c.set).name) + ' · ' + c.no + '</span></div>'
      + '<div class="lore">' + esc(c.lore || c.text) + '</div>'
      + '<div class="muted" style="font-size:13px"><i>Dans Cyngenetic :</i> ' + esc(c.origin || '') + '</div>'
      + (c.ranks ? sparkline(c) : '')
      + '<div class="kv"><span>Chance par carte d’une Enveloppe Lignée</span><b>1 sur ' + CM.fmt(Math.round(1 / chance)) + '</b></div>'
      + (own ? '<div class="kv"><span>Exemplaires</span><b>' + own[0] + '</b></div><div class="kv"><span>Niveau de fusion</span><b>' + lv + ' / 5</b></div>'
        + '<div><div class="kv" style="margin-bottom:6px"><span>Finitions</span></div><div class="fins" id="dFins">' + CM.FIN.map(function (f, i) { return '<button type="button" data-f="' + i + '" aria-pressed="' + (i === fin) + '"' + (G.hasFin(id, i) ? '' : ' disabled') + '>' + f.name + (f.bonus ? ' +' + f.bonus : '') + '</button>'; }).join('') + '</div></div>'
        : '<div class="stampx">Pas encore trouvée</div>')
      + (own && !readOnly ? '<div class="row" id="dAct"></div>' : '')
      + '</div></div></div>';
    UI.modal(html);
    const big = $('#dBig');
    function draw() {
      big.innerHTML = A.cardHTML(c, { fin: own ? fin : 0, lv: own ? lv : 1 });
      const card = big.firstChild;
      if (!own) { card.style.filter = 'grayscale(1) brightness(.75)'; return; }
      tilt(card);
    }
    draw();
    $$('#dFins button').forEach(function (b) { b.onclick = function () { fin = +b.dataset.f; $$('#dFins button').forEach(function (x) { x.setAttribute('aria-pressed', String(+x.dataset.f === fin)); }); draw(); S.click(); }; });
    const act = $('#dAct');
    if (act) {
      const k = G.fuseCost(id);
      act.innerHTML = (k ? '<button class="cta sm" type="button" id="dFuse"' + (G.canFuse(id) ? '' : ' disabled') + '>' + CM.icon('fuse') + ' Fusion : ' + k.copies + ' doublon' + (k.copies > 1 ? 's' : '') + ' + ' + CM.fmt(k.cyn) + ' Cyn</button>' : '<span class="pill">Niveau maximum</span>')
        + (own[0] > 1 ? '<button class="btn" type="button" id="dSell">' + CM.icon('sell') + ' Vendre 1 doublon (+' + G.sellValue(id, 1) + ')</button>' : '')
        + (!inDeck ? '<button class="btn" type="button" id="dDeck">' + CM.icon('deck') + ' Dans ma lignée</button>' : '<span class="pill" style="background:#2e9e46">Dans ta lignée</span>');
      if ($('#dFuse')) $('#dFuse').onclick = function () {
        if (!G.fuse(id)) return;
        S.level();
        const b = big.getBoundingClientRect(); UI.confetti(b.left + b.width / 2, b.top + b.height / 3);
        G.toast(c.name + ' passe au niveau ' + G.lv(id) + ' (+1 partout)', 'fuse', '#2e9e46');
        UI.cardDetail(id);
      };
      if ($('#dSell')) $('#dSell').onclick = function () { const v = G.sell(id, 1); if (v) { S.coin(); G.toast('Vendu : +' + v + ' Cyn', 'dna', '#3fa300'); UI.cardDetail(id); } };
      if ($('#dDeck')) $('#dDeck').onclick = function () {
        let d = G.deck();
        if (d.length >= 6) {
          let weak = d[0];
          d.forEach(function (x) { if (G.cardPower(x) < G.cardPower(weak)) weak = x; });
          d = d.map(function (x) { return x === weak ? id : x; });
          G.toast(CM.card(weak).name + ' quitte ta lignée pour ' + c.name, 'deck', '#2f63b0');
        } else { d.push(id); G.toast(c.name + ' rejoint ta lignée', 'deck', '#2f63b0'); }
        G.setDeck(d); UI.cardDetail(id);
      };
    }
    UI._onClose = function () { if (cur === 'album') UI.refresh(); else navUpdate(); };
  };
  function tilt(card) {
    const host = card.parentNode;
    const move = function (e) {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      card.style.transform = 'rotateY(' + ((x - 0.5) * 16).toFixed(1) + 'deg) rotateX(' + ((0.5 - y) * 16).toFixed(1) + 'deg)';
      card.style.setProperty('--fx', (x * 100).toFixed(0) + '%'); card.style.setProperty('--fy', (y * 100).toFixed(0) + '%');
    };
    host.onpointermove = move;
    host.onpointerleave = function () { card.style.transform = ''; };
  }

  /* ---------- choisir des cartes ---------- */
  UI.pickCards = function (o) {
    return new Promise(function (resolve) {
      const sel = (o.selected || []).slice();
      let alb = 'all', q = '';
      const ids = Object.keys(G.raw().own).filter(function (id) { return !(o.exclude && o.exclude[id]); }).sort(function (a, b) { return G.cardPower(b) - G.cardPower(a); });
      let done = false;
      UI.modal('<div class="sheet plain" style="display:grid;gap:12px"><h2 style="font:normal 20px/1.2 var(--display);padding-right:40px">' + esc(o.title) + '</h2>'
        + '<div class="filters"><select id="pkA" class="btn sm" style="box-shadow:none"><option value="all">Tous les albums</option>' + CM.ALBUMS.map(function (a) { return '<option value="' + a.id + '">' + esc(a.short) + '</option>'; }).join('') + '</select>'
        + '<input id="pkQ" type="search" placeholder="Chercher…" style="flex:1;min-width:120px;padding:8px 10px;border-radius:5px;border:2px solid var(--ink);background:#fffaf0;font:500 14px var(--body)"></div>'
        + '<p class="muted" style="margin:0;font-size:13px">' + (o.hint ? esc(o.hint) + ' ' : '') + 'Triées de la plus puissante à la plus faible. ' + (o.max > 1 ? 'Jusqu’à ' + o.max + ' cartes.' : '') + '</p>'
        + '<div class="grid" id="pkG" style="--gw:104px;max-height:52vh;overflow:auto;padding:4px"></div>'
        + '<div class="row"><button class="cta sm" type="button" id="pkOk">Valider</button><span class="muted mono" id="pkN"></span></div></div>');
      UI._onClose = function () { if (!done) resolve(null); };
      function draw() {
        const list = ids.filter(function (id) { const c = CM.card(id); return (alb === 'all' || c.album === alb) && (!q || norm(c.name).indexOf(q) >= 0); }).slice(0, 120);
        $('#pkG').innerHTML = list.length ? list.map(function (id) {
          const c = CM.card(id), busy = o.disableBusy && G.busy(id);
          return '<div style="position:relative;width:100%;' + (busy ? 'opacity:.35;pointer-events:none' : '') + '" data-id="' + esc(id) + '">' + A.cardHTML(c, { lv: G.lv(id), fin: G.bestFin(id) }).replace('class="card', 'class="card' + (sel.indexOf(id) >= 0 ? ' sel' : ''))
            + '<span class="pill" style="position:absolute;left:4px;top:4px;z-index:5">' + G.cardPower(id) + '</span>' + (sel.indexOf(id) >= 0 ? '<span class="pill" style="position:absolute;right:4px;top:4px;z-index:5;background:#3fa300">' + CM.icon('check') + '</span>' : '') + '</div>';
        }).join('') : '<p class="muted">Aucune carte ici.</p>';
        $('#pkN').textContent = sel.length + (o.max ? ' / ' + o.max : '');
        $$('#pkG [data-id]').forEach(function (d) {
          d.onclick = function () {
            const id = d.dataset.id, i = sel.indexOf(id);
            if (i >= 0) sel.splice(i, 1);
            else { if (o.max === 1) sel.length = 0; if (sel.length < (o.max || 99)) sel.push(id); }
            S.click(); draw();
            if (o.max === 1 && sel.length) { done = true; UI.closeModal(); resolve(sel); }
          };
        });
      }
      $('#pkA').onchange = function () { alb = this.value; draw(); };
      $('#pkQ').oninput = function () { q = norm(this.value.trim()); draw(); };
      $('#pkOk').onclick = function () { done = true; UI.closeModal(); resolve(sel); };
      draw();
    });
  };

  /* ================= ÉCRANS ================= */
  /* ---------- accueil : les enveloppes ---------- */
  function home(el) {
    const inv = G.inv();
    if (!inv[ui.pack] && ui.pack !== 'lignee') ui.pack = CM.PACK_ORDER.find(function (t) { return inv[t] > 0; }) || 'lignee';
    const types = CM.PACK_ORDER.filter(function (t) { return t === 'lignee' || inv[t] > 0; });
    const dist = G.distinct(), pity = G.pity(), daily = G.daily(), quests = G.quests();
    el.innerHTML = '<div class="hero"><div style="min-width:0">'
      + '<h1 class="h-desk">Les Archives du Grand Arbre<small>Chaque prénom, métier, ville, monstre et souvenir de Cyngenetic est une carte. Ouvre les enveloppes, remplis l’album, deviens CyngeneticMaster.</small></h1>'
      + '<div class="packPick" style="margin-top:14px">' + types.map(function (t) { return '<button type="button" data-t="' + t + '" aria-pressed="' + (t === ui.pack) + '" style="--pc:' + CM.PACKS[t].color + '"><span class="sw"></span><span>' + esc(CM.PACKS[t].short) + '</span><b>×' + inv[t] + '</b></button>'; }).join('') + '</div>'
      + '<div class="packStage"><div class="glow"></div><div id="hEnv">' + A.envHTML(ui.pack, inv[ui.pack], 'idle') + '</div></div>'
      + '<div class="row" style="justify-content:center">' + (inv[ui.pack] > 0 ? '<button class="cta" type="button" id="hOpen">' + CM.icon('env') + ' Ouvrir l’enveloppe</button>' : '<span class="desk-muted">Plus d’enveloppe Lignée pour l’instant.</span>' + (G.unlocked('market') ? '<button class="btn" type="button" id="hShop">' + CM.icon('shop') + ' Marché</button>' : '')) + '</div>'
      + '<p class="desk-muted" style="text-align:center;font-size:13px;margin:10px 0 0">' + esc(CM.PACKS[ui.pack].desc) + '</p></div>'
      + '<div class="sheet"><div class="tape"></div><h2>' + CM.icon('clock') + ' Le facteur passe</h2>'
      + '<div style="display:grid;gap:12px">'
      + '<div class="timer"><span>Prochaine Enveloppe Lignée gratuite</span><div class="spacer"></div><b id="hNext"></b></div><div class="bar"><i id="hBar"></i></div>'
      + '<div class="kv"><span>Réserve gratuite</span><b>' + Math.min(inv.lignee, G.maxFree()) + ' / ' + G.maxFree() + '</b></div>'
      + '<div class="kv"><span>Épique garantie dans</span><b>' + CM.plural(pity.e, 'enveloppe', 'enveloppes') + '</b></div>'
      + '<div class="kv"><span>Légendaire garantie dans</span><b>' + CM.plural(pity.l, 'enveloppe', 'enveloppes') + '</b></div>'
      + '<div class="kv"><span>Mythique garantie dans</span><b>' + CM.plural(pity.m, 'enveloppe', 'enveloppes') + '</b></div>'
      + '<div class="kv"><span>Ta collection</span><b>' + CM.fmt(dist) + ' / ' + CM.fmt(CM.TOTAL) + '</b></div><div class="bar aqua"><i style="width:' + Math.max(1, dist / CM.TOTAL * 100) + '%"></i></div>'
      + (G.freshCount() ? '<button class="btn" type="button" id="hFresh">' + CM.icon('album') + ' ' + CM.plural(G.freshCount(), 'nouvelle carte à voir', 'nouvelles cartes à voir') + '</button>' : '')
      + '<p class="note" style="margin:0">Psst : environ une enveloppe Lignée sur 60 cache une Master, ou même un Coffret Hélice…</p>'
      + '</div></div></div>'
      + '<div class="cols"><div class="sheet"><h2>' + CM.icon('gift') + ' Récompense du jour</h2>'
      + '<div class="cal">' + daily.list.map(function (d, i) {
        const got = i < daily.idx || (i === daily.idx && !daily.can && false);
        const now = i === daily.idx && daily.can;
        const pastToday = !daily.can && i === (daily.idx + 6) % 7;
        return '<div class="d' + (got || pastToday ? ' got' : '') + (now ? ' now' : '') + '"><span>Jour ' + (i + 1) + '</span>' + (d.pack ? A.envMini(CM.PACKS[d.pack].color) : CM.icon('dna').replace('class="ic ', 'class="ic " style="fill:#3fa300" ')) + '<span>' + (d.pack ? (d.n > 1 ? d.n + ' ' : '') + CM.PACKS[d.pack].short : d.cyn + ' Cyn') + '</span></div>';
      }).join('') + '</div>'
      + '<div class="row" style="margin-top:12px">' + (daily.can ? '<button class="cta sm" type="button" id="hDaily">' + CM.icon('gift') + ' Récupérer</button>' : '<span class="muted">Déjà récupérée. Reviens demain !</span>') + '<div class="spacer"></div><span class="mono muted" style="font-size:13px">Série : ' + daily.streak + ' j</span></div></div>'
      + '<div class="sheet"><h2>' + CM.icon('check') + ' Quêtes du jour</h2><p class="mono muted" style="margin:-6px 0 4px;font-size:12px">Nouvelles quêtes dans <span id="hQT"></span></p>'
      + quests.map(function (q) { return '<div class="quest' + (q.done ? ' done' : '') + '"><span class="ck">' + (q.done ? CM.icon('check') : '') + '</span><div><b>' + esc(q.text) + '</b><small>+' + CM.QUEST_XP + ' XP · +' + CM.QUEST_CYN + ' Cyn</small><div class="bar"><i style="width:' + (q.prog / q.goal * 100) + '%"></i></div></div><span class="mono" style="font-weight:700">' + q.prog + '/' + q.goal + '</span></div>'; }).join('')
      + '<p class="muted" style="margin:8px 0 0;font-size:13px">' + (G.questBonus() ? 'Bonus du jour récupéré !' : 'Les trois faites : +1 Enveloppe Lignée en bonus.') + '</p></div></div>'
      + cynBanner()
      + '<p class="credit">CyngeneticMaster v' + CM.VERSION + ' · un jeu d’<b>Aze Le Onze</b> · inspiré de Cyngenetic</p>';
    $$('.packPick button', el).forEach(function (b) { b.onclick = function () { ui.pack = b.dataset.t; S.click(); render(); }; });
    if ($('#hOpen')) $('#hOpen').onclick = function () { CM.Open.start(ui.pack); };
    $('#hEnv').onclick = function () { if (G.inv(ui.pack) > 0) CM.Open.start(ui.pack); };
    if ($('#hShop')) $('#hShop').onclick = function () { UI.go('market'); };
    if ($('#hFresh')) $('#hFresh').onclick = function () { ui.filter = 'new'; ui.page = 0; ui.set = null; const f = Object.keys(G.raw().fresh)[0]; if (f) ui.album = CM.card(f).album; UI.go('album'); };
    if ($('#hDaily')) $('#hDaily').onclick = function () {
      const rw = G.claimDaily();
      if (!rw) return;
      S.coin();
      const b = this.getBoundingClientRect(); UI.confetti(b.left + b.width / 2, b.top);
      G.toast('Récompense du jour : ' + (rw.pack ? rw.n + ' ' + CM.PACKS[rw.pack].name : rw.cyn + ' Cyn'), 'gift', '#c63d2c');
      render();
    };
    tickFn = function () {
      if (!$('#hNext')) return;
      const ms = G.msToNext();
      $('#hNext').textContent = ms ? CM.dur(ms) : 'réserve pleine';
      $('#hBar').style.width = (G.cycle() * 100) + '%';
      if ($('#hQT')) $('#hQT').textContent = CM.dur(CM.msToMidnight());
    };
    tickFn();
  }
  function cynBanner() {
    return '<a class="cynBanner" href="' + CM.CYN_URL + '" target="_blank" rel="noopener">' + CM.logo(64)
      + '<div><b>Le jeu d’origine : Cyngenetic</b><span>Toutes ces cartes viennent de Cyngenetic, le jeu d’arbre généalogique d’Aze Le Onze : fais naître des familles sur des siècles, en mode Normal, Royal, Zombie, Fictif ou Préhistoire.</span><em>Jouer à Cyngenetic ↗</em></div></a>';
  }

  /* ---------- album ---------- */
  function pageSize() { return innerWidth < 600 ? 30 : 48; }
  function album(el) {
    const a = CM.album(ui.album);
    if (ui.set && CM.set(ui.set).album !== a.id) ui.set = null;
    const dist = G.distinct();
    const pool = (ui.set ? [ui.set] : a.sets).reduce(function (o, sid) { return o.concat(CM.set(sid).cards); }, []);
    let list = pool.filter(function (id) {
      const c = CM.card(id), own = !!G.own(id);
      if (ui.filter === 'own' && !own) return false;
      if (ui.filter === 'miss' && own) return false;
      if (ui.filter === 'new' && !G.isFresh(id)) return false;
      if (ui.rar >= 0 && c.r !== ui.rar) return false;
      if (ui.q && norm(c.name).indexOf(ui.q) < 0) return false;
      return true;
    });
    const ps = pageSize(), pages = Math.max(1, Math.ceil(list.length / ps));
    ui.page = CM.clamp(ui.page, 0, pages - 1);
    const shown = list.slice(ui.page * ps, ui.page * ps + ps);
    const ap = G.albumProgress(a.id);
    el.innerHTML = '<h1 class="h-desk">Album<small>' + CM.fmt(dist) + ' cartes différentes sur ' + CM.fmt(CM.TOTAL) + ' (' + pct(dist, CM.TOTAL).toString().replace('.', ',') + ' %). Une série complète rapporte une récompense.</small></h1>'
      + '<div><div class="tabs">' + CM.ALBUMS.map(function (x) { const p = G.albumProgress(x.id); return '<button type="button" data-a="' + x.id + '" aria-pressed="' + (x.id === a.id) + '">' + CM.icon(x.icon) + esc(x.short) + ' <small>' + pct(p[0], p[1]).toString().replace('.', ',') + ' %</small></button>'; }).join('') + '</div>'
      + '<div class="sheet plain" style="border-radius:0 3px 3px 3px;display:grid;gap:14px"><div class="albumHead"><div style="min-width:0"><h2 style="font:normal 22px/1.15 var(--display);display:flex;gap:8px;align-items:center">' + CM.icon(a.icon).replace('class="ic ', 'class="ic " style="fill:' + a.color + ';width:26px;height:26px" ') + esc(a.name) + '</h2><p class="muted" style="margin:6px 0 0">' + esc(a.blurb) + '</p></div>'
      + '<div class="prog"><div class="kv"><span>Album</span><b>' + CM.fmt(ap[0]) + ' / ' + CM.fmt(ap[1]) + '</b></div><div class="bar"><i style="width:' + Math.max(0.5, ap[0] / ap[1] * 100) + '%"></i></div>'
      + '<div class="kv"><span>Famille de duel</span><b style="color:' + CM.FAMS[a.fam].color + '">' + CM.FAMS[a.fam].name + '</b></div></div></div>'
      + '<div class="sets"><button type="button" data-s="" aria-pressed="' + (!ui.set) + '">Tout l’album</button>' + a.sets.map(function (sid) { const p = G.setProgress(sid); return '<button type="button" data-s="' + sid + '" aria-pressed="' + (ui.set === sid) + '" class="' + (p[0] >= p[1] ? 'full' : '') + '">' + esc(CM.set(sid).name) + ' <small>' + p[0] + '/' + p[1] + '</small></button>'; }).join('') + '</div>'
      + '<div class="filters"><div class="seg">' + [['all', 'Toutes'], ['own', 'Trouvées'], ['miss', 'Manquantes'], ['new', 'Nouvelles']].map(function (f) { return '<button type="button" data-f="' + f[0] + '" aria-pressed="' + (ui.filter === f[0]) + '">' + f[1] + '</button>'; }).join('') + '</div>'
      + '<div class="seg"><button type="button" data-r="-1" aria-pressed="' + (ui.rar < 0) + '">Toutes</button>' + CM.RARITIES.map(function (r) { return '<button type="button" data-r="' + r.rank + '" aria-pressed="' + (ui.rar === r.rank) + '" title="' + r.name + '" style="padding:6px 8px">' + A.gem(r.rank).replace('class="cGem"', 'style="width:16px;height:16px;vertical-align:-3px"') + '</button>'; }).join('') + '</div>'
      + '<input id="alQ" type="search" placeholder="Chercher un nom…" value="' + esc(ui.qRaw || '') + '" style="flex:1;min-width:140px;padding:8px 10px;border-radius:5px;border:2px solid var(--ink);background:#fffaf0;font:500 14px var(--body)">'
      + (G.freshCount() ? '<button class="btn sm" type="button" id="alSeen">Tout marquer comme vu</button>' : '') + '</div></div></div>'
      + '<div class="grid" id="alG">' + (shown.length ? shown.map(function (id) {
        const c = CM.card(id), o = G.own(id);
        return o ? A.cardHTML(c, { fin: G.bestFin(id), lv: o[2], isNew: G.isFresh(id) }) : A.slotHTML(c);
      }).join('') : '<p class="desk-muted" style="grid-column:1/-1">Aucune carte ne correspond.</p>') + '</div>'
      + (pages > 1 ? '<div class="pager"><button class="btn sm" type="button" id="pgP"' + (ui.page ? '' : ' disabled') + '>←</button><span class="desk-muted">Page ' + (ui.page + 1) + ' / ' + pages + ' · ' + CM.fmt(list.length) + ' cartes</span><button class="btn sm" type="button" id="pgN"' + (ui.page < pages - 1 ? '' : ' disabled') + '>→</button></div>' : '');
    $$('.tabs button', el).forEach(function (b) { b.onclick = function () { ui.album = b.dataset.a; ui.set = null; ui.page = 0; S.tab(); render(); }; });
    $$('.sets button', el).forEach(function (b) { b.onclick = function () { ui.set = b.dataset.s || null; ui.page = 0; S.click(); render(); }; });
    $$('[data-f]', el).forEach(function (b) { b.onclick = function () { ui.filter = b.dataset.f; ui.page = 0; S.click(); render(); }; });
    $$('[data-r]', el).forEach(function (b) { b.onclick = function () { ui.rar = +b.dataset.r; ui.page = 0; S.click(); render(); }; });
    const qi = $('#alQ');
    qi.oninput = function () { ui.qRaw = qi.value; ui.q = norm(qi.value.trim()); ui.page = 0; const p = qi.selectionStart; render(); const n = $('#alQ'); n.focus(); try { n.setSelectionRange(p, p); } catch (e) {} };
    if ($('#alSeen')) $('#alSeen').onclick = function () { G.markAllSeen(); render(); };
    if ($('#pgP')) $('#pgP').onclick = function () { ui.page--; render(); window.scrollTo(0, 0); };
    if ($('#pgN')) $('#pgN').onclick = function () { ui.page++; render(); window.scrollTo(0, 0); };
    $$('#alG [data-id]').forEach(function (d) { d.onclick = function () { UI.cardDetail(d.dataset.id); }; });
    if (params.card) { const id = params.card; params.card = null; setTimeout(function () { UI.cardDetail(id); }, 50); }
  }

  /* ---------- jouer ---------- */
  function play(el) {
    const lv = G.level();
    const ready = G.exps().filter(function (e) { return Date.now() >= e.end; }).length;
    const tile = function (id, icon, col, name, txt, em, lock) {
      return '<button class="mode' + (lock ? ' locked' : '') + '" type="button" data-m="' + id + '" style="--mc:' + col + '"' + (lock ? ' data-lock="Niveau ' + lock + '"' : '') + '><span class="mi">' + CM.icon(icon) + '</span><span><b>' + name + '</b><span>' + txt + '</span>' + (em ? '<em>' + em + '</em>' : '') + '</span></button>';
    };
    el.innerHTML = '<h1 class="h-desk">Jouer<small>Tes cartes ne dorment pas dans l’album : elles se battent, voyagent et te font gagner des Cyn, de l’XP et des enveloppes.</small></h1>'
      + '<div class="modes">'
      + tile('tower', 'tower', '#c63d2c', 'La Tour des Lignées', '30 étages d’adversaires tirés de Cyngenetic, des gardiens tous les 5 étages, et Aze au sommet.', 'Étage ' + Math.min(CM.TOWER_N, G.towerBest() + 1) + ' / ' + CM.TOWER_N)
      + tile('free', 'duel', '#2f63b0', 'Duel libre', 'Un archiviste de ta force. La première victoire du jour donne une Enveloppe Lignée.', G.firstWinToday() ? 'Bonus du jour disponible' : 'Bonus du jour déjà pris')
      + tile('quiz', 'quiz', '#7b4fc4', 'Mémoire de Cyn', 'Un quiz de 10 questions sur l’univers de Cyngenetic. Sans-faute = Enveloppe Mémoire.', 'Meilleur : ' + G.stats().bestQuiz + '/10', lv < CM.UNLOCK.quiz ? CM.UNLOCK.quiz : 0)
      + tile('exp', 'map', '#b4642c', 'Expéditions', 'Envoie tes cartes explorer les archives pendant que tu fais autre chose.', G.exps().length + ' en cours' + (ready ? ' · ' + ready + ' à récupérer' : ''), lv < CM.UNLOCK.exp ? CM.UNLOCK.exp : 0)
      + tile('deck', 'deck', '#2e9e46', 'Ma lignée', 'Choisis les 6 cartes qui t’accompagnent en duel.', 'Puissance ' + G.deck().reduce(function (s, id) { return s + G.cardPower(id); }, 0))
      + '</div>' + cynBanner();
    $$('.mode', el).forEach(function (b) {
      b.onclick = function () {
        const m = b.dataset.m;
        S.tab();
        if (m === 'free') { CM.Duel.reset(); UI.go('duel', { mode: 'free', fresh: true }); }
        else UI.go(m);
      };
    });
  }

  /* ---------- expéditions ---------- */
  const team = {};
  function exps(el) {
    const lv = G.level(), slots = G.expSlots(), run = G.exps();
    el.innerHTML = '<div class="row"><button class="btn sm ghost" type="button" id="xBack" style="color:#cfe6d8">← Jouer</button></div>'
      + '<h1 class="h-desk">Expéditions<small>Choisis jusqu’à 3 cartes. Leur puissance donne la chance de réussite ; une carte de la même famille que la destination compte 25 % de plus. ' + run.length + ' / ' + slots + ' places utilisées.</small></h1>'
      + '<div class="exps">' + CM.EXPS.map(function (d) {
        const r = run.find(function (e) { return e.dest === d.id; });
        const locked = lv < d.lv;
        let body = '';
        if (locked) body = '<p class="muted" style="margin:0">' + CM.icon('lock') + ' Niveau ' + d.lv + ' requis.</p>';
        else if (r) {
          const left = r.end - Date.now();
          body = '<div class="team">' + r.ids.map(function (id) { return '<div style="--cw:70px">' + A.cardHTML(CM.card(id), { lv: G.lv(id), fin: G.bestFin(id) }) + '</div>'; }).join('') + '</div>'
            + '<div class="kv"><span>Chance de réussite</span><b>' + Math.round(r.chance * 100) + ' %</b></div>'
            + '<div class="bar gold"><i data-x="' + d.id + '" style="width:' + CM.clamp((Date.now() - r.start) / (r.end - r.start) * 100, 0, 100) + '%"></i></div>'
            + (left <= 0 ? '<button class="cta sm" type="button" data-claim="' + d.id + '">' + CM.icon('gift') + ' Récupérer</button>' : '<div class="kv"><span>Retour dans</span><b data-t="' + d.id + '">' + CM.dur(left) + '</b></div>');
        } else {
          const ids = (team[d.id] || []).filter(function (id) { return G.own(id) && !G.busy(id); });
          team[d.id] = ids;
          const ch = ids.length ? G.expChance(ids, d) : 0;
          body = '<div class="team" data-team="' + d.id + '">' + [0, 1, 2].map(function (i) { const id = ids[i]; return id ? '<div style="--cw:70px;cursor:pointer">' + A.cardHTML(CM.card(id), { lv: G.lv(id), fin: G.bestFin(id) }) + '</div>' : '<div class="slot"><b>+</b></div>'; }).join('') + '</div>'
            + '<div class="kv"><span>Puissance ' + (ids.length ? G.expPower(ids, d) : 0) + ' / ' + d.need + '</span><b>' + Math.round(ch * 100) + ' %</b></div><div class="bar' + (ch < 0.5 ? ' red' : '') + '"><i style="width:' + ch * 100 + '%"></i></div>'
            + '<div class="row"><button class="cta sm" type="button" data-go="' + d.id + '"' + (ids.length && run.length < slots ? '' : ' disabled') + '>Partir</button><button class="btn sm" type="button" data-auto="' + d.id + '">Équipe auto</button></div>';
        }
        return '<div class="sheet exp" style="--mc:' + CM.FAMS[d.fam].color + '"><div class="eh"><span class="ei">' + CM.icon(d.icon) + '</span><div><b>' + esc(d.name) + '</b><small>' + CM.durLong(d.dur) + ' · ' + CM.FAMS[d.fam].name + ' · ' + CM.fmt(d.cyn[0]) + '–' + CM.fmt(d.cyn[1]) + ' Cyn, ' + d.xp + ' XP' + (d.pack ? ', ' + Math.round(d.pack[1] * 100) + ' % ' + esc(CM.PACKS[d.pack[0]].name) : '') + '</small></div></div>'
          + '<p class="muted" style="margin:0;font-size:13px">' + esc(d.txt) + '</p>' + body + '</div>';
      }).join('') + '</div>';
    $('#xBack').onclick = function () { UI.go('play'); };
    $$('[data-team]', el).forEach(function (t) {
      t.onclick = function () {
        const d = G.expDest(t.dataset.team);
        const ex = {};
        Object.keys(team).forEach(function (k) { if (k !== d.id) team[k].forEach(function (id) { ex[id] = 1; }); });
        UI.pickCards({ title: 'Équipe pour « ' + d.name + ' »', max: 3, exclude: ex, selected: team[d.id], disableBusy: true, hint: 'Les cartes ' + CM.FAMS[d.fam].name + ' comptent 25 % de plus ici.' }).then(function (sel) { if (sel) { team[d.id] = sel; render(); } });
      };
    });
    $$('[data-auto]', el).forEach(function (b) {
      b.onclick = function () {
        const d = G.expDest(b.dataset.auto);
        const ex = {};
        Object.keys(team).forEach(function (k) { if (k !== d.id) team[k].forEach(function (id) { ex[id] = 1; }); });
        G.exps().forEach(function (e) { e.ids.forEach(function (id) { ex[id] = 1; }); });
        const ids = Object.keys(G.raw().own).filter(function (id) { return !ex[id]; }).map(function (id) { const c = CM.card(id); return { id: id, p: G.cardPower(id) * (c.fam === d.fam ? 1.25 : 1) }; }).sort(function (x, y) { return y.p - x.p; });
        // l'équipe la plus faible qui atteint 100 %, sinon les 3 meilleures
        let pick = ids.slice(0, 3).map(function (x) { return x.id; });
        for (let i = ids.length - 3; i >= 0; i--) { const t = ids.slice(i, i + 3).map(function (x) { return x.id; }); if (t.length === 3 && G.expChance(t, d) >= 1) { pick = t; break; } }
        team[d.id] = pick; S.click(); render();
      };
    });
    $$('[data-go]', el).forEach(function (b) { b.onclick = function () { if (G.startExp(b.dataset.go, team[b.dataset.go] || [])) { S.paper(); team[b.dataset.go] = []; G.toast('L’expédition est partie !', 'map', '#b4642c'); render(); } }; });
    $$('[data-claim]', el).forEach(function (b) {
      b.onclick = function () {
        const r = G.claimExp(b.dataset.claim);
        if (!r) return;
        if (r.ok) S.win(); else S.lose();
        UI.modal('<div class="sheet plain levelUp"><span class="stampx" style="font-size:22px;color:' + (r.ok ? '#2c7400' : '#c63d2c') + '">' + (r.ok ? 'Réussite' : 'Échec') + '</span><h3 style="font:normal 20px/1.2 var(--display)">' + esc(r.dest.name) + '</h3>'
          + '<p style="margin:0">' + (r.ok ? 'Tes cartes reviennent les bras chargés de trouvailles.' : 'Tes cartes reviennent bredouilles… mais avec quelques Cyn quand même.') + '</p>'
          + '<div class="rewards">' + UI.rewardsHTML({ cyn: r.cyn, xp: r.xp, packs: r.pack ? { [r.pack]: 1 } : {} }) + '</div><button class="cta sm" type="button" id="xOk">Continuer</button></div>', 'narrow');
        $('#xOk').onclick = UI.closeModal;
        UI._onClose = function () { render(); };
      };
    });
    tickFn = function () {
      let redraw = false;
      G.exps().forEach(function (e) {
        const t = el.querySelector('[data-t="' + e.dest + '"]'), bar = el.querySelector('[data-x="' + e.dest + '"]');
        const left = e.end - Date.now();
        if (t) { if (left <= 0) redraw = true; else t.textContent = CM.dur(left); }
        if (bar) bar.style.width = CM.clamp((Date.now() - e.start) / (e.end - e.start) * 100, 0, 100) + '%';
      });
      if (redraw && !modalOpen) render();
    };
  }

  /* ---------- marché ---------- */
  function market(el) {
    const m = G.market();
    const plan = G.sellPlan('surplus'), planAll = G.sellPlan('all');
    el.innerHTML = '<h1 class="h-desk">Le Marché<small>Le Comptoir change ses cartes toutes les 4 heures. Une enveloppe est en promotion à chaque fois.</small></h1>'
      + '<div class="sheet"><div class="tape"></div><h2>' + CM.icon('shop') + ' Le Comptoir de Cyn<span class="more mono muted" style="margin-left:auto;font-size:12px">nouvelles cartes dans <b id="mT"></b></span></h2>'
      + '<div class="offers">' + m.offers.map(function (o, i) {
        const c = CM.card(o.id), own = G.own(o.id);
        return '<div class="offer">' + A.cardHTML(c, {}) + '<div class="price">' + CM.icon('dna') + CM.fmt(o.price) + '</div>'
          + (o.sold ? '<span class="pill">Acheté</span>' : '<button class="btn sm" type="button" data-buy="' + i + '"' + (G.cyn() >= o.price ? '' : ' disabled') + '>' + (own ? 'Acheter (déjà ×' + own[0] + ')' : 'Acheter') + '</button>') + '</div>';
      }).join('') + '</div></div>'
      + '<div class="sheet"><h2>' + CM.icon('env') + ' Enveloppes</h2><div class="shopPacks">' + ['lignee', 'registre', 'memoire', 'mondes', 'master'].map(function (t) {
        const p = G.packPrice(t), deal = m.deal === t;
        return '<div class="shopPack">' + A.envHTML(t, null, '') + '<b>' + esc(CM.PACKS[t].name) + '</b><small>' + esc(CM.PACKS[t].desc) + '</small>'
          + (deal ? '<span class="stampx" style="font-size:12px">Promo −30 %</span>' : '')
          + '<button class="cta sm aqua" type="button" data-pack="' + t + '"' + (G.cyn() >= p ? '' : ' disabled') + '>' + CM.icon('dna') + ' ' + CM.fmt(p) + '</button></div>';
      }).join('') + '</div></div>'
      + '<div class="sheet"><h2>' + CM.icon('sell') + ' Vendre les doublons</h2>'
      + '<p style="margin:0 0 12px">Chaque doublon se revend selon sa rareté : ' + CM.RARITIES.map(function (r) { return r.name.toLowerCase() + ' ' + r.sell; }).join(', ') + ' Cyn.</p>'
      + '<div style="display:grid;gap:10px">'
      + '<div class="kv"><span>Surplus (garde de quoi fusionner jusqu’au niveau 5)</span><b>' + CM.plural(plan.copies, 'carte', 'cartes') + ' · ' + CM.fmt(plan.cyn) + ' Cyn</b></div>'
      + '<button class="btn" type="button" id="mSell1"' + (plan.copies ? '' : ' disabled') + '>Vendre le surplus</button>'
      + '<div class="kv"><span>Tous les doublons (garde un exemplaire)</span><b>' + CM.plural(planAll.copies, 'carte', 'cartes') + ' · ' + CM.fmt(planAll.cyn) + ' Cyn</b></div>'
      + '<button class="btn red" type="button" id="mSell2"' + (planAll.copies ? '' : ' disabled') + '>Vendre tous les doublons</button></div></div>';
    $$('[data-buy]', el).forEach(function (b) {
      b.onclick = function () {
        const o = m.offers[+b.dataset.buy];
        const res = G.buyOffer(+b.dataset.buy);
        if (!res) return;
        S.coin();
        G.toast('Acheté : ' + CM.card(o.id).name + (res.isNew ? ' (nouvelle !)' : ''), 'shop', '#2f63b0');
        render();
      };
    });
    $$('[data-pack]', el).forEach(function (b) {
      b.onclick = function () {
        const t = b.dataset.pack;
        if (!G.buyPack(t)) return;
        S.coin();
        UI.modal('<div class="sheet plain levelUp"><div style="--ew:140px">' + A.envHTML(t, null, 'idle') + '</div><h3 style="font:normal 20px/1.2 var(--display)">' + esc(CM.PACKS[t].name) + ' achetée</h3>'
          + '<div class="row" style="justify-content:center"><button class="cta sm" type="button" id="bOpen">L’ouvrir maintenant</button><button class="btn" type="button" id="bLater">Plus tard</button></div></div>', 'narrow');
        $('#bOpen').onclick = function () { UI.closeModal(); CM.Open.start(t); };
        $('#bLater').onclick = UI.closeModal;
        UI._onClose = function () { if (cur === 'market') render(); };
      };
    });
    const sell = function (mode) {
      const p = G.sellPlan(mode);
      UI.confirm(mode === 'all' ? 'Vendre tous les doublons ?' : 'Vendre le surplus ?', CM.plural(p.copies, 'carte sera vendue', 'cartes seront vendues') + ' pour ' + CM.fmt(p.cyn) + ' Cyn. Tu garderas au moins un exemplaire de chaque carte.', 'Vendre', function () {
        const r = G.sellAll(mode);
        S.coin();
        G.toast('Vendu : ' + CM.plural(r.copies, 'carte', 'cartes') + ' pour ' + CM.fmt(r.cyn) + ' Cyn', 'dna', '#3fa300');
        render();
      });
    };
    $('#mSell1').onclick = function () { sell('surplus'); };
    $('#mSell2').onclick = function () { sell('all'); };
    tickFn = function () { const t = $('#mT'); if (!t) return; const ms = G.market().next; t.textContent = CM.dur(ms); if (ms < 1500) setTimeout(render, 1600); };
    tickFn();
  }

  /* ---------- profil ---------- */
  function profile(el) {
    const xi = G.xpInfo(), s = G.stats(), set = G.settings();
    el.innerHTML = '<h1 class="h-desk">Profil<small>Ta fiche d’archiviste, tes succès et les réglages.</small></h1>'
      + '<div class="cols"><div class="sheet"><div class="tape"></div><h2>' + CM.icon('user') + ' Fiche d’archiviste</h2>'
      + '<div style="display:grid;gap:12px"><label class="field" for="pName">Ton nom<input id="pName" maxlength="24" value="' + esc(G.name()) + '"></label>'
      + '<div class="hand" style="font-size:22px;line-height:1;color:#0074dc">' + esc(G.title()) + '</div>'
      + '<div class="kv"><span>Niveau ' + xi.level + '</span><b>' + CM.fmt(xi.into) + ' / ' + CM.fmt(xi.need) + ' XP</b></div><div class="bar"><i style="width:' + (xi.into / xi.need * 100) + '%"></i></div>'
      + '<div class="stats">'
      + [[CM.fmt(G.distinct()), 'cartes différentes'], [G.setsDone(), 'séries complètes'], [CM.fmt(s.packs), 'enveloppes ouvertes'], [s.duelsW, 'duels gagnés'], [G.towerBest() + ' / ' + CM.TOWER_N, 'étages de la Tour'], [s.quizPerfect, 'sans-faute au quiz'], [s.exp, 'expéditions'], [CM.fmt(s.cynEarned), 'Cyn gagnés'], [G.achCount() + ' / ' + CM.ACH.length, 'succès']].map(function (x) { return '<div class="stat"><b>' + x[0] + '</b><small>' + x[1] + '</small></div>'; }).join('')
      + '</div></div></div>'
      + '<div class="sheet"><h2>' + CM.icon('cards') + ' Dos de carte</h2><div class="backs">' + CM.BACKS.map(function (b) {
        const ok = xi.level >= b.lv;
        return '<button type="button" data-b="' + b.id + '" aria-pressed="' + (G.back() === b.id) + '"' + (ok ? '' : ' disabled') + '>' + A.backHTML(b.id) + '<span>' + esc(b.name) + (ok ? '' : ' · niv. ' + b.lv) + '</span></button>';
      }).join('') + '</div></div></div>'
      + '<div class="sheet"><h2>' + CM.icon('trophy') + ' Succès<span class="more mono muted" style="margin-left:auto;font-size:13px">' + G.achCount() + ' / ' + CM.ACH.length + ' · +' + CM.ACH_CYN + ' Cyn et +' + CM.ACH_XP + ' XP chacun</span></h2><div class="achs">'
      + CM.ACH.map(function (a) { const got = G.hasAch(a[0]); return '<div class="ach' + (got ? ' got' : '') + '"><span class="md">' + CM.icon(a[3]) + '</span><div><b>' + esc(a[1]) + '</b><small>' + esc(a[2]) + '</small></div></div>'; }).join('') + '</div></div>'
      + '<div class="cols"><div class="sheet"><h2>' + CM.icon('sound') + ' Réglages</h2>'
      + '<label class="toggle" for="sSnd">Sons<input type="checkbox" id="sSnd"' + (set.sound ? ' checked' : '') + '></label>'
      + '<label class="toggle" for="sVol">Volume<input type="range" id="sVol" min="0" max="1" step="0.05" value="' + set.vol + '" style="width:140px;accent-color:#3fa300"></label>'
      + '<label class="toggle" for="sFast">Ouverture rapide des enveloppes<input type="checkbox" id="sFast"' + (set.fast ? ' checked' : '') + '></label>'
      + '<label class="toggle" for="sCalm">Animations réduites<input type="checkbox" id="sCalm"' + (set.calm ? ' checked' : '') + '></label>'
      + '<h2 style="margin-top:18px">' + CM.icon('lock') + ' Sauvegarde</h2>'
      + '<p class="muted" style="margin:0 0 10px;font-size:13px">La partie est gardée dans ce navigateur. Pour la déplacer, copie ce code et colle-le sur l’autre appareil.</p>'
      + '<div class="row"><button class="btn sm" type="button" id="sExp">Copier mon code de sauvegarde</button></div>'
      + '<label class="field" for="sImp" style="margin-top:10px">Coller un code de sauvegarde<textarea id="sImp" placeholder="CYNM1:…"></textarea></label>'
      + '<div class="row" style="margin-top:8px"><button class="btn sm" type="button" id="sLoad">Charger ce code</button><div class="spacer"></div><button class="btn sm red" type="button" id="sReset">Tout effacer</button></div></div>'
      + '<div class="sheet"><h2>' + CM.icon('book') + ' À propos</h2>'
      + '<p style="margin:0 0 10px"><b>CyngeneticMaster</b> v' + CM.VERSION + ' : la version « Master » de Cyngenetic, où tout l’univers du jeu devient des cartes à collectionner.</p>'
      + '<p style="margin:0 0 10px">Un jeu d’<b>Aze Le Onze</b>.</p>'
      + '<p class="muted" style="margin:0 0 12px;font-size:13px">' + CM.fmt(CM.TOTAL) + ' cartes, toutes tirées des données de Cyngenetic : prénoms des 9 pays, métiers, passions, villes, guerres, évènements, races, classes, pouvoirs et bestiaire du mode Fictif, ères, découvertes, bêtes et totems de la Préhistoire, succès, thèmes, cadres, titres et Chroniques de Cyn.</p>'
      + '<div class="row"><button class="btn sm" type="button" id="sNotes">Notes de mise à jour</button><a class="btn sm" href="' + CM.CYN_URL + '" target="_blank" rel="noopener">' + CM.icon('link') + ' Cyngenetic</a></div></div></div>'
      + cynBanner();
    $('#pName').onchange = function () { G.setName(this.value); G.toast('Nom enregistré', 'check'); };
    $$('.backs button', el).forEach(function (b) { b.onclick = function () { G.setBack(b.dataset.b); S.click(); render(); }; });
    $('#sSnd').onchange = function () { G.setSetting('sound', this.checked); if (this.checked) S.good(); };
    $('#sVol').oninput = function () { G.setSetting('vol', +this.value); };
    $('#sVol').onchange = function () { S.click(); };
    $('#sFast').onchange = function () { G.setSetting('fast', this.checked); };
    $('#sCalm').onchange = function () { G.setSetting('calm', this.checked); };
    $('#sExp').onclick = function () {
      const code = G.exportCode();
      const ta = $('#sImp');
      const fallback = function () { ta.value = code; ta.select(); G.toast('Le code est dans la case ci-dessous : copie-le.', 'lock', '#2f63b0'); };
      try { navigator.clipboard.writeText(code).then(function () { G.toast('Code copié !', 'check'); }, fallback); } catch (e) { fallback(); }
    };
    $('#sLoad').onclick = function () {
      const v = $('#sImp').value;
      UI.confirm('Charger ce code ?', 'La partie actuelle sera remplacée par celle du code.', 'Charger', function () {
        if (G.importCode(v)) { G.toast('Sauvegarde chargée', 'check'); UI.go('home'); } else G.toast('Ce code ne marche pas : vérifie qu’il commence par CYNM1:', 'close', '#c63d2c');
      });
    };
    $('#sReset').onclick = function () { UI.confirm('Tout effacer ?', 'Ta collection, tes niveaux et tes Cyn seront perdus pour de bon.', 'Tout effacer', function () { G.reset(); CM.Duel.reset(); UI.go('home'); UI.welcome(); }); };
    $('#sNotes').onclick = UI.notes;
  }

  /* ---------- bienvenue et notes ---------- */
  UI.welcome = function () {
    queue(function () {
      UI.modal('<div class="sheet levelUp" style="text-align:left;justify-items:stretch"><div class="tape"></div>'
        + '<div class="row">' + CM.logo(54) + '<div><h3 style="font:normal 24px/1.1 var(--display)">Bienvenue aux Archives</h3><span class="hand" style="font-size:20px;color:#0074dc">CyngeneticMaster, un jeu d’Aze Le Onze</span></div></div>'
        + '<p style="margin:0">Cyn, l’étincelle d’ADN qui garde le Grand Arbre, a rangé tous les souvenirs de Cyngenetic dans des enveloppes : ' + CM.fmt(CM.TOTAL) + ' cartes à collectionner.</p>'
        + '<ul style="margin:0;padding-left:20px;line-height:1.6"><li>Une <b>Enveloppe Lignée</b> gratuite arrive toutes les 8 minutes.</li><li>Six raretés, de Commune à <b>Mythique</b>, et des finitions Brillante, Dorée et Hélice.</li><li>Les cartes se battent en <b>duel</b>, partent en <b>expédition</b> et nourrissent le <b>quiz</b>.</li><li>Les niveaux, quêtes du jour et succès rapportent Cyn et enveloppes.</li></ul>'
        + '<p style="margin:0">Pour commencer, tu as 2 Enveloppes Lignée et une Enveloppe Master.</p>'
        + '<button class="cta" type="button" id="wGo">Ouvrir ma première enveloppe</button></div>', 'narrow');
      $('#wGo').onclick = function () { UI.closeModal(); UI.go('home'); setTimeout(function () { CM.Open.start('master'); }, 200); };
    });
  };
  UI.notes = function () {
    UI.modal('<div class="sheet plain" style="display:grid;gap:14px"><h2 style="font:normal 22px/1.2 var(--display);padding-right:40px">Notes de mise à jour</h2>'
      + CM.PATCHNOTES.map(function (n) { return '<div><b class="mono">v' + n.v + '</b> <span class="muted mono">' + n.date + '</span><ul style="margin:6px 0 0;padding-left:20px;line-height:1.55">' + n.items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul></div>'; }).join('')
      + '<p class="muted" style="margin:0">Un jeu d’Aze Le Onze.</p></div>');
  };

  /* ---------- horloge ---------- */
  let lastNav = '';
  UI.tick = function () {
    const n = G.tick();
    if (n > 0 && cur === 'home' && !CM.Open.isOpen()) render();
    if (tickFn) try { tickFn(); } catch (e) { console.error(e); }
    const sig = G.freshCount() + '|' + G.daily().can + '|' + G.exps().filter(function (e) { return Date.now() >= e.end; }).length;
    if (sig !== lastNav) { lastNav = sig; navUpdate(); }
  };
  addEventListener('hashchange', function () {
    const h = location.hash.slice(1);
    if (h === UI._hash) return;
    if (VIEWS.indexOf(h) >= 0 && h !== cur && h !== 'duel') UI.go(h);
  });
})(window.CM);
