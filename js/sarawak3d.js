/* =========================================================
   Healthy Hero Adventure - SARAWAK PIECES and GAME ZONES
   Block-style models of things from Sarawak, Malaysia:
   rumah panjang (longhouse), kenyalang (rhinoceros hornbill),
   the Kuching cat statue, Sungai Sarawak with a tambang boat,
   Gunung Santubong, pua kumbu cloth, orang utan, the sape.
   Plus the themed places for the map: running stadium,
   sugar lab and school canteen.
   ========================================================= */
(function () {
  'use strict';
  const W = window.W3, T = W.T, { mesh, group, M, box } = W;

  /* ---------- pua kumbu: the woven Iban cloth (red, black, cream) ---------- */
  let puaTex = null;
  function puaKumbu() {
    if (puaTex) return puaTex;
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = '#7A1F1F'; x.fillRect(0, 0, 128, 128);
    const diamond = (cx, cy, r, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(cx, cy - r); x.lineTo(cx + r, cy); x.lineTo(cx, cy + r); x.lineTo(cx - r, cy); x.closePath(); x.fill(); };
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const cx = 32 + i * 64, cy = 32 + j * 64;
      diamond(cx, cy, 30, '#F3E3C3'); diamond(cx, cy, 22, '#1F1414'); diamond(cx, cy, 14, '#C0392B'); diamond(cx, cy, 6, '#F3E3C3');
      x.fillStyle = '#F3E3C3';
      [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([a, b]) => x.fillRect(cx + a * 30 - 2, cy + b * 30 - 2, 4, 4));
    }
    x.strokeStyle = '#1F1414'; x.lineWidth = 3; [0, 64, 128].forEach(v => { x.beginPath(); x.moveTo(0, v); x.lineTo(128, v); x.stroke(); });
    puaTex = new T.CanvasTexture(c); puaTex.colorSpace = T.SRGBColorSpace; puaTex.wrapS = puaTex.wrapT = T.RepeatWrapping;
    puaTex.magFilter = T.NearestFilter;
    return puaTex;
  }
  function puaMat(rx, ry) {
    const t = puaKumbu().clone(); t.needsUpdate = true; t.repeat.set(rx || 1, ry || 1); t.userData.temp = true;
    return new T.MeshStandardMaterial({ map: t, roughness: .8 });
  }
  /* a pua kumbu banner on a pole */
  function banner(x, z, h) {
    const g = group(x, 0, z); h = h || 3;
    mesh(box(.12, h, .12), '#5C3A21', 0, h / 2, 0, g);
    mesh(new T.BoxGeometry(.9, 1.4, .04), puaMat(1, 1.5), .5, h - .8, 0, g);
    return g;
  }

  /* ---------- rumah panjang: a long wooden house on stilts, many doors in a row ---------- */
  function longhouse(x, z, rooms, ry) {
    rooms = rooms || 5;
    const g = group(x, 0, z), L = rooms * 2.2;
    for (let i = 0; i <= rooms; i++) [-1.4, 1.4].forEach(b => mesh(box(.22, 1.6, .22), '#5C3A21', -L / 2 + i * L / rooms, .8, b, g));
    mesh(new T.BoxGeometry(L + .6, .16, 3.4), '#8B5A2B', 0, 1.66, 0, g);                       // floor
    mesh(new T.BoxGeometry(L + .6, .1, 1.6), '#B07B4F', 0, 1.62, 2.4, g);                        // ruai / open verandah
    for (let i = 0; i <= rooms * 2; i++) mesh(box(.08, .5, .08), '#6B4226', -L / 2 - .2 + i * (L + .4) / (rooms * 2), 1.95, 3.15, g);
    mesh(new T.BoxGeometry(L + .6, .08, .08), '#6B4226', 0, 2.2, 3.15, g);
    mesh(new T.BoxGeometry(L, 1.6, 2.2), '#C9A36A', 0, 2.55, -.5, g);                             // the rooms
    for (let i = 0; i < rooms; i++) {
      const dx = -L / 2 + 1.1 + i * 2.2;
      mesh(new T.BoxGeometry(.6, 1.1, .06), '#6B4226', dx - .3, 2.3, .62, g);
      mesh(new T.BoxGeometry(.5, .45, .06), '#2E1F14', dx + .45, 2.7, .62, g);
      if (i % 2 === 0) mesh(new T.BoxGeometry(.8, .5, .03), puaMat(.8, .5), dx + .45, 2.05, .66, g);
    }
    // the long roof
    const rg = new T.CylinderGeometry(2.2, 2.2, L + 1.2, 3); rg.rotateZ(Math.PI / 2);
    const roof = mesh(rg, '#6E4B2A', 0, 3.75, -.2, g); roof.scale.set(1, .55, 1.15); roof.rotation.x = Math.PI;
    mesh(new T.BoxGeometry(L + 1.3, .12, .3), '#3E2A17', 0, 4.55, -.2, g);
    // tangga: a notched log ladder
    const lad = mesh(box(.35, 2.3, .35), '#7A4A2A', -L / 2 + .6, .85, 3.3, g); lad.rotation.x = -.5;
    for (let i = 0; i < 5; i++) mesh(box(.42, .06, .12), '#5C3A21', -L / 2 + .6, .2 + i * .33, 3.75 - i * .18, g);
    // hornbill carving on the roof end
    const hb = kenyalang(false); hb.scale.setScalar(.55); hb.position.set(L / 2 + .6, 4.6, -.2); hb.rotation.y = Math.PI / 2; g.add(hb);
    g.rotation.y = ry || 0;
    return g;
  }

  /* ---------- kenyalang: rhinoceros hornbill, the bird of Sarawak ---------- */
  function kenyalang(fly) {
    const g = new T.Group();
    const body = group(0, 0, 0, g);
    mesh(box(.5, .45, .9), '#1B1B1F', 0, 0, 0, body);
    mesh(box(.5, .2, .5), '#F4F1E8', 0, -.12, -.55, body);                                   // white tail
    const head = group(0, .25, .55, body);
    mesh(box(.34, .34, .34), '#1B1B1F', 0, 0, 0, head);
    [-1, 1].forEach(s => mesh(box(.02, .08, .08), '#ffffff', s * .18, .05, .06, head));
    mesh(box(.16, .14, .55), '#F6C445', 0, -.04, .42, head);                                  // beak
    mesh(box(.14, .08, .4), '#E8452C', 0, .02, .66, head);                                    // casque tip
    const casque = mesh(box(.18, .16, .4), '#E8452C', 0, .2, .3, head); casque.rotation.x = .25; // the big red-orange casque
    mesh(box(.12, .08, .2), '#F6C445', 0, .3, .2, head);
    const wings = [-1, 1].map(s => {
      const w = group(s * .25, .1, 0, body);
      mesh(box(.9, .08, .6), '#1B1B1F', s * .45, 0, 0, w);
      mesh(box(.3, .085, .6), '#F4F1E8', s * .75, 0, -.02, w);
      return w;
    });
    g.traverse(n => { if (n.isMesh) n.castShadow = true; });
    g.userData = { wings, body };
    if (fly) W.onTick((dt, t) => { const a = Math.sin(t * 7 + g.id) * .6; wings[0].rotation.z = a; wings[1].rotation.z = -a; });
    return g;
  }
  /* hornbills flying in a big circle over the map */
  function hornbillFlock(cx, cz, r, y, n) {
    const g = group(cx, 0, cz, W.world);
    for (let i = 0; i < (n || 3); i++) {
      const b = kenyalang(true); g.add(b);
      const ph = i / (n || 3) * Math.PI * 2, rr = r * (.8 + i * .12), sp = .18 + i * .03;
      W.onTick((dt, t) => {
        const a = t * sp + ph;
        b.position.set(Math.cos(a) * rr, y + Math.sin(t * .9 + i) * .8, Math.sin(a) * rr);
        b.rotation.y = -a; b.rotation.z = .25;
      });
    }
    return g;
  }

  /* ---------- the Kuching cat statue (Kuching = "cat" in Malay) ---------- */
  function catStatue(x, z, s) {
    const g = group(x, 0, z);
    mesh(box(2.4, .8, 2.4), '#D6D3CE', 0, .4, 0, g);
    mesh(box(2.0, .2, 2.0), '#BFBAB2', 0, .9, 0, g);
    const cat = group(0, 1, 0, g);
    mesh(box(.9, 1.3, .9), '#F4F1E8', 0, .65, 0, cat);                     // sitting body
    mesh(box(.85, .75, .75), '#F4F1E8', 0, 1.65, .05, cat);                // head
    [-1, 1].forEach(sx => { const e = mesh(new T.ConeGeometry(.18, .35, 4), '#F4F1E8', sx * .27, 2.15, .05, cat); e.rotation.y = Math.PI / 4; });
    [-1, 1].forEach(sx => mesh(box(.12, .14, .04), '#2E211B', sx * .2, 1.72, .44, cat));
    mesh(box(.12, .08, .04), '#FF8FA3', 0, 1.56, .44, cat);
    [-1, 1].forEach(sx => [1.52, 1.47].forEach(y => mesh(box(.3, .02, .02), '#9CA3AF', sx * .32, y, .44, cat)));
    mesh(box(.22, .5, .22), '#F4F1E8', .45, .25, .3, cat);
    const tail = mesh(box(.16, .16, .8), '#F4F1E8', -.4, .2, -.5, cat); tail.rotation.y = .5;
    mesh(box(.5, .12, .04), '#E63946', 0, 1.2, .46, cat);                  // collar
    mesh(box(.12, .12, .05), '#FFD166', 0, 1.1, .48, cat);
    g.scale.setScalar(s || 1);
    return g;
  }

  /* ---------- Sungai Sarawak: a river strip with a tambang boat ---------- */
  function river(points, w) {
    const g = new T.Group(), mat = M('#3FA7D6', { emissive: '#0b3a55' });
    for (let i = 0; i < points.length - 1; i++) {
      const [x1, z1] = points[i], [x2, z2] = points[i + 1], len = Math.hypot(x2 - x1, z2 - z1);
      const s = mesh(new T.BoxGeometry(w, .1, len + w * .3), mat, (x1 + x2) / 2, .02, (z1 + z2) / 2, g);
      s.rotation.y = Math.atan2(x2 - x1, z2 - z1); s.castShadow = false;
      // little white ripples
      for (let k = 0; k < 3; k++) {
        const q = (k + .5) / 3, rp = mesh(box(.5, .02, .08), M('#DFF3FF', { opacity: .7 }), x1 + (x2 - x1) * q + (k - 1) * .6, .09, z1 + (z2 - z1) * q, g);
        rp.rotation.y = s.rotation.y; rp.castShadow = false;
      }
    }
    return g;
  }
  function tambang(x, z, ry) {
    const g = group(x, .05, z);
    mesh(new T.BoxGeometry(1.1, .35, 3), '#8B5A2B', 0, .18, 0, g);
    mesh(new T.BoxGeometry(.9, .1, 2.6), '#C9A36A', 0, .38, 0, g);
    [-1.6, 1.6].forEach(b => { const p = mesh(box(.5, .3, .4), '#8B5A2B', 0, .3, b, g); p.rotation.x = b > 0 ? -.4 : .4; });
    mesh(new T.BoxGeometry(1.0, .08, 1.4), '#E63946', 0, 1.15, -.2, g);   // small roof
    [[-.45, -.85], [.45, -.85], [-.45, .45], [.45, .45]].forEach(([a, b]) => mesh(box(.06, .75, .06), '#5C3A21', a, .78, b, g));
    g.rotation.y = ry || 0;
    const y0 = g.position.y;
    W.onTick((dt, t) => { g.position.y = y0 + Math.sin(t * 1.6) * .05; g.rotation.z = Math.sin(t * 1.3) * .04; });
    return g;
  }
  function bridge(x, z, len, ry) {
    const g = group(x, 0, z);
    mesh(new T.BoxGeometry(2.4, .2, len), '#A47148', 0, .45, 0, g);
    [-1.15, 1.15].forEach(a => {
      mesh(new T.BoxGeometry(.1, .1, len), '#6B4226', a, 1.05, 0, g);
      for (let i = 0; i <= 6; i++) mesh(box(.1, .6, .1), '#6B4226', a, .75, -len / 2 + i * len / 6, g);
    });
    g.rotation.y = ry || 0;
    return g;
  }

  /* ---------- Gunung Santubong: the big mountain far away ---------- */
  function santubong(x, z, s) {
    const g = group(x, 0, z);
    const cols = ['#3E7D4F', '#4C8F5C', '#5DA36B', '#6DB879'];
    [[0, 0, 22, 6], [2, 6, 17, 6], [3, 12, 12, 6], [3.5, 18, 7, 5], [3.8, 23, 3.5, 3]].forEach(([dx, y, r, h], i) => mesh(box(r * 2, h, r * 1.4), cols[i % 4], dx, y + h / 2, 0, g));
    [[-14, 0, 10, 5], [16, 0, 9, 4]].forEach(([dx, y, r, h]) => mesh(box(r * 2, h, r * 1.2), '#4C8F5C', dx, y + h / 2, 2, g));
    g.scale.setScalar(s || 1);
    g.traverse(n => { if (n.isMesh) { n.castShadow = false; n.receiveShadow = false; } });
    return g;
  }

  /* ---------- orang utan (Semenggoh) ---------- */
  function orangutan(x, z, s) {
    const g = group(x, 0, z);
    const C = '#C4561A', F = '#E8A87C';
    mesh(box(.8, .9, .55), C, 0, 1.05, 0, g);
    const head = group(0, 1.75, .05, g);
    mesh(box(.6, .55, .5), C, 0, 0, 0, head);
    mesh(box(.45, .35, .06), F, 0, -.02, .26, head);
    [-1, 1].forEach(sx => mesh(box(.07, .07, .03), '#1B1B1F', sx * .1, .05, .3, head));
    mesh(box(.14, .04, .03), '#7A3A12', 0, -.12, .3, head);
    const arms = [-1, 1].map(sx => { const a = group(sx * .5, 1.45, 0, g); mesh(box(.24, 1.2, .24), C, 0, -.55, 0, a); return a; });
    [-1, 1].forEach(sx => mesh(box(.28, .6, .28), C, sx * .22, .3, 0, g));
    g.scale.setScalar(s || 1);
    W.onTick((dt, t) => { arms[0].rotation.z = -.3 + Math.sin(t * 2) * .5; arms[1].rotation.z = .3 - Math.sin(t * 2 + 1) * .2; head.rotation.y = Math.sin(t * .7) * .4; });
    return g;
  }

  /* ---------- sape: the Orang Ulu lute ---------- */
  function sape(x, z, ry) {
    const g = group(x, 0, z);
    mesh(box(.12, 1.6, .1), '#5C3A21', 0, .8, 0, g);
    const b = mesh(box(.5, 1.1, .16), '#F3E3C3', 0, .55, .02, g);
    for (let i = 0; i < 4; i++) mesh(box(.42, .06, .02), i % 2 ? '#C0392B' : '#1F1414', 0, .3 + i * .2, .11, g);
    mesh(box(.02, 1.5, .02), '#ffffff', -.05, .85, .1, g); mesh(box(.02, 1.5, .02), '#ffffff', .05, .85, .1, g);
    g.rotation.set(-.15, ry || 0, .1);
    return g;
  }

  /* ======================================================
     THEMED GAME PLACES for the big map
     ====================================================== */
  /* Hero Run: a small running stadium with a track, hurdles and a finish arch */
  /* Hero Run stadium: an oval running track, a covered grandstand with a roof, a scoreboard and floodlights.
     Local +z faces the middle of the island (where Sihat walks in). */
  function stadium(x, z, ry) {
    const g = group(x, 0, z);
    const SX = 1.3;                                                   // oval = circle stretched along x
    const base = mesh(new T.CylinderGeometry(7.4, 7.4, .06, 48), '#C9B79C', 0, .03, 0, g); base.scale.x = SX; base.castShadow = false;
    const track = mesh(new T.CylinderGeometry(6.2, 6.2, .08, 48), '#D9534F', 0, .06, 0, g); track.scale.x = SX; track.castShadow = false;
    const field = mesh(new T.CylinderGeometry(4.1, 4.1, .1, 48), [M('#5DBB52'), W.studMat('#5DBB52', 8, 8), M('#5DBB52')], 0, .07, 0, g); field.scale.x = SX; field.castShadow = false;
    for (let i = 1; i < 4; i++) { const ln = mesh(new T.TorusGeometry(4.1 + i * .52, .03, 4, 64), '#ffffff', 0, .11, 0, g); ln.rotation.x = Math.PI / 2; ln.scale.x = SX; ln.castShadow = false; }
    // field markings: a white centre circle and a football goal at each end
    const cc = mesh(new T.TorusGeometry(1.1, .04, 4, 32), '#ffffff', 0, .13, 0, g); cc.rotation.x = Math.PI / 2; cc.castShadow = false;
    mesh(box(.06, .02, 8.2), '#ffffff', 0, .13, 0, g).rotation.y = Math.PI / 2;
    [-4.6, 4.6].forEach(gx => { const gl = group(gx, 0, 0, g); [-.9, .9].forEach(gz => mesh(box(.08, 1, .08), '#ffffff', 0, .5, gz, gl)); mesh(box(.08, .08, 1.9), '#ffffff', 0, 1, 0, gl); });
    // finish line arch on the near side
    const arch = group(0, 0, 5.4, g);
    [-1.7, 1.7].forEach(a => mesh(box(.3, 2.8, .3), '#ffffff', a, 1.4, 0, arch));
    mesh(box(3.8, .55, .3), '#1F2933', 0, 2.95, 0, arch);
    for (let i = 0; i < 8; i++) mesh(box(.475, .26, .32), i % 2 ? '#ffffff' : '#1F2933', -1.66 + i * .475, 2.55, 0, arch);
    mesh(box(2.2, .05, .4), '#ffffff', 0, .12, 0, arch);
    // hurdles on the track
    [[-7.2, 1.5, 0], [7.2, -1.5, 0], [-3, -5.2, 1], [3, -5.2, 1]].forEach(([a, b, turn]) => {
      const h = group(a, 0, b, g); h.rotation.y = turn ? Math.PI / 2 : 0;
      [-.6, .6].forEach(s2 => mesh(box(.08, .7, .08), '#ffffff', 0, .35, s2, h));
      mesh(box(.1, .14, 1.3), '#FFD166', 0, .65, 0, h);
    });
    // the grandstand on the far side: steps of seats, a back wall, posts and a sloping roof
    const gs = group(10.6, 0, 0, g); gs.rotation.y = -Math.PI / 2;      // along the left side, facing the track
    const L = 12;
    for (let r = 0; r < 4; r++) {
      mesh(box(L, .5, .9), '#B8C4CC', 0, .25 + r * .5, -r * .9, gs);                                  // concrete step
      for (let k = 0; k < 14; k++) {                                                                // a row of coloured seats
        const sx = -L / 2 + .55 + k * ((L - 1.1) / 13);
        mesh(box(.55, .22, .45), ['#4D96FF', '#FFD166', '#E63946', '#52B788'][(r + (k > 6 ? 1 : 0)) % 4], sx, .62 + r * .5, -r * .9 + .12, gs);
      }
    }
    mesh(box(L + .4, 3.6, .3), '#8A99A6', 0, 1.8, -3.5, gs);                                            // back wall
    [-L / 2 - .1, L / 2 + .1].forEach(sx => mesh(box(.3, 2.6, 3.6), '#8A99A6', sx, 1.3, -1.7, gs));     // side walls
    [-5.5, -1.8, 1.8, 5.5].forEach(sx => mesh(box(.22, 4.2, .22), '#ffffff', sx, 2.1, -1.2, gs));          // roof posts
    const roof = mesh(box(L + 1.4, .25, 3.4), '#2A9D8F', 0, 4.4, -2.3, gs); roof.rotation.x = -.14;      // the roof (bumbung)
    const trim = mesh(box(L + 1.5, .4, .14), '#FFD166', 0, 4.15, -.6, gs); trim.rotation.x = -.14;
    // little fans in the stand
    const fans = [];
    for (let k = 0; k < 9; k++) { const f = mesh(box(.32, .5, .3), ['#FF8A1F', '#9B5DE5', '#F6CFA6', '#4D96FF'][k % 4], -5 + k * 1.25, 1.1 + (k % 3) * .5, -(k % 3) * .9 + .1, gs); fans.push(f); }
    W.onTick((dt, tm) => fans.forEach((f, i) => { f.position.y = 1.1 + (i % 3) * .5 + Math.max(0, Math.sin(tm * 5 + i)) * .18; }));
    // scoreboard on the left end, floodlights at the corners
    const sb = group(0, 0, -8.4, g);
    [-1.4, 1.4].forEach(a => mesh(box(.2, 3, .2), '#5B6770', a, 1.5, 0, sb));
    mesh(box(3.6, 1.7, .25), '#1F2933', 0, 3.6, 0, sb);
    mesh(box(1.2, .7, .05), W.M('#FFD166', { emissive: '#7a5a00' }), -.8, 3.6, .14, sb);
    mesh(box(1.2, .7, .05), W.M('#52B788', { emissive: '#0d4a2a' }), .8, 3.6, .14, sb);
    [[-9.8, 6.4], [-9.8, -6.4], [9.4, 7.4], [9.4, -7.4]].forEach(([a, b]) => {
      const fl = group(a, 0, b, g);
      mesh(new T.CylinderGeometry(.1, .14, 6, 8), '#8A99A6', 0, 3, 0, fl);
      mesh(box(1.3, .7, .3), '#1F2933', 0, 6.2, 0, fl);
      mesh(box(1.1, .5, .05), W.M('#FFF7D6', { emissive: '#bba86a' }), 0, 6.2, .17, fl).rotation.y = 0;
    });
    // flags along the top of the stand
    for (let k = 0; k < 5; k++) mesh(box(.5, .32, .04), ['#E63946', '#FFD166', '#4D96FF', '#52B788', '#9B5DE5'][k], -5 + k * 2.5, 5.2, -3.7, gs);
    g.rotation.y = ry || 0;
    return g;
  }
  /* Sugar Detective: a sugar lab - giant sugar cubes, a drink cup and a magnifying glass */
  function sugarLab(x, z, ry) {
    const g = group(x, 0, z);
    mesh(new T.BoxGeometry(5, 3, 3.6), '#F6F1FF', 0, 1.5, -.6, g);
    mesh(new T.BoxGeometry(5.4, .4, 4), '#9B5DE5', 0, 3.2, -.6, g);
    mesh(new T.BoxGeometry(1.2, 2, .1), '#6A4C93', 0, 1, 1.25, g);
    [-1.7, 1.7].forEach(a => mesh(new T.BoxGeometry(1, .8, .1), '#BDE6FF', a, 1.9, 1.25, g));
    // giant sugar cubes
    [[-3.4, .7, 1.8, 1.4], [-2.7, 1.9, 1.6, 1], [3.3, .6, 1.9, 1.2]].forEach(([a, y, b, s]) => { const c = mesh(box(s, s, s), '#ffffff', a, y, b, g); c.rotation.y = a; });
    // a tall drink cup with a straw
    const cup = group(2.9, 0, 3, g);
    mesh(new T.CylinderGeometry(.55, .42, 1.6, 10), '#FF8FC7', 0, .8, 0, cup);
    mesh(new T.CylinderGeometry(.58, .58, .12, 10), '#ffffff', 0, 1.65, 0, cup);
    const st = mesh(box(.08, 1, .08), '#E63946', .15, 2.1, 0, cup); st.rotation.z = -.2;
    // magnifying glass sign on the roof
    const mg = group(0, 4.4, -.2, g);
    const ringM = mesh(new T.TorusGeometry(.7, .14, 6, 16), '#264653', 0, 0, 0, mg);
    mesh(new T.CircleGeometry(.66, 16), M('#BDE6FF', { opacity: .6 }), 0, 0, 0, mg);
    const hd = mesh(box(.2, 1, .2), '#6B4226', .75, -.75, 0, mg); hd.rotation.z = .8;
    W.onTick((dt, t) => { mg.rotation.y = Math.sin(t * .8) * .5; });
    g.rotation.y = ry || 0;
    return g;
  }
  /* Canteen Challenge: a school (sekolah) with a flag pole and a canteen */
  function school(x, z, ry) {
    const g = group(x, 0, z);
    mesh(new T.BoxGeometry(7, 2.2, 2.6), '#F7E7B4', 0, 1.1, -1, g);
    mesh(new T.BoxGeometry(7, 2.2, 2.6), '#F7E7B4', 0, 3.3, -1, g);
    mesh(new T.BoxGeometry(7.4, .3, 3), '#2A6FBF', 0, 4.55, -1, g);
    for (let f = 0; f < 2; f++) for (let i = 0; i < 5; i++) mesh(new T.BoxGeometry(.8, .8, .06), '#BDE6FF', -2.8 + i * 1.4, 1.3 + f * 2.2, .32, g);
    mesh(new T.BoxGeometry(7.2, .12, .5), '#2A6FBF', 0, 2.25, .5, g);
    // canteen roof on poles
    const cn = group(0, 0, 2.2, g);
    [[-2, -.8], [2, -.8], [-2, .8], [2, .8]].forEach(([a, b]) => mesh(box(.15, 2, .15), '#6B4226', a, 1, b, cn));
    mesh(new T.BoxGeometry(4.6, .2, 2.2), '#E76F51', 0, 2.1, 0, cn);
    mesh(new T.BoxGeometry(3.6, .9, .6), '#B07B4F', 0, .45, -.6, cn);
    [['#E63946', -1.2], ['#52B788', -.4], ['#FFD166', .4], ['#4D96FF', 1.2]].forEach(([c, a]) => mesh(box(.35, .3, .35), c, a, 1.05, -.6, cn));
    // flag pole
    mesh(box(.1, 4.5, .1), '#CBD5E1', 4.2, 2.25, 1.6, g);
    const fl = mesh(new T.BoxGeometry(1.2, .7, .04), '#E63946', 4.82, 4.1, 1.6, g);
    mesh(new T.BoxGeometry(.4, .35, .05), '#FFD166', 4.42, 4.27, 1.6, g);
    W.onTick((dt, t) => { fl.rotation.y = Math.sin(t * 3) * .15; });
    g.rotation.y = ry || 0;
    return g;
  }

  /* the arcade hall: a neon building */
  function arcadeHall(x, z, ry) {
    const g = group(x, 0, z);
    mesh(new T.BoxGeometry(5, 3.4, 3.4), '#2B2D5C', 0, 1.7, -.4, g);
    mesh(new T.BoxGeometry(5.3, .3, 3.7), '#9B5DE5', 0, 3.5, -.4, g);
    mesh(new T.BoxGeometry(1.4, 2.2, .1), '#140F2D', 0, 1.1, 1.32, g);
    ['#FF6FB5', '#4D96FF', '#FFD166', '#52B788'].forEach((c, i) => mesh(box(.5, .5, .1), M(c, { emissive: c }), -1.9 + i * 1.27, 2.7, 1.33, g));
    g.rotation.y = ry || 0;
    return g;
  }

  window.SARAWAK = { puaKumbu, puaMat, banner, longhouse, kenyalang, hornbillFlock, catStatue, river, tambang, bridge, santubong, orangutan, sape, stadium, sugarLab, school, arcadeHall };
})();
