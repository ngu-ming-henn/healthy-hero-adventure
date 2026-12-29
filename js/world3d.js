/* =========================================================
   Healthy Hero Adventure - 3D ENGINE (Three.js r160)
   One WebGL canvas sits under the HTML stage. Every scene
   builds its own 3D world with W3.reset(), and the HTML layer
   on top only holds text, buttons and score panels.
   Everything is built from code (no model files), so the game
   still runs from a double-click on index.html.
   ========================================================= */
(function () {
  'use strict';
  const T = window.THREE;
  const stage = document.getElementById('stage');
  const sceneEl = document.getElementById('scene');

  /* ---------- renderer ---------- */
  const canvas = document.createElement('canvas');
  canvas.id = 'gl';
  stage.insertBefore(canvas, stage.firstChild);
  let renderer;
  /* ---------- graphics level ----------
     Safari on iPhone and iPad closes a page that uses too much memory ("This web page was reloaded because a
     problem occurred"). So the picture is lighter there:
       0 = full (computers, Android)   1 = light (iPhone, iPad)   2 = safe (after a page died while it was open)
     Add ?q=0, ?q=1 or ?q=2 to the address to choose one by hand. */
  const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const TOUCHY = IOS || (window.matchMedia && matchMedia('(pointer: coarse)').matches);
  const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* private mode */ } } };
  const RUN = 'hha.running', SAFE = 'hha.safeUntil', DAY = 864e5;
  let crumb = 'start', crashedAt = '', mark = () => {};          // crumb: which screen is open, so we know where a crash happened
  if (TOUCHY) {
    // the mark is removed when the page is closed or hidden; if it is still there, the last page crashed
    crashedAt = store.get(RUN) || '';
    if (crashedAt) store.set(SAFE, String(Date.now() + 7 * DAY));
    mark = () => store.set(RUN, document.visibilityState === 'visible' ? crumb : null);
    mark();
    document.addEventListener('visibilitychange', mark);
    window.addEventListener('pagehide', () => store.set(RUN, null));
    window.addEventListener('pageshow', mark);
  }
  const askedQ = new URLSearchParams(location.search).get('q');
  const QUALITY = /^[012]$/.test(askedQ || '') ? +askedQ : TOUCHY && +store.get(SAFE) > Date.now() ? 2 : IOS ? 1 : 0;
  const Q = [{ aa: true, px: 2, shadow: 2048 }, { aa: false, px: 1.25, shadow: 1024 }, { aa: false, px: 1, shadow: 0 }][QUALITY];
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: Q.aa, powerPreference: QUALITY ? 'default' : 'high-performance' });
  } catch (e) {
    stage.classList.add('no-webgl');
    renderer = null;
  }
  const W = 1280, H = 720;
  let resNow = 0, resT = 0;
  function setRes() {
    if (!renderer) return;
    const s = Math.min(window.innerWidth / W, window.innerHeight / H);
    const px = Math.max(.75, Math.min(Q.px, s * (window.devicePixelRatio || 1)));
    if (Math.abs(px - resNow) < .04) return;       // same size: do not build the picture memory again
    if (!resNow) renderer.setSize(W, H, false);
    resNow = px; renderer.setPixelRatio(px);
  }
  // Safari sends many resize events while its bars slide in and out: wait until they stop
  const setResSoon = () => { clearTimeout(resT); resT = setTimeout(setRes, 200); };
  if (renderer) {
    renderer.shadowMap.enabled = Q.shadow > 0;
    renderer.shadowMap.type = QUALITY ? T.PCFShadowMap : T.PCFSoftShadowMap;
    setRes();
    window.addEventListener('resize', setResSoon);
    // the phone took the graphics memory away: Three.js rebuilds it if it comes back, if not start again in safe mode
    let lostT = 0;
    canvas.addEventListener('webglcontextlost', e => {
      e.preventDefault(); clearTimeout(lostT);
      if (QUALITY < 2 && TOUCHY) lostT = setTimeout(() => { if (document.visibilityState === 'visible') { store.set(SAFE, String(Date.now() + 7 * DAY)); location.reload(); } }, 4000);
    });
    canvas.addEventListener('webglcontextrestored', () => clearTimeout(lostT));
  }

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(42, W / H, .1, 500);
  const hemi = new T.HemisphereLight(0xffffff, 0x88a070, 1.6);
  const sun = new T.DirectionalLight(0xffffff, 2.4);
  sun.castShadow = Q.shadow > 0;
  sun.shadow.mapSize.set(Q.shadow || 256, Q.shadow || 256);
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 90 });
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
  scene.add(hemi, sun, sun.target);
  const world = new T.Group();
  scene.add(world);

  /* smooth plastic, like toy bricks */
  const PLASTIC = { roughness: .5, metalness: 0 };
  /* studs: the little round bumps on top of a toy brick, as a repeating texture */
  const studCanvas = document.createElement('canvas'); studCanvas.width = studCanvas.height = 64;
  (() => {
    const x = studCanvas.getContext('2d');
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, 64, 64);
    x.fillStyle = 'rgba(0,0,0,.10)'; x.beginPath(); x.arc(34, 35, 19, 0, 7); x.fill();
    const g = x.createLinearGradient(14, 14, 50, 50); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#dcdcdc');
    x.fillStyle = g; x.beginPath(); x.arc(32, 32, 18, 0, 7); x.fill();
    x.strokeStyle = 'rgba(0,0,0,.08)'; x.lineWidth = 2; x.strokeRect(1, 1, 62, 62);
  })();
  const studCache = new Map();
  /* textures drawn from the same canvas share one copy in graphics memory (each one used to upload its own) */
  const sources = new Map();
  function sharedTex(cv) {
    const tex = new T.CanvasTexture(cv);
    if (sources.has(cv)) tex.source = sources.get(cv); else sources.set(cv, tex.source);
    tex.needsUpdate = true;
    return tex;
  }
  /* a plastic material with studs, repeated rx x ry times */
  function studMat(color, rx, ry) {
    rx = Math.max(1, Math.round(rx)); ry = Math.max(1, Math.round(ry));
    const key = color + '|' + rx + '|' + ry;
    if (studCache.has(key)) return studCache.get(key);
    const tex = sharedTex(studCanvas); tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(rx, ry); tex.anisotropy = 4;
    const m = new T.MeshStandardMaterial(Object.assign({ color, map: tex }, PLASTIC));
    m.userData.shared = true; studCache.set(key, m);
    return m;
  }
  const STUD = .9;

  /* ---------- ground materials: grass, sand, brick, concrete tiles, turf, dirt, wood, cobbles, paving ----------
     each is a 512px canvas that tiles without seams; ground(kind, rx, ry) gives a shared material repeated rx x ry times */
  const groundCanv = {}, groundCache = new Map();
  function groundCanvas(kind) {
    if (groundCanv[kind]) return groundCanv[kind];
    const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
    let sd = 17 + kind.charCodeAt(0) * 31 + kind.length * 7; const rnd = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
    const pick = a => a[Math.floor(rnd() * a.length)];
    const wrap = f => { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) f(ox, oy); };
    const blot = (n, cols, r0, r1, a) => { for (let i = 0; i < n; i++) { const px = rnd() * S, py = rnd() * S, r = r0 + rnd() * (r1 - r0), col = pick(cols); wrap((ox, oy) => { const g = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, r); g.addColorStop(0, col.replace('A', a)); g.addColorStop(1, col.replace('A', '0')); x.fillStyle = g; x.fillRect(px + ox - r, py + oy - r, r * 2, r * 2); }); } };
    const speck = (n, cols, s0, s1) => { for (let i = 0; i < n; i++) { const px = rnd() * S, py = rnd() * S, r = s0 + rnd() * (s1 - s0); x.fillStyle = pick(cols); x.fillRect(px, py, r, r); } };
    const noiseRect = (rx, ry, w, h, cols, n) => { for (let i = 0; i < n; i++) { x.fillStyle = pick(cols); x.fillRect(rx + rnd() * w, ry + rnd() * h, 1.5, 1.5); } };
    if (kind === 'grass' || kind === 'turf') {
      const T2 = kind === 'turf';
      x.fillStyle = T2 ? '#4FAE46' : '#78C25A'; x.fillRect(0, 0, S, S);
      if (T2) { x.fillStyle = '#5CBF52'; for (let i = 0; i < 4; i += 2) x.fillRect(0, i * 128, S, 128); }
      else blot(46, ['rgba(146,214,106,A)', 'rgba(98,172,72,A)', 'rgba(126,200,84,A)', 'rgba(88,160,66,A)'], 30, 110, '.45');
      // little blades of grass
      const bl = T2 ? ['rgba(70,160,62,.8)', 'rgba(98,196,86,.8)', 'rgba(60,148,54,.8)'] : ['rgba(84,160,62,.75)', 'rgba(104,186,76,.75)', 'rgba(140,214,100,.75)', 'rgba(70,142,52,.7)', 'rgba(160,224,118,.6)'];
      x.lineCap = 'round';
      for (let i = 0; i < (T2 ? 4200 : 3600); i++) {
        const px = rnd() * S, py = rnd() * S, L = (T2 ? 4 : 6) + rnd() * (T2 ? 4 : 9), a = -Math.PI / 2 + (rnd() - .5) * 1.1;
        x.strokeStyle = pick(bl); x.lineWidth = 1.2 + rnd() * 1.4;
        x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * L, py + Math.sin(a) * L); x.stroke();
      }
      if (!T2) { for (let i = 0; i < 26; i++) { const px = rnd() * S, py = rnd() * S; x.fillStyle = pick(['#ffffff', '#FFF3B0', '#FFD166']); x.beginPath(); x.arc(px, py, 1.6 + rnd() * 1.2, 0, 7); x.fill(); } }
    } else if (kind === 'sand' || kind === 'wetsand') {
      const W2 = kind === 'wetsand';
      x.fillStyle = W2 ? '#D9BF86' : '#F2DDA4'; x.fillRect(0, 0, S, S);
      blot(30, W2 ? ['rgba(196,166,110,A)', 'rgba(232,210,160,A)'] : ['rgba(255,240,196,A)', 'rgba(226,198,140,A)', 'rgba(246,224,170,A)'], 40, 120, '.5');
      // wind ripples
      x.lineWidth = 3;
      for (let i = 0; i < 22; i++) { const y0 = rnd() * S, amp = 4 + rnd() * 6, ph = rnd() * 6, col = rnd() < .5 ? 'rgba(255,246,214,.55)' : 'rgba(214,184,128,.4)'; wrap((ox, oy) => { if (ox) return; x.strokeStyle = col; x.beginPath(); for (let k = 0; k <= 64; k++) { const px = k * 8, py = y0 + oy + Math.sin(k / 64 * Math.PI * 4 + ph) * amp; k ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); }); }
      speck(5200, W2 ? ['#C7AA72', '#E6D2A2', '#B8995F'] : ['#E2C88E', '#FFF4D6', '#D4B67A', '#C9A86A', '#FFFFFF'], 1, 2.4);
      if (!W2) for (let i = 0; i < 10; i++) { const px = rnd() * S, py = rnd() * S; x.fillStyle = pick(['#FFE4E1', '#FFFFFF', '#F7CAC9']); x.beginPath(); x.ellipse(px, py, 3 + rnd() * 2, 2 + rnd() * 1.5, rnd() * 3, 0, 7); x.fill(); }
    } else if (kind === 'brick') {
      x.fillStyle = '#E3D3B5'; x.fillRect(0, 0, S, S);
      const bw = 64, bh = 32, BC = [];
      for (let r = 0; r < S / bh; r++) { BC.push([]); for (let k = 0; k < S / bw; k++) BC[r].push(pick(['#C8553D', '#B5523B', '#D2694A', '#BF5B3F', '#A94A35', '#D47A55'])); }
      for (let r = 0; r < S / bh; r++) for (let k = -1; k < S / bw + 1; k++) {
        const bx = k * bw + (r % 2 ? bw / 2 : 0), by = r * bh, col = BC[r][(k + S / bw) % (S / bw)];
        x.fillStyle = col; x.fillRect(bx + 2, by + 2, bw - 4, bh - 4);
        x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(bx + 2, by + 2, bw - 4, 4);
        noiseRect(bx + 3, by + 3, bw - 6, bh - 6, ['rgba(0,0,0,.12)', 'rgba(255,255,255,.12)'], 40);
      }
    } else if (kind === 'tiles' || kind === 'paver') {
      const P2 = kind === 'paver', tw = P2 ? 128 : 128;
      x.fillStyle = P2 ? '#B9B4AA' : '#A9B1B6'; x.fillRect(0, 0, S, S);
      for (let r = 0; r < S / tw; r++) for (let k = 0; k < S / tw; k++) {
        const v = Math.floor(rnd() * 14) - 7, base = P2 ? [222, 216, 204] : [214, 219, 222];
        x.fillStyle = `rgb(${base[0] + v},${base[1] + v},${base[2] + v})`; x.fillRect(k * tw + 3, r * tw + 3, tw - 6, tw - 6);
        noiseRect(k * tw + 3, r * tw + 3, tw - 6, tw - 6, ['rgba(0,0,0,.08)', 'rgba(255,255,255,.18)', 'rgba(120,110,100,.12)'], 260);
        x.fillStyle = 'rgba(255,255,255,.22)'; x.fillRect(k * tw + 3, r * tw + 3, tw - 6, 3);
      }
      blot(6, ['rgba(120,110,100,A)'], 20, 50, '.12');
    } else if (kind === 'cobble') {
      x.fillStyle = '#A89C88'; x.fillRect(0, 0, S, S);
      const cw = S / 12;
      for (let r = 0; r < 12; r++) for (let k = 0; k < 12; k++) {
        const cx = k * cw + (r % 2 ? cw / 2 : 0) + (rnd() - .5) * 6, cy = r * cw + (rnd() - .5) * 6, w = cw - 6 - rnd() * 4, h = cw - 6 - rnd() * 4;
        const col = pick(['#E9DDC7', '#DCCDB2', '#EFE5D3', '#D6C6A8', '#E4D5BA']);
        wrap((ox, oy) => { x.fillStyle = col; x.beginPath(); x.roundRect ? x.roundRect(cx + ox, cy + oy, w, h, 9) : x.rect(cx + ox, cy + oy, w, h); x.fill(); x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(cx + ox + 6, cy + oy + 4, w - 14, 3); });
      }
      speck(1500, ['rgba(0,0,0,.08)', 'rgba(255,255,255,.2)'], 1, 2);
    } else if (kind === 'dirt') {
      x.fillStyle = '#C9A26B'; x.fillRect(0, 0, S, S);
      blot(34, ['rgba(178,140,90,A)', 'rgba(214,180,128,A)', 'rgba(160,124,80,A)'], 30, 100, '.5');
      speck(4200, ['#B38D5A', '#D9B884', '#A67F50', '#E3C796'], 1, 2.6);
      for (let i = 0; i < 70; i++) { const px = rnd() * S, py = rnd() * S, r = 3 + rnd() * 6, col = pick(['#9C8B78', '#B5A48F', '#8A7A68', '#C2B39E']); wrap((ox, oy) => { x.fillStyle = 'rgba(0,0,0,.15)'; x.beginPath(); x.ellipse(px + ox + 1.5, py + oy + 1.5, r, r * .7, 0, 0, 7); x.fill(); x.fillStyle = col; x.beginPath(); x.ellipse(px + ox, py + oy, r, r * .7, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.25)'; x.beginPath(); x.arc(px + ox - r * .3, py + oy - r * .25, r * .3, 0, 7); x.fill(); }); }
    } else if (kind === 'wood') {
      const pw = 64;
      for (let k = 0; k < S / pw; k++) {
        const col = pick(['#B07A4A', '#A06A3D', '#BC8654', '#9A6438', '#C18F5E']);
        x.fillStyle = col; x.fillRect(0, k * pw, S, pw);
        x.strokeStyle = 'rgba(80,45,20,.25)'; x.lineWidth = 1.5;
        for (let l = 0; l < 7; l++) { const yy = k * pw + 6 + rnd() * (pw - 12), ph = rnd() * 6; x.beginPath(); for (let px = 0; px <= S; px += 16) { const py = yy + Math.sin(px / S * Math.PI * 4 + ph) * 2; px ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); }
        x.fillStyle = 'rgba(60,32,14,.75)'; x.fillRect(0, k * pw, S, 3);
        const joint = Math.floor(rnd() * 4) * 128 + 64; x.fillRect(joint, k * pw, 3, pw);
        x.fillStyle = 'rgba(40,30,25,.8)'; [joint - 10, joint + 12].forEach(nx => { x.beginPath(); x.arc(nx, k * pw + 14, 2.2, 0, 7); x.arc(nx, k * pw + pw - 12, 2.2, 0, 7); x.fill(); });
      }
    }
    groundCanv[kind] = c; return c;
  }
  function ground(kind, rx, ry, tint) {
    rx = Math.max(.01, Math.round(rx * 1000) / 1000); ry = ry == null ? rx : Math.max(.01, Math.round(ry * 1000) / 1000);
    const key = kind + '|' + rx + '|' + ry + '|' + (tint || '');
    if (groundCache.has(key)) return groundCache.get(key);
    const tex = sharedTex(groundCanvas(kind)); tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(rx, ry); tex.anisotropy = 8;
    const m = new T.MeshStandardMaterial({ color: tint || '#ffffff', map: tex, roughness: kind === 'wood' || kind === 'tiles' ? .75 : .95, metalness: 0 });
    m.userData.shared = true; groundCache.set(key, m);
    return m;
  }
  /* little 3D tufts of grass, all in one draw call: spots = [[x, z, scale, colourIndex], ...] */
  function grassTufts(spots, cols) {
    const parts = [];
    [[-.07, 0, -.18, .32], [.06, .04, .2, .42], [0, -.06, 0, .5], [.09, -.03, .35, .3], [-.05, .07, -.4, .36]].forEach(([bx, bz, tilt, h]) => {
      const b = new T.BoxGeometry(.05, h, .05).toNonIndexed(); b.translate(0, h / 2, 0); b.rotateZ(tilt); b.rotateY(bx * 20); b.translate(bx, 0, bz); parts.push(b);
    });
    const n = parts.reduce((a, b) => a + b.attributes.position.count, 0), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
    parts.forEach(b => { pos.set(b.attributes.position.array, o * 3); nor.set(b.attributes.normal.array, o * 3); o += b.attributes.position.count; b.dispose(); });
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.BufferAttribute(nor, 3));
    const im = new T.InstancedMesh(geo, new T.MeshStandardMaterial({ color: '#ffffff', roughness: .9 }), spots.length);
    const mx = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(), ps = new T.Vector3(), up = new T.Vector3(0, 1, 0), cc = new T.Color();
    cols = cols || ['#5FA845', '#6DB94F', '#88D063', '#4F9A3B', '#9BDB73'];
    spots.forEach(([sx, sz, s, ci], i) => { q.setFromAxisAngle(up, (i * 2.399) % 6.283); sc.setScalar(s || 1); ps.set(sx, 0, sz); mx.compose(ps, q, sc); im.setMatrixAt(i, mx); im.setColorAt(i, cc.set(cols[(ci == null ? i : ci) % cols.length])); });
    im.castShadow = false; im.receiveShadow = true;
    return im;
  }

  const matCache = new Map();
  /* M(color) - a shared cartoon material. o: { own:true } for one you will change later */
  function M(color, o) {
    o = o || {};
    const key = [color, o.opacity, o.emissive, o.side, o.basic].join('|');
    if (!o.own && matCache.has(key)) return matCache.get(key);
    const P = { color, transparent: o.opacity != null && o.opacity < 1, opacity: o.opacity == null ? 1 : o.opacity, side: o.side || T.FrontSide };
    const m = o.basic ? new T.MeshBasicMaterial(P) : new T.MeshStandardMaterial(Object.assign(P, PLASTIC, { emissive: o.emissive || 0 }));
    if (!o.own) { m.userData.shared = true; matCache.set(key, m); }
    return m;
  }
  function mesh(geo, mat, x, y, z, parent) {
    const m = new T.Mesh(geo, typeof mat === 'string' || typeof mat === 'number' ? M(mat) : mat);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = true; m.receiveShadow = true;
    if (parent) parent.add(m);
    return m;
  }
  const boxCache = new Map();
  /* box(w, h, d) - a shared box geometry (never disposed) */
  function box(w, h, d) {
    const key = w + '|' + h + '|' + d;
    if (!boxCache.has(key)) { const g = new T.BoxGeometry(w, h, d); g.userData.shared = true; boxCache.set(key, g); }
    return boxCache.get(key);
  }
  const group = (x, y, z, parent) => { const g = new T.Group(); g.position.set(x || 0, y || 0, z || 0); if (parent) parent.add(g); return g; };

  /* ---------- loop, ticks and tweens ---------- */
  let ticks = [], tweens = [], time = 0, last = 0, paused = false, sunFollow = null;
  const camLook = new T.Vector3();
  function onTick(f) { ticks.push(f); return () => { ticks = ticks.filter(x => x !== f); }; }
  const EASE = {
    linear: k => k,
    out: k => 1 - Math.pow(1 - k, 3),
    inOut: k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2,
    back: k => { const c = 1.7; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); },
    in: k => k * k * k
  };
  /* tween(ms, k => {...}, ease) - resolves when it ends */
  function tween(ms, fn, ease) {
    return new Promise(res => tweens.push({ t: 0, ms: Math.max(1, ms), fn, ease: EASE[ease || 'inOut'] || ease, res }));
  }
  let hold = false;                        // true: build the world, but do not draw it yet
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = paused ? 0 : Math.min(.05, last ? (now - last) / 1000 : 0); last = now; time += dt;
    for (const f of ticks.slice()) f(dt, time);
    if (tweens.length) {
      const live = [];
      for (const tw of tweens) {
        tw.t += dt * 1000;
        const k = Math.min(1, tw.t / tw.ms);
        tw.fn(tw.ease(k));
        if (k < 1) live.push(tw); else tw.res();
      }
      tweens = tweens.filter(tw => live.includes(tw));
    }
    camera.lookAt(camLook);
    if (sunFollow) {          // a big world: the sun's shadow box follows the camera, so it stays small and sharp
      const tx = Math.round(camLook.x / 4) * 4, tz = Math.round(camLook.z / 4) * 4;
      sun.target.position.set(tx, 0, tz); sun.position.set(tx + sunFollow.x, sunFollow.y, tz + sunFollow.z);
    }
    if (renderer && !hold) renderer.render(scene, camera);
  }
  requestAnimationFrame(loop);

  /* ---------- sky ---------- */
  const skyCanvas = document.createElement('canvas'); skyCanvas.width = 4; skyCanvas.height = 256;
  const skyTex = new T.CanvasTexture(skyCanvas); skyTex.colorSpace = T.SRGBColorSpace;
  function sky(top, bottom, mid) {
    const c = skyCanvas.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, top); if (mid) g.addColorStop(.55, mid); g.addColorStop(1, bottom);
    c.fillStyle = g; c.fillRect(0, 0, 4, 256);
    skyTex.needsUpdate = true;
    scene.background = skyTex;
  }

  /* ---------- reset: throw away the last scene ---------- */
  function disposeTree(o) {
    o.traverse(n => {
      if (n.geometry && !n.geometry.userData.shared) n.geometry.dispose();
      const ms = n.material ? (Array.isArray(n.material) ? n.material : [n.material]) : [];
      ms.forEach(m => {
        if (m.userData.shared) return;
        if (m.map && m.map.userData.temp) m.map.dispose();
        m.dispose();
      });
    });
  }
  let tapBlock = false;
  function reset(o) {
    o = o || {};
    ticks = []; tweens = []; paused = false; hold = false;
    if (renderer) renderer.shadowMap.autoUpdate = true;
    drag = null; hoverCb = null; groundCb = null; tapBlock = false; hitList.clear();
    talkers.length = 0;
    world.children.slice().forEach(c => { world.remove(c); disposeTree(c); });
    sky(o.skyTop || '#7EC8F5', o.skyBottom || '#DFF3FF', o.skyMid);
    scene.fog = o.fog === false ? null : new T.Fog(o.fogColor || o.skyBottom || '#DFF3FF', o.fogNear || 30, o.fogFar || 90);
    hemi.color.set(o.hemiSky || '#ffffff'); hemi.groundColor.set(o.hemiGround || '#8aa070'); hemi.intensity = o.hemi == null ? 1.6 : o.hemi;
    sun.color.set(o.sunColor || '#ffffff'); sun.intensity = o.sun == null ? 2.4 : o.sun;
    sun.position.set(...(o.sunPos || [10, 18, 8])); sun.target.position.set(0, 0, 0);
    sunFollow = o.sunFollow ? new T.Vector3(...(o.sunPos || [10, 18, 8])) : null;
    const sz = o.shadowSize || 22;
    Object.assign(sun.shadow.camera, { left: -sz, right: sz, top: sz, bottom: -sz });
    sun.shadow.camera.updateProjectionMatrix();
    camera.fov = o.fov || 42; camera.updateProjectionMatrix();
    camera.position.set(...(o.cam || [0, 6, 14]));
    camLook.set(...(o.look || [0, 1, 0]));
    sceneEl.style.cursor = '';
  }
  function setCam(pos, look, ms, ease) {
    if (!ms) { camera.position.set(...pos); camLook.set(...look); return Promise.resolve(); }
    const p0 = camera.position.clone(), l0 = camLook.clone(), p1 = new T.Vector3(...pos), l1 = new T.Vector3(...look);
    return tween(ms, k => { camera.position.lerpVectors(p0, p1, k); camLook.lerpVectors(l0, l1, k); }, ease);
  }
  function lights(o) {
    if (o.sky) sky(...o.sky);
    if (o.fog && scene.fog) scene.fog.color.set(o.fog);
    if (o.hemi != null) hemi.intensity = o.hemi;
    if (o.hemiSky) hemi.color.set(o.hemiSky);
    if (o.sun != null) sun.intensity = o.sun;
    if (o.sunColor) sun.color.set(o.sunColor);
    if (o.sunPos) { if (sunFollow) sunFollow.set(...o.sunPos); else sun.position.set(...o.sunPos); }
  }

  /* ---------- pointer: tap, drag and ground clicks ---------- */
  const ray = new T.Raycaster(), ndc = new T.Vector2();
  function rayAt(cx, cy) {
    const r = canvas.getBoundingClientRect();
    ndc.set((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray;
  }
  function pick(cx, cy, list) {
    rayAt(cx, cy);
    const hits = ray.intersectObjects(list || world.children, true);
    for (const h of hits) { let o = h.object, vis = true; while (o) { if (!o.visible) vis = false; o = o.parent; } if (vis) return h; }
    return null;
  }
  const owner = (o, key) => { while (o && !o.userData[key]) o = o.parent; return o; };
  /* the point where the pointer ray meets a flat plane (default: the ground y = 0) */
  function planeAt(cx, cy, v, axis) {
    rayAt(cx, cy);
    const pl = new T.Plane(axis === 'z' ? new T.Vector3(0, 0, 1) : new T.Vector3(0, 1, 0), -(v || 0));
    const p = new T.Vector3();
    return ray.ray.intersectPlane(pl, p) ? p : null;
  }
  /* only things you can tap or drag are tested by the pointer ray (testing the whole world on every mouse move was slow on the big map) */
  const hitList = new Set();
  const inWorld = o => { while (o) { if (o === world) return true; if (!o.visible) return false; o = o.parent; } return false; };
  function hitTargets() { const out = []; hitList.forEach(o => { if (inWorld(o)) out.push(o); }); return out; }
  function tappable(obj, fn) { obj.userData.tap = fn; hitList.add(obj); return obj; }
  /* draggable(obj, { plane: 'ground' | 'front', y, onStart, onMove(p), onDrop(p, cx, cy) -> keep?, onTap }) */
  function draggable(obj, o) { obj.userData.drag = o; hitList.add(obj); return obj; }
  let drag = null, hoverCb = null, groundCb = null, lastHover = 0;
  function dragPoint(d, cx, cy) {
    return d.o.plane === 'front' ? planeAt(cx, cy, d.o.z || 0, 'z') : planeAt(cx, cy, d.o.y || 0);
  }
  sceneEl.addEventListener('pointerdown', e => {
    if (e.target !== sceneEl || tapBlock) return;
    const h = pick(e.clientX, e.clientY, hitTargets());
    const dObj = h && owner(h.object, 'drag');
    if (dObj && (!dObj.userData.drag.can || dObj.userData.drag.can())) {
      drag = { obj: dObj, o: dObj.userData.drag, id: e.pointerId, sx: e.clientX, sy: e.clientY, moved: false, start: dObj.position.clone() };
      try { sceneEl.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ }
      e.preventDefault();
      return;
    }
    const tObj = h && owner(h.object, 'tap');
    if (tObj) { tObj.userData.tap(h, e); return; }
    if (groundCb) { const p = planeAt(e.clientX, e.clientY, 0); if (p) groundCb(p, h, e); }
  });
  sceneEl.addEventListener('pointermove', e => {
    if (drag && e.pointerId === drag.id) {
      if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) { drag.moved = true; if (drag.o.onStart) drag.o.onStart(); }
      if (drag.moved) { const p = dragPoint(drag, e.clientX, e.clientY); if (p && drag.o.onMove) drag.o.onMove(p, e.clientX, e.clientY); }
      return;
    }
    if (e.target !== sceneEl || e.pointerType === 'touch') return;
    const nowMs = performance.now(); if (nowMs - lastHover < 70) return; lastHover = nowMs;
    const h = pick(e.clientX, e.clientY, hitTargets());
    const hot = h && (owner(h.object, 'tap') || owner(h.object, 'drag'));
    sceneEl.style.cursor = hot ? 'pointer' : '';
    if (hoverCb) hoverCb(hot, h);
  });
  const endDrag = (e, cancel) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null;
    if (!d.moved) { if (!cancel && d.o.onTap) d.o.onTap(); return; }
    const p = dragPoint(d, e.clientX, e.clientY);
    const kept = !cancel && p && d.o.onDrop ? d.o.onDrop(p, e.clientX, e.clientY) : false;
    if (!kept && d.obj.parent) {
      const from = d.obj.position.clone();
      tween(300, k => d.obj.position.lerpVectors(from, d.start, k), 'out');
      if (d.o.onReturn) d.o.onReturn();
    }
  };
  sceneEl.addEventListener('pointerup', e => endDrag(e, false));
  sceneEl.addEventListener('pointercancel', e => endDrag(e, true));

  /* world position -> stage pixels (for HTML labels and effects) */
  function toScreen(v) {
    camera.lookAt(camLook); camera.updateMatrixWorld();
    const p = (v.isVector3 ? v.clone() : new T.Vector3(...v)).project(camera);
    return { x: (p.x + 1) / 2 * W, y: (1 - p.y) / 2 * H, behind: p.z > 1 };
  }
  const worldPos = o => { const v = new T.Vector3(); o.getWorldPosition(v); return v; };

  /* ---------- textures from the game's own SVG art ---------- */
  const texCache = {};
  function svgImage(svg, size, cb) {
    const img = new Image();
    img.onload = () => cb(img);
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', `<svg width="${size}" height="${size}" `));
  }
  /* round sticker texture: white disc, coloured ring, the food / activity art on top */
  function artTex(id, ring, shape) {
    const key = id + '|' + ring + '|' + shape;
    if (texCache[key]) return texCache[key];
    const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
    const x = c.getContext('2d');
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    const base = () => {
      x.clearRect(0, 0, S, S);
      x.fillStyle = '#ffffff';
      if (shape === 'card') { x.beginPath(); x.roundRect(4, 4, S - 8, S - 8, 34); x.fill(); x.lineWidth = 12; x.strokeStyle = ring || '#ffffff'; x.stroke(); }
      else if (shape !== 'bare') { x.beginPath(); x.arc(S / 2, S / 2, S / 2 - 2, 0, 7); x.fill(); x.lineWidth = 14; x.strokeStyle = ring || '#ffffff'; x.beginPath(); x.arc(S / 2, S / 2, S / 2 - 9, 0, 7); x.stroke(); }
    };
    base();
    const svg = window.Art.art(id) || window.Art[id] && window.Art[id]();
    if (svg) svgImage(svg, 200, img => { base(); const m = shape === 'bare' ? 4 : 34; x.drawImage(img, m, m, S - m * 2, S - m * 2); tex.needsUpdate = true; });
    texCache[key] = tex;
    return tex;
  }
  function svgTex(key, svg, w, h) {
    if (texCache[key]) return texCache[key];
    const c = document.createElement('canvas'); c.width = w; c.height = h || w;
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
    const img = new Image();
    img.onload = () => { c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); tex.needsUpdate = true; };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', `<svg width="${w}" height="${h || w}" preserveAspectRatio="none" `));
    texCache[key] = tex;
    return tex;
  }

  /* token(id) - a chunky 3D coin with the art on both faces.
     o: { r, ring, shape: 'coin' | 'card', thick } */
  const tokenRingGeo = new T.TorusGeometry(1, .07, 8, 32); tokenRingGeo.userData.shared = true;
  const tokenGlowGeo = new T.CircleGeometry(1, 32); tokenGlowGeo.userData.shared = true;
  function token(id, o) {
    o = o || {};
    // real 3D food and drinks (js/food3d.js), with a coloured ring under them: green = healthy, red / pink = junk
    if (o.shape !== 'card' && !o.flat && window.FOOD3D && window.FOOD3D.has(id)) {
      const g = new T.Group(), r = o.r || .55, k = r / .55 * 1.25;
      const f = window.FOOD3D.make(id); f.scale.setScalar(k); g.add(f);
      if (o.ring && o.ring !== '#ffffff') {
        const ring = mesh(tokenRingGeo, M(o.ring, { basic: true }), 0, -r * .95, 0, g); ring.rotation.x = Math.PI / 2; ring.scale.setScalar(r * .95); ring.castShadow = false; ring.receiveShadow = false;
        const glow = mesh(tokenGlowGeo, M(o.ring, { basic: true, opacity: .25 }), 0, -r * .96, 0, g); glow.rotation.x = -Math.PI / 2; glow.scale.setScalar(r * .95); glow.castShadow = false; glow.receiveShadow = false;
      }
      g.userData.id = id; g.userData.food3d = f;
      return g;
    }
    const g = new T.Group(), r = o.r || .55, th = o.thick || .14;
    const ring = o.ring || '#ffffff';
    const tex = artTex(id, ring, o.shape === 'card' ? 'card' : 'coin');
    const face = new T.MeshBasicMaterial({ map: tex, transparent: true });
    face.userData.shared = true;
    if (o.shape === 'card') {
      const w = r * 2, h = r * 2;
      mesh(new T.BoxGeometry(w * .97, h * .97, th), ring, 0, 0, 0, g);
      const f = mesh(new T.PlaneGeometry(w, h), face, 0, 0, th / 2 + .006, g); f.castShadow = false;
      const b = mesh(new T.PlaneGeometry(w, h), face, 0, 0, -th / 2 - .006, g); b.rotation.y = Math.PI; b.castShadow = false;
    } else {
      const rim = mesh(new T.CylinderGeometry(r, r, th, 36), ring, 0, 0, 0, g); rim.rotation.x = Math.PI / 2;
      const f = mesh(new T.CircleGeometry(r * 1.0, 36), face, 0, 0, th / 2 + .006, g); f.castShadow = false;
      const b = mesh(new T.CircleGeometry(r * 1.0, 36), face, 0, 0, -th / 2 - .006, g); b.rotation.y = Math.PI; b.castShadow = false;
    }
    g.userData.id = id;
    return g;
  }
  /* a flat picture standing in the world (no rim) */
  function picture(id, size) {
    const m = new T.MeshBasicMaterial({ map: artTex(id, null, 'bare'), transparent: true, side: T.DoubleSide, alphaTest: .05 });
    m.userData.shared = true;
    const p = mesh(new T.PlaneGeometry(size || 1, size || 1), m);
    p.castShadow = false;
    return p;
  }

  /* ---------- text labels (always face the camera) ---------- */
  const FONT = '"Lilita One", "Fredoka", "Arial Black", sans-serif';
  function label(text, sub, o) {
    o = o || {};
    const c = document.createElement('canvas');
    const draw = () => {
      const x = c.getContext('2d');
      const big = o.px || 54, small = Math.round(big * .58);
      if (sub && window.msOn && !window.msOn() && !o.keepSub && !/[0-9\u2605\u00b7]/.test(sub)) sub = '';   // Bahasa line hidden in EN / 中文 mode
      let zh = o.zh === false || !window.zhFor ? '' : window.zhFor(text);   // third line in Chinese
      const LM = window.langMode ? window.langMode() : 'all';
      // one language only: Bahasa or 中文 becomes the big line, the English goes away
      if (LM === 'ms' && sub && !o.keepSub) { const m2 = sub.match(/^([^0-9\u2605\u00b7]+?)\s*([0-9\u2605\u00b7].*)?$/); if (m2) { text = m2[1].trim(); sub = (m2[2] || '').trim(); } }
      if (LM === 'zh' && zh) { text = zh; zh = ''; if (sub && !/[0-9\u2605\u00b7]/.test(sub)) sub = ''; }
      const ZF = `700 ${small}px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif`;
      x.font = `400 ${big}px ${FONT}`;
      let w = x.measureText(text).width;
      if (sub) { x.font = `600 ${small}px "Fredoka", sans-serif`; w = Math.max(w, x.measureText(sub).width); }
      if (zh) { x.font = ZF; w = Math.max(w, x.measureText(zh).width); }
      const padX = 34, h = big + (sub ? small + 18 : 0) + (zh ? small + 14 : 0) + 34;
      c.width = Math.ceil(w + padX * 2); c.height = Math.ceil(h);
      x.font = `400 ${big}px ${FONT}`;
      x.fillStyle = o.bg || '#ffffff'; x.strokeStyle = o.border || '#1F2933'; x.lineWidth = 8;
      x.beginPath(); x.roundRect(4, 4, c.width - 8, c.height - 8, 16); x.fill(); x.stroke();
      x.fillStyle = o.color || '#264653'; x.textAlign = 'center'; x.textBaseline = 'top';
      x.fillText(text, c.width / 2, 18);
      if (sub) { x.font = `600 ${small}px "Fredoka", sans-serif`; x.fillStyle = o.subColor || '#5b7280'; x.fillText(sub, c.width / 2, 18 + big + 10); }
      if (zh) { x.font = ZF; x.fillStyle = o.subColor || '#5b7280'; x.fillText(zh, c.width / 2, 18 + big + (sub ? small + 18 : 0) + 8); }
      tex.needsUpdate = true;
      const k = (o.size || .5) / 70;
      sp.scale.set(c.width * k, c.height * k, 1);
    };
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.userData.temp = true;
    const mat = new T.SpriteMaterial({ map: tex, depthTest: o.depthTest !== false, transparent: true });
    const sp = new T.Sprite(mat);
    sp.center.set(.5, 0);
    draw();
    if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(draw);
    sp.userData.redraw = (t2, s2, o2) => { text = t2; sub = s2; if (o2) o = Object.assign({}, o, o2); draw(); };
    sp.renderOrder = 10;
    return sp;
  }

  /* ======================================================
     CHARACTERS - Sihat, Aina, Wei and Kavi as chunky toys
     ====================================================== */
  const CAST = {
    sihat: { skin: '#D19560', shirt: '#2FB3A2', shorts: '#2C5364', hair: 'short', hairC: '#2E211B', shoe: '#FF8A1F', cape: '#E63946' },
    aina: { skin: '#E6B383', shirt: '#F25C8A', shorts: '#6A4C93', hair: 'tudung', hairC: '#FFB3CC', shoe: '#ffffff', longSleeve: true },
    wei: { skin: '#F6CFA6', shirt: '#FFC93C', shorts: '#3A6EA5', hair: 'buns', hairC: '#1F1A1C', shoe: '#E63946' },
    kavi: { skin: '#9A6238', shirt: '#4D96FF', shorts: '#E76F51', hair: 'curly', hairC: '#1B1414', shoe: '#52B788' }
  };
  const talkers = [];
  let talk = { who: null, open: 0 };
  function setTalk(who, open) { talk = { who, open }; }

  /* face decals, drawn once and shared: happy, sad, blink, sleep, talk1, talk2 */
  const FACES = {};
  function faceTex(state) {
    if (FACES[state]) return FACES[state];
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d');
    x.fillStyle = '#1B1B1F'; x.strokeStyle = '#1B1B1F'; x.lineCap = 'round'; x.lineJoin = 'round';
    const eyes = () => [88, 168].forEach(ex => { x.beginPath(); x.ellipse(ex, 104, 15, 25, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(ex + 5, 94, 5, 7, 0, 0, 7); x.fill(); x.fillStyle = '#1B1B1F'; });
    if (state === 'blink' || state === 'sleep') {
      x.lineWidth = 9; [88, 168].forEach(ex => { x.beginPath(); state === 'sleep' ? x.arc(ex, 98, 16, .15 * Math.PI, .85 * Math.PI) : (x.moveTo(ex - 16, 106), x.lineTo(ex + 16, 106)); x.stroke(); });
    } else eyes();
    x.lineWidth = 11;
    if (state === 'happy' || state === 'blink') { x.beginPath(); x.arc(128, 132, 50, .18 * Math.PI, .82 * Math.PI); x.stroke(); }
    else if (state === 'sleep') { x.lineWidth = 8; x.beginPath(); x.arc(128, 150, 22, .2 * Math.PI, .8 * Math.PI); x.stroke(); }
    else if (state === 'sad') {
      x.beginPath(); x.arc(128, 222, 46, 1.25 * Math.PI, 1.75 * Math.PI); x.stroke();
      x.lineWidth = 8; x.beginPath(); x.moveTo(66, 66); x.lineTo(104, 58); x.moveTo(190, 66); x.lineTo(152, 58); x.stroke();
    } else {   // talking
      const h = state === 'talk2' ? 46 : 26;
      x.fillStyle = '#5A1420'; x.beginPath(); x.moveTo(84, 150); x.quadraticCurveTo(128, 150 + h * 2.1, 172, 150); x.closePath(); x.fill();
      x.fillStyle = '#ffffff'; x.fillRect(100, 150, 56, 9);
    }
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    return (FACES[state] = tex);
  }
  const headGeo = (() => {
    const g = new T.CylinderGeometry(.3, .3, .42, 28); g.userData.shared = true; return g;
  })();
  const capGeo = (() => { const g = new T.SphereGeometry(.3, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2); g.userData.shared = true; return g; })();
  const faceGeo = (() => { const g = new T.CylinderGeometry(.303, .303, .44, 16, 1, true, -.95, 1.9); g.userData.shared = true; return g; })();

  /* kid(who) - a blocky toy avatar: square legs, arms and torso, round-edged head with a face decal */
  let lookFn = null;
  /* setLook(fn): fn(who) returns { shirt, cape, hat } to dress a character (used for the player's avatar) */
  function setLook(fn) { lookFn = fn; }
  function kid(who, o) {
    who = who || 'sihat'; o = o || {};
    const look = (o.look !== undefined ? o.look : lookFn && lookFn(who)) || {};
    const c = Object.assign({}, CAST[who]);
    if (look.shirt) c.shirt = look.shirt;
    if (look.cape !== undefined) c.cape = look.cape || null;
    ['skin', 'hair', 'hairC', 'shorts', 'shoe'].forEach(k => { if (look[k]) c[k] = look[k]; });
    if (look.skirt !== undefined) c.skirt = look.skirt;
    const g = new T.Group(), P = {};
    const root = group(0, 0, 0, g); root.scale.setScalar(.9);
    const body = group(0, 0, 0, root); P.body = body;
    // legs: shorts on top, then skin, then a shoe
    const leg = s => {
      const p = group(s * .19, .76, 0, body);
      mesh(box(.37, .3, .38), c.shorts, 0, -.15, 0, p);
      mesh(box(.35, .36, .36), c.longSleeve ? c.shorts : c.skin, 0, -.48, 0, p);
      mesh(box(.37, .12, .44), c.shoe, 0, -.7, .03, p);
      return p;
    };
    P.legL = leg(-1); P.legR = leg(1);
    if (c.skirt) { mesh(box(.86, .34, .5), c.shorts, 0, .64, 0, body); mesh(box(.92, .08, .54), c.shorts, 0, .49, 0, body); }
    // torso
    mesh(box(.76, .74, .38), c.shirt, 0, 1.13, 0, body);
    mesh(box(.77, .1, .39), c.shorts, 0, .8, 0, body);
    if (who === 'wei') [1.02, 1.22].forEach(y => mesh(box(.77, .07, .39), '#ffffff', 0, y, 0, body));
    if (who === 'kavi') { const d = mesh(new T.CircleGeometry(.12, 20), '#ffffff', 0, 1.16, .195, body); d.castShadow = false; }
    if (who === 'sihat') { const st = mesh(new T.CircleGeometry(.14, 5), '#FFD166', 0, 1.17, .195, body); st.rotation.z = Math.PI / 2; st.castShadow = false; }
    // arms
    const arm = s => {
      const p = group(s * .57, 1.42, 0, body);
      mesh(box(.37, .26, .38), c.shirt, 0, -.07, 0, p);
      mesh(box(.35, .5, .36), c.longSleeve ? c.shirt : c.skin, 0, -.45, 0, p);
      if (c.longSleeve) mesh(box(.351, .12, .361), c.skin, 0, -.64, 0, p);
      return p;
    };
    P.armL = arm(-1); P.armR = arm(1);
    // cape
    if (c.cape) {
      const cp = group(0, 1.48, -.2, body);
      mesh(box(.7, .95, .04), c.cape, 0, -.47, 0, cp);
      cp.rotation.x = .18; P.cape = cp;
    }
    // head: a round-edged block with a face decal
    const head = group(0, 1.82, 0, body); P.head = head;
    mesh(headGeo, c.skin, 0, 0, 0, head);
    const top = mesh(capGeo, c.skin, 0, .21, 0, head); top.scale.y = .32;
    const bot = mesh(capGeo, c.skin, 0, -.21, 0, head); bot.scale.y = -.32;
    const faceMat = new T.MeshStandardMaterial(Object.assign({ map: faceTex('happy'), transparent: true }, PLASTIC));
    const face = mesh(faceGeo, faceMat, 0, 0, 0, head); face.castShadow = false; P.face = face; face.userData.state = 'happy';
    // hair and hats are blocks too
    const H = c.hairC;
    if (c.hair === 'short') {
      mesh(box(.66, .2, .66), H, 0, .3, 0, head);
      mesh(box(.66, .42, .16), H, 0, .1, -.27, head);
      mesh(box(.66, .1, .14), H, 0, .2, .26, head);
      [-1, 1].forEach(s => mesh(box(.08, .3, .5), H, s * .32, .14, -.06, head));
    } else if (c.hair === 'curly') {
      mesh(box(.68, .22, .68), H, 0, .31, 0, head);
      mesh(box(.68, .44, .18), H, 0, .1, -.28, head);
      [[-.22, -.2], [0, -.22], [.22, -.2], [-.24, .05], [.24, .05], [-.1, .2], [.12, .2], [0, 0]].forEach(([a, b], k) => mesh(box(.24, .2, .24), H, a, .45 + (k % 3) * .03, b, head));
      [-1, 1].forEach(s => mesh(box(.1, .34, .56), H, s * .33, .14, -.05, head));
    } else if (c.hair === 'buns') {
      mesh(box(.66, .2, .66), H, 0, .3, 0, head);
      mesh(box(.66, .44, .16), H, 0, .1, -.27, head);
      mesh(box(.66, .08, .14), H, 0, .22, .26, head);
      [-1, 1].forEach(s => { mesh(box(.08, .32, .5), H, s * .32, .13, -.06, head); mesh(box(.24, .24, .24), H, s * .3, .46, -.08, head); });
    } else if (c.hair === 'tudung') {
      // a scarf made of blocks: over the top, both sides, the back and under the chin, face left open
      mesh(box(.72, .16, .72), H, 0, .31, 0, head);
      [-1, 1].forEach(s => mesh(box(.12, .7, .66), H, s * .35, 0, -.02, head));
      mesh(box(.72, .7, .14), H, 0, 0, -.33, head);
      mesh(box(.72, .14, .3), H, 0, -.35, .12, head);
      mesh(box(.86, .28, .52), H, 0, 1.52, 0, body);
      mesh(box(.5, .3, .06), H, 0, 1.3, .2, body);
    }
    else if (c.hair === 'long' || c.hair === 'pony') {
      mesh(box(.68, .2, .68), H, 0, .31, 0, head);
      mesh(box(.68, .1, .14), H, 0, .22, .27, head);
      [-1, 1].forEach(s => mesh(box(.1, c.hair === 'long' ? .62 : .32, .56), H, s * .33, c.hair === 'long' ? -.02 : .13, -.05, head));
      if (c.hair === 'long') mesh(box(.68, .95, .16), H, 0, -.12, -.3, head);
      else { mesh(box(.66, .42, .16), H, 0, .1, -.27, head); const pt = mesh(box(.22, .55, .22), H, 0, -.05, -.45, head); pt.rotation.x = .35; mesh(box(.26, .1, .26), '#FF6FB5', 0, .22, -.4, head); }
    }
    if (look.hat && look.hat !== 'none') head.add(hat(look.hat));
    g.traverse(n => { if (n.isMesh) { n.castShadow = n !== face; n.receiveShadow = false; } });
    if (o.scale) g.scale.setScalar(o.scale);
    g.userData = { who, P, anim: o.anim || 'idle', mood: 'happy', ph: Math.random() * 6, once: null, kid: true, noBake: true };      // never merged into the still scenery (a still rider would lose its body)
    setMood(g, o.mood || 'happy');
    if (!o.still) { talkers.push(g); onTick((dt, t) => animate(g, dt, t)); }
    return g;
  }
  /* ---------- hats (sit on top of the head) ---------- */
  function hat(id) {
    const g = new T.Group();
    if (id === 'cap') {
      mesh(box(.72, .2, .72), '#E63946', 0, .48, 0, g); mesh(box(.56, .05, .34), '#C1121F', 0, .4, .46, g);
      mesh(box(.16, .06, .16), '#ffffff', 0, .6, 0, g);
    } else if (id === 'band') {
      mesh(box(.68, .12, .68), '#FF4D6D', 0, .2, 0, g); mesh(box(.3, .06, .02), '#ffffff', 0, .2, .345, g);
    } else if (id === 'party') {
      const c = mesh(new T.ConeGeometry(.28, .62, 4), '#9B5DE5', 0, .78, 0, g); c.rotation.y = Math.PI / 4;
      mesh(box(.14, .14, .14), '#FFD166', 0, 1.12, 0, g);
      [.6, .8].forEach((y, i) => { const r = mesh(box(.44 - i * .14, .05, .44 - i * .14), i ? '#4D96FF' : '#FF6FB5', 0, y, 0, g); r.rotation.y = Math.PI / 4; });
    } else if (id === 'chef') {
      mesh(box(.66, .16, .66), '#ffffff', 0, .46, 0, g); mesh(box(.78, .42, .78), '#ffffff', 0, .74, 0, g);
      mesh(box(.5, .2, .5), '#F1F1F1', 0, 1.02, 0, g);
    } else if (id === 'helmet') {
      mesh(box(.8, .3, .8), '#4D96FF', 0, .48, 0, g); mesh(box(.16, .32, .82), '#ffffff', 0, .49, 0, g);
      mesh(box(.6, .06, .2), '#1F2933', 0, .34, .44, g);
    } else if (id === 'phones') {
      mesh(box(.74, .08, .14), '#1F2933', 0, .5, 0, g);
      [-1, 1].forEach(s2 => { mesh(box(.08, .4, .1), '#1F2933', s2 * .37, .3, 0, g); mesh(box(.14, .26, .26), '#FF6FB5', s2 * .38, .04, 0, g); });
    } else if (id === 'crown') {
      mesh(box(.74, .18, .74), '#FFC300', 0, .48, 0, g);
      [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1], [0, -1], [1, 0], [-1, 0]].forEach(([a, b]) => mesh(box(.12, .2, .12), '#FFC300', a * .31, .66, b * .31, g));
      mesh(box(.14, .14, .04), '#E63946', 0, .48, .38, g); mesh(box(.1, .1, .04), '#4D96FF', .22, .48, .38, g); mesh(box(.1, .1, .04), '#52B788', -.22, .48, .38, g);
    } else if (id === 'ninja') {
      mesh(box(.68, .12, .68), '#1F2933', 0, .24, 0, g);
      [[.12, .1], [.2, -.06]].forEach(([y, r]) => { const t2 = mesh(box(.08, .32, .06), '#1F2933', -.05 + y, .18, -.38, g); t2.rotation.z = r; });
    }
    g.traverse(n => { if (n.isMesh) { n.castShadow = true; } });
    return g;
  }
  /* ---------- pets: little block animals that follow the player ---------- */
  const PETS = {
    kitten: { c: '#FFA94D', c2: '#FFE8CC', ears: 'cat' }, puppy: { c: '#B07D4F', c2: '#F3D9B1', ears: 'dog' },
    bunny: { c: '#F8F9FA', c2: '#FFC9DE', ears: 'bunny' }, dino: { c: '#52B788', c2: '#B7E4C7', ears: 'dino' },
    buddy: { c: '#7FE0B0', c2: '#2A9D8F', ears: 'buddy' }
  };
  function pet(id) {
    const P2 = PETS[id] || PETS.kitten;
    const g = new T.Group(), body = group(0, 0, 0, g);
    if (P2.ears === 'buddy') {
      mesh(box(.6, .5, .55), P2.c, 0, .3, 0, body);
      mesh(box(.62, .12, .57), P2.c2, 0, .5, 0, body);
      [-1, 1].forEach(s2 => { mesh(box(.12, .14, .02), '#ffffff', s2 * .13, .34, .28, body); mesh(box(.06, .08, .02), '#143D3A', s2 * .13, .33, .29, body); });
      mesh(box(.2, .05, .02), '#7A2430', 0, .2, .28, body);
      mesh(box(.06, .2, .06), '#52B788', 0, .65, 0, body);
    } else {
      mesh(box(.42, .3, .6), P2.c, 0, .3, 0, body);                        // body
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => mesh(box(.12, .18, .12), P2.c, a * .14, .09, b * .2, body));   // legs
      const head = group(0, .58, .3, body);
      mesh(box(.42, .36, .36), P2.c, 0, 0, 0, head);
      mesh(box(.22, .12, .06), P2.c2, 0, -.08, .19, head);                 // snout
      [-1, 1].forEach(s2 => mesh(box(.07, .09, .02), '#1B1B1F', s2 * .1, .05, .19, head));
      mesh(box(.07, .05, .02), '#1B1B1F', 0, -.05, .225, head);
      if (P2.ears === 'cat') [-1, 1].forEach(s2 => { const e = mesh(new T.ConeGeometry(.08, .16, 4), P2.c, s2 * .13, .24, 0, head); e.rotation.y = Math.PI / 4; });
      if (P2.ears === 'dog') [-1, 1].forEach(s2 => mesh(box(.08, .2, .14), '#7A4A2A', s2 * .24, .02, 0, head));
      if (P2.ears === 'bunny') [-1, 1].forEach(s2 => { mesh(box(.08, .34, .06), P2.c, s2 * .1, .32, 0, head); mesh(box(.04, .26, .02), P2.c2, s2 * .1, .32, .035, head); });
      if (P2.ears === 'dino') { [0, 1, 2].forEach(i => mesh(box(.06, .12, .1), '#FFD166', 0, .52 - i * .02, .12 - i * .2, body)); }
      const tail = mesh(box(.08, .08, P2.ears === 'dino' ? .4 : .24), P2.c, 0, .36, -.38, body); tail.rotation.x = P2.ears === 'dino' ? .3 : -.6;
      if (P2.ears === 'bunny') { tail.scale.set(1.6, 1.6, .6); tail.material = M('#ffffff'); }
    }
    g.traverse(n => { if (n.isMesh) n.castShadow = true; });
    g.userData = { pet: id, body, hop: Math.random() * 6, noBake: true };
    return g;
  }
  /* call every frame: the pet hops after its owner */
  function petFollow(pg, owner, dt, t) {
    const u = pg.userData, tgt = owner.position.clone().add(new T.Vector3(-.9, 0, .6).applyAxisAngle(new T.Vector3(0, 1, 0), owner.rotation.y));
    const d = pg.position.distanceTo(tgt);
    if (d > .15) { pg.position.lerp(tgt, Math.min(1, dt * (d > 3 ? 6 : 3.5))); pg.rotation.y += (Math.atan2(tgt.x - pg.position.x, tgt.z - pg.position.z) - pg.rotation.y) * Math.min(1, dt * 6); }
    u.body.position.y = Math.abs(Math.sin(t * (d > .3 ? 10 : 3) + u.hop)) * (d > .3 ? .22 : .05);
  }
  function setFace(k, state) {
    const f = k.userData.P.face;
    if (f.userData.state === state) return;
    f.userData.state = state; f.material.map = faceTex(state); f.material.needsUpdate = true;
  }
  function setMood(k, mood) {
    k.userData.mood = mood;
    setFace(k, mood === 'happy' ? 'happy' : 'sad');
  }
  function setAnim(k, a, ms) {
    if (!k) return;
    k.userData.anim = a; k.userData.ph = 0;
    const my = k.userData.animId = (k.userData.animId || 0) + 1;
    if (ms) setTimeout(() => { if (k.userData.animId === my) k.userData.anim = 'idle'; }, ms);
  }
  /* procedural animation for every pose the game uses */
  function animate(k, dt, t) {
    const u = k.userData, P = u.P, tr = u.tired || 0;          // tired 0..1: slower steps, bent over, panting
    u.ph += dt * (1 - tr * .4);
    const p = u.ph, a = u.anim;
    let by = 0, lean = 0, aL = [0, -.12], aR = [0, .12], lL = [0, 0], lR = [0, 0], hx = 0, hz = 0, cape = .18;
    if (a === 'idle') {
      by = Math.sin(t * 2.2 + u.ph * 0) * .015; aL = [Math.sin(t * 1.6) * .06, -.12]; aR = [-Math.sin(t * 1.6) * .06, .12]; hz = Math.sin(t * .9) * .04;
    } else if (a === 'hold') {
      aL = [0, -2.75]; aR = [0, 2.75]; by = Math.sin(t * 3) * .015;
    } else if (a === 'holdrun') {
      const s = Math.sin(p * 13); aL = [0, -2.75]; aR = [0, 2.75]; lL = [s * .8, 0]; lR = [-s * .8, 0]; by = Math.abs(Math.cos(p * 13)) * .06;
    } else if (a === 'wave') {
      aR = [0, 2.6 + Math.sin(p * 10) * .35]; hz = .1; by = Math.sin(p * 3) * .015;
    } else if (a === 'cheer' || a === 'jump') {
      const j = Math.abs(Math.sin(p * 3.6));
      by = j * .5; aL = [0, -2.5 - j * .3]; aR = [0, 2.5 + j * .3]; lL = [-j * .4, 0]; lR = [-j * .4, 0];
      if (a === 'cheer') by *= .45;
    } else if (a === 'run' || a === 'walk') {
      const f = a === 'run' ? 13 : 8, A = a === 'run' ? .95 : .55, s = Math.sin(p * f);
      lL = [s * A, 0]; lR = [-s * A, 0]; aL = [-s * A * .9, -.15]; aR = [s * A * .9, .15];
      by = Math.abs(Math.cos(p * f)) * (a === 'run' ? .09 : .04); lean = a === 'run' ? .14 : .04; cape = a === 'run' ? .9 + Math.sin(p * 20) * .15 : .4;
    } else if (a === 'jack') {
      const s = (Math.sin(p * 7.5) + 1) / 2;
      aL = [0, -.2 - s * 2.6]; aR = [0, .2 + s * 2.6]; lL = [0, -s * .38]; lR = [0, s * .38]; by = Math.abs(Math.sin(p * 7.5)) * .14;
    } else if (a === 'circle') {
      aL = [Math.cos(p * 8) * .45, -1.5 - Math.sin(p * 8) * .35]; aR = [Math.cos(p * 8) * .45, 1.5 + Math.sin(p * 8) * .35]; by = Math.sin(p * 4) * .02;
    } else if (a === 'march') {
      const s = Math.sin(p * 9);
      lL = [Math.max(0, s) * -1.3, 0]; lR = [Math.max(0, -s) * -1.3, 0]; aL = [s * .8, -.15]; aR = [-s * .8, .15]; by = Math.abs(s) * .05;
    } else if (a === 'throw') {
      const k2 = Math.min(1, p / .45);
      aR = [k2 < .4 ? k2 / .4 * 2.4 : 2.4 - (k2 - .4) / .6 * 4.2, .2]; lean = k2 < .4 ? -.1 : .15;
      if (p > .9) u.anim = 'idle';
    } else if (a === 'worried') {
      aL = [-.5, .5]; aR = [-.5, -.5]; hz = Math.sin(t * 2) * .06; by = Math.sin(t * 6) * .01;
    } else if (a === 'tired') {
      lean = .28; hx = .25; aL = [.1, -.05]; aR = [.1, .05]; by = -.06 + Math.sin(t * 1.2) * .02;
    } else if (a === 'hurt') {
      lean = -.3; aL = [0, -1.2]; aR = [0, 1.2]; by = .05; if (p > .5) u.anim = 'idle';
    } else if (a === 'ride') {
      const pd = Math.sin(t * 9);
      lL = [-1.15 + pd * .45, 0]; lR = [-1.15 - pd * .45, 0]; by = -.28; aL = [-1.2, -.12]; aR = [-1.2, .12]; lean = .18;
    } else if (a === 'sit') {
      lL = [-1.5, 0]; lR = [-1.5, 0]; by = -.32; aL = [-.6, -.1]; aR = [-.6, .1];
    } else if (a === 'sleep') {
      by = 0; hz = .25; aL = [0, -.1]; aR = [0, .1];
    } else if (a === 'stretch') {
      const s = Math.sin(p * 2.4);
      aL = [0, -2.9]; aR = [0, 2.9]; lean = 0; P.body.rotation.z = s * .35;
    } else if (a === 'wipe') {          // wipes the sweat off the forehead
      const s = Math.sin(p * 9);
      aR = [-2.3, -.75 + s * .25]; aL = [.3, -.1]; hx = -.12; lean = .1; by = -.03;
    }
    if (tr > 0) {
      lean += tr * .22; hx += tr * .22; by += -tr * .05 + Math.abs(Math.sin(t * 7)) * .025 * tr;
      aL = [aL[0] * (1 - tr * .5) + tr * .25, aL[1]]; aR = [aR[0] * (1 - tr * .5) + tr * .25, aR[1]];
      if (a === 'run' || a === 'walk') { lL = [lL[0] * (1 - tr * .35), 0]; lR = [lR[0] * (1 - tr * .35), 0]; }
    }
    if (a !== 'stretch') P.body.rotation.z *= .8;
    if (u.extra) { const e = u.extra; hx += e.hx || 0; hz += e.hz || 0; by += e.by || 0; if (e.arm) { aR = [aR[0] - e.arm, aR[1]]; } }   // talking gestures added on top
    P.body.position.y = by; P.body.rotation.x = lean;
    P.armL.rotation.x = aL[0]; P.armL.rotation.z = aL[1];
    P.armR.rotation.x = aR[0]; P.armR.rotation.z = aR[1];
    P.legL.rotation.x = lL[0]; P.legL.rotation.z = lL[1];
    P.legR.rotation.x = lR[0]; P.legR.rotation.z = lR[1];
    P.head.rotation.x = hx; P.head.rotation.z = hz;
    if (P.cape) P.cape.rotation.x += (cape - P.cape.rotation.x) * Math.min(1, dt * 8);
    // face: talking, sleeping, blinking or the current mood
    const talking = talk.who === u.who && talk.open > .12;
    const blink = (t + (k.id % 7)) % 3.6 < .12;
    setFace(k, a === 'sleep' ? 'sleep' : talking ? (talk.open > .5 ? 'talk2' : 'talk1') : blink ? 'blink' : (u.mood === 'happy' && tr < .45 ? 'happy' : 'sad'));
  }

  /* ---------- Sugar Blob (and Buddy Blob after the final quiz) ---------- */
  function blob(happy, o) {
    o = o || {};
    const g = new T.Group(), P = {};
    const c1 = happy ? '#7FE0B0' : '#B266F0', c2 = happy ? '#2A9D8F' : '#7B2CBF';
    const bodyMat = M(c1, { own: true });
    const body = group(0, 0, 0, g); P.body = body;
    mesh(new T.BoxGeometry(2.4, 1.9, 2.0), bodyMat, 0, 1.05, 0, body);
    // a darker top layer and drips down the sides
    mesh(box(2.46, .36, 2.06), c2, 0, 1.92, 0, body);
    [[-.9, 1.0, .3], [-.3, 1.0, .5], [.4, 1.0, .25], [.95, 1.0, .45]].forEach(([x, z, h]) => mesh(box(.3, h, .12), c2, x, 1.74 - h / 2, z, body));
    // feet blocks
    [-1, 1].forEach(s => [-1, 1].forEach(t => mesh(box(.6, .25, .6), bodyMat, s * .85, .12, t * .6, body)));
    // eyes
    const eye = s => {
      const e = group(s * .48, 1.32, 1.01, body);
      mesh(box(.56, .6, .06), '#ffffff', 0, 0, 0, e);
      mesh(box(.24, .3, .04), happy ? '#143D3A' : '#240046', -s * .06, -.06, .05, e);
      mesh(box(.08, .08, .02), M('#ffffff', { basic: true }), -s * .06 + .06, .02, .08, e);
      if (!happy) { const lid = mesh(box(.66, .2, .1), '#6422A5', 0, .3, .04, e); lid.rotation.z = -s * .35; }
      return e;
    };
    P.eyes = [eye(-1), eye(1)];
    // mouth: a grin of blocks
    const mouthC = happy ? '#7A2430' : '#3C096C';
    const sm = group(0, .7, 1.02, body); P.smile = sm;
    mesh(box(.8, .14, .06), mouthC, 0, 0, 0, sm);
    [-1, 1].forEach(s => mesh(box(.14, .26, .06), mouthC, s * .45, .08, 0, sm));
    if (!happy) [-1, 1].forEach(s => mesh(box(.12, .14, .04), '#ffffff', s * .18, -.1, .03, sm));
    const open = mesh(box(.9, .5, .06), mouthC, 0, .7, 1.02, body); open.visible = false; P.open = open;
    if (!happy) {
      const cols = ['#FFD166', '#4D96FF', '#52B788', '#FF6FB5'];
      for (let i = 0; i < 26; i++) {
        const side = i % 3, a = (Math.random() - .5);
        const v = side === 0 ? [a * 2.2, 2.12, (Math.random() - .5) * 1.8] : side === 1 ? [1.21 * (i % 2 ? 1 : -1), .5 + Math.random() * 1.3, (Math.random() - .5) * 1.8] : [a * 2.2, .4 + Math.random() * .25, 1.01];
        const sp = mesh(box(.1, .1, .22), cols[i % 4], ...v, body);
        sp.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3); sp.castShadow = false;
      }
      // a lollipop in its block hand
      const hand = group(1.45, 1.0, .2, body); P.hand = hand;
      mesh(box(.4, .4, .4), bodyMat, 0, 0, 0, hand);
      mesh(box(.08, 1.1, .08), '#F1E3D3', 0, .55, 0, hand);
      if (!o.still) { const pop = token('lollipop', { r: .34, ring: '#FF6FB5', thick: .1 }); pop.position.set(0, 1.2, 0); hand.add(pop); }
    } else {
      const leaf = mesh(box(.22, .5, .08), '#52B788', .1, 2.35, 0, body); leaf.rotation.z = -.5;
      mesh(box(.08, .25, .08), '#6B4226', 0, 2.2, 0, body);
      const band = mesh(new T.TorusGeometry(1.0, .07, 8, 4), '#FFD166', 0, 2.5, 0, body); band.rotation.x = Math.PI / 2; band.rotation.z = Math.PI / 4; band.scale.set(1.3, 1.1, 1);
      [-1, 1].forEach(s => mesh(box(.3, .14, .04), M('#F28482', { opacity: .8 }), s * .85, .95, 1.02, body));
    }
    g.userData = { blob: true, happy, P, mood: 'idle', mat: bodyMat, who: happy ? 'buddy' : 'blob', flash: 0, noBake: true };
    if (o.scale) g.scale.setScalar(o.scale);
    if (o.still) return g;
    onTick((dt, t) => {
      const u = g.userData;
      const sp = u.mood === 'laugh' ? 14 : 3, amp = u.mood === 'laugh' ? .07 : .035;
      body.scale.set(1 - Math.sin(t * sp) * amp, 1 + Math.sin(t * sp) * amp, 1 - Math.sin(t * sp) * amp);
      body.position.y = u.mood === 'laugh' ? Math.abs(Math.sin(t * 7)) * .12 : 0;
      if (u.flash > 0) { u.flash -= dt; bodyMat.emissive.set(u.flash > 0 ? '#ffffff' : '#000000'); bodyMat.emissiveIntensity = Math.max(0, u.flash * 2); body.rotation.z = Math.sin(u.flash * 40) * .08; }
      else body.rotation.z *= .9;
      if (P.hand) P.hand.rotation.z = Math.sin(t * 2) * .2 + (u.mood === 'throw' ? -1.2 : 0);
      const talking = talk.who === u.who && talk.open > .12;
      P.open.visible = talking; P.smile.visible = !talking;
      if (talking) P.open.scale.y = .4 + talk.open * .9;
      const bl = (t % 4) < .12 ? .15 : 1; P.eyes.forEach(e => { e.scale.y = bl; });
    });
    return g;
  }
  const blobMood = (b, m) => { if (b) b.userData.mood = m; };
  const blobHurt = b => { if (b) b.userData.flash = .5; };

  /* ======================================================
     PROPS - nature, buildings and small things
     ====================================================== */
  function island(r, top, side, h, topMat) {
    const g = new T.Group();
    const land = mesh(new T.CylinderGeometry(r, r * .92, h || 1.4, 24), side || '#9C6B3F', 0, -(h || 1.4) / 2 - .01, 0, g);
    land.castShadow = false;
    const grass = mesh(new T.CylinderGeometry(r + .05, r + .05, .2, r > 30 ? 72 : 24), [M(top || '#7DC95E'), topMat || studMat(top || '#7DC95E', r * 2 / STUD, r * 2 / STUD), M(top || '#7DC95E')], 0, -.1, 0, g); grass.castShadow = false;
    g.userData.top = grass;
    return g;
  }
  function plane(w, d, color, y) {
    const p = mesh(new T.PlaneGeometry(w, d), color && color.isMaterial ? color : studMat(color, w / STUD, d / STUD), 0, y || 0, 0); p.rotation.x = -Math.PI / 2; p.castShadow = false; return p;
  }
  /* ---------- trees: soft low-poly puffs instead of plain cubes ---------- */
  const geoCache = new Map();
  function sharedGeo(key, make) { if (!geoCache.has(key)) { const g = make(); g.userData.shared = true; geoCache.set(key, g); } return geoCache.get(key); }
  const puffGeo = () => sharedGeo('puff', () => { const g = new T.IcosahedronGeometry(1, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + Math.sin(p.getX(i) * 7.1 + p.getY(i) * 5.3) * .06; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * .88, p.getZ(i) * k); } g.computeVertexNormals(); return g; });
  const trunkGeo = () => sharedGeo('trunk', () => { const g = new T.CylinderGeometry(.15, .25, 1, 7); g.translate(0, .5, 0); return g; });
  const coneGeo = () => sharedGeo('pineCone', () => new T.ConeGeometry(1, 1, 8));
  const hash2 = (x, z) => { const v = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return v - Math.floor(v); };
  function puff(g, r, x, y, z, c, sy) { const m = mesh(puffGeo(), c, x, y, z, g); m.scale.set(r, r * (sy || 1), r); m.rotation.y = x * 3 + z; return m; }
  function tree(x, z, s, kind) {
    const g = group(x, 0, z); s = s || 1;
    const h = hash2(x, z), v = kind || (h < .16 ? 'pine' : h < .27 ? 'bloom' : h < .4 ? 'fruit' : 'round');
    const tk = mesh(trunkGeo(), '#7A4E2D', 0, 0, 0, g); tk.scale.set(1, v === 'pine' ? 1.1 : 1.5, 1);
    if (v === 'pine') {
      [[1.25, 1.5, 1.05], [1, 1.3, 1.8], [.72, 1.1, 2.5], [.42, .8, 3.05]].forEach(([r, hh, y], i) => { const c = mesh(coneGeo(), i % 2 ? '#2F7D46' : '#3B8F52', 0, y, 0, g); c.scale.set(r, hh, r); c.rotation.y = i * .4; });
    } else {
      const pal = v === 'bloom' ? ['#F48FB1', '#F7A8C8', '#EC7AA6'] : kind === 'autumn' ? ['#F4A261', '#E76F51', '#F6BD60'] : h > .7 ? ['#5DBB52', '#73C95F', '#4CA746'] : ['#4CAF50', '#62BD55', '#3E9B45'];
      const n = 4 + Math.floor(h * 10) % 2;
      puff(g, .95, 0, 2.05, 0, pal[0], .95);
      for (let i = 0; i < n; i++) { const a = i / n * 6.283 + h * 6, rr = .62 + (i % 2) * .12; puff(g, .62 + ((i * 7 + Math.floor(h * 9)) % 3) * .08, Math.cos(a) * rr, 1.75 + (i % 2) * .35, Math.sin(a) * rr, pal[(i + 1) % 3]); }
      puff(g, .55, .1, 2.75, -.05, pal[1]);
      if (v === 'fruit') for (let i = 0; i < 6; i++) { const a = i * 1.1 + h * 4, f = mesh(puffGeo(), i % 2 ? '#F4A021' : '#E63946', Math.cos(a) * 1.05, 1.55 + (i % 3) * .35, Math.sin(a) * 1.05, g); f.scale.setScalar(.13); }
      if (v === 'bloom') for (let i = 0; i < 5; i++) { const a = i * 1.3 + h, f = mesh(puffGeo(), '#ffffff', Math.cos(a) * 1.0, 1.9 + (i % 2) * .5, Math.sin(a) * 1.0, g); f.scale.setScalar(.1); }
    }
    g.scale.setScalar(s * (.92 + h * .16)); g.rotation.y = h * 6.283;
    return g;
  }
  // a palm frond: a leaf that curves down, with a fold along the middle
  const frondGeo = () => sharedGeo('frond', () => {
    const pos = [], idx = [], N = 7, L = 1.9;
    for (let i = 0; i <= N; i++) { const t = i / N, w = Math.sin(Math.PI * Math.min(1, t * 1.15)) * .34 + .02, x = t * L, y = -t * t * .95; pos.push(x, y + .07, 0, x, y - .02 * t, w, x, y - .02 * t, -w); if (i) { const a = (i - 1) * 3, b = i * 3; idx.push(a, a + 1, b, a + 1, b + 1, b, a, b, a + 2, a + 2, b, b + 2); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  });
  function palm(x, z, s) {
    const g = group(x, 0, z); s = s || 1;
    const h = hash2(x, z), lean = .06 + h * .05, seg = sharedGeo('palmSeg', () => { const q = new T.CylinderGeometry(.15, .19, .52, 7); q.translate(0, .26, 0); return q; });
    let px = 0, py = 0;
    for (let i = 0; i < 7; i++) { const m = mesh(seg, i % 2 ? '#A47148' : '#8B5A2B', px, py, 0, g); const k = 1 - i * .06; m.scale.set(k, 1, k); m.rotation.z = -lean * (i + 1) * .5; py += .49; px += lean * (i + 1) * .26; }
    const leafM = [M('#3FA45B', { side: T.DoubleSide }), M('#2E8B57', { side: T.DoubleSide }), M('#52B788', { side: T.DoubleSide })];
    for (let i = 0; i < 8; i++) { const lf = mesh(frondGeo(), leafM[i % 3], px, py + .02, 0, g); lf.rotation.y = i / 8 * 6.283 + h; lf.rotation.z = .25 + (i % 2) * .18; lf.scale.setScalar(.9 + (i % 3) * .1); }
    puff(g, .2, px, py + .08, 0, '#5C8A2E');
    [[-.14, .06], [.13, -.1], [.04, .15]].forEach(([a, b]) => { const c = mesh(puffGeo(), '#6B4226', px + a, py - .12, b, g); c.scale.setScalar(.14); });
    g.scale.setScalar(s); g.rotation.y = h * 6.283;
    return g;
  }
  function bush(x, z, s, c) {
    const g = group(x, 0, z), h = hash2(x, z);
    const base = new T.Color(c || '#3FA45B'), light = '#' + base.clone().lerp(new T.Color('#B7E36A'), .25).getHexString(), dark = '#' + base.clone().multiplyScalar(.85).getHexString();
    puff(g, .5, 0, .36, 0, c || '#3FA45B', .85); puff(g, .38, .45, .27, .1, light, .85); puff(g, .36, -.45, .25, -.05, dark, .85); puff(g, .3, .05, .55, .3, light, .85);
    if (h > .6) for (let i = 0; i < 4; i++) { const f = mesh(puffGeo(), ['#FF6FB5', '#FFD166', '#ffffff'][i % 3], Math.cos(i * 1.7) * .5, .5 + (i % 2) * .15, Math.sin(i * 1.7) * .45, g); f.scale.setScalar(.07); }
    g.scale.setScalar(s || 1); g.rotation.y = h * 6.283;
    return g;
  }
  function flower(x, z, c) {
    const g = group(x, 0, z);
    mesh(box(.05, .35, .05), '#3D8B40', 0, .17, 0, g);
    mesh(box(.22, .1, .22), c || '#FF6FB5', 0, .38, 0, g);
    mesh(box(.1, .12, .1), '#FFD166', 0, .4, 0, g);
    return g;
  }
  function rock(x, z, s) { s = s || 1; const r = mesh(box(.7 * s, .45 * s, .6 * s), '#A8A29E', x, .2 * s, z); r.rotation.y = x * 7 % 3; return r; }
  function cloud(x, y, z, s) {
    const g = group(x, y, z);
    const m = M('#ffffff', { opacity: .95 });
    [[0, 0, 0, 2.2, 1, 1.4], [1.3, -.2, .2, 1.4, .7, 1.2], [-1.3, -.25, -.1, 1.4, .6, 1.1], [.3, .55, 0, 1.2, .6, 1]].forEach(([a, b, c, w, h, d]) => { const mm = mesh(box(w, h, d), m, a, b, c, g); mm.castShadow = false; });
    g.scale.setScalar(s || 1);
    const sp = .2 + Math.random() * .3;
    onTick(dt => { g.position.x += sp * dt; if (g.position.x > 40) g.position.x = -40; });
    return g;
  }
  /* kampung house on stilts */
  function house(x, z, wall, roof, s, ry) {
    const g = group(x, 0, z);
    for (const [a, b] of [[-1.1, -.9], [1.1, -.9], [-1.1, .9], [1.1, .9]]) mesh(box(.18, .7, .18), '#6B4226', a, .35, b, g);
    mesh(new T.BoxGeometry(2.6, .12, 2.2), '#8B5A2B', 0, .72, 0, g);
    mesh(new T.BoxGeometry(2.4, 1.5, 2), wall, 0, 1.53, 0, g);
    const rg = new T.CylinderGeometry(1.75, 1.75, 2.9, 3); rg.rotateY(-Math.PI / 2); rg.rotateZ(-Math.PI / 2);
    const rf = mesh(rg, roof, 0, 2.62, 0, g); rf.scale.set(1, .62, .92);
    mesh(new T.BoxGeometry(.55, .95, .06), '#7A4A2A', 0, 1.27, 1.01, g);
    [-.8, .8].forEach(a => { mesh(new T.BoxGeometry(.45, .45, .06), '#BDE6FF', a, 1.6, 1.01, g); mesh(new T.BoxGeometry(.52, .06, .08), '#ffffff', a, 1.36, 1.03, g); });
    for (let i = 0; i < 4; i++) mesh(new T.BoxGeometry(.6, .06, .25), '#A47148', 0, .62 - i * .17, 1.25 + i * .2, g);
    g.scale.setScalar(s || 1); g.rotation.y = ry || 0;
    return g;
  }
  function fence(x, z, len, ry, c) {
    const g = group(x, 0, z);
    const n = Math.round(len / .5);
    for (let i = 0; i <= n; i++) mesh(new T.BoxGeometry(.1, .55, .08), c || '#F4E1C1', -len / 2 + i * len / n, .27, 0, g);
    [.18, .4].forEach(y => mesh(new T.BoxGeometry(len, .07, .05), c || '#F4E1C1', 0, y, 0, g));
    g.rotation.y = ry || 0;
    return g;
  }
  function lamp(x, z) {
    const g = group(x, 0, z);
    mesh(box(.14, 2, .14), '#2F3E46', 0, 1, 0, g);
    mesh(box(.34, .34, .34), M('#FFF3B0', { emissive: '#FFD166' }), 0, 2.1, 0, g);
    return g;
  }
  /* a road made of flat tiles between points [[x,z],...] */
  /* road(points, w, color, tex, o) - one smooth flat ribbon through the points (a curve when there are more than two).
     The paving picture is laid in world space (one picture every 2 units), so where two paths meet the stones line up
     and the join cannot be seen. o: { y, flare: [startWidthTimes, startLength, endWidthTimes, endLength], caps } */
  function road(points, w, color, tex, o) {
    o = o || {};
    const mat = tex ? ground(tex, 1, 1) : M(color || '#E9D8A6'), TL = o.tile || 2, Y = o.y == null ? .036 : o.y;
    const P = points.map(p => new T.Vector3(p[0], 0, p[1]));
    const closed = P.length > 3 && P[0].distanceTo(P[P.length - 1]) < .01;
    let pts;
    if (P.length > 2) {
      const cv = new T.CatmullRomCurve3(closed ? P.slice(0, -1) : P, closed, 'centripetal');
      pts = cv.getSpacedPoints(Math.max(2, Math.ceil(cv.getLength() / .8)));
    } else {
      const L = P[0].distanceTo(P[1]), n = Math.max(2, Math.ceil(L / .8)); pts = [];
      for (let i = 0; i <= n; i++) pts.push(P[0].clone().lerp(P[1], i / n));
    }
    const len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + pts[i].distanceTo(pts[i - 1]));
    const L = len[len.length - 1], F = o.flare || [1, 1, 1, 1];
    const ss = (e0, e1, x) => { const k = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return k * k * (3 - 2 * k); };
    const half = sd => w / 2 * (1 + (F[0] - 1) * (1 - ss(0, F[1], sd))) * (1 + (F[2] - 1) * (1 - ss(0, F[3], L - sd)));
    const pos = [], uv = [], nor = [], idx = [];
    const vert = (x, z) => { pos.push(x, Y, z); uv.push(x / TL, z / TL); nor.push(0, 1, 0); return pos.length / 3 - 1; };
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      let tx = b.x - a.x, tz = b.z - a.z; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
      if (closed && (i === 0 || i === pts.length - 1)) { const a2 = pts[pts.length - 2], b2 = pts[1]; tx = b2.x - a2.x; tz = b2.z - a2.z; const l2 = Math.hypot(tx, tz) || 1; tx /= l2; tz /= l2; }
      const h = half(len[i]);
      vert(p.x - tz * h, p.z + tx * h); vert(p.x + tz * h, p.z - tx * h);
      if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); }
    });
    // round ends (half discs) so a path never stops with a hard edge
    const n = pts.length;
    if (!closed && o.caps !== false) [[0, pts[1], pts[0]], [n - 1, pts[n - 2], pts[n - 1]]].forEach(([i, q, p]) => {
      let ox = p.x - q.x, oz = p.z - q.z; const l = Math.hypot(ox, oz) || 1; ox /= l; oz /= l;
      const h = half(len[i]), c = vert(p.x, p.z), N = 10, ring = [];
      for (let k = 0; k <= N; k++) { const an = Math.PI * k / N, cs = Math.cos(an), sn = Math.sin(an); ring.push(vert(p.x + (-oz * cs + ox * sn) * h, p.z + (ox * cs + oz * sn) * h)); }
      for (let k = 0; k < N; k++) idx.push(c, ring[k], ring[k + 1]);
    });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const m = new T.Mesh(g, mat); m.receiveShadow = true; m.castShadow = false;
    const grp = new T.Group(); grp.add(m);
    return grp;
  }
  /* an open crate made of plastic blocks */
  function basket(color, r) {
    const g = new T.Group(); r = r || 1;
    const h = r * .85, t = r * .14;
    const b = mesh(new T.BoxGeometry(r * 1.9, t, r * 1.5), color, 0, t / 2, 0, g);
    [[0, r * .75 - t / 2, r * 1.9, r * 1.5 * 0 + t], [0, -(r * .75 - t / 2), r * 1.9, t]].forEach(([x, z, w, d]) => mesh(new T.BoxGeometry(w, h, d), color, x, h / 2, z, g));
    [-1, 1].forEach(sd => mesh(new T.BoxGeometry(t, h, r * 1.5), color, sd * (r * .95 - t / 2), h / 2, 0, g));
    // a lighter rim and a stripe, like a toy crate
    [[0, r * .75 - t / 2, r * 1.94, t * 1.2], [0, -(r * .75 - t / 2), r * 1.94, t * 1.2]].forEach(([x, z, w, d]) => mesh(new T.BoxGeometry(w, t * .6, d), '#ffffff', x, h, z, g));
    [-1, 1].forEach(sd => mesh(new T.BoxGeometry(t * 1.2, t * .6, r * 1.5), '#ffffff', sd * (r * .95 - t / 2), h, 0, g));
    b.userData.part = 'basket';
    return g;
  }
  function star3d(r, color) {
    const sh = new T.Shape();
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * .45 : r;
      if (i) sh.lineTo(Math.cos(a) * rr, -Math.sin(a) * rr); else sh.moveTo(Math.cos(a) * rr, -Math.sin(a) * rr);
    }
    const geo = new T.ExtrudeGeometry(sh, { depth: r * .35, bevelEnabled: true, bevelSize: r * .08, bevelThickness: r * .08, bevelSegments: 2 });
    geo.center();
    return mesh(geo, M(color || '#FFD166', { emissive: '#8a5a00' }));
  }
  /* bouncing "go here" arrow */
  function arrow(color) {
    const g = new T.Group();
    const c = mesh(new T.ConeGeometry(.35, .6, 16), M(color || '#FFD166', { emissive: '#7a5200' }), 0, 0, 0, g); c.rotation.x = Math.PI;
    mesh(new T.CylinderGeometry(.13, .13, .45, 12), M(color || '#FFD166', { emissive: '#7a5200' }), 0, .5, 0, g);
    onTick((dt, t) => { g.position.y = g.userData.y0 + Math.abs(Math.sin(t * 3.5)) * .45; g.rotation.y += dt * 2; });
    g.userData.y0 = 0;
    return g;
  }
  /* glowing ring on the ground */
  function ring(r, color) {
    const m = mesh(new T.RingGeometry(r * .78, r, 40), M(color || '#FFD166', { basic: true, opacity: .85, side: T.DoubleSide }), 0, .05, 0);
    m.rotation.x = -Math.PI / 2; m.castShadow = false; m.receiveShadow = false;
    onTick((dt, t) => { const s = 1 + Math.sin(t * 4) * .06; m.scale.set(s, s, 1); });
    return m;
  }

  /* ---------- particles ---------- */
  const SPARK_COLS = ['#FFD166', '#FF7EB6', '#7CC6FE', '#8EE3B0', '#ffffff'];
  function sparks(pos, n, o) {
    o = o || {};
    const geo = new T.BoxGeometry(.13 * (o.size || 1), .13 * (o.size || 1), .13 * (o.size || 1));
    for (let i = 0; i < (n || 16); i++) {
      const m = mesh(geo, M(o.color || SPARK_COLS[i % 5], { basic: true }), pos.x, pos.y, pos.z, world);
      m.castShadow = false;
      const v = new T.Vector3((Math.random() - .5) * 2, Math.random() * 1.6 + .4, (Math.random() - .5) * 2).multiplyScalar((o.speed || 4) * (.6 + Math.random() * .6));
      let life = .7 + Math.random() * .4;
      const off = onTick(dt => {
        life -= dt;
        v.y -= 9 * dt; m.position.addScaledVector(v, dt); m.rotation.x += dt * 8; m.rotation.y += dt * 6;
        m.scale.setScalar(Math.max(0, Math.min(1, life * 2)));
        if (life <= 0) { off(); world.remove(m); }
      });
    }
  }
  /* a thing flies along an arc from a to b */
  function flyArc(obj, a, b, ms, height, spin) {
    const A = a.clone(), B = b.clone();
    return tween(ms, k => {
      obj.position.lerpVectors(A, B, k);
      obj.position.y += Math.sin(k * Math.PI) * (height || 2);
      if (spin) { obj.rotation.y += spin; obj.rotation.z += spin * .5; }
    }, 'linear');
  }
  function bob(obj, amp, speed) {
    const y0 = obj.position.y, ph = Math.random() * 6;
    return onTick((dt, t) => { obj.position.y = y0 + Math.sin(t * (speed || 2) + ph) * (amp || .1); });
  }
  function spin(obj, speed) { return onTick(dt => { obj.rotation.y += dt * (speed || 1); }); }
  function popIn(obj, ms, to) {
    const s = to || obj.scale.x || 1;
    obj.scale.setScalar(.001);
    return tween(ms || 450, k => obj.scale.setScalar(Math.max(.001, s * k)), 'back');
  }
  function shake3d(obj) {
    const x0 = obj.position.x;
    return tween(420, k => { obj.position.x = x0 + Math.sin(k * 30) * .12 * (1 - k); }, 'linear');
  }

  /* snap(who, view, anim) - a picture (data URL) of a character, for the flat parts of the screen.
     view: 'head' (face close-up) or 'full'. Rendered once with a small second renderer, then cached. */
  let snapR = null, snapT = 0;
  /* a phone has little room for a second WebGL canvas: let it go once the pictures are made */
  function snapDone() {
    if (!QUALITY) return;
    clearTimeout(snapT);
    snapT = setTimeout(() => { if (snapR) { snapR.dispose(); snapR.forceContextLoss(); snapR = null; } }, 1500);
  }
  const snapCache = {};
  function snap(who, view, anim) {
    const key = who + '|' + view + '|' + (anim || '') + '|' + JSON.stringify(lookFn && lookFn(who) || '');
    if (snapCache[key]) return snapCache[key];
    if (!renderer) return '';
    const W2 = view === 'head' ? 160 : 200, H2 = view === 'head' ? 160 : 300;
    try {
      if (!snapR) snapR = new T.WebGLRenderer({ canvas: document.createElement('canvas'), alpha: true, antialias: true, preserveDrawingBuffer: true });
      snapR.setPixelRatio(1); snapR.setSize(W2, H2, false); snapR.setClearColor(0x000000, 0);
      const sc = new T.Scene();
      sc.add(new T.HemisphereLight(0xffffff, 0x8899aa, 2.2));
      const d = new T.DirectionalLight(0xffffff, 2.2); d.position.set(2, 4, 5); sc.add(d);
      const isBlob = who === 'blob' || who === 'buddy';
      const obj = isBlob ? blob(who === 'buddy', { still: true }) : kid(who, { still: true });
      if (!isBlob) { obj.userData.anim = anim || 'idle'; obj.userData.ph = anim === 'jack' || anim === 'jump' ? .2 : .3; obj.userData.mood = 'happy'; animate(obj, 0, 1); setFace(obj, /tired|worried|hurt/.test(anim || '') ? 'sad' : 'happy'); }
      sc.add(obj);
      const cam = new T.PerspectiveCamera(view === 'head' ? 28 : 30, W2 / H2, .1, 50);
      if (isBlob) { cam.position.set(0, 1.4, view === 'head' ? 6.6 : 8); cam.lookAt(0, 1.15, 0); }
      else if (view === 'head') { obj.rotation.y = .25; cam.position.set(0, 1.62, 2.4); cam.lookAt(0, 1.58, 0); }
      else { obj.rotation.y = .3; cam.position.set(0, 1.25, 5.6); cam.lookAt(0, 1.05, 0); }
      snapR.render(sc, cam);
      snapCache[key] = snapR.domElement.toDataURL('image/png');
      disposeTree(obj); snapDone();
    } catch (e) { snapCache[key] = ''; }
    return snapCache[key];
  }

  /* snapItem(kind, id) - a little picture of a hat or a pet, for the shop buttons */
  function snapItem(kind, id) {
    const key = 'item|' + kind + '|' + id;
    if (snapCache[key] !== undefined) return snapCache[key];
    if (!renderer) return '';
    try {
      if (!snapR) snapR = new T.WebGLRenderer({ canvas: document.createElement('canvas'), alpha: true, antialias: true, preserveDrawingBuffer: true });
      snapR.setPixelRatio(1); snapR.setSize(140, 140, false); snapR.setClearColor(0x000000, 0);
      const sc = new T.Scene();
      sc.add(new T.HemisphereLight(0xffffff, 0x8899aa, 2.2));
      const d = new T.DirectionalLight(0xffffff, 2.2); d.position.set(2, 4, 5); sc.add(d);
      const obj = typeof arguments[2] === 'function' ? arguments[2]() : kind === 'pet' ? pet(id) : hat(id);
      obj.rotation.y = .6; sc.add(obj);
      const bb = new T.Box3().setFromObject(obj), c = bb.getCenter(new T.Vector3()), sz = bb.getSize(new T.Vector3()).length();
      const cam = new T.PerspectiveCamera(30, 1, .05, 50);
      cam.position.set(c.x, c.y + sz * .35, c.z + sz * 1.9); cam.lookAt(c);
      snapR.render(sc, cam);
      snapCache[key] = snapR.domElement.toDataURL('image/png');
      disposeTree(obj); snapDone();
    } catch (e) { snapCache[key] = ''; }
    return snapCache[key];
  }

  /* ---------- water: a smooth sea with two layers of moving ripples, sparkles, a lighter lagoon and foam at the shore ---------- */
  let rippleTex = null;
  function rippleTexture() {
    if (rippleTex) return rippleTex;
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineCap = 'round';
    let sd = 7; const rnd = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < 70; i++) {
      const px = rnd() * 256, py = rnd() * 256, w = 10 + rnd() * 22; x.lineWidth = 1.5 + rnd() * 2;
      for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) {
        x.beginPath(); x.moveTo(px + ox - w / 2, py + oy); x.quadraticCurveTo(px + ox, py + oy - 5, px + ox + w / 2, py + oy); x.stroke();
      }
    }
    rippleTex = new T.CanvasTexture(c); rippleTex.wrapS = rippleTex.wrapT = T.RepeatWrapping;
    return rippleTex;
  }
  /* ---------- moving water: real waves (the surface rises and falls), sun glints, foam on the crests ----------
     waveMat({ color, c0, c1, r0, r1, cx, cz, amp, scale, norm, glow, foam, ampR: [a0, a1], opacity })
     c0 -> c1: the colour changes with the distance from (cx, cz), between r0 and r1 (light shallow water to deep blue).
     The mesh's geometry must lie flat in world space (y up), with enough points for the waves. */
  const WAVE_GLSL = `
    float wH(vec2 p, float t) {
      return sin(dot(p, vec2(.11, .04)) + t * .8) * .5 + sin(dot(p, vec2(-.06, .10)) + t * 1.05) * .35
           + sin(dot(p, vec2(.19, -.15)) + t * 1.5) * .22 + sin(dot(p, vec2(-.28, -.07)) + t * 2.1) * .12;
    }
    vec2 wG(vec2 p, float t) {
      vec2 g = vec2(0.0), d;
      d = vec2(.11, .04); g += d * cos(dot(p, d) + t * .8) * .5;
      d = vec2(-.06, .10); g += d * cos(dot(p, d) + t * 1.05) * .35;
      d = vec2(.19, -.15); g += d * cos(dot(p, d) + t * 1.5) * .22;
      d = vec2(-.28, -.07); g += d * cos(dot(p, d) + t * 2.1) * .12;
      d = vec2(.83, .37); g += d * cos(dot(p, d) + t * 2.9) * .09;
      d = vec2(-.45, .9); g += d * cos(dot(p, d) + t * 2.5) * .08;
      d = vec2(1.31, -.62); g += d * cos(dot(p, d) + t * 3.7) * .05;
      d = vec2(-1.7, -1.1); g += d * cos(dot(p, d) + t * 4.3) * .035;
      d = vec2(2.6, .9); g += d * cos(dot(p, d) + t * 5.1) * .02;
      return g;
    }
  `;
  function waveMat(o) {
    o = o || {};
    const U = {
      uTime: { value: 0 }, uAmp: { value: o.amp == null ? .15 : o.amp }, uScale: { value: o.scale || 1 }, uNorm: { value: o.norm == null ? 1 : o.norm },
      uC0: { value: new T.Color(o.c0 || o.color || '#3FB0DE') }, uC1: { value: new T.Color(o.c1 || o.color || '#3FB0DE') },
      uR: { value: new T.Vector2(o.r0 || 0, o.r1 == null ? 1 : o.r1) }, uCenter: { value: new T.Vector2(o.cx || 0, o.cz || 0) },
      uAmpR: { value: new T.Vector2(...(o.ampR || [-2, -1])) }, uGlow: { value: o.glow == null ? .16 : o.glow }, uFoam: { value: o.foam == null ? .3 : o.foam }
    };
    const m = new T.MeshStandardMaterial({ color: '#ffffff', roughness: o.rough == null ? .16 : o.rough, metalness: .05, transparent: o.opacity != null && o.opacity < 1, opacity: o.opacity == null ? 1 : o.opacity });
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = 'uniform float uTime, uAmp, uScale;\nuniform vec2 uAmpR, uCenter;\nvarying vec3 vWP;\n' + WAVE_GLSL + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 wp0 = modelMatrix * vec4(transformed, 1.0);
        transformed.y += wH(wp0.xz * uScale, uTime) * uAmp * smoothstep(uAmpR.x, uAmpR.y, length(wp0.xz - uCenter));
        vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
      sh.fragmentShader = 'uniform float uTime, uScale, uNorm, uGlow, uFoam;\nuniform vec3 uC0, uC1;\nuniform vec2 uR, uCenter;\nvarying vec3 vWP;\n' + WAVE_GLSL + sh.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
          float rr = length(vWP.xz - uCenter);
          vec3 wc = mix(uC0, uC1, smoothstep(uR.x, uR.y, rr));
          float hh = wH(vWP.xz * uScale * 1.7 + 3.0, uTime * 1.3);
          wc = mix(wc, vec3(1.0), smoothstep(.72, 1.15, hh) * uFoam);
          diffuseColor.rgb *= wc;`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          vec2 gw = wG(vWP.xz * uScale, uTime) * uNorm;
          normal = normalize((viewMatrix * vec4(normalize(vec3(-gw.x, 1.0, -gw.y)), 0.0)).xyz);`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          totalEmissiveRadiance += diffuseColor.rgb * uGlow;`);
    };
    m.customProgramCacheKey = () => 'wave1';
    m.userData.wave = U;
    onTick((dt, tm) => { U.uTime.value = tm; });
    return m;
  }
  function water(size, color, y, o) {
    o = o || {};
    const g = new T.Group(); g.position.y = y || 0;
    // the sea: lighter near the land, deep blue far out, with rolling waves
    const seg = Math.min(200, Math.round(size / 3));
    const bg = new T.PlaneGeometry(size, size, seg, seg); bg.rotateX(-Math.PI / 2);
    const deep = new T.Color(color).lerp(new T.Color('#0B4F8A'), .55), light = new T.Color(color).lerp(new T.Color('#7FE8F0'), .25);
    const base = new T.Mesh(bg, waveMat({ c0: o.c0 || light, c1: o.c1 || deep, r0: o.r0 == null ? size * .15 : o.r0, r1: o.r1 == null ? size * .32 : o.r1, amp: o.amp == null ? .16 : o.amp, ampR: o.ampR || [size * .16, size * .26], scale: o.scale || 1, norm: o.norm == null ? 1.1 : o.norm }));
    base.receiveShadow = true; g.add(base);
    // one layer of soft drifting ripple marks on top (the cartoon look)
    const layers = [[.18, .02, .012]].map(([op, vx, vz]) => {
      const t = rippleTexture().clone(); t.needsUpdate = true; t.repeat.set(size / 14, size / 14);
      const mm = new T.Mesh(new T.PlaneGeometry(size, size), new T.MeshBasicMaterial({ map: t, transparent: true, opacity: op, depthWrite: false }));
      mm.rotation.x = -Math.PI / 2; mm.position.y = o.overlayY == null ? .02 : o.overlayY; g.add(mm);
      return { t, vx, vz };
    });
    // lighter shallow water and foam around islands: o.shores = [[x, z, r], ...]
    const foams = [];
    (o.shores || []).forEach(([sx, sz, r]) => {
      const lag = new T.Mesh(new T.RingGeometry(r, r + Math.max(4, r * .12), 64), new T.MeshBasicMaterial({ color: '#7FE3EC', transparent: true, opacity: .55, depthWrite: false }));
      lag.rotation.x = -Math.PI / 2; lag.position.set(sx, (o.overlayY == null ? .02 : o.overlayY) + .015, sz); g.add(lag);
      const fm = new T.Mesh(new T.RingGeometry(r - .2, r + .7, 64), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .7, depthWrite: false }));
      fm.rotation.x = -Math.PI / 2; fm.position.set(sx, (o.overlayY == null ? .02 : o.overlayY) + .03, sz); g.add(fm); foams.push({ fm, r });
    });
    onTick((dt, tm) => {
      layers.forEach(L => { L.t.offset.x += L.vx * dt; L.t.offset.y += L.vz * dt; });
      foams.forEach((f, i) => { const k = 1 + Math.sin(tm * 1.3 + i) * .012; f.fm.scale.set(k, k, 1); f.fm.material.opacity = .45 + Math.sin(tm * 1.3 + i) * .25; });
    });
    g.userData.base = base;
    return g;
  }
  /* ---------- bake: merge everything that never moves into a few big meshes ----------
     The map has thousands of small blocks; drawing each one alone is slow. bakeWatch(root, ms) notes where every
     mesh is, waits, and merges the ones that did not move (one mesh per material kind per 32 x 32 area, so the
     camera can still skip far areas). Tappable, draggable, hidden and userData.noBake things are left alone. */
  const bakedMats = {};
  function bakedPlastic(side) {
    const k = 'p' + side;
    if (!bakedMats[k]) { const m = new T.MeshStandardMaterial(Object.assign({ color: '#ffffff', vertexColors: true, side }, PLASTIC)); m.userData.shared = true; bakedMats[k] = m; }
    return bakedMats[k];
  }
  function bakeCandidates(root) {
    const out = [];
    (function walk(o, blocked) {
      blocked = blocked || !o.visible || !!(o.userData && (o.userData.drag || o.userData.noBake)) || o.isInstancedMesh || o.isSkinnedMesh || o.isPoints || o.isLine || o.isSprite || o.isLight;
      if (!blocked && o.isMesh && o.geometry && o.geometry.attributes.position && !Array.isArray(o.material) && !o.morphTargetInfluences) out.push(o);
      o.children.forEach(c => walk(c, blocked));
    })(root, false);
    return out;
  }
  /* list: [[mesh, unit], ...]. Meshes are merged inside their unit (a thing that moves or can be tapped), or, when
     the unit is the root, per 32 x 32 area of the ground. */
  function bake(root, list) {
    root.updateMatrixWorld(true);
    const CELL = 32, groups = new Map(), invs = new Map();
    const invOf = u => { if (!invs.has(u)) invs.set(u, new T.Matrix4().copy(u.matrixWorld).invert()); return invs.get(u); };
    list.forEach(([m, u]) => {
      const mat = m.material, e = mat.emissive;
      const plain = mat.userData.shared && mat.isMeshStandardMaterial && !mat.map && !mat.transparent && !mat.vertexColors && !mat.flatShading && (!e || (e.r === 0 && e.g === 0 && e.b === 0)) && mat.roughness === PLASTIC.roughness;
      let where = u.uuid;
      if (u === root) { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); const c = m.geometry.boundingSphere.center.clone().applyMatrix4(m.matrixWorld); where = Math.floor(c.x / CELL) + ',' + Math.floor(c.z / CELL); }
      const key = (plain ? 'plastic' + mat.side : mat.uuid) + '|' + (m.castShadow ? 1 : 0) + (m.receiveShadow ? 1 : 0) + '|' + where;
      if (!groups.has(key)) groups.set(key, { plain, u, mat: plain ? bakedPlastic(mat.side) : mat, cast: m.castShadow, recv: m.receiveShadow, list: [] });
      groups.get(key).list.push(m);
    });
    const v = new T.Vector3(), n = new T.Vector3(), m4 = new T.Matrix4(), nm = new T.Matrix3();
    let made = 0, merged = 0;
    groups.forEach(G => {
      if (G.list.length < 2) return;
      const useUv = !!(G.mat.map || G.mat.normalMap || G.mat.alphaMap || G.mat.roughnessMap), useCol = G.plain || G.mat.vertexColors;
      let nv = 0, ni = 0;
      G.list.forEach(m => { const g = m.geometry, c = g.attributes.position.count; nv += c; ni += g.index ? g.index.count : c; });
      const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = useUv ? new Float32Array(nv * 2) : null, C = useCol ? new Float32Array(nv * 3) : null;
      const I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
      let vo = 0, io = 0;
      const inv = invOf(G.u);
      G.list.forEach(m => {
        const g = m.geometry, pa = g.attributes.position, na = g.attributes.normal, ua = g.attributes.uv, ca = g.attributes.color, cnt = pa.count;
        m4.multiplyMatrices(inv, m.matrixWorld); nm.getNormalMatrix(m4);
        const flip = m4.determinant() < 0, col = G.plain ? m.material.color : null;
        for (let i = 0; i < cnt; i++) {
          const o3 = (vo + i) * 3;
          v.fromBufferAttribute(pa, i).applyMatrix4(m4); P[o3] = v.x; P[o3 + 1] = v.y; P[o3 + 2] = v.z;
          if (na) { n.fromBufferAttribute(na, i).applyMatrix3(nm).normalize(); N[o3] = n.x; N[o3 + 1] = n.y; N[o3 + 2] = n.z; }
          if (U && ua) { U[(vo + i) * 2] = ua.getX(i); U[(vo + i) * 2 + 1] = ua.getY(i); }
          if (C) {
            if (col) { C[o3] = col.r; C[o3 + 1] = col.g; C[o3 + 2] = col.b; }
            else if (ca) { C[o3] = ca.getX(i); C[o3 + 1] = ca.getY(i); C[o3 + 2] = ca.getZ(i); }
            else C[o3] = C[o3 + 1] = C[o3 + 2] = 1;
          }
        }
        if (g.index) { const ix = g.index; for (let k = 0; k < ix.count; k += 3) { const a = ix.getX(k), b = ix.getX(k + 1), c = ix.getX(k + 2); I[io++] = vo + a; I[io++] = vo + (flip ? c : b); I[io++] = vo + (flip ? b : c); } }
        else for (let k = 0; k < cnt; k += 3) { I[io++] = vo + k; I[io++] = vo + k + (flip ? 2 : 1); I[io++] = vo + k + (flip ? 1 : 2); }
        vo += cnt;
      });
      const bg = new T.BufferGeometry();
      bg.setAttribute('position', new T.BufferAttribute(P, 3)); bg.setAttribute('normal', new T.BufferAttribute(N, 3));
      if (U) bg.setAttribute('uv', new T.BufferAttribute(U, 2)); if (C) bg.setAttribute('color', new T.BufferAttribute(C, 3));
      bg.setIndex(new T.BufferAttribute(I, 1)); bg.computeBoundingSphere(); bg.computeBoundingBox();
      const bm = new T.Mesh(bg, G.mat); bm.castShadow = G.cast; bm.receiveShadow = G.recv; bm.userData.baked = true; bm.userData.noBake = true;
      G.u.add(bm); made++;
      // the old pieces leave the scene (fewer things to update every frame)
      G.list.forEach(m => { m.userData.bakedAway = true; if (m.parent) m.parent.remove(m); if (!m.geometry.userData.shared) m.geometry.dispose(); merged++; });
    });
    return { made, merged };
  }
  /* watch for ms, then bake: a mesh that did not move is merged inside the nearest parent that moved (a car, a crab,
     a boat), was tapped-on (a building) or is a bake unit (a tree that fades); otherwise into its area of the ground */
  function bakeWatch(root, ms) {
    root.updateMatrixWorld(true);
    const snap = new Map(), mats = new Map();
    root.traverse(o => { snap.set(o, o.matrix.clone()); if (o.isMesh) mats.set(o, o.material); });
    return tween(ms || 1200, () => {}, 'linear').then(() => {
      if (root !== world && !root.parent) return null;
      root.updateMatrixWorld(true);
      const moved = o => { const m = snap.get(o); return !m || !m.equals(o.matrix); };
      const list = [];
      bakeCandidates(root).forEach(m => {
        if (moved(m) || mats.get(m) !== m.material) return;
        let u = m.parent;
        while (u && u !== root && !moved(u) && !(u.userData.tap || u.userData.bakeUnit || hitList.has(u))) u = u.parent;
        if (!u) return;
        list.push([m, u]);
      });
      return bake(root, list);
    });
  }
  /* pause freezes every tick and tween (used by the "how to play" card) */
  function setPaused(b) { paused = !!b; }
  window.W3 = {
    setPaused, get paused() { return paused; }, sky: (a, b, m) => { sky(a, b, m); if (scene.fog) scene.fog.color.set(b); }, now: () => time, snap, snapItem, box, studMat, setLook, hat, pet, petFollow, PETS,
    wait: ms => tween(ms, () => {}, 'linear'),
    quality: QUALITY, crashedAt, crumb: k => { crumb = k; mark(); }, hold: on => { hold = !!on; }, shadowsLive: on => { if (renderer) { renderer.shadowMap.autoUpdate = on; renderer.shadowMap.needsUpdate = true; } },
    T, scene, camera, world, canvas, renderer, ok: !!renderer, reset, setCam, lights, onTick, tween, EASE, M, mesh, group,
    pick, planeAt, tappable, draggable, toScreen, worldPos, onHover: f => { hoverCb = f; }, onGround: f => { groundCb = f; },
    block: b => { tapBlock = b; }, isDragging: () => !!drag,
    kid, setAnim, setMood, blob, blobMood, blobHurt, setTalk, CAST,
    token, picture, label, artTex, svgTex,
    puff, sharedGeo, water, waveMat, ground, grassTufts, island, plane, tree, palm, bush, flower, rock, cloud, house, fence, lamp, road, basket, star3d, arrow, ring,
    sparks, flyArc, bob, spin, popIn, shake3d, bake, bakeWatch, _ticks: () => ticks,
    get camLook() { return camLook; }
  };
})();
