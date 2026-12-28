/* Hiztegia — 2D jolasak (DOM + SVG). 3D jolasak: games3d.js */
'use strict';

const stageXY = (st, x, y) => { const r = st.getBoundingClientRect(); return { x: x - r.left, y: y - r.top }; };
const toClient = (st, x, y) => { const r = st.getBoundingClientRect(); return { x: x + r.left, y: y + r.top }; };
const easeIO = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const easeOutBack = t => { const c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

/* ---------- 1. Arrantza: arrantza ---------- */
GAMES.arrantza = {
  name: 'Arrantza', color: '#1f8fe6', color2: '#0a3e8f', eu: 'Harrapatu arrain zuzena!', es: '¡Pesca el pez con la traducción correcta!',
  play(st, c) {
    const w = c.words(1)[0], opts = c.options(w, 4);
    const pal = shuffle([['#ff9f43', '#ffe0b0', 1], ['#3fb8f5', '#d2f3ff', 0], ['#ff6b9a', '#ffd6e5', 1], ['#6fd65a', '#e2ffd0', 0], ['#a983ff', '#ece2ff', 1]]);
    const weeds = [[4, '#2f9e6a', 110], [14, '#3fb27a', 80], [70, '#2f9e6a', 95], [88, '#3fb27a', 120]].map(([l, col, h], i) => `<div class="weed" style="left:${l}%;animation-delay:${-i * .7}s">${ART.seaweed(col, h)}</div>`).join('');
    st.innerHTML = `<div class="g g-sea">
      <div class="sea-sky"><div class="sun"></div><div class="cl c1">${ART.cloud()}</div><div class="cl c2">${ART.cloud()}</div></div>
      <div class="sea-water"><div class="rays"><i></i><i></i><i></i><i></i></div><div class="farfish"><i></i><i></i><i></i></div></div>
      <div class="seabed">${ART.seabed()}</div>
      <div class="corals"><div class="coral" style="left:30%">${ART.coral('#ff7a8a')}</div><div class="coral" style="left:56%;transform:scale(.8)">${ART.coral('#ffb347')}</div></div>
      ${weeds}
      <div class="bubbles">${Array.from({ length: 9 }, () => `<i style="left:${rand(100)}%;animation-duration:${5 + Math.random() * 5}s;animation-delay:${-Math.random() * 8}s;width:${6 + rand(10)}px"></i>`).join('')}</div>
      <div class="sea-surf"><i class="wv w1"></i><i class="wv w2"></i></div>
      <div class="boat">${ART.boat()}</div>
      <svg class="fline"><path d=""/></svg>
      <div class="arena"></div>
      <div class="qtop">${plaque(w.eu)}</div>
    </div>`;
    const ar = $('.arena', st), W = ar.clientWidth, H = ar.clientHeight, line = $('.fline path', st), boat = $('.boat', st);
    let answered = false;
    const lanes = shuffle([0, 1, 2, 3]);
    const fish = opts.map((o, i) => {
      const [c1, c2, stripes] = pal[i];
      const f = el('fish', `<div class="fbody">${ART.fish(c1, c2, stripes)}</div><div class="chip2 flabel ${fit(o.es)}">${esc(o.es)}</div>`); ar.appendChild(f);
      const fw = f.offsetWidth, fh = f.offsetHeight;
      const F = { el: f, body: $('.fbody', f), o, w: fw, h: fh, x: Math.random() * Math.max(1, W - fw), y: 8 + lanes[i] * ((H - fh - 16) / 3), vx: (26 + Math.random() * 30) * (rand(2) ? 1 : -1), ph: Math.random() * 6, mode: 'swim' };
      onTap(f, e => answer(F, e)); return F;
    });
    const setDir = F => F.el.classList.toggle('r', F.vx > 0);
    fish.forEach(setDir);
    const surfY = () => { const sr = $('.sea-surf', st).getBoundingClientRect(), ar0 = ar.getBoundingClientRect(); return sr.top - ar0.top + 10; };
    const tip = () => { const br = boat.getBoundingClientRect(), r0 = ar.getBoundingClientRect(); return { x: br.left - r0.left + br.width * (164 / 170), y: br.top - r0.top + br.height * (6 / 110) }; };
    c.loop((dt, now) => {
      for (const F of fish) {
        if (F.mode === 'swim') {
          F.x += F.vx * dt;
          if (F.x < 0) { F.x = 0; F.vx *= -1; setDir(F); } else if (F.x > W - F.w) { F.x = W - F.w; F.vx *= -1; setDir(F); }
          F.el.style.transform = `translate(${F.x}px,${F.y + Math.sin(now / 600 + F.ph) * 6}px)`;
        } else if (F.mode === 'flee') {
          F.x += F.vx * dt; F.el.style.transform = `translate(${F.x}px,${F.y}px)`;
        } else if (F.mode === 'catch') {
          F.t += dt; const T = tip(), mouth = () => ({ x: F.x + (F.vx > 0 ? F.w * .82 : F.w * .18), y: F.y + F.h * .28 });
          if (F.t < .35) { const m = mouth(), k = easeIO(F.t / .35); line.setAttribute('d', `M${T.x} ${T.y} Q${T.x} ${(T.y + m.y) / 2} ${T.x + (m.x - T.x) * k} ${T.y + (m.y - T.y) * k}`); }
          else if (F.t < 1.25) {
            if (!F.sx) { F.sx = F.x; F.sy = F.y; Snd.reel(); }
            const k = easeIO((F.t - .35) / .9), tx = T.x - F.w / 2, ty = surfY() - F.h * .6;
            F.x = F.sx + (tx - F.sx) * k; F.y = F.sy + (ty - F.sy) * k;
            F.el.style.transform = `translate(${F.x}px,${F.y}px) rotate(${(F.vx > 0 ? -1 : 1) * 60 * k}deg)`;
            const m = { x: F.x + F.w / 2, y: F.y + 6 }; line.setAttribute('d', `M${T.x} ${T.y} L${m.x} ${m.y}`);
          } else if (!F.out) {
            F.out = true; const p = toClient(ar, F.x + F.w / 2, surfY());
            Snd.splash(); FX.emit(p.x, p.y, { n: 22, colors: ['#ffffff', '#bfe9ff', '#7fd0ff'], shape: 'circle', angle: -Math.PI / 2, spread: 1.6, speed: 340, size: 7, gravity: 900 });
            F.el.animate([{ transform: F.el.style.transform, opacity: 1 }, { transform: `translate(${T.x - F.w / 2}px,${T.y - 40}px) rotate(-200deg) scale(.6)`, opacity: 0 }], { duration: 650, easing: 'cubic-bezier(.3,0,.4,1)', fill: 'forwards' });
            line.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, fill: 'forwards' });
          }
        }
      }
    });
    function answer(F, e) {
      if (answered || !c.alive) return; answered = true;
      const good = fish.find(f => f.o === w);
      if (F.o === w) {
        F.mode = 'catch'; F.t = 0; F.el.classList.add('yes'); fish.forEach(f => { if (f !== F) { f.mode = 'flee'; f.vx = (f.vx > 0 ? 1 : -1) * 260; f.el.classList.add('gone'); } });
        c.good(w, e.clientX, e.clientY); c.finish(2000);
      } else {
        F.el.classList.add('no'); F.mode = 'flee'; F.vx = (F.vx > 0 ? 1 : -1) * 320; good.el.classList.add('hint'); good.vx *= .25;
        FX.puff(e.clientX, e.clientY, '#cfe8ff');
        c.bad(w, e.clientX, e.clientY); c.reveal(w); c.finish(2100);
      }
    }
  }
};

