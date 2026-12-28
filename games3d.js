/* Hiztegia — 3D jolasak (Three.js, behar denean bakarrik kargatzen da). */
'use strict';

const T3 = {
  URLS: ['https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js', 'https://unpkg.com/three@0.170.0/build/three.module.min.js'],
  THREE: null, failed: false, p: null, renderer: null, supported: null,
  ok() { if (this.failed) return false; if (this.supported == null) { try { const c = document.createElement('canvas'); this.supported = !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { this.supported = false; } } return this.supported; },
  preload() { if (this.ok()) this.load().catch(() => { }); },
  load() {
    if (this.THREE) return Promise.resolve(this.THREE);
    if (!this.p) {
      const tryU = i => import(this.URLS[i]).catch(e => { if (i + 1 < this.URLS.length) return tryU(i + 1); throw e; });
      const fonts = document.fonts ? Promise.all(['700 64px Fredoka', '900 64px Nunito', '800 64px Nunito'].map(f => document.fonts.load(f))).catch(() => { }) : Promise.resolve();
      this.p = Promise.all([tryU(0), fonts]).then(([m]) => (this.THREE = m)).catch(e => { this.failed = true; throw e; });
    }
    return this.p;
  },
  mount(container) {
    const THREE = this.THREE;
    if (!this.renderer) {
      const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
      r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      r.outputColorSpace = THREE.SRGBColorSpace;
      r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.12;
      r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
      r.domElement.className = 'c3d';
      this.renderer = r;
    }
    container.appendChild(this.renderer.domElement);
    return this.renderer;
  },
};

/* ---------- 3D laguntzaileak ---------- */
function dispose3(obj) {
  obj.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { for (const k in m) { const v = m[k]; if (v && v.isTexture) v.dispose(); } m.dispose(); });
  });
}
function run3D(st, c, cls, build) {
  st.innerHTML = `<div class="g g3 ${cls}"><div class="m3"></div><div class="loader3"><div><i></i>Kargatzen… · <i>Cargando</i></div></div></div>`;
  const root = $('.g3', st);
  T3.load().then(THREE => {
    if (c.dead) return;
    const l = $('.loader3', st); if (l) l.remove();
    try { build(THREE, root, $('.m3', st)); }
    catch (e) { console.error(e); T3.failed = true; if (!c.dead) c.finish(0); }
  }).catch(() => { if (!c.dead) c.finish(0); });
}
function scene3(THREE, mount, c, fov = 45) {
  const r = T3.mount(mount), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(fov, 1, .1, 400);
  const S = { r, scene, cam, w: 0, h: 0, onResize: null };
  S.size = () => {
    const W = mount.clientWidth, H = mount.clientHeight;
    if (W && H && (W !== S.w || H !== S.h)) { S.w = W; S.h = H; r.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); if (S.onResize) S.onResize(); }
  };
  S.size();
  S.toScreen = v => { const p = v.clone().project(cam), rc = r.domElement.getBoundingClientRect(); return { x: rc.left + (p.x + 1) / 2 * rc.width, y: rc.top + (1 - p.y) / 2 * rc.height, z: p.z }; };
  const ray = new THREE.Raycaster(), nv = new THREE.Vector2();
  S.pick = (e, objs) => { const rc = r.domElement.getBoundingClientRect(); nv.set((e.clientX - rc.left) / rc.width * 2 - 1, -(e.clientY - rc.top) / rc.height * 2 + 1); ray.setFromCamera(nv, cam); return ray.intersectObjects(objs, true)[0]; };
  c.onKill(() => { dispose3(scene); r.renderLists.dispose(); r.domElement.remove(); });
  return S;
}
function roundRect(x, X, Y, W, H, R) { x.beginPath(); x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + H, R); x.arcTo(X + W, Y + H, X, Y + H, R); x.arcTo(X, Y + H, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.closePath(); }
function wrapText(x, text, maxW) {
  const words = text.split(' '), lines = []; let cur = '';
  for (const wd of words) { const t = cur ? cur + ' ' + wd : wd; if (x.measureText(t).width <= maxW || !cur) cur = t; else { lines.push(cur); cur = wd; } }
  if (cur) lines.push(cur); return lines;
}
/* testu-kartela canvas batean (3D testuretarako) */
function drawSign(cv, text, o = {}) {
  const x = cv.getContext('2d'), W = cv.width, H = cv.height, pad = o.pad ?? 10;
  x.clearRect(0, 0, W, H);
  roundRect(x, pad, pad, W - pad * 2, H - pad * 2, o.radius ?? 34);
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, o.bg1 || '#fffdf4'); g.addColorStop(1, o.bg2 || '#f4ead2'); x.fillStyle = g; x.fill();
  if (o.border) { x.lineWidth = o.bw || 10; x.strokeStyle = o.border; x.stroke(); }
  const fam = o.family || 'Nunito', wt = o.weight || 900, maxW = W - pad * 2 - (o.inset ?? 44), maxH = H - pad * 2 - (o.insetY ?? 26) - (o.arrow ? 34 : 0);
  let size = o.max || 92, lines = [text];
  x.font = `${wt} ${size}px ${fam}`; const one = Math.min(size, size * maxW / x.measureText(text).width, maxH / 1.1);
  if (one >= size * .6) { size = Math.floor(one); lines = [text]; }
  else for (; size >= 24; size -= 3) { x.font = `${wt} ${size}px ${fam}`; lines = wrapText(x, text, maxW); if (lines.length * size * 1.08 <= maxH && lines.every(l => x.measureText(l).width <= maxW)) break; }
  x.font = `${wt} ${size}px ${fam}`; x.fillStyle = o.fg || '#2a1d6b'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const lh = size * 1.08, cy = (o.arrow ? (H - 34) / 2 + 4 : H / 2), y0 = cy - (lines.length - 1) * lh / 2 + size * .05;
  lines.forEach((l, i) => x.fillText(l, W / 2, y0 + i * lh));
  if (o.arrow) { x.fillStyle = o.fg || '#2a1d6b'; x.globalAlpha = .55; x.beginPath(); x.moveTo(W / 2 - 22, H - pad - 40); x.lineTo(W / 2 + 22, H - pad - 40); x.lineTo(W / 2, H - pad - 16); x.closePath(); x.fill(); x.globalAlpha = 1; }
}
function canvasTex(THREE, r, cv) { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, r.capabilities.getMaxAnisotropy()); return t; }
function glowTex(THREE, inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, inner); g.addColorStop(.35, inner.replace(/[\d.]+\)$/, '.45)')); g.addColorStop(1, outer); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const spring = (s, target, dt, k = 170, d = 13) => { s.v += (target - s.x) * k * dt; s.v *= Math.exp(-d * dt); s.x += s.v * dt; return s.x; };
const lerp = (a, b, t) => a + (b - a) * t;

