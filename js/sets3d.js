/* =========================================================
   Healthy Hero Adventure - 3D SETS
   The places of Kampung Ceria, built from simple shapes.
   ========================================================= */
(function () {
  'use strict';
  const W = window.W3, T = W.T, { mesh, group, M } = W;

  /* scatter a few things on a ring around the middle */
  function scatter(parent, n, rMin, rMax, make, seed) {
    let s = seed || 7;
    const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2, r = rMin + rnd() * (rMax - rMin);
      parent.add(make(Math.cos(a) * r, Math.sin(a) * r, rnd()));
    }
  }
  const sky = { top: '#6FC3F7', bottom: '#E6F6FF' };

  /* ---------- Kampung Ceria (title, story, certificate) ---------- */
  function village(o) {
    o = o || {};
    const g = group(0, 0, 0, W.world);
    g.add(W.island(22, '#7DC95E', '#A0703F', 2));
    g.add(W.road([[-20, 2], [-8, 1.5], [0, 2.2], [9, 1.2], [20, 2]], 2.2));
    g.add(W.house(-7, -5, '#FFE8C2', '#E76F51', 1.2, .2));
    g.add(W.house(1.5, -8, '#CDEFFF', '#2A9D8F', 1.1, -.1));
    g.add(W.house(9, -5, '#FFD6E0', '#6A4C93', 1.15, -.3));
    g.add(W.house(-14, -3, '#E9F5DB', '#F4A261', 1, .4));
    g.add(W.house(15, -2, '#FFF3B0', '#E63946', 1, -.5));
    [[-11, -9], [-3, -11], [5, -12], [12, -10], [-17, -8], [17, -7], [-4, -4.5], [5, -4.2]].forEach(([x, z], i) => g.add(i % 2 ? W.tree(x, z, 1.1 + (i % 3) * .2) : W.palm(x, z, 1 + (i % 3) * .15)));
    [[-12, 6], [11, 7], [-18, 4], [18, 5]].forEach(([x, z]) => g.add(W.palm(x, z, 1.2)));
    scatter(g, 26, 6, 19, (x, z, r) => r < .5 ? W.flower(x, z, ['#FF6FB5', '#FFD166', '#9B5DE5', '#FF8A1F'][Math.floor(r * 8) % 4]) : W.bush(x, z, .6 + r * .5), 3);
    g.add(W.fence(-3, 5.2, 6, 0), W.fence(6, 5.4, 4, .1));
    [[-15, 9, -6, 1.6], [6, 11, -14, 1.3], [20, 10, -9, 1.8], [-28, 12, -16, 2]].forEach(([x, y, z, s]) => g.add(W.cloud(x, y, z, s)));
    // hills far away
    [[-30, -40, 14, '#8FD18A'], [5, -45, 18, '#7BC77A'], [35, -38, 13, '#9AD98F']].forEach(([x, z, r, c]) => { g.add(blockHill(x, z, r, c)); });
    return g;
  }

  /* ---------- Pasar (Level 1) ---------- */
  function stall(x, z, s, c1, c2) {
    const g = group(x, 0, z);
    mesh(new T.BoxGeometry(4, 1, 1.5), '#B07B4F', 0, .5, 0, g);
    mesh(new T.BoxGeometry(4.2, .12, 1.7), '#D9A066', 0, 1.06, 0, g);
    [[-1.95, -.7], [1.95, -.7], [-1.95, .7], [1.95, .7]].forEach(([a, b]) => mesh(new T.CylinderGeometry(.06, .06, 2.8, 6), '#6B4226', a, 1.4, b, g));
    for (let i = 0; i < 8; i++) {
      const st = mesh(new T.BoxGeometry(.53, .1, 2.1), i % 2 ? (c2 || '#ffffff') : (c1 || '#E63946'), -1.85 + i * .53, 2.85, 0, g);
      st.rotation.x = -.2;
    }
    // fruit on the counter
    const fruit = [['#E63946', .16], ['#FF8A1F', .15], ['#FFD166', .14], ['#52B788', .17]];
    for (let i = 0; i < 4; i++) {
      const bx = -1.5 + i * 1, crate = group(bx, 1.12, .15, g);
      mesh(new T.BoxGeometry(.8, .3, .6), '#C68B59', 0, .15, 0, crate);
      for (let j = 0; j < 6; j++) mesh(W.box(fruit[i][1] * 1.6, fruit[i][1] * 1.6, fruit[i][1] * 1.6), fruit[i][0], -.22 + (j % 3) * .22, .33, -.12 + Math.floor(j / 3) * .22, crate);
    }
    g.scale.setScalar(s || 1);
    return g;
  }
  function market() {
    const g = group(0, 0, 0, W.world);
    const floor = W.plane(80, 60, '#E9D8A6'); g.add(floor);
    for (let i = -6; i <= 6; i++) for (let j = -2; j <= 4; j++) if ((i + j) % 2 === 0) { const t2 = W.plane(1.9, 1.9, '#DCC58E', .01); t2.position.set(i * 2, .01, -j * 2); g.add(t2); }
    g.add(stall(-5.5, -6, 1, '#E63946'), stall(0, -7, 1, '#2A9D8F'), stall(5.5, -6, 1, '#F4A261'));
    g.add(W.house(-11, -9, '#FFE8C2', '#E76F51', 1.3, .3), W.house(11, -9, '#CDEFFF', '#6A4C93', 1.3, -.3));
    [[-9, -3], [9, -3], [-14, -1], [14, -1]].forEach(([x, z]) => g.add(W.palm(x, z, 1.2)));
    g.add(W.lamp(-7, 0), W.lamp(7, 0));
    [[-10, 10, -18, 1.6], [8, 9, -20, 1.4]].forEach(([x, y, z, s]) => g.add(W.cloud(x, y, z, s)));
    // bunting
    for (let i = 0; i < 14; i++) {
      const f = mesh(new T.ConeGeometry(.22, .4, 3), ['#E63946', '#FFD166', '#2A9D8F', '#4D96FF'][i % 4], -6.5 + i, 3.9 - Math.sin(i / 13 * Math.PI) * .5, -4.5, g);
      f.rotation.x = Math.PI; f.castShadow = false;
    }
    return g;
  }

  /* ---------- Dapur (Level 2, Sugar Detective) ---------- */
  function kitchen() {
    const g = group(0, 0, 0, W.world);
    const table = mesh(new T.BoxGeometry(18, .4, 10), '#C68B59', 0, -.2, 0, g); table.castShadow = false;
    for (let i = -8; i <= 8; i += 1.6) { const l = mesh(new T.BoxGeometry(.05, .01, 10), '#B07B4F', i, .005, 0, g); l.castShadow = false; }
    const cloth = mesh(new T.BoxGeometry(7.6, .03, 7.6), '#FFFFFF', -2.6, .01, .2, g); cloth.castShadow = false;
    for (let i = 0; i < 8; i++) { const s1 = mesh(new T.BoxGeometry(.45, .032, 7.6), '#F7A399', -6.2 + i * .95, .012, .2, g); s1.castShadow = false; }
    // wall and shelves behind
    const wall = mesh(new T.BoxGeometry(30, 14, .3), '#FFF4E0', 0, 4, -6, g); wall.castShadow = false;
    for (let i = -7; i <= 7; i++) for (let j = 0; j < 3; j++) { const tl = mesh(new T.BoxGeometry(.9, .9, .05), (i + j) % 2 ? '#BDE6FF' : '#ffffff', i, .6 + j, -5.83, g); tl.castShadow = false; }
    mesh(new T.BoxGeometry(6, .15, .8), '#8B5A2B', 6, 4.2, -5.5, g);
    [['#E63946', 4], ['#FFD166', 5], ['#52B788', 6.2], ['#4D96FF', 7.4]].forEach(([c, x]) => mesh(new T.CylinderGeometry(.3, .3, .8, 14), c, x, 4.7, -5.5, g));
    // window
    mesh(new T.BoxGeometry(4, 3, .1), '#9ED8FF', -5, 5.5, -5.82, g);
    mesh(new T.BoxGeometry(4.3, .2, .3), '#ffffff', -5, 3.95, -5.7, g);
    [-5].forEach(x => mesh(new T.BoxGeometry(.12, 3, .15), '#ffffff', x, 5.5, -5.75, g));
    return g;
  }

  /* ---------- Taman (Level 3) ---------- */
  function park() {
    const g = group(0, 0, 0, W.world);
    g.add(W.plane(120, 80, '#7DC95E'));
    const track = mesh(new T.RingGeometry(7.5, 9, 64), '#E07A5F', 0, .02, -2, g); track.rotation.x = -Math.PI / 2; track.castShadow = false;
    // slide
    const sl = group(-9, 0, -8, g);
    [[-.6, -.6], [.6, -.6], [-.6, .6], [.6, .6]].forEach(([a, b]) => mesh(new T.CylinderGeometry(.07, .07, 2.4, 6), '#E63946', a, 1.2, b, sl));
    mesh(new T.BoxGeometry(1.5, .12, 1.5), '#FFD166', 0, 2.4, 0, sl);
    const ramp = mesh(new T.BoxGeometry(.9, .08, 3.2), '#4D96FF', 0, 1.2, 2.2, sl); ramp.rotation.x = .75;
    // swings
    const sw = group(9, 0, -8, g);
    [-1.6, 1.6].forEach(a => { const p = mesh(new T.CylinderGeometry(.07, .07, 2.8, 6), '#2A9D8F', a, 1.4, 0, sw); });
    mesh(new T.CylinderGeometry(.07, .07, 3.4, 6), '#2A9D8F', 0, 2.8, 0, sw).rotation.z = Math.PI / 2;
    [-.6, .6].forEach(a => { const ch = group(a, 2.8, 0, sw); mesh(new T.BoxGeometry(.03, 1.9, .03), '#555', -.2, -.95, 0, ch); mesh(new T.BoxGeometry(.03, 1.9, .03), '#555', .2, -.95, 0, ch); mesh(new T.BoxGeometry(.55, .07, .3), '#FFD166', 0, -1.9, 0, ch); W.onTick((dt, t) => { ch.rotation.x = Math.sin(t * 1.8 + a) * .3; }); });
    // football goal
    const goal = group(0, 0, -13, g);
    [-2, 2].forEach(a => mesh(new T.CylinderGeometry(.08, .08, 2, 8), '#ffffff', a, 1, 0, goal));
    mesh(new T.CylinderGeometry(.08, .08, 4.1, 8), '#ffffff', 0, 2, 0, goal).rotation.z = Math.PI / 2;
    const net = mesh(new T.PlaneGeometry(4, 2, 8, 4), M('#ffffff', { opacity: .35, side: T.DoubleSide }), 0, 1, -.6, goal); net.castShadow = false;
    const ball = mesh(new T.IcosahedronGeometry(.25, 1), '#ffffff', 1.2, .25, -10, g);
    W.onTick((dt, t) => { ball.rotation.x += dt; });
    // trees and benches
    [[-14, -4], [-13, -12], [14, -4], [13, -13], [-5, -15], [6, -16], [-18, -9], [18, -9]].forEach(([x, z], i) => g.add(W.tree(x, z, 1.3 + (i % 3) * .2)));
    [[-5, -9], [5, -9]].forEach(([x, z]) => { const b = group(x, 0, z, g); mesh(new T.BoxGeometry(1.8, .1, .5), '#A47148', 0, .5, 0, b); [-0.7, .7].forEach(a => mesh(new T.BoxGeometry(.1, .5, .4), '#555', a, .25, 0, b)); });
    scatter(g, 30, 10, 26, (x, z, r) => r < .55 ? W.flower(x, z, ['#FF6FB5', '#FFD166', '#9B5DE5'][Math.floor(r * 6) % 3]) : W.bush(x, z, .7 + r * .4), 11);
    [[-12, 11, -25, 1.8], [10, 12, -28, 2], [25, 10, -20, 1.5]].forEach(([x, y, z, s]) => g.add(W.cloud(x, y, z, s)));
    return g;
  }

  /* ---------- Rumah Sihat (Level 4) ---------- */
  const TIMES = {
    morning: { sky: ['#FFD6A5', '#FFF3D6'], win: '#FFE1A8', hemi: 1.5, sun: 2.4, sunColor: '#FFE2B8', lamp: 0 },
    day: { sky: ['#7EC8F5', '#E6F6FF'], win: '#9ED8FF', hemi: 1.7, sun: 2.8, sunColor: '#ffffff', lamp: 0 },
    afternoon: { sky: ['#FFB26B', '#FFE0B5'], win: '#FFB870', hemi: 1.3, sun: 2.2, sunColor: '#FFC58A', lamp: 0 },
    evening: { sky: ['#6A4C93', '#F28482'], win: '#C77DFF', hemi: .8, sun: .9, sunColor: '#FF9F80', lamp: 2.2 },
    night: { sky: ['#0B1D3A', '#25406B'], win: '#1D3557', hemi: .45, sun: .25, sunColor: '#8FA8FF', lamp: 3 }
  };
  function room() {
    const g = group(0, 0, 0, W.world);
    const floor = mesh(new T.BoxGeometry(22, .3, 14), '#D9A066', 0, -.15, 0, g); floor.castShadow = false;
    for (let i = -10; i <= 10; i += 1.3) { const l = mesh(new T.BoxGeometry(.04, .01, 14), '#C68B59', i, .005, 0, g); l.castShadow = false; }
    const back = mesh(new T.BoxGeometry(22, 9, .3), '#FFF1D6', 0, 4.5, -7, g); back.castShadow = false;
    const side = mesh(new T.BoxGeometry(.3, 9, 14), '#FFE3B8', -11, 4.5, 0, g); side.castShadow = false;
    const skirt = mesh(new T.BoxGeometry(22, .4, .35), '#E9C46A', 0, .2, -6.85, g); skirt.castShadow = false;
    // window with the sky outside
    const win = mesh(new T.PlaneGeometry(4.4, 3), M('#9ED8FF', { basic: true, own: true }), 3, 4.6, -6.84, g);
    mesh(new T.BoxGeometry(4.8, .25, .3), '#ffffff', 3, 3, -6.75, g);
    [[3, 4.6, 4.8, .2], [3, 6.15, 4.8, .2]].forEach(([x, y, w, h]) => mesh(new T.BoxGeometry(w, h, .2), '#ffffff', x, y, -6.78, g));
    [.75, 3, 5.25].forEach(x => mesh(new T.BoxGeometry(.2, 3.2, .2), '#ffffff', x, 4.6, -6.78, g));
    const sunDisc = mesh(new T.CircleGeometry(.45, 20), M('#FFF3B0', { basic: true, own: true }), 4.2, 5.4, -6.83, g); sunDisc.castShadow = false;
    // curtains
    [.2, 5.8].forEach(x => { const cu = mesh(new T.BoxGeometry(.9, 3.6, .15), '#F28482', x, 4.5, -6.65, g); });
    // bed (left back)
    const bed = group(-7, 0, -4.4, g);
    mesh(new T.BoxGeometry(3.2, .6, 4.2), '#8B5A2B', 0, .4, 0, bed);
    mesh(new T.BoxGeometry(3, .35, 4), '#ffffff', 0, .85, 0, bed);
    mesh(new T.BoxGeometry(3.05, .38, 2.6), '#4D96FF', 0, .9, .7, bed);
    mesh(new T.BoxGeometry(1.6, .3, .8), '#FFF3B0', 0, 1.15, -1.4, bed);
    mesh(new T.BoxGeometry(3.2, 1.6, .25), '#8B5A2B', 0, 1, -2.1, bed);
    // dining table (right)
    const tb = group(6.5, 0, -1.5, g);
    mesh(new T.CylinderGeometry(1.6, 1.6, .15, 28), '#E9C46A', 0, 1.3, 0, tb);
    mesh(new T.CylinderGeometry(.15, .3, 1.3, 10), '#8B5A2B', 0, .65, 0, tb);
    [[-1.9, 0], [1.9, 0], [0, -1.9]].forEach(([a, b]) => { const ch = group(a, 0, b, tb); mesh(new T.BoxGeometry(.8, .1, .8), '#F4A261', 0, .75, 0, ch); mesh(new T.CylinderGeometry(.05, .05, .75, 6), '#8B5A2B', 0, .37, 0, ch); });
    [[-.6, .2], [.6, .2], [0, -.6]].forEach(([a, b]) => { mesh(new T.CylinderGeometry(.42, .36, .06, 20), '#ffffff', a, 1.41, b, tb); });
    // TV and sofa (middle back)
    const tvG = group(-1, 0, -6.2, g);
    mesh(new T.BoxGeometry(3, .8, .9), '#6B4226', 0, .4, 0, tvG);
    mesh(new T.BoxGeometry(2.6, 1.5, .15), '#1F2933', 0, 1.65, 0, tvG);
    const screen = mesh(new T.PlaneGeometry(2.4, 1.3), M('#264653', { basic: true, own: true }), 0, 1.65, .08, tvG);
    const sofa = group(-1.5, 0, 2.8, g);
    mesh(new T.BoxGeometry(3.4, .6, 1.3), '#6A4C93', 0, .5, 0, sofa);
    mesh(new T.BoxGeometry(3.4, 1, .35), '#7B5EA7', 0, 1, .6, sofa);
    [-1.6, 1.6].forEach(a => mesh(new T.BoxGeometry(.35, .85, 1.3), '#7B5EA7', a, .65, 0, sofa));
    // rug, plant, picture
    const rug = mesh(new T.CylinderGeometry(2.6, 2.6, .03, 32), '#2A9D8F', -1.2, .02, -2, g); rug.castShadow = false; rug.scale.z = .6;
    const plant = group(9.5, 0, -6, g); mesh(new T.CylinderGeometry(.4, .3, .7, 12), '#E76F51', 0, .35, 0, plant); plant.add(W.bush(0, 0, .9, '#52B788')); plant.children[plant.children.length - 1].position.y = .6;
    const frame = mesh(new T.BoxGeometry(1.6, 1.2, .08), '#8B5A2B', -5.5, 5.5, -6.8, g);
    const photo = W.picture('apple', 1); photo.position.set(-5.5, 5.5, -6.74); g.add(photo);
    // ceiling lamp for the evening
    const bulb = new T.PointLight('#FFD9A0', 0, 18, 1.4);
    bulb.position.set(0, 6.5, -1); g.add(bulb);
    const shade = mesh(new T.ConeGeometry(.8, .6, 20, 1, true), M('#FFD166', { side: T.DoubleSide }), 0, 7, -1, g);
    mesh(new T.SphereGeometry(.25, 12, 10), M('#FFF6D5', { basic: true }), 0, 6.75, -1, g);
    function setTime(name, ms) {
      const d = TIMES[name] || TIMES.day;
      W.lights({ sky: d.sky, hemi: d.hemi, sun: d.sun, sunColor: d.sunColor });
      win.material.color.set(d.win);
      sunDisc.material.color.set(name === 'night' ? '#F1FAEE' : name === 'evening' ? '#FF9F80' : '#FFF3B0');
      sunDisc.position.y = { morning: 4.2, day: 5.6, afternoon: 4.8, evening: 3.6, night: 5.4 }[name] || 5.4;
      const from = bulb.intensity;
      W.tween(ms || 800, k => { bulb.intensity = from + (d.lamp * 6 - from) * k; });
    }
    return { g, setTime, screen, spots: { bed: [-7, -4.4], table: [6.5, -1.5], tv: [-1, -6.2], sofa: [-1.5, 2.8], door: [9, 3] } };
  }

  /* ---------- Bukit Gula (final quiz) ---------- */
  function candyTree(x, z, s, c) {
    const g = group(x, 0, z);
    mesh(new T.CylinderGeometry(.08, .08, 2.4, 8), '#F1E3D3', 0, 1.2, 0, g);
    const t2 = W.token('lollipop', { r: .7, ring: c || '#FF6FB5', thick: .18 }); t2.position.y = 2.6; g.add(t2);
    W.onTick((dt, t) => { t2.rotation.y = Math.sin(t * .8 + x) * .5; });
    g.scale.setScalar(s || 1);
    return g;
  }
  /* a hill of stacked blocks with studs on every step */
  function blockHill(x, z, r, c, y0) {
    const g = new T.Group(); g.position.set(x, y0 || -.6, z);
    const steps = 4;
    for (let i = 0; i < steps; i++) {
      const w = r * 2 * (1 - i / steps * .85), h = r * .22;
      const m = mesh(new T.BoxGeometry(w, h, w * .8), [M(c), M(c), W.studMat(c, w / 1.4, w * .8 / 1.4), M(c), M(c), M(c)], 0, h / 2 + i * h, 0, g);
      m.castShadow = false;
    }
    return g;
  }
  function hill() {
    const g = group(0, 0, 0, W.world);
    g.add(W.plane(120, 80, '#F7B2D9'));
    g.add(blockHill(6, -10, 9, '#E89AC7', -1.2)); g.add(blockHill(-14, -16, 12, '#D98AC0', -1.6));
    [[-8, -6, 1.2, '#FF6FB5'], [-12, -2, 1, '#4D96FF'], [11, -4, 1.3, '#FFD166'], [14, 0, 1, '#52B788'], [-4, -12, 1.4, '#9B5DE5'], [3, -14, 1.2, '#FF6FB5']].forEach(a => g.add(candyTree(...a)));
    // candy rocks and sprinkles on the ground
    for (let i = 0; i < 40; i++) {
      const x = (Math.random() - .5) * 40, z = -Math.random() * 18 + 4;
      if (Math.abs(x) < 6 && z > -3) continue;
      const s = mesh(W.box(.12, .1, .3), ['#FFD166', '#4D96FF', '#52B788', '#FF6FB5', '#ffffff'][i % 5], x, .05, z, g);
      s.rotation.set(0, Math.random() * 3, 0); s.castShadow = false;
    }
    [[-10, .5, -1], [9.5, .5, 2.5], [11, .45, -1]].forEach(([x, y, z], i) => { const c2 = mesh(W.box(.9, .9, .9), ['#FF6FB5', '#FFD166', '#4D96FF'][i], x, y, z, g); c2.rotation.y = i; });
    [[-12, 9, -22, 1.7], [12, 10, -25, 2]].forEach(([x, y, z, s]) => { const c = W.cloud(x, y, z, s); c.children.forEach(m => { m.material = M('#F3D1F4'); }); g.add(c); });
    return g;
  }

  /* ---------- Hero Arcade ---------- */
  function arcadeRoom() {
    const g = group(0, 0, 0, W.world);
    const floor = mesh(new T.BoxGeometry(40, .2, 24), '#1B1B3A', 0, -.1, 0, g); floor.castShadow = false;
    for (let i = -20; i <= 20; i += 2) { const l = mesh(new T.BoxGeometry(.05, .02, 24), M('#9B5DE5', { basic: true }), i, .01, 0, g); l.castShadow = false; }
    for (let j = -12; j <= 12; j += 2) { const l = mesh(new T.BoxGeometry(40, .02, .05), M('#4D96FF', { basic: true }), 0, .01, j, g); l.castShadow = false; }
    const wall = mesh(new T.BoxGeometry(40, 14, .3), '#2B2D5C', 0, 7, -8, g); wall.castShadow = false;
    for (let i = 0; i < 9; i++) { const st = W.star3d(.35 + (i % 3) * .15, ['#FFD166', '#FF6FB5', '#7CC6FE'][i % 3]); st.position.set(-14 + i * 3.5, 6 + (i % 2) * 2, -7.7); g.add(st); W.spin(st, .5 + i * .1); }
    const neon = mesh(new T.BoxGeometry(14, .15, .15), M('#FF6FB5', { basic: true }), 0, 9.6, -7.8, g);
    const neon2 = mesh(new T.BoxGeometry(14, .15, .15), M('#7CC6FE', { basic: true }), 0, 4.6, -7.8, g);
    return g;
  }
  /* an arcade cabinet with a picture on its screen */
  function cabinet(color, screenId, title) {
    const g = new T.Group();
    mesh(new T.BoxGeometry(2.2, 3.6, 1.6), color, 0, 1.8, 0, g);
    const top = mesh(new T.BoxGeometry(2.3, .7, 1.7), '#1F2933', 0, 3.85, .05, g);
    const scr = mesh(new T.BoxGeometry(1.8, 1.5, .1), '#0B1020', 0, 2.55, .78, g); scr.rotation.x = -.15;
    const pic = W.token(screenId, { r: .55, ring: color, shape: 'card' }); pic.position.set(0, 2.58, .86); pic.rotation.x = -.15; pic.scale.z = .3; g.add(pic);
    const desk = mesh(new T.BoxGeometry(2.2, .2, .9), '#1F2933', 0, 1.55, .9, g); desk.rotation.x = .25;
    mesh(new T.CylinderGeometry(.06, .06, .35, 8), '#ccc', -.5, 1.8, 1, g);
    mesh(new T.SphereGeometry(.14, 12, 10), '#E63946', -.5, 1.98, 1, g);
    [['#FFD166', .2], ['#52B788', .5], ['#4D96FF', .8]].forEach(([c, x]) => mesh(new T.CylinderGeometry(.1, .1, .08, 12), c, x, 1.7, 1.05, g));
    const lab = W.label(title, null, { size: .55, px: 46, bg: '#1F2933', color: '#ffffff', border: color, depthTest: false }); lab.position.set(0, 4.3, .2); g.add(lab);
    return g;
  }

  /* ---------- Kantin (Canteen Challenge) ---------- */
  function canteen() {
    const g = group(0, 0, 0, W.world);
    const floor = mesh(new T.BoxGeometry(40, .2, 30), '#E0E7EE', 0, -.1, 0, g); floor.castShadow = false;
    for (let i = -10; i <= 10; i++) for (let j = -7; j <= 7; j++) if ((i + j) % 2 === 0) { const t2 = mesh(new T.BoxGeometry(1.95, .01, 1.95), '#CBD5E1', i * 2, .005, j * 2, g); t2.castShadow = false; }
    const wall = mesh(new T.BoxGeometry(40, 12, .3), '#FFE8C2', 0, 6, -7, g); wall.castShadow = false;
    const board = mesh(new T.BoxGeometry(9, 2.4, .2), '#264653', 0, 7.6, -6.8, g);
    const lab = W.label('KANTIN SEKOLAH', 'School Canteen', { size: .9, px: 60, bg: '#264653', color: '#FFD166', subColor: '#ffffff', border: '#FFD166' }); lab.position.set(0, 6.7, -6.6); g.add(lab);
    // counter
    mesh(new T.BoxGeometry(17, 1.4, 2.2), '#E76F51', 0, .7, -3.5, g);
    mesh(new T.BoxGeometry(17.4, .15, 2.6), '#F4F1DE', 0, 1.47, -3.5, g);
    mesh(new T.BoxGeometry(17, 1.3, .05), '#FFFFFF', 0, .7, -2.37, g).material = M('#F4A261');
    // the cook behind the counter
    const cook = W.kid('wei', { anim: 'idle' }); cook.position.set(5.8, 0, -5.4); cook.scale.setScalar(1.2); g.add(cook);
    const hat = mesh(new T.CylinderGeometry(.35, .3, .4, 16), '#ffffff', 0, 2.05, 0, cook);
    // tables in front
    [[-10, 4], [10, 4]].forEach(([x, z]) => { const tb = group(x, 0, z, g); mesh(new T.BoxGeometry(4, .15, 2), '#2A9D8F', 0, 1.2, 0, tb); [-1.6, 1.6].forEach(a => mesh(new T.BoxGeometry(.15, 1.2, 1.6), '#1F857A', a, .6, 0, tb)); });
    return g;
  }

  window.SETS = { village, market, kitchen, park, room, hill, arcadeRoom, cabinet, canteen, stall, candyTree, TIMES, scatter };
})();
