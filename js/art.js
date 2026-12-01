/* CyngeneticMaster — dessin des cartes : chaque famille a son illustration (camée, plaque émaillée, timbre,
 * écusson brodé, coupure de journal, grimoire, paroi de grotte, médaille, fenêtre de thème…), plus les dos et les enveloppes. */
(function (CM) {
  'use strict';
  const D = CM.D, esc = CM.esc;
  const A = CM.Art = {};

  /* ---------- camée des ancêtres ---------- */
  const TINT = { fr: '#22417a', uk: '#6a2230', de: '#33302b', ch: '#8c2a22', us: '#2c3a6e', es: '#7a2a1a', no: '#1d3c6e', br: '#1e6b3a', be: '#4a3c12' };
  const HEAD = 'M49 74C47 66 42 60 42 50C42 34 52 24 64 25C74 26 79 33 79 40L80 44C80 46 84 50 84 51C84 53 81 53 80 54C81 55 81 57 79 58C80 59 80 61 78 62C77 65 74 66 71 66C70 68 70 71 71 74C80 77 92 82 96 100L22 100C25 84 36 77 49 74Z';
  const HAIR = {
    bun: '<circle cx="45" cy="33" r="8"/>',
    bunHigh: '<ellipse cx="54" cy="23" rx="9" ry="7"/>',
    long: '<path d="M44 30C33 40 33 64 40 82L53 77C46 66 46 50 51 38Z"/>',
    bonnet: '<path d="M38 50C33 26 56 13 74 23C78 26 76 31 71 30C60 25 50 30 48 44Z"/><path d="M38 50C36 56 40 60 44 58" fill="none" stroke="#f3e7c9" stroke-width="1.4"/>',
    pomp: '<ellipse cx="60" cy="25" rx="17" ry="7"/>',
    bob: '<path d="M40 52C37 30 56 19 71 23C78 26 80 31 78 35C70 30 58 30 53 37C50 45 51 55 54 61Z"/>',
    pony: '<path d="M44 34C36 34 30 42 32 54C34 50 38 44 46 42Z"/>',
    short: '<path d="M44 42C41 28 56 20 70 23C76 25 79 29 79 33C70 28 57 28 50 34Z"/>',
    tophat: '<path d="M43 26.5h42v3.2H43z"/><path d="M52 27L54 5h22l1 22z"/><path d="M53 22h24v2.4H53z" fill="#8c2a2a"/>',
    tricorne: '<path d="M36 31Q60 9 87 28Q72 25 60 28Q48 31 36 31Z"/>',
    wig: '<circle cx="47" cy="46" r="6.5"/><circle cx="48" cy="36" r="6"/><path d="M41 50L34 68L39 69L46 53Z"/>',
    cap: '<path d="M45 35C47 20 70 17 78 30L91 32L89 35.5L76 34C66 30 54 32 46 37Z"/>',
    beard: '<path d="M60 55C62 66 70 72 79 66C80 62 78 60 76 60C73 62 66 61 62 54Z"/>',
    mous: '<ellipse cx="80.5" cy="55.3" rx="4.2" ry="1.6"/>',
    visor: '<path d="M68 35h19v6H68z" fill="#00e5ff"/><path d="M47 30L44 14" stroke="#1b1612" stroke-width="1.6"/><circle cx="44" cy="13" r="2.2" fill="#74e600"/>'
  };
  const COLLAR = {
    ruff: '<ellipse cx="64" cy="75" rx="15" ry="5" fill="#f3e7c9" stroke="#1b1612" stroke-width=".8" stroke-dasharray="2 1.2"/>',
    cravat: '<path d="M70 72L79 76L73 86Z" fill="#f3e7c9"/>',
    tie: '<path d="M71 74L81 78L76 94Z" fill="#f3e7c9"/><path d="M75 79L77 79L78 90L76 92L74 90Z" fill="#8c2a2a"/>',
    pearls: '<g fill="#f3e7c9">' + [0, 1, 2, 3, 4, 5].map(function (i) { return '<circle cx="' + (61 + i * 2.4) + '" cy="' + (73.5 + Math.sin(i / 5 * Math.PI) * 2.5) + '" r="1.1"/>'; }).join('') + '</g>',
    hood: '<path d="M40 46C38 64 46 76 60 80" fill="none" stroke="#f3e7c9" stroke-width="1.5"/>',
    lace: '<path d="M60 76Q66 80 74 76" fill="none" stroke="#f3e7c9" stroke-width="2" stroke-dasharray="1.5 1"/>'
  };
  function cameoParts(sex, y, r) {
    const ch = function (a) { return a[Math.floor(r() * a.length)]; };
    let hair = [], col = '';
    if (sex === 'F') {
      if (y < 1700) { hair = [ch(['bonnet', 'bun'])]; col = ch(['ruff', 'lace']); }
      else if (y < 1800) { hair = [ch(['bunHigh', 'bonnet', 'bun'])]; col = 'lace'; }
      else if (y < 1900) { hair = [ch(['bun', 'bunHigh'])]; col = ch(['lace', '']); }
      else if (y < 1950) { hair = [ch(['pomp', 'bob', 'bun'])]; col = ch(['pearls', '']); }
      else if (y < 2020) { hair = [ch(['bob', 'long', 'pony'])]; col = ch(['pearls', '', 'hood']); }
      else { hair = [ch(['long', 'bob', 'pony'])]; col = ch(['hood', '']); }
    } else {
      if (y < 1700) { hair = ['short', ch(['beard', 'mous', ''])]; col = 'ruff'; }
      else if (y < 1790) { hair = [ch(['tricorne', 'wig'])]; col = 'cravat'; }
      else if (y < 1830) { hair = ['short', ch(['', 'mous'])]; col = 'cravat'; }
      else if (y < 1920) { hair = [ch(['tophat', 'short']), ch(['mous', 'beard', ''])]; col = ch(['cravat', 'tie']); }
      else if (y < 1970) { hair = ['short', ch(['', 'mous'])]; col = 'tie'; }
      else if (y < 2030) { hair = [ch(['short', 'bob', 'cap']), ch(['', 'beard'])]; col = ch(['', 'hood', 'tie']); }
      else { hair = [ch(['short', 'cap'])]; col = ch(['hood', '']); }
    }
    if (y > 2050) hair.push('visor');
    return { hair: hair.filter(Boolean), col: col };
  }
  function flagSvg(cid, x, y, w, h) {
    const f = D.countries[cid] && D.countries[cid].flag;
    if (!f) return '';
    return '<g><rect x="' + (x - 0.8) + '" y="' + (y - 0.8) + '" width="' + (w + 1.6) + '" height="' + (h + 1.6) + '" rx="1" fill="#f3e7c9"/>' + f.replace('<svg ', '<svg x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" ') + '</g>';
  }
  A.cameo = function (a, c) {
    const r = CM.rng(c.id);
    const p = cameoParts(a.sex, a.year, r);
    const tint = TINT[a.c] || '#22417a';
    const bg = a.sex === 'F' ? '#f6e6d0' : '#efe6cf';
    return '<svg viewBox="0 0 120 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'
      + '<rect width="120" height="100" fill="' + tint + '"/>'
      + '<path d="M0 0H120V100H0Z" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="10"/>'
      + '<ellipse cx="60" cy="52" rx="41" ry="47" fill="#c9a24a"/><ellipse cx="60" cy="52" rx="38.5" ry="44.5" fill="' + bg + '"/>'
      + '<ellipse cx="60" cy="52" rx="35" ry="41" fill="none" stroke="#c9a24a" stroke-width=".7"/>'
      + '<clipPath id="cl' + CM.hash(c.id) + '"><ellipse cx="60" cy="52" rx="38.5" ry="44.5"/></clipPath>'
      + '<g clip-path="url(#cl' + CM.hash(c.id) + ')" fill="#1b1612"><g transform="translate(-2 2)"><path d="' + HEAD + '"/>'
      + p.hair.map(function (h) { return HAIR[h] || ''; }).join('') + (COLLAR[p.col] || '') + '</g></g>'
      + flagSvg(a.c, 97, 7, 16, 11)
      + '<text x="8" y="94" font-family="Courier Prime,monospace" font-weight="700" font-size="8" fill="#f3e7c9">' + (a.sex === 'F' ? '♀' : '♂') + ' ' + a.year + '</text>'
      + '</svg>';
  };

  /* ---------- timbre des villes ---------- */
  const proj = {};
  function countryProj(cid) {
    if (proj[cid]) return proj[cid];
    const C = D.countries[cid];
    const pts = [];
    C.shape.forEach(function (p) { p.forEach(function (q) { pts.push(q); }); });
    let la0 = 1e9, la1 = -1e9;
    pts.forEach(function (q) { la0 = Math.min(la0, q[1]); la1 = Math.max(la1, q[1]); });
    const k = Math.cos((la0 + la1) / 2 * Math.PI / 180);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    pts.forEach(function (q) { const x = q[0] * k, y = -q[1]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
    proj[cid] = { k: k, x0: x0, x1: x1, y0: y0, y1: y1 };
    return proj[cid];
  }
  function fit(cid, bx, by, bw, bh) {
    const P = countryProj(cid);
    const s = Math.min(bw / (P.x1 - P.x0), bh / (P.y1 - P.y0));
    const ox = bx + (bw - (P.x1 - P.x0) * s) / 2, oy = by + (bh - (P.y1 - P.y0) * s) / 2;
    return function (q) { return [ox + (q[0] * P.k - P.x0) * s, oy + (-q[1] - P.y0) * s]; };
  }
  function shapePath(cid, f) {
    return D.countries[cid].shape.map(function (p) {
      return 'M' + p.map(function (q) { const v = f(q); return v[0].toFixed(1) + ' ' + v[1].toFixed(1); }).join('L') + 'Z';
    }).join('');
  }
  const STAMPC = { fr: '#d9e6f7', uk: '#f4d9dc', de: '#f3ead0', ch: '#f6d6d2', us: '#d8def4', es: '#f8e3c8', no: '#d6e2f5', br: '#d6f0dc', be: '#f6efc6' };
  const STAMPI = { fr: '#2b4f94', uk: '#8a2433', de: '#5a4a10', ch: '#a8261c', us: '#2c3a7e', es: '#9a3a12', no: '#1d4a8e', br: '#1e7a40', be: '#6a5410' };
  A.stamp = function (a, c) {
    const f = fit(a.c, 22, 20, 76, 58);
    const pos = D.countries[a.c].cities[a.city] || [0, 0];
    const p = f(pos);
    let perf = '';
    for (let x = 10; x <= 110; x += 6.25) perf += '<circle cx="' + x + '" cy="6" r="2.3"/><circle cx="' + x + '" cy="94" r="2.3"/>';
    for (let y = 12.25; y <= 88; y += 6.25) perf += '<circle cx="8" cy="' + y + '" r="2.3"/><circle cx="112" cy="' + y + '" r="2.3"/>';
    const val = (CM.hash(c.id) % 90 + 10);
    const ink = STAMPI[a.c] || '#2b4f94';
    return '<svg viewBox="0 0 120 100" aria-hidden="true"><rect width="120" height="100" fill="#cdbf9d"/>'
      + '<rect x="8" y="6" width="104" height="88" fill="#fbf4e2"/><g fill="#cdbf9d">' + perf + '</g>'
      + '<rect x="15" y="13" width="90" height="74" fill="' + (STAMPC[a.c] || '#e8eef8') + '" stroke="' + ink + '" stroke-width="1.2"/>'
      + '<path d="' + shapePath(a.c, f) + '" fill="#fffaf0" stroke="' + ink + '" stroke-width=".9" stroke-linejoin="round"/>'
      + '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="5.5" fill="none" stroke="#c63d2c" stroke-width="1" opacity=".6"/>'
      + '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="2.6" fill="#c63d2c" stroke="#fff" stroke-width=".8"/>'
      + '<text x="101" y="22" text-anchor="end" font-family="Alfa Slab One,Georgia,serif" font-size="9" fill="' + ink + '">' + val + '<tspan font-size="5.5"> c</tspan></text>'
      + '<text x="19" y="83" font-family="Courier Prime,monospace" font-weight="700" font-size="6" fill="' + ink + '">' + esc(D.countries[a.c].name.toUpperCase()) + '</text>'
      + '<g fill="none" stroke="#2b2a33" stroke-opacity=".28" stroke-width="1.1"><circle cx="86" cy="64" r="14"/><circle cx="86" cy="64" r="10"/>'
      + '<path d="M40 56q6-4 12 0t12 0 12 0 12 0M40 62q6-4 12 0t12 0 12 0 12 0M40 68q6-4 12 0t12 0 12 0 12 0"/></g>'
      + '</svg>';
  };
  A.flag = function (a) {
    const f = D.countries[a.c].flag || '';
    const ff = fit(a.c, 70, 52, 42, 40);
    return '<svg viewBox="0 0 120 100" preserveAspectRatio="none" aria-hidden="true"><rect width="120" height="100" fill="#20302a"/>'
      + f.replace('<svg ', '<svg x="0" y="0" width="120" height="100" preserveAspectRatio="xMidYMid slice" ').replace(/preserveAspectRatio="[^"]*"\s*(?=preserveAspectRatio)/, '')
      + '<rect width="120" height="100" fill="url(#flw)"/><defs><linearGradient id="flw" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".18"/><stop offset=".25" stop-color="#fff" stop-opacity=".18"/><stop offset=".5" stop-color="#000" stop-opacity=".12"/><stop offset=".75" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></linearGradient></defs>'
      + '<path d="' + shapePath(a.c, ff) + '" fill="rgba(255,255,255,.82)" stroke="#1b1612" stroke-width=".8"/></svg>';
  };

  /* ---------- plaque émaillée des métiers ---------- */
  A.plaque = function (a) {
    const len = a.txt.length;
    return '<div class="art art-plaque"><div class="pl' + (len > 26 ? ' xl' : len > 15 ? ' long' : '') + '" style="--en:' + a.col + '">' + esc(a.txt)
      + '<small>' + (a.star ? '★ depuis ' : 'depuis ') + a.y + '</small></div></div>';
  };
  /* ---------- écusson brodé des passions ---------- */
  const PATCH = ['#c63d2c', '#2f63b0', '#2e9e46', '#d6a24a', '#7b4fc4', '#0d8f8f', '#c9853a', '#b0213f', '#3a3f48'];
  A.patch = function (a, c) {
    const col = PATCH[CM.hash(c.id) % PATCH.length];
    return '<svg viewBox="0 0 120 100" aria-hidden="true"><defs><pattern id="tw" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="4" fill="#2a3a33"/><path d="M0 0v4" stroke="#344a41" stroke-width="2"/></pattern></defs>'
      + '<rect width="120" height="100" fill="url(#tw)"/>'
      + '<circle cx="60" cy="50" r="41" fill="#f1e6c8"/><circle cx="60" cy="50" r="37" fill="' + col + '"/>'
      + '<circle cx="60" cy="50" r="38.8" fill="none" stroke="#fff" stroke-width="1.3" stroke-dasharray="2.6 1.8"/>'
      + '<circle cx="60" cy="50" r="30" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1" stroke-dasharray="1.6 1.6"/>'
      + '<g transform="translate(36 26) scale(2)" fill="#fff8e6" stroke="rgba(0,0,0,.25)" stroke-width=".3">' + CM.iconPath(a.icon) + '</g>'
      + '<ellipse cx="48" cy="30" rx="18" ry="7" fill="#fff" opacity=".14" transform="rotate(-25 48 30)"/></svg>';
  };
  /* ---------- coupure de journal ---------- */
  A.news = function (a) {
    return '<div class="art art-news"><div class="mast"><span>' + (a.war ? 'Édition de guerre' : 'La Gazette de Cyn') + '</span><span>' + a.y + '</span></div>'
      + '<div class="hl">' + esc(a.hl) + '</div><div class="ln"></div><div class="ln"></div><div class="ln s"></div><div class="ln"></div>'
      + '<div class="yr">' + (a.y2 ? a.y + '<br>' + a.y2 : a.y) + '</div></div>';
  };
  /* ---------- grimoire du Fictif ---------- */
  function sigil(r) {
    let s = '<svg viewBox="0 0 120 100" aria-hidden="true" style="position:absolute;inset:0;width:100%;height:100%"><g fill="none" stroke="#d6a24a" stroke-opacity=".38">'
      + '<circle cx="60" cy="50" r="40"/><circle cx="60" cy="50" r="34" stroke-dasharray="2 3"/><circle cx="60" cy="50" r="24" stroke-opacity=".25"/>';
    const n = 5 + Math.floor(r() * 3);
    let d = '';
    for (let i = 0; i <= n; i++) { const t = -Math.PI / 2 + i * 2 * Math.PI * 2 / n; d += (i ? 'L' : 'M') + (60 + Math.cos(t) * 34).toFixed(1) + ' ' + (50 + Math.sin(t) * 34).toFixed(1); }
    s += '<path d="' + d + '"/>';
    for (let i = 0; i < 24; i++) { const t = i / 24 * Math.PI * 2; s += '<path d="M' + (60 + Math.cos(t) * 40).toFixed(1) + ' ' + (50 + Math.sin(t) * 40).toFixed(1) + 'L' + (60 + Math.cos(t) * 43).toFixed(1) + ' ' + (50 + Math.sin(t) * 43).toFixed(1) + '"/>'; }
    return s + '</g><g fill="#d6a24a" fill-opacity=".5">' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(function () { return '<circle cx="' + (8 + r() * 104).toFixed(1) + '" cy="' + (6 + r() * 88).toFixed(1) + '" r="' + (0.4 + r() * 0.9).toFixed(1) + '"/>'; }).join('') + '</g></svg>';
  }
  A.arc = function (a, c) {
    return '<div class="art art-emoji art-arc" style="--glow:' + a.glow + '">' + sigil(CM.rng(c.id)) + '<span class="em"' + (a.rune ? ' style="font-size:24cqw"' : '') + '>' + a.e + '</span></div>';
  };
  /* ---------- paroi de grotte ---------- */
  function caveDeco(r) {
    let s = '<svg viewBox="0 0 120 100" aria-hidden="true" style="position:absolute;inset:0;width:100%;height:100%">';
    s += '<g fill="#7a3a17" fill-opacity=".35">';
    for (let i = 0; i < 18; i++) s += '<circle cx="' + (r() * 120).toFixed(1) + '" cy="' + (r() * 100).toFixed(1) + '" r="' + (0.6 + r() * 1.6).toFixed(1) + '"/>';
    s += '</g><g fill="none" stroke="#6b4423" stroke-opacity=".22" stroke-width="1.4"><path d="M0 ' + (20 + r() * 20).toFixed(0) + 'Q40 ' + (r() * 40).toFixed(0) + ' 120 ' + (30 + r() * 20).toFixed(0) + '"/><path d="M0 ' + (70 + r() * 20).toFixed(0) + 'Q60 ' + (60 + r() * 30).toFixed(0) + ' 120 ' + (80 + r() * 10).toFixed(0) + '"/></g>';
    if (r() < 0.6) {   // une main négative, comme dans les grottes ornées
      const x = 8 + r() * 14, y = 58 + r() * 20;
      s += '<g transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + (-20 + r() * 40).toFixed(0) + ')" fill="#8a2f12" fill-opacity=".28"><ellipse cx="0" cy="0" rx="5" ry="6"/><rect x="-5" y="-15" width="2" height="10" rx="1"/><rect x="-2.2" y="-17" width="2" height="12" rx="1"/><rect x=".6" y="-16" width="2" height="11" rx="1"/><rect x="3.2" y="-13" width="2" height="9" rx="1"/><rect x="4.5" y="-3" width="6" height="2.2" rx="1" transform="rotate(-30)"/></g>';
    }
    return s + '</svg>';
  }
  A.cave = function (a, c) {
    return '<div class="art art-emoji art-cave" style="--och:' + (a.white ? '#fbf8f0' : a.place ? '#3a2412' : '#962f12') + '">' + caveDeco(CM.rng(c.id)) + '<span class="em"' + (a.white ? ' style="mix-blend-mode:normal;text-shadow:0 0 0 #fbf8f0,0 0 6px #fff"' : '') + '>' + a.e + '</span></div>';
  };
  A.totem = function (a) {
    return '<div class="art art-emoji" style="background:repeating-linear-gradient(90deg,rgba(0,0,0,.08) 0 3px,transparent 3px 9px),linear-gradient(90deg,#5e3a1c,#8a5a2e 30%,#7a4c25 60%,#4e3016)">'
      + '<span class="em" style="color:transparent;text-shadow:1px 1px 0 rgba(255,220,170,.35),0 0 0 #2a170a;font-size:34cqw">' + a.e + '</span></div>';
  };
  A.strata = function (a) {
    const cols = ['#e8d2a6', '#cfae7a', a.col, '#a07446', '#7a5634', '#5a3e26'];
    let s = '<svg viewBox="0 0 120 100" aria-hidden="true">';
    let y = 0;
    cols.forEach(function (col, i) {
      const h = i === 2 ? 30 : 14;
      s += '<path d="M0 ' + y + 'Q30 ' + (y + 4) + ' 60 ' + y + 'T120 ' + y + 'V' + (y + h + 4) + 'H0Z" fill="' + col + '"/>';
      y += h;
    });
    const roman = ['I', 'II', 'III', 'IV', 'V', 'VI'][a.i] || '';
    return s + '<text x="60" y="62" text-anchor="middle" font-family="Alfa Slab One,Georgia,serif" font-size="30" fill="#fff8e6" stroke="#3b2412" stroke-width="1.2" paint-order="stroke">' + roman + '</text>'
      + '<g fill="#3b2412" fill-opacity=".55"><path d="M14 86l6-8 3 6z"/><circle cx="98" cy="22" r="3"/><path d="M90 84q4-6 8 0t8 0" fill="none" stroke="#3b2412" stroke-opacity=".5"/></g></svg>';
  };
  /* ---------- médaille des succès ---------- */
  const MET = { bronze: ['#f0b47a', '#9a5a26'], silver: ['#ffffff', '#8c99a8'], gold: ['#fff0a0', '#c48a0e'], platinum: ['#f4fbff', '#7fa8c0'], special: ['#b8ffb0', '#2e9e46'], legend: ['#ffe3a0', '#c63d2c'] };
  const RIB = { bronze: ['#2f63b0', '#c63d2c'], silver: ['#2f63b0', '#ffffff'], gold: ['#c63d2c', '#ffd86a'], platinum: ['#1c2420', '#9fd4ff'], special: ['#2e9e46', '#74e600'], legend: ['#7b4fc4', '#ffd86a'] };
  A.medal = function (a, c) {
    const m = MET[a.tier] || MET.bronze, rb = RIB[a.tier] || RIB.bronze, id = 'md' + CM.hash(c.id);
    return '<svg viewBox="0 0 120 100" aria-hidden="true"><rect width="120" height="100" fill="#284a3e"/>'
      + '<g opacity=".18" fill="#fff"><circle cx="20" cy="18" r="1"/><circle cx="100" cy="30" r="1.3"/><circle cx="14" cy="80" r="1.1"/><circle cx="106" cy="86" r="1"/></g>'
      + '<path d="M46 0L60 44L74 0Z" fill="' + rb[0] + '"/><path d="M53 0L60 22L67 0Z" fill="' + rb[1] + '"/>'
      + '<defs><radialGradient id="' + id + '" cx=".35" cy=".3"><stop offset="0" stop-color="' + m[0] + '"/><stop offset="1" stop-color="' + m[1] + '"/></radialGradient></defs>'
      + '<circle cx="60" cy="60" r="31" fill="' + m[1] + '"/><circle cx="60" cy="60" r="28" fill="url(#' + id + ')"/>'
      + '<circle cx="60" cy="60" r="23" fill="none" stroke="' + m[1] + '" stroke-width="1.2" stroke-dasharray="2 2"/>'
      + '<g transform="translate(45 45) scale(1.25)" fill="' + m[1] + '">' + CM.iconPath(a.icon) + '</g></svg>';
  };
  /* ---------- fenêtre de thème (avec un petit arbre de Cyngenetic) ---------- */
  A.theme = function (a, c) {
    const t = CM.THEMES[a.s] || CM.THEMES.aqua, id = 'th' + CM.hash(c.id);
    return '<svg viewBox="0 0 120 100" aria-hidden="true"><rect width="120" height="100" fill="#22312b"/>'
      + '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + t[0] + '"/><stop offset="1" stop-color="' + t[1] + '"/></linearGradient></defs>'
      + '<rect x="9" y="9" width="102" height="82" rx="5" fill="url(#' + id + ')" stroke="rgba(0,0,0,.5)"/>'
      + '<rect x="9" y="9" width="102" height="12" rx="5" fill="' + t[4] + '" opacity=".85"/><g fill="#fff" opacity=".85"><circle cx="17" cy="15" r="2"/><circle cx="24" cy="15" r="2"/><circle cx="31" cy="15" r="2"/></g>'
      + '<g stroke="' + t[4] + '" stroke-width="1.6" fill="none"><path d="M60 42V52M38 52H82M38 52V60M82 52V60M60 52V60"/></g>'
      + '<g fill="' + t[3] + '" stroke="' + t[4] + '" stroke-width="1.4"><circle cx="60" cy="36" r="8"/><circle cx="38" cy="68" r="7"/><circle cx="60" cy="68" r="7"/><circle cx="82" cy="68" r="7"/></g>'
      + '<circle cx="60" cy="36" r="3" fill="' + t[2] + '"/><circle cx="60" cy="68" r="2.6" fill="' + t[2] + '"/>'
      + '<rect x="9" y="80" width="102" height="11" rx="0" fill="' + t[2] + '" opacity=".35"/></svg>';
  };
  /* ---------- cadre de portrait (les ombres viennent de Cyngenetic) ---------- */
  const ANIMFR = { braise: 'conic-gradient(#ff3d00,#ffb300,#ff6a00,#ffd54f,#ff3d00)', arcenciel: 'conic-gradient(#ff4d4d,#ffb84d,#fff04d,#4dff88,#4dc3ff,#b84dff,#ff4d4d)', cosmos: 'conic-gradient(#1a0b3a,#5a2bb8,#0b0620,#2b6fd8,#1a0b3a)', cyn: 'conic-gradient(#74e600,#00a8ff,#d8ff9a,#0074dc,#74e600)', celeste: 'conic-gradient(#fff6c8,#ffd24a,#fffbe8,#d9a21b,#fff6c8)' };
  A.frame = function (a) {
    const ring = a.sh ? 'box-shadow:' + a.sh : 'box-shadow:0 0 0 6px transparent;outline:5px solid transparent;background-clip:padding-box';
    const anim = !a.sh ? '<div style="position:absolute;width:56cqw;height:56cqw;border-radius:50%;background:' + (ANIMFR[a.id] || ANIMFR.cyn) + ';filter:blur(.3px)"></div>' : '';
    return '<div class="art art-frame">' + anim + '<div class="bub" style="position:relative;' + ring + '"><svg viewBox="0 0 24 24">' + CM.iconPath('user') + '</svg></div></div>';
  };
  A.title = function (a) {
    let leaves = '';
    for (let i = 0; i < 9; i++) {
      const t = Math.PI * (0.62 + i * 0.07);
      [1, -1].forEach(function (sd) {
        const x = 60 + sd * Math.cos(t) * -40, y = 54 - Math.sin(t) * 40 * -1 + 0;
        leaves += '<ellipse cx="' + x.toFixed(1) + '" cy="' + (100 - y).toFixed(1) + '" rx="5" ry="2.2" transform="rotate(' + (sd * (i * 9 - 50)).toFixed(0) + ' ' + x.toFixed(1) + ' ' + (100 - y).toFixed(1) + ')"/>';
      });
    }
    return '<div class="art art-title"><svg viewBox="0 0 120 100" aria-hidden="true" style="position:absolute;inset:0;width:100%;height:100%"><g fill="#d6a24a" opacity=".85">' + leaves + '</g></svg><span style="position:relative;max-width:70%">' + esc(a.txt) + '</span></div>';
  };
  A.codex = function (a, c) {
    return '<div class="art art-codex"><span class="dc">' + esc(a.letter) + '</span>' + esc(c.text.slice(0, 150)) + '…<span class="em">' + a.e + '</span></div>';
  };

  A.render = function (c) {
    const f = A[c.art.t];
    return f ? f(c.art, c) : '';
  };

  /* ---------- la carte ---------- */
  const GEM = [
    '<circle cx="12" cy="12" r="8" fill="#c9d0ca" stroke="#fff" stroke-width="1.8"/><circle cx="9.5" cy="9.5" r="2.4" fill="#fff" opacity=".7"/>',
    '<path d="M12 2.5 21 12l-9 9.5L3 12z" fill="#5fd13a" stroke="#fff" stroke-width="1.8"/><path d="M12 5l4 7h-8z" fill="#fff" opacity=".35"/>',
    '<path d="M12 2.5l8.2 4.75v9.5L12 21.5l-8.2-4.75v-9.5z" fill="#3aa0ff" stroke="#fff" stroke-width="1.8"/><path d="M12 5.5l5.5 3.2L12 12 6.5 8.7z" fill="#fff" opacity=".35"/>',
    '<path d="M12 1.5l2.6 7.9 7.9 2.6-7.9 2.6L12 22.5l-2.6-7.9L1.5 12l7.9-2.6z" fill="#ff4f6e" stroke="#fff" stroke-width="1.6"/>',
    '<path d="m12 1.8 3 6.4 7 .8-5.2 4.7 1.5 6.9L12 17l-6.3 3.6 1.5-6.9L2 9l7-.8z" fill="#ffc21a" stroke="#fff" stroke-width="1.6"/>',
    '<circle cx="12" cy="12" r="10" fill="#0a5a6a" stroke="#fff" stroke-width="1.6"/><path d="M8 4c0 5 8 6 8 16M16 4c0 5-8 6-8 16" fill="none" stroke="#74e600" stroke-width="2"/><path d="M9 8h6M9 12h6M9 16h6" stroke="#00c8ff" stroke-width="1.4"/>'
  ];
  A.gem = function (r) { return '<svg class="cGem" viewBox="0 0 24 24" aria-hidden="true">' + GEM[CM.clamp(r, 0, 5)] + '</svg>'; };
  const FINCLS = ['', 'f-holo', 'f-gold', 'f-helix'];
  // o : { fin, lv, isNew, count }
  A.cardHTML = function (c, o) {
    o = o || {};
    const al = CM.album(c.album);
    const nl = c.name.length;
    const fin = o.fin || 0, lv = o.lv || 1;
    let stars = '';
    for (let i = 1; i < lv; i++) stars += '<i></i>';
    return '<div class="card r' + c.r + ' ' + FINCLS[fin] + '" data-id="' + esc(c.id) + '" style="--fc:' + al.color + '">'
      + '<div class="cIn"><div class="cHead"><span class="cFam">' + CM.icon(al.icon) + '</span><span class="cName' + (nl > 22 ? ' xl' : nl > 13 ? ' long' : '') + '">' + esc(c.name) + '</span>' + A.gem(c.r) + '</div>'
      + '<div class="cArt">' + A.render(c) + '</div>'
      + '<div class="cMeta"><span>' + esc(CM.set(c.set).name) + '</span><span>' + c.no + '</span></div>'
      + '<div class="cText">' + esc(c.text) + '</div>'
      + '<div class="cStats"><b class="sF"><i>F</i>' + CM.statOf(c, 0, lv, fin) + '</b><b class="sE"><i>E</i>' + CM.statOf(c, 1, lv, fin) + '</b><b class="sA"><i>A</i>' + CM.statOf(c, 2, lv, fin) + '</b></div>'
      + (stars ? '<div class="cLv">' + stars + '</div>' : '')
      + '</div>'
      + (o.isNew ? '<div class="cNew">Nouveau</div>' : '')
      + (fin ? '<div class="cFin ' + (fin === 2 ? 'gold' : fin === 3 ? 'helix' : '') + '">' + CM.FIN[fin].name + '</div>' : '')
      + '<div class="cFoil"></div></div>';
  };
  A.card = function (c, o) {
    const t = document.createElement('div');
    t.innerHTML = A.cardHTML(c, o);
    return t.firstChild;
  };
  A.slotHTML = function (c) {
    return '<div class="slot r' + c.r + '" data-id="' + esc(c.id) + '"><b>?</b><span>' + c.no + '</span><em>' + esc(CM.rar(c.r).name) + '</em></div>';
  };

  /* ---------- dos de carte ---------- */
  CM.BACKS = [
    { id: 'cyn', name: 'Sous-main', lv: 1 }, { id: 'registre', name: 'Fiche bristol', lv: 3 }, { id: 'herbier', name: 'Herbier', lv: 8 },
    { id: 'grotte', name: 'Grotte ornée', lv: 15 }, { id: 'grimoire', name: 'Grimoire', lv: 25 }, { id: 'aero', name: 'Aero', lv: 40 },
    { id: 'or', name: 'Or céleste', lv: 60 }, { id: 'helice', name: 'Hélice', lv: 100 }
  ];
  A.backHTML = function (id) {
    id = id || 'cyn';
    const logo = '<g transform="translate(36 52) scale(.75)">' + CM.logo(64).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '') + '</g>';
    let bg = '', deco = '', txt = '#f3e3b0';
    if (id === 'cyn') { bg = '<rect width="120" height="168" fill="#123d30"/><rect width="120" height="168" fill="url(#bkp)"/>'; deco = '<defs><pattern id="bkp" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M0 6h12M6 0v12" stroke="#1b4c3d" stroke-width=".6"/></pattern></defs>'; }
    else if (id === 'registre') { bg = '<rect width="120" height="168" fill="#f3ecd6"/>' + Array.from({ length: 16 }, function (_, i) { return '<path d="M0 ' + (20 + i * 9.5) + 'H120" stroke="#a9c9e8" stroke-width=".7"/>'; }).join('') + '<path d="M0 18H120" stroke="#e0695c" stroke-width="1.2"/>'; txt = '#1c2420'; }
    else if (id === 'herbier') { bg = '<rect width="120" height="168" fill="#efe3c4"/>'; deco = '<g fill="none" stroke="#5f7a3a" stroke-width="1.4"><path d="M60 150Q58 110 62 30"/>' + [0, 1, 2, 3, 4, 5].map(function (i) { const y = 130 - i * 17; return '<path d="M61 ' + y + 'q-22 -8 -30 -2q14 10 30 2zM61 ' + (y - 8) + 'q22 -8 30 -2q-14 10 -30 2z" fill="#8fae5a" fill-opacity=".35"/>'; }).join('') + '</g><rect x="40" y="140" width="40" height="10" fill="#f6efd9" opacity=".9" transform="rotate(-4 60 145)"/>'; txt = '#3b2a14'; }
    else if (id === 'grotte') { bg = '<rect width="120" height="168" fill="#c9a06c"/>'; deco = '<g fill="#8a2f12" fill-opacity=".4"><circle cx="20" cy="30" r="2"/><circle cx="96" cy="140" r="2.5"/><circle cx="30" cy="140" r="1.6"/></g><g fill="#8a2f12" fill-opacity=".3" transform="translate(88 34) rotate(18)"><ellipse rx="7" ry="8"/><rect x="-7" y="-20" width="3" height="13" rx="1.5"/><rect x="-3" y="-23" width="3" height="16" rx="1.5"/><rect x="1" y="-21" width="3" height="14" rx="1.5"/><rect x="5" y="-17" width="3" height="11" rx="1.5"/></g>'; txt = '#4a2410'; }
    else if (id === 'grimoire') { bg = '<rect width="120" height="168" fill="#151a2b"/>'; deco = '<g fill="none" stroke="#d6a24a" stroke-opacity=".5"><circle cx="60" cy="84" r="46"/><circle cx="60" cy="84" r="40" stroke-dasharray="2 3"/><path d="M60 38L100 107H20Z"/><path d="M60 130L20 61H100Z"/></g>'; }
    else if (id === 'aero') { bg = '<defs><linearGradient id="bka" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfeaff"/><stop offset=".6" stop-color="#3aa8f0"/><stop offset="1" stop-color="#0a6fc4"/></linearGradient></defs><rect width="120" height="168" fill="url(#bka)"/>'; deco = '<path d="M-10 150Q40 120 130 140V170H-10Z" fill="#6fd12a"/><path d="M-10 156Q50 134 130 150" stroke="#c9ff8a" stroke-width="2" fill="none" opacity=".7"/><g fill="#fff" fill-opacity=".35" stroke="#fff" stroke-opacity=".7"><circle cx="20" cy="30" r="9"/><circle cx="98" cy="46" r="6"/><circle cx="84" cy="22" r="4"/><circle cx="28" cy="120" r="5"/></g>'; txt = '#06314f'; }
    else if (id === 'or') { bg = '<defs><linearGradient id="bko" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6c4"/><stop offset=".35" stop-color="#d9a21b"/><stop offset=".55" stop-color="#fff1a6"/><stop offset="1" stop-color="#a87406"/></linearGradient></defs><rect width="120" height="168" fill="url(#bko)"/>'; txt = '#4a3000'; }
    else if (id === 'helice') { bg = '<defs><linearGradient id="bkh" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0a5a3a"/><stop offset=".5" stop-color="#0a4a8a"/><stop offset="1" stop-color="#0a5a3a"/></linearGradient></defs><rect width="120" height="168" fill="url(#bkh)"/>'; deco = '<g fill="none" stroke-width="2.5"><path d="M20 0C20 30 100 50 100 84S20 138 20 168" stroke="#74e600"/><path d="M100 0C100 30 20 50 20 84S100 138 100 168" stroke="#00a8ff"/></g>'; }
    return '<div class="back"><svg viewBox="0 0 120 168" preserveAspectRatio="none" aria-hidden="true">' + bg + deco
      + '<rect x="6" y="6" width="108" height="156" rx="7" fill="none" stroke="' + (id === 'registre' || id === 'aero' ? '#1c2420' : '#d6a24a') + '" stroke-width="1.6" stroke-opacity=".8"/>'
      + '<rect x="10" y="10" width="100" height="148" rx="5" fill="none" stroke="' + (id === 'registre' || id === 'aero' ? '#1c2420' : '#d6a24a') + '" stroke-width=".6" stroke-opacity=".6"/>'
      + logo
      + '<text x="60" y="122" text-anchor="middle" font-family="Rubik,sans-serif" font-weight="800" font-size="10.5" fill="' + txt + '">Cyngenetic</text>'
      + '<text x="60" y="134" text-anchor="middle" font-family="Alfa Slab One,Georgia,serif" font-size="8" letter-spacing="2.4" fill="' + txt + '" opacity=".8">MASTER</text></svg></div>';
  };

  /* ---------- enveloppe ---------- */
  A.envHTML = function (type, count, extra) {
    const P = CM.PACKS[type];
    return '<div class="env ' + (extra || '') + '" style="--pc:' + P.color + '" data-type="' + type + '"><div class="body"></div><div class="band"></div>'
      + '<div class="lbl"><i>Archives du Grand Arbre</i><b>' + esc(P.short) + '</b><span>' + P.size + ' cartes</span></div>'
      + '<div class="flap"></div><div class="seal">' + CM.logo(40, '#7a1a0f').replace('width="40" height="40"', '') + '</div>'
      + '<div class="stampT">' + (type === 'master' || type === 'helice' ? 'PRÉCIEUX' : 'CONFIDENTIEL') + '</div>'
      + (count != null ? '<div class="cnt">×' + count + '</div>' : '') + '</div>';
  };
  // petite icône d'enveloppe pour la barre du haut
  A.envMini = function (col) {
    return '<svg viewBox="0 0 22 16" aria-hidden="true"><rect x="1" y="1" width="20" height="14" rx="1.5" fill="#c9a06c" stroke="#8a6238"/><path d="M1 2l10 7 10-7" fill="none" stroke="#8a6238"/><circle cx="11" cy="8.6" r="2.6" fill="' + (col || '#c63d2c') + '"/></svg>';
  };
})(window.CM);