/* ===================== 4. SATORRAK (3D) ===================== */
GAMES.satorrak = {
  name: 'Satorrak', three: true, color: '#3fae4a', color2: '#1d5e2a', eu: 'Jo itzulpen zuzena duen satorra!', es: '¡Golpea al topo con la traducción correcta! (sin prisa)',
  play(st, c) {
    const w = c.words(1)[0], opts = c.options(w, 4);
    run3D(st, c, 'g-mole3', (THREE, root, mount) => {
      root.insertAdjacentHTML('beforeend', `<div class="qtop">${plaque(w.eu)}</div>`);
      const S = scene3(THREE, mount, c, 40), { scene, cam, r } = S;
      scene.fog = new THREE.Fog(0xbfe8ff, 24, 46);
      scene.add(new THREE.HemisphereLight(0xeaf7ff, 0x527d2c, 1.3));
      const sun = new THREE.DirectionalLight(0xfff0d2, 2.5); sun.position.set(-5, 13, 8); sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 40 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02;
      scene.add(sun);

      const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, ...o });
      const M = {
        fur: std(0x8a5634, { roughness: .9 }), belly: std(0xeec097), snout: std(0xf6cfae), nose: std(0xff6f9c, { roughness: .35 }),
        eye: std(0x150d28, { roughness: .15 }), white: new THREE.MeshBasicMaterial({ color: 0xffffff }), cheek: new THREE.MeshBasicMaterial({ color: 0xff8fb0, transparent: true, opacity: .6 }),
        wood: std(0xc08850, { flatShading: true }), woodDk: std(0x7a4f2a, { flatShading: true }), dirt: std(0x8c5b34, { roughness: 1, flatShading: true }), hole: new THREE.MeshBasicMaterial({ color: 0x1b0f08 }),
        leaf: std(0x4caf50, { flatShading: true }), leaf2: std(0x3e9a44, { flatShading: true }), trunk: std(0x8a5a33, { flatShading: true }), rock: std(0x9aa3ad, { flatShading: true }),
        hamRed: std(0xff4d5e, { roughness: .45 }), metal: std(0xd9dde6, { roughness: .3, metalness: .6 }), star: new THREE.MeshBasicMaterial({ color: 0xffd34d }),
      };
      const G = {
        body: new THREE.CapsuleGeometry(.5, .72, 8, 20), sph: new THREE.SphereGeometry(1, 22, 16), stick: new THREE.CylinderGeometry(.05, .05, 1, 8),
        board: new THREE.BoxGeometry(2.3, 1.0, .1), face: new THREE.PlaneGeometry(2.18, .9), hole: new THREE.CircleGeometry(.68, 32), rim: new THREE.TorusGeometry(.74, .18, 8, 30),
        clump: new THREE.DodecahedronGeometry(.14, 0), tooth: new THREE.BoxGeometry(.06, .07, .02), ico: new THREE.IcosahedronGeometry(1, 0),
      };

      /* lurra */
      const gg = new THREE.PlaneGeometry(70, 70, 70, 70); gg.rotateX(-Math.PI / 2);
      const pos = gg.attributes.position, col = [], cA = new THREE.Color(0x77cc4f), cB = new THREE.Color(0x58ad3c), tmp = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), z = pos.getZ(i), n = (Math.sin(x * 1.1) + Math.sin(z * 1.5 + x * .4) + Math.sin((x - z) * .7)) / 3;
        tmp.copy(cA).lerp(cB, .5 + .5 * n); col.push(tmp.r, tmp.g, tmp.b);
        const d = Math.hypot(x * .8, z + 1); if (d > 7) pos.setY(i, (Math.sin(x * .45) + Math.cos(z * .5)) * .35 * Math.min(1, (d - 7) / 5));
      }
      gg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); gg.computeVertexNormals();
      const ground = new THREE.Mesh(gg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true })); ground.receiveShadow = true; scene.add(ground);

      /* belar-mototsak eta loreak (instanced) */
      const asp0 = (mount.clientWidth || 375) / (mount.clientHeight || 700), RG = clamp(1.32 / asp0, 2.35, 3.05);
      const HOLES = [[-1.35, -RG], [1.35, -RG], [-1.35, 0], [1.35, 0], [-1.35, RG], [1.35, RG]];
      const nearHole = (x, z) => HOLES.some(([hx, hz]) => Math.hypot(x - hx, z - hz) < 1.25);
      const tuftG = new THREE.ConeGeometry(.06, .32, 4), tufts = new THREE.InstancedMesh(tuftG, std(0x3f9a37, { flatShading: true }), 420), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p3 = new THREE.Vector3();
      for (let i = 0; i < 420; i++) { let x, z; do { x = (Math.random() - .5) * 16; z = (Math.random() - .5) * 16 - 1; } while (nearHole(x, z)); q.setFromAxisAngle(new THREE.Vector3(Math.random() - .5, 0, Math.random() - .5).normalize(), Math.random() * .4); sc.setScalar(.6 + Math.random() * .9); p3.set(x, .12, z); m4.compose(p3, q, sc); tufts.setMatrixAt(i, m4); }
      scene.add(tufts);
      const flG = new THREE.SphereGeometry(.07, 8, 6), fl = new THREE.InstancedMesh(flG, new THREE.MeshStandardMaterial({ roughness: .6 }), 70), fcols = [0xffffff, 0xffd34d, 0xff8fc0, 0xb79bff];
      for (let i = 0; i < 70; i++) { let x, z; do { x = (Math.random() - .5) * 15; z = (Math.random() - .5) * 15 - 1; } while (nearHole(x, z)); p3.set(x, .16, z); m4.compose(p3, q.identity(), sc.setScalar(1)); fl.setMatrixAt(i, m4); fl.setColorAt(i, tmp.set(fcols[i % 4])); }
      scene.add(fl);

      /* hesia eta zuhaitzak atzean */
      const postG = new THREE.BoxGeometry(.16, 1, .16), railG = new THREE.BoxGeometry(18, .1, .06);
      for (let x = -9; x <= 9; x += 1.2) { const p = new THREE.Mesh(postG, M.wood); p.position.set(x, .5, -5.2); p.castShadow = true; scene.add(p); }
      [.35, .75].forEach(y => { const rl = new THREE.Mesh(railG, M.wood); rl.position.set(0, y, -5.15); scene.add(rl); });
      const tree = (x, z, s) => {
        const t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(s);
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(.16, .24, 1.4, 6), M.trunk); tr.position.y = .7; tr.castShadow = true; t.add(tr);
        [[0, 1.9, 0, 1.05, M.leaf], [.45, 1.55, .2, .7, M.leaf2], [-.4, 1.6, -.1, .75, M.leaf2], [0, 2.6, 0, .7, M.leaf]].forEach(([a, b, cc, rr, m]) => { const f = new THREE.Mesh(G.ico, m); f.position.set(a, b, cc); f.scale.setScalar(rr); f.rotation.set(Math.random(), Math.random(), 0); f.castShadow = true; t.add(f); });
        scene.add(t);
      };
      [[-5.5, -7, 1.3], [-2.2, -8.5, 1.1], [1.5, -7.6, 1.4], [4.8, -6.8, 1.2], [7.5, -9, 1.5], [-8, -9.5, 1.4], [-4.2, -4.2, .75], [4.4, -4, .7]].forEach(a => tree(...a));
      const mush = (x, z, s) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); const st2 = new THREE.Mesh(new THREE.CylinderGeometry(.09, .12, .32, 8), M.belly); st2.position.y = .16; g.add(st2); const cap = new THREE.Mesh(new THREE.SphereGeometry(.26, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), std(0xff5a6e, { roughness: .5 })); cap.position.y = .3; cap.castShadow = true; g.add(cap); [[.1, .12], [-.12, .06], [.02, -.14]].forEach(([a, b]) => { const d2 = new THREE.Mesh(G.sph, M.white); d2.position.set(a, .5 - Math.hypot(a, b) * .7, b); d2.scale.setScalar(.04); g.add(d2); }); scene.add(g); };
      mush(-2.55, RG + 1.2, .95); mush(-2.15, RG + 1.45, .6); mush(2.75, -RG + .9, .9);
      [[-2.9, RG + 2.3], [2.7, RG + 1.9]].forEach(([x, z]) => { const b = new THREE.Mesh(G.ico, M.leaf); b.position.set(x, .2, z); b.scale.set(.75, .45, .6); b.rotation.y = Math.random() * 3; b.castShadow = true; scene.add(b); });
      [[-3.6, 1.5], [3.7, -1], [3.9, 3.6], [-3.9, 4.2]].forEach(([x, z]) => { const b = new THREE.Mesh(G.ico, M.leaf2); b.position.set(x, .3, z); b.scale.set(.7, .5, .7); b.castShadow = true; scene.add(b); const rk = new THREE.Mesh(G.ico, M.rock); rk.position.set(x * .9 + .6, .1, z + .7); rk.scale.set(.25, .17, .22); scene.add(rk); });

      /* satorrak */
      function makeMole(x, z) {
        const base = new THREE.Group(); base.position.set(x, 0, z); scene.add(base);
        const hole = new THREE.Mesh(G.hole, M.hole); hole.rotation.x = -Math.PI / 2; hole.position.y = .02; base.add(hole);
        const rim = new THREE.Mesh(G.rim, M.dirt); rim.rotation.x = -Math.PI / 2; rim.scale.set(1, 1, .6); rim.position.y = .05; rim.castShadow = rim.receiveShadow = true; base.add(rim);
        for (let i = 0; i < 6; i++) { const cl = new THREE.Mesh(G.clump, M.dirt); const a = Math.random() * 6.28, rr = .98 + Math.random() * .25; cl.position.set(Math.cos(a) * rr, .06, Math.sin(a) * rr); cl.scale.setScalar(.7 + Math.random() * .9); cl.rotation.set(Math.random() * 3, Math.random() * 3, 0); cl.castShadow = true; base.add(cl); }
        const mole = new THREE.Group(); base.add(mole);
        const body = new THREE.Mesh(G.body, M.fur); body.position.y = .86; body.castShadow = true; mole.add(body);
        const belly = new THREE.Mesh(G.sph, M.belly); belly.position.set(0, .72, .3); belly.scale.set(.37, .43, .22); mole.add(belly);
        const head = new THREE.Group(); head.position.y = 1.26; mole.add(head);
        const add = (geo, mat, px, py, pz, sx, sy, sz) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.scale.set(sx, sy ?? sx, sz ?? sx); head.add(m); return m; };
        add(G.sph, M.snout, 0, -.08, .41, .22, .16, .18); add(G.sph, M.nose, 0, -.02, .58, .08, .065, .065);
        const eyes = [add(G.sph, M.eye, -.17, .13, .41, .07, .08, .05), add(G.sph, M.eye, .17, .13, .41, .07, .08, .05)];
        add(G.sph, M.white, -.15, .16, .455, .022); add(G.sph, M.white, .19, .16, .455, .022);
        add(G.sph, M.cheek, -.28, -.05, .36, .075, .05, .02); add(G.sph, M.cheek, .28, -.05, .36, .075, .05, .02);
        add(G.tooth, M.white, -.033, -.22, .52, 1); add(G.tooth, M.white, .033, -.22, .52, 1);
        add(G.sph, M.fur, -.38, .27, 0, .1, .1, .07); add(G.sph, M.fur, .38, .27, 0, .1, .1, .07);
                const sign = new THREE.Group(); sign.position.set(0, .02, .92); sign.rotation.x = -.2; mole.add(sign);
        const board = new THREE.Mesh(G.board, M.wood); board.position.y = .55; board.castShadow = true; sign.add(board);
        [-.66, .66].forEach(x => { const pw = new THREE.Mesh(G.sph, M.belly); pw.position.set(x * 1.3, 1.05, .07); pw.scale.set(.14, .12, .11); sign.add(pw); });
        const cv = document.createElement('canvas'); cv.width = 640; cv.height = 264;
        const tex = canvasTex(THREE, r, cv), faceMat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
        const face = new THREE.Mesh(G.face, faceMat); face.position.set(0, .55, .052); sign.add(face);
        sign.scale.setScalar(.001);
        const m = { base, mole, body, head, eyes, sign, cv, tex, o: null, up: { x: 0, v: 0 }, target: 0, ss: { x: 0, v: 0 }, st: 0, ph: Math.random() * 6, blink: 1 + Math.random() * 3, squash: 0, shake: 0 };
        mole.traverse(o => { o.userData.m = m; });
        mole.position.y = -2.7;
        return m;
      }
      const moles = HOLES.map(([x, z]) => makeMole(x, z));
      const paint = (m, state) => {
        const S2 = { n: { bg1: '#fffdf4', bg2: '#f3e7cc', fg: '#3a2614' }, ok: { bg1: '#e3fff4', bg2: '#a9f0d8', fg: '#0d6a4c' }, no: { bg1: '#ffe9ec', bg2: '#ffc4cc', fg: '#a8243c' } }[state];
        drawSign(m.cv, m.o.es, { ...S2, radius: 28, max: 108, inset: 40 }); m.tex.needsUpdate = true;
      };

      /* mailua */
      const hammer = new THREE.Group(); hammer.visible = false; scene.add(hammer);
      const hh = new THREE.Mesh(new THREE.CylinderGeometry(.075, .085, 1.9, 10), M.wood); hh.position.y = .95; hh.castShadow = true; hammer.add(hh);
      const hd = new THREE.Mesh(new THREE.CylinderGeometry(.36, .36, .95, 18), M.hamRed); hd.rotation.z = Math.PI / 2; hd.position.y = 1.95; hd.castShadow = true; hammer.add(hd);
      [-.42, .42].forEach(x => { const b = new THREE.Mesh(new THREE.CylinderGeometry(.385, .385, .1, 18), M.metal); b.rotation.z = Math.PI / 2; b.position.set(x, 1.95, 0); hammer.add(b); });
      let ham = null;

      /* izar zorabiatuak */
      const starShape = new THREE.Shape(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? .07 : .17, a = i * Math.PI / 5 - Math.PI / 2; i ? starShape.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : starShape.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      const starG = new THREE.ExtrudeGeometry(starShape, { depth: .05, bevelEnabled: false });
      let dizzy = null;

      /* kamera: pantailara egokitu */
      const target = new THREE.Vector3(0, .35, -.2); let shakeT = 0;
      const fitCam = () => {
        const a = cam.aspect, hh2 = Math.atan(Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * a);
        const d = Math.max(3.0 / Math.tan(hh2), (RG + 3.0) / Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))), el = THREE.MathUtils.degToRad(57);
        cam.position.set(0, target.y + Math.sin(el) * d, target.z + Math.cos(el) * d); cam.lookAt(target);
      };
      S.onResize = fitCam; fitCam();

      /* uhinak */
      let answered = false;
      function wave() {
        if (answered || !c.alive) return;
        const spots = shuffle(moles).slice(0, opts.length), order = shuffle(opts);
        moles.forEach(m => { m.o = null; });
        spots.forEach((m, i) => { m.o = order[i]; paint(m, 'n'); c.after(i * 200, () => { if (!answered) { m.target = 1; m.st = 0; } }); });
        c.after(8800, () => { if (answered) return; moles.forEach(m => { m.st = 0; }); c.after(220, () => { if (answered) return; moles.forEach(m => { m.target = 0; }); c.after(700, wave); }); });
      }
      wave();

      function hit(m, e) {
        if (answered || !c.alive || !m.o || m.target !== 1 || m.up.x < .6) return;
        answered = true;
        const mp = m.base.position;
        hammer.position.set(mp.x + 1.85, 1.45, mp.z + .25); hammer.rotation.set(0, 0, .25); hammer.scale.setScalar(1); hammer.visible = true;
        ham = { t: 0, m, hitDone: false, e };
      }
      function impact(m, e) {
        Snd.whack(); m.squash = 1; shakeT = .25;
        const hp = new THREE.Vector3(); m.head.getWorldPosition(hp); const sp = S.toScreen(hp);
        if (m.o === w) {
          paint(m, 'ok'); FX.emit(sp.x, sp.y, { n: 14, shape: 'star', colors: ['#ffd34d', '#fff6c2', '#ffffff'], speed: 300, size: 12, gravity: 300 });
          dizzy = { t: 0, g: new THREE.Group(), m }; for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(starG, M.star); s.position.set(Math.cos(i * 2.09) * .42, 0, Math.sin(i * 2.09) * .42); dizzy.g.add(s); } m.head.add(dizzy.g); dizzy.g.position.y = .55;
          c.good(w, sp.x, sp.y - 20); c.finish(1700);
        } else {
          paint(m, 'no'); m.shake = 1; FX.puff(sp.x, sp.y, '#e9d9c4');
          const g = moles.find(x => x.o === w); if (g) { g.target = 1; g.st = 1; paint(g, 'ok'); }
          c.bad(w, sp.x, sp.y); c.reveal(w); c.finish(2400);
        }
      }
      mount.addEventListener('pointerdown', e => {
        if (answered || !c.alive) return;
        const live = moles.filter(m => m.o && m.target === 1 && m.up.x > .6);
        const h = S.pick(e, live.map(m => m.mole));
        let m = h && h.object.userData.m;
        if (!m || !live.includes(m)) { // hurbilena (ukipen errazagoa)
          let best = null, bd = 80;
          live.forEach(x => { const p = new THREE.Vector3(); x.head.getWorldPosition(p); const s = S.toScreen(p), d = Math.hypot(s.x - e.clientX, s.y - e.clientY); if (d < bd) { bd = d; best = x; } const b = new THREE.Vector3(); x.sign.children[0].getWorldPosition(b); const sb = S.toScreen(b), db = Math.hypot(sb.x - e.clientX, sb.y - e.clientY); if (db < bd) { bd = db; best = x; } });
          m = best;
        }
        if (m) hit(m, e);
      });

      let t = 0;
      c.loop(dt => {
        S.size(); t += dt;
        for (const m of moles) {
          const u = spring(m.up, m.target, dt, 120, 11);
          m.mole.position.y = lerp(-2.7, -.12, u);
          if (m.target === 1 && u > .85) m.st = m.st || 1;
          const s = Math.max(.001, spring(m.ss, m.target === 1 ? m.st : 0, dt, 200, 12)); m.sign.scale.setScalar(s);
          m.squash = Math.max(0, m.squash - dt * 2.2);
          const sq = Math.sin(m.squash * Math.PI) * m.squash;
          m.body.scale.set(1 + .25 * sq, 1 - .32 * sq + Math.sin(t * 3 + m.ph) * .025, 1 + .25 * sq);
          m.head.position.y = 1.26 - .35 * sq;
          m.shake = Math.max(0, m.shake - dt * .9);
          m.head.rotation.y = Math.sin(t * .9 + m.ph) * .3 + Math.sin(t * 26) * .55 * m.shake;
          m.head.rotation.z = Math.sin(t * 1.3 + m.ph) * .06;
          m.blink -= dt; const bl = m.blink < 0 ? .12 : 1; if (m.blink < -.12) m.blink = 2 + Math.random() * 3;
          m.eyes.forEach(ey => { ey.scale.y = .08 * bl; });
        }
        if (ham) {
          ham.t += dt; const T = ham.t;
          if (T < .14) hammer.rotation.z = lerp(.25, -.35, T / .14);
          else if (T < .26) hammer.rotation.z = lerp(-.35, Math.PI / 2 - .05, Math.pow((T - .14) / .12, 2));
          else { if (!ham.hitDone) { ham.hitDone = true; impact(ham.m, ham.e); } if (T > .5) { const k = Math.min(1, (T - .5) / .3); hammer.rotation.z = lerp(Math.PI / 2 - .05, .1, k); hammer.scale.setScalar(Math.max(.001, 1 - k)); if (k >= 1) { hammer.visible = false; ham = null; } } }
        }
        if (dizzy) { dizzy.t += dt; dizzy.g.rotation.y += dt * 5; dizzy.g.children.forEach(s => s.rotation.z += dt * 4); }
        if (shakeT > 0) { shakeT -= dt; fitCam(); cam.position.x += (Math.random() - .5) * .25 * shakeT * 4; cam.position.y += (Math.random() - .5) * .25 * shakeT * 4; }
        r.render(scene, cam);
      });
    });
  }
};

