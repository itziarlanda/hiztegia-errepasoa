/* Hiztegia A2.1 — jolasak (euskara → gaztelania). Backend gabe: dena nabigatzailean. */
'use strict';

/* ================= helpers ================= */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const rand = n => Math.floor(Math.random() * n);
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fit = t => t.length > 30 ? 'xs' : t.length > 17 ? 'sm' : '';
const el = (cls, html = '', tag = 'div') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
const LS = {
  get(k, d) { try { const v = localStorage.getItem('hz_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('hz_' + k, JSON.stringify(v)); } catch (e) { } }
};
const app = $('#app');

/* ================= words ================= */
const ALL = [];
UNITS.forEach(u => u.words.forEach(([eu, es]) => ALL.push({ eu, es, u: u.n, k: eu.toLowerCase() })));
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

let selUnits = new Set(LS.get('sel', UNITS.map(u => u.n)));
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

/* ================= sound ================= */
const Snd = {
  ctx: null, on: LS.get('snd', true),
  init() {
    if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },
  tone(f, t0 = 0, d = .12, type = 'sine', v = .13, f2) {
    if (!this.on || !this.ctx) return;
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime + t0;
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + d);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + .02);
  },
  ok() { this.tone(660, 0, .1, 'triangle'); this.tone(990, .07, .16, 'triangle'); },
  bad() { this.tone(220, 0, .22, 'sawtooth', .08, 110); },
  pop() { this.tone(900, 0, .08, 'square', .06, 200); },
  tap() { this.tone(520, 0, .05, 'sine', .07); },
  whoosh() { this.tone(300, 0, .25, 'sine', .06, 900); },
  boom() { this.tone(120, 0, .5, 'sawtooth', .12, 40); },
  streak() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, i * .07, .14, 'triangle', .1)); },
  win() { [523, 659, 784, 659, 784, 1046].forEach((f, i) => this.tone(f, i * .11, .2, 'triangle', .11)); }
};
const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { } };

/* ================= fx ================= */
function appXY(x, y) { const r = app.getBoundingClientRect(); return { x: x - r.left, y: y - r.top }; }
function evXY(e) { if (e && e.clientX != null) return { x: e.clientX, y: e.clientY }; const r = app.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
function elXY(n) { const r = n.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
function floatText(t, x, y, neg) { const p = appXY(x, y); const f = el('floatxt' + (neg ? ' neg' : ''), t); f.style.left = p.x + 'px'; f.style.top = p.y + 'px'; app.appendChild(f); setTimeout(() => f.remove(), 950); }
function burst(x, y, opts = {}) {
  const p = appXY(x, y), n = opts.n || 16, cols = opts.colors || ['#ffcf33', '#ff5fa2', '#22c55e', '#38bdf8', '#a78bfa', '#fff'];
  for (let i = 0; i < n; i++) {
    const d = el('prt' + (opts.emoji ? ' e' : ''), opts.emoji ? opts.emoji[i % opts.emoji.length] : '');
    const a = Math.random() * Math.PI * 2, r = 40 + Math.random() * (opts.r || 90);
    d.style.cssText = `left:${p.x}px;top:${p.y}px;background:${cols[i % cols.length]};--dx:${Math.cos(a) * r}px;--dy:${Math.sin(a) * r}px;--r:${rand(720)}deg`;
    app.appendChild(d); setTimeout(() => d.remove(), 800);
  }
}
function confetti(n = 70) {
  const cols = ['#ffcf33', '#ff5fa2', '#22c55e', '#38bdf8', '#a78bfa', '#fb923c'];
  for (let i = 0; i < n; i++) {
    const d = el('confetti'); const dur = 1.6 + Math.random() * 1.6;
    d.style.cssText = `left:${Math.random() * 100}%;background:${cols[i % cols.length]};--dx:${(Math.random() - .5) * 160}px;--r:${rand(1080)}deg;animation-duration:${dur}s;animation-delay:${Math.random() * .5}s;border-radius:${rand(2) ? '50%' : '2px'}`;
    app.appendChild(d); setTimeout(() => d.remove(), (dur + .6) * 1000);
  }
}
function toast(t) { const d = el('toast', t); app.appendChild(d); setTimeout(() => d.remove(), 2200); }

/* ================= run engine ================= */
const Run = {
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

  start(games, rounds, pool) {
    Snd.init();
    this.pool = pool || getPool(); this.customPool = pool || null;
    if (this.pool.length < 8) { toast('Aukeratu unitate bat gutxienez · Elige al menos una unidad'); return; }
    Object.assign(this, { games, rounds, round: 0, score: 0, lives: 5, streak: 0, best: 0, nOk: 0, nBad: 0, missed: new Map(), recent: [], last: null, ctx: null, over: false });
    renderPlay(); this.next();
  },
  next() {
    if (this.ctx) this.ctx.kill();
    if (this.lives <= 0 || this.round >= this.rounds) return this.end();
    this.round++; this.hud();
    let g = this.games[rand(this.games.length)];
    if (this.games.length > 1) while (g === this.last) g = this.games[rand(this.games.length)];
    const first = g !== this.last; this.last = g;
    const stage = $('#stage'); stage.innerHTML = '';
    splash(GAMES[g], first ? 1150 : 650, () => {
      if (!$('#stage')) return;
      this.ctx = makeCtx(); GAMES[g].play($('#stage'), this.ctx);
    });
  },
  good(w, x, y, pts = 10) {
    this.streak++; this.best = Math.max(this.best, this.streak); this.nOk++;
    const p = pts + Math.min(this.streak, 10) * 2; this.score += p; mark(w, true);
    Snd.ok(); floatText('+' + p, x, y); burst(x, y, { n: 12 });
    flash('ok'); this.hud(true);
    if (this.streak % 5 === 0) {
      let msg = `🔥 ${this.streak} jarraian!`;
      if (this.streak % 10 === 0 && this.lives < 5) { this.lives++; msg += ' ❤️+1'; }
      banner(msg); Snd.streak(); this.hud();
    }
  },
  bad(w, x, y, life = true) {
    this.streak = 0; this.nBad++; mark(w, false); this.missed.set(w.k, w);
    Snd.bad(); buzz(life ? 120 : 40); flash('bad');
    if (life) { this.lives--; const h = $('.hud-lives'); if (h) { h.classList.remove('hit'); void h.offsetWidth; h.classList.add('hit'); } if (x != null) floatText('💔', x, y, true); }
    this.hud();
    if (this.lives <= 0 && this.ctx) { this.over = true; this.ctx.finish(1500); }
  },
  hud(bump) {
    const h = $('.hud'); if (!h) return;
    $('.hud-prog i').style.width = ((this.round - 1) / this.rounds * 100) + '%';
    $('.hud-lives').textContent = '❤️'.repeat(Math.max(0, this.lives)) + '🖤'.repeat(Math.max(0, 5 - this.lives));
    const s = $('.hud-score'); s.textContent = this.score;
    if (bump) { s.classList.remove('bump'); void s.offsetWidth; s.classList.add('bump'); }
  },
  quit() { if (this.ctx) this.ctx.kill(); this.ctx = null; renderHome(); },
  end() {
    if (this.ctx) this.ctx.kill(); this.ctx = null;
    LS.set('xp', LS.get('xp', 0) + this.score);
    if (this.score > LS.get('best', 0)) LS.set('best', this.score);
    if (this.best > LS.get('bstreak', 0)) LS.set('bstreak', this.best);
    renderResult();
  }
};

function makeCtx() {
  const timers = [], stops = []; let alive = true, finished = false, tStop = null;
  const c = {
    get alive() { return alive && !finished; },
    after(ms, fn) { const t = setTimeout(() => { if (alive) fn(); }, ms); timers.push(t); return t; },
    loop(fn) {
      let last = performance.now(), id;
      const f = now => { if (!alive) return; const dt = Math.min(.05, (now - last) / 1000); last = now; if (fn(dt, now) !== false) id = requestAnimationFrame(f); };
      id = requestAnimationFrame(f); stops.push(() => cancelAnimationFrame(id));
    },
    words: (n, f) => Run.words(n, f),
    options: (w, n) => Run.options(w, n),
    distractors: (w, n) => Run.distractors(w, n),
    good(w, x, y, pts) { if (!c.alive) return; Run.good(w, x, y, pts); },
    bad(w, x, y, life = true) { if (!c.alive) return; Run.bad(w, x, y, life); },
    reveal(w) {
      const st = $('#stage'); if (!st) return; const old = $('.reveal', st); if (old) old.remove();
      st.appendChild(el('reveal', `<b>${esc(w.eu)}</b><span>${esc(w.es)}</span>`));
    },
    timer(sec, onEnd) {
      c.stopTimer();
      const st = $('#stage'); const b = el('tbar', '<i></i>'); st.appendChild(b);
      const i = b.firstChild; i.style.transition = `transform ${sec}s linear`;
      requestAnimationFrame(() => requestAnimationFrame(() => { i.style.transform = 'scaleX(0)'; }));
      const low = setTimeout(() => b.classList.add('low'), sec * 700);
      const t = c.after(sec * 1000, () => { b.remove(); onEnd(); });
      tStop = () => { clearTimeout(t); clearTimeout(low); const cs = getComputedStyle(i).transform; i.style.transition = 'none'; i.style.transform = cs; setTimeout(() => b.remove(), 400); tStop = null; };
    },
    stopTimer() { if (tStop) tStop(); },
    finish(delay = 700) { if (finished) return; finished = true; c.stopTimer(); setTimeout(() => { if (alive) Run.next(); }, delay); },
    done(delay) { c.finish(delay); },
    kill() { alive = false; timers.forEach(clearTimeout); stops.forEach(f => f()); }
  };
  return c;
}

function splash(g, ms, cb) {
  const play = $('#play'); const s = el('splash', `<div class="sp-in"><div class="sp-n">${Run.round} / ${Run.rounds}</div><div class="sp-em">${g.emoji}</div><div class="sp-name">${g.name}</div><div class="sp-eu">${g.eu}</div><div class="sp-es">${g.es}</div></div>`);
  play.appendChild(s); Snd.whoosh();
  let gone = false; const go = () => { if (gone) return; gone = true; clearTimeout(t); cb(); s.classList.add('out'); setTimeout(() => s.remove(), 240); };
  s.addEventListener('pointerdown', go); const t = setTimeout(go, ms);
}
function flash(k) { const p = $('#play'); if (!p) return; p.classList.remove('flash-ok', 'flash-bad'); void p.offsetWidth; p.classList.add('flash-' + k); }
function banner(t) { const b = $('.streak'); if (!b) return; b.textContent = t; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show'); }

/* tap handler helper — fast on touch */
function onTap(node, fn) { node.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); fn(e); }); }

