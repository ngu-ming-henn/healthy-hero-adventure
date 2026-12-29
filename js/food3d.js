/* =========================================================
   3D food and drinks: little models for every food in the games
   (instead of flat round stickers). Built from simple shapes in code.
   FOOD3D.has(id), FOOD3D.make(id) -> a THREE.Group about 1.1 units tall, centred on 0.
   W3.token(id, ...) uses these automatically.
   ========================================================= */
(function () {
  const W = window.W3, T = W.T;
  const M = (c, o) => W.M(c, o);
  const cache = new Map();
  // geometries are shared by every copy of a model, so they are never thrown away
  const geo = g => { g.userData.shared = true; return g; };
  const G = {
    sph: geo(new T.SphereGeometry(1, 18, 14)), sphLo: geo(new T.SphereGeometry(1, 10, 8)), ico: geo(new T.IcosahedronGeometry(1, 1)),
    cyl: geo(new T.CylinderGeometry(1, 1, 1, 20)), cylLo: geo(new T.CylinderGeometry(1, 1, 1, 8)), cone: geo(new T.ConeGeometry(1, 1, 18)),
    box: geo(new T.BoxGeometry(1, 1, 1)), halfSph: geo(new T.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2)),
    bowl: geo(new T.SphereGeometry(1, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)),
    torus: geo(new T.TorusGeometry(1, .42, 12, 24)), ring: geo(new T.TorusGeometry(1, .12, 8, 28)),
    banana: geo(new T.TorusGeometry(.42, .11, 10, 18, 2.2)), fern: geo(new T.TorusGeometry(.13, .035, 6, 14, 4.6)),
    cupT: geo(new T.CylinderGeometry(1, .78, 1, 20, 1, true)), wedge: geo(new T.CylinderGeometry(1, 1, 1, 18, 1, false, 0, Math.PI))
  };
  // add a mesh: geometry, colour (or material), position, scale [x, y, z], rotation [x, y, z]
  function p(g, gg, c, x, y, z, s, r) {
    const m = new T.Mesh(gg, typeof c === 'string' ? M(c) : c);
    m.position.set(x || 0, y || 0, z || 0);
    if (s != null) { if (Array.isArray(s)) m.scale.set(s[0], s[1], s[2]); else m.scale.setScalar(s); }
    if (r) m.rotation.set(r[0] || 0, r[1] || 0, r[2] || 0);
    m.castShadow = true; m.receiveShadow = false;
    g.add(m); return m;
  }
  const glass = () => M('#BFE9FF', { opacity: .55 });
  const BUILD = {
    apple(g) {
      p(g, G.sph, '#E63946', 0, -.05, 0, [.45, .42, .45]);
      p(g, G.sph, '#FF6B6B', -.16, .08, .3, [.12, .1, .05]);                     // shine
      p(g, G.cylLo, '#6B4226', 0, .42, 0, [.035, .2, .035], [0, 0, .2]);
      p(g, G.sph, '#52B788', .14, .44, 0, [.16, .05, .08], [0, 0, -.5]);
    },
    banana(g) {
      const b = p(g, G.banana, '#FFD166', 0, -.15, 0, 1, [0, 0, .45]);
      p(g, G.cylLo, '#6B4226', -.38, .3, 0, [.045, .1, .045], [0, 0, .5]);
      p(g, G.sphLo, '#8A6A2A', .38, .02, 0, .06);
      p(g, G.banana, '#F4B942', .04, -.24, .12, .92, [0, .3, .55]);
      return b;
    },
    broccoli(g) {
      p(g, G.cylLo, '#9FD27A', 0, -.3, 0, [.12, .5, .12]);
      [[0, .2, 0, .26], [.22, .08, .05, .2], [-.22, .08, -.04, .2], [.05, .1, .22, .19], [-.05, .1, -.22, .19], [.14, .27, -.12, .16]].forEach(([x, y, z, s], i) => p(g, G.ico, i % 2 ? '#2E8B57' : '#3FA45B', x, y, z, s));
    },
    carrot(g) {
      p(g, G.cone, '#F77F00', 0, -.1, 0, [.2, .8, .2], [Math.PI, 0, 0]);
      for (let i = 0; i < 4; i++) p(g, G.cylLo, '#7A5A12', 0, -.25 + i * .14, 0, [.205 - i * .03, .015, .205 - i * .03]);
      [-.4, 0, .4].forEach(a => p(g, G.box, '#52B788', Math.sin(a) * .12, .45, 0, [.05, .32, .05], [0, 0, a]));
    },
    rice(g) {
      p(g, G.bowl, '#4D96FF', 0, .02, 0, [.5, .42, .5]);
      p(g, G.ring, '#ffffff', 0, -.18, 0, [.36, .36, .36], [Math.PI / 2, 0, 0]);
      p(g, G.halfSph, '#FFFDF5', 0, .0, 0, [.46, .3, .46]);
      for (let i = 0; i < 6; i++) p(g, G.sphLo, '#F4EFE0', Math.cos(i) * .2, .2 + (i % 2) * .05, Math.sin(i) * .2, [.05, .025, .025], [0, i, 0]);
    },
    bread(g) {
      p(g, G.box, '#E9B872', 0, -.12, 0, [.75, .36, .42]);
      p(g, G.cyl, '#C9853F', 0, .06, 0, [.21, .75, .21], [0, 0, Math.PI / 2]).scale.set(.24, .76, .21);
      [-.2, 0, .2].forEach(x => p(g, G.box, '#F3D19A', x, .27, 0, [.04, .02, .3], [0, 0, .5]));
    },
    fish(g) {
      p(g, G.sph, '#9FB8C8', 0, 0, 0, [.42, .22, .16]);
      p(g, G.sph, '#C9D9E3', 0, -.06, 0, [.36, .13, .15]);
      p(g, G.cone, '#7F9CB0', -.5, 0, 0, [.18, .22, .06], [0, 0, Math.PI / 2]);
      p(g, G.cone, '#7F9CB0', 0, .22, 0, [.12, .12, .04]);
      p(g, G.sphLo, '#ffffff', .27, .05, .13, .05); p(g, G.sphLo, '#1F2933', .29, .05, .16, .025);
    },
    egg(g) {
      p(g, G.sph, '#FFF6E5', 0, -.02, 0, [.34, .44, .34]);
      p(g, G.sph, '#ffffff', -.1, .14, .2, [.07, .1, .04]);
    },
    water(g) {
      p(g, G.cyl, glass(), 0, -.08, 0, [.22, .82, .22]);
      p(g, G.cyl, '#7FD3FF', 0, -.2, 0, [.2, .52, .2]);
      p(g, G.cyl, '#4D96FF', 0, .08, 0, [.225, .2, .225]);                      // label
      p(g, G.cone, glass(), 0, .42, 0, [.22, .2, .22]);
      p(g, G.cyl, '#1E6FD9', 0, .55, 0, [.1, .1, .1]);
    },
    lollipop(g) {
      p(g, G.cylLo, '#ffffff', 0, -.3, 0, [.035, .6, .035]);
      p(g, G.cyl, '#FF6FB5', 0, .18, 0, [.34, .1, .34], [Math.PI / 2, 0, 0]);
      p(g, G.ring, '#ffffff', 0, .18, .055, [.24, .24, .4]);
      p(g, G.ring, '#ffffff', 0, .18, .055, [.12, .12, .4]);
    },
    soda(g) {
      p(g, G.cyl, '#E63946', 0, 0, 0, [.25, .78, .25]);
      p(g, G.cyl, '#ffffff', 0, .02, 0, [.255, .18, .255]);
      p(g, G.cyl, '#D9DEE3', 0, .42, 0, [.22, .06, .22]);
      p(g, G.cyl, '#D9DEE3', 0, -.41, 0, [.22, .05, .22]);
      p(g, G.box, '#9AA5B1', .06, .46, 0, [.1, .02, .05]);
    },
    friedChicken(g) {
      p(g, G.ico, '#C8792B', .08, .02, 0, [.32, .38, .3], [0, 0, -.5]);
      for (let i = 0; i < 6; i++) p(g, G.ico, '#E09A45', .08 + Math.cos(i) * .22, .02 + Math.sin(i * 1.7) * .22, Math.sin(i) * .18, .07);
      p(g, G.cylLo, '#FFF4DE', -.28, -.3, 0, [.05, .32, .05], [0, 0, .7]);
      p(g, G.sphLo, '#FFF4DE', -.4, -.42, 0, [.07, .07, .07]); p(g, G.sphLo, '#FFF4DE', -.36, -.46, .05, [.07, .07, .07]);
    },
    donut(g) {
      p(g, G.torus, '#D9A066', 0, 0, 0, [.34, .34, .4], [Math.PI / 2, 0, 0]);
      p(g, G.torus, '#FF8FC8', 0, .07, 0, [.33, .33, .28], [Math.PI / 2, 0, 0]);
      const C = ['#FFD166', '#4D96FF', '#ffffff', '#52B788'];
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, r = .3 + (i % 2) * .06; p(g, G.box, C[i % 4], Math.cos(a) * r, .2, Math.sin(a) * r, [.07, .02, .02], [0, a * 3, 0]); }
    },
    tehTarik(g) {
      p(g, G.cupT, glass(), 0, 0, 0, [.3, .8, .3]);
      p(g, G.cyl, '#C68B59', 0, -.08, 0, [.26, .6, .26]);
      p(g, G.cyl, '#F6E7D2', 0, .26, 0, [.27, .1, .27]);
      p(g, G.sphLo, '#F6E7D2', .05, .32, 0, [.2, .06, .2]);
      p(g, G.ring, '#9AA5B1', .3, 0, 0, [.14, .18, .2]);
    },
    milk(g) {
      p(g, G.box, '#ffffff', 0, -.1, 0, [.42, .62, .42]);
      p(g, G.box, '#4D96FF', 0, -.1, .212, [.38, .3, .01]);
      p(g, G.box, '#4D96FF', 0, .21, 0, [.297, .297, .42], [0, 0, Math.PI / 4]);
      p(g, G.box, '#ffffff', 0, .43, 0, [.04, .08, .44]);
    },
    watermelon(g) {
      p(g, G.wedge, '#2D9B4E', 0, 0, 0, [.52, .16, .52], [Math.PI / 2, 0, 0]);
      p(g, G.wedge, '#FFF4DE', 0, .005, 0, [.47, .17, .47], [Math.PI / 2, 0, 0]);
      p(g, G.wedge, '#FF4D6D', 0, .01, 0, [.43, .18, .43], [Math.PI / 2, 0, 0]);
      [[-.2, .12], [.0, .2], [.2, .12], [-.1, .05], [.1, .05]].forEach(([x, y]) => p(g, G.sphLo, '#1F2933', x, y, .095, [.025, .04, .01]));
      g.children.forEach(m => { m.position.y -= .2; });
    },
    chips(g) {
      p(g, G.sph, '#FFC300', 0, 0, 0, [.36, .48, .12]);
      p(g, G.box, '#E63946', 0, .02, .11, [.5, .2, .02]);
      p(g, G.box, '#FFC300', 0, .48, 0, [.46, .06, .08]); p(g, G.box, '#FFC300', 0, -.48, 0, [.46, .06, .08]);
      p(g, G.sphLo, '#F4D06F', .05, .04, .13, [.1, .07, .02]);
    },
    iceCream(g) {
      p(g, G.cone, '#D9A066', 0, -.22, 0, [.2, .6, .2], [Math.PI, 0, 0]);
      p(g, G.sph, '#FF8FC8', 0, .14, 0, [.24, .2, .24]);
      p(g, G.sph, '#FFF4DE', 0, .34, 0, [.19, .16, .19]);
      p(g, G.sphLo, '#E63946', 0, .52, 0, .06);
    },
    midin(g) {
      p(g, G.cylLo, '#3E8E41', 0, -.2, 0, [.035, .6, .035]);
      [[-.12, .15, -.3], [.12, .05, .3], [0, .3, 0]].forEach(([x, y, r]) => { p(g, G.fern, '#52B788', x, y, 0, 1.2, [0, 0, r]); p(g, G.box, '#3E8E41', x * .5, y - .15, 0, [.03, .3, .03], [0, 0, r]); });
      for (let i = 0; i < 6; i++) p(g, G.sph, '#6DB94F', (i % 2 ? .1 : -.1), -.35 + i * .08, 0, [.12, .02, .05], [0, 0, i % 2 ? -.5 : .5]);
    },
    dabai(g) {
      [[0, 0, 0], [.2, -.1, .08], [-.2, -.08, .05], [.02, -.12, -.2]].forEach(([x, y, z], i) => p(g, G.sph, i % 2 ? '#3D2B56' : '#4A3366', x, y, z, [.16, .24, .16], [0, 0, (i - 1.5) * .3]));
      p(g, G.cylLo, '#6B4226', 0, .3, 0, [.025, .16, .025]);
      p(g, G.sph, '#52B788', .1, .34, 0, [.12, .03, .06], [0, 0, -.4]);
    },
    pansuh(g) {
      p(g, G.cyl, '#6DB94F', 0, -.05, 0, [.2, .9, .2], [0, 0, .25]);
      [-.25, .05, .3].forEach(y => p(g, G.cyl, '#4F9A3B', -y * .25, y, 0, [.21, .04, .21], [0, 0, .25]));
      p(g, G.sph, '#3FA45B', .12, .5, 0, [.2, .05, .1], [0, 0, -.6]);
      p(g, G.cyl, '#F2E8CF', .11, .42, 0, [.17, .02, .17], [0, 0, .25]);
    },
    kekLapis(g) {
      for (let i = 0; i < 7; i++) p(g, G.box, ['#B5372B', '#F4B942', '#8B3A1E', '#F6D365'][i % 4], 0, -.3 + i * .09, 0, [.62, .09, .32]);
      p(g, G.box, '#6B2A12', 0, .33, 0, [.64, .03, .34]);
    },
    juiceBox(g) {
      p(g, G.box, '#F77F00', 0, -.08, 0, [.42, .7, .26]);
      p(g, G.box, '#FFD166', 0, -.12, .135, [.34, .3, .01]);
      p(g, G.sph, '#F4A261', 0, -.12, .14, [.1, .1, .02]);
      p(g, G.cylLo, '#ffffff', .1, .38, 0, [.025, .34, .025], [0, 0, -.2]);
    },
    chocMilk(g) {
      p(g, G.box, '#8B5A2B', 0, -.1, 0, [.42, .62, .42]);
      p(g, G.box, '#F6E7D2', 0, -.1, .212, [.36, .26, .01]);
      p(g, G.box, '#6B4226', 0, .21, 0, [.297, .297, .42], [0, 0, Math.PI / 4]);
      p(g, G.box, '#8B5A2B', 0, .43, 0, [.04, .08, .44]);
    },
    bubbleTea(g) {
      p(g, G.cupT, glass(), 0, -.05, 0, [.3, .8, .3]);
      p(g, G.cyl, '#D9A877', 0, -.1, 0, [.27, .66, .27]);
      for (let i = 0; i < 9; i++) p(g, G.sphLo, '#3B2416', Math.cos(i * 2.1) * .16, -.38 + (i % 3) * .05, Math.sin(i * 2.1) * .16, .055);
      p(g, G.halfSph, glass(), 0, .35, 0, [.3, .12, .3]);
      p(g, G.cylLo, '#FF6FB5', .06, .48, 0, [.045, .5, .045], [0, 0, -.15]);
    }
  };
  function template(id) {
    if (!cache.has(id)) {
      const g = new T.Group(); BUILD[id](g);
      cache.set(id, g);
    }
    return cache.get(id);
  }
  // a copy that shares geometries and materials; it bobs and turns slowly when it is on screen
  function make(id) {
    const g = template(id).clone(), ph = Math.random() * 6.28;
    const first = g.children[0];
    if (first) first.onBeforeRender = () => { const tm = performance.now() / 1000; g.rotation.y = tm * 1.1 + ph; g.position.y = Math.sin(tm * 2.4 + ph) * .05; };
    return g;
  }
  window.FOOD3D = { has: id => !!BUILD[id], make, list: Object.keys(BUILD) };
})();
