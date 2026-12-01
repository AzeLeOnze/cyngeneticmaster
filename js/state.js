/* CyngeneticMaster — l'état du joueur : enveloppes, collection, Cyn, XP et niveaux, quêtes du jour,
 * récompense quotidienne, succès, comptoir, expéditions, sauvegarde locale. */
(function (CM) {
  'use strict';
  const KEY = 'cynmaster.save.v1';
  const PERIOD = 8 * 60 * 1000;        // une enveloppe gratuite toutes les 8 minutes
  const BASE_MAX = 8, HARD_MAX = 99;
  const HIDDEN_HELICE = 0.004, HIDDEN_MASTER = 0.012;
  const G = CM.G = {};
  let st = null;

  CM.PACKS = {
    lignee: { name: 'Enveloppe Lignée', short: 'Lignée', size: 5, color: '#2f8f5b', price: 250, albums: null, table: null, desc: 'Toutes les archives : ancêtres, métiers, villes, Histoire, Fictif, Préhistoire et Cyn. Une arrive gratuitement toutes les 8 minutes.' },
    registre: { name: 'Enveloppe Registre', short: 'Registre', size: 5, color: '#c9853a', price: 300, albums: ['anc'], desc: 'Uniquement des ancêtres, de tous les pays.' },
    memoire: { name: 'Enveloppe Mémoire', short: 'Mémoire', size: 5, color: '#2f63b0', price: 350, albums: ['met', 'vil', 'his', 'cyn'], desc: 'Métiers, villes, Histoire et archives de Cyn.' },
    mondes: { name: 'Enveloppe Mondes', short: 'Mondes', size: 5, color: '#7b4fc4', price: 350, albums: ['fic', 'pre'], desc: 'Le monde Fictif et la Préhistoire.' },
    master: { name: 'Enveloppe Master', short: 'Master', size: 5, color: '#c63d2c', price: 1500, table: [0, 0, 72, 20, 7, 1], desc: 'Jamais de commune ni de peu commune : que du Rare et mieux.' },
    helice: { name: 'Coffret Hélice', short: 'Hélice', size: 5, color: '#0a8be0', price: 0, table: [0, 0, 0, 75, 22, 3], desc: 'Le plus précieux : épiques, légendaires et mythiques. Seulement en récompense.' }
  };
  CM.PACK_ORDER = ['lignee', 'registre', 'memoire', 'mondes', 'master', 'helice'];
  CM.UNLOCK = { quiz: 2, exp: 3, market: 4 };

  function fresh() {
    return {
      v: 1, created: Date.now(), name: 'Archiviste', xp: 0, lvClaimed: 1, cyn: 300,
      inv: { lignee: 2, registre: 0, memoire: 0, mondes: 0, master: 1, helice: 0 }, anchor: Date.now(), secret: [],
      pity: { e: 0, l: 0, m: 0 }, own: {}, fresh: {}, deck: [], setDone: {},
      tower: { best: 0 },
      stats: { packs: 0, cards: 0, duelsW: 0, duelsL: 0, quiz: 0, quizPerfect: 0, exp: 0, fuse: 0, sold: 0, bought: 0, cynEarned: 0, firstWinDay: '', bestQuiz: 0 },
      quests: { day: '', ids: [], prog: {}, done: {}, bonus: false, alb: [] },
      daily: { last: '', streak: 0, idx: 0 },
      ach: {}, market: { block: -1, offers: [], deal: null },
      exps: [], back: 'cyn',
      set: { sound: true, vol: 0.7, fast: false, calm: false },
      seenVersion: ''
    };
  }
  function clean(s) {
    if (!s || typeof s !== 'object' || s.v !== 1) return null;
    const o = fresh();
    Object.keys(o).forEach(function (k) {
      if (s[k] == null) return;
      if (typeof o[k] === 'object' && !Array.isArray(o[k]) && o[k] !== null) o[k] = Object.assign(o[k], s[k]);
      else o[k] = s[k];
    });
    // cartes inconnues (catalogue changé) : on les retire
    Object.keys(o.own).forEach(function (id) {
      const v = o.own[id];
      if (!CM.card(id) || !Array.isArray(v)) { delete o.own[id]; return; }
      o.own[id] = [Math.max(1, v[0] | 0), (v[1] | 0) || 1, CM.clamp(v[2] | 0 || 1, 1, 5)];
    });
    Object.keys(o.fresh).forEach(function (id) { if (!o.own[id]) delete o.fresh[id]; });
    o.deck = (o.deck || []).filter(function (id) { return o.own[id]; }).slice(0, 6);
    CM.PACK_ORDER.forEach(function (t) { o.inv[t] = CM.clamp(Math.floor(o.inv[t] || 0), 0, HARD_MAX); });
    o.secret = (o.secret || []).filter(function (t) { return t === 'master' || t === 'helice'; });
    o.exps = (o.exps || []).filter(function (e) { return e && CM.EXPS.some(function (d) { return d.id === e.dest; }); });
    return o;
  }
  G.load = function () {
    st = clean(CM.store.get(KEY, null)) || fresh();
    regen();
    G.save();
    CM.Snd.on = !!st.set.sound;
    CM.Snd.setVol(st.set.vol);
  };
  G.save = function () { CM.store.set(KEY, st); };
  G.raw = function () { return st; };
  G.isNewPlayer = function () { return st.stats.packs === 0; };

  /* ---------- sauvegarde à copier / coller ---------- */
  G.exportCode = function () {
    const json = JSON.stringify(st);
    return 'CYNM1:' + btoa(unescape(encodeURIComponent(json)));
  };
  G.importCode = function (code) {
    try {
      code = String(code || '').trim();
      if (code.indexOf('CYNM1:') !== 0) return false;
      const s = clean(JSON.parse(decodeURIComponent(escape(atob(code.slice(6))))));
      if (!s) return false;
      st = s; G.save(); return true;
    } catch (e) { return false; }
  };
  G.reset = function () { CM.store.del(KEY); st = fresh(); G.save(); };

  /* ---------- notifications ---------- */
  function toast(text, icon, color) { CM.emit('toast', { text: text, icon: icon || 'sparkle', color: color }); }
  G.toast = toast;
  function changed() { CM.emit('change'); }

  /* ---------- Cyn ---------- */
  G.cyn = function () { return st.cyn; };
  G.addCyn = function (n, silent) {
    n = Math.round(n);
    if (!n) return;
    st.cyn = Math.max(0, st.cyn + n);
    if (n > 0) st.stats.cynEarned += n;
    if (!silent && n > 0) toast('+' + CM.fmt(n) + ' Cyn', 'dna', '#3fa300');
    G.save(); changed();
  };
  G.spend = function (n) {
    if (st.cyn < n) return false;
    st.cyn -= n; G.save(); changed();
    return true;
  };

  /* ---------- niveaux ---------- */
  const NEED = [0, 250];
  function growth(lv) { return lv <= 20 ? 1.11 : lv <= 40 ? 1.05 : lv <= 60 ? 1.03 : 1.02; }
  G.need = function (lv) {
    lv = Math.max(1, Math.floor(lv));
    while (NEED.length <= lv) { const k = NEED.length; NEED.push(NEED[k - 1] * growth(k - 1)); }
    return Math.round(NEED[lv]);
  };
  G.levelOf = function (xp) {
    let lv = 1, rest = Math.max(0, xp || 0);
    while (rest >= G.need(lv) && lv < 999) { rest -= G.need(lv); lv++; }
    return { level: lv, into: rest, need: G.need(lv) };
  };
  G.level = function () { return G.levelOf(st.xp).level; };
  G.xpInfo = function () { return G.levelOf(st.xp); };
  CM.TITLES = [[1, 'Apprenti archiviste'], [3, 'Fouineur de greniers'], [5, 'Déchiffreur de registres'], [8, 'Collectionneur en herbe'], [11, 'Gardien des enveloppes'],
    [14, 'Archiviste'], [17, 'Chasseur de raretés'], [20, 'Généalogiste confirmé'], [24, 'Conservateur'], [28, 'Maître des registres'], [32, 'Expert en lignées'],
    [36, 'Archiviste en chef'], [40, 'Grand collectionneur'], [45, 'Seigneur des albums'], [50, 'Maître des Mondes'], [60, 'Oracle de Cyn'],
    [70, 'Gardien du Grand Arbre'], [80, 'Légende vivante'], [90, 'Grand Maître de Cyn'], [100, 'CyngeneticMaster']];
  G.title = function (lv) {
    lv = lv || G.level();
    let t = CM.TITLES[0][1];
    CM.TITLES.forEach(function (x) { if (lv >= x[0]) t = x[1]; });
    return t;
  };
  G.rewardsFor = function (lv) {
    const r = { packs: { lignee: 1 }, cyn: Math.min(1500, 60 * lv), slot: 0, back: null, unlock: [] };
    if (lv % 5 === 0) r.packs.master = 1;
    if (lv % 25 === 0) r.packs.helice = 1;
    if (lv % 10 === 0 && lv <= 100) r.slot = 1;
    CM.BACKS.forEach(function (b) { if (b.lv === lv) r.back = b; });
    Object.keys(CM.UNLOCK).forEach(function (k) { if (CM.UNLOCK[k] === lv) r.unlock.push(k); });
    if (lv === 10 || lv === 30) r.unlock.push('expslot');
    return r;
  };
  G.addXP = function (n, why) {
    n = Math.round(n);
    if (!(n > 0)) return;
    st.xp += n;
    const lv = G.level();
    while (st.lvClaimed < lv) {
      st.lvClaimed++;
      const r = G.rewardsFor(st.lvClaimed);
      Object.keys(r.packs).forEach(function (t) { G.grant(t, r.packs[t], true); });
      st.cyn += r.cyn; st.stats.cynEarned += r.cyn;
      CM.emit('levelup', { level: st.lvClaimed, rewards: r });
      CM.Snd.level();
    }
    G.save(); changed();
    CM.emit('xp', { amount: n, why: why || '' });
    checkAch();
  };
  G.unlocked = function (k) { return G.level() >= (CM.UNLOCK[k] || 1); };

  /* ---------- enveloppes ---------- */
  function maxFree() { return BASE_MAX + Math.floor(Math.min(st.lvClaimed, 100) / 10); }
  G.maxFree = maxFree;
  function hide(n) {
    for (let i = 0; i < n; i++) {
      const x = Math.random();
      if (x < HIDDEN_HELICE) st.secret.push('helice');
      else if (x < HIDDEN_HELICE + HIDDEN_MASTER) st.secret.push('master');
    }
  }
  function regen() {
    const now = Date.now(), MAX = maxFree();
    if (st.anchor > now) st.anchor = now;
    if (st.inv.lignee >= MAX) { st.anchor = now; return 0; }
    const n = Math.floor((now - st.anchor) / PERIOD);
    if (n <= 0) return 0;
    const before = st.inv.lignee;
    st.inv.lignee = Math.min(MAX, st.inv.lignee + n);
    st.anchor = st.inv.lignee >= MAX ? now : st.anchor + n * PERIOD;
    hide(st.inv.lignee - before);
    G.save();
    return st.inv.lignee - before;
  }
  G.tick = function () { const n = regen(); if (n > 0) changed(); return n; };
  G.inv = function (t) { regen(); return t ? st.inv[t] || 0 : st.inv; };
  G.totalPacks = function () { regen(); return CM.PACK_ORDER.reduce(function (s, t) { return s + (st.inv[t] || 0); }, 0); };
  G.msToNext = function () { regen(); return st.inv.lignee >= maxFree() ? 0 : Math.max(0, st.anchor + PERIOD - Date.now()); };
  G.cycle = function () { regen(); return st.inv.lignee >= maxFree() ? 1 : CM.clamp((Date.now() - st.anchor) / PERIOD, 0, 1); };
  G.grant = function (type, n, silent) {
    n = n || 1;
    if (!CM.PACKS[type]) return;
    if (type === 'lignee') hide(n);
    st.inv[type] = Math.min(HARD_MAX, (st.inv[type] || 0) + n);
    G.save(); changed();
    if (!silent) toast('+' + n + ' ' + CM.PACKS[type].name, 'env', CM.PACKS[type].color);
  };
  G.pity = function () { return { e: Math.max(0, 10 - st.pity.e), l: Math.max(0, 40 - st.pity.l), m: Math.max(0, 250 - st.pity.m) }; };

  function rollRarity(table) {
    let tot = 0;
    table.forEach(function (c) { tot += c; });
    let x = Math.random() * tot;
    for (let i = 0; i < table.length; i++) { if (x < table[i]) return i; x -= table[i]; }
    return 0;
  }
  function pickCard(r, albums) {
    let list = [];
    while (r >= 0) {
      list = albums.map(CM.album).filter(function (a) { return CM.POOL[a.id][r].length; });
      if (list.length) break;
      r--;
    }
    const a = CM.weighted(list, function (x) { return x.weight; });
    return CM.pick(CM.POOL[a.id][r]);
  }
  function rollFin(type) {
    const k = type === 'master' || type === 'helice' ? 2 : 1, x = Math.random();
    if (x < 0.0025 * k) return 3;
    if (x < 0.0175 * k) return 2;
    if (x < 0.0875 * k) return 1;
    return 0;
  }
  // ajoute un exemplaire à la collection ; renvoie { isNew, newFin }
  function addCard(id, fin) {
    const o = st.own[id];
    const bit = 1 << (fin || 0);
    if (!o) { st.own[id] = [1, bit, 1]; st.fresh[id] = 1; return { isNew: true, newFin: fin > 0 }; }
    o[0] = Math.min(9999, o[0] + 1);
    const nf = !(o[1] & bit);
    o[1] |= bit;
    return { isNew: false, newFin: nf && fin > 0 };
  }
  G.addCard = function (id, fin) { const r = addCard(id, fin || 0); G.save(); checkSets([id]); changed(); return r; };

  G.open = function (type) {
    regen();
    if (!CM.PACKS[type] || (st.inv[type] || 0) <= 0) return null;
    const orig = type;
    let secret = false;
    if (type === 'lignee' && st.secret.length && Math.random() < st.secret.length / st.inv.lignee) { type = st.secret.pop(); secret = true; }
    const wasFull = orig === 'lignee' && st.inv.lignee >= maxFree();
    st.inv[orig]--;
    if (st.secret.length > st.inv.lignee) st.secret.length = st.inv.lignee;
    if (wasFull) st.anchor = Date.now();
    const P = CM.PACKS[type];
    const table = P.table || CM.RARITIES.map(function (r) { return r.chance; });
    const albums = P.albums || CM.ALBUMS.map(function (a) { return a.id; });
    const rars = [];
    for (let i = 0; i < P.size; i++) { let r = rollRarity(table); if (i === P.size - 1 && r === 0) r = 1; rars.push(r); }
    st.pity.e++; st.pity.l++; st.pity.m++;
    const last = P.size - 1;
    const top = function () { return Math.max.apply(null, rars); };
    if (top() < 3 && st.pity.e >= 10) rars[last] = 3;
    if (top() < 4 && st.pity.l >= 40) rars[last] = 4;
    if (top() < 5 && st.pity.m >= 250) rars[last] = 5;
    if (top() >= 3) st.pity.e = 0;
    if (top() >= 4) st.pity.l = 0;
    if (top() >= 5) st.pity.m = 0;
    rars.sort(function (a, b) { return a - b; });
    let xp = type === 'helice' ? 100 : type === 'master' ? 60 : 30;
    const albSeen = {};
    const pulls = rars.map(function (r) {
      const card = pickCard(r, albums);
      const fin = rollFin(type);
      const res = addCard(card.id, fin);
      if (res.isNew) xp += CM.rar(card.r).xp;
      albSeen[card.album] = 1;
      return { card: card, fin: fin, isNew: res.isNew, newFin: res.newFin };
    });
    st.stats.packs++; st.stats.cards += pulls.length;
    G.save();
    G.quest('open', 1);
    G.quest('new', pulls.filter(function (p) { return p.isNew; }).length);
    G.quest('rare', pulls.filter(function (p) { return p.card.r >= 2; }).length);
    Object.keys(albSeen).forEach(function (a) { G.quest('album', 1, a); });
    checkSets(pulls.map(function (p) { return p.card.id; }));
    return { type: type, orig: orig, secret: secret, pulls: pulls, xp: xp };
  };
  // l'XP de l'ouverture n'est donnée qu'à la fin de l'animation (pour ne pas spoiler les niveaux)
  G.finishOpen = function (res) { if (res && res.xp) G.addXP(res.xp, 'Enveloppe'); checkAch(); };

  /* ---------- collection ---------- */
  G.own = function (id) { return st.own[id] || null; };
  G.count = function (id) { return st.own[id] ? st.own[id][0] : 0; };
  G.lv = function (id) { return st.own[id] ? st.own[id][2] : 1; };
  G.bestFin = function (id) { const o = st.own[id]; if (!o) return 0; for (let f = 3; f > 0; f--) if (o[1] & (1 << f)) return f; return 0; };
  G.hasFin = function (id, f) { const o = st.own[id]; return !!(o && (o[1] & (1 << f))); };
  G.distinct = function () { return Object.keys(st.own).length; };
  G.isFresh = function (id) { return !!st.fresh[id]; };
  G.freshCount = function () { return Object.keys(st.fresh).length; };
  G.markSeen = function (id) { if (st.fresh[id]) { delete st.fresh[id]; G.save(); } };
  G.markAllSeen = function (ids) { (ids || Object.keys(st.fresh)).forEach(function (id) { delete st.fresh[id]; }); G.save(); changed(); };
  G.setProgress = function (sid) {
    const s = CM.set(sid);
    let n = 0;
    s.cards.forEach(function (id) { if (st.own[id]) n++; });
    return [n, s.cards.length];
  };
  G.albumProgress = function (aid) {
    let n = 0, t = 0;
    CM.album(aid).sets.forEach(function (sid) { const p = G.setProgress(sid); n += p[0]; t += p[1]; });
    return [n, t];
  };
  G.ownedOfRarity = function (r) { return Object.keys(st.own).filter(function (id) { return CM.card(id).r >= r; }).length; };
  G.setsDone = function () { return Object.keys(st.setDone).length; };
  function setReward(n) { return { cyn: Math.min(4000, 150 + 25 * n), xp: Math.min(2500, 100 + 12 * n), pack: n >= 40 ? 'master' : n >= 12 ? 'lignee' : null }; }
  G.setReward = setReward;
  function checkSets(ids) {
    const seen = {};
    ids.forEach(function (id) {
      const c = CM.card(id);
      if (!c || seen[c.set] || st.setDone[c.set]) return;
      seen[c.set] = 1;
      const p = G.setProgress(c.set);
      if (p[0] >= p[1]) {
        st.setDone[c.set] = Date.now();
        const rw = setReward(p[1]);
        st.cyn += rw.cyn; st.stats.cynEarned += rw.cyn;
        if (rw.pack) st.inv[rw.pack] = Math.min(HARD_MAX, st.inv[rw.pack] + 1);
        CM.emit('setdone', { set: CM.set(c.set), rewards: rw });
        G.addXP(rw.xp, 'Série complétée');
      }
    });
    G.save();
  }

  // fusion : chaque niveau consomme des doublons et des Cyn (+1 à chaque statistique)
  G.fuseCost = function (id) {
    const lv = G.lv(id), c = CM.card(id);
    if (lv >= 5) return null;
    return { copies: lv, cyn: CM.rar(c.r).fuse * lv };
  };
  G.canFuse = function (id) { const k = G.fuseCost(id); return !!k && G.count(id) - 1 >= k.copies && st.cyn >= k.cyn; };
  G.fuse = function (id) {
    if (!G.canFuse(id)) return false;
    const k = G.fuseCost(id), o = st.own[id];
    o[0] -= k.copies; o[2]++;
    st.cyn -= k.cyn; st.stats.fuse++;
    G.save();
    G.quest('fuse', 1);
    G.addXP(15 * o[2], 'Fusion');
    return true;
  };
  // doublons à garder pour monter la carte au niveau 5
  G.keepFor = function (id) { let k = 1; for (let l = G.lv(id); l < 5; l++) k += l; return k; };
  G.sellValue = function (id, n) { return CM.rar(CM.card(id).r).sell * n; };
  G.sell = function (id, n) {
    const o = st.own[id];
    if (!o) return 0;
    n = Math.min(n, o[0] - 1);
    if (n <= 0) return 0;
    o[0] -= n;
    const v = G.sellValue(id, n);
    st.cyn += v; st.stats.cynEarned += v; st.stats.sold += n;
    G.save(); changed();
    G.quest('sell', n);
    checkAch();
    return v;
  };
  // mode 'surplus' : garde de quoi fusionner jusqu'au niveau 5 ; mode 'all' : garde un seul exemplaire
  G.sellPlan = function (mode) {
    const out = { cards: 0, copies: 0, cyn: 0, list: [] };
    Object.keys(st.own).forEach(function (id) {
      const keep = mode === 'all' ? 1 : G.keepFor(id);
      const extra = st.own[id][0] - keep;
      if (extra > 0) { out.cards++; out.copies += extra; out.cyn += G.sellValue(id, extra); out.list.push([id, extra]); }
    });
    return out;
  };
  G.sellAll = function (mode) {
    const p = G.sellPlan(mode);
    let tot = 0;
    p.list.forEach(function (x) { const o = st.own[x[0]]; o[0] -= x[1]; tot += G.sellValue(x[0], x[1]); });
    st.cyn += tot; st.stats.cynEarned += tot; st.stats.sold += p.copies;
    G.save(); changed();
    G.quest('sell', p.copies);
    checkAch();
    return p;
  };

  /* ---------- lignée de duel ---------- */
  G.deck = function () { return st.deck.filter(function (id) { return st.own[id]; }); };
  G.setDeck = function (ids) { st.deck = ids.filter(function (id) { return st.own[id]; }).slice(0, 6); G.save(); changed(); };
  G.bestCards = function (n, exclude) {
    exclude = exclude || {};
    return Object.keys(st.own).filter(function (id) { return !exclude[id]; }).map(function (id) {
      const c = CM.card(id);
      return { id: id, p: CM.powerOf(c, G.lv(id), G.bestFin(id)) };
    }).sort(function (a, b) { return b.p - a.p; }).slice(0, n).map(function (x) { return x.id; });
  };
  G.autoDeck = function () { G.setDeck(G.bestCards(6)); };
  G.cardPower = function (id) { return CM.powerOf(CM.card(id), G.lv(id), G.bestFin(id)); };

  /* ---------- quêtes du jour ---------- */
  CM.QUESTS = [
    { id: 'open3', text: 'Ouvrir 3 enveloppes', goal: 3, ev: 'open' },
    { id: 'new8', text: 'Découvrir 8 nouvelles cartes', goal: 8, ev: 'new' },
    { id: 'rare2', text: 'Tirer 2 cartes Rares ou mieux', goal: 2, ev: 'rare' },
    { id: 'duel2', text: 'Gagner 2 duels', goal: 2, ev: 'duelW' },
    { id: 'tower1', text: 'Remporter un combat dans la Tour', goal: 1, ev: 'tower' },
    { id: 'quiz7', text: 'Faire 7 sur 10 ou mieux au quiz', goal: 1, ev: 'quiz7', lv: 2 },
    { id: 'quiz2', text: 'Jouer 2 parties de quiz', goal: 2, ev: 'quiz', lv: 2 },
    { id: 'exp2', text: 'Lancer 2 expéditions', goal: 2, ev: 'exp', lv: 3 },
    { id: 'fuse1', text: 'Faire monter une carte de niveau', goal: 1, ev: 'fuse' },
    { id: 'sell5', text: 'Vendre 5 doublons', goal: 5, ev: 'sell' },
    { id: 'buy1', text: 'Acheter une carte au Comptoir', goal: 1, ev: 'buy', lv: 4 },
    { id: 'alb4', text: 'Tirer des cartes de 4 albums différents', goal: 4, ev: 'album' }
  ];
  CM.QUEST_XP = 200; CM.QUEST_CYN = 80;
  function quest(id) { for (let i = 0; i < CM.QUESTS.length; i++) if (CM.QUESTS[i].id === id) return CM.QUESTS[i]; return null; }
  function ensureDay() {
    const today = CM.dayKey();
    const Q = st.quests;
    if (Q.day === today && Q.ids.length === 3) return;
    const lv = G.level();
    Q.day = today;
    Q.ids = CM.shuffle(CM.QUESTS.filter(function (q) { return !q.lv || lv >= q.lv; }).map(function (q) { return q.id; })).slice(0, 3);
    Q.prog = {}; Q.done = {}; Q.bonus = false; Q.alb = [];
    G.save();
  }
  G.quests = function () {
    ensureDay();
    return st.quests.ids.map(function (id) {
      const q = quest(id);
      return { id: id, text: q.text, goal: q.goal, prog: Math.min(q.goal, st.quests.prog[id] || 0), done: !!st.quests.done[id] };
    });
  };
  G.quest = function (ev, n, extra) {
    ensureDay();
    const Q = st.quests;
    let any = false;
    Q.ids.forEach(function (id) {
      const q = quest(id);
      if (!q || q.ev !== ev || Q.done[id]) return;
      if (ev === 'album') {
        if (Q.alb.indexOf(extra) >= 0) return;
        Q.alb.push(extra);
        Q.prog[id] = Q.alb.length;
      } else Q.prog[id] = (Q.prog[id] || 0) + (n || 1);
      if (Q.prog[id] >= q.goal) {
        Q.done[id] = 1; any = true;
        st.cyn += CM.QUEST_CYN; st.stats.cynEarned += CM.QUEST_CYN;
        toast('Quête du jour réussie : ' + q.text + ' (+' + CM.QUEST_XP + ' XP, +' + CM.QUEST_CYN + ' Cyn)', 'check', '#3fa300');
        G.addXP(CM.QUEST_XP, 'Quête du jour');
      }
    });
    if (any && !Q.bonus && Q.ids.every(function (id) { return Q.done[id]; })) {
      Q.bonus = true;
      G.grant('lignee', 1, true);
      toast('Les 3 quêtes du jour sont faites : +1 Enveloppe Lignée en bonus', 'gift', '#c63d2c');
    }
    G.save(); changed();
  };
  G.questBonus = function () { ensureDay(); return st.quests.bonus; };

  /* ---------- récompense quotidienne (cycle de 7 jours) ---------- */
  CM.DAILY = [{ cyn: 150 }, { pack: 'lignee', n: 1 }, { cyn: 250 }, { pack: 'lignee', n: 2 }, { cyn: 400 }, { pack: 'mondes', n: 1 }, { pack: 'master', n: 1 }];
  G.daily = function () {
    const today = CM.dayKey();
    const D = st.daily;
    const can = D.last !== today;
    let streak = D.streak;
    if (D.last && CM.dayDiff(D.last, today) > 1) streak = 0;
    return { can: can, idx: D.idx % 7, streak: streak, list: CM.DAILY };
  };
  G.claimDaily = function () {
    const today = CM.dayKey(), D = st.daily;
    if (D.last === today) return null;
    D.streak = D.last && CM.dayDiff(D.last, today) === 1 ? D.streak + 1 : 1;
    const rw = CM.DAILY[D.idx % 7];
    D.idx++; D.last = today;
    if (rw.cyn) G.addCyn(rw.cyn, true);
    if (rw.pack) G.grant(rw.pack, rw.n, true);
    G.save();
    G.addXP(50, 'Récompense du jour');
    return rw;
  };

  /* ---------- comptoir (marché) ---------- */
  const BLOCK = 4 * 3600 * 1000;
  G.market = function () {
    const b = Math.floor(Date.now() / BLOCK);
    if (st.market.block !== b) {
      const r = CM.rng(b * 7919 + (st.created % 100000));
      const offers = [];
      const used = {};
      for (let i = 0; i < 6; i++) {
        const rr = CM.weighted([0, 1, 2, 3, 4, 5], function (k) { return [22, 26, 26, 16, 8, 2][k]; }, r);
        let card = null;
        for (let t = 0; t < 30 && !card; t++) {
          const a = CM.weighted(CM.ALBUMS, function (x) { return CM.POOL[x.id][rr].length ? x.weight : 0; }, r);
          const pool = CM.POOL[a.id][rr];
          if (!pool.length) continue;
          const c = pool[Math.floor(r() * pool.length)];
          if (used[c.id]) continue;
          if (st.own[c.id] && r() < 0.7) continue;
          card = c;
        }
        if (!card) card = CM.pick(CM.POOL.anc[rr] || CM.POOL.anc[0], r);
        used[card.id] = 1;
        offers.push({ id: card.id, price: Math.round(CM.rar(card.r).buy * (0.85 + r() * 0.3) / 10) * 10, sold: false });
      }
      const types = ['registre', 'memoire', 'mondes', 'master'];
      st.market = { block: b, offers: offers, deal: types[Math.floor(r() * types.length)] };
      G.save();
    }
    return { offers: st.market.offers, deal: st.market.deal, next: (b + 1) * BLOCK - Date.now() };
  };
  G.packPrice = function (t) { const m = G.market(); const p = CM.PACKS[t].price; return m.deal === t ? Math.round(p * 0.7 / 10) * 10 : p; };
  G.buyOffer = function (i) {
    const m = G.market(), o = m.offers[i];
    if (!o || o.sold || st.cyn < o.price) return null;
    st.cyn -= o.price; o.sold = true; st.stats.bought++;
    const res = addCard(o.id, 0);
    G.save(); checkSets([o.id]); changed();
    G.quest('buy', 1); checkAch();
    return res;
  };
  G.buyPack = function (t) {
    const p = G.packPrice(t);
    if (!p || st.cyn < p) return false;
    st.cyn -= p;
    G.grant(t, 1, true);
    return true;
  };

  /* ---------- expéditions ---------- */
  CM.EXPS = [
    { id: 'quais', name: 'Les quais de Seine', fam: 'hist', icon: 'book', dur: 5 * 60e3, need: 30, cyn: [60, 100], xp: 40, lv: 1, txt: 'Fouiller les boîtes des bouquinistes à la recherche de vieux registres.' },
    { id: 'grotte', name: 'La Grotte du Lion', fam: 'pre', icon: 'paw', dur: 30 * 60e3, need: 55, cyn: [200, 280], xp: 130, pack: ['lignee', 0.3], lv: 3, txt: 'Relever les peintures d’un clan disparu, à la lueur des torches.' },
    { id: 'luminera', name: 'Luminera, la cité elfe', fam: 'fic', icon: 'moon', dur: 60 * 60e3, need: 70, cyn: [350, 480], xp: 220, pack: ['mondes', 0.35], lv: 5, txt: 'Consulter les archives des étoiles avec les sages du conseil.' },
    { id: 'versailles', name: 'Les archives de Versailles', fam: 'hist', icon: 'castle', dur: 2 * 3600e3, need: 80, cyn: [600, 800], xp: 380, pack: ['memoire', 0.45], lv: 8, txt: 'Déchiffrer les registres de la cour du Roi-Soleil.' },
    { id: 'racines', name: 'Les racines du Grand Arbre', fam: 'cyn', icon: 'tree', dur: 4 * 3600e3, need: 90, cyn: [1000, 1400], xp: 650, pack: ['master', 0.35], lv: 12, txt: 'Descendre là où chaque feuille garde une vie.' },
    { id: 'comete', name: 'Au-delà de la comète', fam: 'cyn', icon: 'planet', dur: 8 * 3600e3, need: 100, cyn: [1800, 2400], xp: 1100, pack: ['helice', 0.12], lv: 20, txt: 'Suivre la comète qui emporte les familles éteintes vers un autre monde.' }
  ];
  G.expDest = function (id) { for (let i = 0; i < CM.EXPS.length; i++) if (CM.EXPS[i].id === id) return CM.EXPS[i]; return null; };
  G.expSlots = function () { const lv = G.level(); return 2 + (lv >= 10 ? 1 : 0) + (lv >= 30 ? 1 : 0); };
  G.exps = function () { return st.exps; };
  G.busy = function (id) { return st.exps.some(function (e) { return e.ids.indexOf(id) >= 0; }); };
  G.expPower = function (ids, dest) {
    let p = 0;
    ids.forEach(function (id) { const c = CM.card(id); if (c) p += G.cardPower(id) * (c.fam === dest.fam ? 1.25 : 1); });
    return Math.round(p);
  };
  G.expChance = function (ids, dest) { return CM.clamp(G.expPower(ids, dest) / dest.need, 0.15, 1); };
  G.startExp = function (destId, ids) {
    const d = G.expDest(destId);
    if (!d || G.level() < d.lv || st.exps.length >= G.expSlots()) return false;
    if (st.exps.some(function (e) { return e.dest === destId; })) return false;
    ids = ids.filter(function (id) { return st.own[id] && !G.busy(id); }).slice(0, 3);
    if (!ids.length) return false;
    const now = Date.now();
    st.exps.push({ dest: destId, ids: ids, start: now, end: now + d.dur, chance: G.expChance(ids, d) });
    G.save(); changed();
    G.quest('exp', 1);
    return true;
  };
  G.claimExp = function (destId) {
    const i = st.exps.findIndex(function (e) { return e.dest === destId; });
    if (i < 0) return null;
    const e = st.exps[i], d = G.expDest(e.dest);
    if (Date.now() < e.end) return null;
    st.exps.splice(i, 1);
    const ok = Math.random() < e.chance;
    const cyn = Math.round((d.cyn[0] + Math.random() * (d.cyn[1] - d.cyn[0])) * (ok ? 1 : 0.3));
    let pack = null;
    if (ok && d.pack && Math.random() < d.pack[1]) pack = d.pack[0];
    st.stats.exp++;
    st.cyn += cyn; st.stats.cynEarned += cyn;
    if (pack) st.inv[pack] = Math.min(HARD_MAX, st.inv[pack] + 1);
    G.save();
    G.addXP(Math.round(d.xp * (ok ? 1 : 0.5)), 'Expédition');
    checkAch();
    return { ok: ok, cyn: cyn, pack: pack, xp: Math.round(d.xp * (ok ? 1 : 0.5)), dest: d };
  };
  G.cancelExp = function (destId) {
    st.exps = st.exps.filter(function (e) { return e.dest !== destId; });
    G.save(); changed();
  };

  /* ---------- duels et tour (les règles sont dans duel.js) ---------- */
  G.towerBest = function () { return st.tower.best; };
  G.towerWin = function (f) { if (f > st.tower.best) { st.tower.best = f; G.save(); return true; } return false; };
  G.duelResult = function (win) {
    if (win) st.stats.duelsW++; else st.stats.duelsL++;
    G.save();
    if (win) G.quest('duelW', 1);
    checkAch();
  };
  G.firstWinToday = function () { return st.stats.firstWinDay !== CM.dayKey(); };
  G.markFirstWin = function () { st.stats.firstWinDay = CM.dayKey(); G.save(); };
  G.quizResult = function (score, total) {
    st.stats.quiz++;
    if (score === total) st.stats.quizPerfect++;
    st.stats.bestQuiz = Math.max(st.stats.bestQuiz, score);
    G.save();
    G.quest('quiz', 1);
    if (score >= 7) G.quest('quiz7', 1);
    checkAch();
  };

  /* ---------- succès ---------- */
  const S = function () { return st.stats; };
  CM.ACH = [
    ['c10', 'Premières fiches', 'Posséder 10 cartes différentes', 'album', function () { return G.distinct() >= 10; }],
    ['c50', 'Le classeur se remplit', 'Posséder 50 cartes différentes', 'album', function () { return G.distinct() >= 50; }],
    ['c150', 'Archiviste assidu', 'Posséder 150 cartes différentes', 'album', function () { return G.distinct() >= 150; }],
    ['c400', 'Mémoire d’éléphant', 'Posséder 400 cartes différentes', 'album', function () { return G.distinct() >= 400; }],
    ['c1000', 'Mille destins', 'Posséder 1 000 cartes différentes', 'album', function () { return G.distinct() >= 1000; }],
    ['c2500', 'La grande bibliothèque', 'Posséder 2 500 cartes différentes', 'album', function () { return G.distinct() >= 2500; }],
    ['call', 'Le Grand Arbre complet', 'Posséder toutes les cartes du jeu', 'tree', function () { return G.distinct() >= CM.TOTAL; }],
    ['r2', 'Un peu de bleu', 'Obtenir une carte Rare', 'sparkle', function () { return G.ownedOfRarity(2) > 0; }],
    ['r3', 'Coup de cœur', 'Obtenir une carte Épique', 'heart', function () { return G.ownedOfRarity(3) > 0; }],
    ['r4', 'De l’or dans l’enveloppe', 'Obtenir une carte Légendaire', 'crown', function () { return G.ownedOfRarity(4) > 0; }],
    ['r5', 'L’hélice parfaite', 'Obtenir une carte Mythique', 'dna', function () { return G.ownedOfRarity(5) > 0; }],
    ['f1', 'Ça brille !', 'Obtenir une carte Brillante', 'sparkle', function () { return anyFin(1); }],
    ['f2', 'Toucher d’or', 'Obtenir une carte Dorée', 'coin', function () { return anyFin(2); }],
    ['f3', 'Double hélice', 'Obtenir une carte à finition Hélice', 'dna', function () { return anyFin(3); }],
    ['s1', 'Série complète', 'Compléter une série de l’album', 'check', function () { return G.setsDone() >= 1; }],
    ['s5', 'Cinq séries', 'Compléter 5 séries', 'check', function () { return G.setsDone() >= 5; }],
    ['s15', 'Collectionneur méthodique', 'Compléter 15 séries', 'trophy', function () { return G.setsDone() >= 15; }],
    ['alb', 'Un album entier', 'Compléter un album en entier', 'book', function () { return CM.ALBUMS.some(function (a) { const p = G.albumProgress(a.id); return p[0] >= p[1]; }); }],
    ['p1', 'Le sceau est brisé', 'Ouvrir une enveloppe', 'env', function () { return S().packs >= 1; }],
    ['p25', 'Coupe-papier', 'Ouvrir 25 enveloppes', 'env', function () { return S().packs >= 25; }],
    ['p100', 'Facteur du Grand Arbre', 'Ouvrir 100 enveloppes', 'env', function () { return S().packs >= 100; }],
    ['p500', 'Tri postal', 'Ouvrir 500 enveloppes', 'env', function () { return S().packs >= 500; }],
    ['p1500', 'La poste centrale', 'Ouvrir 1 500 enveloppes', 'env', function () { return S().packs >= 1500; }],
    ['d1', 'Premier duel', 'Gagner un duel', 'duel', function () { return S().duelsW >= 1; }],
    ['d10', 'Bretteur', 'Gagner 10 duels', 'duel', function () { return S().duelsW >= 10; }],
    ['d50', 'Champion des lignées', 'Gagner 50 duels', 'sword', function () { return S().duelsW >= 50; }],
    ['d200', 'Invaincu des archives', 'Gagner 200 duels', 'crown', function () { return S().duelsW >= 200; }],
    ['t5', 'Le premier palier', 'Atteindre l’étage 5 de la Tour', 'tower', function () { return st.tower.best >= 5; }],
    ['t10', 'Le chaman vaincu', 'Atteindre l’étage 10 de la Tour', 'tower', function () { return st.tower.best >= 10; }],
    ['t20', 'L’étincelle froide', 'Atteindre l’étage 20 de la Tour', 'tower', function () { return st.tower.best >= 20; }],
    ['t30', 'Au sommet de la Tour', 'Vaincre Aze au dernier étage', 'crown', function () { return st.tower.best >= 30; }],
    ['q5', 'Bonne mémoire', 'Jouer 5 parties de quiz', 'quiz', function () { return S().quiz >= 5; }],
    ['q10', 'Sans faute', 'Faire 10 sur 10 au quiz', 'brain', function () { return S().quizPerfect >= 1; }],
    ['q10x', 'Encyclopédie vivante', 'Faire 10 sans-faute au quiz', 'brain', function () { return S().quizPerfect >= 10; }],
    ['e1', 'Premier voyage', 'Terminer une expédition', 'map', function () { return S().exp >= 1; }],
    ['e25', 'Explorateur des archives', 'Terminer 25 expéditions', 'map', function () { return S().exp >= 25; }],
    ['e100', 'Grand voyageur', 'Terminer 100 expéditions', 'planet', function () { return S().exp >= 100; }],
    ['u1', 'Première fusion', 'Faire monter une carte de niveau', 'fuse', function () { return S().fuse >= 1; }],
    ['u25', 'Alchimiste', 'Faire 25 fusions', 'fuse', function () { return S().fuse >= 25; }],
    ['u5', 'Cinq étoiles', 'Monter une carte au niveau 5', 'star', function () { return Object.keys(st.own).some(function (id) { return st.own[id][2] >= 5; }); }],
    ['m10k', 'Petite fortune', 'Gagner 10 000 Cyn au total', 'dna', function () { return S().cynEarned >= 10000; }],
    ['m100k', 'La banque de Cyn', 'Gagner 100 000 Cyn au total', 'dna', function () { return S().cynEarned >= 100000; }],
    ['l10', 'Niveau 10', 'Atteindre le niveau 10', 'star', function () { return G.level() >= 10; }],
    ['l25', 'Niveau 25', 'Atteindre le niveau 25', 'star', function () { return G.level() >= 25; }],
    ['l50', 'Niveau 50', 'Atteindre le niveau 50', 'star', function () { return G.level() >= 50; }],
    ['l100', 'CyngeneticMaster', 'Atteindre le niveau 100', 'crown', function () { return G.level() >= 100; }],
    ['j7', 'Une semaine fidèle', 'Revenir 7 jours de suite', 'clock', function () { return st.daily.streak >= 7; }],
    ['j30', 'Un mois aux archives', 'Revenir 30 jours de suite', 'clock', function () { return st.daily.streak >= 30; }],
    ['v50', 'Brocanteur', 'Vendre 50 doublons', 'sell', function () { return S().sold >= 50; }],
    ['b10', 'Habitué du Comptoir', 'Acheter 10 cartes au Comptoir', 'shop', function () { return S().bought >= 10; }],
    ['aze', 'Le créateur', 'Posséder la carte Aze', 'sparkle', function () { return !!st.own['m:aze']; }],
    ['leg', 'La légende', 'Posséder le dernier chapitre des Chroniques de Cyn', 'book', function () { return !!st.own['q:99']; }]
  ];
  function anyFin(f) { return Object.keys(st.own).some(function (id) { return st.own[id][1] & (1 << f); }); }
  CM.ACH_XP = 150; CM.ACH_CYN = 150;
  function checkAch() {
    if (!st) return;
    CM.ACH.forEach(function (a) {
      if (st.ach[a[0]]) return;
      let ok = false;
      try { ok = a[4](); } catch (e) { ok = false; }
      if (!ok) return;
      st.ach[a[0]] = Date.now();
      st.cyn += CM.ACH_CYN; st.stats.cynEarned += CM.ACH_CYN;
      toast('Succès débloqué : ' + a[1] + ' (+' + CM.ACH_CYN + ' Cyn)', 'trophy', '#d6a24a');
      st.xp += CM.ACH_XP;
    });
    G.save();
  }
  G.checkAch = checkAch;
  G.hasAch = function (id) { return !!st.ach[id]; };
  G.achCount = function () { return Object.keys(st.ach).length; };

  /* ---------- réglages et cosmétiques ---------- */
  G.settings = function () { return st.set; };
  G.setSetting = function (k, v) { st.set[k] = v; G.save(); if (k === 'sound') CM.Snd.on = !!v; if (k === 'vol') CM.Snd.setVol(v); changed(); };
  G.back = function () { return st.back; };
  G.setBack = function (id) { const b = CM.BACKS.find(function (x) { return x.id === id; }); if (b && G.level() >= b.lv) { st.back = id; G.save(); changed(); } };
  G.name = function () { return st.name; };
  G.setName = function (n) { n = String(n || '').trim().slice(0, 24); if (n) { st.name = n; G.save(); changed(); } };
  G.stats = function () { return st.stats; };
  G.seenVersion = function () { return st.seenVersion; };
  G.setSeenVersion = function (v) { st.seenVersion = v; G.save(); };
})(window.CM);