/* ================= GAMES ================= */
const GAMES = {};

/* ---------- 1. Arrantza: fishing ---------- */
GAMES.arrantza = {
  name: 'Arrantza', emoji: '🎣', color: '#1e88e5', eu: 'Harrapatu arrain zuzena!', es: '¡Pesca el pez con la traducción correcta!',
  play(st, c) {
    const w = c.words(1)[0], opts = c.options(w, 4);
    st.innerHTML = `<div class="g g-sea"><div class="q-top"><div class="q-sign ${w.eu.length > 16 ? 'sm' : ''}">🚣 ${esc(w.eu)}</div></div><div class="arena"></div></div>`;
    const ar = $('.arena', st);
    for (let i = 0; i < 7; i++) { const b = el('bub'); b.style.cssText = `left:${rand(100)}%;animation-duration:${4 + Math.random() * 5}s;animation-delay:${-Math.random() * 6}s;transform:scale(${.5 + Math.random()})`; ar.appendChild(b); }
    ['🌿', '🪸', '🌿'].forEach((e, i) => { const s = el('weed', e); s.style.cssText = `left:${[4, 46, 84][i]}%;animation-delay:${-i}s`; ar.appendChild(s); });
    const W = ar.clientWidth, H = ar.clientHeight;
    const em = shuffle(['🐟', '🐠', '🐡', '🐟', '🐠']);
    let answered = false;
    const lanes = shuffle([0, 1, 2, 3]);
    const fish = opts.map((o, i) => {
      const f = el('fish', `<span class="fe">${em[i]}</span><span class="lbl ${fit(o.es)}">${esc(o.es)}</span>`); ar.appendChild(f);
      const fw = f.offsetWidth;
      const F = { el: f, o, w: fw, x: Math.random() * Math.max(1, W - fw), y: 20 + lanes[i] * ((H - 90) / 4), vx: (35 + Math.random() * 45) * (rand(2) ? 1 : -1), stop: false };
      onTap(f, e => answer(F, e)); return F;
    });
    const setDir = F => { $('.fe', F.el).style.transform = F.vx > 0 ? 'scaleX(-1)' : ''; };
    fish.forEach(setDir);
    c.loop((dt, now) => {
      for (const F of fish) {
        if (F.stop) continue;
        F.x += F.vx * dt;
        if (F.x < 0) { F.x = 0; F.vx *= -1; setDir(F); } else if (F.x > W - F.w) { F.x = W - F.w; F.vx *= -1; setDir(F); }
        F.el.style.transform = `translate(${F.x}px,${F.y + Math.sin(now / 500 + F.y) * 5}px)`;
      }
    });
    function answer(F, e) {
      if (answered || !c.alive) return; answered = true; c.stopTimer();
      const good = fish.find(f => f.o === w);
      if (F.o === w) {
        F.stop = true; F.el.classList.add('yes'); F.el.style.transition = 'transform .7s cubic-bezier(.5,-.4,.7,1)'; F.el.style.transform = `translate(${W / 2 - F.w / 2}px,-260px) rotate(-20deg)`;
        c.good(w, e.clientX, e.clientY); c.finish(900);
      } else {
        F.el.classList.add('no'); good.el.classList.add('hint'); good.vx *= .2;
        c.bad(w, e.clientX, e.clientY); c.reveal(w); c.finish(1700);
      }
    }
    c.timer(11, () => { if (answered) return; answered = true; const g = fish.find(f => f.o === w); g.el.classList.add('hint'); c.bad(w, ...Object.values(elXY(g.el))); c.reveal(w); c.finish(1700); });
  }
};

