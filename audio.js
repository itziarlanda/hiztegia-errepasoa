/* Hiztegia — soinua: efektuak eta musika sintetizatuak (WebAudio). Ez dago audio fitxategirik. */
'use strict';

const Snd = {
  ctx: null, master: null, sfx: null, mus: null, noiseBuf: null,
  on: (() => { try { return JSON.parse(localStorage.getItem('hz_snd') ?? 'true'); } catch (e) { return true; } })(),
  music: (() => { try { return JSON.parse(localStorage.getItem('hz_mus') ?? 'true'); } catch (e) { return true; } })(),

  init() {
    if (!this.ctx) {
      try {
        const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
        const c = this.ctx = new C();
        const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(c.destination);
        this.master = c.createGain(); this.master.gain.value = this.on ? 1 : 0; this.master.connect(comp);
        this.sfx = c.createGain(); this.sfx.gain.value = .9; this.sfx.connect(this.master);
        this.mus = c.createGain(); this.mus.gain.value = 0; this.mus.connect(this.master);
        // eko txiki bat musikarako
        const d = c.createDelay(1); d.delayTime.value = .36; const fb = c.createGain(); fb.gain.value = .28; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
        this.musIn = c.createGain(); this.musIn.connect(this.mus); this.musIn.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(this.mus);
        const len = c.sampleRate * 1.5, b = c.createBuffer(1, len, c.sampleRate), ch = b.getChannelData(0);
        for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
        this.noiseBuf = b;
        document.addEventListener('visibilitychange', () => { if (!this.ctx) return; if (document.hidden) { this.ctx.suspend(); if (this._el) this._el.pause(); } else { this.ctx.resume(); if (this._el && this.on) this._el.play().catch(() => { }); } });
      } catch (e) { this.ctx = null; return; }
    }
    if (this.ctx.state !== 'running') { try { this.ctx.resume(); } catch (e) { } }
    this.unlockIOS();
    this.startMusic();
  },
  /* iPhone: isilik-etengailua aktibatuta badago, WebAudio mututu egiten da. Saio-mota 'playback' jarri
     eta audio-elementu isil bat jotzen badugu, soinuak entzungo dira. */
  unlockIOS() {
    try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch (e) { }
    const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (!ios || !this.on) return;
    if (this._el) { if (this._el.paused) this._el.play().catch(() => { }); return; }
    try {
      const n = 4000, buf = new ArrayBuffer(44 + n), v = new DataView(buf), w = (o, t) => [...t].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
      w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
      v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true);
      for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
      const el = this._el = new Audio(URL.createObjectURL(new Blob([buf], { type: 'audio/wav' })));
      el.loop = true; el.setAttribute('playsinline', ''); el.volume = .01; el.play().catch(() => { });
    } catch (e) { }
  },
  setOn(v) {
    this.on = v; try { localStorage.setItem('hz_snd', JSON.stringify(v)); } catch (e) { }
    this.init(); if (this.master) this.master.gain.setTargetAtTime(v ? 1 : 0, this.ctx.currentTime, .05);
    if (!v && this._el) this._el.pause();
  },
  setMusic(v) {
    this.music = v; try { localStorage.setItem('hz_mus', JSON.stringify(v)); } catch (e) { }
    this.init(); if (this.mus) this.mus.gain.setTargetAtTime(v ? .55 : 0, this.ctx.currentTime, .3);
  },

  /* oinarrizko osagaiak */
  osc(f, t0, d, { type = 'sine', v = .2, f2, attack = .005, dest, q } = {}) {
    const c = this.ctx; if (!c) return;
    const t = c.currentTime + t0, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + attack); g.gain.exponentialRampToValueAtTime(.0008, t + d);
    o.connect(g); g.connect(dest || this.sfx); o.start(t); o.stop(t + d + .05);
  },
  noise(t0, d, { v = .2, type = 'bandpass', f = 1200, f2, q = 1, dest } = {}) {
    const c = this.ctx; if (!c) return;
    const t = c.currentTime + t0, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; fl.type = type; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + d); fl.Q.value = q;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d);
    s.connect(fl); fl.connect(g); g.connect(dest || this.sfx); s.start(t, Math.random() * .5); s.stop(t + d + .05);
  },
  bell(f, t0 = 0, v = .14, d = .5) { this.osc(f, t0, d, { type: 'sine', v }); this.osc(f * 2.01, t0, d * .5, { type: 'sine', v: v * .35 }); this.osc(f * 3.02, t0, d * .25, { type: 'sine', v: v * .12 }); },

  /* efektuak */
  tap() { if (!this.ctx) return; this.osc(780, 0, .06, { type: 'sine', v: .12, f2: 620 }); this.noise(0, .03, { v: .05, f: 3000, q: 2 }); },
  ok() { if (!this.ctx) return; this.bell(1046.5, 0, .14, .45); this.bell(1568, .08, .12, .6); this.osc(2093, .14, .25, { v: .04 }); },
  bad() { if (!this.ctx) return; this.osc(196, 0, .32, { type: 'triangle', v: .2, f2: 110 }); this.osc(185, 0, .32, { type: 'sine', v: .12, f2: 98 }); this.noise(0, .12, { v: .08, type: 'lowpass', f: 600 }); },
  pop() { if (!this.ctx) return; this.noise(0, .09, { v: .35, f: 1800, q: .8 }); this.osc(900, 0, .08, { type: 'triangle', v: .12, f2: 180 }); },
  whoosh() { if (!this.ctx) return; this.noise(0, .32, { v: .12, f: 400, f2: 2600, q: 1.4 }); },
  splash() { if (!this.ctx) return; this.noise(0, .5, { v: .25, type: 'lowpass', f: 2400, f2: 300 }); this.noise(.05, .25, { v: .1, f: 3500, q: .7 }); },
  jump() { if (!this.ctx) return; this.osc(320, 0, .22, { type: 'sine', v: .16, f2: 880 }); },
  laser() { if (!this.ctx) return; this.osc(1600, 0, .18, { type: 'square', v: .05, f2: 220 }); this.osc(1200, 0, .2, { type: 'sawtooth', v: .03, f2: 150 }); },
  boom() { if (!this.ctx) return; this.noise(0, .7, { v: .4, type: 'lowpass', f: 1400, f2: 80 }); this.osc(90, 0, .5, { type: 'sine', v: .3, f2: 35 }); },
  whack() { if (!this.ctx) return; this.noise(0, .1, { v: .35, type: 'lowpass', f: 900 }); this.osc(240, 0, .12, { type: 'square', v: .06, f2: 90 }); this.osc(1400, 0, .04, { type: 'sine', v: .06 }); },
  flip() { if (!this.ctx) return; this.noise(0, .07, { v: .12, f: 2400, f2: 1200, q: 1.5 }); },
  reel() { if (!this.ctx) return; for (let i = 0; i < 8; i++) this.noise(i * .045, .02, { v: .1, f: 4000, q: 3 }); },
  engine(on) { /* lekua etorkizunerako */ },
  sparkle() { if (!this.ctx) return; [2093, 2637, 3136, 4186].forEach((f, i) => this.osc(f, i * .05, .18, { v: .035 })); },
  open() { if (!this.ctx) return; this.noise(0, .18, { v: .14, f: 900, f2: 2600, q: 1 }); this.bell(784, .05, .08, .3); },
  win() { if (!this.ctx) return; [523.3, 659.3, 784, 1046.5, 784, 1046.5, 1318.5].forEach((f, i) => this.bell(f, i * .1, .11, .45)); },
  swish() { if (!this.ctx) return; this.noise(0, .18, { v: .1, f: 1800, f2: 700, q: 1.2 }); },
  drop() { if (!this.ctx) return; this.osc(520, 0, .08, { type: 'triangle', v: .12, f2: 760 }); this.noise(0, .04, { v: .08, f: 2200, q: 2 }); },

  /* musika sortzailea: marimba leuna, I–vi–IV–V */
  _mt: 0, _step: 0, _timer: null,
  startMusic() {
    if (this._timer || !this.ctx) return;
    this.mus.gain.setTargetAtTime(this.music ? .55 : 0, this.ctx.currentTime, .5);
    this._mt = this.ctx.currentTime + .15; this._step = 0;
    const tick = () => {
      const c = this.ctx; if (!c) return;
      while (this._mt < c.currentTime + .3) { this._note(this._step, this._mt); this._mt += 60 / 92 / 2; this._step++; }
    };
    this._timer = setInterval(tick, 60); tick();
  },
  _prog: [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]],
  _scale: [0, 2, 4, 7, 9, 12, 14, 16],
  _mel: 4,
  _note(step, t) {
    const c = this.ctx, root = 261.63, chordI = Math.floor(step / 16) % 4, chord = this._prog[chordI], inBar = step % 16;
    const fr = s => root * Math.pow(2, s / 12);
    const pl = (f, d, v, type = 'triangle') => {
      const o = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
      o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0006, t + d);
      o.connect(lp); lp.connect(g); g.connect(this.musIn); o.start(t); o.stop(t + d + .05);
    };
    if (inBar % 8 === 0) pl(fr(chord[0] - 24), 1.4, .16, 'sine');
    if (inBar % 8 === 4) pl(fr(chord[0] - 17), .9, .08, 'sine');
    if (inBar % 4 === 2) chord.forEach(s => pl(fr(s), .5, .035));
    // melodia: ausazko ibilbidea eskala pentatonikoan
    const r = Math.random();
    if ((inBar % 2 === 0 && r < .55) || r < .12) {
      this._mel = Math.max(0, Math.min(this._scale.length - 1, this._mel + [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)]));
      pl(fr(this._scale[this._mel] + 12), .7, .055);
    }
  },
};
const buzz = ms => { try { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive) && Snd.on !== false) navigator.vibrate(ms); } catch (e) { } };