/* ---------- 2. Puxikak: globoak ---------- */
GAMES.puxikak = {
  name: 'Puxikak', color: '#ff5c7a', color2: '#b8285a', eu: 'Lehertu puxika zuzena!', es: '¡Explota el globo correcto antes de que se escape!',
  play(st, c) {
    const w = c.words(1)[0], opts = c.options(w, 3);
    st.innerHTML = `<div class="g g-sky"><div class="sun"></div>
      <div class="cl c1">${ART.cloud()}</div><div class="cl c2">${ART.cloud()}</div><div class="cl c3">${ART.cloud()}</div>
      <div class="hills">${ART.hills()}</div><div class="arena"></div><div class="qtop">${plaque(w.eu)}</div></div>`;
    const ar = $('.arena', st), W = ar.clientWidth, H = ar.clientHeight;
    const cols = shuffle(['#ff4d6d', '#3fb6ff', '#ffb02e', '#3fcf6e', '#9b6bff', '#ff5cc8']);
    const bw = Math.min(124, W / 3 - 12), bh = bw * 1.72;
    const pos = shuffle([0, 1, 2]);
    let answered = false;
    const bs = opts.map((o, i) => {
      const b = el('bln', `${ART.balloon(cols[i])}<div class="blabel ${fit(o.es)}">${esc(o.es)}</div>`); b.style.width = bw + 'px'; b.style.height = bh + 'px'; ar.appendChild(b);
      const B = { el: b, o, col: cols[i], x0: pos[i] * (W / 3) + (W / 3 - bw) / 2, y: H * .5 + Math.random() * H * .45, v: (H + 160) / (13 + Math.random() * 3), ph: Math.random() * 6, gone: false };
      onTap(b, e => answer(B, e)); return B;
    });
    c.loop((dt, now) => {
      for (const B of bs) {
        if (B.gone) continue;
        B.y -= B.v * dt * (answered ? 1.8 : 1);
        B.el.style.transform = `translate(${B.x0 + Math.sin(now / 700 + B.ph) * 10}px,${B.y}px) rotate(${Math.sin(now / 900 + B.ph) * 4}deg)`;
        if (B.y < -bh - 10) { if (answered) B.gone = true; else B.y = H + 20 + Math.random() * 60; }
      }
    });
    function pop(B, x, y) {
      B.gone = true; Snd.pop(); B.el.classList.add('pop');
      FX.emit(x, y, { n: 20, colors: [B.col, shade(B.col, -.2), shade(B.col, .3)], speed: 420, size: 9, gravity: 700, life: .8 }); FX.ring(x, y, '#fff', 60);
    }
    function answer(B, e) {
      if (answered || !c.alive || B.gone) return; answered = true;
      const r = B.el.getBoundingClientRect(), px = r.left + r.width / 2, py = r.top + r.width * .55;
      pop(B, px, py);
      if (B.o === w) { c.good(w, px, py); c.finish(900); }
      else { const g = bs.find(b => b.o === w); g.el.classList.add('hint'); c.bad(w, px, py); c.reveal(w); c.finish(2000); }
    }
  }
};