/* ---------- 2. Puxikak: balloons ---------- */
GAMES.puxikak = {
  name: 'Puxikak', emoji: '🎈', color: '#f43f5e', eu: 'Lehertu puxika zuzena!', es: '¡Explota el globo correcto antes de que se escape!',
  play(st, c) {
    const w = c.words(1)[0], opts = c.options(w, 3);
    st.innerHTML = `<div class="g g-sky"><div class="cloud" style="top:18%;animation-delay:-4s">☁️</div><div class="cloud" style="top:55%;animation-delay:-12s;font-size:50px">☁️</div>
      <div class="q-top"><div class="q-sign ${w.eu.length > 16 ? 'sm' : ''}">${esc(w.eu)}</div></div><div class="arena"></div></div>`;
    const ar = $('.arena', st), W = ar.clientWidth, H = ar.clientHeight;
    const cols = shuffle(['#ff4d6d', '#4dabf7', '#f59f00', '#40c057', '#9775fa', '#f06595']);
    const bw = Math.min(124, W / 3 - 14);
    const pos = shuffle([0, 1, 2]);
    let answered = false;
    const bs = opts.map((o, i) => {
      const b = el('balloon', `<span class="${fit(o.es)}">${esc(o.es)}</span>`); b.style.setProperty('--c', cols[i]); b.style.setProperty('--bw', bw + 'px'); ar.appendChild(b);
      const B = { el: b, o, x0: pos[i] * (W / 3) + (W / 3 - bw) / 2, y: H * .45 + Math.random() * H * .4, v: (H + 160) / (8 + Math.random() * 2.5), ph: Math.random() * 6, gone: false };
      onTap(b, e => answer(B, e)); return B;
    });
    c.loop((dt, now) => {
      for (const B of bs) {
        if (B.gone) continue;
        B.y -= B.v * dt * (answered ? 1.6 : 1);
        B.el.style.transform = `translate(${B.x0 + Math.sin(now / 650 + B.ph) * 9}px,${B.y}px)`;
        if (B.y < -bw * 1.4) { B.gone = true; if (B.o === w && !answered) { answered = true; c.bad(w, null, null); c.reveal(w); c.finish(1700); } }
      }
    });
    function answer(B, e) {
      if (answered || !c.alive || B.gone) return; answered = true;
      B.gone = true; Snd.pop(); B.el.classList.add('pop');
      if (B.o === w) { burst(e.clientX, e.clientY, { n: 20, colors: [B.el.style.getPropertyValue('--c'), '#fff'] }); c.good(w, e.clientX, e.clientY); c.finish(800); }
      else { const g = bs.find(b => b.o === w); g.el.style.outline = '4px solid #fff'; c.bad(w, e.clientX, e.clientY); c.reveal(w); c.finish(1700); }
    }
  }
};

/* ---------- 3. Espazioa: meteors ---------- */
GAMES.espazioa = {
  name: 'Espazioa', emoji: '🚀', color: '#4c1d95', eu: 'Suntsitu meteorito zuzena!', es: '¡Dispara al meteorito con la traducción correcta!',
  play(st, c) {
    const w = c.words(1)[0], opts = c.options(w, 3);
    st.innerHTML = `<div class="g g-space"><div class="stars"></div><div class="arena"></div><div class="ship"><span class="se">🚀</span><div class="q-sign ${w.eu.length > 16 ? 'sm' : ''}">${esc(w.eu)}</div></div></div>`;
    const ar = $('.arena', st), W = ar.clientWidth, H = ar.clientHeight, ship = $('.ship', st);
    const shipTop = H - ship.offsetHeight;
    const mw = Math.min(118, W / 3 - 10), pos = shuffle([0, 1, 2]);
    let answered = false;
    const ms = opts.map((o, i) => {
      const m = el('meteor', `<span class="${fit(o.es)}">${esc(o.es)}</span>`); m.style.setProperty('--mw', mw + 'px'); ar.appendChild(m);
      const M = { el: m, o, x: pos[i] * (W / 3) + (W / 3 - mw) / 2, y: -mw * .35 - Math.random() * 70, v: (shipTop + mw) / (8.5 + Math.random() * 2.5), dx: (Math.random() - .5) * 10, gone: false };
      onTap(m, e => answer(M, e)); return M;
    });
    c.loop(dt => {
      for (const M of ms) {
        if (M.gone) continue;
        M.y += M.v * dt; M.x = Math.max(0, Math.min(W - mw, M.x + M.dx * dt));
        M.el.style.transform = `translate(${M.x}px,${M.y}px)`;
        if (M.y + mw > shipTop + 10) {
          M.gone = true; M.el.classList.add('boom');
          if (M.o === w && !answered) { answered = true; Snd.boom(); ship.classList.add('crash'); c.bad(w, null, null); c.reveal(w); c.finish(1700); }
          else setTimeout(() => M.el.remove(), 300);
        }
      }
    });
    function laser(M) {
      const a = elXY($('.se', ship)), b = elXY(M.el), A = appXY(a.x, a.y - 20), B = appXY(b.x, b.y);
      const L = el('laser'); const len = Math.hypot(B.x - A.x, B.y - A.y), ang = Math.atan2(B.y - A.y, B.x - A.x);
      L.style.cssText = `left:${A.x}px;top:${A.y}px;width:${len}px;transform:rotate(${ang}rad)`; app.appendChild(L); setTimeout(() => L.remove(), 320);
    }
    function answer(M, e) {
      if (answered || !c.alive || M.gone) return; answered = true; laser(M); Snd.tone(1200, 0, .15, 'square', .05, 300);
      if (M.o === w) { M.gone = true; setTimeout(() => { M.el.classList.add('boom'); burst(e.clientX, e.clientY, { emoji: ['✨', '💥', '⭐'], n: 10 }); }, 120); c.good(w, e.clientX, e.clientY); c.finish(900); }
      else { M.el.classList.add('no'); ms.find(m => m.o === w).el.classList.add('hint'); c.bad(w, e.clientX, e.clientY); c.reveal(w); c.finish(1700); }
    }
  }
};