/* ===================== 5. LASTERKETA (3D) ===================== */
GAMES.lasterketa = {
  name: 'Lasterketa', three: true, color: '#ff9f1c', color2: '#b34a00', eu: 'Gidatu autoa itzulpen zuzenera!', es: 'Toca el carril (izquierda · centro · derecha) con la traducción correcta',
  play(st, c) {
    const ws = c.words(3);
    run3D(st, c, 'g-race3', (THREE, root, mount) => {
      root.insertAdjacentHTML('beforeend', `<div class="qtop"><div class="plqwrap"></div><div class="tdots">${ws.map(() => '<i></i>').join('')}</div></div>
        <div class="lanehint"><span>${ICON.back}</span><b>Ukitu errei bat · <i>Toca un carril</i></b><span class="rt">${ICON.back}</span></div>`);
      const S = scene3(THREE, mount, c, 58), { scene, cam, r } = S;
      const HOR = 0xffd9b8; scene.fog = new THREE.Fog(HOR, 34, 120);
      scene.add(new THREE.HemisphereLight(0xe2f1ff, 0x6c8f3c, 1.25));
      const sun = new THREE.DirectionalLight(0xfff0dc, 2.1); sun.position.set(-6, 10, 5); scene.add(sun);
      const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .8, ...o });
      const LANE = 1.4, RW = LANE * 3;

      /* testurak */
      const mk = (w, h, fn) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h); const t = canvasTex(THREE, r, cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
      const roadT = mk(256, 256, (x, w, h) => {
        x.fillStyle = '#5a606c'; x.fillRect(0, 0, w, h);
        for (let i = 0; i < 900; i++) { x.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.08)'; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
        x.fillStyle = '#f4f4f4'; x.fillRect(6, 0, 7, h); x.fillRect(w - 13, 0, 7, h);
        x.fillStyle = '#ffffff'; [w / 3, w * 2 / 3].forEach(lx => x.fillRect(lx - 4, 20, 8, 110));
      }); roadT.repeat.set(1, 26);
      const curbT = mk(32, 64, (x, w, h) => { x.fillStyle = '#ff4d4d'; x.fillRect(0, 0, w, h / 2); x.fillStyle = '#ffffff'; x.fillRect(0, h / 2, w, h / 2); }); curbT.repeat.set(1, 60);
      const grassT = mk(64, 128, (x, w, h) => { x.fillStyle = '#6fc24a'; x.fillRect(0, 0, w, h / 2); x.fillStyle = '#62b23f'; x.fillRect(0, h / 2, w, h / 2); }); grassT.repeat.set(20, 34);

      const road = new THREE.Mesh(new THREE.PlaneGeometry(RW, 220), std(0xffffff, { map: roadT, roughness: .9 })); road.rotation.x = -Math.PI / 2; road.position.set(0, 0, -90); scene.add(road);
      [-1, 1].forEach(s => { const cb = new THREE.Mesh(new THREE.PlaneGeometry(.4, 220), std(0xffffff, { map: curbT })); cb.rotation.x = -Math.PI / 2; cb.position.set(s * (RW / 2 + .2), .005, -90); scene.add(cb); });
      const grass = new THREE.Mesh(new THREE.PlaneGeometry(160, 220), std(0xffffff, { map: grassT, roughness: 1 })); grass.rotation.x = -Math.PI / 2; grass.position.set(0, -.01, -90); scene.add(grass);

      /* mendiak eta hodeiak */
      const mtnM = [std(0x8f86c9, { flatShading: true }), std(0x7d74bd, { flatShading: true }), std(0x9e9ad6, { flatShading: true })], snowM = std(0xffffff, { flatShading: true });
      [[-60, -150, 26, 30], [-25, -165, 20, 36], [10, -170, 30, 28], [45, -155, 22, 34], [80, -160, 28, 26], [-90, -160, 24, 22]].forEach(([x, z, h, rr], i) => {
        const g = new THREE.ConeGeometry(rr, h, 6); const mt = new THREE.Mesh(g, mtnM[i % 3]); mt.position.set(x, h / 2 - 1, z); mt.rotation.y = Math.random(); scene.add(mt);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(rr * .3, h * .3, 6), snowM); cap.position.set(x, h - 1 - h * .15, z); cap.rotation.y = mt.rotation.y; scene.add(cap);
      });
      const cloudM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true, emissive: 0xffffff, emissiveIntensity: .25 }), ico = new THREE.IcosahedronGeometry(1, 0), clouds = [];
      for (let i = 0; i < 6; i++) { const g = new THREE.Group(); [[0, 0, 0, 3], [2.6, -.4, 0, 2.2], [-2.6, -.5, 0, 2.3], [1, 1.1, 0, 2]].forEach(([a, b, cc, s]) => { const m = new THREE.Mesh(ico, cloudM); m.position.set(a, b, cc); m.scale.setScalar(s); g.add(m); }); g.position.set(-70 + i * 28 + Math.random() * 10, 26 + Math.random() * 10, -130 - Math.random() * 20); g.scale.set(1.4, .8, 1); scene.add(g); clouds.push(g); }

      /* bide-ertzeko objektuak */
      const trunkM = std(0x8a5a33, { flatShading: true }), leafMs = [std(0x3f9a44, { flatShading: true }), std(0x4caf50, { flatShading: true }), std(0x2f8a3a, { flatShading: true })], rockM = std(0xa3abb5, { flatShading: true }), poleM = std(0xcfd5df, { metalness: .4, roughness: .4 });
      const lampM = new THREE.MeshBasicMaterial({ color: 0xfff1b0 });
      const props = [];
      const makeProp = k => {
        const g = new THREE.Group();
        if (k === 0) { const tr = new THREE.Mesh(new THREE.CylinderGeometry(.18, .26, 1.6, 6), trunkM); tr.position.y = .8; g.add(tr); const lm = leafMs[rand(3)]; [[0, 2.1, 1.3], [0, 3.1, 1], [0, 3.9, .65]].forEach(([a, b, s]) => { const f = new THREE.Mesh(new THREE.ConeGeometry(s * 1.2, s * 1.6, 7), lm); f.position.set(a, b, 0); g.add(f); }); }
        else if (k === 1) { const lm = leafMs[rand(3)]; [[0, .7, 0, 1], [.8, .5, .2, .7], [-.7, .55, -.1, .75]].forEach(([a, b, cc, s]) => { const f = new THREE.Mesh(ico, lm); f.position.set(a, b, cc); f.scale.setScalar(s); f.rotation.set(Math.random(), Math.random(), 0); g.add(f); }); }
        else if (k === 2) { const rk = new THREE.Mesh(ico, rockM); rk.scale.set(.8, .55, .7); rk.position.y = .3; rk.rotation.set(Math.random(), Math.random(), 0); g.add(rk); }
        else { const pl = new THREE.Mesh(new THREE.CylinderGeometry(.07, .09, 4.2, 8), poleM); pl.position.y = 2.1; g.add(pl); const arm = new THREE.Mesh(new THREE.BoxGeometry(1, .08, .1), poleM); arm.position.set(.5, 4.15, 0); g.add(arm); const lp = new THREE.Mesh(new THREE.BoxGeometry(.45, .12, .26), lampM); lp.position.set(.95, 4.08, 0); g.add(lp); g.userData.lamp = true; }
        scene.add(g); return g;
      };
      const place = (g, z) => { const side = Math.random() < .5 ? -1 : 1; const lamp = g.userData.lamp; const x = lamp ? side * (RW / 2 + 1.1) : side * (RW / 2 + 1.6 + Math.random() * 9); g.position.set(x, 0, z); if (lamp) g.rotation.y = side > 0 ? Math.PI : 0; else g.rotation.y = Math.random() * 6; g.scale.setScalar(lamp ? 1 : .8 + Math.random() * .7); };
      for (let i = 0; i < 46; i++) { const g = makeProp(i % 9 === 0 ? 3 : i % 3 === 0 ? 1 : i % 7 === 0 ? 2 : 0); place(g, 14 - Math.random() * 160); props.push(g); }

      /* autoa */
      const car = new THREE.Group(); scene.add(car);
      const paint = std(0xff3b4e, { roughness: .32, metalness: .2 }), glass = std(0x1b2846, { roughness: .1, metalness: .6 }), black = std(0x1c1c22, { roughness: .7 }), chrome = std(0xdfe3ea, { roughness: .25, metalness: .8 });
      const box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); car.add(b); return b; };
      box(1.16, .36, 2.15, paint, 0, .44, 0); box(1.08, .2, .9, paint, 0, .66, -.55);
      box(.94, .4, 1.05, paint, 0, .82, .2); box(.8, .3, .02, glass, 0, .86, .73); box(.02, .28, .8, glass, .475, .84, .2); box(.02, .28, .8, glass, -.475, .84, .2); box(.84, .28, .02, glass, 0, .86, -.33);
      box(1.12, .06, .3, black, 0, .86, 1.0); [-.42, .42].forEach(x => box(.06, .18, .06, black, x, .72, .98));
      const tl = new THREE.MeshStandardMaterial({ color: 0xff2030, emissive: 0xff2030, emissiveIntensity: 2.2 }); [-.38, .38].forEach(x => box(.3, .11, .04, tl, x, .5, 1.08));
      box(.36, .12, .02, new THREE.MeshBasicMaterial({ color: 0xf5f5f5 }), 0, .36, 1.085); box(1.18, .1, .06, chrome, 0, .28, 1.07);
      const wheels = []; const wg = new THREE.CylinderGeometry(.28, .28, .24, 18), hubG = new THREE.CylinderGeometry(.14, .14, .25, 10);
      [[-.6, .68], [.6, .68], [-.6, -.7], [.6, -.7]].forEach(([x, z]) => { const wh = new THREE.Group(); const t2 = new THREE.Mesh(wg, black); t2.rotation.z = Math.PI / 2; wh.add(t2); const hb = new THREE.Mesh(hubG, chrome); hb.rotation.z = Math.PI / 2; wh.add(hb); wh.position.set(x, .28, z); car.add(wh); wheels.push(wh); });
      const shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .32, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.scale.set(.8, 1.35, 1); shadow.position.y = .012; car.add(shadow);
      const glowM = new THREE.SpriteMaterial({ map: glowTex(THREE, 'rgba(255,60,70,1)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
      [-.38, .38].forEach(x => { const s = new THREE.Sprite(glowM); s.position.set(x, .5, 1.12); s.scale.setScalar(.5); car.add(s); });

      /* atea (kartelak) */
      const gate = new THREE.Group(); scene.add(gate);
      const postM = std(0x9aa3b4, { metalness: .5, roughness: .35 }), frameCols = [0x2f6fe0, 0x7b4cff, 0x13a986];
      [-1, 1].forEach(s => { const p = new THREE.Mesh(new THREE.CylinderGeometry(.14, .16, 4.4, 10), postM); p.position.set(s * 3.25, 2.2, 0); gate.add(p); });
      const bar = new THREE.Mesh(new THREE.BoxGeometry(6.8, .22, .22), postM); bar.position.y = 4.3; gate.add(bar);
      const signs = [-1, 0, 1].map((k, i) => {
        const g = new THREE.Group(); g.position.set(k * 2.02, 3.4, 0); gate.add(g);
        const fr = new THREE.Mesh(new THREE.BoxGeometry(1.96, 1.22, .1), std(frameCols[i], { roughness: .5 })); g.add(fr);
        [-.6, .6].forEach(x => { const hg = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .36, 6), postM); hg.position.set(x, .78, 0); g.add(hg); });
        const cv = document.createElement('canvas'); cv.width = 512; cv.height = 304; const tex = canvasTex(THREE, r, cv);
        const face = new THREE.Mesh(new THREE.PlaneGeometry(1.84, 1.1), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); face.position.z = .052; g.add(face);
        return { g, cv, tex, o: null };
      });
      const paintSign = (s, state) => { const P = { n: { bg1: '#ffffff', bg2: '#eef2ff', fg: '#1f2a5a' }, ok: { bg1: '#e3fff4', bg2: '#a9f0d8', fg: '#0d6a4c' }, no: { bg1: '#ffe9ec', bg2: '#ffc4cc', fg: '#a8243c' } }[state]; drawSign(s.cv, s.o.es, { ...P, radius: 26, max: 86, inset: 34, arrow: true }); s.tex.needsUpdate = true; };

      /* kamera */
      const CZ = 7.4, CY = 3.25; let zStop = -3.6, shakeT = 0;
      const fitCam = () => { const hh2 = Math.atan(Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.aspect); zStop = clamp(CZ - 3.3 / Math.tan(hh2), -12, -3.2); };
      S.onResize = fitCam; fitCam();
      const camLook = new THREE.Vector3(0, 1.9, -6);

      /* egoera */
      let gateIn = 1, gi = -1, w = null, opts = null, state = 'gap', speed = 0, gz = -80, lane = 1, carX = 0, judged = false, wasOk = false, tj = 0, tAfter = 0, hold = 1, gapT = .2, plq = $('.plqwrap', root), dots = $$('.tdots i', root), hint = $('.lanehint', root);
      function nextGate() {
        gi++; if (gi >= ws.length) { state = 'end'; c.finish(400); return; }
        w = ws[gi]; opts = c.options(w, 3); signs.forEach((s, i) => { s.o = opts[i]; paintSign(s, 'n'); });
        plq.innerHTML = plaque(w.eu); dots.forEach((d, k) => d.className = k < gi ? 'done' : k === gi ? 'cur' : '');
        gz = zStop - 22; gate.position.set(0, 0, gz); gate.scale.setScalar(.001); gateIn = 0; gate.visible = true; state = 'approach'; judged = false; tj = 0; hint.classList.add('show'); c.unreveal();
      }
      mount.addEventListener('pointerdown', e => {
        if (!c.alive || (state !== 'approach')) return;
        const rc = mount.getBoundingClientRect(); lane = clamp(Math.floor((e.clientX - rc.left) / rc.width * 3), 0, 2);
        state = 'chosen'; Snd.tap(); hint.classList.remove('show');
      });
      function judge() {
        judged = true; tAfter = 0; wasOk = opts[lane] === w; hold = wasOk ? .75 : 1.9;
        const ci = opts.indexOf(w); paintSign(signs[ci], 'ok');
        const sp = S.toScreen(new THREE.Vector3(signs[lane].g.position.x, 3.4 + gate.position.y, gz));
        if (wasOk) { c.good(w, sp.x, sp.y + 70); FX.emit(sp.x, sp.y, { n: 30, speed: 420 }); }
        else { paintSign(signs[lane], 'no'); c.bad(w, sp.x, sp.y + 70); c.reveal(w); shakeT = .35; }
      }
      let t = 0;
      c.loop(dt => {
        S.size(); t += dt;
        // abiadura
        if (state === 'approach') { const d = zStop - gz; speed = d > .02 ? Math.min(8, d * .8 + .3) : 0; }
        else if (state === 'chosen') {
          if (!judged) { const d = zStop - gz; speed = d > .05 ? Math.min(16, d * 1.6 + 1) : 0; if (d <= .4) { tj += dt; if (tj > .3) judge(); } }
          else { tAfter += dt; if (tAfter > hold) speed = Math.min(24, speed + 28 * dt); }
        }
        else if (state === 'gap') { gapT -= dt; speed = lerp(speed, 7, dt * 2); if (gapT <= 0) nextGate(); }
        else if (state === 'end') speed = lerp(speed, 10, dt * 2);
        const mv = speed * dt;
        roadT.offset.y += mv / (220 / 26); curbT.offset.y += mv / (220 / 60); grassT.offset.y += mv / (220 / 34);
        for (const g of props) { g.position.z += mv; if (g.position.z > 16) place(g, g.position.z - 170); }
        clouds.forEach(g => { g.position.x += dt * .6; if (g.position.x > 100) g.position.x = -100; });
        if (gate.visible) {
          gz += mv; if (!judged && gz > zStop) gz = zStop; gate.position.z = gz;
          gate.position.y = Math.max(0, gz - (zStop + 1)) * .6;
          if (gateIn < 1) { gateIn = Math.min(1, gateIn + dt * 2.2); const k = 1 - Math.pow(1 - gateIn, 3); gate.scale.set(1, Math.max(.001, k), 1); }
          if (gz > CZ + 3) { gate.visible = false; if (state === 'chosen') { state = 'gap'; gapT = wasOk ? .3 : .7; } }
        }
        // autoa
        const tx = (lane - 1) * LANE; carX = lerp(carX, tx, 1 - Math.exp(-dt * 7)); car.position.x = carX;
        car.rotation.y = (carX - tx) * .22; car.rotation.z = (tx - carX) * .06 + (shakeT > 0 ? Math.sin(t * 50) * .05 : 0);
        car.position.y = Math.sin(t * (speed > 1 ? 18 : 30)) * (speed > 1 ? .012 : .006);
        wheels.forEach(wh => wh.rotation.x -= mv / .28);
        // kamera
        cam.position.set(carX * .35, CY, CZ); camLook.x = carX * .25;
        if (shakeT > 0) { shakeT -= dt; cam.position.x += (Math.random() - .5) * .3; cam.position.y += (Math.random() - .5) * .2; }
        cam.lookAt(camLook);
        r.render(scene, cam);
      });
    });
  }
};