/* ---------- 3. Igela: igela nenufarretan ---------- */
GAMES.igela = {
  name: 'Igela', color: '#18a0d8', color2: '#0a5a8a', eu: 'Salto egin nenufar zuzenera!', es: '¡Salta al nenúfar con la traducción correcta!',
  play(st, c) {
    const w = c.words(1)[0], opts = c.options(w, 3);
    st.innerHTML = `<div class="g g-pond"><div class="caustics"></div>
      <div class="bank-top"></div><div class="reeds l">${ART.reeds()}</div><div class="reeds r">${ART.reeds(true)}</div>
      <div class="ripples">${Array.from({ length: 5 }, (_, i) => `<i style="left:${10 + rand(80)}%;top:${30 + rand(50)}%;animation-delay:${-i * 1.3}s"></i>`).join('')}</div>
      <div class="bank-bot"><div class="stone"></div></div>
      <div class="arena"><div class="frog"><div class="fshadow"></div>${ART.frog()}</div></div>
      <div class="qtop">${plaque(w.eu)}</div></div>`;
    const ar = $('.arena', st), frog = $('.frog', st), W = ar.clientWidth, H = ar.clientHeight;
    const pw = Math.min(136, W * .38), ph = pw * (100 / 120);
    let answered = false, tt = 0;
    const fw = frog.offsetWidth, fh = frog.offsetHeight;
    const sr = $('.stone', st).getBoundingClientRect(), ar0 = ar.getBoundingClientRect();
    const fx0 = W / 2 - fw / 2, fy0 = sr.top - ar0.top + sr.height * .55 - fh;
    frog.style.transform = `translate(${fx0}px,${fy0}px)`;
    const lanes = shuffle([0, 1, 2]), top0 = H * .19, gap = Math.max(ph + 8, (fy0 - 40 - top0 - ph) / 2.2);
    const pads = opts.map((o, i) => {
      const p = el('pad', `${ART.pad(i === 1)}<div class="chip2 plabel ${fit(o.es)}">${esc(o.es)}</div>`); p.style.width = pw + 'px'; p.style.height = ph + 'px'; ar.insertBefore(p, frog);
      const P = { el: p, o, i, x: 0, y: top0 + lanes[i] * gap, sp: (.34 + Math.random() * .16) * (lanes[i] % 2 ? -1 : 1), ph: Math.random() * 6 }; P.m = Math.max(8, ($('.plabel', p).offsetWidth - pw) / 2 + 6); onTap(p, e => answer(P, e)); return P;
    });
    c.loop((dt, now) => {
      if (!answered) tt += dt;
      for (const P of pads) {
        if (!answered) P.x = P.m + Math.max(0, W - pw - 2 * P.m) * (.5 + .5 * Math.sin(tt * P.sp + P.ph));
        P.el.style.transform = `translate(${P.x}px,${P.y + Math.sin(now / 800 + P.i) * 4}px) rotate(${Math.sin(now / 1300 + P.i * 2) * 5}deg)`;
      }
    });
    function answer(P, e) {
      if (answered || !c.alive) return; answered = true;
      const x1 = P.x + pw / 2 - fw / 2, y1 = P.y + ph * .5 - fh * .72, mx = (fx0 + x1) / 2, my = Math.min(fy0, y1) - 110;
      Snd.jump();
      frog.animate([
        { transform: `translate(${fx0}px,${fy0}px) scale(1,1)` },
        { transform: `translate(${fx0}px,${fy0 + 6}px) scale(1.18,.8)`, offset: .14 },
        { transform: `translate(${mx}px,${my}px) scale(.86,1.15)`, offset: .55 },
        { transform: `translate(${x1}px,${y1}px) scale(.98,.72)`, offset: .9 },
        { transform: `translate(${x1}px,${y1}px) scale(.82,.82)` }], { duration: 700, easing: 'ease-in-out', fill: 'forwards' });
      c.after(640, () => {
        const pr = P.el.getBoundingClientRect(), cx = pr.left + pr.width / 2, cy = pr.top + pr.height / 2;
        P.el.animate([{ scale: 1 }, { scale: .9 }, { scale: 1 }], { duration: 300 });
        FX.ring(cx, cy, '#d6f3ff', 80);
        if (P.o === w) {
          P.el.classList.add('ok'); FX.sparkle(cx, cy - 30, 14); c.good(w, cx, cy - 40);
          frog.animate([{ transform: `translate(${x1}px,${y1}px) scale(.82)` }, { transform: `translate(${x1}px,${y1 - 30}px) scale(.85,.9)` }, { transform: `translate(${x1}px,${y1}px) scale(.82)` }], { duration: 380, delay: 150, fill: 'forwards' });
          c.finish(1200);
        } else {
          P.el.classList.add('sink');
          c.after(260, () => {
            Snd.splash(); frog.animate([{ opacity: 1, transform: `translate(${x1}px,${y1}px) scale(.82)` }, { opacity: 0, transform: `translate(${x1}px,${y1 + 30}px) scale(.4)` }], { duration: 380, fill: 'forwards' });
            FX.emit(cx, cy, { n: 24, colors: ['#ffffff', '#bfe9ff', '#7fd0ff'], shape: 'circle', angle: -Math.PI / 2, spread: 2, speed: 300, size: 8, gravity: 800 }); FX.ring(cx, cy, '#fff', 110);
          });
          pads.find(x => x.o === w).el.classList.add('hint');
          c.bad(w, cx, cy); c.reveal(w);
          c.after(1300, () => frog.animate([{ opacity: 0, transform: `translate(${fx0}px,${fy0 + 20}px)` }, { opacity: 1, transform: `translate(${fx0}px,${fy0}px)` }], { duration: 400, fill: 'forwards' }));
          c.finish(2300);
        }
      });
    }
  }
};