/* ---------- 4. Satorrak: whack-a-mole ---------- */
GAMES.satorrak = {
  name: 'Satorrak', emoji: '🔨', color: '#16a34a', eu: 'Jo itzulpen zuzena duen satorra!', es: '¡Golpea al topo con la traducción correcta!',
  play(st, c) {
    const w = c.words(1)[0], opts = c.options(w, 4);
    st.innerHTML = `<div class="g g-field"><div class="q-top"><div class="q-sign ${w.eu.length > 16 ? 'sm' : ''}">${esc(w.eu)}</div></div><div class="holes">${'<div class="hole"><div class="mole"><div class="msign"></div><div class="mface">🐹</div></div></div>'.repeat(6)}</div></div>`;
    let answered = false, sinceW = 0;
    const holes = $$('.hole', st).map(h => ({ el: h, mole: $('.mole', h), sign: $('.msign', h), busy: false, o: null }));
    const faces = ['🐹', '🦔', '🐭', '🐰'];
    function popOne() {
      if (answered || !c.alive) return;
      const free = holes.filter(h => !h.busy);
      if (free.length) {
        const h = free[rand(free.length)], showing = holes.filter(x => x.busy).map(x => x.o);
        let o;
        if (!showing.includes(w) && (sinceW >= 2 || Math.random() < .4)) o = w;
        else { const rest = opts.filter(x => x !== w && !showing.includes(x)); o = rest.length ? rest[rand(rest.length)] : null; }
        if (o) {
          sinceW = o === w ? 0 : sinceW + 1;
          h.busy = true; h.o = o; h.sign.textContent = o.es; h.sign.className = 'msign ' + fit(o.es); $('.mface', h.el).textContent = faces[rand(faces.length)];
          h.mole.classList.remove('no', 'yes', 'bonk'); h.el.classList.add('up');
          c.after(1500 + Math.random() * 500, () => { if (answered) return; h.el.classList.remove('up'); c.after(180, () => { h.busy = false; }); });
        }
      }
      c.after(420 + Math.random() * 380, popOne);
    }
    popOne(); c.after(250, popOne);
    holes.forEach(h => onTap(h.mole, e => {
      if (answered || !c.alive || !h.el.classList.contains('up')) return;
      answered = true; c.stopTimer(); h.mole.classList.add('bonk'); Snd.tap();
      if (h.o === w) { h.mole.classList.add('yes'); burst(e.clientX, e.clientY, { emoji: ['💫', '⭐'], n: 8 }); c.good(w, e.clientX, e.clientY); c.finish(900); }
      else {
        h.mole.classList.add('no'); c.bad(w, e.clientX, e.clientY); c.reveal(w);
        const g = holes.find(x => x.o === w && x.busy); if (g) { g.el.classList.add('up'); g.mole.classList.add('yes'); }
        c.finish(1700);
      }
    }));
    c.timer(13, () => { if (answered) return; answered = true; c.bad(w, null, null); c.reveal(w); c.finish(1700); });
  }
};

/* ---------- 5. Lasterketa: car race (3 gates) ---------- */
GAMES.lasterketa = {
  name: 'Lasterketa', emoji: '🏎️', color: '#f59e0b', eu: 'Gidatu autoa itzulpen zuzenera!', es: '¡Conduce el coche hacia la traducción correcta! (toca el carril)',
  play(st, c) {
    const ws = c.words(3);
    st.innerHTML = `<div class="g g-road"><div class="q-top"><div class="q-sign" id="rq"></div><div class="gcount"></div></div>
      <div class="road"><div class="ln" style="left:33.33%"></div><div class="ln" style="left:66.66%"></div><div class="gate"></div><div class="car">🚘</div><div class="tapzone"><i></i><i></i><i></i></div></div></div>`;
    const road = $('.road', st), gate = $('.gate', st), car = $('.car', st), rq = $('#rq', st), gc = $('.gcount', st);
    const RW = road.clientWidth, RH = road.clientHeight, lw = RW / 3;
    let lane = 1, gi = 0, opts = null, w = null, gy = 0, speed = 0, active = false;
    const carW = car.offsetWidth, carY = RH - 14 - car.offsetHeight;
    const moveCar = () => { car.style.transform = `translateX(${lane * lw + lw / 2 - carW / 2}px)`; };
    moveCar();
    $$('.tapzone i', st).forEach((z, i) => onTap(z, () => { if (lane !== i) { lane = i; moveCar(); Snd.tap(); } }));
    function nextGate() {
      if (!c.alive) return;
      if (gi >= ws.length) { c.finish(300); return; }
      w = ws[gi]; opts = c.options(w, 3);
      rq.textContent = w.eu; rq.className = 'q-sign' + (w.eu.length > 16 ? ' sm' : ''); rq.style.animation = 'none'; void rq.offsetWidth; rq.style.animation = '';
      gc.textContent = `${gi + 1} / ${ws.length}`;
      gate.innerHTML = opts.map(o => `<div class="gl ${fit(o.es)}">${esc(o.es)}</div>`).join('');
      gy = -gate.offsetHeight - 10; speed = (carY + gate.offsetHeight) / (6.2 - gi * .7); active = true;
    }
    c.loop(dt => {
      if (!active) return;
      gy += speed * dt; gate.style.transform = `translateY(${gy}px)`;
      if (gy + gate.offsetHeight >= carY + 6) {
        active = false;
        const ok = opts[lane] === w, ci = opts.indexOf(w), p = elXY(car);
        gate.children[ci].classList.add('ok');
        if (ok) { c.good(w, p.x, p.y - 30); burst(p.x, p.y, { emoji: ['⭐', '✨'], n: 8 }); }
        else { gate.children[lane].classList.add('no'); car.classList.remove('crash'); void car.offsetWidth; car.classList.add('crash'); c.bad(w, p.x, p.y - 30); c.reveal(w); }
        gi++;
        c.after(ok ? 650 : 1700, () => { const r = $('.reveal', st); if (r) r.remove(); nextGate(); });
      }
    });
    nextGate();
  }
};

/* ---------- 6. Lotu: connect pairs ---------- */
GAMES.lotu = {
  name: 'Lotu', emoji: '🔗', color: '#6366f1', eu: 'Lotu hitz bakoitza bere itzulpenarekin', es: 'Une cada palabra con su traducción',
  play(st, c) {
    const ws = c.words(5);
    const L = shuffle(ws.map((w, i) => i)), R = shuffle(ws.map((w, i) => i));
    st.innerHTML = `<div class="g g-link"><div class="q-top"><div class="q-sub">Euskara ⟷ Gaztelania<small>Toca una palabra y luego su pareja</small></div></div>
      <div class="cols"><div class="col l">${L.map(i => `<button class="lk ${fit(ws[i].eu)}" data-s="l" data-i="${i}">${esc(ws[i].eu)}</button>`).join('')}</div>
      <div class="col r">${R.map(i => `<button class="lk ${fit(ws[i].es)}" data-s="r" data-i="${i}">${esc(ws[i].es)}</button>`).join('')}</div></div></div>`;
    const pal = shuffle(['#22c55e', '#f59e0b', '#ec4899', '#06b6d4', '#8b5cf6', '#ef4444']);
    let sel = null, matched = 0;
    $$('.lk', st).forEach(b => onTap(b, e => {
      if (!c.alive || b.classList.contains('done')) return;
      Snd.tap();
      if (!sel || sel.dataset.s === b.dataset.s) { if (sel) sel.classList.remove('sel'); sel = b; b.classList.add('sel'); return; }
      const a = sel; sel = null; a.classList.remove('sel');
      if (a.dataset.i === b.dataset.i) {
        const w = ws[+b.dataset.i];[a, b].forEach(x => { x.style.setProperty('--pc', pal[matched]); x.classList.add('done'); });
        matched++; c.good(w, e.clientX, e.clientY, 6);
        if (matched === ws.length) c.finish(700);
      } else {
        const eu = a.dataset.s === 'l' ? a : b; const w = ws[+eu.dataset.i];
        [a, b].forEach(x => { x.classList.remove('shake'); void x.offsetWidth; x.classList.add('shake'); setTimeout(() => x.classList.remove('shake'), 450); });
        c.bad(w, e.clientX, e.clientY, false);
      }
    }));
  }
};

