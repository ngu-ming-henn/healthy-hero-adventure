/* =========================================================
   Places of Malaysia for the village map themes:
   Sabah, Penang and Kuala Lumpur (Sarawak is in sarawak3d.js).
   Everything is built from simple blocks in code.
   ========================================================= */
(function () {
  const W = window.W3, T = W.T;
  const grp = (x, y, z) => { const g = new T.Group(); g.position.set(x || 0, y || 0, z || 0); return g; };
  const box = (w, h, d) => new T.BoxGeometry(w, h, d);
  const m = (geo, c, x, y, z, g) => W.mesh(geo, c, x, y, z, g);
  const noShadow = g => { g.traverse(n => { if (n.isMesh) { n.castShadow = false; n.receiveShadow = false; } }); return g; };

  /* ---------- Sabah: Mount Kinabalu, sea turtles, a turtle statue ---------- */
  function kinabalu(x, z, s) {
    const g = grp(x, 0, z);
    [[0, 0, 26, 8, '#3E7D4F'], [0, 8, 20, 7, '#4C8F5C'], [0, 15, 14, 6, '#6B7B7F'], [0, 21, 9, 5, '#7F8C90']].forEach(([dx, y, r, h, c]) => m(box(r * 2, h, r * 1.3), c, dx, y + h / 2, 0, g));
    // the jagged granite peaks on top
    [[-7, 3, 6], [-3, 5, 7.5], [1, 4, 9], [5, 3.5, 6.5], [8.5, 2.5, 5]].forEach(([dx, w, h]) => { const p = m(new T.ConeGeometry(w, h, 4), '#8E9A9E', dx, 26 + h / 2, 0, g); p.rotation.y = .4; });
    [[-3, 5], [1, 4]].forEach(([dx, w]) => m(new T.ConeGeometry(w * .45, 2, 4), '#FFFFFF', dx, 26 + 7 + (dx > 0 ? 1.5 : 0), 0, g));
    g.scale.setScalar(s || 1);
    return noShadow(g);
  }
  function turtle(x, z, ry) {
    const g = grp(x, 0, z);
    const shell = m(new T.SphereGeometry(.6, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#5E8C3A', 0, .12, 0, g); shell.scale.set(1, .55, 1.25);
    for (let i = 0; i < 5; i++) m(box(.22, .04, .22), '#3F6B25', -.25 + (i % 3) * .25, .42, -.2 + Math.floor(i / 3) * .4, g);
    m(box(.3, .24, .3), '#9CC46B', 0, .2, .85, g);
    [[-.55, .4], [.55, .4], [-.45, -.5], [.45, -.5]].forEach(([a, b]) => { const f = m(box(.45, .08, .2), '#9CC46B', a, .1, b, g); f.rotation.y = a > 0 ? -.4 : .4; f.userData.flip = 1; });
    g.rotation.y = ry || 0;
    return g;
  }
  function turtleStatue() {
    const g = grp(0, 0, 0);
    m(new T.CylinderGeometry(2, 2.3, .8, 12), '#C9B79C', 0, .4, 0, g);
    m(new T.CylinderGeometry(1.6, 1.6, .2, 12), '#3FA7D6', 0, .9, 0, g);
    const t = turtle(0, 0, 0.6); t.scale.setScalar(2.2); t.position.y = 1; g.add(t);
    return g;
  }

  /* ---------- Penang: trishaws, shophouses, Penang Hill and the long bridge ---------- */
  function trishaw(col) {
    const g = grp(0, 0, 0);
    [[-.5, -.3], [.5, -.3]].forEach(([x, z]) => { const w = m(new T.TorusGeometry(.32, .06, 8, 18), '#22262B', x, .38, z, g); w.rotation.y = Math.PI / 2; });
    const bw = m(new T.TorusGeometry(.32, .06, 8, 18), '#22262B', 0, .38, -1.2, g); bw.rotation.y = Math.PI / 2;
    m(box(1.2, .5, .7), col || '#E63946', 0, .75, -.1, g);                 // the seat in front
    m(box(1.2, .6, .1), col || '#E63946', 0, 1.1, .2, g);
    m(new T.BoxGeometry(1.3, .08, .9), '#F4E3B5', 0, 1.75, -.05, g);       // a little roof
    [[-.6, .25], [.6, .25]].forEach(([x, z]) => m(box(.06, .8, .06), '#5C3A21', x, 1.35, z, g));
    m(box(.1, .1, 1.1), '#1F2933', 0, .8, -.75, g);
    m(box(.3, .1, .35), '#1F2933', 0, 1.15, -1.1, g);                      // the rider's seat at the back
    return g;
  }
  function shophouses(x, z, ry, n) {
    const g = grp(x, 0, z);
    const cols = ['#F4A261', '#8ECAE6', '#FFD6A5', '#B9E769', '#FFADAD', '#CDB4DB'];
    for (let i = 0; i < (n || 4); i++) {
      const c = cols[i % cols.length], cx = (i - ((n || 4) - 1) / 2) * 2.3;
      m(box(2.2, 3.6, 2.2), c, cx, 1.8, 0, g);
      m(box(2.3, .25, 2.5), '#B5523B', cx, 3.7, 0, g);
      m(box(2.2, .2, .8), '#ffffff', cx, 1.9, 1.4, g);                       // the five-foot way roof
      [-.6, .6].forEach(dx => m(box(.5, .7, .06), '#3D5A80', cx + dx, 2.7, 1.12, g));
      m(box(.7, 1.1, .06), '#6B4226', cx, .55, 1.12, g);
    }
    g.rotation.y = ry || 0;
    return g;
  }
  function penangHill(x, z, s) {
    const g = grp(x, 0, z);
    [[0, 0, 24, 7, '#3E7D4F'], [-3, 7, 17, 6, '#4C8F5C'], [-5, 13, 10, 5, '#5DA36B']].forEach(([dx, y, r, h, c]) => m(box(r * 2, h, r * 1.3), c, dx, y + h / 2, 0, g));
    m(box(.8, 4, .8), '#E5E7EB', -5, 20, 0, g);                               // a tower on top
    // the funicular track down the hill
    for (let i = 0; i < 9; i++) m(box(1, .4, 1), '#B5523B', 14 - i * 2.2, 1 + i * 2, 9, g);
    g.scale.setScalar(s || 1);
    return noShadow(g);
  }
  function longBridge(x, z, len, ry) {
    const g = grp(x, 0, z);
    m(box(len, .8, 2.4), '#D9D9D9', 0, 3, 0, g);
    for (let i = 0; i <= 12; i++) m(box(.8, 3, .8), '#BFBFBF', -len / 2 + i * len / 12, 1.3, 0, g);
    [-len * .12, len * .12].forEach(px => {
      m(box(.9, 9, .9), '#E5E7EB', px, 6.5, 0, g);
      for (let k = 1; k <= 4; k++) [-1, 1].forEach(sd => { const c = m(box(.08, .08, k * 3.2), '#ffffff', px + sd * k * 1.4, 7.5 - k * .9, 0, g); c.rotation.y = Math.PI / 2; c.rotation.z = sd * .45; });
    });
    g.rotation.y = ry || 0;
    return noShadow(g);
  }

  /* ---------- Kuala Lumpur: twin towers, the tall TV tower, a monorail ---------- */
  function twinTowers(s) {
    const g = grp(0, 0, 0);
    [-2.2, 2.2].forEach(dx => {
      [[2.6, 10], [2.2, 8], [1.8, 6], [1.3, 4], [.8, 3]].reduce((y, [w, h]) => { m(new T.CylinderGeometry(w * .5, w * .55, h, 8), '#C9D1D9', dx, y + h / 2, 0, g); return y + h; }, 0);
      m(new T.ConeGeometry(.25, 4, 6), '#E5E7EB', dx, 33, 0, g);
      for (let y = 2; y < 24; y += 2) m(new T.CylinderGeometry(1.35 - y * .02, 1.35 - y * .02, .15, 8), W.M('#8FB8DE', { emissive: '#1d3557' }), dx, y, 0, g);
    });
    m(box(2.2, .5, .6), '#9AA5AB', 0, 14, 0, g);                              // the sky bridge
    g.scale.setScalar(s || 1);
    return g;
  }
  function tvTower(s) {
    const g = grp(0, 0, 0);
    m(new T.CylinderGeometry(.6, 1.1, 22, 10), '#D9D9D9', 0, 11, 0, g);
    m(new T.SphereGeometry(2.2, 12, 8), '#E5E7EB', 0, 23, 0, g);
    m(new T.CylinderGeometry(2.5, 2.5, .6, 12), W.M('#8FB8DE', { emissive: '#1d3557' }), 0, 23, 0, g);
    m(new T.CylinderGeometry(.12, .2, 8, 6), '#E63946', 0, 29, 0, g);
    g.scale.setScalar(s || 1);
    return g;
  }
  function skyline(x, z, s) {
    const g = grp(x, 0, z);
    const cols = ['#9DB4C0', '#B8C5D6', '#8A9BA8', '#C2CCD6', '#A7B6C2'];
    for (let i = 0; i < 26; i++) {
      const w = 4 + (i * 7 % 5), h = 8 + (i * 13 % 22), dx = -70 + i * 5.6, dz = (i % 3) * 4;
      m(box(w, h, w), cols[i % 5], dx, h / 2, dz, g);
    }
    const tw = twinTowers(1.4); tw.position.set(-8, 0, -2); g.add(tw);
    const tv = tvTower(1.3); tv.position.set(18, 0, 2); g.add(tv);
    g.scale.setScalar(s || 1);
    return noShadow(g);
  }
  function monorail(r) {
    const g = grp(0, 0, 0);
    const N = 48;
    for (let i = 0; i < N; i++) {
      const a = i / N * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (i % 3 === 0) m(box(.5, 4.2, .5), '#BFC6CC', x, 2.1, z, g);
      const b = m(box(1, .5, r * 2 * Math.PI / N + .1), '#D9DEE2', x, 4.4, z, g); b.rotation.y = -a;
    }
    const train = grp(0, 0, 0); g.add(train);
    const cars = [];
    for (let k = 0; k < 3; k++) {
      const c = grp(0, 0, 0); train.add(c);
      m(box(1.4, 1.3, 3.2), k === 0 ? '#E63946' : '#FFFFFF', 0, 5.3, 0, c);
      m(box(1.45, .5, 2.6), W.M('#8FB8DE', { emissive: '#1d3557' }), 0, 5.5, 0, c);
      cars.push(c);
    }
    let ang = 0;
    W.onTick(dt => {
      ang += dt * .09;
      cars.forEach((c, k) => { const a = ang - k * .095; c.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); c.rotation.y = -a; });
    });
    return g;
  }

  /* ---------- a hawker stall with a local healthy food, for every place ---------- */
  function foodStall(name, ms, roof, foods) {
    const g = grp(0, 0, 0);
    m(box(2.8, 1, 1.4), '#8B5A2B', 0, .5, 0, g);
    m(box(3, .1, 1.6), '#F4E3B5', 0, 1.05, 0, g);
    [[-1.35, -.65], [1.35, -.65], [-1.35, .65], [1.35, .65]].forEach(([x, z]) => m(box(.12, 2.2, .12), '#5C3A21', x, 1.6, z, g));
    for (let i = 0; i < 6; i++) m(box(.5, .12, 1.9), i % 2 ? '#ffffff' : roof, -1.25 + i * .5, 2.75, 0, g);
    (foods || []).forEach((c, i) => {
      m(new T.CylinderGeometry(.28, .2, .18, 12), '#ffffff', -.9 + i * .6, 1.2, .25, g);
      m(new T.CylinderGeometry(.24, .24, .08, 12), c, -.9 + i * .6, 1.3, .25, g);
    });
    const lab = W.label(name, ms, { size: .5, bg: roof, color: '#ffffff', subColor: '#ffffff', border: '#ffffff' });
    lab.position.set(0, 3.6, 0); g.add(lab);
    return g;
  }


  /* ---------- nature zones on the big island ---------- */
  // a blocky hill with a snowy top, a waterfall, a pond and a zig-zag hiking trail
  function hill(x, z, s, ry) {
    const g = grp(x, 0, z); g.rotation.y = ry || 0; g.scale.setScalar(s || 1);
    [[9, 3.2, '#4E9F5D'], [7.2, 3, '#5DAE69'], [5.4, 3, '#7A8B6F'], [3.6, 2.6, '#8E9A9C'], [2, 2, '#F4F7FA']].reduce((y, [r, h, c]) => {
      const t = m(new T.CylinderGeometry(r * .82, r, h, 9), c, 0, y + h / 2, 0, g); return y + h * .92;
    }, 0);
    // waterfall down the front, into a little pond
    const fall = m(box(1.2, 8.5, .3), W.M('#9FDCF5', { emissive: '#2a6f8f', opacity: .85 }), 0, 4.6, 7.25, g); fall.rotation.x = -.38; fall.castShadow = false;
    const pond = m(new T.CylinderGeometry(2.2, 2.2, .12, 18), W.M('#3FA7D6', { emissive: '#0b3a55' }), 0, .07, 9.6, g); pond.castShadow = false;
    [[-2.4, 9.2], [2.5, 9.8], [-1.2, 11.4], [1.6, 11.3]].forEach(([a, b]) => m(box(.9, .6, .8), '#9CA3AF', a, .3, b, g));
    // hiking trail stones going round the hill
    for (let i = 0; i < 26; i++) { const a = 1.9 + i * .23, r = 8.6 - i * .2, y = .2 + i * .42; m(box(.9, .2, .9), '#C9A86A', Math.cos(a) * r, y, Math.sin(a) * r, g).castShadow = false; }
    // a flag on top for the hikers
    m(new T.CylinderGeometry(.06, .06, 2, 6), '#ffffff', 0, 15.5, 0, g);
    const fl = m(box(1, .6, .05), '#E63946', .5, 16.2, 0, g);
    // falling spray bubbles
    const drops = [];
    for (let i = 0; i < 8; i++) { const d = m(new T.SphereGeometry(.18, 6, 5), W.M('#ffffff', { opacity: .8 }), 0, 0, 9.2, g); d.castShadow = false; drops.push(d); }
    W.onTick((dt, tm) => {
      drops.forEach((d, i) => { const k = (tm * .9 + i / 8) % 1; d.position.set(Math.sin(i * 2.1) * 1.2 * k, .3 + Math.sin(k * Math.PI) * .9, 9.2 + Math.cos(i * 2.1) * k); d.scale.setScalar(1 - k * .6); });
      fl.rotation.y = Math.sin(tm * 3) * .25;
    });
    return g;
  }
  // a tall rainforest tree with vines
  // a tall rainforest tree: roots that spread at the bottom, a long trunk, a wide crown of leaves and hanging vines
  function bigTree(x, z, s, c) {
    const g = grp(x, 0, z); g.scale.setScalar(s || 1); g.rotation.y = (x * 7.3 + z * 3.1) % 6.283;
    const tk = m(new T.CylinderGeometry(.38, .6, 6.6, 8), '#6B4226', 0, 3.3, 0, g);
    for (let i = 0; i < 4; i++) { const r = m(box(.16, 1.3, .9), '#5E3A1F', 0, .55, 0, g); r.rotation.y = i * Math.PI / 2 + .4; r.position.set(Math.cos(i * Math.PI / 2 + .4) * .55, .5, -Math.sin(i * Math.PI / 2 + .4) * .55); r.rotation.z = 0; }
    [[.9, 4.6, .3, .9], [-.8, 5.2, -.4, -.8]].forEach(([dx, y, dz, rz]) => { const b = m(new T.CylinderGeometry(.1, .16, 1.6, 6), '#6B4226', dx * .5, y, dz * .5, g); b.rotation.z = rz; });
    const pal = c ? [c, c, c] : ['#2F7D3A', '#3C8D47', '#24692F', '#46994F'];
    [[0, 7.5, 0, 2.1], [1.5, 6.8, .4, 1.5], [-1.4, 6.9, -.3, 1.6], [.3, 6.6, 1.5, 1.4], [-.4, 6.7, -1.5, 1.4], [.2, 8.4, -.2, 1.3]].forEach(([dx, y, dz, r], i) => { const p = W3.puff(g, r, dx, y, dz, pal[i % pal.length], .7); });
    [[-1.2, .6], [1.1, -.7], [.3, 1.3], [-.4, -1.2]].forEach(([a, b], i) => { const v = m(box(.06, 2.4 + i * .3, .06), '#3E8E41', a, 5.4 - i * .15, b, g); });
    return g;
  }
  function mushroom(x, z, c) {
    const g = grp(x, 0, z);
    m(new T.CylinderGeometry(.12, .16, .5, 6), '#F7EBD3', 0, .25, 0, g);
    m(new T.SphereGeometry(.38, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), c || '#E63946', 0, .45, 0, g);
    return g;
  }
  // a wooden sign post
  function signPost(x, z, ry, c) {
    const g = grp(x, 0, z); g.rotation.y = ry || 0;
    m(box(.18, 2.2, .18), '#6B4226', 0, 1.1, 0, g);
    m(box(2.2, .8, .12), c || '#A0703F', 0, 2, 0, g);
    return g;
  }
  // beach things
  function umbrella(x, z, c) {
    const g = grp(x, 0, z);
    m(new T.CylinderGeometry(.05, .05, 2.4, 6), '#ffffff', 0, 1.2, 0, g);
    const top = m(new T.ConeGeometry(1.5, .7, 8), c || '#E63946', 0, 2.5, 0, g);
    m(new T.ConeGeometry(1.52, .7, 8, 1, true, 0, Math.PI / 4), '#ffffff', 0, 2.51, 0, g);
    m(box(.8, .12, 1.8), c || '#E63946', 1.2, .35, 0, g);            // a beach towel / chair
    return g;
  }
  /* a real-looking net: a see-through grid texture (shared), w wide and h high */
  const netCache = {};
  function netMat(w, h) {
    const key = w + 'x' + h; if (netCache[key]) return netCache[key];
    if (!netCache.canvas) { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 32, 4); x.fillRect(0, 0, 4, 32); netCache.canvas = c; }
    const t = new T.CanvasTexture(netCache.canvas); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(w / .22, h / .22); t.anisotropy = 4;
    const mt = new T.MeshStandardMaterial({ color: '#F5F7FA', map: t, alphaTest: .45, side: T.DoubleSide, roughness: .8 }); mt.userData.shared = true;
    return (netCache[key] = mt);
  }
  /* a beach volleyball net: padded posts, a blue top band, red-and-white antennae. o: { w, court: [halfW, halfD], ball } */
  function volleyNet(x, z, ry, o) {
    o = o || {}; const w = o.w || 6, g = grp(x, 0, z); g.rotation.y = ry || 0;
    [-w / 2 - .3, w / 2 + .3].forEach(a => {
      m(new T.CylinderGeometry(.09, .09, 2.9, 8), '#D9DEE3', a, 1.45, 0, g);
      m(new T.CylinderGeometry(.2, .2, 1.4, 10), '#2C6CB0', a, .7, 0, g);            // safety padding
      m(new T.CylinderGeometry(.205, .205, .14, 10), '#FFD166', a, 1.25, 0, g);
      m(new T.CylinderGeometry(.16, .2, .12, 10), '#9CA3AF', a, .06, 0, g);
    });
    const net = new T.Mesh(new T.PlaneGeometry(w, .95), netMat(w, .95)); net.position.set(0, 2.15, 0); g.add(net);
    m(box(w + .1, .16, .06), '#2C6CB0', 0, 2.68, 0, g);                                // top band
    for (let i = 0; i < 4; i++) m(box(.5, .1, .065), '#ffffff', -w / 3 + i * w / 4.5, 2.68, 0, g);
    m(box(w + .1, .06, .05), '#2C6CB0', 0, 1.66, 0, g);                                 // bottom band
    [-w / 2, w / 2].forEach(a => { for (let k = 0; k < 6; k++) m(box(.05, .2, .05), k % 2 ? '#ffffff' : '#E63946', a, 2.2 + k * .2, 0, g); });   // antennae
    if (o.court) {
      const [hw, hd] = o.court, tape = '#2C6CB0';
      [[0, hd, hw * 2 + .14, .12], [0, -hd, hw * 2 + .14, .12]].forEach(([cx, cz, lw, ld]) => { const l = m(box(lw, .03, ld), tape, cx, .04, cz, g); l.castShadow = false; });
      [-hw, hw].forEach(cx => { const l = m(box(.12, .03, hd * 2), tape, cx, .04, 0, g); l.castShadow = false; });
      [[-hw, -hd], [hw, -hd], [-hw, hd], [hw, hd]].forEach(([cx, cz]) => m(new T.ConeGeometry(.16, .34, 6), '#FF8A1F', cx, .17, cz, g));
    }
    if (o.ball !== false) {
      const ball = m(new T.SphereGeometry(.35, 14, 10), '#FFD166', 1.5, 3.2, 1, g);
      [0, 1].forEach(i => { const st = m(new T.TorusGeometry(.352, .035, 5, 18), i ? '#4D96FF' : '#E63946', 0, 0, 0, ball); st.rotation.set(i * 1.2, i * .5, 0); });
      W.onTick((dt, tm) => { const k = (tm * .5) % 1, back = Math.floor(tm * .5) % 2; ball.position.set(0, 2.9 + Math.sin(k * Math.PI) * 2, (back ? 1 - k * 2 : -1 + k * 2) * 3); ball.rotation.x += dt * 4; });
    }
    return g;
  }
  /* the referee's tall chair */
  function refChair(x, z, ry) {
    const g = grp(x, 0, z); g.rotation.y = ry || 0;
    [[-.4, -.4], [.4, -.4], [-.4, .4], [.4, .4]].forEach(([a, b]) => m(box(.1, 2, .1), '#F4F7FA', a * .8 + a * .2, 1, b, g).rotation.set(b * -.08, 0, a * .08));
    for (let k = 0; k < 4; k++) m(box(.9, .06, .08), '#F4F7FA', 0, .4 + k * .45, .42, g);       // ladder steps
    m(box(1, .12, .9), '#2C6CB0', 0, 2.02, 0, g);
    m(box(1, .8, .1), '#2C6CB0', 0, 2.45, -.42, g);
    [-.48, .48].forEach(a => m(box(.08, .35, .8), '#2C6CB0', a, 2.25, 0, g));
    return g;
  }
  /* wooden bleachers: n long, two steps */
  function bleacher(x, z, ry, n) {
    const g = grp(x, 0, z); g.rotation.y = ry || 0; n = n || 6;
    const wood = W.ground ? W.ground('wood', n / 4, .5) : '#B07A4A';
    [[0, .45, .9], [-.9, .9, .9]].forEach(([dz, y, d]) => {
      const seat = m(box(n, .12, d), wood, 0, y, dz, g); seat.castShadow = true;
      m(box(n, y - .06, .08), '#8B5A2B', 0, (y - .06) / 2, dz + d / 2 - .05, g);
    });
    for (let k = 0; k <= Math.floor(n / 1.5); k++) { const px = -n / 2 + .15 + k * (n - .3) / Math.floor(n / 1.5); m(box(.12, .9, .12), '#6B4226', px, .45, -.9, g); m(box(.12, .45, .12), '#6B4226', px, .22, 0, g); }
    m(box(n, .08, .08), '#6B4226', 0, 1.6, -1.35, g);
    [-n / 2, n / 2].forEach(px => m(box(.08, 1.6, .08), '#6B4226', px, .8, -1.35, g));
    return g;
  }
  /* a plain water station: a little hut with a big water jug and cups */
  function waterStation(x, z, ry) {
    const g = grp(x, 0, z); g.rotation.y = ry || 0;
    m(box(2.6, 1, 1), '#F4F7FA', 0, .5, 0, g); m(box(2.7, .1, 1.1), '#2A9D8F', 0, 1.05, 0, g);
    [-1.2, 1.2].forEach(a => m(box(.12, 2.6, .12), '#8B5A2B', a, 1.3, -.4, g));
    const roof = m(box(3.1, .14, 1.7), '#4D96FF', 0, 2.65, .05, g); roof.rotation.x = -.12;
    for (let i = 0; i < 6; i++) m(box(.5, .22, .02), i % 2 ? '#ffffff' : '#4D96FF', -1.25 + i * .5, 2.48, .9, g);
    const jug = W.M('#9FDCF5', { opacity: .75 });
    m(new T.CylinderGeometry(.32, .32, .7, 14), jug, -.6, 1.45, 0, g); m(new T.CylinderGeometry(.33, .33, .08, 14), '#2C6CB0', -.6, 1.82, 0, g);
    m(box(.12, .1, .14), '#2C6CB0', -.6, 1.2, .34, g);
    for (let i = 0; i < 4; i++) m(new T.CylinderGeometry(.08, .06, .18, 8), '#ffffff', .2 + i * .25, 1.19, .15, g);
    const sign = W.label ? W.label('Plain Water', 'Air Kosong', { size: .38, bg: '#2A9D8F', color: '#ffffff', subColor: '#E0FBF7', border: '#ffffff' }) : null;
    if (sign) { sign.position.set(0, 3.25, .2); g.add(sign); }
    return g;
  }
  /* a lifeguard tower with a flag */
  function lifeguard(x, z, ry) {
    const g = grp(x, 0, z); g.rotation.y = ry || 0;
    [[-.7, -.7], [.7, -.7], [-.7, .7], [.7, .7]].forEach(([a, b]) => m(box(.14, 2.4, .14), '#F4F7FA', a, 1.2, b, g));
    m(box(1.9, .14, 1.9), '#8B5A2B', 0, 2.45, 0, g);
    m(box(1.8, 1.3, 1.6), '#E63946', 0, 3.2, -.1, g); m(box(1.3, .7, .05), '#9FDCF5', 0, 3.3, .72, g);
    const rf = m(box(2.2, .14, 2.1), '#FFD166', 0, 3.95, 0, g); rf.rotation.x = .08;
    const ramp = m(box(.8, .08, 2.6), '#8B5A2B', 0, 1.2, 1.9, g); ramp.rotation.x = .85;
    m(box(.06, 1.8, .06), '#ffffff', .8, 4.8, -.7, g);
    const fl = m(box(.8, .5, .03), '#E63946', 1.2, 5.45, -.7, g); m(box(.8, .25, .035), '#FFD166', 1.2, 5.32, -.7, g);
    W.onTick((dt, tm) => { fl.rotation.y = Math.sin(tm * 3) * .25; });
    return g;
  }
  /* a string of little flags between two poles from (x1,z1) to (x2,z2) */
  function bunting(x1, z1, x2, z2, h) {
    const g = grp(0, 0, 0); h = h || 4;
    [[x1, z1], [x2, z2]].forEach(([px, pz]) => m(new T.CylinderGeometry(.07, .07, h + .3, 6), '#F4F7FA', px, (h + .3) / 2, pz, g));
    const L = Math.hypot(x2 - x1, z2 - z1), n = Math.floor(L / .7), cols = ['#E63946', '#FFD166', '#4D96FF', '#52B788', '#FF8A1F', '#9B5DE5'];
    const tri = new T.Shape(); tri.moveTo(-.22, 0); tri.lineTo(.22, 0); tri.lineTo(0, -.45); tri.lineTo(-.22, 0);
    const tg = new T.ShapeGeometry(tri), flags = [];
    for (let i = 1; i < n; i++) {
      const k = i / n, sag = Math.sin(k * Math.PI) * .7;
      const f = new T.Mesh(tg, W.M(cols[i % cols.length], { side: T.DoubleSide })); f.position.set(x1 + (x2 - x1) * k, h - sag, z1 + (z2 - z1) * k); f.rotation.y = Math.atan2(-(z2 - z1), x2 - x1); g.add(f); flags.push(f);
    }
    const rope = new T.BufferGeometry().setFromPoints(Array.from({ length: 21 }, (_, i) => { const k = i / 20; return new T.Vector3(x1 + (x2 - x1) * k, h - Math.sin(k * Math.PI) * .7, z1 + (z2 - z1) * k); }));
    g.add(new T.Line(rope, new T.LineBasicMaterial({ color: '#ffffff' })));
    W.onTick((dt, tm) => flags.forEach((f, i) => { f.rotation.x = Math.sin(tm * 3 + i) * .25; }));
    return g;
  }
  function surfboard(x, z, ry, c) {
    const g = grp(x, 0, z); g.rotation.y = ry || 0;
    const b = m(new T.CylinderGeometry(.3, .3, 2.2, 14), c || '#4D96FF', 0, 1.05, 0, g); b.scale.set(1, 1, .18); b.rotation.x = -.18;
    const st = m(box(.1, 2, .065), '#ffffff', 0, 1.05, .02, g); st.rotation.x = -.18;
    return g;
  }
  function towel(x, z, ry, c, c2) {
    const g = grp(x, 0, z); g.rotation.y = ry || 0;
    m(box(1, .03, 1.9), c || '#E63946', 0, .02, 0, g).castShadow = false;
    for (let i = 0; i < 3; i++) m(box(1.01, .035, .18), c2 || '#ffffff', 0, .02, -.6 + i * .6, g).castShadow = false;
    return g;
  }
  function beachBall(x, z, r) {
    const g = grp(x, 0, z); r = r || .35;
    const b = m(new T.SphereGeometry(r, 16, 12), '#ffffff', 0, r, 0, g);
    ['#E63946', '#4D96FF', '#FFD166'].forEach((c, i) => { const p = m(new T.SphereGeometry(r * 1.01, 16, 12, i * 2.09, 1.05), c, 0, 0, 0, b); });
    g.userData.ball = b;
    return g;
  }
  function lounger(x, z, ry, c) {
    const g = grp(x, 0, z); g.rotation.y = ry || 0;
    m(box(.8, .1, 1.5), c || '#FFD166', 0, .35, .25, g);
    const back = m(box(.8, .1, .8), c || '#FFD166', 0, .6, -.75, g); back.rotation.x = .7;
    [[-.35, .9], [.35, .9], [-.35, -.4], [.35, -.4]].forEach(([a, b]) => m(box(.06, .35, .06), '#F4F7FA', a, .17, b, g));
    return g;
  }
  function sandCastle(x, z) {
    const g = grp(x, 0, z);
    m(box(1.4, .6, 1.4), '#E8C98A', 0, .3, 0, g); m(box(.9, .5, .9), '#E8C98A', 0, .85, 0, g);
    [[-.6, -.6], [.6, -.6], [-.6, .6], [.6, .6]].forEach(([a, b]) => m(new T.CylinderGeometry(.18, .2, .9, 6), '#E8C98A', a, .45, b, g));
    m(box(.4, .25, .04), '#E63946', 0, 1.45, 0, g);
    return g;
  }
  /* ---------- beach animals ---------- */
  // a crab with six legs, two claws and eyes on stalks (it walks sideways, along its own x)
  function crab(x, z, col) {
    const g = grp(x, 0, z), c = col || '#E76F51', dk = '#' + new T.Color(c).multiplyScalar(.72).getHexString();
    const body = m(new T.SphereGeometry(.3, 10, 6), c, 0, .2, 0, g); body.scale.set(1.25, .55, .95);
    const legs = [], claws = [];
    [-1, 1].forEach(sd => {
      for (let i = 0; i < 3; i++) { const l = grp(sd * .3, .16, -.13 + i * .12); const seg = m(box(.3, .05, .05), dk, sd * .14, -.05, 0, l); seg.rotation.z = sd * -.55; g.add(l); legs.push(l); }
      const cl = grp(sd * .25, .22, .27); m(box(.09, .08, .2), dk, 0, 0, .06, cl); m(box(.18, .14, .16), c, 0, .03, .22, cl); m(box(.06, .06, .1), dk, sd * -.05, .1, .3, cl); g.add(cl); claws.push(cl);
      m(box(.04, .16, .04), dk, sd * .1, .36, .18, g); m(new T.SphereGeometry(.055, 6, 5), '#1F2933', sd * .1, .46, .18, g);
    });
    g.userData.legs = legs; g.userData.claws = claws;
    return g;
  }
  function starfish(c) {
    const g = grp(0, 0, 0);
    for (let i = 0; i < 5; i++) { const arm = grp(0, .05, 0); arm.rotation.y = i / 5 * Math.PI * 2; const p = m(new T.ConeGeometry(.13, .5, 5), c, 0, 0, .25, arm); p.rotation.x = Math.PI / 2; p.scale.set(1, 1, .4); g.add(arm); }
    m(new T.CylinderGeometry(.15, .17, .09, 10), c, 0, .05, 0, g);
    for (let i = 0; i < 10; i++) { const a = i / 5 * Math.PI + .3, r = i < 5 ? .1 : .26; m(new T.SphereGeometry(.028, 5, 4), '#FFF1E0', Math.sin(a) * r, .1 - (i < 5 ? 0 : .02), Math.cos(a) * r, g); }
    return noShadow(g);
  }
  function hermitCrab(c) {
    const g = grp(0, 0, 0), b = grp(0, 0, 0); g.add(b);
    const sh = m(new T.SphereGeometry(.24, 10, 8), c || '#F4D6B0', 0, .26, -.05, b); sh.scale.set(.9, 1, 1.15);
    const sp = m(new T.TorusGeometry(.15, .05, 6, 14), '#C98B5E', .17, .3, -.05, b); sp.rotation.y = Math.PI / 2;
    m(new T.ConeGeometry(.1, .2, 8), '#C98B5E', 0, .5, -.12, b).rotation.x = -.5;
    m(box(.24, .12, .16), '#E8743B', 0, .12, .2, b);
    [-.08, .08].forEach(x => { m(box(.03, .14, .03), '#E8743B', x, .24, .26, b); m(new T.SphereGeometry(.04, 5, 4), '#1F2933', x, .32, .26, b); });
    const legs = [-.12, -.04, .04, .12].map((x, i) => { const l = m(box(.04, .04, .16), '#E8743B', x, .05, .26, b); return l; });
    g.userData.body = b; g.userData.legs = legs;
    return g;
  }
  function jellyfish(c) {
    const g = grp(0, 0, 0);
    const bell = m(new T.SphereGeometry(.5, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), W.M(c, { opacity: .72, emissive: c, own: true }), 0, 0, 0, g);
    m(new T.SphereGeometry(.22, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), W.M('#ffffff', { opacity: .5, own: true }), 0, .02, 0, g);
    const tent = [];
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, r = i ? .3 : 0, t2 = grp(Math.cos(a) * r, 0, Math.sin(a) * r); m(box(.05, .9, .05), W.M(c, { opacity: .55, own: true }), 0, -.45, 0, t2); g.add(t2); tent.push(t2); }
    g.userData.bell = bell; g.userData.tent = tent;
    return noShadow(g);
  }
  function octopus(c) {
    const g = grp(0, 0, 0);
    const head = m(new T.SphereGeometry(.4, 12, 10), c, 0, .55, 0, g); head.scale.set(1, 1.15, 1);
    [-.14, .14].forEach(x => { m(new T.SphereGeometry(.1, 8, 6), '#ffffff', x, .6, .32, g); m(new T.SphereGeometry(.05, 6, 5), '#1F2933', x, .6, .41, g); });
    const arms = [];
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, arm = grp(Math.cos(a) * .26, .22, Math.sin(a) * .26); arm.rotation.y = -a; m(box(.55, .1, .12), c, .27, 0, 0, arm); m(box(.2, .08, .1), c, .58, .04, 0, arm).rotation.z = .5; g.add(arm); arms.push(arm); }
    g.userData.head = head; g.userData.arms = arms;
    return g;
  }
  function shell(c, kind) {
    const g = grp(0, 0, 0);
    if (kind) { const s = m(new T.ConeGeometry(.1, .32, 8), c, 0, .07, 0, g); s.rotation.z = Math.PI / 2; m(new T.TorusGeometry(.07, .03, 5, 10), c, -.12, .07, 0, g).rotation.y = Math.PI / 2; }
    else { const s = m(new T.SphereGeometry(.17, 10, 5, 0, Math.PI, 0, Math.PI / 2), c, 0, 0, 0, g); s.scale.set(1, .5, 1); for (let i = 0; i < 4; i++) { const r = m(box(.025, .05, .17), '#ffffff', 0, .05, .02, g); r.rotation.y = -.7 + i * .47; } }
    return noShadow(g);
  }

  /* ---------- boats on the sea (they face +z when they move) ---------- */
  function boat(kind) {
    const g = grp(0, 0, 0), b = grp(0, 0, 0); g.add(b);
    if (kind === 'sail') {
      m(box(1.4, .6, 3.6), '#ffffff', 0, .3, 0, b); m(box(1.2, .3, 3.2), '#2A9D8F', 0, .62, 0, b);
      m(box(.7, .5, .8), '#ffffff', 0, .5, 1.9, b).rotation.y = Math.PI / 4;
      m(box(.1, 4.2, .1), '#8B5A2B', 0, 2.8, .2, b);
      const sail = new T.Shape(); sail.moveTo(0, 0); sail.lineTo(0, 3.6); sail.lineTo(-1.9, 0); sail.lineTo(0, 0);
      const sm = new T.Mesh(new T.ShapeGeometry(sail), W.M('#FFFFFF', { side: T.DoubleSide })); sm.position.set(0, .9, .2); sm.rotation.y = Math.PI / 2; b.add(sm);
      const fl = new T.Mesh(new T.ShapeGeometry(sail), W.M('#E63946', { side: T.DoubleSide })); fl.scale.set(.25, .12, 1); fl.position.set(0, 4.5, .2); fl.rotation.y = Math.PI / 2; b.add(fl);
    } else if (kind === 'fish') {
      m(box(1.8, .7, 4), '#E76F51', 0, .35, 0, b); m(box(1.6, .2, 3.8), '#ffffff', 0, .75, 0, b);
      m(box(1.3, 1.1, 1.3), '#ffffff', 0, 1.4, -.6, b); m(box(1.4, .15, 1.4), '#264653', 0, 2, -.6, b);
      m(box(1.32, .4, 1.32), W.M('#BFE6FF', { emissive: '#22445a' }), 0, 1.55, -.6, b);
      m(box(.08, 2.4, .08), '#5B3A29', 0, 1.9, 1.2, b); const arm = m(box(.06, .06, 1.8), '#5B3A29', 0, 2.8, 1.9, b); arm.rotation.x = .5;
      m(box(.9, .35, .6), '#4D96FF', 0, .95, 1.1, b);                     // a box of fish
    } else if (kind === 'speed') {                                         // a fast speedboat with a windscreen and a driver
      m(box(1.4, .5, 3.4), '#ffffff', 0, .25, 0, b); m(box(1.42, .14, 3.42), '#E63946', 0, .42, 0, b);
      const nose = m(new T.ConeGeometry(.72, 1.3, 4), '#ffffff', 0, .3, 2.3, b); nose.rotation.x = Math.PI / 2; nose.rotation.y = Math.PI / 4; nose.scale.set(1, 1, .55);
      m(box(1.1, .5, .08), W.M('#BFE6FF', { opacity: .7 }), 0, .8, .5, b).rotation.x = -.5;
      m(box(.5, .5, .5), '#1F2933', 0, .75, -.2, b); m(box(.38, .38, .38), '#D19560', 0, 1.2, -.2, b); m(box(.42, .12, .42), '#FFD166', 0, 1.42, -.2, b);
      m(box(.4, .7, .4), '#3A3A44', 0, .3, -1.85, b);
      [-.45, .45].forEach(x => m(box(.4, .4, .05), '#FF8A1F', x, .62, -1.2, b));   // life rings
    } else if (kind === 'ferry') {                                         // a small island ferry with passengers waving
      m(box(2.4, .9, 6), '#ffffff', 0, .45, 0, b); m(box(2.42, .25, 6.02), '#3D5A80', 0, .3, 0, b);
      const bow = m(new T.ConeGeometry(1.2, 1.6, 4), '#ffffff', 0, .55, 3.7, b); bow.rotation.x = Math.PI / 2; bow.rotation.y = Math.PI / 4; bow.scale.set(1, 1, .7);
      m(box(2, 1.3, 3.4), '#F1FAEE', 0, 1.55, -.4, b); m(box(2.2, .14, 3.7), '#E63946', 0, 2.27, -.4, b);
      for (let i = 0; i < 4; i++) [-1, 1].forEach(sd => m(box(.05, .5, .5), W.M('#BFE6FF', { emissive: '#22445a' }), sd * 1.01, 1.65, -1.7 + i * .85, b));
      m(new T.CylinderGeometry(.28, .32, 1.1, 10), '#FFD166', 0, 2.9, -1.4, b); m(new T.CylinderGeometry(.3, .3, .2, 10), '#1F2933', 0, 3.5, -1.4, b);
      const heads = [];
      [[-.6, 1.6], [.2, 1.9], [.7, 1.5]].forEach(([x, z], i) => { const h = grp(x, 1.05, z); m(box(.32, .4, .26), ['#E63946', '#4D96FF', '#52B788'][i], 0, .2, 0, h); m(box(.3, .3, .3), ['#F6CFA6', '#B07445', '#E6B383'][i], 0, .55, 0, h); const arm = m(box(.1, .4, .1), ['#F6CFA6', '#B07445', '#E6B383'][i], .22, .5, 0, h); h.userData.arm = arm; b.add(h); heads.push(h); });
      g.userData.people = heads;
    } else if (kind === 'kayak') {                                         // a kayak with a kid paddling
      const hull = m(new T.SphereGeometry(.5, 12, 8), '#FFC300', 0, .12, 0, b); hull.scale.set(.75, .35, 3.4);
      m(box(.5, .08, .7), '#1F2933', 0, .3, 0, b);
      m(box(.42, .5, .3), '#E63946', 0, .58, 0, b); m(box(.4, .14, .32), '#FF8A1F', 0, .7, 0, b); m(box(.34, .34, .34), '#D19560', 0, 1.02, 0, b); m(box(.38, .1, .38), '#1F1A1C', 0, 1.22, 0, b);
      const pd = grp(0, .75, .15); m(box(2.2, .06, .06), '#5B3A29', 0, 0, 0, pd); [-1.1, 1.1].forEach(x => m(box(.08, .04, .32), '#4D96FF', x, 0, 0, pd)); b.add(pd);
      g.userData.paddle = pd;
    } else if (kind === 'perahu') {                                        // a colourful Malaysian fishing perahu with a tall bow
      m(box(1.3, .55, 4.2), '#2A9D8F', 0, .28, 0, b);
      ['#E63946', '#FFD166', '#ffffff'].forEach((c, i) => m(box(1.32, .1, 4.22), c, 0, .2 + i * .14, 0, b));
      [[2.3, 1], [-2.3, -1]].forEach(([z, d]) => { const p = grp(0, .4, z); const s1 = m(box(.18, 1.6, .3), '#E63946', 0, .7, 0, p); s1.rotation.x = d * .35; m(box(.22, .3, .34), '#FFD166', 0, 1.45, d * .25, p); b.add(p); });
      for (let i = 0; i < 3; i++) m(box(.2, .2, .2), ['#E63946', '#4D96FF', '#52B788'][i], -.3 + i * .3, .65, -.8, b);
      m(box(.1, 1.6, .1), '#5B3A29', 0, 1.2, .6, b); m(box(1.2, .06, .06), '#5B3A29', 0, 1.9, .6, b);
      const net = m(box(1, .6, .02), W.M('#ffffff', { opacity: .45 }), 0, 1.55, .6, b); net.castShadow = false;
    } else if (kind === 'swan') {                                          // a swan pedal boat for the lake
      const bd = m(new T.SphereGeometry(.8, 14, 10), '#ffffff', 0, .3, 0, b); bd.scale.set(1, .55, 1.4);
      [-1, 1].forEach(sd => { const w = m(new T.SphereGeometry(.5, 10, 8), '#F1F1F1', sd * .65, .55, -.2, b); w.scale.set(.3, .5, 1.1); });
      [[0, .7, .85, .1], [0, 1.15, 1.05, .05], [0, 1.6, 1.15, -.15]].forEach(([x, y, z, r]) => m(box(.28, .5, .28), '#ffffff', x, y, z, b).rotation.x = r);
      m(box(.34, .3, .44), '#ffffff', 0, 1.9, 1.3, b); m(box(.14, .12, .3), '#FF8A1F', 0, 1.86, 1.6, b);
      [-.12, .12].forEach(x => m(box(.05, .06, .06), '#1F2933', x * 1.4, 1.98, 1.42, b));
      m(box(1, .14, .6), '#FF6FB5', 0, .72, -.2, b);
      [[-.25, '#4D96FF', '#F6CFA6'], [.25, '#FFD166', '#B07445']].forEach(([x, c, sk]) => { m(box(.3, .4, .24), c, x, 1, -.2, b); m(box(.28, .28, .28), sk, x, 1.36, -.2, b); });
    } else {                                                               // a long wooden river boat with a roof
      m(box(1.1, .5, 4.4), '#8B5A2B', 0, .25, 0, b); m(box(.9, .2, 4.2), '#A0703F', 0, .55, 0, b);
      [-.45, .45].forEach(x => [-1, .6].forEach(z => m(box(.06, 1, .06), '#5B3A29', x, 1.05, z, b)));
      m(box(1.2, .12, 2), '#2A9D8F', 0, 1.6, -.2, b);
      m(new T.ConeGeometry(.3, .6, 4), '#8B5A2B', 0, .4, 2.4, b).rotation.x = Math.PI / 2;
    }
    // a white wake behind the boat
    const big = kind === 'ferry' ? 1.6 : kind === 'kayak' || kind === 'swan' ? .55 : kind === 'speed' ? 1.2 : 1;
    const wk = m(box(1.4 * big, .03, 2.6 * (kind === 'speed' ? 1.8 : big)), W.M('#ffffff', { opacity: .55 }), 0, .02, -3.2 * big - (kind === 'speed' ? 1.2 : 0), g); wk.castShadow = false;
    g.userData.body = b; g.userData.wake = wk;
    return g;
  }
  /* ---------- road vehicles (they face +z) ---------- */
  function vehicle(kind, color) {
    const g = grp(0, 0, 0);
    const glass = W.M('#BFE6FF', { emissive: '#22445a' });
    const wheel = (x, z, r) => { const w = m(new T.CylinderGeometry(r || .32, r || .32, .26, 14), '#22262B', x, r || .32, z, g); w.rotation.z = Math.PI / 2; m(new T.CylinderGeometry((r || .32) * .5, (r || .32) * .5, .28, 10), '#C9CED3', x, r || .32, z, g).rotation.z = Math.PI / 2; };
    const lights = (w, z, y) => { [-w, w].forEach(x => { m(box(.3, .18, .05), W.M('#FFF4C2', { emissive: '#FFD166' }), x, y, z, g); m(box(.28, .16, .05), W.M('#FF6B6B', { emissive: '#7a1010' }), x, y, -z, g); }); };
    if (kind === 'bus') {                                                  // a yellow school bus
      m(box(1.8, 1.7, 5.2), '#FFC300', 0, 1.25, 0, g);
      m(box(1.82, .1, 5.22), '#1F2933', 0, .75, 0, g);
      for (let i = 0; i < 4; i++) [-1, 1].forEach(sd => m(box(.04, .6, .9), glass, sd * .91, 1.6, -1.7 + i * 1.05, g));
      m(box(1.6, .7, .04), glass, 0, 1.6, 2.61, g);
      m(box(1.4, .3, .05), '#1F2933', 0, 2.2, 2.62, g);
      [[-.8, 1.7], [.8, 1.7], [-.8, -1.7], [.8, -1.7]].forEach(([x, z]) => wheel(x, z, .38));
      lights(.6, 2.62, .8);
    } else if (kind === 'truck') {                                         // a fruit delivery truck
      m(box(1.6, 1.3, 1.5), color || '#52B788', 0, 1, 1.7, g);
      m(box(1.4, .5, .05), glass, 0, 1.35, 2.46, g);
      m(box(1.7, .3, 3.2), '#5B6770', 0, .55, -.6, g);
      [[-.5, -.8], [.5, -.8], [-.5, .1], [.5, .1], [0, -1.6]].forEach(([x, z], i) => {
        m(box(.8, .5, .7), '#A0703F', x, .95, z - .2, g);
        for (let k = 0; k < 3; k++) m(new T.SphereGeometry(.16, 8, 6), ['#E63946', '#FFD166', '#FF8A1F', '#52B788', '#9B5DE5'][i], x + (k - 1) * .22, 1.3, z - .2, g);
      });
      [[-.78, 1.6], [.78, 1.6], [-.78, -1.3], [.78, -1.3]].forEach(([x, z]) => wheel(x, z, .34));
      lights(.55, 2.46, .7);
    } else {                                                               // a small car with bumpers, mirrors and a roof
      m(box(1.5, .55, 3), color, 0, .6, 0, g);
      m(box(1.3, .5, 1.6), color, 0, 1.1, -.25, g);
      m(box(1.32, .38, 1.3), glass, 0, 1.12, -.25, g);
      m(box(1.36, .08, 1.5), '#ffffff', 0, 1.38, -.25, g);
      [1.52, -1.52].forEach(z => m(box(1.55, .22, .1), '#C9CED3', 0, .42, z, g));
      [-.8, .8].forEach(x => m(box(.18, .1, .12), color, x, 1, .55, g));
      [[-.78, .95], [.78, .95], [-.78, -.95], [.78, -.95]].forEach(([x, z]) => wheel(x, z));
      lights(.45, 1.52, .7);
    }
    return g;
  }

  /* ---------- animals of the sea, the sky and the kampung ---------- */
  function dolphin() {
    const g = grp(), b = grp(); g.add(b);
    m(box(.7, .6, 2.2), '#6E9CC4', 0, 0, 0, b);
    m(box(.56, .3, 1.9), '#DCE9F5', 0, -.22, .05, b);
    m(box(.32, .26, .55), '#6E9CC4', 0, -.08, 1.3, b);               // the beak
    m(box(.1, .55, .5), '#5A87AF', 0, .5, -.1, b).rotation.x = -.5;   // the fin
    const tail = grp(0, 0, -1.25); b.add(tail);
    m(box(.3, .3, .6), '#6E9CC4', 0, 0, -.2, tail); m(box(1.1, .08, .35), '#5A87AF', 0, 0, -.55, tail);
    [-.2, .2].forEach(x => { m(box(.1, .14, .14), '#1F2933', x * 1.6, .12, .9, b); m(box(.4, .06, .3), '#5A87AF', x * 2.2, -.25, .4, b); });
    g.userData = { body: b, tail };
    return g;
  }
  function whale() {
    const g = grp();
    m(box(3.4, 2.2, 8), '#2F4E6E', 0, 0, 0, g); m(box(2.8, .6, 6.6), '#C9D8E3', 0, -1, .4, g);
    m(box(3.6, .3, 1.6), '#2F4E6E', 0, .2, -4.6, g);
    [-1, 1].forEach(x => m(box(.25, .25, .25), '#0B1F33', x * 1.5, .3, 2.6, g));
    const spout = grp(0, 1.2, 1.5); g.add(spout);
    for (let i = 0; i < 6; i++) m(box(.35, .35, .35), W.M('#E8F6FF', { opacity: .85 }), (i % 2 ? .3 : -.3), i * .5, 0, spout);
    g.userData = { spout };
    return noShadow(g);
  }
  function fish(c) {
    const g = grp();
    m(box(.22, .4, .7), c || '#FF8A1F', 0, 0, 0, g);
    m(box(.08, .38, .3), c || '#FF8A1F', 0, 0, -.45, g);
    m(box(.24, .08, .08), '#1F2933', 0, .08, .25, g);
    return noShadow(g);
  }
  function seagull() {
    const g = grp(), b = grp(); g.add(b);
    m(box(.35, .3, .9), '#FFFFFF', 0, 0, 0, b); m(box(.25, .25, .3), '#FFFFFF', 0, .15, .5, b); m(box(.1, .08, .2), '#FFB703', 0, .12, .75, b);
    m(box(.3, .06, .3), '#9AA5AE', 0, .05, -.55, b);
    const wl = grp(-.18, .05, 0), wr = grp(.18, .05, 0); b.add(wl, wr);
    m(box(1.1, .05, .4), '#E3E8EC', -.55, 0, 0, wl); m(box(.4, .05, .35), '#4A5A63', -1.2, 0, 0, wl);
    m(box(1.1, .05, .4), '#E3E8EC', .55, 0, 0, wr); m(box(.4, .05, .35), '#4A5A63', 1.2, 0, 0, wr);
    g.userData = { wl, wr };
    return noShadow(g);
  }
  function chicken(c) {
    const g = grp(), b = grp(); g.add(b);
    m(box(.45, .4, .55), c || '#FFFFFF', 0, .45, 0, b); m(box(.3, .32, .3), c || '#FFFFFF', 0, .78, .22, b);
    m(box(.08, .14, .16), '#E63946', 0, .98, .22, b); m(box(.1, .08, .12), '#FFB703', 0, .78, .42, b);
    m(box(.3, .25, .12), c === '#8B5A2B' ? '#3A2414' : '#D9D9D9', 0, .55, -.3, b);
    [-.1, .1].forEach(x => m(box(.05, .25, .05), '#FFB703', x, .12, 0, g));
    g.userData = { body: b };
    return g;
  }
  function buffalo() {
    const g = grp();
    m(box(1.3, 1.1, 2.4), '#4A4F57', 0, 1.25, 0, g); m(box(.8, .8, .8), '#4A4F57', 0, 1.45, 1.5, g); m(box(.6, .35, .2), '#6B7079', 0, 1.25, 1.95, g);
    [-1, 1].forEach(x => { const h = m(box(.9, .14, .14), '#E9E2D0', x * .6, 1.85, 1.4, g); h.rotation.z = x * -.35; m(box(.12, .14, .12), '#1F2933', x * .3, 1.6, 1.9, g); });
    [[-.45, .8], [.45, .8], [-.45, -.8], [.45, -.8]].forEach(([x, z]) => m(box(.28, .75, .28), '#3D4148', x, .37, z, g));
    m(box(.1, .6, .1), '#3D4148', 0, 1.2, -1.25, g);
    return g;
  }
  function rabbit(c) {
    const g = grp(), b = grp(); g.add(b);
    m(box(.4, .35, .55), c || '#F1EDE4', 0, .25, 0, b); m(box(.3, .3, .3), c || '#F1EDE4', 0, .48, .28, b);
    [-.08, .08].forEach(x => m(box(.07, .35, .1), c || '#F1EDE4', x, .78, .25, b)); m(box(.14, .14, .1), '#FFFFFF', 0, .3, -.3, b);
    m(box(.32, .06, .06), '#1F2933', 0, .52, .44, b);
    g.userData = { body: b };
    return g;
  }
  /* festival decorations */
  function lantern(c) {
    const g = grp();
    m(new T.SphereGeometry(.42, 12, 10), W.M(c || '#E63946', { emissive: c === '#FFD166' ? '#7a5c00' : '#6b0d14' }), 0, 0, 0, g).scale.y = .85;
    m(box(.5, .1, .5), '#FFD166', 0, .38, 0, g); m(box(.5, .1, .5), '#FFD166', 0, -.38, 0, g);
    [0, 1, 2].forEach(i => m(box(.04, .35, .04), '#FFD166', (i - 1) * .1, -.6, 0, g));
    return noShadow(g);
  }
  function pelita() {             // Hari Raya oil lamp on a bamboo post
    const g = grp();
    m(box(.12, 1.4, .12), '#C9A86A', 0, .7, 0, g); m(box(.26, .2, .26), '#8B5A2B', 0, 1.45, 0, g);
    m(box(.1, .22, .1), W.M('#FFB703', { emissive: '#FF8A1F' }), 0, 1.66, 0, g);
    return noShadow(g);
  }
  function ketupat() {
    const g = grp(); const k = m(box(.36, .36, .36), '#6AB04C', 0, 0, 0, g); k.rotation.set(.6, .6, 0);
    m(box(.04, .5, .04), '#C9A86A', 0, .4, 0, g);
    return noShadow(g);
  }
  function diya() {               // Deepavali clay lamp
    const g = grp();
    m(new T.CylinderGeometry(.2, .12, .12, 10), '#C0602B', 0, .06, 0, g);
    m(box(.07, .16, .07), W.M('#FFD166', { emissive: '#FF8A1F' }), .1, .2, 0, g);
    return noShadow(g);
  }
  function xmasTree(s) {
    const g = grp();
    m(box(.4, .8, .4), '#8B5A2B', 0, .4, 0, g);
    [[2.4, 1.6, .9], [1.9, 1.4, 2.1], [1.3, 1.2, 3.2]].forEach(([w, h, y]) => m(new T.ConeGeometry(w, h, 8), '#2D8A4E', 0, y + h / 2 - .2, 0, g));
    const balls = ['#E63946', '#FFD166', '#4D96FF', '#FF6FB5'];
    for (let i = 0; i < 16; i++) { const a = i * 2.2, y = 1 + (i % 6) * .48, r = 2 - (y - 1) * .55; m(new T.SphereGeometry(.13, 8, 6), W.M(balls[i % 4], { emissive: balls[i % 4] }), Math.cos(a) * r * .8, y, Math.sin(a) * r * .8, g); }
    m(new T.OctahedronGeometry(.4), W.M('#FFD166', { emissive: '#FFB703' }), 0, 4.5, 0, g);
    g.scale.setScalar(s || 1);
    return g;
  }
  function present(c) {
    const g = grp(); m(box(.6, .5, .6), c || '#E63946', 0, .25, 0, g); m(box(.64, .1, .14), '#FFD166', 0, .25, 0, g); m(box(.14, .54, .64), '#FFD166', 0, .25, 0, g);
    return g;
  }
  function paddy() {              // Gawai: bundles of rice stalks
    const g = grp();
    for (let i = 0; i < 7; i++) { const st = m(box(.05, 1.1, .05), '#D9B44A', Math.cos(i) * .12, .55, Math.sin(i) * .12, g); st.rotation.z = (i - 3) * .07; }
    m(box(.3, .12, .3), '#8B5A2B', 0, .35, 0, g); m(box(.18, .3, .18), '#E9C46A', 0, 1.15, 0, g);
    return noShadow(g);
  }

  function flagMY(s) {            // the Malaysian flag, Jalur Gemilang, made of blocks
    const g = grp(), f = grp(0, 0, 0); g.add(f);
    m(box(.08, 3.2, .08), '#D9D9D9', 0, 1.6, 0, g);
    const H = .1;
    for (let i = 0; i < 7; i++) m(box(1.6, H, .03), i % 2 ? '#FFFFFF' : '#CC0001', .84, 3.1 - i * H - H / 2, 0, f);
    m(box(.8, H * 4, .04), '#010066', .44, 3.1 - H * 2, 0, f);
    m(new T.CylinderGeometry(.13, .13, .05, 12), '#FFCC00', .32, 3.1 - H * 2, .01, f).rotation.x = Math.PI / 2;
    m(new T.CylinderGeometry(.11, .11, .06, 12), '#010066', .37, 3.1 - H * 2, .015, f).rotation.x = Math.PI / 2;
    m(new T.OctahedronGeometry(.09), '#FFCC00', .58, 3.1 - H * 2, .02, f);
    g.userData.cloth = f; g.scale.setScalar(s || 1);
    return noShadow(g);
  }
  function lionDance() {          // a lion dance costume with two dancers' legs
    const g = grp(), head = grp(0, 1.2, .9), body = grp(0, 1, -.4); g.add(head, body);
    m(box(1.1, .9, .9), '#E63946', 0, 0, 0, head); m(box(1.15, .2, .95), '#FFD166', 0, .5, 0, head);
    m(box(1.12, .25, .2), '#FFD166', 0, -.25, .45, head);
    [-.28, .28].forEach(x => { m(box(.26, .26, .1), '#FFFFFF', x, .15, .46, head); m(box(.12, .12, .1), '#1F2933', x, .15, .5, head); });
    m(box(.2, .18, .5), '#FFD166', 0, .62, .1, head);   // the horn
    m(box(1, .6, 1.8), '#E63946', 0, 0, 0, body); m(box(1.02, .15, 1.8), '#FFD166', 0, .3, 0, body);
    for (let i = 0; i < 6; i++) m(box(.12, .25, .12), '#FFFFFF', (i % 2 ? .48 : -.48), -.35, -.8 + i * .3, body);
    const legs = [[-.25, .9], [.25, .9], [-.25, -.9], [.25, -.9]].map(([x, z]) => { const l = m(box(.22, .8, .22), '#FFD166', x, .4, z, g); return l; });
    g.userData = { head, body, legs };
    return g;
  }
  function orangeTree() {         // a mandarin orange plant in a pot
    const g = grp();
    m(new T.CylinderGeometry(.6, .45, .6, 10), '#C0392B', 0, .3, 0, g); m(new T.CylinderGeometry(.62, .62, .1, 10), '#FFD166', 0, .6, 0, g);
    m(new T.SphereGeometry(.9, 10, 8), '#2D8A4E', 0, 1.5, 0, g);
    for (let i = 0; i < 12; i++) { const a = i * 2.4, y = 1.1 + (i % 4) * .25, r = .85; m(new T.SphereGeometry(.13, 8, 6), '#FF8A1F', Math.cos(a) * r * .9, y, Math.sin(a) * r * .9, g); }
    return g;
  }
  let kolamTex = null;
  function kolam(r) {             // a colourful rangoli / kolam pattern on the ground
    if (!kolamTex) {
      const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), C = 256;
      const ring = (rad, n, col, size) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; x.fillStyle = col; x.beginPath(); x.ellipse(C + Math.cos(a) * rad, C + Math.sin(a) * rad, size, size * .55, a, 0, 7); x.fill(); } };
      x.fillStyle = '#FFF4E0'; x.beginPath(); x.arc(C, C, 250, 0, 7); x.fill();
      x.fillStyle = '#FF5DA2'; x.beginPath(); x.arc(C, C, 236, 0, 7); x.fill();
      x.fillStyle = '#FFB703'; x.beginPath(); x.arc(C, C, 200, 0, 7); x.fill();
      ring(200, 16, '#FF5DA2', 30); ring(165, 12, '#7B2CBF', 34); x.fillStyle = '#4CC9F0'; x.beginPath(); x.arc(C, C, 120, 0, 7); x.fill();
      ring(110, 8, '#FFFFFF', 34); ring(70, 8, '#FF8A1F', 26); x.fillStyle = '#E63946'; x.beginPath(); x.arc(C, C, 40, 0, 7); x.fill();
      x.fillStyle = '#FFD166'; x.beginPath(); x.arc(C, C, 20, 0, 7); x.fill();
      kolamTex = new T.CanvasTexture(c);
    }
    const mm = new T.Mesh(new T.CircleGeometry(r || 3, 48), new T.MeshBasicMaterial({ map: kolamTex, transparent: true }));
    mm.rotation.x = -Math.PI / 2; mm.position.y = .06;
    return mm;
  }
  function ranyai() {             // Gawai: a decorated pole for the harvest festival
    const g = grp();
    m(box(.25, 5, .25), '#8B5A2B', 0, 2.5, 0, g);
    for (let i = 0; i < 4; i++) { const y = 2 + i * .8, bar = m(box(2.4 - i * .4, .1, .1), '#C9A86A', 0, y, 0, g); bar.rotation.y = i * .8;
      [-1, 1].forEach(sd => { const hx = Math.cos(i * .8) * sd * (1.1 - i * .2), hz2 = -Math.sin(i * .8) * sd * (1.1 - i * .2); m(box(.18, .5, .18), ['#E63946', '#FFD166', '#2D9B4E', '#4D96FF'][i], hx, y - .35, hz2, g); }); }
    m(new T.ConeGeometry(.5, .8, 6), '#E9C46A', 0, 5.3, 0, g);
    return g;
  }
  window.PLACES = { netMat, refChair, bleacher, waterStation, lifeguard, bunting, surfboard, towel, beachBall, lounger, flagMY, lionDance, orangeTree, kolam, ranyai, dolphin, whale, fish, seagull, chicken, buffalo, rabbit, lantern, pelita, ketupat, diya, xmasTree, present, paddy, boat, vehicle, hill, bigTree, mushroom, signPost, umbrella, volleyNet, sandCastle, crab, starfish, hermitCrab, jellyfish, octopus, shell, kinabalu, turtle, turtleStatue, trishaw, shophouses, penangHill, longBridge, twinTowers, tvTower, skyline, monorail, foodStall };
})();