/* ---------- 4. Lotu: bikoteak lotu ---------- */
GAMES.lotu = {
  name: 'Lotu', color: '#5b5cf0', color2: '#2a1f9e', eu: 'Lotu hitz bakoitza bere itzulpenarekin', es: 'Une cada palabra con su traducción',
  play(st, c) {
    const ws = c.words(5);
    const L = shuffle(ws.map((w, i) => i)), R = shuffle(ws.map((w, i) => i));
    st.innerHTML = `<div class="g g-link"><div class="dots-bg"></div>
      <div class="qtop"><div class="plq"><span class="plq-k">Euskara ⟷ Gaztelania</span><span class="plq-w sm">Lotu bikoteak</span></div><div class="qhint">Ukitu hitz bat eta gero bere bikotea · <i>Toca una palabra y luego su pareja</i></div></div>
      <div class="lk-board"><svg class="lk-lines"></svg><div class="lk-cols"><div class="col l">${L.map((i, n) => `<button class="lk eu ${fit(ws[i].eu)}" data-s="l" data-i="${i}" style="--d:${n * .06}s">${esc(ws[i].eu)}</button>`).join('')}</div>
      <div class="col r">${R.map((i, n) => `<button class="lk ${fit(ws[i].es)}" data-s="r" data-i="${i}" style="--d:${n * .06 + .03}s">${esc(ws[i].es)}</button>`).join('')}</div></div></div></div>`;
    const svg = $('.lk-lines', st), board = $('.lk-board', st);
    let sel = null, matched = 0;
    function link(a, b) {
      const br = board.getBoundingClientRect(), [l, r] = a.dataset.s === 'l' ? [a, b] : [b, a];
      const lr = l.getBoundingClientRect(), rr = r.getBoundingClientRect();
      const x1 = lr.right - br.left - 4, y1 = lr.top + lr.height / 2 - br.top, x2 = rr.left - br.left + 4, y2 = rr.top + rr.height / 2 - br.top, mx = (x1 + x2) / 2;
      const ns = 'http://www.w3.org/2000/svg', p = document.createElementNS(ns, 'path');
      p.setAttribute('d', `M${x1} ${y1}C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}`); p.setAttribute('class', 'lkp'); svg.appendChild(p);
      const len = p.getTotalLength(); p.style.strokeDasharray = len; p.style.strokeDashoffset = len; p.getBoundingClientRect(); p.style.strokeDashoffset = 0;
      [[x1, y1], [x2, y2]].forEach(([x, y]) => { const d = document.createElementNS(ns, 'circle'); d.setAttribute('cx', x); d.setAttribute('cy', y); d.setAttribute('r', 5); d.setAttribute('class', 'lkd'); svg.appendChild(d); });
    }
    $$('.lk', st).forEach(b => onTap(b, e => {
      if (!c.alive || b.classList.contains('done')) return;
      Snd.tap();
      if (!sel || sel.dataset.s === b.dataset.s) { if (sel) sel.classList.remove('sel'); sel = b; b.classList.add('sel'); return; }
      const a = sel; sel = null; a.classList.remove('sel');
      if (a.dataset.i === b.dataset.i) {
        const w = ws[+b.dataset.i];[a, b].forEach(x => x.classList.add('done')); link(a, b);
        matched++; c.good(w, e.clientX, e.clientY);
        if (matched === ws.length) { const p = elXY(board); FX.sparkle(p.x, p.y, 20); c.finish(900); }
      } else {
        const eu = a.dataset.s === 'l' ? a : b; const w = ws[+eu.dataset.i];
        [a, b].forEach(x => { x.classList.remove('shake'); void x.offsetWidth; x.classList.add('shake'); setTimeout(() => x.classList.remove('shake'), 500); });
        c.bad(w, e.clientX, e.clientY, false);
      }
    }));
  }
};