/* ---------- 7. Memoria: memory cards ---------- */
GAMES.memoria = {
  name: 'Memoria', emoji: '🃏', color: '#db2777', eu: 'Aurkitu bikoteak!', es: 'Encuentra las parejas (euskera + castellano)',
  play(st, c) {
    const ws = c.words(4);
    const cards = shuffle(ws.flatMap((w, i) => [{ i, s: 'eu', t: w.eu }, { i, s: 'es', t: w.es }]));
    const backs = ['⭐', '🌙', '☀️', '🍀'];
    st.innerHTML = `<div class="g g-mem"><div class="q-top"><div class="q-sub">Bikoteak <small>Parejas</small></div></div>
      <div class="mgrid">${cards.map((k, n) => `<div class="mc" data-n="${n}"><div class="in"><div class="ba">${backs[n % 4]}</div><div class="fa ${k.s} ${fit(k.t)}"><em>${k.s.toUpperCase()}</em>${esc(k.t)}</div></div></div>`).join('')}</div></div>`;
    let open = [], lock = false, matched = 0;
    $$('.mc', st).forEach(m => onTap(m, e => {
      if (!c.alive || lock || m.classList.contains('f')) return;
      Snd.tap(); m.classList.add('f'); open.push(m);
      if (open.length < 2) return;
      const [a, b] = open, A = cards[+a.dataset.n], B = cards[+b.dataset.n]; open = [];
      if (A.i === B.i) {
        matched++; setTimeout(() => { a.classList.add('m'); b.classList.add('m'); }, 250);
        c.good(ws[A.i], e.clientX, e.clientY, 6);
        if (matched === ws.length) c.finish(900);
      } else { lock = true; c.after(850, () => { a.classList.remove('f'); b.classList.remove('f'); lock = false; }); }
    }));
  }
};

/* ---------- 8. Egia ala gezurra: true / false ---------- */
GAMES.egia = {
  name: 'Egia ala gezurra', emoji: '⚖️', color: '#0e7490', eu: 'Itzulpena zuzena da ala ez?', es: '¿La traducción es correcta? Toca ✔ o ✖ (o desliza)',
  play(st, c) {
    const ws = c.words(5); let i = 0, cur = null, lock = false;
    st.innerHTML = `<div class="g g-tf"><div class="q-top"><div class="q-sub">Egia ala gezurra?<small>¿Verdadero o falso?</small></div><div class="tfn"></div></div>
      <div class="tf-area"><div class="tf-card"></div></div><div class="tf-btns"><button class="tf-no">✖<small>Gezurra</small></button><button class="tf-yes">✔<small>Egia</small></button></div></div>`;
    const area = $('.tf-area', st), n = $('.tfn', st);
    let card = $('.tf-card', st);
    function show() {
      if (!c.alive) return;
      if (i >= ws.length) { c.finish(300); return; }
      const w = ws[i], truth = Math.random() < .5, shown = truth ? w : (c.distractors(w, 1)[0] || w);
      cur = { w, truth: shown === w };
      const nc = el('tf-card', `<div class="tf-eu">${esc(w.eu)}</div><div class="tf-eq">=</div><div class="tf-es ${fit(shown.es)}">${esc(shown.es)}</div>`);
      card.replaceWith(nc); card = nc; bindSwipe(card);
      n.textContent = `${i + 1} / ${ws.length}`; lock = false;
      c.timer(6, () => answer(null));
    }
    function answer(v, e) {
      if (!cur || lock || !c.alive) return; lock = true; c.stopTimer();
      const ok = v === cur.truth, p = e ? evXY(e) : elXY(card);
      card.classList.add(v === false ? 'go-l' : 'go-r');
      if (ok) c.good(cur.w, p.x, p.y); else { c.bad(cur.w, p.x, p.y); c.reveal(cur.w); }
      i++; c.after(ok ? 420 : 1700, () => { const r = $('.reveal', st); if (r) r.remove(); show(); });
    }
    function bindSwipe(cd) {
      let x0 = null, dx = 0;
      cd.addEventListener('pointerdown', e => { if (lock) return; x0 = e.clientX; dx = 0; cd.setPointerCapture(e.pointerId); cd.style.transition = 'none'; });
      cd.addEventListener('pointermove', e => { if (x0 == null) return; dx = e.clientX - x0; cd.style.transform = `translateX(${dx}px) rotate(${dx / 14}deg)`; cd.style.background = dx > 30 ? '#dcfce7' : dx < -30 ? '#fee2e2' : '#fff'; });
      const up = e => { if (x0 == null) return; x0 = null; if (Math.abs(dx) > 70) answer(dx > 0, e); else { cd.style.transition = 'transform .2s'; cd.style.transform = ''; cd.style.background = '#fff'; } };
      cd.addEventListener('pointerup', up); cd.addEventListener('pointercancel', up);
    }
    onTap($('.tf-yes', st), e => answer(true, e));
    onTap($('.tf-no', st), e => answer(false, e));
    show();
  }
};

/* ---------- 9. Letrak: spell the Basque word ---------- */
GAMES.letrak = {
  name: 'Letrak', emoji: '🔤', color: '#8b5cf6', eu: 'Osatu hitza euskaraz!', es: 'Forma la palabra en euskera con las letras',
  play(st, c) {
    const ok = x => /^[a-zñ\- ]+$/i.test(x.eu) && x.eu.replace(/[- ]/g, '').length >= 3 && x.eu.replace(/[- ]/g, '').length <= 9;
    const w = c.words(1, ok)[0];
    const chars = [...w.eu.toUpperCase()];
    const letters = chars.filter(ch => ch !== ' ' && ch !== '-');
    let tiles = shuffle(letters); for (let k = 0; k < 5 && tiles.join('') === letters.join(''); k++) tiles = shuffle(letters);
    st.innerHTML = `<div class="g g-letters"><div class="q-top"><div class="q-sub">Nola esaten da euskaraz?<small>¿Cómo se dice en euskera?</small></div></div>
      <div class="lt-prompt ${fit(w.es)}">${esc(w.es)}</div>
      <div class="slots">${chars.map(ch => ch === ' ' || ch === '-' ? `<div class="slot fix">${ch === '-' ? '-' : ''}</div>` : '<div class="slot"></div>').join('')}</div>
      <div class="tiles">${tiles.map(t => `<button class="tile">${t}</button>`).join('')}</div>
      <button class="hintb">💡 Laguntza · Pista</button></div>`;
    const slots = $$('.slot', st); let pos = 0, errs = 0, fin = false;
    const skip = () => { while (pos < chars.length && (chars[pos] === ' ' || chars[pos] === '-')) pos++; };
    skip();
    function put(t) {
      slots[pos].textContent = chars[pos]; slots[pos].classList.add('f'); t.classList.add('u'); pos++; skip();
      if (pos >= chars.length) { fin = true; c.stopTimer(); const p = elXY($('.slots', st)); c.good(w, p.x, p.y, errs ? 4 : 12); burst(p.x, p.y, { n: 20 }); c.finish(1000); }
    }
    function fail() {
      fin = true; c.stopTimer();
      slots.forEach((s, k) => { if (!s.classList.contains('f') && !s.classList.contains('fix')) { s.textContent = chars[k]; s.classList.add('r'); } });
      const p = elXY($('.slots', st)); c.bad(w, p.x, p.y); c.finish(1900);
    }
    $$('.tile', st).forEach(t => onTap(t, () => {
      if (fin || !c.alive || t.classList.contains('u')) return;
      if (t.textContent === chars[pos]) { Snd.tap(); put(t); }
      else { errs++; t.classList.remove('shake'); void t.offsetWidth; t.classList.add('shake'); Snd.tone(200, 0, .12, 'square', .05); buzz(40); if (errs >= 3) fail(); }
    }));
    onTap($('.hintb', st), () => {
      if (fin || !c.alive) return; errs++;
      const t = $$('.tile', st).find(x => !x.classList.contains('u') && x.textContent === chars[pos]); if (t) put(t);
      if (errs >= 3 && !fin) fail();
    });
    c.timer(22, () => { if (!fin) fail(); });
  }
};