/* ===================== 3. ESPAZIOA (3D) ===================== */
GAMES.espazioa = {
  name: 'Espazioa', three: true, color: '#5b3bd6', color2: '#160b40', eu: 'Suntsitu meteorito zuzena!', es: '¡Dispara al meteorito con la traducción correcta!',
  play(st, c) {
    const w = c.words(1)[0], opts = c.options(w, 3);
    run3D(st, c, 'g-space3', (THREE, root, mount) => {
      root.insertAdjacentHTML('beforeend', `<div class="nebula"></div><div class="qtop">${plaque(w.eu)}</div><div class="labels3"></div>`);
      root.insertBefore($('.nebula', root), mount);
      const S = scene3(THREE, mount, c, 55), { scene, cam, r } = S;
      scene.add(new THREE.AmbientLight(0x8070ff, .7));
      const key = new THREE.DirectionalLight(0xfff2e6, 2.6); key.position.set(5, 6, 8); scene.add(key);
      const rim = new THREE.DirectionalLight(0xff5ca8, 2.2); rim.position.set(-6, 3, -10); scene.add(rim);
      cam.position.set(0, 1.2, 9); cam.lookAt(0, .8, 0);
      const add = o => (scene.add(o), o);

      /* izarrak */
      const N = 1400, sg = new THREE.BufferGeometry(), sp = new Float32Array(N * 3);
      for (let i = 0; i < N; i++) { sp[i * 3] = (Math.random() - .5) * 90; sp[i * 3 + 1] = (Math.random() - .5) * 60; sp[i * 3 + 2] = -120 + Math.random() * 130; }
      sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
      const stars = add(new THREE.Points(sg, new THREE.PointsMaterial({ size: .34, map: glowTex(THREE), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xdfe6ff })));

      /* planeta */
      const pcv = document.createElement('canvas'); pcv.width = 256; pcv.height = 128; const px = pcv.getContext('2d');
      ['#ff9a6b', '#ffb36b', '#e8796b', '#ffcf8a', '#d9686b', '#ffb36b'].forEach((cc, i) => { px.fillStyle = cc; px.fillRect(0, i * 22 - 4, 256, 26); });
      const planet = add(new THREE.Mesh(new THREE.SphereGeometry(7, 40, 28), new THREE.MeshStandardMaterial({ map: canvasTex(THREE, r, pcv), roughness: .9 })));
      planet.position.set(11.5, -12.5, -62); planet.rotation.z = .3;
      const ring = add(new THREE.Mesh(new THREE.RingGeometry(9, 13, 64), new THREE.MeshBasicMaterial({ color: 0xffd9a8, transparent: true, opacity: .45, side: THREE.DoubleSide })));
      ring.position.copy(planet.position); ring.rotation.set(1.25, .2, .3);

      /* ontzia */
      const ship = add(new THREE.Group()); ship.position.set(0, -1.0, 3.6); ship.scale.setScalar(.6);
      const white = new THREE.MeshStandardMaterial({ color: 0xf2f4ff, roughness: .35, metalness: .3, flatShading: true }), coral = new THREE.MeshStandardMaterial({ color: 0xff5c7a, roughness: .45, flatShading: true }), dark = new THREE.MeshStandardMaterial({ color: 0x2a2f4a, roughness: .5 });
      const fus = new THREE.Mesh(new THREE.ConeGeometry(.42, 2.4, 8), white); fus.rotation.x = -Math.PI / 2; ship.add(fus);
      const ck = new THREE.Mesh(new THREE.SphereGeometry(.3, 16, 12), new THREE.MeshStandardMaterial({ color: 0x5ad6ff, emissive: 0x1a8fd6, emissiveIntensity: .8, roughness: .1, metalness: .3 })); ck.scale.set(.85, .7, 1.5); ck.position.set(0, .22, -.15); ship.add(ck);
      const wingG = new THREE.BufferGeometry(); wingG.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, -.6, 1.7, 0, .9, 0, 0, .9, 0, 0, -.6, 0, 0, .9, -1.7, 0, .9]), 3)); wingG.computeVertexNormals();
      const wing = new THREE.Mesh(wingG, new THREE.MeshStandardMaterial({ color: 0xff5c7a, roughness: .45, side: THREE.DoubleSide, flatShading: true })); wing.position.set(0, -.05, .15); ship.add(wing);
      [-1, 1].forEach(s => { const en = new THREE.Mesh(new THREE.CylinderGeometry(.16, .2, .6, 10), dark); en.rotation.x = Math.PI / 2; en.position.set(s * .5, -.02, .95); ship.add(en); const fin = new THREE.Mesh(new THREE.BoxGeometry(.05, .45, .5), coral); fin.position.set(s * .5, .25, .9); fin.rotation.z = s * -.2; ship.add(fin); });
      const flameM = new THREE.SpriteMaterial({ map: glowTex(THREE, 'rgba(255,170,60,1)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
      const flames = [-1, 1].map(s => { const f = new THREE.Sprite(flameM); f.position.set(s * .5, -.02, 1.35); ship.add(f); return f; });

      /* meteoritoak: kameraren izpietan hurbiltzen dira */
      const rockMs = [0x8d7b6a, 0x7f8794, 0x9a7f8f].map(cc => new THREE.MeshStandardMaterial({ color: cc, roughness: .95, flatShading: true, emissive: 0xff2244, emissiveIntensity: 0 }));
      const mkRock = seed => { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 3.1 + seed) * Math.sin(v.y * 2.7 + seed * 1.7) * Math.sin(v.z * 3.3 + seed * .6); v.multiplyScalar(1 + .24 * n); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; };
      const labels = $('.labels3', root);
      const slots = shuffle([[-.42, .42], [.45, .13], [-.28, -.2]]);
      const ray = new THREE.Raycaster(), nv = new THREE.Vector2(), tmpV = new THREE.Vector3();
      const rocks = opts.map((o, i) => {
        const mesh = add(new THREE.Mesh(mkRock(Math.random() * 10), rockMs[i].clone()));
        const lab = el('chip2 alabel ' + fit(o.es), esc(o.es)); labels.appendChild(lab);
        const R = { mesh, lab, o, ax: slots[i][0], ay: slots[i][1], d: 23 - i * 3.5 - Math.random() * 1.5, spin: new THREE.Vector3(Math.random(), Math.random(), Math.random()).multiplyScalar(.8), alive: true, flash: 0, fade: 1 };
        mesh.userData.R = R; onTap(lab, e => shoot(R, e)); return R;
      });
      const place = R => { nv.set(R.ax, R.ay); ray.setFromCamera(nv, cam); R.mesh.position.copy(ray.ray.origin).addScaledVector(ray.ray.direction, R.d); };
      let hintRing = null; const aim = new THREE.Object3D();

      /* tiroa eta leherketa */
      const laserM = new THREE.MeshBasicMaterial({ color: 0x7cf4ff, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false });
      let lasers = [], frags = [], answered = false, shakeT = 0;
      const fragG = new THREE.TetrahedronGeometry(.25, 0);
      const sparkM = new THREE.SpriteMaterial({ map: glowTex(THREE, 'rgba(255,200,90,1)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
      function laser(from, to) {
        const len = from.distanceTo(to), g = new THREE.CylinderGeometry(.05, .05, len, 8); g.translate(0, len / 2, 0); g.rotateX(Math.PI / 2);
        const m = add(new THREE.Mesh(g, laserM.clone())); m.position.copy(from); m.lookAt(to); lasers.push({ m, t: 0 });
        const f = add(new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(THREE, 'rgba(140,240,255,1)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }))); f.position.copy(from); f.scale.setScalar(1.4); lasers.push({ m: f, t: 0, sprite: true });
      }
      function explode(R) {
        R.alive = false; R.mesh.visible = false; R.lab.classList.add('gone'); shakeT = .35; Snd.boom();
        const p = R.mesh.position, s = R.mesh.scale.x;
        for (let i = 0; i < 22; i++) { const f = add(new THREE.Mesh(fragG, R.mesh.material)); f.position.copy(p); f.scale.setScalar(s * (.4 + Math.random() * .8)); frags.push({ m: f, v: new THREE.Vector3().randomDirection().multiplyScalar(3 + Math.random() * 4), sp: new THREE.Vector3(Math.random(), Math.random(), Math.random()).multiplyScalar(8), t: 0 }); }
        for (let i = 0; i < 16; i++) { const f = add(new THREE.Sprite(sparkM)); f.position.copy(p); f.scale.setScalar(.8 + Math.random()); frags.push({ m: f, v: new THREE.Vector3().randomDirection().multiplyScalar(4 + Math.random() * 5), t: 0, spark: true }); }
        const fl = add(new THREE.PointLight(0xffb060, 30, 20)); fl.position.copy(p); frags.push({ m: fl, t: 0, light: true });
      }
      function shoot(R, e) {
        if (answered || !c.alive || !R.alive) return; answered = true;
        const from = new THREE.Vector3(); ship.localToWorld(from.set(0, .1, -1.3));
        aim.position.copy(ship.position); aim.lookAt(R.mesh.position); aim.rotateY(Math.PI); laser(from, R.mesh.position.clone()); Snd.laser();
        const sc = S.toScreen(R.mesh.position);
        if (R.o === w) { c.after(120, () => { explode(R); FX.burst(sc.x, sc.y, ['#ffd34d', '#ff8a3d', '#ffffff', '#7cf4ff']); }); c.good(w, sc.x, sc.y); c.finish(1500); }
        else {
          R.flash = 1; R.lab.classList.add('no'); shakeT = .2;
          const G = rocks.find(x => x.o === w); G.lab.classList.add('hint');
          hintRing = add(new THREE.Mesh(new THREE.TorusGeometry(1.35, .06, 8, 48), new THREE.MeshBasicMaterial({ color: 0x4dffc3, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }))); hintRing.userData.R = G;
          c.bad(w, sc.x, sc.y); c.reveal(w); c.finish(2300);
        }
      }
      mount.addEventListener('pointerdown', e => {
        if (answered || !c.alive) return;
        const h = S.pick(e, rocks.filter(R => R.alive).map(R => R.mesh)); if (h) shoot(h.object.userData.R, e);
      });

      let t = 0;
      c.loop(dt => {
        S.size(); t += dt;
        const p = sg.attributes.position; for (let i = 0; i < N; i++) { let z = p.getZ(i) + dt * 7; if (z > 12) z -= 130; p.setZ(i, z); } p.needsUpdate = true;
        planet.rotation.y += dt * .05;
        ship.position.x = Math.sin(t * .8) * .18; ship.position.y = -1.0 + Math.sin(t * 1.3) * .08;
        if (!answered) aim.rotation.set(0, 0, Math.sin(t * .8) * .12);
        ship.quaternion.slerp(aim.quaternion, 1 - Math.exp(-dt * 16));
        flames.forEach((f, i) => { f.scale.setScalar(.9 + Math.sin(t * 40 + i * 2) * .18 + Math.random() * .12); });
        for (const R of rocks) {
          if (!R.alive) continue;
          if (!answered) { R.d -= dt * 1.1; if (R.d < 11) { R.d = 23 + Math.random() * 2; R.fade = 0; } }
          R.fade = Math.min(1, R.fade + dt * 1.5);
          place(R); R.mesh.rotation.x += R.spin.x * dt; R.mesh.rotation.y += R.spin.y * dt; R.mesh.scale.setScalar(Math.max(.001, R.fade * .85));
          R.flash = Math.max(0, R.flash - dt * 1.2); R.mesh.material.emissiveIntensity = R.flash * 1.6;
          const s = S.toScreen(R.mesh.position), rad = S.toScreen(tmpV.copy(R.mesh.position).add(new THREE.Vector3(0, .95, 0))), rp = Math.abs(rad.y - s.y), rc = mount.getBoundingClientRect();
          R.lab.style.transform = `translate(${s.x - rc.left}px,${s.y - rc.top + rp + 4}px) translate(-50%,0)`; R.lab.style.opacity = R.fade;
        }
        if (hintRing) { const G = hintRing.userData.R; hintRing.position.copy(G.mesh.position); hintRing.lookAt(cam.position); hintRing.scale.setScalar(1 + Math.sin(t * 8) * .08); }
        lasers = lasers.filter(L => { L.t += dt; const k = L.t / .3; L.m.material.opacity = Math.max(0, 1 - k); if (L.sprite) L.m.scale.setScalar(1.4 + k); if (k >= 1) { scene.remove(L.m); L.m.geometry && L.m.geometry.dispose(); L.m.material.dispose(); return false; } return true; });
        frags = frags.filter(F => {
          F.t += dt; if (F.light) { F.m.intensity = Math.max(0, 30 * (1 - F.t / .4)); if (F.t > .4) { scene.remove(F.m); return false; } return true; }
          F.m.position.addScaledVector(F.v, dt); F.v.multiplyScalar(Math.exp(-dt * 1.2));
          if (F.spark) { F.m.material.opacity = Math.max(0, 1 - F.t / .7); } else { F.m.rotation.x += F.sp.x * dt; F.m.rotation.y += F.sp.y * dt; F.m.scale.multiplyScalar(Math.exp(-dt * 1.6)); }
          if (F.t > (F.spark ? .7 : 1.3)) { scene.remove(F.m); return false; } return true;
        });
        cam.position.set(0, 1.2, 9);
        if (shakeT > 0) { shakeT -= dt; cam.position.x += (Math.random() - .5) * .3; cam.position.y += (Math.random() - .5) * .3; }
        cam.lookAt(0, .8, 0);
        r.render(scene, cam);
      });
    });
  }
};