/* ---------- 5. Memoria: bikoteak aurkitu ---------- */
GAMES.memoria = {
  name: 'Memoria', color: '#e0457b', color2: '#7a1f6b', eu: 'Aurkitu bikoteak!', es: 'Encuentra las parejas (euskera + castellano)',
  play(st, c) {
    const ws = c.words(4);
    const cards = shuffle(ws.flatMap((w, i) => [{ i, s: 'eu', t: w.eu }, { i, s: 'es', t: w.es }]));
    st.innerHTML = `<div class="g g-mem"><div class="felt"></div>
      <div class="qtop"><div class="plq"><span class="plq-k">Memoria</span><span class="plq-w sm">Bikoteak · Parejas</span></div></div>
      <div class="mgrid">${cards.map((k, n) => `<div class="mc" data-n="${n}" style="--d:${n * .05}s"><div class="in"><div class="ba">${ART.cardBack()}</div><div class="fa ${k.s} ${fit(k.t)}"><em>${k.s.toUpperCase()}</em><span>${esc(k.t)}</span><i class="okb">${ICON.check}</i></div></div></div>`).join('')}</div></div>`;
    let open = [], lock = false, matched = 0;
    $$('.mc', st).forEach(m => onTap(m, e => {
      if (!c.alive || lock || m.classList.contains('f')) return;
      Snd.flip(); m.classList.add('f'); open.push(m);
      if (open.length < 2) return;
      const [a, b] = open, A = cards[+a.dataset.n], B = cards[+b.dataset.n]; open = [];
      if (A.i === B.i) {
        matched++; setTimeout(() => { [a, b].forEach(x => { x.classList.add('m'); const p = elXY(x); FX.sparkle(p.x, p.y, 8); }); }, 300);
        c.good(ws[A.i], e.clientX, e.clientY);
        if (matched === ws.length) c.finish(1100);
      } else { lock = true; c.after(950, () => { [a, b].forEach(x => { x.classList.remove('f'); }); Snd.flip(); lock = false; }); }
    }));
  }
};