/* ---------- 10. Igela: frog jumps on the right lily pad ---------- */
GAMES.igela = {
  name: 'Igela', emoji: '🐸', color: '#0284c7', eu: 'Salto egin nenufar zuzenera!', es: '¡Salta al nenúfar con la traducción correcta!',
  play(st, c) {
    const w = c.words(1)[0], opts = c.options(w, 3);
    st.innerHTML = `<div class="g g-river"><div class="q-top"><div class="q-sign ${w.eu.length > 16 ? 'sm' : ''}">${esc(w.eu)}</div></div><div class="river"><div class="flow"></div><div class="frog">🐸</div></div></div>`;
    const rv = $('.river', st), frog = $('.frog', st), W = rv.clientWidth, H = rv.clientHeight;
    const pw = Math.min(130, W / 3 - 6), T = W + pw + 20, sp = T / 3;
    let off = Math.random() * sp, answered = false;
    const fx0 = W / 2 - frog.offsetWidth / 2, fy0 = H - frog.offsetHeight - 6;
    frog.style.transition = 'none'; frog.style.transform = `translate(${fx0}px,${fy0}px)`;
    const rowY = H * .32;
    const pads = opts.map((o, i) => {
      const p = el('pad', `<span class="${fit(o.es)}">${esc(o.es)}</span>`); p.style.setProperty('--pw', pw + 'px'); rv.insertBefore(p, frog);
      const P = { el: p, o, i, x: 0, y: rowY + (i % 2 ? 28 : -10), stop: false }; onTap(p, e => answer(P, e)); return P;
    });
    c.loop((dt, now) => {
      if (!answered) off += 28 * dt;
      for (const P of pads) {
        if (!answered) P.x = ((P.i * sp + off) % T) - pw - 10 + 10;
        P.el.style.transform = `translate(${P.x}px,${P.y + Math.sin(now / 700 + P.i) * 4}px) rotate(${Math.sin(now / 1200 + P.i) * 6}deg)`;
      }
    });
    function answer(P, e) {
      if (answered || !c.alive) return; answered = true; c.stopTimer();
      const fx = P.x + pw / 2 - frog.offsetWidth / 2, fy = P.y + pw * .41 - frog.offsetHeight / 2;
      frog.style.transition = ''; frog.style.transform = `translate(${fx}px,${fy}px) scale(1.05)`; Snd.tone(400, 0, .2, 'sine', .1, 900);
      c.after(470, () => {
        const p = elXY(P.el);
        if (P.o === w) { P.el.classList.add('ok'); c.good(w, p.x, p.y); burst(p.x, p.y, { emoji: ['💚', '✨'], n: 10 }); c.finish(800); }
        else {
          P.el.classList.add('no'); frog.classList.add('sunk'); Snd.tone(300, 0, .3, 'sine', .1, 80);
          const s = el('splashfx', '💦'); const q = appXY(p.x, p.y); s.style.left = q.x + 'px'; s.style.top = q.y + 'px'; app.appendChild(s); setTimeout(() => s.remove(), 750);
          pads.find(x => x.o === w).el.classList.add('ok', 'hint'); c.bad(w, p.x, p.y); c.reveal(w); c.finish(1800);
        }
      });
    }
    c.timer(11, () => { if (answered) return; answered = true; pads.find(x => x.o === w).el.classList.add('ok', 'hint'); c.bad(w, null, null); c.reveal(w); c.finish(1700); });
  }
};

/* ---------- 11. Opariak: es → eu, open the right gift ---------- */
GAMES.opariak = {
  name: 'Opariak', emoji: '🎁', color: '#be123c', eu: 'Ireki opari zuzena!', es: 'Abre el regalo con la palabra en euskera',
  play(st, c) {
    const w = c.words(1)[0], opts = c.options(w, 4);
    st.innerHTML = `<div class="g g-gift"><div class="q-top"><div class="q-sub">Nola esaten da euskaraz?<small>¿Cómo se dice en euskera?</small></div></div>
      <div class="gift-q ${fit(w.es)}">${esc(w.es)}</div>
      <div class="gifts">${opts.map((o, i) => `<button class="gift" data-i="${i}"><div class="gbox">🎁</div><div class="gtag ${fit(o.eu)}">${esc(o.eu)}</div></button>`).join('')}</div></div>`;
    let answered = false; const gs = $$('.gift', st);
    gs.forEach(g => onTap(g, e => {
      if (answered || !c.alive) return; answered = true; c.stopTimer();
      const o = opts[+g.dataset.i];
      if (o === w) { g.classList.add('ok'); $('.gbox', g).textContent = '🎉'; confetti(30); c.good(w, e.clientX, e.clientY); c.finish(900); }
      else { g.classList.add('no'); $('.gbox', g).textContent = '💨'; const r = gs[opts.indexOf(w)]; r.classList.add('ok', 'hint'); $('.gbox', r).textContent = '🎉'; c.bad(w, e.clientX, e.clientY); c.reveal(w); c.finish(1700); }
    }));
    c.timer(10, () => { if (answered) return; answered = true; gs[opts.indexOf(w)].classList.add('ok', 'hint'); c.bad(w, null, null); c.reveal(w); c.finish(1700); });
  }
};

