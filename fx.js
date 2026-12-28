/* Hiztegia — partikulak (canvas bakarra pantaila osoan) eta efektu bisualak. */
'use strict';

const FX = {
  cv: null, cx: null, parts: [], running: false, dpr: 1, ox: 0, oy: 0, w: 0, h: 0,
  PAL: ['#ffd34d', '#ff5c9a', '#2ed3a0', '#43c0f6', '#a77bff', '#ff8a3d', '#ffffff'],
  init(canvas) {
    this.cv = canvas; this.cx = canvas.getContext('2d');
    const rs = () => {
      const r = canvas.parentElement.getBoundingClientRect();
      this.dpr = Math.min(window.devicePixelRatio || 1, 2); this.w = r.width; this.h = r.height; this.ox = r.left; this.oy = r.top;
      canvas.width = r.width * this.dpr; canvas.height = r.height * this.dpr;
    };
    rs(); window.addEventListener('resize', rs); this._rs = rs;
  },
  _p(x, y, o) {
    const a = o.angle != null ? o.angle + (Math.random() - .5) * (o.spread ?? Math.PI * 2) : Math.random() * Math.PI * 2;
    const sp = (o.speed ?? 260) * (.35 + Math.random() * .75);
    return {
      x: x - this.ox, y: y - this.oy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: o.gravity ?? 520, drag: o.drag ?? 1.6,
      life: 0, max: (o.life ?? .9) * (.7 + Math.random() * .6), size: (o.size ?? 7) * (.6 + Math.random() * .8),
      rot: Math.random() * 6.28, vr: (Math.random() - .5) * (o.spin ?? 14), shape: o.shape || 'rect',
      color: (o.colors || this.PAL)[Math.floor(Math.random() * (o.colors || this.PAL).length)], fade: o.fade ?? true, grow: o.grow || 0, glow: o.glow || false,
    };
  },
  emit(x, y, o = {}) {
    const n = o.n ?? 18; for (let i = 0; i < n; i++) this.parts.push(this._p(x, y, o));
    this._go();
  },
  /* konfetia goitik */
  rain(n = 90) {
    const r = this.cv.getBoundingClientRect();
    for (let i = 0; i < n; i++) {
      const p = this._p(r.left + Math.random() * r.width, r.top - 20 - Math.random() * 120, { angle: Math.PI / 2, spread: .6, speed: 120, gravity: 260, drag: .9, life: 2.6, size: 9, spin: 10 });
      p.shape = Math.random() < .5 ? 'rect' : 'circle'; p.wob = Math.random() * 6; this.parts.push(p);
    }
    this._go();
  },
  burst(x, y, colors) { this.emit(x, y, { n: 26, colors, speed: 380, size: 8 }); this.emit(x, y, { n: 10, shape: 'star', colors: ['#ffd34d', '#fff'], speed: 260, size: 11, gravity: 200 }); this.ring(x, y, '#ffffff'); },
  sparkle(x, y, n = 12) { this.emit(x, y, { n, shape: 'star', colors: ['#fff6c2', '#ffd34d', '#ffffff'], speed: 200, size: 9, gravity: 60, life: .8, glow: true }); },
  puff(x, y, color = '#d9d4ee') { this.emit(x, y, { n: 14, shape: 'circle', colors: [color, shade(color, -.1), '#ffffff'], speed: 120, size: 16, gravity: -60, drag: 3, life: .8, grow: 30 }); },
  ring(x, y, color = '#fff', size = 70) { this.parts.push({ x: x - this.ox, y: y - this.oy, vx: 0, vy: 0, g: 0, drag: 0, life: 0, max: .45, size: 8, grow: size * 2.2, rot: 0, vr: 0, shape: 'ring', color, fade: true }); this._go(); },
  _go() { if (!this.running) { this.running = true; this._last = performance.now(); requestAnimationFrame(t => this._f(t)); } },
  _f(t) {
    const dt = Math.min(.04, (t - this._last) / 1000); this._last = t;
    const c = this.cx, d = this.dpr; c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, this.w, this.h);
    const ps = this.parts;
    for (let i = ps.length - 1; i >= 0; i--) {
      const p = ps[i]; p.life += dt;
      if (p.life >= p.max) { ps.splice(i, 1); continue; }
      const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy = p.vy * k + p.g * dt;
      if (p.wob != null) p.vx += Math.sin(p.life * 4 + p.wob) * 30 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.size += p.grow * dt;
      const a = p.fade ? Math.min(1, (1 - p.life / p.max) * 1.8) : 1;
      c.globalAlpha = a; c.save(); c.translate(p.x, p.y); c.rotate(p.rot);
      if (p.glow) { c.shadowColor = p.color; c.shadowBlur = 10; }
      c.fillStyle = p.color; c.strokeStyle = p.color;
      const s = p.size;
      if (p.shape === 'rect') { c.scale(1, Math.abs(Math.cos(p.life * 7 + p.rot)) + .25); c.fillRect(-s / 2, -s * .35, s, s * .7); }
      else if (p.shape === 'circle') { c.beginPath(); c.arc(0, 0, s / 2, 0, 6.283); c.fill(); }
      else if (p.shape === 'star') { c.beginPath(); for (let j = 0; j < 10; j++) { const r = j % 2 ? s * .22 : s * .55, an = j * Math.PI / 5; c.lineTo(Math.cos(an) * r, Math.sin(an) * r); } c.closePath(); c.fill(); }
      else if (p.shape === 'ring') { c.lineWidth = 4 * (1 - p.life / p.max) + 1; c.beginPath(); c.arc(0, 0, s / 2, 0, 6.283); c.stroke(); }
      c.restore();
    }
    c.globalAlpha = 1;
    if (ps.length) requestAnimationFrame(t2 => this._f(t2)); else { this.running = false; c.clearRect(0, 0, this.w, this.h); }
  },
};

/* pantaila-dardara */
function shake(node, k = 1) {
  if (!node || !node.animate) return;
  const a = 7 * k;
  node.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${-a}px,${a * .4}px)` }, { transform: `translate(${a * .8}px,${-a * .5}px)` }, { transform: `translate(${-a * .5}px,${a * .3}px)` }, { transform: `translate(${a * .3}px,0)` }, { transform: 'translate(0,0)' }], { duration: 380, easing: 'ease-out' });
}
/* ukipen-erantzuna: elementu bat "zanpatu" */
function squish(node) { if (node && node.animate) node.animate([{ transform: 'scale(1)' }, { transform: 'scale(.9,.86)' }, { transform: 'scale(1.06,1.04)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'ease-out' }); }