/* ---------- 6. Egia ala gezurra ---------- */
GAMES.egia = {
  name: 'Egia ala gezurra', color: '#14a89a', color2: '#0b4f6e', eu: 'Itzulpena zuzena da ala ez?', es: '¿La traducción es correcta? Toca ✔ o ✖ (o desliza)',
  play(st, c) {
    const ws = c.words(5); let i = 0, cur = null, lock = false;
    st.innerHTML = `<div class="g g-tf"><div class="tf-bg"></div>
      <div class="qtop"><div class="plq"><span class="plq-k">Egia ala gezurra?</span><span class="plq-w sm">¿Verdadero o falso?</span></div><div class="tdots">${ws.map(() => '<i></i>').join('')}</div></div>
      <div class="tf-area"><div class="tf-stack"><div class="tf-ghost g2"></div><div class="tf-ghost g1"></div><div class="tf-card"></div></div></div>
      <div class="tf-btns"><button class="tf-no">${ICON.cross}<small>Gezurra</small></button><div class="tf-sw">${ICON.swipe}</div><button class="tf-yes">${ICON.check}<small>Egia</small></button></div></div>`;
    const area = $('.tf-area', st), dots = $$('.tdots i', st);
    let card = $('.tf-card', st);
    function show() {
      if (!c.alive) return;
      if (i >= ws.length) { c.finish(250); return; }
      const w = ws[i], truth = Math.random() < .5, shown = truth ? w : (c.distractors(w, 1)[0] || w);
      cur = { w, truth: shown === w };
      const nc = el('tf-card', `<div class="tf-k">Euskaraz</div><div class="tf-eu">${esc(w.eu)}</div><div class="tf-eq"><i></i><b>=</b><i></i></div><div class="tf-k">Gaztelaniaz</div><div class="tf-es ${fit(shown.es)}">${esc(shown.es)}</div>
        <div class="stamp yes">EGIA</div><div class="stamp no">GEZURRA</div>`);
      card.replaceWith(nc); card = nc; bindSwipe(card);
      dots.forEach((d, k) => { d.className = k < i ? 'done' : k === i ? 'cur' : ''; }); lock = false;
    }
    function answer(v, e) {
      if (!cur || lock || !c.alive) return; lock = true;
      const ok = v === cur.truth, p = e && e.clientX != null ? { x: e.clientX, y: e.clientY } : elXY(card);
      if (ok) {
        card.querySelector(v ? '.stamp.yes' : '.stamp.no').style.opacity = 1;
        card.classList.add(v ? 'go-r' : 'go-l'); Snd.swish(); c.good(cur.w, p.x, p.y);
        i++; c.after(520, show);
      } else {
        card.style.transition = 'transform .3s var(--spring)'; card.style.transform = '';
        $$('.stamp', card).forEach(s => s.style.opacity = 0);
        card.classList.add('wrong');
        card.insertAdjacentHTML('afterbegin', `<div class="tf-bad">${ICON.cross}Oker! · <i>Has fallado</i></div>`);
        const es = $('.tf-es', card);
        if (cur.truth) es.insertAdjacentHTML('afterend', `<div class="tf-fix">Bai, zuzena zen · <i>Sí, era correcta</i></div>`);
        else { es.classList.add('strike'); es.insertAdjacentHTML('afterend', `<div class="tf-fix">${ICON.check}<b>${esc(cur.w.es)}</b></div>`); }
        c.bad(cur.w, p.x, p.y);
        i++; c.after(2600, () => { card.classList.add(v ? 'go-r' : 'go-l'); c.after(380, show); });
      }
    }
    function bindSwipe(cd) {
      let x0 = null, dx = 0; const sy = $('.stamp.yes', cd), sn = $('.stamp.no', cd);
      cd.addEventListener('pointerdown', e => { if (lock) return; x0 = e.clientX; dx = 0; cd.setPointerCapture(e.pointerId); cd.style.transition = 'none'; });
      cd.addEventListener('pointermove', e => { if (x0 == null) return; dx = e.clientX - x0; cd.style.transform = `translateX(${dx}px) rotate(${dx / 16}deg)`; sy.style.opacity = clamp(dx / 90, 0, 1); sn.style.opacity = clamp(-dx / 90, 0, 1); });
      const up = e => { if (x0 == null) return; x0 = null; if (Math.abs(dx) > 75) answer(dx > 0, e); else { cd.style.transition = 'transform .35s var(--spring)'; cd.style.transform = ''; sy.style.opacity = 0; sn.style.opacity = 0; } };
      cd.addEventListener('pointerup', up); cd.addEventListener('pointercancel', up);
    }
    onTap($('.tf-yes', st), e => { squish(e.currentTarget); answer(true, e); });
    onTap($('.tf-no', st), e => { squish(e.currentTarget); answer(false, e); });
    show();
  }
};