/* ---------- 12. Bonba: time attack ---------- */
GAMES.bonba = {
  name: 'Bonba', emoji: '💣', color: '#334155', eu: 'Azkar! Asmatu ahalik eta gehien!', es: '¡Rápido! Acierta todas las que puedas antes de que explote',
  play(st, c) {
    const TOTAL = 15; let t = TOTAL, n = 0, w = null, opts = null, lock = false, over = false;
    st.innerHTML = `<div class="g g-bomb"><div class="bscore">✔ 0</div><div class="bomb-wrap"><div class="bomb">💣</div><div class="fuse"><i></i></div><div class="btime">15</div></div>
      <div class="bq"></div><div class="bopts"><button></button><button></button></div></div>`;
    const bq = $('.bq', st), bs = $$('.bopts button', st), fuse = $('.fuse i', st), bt = $('.btime', st), bomb = $('.bomb', st), sc = $('.bscore', st);
    function next() {
      if (over) return;
      w = c.words(1)[0]; opts = c.options(w, 2);
      bq.textContent = w.eu; bq.className = 'bq pop ' + (w.eu.length > 18 ? 'sm' : '');
      bs.forEach((b, i) => { b.textContent = opts[i].es; b.className = fit(opts[i].es); });
      lock = false;
    }
    bs.forEach((b, i) => onTap(b, e => {
      if (lock || over || !c.alive) return; lock = true;
      if (opts[i] === w) { b.classList.add('ok'); n++; sc.textContent = '✔ ' + n; c.good(w, e.clientX, e.clientY, 6); setTimeout(next, 200); }
      else { b.classList.add('no'); bs[opts.indexOf(w)].classList.add('ok'); t = Math.max(0, t - 2); floatText('-2s', e.clientX, e.clientY, true); c.bad(w, e.clientX, e.clientY, false); setTimeout(next, 900); }
    }));
    c.loop(dt => {
      if (over) return false;
      t -= dt; fuse.style.width = Math.max(0, t / TOTAL * 100) + '%'; bt.textContent = Math.ceil(Math.max(0, t));
      if (t < 5) bomb.classList.add('fast');
      if (t <= 0) {
        over = true; lock = true; bomb.textContent = '💥'; Snd.boom(); buzz(200);
        st.appendChild(el('boomfx', '💥')); bq.textContent = `${n} ✔`; c.finish(1500); return false;
      }
    });
    next();
  }
};

const GAME_ORDER = ['arrantza', 'puxikak', 'espazioa', 'satorrak', 'lasterketa', 'igela', 'lotu', 'memoria', 'egia', 'opariak', 'letrak', 'bonba'];

/* ================= SCREENS ================= */
function sndBtn() { return `<button class="sndbtn" id="snd">${Snd.on ? '🔊' : '🔇'}</button>`; }
function bindSnd(root) { const b = $('#snd', root); if (b) b.onclick = () => { Snd.on = !Snd.on; LS.set('snd', Snd.on); b.textContent = Snd.on ? '🔊' : '🔇'; Snd.init(); Snd.tap(); }; }

function renderHome() {
  const pool = getPool();
  const learned = pool.filter(w => level(w) === 2).length;
  const maxSel = Math.max(0, ...[...selUnits]);
  const contiguous = selUnits.size === maxSel;
  app.innerHTML = `<div class="screen home">${sndBtn()}
    <header class="logo"><div class="floaties"><i style="left:4%;top:10px">🎈</i><i style="right:6%;top:46px;animation-delay:-1s">🐟</i><i style="left:12%;top:70px;animation-delay:-2s">⭐</i></div>
      <div class="badge">A2.1</div><h1>${[...'HIZTEGIA'].map((ch, i) => `<span style="animation-delay:${i * .12}s">${ch}</span>`).join('')}</h1>
      <p>Jolastu eta ikasi hiztegia · <i>¡Juega y aprende el vocabulario!</i></p></header>
    <section class="card">
      <div class="sec-h"><h2>📚 Unitateak<small>¿Qué unidades quieres repasar?</small></h2><span class="count">${pool.length} hitz</span></div>
      <div class="range"><label>1. unitatetik <b id="rn">${contiguous ? maxSel : '–'}</b>.era</label><input id="rg" type="range" min="1" max="${UNITS.length}" value="${maxSel || 1}"></div>
      <div class="chips">${UNITS.map(u => `<button class="chip ${selUnits.has(u.n) ? 'on' : ''}" data-u="${u.n}">${u.n}</button>`).join('')}</div>
      <div class="unit-name" id="un">${!selUnits.size ? 'Ez dago unitaterik aukeratuta · No hay unidades seleccionadas' : contiguous && selUnits.size > 2 ? `<b>1.</b> ${esc(UNITS[0].title)} → <b>${maxSel}.</b> ${esc(UNITS[maxSel - 1].title)}` : [...selUnits].sort((a, b) => a - b).map(n => `<b>${n}.</b> ${esc(UNITS[n - 1].title)}`).join(' · ')}</div>
      <div class="row"><button class="pill" data-act="all">✅ Denak</button><button class="pill" data-act="none">🧹 Garbitu</button><button class="pill" data-act="weak">🎯 Zailenak</button></div>
    </section>
    <button class="big" id="go">🚀 BIDAIA HASI<small>Empezar viaje · 12 jolas nahastuta</small></button>
    <section class="card"><div class="sec-h"><h2>🎮 Jolas bat aukeratu<small>O elige un juego concreto</small></h2></div>
      <div class="ggrid">${GAME_ORDER.map(k => `<button class="gt" data-g="${k}" style="background:${GAMES[k].color}"><span class="ge">${GAMES[k].emoji}</span>${GAMES[k].name}</button>`).join('')}</div></section>
    <div class="duo"><button class="mid" id="dict">📖 Hiztegia<small>Ver todas las palabras</small></button><button class="mid" id="fcs">🧠 Txartelak<small>Tarjetas para estudiar</small></button></div>
    <div class="stats"><div><b>${LS.get('xp', 0)}</b>⭐ XP</div><div><b>${LS.get('best', 0)}</b>🏆 Errekorra</div><div><b>${LS.get('bstreak', 0)}</b>🔥 Bolada</div><div><b>${learned}</b>✅ Ikasita</div></div>
    <p class="foot">${ALL.length} hitz · 14 unitate · Euskara → Gaztelania</p>
  </div>`;
  bindSnd(app);
  const save = () => { LS.set('sel', [...selUnits]); renderHome(); };
  $$('.chip').forEach(b => b.onclick = () => { const n = +b.dataset.u; selUnits.has(n) ? selUnits.delete(n) : selUnits.add(n); Snd.init(); Snd.tap(); save(); });
  const rg = $('#rg'); rg.oninput = () => { $('#rn').textContent = rg.value; };
  rg.onchange = () => { selUnits = new Set(UNITS.filter(u => u.n <= +rg.value).map(u => u.n)); save(); };
  $$('.pill').forEach(b => b.onclick = () => {
    const a = b.dataset.act;
    if (a === 'all') selUnits = new Set(UNITS.map(u => u.n));
    if (a === 'none') selUnits = new Set();
    if (a === 'weak') { const weak = getPool().filter(w => level(w) === -1); if (weak.length < 8) { toast('Oraindik ez dago nahikoa hitz zail · Aún no hay suficientes palabras falladas'); return; } return Run.startWeak(weak); }
    save();
  });
  $('#go').onclick = () => Run.start(GAME_ORDER, 12);
  $$('.gt').forEach(b => b.onclick = () => Run.start([b.dataset.g], 8));
  $('#dict').onclick = renderDict;
  $('#fcs').onclick = () => renderCards();
  const sc = $('.screen'); sc.scrollTop = renderHome.scroll || 0; sc.onscroll = () => { renderHome.scroll = sc.scrollTop; };
}
Run.startWeak = weak => Run.start(GAME_ORDER, 10, weak);

