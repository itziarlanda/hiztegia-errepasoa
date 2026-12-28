/* Hiztegia A2.1 / A2.2 — jolasak (euskara → gaztelania). Backend gabe: dena nabigatzailean.
   Fitxategi honek: datuak, estatistikak, txandak, pantailak. Jolasak: games.js eta games3d.js */
'use strict';

/* ================= helpers ================= */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const rand = n => Math.floor(Math.random() * n);
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fit = t => t.length > 30 ? 'xs' : t.length > 17 ? 'sm' : '';
const el = (cls, html = '', tag = 'div') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const LS = {
  get(k, d) { try { const v = localStorage.getItem('hz_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('hz_' + k, JSON.stringify(v)); } catch (e) { } }
};
const app = $('#app'), shell = $('#shell');

/* ================= words ================= */
const LEVELS = { 'A2.1': UNITS, 'A2.2': UNITS_A22 };
let LV = LEVELS[LS.get('lv', 'A2.1')] ? LS.get('lv', 'A2.1') : 'A2.1';
let CUR = LEVELS[LV], ALL = [];
const selKey = () => LV === 'A2.1' ? 'sel' : 'sel_' + LV;
let selUnits;
function setLevel(lv) {
  LV = lv; CUR = LEVELS[lv]; LS.set('lv', lv);
  ALL = []; CUR.forEach(u => u.words.forEach(([eu, es]) => ALL.push({ eu, es, u: u.n, k: eu.toLowerCase() })));
  selUnits = new Set(LS.get(selKey(), CUR.map(u => u.n)));
  document.title = 'Hiztegia ' + lv + ' · Jolasak';
}
const senseCache = new Map();
function senses(w) {
  if (senseCache.has(w)) return senseCache.get(w);
  const s = w.es.toLowerCase().replace(/\([^)]*\)/g, '').split(/[,;/]/).map(x => x.trim()).filter(x => x && !/^-\w*$/.test(x));
  senseCache.set(w, s); return s;
}
function clash(a, b) {
  if (a === b || a.k === b.k || a.es === b.es) return true;
  const sb = senses(b); return senses(a).some(s => sb.includes(s));
}
const isVerb = w => /(ar|er|ir)(se)?$/.test((senses(w)[0] || '').replace(/\s.*$/, ''));

setLevel(LV);
function getPool() {
  const seen = new Set(), out = [];
  for (const w of ALL) if (selUnits.has(w.u) && !seen.has(w.k)) { seen.add(w.k); out.push(w); }
  return out;
}

/* per-word stats: {k: [correct, wrong]} */
const ST = LS.get('st', {});
const stat = w => ST[w.k] || [0, 0];
function mark(w, ok) { const s = stat(w); ok ? s[0]++ : s[1]++; ST[w.k] = s; LS.set('st', ST); }
const level = w => { const [c, x] = stat(w); if (!c && !x) return 0; if (c >= 3 && c >= x * 2 + 1) return 2; if (x > c) return -1; return 1; };
const unitMastery = u => u.words.reduce((a, [eu]) => a + (level({ k: eu.toLowerCase() }) === 2 ? 1 : 0), 0) / u.words.length;

/* ================= fx helpers (DOM) ================= */
function appXY(x, y) { const r = app.getBoundingClientRect(); return { x: x - r.left, y: y - r.top }; }
function evXY(e) { if (e && e.clientX != null) return { x: e.clientX, y: e.clientY }; const r = app.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
function elXY(n) { const r = n.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
const PRAISE = ['Bikain!', 'Oso ondo!', 'Primeran!', 'Zuzen!', 'Ederki!', 'Hori da!', 'Zoragarri!'];
function praise(x, y, txt) {
  const r = app.getBoundingClientRect(), p = appXY(x, y);
  const f = el('praise', txt || PRAISE[rand(PRAISE.length)]);
  f.style.left = clamp(p.x, 90, r.width - 90) + 'px'; f.style.top = clamp(p.y - 30, 120, r.height - 80) + 'px';
  app.appendChild(f); setTimeout(() => f.remove(), 1100);
}
function toast(t) { const d = el('toast', t); app.appendChild(d); setTimeout(() => d.remove(), 2400); }
function plaque(word, label = 'Euskaraz', cls = '') {
  return `<div class="plq ${cls}"><span class="plq-k">${label}</span><span class="plq-w ${word.length > 22 ? 'xs' : word.length > 14 ? 'sm' : ''}">${esc(word)}</span></div>`;
}

/* ================= run engine ================= */
const Run = {
  pool: [], recent: [],
  pickWeight(w) { const [c, x] = stat(w); return Math.max(.35, 1 + x * 1.6 - c * .35); },
  words(n, filter) {
    let cand = this.pool.filter(w => !filter || filter(w));
    if (cand.length < n) cand = ALL.filter(w => !filter || filter(w));
    const rec = new Set(this.recent), fresh = cand.filter(w => !rec.has(w.k));
    if (fresh.length >= n * 2) cand = fresh;
    const out = []; let guard = 0;
    while (out.length < n && cand.length && guard++ < 400) {
      let tot = 0; for (const w of cand) tot += this.pickWeight(w);
      let r = Math.random() * tot, pick = cand[cand.length - 1];
      for (const w of cand) { r -= this.pickWeight(w); if (r <= 0) { pick = w; break; } }
      cand = cand.filter(w => w !== pick);
      if (!out.some(o => clash(o, pick))) out.push(pick);
    }
    out.forEach(w => { this.recent.push(w.k); if (this.recent.length > Math.min(14, this.pool.length / 2)) this.recent.shift(); });
    return out;
  },
  distractors(w, n) {
    const verb = isVerb(w);
    const score = x => Math.random() + (isVerb(x) === verb ? .9 : 0) + (Math.abs(x.es.length - w.es.length) < 8 ? .3 : 0);
    const out = [];
    const take = src => {
      const list = src.filter(x => !clash(x, w)).map(x => [score(x), x]).sort((a, b) => b[0] - a[0]);
      for (const [, x] of list) { if (out.length >= n) break; if (!out.some(o => clash(o, x))) out.push(x); }
    };
    take(this.pool); if (out.length < n) take(ALL);
    return out;
  },
  options(w, n) { return shuffle([w, ...this.distractors(w, n - 1)]); },
  available() { return this.games.filter(g => GAMES[g] && (!GAMES[g].three || (typeof T3 !== 'undefined' && T3.ok()))); },

  start(games, rounds, pool) {
    Snd.init();
    this.pool = pool || getPool(); this.customPool = pool || null;
    if (this.pool.length < 8) { toast('Aukeratu unitate bat gutxienez · Elige al menos una unidad'); return; }
    Object.assign(this, { games, round: 0, nOk: 0, nBad: 0, missed: new Map(), recent: [], last: null, ctx: null });
    if (typeof T3 !== 'undefined') T3.preload();
    renderPlay(); this.next();
  },
  next() {
    if (this.ctx) this.ctx.kill();
    this.round++;
    const av = this.available();
    let g = av[rand(av.length)];
    if (av.length > 1) while (g === this.last) g = av[rand(av.length)];
    const first = g !== this.lastShown; this.last = g;
    const stage = $('#stage'); if (!stage) return; stage.innerHTML = '';
    setHud(GAMES[g]);
    splash(g, 1150, () => {
      if (!$('#stage')) return;
      this.ctx = makeCtx(); GAMES[g].play($('#stage'), this.ctx);
    });
    this.lastShown = g;
  },
  good(w, x, y) {
    this.nOk++; mark(w, true);
    Snd.ok(); praise(x, y); FX.burst(x, y); flash('ok');
  },
  bad(w, x, y, strong = true) {
    this.nBad++; mark(w, false); this.missed.set(w.k, w);
    Snd.bad(); buzz(strong ? 120 : 40); flash('bad'); if (strong) shake($('#stage'), .8);
  },
  assisted(w, x, y) {
    this.nBad++; mark(w, false); this.missed.set(w.k, w);
    Snd.drop(); FX.sparkle(x, y, 10);
  },
  quit() { if (this.ctx) this.ctx.kill(); this.ctx = null; Snd.swish(); if (this.nOk + this.nBad > 0) renderResult(); else renderHome(); },
};

function makeCtx() {
  const timers = [], stops = []; let alive = true, finished = false;
  const c = {
    get alive() { return alive && !finished; },
    get dead() { return !alive; },
    after(ms, fn) { const t = setTimeout(() => { if (alive) fn(); }, ms); timers.push(t); return t; },
    loop(fn) {
      let last = performance.now(), id;
      const f = now => { if (!alive) return; const dt = Math.min(.05, (now - last) / 1000); last = now; if (fn(dt, now) !== false) id = requestAnimationFrame(f); };
      id = requestAnimationFrame(f); stops.push(() => cancelAnimationFrame(id));
    },
    onKill(fn) { stops.push(fn); },
    words: (n, f) => Run.words(n, f),
    options: (w, n) => Run.options(w, n),
    distractors: (w, n) => Run.distractors(w, n),
    good(w, x, y) { if (!c.alive) return; Run.good(w, x, y); },
    bad(w, x, y, strong = true) { if (!c.alive) return; Run.bad(w, x, y, strong); },
    assisted(w, x, y) { if (!c.alive) return; Run.assisted(w, x, y); },
    reveal(w) {
      const st = $('#stage'); if (!st) return; const old = $('.reveal', st); if (old) old.remove();
      st.appendChild(el('reveal', `<div class="rv-x">${ICON.cross}Oker! · <i>Has fallado</i></div><div class="rv-k">Erantzun zuzena · <i>La respuesta correcta es</i></div><div class="rv-w"><b>${esc(w.eu)}</b><span>${esc(w.es)}</span></div>`));
    },
    unreveal() { const r = $('#stage .reveal'); if (r) { r.classList.add('out'); setTimeout(() => r.remove(), 250); } },
    finish(delay = 700) { if (finished) return; finished = true; setTimeout(() => { if (alive) Run.next(); }, delay); },
    kill() { alive = false; timers.forEach(clearTimeout); stops.forEach(f => { try { f(); } catch (e) { console.error(e); } }); }
  };
  return c;
}

function splash(key, ms, cb) {
  const g = GAMES[key], play = $('#play');
  const s = el('splash', `<div class="sp-rays"></div><div class="sp-card"><div class="sp-icon">${GICON[key] ? GICON[key]() : ''}</div>
    <div class="sp-name">${g.name}</div><div class="sp-eu">${g.eu}</div><div class="sp-es">${g.es}</div><div class="sp-bar"><i style="animation-duration:${ms}ms"></i></div></div>`);
  s.style.setProperty('--gc', g.color); s.style.setProperty('--gc2', g.color2 || shade(g.color, -.35));
  play.appendChild(s); Snd.whoosh();
  let gone = false; const go = () => { if (gone) return; gone = true; clearTimeout(t); cb(); s.classList.add('out'); setTimeout(() => s.remove(), 420); };
  s.addEventListener('pointerdown', go); const t = setTimeout(go, ms);
}
function flash(k) { const p = $('#play'); if (!p) return; p.classList.remove('flash-ok', 'flash-bad'); void p.offsetWidth; p.classList.add('flash-' + k); }

/* tap handler helper — fast on touch */
function onTap(node, fn) { node.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); fn(e); }); }

/* ================= GAMES registry (games.js, games3d.js) ================= */
const GAMES = {};
const GAME_ORDER = ['arrantza', 'puxikak', 'espazioa', 'satorrak', 'lasterketa', 'igela', 'lotu', 'memoria', 'egia', 'opariak', 'letrak'];

/* ================= SCREENS ================= */
function sndIcon() { const b = $('#sndg'); if (b) { b.innerHTML = Snd.on ? ICON.sndOn : ICON.sndOff; b.classList.toggle('off', !Snd.on); } }
function initSndBtn() {
  const b = $('#sndg');
  b.addEventListener('pointerdown', e => e.stopPropagation());
  b.onclick = e => { e.stopPropagation(); Snd.setOn(!Snd.on); sndIcon(); Snd.tap(); squish(b); };
  sndIcon();
}

function renderHome() {
  if (Run.ctx) { Run.ctx.kill(); Run.ctx = null; }
  shell.dataset.mode = 'home';
  const pool = getPool();
  const sel = [...selUnits].sort((a, b) => a - b);
  const maxSel = Math.max(0, ...sel), contiguous = sel.length === maxSel;
  const lvKeys = Object.keys(LEVELS), li = lvKeys.indexOf(LV);
  const tileCols = ['#ff5c7a', '#ffb02e', '#ffd34d', '#2ed3a0', '#43c0f6', '#7b6cff', '#c35cff', '#ff7ab8'];
  app.innerHTML = `<div class="screen home">
    <header class="brand">
      <div class="floaters">
        <i class="fl f1">${ART.balloon('#ff5c7a')}</i><i class="fl f2">${ART.fish('#ffb02e', '#ffe0a3', true)}</i>
        <i class="fl f3">${ICON.star}</i><i class="fl f4">${ART.balloon('#43c0f6')}</i><i class="fl f5">${ICON.star}</i>
      </div>
      <div class="logo">${[...'HIZTEGIA'].map((ch, i) => `<span class="lt" style="--c:${tileCols[i]};--d:${i * .11}s;--r:${[-6, 4, -3, 5, -5, 3, -4, 6][i]}deg">${ch}</span>`).join('')}</div>
      <div class="lvbadge">${LV}</div>
      <p class="tagline">Jolastu eta ikasi hiztegia · <em>Juega y aprende el vocabulario</em></p>
    </header>

    <section class="panel">
      <div class="ph"><span class="ph-ic" style="--ic:#7b6cff">${ICON.grad}</span><h2>Maila<small>Elige el nivel</small></h2></div>
      <div class="seg" style="--i:${li};--n:${lvKeys.length}"><i class="seg-ind"></i>${lvKeys.map(l => `<button class="${l === LV ? 'on' : ''}" data-lv="${l}">${l}<small>${LEVELS[l].reduce((a, u) => a + u.words.length, 0)} hitz</small></button>`).join('')}</div>
    </section>

    <section class="panel">
      <div class="ph"><span class="ph-ic" style="--ic:#ff8a3d">${ICON.layers}</span><h2>Unitateak<small>¿Qué unidades quieres repasar?</small></h2><span class="count"><b>${pool.length}</b> hitz</span></div>
      <div class="units">${CUR.map(u => { const m = unitMastery(u); return `<button class="ut ${selUnits.has(u.n) ? 'on' : ''}" data-u="${u.n}" aria-label="${u.n}. ${esc(u.title)}">
        <svg class="ring" viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.5" class="rb"/>${m > 0 ? `<circle cx="18" cy="18" r="15.5" class="rf" stroke-dasharray="${(m * 97.4).toFixed(1)} 97.4"/>` : ''}</svg><span>${u.n}</span></button>`; }).join('')}</div>
      <div class="unames">${!sel.length ? '<i>Ez dago unitaterik aukeratuta · No hay unidades seleccionadas</i>' : contiguous && sel.length > 2 ? `<b>1.</b> ${esc(CUR[0].title)} <span class="arr">→</span> <b>${maxSel}.</b> ${esc(CUR[maxSel - 1].title)}` : sel.map(n => `<b>${n}.</b> ${esc(CUR[n - 1].title)}`).join(' · ')}</div>
      <div class="row"><button class="pill" data-act="all">${ICON.check} Denak</button><button class="pill" data-act="none">${ICON.cross} Garbitu</button></div>
    </section>

    <button class="cta" id="go"><span class="cta-ic">${ICON.play}</span><span class="cta-t">HASI<small>Empezar · jolasak ausaz · juegos al azar</small></span><i class="shine"></i></button>
    <div class="duo">
      <button class="tile2" id="dict"><span class="t2-ic" style="--ic:#2ed3a0">${ICON.book}</span><b>Hiztegia</b><small>Ver todas las palabras</small></button>
      <button class="tile2" id="fcs"><span class="t2-ic" style="--ic:#ff5c9a">${ICON.cards}</span><b>Txartelak</b><small>Tarjetas para estudiar</small></button>
    </div>
    <footer class="foot"><span>${ALL.length} hitz · ${CUR.length} unitate · Euskara → Gaztelania</span>
      <button class="mus ${Snd.music ? 'on' : ''}" id="mus">${ICON.music}<span>Musika</span></button></footer>
  </div>`;
  const save = () => { LS.set(selKey(), [...selUnits]); refreshUnits(); };
  $$('.seg button').forEach(b => b.onclick = () => {
    if (b.dataset.lv === LV) return;
    setLevel(b.dataset.lv); Snd.init(); Snd.drop();
    const seg = $('.seg'); seg.style.setProperty('--i', lvKeys.indexOf(LV)); $$('.seg button').forEach(x => x.classList.toggle('on', x === b));
    setTimeout(renderHome, 260);
  });
  $$('.ut').forEach(b => b.onclick = () => { const n = +b.dataset.u; selUnits.has(n) ? selUnits.delete(n) : selUnits.add(n); Snd.init(); selUnits.has(n) ? Snd.drop() : Snd.tap(); b.classList.toggle('on', selUnits.has(n)); squish(b); save(); });
  $$('.pill').forEach(b => b.onclick = () => {
    const a = b.dataset.act; Snd.init(); Snd.tap();
    selUnits = a === 'all' ? new Set(CUR.map(u => u.n)) : new Set();
    $$('.ut').forEach(x => x.classList.toggle('on', selUnits.has(+x.dataset.u)));
    save();
  });
  $('#go').onclick = e => { const p = evXY(e); FX.sparkle(p.x, p.y, 10); Run.start(GAME_ORDER); };
  $('#dict').onclick = () => { Snd.init(); Snd.tap(); renderDict(); };
  $('#fcs').onclick = () => { Snd.init(); Snd.tap(); renderCards(); };
  $('#mus').onclick = () => { Snd.setMusic(!Snd.music); $('#mus').classList.toggle('on', Snd.music); Snd.tap(); };
  const sc = $('.screen'); sc.scrollTop = renderHome.scroll || 0; sc.onscroll = () => { renderHome.scroll = sc.scrollTop; };
  function refreshUnits() {
    const sel2 = [...selUnits].sort((a, b) => a - b), mx = Math.max(0, ...sel2), ct = sel2.length === mx;
    $('.count b').textContent = getPool().length;
    $('.unames').innerHTML = !sel2.length ? '<i>Ez dago unitaterik aukeratuta · No hay unidades seleccionadas</i>' : ct && sel2.length > 2 ? `<b>1.</b> ${esc(CUR[0].title)} <span class="arr">→</span> <b>${mx}.</b> ${esc(CUR[mx - 1].title)}` : sel2.map(n => `<b>${n}.</b> ${esc(CUR[n - 1].title)}`).join(' · ');
  }
}

function setHud(g) {
  const t = $('.hud-t'); if (!t || !g) return;
  t.innerHTML = `<span class="hud-ic">${GICON[g.key] ? GICON[g.key]() : ''}</span><span>${g.name}</span>`;
  t.style.setProperty('--gc', g.color);
}
function renderPlay() {
  shell.dataset.mode = 'play';
  app.innerHTML = `<div id="play"><div id="stage"></div><div class="hud"><button class="hud-x glass" aria-label="Irten">${ICON.close}</button><div class="hud-t glass"></div><div class="hud-sp"></div></div></div>`;
  $('.hud-x').onclick = () => Run.quit();
}

function renderResult() {
  shell.dataset.mode = 'home';
  const R = Run, missed = [...R.missed.values()];
  app.innerHTML = `<div class="screen res">
    <div class="panel res-card">
      <div class="res-art">${missed.length ? `<svg viewBox="0 0 120 100"><rect x="22" y="10" width="76" height="84" rx="10" fill="#fff" stroke="#d9d3f5" stroke-width="3"/><g stroke="#c9c2ee" stroke-width="5" stroke-linecap="round"><path d="M36 34h48M36 50h48M36 66h30"/></g><circle cx="94" cy="72" r="18" fill="#ffd34d"/><path d="M86 72l6 6 10-11" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`
      : `<svg viewBox="0 0 120 100"><path d="M40 14h40v22c0 16-9 28-20 28S40 52 40 36z" fill="#ffd34d"/><path d="M40 20H26c0 14 6 22 16 24M80 20h14c0 14-6 22-16 24" stroke="#ffb02e" stroke-width="6" fill="none" stroke-linecap="round"/><rect x="54" y="62" width="12" height="14" fill="#ffb02e"/><rect x="40" y="76" width="40" height="12" rx="4" fill="#7b6cff"/><path d="M52 30l5 5 10-11" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`}</div>
      <h2>${missed.length ? 'Errepasatzeko' : 'Bikain!'}</h2>
      <div class="sub">${missed.length ? 'Palabras para repasar' : '¡Sin fallos! Ederki egin duzu'}</div>
      ${missed.length ? `<ul class="wl">${missed.map(w => `<li><b>${esc(w.eu)}</b><span>${esc(w.es)}</span></li>`).join('')}</ul>` : ''}
      <div class="row big2"><button class="pill" id="home">${ICON.home} Hasiera</button><button class="pill pri" id="again">${ICON.play} Jarraitu</button></div>
    </div></div>`;
  if (!missed.length) { FX.rain(110); Snd.win(); } else Snd.drop();
  const games = R.games, pool = R.customPool;
  $('#home').onclick = () => { Snd.tap(); renderHome(); };
  $('#again').onclick = () => Run.start(games, 0, pool);
}

function renderDict() {
  shell.dataset.mode = 'home';
  const units = CUR.filter(u => selUnits.size ? selUnits.has(u.n) : true);
  app.innerHTML = `<div class="screen dict"><div class="topbar"><button class="back glass" aria-label="Atzera">${ICON.back}</button><h2>Hiztegia <small>${LV}</small></h2></div>
    <label class="search">${ICON.search}<input placeholder="Bilatu · Buscar (euskera o castellano)" autocomplete="off"></label>
    <div class="dlegend"><span><i class="dot"></i><b>Landu gabe<em>Sin practicar</em></b></span><span><i class="dot l1"></i><b>Ikasten<em>Aprendiendo</em></b></span><span><i class="dot l2"></i><b>Ikasita<em>Aprendida</em></b></span><span><i class="dot lx"></i><b>Errepasatzeko<em>Fallas a menudo</em></b></span></div>
    <div id="dl"></div></div>`;
  $('.back').onclick = () => { Snd.tap(); renderHome(); };
  const sortKey = s => s.toLowerCase().replace(/^[^a-zñ0-9]+/i, '');
  const draw = q => {
    q = (q || '').trim().toLowerCase();
    $('#dl').innerHTML = units.map(u => {
      const ws = u.words.filter(([eu, es]) => !q || eu.toLowerCase().includes(q) || es.toLowerCase().includes(q)).sort((a, b) => sortKey(a[0]).localeCompare(sortKey(b[0]), 'es', { sensitivity: 'base' }));
      if (!ws.length) return '';
      return `<section class="panel dsec"><div class="uh"><span class="uh-n">${u.n}</span>${esc(u.title)} <small>${ws.length} hitz</small></div><ul class="wl">${ws.map(([eu, es]) => {
        const lv = level({ k: eu.toLowerCase() }); return `<li><b><i class="dot ${lv === 2 ? 'l2' : lv === 1 ? 'l1' : lv === -1 ? 'lx' : ''}"></i>${esc(eu)}</b><span>${esc(es)}</span></li>`;
      }).join('')}</ul></section>`;
    }).join('') || '<div class="panel empty">Ez da ezer aurkitu · No se ha encontrado nada</div>';
  };
  $('.search input').oninput = e => draw(e.target.value);
  draw('');
}

function renderCards() {
  shell.dataset.mode = 'home';
  Run.pool = getPool(); Run.recent = [];
  if (Run.pool.length < 1) { toast('Aukeratu unitate bat · Elige una unidad'); return; }
  const deck = Run.words(Math.min(20, Run.pool.length)); let i = 0, ok = 0;
  app.innerHTML = `<div class="screen cards"><div class="topbar"><button class="back glass" aria-label="Atzera">${ICON.back}</button><h2>Txartelak <small>${LV}</small></h2></div>
    <div class="fcprog"><i></i></div><div class="fcn"></div>
    <div class="fc-wrap"><div class="fc"><div class="fr"><span class="tag">EU</span><div class="w1"></div><div class="tip">${ICON.again} Ukitu buelta emateko · <i>Toca para girar</i></div></div><div class="bk"><span class="tag">ES</span><div class="w2"></div><div class="tip"></div></div></div></div>
    <div class="fcbtns"><button class="fcno">${ICON.cross}<b>Ez nekien</b><small>No lo sabía</small></button><button class="fcyes">${ICON.check}<b>Banekien!</b><small>¡Lo sabía!</small></button></div></div>`;
  $('.back').onclick = () => { Snd.tap(); renderHome(); };
  const fc = $('.fc');
  const show = () => {
    if (i >= deck.length) {
      $('.fc-wrap').innerHTML = `<div class="panel fcdone"><div class="res-art">${GICON.memoria()}</div><h2>Bukatuta!</h2><p>${ok} / ${deck.length} banekien · <i>las sabías</i></p></div>`;
      $('.fcbtns').innerHTML = `<button class="fcyes wide" id="more">${ICON.again}<b>Beste 20</b><small>Otras 20</small></button>`; $('#more').onclick = renderCards;
      $('.fcprog i').style.width = '100%'; $('.fcn').textContent = '';
      if (ok / deck.length > .7) { FX.rain(); Snd.win(); } return;
    }
    const w = deck[i], flipped = fc.classList.contains('f'); fc.classList.remove('f');
    setTimeout(() => { $('.w1', fc).textContent = w.eu; $('.w2', fc).textContent = w.es; $('.bk .tip', fc).textContent = w.eu; }, flipped ? 220 : 0);
    $('.fcn').textContent = `${i + 1} / ${deck.length}`; $('.fcprog i').style.width = (i / deck.length * 100) + '%';
  };
  fc.onclick = () => { Snd.init(); Snd.flip(); fc.classList.toggle('f'); };
  $('.fcno').onclick = () => { if (i >= deck.length) return; mark(deck[i], false); Snd.bad(); i++; show(); };
  $('.fcyes').onclick = e => { if (i >= deck.length) return; mark(deck[i], true); ok++; Snd.ok(); const p = evXY(e); FX.sparkle(p.x, p.y, 8); i++; show(); };
  show();
}

/* ================= boot ================= */
function boot() {
  for (const k in GAMES) GAMES[k].key = k;
  FX.init($('#fx'));
  initSndBtn();
  const wake = () => { if (!Snd.ctx || Snd.ctx.state !== 'running' || (Snd._el && Snd._el.paused)) Snd.init(); };
  ['pointerdown', 'touchend', 'click', 'keydown'].forEach(ev => document.addEventListener(ev, wake, true));
  renderHome();
  if (typeof T3 !== 'undefined') setTimeout(() => T3.preload(), 1500);
}