/* ---------- 7. Letrak: hitza osatu ---------- */
GAMES.letrak = {
  name: 'Letrak', color: '#c0812f', color2: '#6b3a12', eu: 'Osatu hitza euskaraz!', es: 'Forma la palabra en euskera con las letras',
  play(st, c) {
    const ok = x => /^[a-zñ\- ]+$/i.test(x.eu) && x.eu.replace(/[- ]/g, '').length >= 3 && x.eu.replace(/[- ]/g, '').length <= 9;
    const w = c.words(1, ok)[0];
    const chars = [...w.eu.toUpperCase()];
    const letters = chars.filter(ch => ch !== ' ' && ch !== '-');
    let tiles = shuffle(letters); for (let k = 0; k < 5 && tiles.join('') === letters.join(''); k++) tiles = shuffle(letters);
    st.innerHTML = `<div class="g g-letters"><div class="wood"></div>
      <div class="qtop"><div class="note"><span class="pin"></span><span class="plq-k">Nola esaten da euskaraz? · <i>¿Cómo se dice?</i></span><span class="note-w ${fit(w.es)}">${esc(w.es)}</span></div></div>
      <div class="lt-main"><div class="slots"><div class="sgrp">${chars.map(ch => ch === ' ' ? '</div><div class="slot fix sp"></div><div class="sgrp">' : ch === '-' ? '<div class="slot fix">-</div>' : '<div class="slot"></div>').join('')}</div></div>
      <div class="tiles">${tiles.map((t, k) => `<button class="tile" style="--r:${(Math.random() * 10 - 5).toFixed(1)}deg;--d:${k * .04}s">${t}</button>`).join('')}</div>
      <button class="hintb glass">${ICON.bulb} Laguntza · <i>Pista</i></button></div></div>`;
    const slots = $$('.slot', st), hb = $('.hintb', st), nL = letters.length; let pos = 0, errs = 0, hints = 0, fin = false;
    { const sl = $('.slots', st), n = chars.length, words = chars.join('').split(' '), longest = Math.max(...words.map(x => x.length)), k = n <= 10 ? n : longest; sl.style.setProperty('--sw', clamp((sl.clientWidth - 24 - (k - 1) * 5) / k, 20, 38) + 'px'); }
    const skip = () => { while (pos < chars.length && (chars[pos] === ' ' || chars[pos] === '-')) pos++; };
    skip();
    // Pistak ez dira akatsak: hurrengo letra jartzen dute. Hitz erdia baino gehiago pistaz osatuz gero, errepasatzeko zerrendara doa (zigorrik gabe).
    function put(t, byHint) {
      const s = slots[pos], k = pos; pos++; skip();
      if (byHint) s.classList.add('h');
      const tr = t.getBoundingClientRect(), sr = s.getBoundingClientRect();
      const r0 = parseFloat(getComputedStyle(t).getPropertyValue('--r')) || 0;
      t.classList.add('fly'); t.style.zIndex = 5;
      t.animate([{ transform: `rotate(${r0}deg)` }, { transform: `translate(${sr.left - tr.left + (sr.width - tr.width) / 2}px,${sr.top - tr.top + (sr.height - tr.height) / 2}px) scale(${sr.width / tr.width}) rotate(0deg)` }], { duration: 260, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'forwards' })
        .onfinish = land;
      function land() { if (s.classList.contains('f')) return; t.classList.add('u'); s.textContent = chars[k]; s.classList.add('f'); Snd.drop(); }
      setTimeout(land, 300); // animazioa geldituz gero ere (fitxa atzeko planoan...), letra beti jartzen da
      if (pos >= chars.length) {
        fin = true; hb.classList.add('off');
        c.after(320, () => {
          const sl = $('.slots', st), p = elXY(sl); sl.classList.add('win');
          if (hints * 2 > nL) c.assisted(w, p.x, p.y); else c.good(w, p.x, p.y);
          c.finish(hints * 2 > nL ? 1700 : 1200);
        });
      }
    }
    function fail() {
      fin = true; hb.classList.add('off');
      slots.forEach((s, k) => { if (k >= pos && !s.classList.contains('fix')) { s.textContent = chars[k]; s.classList.add('r'); } });
      const p = elXY($('.slots', st)); c.bad(w, p.x, p.y); c.finish(2200);
    }
    $$('.tile', st).forEach(t => onTap(t, () => {
      if (fin || !c.alive || t.classList.contains('fly')) return;
      if (t.textContent === chars[pos]) { Snd.tap(); put(t, false); }
      else { errs++; t.classList.remove('shake'); void t.offsetWidth; t.classList.add('shake'); Snd.osc(200, 0, .14, { type: 'square', v: .05 }); buzz(40); if (errs >= 3) fail(); }
    }));
    onTap(hb, () => {
      if (fin || !c.alive) return;
      const t = $$('.tile', st).find(x => !x.classList.contains('fly') && x.textContent === chars[pos]); if (!t) return;
      hints++; Snd.sparkle(); squish(hb); put(t, true);
    });
  }
};

