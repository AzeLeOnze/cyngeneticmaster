/* CyngeneticMaster — le catalogue : chaque élément de Cyngenetic devient une carte.
 * Raretés, albums, séries, statistiques de duel (Force, Esprit, Aura), chances de tirage. */
(function (CM) {
  'use strict';
  const D = CM.D;

  CM.RARITIES = [
    { id: 'c', rank: 0, name: 'Commune', pl: 'Communes', chance: 50, color: '#9aa49c', sell: 5, buy: 90, xp: 6, fuse: 20 },
    { id: 'u', rank: 1, name: 'Peu commune', pl: 'Peu communes', chance: 28, color: '#56b83a', sell: 10, buy: 180, xp: 9, fuse: 40 },
    { id: 'r', rank: 2, name: 'Rare', pl: 'Rares', chance: 14, color: '#2b93e6', sell: 25, buy: 420, xp: 14, fuse: 90 },
    { id: 'e', rank: 3, name: 'Épique', pl: 'Épiques', chance: 5.5, color: '#e0405f', sell: 70, buy: 1100, xp: 30, fuse: 220 },
    { id: 'l', rank: 4, name: 'Légendaire', pl: 'Légendaires', chance: 2.2, color: '#f0a823', sell: 200, buy: 2800, xp: 70, fuse: 600 },
    { id: 'm', rank: 5, name: 'Mythique', pl: 'Mythiques', chance: 0.3, color: '#5fd12a', sell: 600, buy: 7500, xp: 180, fuse: 1500 }
  ];
  CM.rar = function (r) { return CM.RARITIES[CM.clamp(r | 0, 0, 5)]; };

  // les familles de duel : Histoire bat Préhistoire, Préhistoire bat Fictif, Fictif bat Histoire, Cyn est neutre
  CM.FAMS = {
    hist: { name: 'Histoire', color: '#2f63b0', beats: 'pre', icon: 'castle' },
    pre: { name: 'Préhistoire', color: '#b4642c', beats: 'fic', icon: 'paw' },
    fic: { name: 'Fictif', color: '#7b4fc4', beats: 'hist', icon: 'sword' },
    cyn: { name: 'Cyn', color: '#2e9e46', beats: null, icon: 'dna' }
  };

  CM.ALBUMS = [
    { id: 'anc', code: 'ANC', name: 'Registre des Ancêtres', short: 'Ancêtres', fam: 'hist', icon: 'user', color: '#c9853a', weight: 26, blurb: 'Tous les prénoms de Cyngenetic, pays par pays et siècle par siècle. Plus un prénom était rare, plus sa carte l’est.' },
    { id: 'met', code: 'MET', name: 'Métiers & Passions', short: 'Métiers', fam: 'hist', icon: 'helmet', color: '#2f63b0', weight: 18, blurb: 'Les métiers, les vocations de star et les passions que tes ancêtres ont eus dans Cyngenetic.' },
    { id: 'vil', code: 'VIL', name: 'Villes & Pays', short: 'Villes', fam: 'hist', icon: 'pin', color: '#c63d2c', weight: 16, blurb: 'Les neuf pays du jeu et toutes leurs villes, en timbres-poste.' },
    { id: 'his', code: 'HIS', name: 'Gazette de l’Histoire', short: 'Histoire', fam: 'hist', icon: 'book', color: '#56615a', weight: 8, blurb: 'Les guerres et les grands évènements qui traversent les familles.' },
    { id: 'fic', code: 'FIC', name: 'Monde Fictif', short: 'Fictif', fam: 'fic', icon: 'sword', color: '#7b4fc4', weight: 14, blurb: 'Les races, les classes, les pouvoirs et le bestiaire du mode Fictif.' },
    { id: 'pre', code: 'PRE', name: 'Préhistoire', short: 'Préhistoire', fam: 'pre', icon: 'paw', color: '#b4642c', weight: 10, blurb: 'Les ères, les découvertes, les bêtes et les totems du mode Préhistoire.' },
    { id: 'cyn', code: 'CYN', name: 'Archives de Cyn', short: 'Cyn', fam: 'cyn', icon: 'dna', color: '#2e9e46', weight: 8, blurb: 'Les succès, les thèmes, les cadres, les titres et les Chroniques de Cyn.' }
  ];
  CM.album = function (id) { for (let i = 0; i < CM.ALBUMS.length; i++) if (CM.ALBUMS[i].id === id) return CM.ALBUMS[i]; return CM.ALBUMS[0]; };

  const CARDS = CM.CARDS = [];
  const BYID = CM.BYID = {};
  const SETS = CM.SETS = [];
  const SETBY = CM.SETBY = {};
  CM.card = function (id) { return BYID[id] || null; };
  CM.set = function (id) { return SETBY[id] || null; };

  function addSet(id, album, name, extra) {
    const s = Object.assign({ id: id, album: album, name: name, cards: [] }, extra || {});
    SETS.push(s); SETBY[id] = s;
    return s;
  }
  function add(set, c) {
    c.set = set.id; c.album = set.album; c.fam = CM.album(set.album).fam;
    CARDS.push(c); BYID[c.id] = c; set.cards.push(c.id);
    return c;
  }
  // répartit une liste en raretés selon un score (le plus haut = le plus commun) et des seuils cumulés
  function tiers(list, score, cuts) {
    const s = list.map(function (x, i) { return { x: x, s: score(x, i), i: i }; }).sort(function (a, b) { return (b.s - a.s) || (a.i - b.i); });
    const n = s.length;
    s.forEach(function (o, k) {
      const f = (k + 0.5) / n;
      let r = 0;
      while (r < cuts.length - 1 && f > cuts[r]) r++;
      o.x.r = r;
    });
  }

  /* ---------- 1. Registre des Ancêtres ---------- */
  CM.COUNTRY_ORDER = ['fr', 'uk', 'de', 'ch', 'us', 'es', 'no', 'br', 'be'];
  CM.ERA_START = 1500;
  CM.eraLabel = function (rows, i) { const a = i === 0 ? CM.ERA_START : rows[i - 1][0] + 1; return a + '–' + rows[i][0]; };
  CM.COUNTRY_ORDER.forEach(function (cid) {
    const C = D.countries[cid];
    const set = addSet('anc-' + cid, 'anc', 'Registre ' + (cid === 'us' ? 'des ' : cid === 'uk' || cid === 'br' ? 'du ' : 'de ') + (cid === 'us' ? 'États-Unis' : cid === 'uk' ? 'Royaume-Uni' : cid === 'br' ? 'Brésil' : C.name), { country: cid });
    const map = {};
    C.names.forEach(function (row, ei) {
      [['M', row[1]], ['F', row[2]]].forEach(function (p) {
        p[1].forEach(function (nm, rank) {
          const k = nm + '|' + p[0];
          if (!map[k]) map[k] = { name: nm, sex: p[0], ranks: C.names.map(function () { return -1; }) };
          if (map[k].ranks[ei] < 0) map[k].ranks[ei] = rank;
        });
      });
    });
    const list = Object.keys(map).map(function (k) { return map[k]; });
    list.forEach(function (o) {
      let sc = 0, best = 99, peak = 0, first = -1, last = -1;
      o.ranks.forEach(function (r, i) {
        if (r < 0) return;
        sc += (18 - Math.min(r, 17)) / 18 + 0.35;
        if (r < best) { best = r; peak = i; }
        if (first < 0) first = i;
        last = i;
      });
      o.sc = sc; o.best = best; o.peak = peak; o.first = first; o.last = last;
    });
    tiers(list, function (o) { return o.sc; }, [0.40, 0.70, 0.87, 0.96, 0.997, 1]);
    // le prénom le plus rare de chaque pays est mythique
    let rarest = list[0];
    list.forEach(function (o) { if (o.sc < rarest.sc) rarest = o; });
    rarest.r = 5;
    list.sort(function (a, b) { return (a.first - b.first) || (a.best - b.best) || a.name.localeCompare(b.name, 'fr'); });
    list.forEach(function (o) {
      const rows = C.names;
      const from = o.first === 0 ? CM.ERA_START : rows[o.first - 1][0] + 1, to = rows[o.last][0];
      const peakA = o.peak === 0 ? CM.ERA_START : rows[o.peak - 1][0] + 1, peakB = rows[o.peak][0];
      add(set, {
        id: 'a:' + cid + ':' + o.sex + ':' + o.name, name: o.name, r: o.r,
        sub: C.name + ' · ' + (o.sex === 'F' ? 'prénom féminin' : 'prénom masculin'),
        text: 'Donné de ' + from + ' à ' + to + '. N°' + (o.best + 1) + ' entre ' + peakA + ' et ' + peakB + '.',
        origin: 'Prénom tiré des listes de naissances de Cyngenetic (' + C.name + ').',
        art: { t: 'cameo', sex: o.sex, year: Math.round((peakA + peakB) / 2), c: cid },
        ranks: o.ranks, country: cid, w: [1, 1, 1]
      });
    });
  });

  /* ---------- 2. Métiers & Passions ---------- */
  function enamel(from) { return from < 1700 ? '#1f4f9e' : from < 1850 ? '#8c2a2a' : from < 1950 ? '#1f6b4a' : from < 2030 ? '#2b2f33' : '#0d6f8f'; }
  (function () {
    const set = addSet('met-job', 'met', 'Métiers');
    const list = D.jobs.map(function (j) { return { j: j }; });
    tiers(list, function (o) { return Math.min(o.j[4], 2100) - o.j[3]; }, [0.40, 0.70, 0.88, 0.965, 1]);
    list.forEach(function (o) {
      const j = o.j, fem = j[2] !== j[1];
      add(set, {
        id: 'j:' + j[0], name: j[1], r: o.r,
        sub: fem ? 'Au féminin : ' + j[2] : 'Métier',
        text: 'Exercé de ' + Math.max(j[3], 1500) + ' à ' + j[4] + '.',
        origin: 'Un des métiers que peuvent avoir tes ancêtres dans Cyngenetic.',
        art: { t: 'plaque', txt: j[1], col: enamel(j[3]), y: Math.max(j[3], 1500) }, w: null
      });
    });
    const set2 = addSet('met-star', 'met', 'Vocations de star');
    const l2 = D.starjobs.map(function (j) { return { j: j }; });
    tiers(l2, function (o) { return o.j[4] - o.j[3]; }, [0.70, 0.95, 1]);
    l2.forEach(function (o) {
      const j = o.j;
      add(set2, {
        id: 's:' + j[0], name: j[1], r: [3, 4, 5][o.r],
        sub: j[2] !== j[1] ? 'Au féminin : ' + j[2] : 'Vocation de star',
        text: 'Une star de la famille, de ' + j[3] + ' à ' + j[4] + '.',
        origin: 'Les métiers de star des célébrités de Cyngenetic.',
        art: { t: 'plaque', txt: j[1], col: '#9a6a08', star: 1, y: j[3] }, w: [0.6, 1.2, 1.4]
      });
    });
    const set3 = addSet('met-int', 'met', 'Passions');
    const l3 = D.interests.map(function (j) { return { j: j }; });
    tiers(l3, function (o) { return Math.min(o.j[5], 2100) - o.j[4]; }, [0.40, 0.72, 0.90, 0.98, 1]);
    l3.forEach(function (o) {
      const j = o.j;
      add(set3, {
        id: 'i:' + j[0], name: j[1], r: o.r,
        sub: j[2] !== j[1] ? 'Au féminin : ' + j[2] : 'Passion',
        text: 'Une passion possible à partir de ' + Math.max(j[4], 1500) + '.',
        origin: 'Les centres d’intérêt des personnages de Cyngenetic.',
        art: { t: 'patch', icon: j[3], y: j[4] }, w: null
      });
    });
  })();

  /* ---------- 3. Villes & Pays ---------- */
  (function () {
    const sp = addSet('vil-pays', 'vil', 'Les neuf pays');
    CM.COUNTRY_ORDER.forEach(function (cid) {
      const C = D.countries[cid];
      add(sp, {
        id: 'p:' + cid, name: C.name, r: 4,
        sub: 'Capitale : ' + C.capital,
        text: Object.keys(C.cities).length + ' villes et ' + C.names.length + ' époques de prénoms dans Cyngenetic.',
        origin: 'Un des neuf pays où peut naître ta famille dans Cyngenetic.',
        art: { t: 'flag', c: cid }, w: [1, 1, 1.2]
      });
    });
    CM.COUNTRY_ORDER.forEach(function (cid) {
      const C = D.countries[cid];
      const s = addSet('vil-' + cid, 'vil', 'Villes : ' + C.name, { country: cid });
      const list = Object.keys(C.cities).sort(function (a, b) { return a.localeCompare(b, 'fr'); }).map(function (n) { return { n: n }; });
      tiers(list, function (o) { return CM.hash('ville' + cid + o.n) % 1000; }, [0.45, 0.76, 0.93, 1]);
      list.forEach(function (o) {
        const cap = o.n === C.capital;
        add(s, {
          id: 'v:' + cid + ':' + o.n, name: o.n, r: cap ? 3 : o.r,
          sub: (cap ? 'Capitale · ' : 'Ville · ') + C.name,
          text: (cap ? 'La capitale. ' : '') + 'Longitude ' + C.cities[o.n][0].toFixed(1).replace('.', ',') + '°, latitude ' + C.cities[o.n][1].toFixed(1).replace('.', ',') + '°.',
          origin: 'Une ville de la carte de Cyngenetic, où naissent et vivent les familles.',
          art: { t: 'stamp', c: cid, city: o.n }, w: cap ? [0.9, 1, 1.5] : [0.8, 1, 1.3]
        });
      });
    });
  })();

  /* ---------- 4. Gazette de l'Histoire ---------- */
  (function () {
    const sw = addSet('his-war', 'his', 'Guerres');
    D.wars.forEach(function (w, i) {
      const fut = w[0] > 2025;
      const big = /Révolution|Grande Guerre|Seconde/.test(w[2]);
      add(sw, {
        id: 'g:' + i, name: w[2], r: /temporelle/.test(w[2]) ? 4 : (fut || big) ? 3 : 2,
        sub: w[0] + ' – ' + w[1],
        text: fut ? 'Une guerre du futur, que seuls les arbres qui vont loin connaîtront.' : 'Elle a pu emporter des ancêtres au front.',
        origin: 'Les guerres qui frappent les familles de Cyngenetic.',
        art: { t: 'news', y: w[0], y2: w[1], hl: w[2], war: 1 }, w: [1.6, 0.6, 0.9]
      });
    });
    const TITLES = [['Marignan', 1], ['Cartier au Canada', 1], ['La Saint-Barthélemy', 2], ['L’édit de Nantes', 1], ['La mort d’Henri IV', 1], ['Louis XIV, roi à 4 ans', 2],
      ['La cour à Versailles', 2], ['La mort du Roi-Soleil', 1], ['L’Encyclopédie', 2], ['La montgolfière', 2], ['La prise de la Bastille', 4], ['La République', 2],
      ['Le sacre de Napoléon', 3], ['Waterloo', 3], ['Les Trois Glorieuses', 1], ['La IIe République', 0], ['La IIIe République', 0], ['Les lois Jules Ferry', 1],
      ['La tour Eiffel', 3], ['Le cinématographe', 2], ['L’Exposition universelle', 1], ['Le premier Tour de France', 3], ['La Grande Guerre', 3], ['L’armistice', 3],
      ['Les congés payés', 2], ['L’entrée en guerre', 1], ['Le vote des femmes', 3], ['La libération de Paris', 4], ['La fin de la guerre', 3], ['La Ve République', 1],
      ['Mai 68', 2], ['Les pas sur la Lune', 4], ['Le TGV', 1], ['La chute du mur de Berlin', 3], ['L’euro', 0], ['Le confinement', 1]];
    const se = addSet('his-evt', 'his', 'Évènements');
    D.world.forEach(function (w, i) {
      const t = TITLES[i] || [w[1].split(/[ :,.]/).slice(0, 4).join(' '), 1];
      add(se, {
        id: 'e:' + i, name: t[0], r: t[1], sub: 'Année ' + w[0], text: w[1],
        origin: 'Un évènement du fil de l’Histoire de Cyngenetic.',
        art: { t: 'news', y: w[0], hl: t[0] }, w: [0.6, 1.2, 1.3]
      });
    });
  })();

  /* ---------- 5. Monde Fictif ---------- */
  const SP = { regen: 'Se régénère', poison: 'Venimeux', frappe: 'Frappe lourde', vol: 'Vole', magie: 'Magique', drain: 'Draine la vie', '': 'Aucune particularité' };
  const SPW = { regen: [1.2, 0.8, 1.1], poison: [1.1, 1.1, 0.9], frappe: [1.6, 0.6, 0.9], vol: [1.1, 0.9, 1.1], magie: [0.7, 1.6, 0.9], drain: [1, 1, 1.2], '': [1.4, 0.7, 0.9] };
  (function () {
    const RR = { dragon: 5, elfe: 4, fee: 4, griffon: 3, drakeide: 3, centaure: 3, gnome: 2, nain: 2, satyre: 2, troll: 2, orque: 1, gobelin: 1 };
    const sr = addSet('fic-race', 'fic', 'Races');
    Object.keys(D.races).forEach(function (k) {
      const r = D.races[k], m = r.mods;
      add(sr, {
        id: 'r:' + k, name: r.n, r: RR[k] != null ? RR[k] : 2,
        sub: 'Vit de ' + CM.fmt(r.life[0]) + ' à ' + CM.fmt(r.life[1]) + ' ans',
        text: r.spn + ' : ' + r.spd, lore: r.d + ' Particularité : ' + r.spn + '. ' + r.spd,
        origin: 'Une des douze races du mode Fictif de Cyngenetic.',
        art: { t: 'arc', e: r.e, glow: r.c }, w: [Math.max(0.5, 3 + m[0] + m[2]), Math.max(0.5, 3 + m[3] + m[4]), Math.max(0.5, 3 + m[5] + m[1])]
      });
    });
    const CW = { guerrier: [1.6, 0.6, 0.9], rodeur: [1.2, 0.9, 1], paladin: [1.2, 0.8, 1.2], mage: [0.5, 1.7, 0.9], clerc: [0.8, 1.4, 1.1], barde: [0.6, 1, 1.6] };
    const CC = { guerrier: '#c9502c', rodeur: '#3f9a4a', paladin: '#d6a24a', mage: '#4f6fe0', clerc: '#e8d36a', barde: '#d65fa8' };
    const sc = addSet('fic-cls', 'fic', 'Classes');
    Object.keys(D.classes).forEach(function (k) {
      const c = D.classes[k];
      add(sc, {
        id: 'k:' + k, name: c.n, r: k === 'mage' ? 3 : k === 'guerrier' ? 1 : 2,
        sub: 'Classe · dé de vie d' + c.hd + (c.f !== c.n ? ' · ' + c.f : ''), text: c.d,
        origin: 'Une classe de héros du jeu de rôle du mode Fictif.',
        art: { t: 'arc', e: c.e, glow: CC[k] || '#7b4fc4' }, w: CW[k] || [1, 1, 1]
      });
    });
    const KD = { dmg: 'Dégâts magiques', heal: 'Soigne', ac: 'Protection', stun: 'Étourdit', smite: 'Châtiment', adv: 'Attaque puissante', buff: 'Renforce les coups', deb: 'Affaiblit l’ennemi', multi: 'Attaques multiples', eat: 'Avale l’ennemi tout cru' };
    const KW = { dmg: [1.4, 1, 0.7], heal: [0.6, 1.3, 1.2], ac: [1, 1, 1], stun: [0.7, 1.3, 1.1], adv: [1.5, 0.7, 0.9], buff: [1.5, 0.7, 0.9], multi: [1.5, 0.7, 0.9], deb: [0.6, 1.1, 1.4], smite: [1.3, 0.8, 1.1], eat: [2, 0.4, 0.8] };
    const spw = addSet('fic-pow', 'fic', 'Pouvoirs');
    Object.keys(D.powers).forEach(function (k) {
      const p = D.powers[k];
      const race = k.indexOf('r_') === 0;
      const r = /dragon/.test(k) || k === 'mage6' ? 4 : p.lv >= 6 ? 3 : p.lv >= 3 ? 2 : race ? 2 : 1;
      add(spw, {
        id: 'o:' + k, name: p.n, r: r,
        sub: (race ? 'Pouvoir de race' : 'Pouvoir de classe · niveau ' + p.lv) + (p.mp ? ' · ' + p.mp + ' mana' : ''),
        text: KD[p.k] + (p.d ? ' (' + p.d + ')' : p.v ? ' (' + p.v + ')' : '') + '.',
        origin: 'Un pouvoir utilisable en combat dans le mode Fictif.',
        art: { t: 'arc', e: p.e, glow: race ? '#2e9e8a' : '#d6a24a', rune: 1 }, w: KW[p.k] || [1, 1, 1]
      });
    });
    const sm = addSet('fic-mob', 'fic', 'Bestiaire');
    const PR = [3, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 4];
    D.mobs.forEach(function (m) {
      const rare = m[5];
      const r = rare ? 5 : m[3] === 0 ? 3 : PR[Math.min(m[3], 11)];
      add(sm, {
        id: 'm:' + m[0], name: m[2], r: r,
        sub: rare ? 'Rareté brillante' : 'Puissance ' + m[3],
        text: SP[m[4]] + '.' + (rare ? ' Un monstre si rare qu’on le croise une fois par vie.' : ''),
        origin: 'Un monstre du bestiaire du mode Fictif.',
        art: { t: 'arc', e: m[1], glow: rare ? '#74e600' : ['#3f9c8c', '#3f9c8c', '#6e8d36', '#a3744a', '#c47d3e', '#cf5338', '#c6639a', '#8a4dd8', '#8a4dd8', '#b0213f', '#b0213f', '#e0405f'][Math.min(m[3], 11)] },
        w: SPW[m[4]] || SPW['']
      });
    });
  })();

  /* ---------- 6. Préhistoire ---------- */
  (function () {
    const se = addSet('pre-era', 'pre', 'Ères');
    D.eras.forEach(function (e, i) {
      add(se, {
        id: 'x:' + i, name: e[0], r: i === 5 ? 4 : 3, sub: 'Ère ' + (i + 1) + ' sur 6', text: e[2],
        origin: 'Une des six ères que traverse ton clan dans le mode Préhistoire.',
        art: { t: 'strata', col: e[1], i: i }, w: [1, 1.2, 1]
      });
    });
    const st = addSet('pre-tech', 'pre', 'Découvertes');
    const ER = [0, 1, 2, 2, 3, 3];
    D.tech.forEach(function (t) {
      const r = t[0] === 'ecriture' ? 5 : t[0] === 'feu' ? 2 : ER[t[3]];
      add(st, {
        id: 't:' + t[0], name: t[2], r: r,
        sub: D.eras[t[3]][0] + (t[4] ? ' · ' + CM.fmt(t[4]) + ' idées' : ' · dès le départ'),
        text: t[6], origin: 'Une découverte de l’arbre des technologies du mode Préhistoire.',
        art: { t: 'cave', e: t[1] }, w: [0.7, 1.6, 0.9], pre: t[5]
      });
    });
    const sb = addSet('pre-beast', 'pre', 'Bêtes');
    D.beasts.forEach(function (b) {
      const r = b[5] ? 5 : b[3] <= 2 ? 0 : b[3] <= 4 ? 1 : b[3] <= 6 ? 2 : b[3] <= 7 ? 3 : 4;
      add(sb, {
        id: 'b:' + b[0], name: b[2], r: r, sub: b[5] ? 'Bête légendaire' : 'Puissance ' + b[3], text: SP[b[4]] + '.' + (b[5] ? ' Personne n’en a jamais ramené.' : ''),
        origin: 'Une bête chassée par le clan dans le mode Préhistoire.',
        art: { t: 'cave', e: b[1], white: !!b[5] }, w: [1.6, 0.5, 0.9]
      });
    });
    const so = addSet('pre-totem', 'pre', 'Totems');
    Object.keys(D.totems).forEach(function (k) {
      const t = D.totems[k];
      add(so, {
        id: 'z:' + k, name: 'Totem ' + (/^[AEIOUÉ]/.test(t[1]) ? 'de l’' : 'du ') + t[1], r: k === 'lynx' ? 4 : 2, sub: k === 'lynx' ? 'Totem secret' : 'Totem du clan', text: t[2],
        origin: 'Un totem que le clan peut choisir dans le mode Préhistoire.',
        art: { t: 'totem', e: t[0] }, w: [1, 1, 1.3]
      });
    });
    const PE = { 'Grotte du Lion': '🦁', 'Abri des Aigles': '🦅', 'Vallée aux Bisons': '🦬', 'Lac des Roseaux': '🌾', 'Colline du Mammouth': '🦣', 'Gué des Rennes': '🦌', 'Falaise Rouge': '⛰️', 'Source Chaude': '♨️', 'Forêt des Aurochs': '🌲', 'Plage aux Coquillages': '🐚' };
    const sl = addSet('pre-lieu', 'pre', 'Lieux');
    D.places.forEach(function (p, i) {
      add(sl, {
        id: 'l:' + i, name: p, r: 1, sub: 'Lieu du territoire', text: 'Un coin de la carte du clan, il y a 12 000 ans.',
        origin: 'Un lieu de la carte du mode Préhistoire.',
        art: { t: 'cave', e: PE[p] || '⛰️', place: 1 }, w: [0.9, 1, 1.2]
      });
    });
  })();

  /* ---------- 7. Archives de Cyn ---------- */
  CM.THEMES = {
    aqua: ['#bfe9ff', '#2a9be8', '#74e600', '#ffffff', '#0b5ea8'], orange: ['#ffe2b8', '#ff8a1f', '#ffd34d', '#fff6e8', '#8a3b00'],
    xp: ['#9fd4ff', '#2f6fe0', '#3fae2a', '#ffffff', '#0b3a8a'], vapor: ['#1a0b2e', '#ff2bd6', '#2bf0ff', '#22103a', '#ff8cf0'],
    vwave: ['#ff9ad5', '#7a5cff', '#4ff0e0', '#ffe0f4', '#5a1a7a'], arcade: ['#120a30', '#ff3b3b', '#ffe23b', '#2a1a5e', '#3bff7a'],
    kid: ['#fff3a8', '#ff7ab0', '#5ad1ff', '#ffffff', '#e0408a'], pastel: ['#fde2f0', '#c9e7ff', '#a7e39a', '#ffffff', '#9a7ab8'],
    night: ['#0e1b3a', '#24407a', '#ffd86a', '#1c2f5e', '#9fb8ff'], moon: ['#1b1f2e', '#5a6478', '#e8e8f0', '#2c3346', '#c9d2e6'],
    galaxy: ['#0b0620', '#5a2bb8', '#ff6ad5', '#1e1240', '#c7a8ff'], coral: ['#ffe0d4', '#ff6f61', '#3ec7c2', '#fff4ef', '#b03a2e'],
    hacker: ['#020a04', '#0a3a12', '#39ff6a', '#051a0a', '#39ff6a'], cyber: ['#0a0f1f', '#ff2a6d', '#05d9e8', '#141c33', '#f9f871'],
    dark: ['#1a1d22', '#3a3f48', '#7cc4ff', '#2a2e35', '#d0d6e0'], goth: ['#120a0e', '#3a0d18', '#b8203a', '#24101a', '#e6c9d0'],
    gold: ['#fff4c2', '#d9a21b', '#ffffff', '#fff9e0', '#7a5200'], bain: ['#0b1d4a', '#3a6fd8', '#ffe9a8', '#1a2f6e', '#bcd4ff'],
    mini: ['#f4f4f2', '#dcdcd8', '#222222', '#ffffff', '#222222'], minidark: ['#1c1c1c', '#2f2f2f', '#eeeeee', '#262626', '#dddddd'],
    parch: ['#f3e2b8', '#c9a467', '#7a4b16', '#fbf1d6', '#5a3a10'], celeste: ['#fff7d6', '#ffd76a', '#ffffff', '#fffbea', '#a87a10']
  };
  (function () {
    const cats = {};
    D.achCats.forEach(function (c) { cats[c[0]] = c; });
    const TR = { bronze: 0, silver: 1, gold: 2, platinum: 3, special: 2, legend: 4 };
    const TN = { bronze: 'Bronze', silver: 'Argent', gold: 'Or', platinum: 'Platine', special: 'Spécial', legend: 'Légende' };
    const sa = addSet('cyn-ach', 'cyn', 'Succès');
    D.achs.forEach(function (a) {
      const c = cats[a[1]] || ['', 'trophy', 'Autres'];
      add(sa, {
        id: 'h:' + a[0], name: a[3], r: TR[a[2]] != null ? TR[a[2]] : 1, sub: 'Succès ' + TN[a[2]] + ' · ' + c[2], text: a[4],
        origin: 'Un des succès à débloquer dans Cyngenetic.',
        art: { t: 'medal', tier: a[2], icon: c[1] }, w: [0.8, 1, 1.4]
      });
    });
    const TH = { aqua: 0, orange: 0, kid: 1, pastel: 1, night: 1, coral: 1, dark: 1, xp: 2, vapor: 2, arcade: 2, moon: 2, hacker: 2, goth: 2, mini: 2, minidark: 2, vwave: 3, galaxy: 3, cyber: 3, gold: 3, bain: 3, parch: 4, celeste: 5 };
    const NAMES = { bain: 'Bain d’étoile' };
    const sth = addSet('cyn-th', 'cyn', 'Thèmes');
    D.skins.forEach(function (s) {
      add(sth, {
        id: 'th:' + s, name: NAMES[s] || (CM.D.skinNames && CM.D.skinNames[s]) || ({ aqua: 'Aqua', orange: 'Orange', xp: 'Windows XP', vapor: 'Néon', vwave: 'Vaporwave', arcade: 'Arcade 90', kid: 'Enfantin', pastel: 'Pastel', night: 'Nuit', moon: 'Lune', galaxy: 'Galaxie', coral: 'Corail', hacker: 'Hacker', cyber: 'Cyberpunk', dark: 'Obsidienne', goth: 'Dark', gold: 'Or', mini: 'Minimaliste', minidark: 'Minimaliste sombre', parch: 'Parchemin ancestral', celeste: 'Or céleste' })[s] || s,
        r: TH[s] != null ? TH[s] : 2, sub: 'Thème de Cyngenetic', text: TH[s] >= 2 ? 'Un thème qui se débloque en jouant à Cyngenetic.' : 'Un des thèmes de départ de Cyngenetic.',
        origin: 'Un des 22 thèmes de Cyngenetic.', art: { t: 'theme', s: s }, w: [0.6, 1, 1.6]
      });
    });
    const sf = addSet('cyn-fr', 'cyn', 'Cadres');
    const FR = { bronze: 0, argent: 1, or: 1, emeraude: 2, saphir: 2, rubis: 2, amethyste: 3, glace: 3, braise: 3, arcenciel: 4, cosmos: 4, cyn: 5, celeste: 5 };
    D.frames.forEach(function (f) {
      add(sf, {
        id: 'c:' + f[0], name: 'Cadre ' + f[2], r: FR[f[0]] != null ? FR[f[0]] : 2, sub: 'Niveau ' + f[3] + ' du compte', text: 'Un cadre de portrait gagné au niveau ' + f[3] + ' du compte de Cyngenetic.',
        origin: 'Une récompense du niveau du compte de Cyngenetic.', art: { t: 'frame', id: f[0], sh: f[4] }, w: [0.7, 0.9, 1.6]
      });
    });
    const sti = addSet('cyn-ti', 'cyn', 'Titres');
    D.titles.forEach(function (t) {
      const lv = t[2];
      add(sti, {
        id: 'ti:' + t[0], name: t[1], r: lv >= 99 ? 5 : lv >= 88 ? 4 : lv >= 57 ? 3 : lv >= 29 ? 2 : lv >= 9 ? 1 : 0, sub: 'Titre du niveau ' + lv, text: 'Un titre affiché sous ton nom au niveau ' + lv + ' du compte de Cyngenetic.',
        origin: 'Un titre du compte de Cyngenetic.', art: { t: 'title', txt: t[1] }, w: [0.8, 1.1, 1.5]
      });
    });
    const sx = addSet('cyn-cx', 'cyn', 'Chroniques de Cyn');
    D.codex.forEach(function (c, i) {
      add(sx, {
        id: 'q:' + c[0], name: c[2], r: c[0] >= 90 ? 5 : c[0] >= 25 ? 4 : 3, sub: 'Chapitre ' + (i + 1) + ' · niveau ' + c[0], text: c[3], lore: c[3],
        origin: 'Un chapitre des Chroniques de Cyn, débloqué avec le niveau du compte de Cyngenetic.',
        art: { t: 'codex', e: c[1], letter: c[2].replace(/^(Le |La |Les |L’|L')/, '').charAt(0) }, w: [0.7, 1.6, 1.2]
      });
    });
  })();

  /* ---------- numéros, statistiques, réserves de tirage ---------- */
  const TOT = [12, 15, 18, 22, 26, 31];
  function stats(c) {
    const h = CM.hash(c.id);
    const r = CM.rng(h);
    let w = c.w;
    if (!w) w = [0.6 + r() * 0.9, 0.6 + r() * 0.9, 0.6 + r() * 0.9];
    else w = w.map(function (x) { return x * (0.85 + r() * 0.3); });
    const tot = TOT[c.r] + (h % 3);
    const sw = w[0] + w[1] + w[2];
    const st = w.map(function (x) { return Math.max(1, Math.round(x / sw * tot)); });
    let diff = tot - (st[0] + st[1] + st[2]);
    let k = 0;
    while (diff !== 0 && k < 20) { const i = k % 3; if (diff > 0) { st[i]++; diff--; } else if (st[i] > 1) { st[i]--; diff++; } k++; }
    return st;
  }
  CM.POOL = {};
  CM.ALBUMS.forEach(function (a) { CM.POOL[a.id] = [[], [], [], [], [], []]; a.sets = []; a.count = 0; });
  SETS.forEach(function (s) { CM.album(s.album).sets.push(s.id); });
  const counters = {};
  CARDS.forEach(function (c) {
    const a = CM.album(c.album);
    counters[a.id] = (counters[a.id] || 0) + 1;
    c.n = counters[a.id];
    c.no = a.code + '·' + String(c.n).padStart(a.id === 'anc' ? 4 : 3, '0');
    c.st = stats(c);
    delete c.w;
    CM.POOL[a.id][c.r].push(c);
    a.count++;
  });
  CM.TOTAL = CARDS.length;
  CM.setRarityCount = function (setId) {
    const out = [0, 0, 0, 0, 0, 0];
    SETBY[setId].cards.forEach(function (id) { out[BYID[id].r]++; });
    return out;
  };

  // chance d'obtenir cette carte précise à chaque carte d'une Enveloppe Lignée
  CM.chanceOf = function (c) {
    const r = CM.RARITIES[c.r];
    let tot = 0;
    CM.ALBUMS.forEach(function (a) { if (CM.POOL[a.id][c.r].length) tot += a.weight; });
    const a = CM.album(c.album);
    return (r.chance / 100) * (a.weight / tot) / CM.POOL[a.id][c.r].length;
  };

  // valeur d'une carte pour une épreuve de duel : 0 Force, 1 Esprit, 2 Aura
  CM.FIN = [{ id: 'n', name: 'Normale', bonus: 0 }, { id: 'holo', name: 'Brillante', bonus: 1 }, { id: 'gold', name: 'Dorée', bonus: 2 }, { id: 'helix', name: 'Hélice', bonus: 3 }];
  CM.STATN = ['Force', 'Esprit', 'Aura'];
  CM.STATS = ['F', 'E', 'A'];
  CM.statOf = function (c, k, lv, fin) { return c.st[k] + Math.max(0, (lv || 1) - 1) + (CM.FIN[fin || 0] ? CM.FIN[fin || 0].bonus : 0); };
  CM.powerOf = function (c, lv, fin) { return CM.statOf(c, 0, lv, fin) + CM.statOf(c, 1, lv, fin) + CM.statOf(c, 2, lv, fin); };
})(window.CM);