function renderPlay() {
  app.innerHTML = `<div id="play"><div class="hud"><button class="hud-x">✕</button><div class="hud-prog"><i></i></div><div class="hud-lives"></div><div class="hud-score">0</div></div><div class="streak"></div><div id="stage"></div></div>`;
  $('.hud-x').onclick = () => Run.quit();
}

function renderResult() {
  const R = Run, tot = R.nOk + R.nBad, acc = tot ? Math.round(R.nOk / tot * 100) : 0;
  const stars = R.lives <= 0 ? (acc >= 60 ? 1 : 0) : acc >= 90 ? 3 : acc >= 70 ? 2 : acc >= 40 ? 1 : 0;
  const [emo, tit] = R.lives <= 0 ? ['💔', 'Bizitzarik gabe!'] : stars === 3 ? ['🏆', 'Bikain!'] : stars === 2 ? ['🥳', 'Oso ondo!'] : stars === 1 ? ['👍', 'Ondo!'] : ['💪', 'Segi saiatzen!'];
  const missed = [...R.missed.values()];
  app.innerHTML = `<div class="screen res"><div class="card res-card">
    <div class="res-emoji">${emo}</div><h2>${tit}</h2><div class="sub">${R.lives <= 0 ? '¡Te has quedado sin vidas!' : stars === 3 ? '¡Excelente!' : stars === 2 ? '¡Muy bien!' : stars === 1 ? '¡Bien!' : '¡Sigue intentándolo!'}</div>
    <div class="starsr">${[0, 1, 2].map(i => `<span class="${i < stars ? 'on' : ''}" style="animation-delay:${.3 + i * .2}s">⭐</span>`).join('')}</div>
    <div class="rgrid"><div><b>${R.score}</b>Puntuak</div><div><b>${acc}%</b>Asmatuak</div><div><b>${R.best}</b>🔥 Bolada</div></div>
    ${missed.length ? `<div class="miss"><h3>📝 Errepasatu <small>Palabras para repasar</small></h3><ul class="wl">${missed.map(w => `<li><b>${esc(w.eu)}</b><span>${esc(w.es)}</span></li>`).join('')}</ul></div>` : '<p>🎯 Akatsik gabe! · ¡Sin fallos!</p>'}
    <div class="row" style="margin-top:16px"><button class="pill" id="home">🏠 Hasiera</button><button class="pill" id="again" style="background:var(--vio);color:#fff">🔁 Berriro</button></div>
  </div></div>`;
  if (stars >= 2) { confetti(); Snd.win(); }
  const games = R.games, rounds = R.rounds, pool = R.customPool;
  $('#home').onclick = renderHome;
  $('#again').onclick = () => Run.start(games, rounds, pool);
}

function renderDict() {
  const units = UNITS.filter(u => selUnits.size ? selUnits.has(u.n) : true);
  app.innerHTML = `<div class="screen"><div class="topbar"><button class="back">←</button><h2>📖 Hiztegia</h2></div>
    <input class="search" placeholder="🔍 Bilatu · Buscar (euskera o castellano)">
    <div class="card" id="dl"></div></div>`;
  $('.back').onclick = renderHome;
  const draw = q => {
    q = (q || '').trim().toLowerCase();
    $('#dl').innerHTML = units.map(u => {
      const ws = u.words.filter(([eu, es]) => !q || eu.toLowerCase().includes(q) || es.toLowerCase().includes(q));
      if (!ws.length) return '';
      return `<div class="uh">${u.n}. ${esc(u.title)} <small>${ws.length} hitz</small></div><ul class="wl" style="margin-bottom:14px">${ws.map(([eu, es]) => {
        const lv = level({ k: eu.toLowerCase() }); return `<li><b><i class="dot ${lv === 2 ? 'l2' : lv === 1 ? 'l1' : lv === -1 ? 'lx' : ''}"></i>${esc(eu)}</b><span>${esc(es)}</span></li>`;
      }).join('')}</ul>`;
    }).join('') || '<p>Ez da ezer aurkitu · No se ha encontrado nada</p>';
  };
  $('.search').oninput = e => draw(e.target.value);
  draw('');
}

function renderCards() {
  Run.pool = getPool(); Run.recent = [];
  if (Run.pool.length < 1) { toast('Aukeratu unitate bat · Elige una unidad'); return; }
  const deck = Run.words(Math.min(20, Run.pool.length)); let i = 0, ok = 0;
  app.innerHTML = `<div class="screen"><div class="topbar"><button class="back">←</button><h2>🧠 Txartelak</h2>${sndBtn().replace('sndbtn', 'back')}</div>
    <div class="fcprog"></div><div class="fc-wrap"><div class="fc"><div class="fr"><span class="tag">EU</span><div class="w1"></div><div class="tip">👆 Ukitu buelta emateko · Toca para girar</div></div><div class="bk"><span class="tag">ES</span><div class="w2"></div><div class="tip"></div></div></div></div>
    <div class="fcbtns"><button class="fcno">😕 Ez nekien<small>No lo sabía</small></button><button class="fcyes">😎 Banekien!<small>¡Lo sabía!</small></button></div></div>`;
  bindSnd(app);
  $('.back').onclick = renderHome;
  const fc = $('.fc');
  const show = () => {
    if (i >= deck.length) {
      $('.fc-wrap').innerHTML = `<div class="card" style="text-align:center;padding:30px 16px"><div style="font-size:70px">🎉</div><h2>Bukatuta!</h2><p>${ok} / ${deck.length} banekien · las sabías</p></div>`;
      $('.fcbtns').innerHTML = `<button class="fcyes" id="more" style="grid-column:span 2">🔁 Beste 20 · Otras 20</button>`; $('#more').onclick = renderCards; if (ok / deck.length > .7) { confetti(); Snd.win(); } return;
    }
    fc.classList.remove('f'); const w = deck[i];
    setTimeout(() => { $('.w1', fc).textContent = w.eu; $('.w2', fc).textContent = w.es; $('.bk .tip', fc).textContent = w.eu; }, fc.classList.contains('f') ? 200 : 0);
    $('.fcprog').textContent = `${i + 1} / ${deck.length}`;
  };
  fc.onclick = () => { Snd.init(); Snd.tap(); fc.classList.toggle('f'); };
  $('.fcno').onclick = () => { if (i >= deck.length) return; mark(deck[i], false); Snd.bad(); i++; show(); };
  $('.fcyes').onclick = () => { if (i >= deck.length) return; mark(deck[i], true); ok++; Snd.ok(); i++; show(); };
  show();
}

/* unlock audio on first touch (iOS) */
document.addEventListener('pointerdown', () => Snd.init(), { once: true });
renderHome();
