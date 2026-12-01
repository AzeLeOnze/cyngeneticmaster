/* CyngeneticMaster — Mémoire de Cyn : un quiz de 10 questions fabriquées à partir des données de Cyngenetic.
 * Une question liée à une carte de ton album rapporte plus. */
(function (CM) {
  'use strict';
  const $ = CM.$, G = CM.G, S = CM.Snd, esc = CM.esc, D = CM.D;
  const Q = CM.Quiz = {};
  const N = 10, TIME = 15000;

  function opts(right, wrongs, r) {
    const w = CM.shuffle(wrongs.filter(function (x, i, a) { return x !== right && a.indexOf(x) === i; }), r).slice(0, 3);
    if (w.length < 3) return null;
    const all = CM.shuffle([right].concat(w), r);
    return { choices: all, a: all.indexOf(right) };
  }
  function from(list) { return list[Math.floor(Math.random() * list.length)]; }
  function cardsOf(set) { return CM.set(set).cards.map(CM.card); }

  const GEN = [
    function capital() {
      const ids = CM.COUNTRY_ORDER, c = from(ids);
      const o = opts(D.countries[c].capital, ids.map(function (k) { return D.countries[k].capital; }));
      return o && { q: 'Quelle est la capitale du pays « ' + D.countries[c].name + ' » dans Cyngenetic ?', card: 'p:' + c, o: o };
    },
    function cityCountry() {
      const c = from(CM.COUNTRY_ORDER), C = D.countries[c];
      const city = from(Object.keys(C.cities));
      if (CM.COUNTRY_ORDER.some(function (k) { return k !== c && D.countries[k].cities[city]; })) return null;
      const o = opts(C.name, CM.COUNTRY_ORDER.map(function (k) { return D.countries[k].name; }));
      return o && { q: 'Dans quel pays se trouve la ville de ' + city + ' ?', card: 'v:' + c + ':' + city, o: o };
    },
    function topName() {
      const c = from(CM.COUNTRY_ORDER), C = D.countries[c];
      const i = Math.floor(Math.random() * C.names.length), row = C.names[i];
      const sx = Math.random() < 0.5 ? 1 : 2;
      const right = row[sx][0];
      const wrongs = row[sx].slice(8);
      const o = opts(right, wrongs);
      return o && { q: 'Quel était le prénom ' + (sx === 1 ? 'masculin' : 'féminin') + ' le plus donné (' + C.name + ', ' + CM.eraLabel(C.names, i) + ') ?', card: 'a:' + c + ':' + (sx === 1 ? 'M' : 'F') + ':' + right, o: o };
    },
    function namePeriod() {
      const c = from(CM.COUNTRY_ORDER), set = cardsOf('anc-' + c);
      const card = from(set.filter(function (x) { return x.r >= 1; }));
      if (!card) return null;
      const C = D.countries[c];
      let best = 99, bi = 0;
      card.ranks.forEach(function (r, i) { if (r >= 0 && r < best) { best = r; bi = i; } });
      const right = CM.eraLabel(C.names, bi);
      const wrongs = C.names.map(function (_, i) { return i; }).filter(function (i) { return card.ranks[i] < 0; }).map(function (i) { return CM.eraLabel(C.names, i); });
      const o = opts(right, wrongs);
      return o && { q: 'À quelle époque le prénom ' + card.name + ' était-il le plus donné (' + C.name + ') ?', card: card.id, o: o };
    },
    function techEra() {
      const t = from(D.tech);
      const o = opts(D.eras[t[3]][0], D.eras.map(function (e) { return e[0]; }));
      return o && { q: 'À quelle ère appartient la découverte « ' + t[2] + ' » ?', card: 't:' + t[0], o: o };
    },
    function techNeed() {
      const t = from(D.tech.filter(function (x) { return x[5].length; }));
      const need = from(t[5]);
      const name = function (id) { const x = D.tech.find(function (y) { return y[0] === id; }); return x ? x[2] : id; };
      const o = opts(name(need), D.tech.filter(function (x) { return t[5].indexOf(x[0]) < 0 && x[0] !== t[0]; }).map(function (x) { return x[2]; }));
      return o && { q: 'Quelle découverte faut-il avoir faite avant « ' + t[2] + ' » ?', card: 't:' + t[0], o: o };
    },
    function techEffect() {
      const t = from(D.tech);
      const o = opts(t[2], D.tech.map(function (x) { return x[2]; }));
      return o && { q: 'Quelle découverte de la Préhistoire : « ' + t[6] + ' » ?', card: 't:' + t[0], o: o };
    },
    function raceSp() {
      const ks = Object.keys(D.races), k = from(ks), r = D.races[k];
      const o = opts(r.n, ks.map(function (x) { return D.races[x].n; }));
      return o && { q: 'Quelle race du mode Fictif a la particularité « ' + r.spn + ' » ?', card: 'r:' + k, o: o };
    },
    function raceLife() {
      const ks = CM.shuffle(Object.keys(D.races)).slice(0, 4);
      let best = ks[0];
      ks.forEach(function (k) { if (D.races[k].life[1] > D.races[best].life[1]) best = k; });
      const o = { choices: ks.map(function (k) { return D.races[k].n; }), a: ks.indexOf(best) };
      return { q: 'Laquelle de ces races peut vivre le plus longtemps ?', card: 'r:' + best, o: o };
    },
    function mobPower() {
      const pool = CM.shuffle(D.mobs.filter(function (m) { return m[3] > 0 && !m[5]; }));
      const pick = [];
      pool.forEach(function (m) { if (pick.length < 4 && !pick.some(function (p) { return p[3] === m[3]; })) pick.push(m); });
      if (pick.length < 4) return null;
      let best = pick[0];
      pick.forEach(function (m) { if (m[3] > best[3]) best = m; });
      return { q: 'Lequel de ces monstres est le plus puissant ?', card: 'm:' + best[0], o: { choices: pick.map(function (m) { return m[2]; }), a: pick.indexOf(best) } };
    },
    function beastPower() {
      const pool = CM.shuffle(D.beasts.filter(function (b) { return !b[5]; }));
      const pick = [];
      pool.forEach(function (m) { if (pick.length < 4 && !pick.some(function (p) { return p[3] === m[3]; })) pick.push(m); });
      if (pick.length < 4) return null;
      let best = pick[0];
      pick.forEach(function (m) { if (m[3] > best[3]) best = m; });
      return { q: 'Quelle bête de la Préhistoire est la plus dangereuse à chasser ?', card: 'b:' + best[0], o: { choices: pick.map(function (m) { return m[2]; }), a: pick.indexOf(best) } };
    },
    function eventYear() {
      const i = Math.floor(Math.random() * D.world.length), w = D.world[i];
      const y = w[0];
      const o = opts(String(y), [y - 1, y + 1, y - 3, y + 4, y - 10, y + 12, y - 25].map(String));
      return o && { q: 'En quelle année : « ' + w[1] + ' » ?', card: 'e:' + i, o: o };
    },
    function warWhen() {
      const i = Math.floor(Math.random() * D.wars.length), w = D.wars[i];
      const lab = function (x) { return x[0] + ' – ' + x[1]; };
      const o = opts(lab(w), D.wars.map(lab));
      return o && { q: 'Quand a eu lieu « ' + w[2] + ' » ?', card: 'g:' + i, o: o };
    },
    function achDesc() {
      const a = from(D.achs);
      const same = D.achs.filter(function (x) { return x[1] === a[1]; }).map(function (x) { return x[3]; });
      const o = opts(a[3], same.length >= 4 ? same : D.achs.map(function (x) { return x[3]; }));
      return o && { q: 'Quel succès de Cyngenetic se débloque quand : « ' + a[4] + ' » ?', card: 'h:' + a[0], o: o };
    },
    function jobYear() {
      const y = 1500 + Math.floor(Math.random() * 5) * 100 + 50;
      const ok = D.jobs.filter(function (j) { return j[3] <= y && j[4] >= y; });
      const ko = D.jobs.filter(function (j) { return j[3] > y + 30; });
      if (!ok.length || ko.length < 3) return null;
      const right = from(ok);
      const o = opts(right[1], ko.map(function (j) { return j[1]; }));
      return o && { q: 'Lequel de ces métiers pouvait déjà exister en ' + y + ' ?', card: 'j:' + right[0], o: o };
    },
    function totem() {
      const ks = Object.keys(D.totems), k = from(ks), t = D.totems[k];
      const o = opts(t[1], ks.map(function (x) { return D.totems[x][1]; }));
      return o && { q: 'Quel totem du clan : « ' + t[2] + ' » ?', card: 'z:' + k, o: o };
    },
    function codex() {
      const c = from(D.codex);
      const o = opts(c[2], D.codex.map(function (x) { return x[2]; }));
      return o && { q: 'Dans quel chapitre des Chroniques de Cyn lit-on : « ' + c[3].split(/[.!?]/)[0] + '… » ?', card: 'q:' + c[0], o: o };
    },
    function className() {
      const ks = Object.keys(D.classes), k = from(ks), c = D.classes[k];
      const o = opts(c.n, ks.map(function (x) { return D.classes[x].n; }));
      return o && { q: 'Quelle classe du mode Fictif : « ' + c.d + ' » ?', card: 'k:' + k, o: o };
    }
  ];
  function make() {
    const out = [], used = {};
    let guard = 0;
    while (out.length < N && guard++ < 400) {
      const gi = Math.floor(Math.random() * GEN.length);
      if ((used[gi] || 0) >= 2) continue;
      let q = null;
      try { q = GEN[gi](); } catch (e) { q = null; }
      if (!q || out.some(function (x) { return x.q === q.q; })) continue;
      used[gi] = (used[gi] || 0) + 1;
      q.owned = !!(q.card && G.own(q.card));
      out.push(q);
    }
    return out;
  }
  Q.make = make;

  /* ---------- écran ---------- */
  let st = null, root = null, timer = 0;
  Q.view = function (el) {
    root = el;
    clearInterval(timer);
    el.innerHTML = '<div class="quiz"><div class="row"><button class="btn sm ghost" type="button" id="zBack" style="color:#cfe6d8">← Jouer</button></div>'
      + '<h1 class="h-desk">Mémoire de Cyn<small>10 questions sur l’univers de Cyngenetic, 15 secondes chacune. Les questions tirées d’une carte de ton album rapportent 50 % de plus.</small></h1>'
      + '<div class="sheet"><div class="tape"></div><h2>' + CM.icon('quiz') + ' Prêt ?</h2>'
      + '<p style="margin:0 0 14px">Prénoms, villes, races, monstres, découvertes, guerres, succès, Chroniques : tout vient de Cyngenetic. Une bonne réponse rapporte 15 Cyn et 12 XP, une série de bonnes réponses rapporte un bonus, et un sans-faute donne une Enveloppe Mémoire.</p>'
      + '<p class="muted mono" style="margin:0 0 14px;font-size:13px">Meilleur score : ' + G.stats().bestQuiz + '/10 · parties jouées : ' + G.stats().quiz + '</p>'
      + '<button class="cta" type="button" id="zGo">Commencer</button></div></div>';
    $('#zBack').onclick = function () { CM.UI.go('play'); };
    $('#zGo').onclick = start;
  };
  function start() {
    st = { qs: make(), i: 0, score: 0, streak: 0, best: 0, cyn: 0, xp: 0, answered: false };
    S.unlock();
    show();
  }
  function show() {
    const q = st.qs[st.i];
    st.answered = false; st.t0 = Date.now();
    root.innerHTML = '<div class="quiz"><div class="qhead"><span>Question ' + (st.i + 1) + '/' + st.qs.length + '</span><div class="spacer"></div><span>Score ' + st.score + '</span><span>Série ×' + st.streak + '</span></div>'
      + '<div class="bar aqua qtimer"><i id="zT" style="width:100%"></i></div>'
      + '<div class="sheet plain qcard"><div class="tape"></div>' + (q.owned ? '<span class="tag">' + CM.icon('album') + ' Tirée de ton album : ×1,5</span>' : '')
      + '<div class="q">' + esc(q.q) + '</div><div class="answers">' + q.o.choices.map(function (c, i) { return '<button type="button" data-i="' + i + '">' + esc(c) + '</button>'; }).join('') + '</div>'
      + '<div id="zFb" class="note" style="min-height:24px"></div></div></div>';
    CM.$$('.answers button', root).forEach(function (b) { b.onclick = function () { answer(+b.dataset.i); }; });
    clearInterval(timer);
    timer = setInterval(function () {
      if (!document.body.contains(root) || !$('#zT')) { clearInterval(timer); return; }
      const k = 1 - (Date.now() - st.t0) / TIME;
      $('#zT').style.width = Math.max(0, k * 100) + '%';
      if (k <= 0) answer(-1);
    }, 100);
  }
  function answer(i) {
    if (st.answered) return;
    st.answered = true;
    clearInterval(timer);
    const q = st.qs[st.i];
    const ok = i === q.o.a;
    CM.$$('.answers button', root).forEach(function (b, j) {
      b.disabled = true;
      if (j === q.o.a) b.classList.add('ok');
      else if (j === i) b.classList.add('ko');
    });
    if (ok) {
      st.score++; st.streak++; st.best = Math.max(st.best, st.streak);
      const mul = q.owned ? 1.5 : 1;
      const cyn = Math.round((15 + Math.min(5, st.streak - 1) * 4) * mul);
      st.cyn += cyn; st.xp += Math.round(12 * mul);
      $('#zFb').textContent = 'Bonne réponse ! +' + cyn + ' Cyn';
      S.good();
      const b = CM.$$('.answers button', root)[q.o.a].getBoundingClientRect();
      if (CM.UI.burst) CM.UI.burst(b.left + b.width / 2, b.top + b.height / 2, '#74e600');
    } else {
      st.streak = 0;
      $('#zFb').textContent = i < 0 ? 'Temps écoulé…' : 'Raté…';
      $('#zFb').style.color = '#c63d2c';
      S.bad();
    }
    const q2 = q;
    const c = q2.card && CM.card(q2.card);
    if (c) $('#zFb').innerHTML += ' <button class="btn sm" type="button" id="zCard" style="margin-left:8px">Voir la carte</button>';
    if ($('#zCard')) $('#zCard').onclick = function () { CM.UI.cardDetail(c.id, true); };
    setTimeout(function () {
      if (!document.body.contains(root)) return;
      const nx = document.createElement('div');
      nx.className = 'row'; nx.style.justifyContent = 'center';
      nx.innerHTML = '<button class="cta sm" type="button" id="zNext">' + (st.i + 1 < st.qs.length ? 'Question suivante' : 'Voir le résultat') + '</button>';
      root.querySelector('.qcard').appendChild(nx);
      $('#zNext').onclick = next;
    }, 350);
  }
  function next() {
    st.i++;
    if (st.i < st.qs.length) return show();
    finish();
  }
  function finish() {
    const perfect = st.score === st.qs.length;
    G.quizResult(st.score, st.qs.length);
    G.addCyn(st.cyn, true);
    if (perfect) { st.xp += 50; G.grant('memoire', 1, true); }
    G.addXP(st.xp, 'Quiz');
    if (perfect) S.win(); else if (st.score >= 5) S.good(); else S.lose();
    root.innerHTML = '<div class="quiz"><div class="sheet levelUp"><div class="tape"></div>'
      + '<span class="stampx" style="font-size:26px;color:' + (perfect ? '#2c7400' : st.score >= 7 ? '#2f63b0' : '#c63d2c') + '">' + st.score + ' / ' + st.qs.length + '</span>'
      + '<h3 style="font:normal 22px/1.2 var(--display)">' + (perfect ? 'Sans faute ! Cyn est fière de toi.' : st.score >= 7 ? 'Très belle mémoire.' : st.score >= 4 ? 'Pas mal, les archives te connaissent.' : 'Les archives ont encore des secrets pour toi.') + '</h3>'
      + '<p class="muted" style="margin:0">Meilleure série : ' + st.best + '</p>'
      + '<div class="rewards">' + CM.UI.rewardsHTML({ cyn: st.cyn, xp: st.xp, packs: perfect ? { memoire: 1 } : {} }) + '</div>'
      + '<div class="row" style="justify-content:center"><button class="cta sm" type="button" id="zAgain">Rejouer</button><button class="btn" type="button" id="zOut">Retour</button></div></div></div>';
    if (perfect && CM.UI.confetti) { const r = root.getBoundingClientRect(); CM.UI.confetti(r.left + r.width / 2, r.top + 60); }
    $('#zAgain').onclick = start;
    $('#zOut').onclick = function () { CM.UI.go('play'); };
  }
  Q.stop = function () { clearInterval(timer); };
})(window.CM);