/* ---------- 8. Opariak: es → eu, opari zuzena ireki ---------- */
GAMES.opariak = {
  name: 'Opariak', color: '#d23a6e', color2: '#5e1650', eu: 'Ireki opari zuzena!', es: 'Abre el regalo con la palabra en euskera',
  play(st, c) {
    const w = c.words(1)[0], opts = c.options(w, 4);
    const gc = shuffle([['#7b5cff', '#ffd34d'], ['#ff5c7a', '#ffffff'], ['#2ec4b6', '#ff5c9a'], ['#ffb02e', '#7b5cff'], ['#43c0f6', '#ffd34d']]);
    st.innerHTML = `<div class="g g-gift"><div class="bokeh">${Array.from({ length: 10 }, (_, i) => `<i style="left:${rand(100)}%;top:${rand(100)}%;--s:${20 + rand(50)}px;animation-delay:${-i * .9}s"></i>`).join('')}</div>
      <div class="garland">${ART.garland()}</div>
      <div class="qtop">${plaque(w.es, 'Gaztelaniaz', 'es')}<div class="qhint">Nola esaten da euskaraz? · <i>¿Cómo se dice en euskera?</i></div></div>
      <div class="gifts">${opts.map((o, i) => `<button class="gift" data-i="${i}" style="--d:${i * .08}s"><div class="gbox">${ART.gift(gc[i][0], gc[i][1])}</div><div class="gtag ${fit(o.eu)}"><i></i>${esc(o.eu)}</div></button>`).join('')}</div></div>`;
    let answered = false; const gs = $$('.gift', st);
    gs.forEach(g => onTap(g, e => {
      if (answered || !c.alive) return; answered = true;
      const o = opts[+g.dataset.i], r = $('.gbox', g).getBoundingClientRect(), px = r.left + r.width / 2, py = r.top + r.height * .4;
      g.classList.add('open'); Snd.open();
      if (o === w) { g.classList.add('ok'); FX.burst(px, py, ['#ffd34d', '#ffffff', '#ff5c9a', '#2ed3a0']); FX.sparkle(px, py - 20, 16); c.good(w, px, py - 30); c.finish(1100); }
      else {
        g.classList.add('no'); FX.puff(px, py, '#cfc8e8');
        const rg = gs[opts.indexOf(w)]; c.after(450, () => { rg.classList.add('open', 'ok', 'hint'); const rr = $('.gbox', rg).getBoundingClientRect(); FX.sparkle(rr.left + rr.width / 2, rr.top + rr.height * .4, 10); });
        c.bad(w, px, py); c.reveal(w); c.finish(2100);
      }
    }));
  }
};
