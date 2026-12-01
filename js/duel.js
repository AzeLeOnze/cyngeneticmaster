/* CyngeneticMaster — la Joute des Lignées : duels en 5 manches (Force, Esprit, Aura), Tour des Lignées (30 étages),
 * duel libre et choix de la lignée de 6 cartes. */
(function (CM) {
  'use strict';
  const $ = CM.$, G = CM.G, A = CM.Art, S = CM.Snd, esc = CM.esc;
  const DU = CM.Duel = {};

  CM.TOWER = [
    ['Léon le Tonnelier', '🛢️', ['met', 'anc'], 'Il parie ses tonneaux à chaque veillée.'],
    ['Perrine la Lavandière', '🧺', ['anc', 'vil'], 'Elle connaît tous les prénoms du lavoir.'],
    ['Le Gobelin chapardeur', '👺', ['fic'], 'Il a volé ses cartes, mais il les joue bien.'],
    ['La Chasseuse de rennes', '🦌', ['pre'], 'Patiente comme au gué, rapide comme sa sagaie.'],
    ['Maître Gaspard, notaire', '📜', ['anc', 'met', 'his'], 'Il a lu tous les registres. Premier gardien de la Tour.', 1],
    ['Le Ménestrel elfe', '🧝', ['fic'], 'Ses cartes chantent avant d’attaquer.'],
    ['La Hyène des cavernes', '🐆', ['pre'], 'Elle rôde autour des faibles.'],
    ['Le Chansonnier de Montmartre', '🎩', ['met', 'his'], 'Une chanson par manche gagnée.'],
    ['Le Kobold sournois', '🦎', ['fic'], 'Méfie-toi de son Sursaut.'],
    ['Le Chaman du clan', '🔥', ['pre'], 'Il garde le feu des premiers depuis 12 000 ans.', 1],
    ['La Comtesse d’Augsbourg', '👑', ['his', 'vil', 'anc'], 'Elle collectionne les villes comme des bijoux.'],
    ['Thyra, brasseuse naine', '⛏️', ['fic', 'pre'], 'Dure comme la pierre de ses tunnels.'],
    ['Le Mammouth laineux', '🦣', ['pre'], 'Il ne joue pas : il piétine.'],
    ['La Chasseuse de tornades', '🌪️', ['met', 'his', 'vil'], 'Toujours là où ça souffle.'],
    ['L’Ogre des marais', '👹', ['fic'], 'Il a déjà croqué trois fées cette semaine.', 1],
    ['L’Astronaute', '🚀', ['met', 'his', 'cyn'], 'Elle a vu le Grand Arbre depuis l’espace.'],
    ['La Druidesse sylvestre', '🌿', ['fic', 'pre'], 'Elle parle aux racines.'],
    ['Le Tigre à dents de sabre', '🐯', ['pre'], 'Un seul coup de griffe suffit.'],
    ['La Cheffe de clan', '🪓', ['fic', 'anc'], 'Quarante générations de chefs derrière elle.'],
    ['L’Étincelle froide', '🧊', ['cyn', 'his', 'fic', 'pre'], 'L’étincelle calculatrice qui défia Cyn. Les duels existent à cause d’elle.', 1],
    ['Le Vampire satyre', '🦇', ['fic'], 'Il draine l’aura de ses adversaires.'],
    ['La Reine des fées', '🧚', ['fic', 'cyn'], 'Deux mille ans de vie, et pas une partie perdue.'],
    ['L’Ours des cavernes', '🐻', ['pre'], 'Il se régénère entre les manches.'],
    ['Le Roi des revenants', '🧟', ['anc', 'his', 'fic'], 'Même mort, il garde le nom de ses parents.'],
    ['Rypoint', '🤖', ['cyn', 'fic'], 'Un protogen orange venu d’une autre course. Rareté brillante.', 1],
    ['La Liche', '☠️', ['fic'], 'Ses cartes ne meurent jamais vraiment.'],
    ['Le Chat de l’arbre', '🐈', ['cyn', 'anc'], 'Il dort sur une branche et ne perd jamais.'],
    ['La Comète', '☄️', ['cyn', 'pre', 'his'], 'Elle passe tous les mille ans. C’est maintenant.'],
    ['Le Dragon des Enfers', '🐉', ['fic', 'pre'], 'Le souffle de feu, en carte.'],
    ['Aze', '🌟', ['anc', 'met', 'vil', 'his', 'fic', 'pre', 'cyn'], 'Le créateur de Cyngenetic t’attend au sommet de la Tour.', 1]
  ];
  CM.TOWER_N = CM.TOWER.length;

  function opDeck(seed, albums, avgR, lv) {
    const r = CM.rng(seed);
    const out = [], used = {};
    let guard = 0;
    while (out.length < 6 && guard++ < 400) {
      const rr = CM.clamp(Math.round(avgR + (r() - 0.5) * 1.8), 0, 5);
      const list = albums.map(CM.album).filter(function (a) { return CM.POOL[a.id][rr].length; });
      if (!list.length) continue;
      const a = CM.weighted(list, function (x) { return x.weight; }, r);
      const pool = CM.POOL[a.id][rr];
      const c = pool[Math.floor(r() * pool.length)];
      if (used[c.id]) continue;
      used[c.id] = 1;
      out.push({ id: c.id, c: c, lv: lv, fin: r() < 0.06 ? 1 : 0 });
    }
    return out;
  }
  DU.floorInfo = function (f) {
    const T = CM.TOWER[f - 1];
    const boss = !!T[4];
    return { n: f, name: T[0], av: T[1], albums: T[2], txt: T[3], boss: boss, avgR: 0.3 + f * 0.15 + (boss ? 0.5 : 0), lv: f >= 28 ? 4 : f >= 22 ? 3 : f >= 12 ? 2 : 1, diff: Math.min(0.95, 0.45 + f * 0.017) };
  };
  DU.floorReward = function (f, first) {
    if (!first) return { cyn: 30 + 5 * f, xp: 40, packs: {} };
    const p = { lignee: 1 };
    if (f % 5 === 0) p.master = 1;
    if (f === CM.TOWER_N) p.helice = 1;
    return { cyn: 80 + 25 * f, xp: 100 + 12 * f, packs: p };
  };

  /* ---------- moteur ---------- */
  let D = null;
  function mine() {
    let ids = G.deck();
    if (ids.length < 6) { ids = ids.concat(G.bestCards(6 - ids.length, ids.reduce(function (o, id) { o[id] = 1; return o; }, {}))); G.setDeck(ids); }
    return ids.map(function (id) { return { id: id, c: CM.card(id), lv: G.lv(id), fin: G.bestFin(id) }; });
  }
  function base(x, k) { return CM.statOf(x.c, k, x.lv, x.fin) + (x.c.fam === D.terrain ? 2 : 0); }
  function value(x, k, vs, boost) {
    const parts = [];
    let v = CM.statOf(x.c, k, x.lv, x.fin);
    if (x.c.fam === D.terrain) { v += 2; parts.push('+2 terrain'); }
    const f = CM.FAMS[x.c.fam];
    if (f && f.beats && vs && vs.c.fam === f.beats) { v += 3; parts.push('+3 avantage'); }
    if (boost) { v += 4; parts.push('+4 sursaut'); }
    return { v: v, parts: parts };
  }
  function aiPick(k) {
    const av = D.op.filter(function (x) { return !x.used; });
    const mineLeft = D.me.filter(function (x) { return !x.used; });
    if (Math.random() > D.diff) return { x: CM.pick(av), boost: false };
    const pBest = Math.max.apply(null, mineLeft.map(function (x) { return base(x, k); }));
    const vals = av.map(function (x) { return { x: x, v: base(x, k) }; }).sort(function (a, b) { return a.v - b.v; });
    const win = vals.filter(function (o) { return o.v > pBest; });
    if (win.length) return { x: win[0].x, boost: false };
    if (D.opBoost) { const wb = vals.filter(function (o) { return o.v + 4 > pBest; }); if (wb.length) return { x: wb[0].x, boost: true }; }
    // perdu d'avance : on sacrifie la carte la plus faible
    const dump = av.slice().sort(function (a, b) { return CM.powerOf(a.c, a.lv, a.fin) - CM.powerOf(b.c, b.lv, b.fin); })[0];
    return { x: dump, boost: false };
  }
  DU.start = function (opts) {
    const me = mine();
    if (me.length < 6) return false;
    const trials = CM.shuffle([0, 1, 2, Math.floor(Math.random() * 3), Math.floor(Math.random() * 3)]);
    let op, info;
    if (opts.mode === 'tower') {
      info = DU.floorInfo(opts.floor);
      op = opDeck('tour' + opts.floor + ':' + Date.now(), info.albums, info.avgR, info.lv);
    } else {
      const avg = me.reduce(function (s, x) { return s + x.c.r; }, 0) / me.length;
      const lvAvg = me.reduce(function (s, x) { return s + x.lv; }, 0) / me.length;
      const anc = CM.pick(CM.POOL.anc[CM.clamp(Math.round(avg), 0, 4)]);
      const C = CM.D.countries[anc.country];
      const city = CM.pick(Object.keys(C.cities));
      info = { name: anc.name + ' de ' + city, av: anc.art.sex === 'F' ? '👩' : '👨', albums: CM.ALBUMS.map(function (a) { return a.id; }), txt: 'Un archiviste de passage, d’une force proche de la tienne.', avgR: avg - 0.15 + Math.random() * 0.3, lv: Math.max(1, Math.round(lvAvg)), diff: 0.6 };
      op = opDeck('libre' + Date.now(), info.albums, info.avgR, info.lv);
    }
    D = { mode: opts.mode, floor: opts.floor || 0, info: info, me: me, op: op, trials: trials, round: 0, wins: [0, 0], res: [], terrain: CM.pick(['hist', 'fic', 'pre', 'cyn']), boost: true, opBoost: true, boostOn: false, sel: null, busy: false, diff: info.diff, done: false };
    if (opts.mode === 'tower') D.terrain = CM.album(info.albums[0]).fam;
    return true;
  };

  /* ---------- écran du duel ---------- */
  let root = null;
  DU.view = function (el, params) {
    root = el;
    if (!D || params.fresh) {
      if (!DU.start(params)) {
        el.innerHTML = '<div class="sheet"><h2>' + CM.icon('duel') + ' Il te faut 6 cartes</h2><p>Ouvre quelques enveloppes pour avoir au moins 6 cartes, puis reviens défier les archivistes.</p><button class="cta" type="button" id="goHome">Ouvrir des enveloppes</button></div>';
        $('#goHome').onclick = function () { CM.UI.go('home'); };
        return;
      }
    }
    render();
  };
  function famTag(f) { return '<span class="ftag" style="background:' + CM.FAMS[f].color + '">' + CM.FAMS[f].name + '</span>'; }
  function render() {
    const el = root;
    const k = D.trials[D.round];
    const pips = function (side) { return D.res.map(function (r) { return '<span class="' + (r === side ? 'w' : r === -1 ? '' : 'l') + '"></span>'; }).join('') + '<span></span>'.repeat(Math.max(0, 5 - D.res.length)); };
    el.innerHTML = '<div class="duel">'
      + '<div class="row"><button class="btn sm ghost" type="button" id="dQuit" style="color:#cfe6d8">← Abandonner</button><div class="spacer"></div><span class="desk-muted mono" style="font-size:13px">' + (D.mode === 'tower' ? 'Tour · étage ' + D.floor : 'Duel libre') + ' · manche ' + Math.min(5, D.round + 1) + '/5</span></div>'
      + '<div class="duelTop"><div class="who"><span class="av">' + CM.logo(30) + '</span><div><b>' + esc(G.name()) + '</b><small>Ta lignée</small><div class="pips">' + pips(0) + '</div></div></div>'
      + '<div class="score">' + D.wins[0] + '<i>–</i>' + D.wins[1] + '</div>'
      + '<div class="who op"><div><b>' + esc(D.info.name) + '</b><small>' + (D.info.boss ? 'Gardien d’étage' : 'Adversaire') + '</small><div class="pips" style="justify-content:flex-end">' + pips(1) + '</div></div><span class="av">' + D.info.av + '</span></div></div>'
      + '<div class="opHand" id="opHand">' + D.op.map(function (x) { return A.cardHTML(x.c, { lv: x.lv, fin: x.fin }).replace('class="card', 'class="card' + (x.used ? ' used' : '')); }).join('') + '</div>'
      + '<div class="arena"><div class="side" id="slotMe"></div>'
      + '<div class="vs"><div class="trial"><div style="text-align:center"><b>' + CM.STATS[k] + '</b><br><small>' + CM.STATN[k] + '</small></div></div>'
      + '<div class="terrain">Terrain : ' + famTag(D.terrain) + ' (+2)</div><div class="val" id="vMe"></div><div class="bonus" id="bMe"></div><div class="val" id="vOp"></div><div class="bonus" id="bOp"></div></div>'
      + '<div class="side" id="slotOp"></div></div>'
      + '<div class="hand" id="hand">' + D.me.map(function (x, i) {
        const v = x.used ? '' : '<span class="tv">' + CM.STATS[k] + ' ' + base(x, k) + '</span>';
        return '<div class="hc' + (x.used ? ' used' : '') + (D.sel === i ? ' sel' : '') + '" data-i="' + i + '">' + A.cardHTML(x.c, { lv: x.lv, fin: x.fin }) + v + '</div>';
      }).join('') + '</div>'
      + '<div class="row" style="justify-content:center"><button class="boost" type="button" id="dBoost" aria-pressed="' + D.boostOn + '"' + (D.boost ? '' : ' disabled') + '>' + CM.icon('dna') + ' Sursaut de Cyn (+4, une fois)</button>'
      + '<button class="cta sm" type="button" id="dPlay"' + (D.sel == null ? ' disabled' : '') + '>Jouer cette carte</button></div>'
      + '<p class="desk-muted" style="text-align:center;font-size:13px;margin:0">' + famTag('hist') + ' bat ' + famTag('pre') + ' · ' + famTag('pre') + ' bat ' + famTag('fic') + ' · ' + famTag('fic') + ' bat ' + famTag('hist') + ' (+3). ' + famTag('cyn') + ' est neutre.</p></div>';
    $('#dQuit').onclick = function () { if (D.done) { CM.UI.go('play'); return; } CM.UI.confirm('Abandonner le duel ?', 'La manche en cours compte comme une défaite.', 'Abandonner', function () { G.duelResult(false); D = null; CM.UI.go(DUback()); }); };
    $('#dBoost').onclick = function () { if (!D.boost || D.busy) return; D.boostOn = !D.boostOn; this.setAttribute('aria-pressed', String(D.boostOn)); S.click(); };
    $('#dPlay').onclick = play;
    CM.$$('#hand .hc').forEach(function (c) {
      c.onclick = function () {
        if (D.busy || D.done) return;
        const i = +c.dataset.i;
        if (D.me[i].used) return;
        if (D.sel === i) { play(); return; }
        D.sel = i; S.click();
        CM.$$('#hand .hc').forEach(function (o) { o.classList.toggle('sel', +o.dataset.i === i); });
        $('#dPlay').disabled = false;
      };
    });
  }
  function DUback() { return D && D.mode === 'tower' ? 'tower' : 'play'; }
  function countUp(el, to, ms) {
    const t0 = performance.now();
    return new Promise(function (res) {
      const fallback = setTimeout(function () { el.textContent = to; res(); }, ms + 200);
      (function f(t) {
        const k = Math.min(1, (t - t0) / ms);
        el.textContent = Math.round(to * k);
        if (k < 1) requestAnimationFrame(f); else { clearTimeout(fallback); res(); }
      })(t0);
    });
  }
  async function play() {
    if (D.busy || D.sel == null || D.done) return;
    D.busy = true;
    const k = D.trials[D.round];
    const me = D.me[D.sel];
    const ai = aiPick(k);
    const boostMe = D.boostOn && D.boost;
    if (boostMe) D.boost = false;
    if (ai.boost) D.opBoost = false;
    D.boostOn = false;
    me.used = true; ai.x.used = true;
    const vm = value(me, k, ai.x, boostMe), vo = value(ai.x, k, me, ai.boost);
    $('#dPlay').disabled = true; $('#dBoost').disabled = true;
    const handCard = $('#hand .hc[data-i="' + D.sel + '"]');
    if (handCard) { handCard.classList.add('used'); handCard.classList.remove('sel'); }
    const opIdx = D.op.indexOf(ai.x);
    const opMini = CM.$$('#opHand .card')[opIdx];
    if (opMini) opMini.classList.add('used');
    $('#slotMe').innerHTML = A.cardHTML(me.c, { lv: me.lv, fin: me.fin });
    $('#slotOp').innerHTML = A.backHTML('grimoire');
    S.whoosh();
    await CM.FX.anim($('#slotMe').firstChild, [{ transform: 'translateY(120px) scale(.7)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.3,1.3,.5,1)' });
    await CM.wait(250);
    $('#slotOp').innerHTML = A.cardHTML(ai.x.c, { lv: ai.x.lv, fin: ai.x.fin });
    S.flip(ai.x.c.r);
    await CM.FX.anim($('#slotOp').firstChild, [{ transform: 'rotateY(90deg)' }, { transform: 'none' }], { duration: 300 });
    S.clash();
    $('#bMe').textContent = CM.STATS[k] + ' ' + CM.statOf(me.c, k, me.lv, me.fin) + (vm.parts.length ? ' ' + vm.parts.join(' ') : '');
    $('#bOp').textContent = CM.STATS[k] + ' ' + CM.statOf(ai.x.c, k, ai.x.lv, ai.x.fin) + (vo.parts.length ? ' ' + vo.parts.join(' ') : '');
    await Promise.all([countUp($('#vMe'), vm.v, 600), countUp($('#vOp'), vo.v, 600)]);
    let w = vm.v > vo.v ? 0 : vo.v > vm.v ? 1 : (me.c.r > ai.x.c.r ? 0 : ai.x.c.r > me.c.r ? 1 : (Math.random() < 0.5 ? 0 : 1));
    if (vm.v === vo.v) $('#bMe').textContent += ' · égalité : ' + (w === 0 ? 'la rareté te départage' : 'la rareté le départage');
    D.wins[w]++; D.res.push(w);
    $('#vMe').className = 'val ' + (w === 0 ? 'win' : 'lose');
    $('#vOp').className = 'val ' + (w === 1 ? 'win' : 'lose');
    const winEl = w === 0 ? $('#slotMe').firstChild : $('#slotOp').firstChild;
    const loseEl = w === 0 ? $('#slotOp').firstChild : $('#slotMe').firstChild;
    const c = winEl.getBoundingClientRect();
    if (w === 0) S.good(); else S.bad();
    CM.FX.anim(winEl, [{ transform: 'scale(1)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 420 });
    CM.FX.anim(loseEl, [{ transform: 'rotate(0)', filter: 'none' }, { transform: 'rotate(-4deg) translateY(6px)', filter: 'grayscale(1) brightness(.7)' }], { duration: 400, fill: 'forwards' });
    if (CM.UI.burst) CM.UI.burst(c.left + c.width / 2, c.top + c.height / 2, w === 0 ? '#74e600' : '#ff5a4a');
    D.round++; D.sel = null;
    await CM.wait(1100);
    D.busy = false;
    if (D.wins[0] >= 3 || D.wins[1] >= 3 || D.round >= 5) return end();
    render();
  }
  function end() {
    D.done = true;
    const win = D.wins[0] > D.wins[1];
    G.duelResult(win);
    let rw = { cyn: 0, xp: 20, packs: {} }, first = false, note = '';
    if (D.mode === 'tower') {
      if (win) { first = G.towerWin(D.floor); rw = DU.floorReward(D.floor, first); if (first) note = D.floor === CM.TOWER_N ? 'Tu as vaincu Aze au sommet de la Tour !' : 'Étage ' + D.floor + ' franchi !'; else note = 'Étage déjà franchi : petite récompense.'; G.quest('tower', 1); }
    } else if (win) {
      rw = { cyn: 60, xp: 70, packs: {} };
      if (G.firstWinToday()) { G.markFirstWin(); rw.packs.lignee = 1; note = 'Première victoire du jour : +1 Enveloppe Lignée.'; }
    }
    if (rw.cyn) G.addCyn(rw.cyn, true);
    Object.keys(rw.packs).forEach(function (t) { G.grant(t, rw.packs[t], true); });
    G.addXP(rw.xp, 'Duel');
    if (win) S.win(); else S.lose();
    const mode = D.mode, floor = D.floor;
    const box = CM.UI.modal('<div class="sheet plain levelUp">'
      + '<span class="stampx" style="font-size:28px;color:' + (win ? '#2c7400' : '#c63d2c') + '">' + (win ? 'Victoire' : 'Défaite') + '</span>'
      + '<h3 style="font:normal 22px/1.2 var(--display)">' + D.wins[0] + ' – ' + D.wins[1] + ' contre ' + esc(D.info.name) + '</h3>'
      + (note ? '<p style="margin:0">' + esc(note) + '</p>' : '')
      + '<div class="rewards">' + CM.UI.rewardsHTML(rw) + '</div>'
      + '<div class="row" style="justify-content:center">'
      + (mode === 'tower' ? (win && floor < CM.TOWER_N ? '<button class="cta sm" id="rNext" type="button">Étage suivant</button>' : '<button class="cta sm" id="rRetry" type="button">' + (win ? 'Rejouer' : 'Réessayer') + '</button>') + '<button class="btn" id="rBack" type="button">La Tour</button>'
        : '<button class="cta sm" id="rRetry" type="button">Nouveau duel</button><button class="btn" id="rBack" type="button">Retour</button>')
      + '</div></div>', 'narrow');
    if (win && CM.UI.burst) { const r = box.getBoundingClientRect(); CM.UI.confetti(r.left + r.width / 2, r.top + 40); }
    const go = function (p) { CM.UI.closeModal(); D = null; CM.UI.go('duel', p); };
    if ($('#rNext')) $('#rNext').onclick = function () { go({ mode: 'tower', floor: floor + 1, fresh: true }); };
    if ($('#rRetry')) $('#rRetry').onclick = function () { go(mode === 'tower' ? { mode: 'tower', floor: floor, fresh: true } : { mode: 'free', fresh: true }); };
    $('#rBack').onclick = function () { CM.UI.closeModal(); D = null; CM.UI.go(mode === 'tower' ? 'tower' : 'play'); };
  }
  DU.reset = function () { D = null; };
  DU.active = function () { return !!(D && !D.done); };

  /* ---------- la Tour ---------- */
  DU.towerView = function (el) {
    const best = G.towerBest();
    let html = '<div class="row"><button class="btn sm ghost" type="button" id="tBack" style="color:#cfe6d8">← Jouer</button></div>'
      + '<h1 class="h-desk">La Tour des Lignées<small>30 étages, 30 adversaires. Les gardiens des étages 5, 10, 15… donnent une Enveloppe Master. Au sommet t’attend Aze.</small></h1>'
      + '<div class="sheet plain"><div class="tower">';
    for (let f = CM.TOWER_N; f >= 1; f--) {
      const I = DU.floorInfo(f), rw = DU.floorReward(f, f > best);
      const st = f <= best ? 'done' : f === best + 1 ? 'cur' : 'lock';
      html += '<div class="floor ' + st + (I.boss ? ' boss' : '') + '"><div class="fn">' + f + '</div><div><b>' + I.av + ' ' + esc(I.name) + '</b><small>' + esc(I.txt) + '</small>'
        + '<small>Terrain ' + CM.FAMS[CM.album(I.albums[0]).fam].name + ' · récompense : ' + CM.fmt(rw.cyn) + ' Cyn, ' + rw.xp + ' XP' + (rw.packs.master ? ', Enveloppe Master' : '') + (rw.packs.helice ? ', Coffret Hélice' : '') + '</small></div>'
        + (st === 'lock' ? '<span class="pill">' + CM.icon('lock') + '</span>' : '<button class="' + (st === 'cur' ? 'cta sm' : 'btn sm') + '" type="button" data-f="' + f + '">' + (st === 'cur' ? 'Défier' : 'Rejouer') + '</button>') + '</div>';
    }
    el.innerHTML = html + '</div></div>';
    $('#tBack').onclick = function () { CM.UI.go('play'); };
    CM.$$('.floor button[data-f]', el).forEach(function (b) { b.onclick = function () { D = null; CM.UI.go('duel', { mode: 'tower', floor: +b.dataset.f, fresh: true }); }; });
    const cur = el.querySelector('.floor.cur');
    if (cur) setTimeout(function () { cur.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 80);
  };

  /* ---------- la lignée (deck) ---------- */
  DU.deckView = function (el) {
    const ids = G.deck();
    let tot = 0;
    const fams = { hist: 0, fic: 0, pre: 0, cyn: 0 };
    ids.forEach(function (id) { tot += G.cardPower(id); fams[CM.card(id).fam]++; });
    el.innerHTML = '<div class="row"><button class="btn sm ghost" type="button" id="kBack" style="color:#cfe6d8">← Jouer</button></div>'
      + '<h1 class="h-desk">Ma lignée<small>Les 6 cartes que tu emmènes en duel. Chaque manche, une épreuve (Force, Esprit ou Aura) est tirée : garde des cartes fortes partout.</small></h1>'
      + '<div class="sheet"><div class="sh">' + CM.icon('deck') + ' Lignée de duel<span class="more mono">Puissance ' + tot + '</span></div>'
      + '<div class="deck" id="deck">' + [0, 1, 2, 3, 4, 5].map(function (i) {
        const id = ids[i];
        return id ? A.cardHTML(CM.card(id), { lv: G.lv(id), fin: G.bestFin(id) }).replace('data-id=', 'data-s="' + i + '" data-id=') : '<div class="slot" data-s="' + i + '" style="border-color:rgba(28,36,32,.35);color:rgba(28,36,32,.5)"><b>+</b><em>Choisir</em></div>';
      }).join('') + '</div>'
      + '<div class="row" style="margin-top:14px"><button class="cta sm" type="button" id="kAuto">Meilleure lignée</button><span class="muted" style="font-size:13px">Touche une carte pour la remplacer.</span><div class="spacer"></div>'
      + Object.keys(fams).map(function (f) { return '<span class="pill" style="background:' + CM.FAMS[f].color + '">' + CM.FAMS[f].name + ' ' + fams[f] + '</span>'; }).join(' ') + '</div></div>'
      + '<div class="sheet plain"><h2>' + CM.icon('book') + ' Règles de la joute</h2><ul style="margin:0;padding-left:20px;line-height:1.6">'
      + '<li>5 manches, la première lignée à 3 victoires gagne. Chaque carte ne sert qu’une fois.</li>'
      + '<li>Chaque manche tire une épreuve : <b>F</b> Force, <b>E</b> Esprit ou <b>A</b> Aura. On compare la valeur des deux cartes.</li>'
      + '<li>Terrain : les cartes de la famille du terrain gagnent +2.</li>'
      + '<li>Histoire bat Préhistoire, Préhistoire bat Fictif, Fictif bat Histoire : +3 pour la carte qui a l’avantage. Cyn est neutre.</li>'
      + '<li>Le Sursaut de Cyn ajoute +4 à une carte, une seule fois par duel. L’adversaire en a un aussi.</li>'
      + '<li>Égalité : la carte la plus rare gagne. Les niveaux de fusion et les finitions ajoutent des points.</li></ul></div>';
    $('#kBack').onclick = function () { CM.UI.go('play'); };
    $('#kAuto').onclick = function () { G.autoDeck(); S.good(); DU.deckView(el); };
    CM.$$('#deck [data-s]').forEach(function (s) {
      s.onclick = function () {
        const i = +s.dataset.s;
        const cur = G.deck();
        const ex = {};
        cur.forEach(function (id, j) { if (j !== i) ex[id] = 1; });
        CM.UI.pickCards({ title: 'Choisir une carte pour la lignée', max: 1, exclude: ex }).then(function (sel) {
          if (!sel || !sel.length) return;
          const nd = cur.slice();
          nd[i] = sel[0];
          G.setDeck(nd.filter(Boolean));
          DU.deckView(el);
        });
      };
    });
  };
})(window.CM);
