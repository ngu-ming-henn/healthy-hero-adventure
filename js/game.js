/* =========================================================
   Healthy Hero Adventure - GAME
   Scenes: title -> intro story -> 3D map -> level1..level4
           -> boss quiz -> certificate, plus the Hero Arcade.
   Every scene builds a 3D world with W3 (js/world3d.js) and
   SETS (js/sets3d.js); the HTML layer holds text and buttons.
   Add ?demo to the URL to unlock every stop on the map.
   ========================================================= */
(function () {
  'use strict';

  const A = window.Art, S = window.AudioSys, L = window.LINES, FOODS = window.FOODS, W3 = window.W3, SETS = window.SETS, SARAWAK = window.SARAWAK;
  /* The flat pictures of the cast (subtitle face, cards) are snapshots of the 3D block avatars, so both match */
  if (W3.ok) {
    const flatArt = { hero: A.hero, portrait: A.portrait, blob: A.blob, tired: A.tired };
    const img = (src, alt) => src ? `<img class="snap" src="${src}" alt="${alt || ''}" draggable="false">` : '';
    A.portrait = who => img(W3.snap(who, 'head'), who) || flatArt.portrait(who);
    A.hero = o => { o = o || {}; const a = (o.anim || 'anim-idle').replace('anim-', ''); return img(W3.snap(o.who || 'sihat', 'full', a), o.who) || flatArt.hero(o); };
    A.blob = happy => img(W3.snap(happy ? 'buddy' : 'blob', 'full'), 'blob') || flatArt.blob(happy);
    A.tired = () => img(W3.snap('sihat', 'full', 'tired'), 'tired') || flatArt.tired();
  }
  const stage = document.getElementById('stage');
  const sceneEl = document.getElementById('scene');
  const fx = document.getElementById('fx');
  const sub = document.getElementById('subtitle');
  const subText = sub.querySelector('.text');

  /* ---------- Fit the 1280x720 stage to any screen ---------- */
  let scale = 1;
  function fit() {
    scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
    stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
  }
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', () => setTimeout(fit, 250));
  if (window.visualViewport) window.visualViewport.addEventListener('resize', fit);
  // phones and tablets: bigger touch buttons, touch hints instead of keyboard hints
  const TOUCH = (window.matchMedia && matchMedia('(pointer: coarse)').matches) || 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  document.body.classList.toggle('touch', TOUCH);
  window.IS_TOUCH = TOUCH;
  document.addEventListener('gesturestart', e => e.preventDefault());       // no pinch zoom on iPad / iPhone
  document.addEventListener('dblclick', e => e.preventDefault());
  // the stage must never scroll (focusing a button near the edge could move it)
  stage.addEventListener('scroll', () => { stage.scrollTop = 0; stage.scrollLeft = 0; });
  fit();

  const DEMO = new URLSearchParams(location.search).has('demo');

  /* ---------- Saved progress ---------- */
  const KEY = 'healthyHeroAdventure.v1';
  const defaults = () => ({ badges: { food: false, plate: false, move: false, home: false, boss: false }, stars: {}, mapAt: 0, name: '', pledges: [false, false, false, false], seenIntro: false });
  let state = (function () {
    try { const s = JSON.parse(localStorage.getItem(KEY)); return s ? Object.assign(defaults(), s) : defaults(); }
    catch (e) { return defaults(); }
  })();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode */ } };

  /* ---------- Small helpers ---------- */
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
  function add(html, parent) { const e = el(html); (parent || sceneEl).appendChild(e); return e; }
  function hit(node, x, y) { const r = node.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; }
  function toStage(cx, cy) { const r = stage.getBoundingClientRect(); return { x: (cx - r.left) / scale, y: (cy - r.top) / scale }; }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function shake(node) { node.classList.remove('shake'); void node.offsetWidth; node.classList.add('shake'); }

  function itemHTML(id, x, y, cls) {
    const f = FOODS[id];
    return `<div class="item ${cls || ''}" data-id="${id}" style="left:${x}px;top:${y}px">
      <div class="art">${A.art(id)}</div><div class="label">${f.en}<small>${f.ms}</small></div></div>`;
  }

  /* ---------- Scene control ---------- */
  const TRACK = { level3: 'bgm_move', boss: 'bgm_boss', runner: 'bgm_move', arcade: 'bgm_move' };      // every other scene uses bgm_main
  const iris = document.getElementById('iris');
  let token = 0, cleanups = [], curScene = '', prevScene = '', curArg;
  let botApi = {}, demoResume = {};      // hooks for the auto-play demo (see DEMO section)
  let auto = null;                         // the running demo: { key, ret: { scene, arg } }
  const alive = t => t === token;
  function onCleanup(f) { cleanups.push(f); }
  function go(name, arg, keepAuto) {
    if (!keepAuto) auto = null;           // leaving by Home, Quit or a button ends a demo
    const t = ++token;
    cleanups.forEach(f => { try { f(); } catch (e) { /* ignore */ } });
    cleanups = [];
    S.stopVoice(); setSub('');
    iris.classList.add('closed');
    S.startMusic(trackFor(name));
    setTimeout(() => {
      if (t !== token) return;
      fx.innerHTML = '';
      sceneEl.innerHTML = '';
      sceneEl.className = 'scene scene-' + name;
      stage.dataset.scene = name;
      prevScene = curScene; curScene = name; curArg = arg; W3.crumb(name);
      botApi = {}; demoResume = {};
      SCENES[name](t, arg);
      setTimeout(() => iris.classList.remove('closed'), 60);
    }, 430);
  }

  /* ---------- Narration + subtitles ---------- */
  /* After a line finishes, the subtitle shrinks to a small "hear it again"
     button in the corner so it never hides the activity underneath. */
  let lastLine = null, lastOpt = {}, subTok = 0;
  const face = sub.querySelector('.face');
  /* ---------- Three languages: English voice, subtitles in EN + BM + 中文 ---------- */
  // all = three languages, en = English only, ms = Bahasa Melayu, zh = 中文 (the voice is always English)
  const LANGS = ['all', 'en', 'ms', 'zh'];
  const LANG_TXT = { all: 'EN<br>BM 中', ms: 'BM', zh: '中文', en: 'EN' };
  // English is the main language of the game: start in English only (the button still offers BM, 中文 and all three)
  if (!LANGS.includes(state.lang) || state.langV !== 2) { state.lang = 'en'; state.langV = 2; save(); }
  window.langMode = () => state.lang;
  const zhOn = () => state.lang === 'all' || state.lang === 'zh';
  const msOn = () => state.lang === 'all' || state.lang === 'ms';
  // the player's own volume and brightness (Menu > Settings)
  const applyLooks = () => {
    const v = state.vol || {}; ['music', 'sfx', 'voice'].forEach(k => S.setVol && S.setVol(k, v[k] == null ? 1 : v[k]));
    document.documentElement.style.setProperty('--bright', state.bright || 1);
    stage.classList.toggle('bright-on', !!state.bright && Math.abs(state.bright - 1) > .01);     // no filter at normal brightness: it costs a second full picture on phones
  };
  applyLooks();
  window.msOn = msOn;
  window.zhFor = text => {
    if (!zhOn() || !text) return '';
    const t = String(text).replace(/\uFE0E/g, '').trim();
    return (window.UI_ZH[t] || window.UI_ZH[t.replace(/^\d+\.\s*/, '')] || '').replace(/\u25B6/g, '\u25B6\uFE0E');
  };
  const btnLang = document.getElementById('btn-lang');
  function applyLang() {
    btnLang.innerHTML = `<span>${LANG_TXT[state.lang]}</span>`;
    ['all', 'ms', 'zh', 'en'].forEach(l => stage.classList.toggle('lang-' + l, state.lang === l));
  }
  btnLang.onclick = () => {
    S.sfx('click');
    state.lang = LANGS[(LANGS.indexOf(state.lang) + 1) % LANGS.length]; save(); applyLang();
    document.querySelectorAll('#stage .zh').forEach(z => z.remove());
    document.querySelectorAll('#stage .enx').forEach(e => { if (e.tagName === 'SPAN' && e.className === 'enx') e.replaceWith(...e.childNodes); else e.classList.remove('enx'); });
    document.querySelectorAll('#stage .main-line').forEach(e => e.classList.remove('main-line'));
    zhPass(stage);
    if (curScene !== 'map' && curScene !== 'title' && curScene) floatText(640, 200, { all: 'English · Bahasa Melayu · 中文', en: 'English', ms: 'Bahasa Melayu', zh: '中文' }[state.lang], 'combo');
    if (lastLine && !sub.classList.contains('hidden')) setSub(L[lastLine], window.speakerOf(lastLine), lastLine);
    if (curScene === 'map' || curScene === 'title') go(curScene, curArg);    // redraw the 3D signs
  };
  applyLang();
  // Every English word on screen that has a Chinese version gets it added below.
  function zhNode(tn) {
    const p = tn.parentNode;
    if (!p || p.nodeType !== 1 || p.closest('.zh, .no-zh, .enx, #subtitle, script, style, svg, textarea')) return;
    const zh = window.zhFor(tn.nodeValue);
    if (!zh) return;
    let after = tn;
    const nx = tn.nextSibling;
    if (nx && nx.nodeType === 1 && nx.tagName === 'SMALL' && !nx.classList.contains('zh')) after = nx;
    if (after.nextSibling && after.nextSibling.nodeType === 1 && after.nextSibling.classList.contains('zh')) return;
    const z = document.createElement('small'); z.className = 'zh'; z.textContent = zh;
    p.insertBefore(z, after.nextSibling);
  }
  // a <small> line without numbers is (almost always) the Bahasa Melayu line: mark it so it can be hidden
  function msMark(root) {
    if (root.nodeType !== 1) return;
    const list = root.tagName === 'SMALL' ? [root] : root.querySelectorAll('small');
    list.forEach(el => { if (!el.classList.contains('zh') && !el.classList.contains('mt-zh') && !el.classList.contains('keep') && !/[0-9]/.test(el.textContent)) el.classList.add('msx'); });
  }
  // BM or 中文 only: hide the English words that have a translation right after them
  function enHide(root) {
    if (root.nodeType !== 1 || (state.lang !== 'ms' && state.lang !== 'zh')) return;
    const sel = state.lang === 'ms' ? 'small.msx' : 'small.zh';
    const list = root.matches && root.matches(sel) ? [root] : root.querySelectorAll(sel);
    list.forEach(sm => {
      let pv = sm.previousSibling;
      while (pv && ((pv.nodeType === 3 && !pv.nodeValue.trim()) || (pv.nodeType === 1 && pv.tagName === 'SMALL') || (pv.nodeType === 1 && pv.tagName === 'BR'))) pv = pv.previousSibling;
      if (!pv || (pv.nodeType === 1 && pv.classList.contains('enx'))) return;
      if (pv.nodeType === 3) { const sp = document.createElement('span'); sp.className = 'enx'; pv.parentNode.insertBefore(sp, pv); sp.appendChild(pv); }
      else if (pv.nodeType === 1 && !pv.querySelector('svg, img, canvas') && pv.textContent.trim()) pv.classList.add('enx');
      sm.classList.add('main-line');
    });
  }
  function zhPass(root) {
    if (root.nodeType === 1 && root.classList.contains('enx')) return;
    msMark(root);
    enHide(root);
    if (!zhOn()) return;
    if (root.nodeType === 3) { zhNode(root); if (root.parentNode) enHide(root.parentNode); return; }
    if (root.nodeType !== 1 || root.classList.contains('zh')) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const list = []; while (w.nextNode()) list.push(w.currentNode);
    list.forEach(zhNode);
    enHide(root);
  }
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(zhPass))).observe(stage, { childList: true, subtree: true });

  /* ---------- Short captions: a long line is shown one or two sentences at a time, in step with the voice ---------- */
  const CAP_MAX = 82;                                                     // letters on screen at once (a Chinese character counts as 2)
  const capLen = t => t.length + (t.match(/[\u4e00-\u9fff]/g) || []).length;
  const sentences = t => (t.match(/[^.!?。！？]+[.!?。！？]+["”’)]*\s*|[^.!?。！？]+$/g) || [t]).map(x => x.trim()).filter(Boolean);
  function captionParts(t) {
    const out = [];
    sentences(t).forEach(x => { const l = out.length - 1; if (l >= 0 && capLen(out[l]) + capLen(x) < CAP_MAX) out[l] += ' ' + x; else out.push(x); });
    return out;
  }
  /* cut a translation at the same places (ends = where each part of the main line ends, 0..1) */
  function captionMatch(t, ends) {
    let bits = sentences(t);
    if (bits.length < ends.length) bits = bits.flatMap(x => x.match(/[^,，;；]+[,，;；]?\s*/g) || [x]);
    const all = bits.reduce((n, x) => n + capLen(x), 0), out = ends.map(() => ''); let at = 0;
    bits.forEach(x => { const mid = (at + capLen(x) / 2) / all; at += capLen(x); let k = ends.findIndex(e => mid <= e); if (k < 0) k = ends.length - 1; out[k] += (out[k] ? ' ' : '') + x.trim(); });
    return out.map((x, k) => x || out.slice(0, k).reverse().find(Boolean) || out.find(Boolean) || '');
  }
  /* move each cut to the nearest pause in the recording */
  function captionCuts(id, ends) {
    const env = window.LIPS && window.LIPS[id]; if (!env) return ends;
    return ends.map((e, k) => {
      if (k === ends.length - 1) return 1;
      let best = e, score = 2;
      for (const m of env.matchAll(/0{3,}/g)) {
        const end = (m.index + m[0].length) / env.length, far = Math.abs((end - e) * env.length / window.LIPS_FPS);
        if (far < 1.6 && m[0].length - far * 3 > score) { score = m[0].length - far * 3; best = end; }
      }
      return best;
    });
  }
  function setSub(text, who, id) {
    subTok++;
    let ms = id && msOn() ? window.LINES_MS[id] : '';
    let zh = id && zhOn() ? window.LINES_ZH[id] : '';
    let main = text;
    // one language chosen: show only that language
    if (state.lang === 'ms' && ms) { main = ms; ms = ''; }
    if (state.lang === 'zh' && zh) { main = zh; zh = ''; }
    const parts = text ? captionParts(main) : [''], sum = parts.reduce((n, x) => n + capLen(x), 0) || 1;
    let run = 0; const ends = parts.map(x => (run += capLen(x)) / sum); ends[ends.length - 1] = 1;
    const msP = ms ? captionMatch(ms, ends) : null, zhP = zh ? captionMatch(zh, ends) : null;
    const show = k => { subText.innerHTML = text ? `<span class="en">${esc(parts[k])}</span>` + (msP ? `<span class="tr ms">${esc(msP[k])}</span>` : '') + (zhP ? `<span class="tr zh-line">${esc(zhP[k])}</span>` : '') : ''; };
    show(0);
    if (parts.length > 1) {
      const my = subTok, cuts = captionCuts(id, ends), t0 = performance.now(), est = auto ? main.length * 55 : Math.max(1600, text.split(/\s+/).length * 450);
      let k = 0;
      const timer = setInterval(() => {
        if (my !== subTok) { clearInterval(timer); return; }
        const p = S.progress(), at = p === null ? (performance.now() - t0) / est : p;
        while (k < parts.length - 1 && at >= cuts[k]) show(++k);
        if (k === parts.length - 1) clearInterval(timer);
      }, 100);
    }
    sub.classList.toggle('multi', !!(ms || zh));
    sub.classList.toggle('long', parts.some(x => capLen(x) > 95));
    who = who && who !== 'narrator' ? who : '';
    if (sub.dataset.who !== who) { sub.dataset.who = who; face.innerHTML = who ? A.portrait(who) : ''; }
    sub.classList.remove('collapsed');
    sub.classList.toggle('hidden', !text);
  }
  function collapseLater(p) {
    const my = subTok;
    p.then(() => setTimeout(() => { if (my === subTok && subText.textContent) sub.classList.add('collapsed'); }, 1500));
  }
  S.onMouth((who, open) => {
    W3.setTalk(who, open);
    if (who && open > .12) { stage.dataset.talk = who; stage.style.setProperty('--mouth', (.45 + open * .75).toFixed(2)); }
    else delete stage.dataset.talk;
  });
  function say(id, opt) {
    opt = opt || {};
    if (auto) { if (opt.sub !== false) setSub(L[id], window.speakerOf(id), id); return new Promise(r => setTimeout(r, Math.min(2000, 500 + (L[id] || '').length * 15))); }
    lastLine = id; lastOpt = opt;
    if (opt.sub !== false) setSub(L[id], window.speakerOf(id), id);
    else if (!sub.classList.contains('hidden')) { subTok++; sub.classList.add('collapsed'); }
    const p = S.say(id, L[id], opt);
    if (opt.sub !== false) collapseLater(p);
    return p;
  }
  sub.querySelector('.icon-btn').addEventListener('click', () => {
    if (!lastLine) return;
    S.sfx('click');
    if (lastOpt.sub !== false) setSub(L[lastLine], window.speakerOf(lastLine), lastLine);
    const p = S.say(lastLine, L[lastLine], lastOpt);
    if (lastOpt.sub !== false) collapseLater(p);
  });

  /* ---------- Top bar ---------- */
  const btnHome = document.getElementById('btn-home');
  const btnMusic = document.getElementById('btn-music');
  const btnFull = document.getElementById('btn-full');
  btnHome.innerHTML = A.icon('home');
  btnMusic.innerHTML = A.icon('music');
  btnFull.innerHTML = A.icon('full');
  sub.querySelector('.icon-btn').innerHTML = A.icon('speaker');
  const btnCC = document.getElementById('btn-cc');
  if (state.cc === undefined) state.cc = true;
  function applyCC() {
    btnCC.innerHTML = `<span class="cc-txt">CC</span>`;
    btnCC.classList.toggle('off', !state.cc);
    btnCC.title = state.cc ? 'Captions on' : 'Captions off';
    stage.classList.toggle('cc-off', !state.cc);
  }
  applyCC();
  btnCC.onclick = () => {
    S.sfx('click'); state.cc = !state.cc; save(); applyCC();
    floatText(640, 200, state.cc ? 'Captions ON · Sari kata ON' : 'Captions OFF · Sari kata OFF', 'combo');
  };
  btnHome.onclick = () => { S.sfx('click'); go(curScene === 'map' ? 'title' : 'map'); };      // from a game: back to the island; from the island: the title screen
  btnMusic.onclick = () => {
    const on = S.toggleMusic();
    btnMusic.innerHTML = A.icon(on ? 'music' : 'musicOff');
    btnMusic.classList.toggle('off', !on);
  };
  // other buttons in the top row stop just before the round buttons on the right, however many there are
  const barR = btnFull.parentNode;
  const barRoom = () => stage.style.setProperty('--bar', (barR.offsetWidth ? barR.offsetWidth + 28 : 28) + 'px');
  if (window.ResizeObserver) new ResizeObserver(barRoom).observe(barR);
  setTimeout(barRoom, 0);
  const de = document.documentElement;
  const canFull = !!(de.requestFullscreen || de.webkitRequestFullscreen);
  if (!canFull) btnFull.style.display = 'none';          // iPhone Safari has no full screen: add the game to the home screen instead
  btnFull.onclick = () => {
    S.sfx('click');
    const on = document.fullscreenElement || document.webkitFullscreenElement;
    if (!on) { (de.requestFullscreen || de.webkitRequestFullscreen).call(de); try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) { } }
    else (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  };
  document.addEventListener('pointerdown', () => S.unlock());

  /* ---------- Effects ---------- */
  function confetti(n) {
    const colors = ['#E63946', '#FFD166', '#2A9D8F', '#4D96FF', '#F77F00', '#9B5DE5', '#52B788'];
    for (let i = 0; i < (n || 90); i++) {
      const c = document.createElement('div');
      c.className = 'confetti';
      c.style.left = (Math.random() * 1280) + 'px';
      c.style.background = colors[i % colors.length];
      c.style.animationDuration = (2.2 + Math.random() * 2) + 's';
      c.style.animationDelay = (Math.random() * .7) + 's';
      fx.appendChild(c);
      setTimeout(() => c.remove(), 5500);
    }
  }

  function addHero(x, y, w, anim, mood, who) {
    return add(`<div class="hero-wrap" style="left:${x}px;top:${y}px;width:${w}px">${A.hero({ anim, mood, who })}</div>`);
  }
  const addFriends = list => list.map(([who, x, y, w, anim]) => addHero(x, y, w, anim || 'anim-idle', 'happy', who));
  /* little stars that fly out from a point on the stage */
  function burst(x, y, n) {
    const col = ['#FFD166', '#FF7EB6', '#7CC6FE', '#8EE3B0', '#fff'];
    for (let i = 0; i < (n || 14); i++) {
      const a = i / (n || 14) * 6.283 + Math.random() * .4, d = 70 + Math.random() * 80;
      const p = add(`<svg class="spark" viewBox="0 0 20 20" style="left:${x - 13}px;top:${y - 13}px"><path d="M10 0 L12.6 7 L20 7.6 L14.2 12.4 L16.2 20 L10 15.6 L3.8 20 L5.8 12.4 L0 7.6 L7.4 7Z" fill="${col[i % 5]}"/></svg>`, fx);
      p.animate([{ transform: 'scale(.3)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px) scale(1.1) rotate(200deg)`, opacity: 1, offset: .6 },
        { transform: `translate(${Math.cos(a) * d * 1.15}px,${Math.sin(a) * d * 1.15 + 40}px) scale(0) rotate(300deg)`, opacity: 0 }], { duration: 750, easing: 'ease-out' });
      setTimeout(() => p.remove(), 740);
    }
  }
  const middle = n => { const r = n.getBoundingClientRect(); return toStage(r.left + r.width / 2, r.top + r.height / 2); };
  const burstOn = node => { const p = middle(node); burst(p.x, p.y); };
  /* a hand that shows how to drag; it leaves as soon as the child touches the screen */
  function hintHand(x1, y1, x2, y2) {
    const h = add(`<div class="hint-hand" style="left:${x1}px;top:${y1}px"><svg viewBox="0 0 60 70"><path d="M20 36 V10 Q20 3 26 3 Q32 3 32 10 V30 Q33 26 38 27 Q42 28 42 32 Q44 29 48 30 Q52 32 52 37 V50 Q52 66 36 67 H30 Q22 67 17 58 L6 41 Q4 36 9 34 Q13 33 17 38Z" fill="#fff" stroke="#264653" stroke-width="3.5" stroke-linejoin="round"/></svg></div>`);
    h.animate([{ transform: 'none', opacity: 0 }, { transform: 'scale(.9)', opacity: 1, offset: .2 },
      { transform: `translate(${x2 - x1}px,${y2 - y1}px) scale(.9)`, opacity: 1, offset: .75 }, { transform: `translate(${x2 - x1}px,${y2 - y1}px)`, opacity: 0 }], { duration: 2400, iterations: Infinity, easing: 'ease-in-out' });
    const off = () => { h.remove(); document.removeEventListener('pointerdown', off, true); };
    document.addEventListener('pointerdown', off, true);
    onCleanup(off);
  }
  const starRow = n => [1, 2, 3].map(i => `<span class="st ${i <= n ? 'on' : ''}">${A.bigStar()}</span>`).join('');
  /* three-star goals: each game lists 3 goals, one star for each goal met; stars unlock rewards in the Hero Shop */
  if (!state.arcStars) state.arcStars = {};
  const totalStars = () => Object.values(state.stars || {}).reduce((a, b) => a + b, 0) + Object.values(state.arcStars || {}).reduce((a, b) => a + b, 0);
  const goalList = goals => `<div class="goal-list">${goals.map(([txt, ok]) => `<div class="goal ${ok ? 'ok' : ''}"><span>${ok ? '&#9733;' : '&#9734;'}</span>${txt}</div>`).join('')}</div>`;
  const STAR_REWARDS = [[6, 'shirt', 'star', 'Star Shirt'], [12, 'cape', 'galaxy', 'Galaxy Cape'], [20, 'cape', 'rainbow', 'Rainbow Cape'], [26, 'pet', 'buddy', 'Mini Buddy pet']];
  function starUnlocks(before) {
    const now = totalStars(), got = STAR_REWARDS.filter(([n]) => before < n && now >= n);
    got.forEach(([, cat, id]) => { if (!state.owned.includes(cat + ':' + id)) state.owned.push(cat + ':' + id); });
    save();
    return got.length ? `<div class="res-unlock">&#127873; Unlocked: <b>${got.map(g => g[3]).join(', ')}</b>! Wear it in the Hero Shop.</div>` : '';
  }
  const nextReward = () => { const n = totalStars(), r = STAR_REWARDS.find(([k]) => n < k); return r ? `<div class="res-next">&#9733; ${n} stars &middot; ${r[0] - n} more to unlock the <b>${r[3]}</b></div>` : `<div class="res-next">&#9733; ${n} stars &middot; all rewards unlocked!</div>`; };
  function heroAnim(wrap, anim, ms) {
    const s = wrap.querySelector('svg.hero');
    if (!s) return;
    const set = a => s.setAttribute('class', s.getAttribute('class').replace(/anim-\w+/, a));
    set(anim);
    const my = s._anim = (s._anim || 0) + 1;
    if (ms) setTimeout(() => { if (s.isConnected && s._anim === my) set('anim-idle'); }, ms);
  }

  const BADGE_NAMES = {
    food: ['Food Smart', 'Pintar Makanan'], plate: ['Plate Master', 'Juara Pinggan'],
    move: ['Super Mover', 'Super Aktif'], home: ['Healthy Habits', 'Tabiat Sihat'], boss: ['Healthy Hero', 'Wira Sihat']
  };
  function award(t, key, mistakes, next, goals) {
    if (auto) { endDemo(); return; }
    const got = goals ? Math.max(1, goals.filter(g => g[1]).length) : mistakes <= 1 ? 3 : mistakes <= 4 ? 2 : 1;
    const before = totalStars();
    state.badges[key] = true; state.stars[key] = Math.max(got, state.stars[key] || 0); save();
    const unl = starUnlocks(before);
    const xp = got * 20, up = addXP(xp), coins = addCoins(got * 25);
    const ov = add(`<div class="overlay"><div class="card award ${goals ? 'has-goals' : ''} pop">
      <div class="award-badge">${A.badge(key, true)}</div>
      <h2>${BADGE_NAMES[key][0]}</h2><p class="ms">${BADGE_NAMES[key][1]}</p>
      <div class="stars">${starRow(got)}</div>
      ${goals ? goalList(goals) : ''}${unl}${nextReward()}
      <p class="xp-gain">+${xp} XP &middot; <span class="coin-ico">${A.art('coin')}</span>+${coins}${up ? ` &middot; Rank up: ${RANKS[up][1]}!` : ''}</p>
      <button class="btn green">Continue &#9654;&#xFE0E;</button></div></div>`);
    S.sfx('fanfare'); confetti();
    for (let i = 0; i < got; i++) setTimeout(() => { if (alive(t)) S.sfx('ding', i); }, 1150 + i * 350);
    ov.querySelector('button').onclick = () => { S.sfx('click'); go(next || 'map'); };
    say('badge_' + key);
  }

  /* ---------- Drag & drop (mouse + touch), with tap fallback ---------- */
  function draggable(node, o) {
    let pid = null, sx = 0, sy = 0, left = 0, top = 0, moved = false;
    node.addEventListener('pointerdown', e => {
      if (o.canDrag && !o.canDrag()) return;
      e.preventDefault();
      pid = e.pointerId; node.setPointerCapture(pid);
      sx = e.clientX; sy = e.clientY; left = node.offsetLeft; top = node.offsetTop; moved = false;
      node.classList.remove('returning');
    });
    node.addEventListener('pointermove', e => {
      if (e.pointerId !== pid) return;
      const dx = (e.clientX - sx) / scale, dy = (e.clientY - sy) / scale;
      if (!moved && Math.hypot(dx, dy) > 8) { moved = true; node.classList.add('dragging'); S.sfx('pop'); }
      if (moved) { node.style.left = (left + dx) + 'px'; node.style.top = (top + dy) + 'px'; if (o.onMove) o.onMove(e.clientX, e.clientY); }
    });
    const end = (e, cancel) => {
      if (e.pointerId !== pid) return;
      pid = null; node.classList.remove('dragging'); if (o.onMove) o.onMove(-1, -1);
      if (!moved) { if (!cancel && o.onTap) o.onTap(); return; }
      const ok = !cancel && o.onDrop(e.clientX, e.clientY);
      if (!ok && node.isConnected) {
        node.classList.add('returning');
        node.style.left = left + 'px'; node.style.top = top + 'px';
        setTimeout(() => node.classList.remove('returning'), 350);
        if (o.onReturn) o.onReturn();
      }
    };
    node.addEventListener('pointerup', e => end(e, false));
    node.addEventListener('pointercancel', e => end(e, true));
  }

  /* ======================================================
     SCENES
     ====================================================== */
  const SCENES = {};

  /* ======================================================
     STICKERS (Hero Book) - every food and activity a child meets becomes a sticker
     ====================================================== */
  const BOOK_FOODS = window.L1_POOL.slice();
  const BOOK_ACTS = window.ACTIVITIES.map(a => a.id);
  if (!state.book) state.book = {};
  let toastT = null;
  function unlock(id) {
    if (auto) return;
    if (state.book[id] || !BOOK_FOODS.concat(BOOK_ACTS).includes(id)) return;
    state.book[id] = 1; save();
    let tst = document.querySelector('.sticker-toast');
    if (!tst) tst = add('<div class="sticker-toast"></div>', stage);
    tst.innerHTML = `<span class="pic">${A.art(id)}</span><span>New sticker!<small>Pelekat baharu!</small></span>`;
    tst.classList.remove('show'); void tst.offsetWidth; tst.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => tst.classList.remove('show'), 2300);
  }
  const hearts = n => Array.from({ length: 3 }, (_, i) => `<svg class="heart ${i < n ? 'on' : ''}" viewBox="0 0 40 36"><path d="M20 34 L5 19 Q-2 11 4 5 Q11 -1 20 8 Q29 -1 36 5 Q42 11 35 19Z"/></svg>`).join('');
  // a fun-fact card that stays long enough to read (taps on animals and boats); a new one replaces the old one
  let factEl = null, factT = 0;
  function factPop(en, ms, icon) {
    if (factEl) factEl.remove(); clearTimeout(factT);
    const main = state.lang === 'ms' ? ms : en, sub = state.lang === 'all' && ms ? `<small>${ms}</small>` : '';
    const sparks = [...Array(8)].map((_, i) => { const a = i / 8 * 6.283; return `<em style="left:47px;top:50%;--dx:${Math.cos(a) * 46}px;--dy:${Math.sin(a) * 40}px;animation-delay:.25s"></em>`; }).join('');
    factEl = add(`<div class="fact-pop"><b>${icon || '💡'}</b><span>${main}${sub}</span>${sparks}<i></i></div>`, fx);
    const me = factEl, close = () => { if (me.classList.contains('out')) return; me.classList.add('out'); setTimeout(() => me.remove(), 350); };
    factT = setTimeout(close, 4200); me.addEventListener('pointerdown', e => { e.stopPropagation(); clearTimeout(factT); close(); });
    S.sfx('pop');
    if (window.HELPER) window.HELPER.react('combo');
  }
  function floatText(x, y, text, cls) {
    if (window.HELPER && cls) window.HELPER.react(cls);
    const f = add(`<div class="float-txt ${cls || ''}" style="left:${x}px;top:${y}px">${text}</div>`, fx);
    setTimeout(() => f.remove(), 1100);
  }
  /* ---------- Buddy, the helper: a little friend in the corner of the games who gives tips and cheers ---------- */
  const HELP_TIPS = {
    runner: ['Healthy food fills up your energy bar!', 'Water gives the most energy: +25!', 'Junk food makes your energy crash.', 'Jump over sofas, TVs and game consoles!'],
    sugar: ['Drinks with syrup, sweet milk or soda often hide lots of sugar.', 'Plain water and plain milk have no added sugar.', 'Kids should have less than 6 teaspoons of added sugar a day.', 'Look at the cups: a big cup holds more sugar!'],
    lunch: ['A balanced lunch: rice or bread, fish or egg, fruits or vegetables and a healthy drink.', 'Plain water is free and the healthiest drink!', 'Check your money before you buy.', 'Fried food and sweet drinks are sometimes food.'],
    beach: ['Hot sun? Drink plain water!', 'Sweet drinks make you thirstier.', 'Stand on the red ring to hit the ball.', 'Watermelon is juicy fruit: good for a hot day!'],
    boss: ['Healthy food (green ring) = ammo. Junk food (red ring) = the Blob gets stronger!', 'Walk around the pink bomb circles!', 'Green paint makes you faster.', 'Grab the water bottle for a shield!'],
    sort: ['Everyday food: fruits, vegetables, rice, fish, eggs and plain milk.', 'Sometimes food: sweets, fried snacks and sweet drinks.', 'Packet juice has lots of sugar: it is a sometimes drink.']
  };
  const CHEERS = ['Awesome!', 'You are a super hero!', 'Keep it up!', 'Great job!', 'Wow, so healthy!'];
  const KEEP = ['Oops! You can do it!', 'Try again, hero!', 'Mistakes help us learn!'];
  function helperFor(t, key) {
    if (window.HELPER && window.HELPER.t === t) return window.HELPER;
    const tips = HELP_TIPS[key] || [];
    const el = add(`<div class="helper no-zh"><div class="hl-face">${A.blob(true)}</div><div class="hl-bubble hidden"><b>Buddy</b><span></span></div></div>`, stage);
    const bub = el.querySelector('.hl-bubble'), txt = bub.querySelector('span');
    let hideT = null, lastAt = 0, tipI = 0;
    const H = {
      say(text, mood, force) {
        const now = Date.now(); if (!force && now - lastAt < 4500) return; lastAt = now;
        txt.textContent = (state.lang === 'zh' && window.UI_ZH[text]) ? window.UI_ZH[text] : text;
        bub.className = 'hl-bubble ' + (mood || 'tip');
        el.classList.remove('bounce'); void el.offsetWidth; el.classList.add('bounce');
        for (let i = 0; i < 5; i++) { const sp = document.createElement('i'); sp.className = 'hl-spark'; sp.style.setProperty('--a', (i * 72) + 'deg'); el.querySelector('.hl-face').appendChild(sp); setTimeout(() => sp.remove(), 800); }
        clearTimeout(hideT); hideT = setTimeout(() => bub.classList.add('hidden'), 4200);
      },
      tip(force) { if (tips.length) H.say(tips[tipI++ % tips.length], 'tip', force); },
      react(cls) {
        if (cls === 'bad') { if (Math.random() < .35) H.say(KEEP[Math.floor(Math.random() * KEEP.length)], 'warn'); }
        else if (cls === 'combo') H.say(CHEERS[Math.floor(Math.random() * CHEERS.length)], 'cheer');
      }
    };
    el.querySelector('.hl-face').onclick = () => { S.sfx('pop'); H.tip(true); };
    H.t = t; window.HELPER = H;
    onCleanup(() => { clearTimeout(hideT); el.remove(); if (window.HELPER === H) window.HELPER = null; });
    return H;            // tips only when the player taps Buddy: no reading in the middle of the game
  }
  async function countdown(t) {
    const c = add('<div class="countdown"></div>', fx);
    for (const n of ['3', '2', '1', 'GO!']) {
      if (!alive(t)) break;
      c.textContent = n; c.classList.remove('beat'); void c.offsetWidth; c.classList.add('beat');
      S.sfx(n === 'GO!' ? 'go' : 'tick');
      await sleep(n === 'GO!' ? 600 : 800);
    }
    c.remove();
  }

  /* ---------- "How to play" card ----------
     Opens before every game (not when the same game is played again straight away),
     and any time from the "?" button. While it is open the 3D world is paused. */
  const HAND = `<svg viewBox="0 0 60 70"><path d="M20 36 V10 Q20 3 26 3 Q32 3 32 10 V30 Q33 26 38 27 Q42 28 42 32 Q44 29 48 30 Q52 32 52 37 V50 Q52 66 36 67 H30 Q22 67 17 58 L6 41 Q4 36 9 34 Q13 33 17 38Z" fill="#fff" stroke="#264653" stroke-width="3.5" stroke-linejoin="round"/></svg>`;
  function howPic(list) {
    let out = '', hand = '';
    list.forEach(p => {
      const [k, a, b] = p.split(':');
      if (k === 'art') out += `<span class="hp-art">${A.art(a)}</span>`;
      else if (k === 'basket') out += `<span class="hp-basket">${A.basket(a)}${b ? `<em style="background:${a}">${b}</em>` : ''}</span>`;
      else if (k === 'plate') out += `<span class="hp-art">${A.plateMini()}</span>`;
      else if (k === 'blob' || k === 'buddy') out += `<span class="hp-blob">${A.blob(k === 'buddy')}</span>`;
      else if (k === 'kid') out += `<span class="hp-kid">${A.hero({ who: a, anim: b || 'anim-idle' })}</span>`;
      else if (k === 'card') out += `<span class="hp-card">${A.icon('star')}</span>`;
      else if (k === 'key') out += `<span class="hp-key${a.length > 2 ? ' wide' : ''}">${a}</span>`;
      else if (k === 'txt') out += `<span class="hp-txt">${p.slice(4)}</span>`;
      else if (k === 'ok' || k === 'no') out = out.replace(/<\/span>$/, `<i class="hp-${k}">${k === 'ok' ? '&#10004;&#xFE0E;' : '&#10008;'}</i></span>`);
      else if (k === 'star') out += `<span class="hp-icon">${A.bigStar()}</span>`;
      else if (k === 'cube') out += `<span class="hp-icon">${A.art('sugarCube')}</span>`;
      else if (k === 'coin') out += `<span class="hp-icon">${A.art('coin')}</span>`;
      else if (k === 'arrow') out += `<span class="hp-arrow">&#10140;</span>`;
      else if (k === 'vs') out += `<span class="hp-vs">VS</span>`;
      else if (k === 'heart') out += `<span class="hp-icon">${hearts(1).split('</svg>')[0]}</svg></span>`;
      else hand = `<span class="hp-hand ${k}">${HAND}</span>`;     // tap, drag, move, swipe
    });
    return `<div class="hp-row">${out}</div>${hand}`;
  }
  function howCard(key, manual) {
    const H = window.HOWTO[key];
    return new Promise(resolve => {
      if (manual) W3.setPaused(true);
      document.querySelectorAll('.hint-hand').forEach(h => h.style.visibility = 'hidden');
      const ov = add(`<div class="overlay howto-ov"><div class="card howto pop">
        <div class="ht-head"><span class="ht-chip">? How to play <small class="msx">Cara bermain</small></span>
          <h2>${H.en}<small class="msx">${H.ms}</small></h2></div>
        <div class="ht-steps">${H.steps.map((st, i) => `<div class="ht-step" style="animation-delay:${.15 + i * .18}s">
          <b class="ht-num">${i + 1}</b><div class="ht-pic">${howPic(st.pic)}</div>
          <p>${st.en}<small class="msx">${st.ms}</small></p></div>`).join('')}</div>
        <div class="ht-notes"><div class="ht-goal"><span>${A.bigStar()}</span><p>${H.goal}<small class="msx">${H.goalMs}</small></p></div>
          <div class="ht-tip"><span>!</span><p>${H.tip}<small class="msx">${H.tipMs}</small></p></div></div>
        <div class="ht-btns"><button class="icon-btn ht-say" title="Hear it again">${A.icon('speaker')}</button>
          ${BOTS[key] ? `<button class="btn ht-demo">&#9654;&#xFE0E; Watch demo<small class="msx">Tonton demo</small></button>` : ''}
          <button class="btn green ht-go">${manual ? 'Back to the game<small class="msx">Kembali ke permainan</small>' : 'Let\'s play!<small class="msx">Jom main!</small>'} &#9654;&#xFE0E;</button></div></div></div>`);
      const read = () => say('how_' + key, { sub: false });
      const db = ov.querySelector('.ht-demo');
      if (db) db.onclick = () => { S.sfx('click'); S.stopVoice(); ov.remove(); W3.setPaused(false); startDemo(key); };
      ov.querySelector('.ht-say').onclick = () => { S.sfx('click'); read(); };
      ov.querySelector('.ht-go').onclick = () => {
        S.sfx('click'); S.stopVoice(); ov.remove();
        document.querySelectorAll('.hint-hand').forEach(h => h.style.visibility = '');
        W3.setPaused(false); resolve();
      };
      read();
    });
  }
  /* sets the "?" button for this game and shows the card the first time */
  function howTo(t, key, buttonOnly) {
    let b = sceneEl.querySelector('.help-btn');
    if (!b) {
      b = add(`<button class="icon-btn help-btn" title="How to play" aria-label="How to play">?</button>`);
      onCleanup(() => W3.setPaused(false));
    }
    b.onclick = () => { if (sceneEl.querySelector('.howto-ov') || auto) return; S.sfx('click'); howCard(key, true); };
    if (auto) { if (auto.key === key && !auto.on) { auto.on = true; demoChrome(t); } return Promise.resolve(); }
    if (buttonOnly || prevScene === curScene) return Promise.resolve();
    return alive(t) ? howCard(key) : new Promise(() => {});
  }

  /* ======================================================
     3D HELPERS
     ====================================================== */
  const T3 = W3.T;
  const V3 = (x, y, z) => new T3.Vector3(x, y, z);
  function put(o, x, y, z, parent) { o.position.set(x, y, z); (parent || W3.world).add(o); return o; }
  function kidAt(who, x, z, anim, ry, s) { const k = W3.kid(who, { anim: anim || 'idle', scale: s }); put(k, x, 0, z); k.rotation.y = ry || 0; return k; }
  const act = (k, a, ms) => W3.setAnim(k, a, ms);
  const posOf = o => o.isVector3 ? o.clone() : W3.worldPos(o);
  function spark3(o, n, opt) { W3.sparks(posOf(o), n || 14, opt); }
  function float3(o, text, cls, dy) { const p = W3.toScreen(posOf(o)); floatText(p.x - 50, p.y - (dy || 60), text, cls); }
  function remove3(o) { if (o && o.parent) o.parent.remove(o); }
  function vanish(o, ms) { const s = o.scale.x; return W3.tween(ms || 300, k => o.scale.setScalar(Math.max(.001, s * (1 - k))), 'in').then(() => remove3(o)); }
  /* turn a character to face a point, then run there */
  function walkTo(k, x, z, speed) {
    const p0 = k.position.clone(), d = Math.hypot(x - p0.x, z - p0.z);
    if (d < .05) return Promise.resolve();
    k.rotation.y = Math.atan2(x - p0.x, z - p0.z);
    act(k, 'run');
    return W3.tween(d / (speed || 4) * 1000, q => { k.position.x = p0.x + (x - p0.x) * q; k.position.z = p0.z + (z - p0.z) * q; }, 'linear').then(() => act(k, 'idle'));
  }
  const turn = (k, ry, ms) => { const r0 = k.rotation.y; return W3.tween(ms || 300, q => { k.rotation.y = r0 + (ry - r0) * q; }); };

  /* ======================================================
     DEMO - "Watch demo" on every how-to card.
     The real game restarts and plays itself: a ghost hand taps,
     drags and presses keys so children can SEE how to play.
     Nothing is saved during a demo (no badges, stars, XP or coins).
     When it ends the game starts again for real.
     ====================================================== */
  const DEMO_SECS = { sort: 24, catch: 20, plate: 26, active: 18, exercise: 18, day: 26, boss: 30, memory: 22, runner: 20, sugar: 24, lunch: 26, beach: 24 };
  const ghost = { el: null, key: null };
  function ghostEl() {
    if (!ghost.el || !ghost.el.isConnected) {
      ghost.el = add(`<div class="ghost-hand" style="left:640px;top:520px">${HAND}<i class="ripple"></i></div>`, stage);
      ghost.key = add(`<div class="ghost-key hidden"></div>`, stage);
    }
    return ghost.el;
  }
  const dsleep = ms => new Promise(r => setTimeout(r, ms));
  const demoOn = (t, key) => auto && auto.key === key && alive(t);
  async function handTo(x, y, ms) {
    const h = ghostEl();
    h.style.transition = `left ${ms || 450}ms ease-in-out, top ${ms || 450}ms ease-in-out`;
    h.style.left = x + 'px'; h.style.top = y + 'px';
    await dsleep((ms || 450) + 30);
  }
  function press() { const h = ghostEl(); h.classList.remove('press'); void h.offsetWidth; h.classList.add('press'); }
  const elCenter = el => middle(el);
  const scr = o => W3.toScreen(posOf(o));
  const client = p => { const r = stage.getBoundingClientRect(); return { x: r.left + p.x * scale, y: r.top + p.y * scale }; };
  async function tapEl(el, how) {
    if (!el || !el.isConnected) return;
    const p = elCenter(el); await handTo(p.x, p.y); press();
    if (how === 'pointer') { const c = client(p); el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: c.x, clientY: c.y, pointerId: 77 })); el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, clientX: c.x, clientY: c.y, pointerId: 77 })); }
    else el.click();
    await dsleep(250);
  }
  async function tap3(obj) {
    if (!obj || !obj.parent) return;
    const p = scr(obj); await handTo(p.x, p.y); press();
    let o = obj; while (o && !o.userData.tap) o = o.parent;
    if (o) o.userData.tap({ point: W3.worldPos(obj), object: obj });
    await dsleep(250);
  }
  /* drag a 3D draggable object to a world point, the way a finger would */
  async function drag3(obj, to, ms) {
    const d = obj.userData.drag; if (!d || (d.can && !d.can())) return false;
    const from = obj.position.clone(), p0 = scr(obj);
    await handTo(p0.x, p0.y); press();
    if (d.onStart) d.onStart();
    ms = ms || 900;
    const a = W3.worldPos(obj), h = ghostEl();
    h.style.transition = 'none';
    await W3.tween(ms, k => {
      const p = a.clone().lerp(to, k); p.y += Math.sin(k * Math.PI) * .6;
      if (d.onMove) d.onMove(p);
      const s2 = W3.toScreen(p); h.style.left = s2.x + 'px'; h.style.top = s2.y + 'px';
    }, 'inOut');
    const kept = d.onDrop ? d.onDrop(to.clone()) : false;
    if (!kept && obj.parent) { const f = obj.position.clone(); W3.tween(300, k => obj.position.lerpVectors(f, from, k)); if (d.onReturn) d.onReturn(); }
    return kept;
  }
  /* press a key: shows a keycap on screen and sends the real key event */
  async function keyTap(key, label, holdMs) {
    const k = ghost.key || (ghostEl(), ghost.key);
    k.textContent = label || key; k.classList.remove('hidden', 'pop'); void k.offsetWidth; k.classList.add('pop');
    const code = key === ' ' ? 'Space' : key;
    document.dispatchEvent(new KeyboardEvent('keydown', { key, code, bubbles: true }));
    await dsleep(holdMs || 90);
    document.dispatchEvent(new KeyboardEvent('keyup', { key, code, bubbles: true }));
    clearTimeout(k._t); k._t = setTimeout(() => k.classList.add('hidden'), 700);
  }
  const waitFor = async (t, key, f, ms) => { const end = Date.now() + (ms || 30000); while (demoOn(t, key) && !f() && Date.now() < end) await dsleep(120); return demoOn(t, key) && !!f(); };
  const visible = el => el && el.isConnected && !el.closest('.hidden') && el.offsetParent !== null;

  /* ---------- the bots: one for each how-to card ---------- */
  const BOTS = {
    async beach(t) {
      if (!(await waitFor(t, 'beach', () => botApi.beach && botApi.beach.live))) return;
      const b = botApi.beach;
      while (demoOn(t, 'beach')) {
        // run to the red ring; grab water when it is close
        const w = b.drinks.find(d => d.good && Math.hypot(d.x - b.hero.position.x, d.z - b.hero.position.z) < 4);
        if (b.fl.toMe && b.fl.k < .9 && !(w && b.fl.k < .3)) b.moveTo(b.fl.b.x, b.fl.b.z + .3);
        else if (w) b.moveTo(w.x, w.z);
        await dsleep(120);
      }
    },
    async sort(t) {
      if (!(await waitFor(t, 'sort', () => botApi.sort && botApi.sort.live))) return;
      const B = botApi.sort; let n = 0;
      while (demoOn(t, 'sort')) {
        const f = B.front;
        if (f && f.z > B.ZE - 3.2) {
          const wrong = n === 2;                      // one mistake, to show what happens
          const kind = wrong ? (f.kind === 'everyday' ? 'sometimes' : 'everyday') : f.kind;
          await tap3(kind === 'everyday' ? B.every : B.some); n++;
          await dsleep(250);
        }
        await dsleep(80);
      }
    },
    async catch(t) {
      if (!(await waitFor(t, 'catch', () => botApi.catch && botApi.catch.live))) return;
      const c = botApi.catch, h = ghostEl();
      h.style.transition = 'left .15s linear, top .15s linear';
      while (demoOn(t, 'catch') && c.live) {
        // chase the lowest healthy food, keep away from sometimes food
        const good = c.items.filter(it => it.good && it.tk.position.y > 1.6).sort((a, b) => a.tk.position.y - b.tk.position.y)[0];
        let x = good ? good.tk.position.x : 0;
        const bad = c.items.find(it => !it.good && it.tk.position.y < 4.5 && it.tk.position.y > 1.6 && Math.abs(it.tk.position.x - x) < 1.1);
        if (bad) x = bad.tk.position.x + (x > bad.tk.position.x ? 1.4 : -1.4);
        c.aim(x);
        const p = W3.toScreen(V3(x, 1.2, c.Z)); h.style.left = p.x + 'px'; h.style.top = (p.y + 60) + 'px';
        await dsleep(120);
      }
    },
    async plate(t) {
      if (!(await waitFor(t, 'plate', () => botApi.plate && !botApi.plate.busy()))) return;
      const P = botApi.plate;
      let showedTreat = false;
      for (const { tk, id } of P.tokens) {
        if (!demoOn(t, 'plate')) return;
        const f = FOODS[id];
        if (!f.group) {
          if (showedTreat) continue;
          showedTreat = true;
          await drag3(tk, P.at('veg'), 900); await dsleep(1500); continue;
        }
        if (tk.userData.done) continue;
        await drag3(tk, P.at(f.group), 900);
        await dsleep(700);
      }
      if (!(await waitFor(t, 'plate', () => P.drinks.length === 3, 15000))) return;
      await dsleep(900);
      const soda = P.drinks.find(d => d.id === 'soda'); if (soda) { await tap3(soda.tk); await dsleep(1500); }
      const w = P.drinks.find(d => d.id === 'water'); if (w && demoOn(t, 'plate')) await tap3(w.tk);
    },
    async active(t) {
      if (!(await waitFor(t, 'active', () => botApi.active && botApi.active.cards.length === window.ACTIVITY_EACH * 2))) return;
      const cards = botApi.active.cards;
      await dsleep(900);
      const wrong = cards.find(c => !c.active);
      if (wrong) { await tap3(wrong.g); await dsleep(1800); }
      for (const c of cards.filter(c2 => c2.active)) { if (!demoOn(t, 'active')) return; await tap3(c.g); await dsleep(1500); }
    },
    async exercise(t) {
      if (!(await waitFor(t, 'exercise', () => botApi.exercise && botApi.exercise.playing))) return;
      const E = botApi.exercise, h = ghostEl();
      h.style.transition = 'left .12s, top .12s';
      while (demoOn(t, 'exercise')) {
        const tn = W3.now();
        const n = E.notes.find(x => !x.done && Math.abs(x.t - tn) < .035);
        if (n) { const p = elCenter(E.pads.children[n.lane]); h.style.left = p.x + 'px'; h.style.top = p.y + 'px'; press(); E.hit(n.lane); }
        await dsleep(15);
      }
    },
    async day(t) {
      // the demo pops the healthy bubbles (and one junk bubble the first time, to show what happens)
      let first = true;
      while (demoOn(t, 'day')) {
        if (!(await waitFor(t, 'day', () => sceneEl.querySelector('.bub-field:not(.done) .bub:not(.popped)')))) return;
        const fr = sceneEl.querySelector('.bub-field:not(.done)'); if (!fr) { await dsleep(200); continue; }
        const top = fr.getBoundingClientRect().top + 120, bot = fr.getBoundingClientRect().bottom - 60;
        const vis = [...fr.querySelectorAll('.bub:not(.popped)')].filter(b => { const r = b.getBoundingClientRect(); return r.top > top && r.bottom < bot; });
        const pick = first ? vis.find(b => !b._ok) : vis.find(b => b._ok);
        if (pick) { await tapEl(pick, 'pointer'); if (first) { first = false; await dsleep(900); } else await dsleep(500); }
        else await dsleep(150);
      }
    },
    async boss(t) {
      if (!(await waitFor(t, 'boss', () => botApi.boss && botApi.boss.live))) return;
      const B = botApi.boss, fb = elCenter(B.fireBtn);
      let n = 0, firing = 0;
      while (demoOn(t, 'boss')) {
        // a shield question: answer it (the first time, tap a wrong answer first)
        const ok = sceneEl.querySelector('.bb-answers .answer[data-ok="1"]:not(.right)');
        if (ok && visible(ok)) {
          B.steer(null); B.fire(false);
          await dsleep(1400);
          if (n++ === 0) { const w = sceneEl.querySelector('.bb-answers .answer[data-ok="0"]'); if (w) { await tapEl(w); await dsleep(1500); } }
          await tapEl(sceneEl.querySelector('.bb-answers .answer[data-ok="1"]'));
          await dsleep(1500); continue;
        }
        if (!B.live) { B.steer(null); await dsleep(200); continue; }
        // walk to the nearest healthy food or helper item, keep away from the pink bomb circles
        const danger = B.bombs.find(b => Math.hypot(b.x - B.pos.x, b.z - B.pos.z) < b.r + .8);
        let v = null;
        if (danger) { const dx = B.pos.x - danger.x, dz = B.pos.z - danger.z, d = Math.hypot(dx, dz) || 1; v = { x: dx / d, z: dz / d }; }
        else {
          const goal = B.pickups.filter(p => !p.junk).sort((a, b) => Math.hypot(a.x - B.pos.x, a.z - B.pos.z) - Math.hypot(b.x - B.pos.x, b.z - B.pos.z))[0];
          if (goal && B.mag.length < 4) { const dx = goal.x - B.pos.x, dz = goal.z - B.pos.z, d = Math.hypot(dx, dz) || 1; v = { x: dx / d, z: dz / d }; }
        }
        B.steer(v);
        // fire when there is food in the blaster
        if (B.mag.length && !firing) {
          firing = 1;
          const h = ghostEl(); h.style.transition = 'left .25s, top .25s'; h.style.left = fb.x + 'px'; h.style.top = fb.y + 'px';
          setTimeout(() => { press(); B.fire(true); setTimeout(() => { B.fire(false); firing = 0; }, 700); }, 260);
        }
        await dsleep(120);
      }
      B.steer(null); B.fire(false);
    },
    async memory(t) {
      if (!(await waitFor(t, 'memory', () => botApi.memory && botApi.memory.cards.length >= 12))) return;
      const cards = botApi.memory.cards.slice();
      await dsleep(800);
      // first a miss, so children see the cards turn back
      const a = cards[0], b = cards.find(c => c.id !== a.id);
      await tap3(a.c); await dsleep(400); await tap3(b.c); await dsleep(1500);
      const done = new Set();
      for (const c of cards) {
        if (!demoOn(t, 'memory') || done.has(c.id)) continue;
        const pair = cards.filter(x => x.id === c.id);
        done.add(c.id);
        await tap3(pair[0].c); await dsleep(350); await tap3(pair[1].c); await dsleep(900);
      }
    },
    async runner(t) {
      if (!(await waitFor(t, 'runner', () => botApi.runner && botApi.runner.on))) return;
      const R = botApi.runner;
      while (demoOn(t, 'runner') && R.on) {
        const ahead = R.items.filter(it => it.o.position.z < -1 && it.o.position.z > -26);
        const danger = ln => ahead.some(it => it.ln === ln && (it.kind === 'trap' || it.kind === 'junk') && it.y < 1.5 && it.o.position.z > -12);
        const value = ln => ahead.filter(it => it.ln === ln && (it.kind === 'good' || it.kind === 'water') && it.y < 1.5).length;
        const cur = R.lane;
        let best = cur, score = -99;
        [0, 1, 2].forEach(ln => { const sc = value(ln) - (danger(ln) ? 5 : 0) - Math.abs(ln - cur) * .3; if (sc > score) { score = sc; best = ln; } });
        if (best !== cur) await keyTap(best < cur ? 'ArrowLeft' : 'ArrowRight', best < cur ? '\u2190' : '\u2192');
        const trap = ahead.find(it => it.ln === R.lane && it.kind === 'trap' && it.o.position.z > -5.2 && it.o.position.z < -1.5);
        if (trap && R.y <= 0) await keyTap(' ', 'Space');
        await dsleep(70);
      }
    },
    async sugar(t) {
      while (demoOn(t, 'sugar')) {
        if (!(await waitFor(t, 'sugar', () => botApi.sugar && botApi.sugar.waiting() && visible(botApi.sugar.more)))) return;
        await dsleep(900);
        const S2 = botApi.sugar;
        await tapEl(S2.nxt.tsp >= S2.cur.tsp ? S2.more : S2.less);
        await waitFor(t, 'sugar', () => !S2.waiting(), 5000);
      }
    },
    async lunch(t) {
      if (!(await waitFor(t, 'lunch', () => botApi.lunch))) return;
      const Lc = botApi.lunch, R = Lc.R;
      await dsleep(900);
      const menu = Lc.menu.map(m => m.it);
      const pickOne = f => menu.filter(f).sort((a, b) => a.price - b.price)[0];
      const want = [pickOne(i => i.g === 'carb'), pickOne(i => i.g === 'prot' && !i.some), ...menu.filter(i => i.g === 'veg').sort((a, b) => a.price - b.price).slice(0, 2),
        R.sports ? menu.find(i => i.id === 'water') : pickOne(i => i.g === 'drink' && i.ok)].filter(Boolean);
      for (const it of want) {
        if (!demoOn(t, 'lunch')) return;
        const m = Lc.menu.find(x => x.it === it); if (m) await tap3(m.tk);
        await dsleep(900);
      }
      if (demoOn(t, 'lunch')) { await dsleep(600); await tapEl(Lc.serve); }
    }
  };

  if (DEMO) { window.__botApi = () => botApi; window.__go = (n, a) => go(n, a); }     // for testing with ?demo
  function startDemo(key) {
    if (!BOTS[key]) return;
    const backArg = demoResume[key] ? demoResume[key]() : curArg;
    const demoArg = { catch: { jump: 'catch' }, exercise: { jump: 'exercise' } }[key] || curArg;
    auto = { key, ret: { scene: curScene, arg: backArg } };
    S.stopVoice();
    go(curScene, demoArg, true);
  }
  function demoChrome(t) {
    // called by howTo() when the scene runs as a demo
    const secs = DEMO_SECS[auto.key] || 22;
    const ban = add(`<div class="demo-banner"><span class="rec"></span><b>DEMO</b><span>Watch how to play &middot; <small>Tonton cara bermain</small></span>
      <div class="demo-bar"><i style="animation-duration:${secs}s"></i></div><button class="btn green small demo-go">I'm ready! Let me play &#9654;&#xFE0E;</button></div>`, stage);
    const shield = add(`<div class="demo-shield"></div>`, stage);
    stage.classList.add('demo-on');
    const block = e => { if (e.isTrusted && auto) { e.stopPropagation(); if (e.type === 'keydown' && (e.key === 'Escape' || e.key === 'Enter')) endDemo(); } };
    window.addEventListener('keydown', block, true); window.addEventListener('keyup', block, true);
    ban.querySelector('.demo-go').onclick = () => { S.sfx('click'); endDemo(); };
    const timer = setTimeout(() => { if (alive(t) && auto) endDemo(); }, secs * 1000);
    onCleanup(() => {
      clearTimeout(timer); ban.remove(); shield.remove(); stage.classList.remove('demo-on');
      window.removeEventListener('keydown', block, true); window.removeEventListener('keyup', block, true);
      if (ghost.el) { ghost.el.remove(); ghost.key.remove(); ghost.el = null; ghost.key = null; }
    });
    BOTS[auto.key](t).catch(() => { /* the scene ended */ });
  }
  function endDemo() {
    if (!auto) return;
    const r = auto.ret; auto = null;
    go(r.scene, r.arg);
  }

  /* ---------- Level 1 bonus round: catch the everyday foods (3D) ---------- */
  function catchRound(t, hero) {
    return new Promise(async resolve => {
      const SECS = 40, Z = hero.position.z, every = BOOK_FOODS.filter(id => FOODS[id].kind === 'everyday'), some = BOOK_FOODS.filter(id => FOODS[id].kind === 'sometimes');
      W3.setCam([0, 4.8, Z + 11], [0, 2.6, Z - 1], 900);
      hero.rotation.y = 0; act(hero, 'hold');
      const bk = W3.basket('#52B788', .62); put(bk, 0, 2.05, .05, hero);
      const hud = add(`<div class="catch-hud card"><div class="c-score"><span class="pic">${A.art('apple')}</span><b>0</b></div>
        <div class="c-time"><i></i></div><div class="c-hearts">${hearts(3)}</div></div>`);
      const scoreEl = hud.querySelector('.c-score b'), timeEl = hud.querySelector('.c-time i');
      let x = 0, target = 0, score = 0, lives = 3, combo = 0, items = [], spawnIn = 0, elapsed = 0, over = false, live = false, off = null;
      const aim = e => { if (e.target !== sceneEl || !live) return; const p = W3.planeAt(e.clientX, e.clientY, Z, 'z'); if (p) target = Math.max(-5.6, Math.min(5.6, p.x)); };
      sceneEl.addEventListener('pointerdown', aim); sceneEl.addEventListener('pointermove', aim);
      botApi.catch = { get items() { return items; }, get x() { return x; }, get live() { return live; }, aim: v => { target = Math.max(-5.6, Math.min(5.6, v)); }, Z };
      const key = e => { if (W3.paused) return; if (e.key === 'ArrowLeft') target = Math.max(-5.6, x - 1.7); if (e.key === 'ArrowRight') target = Math.min(5.6, x + 1.7); };
      document.addEventListener('keydown', key);
      const stop = () => { over = true; if (off) off(); sceneEl.removeEventListener('pointerdown', aim); sceneEl.removeEventListener('pointermove', aim); document.removeEventListener('keydown', key); };
      onCleanup(stop);

      await howTo(t, 'catch');
      if (!alive(t)) return;
      await say('catch_intro');
      if (!alive(t)) return;
      hintHand(640, 600, 900, 600);
      await countdown(t);
      if (!alive(t)) return;
      live = true;
      const spawn = () => {
        const good = Math.random() < .56, pool = good ? every : some;
        const id = pool[Math.floor(Math.random() * pool.length)];
        const tk = put(W3.token(id, { r: .5 }), -5.4 + Math.random() * 10.8, 10, Z);
        items.push({ tk, id, good, v: (3.3 + elapsed * .11 + Math.random() * 1) * (state.hard ? 1.3 : 1), vr: (Math.random() - .5) * 4 });
      };
      const end = async () => {
        stop();
        items.forEach(it => remove3(it.tk)); items = [];
        sceneEl.querySelectorAll('.hint-hand').forEach(h => h.remove());
        act(hero, 'jump'); remove3(bk);
        confetti(40); S.sfx('star');
        await say(score >= 10 ? 'catch_great' : 'catch_good');
        if (!alive(t)) return;
        hud.remove();
        resolve({ score, lost: 3 - lives });
      };
      off = W3.onTick(dt => {
        if (over) return;
        elapsed += dt;
        const moving = Math.abs(target - x) > .15;
        x += (target - x) * Math.min(1, dt * 9); hero.position.x = x;
        if (moving !== (hero.userData.anim === 'holdrun')) act(hero, moving ? 'holdrun' : 'hold');
        timeEl.style.width = Math.max(0, 100 - elapsed / SECS * 100) + '%';
        spawnIn -= dt;
        if (spawnIn <= 0 && elapsed < SECS - 1.5) { spawn(); spawnIn = Math.max(.4, .9 - elapsed * .016); }
        const bx = x, by = 2.3;
        items = items.filter(it => {
          it.tk.position.y -= it.v * dt; it.tk.rotation.y += it.vr * dt; it.tk.rotation.z += it.vr * dt * .3;
          const dy = it.tk.position.y - by, dx = it.tk.position.x - bx;
          if (dy < .45 && dy > -.45 && Math.abs(dx) < .95) {
            remove3(it.tk); unlock(it.id);
            if (it.good) {
              combo++; score += combo >= 3 ? 2 : 1; scoreEl.textContent = score;
              S.sfx('pop'); spark3(V3(bx, by + .4, Z), 10);
              float3(V3(bx, by + 1, Z), combo >= 3 ? `Combo x${combo}! +2` : '+1', combo >= 3 ? 'combo' : '');
              const cs = hud.querySelector('.c-score'); cs.classList.remove('bump'); void cs.offsetWidth; cs.classList.add('bump');
            } else {
              combo = 0; lives--; S.sfx('wrong'); act(hero, 'hurt'); setTimeout(() => !over && act(hero, 'hold'), 500);
              hud.querySelector('.c-hearts').innerHTML = hearts(lives);
              float3(V3(bx, by + 1, Z), `${FOODS[it.id].en}: sometimes food!`, 'bad');
              if (lives <= 0) { end(); return false; }
            }
            return false;
          }
          if (it.tk.position.y < -.5) { remove3(it.tk); if (it.good) combo = 0; return false; }
          return true;
        });
        if (over) return;
        if (elapsed >= SECS && !items.length) end();
      });
    });
  }

  /* ---------- Boss: Sugar Storm (tap the sweets before they hit Sihat) ---------- */
  function sugarStorm(t, hero, blobM) {
    return new Promise(async resolve => {
      const SWEETS = ['lollipop', 'donut', 'soda', 'iceCream', 'chips'];
      W3.blobMood(blobM, 'laugh');
      await say('blob_storm');
      W3.blobMood(blobM, 'idle');
      if (!alive(t)) return;
      await howTo(t, 'storm');
      if (!alive(t)) return;
      await say('storm_intro');
      if (!alive(t)) return;
      const N = 16;
      const hud = add(`<div class="storm-hud card">Sugar Storm! <b>0</b> / ${N}</div>`);
      let popped = 0, hits = 0, sent = 0, done = 0;
      const finish = async () => {
        hud.remove();
        await say(hits <= 3 ? 'storm_done' : 'storm_ok');
        if (alive(t)) resolve(hits);
      };
      const from = W3.worldPos(blobM).add(V3(-1, 2.4, .6)), to = W3.worldPos(hero).add(V3(.3, 1.3, 0));
      const fire = () => {
        if (!alive(t)) return;
        sent++;
        const id = SWEETS[Math.floor(Math.random() * SWEETS.length)];
        const tk = put(W3.token(id, { r: .62, ring: '#FF6FB5' }), from.x, from.y, from.z);
        (botApi.storm = botApi.storm || { live: [] }).live.push(tk);
        const mid = V3(0, 0, (from.z + to.z) / 2 + 1.5 + Math.random() * 1.5);
        const dur = Math.max(2300, 3600 - sent * 110) * (state.hard ? .75 : 1);
        const peak = 2.5 + Math.random() * 2.5, end = to.clone().add(V3(0, Math.random() * .6, 0));
        W3.blobMood(blobM, 'throw'); setTimeout(() => W3.blobMood(blobM, 'idle'), 300);
        S.sfx('whoosh');
        let gone = false, k = 0;
        const offT = W3.onTick(dt => {
          if (gone) return;
          k += dt * 1000 / dur;
          const q = Math.min(1, k);
          // a curved path: from the blob, out towards the camera, down onto Sihat
          const a = from.clone().lerp(end, q);
          a.z += Math.sin(q * Math.PI) * (mid.z - (from.z + to.z) / 2);
          a.y += Math.sin(q * Math.PI) * peak;
          tk.position.copy(a); tk.rotation.y += dt * 4; tk.rotation.z += dt * 2;
          if (q >= 1) {
            gone = true; offT(); remove3(tk);
            hits++; S.sfx('hit'); act(hero, 'hurt');
            float3(to, 'Ouch!', 'bad');
            if (++done === N) finish();
          }
        });
        W3.tappable(tk, () => {
          if (gone) return; gone = true; offT();
          popped++; S.sfx('pop'); spark3(tk, 16); float3(tk, 'POP!', 'combo');
          remove3(tk);
          hud.querySelector('b').textContent = popped;
          if (++done === N) finish();
        });
      };
      for (let k = 0; k < N; k++) {
        if (!alive(t)) return;
        fire();
        await W3.wait(Math.max(560, 1200 - k * 50));
      }
    });
  }

  /* ---------- Hero Book ---------- */
  SCENES.book = function (t, tab) {
    tab = tab || 'food';
    W3.reset({ cam: [0, 6, 18], look: [0, 1.5, 0] });
    SETS.village();
    kidAt('sihat', -1, 3, 'wave'); kidAt('aina', 1.5, 2.5, 'idle', -.3);
    W3.onTick((dt, tm) => { W3.camera.position.x = Math.sin(tm * .1) * 10; W3.camera.position.z = Math.cos(tm * .1) * 18; });
    add('<div class="book-dim"></div>');
    const all = BOOK_FOODS.concat(BOOK_ACTS), have = all.filter(id => state.book[id]).length;
    const box = add(`<div class="book card">
      <div class="book-head"><h2>My Hero Book <small>Buku Wira Saya</small></h2>
        <div class="book-count">${A.bigStar()}<b>${have}</b> / ${all.length}</div></div>
      <div class="book-tabs"><button data-tab="food">Food <small>Makanan</small></button><button data-tab="act">Activities <small>Aktiviti</small></button></div>
      <div class="book-grid"></div></div>`);
    const map = add(`<button class="btn small book-back">&#9664;&#xFE0E; Map</button>`);
    map.onclick = () => { S.sfx('click'); go('map'); };
    const mem = add(`<button class="btn green book-play">${A.icon('star')} Memory Game</button>`);
    mem.onclick = () => { S.sfx('click'); go('memory'); };
    const grid = box.querySelector('.book-grid');
    function show(which) {
      tab = which;
      box.querySelectorAll('.book-tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === which));
      const list = which === 'food' ? BOOK_FOODS : BOOK_ACTS;
      grid.innerHTML = '';
      list.forEach(id => {
        const food = which === 'food', info = food ? FOODS[id] : window.ACTIVITIES.find(a => a.id === id);
        const good = food ? info.kind === 'everyday' : info.active;
        const tag = food ? (good ? 'Everyday' : 'Sometimes') : (good ? 'Active' : 'Not active');
        const got = !!state.book[id];
        const c = add(`<div class="sticker ${got ? 'got' : 'locked'} ${good ? 'good' : 'some'}">
            <div class="art">${A.art(id)}</div>
            <div class="label">${got ? info.en : '?'}${got ? `<small>${info.ms}</small>` : ''}</div>
            ${got ? `<div class="kind">${tag}</div>` : ''}</div>`, grid);
        c.onclick = () => {
          if (!got) { S.sfx('wrong'); shake(c); say('book_locked'); return; }
          S.sfx('pop'); burstOn(c);
          grid.querySelectorAll('.sticker.on').forEach(s => s.classList.remove('on'));
          c.classList.add('on');
          say('book_' + id);
        };
      });
    }
    box.querySelectorAll('.book-tabs button').forEach(b => b.onclick = () => { S.sfx('click'); show(b.dataset.tab); });
    show(tab);
    say(have ? 'book_intro' : 'book_empty');
  };

  /* ---------- Memory game: 3D flip cards ---------- */
  SCENES.memory = async function (t) {
    W3.reset({ cam: [0, 3, 13.5], look: [0, 2.75, 5], fogNear: 9, fogFar: 40 });
    SETS.village();
    add(`<div class="level-title">Memory Game<small>Permainan Ingatan</small></div>`);
    const back = add(`<button class="btn small book-back">&#9664;&#xFE0E; Book</button>`);
    back.onclick = () => { S.sfx('click'); go('book'); };
    const got = shuffle(BOOK_FOODS.concat(BOOK_ACTS).filter(id => state.book[id]));
    const extra = shuffle(BOOK_FOODS.filter(id => !got.includes(id)));
    const ids = got.concat(extra).slice(0, 6);
    const deck = shuffle(ids.concat(ids));
    const hud = add(`<div class="mem-hud card">Tries: <b>0</b></div>`);
    let open = [], found = 0, tries = 0, lock = false;
    const SZ = 1.32, GAP = 1.58;
    deck.forEach((id, i) => {
      const col = i % 4, row = Math.floor(i / 4);
      const c = W3.group(-1.5 * GAP + col * GAP, 4.3 - row * GAP, 5);
      W3.mesh(new T3.BoxGeometry(SZ, SZ, .1), '#4D96FF', 0, 0, 0, c);
      const st = W3.star3d(.42, '#FFD166'); st.position.z = .1; c.add(st);
      const fm = new T3.MeshBasicMaterial({ map: W3.artTex(id, '#ffffff', 'card') }); fm.userData.shared = true;
      const face = W3.mesh(new T3.PlaneGeometry(SZ * .96, SZ * .96), fm, 0, 0, -.056, c); face.rotation.y = Math.PI;
      W3.world.add(c);
      W3.popIn(c, 300 + i * 40);
      c.userData.flipped = false;
      (botApi.memory = botApi.memory || { cards: [] }).cards.push({ c, id });
      const flip = to => { const r0 = c.rotation.y; return W3.tween(320, k => { c.rotation.y = r0 + ((to ? Math.PI : 0) - r0) * k; c.position.z = 5 + Math.sin(k * Math.PI) * .6; }); };
      W3.tappable(c, async () => {
        if (lock || c.userData.flipped) return;
        c.userData.flipped = true;
        S.sfx('pop'); flip(true); open.push([c, id, flip]);
        if (open.length < 2) return;
        tries++; hud.querySelector('b').textContent = tries;
        const [[a, ia, fa], [b, ib, fb]] = open; open = [];
        if (ia === ib) {
          await sleep(340);
          S.sfx('correct'); spark3(b, 14); spark3(a, 10);
          [a, b].forEach(n => W3.tween(400, k => n.scale.setScalar(1 + Math.sin(k * Math.PI) * .18)));
          found++;
          if (found === ids.length) {
            await sleep(500); if (!alive(t)) return;
            confetti(70); S.sfx('fanfare');
            await say('memory_done');
            if (!alive(t)) return;
            const again = add(`<button class="btn green mem-again">Play Again</button>`);
            again.onclick = () => { S.sfx('click'); go('memory'); };
          }
        } else {
          lock = true; await sleep(950);
          a.userData.flipped = b.userData.flipped = false;
          fa(false); fb(false); lock = false;
        }
      });
    });
    await howTo(t, 'memory');
    if (!alive(t)) return;
    say('memory_intro');
  };


  /* ======================================================
     HERO ARCADE - XP, ranks, Hard mode and three skill games
     ====================================================== */
  if (typeof state.xp !== 'number') state.xp = 0;
  if (!state.best) state.best = {};
  const RANKS = [[0, 'Rookie', 'Perantis'], [100, 'Cadet', 'Kadet'], [250, 'Ranger', 'Renjer'], [500, 'Champion', 'Juara'], [900, 'Legend', 'Lagenda']];
  function rankInfo(xp) {
    let i = 0; RANKS.forEach((r, k) => { if (xp >= r[0]) i = k; });
    const nx = RANKS[i + 1];
    return { i, name: RANKS[i][1], ms: RANKS[i][2], pct: nx ? (xp - RANKS[i][0]) / (nx[0] - RANKS[i][0]) * 100 : 100, next: nx ? nx[0] - xp : 0 };
  }
  const rankChip = xp => { const r = rankInfo(xp); return `<span class="rank-ico r${r.i}">${A.icon('star')}</span><span class="rank-txt">${r.name}<small>${xp} XP</small></span><span class="xp-bar"><i style="width:${r.pct}%"></i></span>`; };
  function addXP(n) { const a = rankInfo(state.xp).i; state.xp += Math.max(0, Math.round(n)); save(); const b = rankInfo(state.xp).i; return b > a ? b : 0; }
  const money = n => 'RM ' + n.toFixed(2);
  let lunchTotal = 0, lunchPerfect = 0, lunchSaved = 0;

  /* Shared results card for the arcade games */
  function arcadeResult(t, game, score, rows, xp, goals) {
    if (auto) { endDemo(); return; }
    const best = state.best[game] || 0, isBest = score > best;
    if (isBest) { state.best[game] = score; save(); }
    const nStar = goals ? goals.filter(g => g[1]).length : 0, before = totalStars();
    const newStars = Math.max(0, nStar - (state.arcStars[game] || 0));
    if (goals) { state.arcStars[game] = Math.max(nStar, state.arcStars[game] || 0); save(); }
    const unl = goals ? starUnlocks(before) : '';
    const up = addXP(xp), coins = addCoins(10 + score / 40 + newStars * 15);
    // two columns, so the card always fits on the screen and the buttons are never cut off
    const ov = add(`<div class="overlay"><div class="card result ${goals ? 'wide' : ''} pop">
      <div class="res-cols"><div class="res-left">
      <h2>${isBest && best ? 'New Best Score!' : 'Results'}<small>${isBest && best ? 'Rekod Baharu!' : 'Keputusan'}</small></h2>
      <div class="res-score">${score}<small>points</small></div>
      ${goals ? `<div class="stars small">${starRow(nStar)}</div>${goalList(goals)}` : ''}
      </div><div class="res-right">
      <div class="res-rows">${rows.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>
      ${goals ? unl + nextReward() : ''}
      <div class="res-line"><span>Best: <b>${Math.max(best, score)}</b></span><span class="res-xp">+${Math.round(xp)} XP &middot; <span class="coin-ico">${A.art('coin')}</span>+${coins}</span></div>
      <div class="res-rank">${rankChip(state.xp)}</div>
      ${up ? `<div class="res-up">RANK UP! &rarr; ${RANKS[up][1]}</div>` : ''}
      </div></div>
      <div class="res-btns"><button class="btn small again">${A.icon('replay')} Again</button><button class="btn green home">${state.fromArcade ? 'Arcade' : 'Map'} &#9654;&#xFE0E;</button></div></div></div>`);
    S.sfx('fanfare');
    if (isBest || up || nStar === 3) confetti();
    for (let i = 0; i < nStar; i++) setTimeout(() => { if (alive(t)) S.sfx('ding', i); }, 1150 + i * 350);
    ov.querySelector('.again').onclick = () => { S.sfx('click'); go(game); };
    ov.querySelector('.home').onclick = () => { S.sfx('click'); go(state.fromArcade ? 'arcade' : 'map'); };
    if (up) setTimeout(() => { if (alive(t)) say('rank_' + up); }, 900);
  }
  /* small "how to play" banner, a countdown, and a Quit button */
  function arcadeChrome(title, ms) {
    add(`<div class="level-title arc-title">${title}<small>${ms}${state.hard ? ' &middot; <b class="hard-tag">HARD</b>' : ''}</small></div>`);
    const q = add(`<button class="btn small arc-quit">&#10005; Quit</button>`);
    q.onclick = () => { S.sfx('click'); go(state.fromArcade ? 'arcade' : 'map'); };     // back to where the child came from
  }



  /* ---------- Beach Volleyball: keep the rally going, and drink water in the hot sun ---------- */
  SCENES.beach = async function (t) {
    const HARD = !!state.hard, SECS = 30, ROUNDS = 3;      // three 30-second rounds, a bigger team to beat each round
    W3.reset({ skyTop: '#3FA9F5', skyBottom: '#DFF4FF', cam: [0, 8.2, 15.5], look: [0, 1.4, -1.5], fogNear: 40, fogFar: 120, shadowSize: 22, sunPos: [8, 20, 10] });
    // sand (dry and wet), a moving sea with waves washing in, palms and beach things
    const sand = W3.plane(160, 60, W3.ground('sand', 160 / 6, 60 / 6)); sand.position.set(0, 0, -6); sand.receiveShadow = true; W3.world.add(sand);
    const wet = W3.plane(160, 5, W3.ground('wetsand', 160 / 6, 5 / 6), .005); wet.position.set(0, .005, -33.5); wet.receiveShadow = true; W3.world.add(wet);
    W3.world.add(W3.water(420, '#2FA4D9', -.06, { sparkles: 70, sparkR: [40, 150] }));
    const foam = []; for (let i = 0; i < 3; i++) { const f = W3.mesh(W3.box(160, .04, .5 + i * .2), W3.M('#ffffff', { opacity: .7, own: true }), 0, .02, -36 - i * 1.6, W3.world); f.castShadow = false; foam.push(f); }
    [[-14, -6], [14, -8], [-16, 6], [16, 4], [-11, -17], [16.5, -19], [-19, -12], [21, -3]].forEach(([x, z], i) => W3.world.add(W3.palm(x, z, 1.1 + (i % 2) * .2)));
    [[-10, 9.5, '#E63946'], [10.5, 10, '#FFD166']].forEach(([x, z, c]) => W3.world.add(PLACES.umbrella(x, z, c)));
    W3.world.add(PLACES.sandCastle(7.5, 9)); W3.world.add(PLACES.crab(-6.5, 10.5));
    [[-20, 13, -40, 2.4], [18, 15, -50, 2.8], [-2, 17, -70, 3.2]].forEach(([x, y, z, s]) => W3.world.add(W3.cloud(x, y, z, s)));
    // a far island and a sailing boat on the sea
    { const fi = W3.mesh(new T3.SphereGeometry(9, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), '#5DA36B', -48, -.6, -95, W3.world); fi.scale.y = .45; fi.castShadow = false;
      W3.mesh(new T3.CylinderGeometry(9.4, 9.6, .5, 20), '#F2DDA4', -48, -.3, -95, W3.world).castShadow = false;
      [[-52, -93], [-45, -91], [-48, -97]].forEach(([x, z]) => W3.world.add(W3.palm(x, z, 1.4)));
      const boat = PLACES.boat('sail'); boat.position.set(30, -.1, -70); boat.rotation.y = Math.PI / 2; boat.scale.setScalar(1.6); W3.world.add(boat);
      W3.onTick((dt, tm) => { boat.position.x = 40 - ((tm * 1.6) % 90); boat.rotation.z = Math.sin(tm * 1.3) * .05; });
      const gulls = [0, 1, 2].map(i => { const g2 = PLACES.seagull(); g2.scale.setScalar(.8); W3.world.add(g2); return g2; });
      W3.onTick((dt, tm) => gulls.forEach((g2, i) => { const a = tm * .4 + i * 2.1; g2.position.set(Math.cos(a) * (14 + i * 4), 10 + i * 1.5 + Math.sin(tm + i) * .5, -24 + Math.sin(a) * 8); g2.rotation.y = -a; const fl = Math.sin(tm * 7 + i) * .5; g2.userData.wl.rotation.z = fl; g2.userData.wr.rotation.z = -fl; }));
    }
    // the court: blue tape lines, corner cones and a real net; a referee, bleachers, a water station, a lifeguard tower and flags
    const CW = 5, CD = 8;
    W3.world.add(PLACES.volleyNet(0, 0, 0, { w: CW * 2 + .2, court: [CW, CD], ball: false }));
    { const l = W3.mesh(W3.box(.08, .03, CW * 2), '#2C6CB0', 0, .04, 0, W3.world); l.rotation.y = Math.PI / 2; l.castShadow = false; }
    W3.world.add(PLACES.refChair(CW + 1.5, -.2, -Math.PI / 2));
    const ref = W3.kid('wei', { look: { skin: '#D19560', shirt: '#FFD166', hair: 'short', hairC: '#1F1A1C', hat: 'cap' }, anim: 'sit', scale: .8 }); put(ref, CW + 1.55, 2.2, -.2); ref.rotation.y = -Math.PI / 2;
    W3.world.add(PLACES.bleacher(-10.6, 0, Math.PI / 2, 9), PLACES.bleacher(10.8, 1, -Math.PI / 2, 9));
    W3.world.add(PLACES.waterStation(-11, -12, .35), PLACES.lifeguard(12.5, -14, -.4));
    W3.world.add(PLACES.bunting(-9, -11.5, 9, -11.5, 4.4));
    { const cup = W3.label('Turtle Island Cup', 'Piala Pulau Penyu', { size: .6, bg: '#2C6CB0', color: '#FFD166', subColor: '#ffffff', border: '#ffffff' }); put(cup, 0, 3.3, -12.2); }
    W3.world.add(PLACES.surfboard(14, -8, -.5, '#FF8A1F'), PLACES.surfboard(14.6, -7.2, -.7, '#4D96FF'), PLACES.surfboard(-14.5, -1, .5, '#52B788'));
    W3.world.add(PLACES.towel(-8.4, 10, .2, '#4D96FF'), PLACES.towel(8.8, 11.5, -.25, '#FF6FB5', '#FFD166'), PLACES.lounger(12.5, 8, -.4, '#52B788'), PLACES.beachBall(-11.5, 5.5), PLACES.beachBall(6.4, 11.4, .3));
    { let sd = 5; const rnd = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;     // shells and pebbles in the sand
      for (let i = 0; i < 26; i++) { const x = (rnd() - .5) * 44, z = -30 + rnd() * 42; if (Math.abs(x) < CW + 2 && Math.abs(z) < CD + 2) continue; const sh = W3.mesh(new T3.SphereGeometry(.12 + rnd() * .1, 7, 5, 0, Math.PI * 2, 0, Math.PI / 2), ['#FFE4E1', '#ffffff', '#F7CAC9', '#E8D5B7'][i % 4], x, 0, z, W3.world); sh.scale.set(1.2, .5, 1); sh.castShadow = false; } }
    // players: Sihat near the camera, a friend on the other side
    const hero = kidAt('sihat', 0, 5, 'idle', Math.PI);
    addPet(hero);
    const pal = kidAt('kavi', 0, -5, 'idle', 0);
    // the other team grows each round; from round 2 a teammate helps Sihat; kids watch and cheer at the side
    const LOOKS = [{ skin: '#B07445', shirt: '#E63946', hair: 'short', hairC: '#2E211B' }, { skin: '#F6CFA6', shirt: '#FF8A1F', hair: 'long', hairC: '#1F1A1C', skirt: true, shorts: '#4D96FF' },
      { skin: '#E6B383', shirt: '#9B5DE5', hair: 'tudung', hairC: '#FFD166', skirt: true, shorts: '#2C5364' }, { skin: '#8A5530', shirt: '#52B788', hair: 'curly', hairC: '#1B1414' },
      { skin: '#F6CFA6', shirt: '#4D96FF', hair: 'pony', hairC: '#5A3A22', skirt: true, shorts: '#E76F51' }, { skin: '#D19560', shirt: '#FFD166', hair: 'buns', hairC: '#1F1A1C' }];
    const opp = [pal];
    const homeOf = (i, n) => V3(n === 1 ? 0 : -CW + 1.6 + i * (CW * 2 - 3.2) / (n - 1), 0, -4.8 - (i % 2) * .9);
    function addOpp(look) { const k = W3.kid('wei', { look, anim: 'idle', scale: 1 }); put(k, 0, 0, -9); W3.popIn && W3.popIn(k); opp.push(k); spark3(V3(0, 1, -6), 14); }
    let mate = null;
    const crowd = [];
    [[-CW - 3, -4], [-CW - 3.2, 0], [-CW - 3, 4], [CW + 3, -3], [CW + 3.2, 1], [CW + 3, 5]].forEach(([x, z], i) => {
      const k = W3.kid('wei', { look: LOOKS[i], anim: 'idle', scale: .85 }); put(k, x, 0, z); k.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2; crowd.push(k);
    });
    const cheer = (n) => crowd.forEach((k, i) => { if (i < (n || 6)) setTimeout(() => act(k, i % 2 ? 'cheer' : 'jump', 1300), i * 90); });
    const ball = W3.mesh(new T3.SphereGeometry(.38, 16, 12), '#FFD166', 0, 3, -5, W3.world);
    [0, 1, 2].forEach(i => { const st = W3.mesh(new T3.TorusGeometry(.385, .04, 6, 20), ['#E63946', '#4D96FF', '#ffffff'][i], 0, 0, 0, ball); st.rotation.set(i * 1.05, i * .6, 0); });
    const shadow = W3.mesh(new T3.CircleGeometry(.5, 20), W3.M('#000000', { opacity: .22 }), 0, .04, 0, W3.world); shadow.rotation.x = -Math.PI / 2; shadow.castShadow = false;
    const aim = W3.ring(.75, '#E63946'); W3.world.add(aim); aim.visible = false;
    const aimMate = W3.ring(.75, '#4D96FF'); W3.world.add(aimMate); aimMate.visible = false;

    arcadeChrome('Beach Volleyball', 'Bola Tampar Pantai'); helperFor(t, 'beach');
    const hud = add(`<div class="run-hud card bv-hud"><div class="bv-round">Round <b>1</b>/${ROUNDS}</div><div class="r-dist"><b>${SECS}</b> s</div>
      <div class="r-energy"><span>Water</span><div class="bar bv-water"><i></i></div></div>
      <div class="c-hearts">${hearts(3)}</div><div class="r-score">${A.bigStar()}<b>0</b></div></div>`);
    const pad = add(`<div class="obby-pad bv-pad"><button data-k="up">&#9650;</button><button data-k="left">&#9664;&#xFE0E;</button><button data-k="down">&#9660;</button><button data-k="right">&#9654;&#xFE0E;</button></div>`);
    const timeEl = hud.querySelector('.r-dist b'), scoreEl = hud.querySelector('.r-score b'), barEl = hud.querySelector('.bv-water i');

    // ---- input: keys, the pad, or touch/click a spot on the sand ----
    const keys = {}, hold = {};
    let goal = null;
    const kd = e => { if (W3.paused) return; const k = e.key.toLowerCase(); if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) { e.preventDefault(); keys[k] = true; goal = null; } };
    const ku = e => { keys[e.key.toLowerCase()] = false; };
    document.addEventListener('keydown', kd); document.addEventListener('keyup', ku);
    onCleanup(() => { document.removeEventListener('keydown', kd); document.removeEventListener('keyup', ku); });
    pad.querySelectorAll('button').forEach(b => {
      const k = b.dataset.k, on = v => e => { e.preventDefault(); hold[k] = v; b.classList.toggle('on', v); if (v) goal = null; };
      b.addEventListener('pointerdown', on(true)); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, on(false)));
    });
    W3.onGround(p => { if (p && live) goal = V3(Math.max(-CW, Math.min(CW, p.x)), 0, Math.max(1.2, Math.min(CD - 1.2, p.z))); });

    // ---- game state ----
    let live = false, over = false, left = SECS, score = 0, lives = 3, water = 100, slow = 0, rally = 0, best = 0, hits = 0, drinks = 0, sweet = 0;
    let tired = 0, sweatIn = 0, wipeIn = 2; const sweat = [], sweatGeo = new T3.SphereGeometry(.07, 6, 5), sweatMat = W3.M('#7FD3FF', { opacity: .85 });
    let round = 1, spikes = 0, cleared = 0;
    const roundSpeed = () => 1 + (round - 1) * .14;
    // the ball flies from A to B in `dur` seconds; toMe = it is coming to Sihat, toMate = to the teammate, isSet = a pass for a spike
    const fl = { a: V3(), b: V3(), dur: 1, k: 0, toMe: false, toMate: false, isSet: false, h: 4, wait: 0, hitter: pal };
    const pos = hero.position;
    function serve(from) {
      fl.a.copy(from || V3(fl.hitter.position.x, 2.2, fl.hitter.position.z));
      const spread = HARD ? 1 : .8;
      fl.k = 0; fl.isSet = false; fl.h = 4 + Math.random() * 1.5;
      fl.dur = Math.max(HARD ? 1.0 : 1.25, (HARD ? 1.5 : 1.9) - rally * .03) / roundSpeed();
      if (mate && Math.random() < .3) {                 // this one goes to the teammate, who will pass it to Sihat
        fl.toMe = false; fl.toMate = true; fl.b.set(mate.position.x, .4, mate.position.z);
        aimMate.position.set(fl.b.x, .05, fl.b.z); aimMate.visible = true; aim.visible = false;
      } else {
        fl.toMe = true; fl.toMate = false;
        fl.b.set((Math.random() * 2 - 1) * (CW - 1) * spread, .4, 2 + Math.random() * (CD - 4.5));
        aim.position.set(fl.b.x, .05, fl.b.z); aim.visible = true; aimMate.visible = false;
      }
    }
    function setForSpike() {                              // the teammate bumps the ball up high, near the net: spike it!
      act(mate, 'jump', 500); S.sfx('pop');
      fl.a.copy(ball.position); fl.b.set(Math.max(-CW + 1, Math.min(CW - 1, pos.x + (Math.random() * 2 - 1) * 1.6)), .4, 2.2 + Math.random() * 1.6);
      fl.dur = 1.35; fl.h = 5.2; fl.k = 0; fl.toMe = true; fl.toMate = false; fl.isSet = true;
      aim.position.set(fl.b.x, .05, fl.b.z); aim.visible = true; aimMate.visible = false;
      float3(mate, 'Set! Spike it!', 'combo', 90);
    }
    function hitBack() {
      hits++; rally++; best = Math.max(best, rally);
      const spike = fl.isSet; if (spike) spikes++;
      const pts = (spike ? 25 : 10) + Math.min(10, rally - 1) * 2; score += pts; scoreEl.textContent = score;
      S.sfx(spike ? 'whoosh' : rally % 5 === 0 ? 'ding' : 'pop'); act(hero, 'jump', 500);
      const sp = W3.toScreen(V3(ball.position.x, ball.position.y + .6, ball.position.z)); if (sp) floatText(sp.x, sp.y, spike ? `SPIKE! +${pts}` : rally > 1 ? `+${pts} \u00b7 rally ${rally}` : `+${pts}`, spike || rally % 5 === 0 ? 'combo' : 'good');
      if (spike || rally % 5 === 0) cheer();
      fl.a.copy(ball.position); fl.b.set((Math.random() * 2 - 1) * (CW - 1.2), 1.6, -2 - Math.random() * (CD - 4));
      fl.dur = spike ? .75 : 1.3 / Math.sqrt(roundSpeed()); fl.h = spike ? 1.4 : 3.6; fl.k = 0; fl.toMe = false; fl.toMate = false; fl.isSet = false; aim.visible = false;
      // the nearest player on the other team runs for it
      fl.hitter = opp.reduce((a, b) => Math.hypot(b.position.x - fl.b.x, b.position.z - fl.b.z) < Math.hypot(a.position.x - fl.b.x, a.position.z - fl.b.z) ? b : a, opp[0]);
    }
    function miss() {
      rally = 0;
      if (fl.isSet) { floatText(640, 300, 'The pass got away! No heart lost', 'bad'); S.sfx('wrong'); aim.visible = false; fl.wait = 1.1; fl.isSet = false; return; }
      lives--; hud.querySelector('.c-hearts').innerHTML = hearts(lives);
      S.sfx('wrong'); W3.popIn && spark3(V3(ball.position.x, .5, ball.position.z), 10);
      floatText(640, 300, lives > 0 ? 'Missed! Keep going' : 'Oh no!', 'bad');
      aim.visible = false; fl.wait = 1.1;
      if (lives <= 0) end();
    }
    // the end of a round: a bigger team comes in, or the match is over
    const banner = add(`<div class="bv-banner" hidden></div>`);
    async function roundOver() {
      live = false; aim.visible = false; aimMate.visible = false; cleared = round;
      if (round >= ROUNDS) { end(); return; }
      round++; hud.querySelector('.bv-round b').textContent = round;
      S.sfx('fanfare'); cheer(); act(hero, 'cheer', 1500);
      banner.innerHTML = `<b>Round ${round}!</b><span>${round === 2 ? 'Two players on the other team, and a teammate for you! Hit the blue passes for a SPIKE.' : 'Three players now, and the ball is faster!'}</span>`;
      banner.hidden = false; banner.classList.remove('pop'); void banner.offsetWidth; banner.classList.add('pop');
      addOpp(LOOKS[round === 2 ? 0 : 3]);
      if (round === 2 && !mate) { mate = W3.kid('wei', { look: LOOKS[4], anim: 'wave', scale: 1 }); put(mate, -3, 0, 6.5); mate.rotation.y = Math.PI; W3.popIn && W3.popIn(mate); setTimeout(() => act(mate, 'idle'), 1500); }
      await sleep(2600); if (!alive(t)) return;
      banner.hidden = true;
      await countdown(t); if (!alive(t) || over) return;
      left = SECS; fl.wait = 0; fl.hitter = opp[Math.floor(Math.random() * opp.length)]; live = true; serve();
    }
    // drinks on the sand
    const GOOD_D = ['water', 'water', 'watermelon'], SWEET_D = ['soda', 'bubbleTea', 'juiceBox'];
    const drinksOn = []; let dropIn = 2.5;
    function dropDrink() {
      const good = Math.random() < (water < 40 ? .8 : .6), id = good ? GOOD_D[Math.floor(Math.random() * GOOD_D.length)] : SWEET_D[Math.floor(Math.random() * SWEET_D.length)];
      const x = (Math.random() * 2 - 1) * (CW - .8), z = 1.8 + Math.random() * (CD - 4);
      if (Math.hypot(x - pos.x, z - pos.z) < 2) return;
      const tk = W3.token(id, { r: .5, ring: good ? '#4D96FF' : '#E63946' }); put(tk, x, .9, z); W3.spin(tk, 1.5); W3.popIn && W3.popIn(tk);
      drinksOn.push({ tk, id, good, x, z, life: 7 });
    }
    function end() {
      if (over) return; over = true; live = false; aim.visible = false;
      act(hero, lives > 0 ? 'cheer' : 'idle', 2000);
      setTimeout(() => {
        if (!alive(t)) return;
        arcadeResult(t, 'beach', score, [['Rounds played', `${cleared} / ${ROUNDS}`], ['Hits', hits], ['Spikes', spikes], ['Best rally', best], ['Water drunk', drinks], ['Sweet drinks', sweet]], score / 12, [
          ['Play all 3 rounds with a heart left', cleared >= ROUNDS && lives > 0], ['Keep a rally of 8 hits', best >= 8], ['Drink plain water 3 times, no sweet drinks', drinks >= 3 && sweet === 0]]);
      }, 1200);
    }

    W3.onTick((dt, tm) => {
      foam.forEach((f, i) => { const k = Math.sin(tm * .9 + i * 1.9); f.position.z = -36.2 - i * 1.6 + k * 1.1; f.material.opacity = .35 + (k + 1) * .25; f.scale.z = 1 + (1 - k) * .4; });
      if (!live) { ball.position.y = 2.2 + Math.sin(tm * 3) * .15; ball.position.x = fl.hitter.position.x; ball.position.z = fl.hitter.position.z + .6; shadow.position.set(ball.position.x, .04, ball.position.z); return; }
      left -= dt; timeEl.textContent = Math.max(0, Math.ceil(left));
      timeEl.parentNode.classList.toggle('bv-hurry', left < 6);
      if (left <= 0) { roundOver(); return; }
      // the hot sun makes Sihat thirsty
      water = Math.max(0, water - dt * (HARD ? 4.2 : 3.2)); barEl.style.width = water + '%';
      barEl.style.background = water < 30 ? '#E63946' : '#4D96FF';
      hud.querySelector('.bv-water').classList.toggle('low', water < 30);
      slow = Math.max(0, slow - dt);
      // thirsty = tired: Sihat slows down, bends over, pants, sweats and wipes the forehead
      const tiredGoal = water < 40 ? Math.min(1, (40 - water) / 32) : 0;
      tired += (tiredGoal - tired) * Math.min(1, dt * 2); hero.userData.tired = tired;
      if (tired > .15) {
        sweatIn -= dt * (.5 + tired);
        if (sweatIn <= 0) { sweatIn = .45; sweat.push({ m: put(W3.mesh(sweatGeo, sweatMat, 0, 0, 0), pos.x + (Math.random() - .5) * .5, 2.1 + Math.random() * .2, pos.z + (Math.random() - .5) * .3), vx: (Math.random() - .5) * 1.6, vy: 1.2 + Math.random(), life: .8 }); }
        wipeIn -= dt;
        if (wipeIn <= 0 && tired > .45 && hero.userData.anim === 'idle') { wipeIn = 3.5 + Math.random() * 2; act(hero, 'wipe', 900); }
      }
      for (let i = sweat.length - 1; i >= 0; i--) { const d = sweat[i]; d.life -= dt; d.vy -= dt * 9; d.m.position.x += d.vx * dt; d.m.position.y += d.vy * dt; if (d.life <= 0 || d.m.position.y < .1) { W3.world.remove(d.m); sweat.splice(i, 1); } }
      // move
      const sp = 7.2 * (1 - tired * .4) * (water < 1 ? .7 : 1) * (slow > 0 ? .55 : 1);
      let mx = (keys.arrowright || keys.d || hold.right ? 1 : 0) - (keys.arrowleft || keys.a || hold.left ? 1 : 0);
      let mz = (keys.arrowdown || keys.s || hold.down ? 1 : 0) - (keys.arrowup || keys.w || hold.up ? 1 : 0);
      if (goal && !mx && !mz) { const dx = goal.x - pos.x, dz = goal.z - pos.z, d = Math.hypot(dx, dz); if (d > .15) { mx = dx / d; mz = dz / d; } else goal = null; }
      const ml = Math.hypot(mx, mz);
      if (ml > 0) {
        pos.x = Math.max(-CW, Math.min(CW, pos.x + mx / ml * sp * dt)); pos.z = Math.max(1.2, Math.min(CD - 1.2, pos.z + mz / ml * sp * dt));
        hero.rotation.y = Math.atan2(mx, mz); if (hero.userData.anim !== 'run') act(hero, 'run');
      } else if (hero.userData.anim === 'run') act(hero, 'idle');
      if (ml > 0 && hero.userData.anim === 'wipe') act(hero, 'run');
      // the other team: the chosen player runs under the ball, the others go back to their places
      opp.forEach((k, i) => {
        const chase = !fl.toMe && !fl.toMate && k === fl.hitter, h = homeOf(i, opp.length);
        const tx = chase ? fl.b.x : h.x, tz = chase ? fl.b.z - .6 : h.z, f = Math.min(1, dt * (chase ? 3 : 1.6));
        const ox = k.position.x, oz = k.position.z; k.position.x += (tx - ox) * f; k.position.z += (tz - oz) * f;
        const moving = Math.hypot(k.position.x - ox, k.position.z - oz) > dt * .8;
        if (moving && k.userData.anim === 'idle') act(k, 'run'); else if (!moving && k.userData.anim === 'run') act(k, 'idle');
      });
      if (mate) { const mx2 = pos.x > 0 ? -2.8 : 2.8, f = Math.min(1, dt * 1.5); if (!fl.toMate) mate.position.x += (mx2 - mate.position.x) * f; mate.position.z += (6.6 - mate.position.z) * f; }
      // the ball
      if (fl.wait > 0) { fl.wait -= dt; if (fl.wait <= 0 && !over) serve(); ball.position.y = Math.max(.38, ball.position.y - dt * 6); shadow.position.set(ball.position.x, .04, ball.position.z); }
      else {
        fl.k = Math.min(1, fl.k + dt / fl.dur);
        const k = fl.k; ball.position.set(fl.a.x + (fl.b.x - fl.a.x) * k, fl.a.y + (fl.b.y - fl.a.y) * k + fl.h * 4 * k * (1 - k), fl.a.z + (fl.b.z - fl.a.z) * k);
        ball.rotation.x += dt * 8; ball.rotation.z += dt * 5;
        shadow.position.set(ball.position.x, .04, ball.position.z); shadow.scale.setScalar(.6 + Math.max(0, 1 - ball.position.y / 6) * .6);
        if (fl.toMe) {
          const reach = (HARD ? 1.35 : 1.6) + (fl.isSet ? .3 : 0);
          if (k > .72 && Math.hypot(ball.position.x - pos.x, ball.position.z - pos.z) < reach) hitBack();
          else if (k >= 1) miss();
        } else if (fl.toMate) { if (k >= 1) setForSpike(); }
        else if (k >= 1) { act(fl.hitter, 'jump', 500); S.sfx('pop'); serve(V3(ball.position.x, ball.position.y, ball.position.z)); }
      }
      // drinks
      dropIn -= dt; if (dropIn <= 0) { dropIn = 3 + Math.random() * 2.5; if (drinksOn.length < 3) dropDrink(); }
      for (let i = drinksOn.length - 1; i >= 0; i--) {
        const d = drinksOn[i]; d.life -= dt;
        if (Math.hypot(d.x - pos.x, d.z - pos.z) < 1.1) {
          if (d.good) { drinks++; water = Math.min(100, water + (d.id === 'water' ? 40 : 25)); score += 5; S.sfx('ding'); float3(hero, d.id === 'water' ? '\u{1F4A7} +5' : '\u{1F349} +5', 'good', 90); act(hero, 'cheer', 600); spark3(V3(pos.x, 1.6, pos.z), 14); }
          else { sweet++; water = Math.max(0, water - 12); slow = 3; S.sfx('wrong'); float3(hero, '\u{1F964} slow!', 'bad', 90); act(hero, 'tired', 900); }
          scoreEl.textContent = score; spark3(V3(d.x, 1, d.z), 8); remove3(d.tk); drinksOn.splice(i, 1);
        } else if (d.life <= 0) { remove3(d.tk); drinksOn.splice(i, 1); }
      }
    });
    botApi.beach = { get live() { return live; }, get round() { return round; }, skip: () => { if (DEMO) left = .1; }, thirsty: () => { if (DEMO) water = 12; }, get tired() { return tired; }, hero, ball, fl, aim, drinks: drinksOn, opp, moveTo: (x, z) => { goal = V3(x, 0, z); } };

    await howTo(t, 'beach');
    if (!alive(t)) return;
    await say('beach_intro');
    if (!alive(t)) return;
    await countdown(t);
    if (!alive(t)) return;
    live = true; serve();
  };


  /* ======================================================
     COINS, HERO SHOP AND PETS
     Every game pays coins; the shop sells hats, shirts, capes and pets for Sihat.
     ====================================================== */
  const SHOP = {
    hat: [
      { id: 'none', en: 'No hat', ms: 'Tiada', price: 0 }, { id: 'band', en: 'Sports Band', ms: 'Ikat Kepala', price: 40 },
      { id: 'cap', en: 'Red Cap', ms: 'Topi Merah', price: 60 }, { id: 'phones', en: 'Headphones', ms: 'Fon Kepala', price: 90 },
      { id: 'party', en: 'Party Hat', ms: 'Topi Parti', price: 120 }, { id: 'helmet', en: 'Bike Helmet', ms: 'Topi Keledar', price: 150 },
      { id: 'chef', en: 'Chef Hat', ms: 'Topi Cef', price: 200 }, { id: 'ninja', en: 'Ninja Band', ms: 'Ikat Ninja', price: 250 },
      { id: 'crown', en: 'Golden Crown', ms: 'Mahkota Emas', price: 400 }
    ],
    shirt: [
      { id: 'teal', c: '#2FB3A2', en: 'Teal', ms: 'Hijau Laut', price: 0 }, { id: 'red', c: '#E63946', en: 'Red', ms: 'Merah', price: 30 },
      { id: 'blue', c: '#4D96FF', en: 'Blue', ms: 'Biru', price: 30 }, { id: 'purple', c: '#9B5DE5', en: 'Purple', ms: 'Ungu', price: 30 },
      { id: 'orange', c: '#FF8A1F', en: 'Orange', ms: 'Oren', price: 30 }, { id: 'pink', c: '#FF6FB5', en: 'Pink', ms: 'Merah Jambu', price: 30 },
      { id: 'black', c: '#2B2D42', en: 'Black', ms: 'Hitam', price: 60 }, { id: 'gold', c: '#FFC300', en: 'Gold', ms: 'Emas', price: 150 },
      { id: 'star', c: '#FFE066', en: 'Star Shirt', ms: 'Baju Bintang', price: 0, stars: 6 }
    ],
    cape: [
      { id: 'red', c: '#E63946', en: 'Red Cape', ms: 'Jubah Merah', price: 0 }, { id: 'none', c: null, en: 'No cape', ms: 'Tiada', price: 0 },
      { id: 'blue', c: '#4D96FF', en: 'Blue Cape', ms: 'Jubah Biru', price: 60 }, { id: 'green', c: '#52B788', en: 'Green Cape', ms: 'Jubah Hijau', price: 60 },
      { id: 'purple', c: '#7B2CBF', en: 'Purple Cape', ms: 'Jubah Ungu', price: 80 }, { id: 'gold', c: '#FFC300', en: 'Gold Cape', ms: 'Jubah Emas', price: 250 },
      { id: 'galaxy', c: '#3A0CA3', en: 'Galaxy Cape', ms: 'Jubah Galaksi', price: 0, stars: 12 }, { id: 'rainbow', c: '#FF5DA2', en: 'Rainbow Cape', ms: 'Jubah Pelangi', price: 0, stars: 20 }
    ],
    ride: [
      { id: 'bike', en: 'Bicycle', ms: 'Basikal', price: 0, speed: 15, lift: .55 },
      { id: 'banana', en: 'Banana Scooter', ms: 'Skuter Pisang', price: 120, speed: 16, lift: .5 },
      { id: 'watermelon', en: 'Watermelon Car', ms: 'Kereta Tembikai', price: 220, speed: 17, lift: .45 },
      { id: 'pineapple', en: 'Pineapple Kart', ms: 'Kart Nanas', price: 300, speed: 18, lift: .5 },
      { id: 'carrot', en: 'Carrot Hover Board', ms: 'Papan Lobak', price: 400, speed: 20, lift: .75 },
      { id: 'boat', en: 'Coconut Cruiser', ms: 'Kereta Kelapa', price: 500, speed: 19, lift: .6 }
    ],
    pet: [
      { id: 'none', en: 'No pet', ms: 'Tiada', price: 0 }, { id: 'kitten', en: 'Kitten', ms: 'Anak Kucing', price: 150 },
      { id: 'puppy', en: 'Puppy', ms: 'Anak Anjing', price: 150 }, { id: 'bunny', en: 'Bunny', ms: 'Arnab', price: 200 },
      { id: 'dino', en: 'Dino', ms: 'Dinosaur', price: 300 }, { id: 'buddy', en: 'Mini Buddy', ms: 'Buddy Kecil', price: 0, stars: 26 }
    ]
  };
  const SHOP_TABS = [['hat', 'Hats', 'Topi'], ['shirt', 'Shirts', 'Baju'], ['cape', 'Capes', 'Jubah'], ['pet', 'Pets', 'Haiwan'], ['ride', 'Rides', 'Kenderaan']];
  // a first gift of coins: more for players who already earned badges
  if (typeof state.coins !== 'number') state.coins = 50 + Object.values(state.badges).filter(Boolean).length * 30;
  if (!state.avatar) state.avatar = { hat: 'none', shirt: 'teal', cape: 'red', pet: 'none' };
  if (!state.owned) state.owned = ['hat:none', 'shirt:teal', 'cape:red', 'cape:none', 'pet:none'];
  if (!state.golden) state.golden = [];
  if (!state.avatar.ride) state.avatar.ride = 'bike';
  if (!state.owned.includes('ride:bike')) state.owned.push('ride:bike');
  save();
  const item = (cat, id) => SHOP[cat].find(i => i.id === id) || SHOP[cat][0];
  const BODY_DEF = { girl: false, skin: '#D19560', hair: 'short', hairC: '#2E211B', skirt: false };
  function bodyLook() { const b = Object.assign({}, BODY_DEF, state.body || {}); return { skin: b.skin, hair: b.hair, hairC: b.hairC, skirt: b.skirt, shorts: b.skirt ? '#9B5DE5' : '' }; }
  W3.setLook(who => who === 'sihat' ? Object.assign(bodyLook(), { shirt: item('shirt', state.avatar.shirt).c, cape: item('cape', state.avatar.cape).c, hat: state.avatar.hat }) : null);
  function addCoins(n) { n = Math.max(0, Math.round(n)); state.coins += n; save(); return n; }
  const coinChip = () => `<span class="coin-ico">${A.art('coin')}</span><b>${state.coins}</b>`;
  function addPet(owner) {
    if (!state.avatar.pet || state.avatar.pet === 'none') return null;
    const pg = W3.pet(state.avatar.pet); put(pg, owner.position.x - .9, 0, owner.position.z + .6);
    W3.onTick((dt, tm) => W3.petFollow(pg, owner, dt, tm));
    return pg;
  }

  SCENES.shop = function (t, tab) {
    tab = tab || 'hat';
    W3.reset({ cam: [-1, 2.4, 12.2], look: [-1, 1.35, 6], fogNear: 30, fogFar: 90 });
    SETS.village();
    const pod = W3.group(-3, 0, 6, W3.world);
    W3.mesh(new T3.CylinderGeometry(1.5, 1.6, .4, 8), [W3.M('#FFD166'), W3.studMat('#FFD166', 3, 3), W3.M('#FFD166')], 0, .2, 0, pod);
    W3.mesh(new T3.CylinderGeometry(1.62, 1.62, .08, 8), '#ffffff', 0, .02, 0, pod);
    let avatar = null, petM = null, spinY = .35, dragX = null;
    function dress(jump) {
      if (avatar) remove3(avatar); if (petM) remove3(petM);
      avatar = W3.kid('sihat', { anim: jump ? 'cheer' : 'idle', scale: 1.15 }); put(avatar, 0, .4, 0, pod); avatar.rotation.y = spinY;
      if (jump) setTimeout(() => { if (alive(t) && avatar) act(avatar, 'idle'); }, 1300);
      petM = null;
      if (state.avatar.pet !== 'none') { petM = W3.pet(state.avatar.pet); put(petM, 1.05, .4, .55, pod); petM.rotation.y = -.4; petM.scale.setScalar(1.25); }
      W3.setCam(tab === 'ride' ? [-1, 3.2, 14.5] : [-1, 2.4, 12.2], tab === 'ride' ? [-1.6, 1.2, 6] : [-1, 1.35, 6], 450);
      if (tab === 'ride') {
        // show Sihat on the chosen ride
        const rd = rideModel(state.avatar.ride); rd.scale.setScalar(1 / 1.15); avatar.add(rd);
        act(avatar, 'ride'); avatar.children[0].position.y = item('ride', state.avatar.ride).lift;
        if (petM) petM.visible = false;
      }
    }
    dress();
    W3.onTick((dt, tm) => {
      if (dragX === null) spinY += dt * .35;
      if (avatar) avatar.rotation.y = spinY;
      if (petM) petM.userData.body.position.y = Math.abs(Math.sin(tm * 3)) * .08;
    });
    // drag on the stage to turn Sihat around
    const pd = e => { if (e.target === sceneEl) dragX = e.clientX; };
    const pm = e => { if (dragX !== null) { spinY += (e.clientX - dragX) * .012; dragX = e.clientX; } };
    const pu = () => { dragX = null; };
    sceneEl.addEventListener('pointerdown', pd); window.addEventListener('pointermove', pm); window.addEventListener('pointerup', pu);
    onCleanup(() => { sceneEl.removeEventListener('pointerdown', pd); window.removeEventListener('pointermove', pm); window.removeEventListener('pointerup', pu); });

    add(`<div class="level-title">Hero Shop<small>Kedai Wira</small></div>`);
    const coins = add(`<div class="coin-chip shop-coins">${coinChip()}</div>`);
    const back = add(`<button class="btn small book-back">&#9664;&#xFE0E; Map</button>`);
    back.onclick = () => { S.sfx('click'); go('map'); };
    add(`<div class="shop-tip card">Drag to turn Sihat &middot; <small>Seret untuk pusing</small></div>`);
    const panel = add(`<div class="shop-panel card"><div class="shop-tabs">${SHOP_TABS.map(([k, en, ms]) => `<button data-k="${k}">${en}<small>${ms}</small></button>`).join('')}</div><div class="shop-grid"></div>
      <p class="shop-earn">Earn coins: badges, arcade games, beach volleyball and coins on the map!<small>Dapatkan syiling dalam permainan</small></p></div>`);
    const grid = panel.querySelector('.shop-grid');
    function pic(cat, it) {
      if (cat === 'shirt') return `<span class="swatch shirt" style="background:${it.c}"></span>`;
      if (cat === 'cape') return it.c ? `<span class="swatch cape" style="background:${it.c}"></span>` : '<span class="swatch none">&#10005;</span>';
      if (it.id === 'none') return '<span class="swatch none">&#10005;</span>';
      const src = cat === 'ride' ? W3.snapItem('ride', it.id, () => rideModel(it.id)) : W3.snapItem(cat, it.id);
      return src ? `<img src="${src}" alt="" draggable="false">` : '';
    }
    function paint() {
      panel.querySelectorAll('.shop-tabs button').forEach(b => b.classList.toggle('on', b.dataset.k === tab));
      coins.innerHTML = coinChip();
      grid.innerHTML = SHOP[tab].map(it => {
        if (it.stars && totalStars() >= it.stars && !state.owned.includes(tab + ':' + it.id)) { state.owned.push(tab + ':' + it.id); save(); }
        const own = state.owned.includes(tab + ':' + it.id), on = state.avatar[tab] === it.id;
        const act2 = on ? `<span class="tag on">${tab === 'ride' ? 'Riding' : 'Wearing'} &#10004;&#xFE0E;</span>` : own ? `<span class="tag">${tab === 'ride' ? 'Ride' : 'Wear'}</span>` : it.stars ? `<span class="tag lock">&#128274; &#9733;${it.stars}</span>` : `<span class="tag buy ${state.coins < it.price ? 'poor' : ''}"><i>${A.art('coin')}</i>${it.price}</span>`;
        return `<button class="shop-item ${on ? 'on' : ''}" data-id="${it.id}"><div class="pic">${pic(tab, it)}</div><b>${it.en}</b><small>${it.ms}</small>${act2}</button>`;
      }).join('');
      grid.querySelectorAll('.shop-item').forEach(b => b.onclick = () => choose(b.dataset.id, b));
    }
    function choose(id, btn) {
      const it = item(tab, id), key = tab + ':' + id;
      if (state.avatar[tab] === id) return;
      if (!state.owned.includes(key) && it.stars) {
        if (totalStars() >= it.stars) state.owned.push(key);
        else { S.sfx('wrong'); shake(btn); floatText(640, 300, `Collect ${it.stars} stars to unlock! You have ${totalStars()}.`, 'bad'); return; }
      }
      if (!state.owned.includes(key)) {
        if (state.coins < it.price) { S.sfx('wrong'); shake(btn); shake(coins); say('shop_poor'); return; }
        state.coins -= it.price; state.owned.push(key);
        S.sfx('fanfare'); confetti(40); say('shop_buy');
        const p = middle(btn); burst(p.x, p.y, 12);
      } else S.sfx('pop');
      state.avatar[tab] = id; save();
      dress(true); paint();
      spark3(V3(-3, 1.6, 6), 18);
    }
    panel.querySelectorAll('.shop-tabs button').forEach(b => b.onclick = () => { S.sfx('click'); const was = tab; tab = b.dataset.k; paint(); if (was === 'ride' || tab === 'ride') dress(); });
    paint();
    say('shop_intro');
  };

  /* ---------- one Menu button on the map: everything else opens in a small panel ---------- */
  function mapMenu() {
    const sc = document.getElementById('scene');
    const pick = sel => sc.querySelector(sel);
    const ZHM = { 'Hero Book': '英雄图鉴', 'Hero Shop': '英雄商店', 'My Hero': '我的英雄', 'Story': '故事', 'Badges': '徽章', 'Settings': '设置', 'About': '关于游戏',
      'Language': '语言', 'Music': '音乐', 'Sound effects': '音效', 'Voices': '配音', 'Brightness': '亮度', 'Festival': '节日', 'Captions': '字幕', 'Full screen': '全屏', 'Hard mode': '困难模式', 'Hear it again': '再听一次' };
    const zhT = (en, z) => zhOn() && (z || ZHM[en]) ? `<small class="mt-zh">${z || ZHM[en]}</small>` : '';
    const msT = ms => msOn() ? `<small>${ms}</small>` : '';
    const btn = add(`<button class="btn small menu-btn no-zh" aria-label="Menu"><span class="burger"><i></i><i></i><i></i></span><span>Menu${msOn() || zhOn() ? `<small>${msOn() ? 'Menu' : ''}${zhOn() ? (msOn() ? ' &middot; ' : '') + '菜单' : ''}</small>` : ''}</span></button>`);
    const hard = !!state.hard;
    const panel = add(`<div class="menu-panel card no-zh" hidden>
        <div class="mp-head"><button class="mp-back" aria-label="Back" hidden>&#9664;&#xFE0E;</button><b class="mp-title">Menu</b>
          <span class="mp-gold" title="Golden apples">${A.art('apple')}<b>${state.golden.length} / ${GOLDEN.length}</b></span>${hard ? '<span class="mp-hard">HARD</span>' : ''}
          <button class="mp-x" aria-label="Close">&times;</button></div>
        <div class="mp-body"></div></div>`);
    const body = panel.querySelector('.mp-body'), back = panel.querySelector('.mp-back'), title = panel.querySelector('.mp-title');
    const clickOf = sel => () => { const el = pick(sel); if (el) el.click(); };
    const tileHTML = (ico, en, ms, extra, zh) => `<span class="mt-ico">${ico}</span><b>${en}</b>${msT(ms)}${zhT(en, zh)}`;
    function tile(parent, ico, en, ms, run, extra, zh) {
      const b = document.createElement('button');
      b.className = 'mp-tile' + (extra ? ' ' + extra : '');
      b.innerHTML = tileHTML(ico, en, ms, extra, zh);
      b.onclick = () => { S.sfx('click'); run(b); };
      parent.appendChild(b); return b;
    }
    function view(name) {
      body.innerHTML = '';
      back.hidden = name === 'home';
      title.textContent = { home: 'Menu', badges: 'My Badges', settings: 'Settings', about: 'About the game', festival: 'Festival theme', music: 'Background music' }[name];
      back.onclick = () => { S.sfx('click'); view(name === 'music' ? 'settings' : 'home'); };
      if (name === 'home') {
        const grid = document.createElement('div'); grid.className = 'mp-grid'; body.appendChild(grid);
        const nBook = Object.keys(state.book).length, nAll = BOOK_FOODS.length + BOOK_ACTS.length;
        const rk = rankInfo(state.xp || 0), nBadge = Object.values(state.badges).filter(Boolean).length;
        tile(grid, A.icon('book'), 'Hero Book', `${nBook} / ${nAll}`, clickOf('.book-btn'), 't-book');
        tile(grid, `<span class="rank-ico r${rk.i}">${A.icon('star')}</span>`, rk.name, `${state.xp || 0} XP`, clickOf('.arcade-btn'), 't-rank', '等级 · 小游戏');
        tile(grid, A.art('coin'), 'Hero Shop', 'Kedai Wira', clickOf('.shop-btn'), 't-shop');
        tile(grid, A.portrait('sihat'), 'My Hero', 'Wira &amp; Dunia', clickOf('.map-me'), 't-me');
        const bt = tile(grid, A.badge('boss', !!state.badges.boss), 'Badges', `${nBadge} / 5`, () => view('badges'), 't-badge');
        if (pick('.cert-btn')) bt.insertAdjacentHTML('beforeend', '<span class="mt-new">!</span>');
        tile(grid, '<span class="mt-play">&#9654;&#xFE0E;</span>', 'Story', 'Cerita', clickOf('.story-btn'), 't-story');
        tile(grid, `<span class="mt-fest">${fest() ? FESTS[fest()].ico : '\u{1F389}'}</span>`, 'Festival', fest() ? FESTS[fest()].ms : 'Perayaan', () => view('festival'), 't-fest', '节日');
        tile(grid, '<span class="mt-dark">&#9881;</span>', 'Settings', 'Tetapan', () => view('settings'), 't-set');
        tile(grid, '<span class="mt-dark">i</span>', 'About', 'Tentang', () => view('about'), 't-about');
      } else if (name === 'badges') {
        const order = ['food', 'plate', 'move', 'home', 'boss'], names = [['Food Smart', 'Bijak Makanan'], ['Healthy Plate', 'Pinggan Sihat'], ['Active Body', 'Badan Aktif'], ['Healthy Habits', 'Tabiat Sihat'], ['Healthy Hero', 'Wira Sihat']];
        body.insertAdjacentHTML('beforeend', `<div class="mp-badges">${order.map((k, i) => `<div class="mp-bd ${state.badges[k] ? 'on' : ''}">${A.badge(k, state.badges[k])}<b>${names[i][0]}</b>${msT(names[i][1])}<span>${state.badges[k] ? '\u2605'.repeat(state.stars[k] || 1) : 'locked'}</span></div>`).join('')}</div>`);
        const cert = pick('.cert-btn');
        if (cert) { const c = document.createElement('button'); c.className = 'btn green mp-cert'; c.textContent = 'Get My Certificate!'; c.onclick = () => { S.sfx('click'); go('certificate'); }; body.appendChild(c); }
        else body.insertAdjacentHTML('beforeend', `<p class="mp-note">Win all 5 badges to get your Hero Card!${msOn() ? '<small>Menangi 5 lencana untuk dapat Kad Wira!</small>' : ''}</p>`);
      } else if (name === 'settings') {
        const list = document.createElement('div'); list.className = 'mp-set'; body.appendChild(list);
        const row = (en, ms, val, run) => {
          const r = document.createElement('div'); r.className = 'mp-row2';
          r.innerHTML = `<span><b>${en}</b>${msT(ms)}${zhT(en)}</span><button class="mp-sw">${val()}</button>`;
          const b = r.querySelector('button'); b.onclick = () => { S.sfx('click'); run(); b.innerHTML = val(); };
          list.appendChild(r);
        };
        const LN = { all: 'EN + BM + 中文', en: 'English', ms: 'Bahasa Melayu', zh: '中文' };
        row('Language', 'Bahasa', () => LN[state.lang], () => document.getElementById('btn-lang').click());
        // a slider with an ON / OFF button beside it
        const slider = (en, ms, ico, get, set, sw) => {
          const r = document.createElement('div'); r.className = 'mp-row2 mp-slide';
          r.innerHTML = `<span><b>${en}</b>${msT(ms)}${zhT(en)}</span><div class="sl-box"><i class="sl-ico">${ico}</i><input type="range" min="0" max="100" step="5" aria-label="${en}"><output></output></div>${sw ? '<button class="mp-sw small"></button>' : '<i class="sw-gap"></i>'}`;
          const inp = r.querySelector('input'), out = r.querySelector('output'), b = r.querySelector('button');
          const show = () => { const v = Math.round(get() * 100); inp.value = v; out.textContent = v + '%'; inp.style.setProperty('--p', (v - inp.min) / (inp.max - inp.min) * 100 + '%'); if (b) b.textContent = sw.val(); };
          inp.oninput = () => { set(inp.value / 100); show(); };
          inp.onchange = () => { save(); S.sfx('pop'); };
          if (b) b.onclick = () => { S.sfx('click'); sw.run(); show(); };
          show(); list.appendChild(r);
        };
        const vol = k => (state.vol && state.vol[k] != null ? state.vol[k] : 1);
        const setV = (k, v) => { state.vol = Object.assign({ music: 1, sfx: 1, voice: 1 }, state.vol, { [k]: v }); applyLooks(); };
        const musicBtn = document.getElementById('btn-music');
        slider('Music', 'Muzik', '\u{1F3B5}', () => vol('music'), v => setV('music', v), { val: () => musicBtn.classList.contains('off') ? 'OFF' : 'ON', run: () => musicBtn.click() });
        { const r = document.createElement('div'); r.className = 'mp-row2'; const cur = BGM.find(b => b.k === (state.bgm || '')) || BGM[0];
          r.innerHTML = `<span><b>Background music</b>${msT('Muzik latar')}${zhT('Background music', '背景音乐')}</span><button class="mp-sw mp-bgm">${cur.ico} ${cur.en} &#9656;</button>`;
          r.querySelector('button').onclick = () => { S.sfx('click'); view('music'); }; list.appendChild(r); }
        slider('Sound effects', 'Kesan bunyi', '\u{1F50A}', () => vol('sfx'), v => setV('sfx', v));
        slider('Voices', 'Suara', '\u{1F5E3}', () => vol('voice'), v => setV('voice', v));
        list.querySelectorAll('.mp-slide input').forEach((inp, i) => { if (i === 2) inp.onchange = () => { save(); say('map1'); }; });
        const BR = { min: 60, max: 140 };
        slider('Brightness', 'Kecerahan', '\u2600\uFE0F', () => state.bright || 1, v => { state.bright = v; applyLooks(); });
        { const inp = list.lastChild.querySelector('input'); inp.min = BR.min; inp.max = BR.max; inp.value = Math.round((state.bright || 1) * 100); inp.dispatchEvent(new Event('input')); }
        row('Captions', 'Sari kata', () => state.cc ? 'ON' : 'OFF', () => document.getElementById('btn-cc').click());
        row('Hear it again', 'Dengar semula', () => '&#128264; Play', () => { const sp = document.querySelector('#subtitle .icon-btn'); if (sp) sp.click(); });
        row('Hard mode', 'Mod sukar', () => state.hard ? 'ON' : 'OFF', () => { state.hard = !state.hard; save(); if (state.hard) say('hard_on'); });
        row('Full screen', 'Skrin penuh', () => document.fullscreenElement ? 'ON' : 'OFF', () => { document.getElementById('btn-full').click(); });
      } else if (name === 'festival') {
        body.insertAdjacentHTML('beforeend', `<p class="mp-note">Pick a Malaysian festival: the island gets decorations, fireworks and its own theme song!${msOn() ? '<small>Pilih perayaan: hiasan, bunga api dan lagu tema!</small>' : ''}</p>`);
        const grid = document.createElement('div'); grid.className = 'mp-fest'; body.appendChild(grid);
        [['', '\u2600\uFE0F', 'No festival', 'Tiada perayaan', '普通']].concat(Object.keys(FESTS).map(k => [k, FESTS[k].ico, FESTS[k].en, FESTS[k].ms, FESTS[k].zh])).forEach(([k, ico, en, ms, zh]) => {
          const b = document.createElement('button'); b.className = 'mp-fb' + (fest() === k ? ' on' : '');
          if (k) b.style.setProperty('--fc', FESTS[k].col);
          b.innerHTML = `<span class="mfb-ico">${ico}</span><b>${en}</b>${msT(ms)}${zhOn() ? `<small class="mt-zh">${zh}</small>` : ''}`;
          b.onclick = () => { S.sfx('click'); if (fest() === k) return; state.fest = k; save(); go('map'); };
          grid.appendChild(b);
        });
      } else if (name === 'music') {
        body.insertAdjacentHTML('beforeend', `<p class="mp-note">Tap a song to hear it. It plays everywhere on the island and in the games.${msOn() ? '<small>Ketik lagu untuk mendengarnya.</small>' : ''}</p>`);
        const grid = document.createElement('div'); grid.className = 'mp-fest mp-music'; body.appendChild(grid);
        const songs = BGM.concat(Object.keys(FESTS).map(k => ({ k: 'fest_' + k, ico: FESTS[k].ico, en: FESTS[k].en, ms: FESTS[k].ms, zh: FESTS[k].zh, file: 'fest' })));
        songs.forEach(sg => {
          const b = document.createElement('button'); b.className = 'mp-fb' + ((state.bgm || '') === sg.k ? ' on' : '');
          b.style.setProperty('--fc', sg.k.startsWith('fest_') ? FESTS[sg.k.slice(5)].col : '#2A9D8F');
          b.innerHTML = `<span class="mfb-ico">${sg.ico}</span><b>${sg.en}</b>${msT(sg.ms)}${zhOn() ? `<small class="mt-zh">${sg.zh}</small>` : ''}<i class="mfb-eq"><i></i><i></i><i></i></i>`;
          b.onclick = () => {
            S.sfx('click'); state.bgm = sg.k; save();
            grid.querySelectorAll('.mp-fb').forEach(x => x.classList.toggle('on', x === b));
            const mb = document.getElementById('btn-music'); if (mb && mb.classList.contains('off')) mb.click();
            S.startMusic(trackFor(curScene));
          };
          grid.appendChild(b);
        });
      } else if (name === 'about') {
        body.insertAdjacentHTML('beforeend', `<div class="mp-about">
          <h3>Healthy Hero Adventure</h3>
          <p>A 3D game for children aged 7 to 9 from the <b>Healthy Kids, Happy Lives</b> campaign: eat smart (Suku-Suku Separuh), drink plain water and move every day.</p>
          ${msOn() ? '<p class="ms2">Permainan 3D untuk kanak-kanak 7 hingga 9 tahun: makan bijak, minum air kosong dan bergerak setiap hari.</p>' : ''}
          <p><b>Made by:</b> CSS3313 Multimedia Technology team project.</p>
          <p><b>Free to use:</b> game code, 3D models, pictures and music made for this project; Three.js (MIT); voices made with Kokoro-82M (Apache 2.0); fonts Fredoka and Lilita One (SIL Open Font Licence).</p>
          <p><b>Health facts:</b> Ministry of Health Malaysia (Malaysian Healthy Plate) and the World Health Organization.</p>
          <p class="mp-ver">Version 18 &middot; works on computers, tablets and phones</p></div>`);
      }
    }
    back.onclick = () => { S.sfx('click'); view('home'); };
    // the old buttons stay in the page (the tiles press them) but are hidden
    ['.book-btn', '.arcade-btn', '.shop-btn', '.map-me', '.story-btn', '.golden-chip', '.hard-chip'].forEach(sel => { const el = pick(sel); if (el) el.classList.add('menu-hidden'); });
    // the badge bar and the certificate button pop up for a few seconds, then tuck away (they live in the Menu)
    const peek = ['.badge-bar', '.cert-btn'].map(pick).filter(Boolean);
    peek.forEach(el => el.classList.add('peek'));
    const tuck = setTimeout(() => peek.forEach(el => el.classList.add('tucked')), 4500);
    onCleanup(() => clearTimeout(tuck));
    document.body.classList.add('map-clean');
    onCleanup(() => document.body.classList.remove('map-clean'));
    const open = on => { if (on) view('home'); panel.hidden = !on; btn.classList.toggle('on', on); };
    btn.onclick = () => { S.sfx('click'); open(panel.hidden); };
    panel.querySelector('.mp-x').onclick = () => { S.sfx('click'); open(false); };
    const away = e => { if (!panel.hidden && !panel.contains(e.target) && !btn.contains(e.target)) open(false); };
    document.addEventListener('pointerdown', away, true);
    onCleanup(() => document.removeEventListener('pointerdown', away, true));
  }

  /* ---------- festivals of Malaysia: decorations, fireworks, a healthy tip and a theme song (Menu > Festival) ---------- */
  const FESTS = {
    cny: { en: 'Chinese New Year', ms: 'Tahun Baru Cina', zh: '农历新年', ico: '\u{1F3EE}', greet: 'Gong Xi Fa Cai!', greetMs: 'Selamat Tahun Baru Cina!', greetZh: '恭喜发财！新年快乐！',
      col: '#D62828', col2: '#FFD166', fw: ['#E63946', '#FFD166', '#FF8A1F'],
      tip: 'Mandarin oranges are a juicy, healthy snack. Eat only a few festive cookies!', tipMs: 'Limau mandarin snek yang sihat. Makan sedikit biskut raya sahaja!', tipZh: '柑橘是健康的零食。年饼只吃一点点就好！' },
    raya: { en: 'Hari Raya', ms: 'Hari Raya Aidilfitri', zh: '开斋节', ico: '\u{1F319}', greet: 'Selamat Hari Raya!', greetMs: 'Maaf zahir dan batin!', greetZh: '开斋节快乐！',
      col: '#1B7F3B', col2: '#FFD166', fw: ['#52B788', '#FFD166', '#FFFFFF'],
      tip: 'Enjoy ketupat with your family. Pick plain water instead of sweet syrup drinks!', tipMs: 'Nikmati ketupat bersama keluarga. Pilih air kosong, bukan air sirap manis!', tipZh: '和家人一起吃马来粽吧。选白开水，不喝甜糖浆水！' },
    deepavali: { en: 'Deepavali', ms: 'Deepavali', zh: '屠妖节', ico: '\u{1FA94}', greet: 'Happy Deepavali!', greetMs: 'Selamat Hari Deepavali!', greetZh: '屠妖节快乐！',
      col: '#7B2CBF', col2: '#FF8A1F', fw: ['#FF8A1F', '#FF5DA2', '#FFD166', '#9B5DE5'],
      tip: 'Murukku and sweets are yummy. Have a few, then fill up on fruit!', tipMs: 'Muruku dan manisan sedap. Makan sedikit, kemudian makan buah!', tipZh: '印度饼干和甜点很好吃，吃几个就好，再多吃水果！' },
    gawai: { en: 'Gawai Dayak', ms: 'Hari Gawai', zh: '丰收节', ico: '\u{1F33E}', greet: 'Selamat Hari Gawai!', greetMs: 'Gayu guru gerai nyamai!', greetZh: '丰收节快乐！',
      col: '#8B5A2B', col2: '#E9C46A', fw: ['#E9C46A', '#E63946', '#2D9B4E'],
      tip: 'Gawai celebrates the rice harvest. Rice, vegetables and fruit from the farm give you energy!', tipMs: 'Gawai meraikan tuaian padi. Nasi, sayur dan buah memberi tenaga!', tipZh: '丰收节庆祝稻米丰收。米饭、蔬菜和水果给你能量！' },
    xmas: { en: 'Christmas', ms: 'Krismas', zh: '圣诞节', ico: '\u{1F384}', greet: 'Merry Christmas!', greetMs: 'Selamat Hari Krismas!', greetZh: '圣诞快乐！',
      col: '#C1121F', col2: '#B7F5C6', fw: ['#E63946', '#52B788', '#FFD166', '#FFFFFF'],
      tip: 'Share a small slice of cake, then go out and play with your friends!', tipMs: 'Kongsi sepotong kecil kek, kemudian bermain di luar dengan kawan!', tipZh: '分享一小块蛋糕，然后和朋友到外面玩吧！' },
    merdeka: { en: 'Merdeka Day', ms: 'Hari Merdeka', zh: '国庆日', ico: '<svg class="flag-my" viewBox="0 0 28 14"><rect width="28" height="14" fill="#CC0001"/>' + [1, 3, 5, 7, 9, 11, 13].map(y => `<rect y="${y}" width="28" height="1" fill="#fff"/>`).join('') + '<rect width="14" height="8" fill="#010066"/><circle cx="5.4" cy="4" r="2.7" fill="#FFCC00"/><circle cx="6.3" cy="4" r="2.3" fill="#010066"/><polygon points="10,1.6 10.6,3.3 12.4,3.3 11,4.4 11.5,6.2 10,5.1 8.5,6.2 9,4.4 7.6,3.3 9.4,3.3" fill="#FFCC00"/></svg>', greet: 'Selamat Hari Merdeka!', greetMs: 'Malaysia Boleh!', greetZh: '国庆日快乐！',
      col: '#010066', col2: '#FFCC00', fw: ['#CC0001', '#FFFFFF', '#FFCC00', '#3A5BFF'],
      tip: 'Celebrate Merdeka by moving! Join a family fun run or march in a parade.', tipMs: 'Raikan Merdeka dengan bergerak! Sertai larian keluarga.', tipZh: '用运动庆祝国庆！和家人一起参加欢乐跑吧。' }
  };
  const fest = () => FESTS[state.fest] ? state.fest : '';
  // background songs: the player can pick one in Settings (state.bgm), or leave it on Auto (it changes with the place)
  const BGM = [
    { k: '', ico: '\u{1F504}', en: 'Auto', ms: 'Automatik', zh: '自动' },
    { k: 'bgm_main', ico: '\u{1F3DD}\uFE0F', en: 'Sunny Island', ms: 'Pulau Ceria', zh: '阳光小岛' },
    { k: 'bgm_move', ico: '\u{1F3C3}', en: "Let's Move!", ms: 'Jom Bergerak!', zh: '动起来！' },
    { k: 'bgm_boss', ico: '\u2694\uFE0F', en: 'Hero Battle', ms: 'Pertempuran Wira', zh: '英雄之战' },
    { k: 'bgm_ocean', ico: '\u{1F30A}', en: 'Ocean Breeze', ms: 'Bayu Laut', zh: '海边微风', file: 'extra' },
    { k: 'bgm_kampung', ico: '\u{1F3E1}', en: 'Kampung Morning', ms: 'Pagi di Kampung', zh: '甘榜早晨', file: 'extra' },
    { k: 'bgm_forest', ico: '\u{1F333}', en: 'Rainforest Walk', ms: 'Jalan di Hutan', zh: '雨林漫步', file: 'extra' }
  ];
  const musicFiles = {};
  // loads js/music-<file>.js the first time one of its songs is wanted
  function loadMusicFile(file, then) {
    if (musicFiles[file] === 'ok') { then && then(); return; }
    (musicFiles[file + 'Wait'] = musicFiles[file + 'Wait'] || []).push(then);
    if (musicFiles[file]) return;
    musicFiles[file] = 'loading';
    const me = document.querySelector('script[src*="game.js"]'), q = me && me.src.includes('?') ? '?' + me.src.split('?')[1] : '';
    const sc = document.createElement('script'); sc.src = 'js/music-' + file + '.js' + q;
    sc.onload = () => { musicFiles[file] = 'ok'; musicFiles[file + 'Wait'].splice(0).forEach(f => f && f()); };
    sc.onerror = () => { musicFiles[file] = null; };
    document.head.appendChild(sc);
  }
  const songFile = k => k.startsWith('fest_') ? 'fest' : (BGM.find(b => b.k === k) || {}).file;
  function trackFor(scene) {
    const pick = state.bgm;
    if (pick) {
      if (window.MUSIC && window.MUSIC[pick]) return pick;
      const f = songFile(pick);
      if (f) { loadMusicFile(f, () => { if (state.bgm === pick) S.startMusic(pick); }); }
    }
    return TRACK[scene] || mainTrack();
  }
  function mainTrack() {
    const f = fest(); if (!f) return 'bgm_main';
    const k = 'fest_' + f;
    if (window.MUSIC && window.MUSIC[k]) return k;
    loadMusicFile('fest', () => { if (!TRACK[curScene] && !state.bgm) S.startMusic(mainTrack()); });
    return 'bgm_main';
  }

  function mapFestival(t, hero, SPOTS, R, FC, TS, PROM, ISLES) {
    TS = TS || { x: 0, z: 0 };
    const f = fest(); if (!f) return;
    const F = FESTS[f], T = W3.T;
    // 1. decorations along every road from the town square
    const item = i => {
      if (f === 'cny') { const g = W3.group(0, 0, 0); W3.mesh(W3.box(.12, 2.6, .12), '#7A1F1F', 0, 1.3, 0, g); W3.mesh(W3.box(.9, .1, .1), '#7A1F1F', .4, 2.6, 0, g); const l = PLACES.lantern(i % 3 ? '#E63946' : '#FFD166'); l.position.set(.8, 2.05, 0); l.scale.setScalar(.8); g.add(l); g.userData.swing = l; return g; }
      if (f === 'raya') { const g = PLACES.pelita(); if (i % 2 === 0) { const k = PLACES.ketupat(); k.position.set(0, 2.1, 0); g.add(k); } return g; }
      if (f === 'deepavali') { const g = W3.group(0, 0, 0); W3.mesh(W3.box(.5, .7, .5), '#F4E1C1', 0, .35, 0, g); const d = PLACES.diya(); d.position.y = .7; d.scale.setScalar(1.5); g.add(d); return g; }
      if (f === 'gawai') return PLACES.paddy();
      if (f === 'xmas') { const g = PLACES.xmasTree(.32); return g; }
      const g = PLACES.flagMY(.8); return g;
    };
    const items = [];
    SPOTS.forEach((s, si) => {
      const ux = s.px / Math.hypot(s.px, s.pz), uz = s.pz / Math.hypot(s.px, s.pz);
      const end = s.island ? (ISLES ? ISLES[s.isle].Rm : R) - 6 : Math.hypot(s.px, s.pz) - s.rad - 2.5;
      for (let d = PROM ? PROM(Math.atan2(uz, ux)) + 4 : 9, i = 0; d < end; d += 9, i++) [-1, 1].forEach(sd => {
        const o = item(i + si); o.position.set(ux * d - uz * sd * 1.9, 0, uz * d + ux * sd * 1.9); o.rotation.y = Math.atan2(ux, uz) + (sd > 0 ? Math.PI : 0);
        W3.world.add(o); items.push(o);
      });
    });
    // 2. strings of lights round the town square
    const RING = 7.6, NP = 12, posts = [];
    for (let i = 0; i < NP; i++) { const a = i / NP * Math.PI * 2, x = TS.x + Math.cos(a) * RING, z = TS.z + Math.sin(a) * RING; W3.mesh(W3.box(.14, 3.2, .14), '#5C4033', x, 1.6, z, W3.world); posts.push([x, z]); }
    const bulbs = [];
    posts.forEach(([x, z], i) => {
      const [x2, z2] = posts[(i + 1) % NP];
      for (let k = 1; k < 6; k++) {
        const q = k / 6, y = 3.1 - Math.sin(q * Math.PI) * .5, c = [F.col, F.col2, '#FFFFFF'][(i + k) % 3];
        const b = (f === 'cny' || f === 'raya') && k === 3 ? (f === 'cny' ? PLACES.lantern('#E63946') : PLACES.ketupat()) : W3.mesh(new T.SphereGeometry(.12, 8, 6), W3.M(c, { emissive: c, own: true }), 0, 0, 0);
        if (b.scale && (f === 'cny')) b.scale.setScalar(k === 3 ? .55 : 1);
        b.position.set(x + (x2 - x) * q, y - (k === 3 && f === 'cny' ? .4 : 0), z + (z2 - z) * q); W3.world.add(b); bulbs.push(b);
      }
    });
    // 3. the big centrepiece next to the square
    const cx = FC.x, cz = FC.z;
    let lion = null, cloths = [];
    if (f === 'cny') { [[0, 0], [2.4, .8], [-2.4, .8]].forEach(([dx, dz]) => { const o = PLACES.orangeTree(); o.position.set(cx + dx, 0, cz + dz); W3.world.add(o); }); lion = PLACES.lionDance(); W3.world.add(lion); }
    else if (f === 'raya') { const k = PLACES.ketupat(); k.scale.setScalar(5); k.position.set(cx, 3.2, cz); W3.world.add(k); [-1.6, 1.6].forEach(dx => W3.mesh(W3.box(.2, 4.6, .2), '#8B5A2B', cx + dx, 2.3, cz, W3.world)); W3.mesh(W3.box(3.4, .2, .2), '#8B5A2B', cx, 4.6, cz, W3.world);
      for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, p = PLACES.pelita(); p.position.set(cx + Math.cos(a) * 3, 0, cz + Math.sin(a) * 3); W3.world.add(p); } }
    else if (f === 'deepavali') { const k = PLACES.kolam(3.2); k.position.x = cx; k.position.z = cz; W3.world.add(k); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, d = PLACES.diya(); d.scale.setScalar(1.6); d.position.set(cx + Math.cos(a) * 3.6, 0, cz + Math.sin(a) * 3.6); W3.world.add(d); } }
    else if (f === 'gawai') { const r = PLACES.ranyai(); r.position.set(cx, 0, cz); W3.world.add(r); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, p = PLACES.paddy(); p.position.set(cx + Math.cos(a) * 2.6, 0, cz + Math.sin(a) * 2.6); W3.world.add(p); } }
    else if (f === 'xmas') { const tr = PLACES.xmasTree(1.4); tr.position.set(cx, 0, cz); W3.world.add(tr); ['#E63946', '#4D96FF', '#FFD166', '#9B5DE5', '#52B788'].forEach((c, i) => { const p = PLACES.present(c); p.position.set(cx + Math.cos(i * 1.3) * 2.6, 0, cz + Math.sin(i * 1.3) * 2.6); p.rotation.y = i; W3.world.add(p); }); }
    else { const big = PLACES.flagMY(2.6); big.position.set(cx, 0, cz); W3.world.add(big); cloths.push(big.userData.cloth); }
    items.forEach(o => { if (o.userData.cloth) cloths.push(o.userData.cloth); });
    const banner = W3.label(F.greet, F.greetMs, { size: .8, bg: F.col, color: '#ffffff', subColor: F.col2, border: F.col2 }); put(banner, cx, f === 'xmas' ? 8.6 : 7, cz);
    // 4. fireworks in front of the camera, snow for Christmas
    const bursts = [];
    let nextFw = 1.2;
    function firework() {
      const cam = W3.camera.position, hp = hero.position, dx = hp.x - cam.x, dz = hp.z - cam.z, k = Math.hypot(dx, dz) || 1;
      const side = (Math.random() - .5) * 36, x = hp.x + dx / k * 30 - dz / k * side, z = hp.z + dz / k * 30 + dx / k * side, y = 13 + Math.random() * 7;
      const n = 46, pos = new Float32Array(n * 3), vel = [];
      for (let i = 0; i < n; i++) { const u = Math.random() * 2 - 1, th = Math.random() * 6.283, s2 = Math.sqrt(1 - u * u); vel.push([s2 * Math.cos(th), u, s2 * Math.sin(th)]); pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; }
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3));
      const mat = new T.PointsMaterial({ color: F.fw[Math.floor(Math.random() * F.fw.length)], size: .55, transparent: true, depthWrite: false });
      const pts = new T.Points(geo, mat); W3.world.add(pts); bursts.push({ pts, vel, age: 0, sp: 6 + Math.random() * 3 });
    }
    let snow = null;
    if (f === 'xmas') {
      const n = 400, pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - .5) * 60; pos[i * 3 + 1] = Math.random() * 22; pos[i * 3 + 2] = (Math.random() - .5) * 60; }
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3));
      snow = new T.Points(geo, new T.PointsMaterial({ color: '#ffffff', size: .28, transparent: true, opacity: .9, depthWrite: false })); W3.world.add(snow);
    }
    W3.onTick((dt, tm) => {
      nextFw -= dt; if (nextFw < 0) { nextFw = 1.4 + Math.random() * 1.8; firework(); if (Math.random() < .5) setTimeout(() => alive(t) && firework(), 250); }
      for (let i = bursts.length - 1; i >= 0; i--) {
        const B = bursts[i]; B.age += dt; const a = B.pts.geometry.attributes.position;
        for (let j = 0; j < B.vel.length; j++) { const v = B.vel[j]; a.array[j * 3] += v[0] * B.sp * dt; a.array[j * 3 + 1] += (v[1] * B.sp - B.age * 4) * dt; a.array[j * 3 + 2] += v[2] * B.sp * dt; }
        a.needsUpdate = true; B.sp *= .97; B.pts.material.opacity = Math.max(0, 1 - B.age / 1.6);
        if (B.age > 1.6) { W3.world.remove(B.pts); B.pts.geometry.dispose(); B.pts.material.dispose(); bursts.splice(i, 1); }
      }
      if (snow) { const a = snow.geometry.attributes.position, hp = hero.position; for (let i = 0; i < a.count; i++) { a.array[i * 3 + 1] -= dt * (1.2 + (i % 5) * .2); a.array[i * 3] += Math.sin(tm + i) * dt * .3; if (a.array[i * 3 + 1] < 0) a.array[i * 3 + 1] += 22; } snow.position.set(hp.x, 0, hp.z); a.needsUpdate = true; }
      bulbs.forEach((b, i) => { if (b.material && b.material.emissive) b.material.emissiveIntensity = .5 + .5 * Math.max(0, Math.sin(tm * 3 + i * .9)); });
      items.forEach((o, i) => { if (o.userData.swing) o.userData.swing.rotation.z = Math.sin(tm * 1.6 + i) * .15; });
      cloths.forEach((c, i) => { c.rotation.y = Math.sin(tm * 2.2 + i) * .18; });
      if (lion) { const a = tm * .3, r = 6.9; lion.position.set(TS.x + Math.cos(a) * r, Math.abs(Math.sin(tm * 4)) * .25, TS.z + Math.sin(a) * r); lion.rotation.y = -a; lion.userData.head.rotation.x = Math.sin(tm * 5) * .25; lion.userData.head.rotation.y = Math.sin(tm * 2.3) * .35; lion.userData.legs.forEach((l, i) => { l.position.y = .4 + Math.max(0, Math.sin(tm * 8 + i * 1.6)) * .2; }); }
    });
    onCleanup(() => bursts.forEach(B => { B.pts.geometry.dispose(); B.pts.material.dispose(); }));
    // 5. a greeting card with a healthy festival tip
    const lines = (en, ms, zh) => `<b>${en}</b>${msOn() ? `<span class="fb-ms">${ms}</span>` : ''}${zhOn() ? `<span class="fb-zh">${zh}</span>` : ''}`;
    const card = add(`<div class="fest-banner card no-zh" style="--fc:${F.col};--fc2:${F.col2}"><div class="fb-ico">${F.ico}</div>
      <div class="fb-txt"><div class="fb-greet">${lines(F.greet, F.greetMs, F.greetZh)}</div><div class="fb-tip">${lines(F.tip, F.tipMs, F.tipZh)}</div></div><button class="fb-x" aria-label="Close">&times;</button></div>`);
    const close = () => { card.classList.add('out'); setTimeout(() => card.remove(), 400); };
    card.querySelector('.fb-x').onclick = () => { S.sfx('click'); close(); };
    const tmo = setTimeout(close, 9000); onCleanup(() => clearTimeout(tmo));
    S.sfx('win');
  }

  /* ---------- map extras: coins to pick up, three hidden golden apples, your pet ---------- */
  const GOLDEN = [[-54, -50], [14, 82], [118, 31]];     // in the rainforest, on the beach and on Turtle Island
  function mapExtras(t, hero, SPOTS) {
    const pg = addPet(hero);
    const items = [];
    const ok = (x, z) => !SPOTS.some(s => Math.hypot(s.x - x, s.z - z) < s.rad + 1.6) && Math.hypot(x, z) > 3.5 && !nearRiver(x, z, 1.8) && (!MAPG || MAPG.land(x, z, 3));
    let n = 0, tries = 0;
    while (n < 34 && tries++ < 600) {
      const a = Math.random() * Math.PI * 2, r = 4 + Math.random() * (MAPG ? 76 : 58), x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (!ok(x, z)) continue;
      const c = put(W3.token('coin', { r: .38, ring: '#FFC300' }), x, 1, z); items.push({ c, gold: -1 }); n++;
    }
    GOLDEN.forEach(([x, z], i) => {
      if (state.golden.includes(i)) return;
      const c = put(W3.token('apple', { r: .55, ring: '#FFC300' }), x, 1.3, z);
      const glow = W3.ring(.9, '#FFD166'); put(glow, x, 0, z);
      items.push({ c, gold: i, glow });
    });
    W3.onTick((dt, tm) => {
      items.forEach(it => {
        if (!it.c.parent) return;
        it.c.rotation.y += dt * 3; it.c.position.y = (it.gold > -1 ? 1.3 : 1) + Math.sin(tm * 3 + it.c.position.x) * .15;
        if (Math.hypot(hero.position.x - it.c.position.x, hero.position.z - it.c.position.z) < 1.1) {
          remove3(it.c);
          if (it.gold > -1) {
            remove3(it.glow); state.golden.push(it.gold); addCoins(50);
            S.sfx('fanfare'); confetti(50); say('golden_apple'); float3(it.c, '+50', 'combo');
          } else { addCoins(2); S.sfx('ding'); float3(it.c, '+2', 'combo'); }
          spark3(it.c, 14, { color: '#FFD166' });
          const chip = sceneEl.querySelector('.map-coins'); if (chip) { chip.innerHTML = coinChip(); chip.classList.remove('bump'); void chip.offsetWidth; chip.classList.add('bump'); }
        }
      });
    });
    add(`<div class="coin-chip map-coins">${coinChip()}</div>`);
    add(`<div class="golden-chip card">${A.art('apple')}<span>Golden apples <b>${state.golden.length} / ${GOLDEN.length}</b><small>Epal emas tersembunyi</small></span></div>`);
    const shop = add(`<button class="btn small shop-btn"><span class="shop-ico">${A.art('coin')}</span><span>Hero Shop<small>Kedai Wira</small></span></button>`);
    shop.onclick = () => { S.sfx('click'); go('shop'); };
    return pg;
  }

  const GAMES = [
    { id: 'runner', en: 'Hero Run', ms: 'Larian Wira', how: 'Switch lanes, jump the lazy traps, eat smart!', color: '#E63946', pic: 'banana' },
    { id: 'sugar', en: 'Sugar Detective', ms: 'Detektif Gula', how: 'More sugar or less? Build a streak.', color: '#9B5DE5', pic: 'sugarCube' },
    { id: 'lunch', en: 'Canteen Challenge', ms: 'Cabaran Kantin', how: 'Buy a balanced lunch with your money.', color: '#2A9D8F', pic: 'tray' },
    { id: 'beach', en: 'Beach Volleyball', ms: 'Bola Tampar Pantai', how: '3 rounds, a bigger team each time. Spike and drink water!', color: '#4D96FF', pic: 'water' }
  ];
  SCENES.arcade = function (t) {
    W3.reset({ skyTop: '#140F2D', skyBottom: '#2B2D5C', fogColor: '#1B1B3A', fogNear: 20, fogFar: 50, hemi: 1.1, hemiSky: '#C9B8FF', sun: 1.8, cam: [0, 4.3, 15.6], look: [0, 3.7, -1.5] });
    SETS.arcadeRoom();
    add(`<div class="level-title">Hero Arcade<small>Arked Wira</small></div>`);
    const r = rankInfo(state.xp);
    add(`<div class="rank-panel card"><div class="rank-big r${r.i}">${A.icon('star')}</div><div class="rp-txt"><b>${r.name}</b><small>${r.ms}</small>
       <div class="xp-bar big"><i style="width:${r.pct}%"></i></div><small>${state.xp} XP${r.next ? ` &middot; ${r.next} XP to ${RANKS[r.i + 1][1]}` : ' &middot; Top rank!'}</small></div></div>`);
    const mode = add(`<div class="mode-toggle card"><span>Mode<small>Mod</small></span><button data-m="0">Normal</button><button data-m="1">Hard</button></div>`);
    const paint = () => mode.querySelectorAll('button').forEach(b => b.classList.toggle('on', (b.dataset.m === '1') === !!state.hard));
    paint();
    mode.querySelectorAll('button').forEach(b => b.onclick = () => {
      const h = b.dataset.m === '1';
      if (h === !!state.hard) return;
      state.hard = h; save(); S.sfx(h ? 'magic' : 'click'); paint();
      if (h) say('hard_on');
    });
    GAMES.forEach((g, i) => {
      const x = (i - 1.5) * 4.5;
      const cab = put(SETS.cabinet(g.color, g.pic, g.en), x, 0, -1.5);
      cab.rotation.y = -(i - 1.5) * .14;
      const glow = W3.ring(1.6, g.color); put(glow, x, 0, -.6);
      const play = () => { S.sfx('click'); act(runnerKid, 'jump'); state.fromArcade = true; save(); go(g.id); };
      W3.tappable(cab, play);
      const p = W3.toScreen(V3(x, 0, -.4));
      const CW = 262, CG = 18, cx = 640 - (GAMES.length * CW + (GAMES.length - 1) * CG) / 2 + i * (CW + CG);   // evenly spaced cards
      const info = add(`<div class="cab-info card" style="left:${Math.round(cx)}px;width:${CW}px"><h3>${g.en}<small>${g.ms}</small></h3><p>${g.how}</p>
        <div class="cab-row"><span class="cab-best"><i class="cab-stars">${'\u2605'.repeat(state.arcStars[g.id] || 0)}<s>${'\u2605'.repeat(3 - (state.arcStars[g.id] || 0))}</s></i> Best <b>${state.best[g.id] || 0}</b></span><button class="btn green small">Play &#9654;&#xFE0E;</button></div></div>`);
      info.querySelector('button').onclick = play;
    });
    const runnerKid = kidAt('sihat', -8.9, 1.6, 'wave', .5);
    kidAt('kavi', 8.9, 1.6, 'jump', -.5);
    addPet(runnerKid);
    const back = add(`<button class="btn small book-back">&#9664;&#xFE0E; Map</button>`);
    back.onclick = () => { S.sfx('click'); go('map'); };
    say('arcade_intro');
  };

  /* ---------- Hero Run: a 3-lane 3D runner ---------- */
  SCENES.runner = async function (t) {
    const HARD = !!state.hard, LANES = [-2.2, 0, 2.2];
    const GOOD = ['apple', 'broccoli', 'carrot', 'banana', 'egg', 'fish', 'milk', 'watermelon', 'rice'];
    const JUNK = ['lollipop', 'soda', 'donut', 'chips', 'iceCream', 'friedChicken', 'tehTarik'];
    const TRAPS = ['sofa', 'tv', 'console'];
    W3.reset({ cam: [0, 4.2, 7.5], look: [0, 1.4, -6], fogNear: 30, fogFar: 85, shadowSize: 30, sunPos: [6, 16, 6] });
    // the world slides towards the camera; pieces jump back when they pass
    const LEN = 100, SEG = 10;
    const ground = W3.group(0, 0, 0, W3.world);
    const gp = W3.plane(160, 260, '#7DC95E'); gp.position.set(0, -.02, -60); ground.add(gp);
    /* three stages: the park, the city, the beach; the scenery changes as the road pieces come round again */
    const STAGES = [
      { at: 0, en: 'Park', ms: 'Taman', ground: '#7DC95E', road: '#E9D8A6', sky: ['#7EC8F5', '#DFF3FF'] },
      { at: 300, en: 'City', ms: 'Bandar', ground: '#A9B4BC', road: '#6C757D', sky: ['#8FB8DE', '#E8EEF3'] },
      { at: 700, en: 'Beach', ms: 'Pantai', ground: '#F2DDA4', road: '#E9D8A6', sky: ['#3FA9F5', '#DFF4FF'] }];
    let stg = 0;
    function deco(st, i) {
      const g = W3.group(0, 0, 0);
      if (st === 0) {
        const side = i % 3;
        if (side === 0) { g.add(W3.palm(-6.5, 0, 1.1)); g.add(W3.tree(7, -2, 1.2)); }
        else if (side === 1) { g.add(W3.house(-9, -2, ['#FFE8C2', '#CDEFFF', '#FFD6E0'][i % 3], ['#E76F51', '#2A9D8F', '#6A4C93'][i % 3], 1, Math.PI / 2)); g.add(W3.bush(6, 2, 1)); g.add(W3.flower(5.4, -3, '#FF6FB5')); }
        else { g.add(W3.tree(-6.5, 1, 1.3)); g.add(W3.palm(6.8, -1, 1.2)); g.add(W3.fence(5.5, 3, 3, Math.PI / 2)); }
      } else if (st === 1) {
        [-1, 1].forEach(sd => {
          const h = 4 + ((i * 7 + (sd > 0 ? 3 : 0)) % 5) * 1.7, col = ['#E07A5F', '#3D5A80', '#81B29A', '#F2CC8F', '#9C89B8'][(i + (sd > 0 ? 2 : 0)) % 5];
          W3.mesh(W3.box(3.4, h, 4.4), col, sd * 8.4, h / 2, 0, g);
          W3.mesh(W3.box(3.6, .3, 4.6), '#2B2D42', sd * 8.4, h + .15, 0, g);
          for (let y = 1.3; y < h - .6; y += 1.35) [-1.1, 0, 1.1].forEach(wz => { const w = W3.mesh(W3.box(.06, .62, .62), W3.M('#FFF3B0', { emissive: '#6b5a00' }), sd * 8.4 - sd * 1.73, y, wz, g); w.castShadow = false; });
        });
        if (i % 2 === 0) { g.add(W3.lamp(-4.7, 0)); g.add(W3.lamp(4.7, 2)); }
      } else {
        g.add(W3.palm(-6.6, i % 2 ? -2 : 2, 1.2));
        const sea = W3.plane(34, SEG + .05, W3.M('#2FA4D9', { emissive: '#06324a' }), .005); sea.position.x = 24; g.add(sea);
        const foam = W3.mesh(W3.box(.5, .04, SEG), W3.M('#ffffff', { opacity: .75 }), 7.3, .03, 0, g); foam.castShadow = false;
        if (i % 3 === 0) g.add(PLACES.umbrella(-8.8, 1, ['#E63946', '#FFD166', '#52B788'][i % 3]));
        else if (i % 3 === 1) g.add(PLACES.sandCastle(-8, -1)); else g.add(PLACES.crab(-5.6, 2));
      }
      return g;
    }
    function restyle(s) {
      if (s.userData.st === stg) return;
      s.userData.st = stg;
      if (s.userData.deco) { s.remove(s.userData.deco); }
      s.userData.deco = deco(stg, s.userData.i); s.add(s.userData.deco);
      s.userData.road.material = W3.studMat(STAGES[stg].road, 7.4 / .9, SEG / .9); s.userData.gnd.material = W3.studMat(STAGES[stg].ground, 70 / .9, (SEG + .05) / .9);
    }
    const strips = [];
    for (let i = 0; i < LEN / SEG + 2; i++) {
      const s = W3.group(0, 0, -i * SEG + 10, W3.world);
      const gnd = W3.plane(70, SEG + .05, '#7DC95E', -.012); s.add(gnd);
      const road = W3.plane(7.4, SEG, '#E9D8A6'); s.add(road);
      [-1.1, 1.1].forEach(x => { const l = W3.plane(.08, SEG * .5, '#ffffff', .01); l.position.x = x; s.add(l); });
      [-3.9, 3.9].forEach(x => { const e = W3.mesh(new T3.BoxGeometry(.4, .25, SEG), '#C9A86A', x, .12, 0, s); e.castShadow = false; });
      s.userData = { i, road, gnd, st: -1 };
      restyle(s);
      strips.push(s);
    }
    [[-12, 12, -60, 2], [10, 14, -70, 2.4], [0, 16, -90, 2]].forEach(([x, y, z, s]) => W3.world.add(W3.cloud(x, y, z, s)));
    const hero = kidAt('sihat', 0, 0, 'run', Math.PI);
    arcadeChrome('Hero Run', 'Larian Wira'); helperFor(t, 'runner');
    const hud = add(`<div class="run-hud card"><div class="r-dist"><b>0</b> m</div>
      <div class="r-energy"><span>Energy</span><div class="bar"><i></i></div></div>
      <div class="c-hearts">${hearts(3)}</div><div class="r-score">${A.bigStar()}<b>0</b></div></div>`);
    const stageEl = add(`<div class="run-stage card">${STAGES.map((g, k) => `<span class="${k ? '' : 'on'}">${g.en}</span>`).join('<i>&#9654;&#xFE0E;</i>')}</div>`);
    const missEl = add(`<div class="run-miss card"><b>Missions</b><div data-m="0">&#9734; Reach the Beach (700 m)</div><div data-m="1">&#9734; Catch the Sugar Blob in the city</div><div data-m="2">&#9734; Eat 25 healthy foods <em>0</em></div></div>`);
    const chaseEl = add(`<div class="run-chase card hidden"><b>CHASE! Catch the Sugar Blob</b><span class="rc-sub">Eat healthy food to zap it</span><div class="bar"><i></i></div></div>`);
    const miss = [false, false, false];
    const doneMiss = k => { if (miss[k]) return; miss[k] = true; const el = missEl.querySelector(`[data-m="${k}"]`); el.classList.add('ok'); el.innerHTML = el.innerHTML.replace('\u2606', '\u2605'); S.sfx('star'); floatText(640, 230, 'Mission complete!', 'combo'); };
    const chase = { on: false, done: false, won: false, got: 0, need: HARD ? 12 : 10, t: 0, blob: null, ln: 1, hop: 0, drop: 0 };
    const distEl = hud.querySelector('.r-dist b'), scoreEl = hud.querySelector('.r-score b'), barEl = hud.querySelector('.bar i');
    let lane = 1, hx = 0, y = 0, vy = 0, jumps = 0, dist = 0, speed = 0, energy = 100, lives = 3, inv = 0, elapsed = 0, nextAt = 18;
    let pts = 0, good = 0, junk = 0, combo = 0, items = [], over = false, started = false, off = null;

    botApi.runner = { get items() { return items; }, get lane() { return lane; }, get y() { return y; }, get on() { return started && !over; }, get dist() { return dist; }, get chase() { return chase; },
      warp: m => { if (DEMO) { dist += m; lives = 3; energy = 100; inv = 3; } }, feed: n => { if (DEMO && chase.on) chase.got += n; } };
    const jump = () => {
      if (!started || over || W3.paused) return;
      if (y <= 0) { vy = 10; jumps = 1; S.sfx('pop'); act(hero, 'jump'); }
      else if (jumps < 2) { vy = 8.6; jumps = 2; S.sfx('pop', 1); }
    };
    const shift = d => { if (!started || over || W3.paused) return; const n = Math.max(0, Math.min(2, lane + d)); if (n !== lane) { lane = n; S.sfx('whoosh'); } };
    let sx = 0, sy = 0, pid = null;
    const down = e => { if (e.target !== sceneEl) return; pid = e.pointerId; sx = e.clientX; sy = e.clientY; };
    const up = e => {
      if (e.pointerId !== pid) return; pid = null;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy)) shift(dx > 0 ? 1 : -1);
      else jump();
    };
    sceneEl.addEventListener('pointerdown', down); sceneEl.addEventListener('pointerup', up);
    const key = e => {
      if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); jump(); }
      if (e.key === 'ArrowLeft' || e.key === 'a') { e.preventDefault(); shift(-1); }
      if (e.key === 'ArrowRight' || e.key === 'd') { e.preventDefault(); shift(1); }
    };
    document.addEventListener('keydown', key);
    const stop = () => { over = true; if (off) off(); document.removeEventListener('keydown', key); sceneEl.removeEventListener('pointerdown', down); sceneEl.removeEventListener('pointerup', up); };
    onCleanup(stop);

    // lazy traps are real furniture
    const trapModel = id => {
      const g = new T3.Group();
      if (id === 'sofa') {
        W3.mesh(new T3.BoxGeometry(1.9, .5, .9), '#6A4C93', 0, .35, 0, g); W3.mesh(new T3.BoxGeometry(1.9, .7, .3), '#7B5EA7', 0, .7, -.35, g);
        [-.9, .9].forEach(a => W3.mesh(new T3.BoxGeometry(.25, .6, .9), '#7B5EA7', a, .45, 0, g));
        return [g, .95];
      }
      if (id === 'tv') {
        W3.mesh(new T3.BoxGeometry(1.6, .45, .6), '#6B4226', 0, .22, 0, g); W3.mesh(new T3.BoxGeometry(1.5, .9, .12), '#1F2933', 0, .9, 0, g);
        W3.mesh(new T3.PlaneGeometry(1.35, .75), W3.M('#4D96FF', { basic: true }), 0, .9, .07, g);
        return [g, 1.35];
      }
      W3.mesh(new T3.BoxGeometry(1.3, .3, .8), '#264653', 0, .15, 0, g); W3.mesh(new T3.BoxGeometry(1.1, .7, .5), '#2F3E46', 0, .65, 0, g);
      W3.mesh(new T3.BoxGeometry(.5, .14, .25), '#E63946', -.25, 1.07, .1, g); W3.mesh(new T3.BoxGeometry(.5, .14, .25), '#4D96FF', .3, 1.07, .1, g);
      return [g, 1.15];
    };
    const mk = (kind, id, ln, yy, z) => {
      let o, h;
      if (kind === 'trap') { [o, h] = trapModel(id); }
      else { o = W3.token(id, { r: .5, ring: kind === 'water' ? '#4D96FF' : '#ffffff' }); h = 1; }
      put(o, LANES[ln], yy, z);
      items.push({ o, kind, id, ln, y: yy, h, z });
    };
    const pick = a => a[Math.floor(Math.random() * a.length)];
    const spawn = () => {
      const z = -80, r = Math.random(), ln = Math.floor(Math.random() * 3), other = (ln + 1 + Math.floor(Math.random() * 2)) % 3;
      const food = () => Math.random() < (HARD ? .6 : .68) ? ['good', pick(GOOD)] : ['junk', pick(JUNK)];
      if (r < .3) { mk('trap', pick(TRAPS), ln, 0, z); const [k, id] = food(); mk(k, id, other, .9, z); }
      else if (r < .45) { const [k, id] = food(); mk(k, id, ln, .9, z); mk('good', pick(GOOD), ln, .9, z - 3); mk('good', pick(GOOD), ln, .9, z - 6); }
      else if (r < .6) { mk('trap', pick(TRAPS), ln, 0, z); mk('good', pick(GOOD), ln, 2.9, z); }
      else if (r < (HARD ? .8 : .72)) { mk('trap', pick(TRAPS), ln, 0, z); mk('trap', pick(TRAPS), other, 0, z); const free = 3 - ln - other; mk('good', pick(GOOD), free, .9, z); }
      else if (r < .88) { const [k, id] = food(); mk(k, id, ln, 2.7, z); const [k2, id2] = food(); mk(k2, id2, other, .9, z); }
      else mk('water', 'water', ln, 2.4, z);
      if (stg === 2 && Math.random() < .35) mk('water', 'water', other, .9, z - 4);    // hot beach: more water
    };
    const end = async why => {
      stop();
      act(hero, 'idle'); hero.visible = true;
      S.sfx(why === 'great' ? 'star' : 'wrong');
      await sleep(600); if (!alive(t)) return;
      const score = pts + Math.floor(dist);
      await say(score >= 400 ? 'runner_great' : why === 'energy' ? 'runner_energy' : 'runner_hit');
      if (!alive(t)) return;
      arcadeResult(t, 'runner', score, [['Distance', Math.floor(dist) + ' m'], ['Stage', STAGES[stg].en], ['Healthy food', good], ['Junk food', junk]], score / 20, [
        ['Reach the Beach (700 m)', miss[0]], ['Catch the Sugar Blob in the city chase', miss[1]], ['Eat 25 healthy foods', miss[2]]]);
    };
    off = W3.onTick((dt, tm) => {
      if (!started || over || W3.paused) return;
      elapsed += dt;
      speed = Math.min(HARD ? 21 : 18, (HARD ? 11 : 9) + elapsed * (HARD ? .24 : .16));
      const step = speed * dt;
      dist += step;
      strips.forEach(s => { s.position.z += step; if (s.position.z > 15) { s.position.z -= strips.length * SEG; restyle(s); } });
      if (STAGES[stg + 1] && dist >= STAGES[stg + 1].at) {
        stg++; const G = STAGES[stg];
        W3.sky(G.sky[0], G.sky[1]); S.sfx('fanfare'); pts += 50;
        stageEl.querySelectorAll('span').forEach((sp, k) => sp.classList.toggle('on', k === stg));
        floatText(640, 240, `${G.en.toUpperCase()} STAGE! +50`, 'combo');
        if (window.HELPER) window.HELPER.say(stg === 1 ? 'City time! Watch out: the Sugar Blob is coming!' : 'Beach time! The sun is hot, so grab the water bottles!', 'tip', true);
        if (stg === 2) doneMiss(0);
      }
      // the city chase: the Sugar Blob runs ahead and throws junk food; healthy food zaps it
      if (stg === 1 && !chase.on && !chase.done && dist >= 360) {
        chase.on = true; chase.t = 0;
        chase.blob = W3.blob(false, { scale: 1.2 }); put(chase.blob, 0, 0, -20); W3.popIn(chase.blob, 400, 1);
        chaseEl.classList.remove('hidden'); S.sfx('magic');
        floatText(640, 240, 'CHASE! Eat healthy food to catch the Sugar Blob!', 'bad');
      }
      if (chase.on) {
        chase.t += dt; chase.hop += dt; chase.drop += dt;
        const b = chase.blob;
        if (chase.hop > 1.3) { chase.hop = 0; chase.ln = Math.floor(Math.random() * 3); }
        b.position.x += (LANES[chase.ln] - b.position.x) * Math.min(1, dt * 5);
        b.position.y = Math.abs(Math.sin(tm * 6)) * .6;
        if (chase.drop > (HARD ? 1.1 : 1.5)) { chase.drop = 0; mk('junk', pick(JUNK), chase.ln, .9, -19); S.sfx('pop'); }
        chaseEl.querySelector('i').style.width = (chase.got / chase.need * 100) + '%';
        if (chase.got >= chase.need) {
          chase.on = false; chase.done = chase.won = true; pts += 150;
          S.sfx('fanfare'); spark3(b, 40, { color: '#B266F0' }); confetti(40);
          floatText(640, 240, 'Sugar Blob caught! +150', 'combo');
          W3.tween(500, k => b.scale.setScalar(1.2 * (1 - k))).then(() => remove3(b));
          chaseEl.classList.add('hidden'); doneMiss(1);
        } else if (chase.t > 38) {
          chase.on = false; chase.done = true;
          floatText(640, 240, 'The Sugar Blob got away!', 'bad');
          W3.tween(900, k => { b.position.z = -20 - k * 50; }).then(() => remove3(b));
          chaseEl.classList.add('hidden');
        }
      }
      // lanes and jumping
      hx += (LANES[lane] - hx) * Math.min(1, dt * 12); hero.position.x = hx;
      hero.rotation.z = (LANES[lane] - hx) * -.12;
      if (y > 0 || vy > 0) { vy -= 26 * dt; y += vy * dt; if (y <= 0) { y = 0; vy = 0; jumps = 0; act(hero, 'run'); } }
      hero.position.y = y;
      W3.setCam([hx * .5, 4.2 + y * .25, 7.5], [hx * .3, 1.4, -6]);
      energy = Math.max(0, energy - (HARD ? 5 : 3.5) * (stg === 2 ? 1.25 : 1) * dt);
      barEl.style.width = energy + '%';
      barEl.classList.toggle('low', energy < 30);
      if (inv > 0) { inv -= dt; hero.visible = inv <= 0 || Math.floor(inv * 10) % 2 === 0; }
      if (dist >= nextAt) { spawn(); nextAt = dist + (HARD ? 8 : 10) + Math.random() * (HARD ? 6 : 8); }
      items = items.filter(it => {
        it.o.position.z += step;
        if (it.kind !== 'trap') it.o.rotation.y += dt * 2.5;
        const hit = Math.abs(it.o.position.z) < .7 && Math.abs(it.o.position.x - hx) < 1 && it.y < y + 1.6 && it.y + it.h > y + .05;
        if (hit) {
          if (it.kind === 'trap') {
            if (inv > 0) return true;
            lives--; inv = 1.4; combo = 0;
            S.sfx('hit'); unlock(it.id); act(hero, 'hurt'); setTimeout(() => !over && act(hero, 'run'), 500);
            float3(hero, 'Lazy trap!', 'bad', 160);
            hud.querySelector('.c-hearts').innerHTML = hearts(lives);
            if (lives <= 0) { end('hit'); return true; }
            return true;
          }
          remove3(it.o); unlock(it.id);
          if (it.kind === 'good') {
            good++; combo++; energy = Math.min(100, energy + 12);
            missEl.querySelector('em').textContent = good; if (good >= 25) doneMiss(2);
            if (chase.on) { chase.got++; spark3(chase.blob, 10, { color: '#7CC6FE' }); W3.shake3d(chase.blob); }
            const p = combo >= 5 ? 20 : 10; pts += p;
            S.sfx('ding', Math.min(combo, 6) % 4); spark3(V3(hx, y + 1.3, 0), 10);
            float3(hero, combo >= 5 ? `Combo x${combo}! +${p}` : `+${p} Energy`, combo >= 5 ? 'combo' : '', 170);
          } else if (it.kind === 'water') {
            energy = Math.min(100, energy + 25); pts += 15; S.sfx('magic'); spark3(V3(hx, y + 1.3, 0), 16, { color: '#7CC6FE' });
            float3(hero, 'Water! +25 Energy', 'combo', 170);
          } else {
            junk++; combo = 0; energy = Math.max(0, energy - 22);
            S.sfx('wrong'); stage.classList.remove('crash'); void stage.offsetWidth; stage.classList.add('crash');
            float3(hero, 'Sugar crash! -22', 'bad', 170);
          }
          return false;
        }
        if (it.o.position.z > 9) { remove3(it.o); return false; }
        return true;
      });
      distEl.textContent = Math.floor(dist);
      scoreEl.textContent = pts + Math.floor(dist);
      if (over) return;
      // out of energy: lose one heart and get a fresh (smaller) energy bar; the run only ends with no hearts left
      if (energy <= 0) {
        lives--; combo = 0; hud.querySelector('.c-hearts').innerHTML = hearts(lives);
        S.sfx('wrong'); act(hero, 'hurt'); setTimeout(() => !over && act(hero, 'run'), 500);
        if (lives <= 0) { end('energy'); return; }
        energy = 60; inv = 1.4;
        float3(hero, 'Out of energy! -1 heart', 'bad', 170);
        floatText(640, 250, 'Eat healthy food and drink water to keep your energy up!', 'combo');
        if (window.HELPER) window.HELPER.say('Tired? Grab the healthy food and the water bottles!', 'warn');
      }
    });
    await howTo(t, 'runner');
    if (!alive(t)) return;
    await say('runner_intro');
    if (!alive(t)) return;
    await countdown(t);
    if (!alive(t)) return;
    started = true;
  };

  /* ---------- Sugar Detective: two drinks, two sugar tubes ---------- */
  SCENES.sugar = async function (t) {
    const HARD = !!state.hard, LIMIT = window.SUGAR_LIMIT, MAXQ = 14, SECS = HARD ? 7 : 10, CUBE = .38;
    W3.reset({ cam: [0, 4.2, 12], look: [0, 1.4, 0], sunPos: [5, 14, 9] });
    SETS.kitchen();
    const det = kidAt('sihat', 0, -2.2, 'idle');
    // magnifying glass for the detective
    const mg = W3.group(0, -.6, .2, det.userData.P.armR);
    W3.mesh(new T3.CylinderGeometry(.03, .03, .35, 6), '#6B4226', 0, -.15, 0, mg);
    const lens = W3.mesh(new T3.TorusGeometry(.16, .035, 8, 20), '#264653', 0, -.42, 0, mg);
    W3.mesh(new T3.CircleGeometry(.15, 16), W3.M('#BDE6FF', { opacity: .5 }), 0, -.42, 0, mg);
    arcadeChrome('Sugar Detective', 'Detektif Gula'); helperFor(t, 'sugar');
    const hud = add(`<div class="sug-hud card"><span>Case <b class="q">1</b>/${MAXQ}</span><span>Streak <b class="st">0</b></span>
      <span>${A.bigStar()}<b class="sc">0</b></span><span class="c-hearts">${hearts(HARD ? 2 : 3)}</span></div>`);
    const timer = add(`<div class="sug-timer"><i></i></div>`);
    add(`<div class="sug-legend"><span class="cube on"></span> = 1 teaspoon of sugar &nbsp; <span class="lim-key"></span> red ring = daily limit for kids (6)</div>`);
    const ask = add(`<div class="sug-ask"><p><span>Does it have MORE or LESS sugar?</span><small>Lebih banyak atau kurang gula?</small></p>
      <button class="btn more">&#9650; More</button><button class="btn green less">&#9660; Less</button></div>`);
    ask.classList.add('hidden');
    const tspTxt = d => d.tsp === 0 ? 'No added sugar' : `about ${d.tsp} tsp · ${d.tsp * 4} g`;
    const cubeGeo = new T3.BoxGeometry(CUBE, CUBE, CUBE);
    /* one side of the table: the drink, its name and a glass tube of sugar cubes */
    function side(d, x, known) {
      const g = W3.group(x, 0, 0, W3.world);
      const ped = W3.mesh(new T3.CylinderGeometry(.9, 1.05, .5, 24), known ? '#F4F1DE' : '#FFE29A', -.9, .25, 0, g);
      const tk = put(W3.token(d.id, { r: .8, ring: known ? '#ffffff' : '#FFD166' }), -.9, 1.5, 0, g);
      W3.onTick((dt, tm) => { tk.rotation.y = Math.sin(tm * 1.3 + x) * .3; });
      const back = W3.mesh(new T3.CylinderGeometry(.36, .36, 4, 20, 1, true, Math.PI / 2, Math.PI), W3.M('#264653', { side: T3.DoubleSide }), 1.0, 2.1, 0, g); back.castShadow = false;
      const tube = W3.mesh(new T3.CylinderGeometry(.38, .38, 4, 20, 1, true), W3.M('#DFF3FF', { opacity: .2, side: T3.DoubleSide }), 1.0, 2.1, 0, g); tube.castShadow = false;
      W3.mesh(new T3.CylinderGeometry(.42, .42, .1, 20), '#B9DCEB', 1.0, .05, 0, g);
      const lim = W3.mesh(new T3.TorusGeometry(.4, .05, 8, 24), W3.M('#E63946', { emissive: '#7a0000' }), 1.0, .1 + LIMIT * CUBE, 0, g); lim.rotation.x = Math.PI / 2;
      const name = W3.label(d.en, `${d.ms} · ${d.size}`, { size: .36 }); put(name, -.9, 3.0, 0, g);
      const info = W3.label(known ? tspTxt(d) : '? teaspoons', null, { size: .34, bg: known ? '#ffffff' : '#FFD166', px: 44 }); put(info, -.9, 2.5, .2, g);
      const cubes = [];
      const drop = async (i, instant) => {
        const c = W3.mesh(cubeGeo, i >= LIMIT ? '#FF8FA3' : '#ffffff', 1.0 + (Math.random() - .5) * .06, .1 + CUBE / 2 + i * CUBE, .05, g);
        c.rotation.y = Math.random() * .5; cubes.push(c);
        if (!instant) { const y1 = c.position.y; await W3.tween(170, k => { c.position.y = y1 + 3 * (1 - k); }, 'in'); }
      };
      if (known) for (let i = 0; i < d.tsp; i++) drop(i, true);
      return { g, tk, info, drop, cubes };
    }
    let deck = [], cur, nxt, q = 0, streak = 0, bestStreak = 0, score = 0, right = 0, lives = HARD ? 2 : 3, saidLimit = false, answer = null, tmr = 0, askT0 = 0, bigOk = false;
    let L = null, R = null, vs = null;
    const draw = () => {
      if (!deck.length) deck = shuffle(window.SUGAR);
      let d = deck.pop();
      if (cur && d.id === cur.id) { deck.unshift(d); d = deck.pop(); }
      return d;
    };
    const waitAnswer = secs => new Promise(res => {
      answer = res; askT0 = W3.now();
      {
        const t0 = W3.now() * 1000, bar = timer.querySelector('i');
        const run = () => {
          if (!alive(t) || !answer) return;
          const k = 1 - (W3.now() * 1000 - t0) / ((secs || SECS) * 1000);
          timer.classList.toggle('low', k < .3);
          bar.style.width = Math.max(0, k * 100) + '%';
          if (k <= 0) { const a = answer; answer = null; a('time'); return; }
          tmr = requestAnimationFrame(run);
        };
        tmr = requestAnimationFrame(run);
      }
    });
    onCleanup(() => cancelAnimationFrame(tmr));
    botApi.sugar = { get cur() { return cur; }, get nxt() { return nxt; }, waiting: () => !!answer, more: ask.querySelector('.more'), less: ask.querySelector('.less') };
    ask.querySelector('.more').onclick = () => { if (answer) { const a = answer; answer = null; S.sfx('click'); a('more'); } };
    ask.querySelector('.less').onclick = () => { if (answer) { const a = answer; answer = null; S.sfx('click'); a('less'); } };

    await howTo(t, 'sugar');
    if (!alive(t)) return;
    say('sugar_intro');                       // no waiting: the first case starts at once
    const fire = add(`<div class="sug-fire hidden">&#128293; ON FIRE!</div>`);
    cur = draw();
    while (alive(t) && lives > 0 && q < MAXQ) {
      q++; hud.querySelector('.q').textContent = q;
      nxt = draw();
      [L, R, vs].forEach(o => o && remove3(o.g || o));
      L = side(cur, -3.6, true); R = side(nxt, 3.6, false);
      W3.popIn(L.g, 350, 1); W3.popIn(R.g, 450, 1);
      vs = W3.label('VS', null, { size: .7, px: 70, bg: '#264653', color: '#FFD166', border: '#FFD166' }); put(vs, 0, 2.6, .5);
      act(det, 'idle'); W3.setMood(det, 'happy');
      ask.classList.remove('hidden');
      const a = await waitAnswer();
      if (!alive(t)) return;
      const fast = Math.max(0, 1 - (W3.now() - askT0) / SECS);
      ask.classList.add('hidden');
      for (let i = 0; i < nxt.tsp; i++) { R.drop(i); S.sfx('tick', i % 4); await sleep(75); if (!alive(t)) return; }
      await sleep(150);
      R.info.userData.redraw(tspTxt(nxt), null, { bg: '#ffffff' });
      const ok = a === 'more' ? nxt.tsp >= cur.tsp : a === 'less' ? nxt.tsp <= cur.tsp : false;
      if (ok) {
        streak++; right++; bestStreak = Math.max(bestStreak, streak);
        const p = 10 + Math.min(streak - 1, 5) * 5 + Math.round(fast * 10); score += p;
        S.sfx('correct'); spark3(R.tk, 18); act(det, 'jump', 1200);
        float3(R.tk, streak >= 3 ? `Streak x${streak}! +${p}` : `Correct! +${p}`, streak >= 3 ? 'combo' : '', 120);
        if (fast > .6) floatText(640, 210, 'Speedy! +' + Math.round(fast * 10), 'combo');
        if (streak >= 3) { spark3(V3(0, 1.5, -2.2), 24, { color: '#FF8A1F' }); spark3(V3(0, 2.5, -2.2), 16, { color: '#FFD166' }); }
        if (streak === 5) { S.sfx('magic'); floatText(640, 250, 'ON FIRE! 5 in a row!', 'combo'); }
      } else {
        streak = 0; lives--; S.sfx('wrong'); W3.shake3d(R.g);
        if (window.HELPER) window.HELPER.say(`${nxt.en} has ${nxt.tsp ? 'about ' + nxt.tsp + ' teaspoons' : 'no added sugar'}. ${cur.en} has ${cur.tsp ? cur.tsp : 'no'} teaspoons.`, 'warn', true); act(det, 'worried', 1300); W3.setMood(det, 'sad');
        float3(R.tk, a === 'time' ? 'Too slow!' : 'Not quite!', 'bad', 120);
        hud.querySelector('.c-hearts').innerHTML = hearts(lives);
      }
      hud.querySelector('.st').textContent = streak; hud.querySelector('.sc').textContent = score;
      hud.classList.toggle('fire', streak >= 3); fire.classList.toggle('hidden', streak < 3);
      if (nxt.tsp > LIMIT) {
        const warn = W3.label('Over the daily limit!', null, { size: .42, bg: '#E63946', color: '#ffffff', border: '#ffffff' }); put(warn, 1.0, 4.3, .3, R.g); W3.popIn(warn, 300, 1);
        if (!saidLimit) { saidLimit = true; say('sugar_limit'); }
      }
      await sleep(850);
      cur = nxt;
    }
    if (!alive(t)) return;
    /* the BIG CASE: three mystery drinks, which one has the MOST sugar? */
    if (lives > 0) {
      [L, R, vs].forEach(o => o && remove3(o.g || o));
      fire.classList.add('hidden');
      const pool = shuffle(window.SUGAR.slice());
      const three = [];
      for (const d of pool) { if (three.length < 3 && !three.some(x => x.tsp === d.tsp)) three.push(d); }
      const big = add(`<div class="sug-big"><b>&#128269; BIG CASE!</b><span>Which one has the MOST sugar?</span></div>`);
      const leg = sceneEl.querySelector('.sug-legend'); if (leg) leg.style.display = 'none';
      S.sfx('magic'); W3.setCam([0, 4.6, 13.5], [0, 1.6, 0], 700);
      const sides = three.map((d, i) => { const sd = side(d, (i - 1) * 4.8, false); W3.popIn(sd.g, 300 + i * 150, 1); return sd; });
      const bAsk = add(`<div class="sug-ask big">${three.map((d, i) => `<button class="btn ${['', 'green', 'blue'][i]}" data-i="${i}">${d.en}</button>`).join('')}</div>`);
      botApi.sugar.big = { three, btns: [...bAsk.querySelectorAll('button')] };
      const pickP = new Promise(res => bAsk.querySelectorAll('button').forEach(b => b.onclick = () => { S.sfx('click'); res(+b.dataset.i); }));
      const tm = waitAnswer(14);
      const pick = await Promise.race([pickP, tm.then(() => -1)]);
      answer = null;
      if (!alive(t)) return;
      bAsk.remove();
      const most = three.reduce((m, d, i) => d.tsp > three[m].tsp ? i : m, 0);
      await Promise.all(sides.map(async (sd, i) => { for (let k = 0; k < three[i].tsp; k++) { sd.drop(k); S.sfx('tick', k % 4); await sleep(75); } sd.info.userData.redraw(tspTxt(three[i]), null, { bg: '#ffffff' }); }));
      if (!alive(t)) return;
      bigOk = pick === most;
      const win = W3.label(bigOk ? 'CASE SOLVED!' : 'The most sugar!', null, { size: .5, bg: bigOk ? '#52B788' : '#E63946', color: '#ffffff', border: '#ffffff' });
      put(win, -.9, 4.2, .3, sides[most].g); W3.popIn(win, 300, 1); spark3(sides[most].tk, 30);
      if (bigOk) { score += 60; S.sfx('fanfare'); confetti(60); act(det, 'cheer'); }
      else { S.sfx('wrong'); act(det, 'worried', 1300); }
      big.remove();
      await sleep(1800);
      if (!alive(t)) return;
    }
    await say(score >= 150 ? 'sugar_great' : 'sugar_over');
    if (!alive(t)) return;
    arcadeResult(t, 'sugar', score, [['Correct answers', `${right} / ${q}`], ['Best streak', bestStreak], ['BIG CASE', bigOk ? '+60' : '-']], score / 8, [
      ['Answer 10 or more cases right', right >= 10],
      ['Get 5 in a row (ON FIRE!)', bestStreak >= 5],
      ['Crack the BIG CASE', bigOk]]);
  };

  /* ---------- Canteen Challenge: buy from a 3D food display ---------- */
  SCENES.lunch = async function (t, round) {
    round = round || 0;
    const HARD = !!state.hard, R = window.LUNCH_ROUNDS[round], MENU = window.CANTEEN, MAX = 6, SECS = 60;
    if (round === 0) { lunchTotal = 0; lunchPerfect = 0; lunchSaved = 0; }
    W3.reset({ cam: [2.9, 3.7, 8.6], look: [2.9, 3.1, -3], fogNear: 30, fogFar: 80, sunPos: [4, 14, 10] });
    SETS.canteen();
    arcadeChrome('Canteen Challenge', `Cabaran Kantin &middot; Round ${round + 1} / ${window.LUNCH_ROUNDS.length}`); helperFor(t, 'lunch');
    const panel = add(`<div class="tray-panel card">
      <div class="cust"><div class="cust-face">${A.hero({ who: R.who, anim: 'anim-idle' })}</div>
        <div><b>${R.name}'s lunch</b><small>${R.sports ? 'Sports day! Plain water, no sometimes food.' : 'A balanced Suku-Suku Separuh lunch.'}</small></div></div>
      <div class="wallet">${A.art('coin')}<span>Money left<b class="left">${money(R.budget)}</b></span><span class="of">of ${money(R.budget)}</span></div>
      <div class="tray-slots">${Array.from({ length: MAX }, () => '<div class="slot"></div>').join('')}</div>
      <ul class="checks ${HARD ? 'secret' : ''}"></ul>
      ${HARD ? '<div class="sug-timer lunch-timer"><i></i></div>' : ''}
      <button class="btn green serve">Serve &#10004;&#xFE0E;</button></div>`);
    add(`<div class="menu-tip card">Tap food to buy it &middot; <small>Ketik makanan untuk beli</small></div>`);
    const slots = [...panel.querySelectorAll('.slot')];
    const leftEl = panel.querySelector('.left'), checks = panel.querySelector('.checks');
    // the customer waits in front of the counter, the 3D tray sits on the counter
    const cust = kidAt(R.who, -2.7, -.9, 'idle', .5);
    const tray = W3.group(-1.75, 1.56, -2.95, W3.world);
    W3.mesh(new T3.BoxGeometry(3.4, .08, 1.5), '#F4A261', 0, 0, 0, tray);
    [[0, -.75, 3.4, .15], [0, .75, 3.4, .15]].forEach(([x, z, w]) => W3.mesh(new T3.BoxGeometry(w, .14, .08), '#E76F51', x, .07, z, tray));
    // display shelves: 4 shelves of 4 foods
    const COLS = 4, X0 = -.4, DX = 1.6, Y0 = 2.3, DY = 1.3;
    const shelf = W3.group(0, 0, -4.4, W3.world);
    W3.mesh(new T3.BoxGeometry(7, 5.9, .3), '#FFF4E0', X0 + 2.4, 4.6, -.5, shelf);
    for (let r = 0; r < 4; r++) W3.mesh(new T3.BoxGeometry(7, .12, .9), '#8B5A2B', X0 + 2.4, Y0 - .62 + r * DY, 0, shelf);
    let basket = [], served = false, tmr = 0;
    const spent = () => basket.reduce((s, it) => s + it.price, 0);
    const rules = () => {
      const n = g => basket.filter(i => i.g === g).length, drinks = basket.filter(i => i.g === 'drink');
      const list = [
        ['Rice or bread', 'Nasi atau roti', n('carb') >= 1],
        ['Fish or egg', 'Ikan atau telur', basket.some(i => i.g === 'prot' && !i.some)],
        ['2 fruits or vegetables', '2 buah atau sayur', n('veg') >= 2],
        [R.sports ? 'Plain water' : 'A healthy drink', R.sports ? 'Air kosong' : 'Minuman sihat', drinks.length === 1 && (R.sports ? drinks[0].id === 'water' : !!drinks[0].ok)]
      ];
      if (R.sports) list.push(['No sometimes food', 'Tiada makanan kadang-kadang', !basket.some(i => i.some)]);
      return list;
    };
    const menuObjs = [];
    let onTray = [];
    const paint = () => {
      slots.forEach((s, i) => { const it = basket[i]; s.innerHTML = it ? `<div class="art">${A.art(it.id)}</div><small>${money(it.price)}</small>` : ''; s.classList.toggle('full', !!it); });
      const left = R.budget - spent();
      leftEl.textContent = money(Math.max(0, left));
      leftEl.classList.toggle('low', left < 1);
      checks.innerHTML = rules().map(([en, ms, ok]) => `<li class="${ok ? 'ok' : ''}"><i>${ok ? '&#10004;&#xFE0E;' : ''}</i>${en}<small>${ms}</small></li>`).join('');
      menuObjs.forEach(m => { const cant = m.it.price > left + 1e-6; if (cant !== m.cant) { m.cant = cant; m.tag.userData.redraw(money(m.it.price), null, cant ? { bg: '#FFD6D6', color: '#E63946' } : { bg: '#ffffff', color: '#264653' }); } });
      // the 3D tray shows the same foods
      onTray.forEach(o => remove3(o)); onTray = [];
      basket.forEach((it, i) => {
        const o = put(W3.token(it.id, { r: .38 }), -1.25 + (i % 3) * 1.25, .3, -.35 + Math.floor(i / 3) * .7, tray);
        o.rotation.x = -1.1;
        W3.tappable(o, () => removeAt(i));
        onTray.push(o);
      });
    };
    const removeAt = i => { if (served || !basket[i]) return; basket.splice(i, 1); S.sfx('click'); paint(); };
    MENU.forEach((it, i) => {
      const f = FOODS[it.id], col = i % COLS, row = 3 - Math.floor(i / COLS);
      const x = X0 + col * DX, y = Y0 + row * DY;
      const tk = put(W3.token(it.id, { r: .45, ring: it.some ? '#F4A261' : '#ffffff' }), x, y, .1, shelf);
      const tag = W3.label(money(it.price), null, { size: .26, px: 40 }); put(tag, x, y - .6, .45, shelf);
      const m = { it, tk, tag, cant: false };
      menuObjs.push(m);
      W3.onTick((dt, tm) => { tk.rotation.y = Math.sin(tm * 1.2 + i) * .25; });
      W3.tappable(tk, () => {
        if (served) return;
        if (basket.length >= MAX) { S.sfx('wrong'); shake(panel.querySelector('.tray-slots')); say('lunch_full'); return; }
        if (spent() + it.price > R.budget + 1e-6) { S.sfx('wrong'); W3.shake3d(tk); shake(panel.querySelector('.wallet')); say('lunch_money'); return; }
        basket.push(it); S.sfx('pop'); unlock(it.id); spark3(tk, 8);
        float3(tk, `${f.en} -${money(it.price)}`, '', 40);
        const fly = put(W3.token(it.id, { r: .4 }), 0, 0, 0);
        const a = W3.worldPos(tk), b = W3.worldPos(tray).add(V3(0, .4, 0));
        W3.flyArc(fly, a, b, 420, 1.2).then(() => { remove3(fly); paint(); });
        act(cust, 'jump', 700);
        const p = middle(slots[basket.length - 1]); burst(p.x, p.y, 6);
        paint();
      });
    });
    slots.forEach((s, i) => s.onclick = () => removeAt(i));
    paint();
    botApi.lunch = { menu: menuObjs, R, serve: panel.querySelector('.serve'), get served() { return served; } };

    const serve = async (timeUp) => {
      if (served) return; served = true; cancelAnimationFrame(tmr);
      const list = rules(), met = list.filter(r => r[2]).length;
      const left = R.budget - spent();
      const pts = met * 20 + (met === list.length ? 20 : 0) + Math.floor(left + 1e-6) * 10;
      lunchTotal += pts; if (met === list.length) lunchPerfect++; lunchSaved += Math.max(0, left);
      checks.classList.remove('secret');
      checks.innerHTML = list.map(([en, ms, ok]) => `<li class="${ok ? 'ok' : 'no'}"><i>${ok ? '&#10004;&#xFE0E;' : '&#10008;'}</i>${en}<small>${ms}</small></li>`).join('');
      S.sfx(met === list.length ? 'correct' : 'wrong');
      // the customer takes the tray
      walkTo(cust, -1.75, -1.7, 4).then(() => { if (!alive(t)) return; turn(cust, 0); act(cust, met === list.length ? 'cheer' : 'idle'); W3.setMood(cust, met === list.length ? 'happy' : 'sad'); });
      if (met === list.length) confetti(40);
      const ov = add(`<div class="overlay soft"><div class="card round-card pop"><h2>Round ${round + 1}</h2>
        <div class="rr"><span>Checklist</span><b>${met} / ${list.length} &rarr; +${met * 20}</b></div>
        <div class="rr"><span>Perfect lunch bonus</span><b>${met === list.length ? '+20' : '-'}</b></div>
        <div class="rr"><span>Money saved ${money(Math.max(0, left))}</span><b>+${Math.floor(left + 1e-6) * 10}</b></div>
        <div class="rr total"><span>Round score</span><b>${pts}</b></div>
        <button class="btn green">${round + 1 < window.LUNCH_ROUNDS.length ? 'Next Round &#9654;&#xFE0E;' : 'Finish &#9654;&#xFE0E;'}</button></div></div>`);
      const btn = ov.querySelector('button');
      btn.onclick = async () => {
        S.sfx('click');
        if (round + 1 < window.LUNCH_ROUNDS.length) { go('lunch', round + 1); return; }
        ov.remove();
        const total = lunchTotal;
        arcadeResult(t, 'lunch', total, [['Rounds', window.LUNCH_ROUNDS.length], ['Perfect lunches', `${lunchPerfect} / ${window.LUNCH_ROUNDS.length}`], ['Money saved', money(lunchSaved)]], total / 8, [
          ['Make at least 1 perfect lunch', lunchPerfect >= 1], ['Make a perfect lunch in every round', lunchPerfect >= window.LUNCH_ROUNDS.length], ['Save RM 3.00 or more in total', lunchSaved >= 3 - 1e-6]]);
      };
      if (timeUp) await say('lunch_time');
      if (alive(t)) say(met === list.length ? 'lunch_great' : 'lunch_ok');
    };
    panel.querySelector('.serve').onclick = () => {
      if (!basket.length) { S.sfx('wrong'); shake(panel.querySelector('.tray-slots')); return; }
      S.sfx('click'); serve(false);
    };

    await howTo(t, 'lunch');
    if (!alive(t)) return;
    if (round === 0) { await say('lunch_intro'); if (!alive(t)) return; }
    await say(R.line);
    if (!alive(t) || served) return;
    if (HARD) {
      const t0 = W3.now() * 1000, bar = panel.querySelector('.lunch-timer i');
      const run = () => {
        if (!alive(t) || served) return;
        const k = 1 - (W3.now() * 1000 - t0) / (SECS * 1000);
        bar.style.width = Math.max(0, k * 100) + '%';
        if (k <= 0) { serve(true); return; }
        tmr = requestAnimationFrame(run);
      };
      tmr = requestAnimationFrame(run);
      onCleanup(() => cancelAnimationFrame(tmr));
    }
  };

  /* ---------- Title ---------- */
  /* ---------- Tap a friend and they talk to you (title screen and story) ----------
     friends: [{ k, name, who, lines: [[line id, move, feeling], ...] }]. The voices are recordings; the mouth follows them. */
  const FRIEND = {
    sihat: { name: 'Sihat', who: 'sihat', lines: [['sihat_hi', 'wave', '\u{1F44B}'], ['ex_good', 'cheer', '\u{1F4AA}']] },
    aina: { name: 'Aina', who: 'npc2', lines: [['npc2_a', 'wave', '\u{1F957}'], ['npc2_b', 'jump', '\u{1F60B}'], ['npc2_c', 'worried', '\u{1F623}']] },
    wei: { name: 'Wei', who: 'npc0', lines: [['npc0_a', 'wave', '\u{1F353}'], ['npc0_b', 'jump', '\u{1F929}'], ['npc0_c', 'cheer', '\u{1F4A7}']] },
    kavi: { name: 'Kavi', who: 'npc1', lines: [['npc1_a', 'jack', '\u{1F3C3}'], ['npc1_b', 'cheer', '\u{1F4AA}'], ['npc1_c', 'tired', '\u{1F605}']] },
    blob: { name: 'Sugar Blob', who: 'blob', lines: [['blob_laugh', 'laugh', '\u{1F608}']] }
  };
  function friendsTalk(t, kids) {
    const box = add(`<div class="kid-say no-zh" hidden><b></b><i></i><p></p></div>`), hint = add(`<div class="tap-us">${{ ms: 'Ketik kami!', zh: '\u70B9\u70B9\u6211\u4EEC\uFF01' }[state.lang] || 'Tap us!'}</div>`); hint.classList.add('no-zh');
    let cur = null, tok = 0, used = false, on = true, party = false; const met = new Set();
    const list = kids.map(([k, id]) => { const F = Object.assign({ k, id, n: 0 }, FRIEND[id]); k.userData.who = F.who; return F; });
    const headY = F => F.id === 'blob' ? 2.7 : 2.25;
    const home = F => { if (!F.at) return; const a = F.at; F.at = null; const p0 = F.k.position.clone(), r0 = F.k.rotation.y; W3.tween(260, q => { F.k.position.x = p0.x + (a.x - p0.x) * q; F.k.position.z = p0.z + (a.z - p0.z) * q; F.k.rotation.y = r0 + (a.r - r0) * q; }, 'out'); };
    let ended = 0;
    function stop() { tok++; if (!cur) return; ended = performance.now(); const F = cur; cur = null; box.hidden = true; home(F); }
    function talk(F) {
      hint.remove();
      if (!on) { S.sfx('pop'); W3.shake3d(F.k); return; }
      if (cur) { const same = cur === F; S.stopVoice(); stop(); if (same) return; }
      used = true; cur = F; met.add(F.id); const my = ++tok;
      const [id, move, emo] = F.lines[F.n++ % F.lines.length], cam = W3.camera.position, k = F.k;
      S.sfx('pop'); setSub('');
      if (F.id === 'blob') W3.blobMood(k, 'laugh');
      else {
        // turn to the player and take a step towards them
        F.at = { x: k.position.x, z: k.position.z, r: k.rotation.y };
        const dx = cam.x - k.position.x, dz = cam.z - k.position.z, L2 = Math.hypot(dx, dz) || 1, x1 = k.position.x + dx / L2 * 1.1, z1 = k.position.z + dz / L2 * 1.1, r1 = Math.atan2(dx, dz), a = F.at;
        W3.tween(260, q => { if (F.at !== a) return; k.position.x = a.x + (x1 - a.x) * q; k.position.z = a.z + (z1 - a.z) * q; k.rotation.y = a.r + (r1 - a.r) * q; }, 'out');
        W3.setMood(k, /worried|tired/.test(move) ? 'sad' : 'happy'); act(k, move, 1700);
        spark3(k.position.clone().setY(2), 8, { size: .7 });
      }
      const en = L[id] || '', ms = window.LINES_MS[id] || '', zh = window.LINES_ZH[id] || '';
      box.querySelector('b').textContent = F.name; box.querySelector('i').textContent = emo;
      box.querySelector('p').textContent = state.lang === 'ms' && ms ? ms : state.lang === 'zh' && zh ? zh : en;
      if (state.lang === 'all') box.querySelector('p').insertAdjacentHTML('beforeend', `<small class="keep">${esc(ms)}<br>${esc(zh)}</small>`);
      box.hidden = false; box.classList.remove('pop'); void box.offsetWidth; box.classList.add('pop');
      S.say(id, en).then(() => sleep(900)).then(() => {
        if (!alive(t) || my !== tok) return;
        stop(); if (F.id === 'blob') W3.blobMood(k, 'idle'); else { W3.setMood(k, 'happy'); act(k, 'idle'); }
        const all = list.filter(G => G.id !== 'blob');
        if (!party && all.every(G => met.has(G.id))) { party = true; S.sfx('fanfare'); confetti(36); all.forEach(G => act(G.k, 'jump', 2200)); }      // met everyone: they all jump for joy
      });
    }
    // speak when the finger lifts: iPhones only allow sound then
    list.forEach(F => W3.tappable(F.k, () => window.addEventListener('pointerup', () => { if (alive(t)) talk(F); }, { once: true })));
    W3.onTick((dt, tm) => {
      const F = cur || (hint.isConnected && list[0]); if (!F) return;
      const p = W3.toScreen([F.k.position.x, headY(F) * (F.k.scale.y || 1), F.k.position.z]);
      if (cur) { const w = box.offsetWidth / 2 + 16, x = Math.max(w, Math.min(1280 - w, p.x)); box.style.left = x + 'px'; box.style.top = Math.max(box.offsetHeight + 96, p.y - 14) + 'px'; box.style.setProperty('--tail', Math.max(-w + 50, Math.min(w - 50, p.x - x)) + 'px'); }
      else { hint.style.left = p.x + 'px'; hint.style.top = p.y - 8 + Math.sin(tm * 5) * 5 + 'px'; }
    });
    onCleanup(() => { tok++; });
    return { stop, used: () => used, busy: () => !!cur, quiet: () => performance.now() - ended, enable: b => { on = b; if (!b) hint.remove(); }, async idle() { while (cur && alive(t)) await sleep(150); } };
  }

  SCENES.title = function (t) {
    W3.reset({ cam: [0, 3.3, 13], look: [0, 3.5, 0] });
    SETS.village();
    const hero = kidAt('sihat', -2.3, 3.6, 'wave', .2, 1.25);
    const aina = kidAt('aina', -4.5, 2.6, 'idle', .35), wei = kidAt('wei', 2.7, 3, 'wave', -.3), kavi = kidAt('kavi', 4.7, 2.2, 'jump', -.5);
    const b = W3.blob(false); put(b, -6.5, 0, -1.5); b.rotation.y = .6; b.scale.setScalar(.9);
    W3.onTick((dt, tm) => { W3.camera.position.x = Math.sin(tm * .18) * 2.2; b.position.y = Math.abs(Math.sin(tm * 1.6)) * .5; });
    friendsTalk(t, [[hero, 'sihat'], [aina, 'aina'], [wei, 'wei'], [kavi, 'kavi'], [b, 'blob']]);
    add(`<div class="title-block">
        <h1 aria-label="Healthy Hero Adventure">${[['w1', 'Healthy'], ['w2', 'Hero'], ['w3', 'Adventure']].map(([c, w], k) => `<span class="${c}">${[...w].map((ch, i) => `<i style="animation-delay:${.25 + k * .3 + i * .05}s">${ch}</i>`).join('')}</span>${k === 1 ? '<br>' : ' '}`).join('')}</h1>
        <p class="tagline">Eat Smart &middot; Drink Water &middot; Move Every Day!</p>
        <p class="tagline ms">Pengembaraan Wira Sihat</p></div>`);
    const play = add(`<button class="btn big pulse play-btn">&#9654;&#xFE0E; PLAY</button>`);
    add(`<p class="credit">&ldquo;Healthy Kids, Happy Lives&rdquo; Campaign</p>`);
    play.onclick = () => {
      S.unlock(); S.sfx('click'); S.startMusic(trackFor('title'));
      go(!state.body ? 'create' : state.seenIntro ? 'map' : 'intro');
    };
    if (state.body) {
      const me = add(`<button class="btn small me-btn">&#9998; My Hero<small>Wira Saya</small></button>`);
      me.onclick = () => { S.unlock(); S.sfx('click'); S.startMusic(trackFor('title')); go('create', 'title'); };
    }
  };

  /* ---------- Intro story (4 narrated panels, in 3D) ---------- */
  SCENES.intro = function (t) {
    W3.reset({ cam: [0, 2.6, 12], look: [0, 1.6, 0] });
    SETS.village();
    const hero = kidAt('sihat', -1.6, 3, 'wave', .2, 1.15);
    const friends = [kidAt('aina', -4, 2.2, 'idle', .4), kidAt('wei', .9, 2.4, 'idle', -.1), kidAt('kavi', 2.9, 1.9, 'idle', -.3)];
    const blobM = W3.blob(false); put(blobM, 5.8, 14, -1.5); blobM.rotation.y = -.5; blobM.visible = false;
    let raining = null;
    const info = add(`<div class="card info-card hidden">
        <div class="eq">
          <div class="grp">${A.art('donut')}${A.art('soda')}${A.art('friedChicken')}</div>
          <div class="op">+</div>
          <div class="grp">${A.art('sofa')}${A.art('tv')}</div>
          <div class="op">=</div>
          <div class="grp one">${A.tired()}</div>
        </div>
        <div class="word">OBESITY <small>oh-BEE-si-tee</small></div>
        <p>Too much body fat &middot; <i>Lemak badan berlebihan</i></p></div>`);
    const badges = add(`<div class="intro-badges hidden">${['food', 'plate', 'move', 'home'].map(k => A.badge(k, true)).join('')}</div>`);
    const next = add(`<button class="btn next-btn">Next &#9654;&#xFE0E;</button>`);
    const skip = add(`<button class="btn small skip-btn">Skip</button>`);
    let step = -1;
    const chat = friendsTalk(t, [[hero, 'sihat'], [friends[0], 'aina'], [friends[1], 'wei'], [friends[2], 'kavi']]);
    function rainCandy() {
      const kinds = ['lollipop', 'donut', 'soda'];
      let n = 0;
      const drop = () => {
        if (!alive(t) || n++ > 26) return;
        const tk = put(W3.token(kinds[n % 3], { r: .4, ring: '#FF6FB5' }), -7 + Math.random() * 14, 11, -2 + Math.random() * 6);
        const v = 4 + Math.random() * 2, vr = (Math.random() - .5) * 6;
        const off = W3.onTick(dt => { tk.position.y -= v * dt; tk.rotation.y += vr * dt; tk.rotation.x += vr * dt * .5; if (tk.position.y < .3) { off(); W3.sparks(tk.position.clone(), 5, { size: .7 }); remove3(tk); } });
        raining = setTimeout(drop, 160);
      };
      drop();
      onCleanup(() => clearTimeout(raining));
    }
    const all = () => [hero, ...friends];
    const steps = [
      async () => {
        await say('intro1');
        if (!alive(t) || step !== 0 || chat.used()) return;      // the player is already chatting with a friend
        act(hero, 'jump', 1200); friends.forEach(f => act(f, 'wave'));
        return say('sihat_hi');
      },
      () => {
        blobM.visible = true; S.sfx('whoosh');
        W3.tween(900, k => { blobM.position.y = 14 * (1 - k); }, 'in').then(() => { if (!alive(t)) return; S.sfx('hit'); W3.blobMood(blobM, 'laugh'); W3.shake3d(hero); });
        W3.lights({ sky: ['#5B3A7A', '#C9A3D9'], fog: '#C9A3D9', hemi: .9, sun: 1.1, sunColor: '#E0B0FF' });
        W3.setCam([1, 3, 12.5], [1.5, 1.8, 0], 1200);
        rainCandy();
        all().forEach(k => { W3.setMood(k, 'sad'); act(k, 'worried'); });
        return say('intro2');
      },
      () => {
        W3.blobMood(blobM, 'idle');
        all().forEach(k => act(k, 'tired'));
        info.classList.remove('hidden'); info.classList.add('pop');
        return say('intro3');
      },
      () => {
        info.classList.add('hidden');
        W3.lights({ sky: ['#6FC3F7', '#E6F6FF'], fog: '#E6F6FF', hemi: 1.6, sun: 2.4, sunColor: '#ffffff' });
        W3.setCam([0, 2.6, 12], [0, 1.6, 0], 1000);
        all().forEach(k => { W3.setMood(k, 'happy'); act(k, 'cheer'); });
        W3.tween(800, k => { blobM.position.z = -1.5 - k * 6; blobM.scale.setScalar(1 - k * .4); });
        badges.classList.remove('hidden'); badges.classList.add('pop');
        next.innerHTML = 'Let\'s Go! &#9654;&#xFE0E;'; S.sfx('star');
        return say('intro4');
      }
    ];
    async function run(i) {
      if (i >= steps.length) { state.seenIntro = true; save(); go('map'); return; }
      step = i;
      chat.stop(); chat.enable(i === 0 || i === steps.length - 1);      // (not while the Sugar Blob is here: they are worried)
      await steps[i]();
      await chat.idle();
      if (!alive(t) || step !== i) return;
      if (i < steps.length - 1) {
        await sleep(1300);
        while (alive(t) && step === i && i === 0 && chat.used() && (chat.busy() || chat.quiet() < 4000)) await sleep(200);     // time to tap another friend
        if (alive(t) && step === i) run(i + 1);
      } else next.classList.add('pulse');
    }
    next.onclick = () => { S.sfx('click'); run(step + 1); };
    skip.onclick = () => { S.sfx('click'); state.seenIntro = true; save(); go('map'); };
    run(0);
  };

  /* ---------- Adventure map: walk around Kampung Ceria in 3D ---------- */
  function plateSign(r) {
    const g = new T3.Group();
    W3.mesh(new T3.CylinderGeometry(r * 1.08, r * 1.08, .12, 40), '#ffffff', 0, 0, 0, g).rotation.x = Math.PI / 2;
    [[Math.PI / 2, Math.PI, '#95D5B2'], [0, Math.PI / 2, '#FFE29A'], [-Math.PI / 2, Math.PI / 2, '#F7A399']].forEach(([s, l, c]) => {
      const m = W3.mesh(new T3.CircleGeometry(r * .92, 32, s, l), c, 0, 0, .07, g); m.castShadow = false;
      const m2 = W3.mesh(new T3.CircleGeometry(r * .92, 32, s, l), c, 0, 0, -.07, g); m2.rotation.y = Math.PI; m2.castShadow = false;
    });
    return g;
  }
  /* every place on the map gets its own little zone: a coloured ground pad and things that match its game */
  function zoneDecor(key, rad, D) {
    const g = new T3.Group(), B = (w, h, d, c, x, y, z, ry) => { const m = W3.mesh(W3.box(w, h, d), c, x, y, z, g); if (ry) m.rotation.y = ry; return m; };
    const CY = (rt, rb, h, c, x, y, z) => W3.mesh(new T3.CylinderGeometry(rt, rb, h, 12), c, x, y, z, g);
    const PADK = { food: ['paver', '#FFF4E2'], plate: ['dirt'], move: ['tiles', '#F59A9A'], home: ['dirt', '#F2E2C4'], arcade: ['tiles', '#6A6FC0'], sugar: ['tiles', '#FFFFFF'], lunch: ['turf'], beach: ['sand'], runner: ['paver'] }[key];
    const pad = (r, c, edge) => {
      // inside a district every place sits on the district's own ground (a soft tint of it) with the district's edge colour, so the zone looks like one place
      const mat = D ? W3.ground(D.gk, r * 2 / D.tile, null, D.col) : PADK ? W3.ground(PADK[0], r * 2 / (PADK[0] === 'tiles' ? 4 : 5), null, PADK[1]) : c;
      const p = W3.mesh(new T3.CylinderGeometry(r, r, .05, 40), mat, 0, .03, 0, g); p.castShadow = false; p.receiveShadow = true;
      const e = W3.mesh(new T3.TorusGeometry(r, .1, 5, 48), D ? D.edge : edge || '#ffffff', 0, .06, 0, g); e.rotation.x = Math.PI / 2; e.castShadow = false;
    };
    // a ring of things on the far side and the two sides (never in front, where the path comes in)
    const side = (r, n, f) => { for (let i = 0; i < n; i++) { const a = (-150 + 300 * i / Math.max(1, n - 1)) * Math.PI / 180; f(Math.sin(a) * r, -Math.cos(a) * r, i); } };
    const R2 = rad + 2.2;
    if (key === 'food') {                     // Market: fruit crates and a striped awning
      pad(R2 + .6, '#FCE9C8', '#E76F51');
      side(R2, 6, (x, z, i) => {
        const cr = W3.group(x, 0, z, g);
        W3.mesh(W3.box(.9, .45, .7), '#A0703F', 0, .23, 0, cr);
        const fc = ['#E63946', '#FFD166', '#52B788', '#FF8A1F', '#9B5DE5', '#E63946'][i];
        for (let k = 0; k < 4; k++) W3.mesh(new T3.SphereGeometry(.17, 8, 6), fc, (k % 2 - .5) * .36, .55, (Math.floor(k / 2) - .5) * .28, cr);
      });
    } else if (key === 'plate') {             // Kitchen: a vegetable garden with a little fence
      pad(R2 + .6, '#E9F5DB', '#6B4226');
      [[-1, '#FF8A1F'], [0, '#2D8A4E'], [1, '#E63946']].forEach(([row, c]) => {
        B(.7, .2, 4.2, '#7A4E2D', row * 1.1 - 4.2, .1, -2.4, 0);
        for (let k = 0; k < 5; k++) W3.mesh(new T3.ConeGeometry(.16, .4, 6), c, row * 1.1 - 4.2, .4, -4 + k * .8, g);
      });
      g.add(W3.fence(-5.4, -2.4, 4.4, Math.PI / 2));
      CY(.35, .3, .7, '#4D96FF', -2.6, .35, -5.2);         // a watering can
    } else if (key === 'move') {              // Park: soft playground floor, swings and a see-saw
      pad(R2 + 1, '#F4A6A6', '#E63946');
      const sw = W3.group(-3.8, 0, -1.8, g); sw.rotation.y = .4;
      [-1.2, 1.2].forEach(a => { W3.mesh(W3.box(.12, 2.6, .12), '#4D96FF', a, 1.3, -.5, sw).rotation.x = .2; W3.mesh(W3.box(.12, 2.6, .12), '#4D96FF', a, 1.3, .5, sw).rotation.x = -.2; });
      W3.mesh(W3.box(2.6, .12, .12), '#4D96FF', 0, 2.55, 0, sw);
      const seats = [-.5, .5].map(a => { const p2 = W3.group(a, 2.5, 0, sw); W3.mesh(W3.box(.03, 1.6, .03), '#ffffff', 0, -.8, 0, p2); W3.mesh(W3.box(.5, .08, .3), '#FFD166', 0, -1.6, 0, p2); return p2; });
      const ss = W3.group(3.2, 0, -2.4, g);
      W3.mesh(W3.box(.4, .5, .4), '#9B5DE5', 0, .25, 0, ss);
      const plank = W3.mesh(W3.box(3, .12, .35), '#FF8A1F', 0, .55, 0, ss);
      W3.onTick((dt, tm) => { seats.forEach((p2, i) => { p2.rotation.z = Math.sin(tm * 2 + i * 1.5) * .45; }); plank.rotation.z = Math.sin(tm * 1.6) * .25; });
      for (let i = 0; i < 6; i++) g.add(W3.flower(-1 + i * .5, -4.4, ['#FF6FB5', '#FFD166', '#9B5DE5'][i % 3]));
    } else if (key === 'home') {              // Longhouse: tajau jars, bamboo poles and a little vegetable plot
      pad(R2 + 1.4, '#EAD7B7', '#8B5A2B');
      side(R2 + .6, 5, (x, z, i) => { if (i % 2) { CY(.3, .4, .9, '#5B3A29', x, .45, z); CY(.18, .3, .2, '#5B3A29', x, 1, z); } else { for (let k = 0; k < 3; k++) B(.12, 2.4, .12, '#B5C46A', x + k * .25 - .25, 1.2, z); } });
    } else if (key === 'arcade') {            // Arcade: a shiny tiled floor with flashing light posts
      pad(R2 + .6, '#2B2D5C', '#9B5DE5');
      const bulbs = [];
      side(R2 - .2, 6, (x, z, i) => { B(.18, 2, .18, '#1F2933', x, 1, z); bulbs.push(W3.mesh(new T3.SphereGeometry(.28, 10, 8), W3.M(['#FF6FB5', '#FFD166', '#4D96FF'][i % 3], { emissive: ['#7a1a4f', '#7a5a00', '#103a7a'][i % 3] }), x, 2.2, z, g)); });
      W3.onTick((dt, tm) => bulbs.forEach((b, i) => { const on = (Math.floor(tm * 3) + i) % 2; b.scale.setScalar(on ? 1.15 : .85); }));
    } else if (key === 'sugar') {             // Sugar Lab: white tiles, giant sugar cubes, a teaspoon sign
      pad(R2 + .6, '#F3F4F6', '#9B5DE5');
      side(R2, 5, (x, z, i) => { const n = 1 + (i % 3); for (let k = 0; k < n; k++) B(.7, .7, .7, '#FFFFFF', x, .35 + k * .7, z, k * .4); });
      const sg = W3.group(0, 0, -R2 - .4, g);
      W3.mesh(W3.box(.15, 2, .15), '#6B4226', 0, 1, 0, sg);
      W3.mesh(W3.box(2.6, .9, .12), '#9B5DE5', 0, 2.1, 0, sg);
      for (let k = 0; k < 6; k++) W3.mesh(W3.box(.24, .24, .06), '#ffffff', -.9 + k * .36, 2.1, .08, sg);   // 6 teaspoons a day
    } else if (key === 'lunch') {             // School: a field with a flag pole, a basketball hoop and a bike rack
      pad(R2 + 1, '#BFE3B4', '#ffffff');
      const fp = W3.group(-R2 + .6, 0, -1.4, g);
      W3.mesh(new T3.CylinderGeometry(.07, .07, 5, 8), '#E5E7EB', 0, 2.5, 0, fp);
      const flag = W3.mesh(W3.box(1.3, .8, .04), '#2A9D8F', .65, 4.5, 0, fp);
      W3.onTick((dt, tm) => { flag.rotation.y = Math.sin(tm * 3) * .2; });
      const hp = W3.group(R2 - .4, 0, -1.6, g); hp.rotation.y = -Math.PI / 2;
      W3.mesh(W3.box(.15, 3, .15), '#5B6770', 0, 1.5, -.4, hp); W3.mesh(W3.box(1.4, 1, .08), '#ffffff', 0, 3, -.3, hp);
      const rim = W3.mesh(new T3.TorusGeometry(.3, .04, 6, 16), '#FF8A1F', 0, 2.7, .05, hp); rim.rotation.x = Math.PI / 2;
      W3.mesh(new T3.SphereGeometry(.25, 10, 8), '#E76F51', .6, .25, .8, hp);
      for (let k = 0; k < 3; k++) B(.06, .6, 1, '#9CA3AF', -1 + k * .5, .3, -R2 + .2);
    } else if (key === 'beach') {             // Beach: the sand court
      pad(R2 + .6, '#F2DDA4', '#ffffff');
    } else if (key === 'runner') {            // Stadium: a paved forecourt
      pad(rad + 1.2, '#D6D3CE', '#9CA3AF');
    }
    return g;
  }
  function spotModel(key, done) {
    const g = new T3.Group();
    if (key === 'food') {
      g.add(SETS.stall(0, 0, .75, '#E63946'));
      const t2 = W3.token('apple', { r: .6, ring: '#52B788' }); t2.position.set(0, 3.4, 0); g.add(t2); W3.spin(t2, 1.2);
    } else if (key === 'plate') {
      g.add(W3.house(0, 0, '#FFE8C2', '#2A9D8F', 1.15));
      const pole = W3.mesh(new T3.CylinderGeometry(.08, .08, 3.4, 8), '#6B4226', 3.6, 1.7, 2.4, g);
      const ps = plateSign(.85); ps.position.set(3.6, 3.9, 2.4); g.add(ps); W3.spin(ps, .8);
    } else if (key === 'move') {
      const sl = W3.group(-1.2, 0, 0, g);
      [[-.4, -.4], [.4, -.4], [-.4, .4], [.4, .4]].forEach(([a, b]) => W3.mesh(new T3.CylinderGeometry(.06, .06, 1.8, 6), '#E63946', a, .9, b, sl));
      W3.mesh(new T3.BoxGeometry(1, .1, 1), '#FFD166', 0, 1.8, 0, sl);
      const ramp = W3.mesh(new T3.BoxGeometry(.7, .08, 2.4), '#4D96FF', 0, .9, 1.6, sl); ramp.rotation.x = .75;
      const goal = W3.group(1.6, 0, -.4, g);
      [-1, 1].forEach(a => W3.mesh(new T3.CylinderGeometry(.06, .06, 1.4, 6), '#ffffff', a, .7, 0, goal));
      W3.mesh(new T3.CylinderGeometry(.06, .06, 2.1, 6), '#ffffff', 0, 1.4, 0, goal).rotation.z = Math.PI / 2;
      const ball = W3.mesh(new T3.IcosahedronGeometry(.25, 1), '#ffffff', 1.4, .25, 1.2, g);
      g.add(W3.tree(4.3, 2.3, 1.1));          // a shady tree on the side, away from the swings
    } else if (key === 'home') {
      g.add(SARAWAK.longhouse(0, -.4, 3));
      g.add(SARAWAK.sape(3.6, 2.6, -.4));
    } else if (key === 'runner') { g.add(SARAWAK.stadium(0, 0));
    } else if (key === 'sugar') { g.add(SARAWAK.sugarLab(0, 0));
    } else if (key === 'lunch') { g.add(SARAWAK.school(0, 0));
    } else if (key === 'beach') {          // Turtle Island: a real beach court with a referee chair, bleachers and a water station
      g.add(PLACES.volleyNet(0, 0, 0, { court: [3.2, 4.2] }));
      g.add(PLACES.refChair(4, 0, -Math.PI / 2), PLACES.bleacher(-5.2, 0, Math.PI / 2, 5), PLACES.waterStation(0, -6, 0));
      g.add(PLACES.umbrella(-3.9, -5.2, '#4D96FF'), PLACES.towel(-3.9, -3.6, .3, '#FF6FB5'), PLACES.beachBall(3.6, 3.2), PLACES.surfboard(4.4, -3.8, -.4, '#FF8A1F'), PLACES.surfboard(4.9, -3.2, -.6, '#52B788'));
    } else if (key === 'boss') {
      const mound = W3.mesh(new T3.SphereGeometry(3.2, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), '#F7B2D9', 0, -.1, 0, g); mound.scale.y = .5;
      g.add(SETS.candyTree(-2.4, 1.4, .7, '#FF6FB5'), SETS.candyTree(2.3, 1.2, .65, '#4D96FF'), SETS.candyTree(1.6, -2, .75, '#FFD166'));
      const b = W3.blob(done); b.position.set(0, 1.35, 0); b.scale.setScalar(.75); g.add(b);
      g.userData.blob = b;
    } else if (key === 'arcade') {
      W3.mesh(new T3.BoxGeometry(3.6, 2.8, 2.8), '#3A2E6E', 0, 1.4, 0, g);
      W3.mesh(new T3.BoxGeometry(3.9, .3, 3.1), '#9B5DE5', 0, 2.95, 0, g);
      W3.mesh(new T3.BoxGeometry(1, 1.6, .1), '#1B1B3A', 0, .8, 1.42, g);
      [-1.2, 1.2].forEach(x => W3.mesh(new T3.BoxGeometry(.7, .7, .08), W3.M('#7CC6FE', { basic: true }), x, 1.6, 1.42, g));
      const st = W3.star3d(.6, '#FFD166'); st.position.set(0, 3.8, 0); g.add(st); W3.spin(st, 1.5);
    }
    return g;
  }

  /* ---------- The village map: world themes, the ring road, cars, the bridge, a bicycle and people ---------- */
  // world themes = places in Malaysia, each with its own landmark, animals and local healthy food
  const THEMES = {
    sarawak: { place: 'sarawak', reset: {}, island: '#7DC95E', sea: '#5BC0EB' },
    sabah: { place: 'sabah', reset: { skyTop: '#2FA8E8', skyBottom: '#FFF1CF', fogColor: '#DFF4FF', hemi: 1.25, sun: 2.4 }, island: '#86CF63', sea: '#1FC2D6', palms: true, flowerP: .3, shells: true },
    penang: { place: 'penang', reset: { skyTop: '#4FB3F0', skyBottom: '#FFF4E0', fogColor: '#E8F4FF' }, island: '#7DC95E', sea: '#3FB2D9', flowerP: .55 },
    kl: { place: 'kl', reset: { skyTop: '#6FA8DC', skyBottom: '#EAF2FA', fogColor: '#DDE8F2', hemi: 1.1 }, island: '#78C25A', sea: '#4AA8D8', flowerP: .4 },
    night: { place: 'sarawak', reset: { skyTop: '#060B24', skyBottom: '#23356B', fogColor: '#17244A', hemi: .55, hemiSky: '#8FA6FF', sun: .55, sunColor: '#AFC6FF' }, island: '#3F7F4F', sea: '#16336A', night: true }
  };
  THEMES.beach = THEMES.sabah; THEMES.garden = THEMES.penang;     // older saved games
  const PLACE_INFO = {
    sarawak: { welcome: ['Welcome to Healthy Hero Island!', 'Selamat datang ke Pulau Wira Sihat'], col: '#7A1F1F', roofs: ['#2D9B4E', '#E63946'],
      food: [['Midin', 'Sayur Midin', ['#3D8B37', '#6BBF59', '#3D8B37'], 'Midin is a jungle fern from Sarawak. Lots of fibre!', 'Midin ialah paku pakis hutan Sarawak. Banyak serat!'],
             ['Sarawak Laksa', 'Laksa Sarawak', ['#E07A3F', '#F4A261', '#E07A3F'], 'Sarawak Laksa: prawns, egg and chicken. Ask for more bean sprouts!', 'Laksa Sarawak: udang, telur dan ayam. Minta lebih taugeh!']] },
    sabah: { welcome: ['Welcome to Kota Kinabalu, Sabah!', 'Selamat datang ke Kota Kinabalu, Sabah'], col: '#0B6E8A', roofs: ['#0B6E8A', '#F4A261'],
      food: [['Hinava', 'Hinava', ['#F1FAEE', '#E63946', '#F1FAEE'], 'Hinava: fresh fish with lime and ginger. Great protein!', 'Hinava: ikan segar dengan limau dan halia. Protein yang bagus!'],
             ['Tuaran Mee', 'Mi Tuaran', ['#F2C14E', '#52B788', '#F2C14E'], 'Tuaran Mee: add vegetables so half your plate is green!', 'Mi Tuaran: tambah sayur supaya separuh pinggan sayur!']] },
    penang: { welcome: ['Welcome to George Town, Penang!', 'Selamat datang ke George Town, Pulau Pinang'], col: '#B5523B', roofs: ['#B5523B', '#3D5A80'],
      food: [['Pasembur', 'Pasembur', ['#7BC96F', '#F4A261', '#7BC96F'], 'Pasembur: cucumber, sprouts and tofu salad. Crunchy and fresh!', 'Pasembur: salad timun, taugeh dan tauhu. Rangup dan segar!'],
             ['Assam Laksa', 'Asam Laksa', ['#C0392B', '#F7DC6F', '#C0392B'], 'Assam Laksa: fish soup with pineapple and cucumber.', 'Asam Laksa: sup ikan dengan nanas dan timun.']] },
    kl: { welcome: ['Welcome to Kuala Lumpur!', 'Selamat datang ke Kuala Lumpur'], col: '#1D3557', roofs: ['#1D3557', '#E63946'],
      food: [['Nasi Lemak', 'Nasi Lemak', ['#FFFFFF', '#E63946', '#7BC96F'], 'Nasi Lemak: enjoy it with egg and cucumber, and only a little sambal.', 'Nasi Lemak: makan dengan telur dan timun, sedikit sambal sahaja.'],
             ['Fruit Stall', 'Gerai Buah', ['#FF8A1F', '#9BE15D', '#FF4D5E'], 'Papaya, guava and watermelon: sweet and healthy!', 'Betik, jambu batu dan tembikai: manis dan sihat!']] }
  };
  function themeTree(TH, i, x, z) {
    if (TH.palms) return i % 4 ? W3.palm(x, z, 1.1 + (i % 3) * .1) : W3.tree(x, z, 1);
    const tr = i % 3 ? W3.tree(x, z, 1.1 + (i % 4) * .12) : W3.palm(x, z, 1.15);
    if (TH.blossom && i % 3) {
      const pink = ['#FFB7D5', '#FF8FC7', '#FFD1E6'][i % 3];
      tr.traverse(n => { if (n.isMesh && n.material && n.material.color) { const c = n.material.color; if (c.g > c.r && c.g > c.b * .9) n.material = W3.M(pink); } });
    }
    return tr;
  }
  // the river runs east from the village to the sea
  const RIVER = [[20.5, -9], [25, -11], [29, -11.5], [35, -13], [40, -14.5], [41.2, -14.8]];
  function riverZ(x) {
    for (let i = 0; i < RIVER.length - 1; i++) { const [x1, z1] = RIVER[i], [x2, z2] = RIVER[i + 1]; if (x >= x1 && x <= x2) return z1 + (z2 - z1) * (x - x1) / (x2 - x1); }
    return x < RIVER[0][0] ? null : RIVER[RIVER.length - 1][1];
  }
  let MAPG = null;                    // the island map's shape (set by the map scene): water, land
  const nearRiver = (x, z, m) => !!MAPG && MAPG.wet(x, z, m || 0);
  const BRIDGE = { x: 33.1, z: -12.45 };
  const onBridge = () => false;
  const TIPS = [['Drink plain water!', 'Minum air kosong!'], ["Let's play outside!", 'Jom main di luar!'], ['Fruits are yummy!', 'Buah sedap!'],
    ['Sleep early tonight!', 'Tidur awal malam ini!'], ['Look left and right before crossing!', 'Pandang kiri kanan sebelum melintas!'],
    ['Wear a helmet on your bike!', 'Pakai topi keledar!'], ['Eat your vegetables!', 'Makan sayur!'], ['Walk or cycle, it is fun!', 'Jalan kaki atau berbasikal!']];
  /* rides in the Hero Shop: all made to look like healthy food */
  function rideModel(id) {
    if (id === 'bike' || !id) return bikeModel();
    const g = new T3.Group();
    const wheel = (x, z, r, c) => { const w = W3.mesh(new T3.CylinderGeometry(r || .26, r || .26, .18, 14), c || '#22262B', x, r || .26, z, g); w.rotation.z = Math.PI / 2; return w; };
    if (id === 'banana') {
      // a curved banana as the scooter deck, brown tips, little wheels
      [[-.55, .42, .35], [0, .36, 0], [.55, .42, -.35]].forEach(([z, y, rx], i) => { const m = W3.mesh(W3.box(.46, .26, .62), '#FFD23F', 0, y, z, g); m.rotation.x = rx; });
      [[-.85, .55], [.85, .55]].forEach(([z, y]) => W3.mesh(W3.box(.18, .18, .16), '#6B4226', 0, y, z, g));
      W3.mesh(W3.box(.08, .8, .08), '#9AA5AB', 0, .85, .62, g);
      W3.mesh(W3.box(.7, .08, .08), '#1F2933', 0, 1.25, .62, g);
      wheel(0, .7, .2); wheel(0, -.7, .2);
    } else if (id === 'watermelon') {
      // half a watermelon: green outside, red inside with black seeds
      const shell = W3.mesh(new T3.SphereGeometry(.95, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), '#2D9B4E', 0, .95, 0, g); shell.scale.set(1, .6, 1.35);
      W3.mesh(new T3.CylinderGeometry(.9, .9, .06, 18), '#FF4D5E', 0, .94, 0, g).scale.set(1, 1, 1.35);
      W3.mesh(new T3.CylinderGeometry(.97, .97, .08, 18), '#C9F2B8', 0, .92, 0, g).scale.set(1, 1, 1.35);
      for (let i = 0; i < 9; i++) { const a = i * 2.4; W3.mesh(W3.box(.07, .04, .12), '#1F2933', Math.cos(a) * .55, .99, Math.sin(a) * .7, g); }
      [[-.75, .7], [.75, .7], [-.75, -.7], [.75, -.7]].forEach(([x, z]) => wheel(x, z, .28));
      W3.mesh(W3.box(.5, .06, .06), '#1F2933', 0, 1.25, .55, g);
    } else if (id === 'pineapple') {
      // a pineapple kart with leaves sticking up at the back
      W3.mesh(W3.box(1.1, .55, 1.7), '#F2B705', 0, .62, 0, g);
      for (let i = 0; i < 5; i++) for (let k = 0; k < 2; k++) W3.mesh(W3.box(.14, .14, .04), '#C98A00', -.35 + i * .18, .5 + k * .22, .86, g);
      [-.3, 0, .3].forEach((x, i) => { const l = W3.mesh(W3.box(.16, .8, .1), '#2D9B4E', x, 1.2, -.75, g); l.rotation.z = (i - 1) * .4; });
      [[-.65, .6], [.65, .6], [-.65, -.6], [.65, -.6]].forEach(([x, z]) => wheel(x, z, .26));
      W3.mesh(W3.box(.6, .06, .06), '#1F2933', 0, 1.1, .5, g);
    } else if (id === 'carrot') {
      // a flying carrot board with a leafy tail
      const c = W3.mesh(new T3.ConeGeometry(.42, 2.2, 10), '#FF8A1F', 0, .55, .1, g); c.rotation.x = Math.PI / 2;
      for (let i = 0; i < 4; i++) W3.mesh(W3.box(.6 - i * .1, .03, .05), '#D96A00', 0, .78, -.5 + i * .35, g);
      [-.18, 0, .18].forEach((x, i) => { const l = W3.mesh(W3.box(.12, .1, .7), '#52B788', x, .62, -1.2, g); l.rotation.y = (i - 1) * .4; });
      const glow = W3.mesh(new T3.CylinderGeometry(.5, .5, .04, 16), W3.M('#9BE7FF', { emissive: '#4FC3F7', opacity: .6 }), 0, .1, 0, g);
      glow.castShadow = false;
    } else if (id === 'boat') {
      // a coconut on wheels: brown shell, white inside, a little palm leaf flag
      const sh = W3.mesh(new T3.SphereGeometry(.8, 14, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), '#7A4A24', 0, .8, 0, g); sh.scale.set(1, .7, 1.3);
      W3.mesh(new T3.CylinderGeometry(.74, .74, .06, 16), '#FFF8E7', 0, .79, 0, g).scale.set(1, 1, 1.3);
      W3.mesh(W3.box(.06, 1.1, .06), '#6B4226', .4, 1.3, -.6, g);
      const f = W3.mesh(W3.box(.04, .3, .5), '#52B788', .4, 1.7, -.35, g); f.rotation.x = .2;
      [[-.65, .6], [.65, .6], [-.65, -.6], [.65, -.6]].forEach(([x, z]) => wheel(x, z, .24, '#3A2A1E'));
    }
    return g;
  }
  function bikeModel() {
    const g = new T3.Group();
    [.6, -.6].forEach(z => { const w = W3.mesh(new T3.TorusGeometry(.36, .07, 8, 20), '#22262B', 0, .43, z, g); w.rotation.y = Math.PI / 2; });
    W3.mesh(W3.box(.1, .1, 1.1), '#E63946', 0, .62, 0, g);
    const d = W3.mesh(W3.box(.1, .5, .1), '#E63946', 0, .7, -.25, g); d.rotation.x = .3;
    const f = W3.mesh(W3.box(.1, .7, .1), '#E63946', 0, .75, .5, g); f.rotation.x = -.25;
    W3.mesh(W3.box(.7, .08, .08), '#1F2933', 0, 1.1, .58, g);
    W3.mesh(W3.box(.28, .1, .42), '#1F2933', 0, .98, -.3, g);
    W3.mesh(W3.box(.35, .25, .25), '#4D96FF', 0, .95, .75, g);      // a basket in front
    return g;
  }
  function mapTown(t, TH, EDGE, RRf, cross) {
    // the ring road follows the coast; rr(a) is how far it is from the middle at angle a
    const rr = typeof RRf === 'function' ? RRf : () => RRf, edge = typeof EDGE === 'function' ? EDGE : () => EDGE, RR = rr(0);
    const P2 = (a, off) => { const r = rr(a) + (off || 0); return [Math.cos(a) * r, Math.sin(a) * r]; };
    const pts = [];
    for (let d = 0; d <= 360; d += 3) pts.push(P2(d * Math.PI / 180));
    W3.world.add(W3.road(pts, 3.6, null, null, { y: .044 }));
    // a dashed white line between the two lanes
    for (let d = 0; d < 360; d += 3) { const a = d * Math.PI / 180, [x, z] = P2(a), [x2, z2] = P2(a + .01), m = W3.mesh(W3.box(.14, .03, 1.1), '#ffffff', x, .05, z, W3.world); m.rotation.y = Math.atan2(x2 - x, z2 - z); m.castShadow = false; }
    // zebra crossings where the paths cross the ring road
    (cross || [-32]).forEach(d => {
      const a = d * Math.PI / 180, cx = Math.cos(a) * rr(a), cz = Math.sin(a) * rr(a);
      // white bars along the road, side by side across it (Sihat walks over them)
      for (let k = -2; k <= 2; k++) { const s = W3.mesh(W3.box(.4, .04, 2.4), '#ffffff', cx + Math.cos(a) * k * .72, .07, cz + Math.sin(a) * k * .72, W3.world); s.rotation.y = -a; s.castShadow = false; }
    });
    // cars drive around the ring road and stop for people
    // cars, a school bus and a fruit truck drive round the ring road (each has its own engine sound)
    const cars = [['car', '#E63946', .13, 3.2], ['bus', '', .1, 5.4], ['car', '#4D96FF', .14, 3.2], ['truck', '#52B788', .11, 4.2], ['car', '#ffffff', .15, 3.2]].map(([kind, c, v, len], i) => {
      const g = PLACES.vehicle(kind, c); W3.world.add(g);
      return { g, kind, a: i * Math.PI * 2 / 5 + .4, dir: i % 2 ? -1 : 1, v, len, stop: 0, honkT: 3 + i * 2, wait: 0, eng: S.engine ? S.engine(kind) : null };
    });
    // lights on every vehicle: they glow at night, with a soft beam on the road in front
    const NL = { head: new T3.MeshBasicMaterial({ color: '#FFF6C8', transparent: true, opacity: 0 }), tail: new T3.MeshBasicMaterial({ color: '#FF4D4D', transparent: true, opacity: 0 }),
      beam: null };
    {
      // the beam: a soft cone of light on the road, bright near the car and fading out to the far end and the sides
      const bc = document.createElement('canvas'); bc.width = 64; bc.height = 128; const bx = bc.getContext('2d'), im = bx.createImageData(64, 128);
      for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) { const v = y / 127, u = Math.abs(x / 63 * 2 - 1), a = Math.pow(1 - v, 1.6) * Math.max(0, 1 - Math.pow(u, 2.2)) * Math.min(1, v * 6 + .25), i = (y * 64 + x) * 4; im.data[i] = 255; im.data[i + 1] = 244; im.data[i + 2] = 200; im.data[i + 3] = a * 255; }
      bx.putImageData(im, 0, 0); const bt = new T3.CanvasTexture(bc); bt.userData.temp = true;
      NL.beam = new T3.MeshBasicMaterial({ map: bt, transparent: true, opacity: 0, depthWrite: false, blending: T3.AdditiveBlending });
      const L = 5.4, n0 = .55, n1 = 1.7, bg = new T3.BufferGeometry();
      bg.setAttribute('position', new T3.Float32BufferAttribute([-n0, 0, 0, n0, 0, 0, -n1, 0, L, n1, 0, L], 3)); bg.setAttribute('uv', new T3.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2)); bg.setIndex([0, 2, 1, 1, 2, 3]); bg.computeVertexNormals();
      cars.forEach(c => { const bm = new T3.Mesh(bg, NL.beam); bm.position.set(0, .07, c.len / 2 - .05); bm.userData.noBake = true; bm.renderOrder = 2; c.g.add(bm); });
    }
    // boats sail round the sea (never under the Candy Island bridge)
    // seven different boats, each in its own lane; tap one and it answers with its own horn
    const BOAT_INFO = {
      fish: ['fishboat', 'The fishing boat brings fresh fish. Fish gives you protein to grow strong!', 'Bot nelayan membawa ikan segar. Ikan memberi protein untuk membesar!'],
      sail: ['shipbell', 'The sailing boat moves with the wind. No smoke, just clean air!', 'Bot layar bergerak dengan angin. Tiada asap, udara bersih!'],
      long: ['fishboat', 'A longboat carries people up the rivers of Sarawak.', 'Perahu panjang membawa orang ke hulu sungai di Sarawak.'],
      speed: ['speedboat', 'Zoom! On a boat, always wear a life jacket.', 'Laju! Di atas bot, sentiasa pakai jaket keselamatan.'],
      ferry: ['ship', 'The ferry takes families to the islands. Toot toot!', 'Feri membawa keluarga ke pulau. Tut tut!'],
      kayak: ['splash', 'Paddling a kayak makes your arms strong!', 'Mendayung kayak menguatkan tangan anda!'],
      perahu: ['fishboat', 'A perahu is a colourful Malaysian fishing boat.', 'Perahu ialah bot nelayan Malaysia yang berwarna-warni.'] };
    const boats = [['kayak', 9.5, .04, 2.5], ['perahu', 12.5, .045, 5], ['fish', 15.5, .05, 0], ['long', 18.5, .06, 4], ['speed', 22, .085, 3], ['sail', 25.5, .035, 2], ['ferry', 29, .03, 1]].map(([kind, r, w, ph]) => {
      const g = PLACES.boat(kind); W3.world.add(g);
      const B = { g, kind, r, w, ph, hop: 0, eng: S.engine && kind !== 'kayak' && kind !== 'sail' ? S.engine('boat') : null };
      W3.tappable(g, () => {
        const [horn, en, ms] = BOAT_INFO[kind];
        if (S.honk) S.honk(horn, 1, (g.position.x - (heroRef ? heroRef.position.x : 0)) / 14); else S.sfx('boatHorn');
        B.hop = 1; factPop(en, ms, '⛵');
        spark3(V3(g.position.x, 1.5, g.position.z), 12);
      });
      return B;
    });
    let hornT = 8;
    onCleanup(() => { cars.concat(boats).forEach(c => c.eng && c.eng.stop()); });
    // people walk on the outer footpath; tap them for a tip
    const looks = [{ skin: '#F6CFA6', shirt: '#FF8A1F', hair: 'long', hairC: '#1F1A1C', skirt: true, shorts: '#4D96FF' }, { skin: '#8A5530', shirt: '#52B788', hair: 'curly', hairC: '#1B1414' },
      { skin: '#E6B383', shirt: '#9B5DE5', hair: 'tudung', hairC: '#FFD166', skirt: true, shorts: '#2C5364' }, { skin: '#B07445', shirt: '#E63946', hair: 'short', hairC: '#2E211B' },
      { skin: '#F6CFA6', shirt: '#4D96FF', hair: 'pony', hairC: '#5A3A22', skirt: true, shorts: '#E76F51' }, { skin: '#D19560', shirt: '#FFD166', hair: 'buns', hairC: '#1F1A1C' }];
    // each island kid has a name, a voice and feelings: [line, face, first move, feeling emoji, gesture while talking]
    const NPC = [
      { name: 'Mei', lines: [['npc0_a', 'happy', 'wave', '\u{1F604}', 'nod'], ['npc0_b', 'happy', 'jump', '\u{1F929}', 'bounce'], ['npc0_c', 'happy', 'idle', '\u{1F914}', 'tilt']] },
      { name: 'Ravi', lines: [['npc1_a', 'happy', 'jack', '\u{1F606}', 'bounce'], ['npc1_b', 'happy', 'cheer', '\u{1F4AA}', 'nod'], ['npc1_c', 'sad', 'tired', '\u{1F605}', 'tilt']] },
      { name: 'Nurul', lines: [['npc2_a', 'happy', 'wave', '\u{1F60A}', 'nod'], ['npc2_b', 'happy', 'jump', '\u{1F60B}', 'bounce'], ['npc2_c', 'sad', 'worried', '\u{1F623}', 'shake']] },
      { name: 'Arif', lines: [['npc3_a', 'happy', 'jump', '\u{1F632}', 'bounce'], ['npc3_b', 'happy', 'march', '\u{1F6B6}', 'nod'], ['npc3_c', 'sleep', 'stretch', '\u{1F971}', 'tilt']] },
      { name: 'Dayang', lines: [['npc4_a', 'happy', 'wave', '\u{1F3CA}', 'nod'], ['npc4_b', 'happy', 'cheer', '\u{1F42C}', 'bounce'], ['npc4_c', 'happy', 'idle', '\u{1F92B}', 'tilt']] },
      { name: 'Kavitha', lines: [['npc5_a', 'happy', 'wave', '\u{1F35B}', 'nod'], ['npc5_b', 'happy', 'jack', '\u{1F602}', 'bounce'], ['npc5_c', 'happy', 'idle', '\u{1F34C}', 'nod']] }];
    const tb = add(`<div class="npc-talk no-zh" hidden><span class="nt-emo"></span><b class="nt-name"></b><p class="nt-main"></p><p class="nt-tr"></p></div>`);
    const tbEmo = tb.querySelector('.nt-emo'), tbName = tb.querySelector('.nt-name'), tbMain = tb.querySelector('.nt-main'), tbTr = tb.querySelector('.nt-tr');
    let talking = null, talkTok = 0;
    function endTalk(P) {
      if (!P || talking !== P) return;
      talking = null; tb.hidden = true; P.rest = .8; P.gest = null;
      W3.setMood(P.k, 'happy'); act(P.k, 'wave', 800);
    }
    function talkTo(P, i) {
      if (talking && talking !== P) { S.stopVoice(); endTalk(talking); }
      if (talking === P) { S.stopVoice(); endTalk(P); return; }
      const [id, face, move, emo, gest] = NPC[i].lines[P.line++ % 3];
      talking = P; const my = ++talkTok;
      P.rest = 99; P.gest = gest; P.t0 = W3.now();
      act(P.k, move, move === 'idle' ? 0 : 1300);
      W3.setMood(P.k, face === 'happy' ? 'happy' : 'sad');
      // the words appear while the kid speaks
      const LM = state.lang, en = L[id] || '', ms = window.LINES_MS[id] || '', zh = window.LINES_ZH[id] || '';
      const main = LM === 'ms' ? ms : LM === 'zh' ? zh : en, tr = LM === 'all' ? [ms, zh].filter(Boolean).join('<br>') : '';
      tbEmo.textContent = emo; tbName.textContent = NPC[i].name; tbTr.innerHTML = tr; tbTr.hidden = !tr;
      tb.className = 'npc-talk no-zh f-' + face; tb.hidden = false; tb.classList.remove('pop'); void tb.offsetWidth; tb.classList.add('pop');
      const words = main.split(/(\s+)/), zhMode = LM === 'zh', chars = zhMode ? [...main] : words;
      let shown = 0; tbMain.textContent = '';
      const dur = Math.max(1.6, (zhMode ? main.length * .2 : en.split(' ').length * .34));
      const typer = setInterval(() => { if (my !== talkTok) return clearInterval(typer); shown++; tbMain.textContent = chars.slice(0, shown).join(''); if (shown >= chars.length) clearInterval(typer); }, dur * 1000 / chars.length);
      S.say(id, en).then(() => { clearInterval(typer); if (my !== talkTok) return; tbMain.textContent = main; setTimeout(() => { if (my === talkTok) endTalk(P); }, 1400); });
    }
    const people = looks.map((lk, i) => {
      const k = W3.kid('wei', { look: lk, anim: 'run', scale: .95 }); W3.world.add(k);
      k.userData.who = 'npc' + i;                              // so the mouth moves with this kid's own voice
      const P = { k, i, a: (i / looks.length) * Math.PI * 2 + .2, dir: i % 2 ? 1 : -1, v: .05 + (i % 3) * .01, rest: 0, line: Math.floor(Math.random() * 3), greetT: 4 + i * 3, gest: null };
      W3.tappable(k, () => { S.sfx('pop'); talkTo(P, i); });
      return P;
    });
    onCleanup(() => { talkTok++; });
    const PATH = a => rr(a) + 4;
    // night: lanterns along the road and stars in the sky
    if (TH.night) {
      for (let d = 0; d < 360; d += 30) {
        const a = d * Math.PI / 180, x = Math.cos(a) * (rr(a) + 2), z = Math.sin(a) * (rr(a) + 2);
        const g = W3.group(x, 0, z, W3.world);
        W3.mesh(W3.box(.18, 2.6, .18), '#3A3A44', 0, 1.3, 0, g);
        W3.mesh(W3.box(.5, .5, .5), W3.M('#FFE9A8', { emissive: '#FFC24A' }), 0, 2.8, 0, g);
      }
      [[0, 0], [14, 14], [-15, 10], [10, -16], [-12, -14]].forEach(([x, z]) => { const l = new T3.PointLight('#FFD58A', 40, 22, 1.6); l.position.set(x, 4, z); W3.world.add(l); });
      for (let i = 0; i < 140; i++) { const a = Math.random() * 6.28, r = 80 + Math.random() * 120; const st = W3.mesh(W3.box(.5, .5, .5), W3.M('#ffffff', { emissive: '#ffffff' }), Math.cos(a) * r, 25 + Math.random() * 60, Math.sin(a) * r - 40, W3.world); st.castShadow = false; }
      // the cat statue and houses glow at night: paper lanterns over the village
      for (let i = 0; i < 18; i++) { const a = i / 18 * 6.28; const ln = W3.mesh(W3.box(.45, .55, .45), W3.M(['#FF5A5F', '#FFD166'][i % 2], { emissive: ['#a3191e', '#a37a00'][i % 2] }), Math.cos(a) * 7, 4.2 + Math.sin(i) * .3, Math.sin(a) * 7, W3.world); ln.castShadow = false; }
    }
    // beach: umbrellas and a sandcastle
    if (TH.palms) {
      [[-48, 24, '#E63946'], [-40, 37, '#4D96FF'], [31, 44, '#FFD166'], [51, 13, '#52B788']].forEach(([x, z, c]) => {
        const g = W3.group(x, 0, z, W3.world);
        W3.mesh(W3.box(.12, 2.4, .12), '#ffffff', 0, 1.2, 0, g);
        W3.mesh(new T3.ConeGeometry(1.6, .7, 8), c, 0, 2.5, 0, g);
        W3.mesh(W3.box(1.6, .1, .8), '#ffffff', 1.4, .1, .4, g);
      });
      const sc = W3.group(-53, 0, -10, W3.world);
      [[0, 0, 1.6], [0, 1, 1.1], [0, 1.8, .6]].forEach(([x, y, s2]) => W3.mesh(W3.box(s2, .9, s2), '#E2C27A', x, y + .45, 0, sc));
    }
    // a bicycle: ride it to go faster
    let riding = !!state.riding, bike = null, heroRef = null;
    const RD = item('ride', state.avatar.ride);
    const rideImg = W3.snapItem('ride', RD.id, () => rideModel(RD.id));
    const bikeBtn = add(`<button class="btn small bike-btn">${rideImg ? `<img src="${rideImg}" alt="">` : A.art('bicycle')}<span>${RD.en}<small>${RD.ms}</small></span></button>`);
    function setBike(on) {
      riding = on; state.riding = on; save();
      bikeBtn.classList.toggle('on', on); hornBtn.classList.toggle('show', on);
      bikeBtn.querySelector('span').firstChild.textContent = on ? 'Walk' : RD.en;
      if (!heroRef) return;
      const root = heroRef.children[0];
      if (on && !bike) { bike = rideModel(RD.id); bike.scale.setScalar(1 / (heroRef.scale.x || 1)); heroRef.add(bike); }
      if (bike) bike.visible = on;
      if (root) root.position.y = on ? RD.lift : 0;
    }
    const HORN = { bike: 'bell', banana: 'scooter', watermelon: 'car', pineapple: 'car', carrot: 'hover', boat: 'truck' }[RD.id] || 'bell';
    const hornBtn = add(`<button class="horn-btn" aria-label="Horn" title="Horn (H)"><i>${HORN === 'bell' ? '\u{1F514}' : '\u{1F4EF}'}</i><span>${HORN === 'bell' ? 'Ring!' : 'Honk!'}</span></button>`);
    let hornCool = 0;
    function useHorn() {
      if (!riding || hornCool > W3.now()) return; hornCool = W3.now() + .5;
      if (S.honk) S.honk(HORN, 1, 0);
      hornBtn.classList.remove('pop'); void hornBtn.offsetWidth; hornBtn.classList.add('pop');
      if (heroRef) people.forEach(P => { if (Math.hypot(P.k.position.x - heroRef.position.x, P.k.position.z - heroRef.position.z) < 9) { P.rest = 1.6; act(P.k, 'wave', 1500); } });
    }
    hornBtn.onclick = e => { e.stopPropagation(); useHorn(); };
    const hornKey = e => { if ((e.key === 'h' || e.key === 'H') && !e.repeat) useHorn(); };
    document.addEventListener('keydown', hornKey); onCleanup(() => document.removeEventListener('keydown', hornKey));
    bikeBtn.onclick = () => { S.sfx(riding ? 'click' : 'ding'); setBike(!riding); if (riding) { floatText(640, 330, 'Wear a helmet! Ride safely.', 'combo'); if (S.honk) S.honk(HORN, .8, 0); } };
    let warnT = 0;
    return {
      setNight(k) { NL.head.opacity = .25 + k * .75; NL.tail.opacity = .2 + k * .8; NL.beam.opacity = k * .55; },
      riding: () => riding, speed: () => RD.speed,
      attach(hero) { heroRef = hero; setBike(riding); },
      tick(dt, hero) {
        warnT -= dt;
        cars.forEach(c => {
          const lo = c.dir > 0 ? 1.05 : -1.05, lane = rr(c.a) + lo;           // one lane each way, wide enough for two cars
          const [nx, nz] = P2(c.a + c.dir * .09, lo);
          // a car waits if another car is just ahead of it in the same lane
          const ahead = cars.some(o => o !== c && o.dir === c.dir && (() => { let d = (o.a - c.a) * c.dir; d = ((d % 6.2832) + 6.2832) % 6.2832; return d > 0 && d < ((c.len + o.len) / 2 + 2) / rr(c.a); })());
          const dHero = Math.hypot(nx - hero.position.x, nz - hero.position.z), byPerson = people.some(P => Math.hypot(nx - P.k.position.x, nz - P.k.position.z) < 2.4);
          const blocked = ahead || dHero < 3.2 || byPerson;
          c.honkT -= dt; c.wait = blocked ? c.wait + dt : 0;
          // horns: louder when near, from the left or the right of the screen
          const hk = vol => { const cx = Math.cos(c.a) * lane, cz = Math.sin(c.a) * lane; if (S.honk) S.honk(c.kind, vol, (cx - hero.position.x) / 10); else S.sfx('horn'); c.honkT = 9 + Math.random() * 6; };
          if (blocked) {
            c.stop = .6;
            if (dHero < 3.2 && c.honkT <= 0) { hk(1); if (warnT <= 0) { warnT = 6; floatText(640, 300, 'Beep beep! Look left and right before you cross!', 'bad'); } }
            else if ((byPerson || ahead) && c.wait > 1.6 && c.honkT <= 0) hk(1 - dHero / 30);
          } else if (dHero < 10 && c.honkT <= 0 && Math.random() < dt * .25) hk((1 - dHero / 14) * .8);     // a friendly toot as it drives past
          if (c.stop > 0) c.stop -= dt; else c.a += c.dir * c.v * dt * 62 / rr(c.a);
          const [x, z] = P2(c.a, lo), [fx, fz] = P2(c.a + c.dir * .02, lo);
          c.g.position.set(x, onBridge(x, z) ? .55 : 0, z);
          c.g.rotation.y = Math.atan2(fx - x, fz - z);
          if (c.eng) c.eng.set(1 - Math.hypot(x - hero.position.x, z - hero.position.z) / 18, c.stop > 0 ? 0 : 1);
        });
        const tm = W3.now(); hornT -= dt;
        boats.forEach(b => {
          const ph = tm * b.w + b.ph, a = (118 + 85 * Math.sin(ph)) * Math.PI / 180, dir = Math.cos(ph) >= 0 ? 1 : -1;      // between the two island bridges
          const br = q => edge(q) + b.r, x = Math.cos(a) * br(a), z = Math.sin(a) * br(a), a2 = a + dir * .02, x2 = Math.cos(a2) * br(a2), z2 = Math.sin(a2) * br(a2);
          b.hop = Math.max(0, b.hop - dt * 1.4);
          b.g.position.set(x, -.9 + Math.sin(tm * 2 + b.ph) * .08 + Math.sin(b.hop * Math.PI) * .7, z);
          b.g.rotation.y = Math.atan2(x2 - x, z2 - z);
          b.g.userData.body.rotation.z = Math.sin(tm * 1.6 + b.ph) * .06 + Math.sin(b.hop * Math.PI * 3) * .12 * b.hop;
          if (b.g.userData.paddle) b.g.userData.paddle.rotation.z = Math.sin(tm * 3 + b.ph) * .5;
          if (b.g.userData.people) b.g.userData.people.forEach((h, k) => { h.userData.arm.rotation.z = b.hop > 0 || Math.hypot(x - hero.position.x, z - hero.position.z) < 26 ? Math.PI * .8 + Math.sin(tm * 9 + k) * .4 : 0; });
          const d = Math.hypot(x - hero.position.x, z - hero.position.z);
          if (b.eng) b.eng.set(1 - d / 26, Math.abs(Math.cos(ph)));
          if (d < 22 && hornT <= 0) { hornT = 18; S.sfx('boatHorn'); }
        });
        if (talking) {
          const p2 = W3.toScreen(V3(talking.k.position.x, 3.1, talking.k.position.z));
          tb.style.left = Math.max(210, Math.min(1000, p2.x)) + 'px'; tb.style.top = Math.max(250, Math.min(640, p2.y)) + 'px';
          if (Math.hypot(talking.k.position.x - hero.position.x, talking.k.position.z - hero.position.z) > 16) { S.stopVoice(); endTalk(talking); }
        }
        people.forEach(P => {
          P.greetT -= dt;
          // say hi to Sihat when walking past
          if (!P.rest && P.greetT <= 0 && Math.hypot(P.k.position.x - hero.position.x, P.k.position.z - hero.position.z) < 4.5) {
            P.greetT = 25; P.rest = 1.6; act(P.k, 'wave', 1500); W3.setMood(P.k, 'happy');
            float3(P.k, '\u{1F44B} ' + ['Hi!', 'Hello!', 'Hai!', '\u4F60\u597D!'][Math.floor(Math.random() * 4)], 'good', 80);
          }
          if (P.rest > 0) {
            P.rest -= dt;
            const face = Math.atan2(hero.position.x - P.k.position.x, hero.position.z - P.k.position.z);
            let dr = face - P.k.rotation.y; while (dr > Math.PI) dr -= Math.PI * 2; while (dr < -Math.PI) dr += Math.PI * 2;
            P.k.rotation.y += dr * Math.min(1, dt * 6);
            // little gestures while talking: nodding, bouncing, tilting or shaking the head
            const tt = W3.now() - (P.t0 || 0), g = P.gest, mouth = talking === P;
            P.k.userData.extra = g ? {
              hx: g === 'nod' ? Math.sin(tt * 6) * .14 : 0,
              hz: g === 'tilt' ? .18 + Math.sin(tt * 1.8) * .08 : g === 'shake' ? Math.sin(tt * 10) * .16 : 0,
              by: g === 'bounce' ? Math.abs(Math.sin(tt * 7)) * .14 : 0,
              arm: mouth && tt > 1.3 ? .6 + Math.sin(tt * 3.2) * .5 : 0 } : null;     // the hand moves while explaining
            if (P.rest <= 0) { act(P.k, 'run'); P.k.userData.extra = null; }
            return;
          }
          P.a += P.dir * P.v * dt;
          const deg = ((P.a * 180 / Math.PI) % 360 + 360) % 360;
          const x = Math.cos(P.a) * PATH(P.a), z = Math.sin(P.a) * PATH(P.a), a2 = P.a + P.dir * .02;
          P.k.position.set(x, 0, z);
          P.k.rotation.y = Math.atan2(Math.cos(a2) * PATH(a2) - x, Math.sin(a2) * PATH(a2) - z);
          if (P.k.userData.anim !== 'run' && P.k.userData.anim !== 'wave') act(P.k, 'run');
        });
      }
    };
  }

  /* ---------- the island, built from its outline: grass on top, sandy beaches, rocky cliffs into the sea,
     a lake with a path round it, a river with two bridges and a waterfall ---------- */
  function buildIsland(G) {
    const T = T3, N = 240, TAU = Math.PI * 2, world = W3.world;
    let sd = 11; const rnd = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
    const polyGeo = (f, n) => { const sh = new T.Shape(); for (let i = 0; i < n; i++) { const a = i / n * TAU, r = f(a); i ? sh.lineTo(Math.cos(a) * r, -Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, -Math.sin(a) * r); } const g = new T.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); return g; };
    // 1. the grass on top: one flat shape
    const top = new T.Mesh(polyGeo(G.edge, N), W3.ground('grass', 1 / 7)); top.receiveShadow = true; world.add(top);
    // a flat band that follows two outlines, with its picture laid along it
    function strip(fIn, fOut, y, mat, tile, wuv) {
      const pos = [], uv = [], idx = []; let s = 0, px = null, pz = null;
      for (let i = 0; i <= N; i++) {
        const a = i / N * TAU, r1 = fIn(a), r2 = fOut(a), c = Math.cos(a), si = Math.sin(a), mr = (r1 + r2) / 2;
        if (px !== null) s += Math.hypot(c * mr - px, si * mr - pz); px = c * mr; pz = si * mr;
        pos.push(c * r1, y, si * r1, c * r2, y, si * r2);
        if (wuv) uv.push(c * r1 / tile, si * r1 / tile, c * r2 / tile, si * r2 / tile); else uv.push(s / tile, r1 / tile, s / tile, r2 / tile);
        if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); }
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      const m = new T.Mesh(g, mat); m.receiveShadow = true; world.add(m); return m;
    }
    // a band along a line of points (the river)
    function ribbon(pts, w, y, mat, tile) {
      const pos = [], uv = [], idx = []; let s = 0;
      pts.forEach(([x, z], i) => {
        const [x0, z0] = pts[Math.max(0, i - 1)], [x1, z1] = pts[Math.min(pts.length - 1, i + 1)]; let tx = x1 - x0, tz = z1 - z0; const L = Math.hypot(tx, tz) || 1; tx /= L; tz /= L;
        if (i) s += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]);
        pos.push(x - tz * w / 2, y, z + tx * w / 2, x + tz * w / 2, y, z - tx * w / 2); uv.push(0, s / tile, w / tile, s / tile);
        if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); }
      });
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      const m = new T.Mesh(g, mat); m.receiveShadow = true; world.add(m); return m;
    }
    // 2. sandy beaches on top, where the coast is a beach
    strip(a => G.edge(a) - 6 * G.beachW(a), a => G.edge(a) + .02, .02, W3.ground('sand', 1), 6);
    strip(a => G.edge(a) - 1.3 * G.beachW(a), a => G.edge(a) + .02, .024, W3.ground('wetsand', 1), 6);
    // 3. the sides: rocky cliffs down into the sea, or a gentle sandy slope on the beaches
    const LAY = [[0, 0, '#5FA845', 0, 0, '#F2DDA4'], [-.35, .25, '#8B6B4A', -.3, 1.6, '#E8CF94'], [-1, .55, '#7D7393', -.95, 3.4, '#D9BF86'], [-1.9, .85, '#655D7E', -1.6, 5.2, '#C9A86A'], [-3.6, 1.1, '#4E4866', -2.6, 6.5, '#B89A62']];
    const grid = [];
    for (let i = 0; i <= N; i++) {
      if (i === N) { grid.push(grid[0]); break; }
      const a = i / N * TAU, w = G.beachW(a), E = G.edge(a), c = Math.cos(a), s = Math.sin(a);
      grid.push(LAY.map(([y1, o1, c1, y2, o2, c2], j) => {
        const jo = j >= 2 ? (rnd() - .5) * .8 * (1 - w) : 0, jy = j >= 2 ? (rnd() - .5) * .3 * (1 - w) : 0;
        const o = o1 + (o2 - o1) * w + jo, y = y1 + (y2 - y1) * w + jy;
        return { x: c * (E + o), y, z: s * (E + o), col: new T.Color(c1).lerp(new T.Color(c2), w) };
      }));
    }
    const pos = [], col = [], push = v => { pos.push(v.x, v.y, v.z); col.push(v.col.r, v.col.g, v.col.b); };
    for (let i = 0; i < N; i++) for (let j = 0; j < LAY.length - 1; j++) { const A = grid[i][j], B = grid[i + 1][j], C = grid[i][j + 1], D = grid[i + 1][j + 1]; push(A); push(B); push(C); push(C); push(B); push(D); }
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); sg.setAttribute('color', new T.Float32BufferAttribute(col, 3)); sg.computeVertexNormals();
    const side = new T.Mesh(sg, new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .95 })); side.receiveShadow = true; world.add(side);
    // rocks in the water under the cliffs
    const rg = new T.DodecahedronGeometry(1, 0);
    for (let d = 0; d < 360; d += 4) {
      const a = (d + rnd() * 3) * Math.PI / 180; if (G.beachW(a) > .15 || G.nearBridge(a)) continue;
      const r = G.edge(a) + .9 + rnd() * 1.6, sc = .45 + rnd() * .9;
      const rk = W3.mesh(rg, ['#7D7393', '#6B6485', '#8A83A0'][d % 3], Math.cos(a) * r, -1.3 + sc * .35, Math.sin(a) * r, world); rk.scale.setScalar(sc); rk.rotation.set(rnd() * 3, rnd() * 3, 0); rk.castShadow = false;
    }
    // 4. light shallow water and white foam where the sea meets the island
    strip(a => G.shore(a) + .2, a => G.shore(a) + 7.5, -1.26, new T.MeshBasicMaterial({ color: '#7FE3EC', transparent: true, opacity: .45, depthWrite: false }), 6);
    const foamM = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .7, depthWrite: false });
    const foam = strip(a => G.shore(a) - .35, a => G.shore(a) + .9, -1.24, foamM, 6);
    // white waves that roll in onto the sandy beaches and wash back out
    const waveU = { uT: { value: 0 } };
    {
      const pos = [], fa = [], idx = [];
      for (let i = 0; i <= N; i++) {
        const a = i / N * TAU, w = G.beachW(a), c = Math.cos(a), si = Math.sin(a), r0 = G.shore(a) - .6, r1 = G.shore(a) + 9;
        for (let j = 0; j <= 6; j++) { const q = j / 6, r = r0 + (r1 - r0) * q; pos.push(c * r, -1.225, si * r); fa.push(q, w); }
        if (i) { const C = 7, a0 = (i - 1) * C, a1 = i * C; for (let j = 0; j < 6; j++) idx.push(a0 + j, a1 + j, a0 + j + 1, a0 + j + 1, a1 + j, a1 + j + 1); }
      }
      const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); wg.setAttribute('aF', new T.Float32BufferAttribute(fa, 2)); wg.setAttribute('normal', new T.Float32BufferAttribute(pos.map((v, i) => i % 3 === 1 ? 1 : 0), 3)); wg.setIndex(idx);
      const wm = new T.MeshLambertMaterial({ color: '#ffffff', transparent: true, depthWrite: false });
      wm.onBeforeCompile = sh => {
        sh.uniforms.uT = waveU.uT;
        sh.vertexShader = 'attribute vec2 aF;\nvarying vec2 vF;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vF = aF;');
        sh.fragmentShader = 'uniform float uT;\nvarying vec2 vF;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
          float wa = 0.0;
          for (int k = 0; k < 3; k++) {
            float ph = fract(uT * .085 + float(k) / 3.0), at = 1.0 - ph;
            float band = smoothstep(.06 + ph * .05, 0.0, abs(vF.x - at)) * smoothstep(0.0, .3, ph) * (1.0 - smoothstep(.88, 1.0, ph));
            wa = max(wa, band * (.55 + .45 * ph));
          }
          diffuseColor.a *= wa * vF.y * .9;`);
      };
      wm.customProgramCacheKey = () => 'beachwaves1';
      const wv = new T.Mesh(wg, wm); wv.userData.noBake = true; world.add(wv);
    }
    // 5. the lake: deeper blue in the middle, moving ripples, a sandy edge and a paved path round it with lamps
    const rc = document.createElement('canvas'); rc.width = rc.height = 128; const rx = rc.getContext('2d');
    rx.strokeStyle = 'rgba(255,255,255,.7)'; rx.lineCap = 'round';
    for (let i = 0; i < 26; i++) { const x0 = rnd() * 128, y0 = rnd() * 128, w = 8 + rnd() * 14; rx.lineWidth = 1.4 + rnd() * 1.6; for (const ox of [-128, 0, 128]) for (const oy of [-128, 0, 128]) { rx.beginPath(); rx.moveTo(x0 + ox - w / 2, y0 + oy); rx.quadraticCurveTo(x0 + ox, y0 + oy - 4, x0 + ox + w / 2, y0 + oy); rx.stroke(); } }
    const ripT = new T.CanvasTexture(rc); ripT.wrapS = ripT.wrapT = T.RepeatWrapping; ripT.userData.temp = true;
    const water = c2 => new T.MeshStandardMaterial({ color: c2, roughness: .2, metalness: .1, emissive: new T.Color(c2).multiplyScalar(.18) });
    const lake = new T.Mesh(polyGeo(G.lake, 160), W3.waveMat({ c0: '#1A6AA3', c1: '#62D0EC', r0: 1.5, r1: 12.5, amp: 0, scale: 2.4, norm: .85, foam: .1, glow: .15 })); lake.position.y = .012; lake.receiveShadow = true; world.add(lake);
    const lt = ripT.clone(); lt.needsUpdate = true; lt.repeat.set(1 / 7, 1 / 7);
    const lrip = new T.Mesh(polyGeo(G.lake, 120), new T.MeshBasicMaterial({ map: lt, transparent: true, opacity: .2, depthWrite: false })); lrip.position.y = .017; world.add(lrip);
    // the shore: a light sandy edge, a ring of smooth pebbles, then grass
    strip(a => G.lake(a) - .7, a => G.lake(a) + .25, .019, new T.MeshBasicMaterial({ color: '#BDEFF7', transparent: true, opacity: .55, depthWrite: false }), 5);
    strip(a => G.lake(a) - .05, a => G.lake(a) + 1.3, .02, W3.ground('sand', 1), 5);
    {
      const pg = new T.DodecahedronGeometry(.22, 0), n = 190, pm = new T.InstancedMesh(pg, new T.MeshStandardMaterial({ color: '#ffffff', roughness: .8, flatShading: true }), n);
      const mx = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), sc = new T.Vector3(), ps = new T.Vector3(), cc = new T.Color();
      for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd() * .02, r = G.lake(a) + 1.05 + (rnd() - .5) * .35, k = .7 + rnd() * .7; ps.set(Math.cos(a) * r, .06, Math.sin(a) * r); q.setFromEuler(e.set(rnd() * 3, rnd() * 3, rnd() * 3)); sc.set(k * 1.3, k * .6, k); mx.compose(ps, q, sc); pm.setMatrixAt(i, mx); pm.setColorAt(i, cc.set(['#D9D2C3', '#BFB8AA', '#E8E2D4', '#A8A196'][i % 4])); }
      pm.receiveShadow = true; world.add(pm);
      // reeds and cattails in clumps at the water's edge (not where paths or the river meet the lake)
      const rg = new T.BoxGeometry(.06, 1, .06); rg.translate(0, .5, 0); const tg = new T.CylinderGeometry(.07, .07, .3, 6);
      const clumps = []; for (let d = 8; d < 360; d += 23) { const a = d * Math.PI / 180; if (G.spokeNear(a, 9) || Math.abs(((d - G.riverDeg + 540) % 360) - 180) < 14) continue; clumps.push(a); }
      const nr = clumps.length * 9, reeds = new T.InstancedMesh(rg, new T.MeshStandardMaterial({ color: '#ffffff', roughness: .8 }), nr), tops = new T.InstancedMesh(tg, new T.MeshStandardMaterial({ color: '#6B4226', roughness: .9 }), nr);
      let ri = 0;
      clumps.forEach(a => { for (let k = 0; k < 9; k++) { const aa = a + (rnd() - .5) * .09, r = G.lake(aa) - .2 + rnd() * .6, h = .7 + rnd() * .8, x = Math.cos(aa) * r, z = Math.sin(aa) * r;
        q.setFromEuler(e.set((rnd() - .5) * .3, rnd() * 3, (rnd() - .5) * .3)); sc.set(1, h, 1); ps.set(x, 0, z); mx.compose(ps, q, sc); reeds.setMatrixAt(ri, mx); reeds.setColorAt(ri, cc.set(['#4F9A3B', '#6DB94F', '#3E8E41'][k % 3]));
        sc.set(1, 1, 1); ps.set(x, h * .97, z); mx.compose(ps, q, sc); tops.setMatrixAt(ri, mx); ri++; } });
      world.add(reeds, tops);
    }
    strip(a => G.prom(a) - 1.1, a => G.prom(a) + 1.1, .03, W3.ground('paver', 1), 2, true);      // stones laid in world space, so the paths join it smoothly
    for (let d = 15; d < 360; d += 30) { const a = d * Math.PI / 180; if (G.spokeNear(a, 7) || Math.abs(((d - G.riverDeg + 540) % 360) - 180) < 12) continue; const r = G.prom(a) + 1.7; W3.world.add(W3.lamp(Math.cos(a) * r, Math.sin(a) * r)); }
    // lily pads and a fountain in the middle of the lake
    for (let i = 0; i < 9; i++) { const a = i * 2.1 + .4, r = G.lake(a) - 1.6 - rnd() * 2.2; const lp = W3.mesh(new T.CylinderGeometry(.55 + rnd() * .3, .55, .04, 14, 1, false, 0, 5.6), '#3E9B4F', Math.cos(a) * r, .04, Math.sin(a) * r, world); lp.rotation.y = rnd() * 6; lp.castShadow = false; if (i % 3 === 0) W3.mesh(new T.SphereGeometry(.16, 8, 6), '#FF8FC8', Math.cos(a) * r + .15, .14, Math.sin(a) * r, world); }
    // the fountain: a stone basin, a pillar with two bowls, water arcing down and a jet in the middle
    const FNT = new T.Group(); world.add(FNT); FNT.userData.noBake = false;
    const stone = W3.M('#E4DDCF'), stone2 = W3.M('#CFC6B4');
    W3.mesh(new T.CylinderGeometry(2.3, 2.45, .55, 8), stone2, 0, .15, 0, FNT);
    W3.mesh(new T.CylinderGeometry(2.42, 2.42, .12, 8), stone, 0, .45, 0, FNT);
    const pool = W3.mesh(new T.CylinderGeometry(2.05, 2.05, .05, 24), W3.waveMat({ c0: '#7FE0F4', c1: '#3BA7D8', r0: 0, r1: 2, amp: 0, scale: 6, norm: 1, foam: .2, glow: .25 }), 0, .42, 0, FNT); pool.castShadow = false;
    W3.mesh(new T.CylinderGeometry(.32, .42, 1.6, 10), stone, 0, 1.15, 0, FNT);
    W3.mesh(new T.CylinderGeometry(1.15, .35, .32, 14), stone, 0, 1.95, 0, FNT);
    W3.mesh(new T.CylinderGeometry(1.0, 1.0, .05, 14), W3.M('#9FE4F5', { opacity: .9 }), 0, 2.1, 0, FNT).castShadow = false;
    W3.mesh(new T.CylinderGeometry(.16, .22, .7, 8), stone, 0, 2.4, 0, FNT);
    W3.mesh(new T.CylinderGeometry(.55, .18, .2, 12), stone, 0, 2.8, 0, FNT);
    const jet = W3.mesh(new T.CylinderGeometry(.05, .13, 1, 8), W3.M('#E6F8FF', { opacity: .7 }), 0, 3.3, 0, world); jet.castShadow = false;
    // drops: arcs from the top bowl and the middle bowl, and spray at the top of the jet (one draw for all of them)
    const dc = document.createElement('canvas'); dc.width = dc.height = 32; { const x = dc.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.45, 'rgba(225,246,255,.85)'); gr.addColorStop(1, 'rgba(200,240,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); }
    const dTex = new T.CanvasTexture(dc); dTex.userData.temp = true;
    const ND = 150, dPos = new Float32Array(ND * 3), dGeo = new T.BufferGeometry(); dGeo.setAttribute('position', new T.BufferAttribute(dPos, 3));
    const drops = new T.Points(dGeo, new T.PointsMaterial({ size: .22, map: dTex, transparent: true, depthWrite: false, color: '#ffffff' })); drops.frustumCulled = false; world.add(drops);
    const dInfo = []; for (let i = 0; i < ND; i++) dInfo.push({ kind: i < 64 ? 0 : i < 112 ? 1 : 2, a: rnd() * TAU, ph: rnd() });
    // little rings spreading where the water lands
    const rings = [0, 1, 2].map(i => { const rm = new T.Mesh(new T.RingGeometry(.8, .9, 32), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .5, depthWrite: false })); rm.rotation.x = -Math.PI / 2; rm.position.y = .47; world.add(rm); return rm; });
    const fountainTick = tm => {
      jet.scale.y = 1 + Math.sin(tm * 3) * .25; jet.position.y = 2.9 + jet.scale.y * .5;
      const top = 2.9 + jet.scale.y;
      dInfo.forEach((d, i) => {
        const q = (tm * (d.kind === 2 ? .9 : .55) + d.ph) % 1;
        let x, y, z;
        if (d.kind === 0) { const r = .55 + q * .9; x = Math.cos(d.a) * r; z = Math.sin(d.a) * r; y = 2.85 + Math.sin(q * Math.PI * .5) * .15 - q * q * .9; }           // top bowl -> middle bowl
        else if (d.kind === 1) { const r = 1.15 + q * .85; x = Math.cos(d.a) * r; z = Math.sin(d.a) * r; y = 2.0 + .1 * Math.sin(q * Math.PI) - q * q * 1.55; }       // middle bowl -> pool
        else { const r = q * .75; x = Math.cos(d.a) * r; z = Math.sin(d.a) * r; y = top + Math.sin(q * Math.PI) * .35 - q * .6; }                                     // spray from the jet
        dPos[i * 3] = x; dPos[i * 3 + 1] = y; dPos[i * 3 + 2] = z;
      });
      dGeo.attributes.position.needsUpdate = true;
      rings.forEach((rm, i) => { const q = (tm * .5 + i / 3) % 1, k = .9 + q * 1.3; rm.scale.set(k, k, 1); rm.material.opacity = .5 * (1 - q); });
    };
    // 6. the river: sandy banks, flowing water, bridges with railings, and a waterfall where it falls into the sea
    const RV = G.river.pts;
    const outL = (m2) => RV.filter(p2 => Math.hypot(p2[0], p2[1]) > G.lake(Math.atan2(p2[1], p2[0])) + m2);
    ribbon(outL(1.1), G.river.w + 2, .016, W3.ground('sand', 1), 5);
    const rvT = ripT.clone(); rvT.needsUpdate = true; rvT.repeat.set(1, 1);
    const rw = ribbon(outL(-.6), G.river.w, .022, W3.waveMat({ c0: '#62D0EC', c1: '#3FA9DA', r0: 14, r1: 40, amp: 0, scale: 2.6, norm: .9, foam: .15, glow: .15 }), 4);
    const rvr = ribbon(outL(.2), G.river.w, .025, new T.MeshBasicMaterial({ map: rvT, transparent: true, opacity: .35, depthWrite: false }), 4);
    // stones along the river banks
    for (let i = 3; i < RV.length - 2; i += 3) { const [x, z] = RV[i], [x2, z2] = RV[i + 1], l = Math.hypot(x2 - x, z2 - z) || 1, nx = -(z2 - z) / l, nz = (x2 - x) / l; [-1, 1].forEach(sd => { if (rnd() < .45) return; const o2 = G.river.w / 2 + .55 + rnd() * .5; const st = W3.mesh(rg, ['#A8A29E', '#8E8A84', '#BDB6AA'][i % 3], x + nx * o2 * sd, .05, z + nz * o2 * sd, world); st.scale.set(.3 + rnd() * .2, .18, .25 + rnd() * .2); st.rotation.y = rnd() * 3; }); }
    const rail = (r, len, c, h) => { const a = G.river.a, at = G.river.at(r), tx = -Math.sin(a), tz = Math.cos(a); const g = W3.group(at[0], 0, at[1], world); g.rotation.y = Math.atan2(tx, tz);
      W3.mesh(W3.box(.14, .14, len), c, 0, h, 0, g); for (let k = 0; k < 5; k++) W3.mesh(W3.box(.14, h, .14), c, 0, h / 2, -len / 2 + k * len / 4, g); return g; };
    { const pr = G.prom(G.river.a); [-1.2, 1.2].forEach(o => rail(pr + o, G.river.w + 1.8, '#8B5A2B', .7));
      const ra = G.rr(G.river.a), mid = ra + 1.4, at = G.river.at(mid), a = G.river.a;
      const deck = W3.mesh(W3.box(8.2, .08, G.river.w + 2.6), W3.ground('paver', 1), at[0], .04, at[1], world); deck.rotation.y = -a; deck.castShadow = false;
      [ra - 2.5, ra + 5.3].forEach(r => rail(r, G.river.w + 2.4, '#D9D2C3', .6)); }
    const M0 = RV[RV.length - 1], ua = G.river.a, ux = Math.cos(ua), uz = Math.sin(ua), E0 = G.edge(ua);
    const wfT = ripT.clone(); wfT.needsUpdate = true; wfT.repeat.set(1, .6);
    const wfg = new T.BufferGeometry(), hw = G.river.w / 2, tx = -uz, tz = ux;
    const top2 = [ux * E0, uz * E0], bot = [ux * (E0 + 1.1), uz * (E0 + 1.1)];
    wfg.setAttribute('position', new T.Float32BufferAttribute([top2[0] - tx * hw, .03, top2[1] - tz * hw, top2[0] + tx * hw, .03, top2[1] + tz * hw, bot[0] - tx * hw, -1.3, bot[1] - tz * hw, bot[0] + tx * hw, -1.3, bot[1] + tz * hw], 3));
    wfg.setAttribute('uv', new T.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2)); wfg.setIndex([0, 2, 1, 1, 2, 3]); wfg.computeVertexNormals();
    const wf = new T.Mesh(wfg, new T.MeshBasicMaterial({ color: '#D4F1FF', map: wfT, transparent: true, opacity: .92, side: T.DoubleSide, depthWrite: false })); world.add(wf);
    const puffs = []; for (let i = 0; i < 7; i++) { const p2 = W3.mesh(new T.SphereGeometry(.4, 8, 6), W3.M('#ffffff', { opacity: .75 }), 0, 0, 0, world); p2.castShadow = false; puffs.push(p2); }
    W3.onTick((dt, tm) => {
      foamM.opacity = .45 + Math.sin(tm * 1.3) * .25; const k = 1 + Math.sin(tm * 1.3) * .005; foam.scale.set(k, 1, k); waveU.uT.value = tm;
      lt.offset.x += dt * .012; lt.offset.y += dt * .006; rvT.offset.y -= dt * .5; wfT.offset.y += dt * 1.4;
      fountainTick(tm);
      puffs.forEach((p2, i) => { const q = (tm * .7 + i / 7) % 1; p2.position.set(bot[0] + tx * (i / 6 - .5) * G.river.w + ux * q * 1.2, -1.25 + q * .6, bot[1] + tz * (i / 6 - .5) * G.river.w + uz * q * 1.2); p2.scale.setScalar(.6 + q * .9); p2.material.opacity = .8 * (1 - q); });
    });
    return { M0 };
  }

  SCENES.map = function (t) {
    // ---- the island's shape: a real coastline (not a circle), a lake in the middle, a ring road that follows the coast, a river ----
    const RAD = Math.PI / 180;
    const periodic = ctrl => { const n = ctrl.length; return a => { const t2 = (((a / (Math.PI * 2)) % 1) + 1) % 1 * n, i = Math.floor(t2), f = t2 - i; const p0 = ctrl[(i + n - 1) % n], p1 = ctrl[i % n], p2 = ctrl[(i + 1) % n], p3 = ctrl[(i + 2) % n]; return .5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f * f * f); }; };
    const BASE = periodic([92, 86, 78, 74, 80, 88, 92, 84, 80, 78, 86, 94]);      // the island's rough size, every 30 degrees from the east round through the south
    const BUMP = periodic([2, 3, 7, 5, 0, -3, 0, 4, 7, 4, 1, -3, 0, 2, -1, 3, 7, 4]);   // headlands and bays, every 20 degrees
    const EDGE = a => BASE(a) + BUMP(a);                                            // the coast
    const LAKE = periodic([14, 11, 10, 12, 15, 17, 13, 12]);                       // the lake in the middle
    const angOf = (x, z) => Math.atan2(z, x), edgeAt = (x, z) => EDGE(angOf(x, z)), lakeAt = (x, z) => LAKE(angOf(x, z));
    const PROM = a => LAKE(a) + 3;                // the path round the lake
    const RRf = a => BASE(a) - 30;                // the ring road (smoother than the coast)
    const R = 94, RR = 60;                        // rough sizes, for the few things that only need one number
    const sstep = (e0, e1, x) => { const k = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return k * k * (3 - 2 * k); };
    const ISLE_DEGS = [218, 15];               // where the two small islands are: a little beach on the coast there, for the sand path
    const beachW = a => { const d = ((a / RAD) % 360 + 360) % 360; return Math.max(sstep(22, 34, d) * (1 - sstep(114, 126, d)), ...ISLE_DEGS.map(x => 1 - sstep(5, 11, Math.abs(((d - x + 540) % 360) - 180)))); };     // sandy beach in the south-east (and at the sand paths), rocky cliffs elsewhere
    const shoreOff = a => EDGE(a) + .65 + 3.7 * beachW(a);
    const TH = THEMES.sarawak;                 // one world for everyone: Healthy Hero Island
    W3.reset(Object.assign({ cam: [0, 112, 104], look: [0, 0, 0], fogNear: 100, fogFar: 300, shadowSize: 42, sunFollow: true, sunPos: [16, 34, 14] }, TH.reset));
    // three nature zones outside the ring road: mountains in the north, the rainforest in the west, the beach in the south
    const ZONE = { hill: { a: 275 }, forest: { a: 196 }, beach: { a: 105 } };
    ZONE.hill.r = EDGE(275 * RAD) - 12.5; ZONE.forest.r = EDGE(196 * RAD) - 15; ZONE.beach.r = EDGE(105 * RAD) - 5;
    Object.values(ZONE).forEach(zn => { zn.x = Math.cos(zn.a * Math.PI / 180) * zn.r; zn.z = Math.sin(zn.a * Math.PI / 180) * zn.r; });
    const VIEW = { yaw: 0 };                       // which way the camera looks (turned with the buttons, Q / E or two fingers)
    // the town square sits on the south shore of the lake
    const TS = { x: Math.cos(105 * RAD) * 22, z: Math.sin(105 * RAD) * 22 };
    // rocky mountains with snowy tops along the north coast, on both sides of Hero Hill
    const MOUNTS = [[245, 9, 7, 13], [258, 5.5, 4.5, 8], [292, 5.5, 4.5, 8.5], [306, 9.5, 7, 12]].map(([d, back, r, h]) => { const a = d * RAD, rr = EDGE(a) - back; return { x: Math.cos(a) * rr, z: Math.sin(a) * rr, r, h }; });
    const inMount = (x, z, m) => MOUNTS.some(M2 => Math.hypot(x - M2.x, z - M2.z) < M2.r + (m || 0));
    // a path from the town square down to the beach
    const BPU = [Math.cos(105 * RAD), Math.sin(105 * RAD)];
    const onBeachPath = (x, z, m) => { const t2 = x * BPU[0] + z * BPU[1]; return t2 > 27 && t2 < ZONE.beach.r - 4 && Math.abs(x * BPU[1] - z * BPU[0]) < m; };
    // the river: from the lake to the north-east coast, where it falls into the sea
    const RIVER = { a: 322 * RAD, deg: 322, w: 3.6, pts: [] };
    { const ra = RIVER.a, rux = Math.cos(ra), ruz = Math.sin(ra), r0 = LAKE(ra) - 2, r1 = EDGE(ra) + .2;
      for (let i = 0; i <= 44; i++) { const q = i / 44, r = r0 + (r1 - r0) * q, wig = Math.sin(q * Math.PI * 2.4) * 1.6 * Math.min(1, q * 4) * Math.min(1, (1 - q) * 6); RIVER.pts.push([rux * r - ruz * wig, ruz * r + rux * wig]); }
      RIVER.at = r => { let best = RIVER.pts[0], bd = 1e9; RIVER.pts.forEach(p2 => { const d = Math.abs(Math.hypot(p2[0], p2[1]) - r); if (d < bd) { bd = d; best = p2; } }); return best; };
      RIVER.bridges = [[PROM(ra) - 1.15, PROM(ra) + 1.15], [RRf(ra) - 2.4, RRf(ra) + 5.2]]; }
    const onRiverBridge = r => RIVER.bridges.some(([a0, a1]) => r > a0 && r < a1);
    // how far a point is from the river (and the way out of it)
    const riverNear = (x, z) => {
      let bd = 1e9, bx = 0, bz = 0;
      for (let i = 0; i < RIVER.pts.length - 1; i++) {
        const [x1, z1] = RIVER.pts[i], [x2, z2] = RIVER.pts[i + 1], dx = x2 - x1, dz = z2 - z1, L2 = dx * dx + dz * dz || 1;
        const q = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / L2)), px = x1 + dx * q, pz = z1 + dz * q, d = Math.hypot(x - px, z - pz);
        if (d < bd) { bd = d; bx = px; bz = pz; }
      }
      return { d: bd, x: bx, z: bz };
    };
    MAPG = { wet: (x, z, m) => Math.hypot(x, z) < lakeAt(x, z) + m || riverNear(x, z).d < RIVER.w / 2 + m, land: (x, z, m) => Math.hypot(x, z) < edgeAt(x, z) - m };
    onCleanup(() => { MAPG = null; });
    // story stops on the inner ring, game places on the outer ring
    const at = (deg, r) => [Math.round(Math.cos(deg * Math.PI / 180) * r * 10) / 10, Math.round(Math.sin(deg * Math.PI / 180) * r * 10) / 10];
    // small islands in the sea, each with a long bridge: Candy Island (the boss) and Turtle Island (beach volleyball)
    const mkIsle = (deg, gap, r) => {
      const ux = Math.cos(deg * Math.PI / 180), uz = Math.sin(deg * Math.PI / 180), Rm = EDGE(deg * RAD), d = Rm + gap, E = d - r;
      const I = { deg, d, r, ux, uz, E, Rm, x: ux * d, z: uz * d };
      I.t = p => p.x * ux + p.z * uz; I.perp = p => Math.abs(p.x * uz - p.z * ux);
      // a sand path (like the sand you can walk on at low tide): wide where it meets the land, narrow in the middle, just above the sea
      I.t0 = Rm - 1.5; I.tA = Rm + .3; I.t1 = E + .3;
      I.halfW = t => { const q = Math.max(0, Math.min(1, (t - I.t0) / (I.t1 - I.t0))); return 2.7 + 2.5 * Math.pow(1 - Math.sin(Math.PI * q), 1.6); };
      I.yAt = t => { if (t < I.tA) return -.02; const q = Math.max(0, Math.min(1, (t - I.tA) / (I.t1 - I.tA))); return -.02 - .36 * Math.pow(Math.sin(Math.PI * q), .9); };
      I.onStrip = p => I.t(p) > Rm - 3 && I.t(p) < E + 2.2 && I.perp(p) < Math.max(1, I.halfW(I.t(p)) - .7);
      I.onIsle = p => Math.hypot(p.x - I.x, p.z - I.z) < r - .6;
      I.onDeck = p => I.t(p) > I.t0 && I.t(p) < I.t1 && I.perp(p) < I.halfW(I.t(p)) + .3;
      I.WP_A = V3(ux * (Rm - 2.2), 0, uz * (Rm - 2.2)); I.WP_B = V3(ux * (E + 1.4), 0, uz * (E + 1.4));
      return I;
    };
    const ISLES = [mkIsle(218, 17, 7.5), mkIsle(15, 20, 10)];          // Candy Island in the north-west, Turtle Island in the east
    const CI_DEG = 218, CI_D = ISLES[0].d, CI_R = 7.5, CI_E = CI_D - CI_R;
    const cux = Math.cos(CI_DEG * Math.PI / 180), cuz = Math.sin(CI_DEG * Math.PI / 180);
    const CI = { x: cux * CI_D, z: cuz * CI_D }, TI = ISLES[1];
    const onStrip = p => ISLES.some(I => I.onStrip(p));
    const onIsle = p => ISLES.some(I => I.onIsle(p));
    const onMain = p => Math.hypot(p.x, p.z) < edgeAt(p.x, p.z) - 1.2;
    const onDeck = p => ISLES.some(I => I.onDeck(p));
    const onAnyRoad = p => ISLES.some(I => I.t(p) > 0 && I.perp(p) < 2.2);
    // two hawker stalls beside the town square
    const STALLS = [[9, 0], [-9, 0]].map(([dx, dz]) => ({ x: TS.x + dx, z: TS.z + dz }));
    const OBST = STALLS.map(st => ({ x: st.x, z: st.z, r: 1.9 }));
    OBST.push({ x: TS.x, z: TS.z, r: 1.9 });                                  // the cat statue
    const FC = { x: Math.cos(92 * RAD) * 36.5, z: Math.sin(92 * RAD) * 36.5 };      // the festival centrepiece (kept free of trees)
    if (fest()) OBST.push({ x: FC.x, z: FC.z, r: 3.8 });
    const FADERS = [];       // trees that turn see-through when they stand between the camera and Sihat
    // districts: an oval of coloured ground along the island (tangent half-width rx, radial half-width ry) with its places inside
    const DISTRICTS = [
      { a: 160, r: 79, rx: 19, ry: 12, col: '#EADDC0', edge: '#C9A86A', en: 'Market Town', ms: 'Pekan Pasar', sign: '#B5523B', gk: 'brick', tile: 4, members: { food: [-9, 1], arcade: [9, 1] } },
      { a: 341, r: 81.5, rx: 19, ry: 10.5, col: '#DCE6EA', edge: '#9DB4C0', en: 'School Zone', ms: 'Kawasan Sekolah', sign: '#3D5A80', gk: 'tiles', tile: 6, members: { sugar: [-9.5, .3], lunch: [9.5, .3] } },
      { a: 290, r: 35, rx: 15.5, ry: 13, col: '#C9E7A9', edge: '#7FB069', en: 'Sports Zone', ms: 'Kawasan Sukan', sign: '#2D9B4E', gk: 'turf', tile: 9, members: { runner: [0, 0] } },
      { a: 50, r: 67.5, rx: 19, ry: 10, col: '#EBDDBF', edge: '#B08D57', en: 'Kampung', ms: 'Kampung', sign: '#8B5A2B', gk: 'dirt', tile: 6, members: { home: [-8, .3], plate: [10.5, .3] } }];
    DISTRICTS.forEach(D => {
      const a = D.a * RAD; D.ux = Math.cos(a); D.uz = Math.sin(a); D.tx = -D.uz; D.tz = D.ux;
      D.x = D.ux * D.r; D.z = D.uz * D.r; D.rad = Math.max(D.rx, D.ry);
      D.at = (u, v) => [D.x + D.tx * u + D.ux * v, D.z + D.tz * u + D.uz * v];
      D.uv = (x, z) => [(x - D.x) * D.tx + (z - D.z) * D.tz, (x - D.x) * D.ux + (z - D.z) * D.uz];
      D.inside = (x, z, m) => { const [u, v] = D.uv(x, z); m = m || 0; return (u / (D.rx + m)) ** 2 + (v / (D.ry + m)) ** 2 < 1; };
    });
    const inDistrict = key => DISTRICTS.find(D => D.members[key]);
    const dAt = key => { const D = inDistrict(key), [u, v] = D.members[key], [x, z] = D.at(u, v); return [Math.round(x * 10) / 10, Math.round(z * 10) / 10]; };
    const SPOTS = [
      { key: 'food', scene: 'level1', p: dAt('food'), label: '1. Market', ms: 'Pasar', rad: 2.6 },
      { key: 'plate', scene: 'level2', p: dAt('plate'), label: '2. Kitchen', ms: 'Dapur', rad: 2.6 },
      { key: 'move', scene: 'level3', p: at(135, 67), label: '3. Park', ms: 'Taman', rad: 2.8 },
      { key: 'home', scene: 'level4', p: dAt('home'), label: '4. Longhouse', ms: 'Rumah Panjang', rad: 4.2 },
      { key: 'boss', scene: 'boss', p: at(CI_DEG, CI_D), label: 'Candy Hill', ms: 'Bukit Gula', rad: 3.2, island: true, isle: 0 },
      { key: 'arcade', scene: 'arcade', p: dAt('arcade'), label: 'Hero Arcade', ms: 'Arked Wira', always: true, rad: 2.8, game: true },
      { key: 'runner', scene: 'runner', p: dAt('runner'), label: 'Hero Run Stadium', ms: 'Stadium Larian Wira', always: true, rad: 8.6, game: true },
      { key: 'sugar', scene: 'sugar', p: dAt('sugar'), label: 'Sugar Detective Lab', ms: 'Makmal Detektif Gula', always: true, rad: 3.4, game: true },
      { key: 'lunch', scene: 'lunch', p: dAt('lunch'), label: 'School Canteen', ms: 'Kantin Sekolah', always: true, rad: 4.2, game: true },
      { key: 'beach', scene: 'beach', p: at(TI.deg, TI.d), label: 'Beach Volleyball', ms: 'Bola Tampar Pantai', always: true, rad: 4.4, game: true, island: true, isle: 1 }
    ];
    SPOTS.forEach(s => { s.x = s.p[0]; s.z = s.p[1]; });
    const order = SPOTS.slice(0, 5).map(n => n.key);
    const firstOpen = order.findIndex(k => !state.badges[k]);   // -1 when everything is done
    SPOTS.forEach((s, i) => {
      const d = Math.hypot(s.x, s.z), ux = -s.x / d, uz = -s.z / d;
      s.px = s.x + ux * (s.rad + 1.2); s.pz = s.z + uz * (s.rad + 1.2);
      const pa = Math.atan2(-uz, -ux), p0 = PROM(pa), FL = { flare: [2.3, 3.4, 1, 1] };
      if (s.island) {
        W3.world.add(W3.road([[-ux * p0, -uz * p0], [-ux * (ISLES[s.isle].Rm - .4), -uz * (ISLES[s.isle].Rm - .4)]], 2, null, 'paver', FL));
        W3.world.add(W3.road([[-ux * (ISLES[s.isle].E - .1), -uz * (ISLES[s.isle].E - .1)], [s.px, s.pz]], 2, null, 'paver'));
      } else W3.world.add(W3.road([[-ux * p0, -uz * p0], [s.px, s.pz]], 2, null, 'paver', FL));
      s.done = !s.game && !!state.badges[s.key];
      s.open = s.always || DEMO || firstOpen === -1 || i <= firstOpen;
      const b = spotModel(s.key, s.done); put(b, s.x, 0, s.z); b.rotation.y = Math.atan2(ux, uz);
      if (!s.island) { const zd = zoneDecor(s.key, s.rad, inDistrict(s.key)); put(zd, s.x, 0, s.z); zd.rotation.y = b.rotation.y; }
      s.zr = s.rad + (s.island ? 0 : 3.4);
      s.model = b;
      const stars = s.done ? '\u2605'.repeat(state.stars[s.key] || 1) : s.game && state.best[s.key] ? '\u2605 ' + state.best[s.key] : '';
      const subTxt = msOn() ? (s.open ? (stars ? `${s.ms}  ${stars}` : s.ms) : `${s.ms} \u00b7 locked`) : (s.open ? stars : 'locked');
      const lab = W3.label(s.label, subTxt, { size: .7, bg: s.game ? '#3A2E6E' : s.done ? '#E9F7EF' : s.open ? '#ffffff' : '#E5E7EB', color: s.game ? '#FFD166' : '#264653', subColor: s.game ? '#ffffff' : s.done ? '#2D8A5B' : '#5b7280' });
      put(lab, s.x, { boss: 4.4, runner: 7.4, beach: 5.2, lunch: 5.4, home: 5.6, sugar: 5.4 }[s.key] || 5, s.z);
      const ring = W3.ring(1.25, s.open ? (s.game ? '#9B5DE5' : '#FFD166') : '#9CA3AF'); put(ring, s.px, 0, s.pz);
      if (!s.open) {
        const lk = W3.group(s.px, 1.1, s.pz, W3.world);
        W3.mesh(new T3.BoxGeometry(.7, .55, .25), '#F4A261', 0, 0, 0, lk);
        W3.mesh(new T3.TorusGeometry(.22, .06, 8, 16, Math.PI), '#9CA3AF', 0, .27, 0, lk);
        W3.spin(lk, 1);
      }
      W3.tappable(b, () => goTo(s));
      W3.tappable(ring, () => goTo(s));
    });
    // ---- the island itself: grass, beaches, cliffs, the lake, the river and the waterfall ----
    const angD = (a, d) => Math.abs(((a / RAD - d + 540) % 360) - 180);
    buildIsland({ edge: EDGE, lake: LAKE, prom: PROM, rr: RRf, beachW, shore: shoreOff, river: RIVER, riverDeg: RIVER.deg,
      nearBridge: a => ISLES.some(I => angD(a, I.deg) < 4),
      spokeNear: (a, dd) => angD(a, 105) < dd || SPOTS.some(s2 => angD(a, Math.atan2(s2.z, s2.x) / RAD) < dd) });
    W3.world.add(W3.road([[TS.x + BPU[0] * 6.2, TS.z + BPU[1] * 6.2], [BPU[0] * (ZONE.beach.r - 4), BPU[1] * (ZONE.beach.r - 4)]], 2, null, 'paver', { flare: [1.8, 2.5, 1.6, 2.5] }));
    // a swan pedal boat goes round Hero Lake (tap it!)
    {
      const sw = PLACES.boat('swan'); W3.world.add(sw); let hop = 0;
      W3.tappable(sw, () => { if (S.honk) S.honk('squeak', 1, 0); hop = 1; factPop('Pedalling a swan boat is fun exercise for your legs!', 'Mengayuh bot angsa ialah senaman yang seronok untuk kaki!', '🦢'); spark3(V3(sw.position.x, 1.6, sw.position.z), 10); });
      W3.onTick((dt, tm) => {
        const a = tm * .07, r = LAKE(a) * .6, a2 = a + .02, r2 = LAKE(a2) * .6, x = Math.cos(a) * r, z = Math.sin(a) * r;
        hop = Math.max(0, hop - dt * 1.5);
        sw.position.set(x, -.05 + Math.sin(tm * 1.8) * .03 + Math.sin(hop * Math.PI) * .5, z);
        sw.rotation.y = Math.atan2(Math.cos(a2) * r2 - x, Math.sin(a2) * r2 - z);
        sw.userData.body.rotation.z = Math.sin(tm * 1.3) * .04 + Math.sin(hop * Math.PI * 3) * .1 * hop;
      });
    }
    MOUNTS.forEach((M2, i) => {
      const g = W3.group(M2.x, 0, M2.z, W3.world), fl = c => { const m = new T3.MeshStandardMaterial({ color: c, flatShading: true, roughness: .9 }); return m; };
      W3.mesh(new T3.CylinderGeometry(M2.r * 1.02, M2.r * 1.12, .8, 7), fl('#5FA845'), 0, .4, 0, g);
      W3.mesh(new T3.ConeGeometry(M2.r, M2.h, 7), fl(i % 2 ? '#8A7F9E' : '#7D7393'), 0, M2.h / 2, 0, g);
      W3.mesh(new T3.ConeGeometry(M2.r * .37 * 1.06, M2.h * .37, 7), fl('#F7FBFF'), 0, M2.h - M2.h * .37 / 2 + .03, 0, g);
      const sh = W3.mesh(new T3.ConeGeometry(M2.r * .62, M2.h * .7, 5), fl('#6B6485'), M2.r * .45, M2.h * .35, M2.r * .2, g); sh.rotation.y = .6;
      g.rotation.y = i * 1.3;
      OBST.push({ x: M2.x, z: M2.z, r: M2.r * .9 }); FADERS.push({ o: g, x: M2.x, z: M2.z, r: M2.r * .8, h: M2.h, big: true });
    });
    // ---- districts: an oval of coloured ground with a low curb, a gate facing the lake and things that belong there ----
    DISTRICTS.forEach((D, di) => {
      const g = W3.group(D.x, 0, D.z, W3.world); g.rotation.y = Math.atan2(-D.ux, -D.uz);      // local x = along the island, local z = towards the lake
      const pad = W3.mesh(new T3.CylinderGeometry(1, 1, .04, 72), W3.ground(D.gk, D.rx * 2 / D.tile, D.ry * 2 / D.tile), 0, .012, 0, g); pad.scale.set(D.rx, 1, D.ry); pad.castShadow = false; pad.receiveShadow = true;
      const ring = new T3.Shape(); ring.absellipse(0, 0, D.rx + .22, D.ry + .22, 0, Math.PI * 2, false, 0);
      const hole = new T3.Path(); hole.absellipse(0, 0, D.rx - .08, D.ry - .08, 0, Math.PI * 2, true, 0); ring.holes.push(hole);
      const cg = new T3.ExtrudeGeometry(ring, { depth: .14, bevelEnabled: false, curveSegments: 72 }); cg.rotateX(-Math.PI / 2);
      const curb = W3.mesh(cg, D.edge, 0, 0, 0, g); curb.castShadow = false;
      // the gate: on the lake side, between the paths
      const two = Object.keys(D.members).length > 1, gu = two ? 0 : 4.2;
      const [sx, sz] = D.at(gu, -D.ry + .9);
      const arch = W3.group(sx, 0, sz, W3.world); arch.rotation.y = Math.atan2(-D.ux, -D.uz);
      [-1.3, 1.3].forEach(ax => W3.mesh(W3.box(.22, 2.6, .22), D.sign, ax, 1.3, 0, arch));
      W3.mesh(W3.box(3.1, .7, .18), D.sign, 0, 2.6, 0, arch);
      const lab = W3.label(D.en, D.ms, { size: .52, bg: D.sign, color: '#ffffff', subColor: '#F3E3C3', border: '#ffffff' }); put(lab, sx, 3.5, sz);
      OBST.push({ x: sx + D.tx * 1.3, z: sz + D.tz * 1.3, r: .4 }, { x: sx - D.tx * 1.3, z: sz - D.tz * 1.3, r: .4 });
      districtDecor(D, di);
    });
    // things that make each district feel like its own place (kept off the paths and the places' own pads)
    function districtDecor(D, di) {
      const W = W3.world, B = (w, h, d, c, x, y, z, par) => W3.mesh(W3.box(w, h, d), c, x, y, z, par);
      const CY = (rt, rb, h, c, x, y, z, par, seg) => W3.mesh(new T3.CylinderGeometry(rt, rb, h, seg || 12), c, x, y, z, par);
      const place = (u, v, ry, r) => { const [x, z] = D.at(u, v), gg = W3.group(x, 0, z, W); gg.rotation.y = Math.atan2(-D.ux, -D.uz) + (ry || 0); if (r) OBST.push({ x, z, r }); return gg; };
      if (di === 0) {                       // Market Town: hawker tables under umbrellas, fruit carts, lantern strings and a giant fruit
        [[-2.6, -1.5], [2.4, -1.2]].forEach(([u, v], i) => {
          const tb = place(u, v, 0, 1.1); CY(.75, .75, .08, '#F4E3B5', 0, .82, 0, tb); CY(.08, .08, .8, '#6B4226', 0, .4, 0, tb, 6);
          [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([a, b]) => CY(.22, .22, .42, '#E76F51', a * .95, .21, b * .95, tb, 8));
          CY(.04, .04, 2.4, '#ffffff', 0, 1.2, 0, tb, 6); const um = W3.mesh(new T3.ConeGeometry(1.5, .6, 8), i ? '#2A9D8F' : '#E63946', 0, 2.45, 0, tb); um.castShadow = true;
          W3.mesh(new T3.ConeGeometry(1.52, .6, 8, 1, true, 0, Math.PI / 4), '#ffffff', 0, 2.46, 0, tb);
        });
        // a giant watermelon slice and a pineapple: the market's landmark
        { const lm = place(0, 6.8, 0, 1.6); const sl = W3.mesh(new T3.CylinderGeometry(1.5, 1.5, .5, 24, 1, false, 0, Math.PI), '#E63946', 0, 1.6, 0, lm); sl.rotation.x = Math.PI / 2; sl.rotation.z = Math.PI / 2;
          const rind = W3.mesh(new T3.CylinderGeometry(1.7, 1.7, .48, 24, 1, false, 0, Math.PI), '#2D8A4E', 0, 1.6, -.02, lm); rind.rotation.x = Math.PI / 2; rind.rotation.z = Math.PI / 2; rind.scale.set(1, .98, 1);
          for (let k = 0; k < 5; k++) B(.12, .18, .1, '#1F1A1C', -.8 + k * .4, 1.6 + Math.sin(k) * .3 + .5, .27, lm);
          B(.5, .3, .9, '#8B5A2B', 0, .15, 0, lm);
          const pp = W3.group(1.8, 0, .3, lm); W3.mesh(new T3.SphereGeometry(.55, 10, 8), '#F4B942', 0, .65, 0, pp).scale.y = 1.3; for (let k = 0; k < 5; k++) { const lf = W3.mesh(W3.box(.12, .7, .05), '#3FA45B', 0, 1.6, 0, pp); lf.rotation.set(Math.cos(k * 1.26) * .5, k * 1.26, Math.sin(k * 1.26) * .5); } }
        // fruit carts on the lake side
        [[-4.2, -8.2, .2], [4.6, -8, -.2]].forEach(([u, v, r], i) => {
          const ct = place(u, v, r, 1.2); B(2, .5, 1.1, '#A0703F', 0, .75, 0, ct); [-.8, .8].forEach(x => { const wl = CY(.4, .4, .12, '#3A3A44', x, .4, .6, ct, 14); wl.rotation.x = Math.PI / 2; });
          const fc = i ? ['#FF8A1F', '#FFD166', '#52B788'] : ['#E63946', '#9B5DE5', '#FFD166'];
          for (let k = 0; k < 9; k++) W3.mesh(new T3.SphereGeometry(.17, 8, 6), fc[k % 3], -.6 + (k % 3) * .6 + (k > 5 ? .3 : 0), 1.15 + Math.floor(k / 3) * .14, -.3 + Math.floor(k / 3) * .3, ct);
          [-.9, .9].forEach(x => B(.08, 1.4, .08, '#6B4226', x, 1.5, -.45, ct)); B(2.1, .08, 1.2, i ? '#FFD166' : '#E76F51', 0, 2.2, 0, ct);
        });
        // a string of lanterns across the middle
        { const [x1, z1] = D.at(-3.4, 3.2), [x2, z2] = D.at(3.4, 3.2);
          [[x1, z1], [x2, z2]].forEach(([x, z]) => { const pl = W3.group(x, 0, z, W); W3.mesh(W3.box(.16, 3.4, .16), '#7A1F1F', 0, 1.7, 0, pl); OBST.push({ x, z, r: .3 }); });
          for (let k = 1; k < 6; k++) { const q = k / 6, l = PLACES.lantern(k % 2 ? '#E63946' : '#FFD166'); l.scale.setScalar(.55); l.position.set(x1 + (x2 - x1) * q, 3.1 - Math.sin(q * Math.PI) * .5, z1 + (z2 - z1) * q); W.add(l); } }
        // crates of fruit and a bench at the two ends
        [[-15.5, -2.5], [15.5, -2.5]].forEach(([u, v], i) => { const cr = place(u, v, i ? -.6 : .6, .8); B(.9, .45, .7, '#A0703F', 0, .23, 0, cr); for (let k = 0; k < 4; k++) W3.mesh(new T3.SphereGeometry(.17, 8, 6), ['#E63946', '#52B788'][i], (k % 2 - .5) * .36, .55, (Math.floor(k / 2) - .5) * .28, cr); B(.9, .45, .7, '#8B5A2B', .95, .23, .2, cr); });
      } else if (di === 1) {                // School Zone: a slide, a bike rack, flower beds and a big book
        { const sl = place(-.6, -1, 0, 1.2); B(.9, 2, .9, '#4D96FF', 0, 1, -.9, sl); const ch = B(.9, .12, 2.6, '#FFD166', 0, 1.05, .45, sl); ch.rotation.x = .62; [-.42, .42].forEach(x => { const sd = B(.08, .3, 2.6, '#FF8A1F', x, 1.2, .45, sl); sd.rotation.x = .62; }); for (let k = 0; k < 4; k++) B(.9, .08, .2, '#1F2933', 0, .4 + k * .45, -1.4, sl); }
        { const br = place(-3.6, -7.6, 0, 1); for (let k = 0; k < 5; k++) W3.mesh(new T3.TorusGeometry(.38, .05, 6, 14, Math.PI), '#9AA5AB', -1.2 + k * .6, 0, 0, br).rotation.y = Math.PI / 2; B(2.8, .08, .1, '#9AA5AB', 0, .1, 0, br); }
        [[4.2, -7.4], [-.4, -6.4]].forEach(([u, v]) => { const fb = place(u, v, 0, 1); B(2.6, .3, 1.1, '#8B5A2B', 0, .15, 0, fb); for (let k = 0; k < 6; k++) g3flower(fb, -1 + (k % 3) * 1, .35, (Math.floor(k / 3) - .5) * .5, ['#FF6FB5', '#FFD166', '#9B5DE5'][k % 3]); });
        { const bb = place(0, 7, 0, 1.4); const L = B(1.3, 1.8, .3, '#E63946', -.66, 1.3, 0, bb); L.rotation.y = .35; const Rr = B(1.3, 1.8, .3, '#4D96FF', .66, 1.3, 0, bb); Rr.rotation.y = -.35; B(.12, 1.8, .2, '#ffffff', 0, 1.3, .1, bb); B(1.4, .4, .9, '#8B5A2B', 0, .2, 0, bb);
          const pc = W3.group(1.9, 0, .2, bb); B(.3, 2.6, .3, '#FFD166', 0, 1.5, 0, pc); W3.mesh(new T3.ConeGeometry(.21, .5, 4), '#F4D6A8', 0, 3.05, 0, pc).rotation.y = Math.PI / 4; B(.31, .3, .31, '#FF6FB5', 0, .15, 0, pc); }
        [[-16, 2.4], [17.6, -1.2]].forEach(([u, v], i) => { const bn = place(u, v, Math.PI / 2, .8); B(1.6, .12, .5, '#A0703F', 0, .5, 0, bn); B(1.6, .5, .1, '#A0703F', 0, .8, -.22, bn); [-.65, .65].forEach(x => B(.1, .45, .45, '#4B5563', x, .23, 0, bn)); });
      } else if (di === 2) {                // Sports Zone: cones, a water station and benches beside the stadium
        [[-13.6, -1], [13.6, -1]].forEach(([u, v], i) => { if (i) { const ws = place(u, v, -Math.PI / 2, 1); W.remove(ws); const w2 = PLACES.waterStation(0, 0, 0); ws.add(w2); W.add(ws); } else for (let k = 0; k < 5; k++) { const [x, z] = D.at(u + (k % 2) * .9, v - 3 + k * 1.4); W3.mesh(new T3.ConeGeometry(.25, .6, 10), '#FF8A1F', x, .3, z, W); } });
        [[-12.4, 4.6], [12.4, 4.6]].forEach(([u, v], i) => { const bn = place(u, v, i ? -1 : 1, .8); B(1.6, .12, .5, '#2D9B4E', 0, .5, 0, bn); [-.65, .65].forEach(x => B(.1, .45, .45, '#4B5563', x, .23, 0, bn)); });
      } else {                              // Kampung: a well, a coconut palm, a clothes line, firewood and a padi plot
        { const wl = place(2.4, -.4, 0, 1.1); CY(.8, .85, .8, '#A8A29E', 0, .4, 0, wl, 14); CY(.62, .62, .82, '#1E3A5F', 0, .42, 0, wl, 14); [-.7, .7].forEach(x => B(.12, 1.8, .12, '#6B4226', x, .9, 0, wl)); B(1.7, .12, .12, '#6B4226', 0, 1.8, 0, wl); const rf = B(1.9, .1, 1.3, '#8B5A2B', 0, 2.05, 0, wl); CY(.15, .15, .3, '#5B3A29', 0, 1.4, 0, wl, 8); }
        W.add(W3.palm(...D.at(2.6, 7.4), 1.05)); OBST.push({ x: D.at(2.6, 7.4)[0], z: D.at(2.6, 7.4)[1], r: .5 });
        { const cl = place(4.8, -7.4, 0, .4); [-1.6, 1.6].forEach(x => B(.1, 1.8, .1, '#6B4226', x, .9, 0, cl)); B(3.2, .03, .03, '#E5E7EB', 0, 1.75, 0, cl); ['#E63946', '#4D96FF', '#FFD166', '#52B788'].forEach((c, k) => B(.5, .6, .04, c, -1.1 + k * .72, 1.45, 0, cl)); }
        { const fw = place(16.2, -2.4, .3, .9); for (let k = 0; k < 6; k++) { const lg = CY(.14, .14, 1.3, '#8B5A2B', -.3 + (k % 3) * .3, .15 + Math.floor(k / 3) * .26, 0, fw, 8); lg.rotation.x = Math.PI / 2; } }
        { const pd = place(-1.2, 7.2, 0, 1.2); B(2.2, .1, 2.6, '#6B8E3D', 0, .05, 0, pd); for (let k = 0; k < 12; k++) B(.06, .5, .06, '#A3C45A', -.8 + (k % 4) * .53, .3, -1 + Math.floor(k / 4) * 1, pd); }
      }
    }
    function g3flower(par, x, y, z, c) { const f = W3.flower(x, z, c); f.position.y = y - .05; par.add(f); }
    // ---- sand paths out to the small islands (instead of bridges) ----
    function sandPath(I) {
      // a rounded ridge of sand: flat and dry along the top, curving smoothly down into the sea on both sides
      const N = 70, C = 17, pos = [], col = [], idx = [], uv = [];
      const dry = new T3.Color('#FFFBF2'), wet = new T3.Color('#E3C690'), under = new T3.Color('#C4AA7A'), cc = new T3.Color();
      const px = -I.uz, pz = I.ux, foamPts = [[], []], sm2 = (a, b, x) => { const q = Math.max(0, Math.min(1, (x - a) / (b - a))); return q * q * (3 - 2 * q); };
      for (let i = 0; i <= N; i++) {
        const t = I.t0 + (I.t1 - I.t0) * i / N, hw = I.halfW(t), yt = I.yAt(t) - .015, W = hw + 3;
        for (let j = 0; j < C; j++) {
          const c = j / (C - 1) * 2 - 1, f = Math.pow(sm2(hw / W * .75, 1, Math.abs(c)), 1.15), y = yt + (-2 - yt) * f, lat = c * W;
          const x = I.ux * t + px * lat, z = I.uz * t + pz * lat;
          pos.push(x, y, z); uv.push(x / 6, z / 6);
          cc.copy(dry).lerp(wet, sm2(-.45, -1.15, y)).lerp(under, sm2(-1.3, -1.8, y));
          col.push(cc.r, cc.g, cc.b);
        }
        // where the sides meet the sea (for the foam)
        let sl = W; for (let j = 0; j < 200; j++) { const c = j / 199, y = yt + (-2 - yt) * Math.pow(sm2(hw / W * .75, 1, c), 1.15); if (y < -1.27) { sl = c * W; break; } }
        [-1, 1].forEach((sd, k) => foamPts[k].push([I.ux * t + px * sd * sl, I.uz * t + pz * sd * sl]));
        if (i) { const a0 = (i - 1) * C, a1 = i * C; for (let j = 0; j < C - 1; j++) idx.push(a0 + j, a0 + j + 1, a1 + j, a0 + j + 1, a1 + j + 1, a1 + j); }
      }
      const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      const sm = W3.ground('sand', 1).clone(); sm.vertexColors = true; sm.userData.shared = false;
      const bar = new T3.Mesh(g, sm); bar.receiveShadow = true; W3.world.add(bar);
      // white foam where the waves touch the sand, on both sides
      const fm = new T3.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .7, depthWrite: false });
      foamPts.forEach(pts => { const fr = W3.road(pts.filter((p2, i) => i > 4 && i < N - 4), .7, '#ffffff', null, { y: -1.24, caps: false }); fr.children[0].material = fm; W3.world.add(fr); });
      W3.onTick((dt, tm) => { fm.opacity = .45 + Math.sin(tm * 1.6 + I.deg) * .25; });
      // shells, a starfish and footprints on the sand
      for (let k = 0; k < 7; k++) { const t = I.t0 + 3 + k * (I.t1 - I.t0 - 6) / 6, lat = (k % 2 ? 1 : -1) * (.6 + (k % 3) * .3), sh = PLACES.shell(['#FFFFFF', '#FFC8DD', '#F4A261'][k % 3], k % 2 ? 'cone' : null); sh.position.set(I.ux * t + px * lat, I.yAt(t) + .06, I.uz * t + pz * lat); sh.rotation.y = k; sh.scale.setScalar(.8); W3.world.add(sh); }
      const sf = PLACES.starfish('#FF8A65'); const tm2 = (I.t0 + I.t1) / 2; sf.position.set(I.ux * tm2 + px * 1.1, I.yAt(tm2) + .06, I.uz * tm2 + pz * 1.1); W3.world.add(sf);
    }
    // ---- Turtle Island (Pulau Penyu): sand, palms, sea turtles and the volleyball court ----
    {
      const isl = W3.island(TI.r, '#F2DDA4', '#C9A36B', 2.4, W3.ground('sand', TI.r * 2 / 6)); put(isl, TI.x, 0, TI.z);
      sandPath(TI);
      for (let k = 0; k < 9; k++) { const a = (TI.deg + 40 + k * 32) * Math.PI / 180, r = TI.r - 1.4; W3.world.add(W3.palm(TI.x + Math.cos(a) * r, TI.z + Math.sin(a) * r, .95 + (k % 3) * .12)); }
      const tt = [0, 1, 2].map(i => { const o = PLACES.turtle(0, 0, 0); W3.world.add(o); return o; });
      W3.onTick((dt, tm) => tt.forEach((o, i) => { const a = (TI.deg + 70 + i * 70 + Math.sin(tm * .25 + i) * 18) * Math.PI / 180, r = TI.r - 2.6; o.position.set(TI.x + Math.cos(a) * r, 0, TI.z + Math.sin(a) * r); o.rotation.y = -a + (Math.cos(tm * .25 + i) > 0 ? 0 : Math.PI); }));
      const sign = W3.label('Turtle Island', 'Pulau Penyu', { size: .6, bg: '#2A9D8F', color: '#ffffff', subColor: '#E0FBF7', border: '#ffffff' });
      put(sign, TI.ux * (TI.E + .4) + TI.uz * 2.4, 2.4, TI.uz * (TI.E + .4) - TI.ux * 2.4);
      const nest = PLACES.signPost(TI.x + TI.uz * 4, TI.z - TI.ux * 4, Math.atan2(-TI.ux, -TI.uz), '#2A9D8F'); W3.world.add(nest);
      W3.tappable(nest, () => { S.sfx('ding'); floatText(640, 250, 'Sea turtles lay their eggs on quiet beaches. Keep beaches clean!', 'combo'); spark3(V3(TI.x + TI.uz * 4, 2.6, TI.z - TI.ux * 4), 12); });
    }
    // ---- the sea: moving ripples, sparkles, a lighter lagoon and foam round every island ----
    W3.world.add(W3.water(600, TH.sea, -1.3, { shores: ISLES.map(I => [I.x, I.z, I.r + .2]), overlayY: .22, r0: 92, r1: 175, ampR: [100, 150], amp: .2, norm: .7 }));
    // ---- animals: dolphins, a whale, jumping fish, sea turtles and seagulls; chickens, a buffalo and rabbits on land ----
    {
      const SY = -1.3, fact = (o, en, x, z, y) => W3.tappable(o, () => { S.sfx('ding'); floatText(640, 250, en, 'combo'); spark3(V3(x(), y || 2.5, z()), 10); });
      const dol = [0, 1, 2].map(i => { const d = PLACES.dolphin(); d.scale.setScalar(1.5); W3.world.add(d); return { d, ph: i * 1.3, r: R + 42 + i * 3, px: 0, pz: 0 }; });
      dol.forEach(D => fact(D.d, 'Dolphins swim and jump every day. Moving keeps them strong, just like you!', () => D.d.position.x, () => D.d.position.z, 2));
      const wh = PLACES.whale(); W3.world.add(wh); fact(wh, 'Whales are the biggest animals on Earth, and they breathe air like us!', () => wh.position.x, () => wh.position.z, 3); wh.position.set(Math.cos(3.6) * (R + 75), SY - .6, Math.sin(3.6) * (R + 75)); wh.rotation.y = 1.2;
      const fishes = [0, 1, 2, 3, 4, 5].map(i => { const f = PLACES.fish(['#FF8A1F', '#C0C8D0', '#FFD166'][i % 3]); f.visible = false; W3.world.add(f); return { f, t: -i * .9, x: 0, z: 0, dir: 0 }; });
      const seaT = [0, 1].map(() => { const o = PLACES.turtle(0, 0, 0); o.scale.setScalar(1.4); W3.world.add(o); return o; });
      const B = ZONE.beach, GC = [[B.x, B.z, 9, 8], [TI.x, TI.z, 11, 9], [B.x * .5 + TI.x * .5, B.z * .5 + TI.z * .5, 14, 11]];
      const gulls = [0, 1, 2, 3, 4, 5].map(i => { const g2 = PLACES.seagull(); g2.scale.setScalar(.6); W3.world.add(g2); const c = GC[i % 3]; return { g2, ph: i * 1.7, cx: c[0], cz: c[1], r: c[2] + (i % 2) * 3, h: c[3] + (i % 2) }; });
      // the kampung: chickens and a water buffalo
      const KD = DISTRICTS[3], [kx, kz] = KD.at(4.2, -5.2);
      const hens = [0, 1, 2, 3].map(i => { const c = PLACES.chicken(i % 2 ? '#8B5A2B' : '#FFFFFF'); W3.world.add(c); return { c, ph: i * 1.6 }; });
      hens.forEach(h => fact(h.c, 'Chickens give us eggs: an everyday food full of protein!', () => h.c.position.x, () => h.c.position.z, 1.6));
      const [bx, bz] = KD.at(-3.2, -9.2), buf = PLACES.buffalo(); buf.position.set(bx, 0, bz); buf.rotation.y = Math.atan2(KD.ux, KD.uz) + .8; W3.world.add(buf); OBST.push({ x: bx, z: bz, r: 1.6 });
      fact(buf, 'The kerbau (water buffalo) helps farmers in the paddy fields.', () => buf.position.x, () => buf.position.z, 3);
      // rabbits at the foot of Hero Hill
      const H = ZONE.hill, hd = Math.hypot(H.x, H.z), rx = H.x - H.z / hd * 12, rz = H.z + H.x / hd * 12;
      const buns = [0, 1, 2].map(i => { const b = PLACES.rabbit(['#F1EDE4', '#C9A27E', '#9AA5AE'][i]); W3.world.add(b); return { b, ph: i * 2.1 }; });
      buns.forEach(b => fact(b.b, 'Rabbits love carrots! Crunchy vegetables are good for you too.', () => b.b.position.x, () => b.b.position.z, 1.4));
      W3.onTick((dt, tm) => {
        dol.forEach(D => {
          const a = (155 + 85 * Math.sin(tm * .035 + D.ph)) * Math.PI / 180, x = Math.cos(a) * D.r, z = Math.sin(a) * D.r;
          const k = ((tm * .7 + D.ph) % 3.2);
          let y = SY - .25, pitch = 0;
          if (k < 1) { y = SY - .25 + Math.sin(k * Math.PI) * 2.8; pitch = -Math.cos(k * Math.PI) * .9; }
          D.d.position.set(x, y, z); D.d.rotation.y = Math.atan2(x - D.px, z - D.pz) || D.d.rotation.y; D.d.userData.body.rotation.x = pitch;
          D.d.userData.tail.rotation.x = Math.sin(tm * 8 + D.ph) * .35; D.px = x; D.pz = z;
        });
        const sk = (tm * .25) % 3; wh.userData.spout.visible = sk < .8; wh.userData.spout.scale.y = .4 + Math.sin(Math.min(1, sk / .8) * Math.PI) * 1.4; wh.position.y = SY - .6 + Math.sin(tm * .6) * .2;
        fishes.forEach(F => {
          F.t += dt;
          if (F.t > .9) { F.t = -1 - Math.random() * 3; F.f.visible = false; const a = (40 + Math.random() * 150) * Math.PI / 180, r = EDGE(a) + 13 + Math.random() * 14; F.x = Math.cos(a) * r; F.z = Math.sin(a) * r; F.dir = Math.random() * 6.28; }
          if (F.t >= 0) { const q = F.t / .9; F.f.visible = true; F.f.position.set(F.x + Math.cos(F.dir) * q * 1.6, SY + Math.sin(q * Math.PI) * 1.5, F.z + Math.sin(F.dir) * q * 1.6); F.f.rotation.set(-Math.cos(q * Math.PI) * 1.1, Math.PI / 2 - F.dir, 0); }
        });
        seaT.forEach((o, i) => { const a = (TI.deg + Math.sin(tm * .05 + i * 2) * 70) * Math.PI / 180, r = TI.r + 4 + i * 2.5; o.position.set(TI.x + Math.cos(a) * r, SY - .25 + Math.sin(tm + i) * .05, TI.z + Math.sin(a) * r); o.rotation.y = -a + (Math.cos(tm * .05 + i * 2) > 0 ? 0 : Math.PI); });
        gulls.forEach(G => { const a = tm * .45 + G.ph, gx = G.cx + Math.cos(a) * G.r, gz = G.cz + Math.sin(a) * G.r, cp = W3.camera.position, near = Math.max(0, 12 - Math.hypot(gx - hero.position.x, gz - hero.position.z), 12 - Math.hypot(gx - cp.x, gz - cp.z), 10 - Math.hypot(gx - (cp.x + hero.position.x) / 2, gz - (cp.z + hero.position.z) / 2)); G.ly = (G.ly || G.h) + ((G.h + near * 1.4) - (G.ly || G.h)) * Math.min(1, dt * 2); G.g2.position.set(gx, G.ly + Math.sin(tm * .9 + G.ph) * .6, gz); G.g2.rotation.y = -a; const fl = Math.sin(tm * 7 + G.ph) * .5; G.g2.userData.wl.rotation.z = fl; G.g2.userData.wr.rotation.z = -fl; });
        hens.forEach(h => { const a = tm * .3 + h.ph, r = 1.6 + Math.sin(h.ph) * .6; h.c.position.set(kx + Math.cos(a) * r, 0, kz + Math.sin(a) * r); h.c.rotation.y = -a; h.c.userData.body.rotation.x = Math.max(0, Math.sin(tm * 3 + h.ph)) * .6; });
        buns.forEach(b => { const a = tm * .22 + b.ph, r = 2.4 + b.ph * .5; b.b.position.set(rx + Math.cos(a) * r, Math.abs(Math.sin(tm * 5 + b.ph)) * .35, rz + Math.sin(a) * r); b.b.rotation.y = -a; });
      });
    }
    // ---- the place: landmark, animals and scenery ----
    {
      // Candy Island
      const isl = W3.island(CI_R, '#FFC2DD', '#C97B9A', 2.4); put(isl, CI.x, 0, CI.z);
      sandPath(ISLES[0]);
      const pop = (x, z, c, h) => {
        const g = W3.group(x, 0, z, W3.world);
        W3.mesh(new T3.CylinderGeometry(.08, .08, h, 6), '#ffffff', 0, h / 2, 0, g);
        const d = W3.mesh(new T3.CylinderGeometry(.6, .6, .18, 20), c, 0, h + .1, 0, g); d.rotation.x = Math.PI / 2;
        W3.mesh(new T3.TorusGeometry(.35, .07, 6, 18), '#ffffff', 0, h + .1, .1, g);
        W3.spin(g, .4);
      };
      [[50, 1.9, '#FF6FB5'], [110, 2.4, '#4D96FF'], [170, 2.1, '#FFD166'], [230, 2.6, '#9B5DE5'], [290, 2.2, '#52B788']].forEach(([a, h, c]) => {
        const r = CI_R - 1.2, aa = a * Math.PI / 180; pop(CI.x + Math.cos(aa) * r, CI.z + Math.sin(aa) * r, c, h);
      });
      const sign = W3.label('Candy Island', 'Pulau Gula', { size: .6, bg: '#FF6FB5', color: '#ffffff', subColor: '#FFF0F7', border: '#ffffff' });
      put(sign, cux * (CI_E + .4) + cuz * 2.2, 2.4, cuz * (CI_E + .4) - cux * 2.2);
    }
    const PL = TH.place || 'sarawak', PI = PLACE_INFO[PL];
    const movers = [];
    if (PL === 'sarawak') {
      // far-away mountains out at sea (soft, hazy peaks, so they never look like a wall)
      const farHills = (x, z, s) => {
        const fh = W3.group(x, -1.4, z, W3.world);
        [[0, 0, 24, 34, '#6FA88C'], [-22, 6, 17, 22, '#7DB59A'], [21, 8, 15, 18, '#86BDA3'], [-38, 10, 11, 11, '#8FC3AA'], [36, 12, 10, 10, '#92C5AD']].forEach(([dx, dz, r, h, c]) => {
          const cn = W3.mesh(new T3.ConeGeometry(r, h, 7), W3.M(c, { emissive: '#22433A' }), dx, h / 2, dz, fh); cn.rotation.y = dx * .1; cn.castShadow = false; cn.receiveShadow = false;
        });
        W3.mesh(new T3.CylinderGeometry(52, 54, 1.6, 24), '#E9D7A6', 0, .3, 8, fh).castShadow = false;
        fh.scale.setScalar(s); return fh;
      };
      farHills(-30, -205, 1.3); farHills(120, -180, .8);
      SARAWAK.hornbillFlock(0, 0, 16, 13, 4);
      [[-12.5, -2.5], [12.5, -2.5], [-7.5, 7.5]].forEach(([x, z]) => W3.world.add(SARAWAK.banner(TS.x + x, TS.z + z, 3)));
      W3.world.add(SARAWAK.catStatue(TS.x, TS.z, 1));                 // the Kuching cat statue
    } else if (PL === 'sabah') {
      W3.world.add(PLACES.kinabalu(-10, -120, 1.6));
      SARAWAK.hornbillFlock(0, 0, 16, 13, 3);
      W3.world.add(PLACES.turtleStatue());
      // sea turtles slowly walking on the beach
      [[-39, 41], [-50, 26], [15, 54], [-55, -8]].forEach(([x, z], i) => {
        const tt = PLACES.turtle(x, z, Math.atan2(x, z)); W3.world.add(tt);
        movers.push(dt2 => { const tm = W3.now() * .3 + i * 2; const k = Math.hypot(x, z), r2 = R - 2.5 + Math.sin(tm) * .8; tt.position.set(x / k * r2, 0, z / k * r2); });
      });
    } else if (PL === 'penang') {
      W3.world.add(PLACES.penangHill(-30, -115, 1.5));
      W3.world.add(PLACES.longBridge(60, -80, 120, -.5));
      // rows of colourful shophouses (Sihat cannot walk through them)
      [[-11, 20, 4], [-28, -9, 3]].forEach(([x, z, n]) => {
        const ry = Math.atan2(-x, -z); W3.world.add(PLACES.shophouses(x, z, ry, n));
        for (let i = 0; i < n; i++) { const cx = (i - (n - 1) / 2) * 2.3; OBST.push({ x: x + Math.cos(ry) * cx, z: z - Math.sin(ry) * cx, r: 1.8 }); }
      });
      const ts = PLACES.trishaw('#E63946'); ts.scale.setScalar(1.1); W3.world.add(ts);
      const ts2 = PLACES.trishaw('#3D5A80'); W3.world.add(ts2);
      [[ts, 0, 1], [ts2, Math.PI, -1]].forEach(([o, a0, dir]) => movers.push(dt2 => {
        const a = a0 + W3.now() * .04 * dir, rr = RR + 2; o.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr); o.rotation.y = Math.atan2(-Math.sin(a) * dir, Math.cos(a) * dir) + Math.PI;
      }));
      const ped = W3.group(0, 0, 0, W3.world);
      W3.mesh(new T3.CylinderGeometry(2, 2.3, .8, 12), '#C9B79C', 0, .4, 0, ped);
      const tc = PLACES.trishaw('#FFD166'); tc.position.y = .8; tc.scale.setScalar(1.4); tc.rotation.y = .6; ped.add(tc);
    } else if (PL === 'kl') {
      W3.world.add(PLACES.skyline(10, -125, 1.2));
      W3.world.add(PLACES.monorail(R - 3));
      const ped = W3.group(0, 0, 0, W3.world);
      W3.mesh(new T3.CylinderGeometry(2, 2.3, .8, 12), '#C9B79C', 0, .4, 0, ped);
      const tw = PLACES.twinTowers(.14); tw.position.y = .8; ped.add(tw);
    }
    if (movers.length) W3.onTick(dt => movers.forEach(f => f(dt)));
    // a welcome sign for the place
    const welcome = W3.label(PI.welcome[0], PI.welcome[1], { size: .55, bg: PI.col, color: '#F3E3C3', subColor: '#F3E3C3', border: '#F3E3C3' });
    put(welcome, TS.x, PL === 'kl' ? 6.2 : 4.4, TS.z);
    // the town square around the statue: paving, flower boxes, benches, fountains and balloons
    {
      const sq = W3.group(TS.x, 0, TS.z, W3.world);
      const pav = W3.mesh(new T3.CylinderGeometry(6.4, 6.4, .06, 48), W3.ground('cobble', 12.8 / 3.5), 0, .03, 0, sq); pav.castShadow = false;
      const rim = W3.mesh(new T3.TorusGeometry(6.4, .12, 6, 48), '#C9B79C', 0, .07, 0, sq); rim.rotation.x = Math.PI / 2;
      [45, 135, 225, 315].forEach((d, i) => {
        const a = d * Math.PI / 180, x = Math.cos(a) * 5, z = Math.sin(a) * 5;
        W3.mesh(W3.box(1.4, .5, 1.4), '#A0703F', x, .25, z, sq);
        W3.mesh(W3.box(1.2, .1, 1.2), '#5DA36B', x, .52, z, sq);
        for (let k = 0; k < 5; k++) W3.mesh(new T3.SphereGeometry(.16, 8, 6), ['#FF6FB5', '#FFD166', '#9B5DE5', '#FF8A1F', '#ffffff'][(k + i) % 5], x + Math.cos(k * 1.3) * .4, .7, z + Math.sin(k * 1.3) * .4, sq);
      });
      [[0, 1], [180, -1]].forEach(([d]) => {
        const a = (d + 90) * Math.PI / 180, x = Math.cos(a) * 5.6, z = Math.sin(a) * 5.6;
        const b = W3.group(x, 0, z, sq); b.rotation.y = Math.atan2(-x, -z);
        W3.mesh(W3.box(1.8, .12, .5), '#8B5A2B', 0, .5, 0, b); W3.mesh(W3.box(1.8, .5, .1), '#8B5A2B', 0, .8, -.25, b);
        [-.75, .75].forEach(bx => W3.mesh(W3.box(.1, .5, .4), '#3A3A44', bx, .25, 0, b));
      });
      const jets = [];
      [[0], [180]].forEach(([d]) => {
        const a = d * Math.PI / 180, x = Math.cos(a) * 4.6, z = Math.sin(a) * 4.6;
        const f = W3.group(x, 0, z, sq);
        W3.mesh(new T3.CylinderGeometry(.9, 1, .4, 16), '#C9B79C', 0, .2, 0, f);
        W3.mesh(new T3.CylinderGeometry(.75, .75, .06, 16), W3.M('#3FA7D6', { emissive: '#0b3a55' }), 0, .42, 0, f);
        const jet = W3.mesh(new T3.CylinderGeometry(.08, .14, 1, 8), W3.M('#BDE7FF', { opacity: .75 }), 0, .9, 0, f); jet.castShadow = false;
        jets.push(jet);
      });
      const bl = W3.group(-3.6, 0, 3.6, sq);
      W3.mesh(W3.box(.08, 1.6, .08), '#ffffff', 0, .8, 0, bl);
      const balloons = ['#E63946', '#4D96FF', '#FFD166', '#52B788', '#9B5DE5'].map((c, i) => W3.mesh(new T3.SphereGeometry(.32, 12, 10), c, Math.cos(i * 1.26) * .45, 2.3 + (i % 2) * .3, Math.sin(i * 1.26) * .45, bl));
      W3.onTick((dt, tm) => {
        jets.forEach((j, i) => { const k = 1 + Math.sin(tm * 4 + i) * .25; j.scale.y = k; j.position.y = .45 + k * .5; });
        balloons.forEach((b, i) => { b.position.y = 2.3 + (i % 2) * .3 + Math.sin(tm * 1.5 + i) * .12; });
      });
      OBST.push({ x: TS.x + 4.6, z: TS.z, r: 1.3 }, { x: TS.x - 4.6, z: TS.z, r: 1.3 });
      [45, 135, 225, 315].forEach(d => OBST.push({ x: TS.x + Math.cos(d * Math.PI / 180) * 5, z: TS.z + Math.sin(d * Math.PI / 180) * 5, r: 1.1 }));
    }
    // ---- nature zones: a hill to hike, a rainforest and a beach ----
    {
      const tapFact = (obj, x, z, en, ms, y) => W3.tappable(obj, () => { S.sfx('ding'); floatText(640, 250, state.lang === 'ms' ? ms : en, 'combo'); if (state.lang === 'all') setTimeout(() => floatText(640, 300, ms, 'good'), 400); spark3(V3(x, y || 3, z), 12); });
      // the hill
      const H = ZONE.hill, hl = PLACES.hill(H.x, H.z, 1, Math.atan2(-H.x, -H.z)); W3.world.add(hl);
      OBST.push({ x: H.x, z: H.z, r: 9.3 }); FADERS.push({ o: hl, x: H.x, z: H.z, r: 8, h: 14, big: true });
      tapFact(hl, H.x, H.z, 'Hiking up a hill makes your heart and legs strong!', 'Mendaki bukit menguatkan jantung dan kaki!', 8);
      const hlab = W3.label('Hero Hill', 'Bukit Wira', { size: .6, bg: '#2D6A4F', color: '#ffffff', subColor: '#D8F3DC' });
      const hd = Math.hypot(H.x, H.z); put(hlab, H.x - H.x / hd * 12, 3.2, H.z - H.z / hd * 12);
      // the rainforest: tall trees, mushrooms, a monkey and a sign
      const F = ZONE.forest, fd = Math.hypot(F.x, F.z);
      for (let i = 0; i < 26; i++) {
        const a = i * 2.39996, r = 1.5 + Math.sqrt(i) * 2.1, x = F.x + Math.cos(a) * r, z = F.z + Math.sin(a) * r;
        if (Math.hypot(x, z) > edgeAt(x, z) - 4 || Math.hypot(x, z) < RRf(angOf(x, z)) + 5.5) continue;
        const bt = PLACES.bigTree(x, z, .75 + (i % 3) * .15); W3.world.add(bt); OBST.push({ x, z, r: .9 }); FADERS.push({ o: bt, x, z, r: 3, h: 8.5 });
      }
      for (let i = 0; i < 12; i++) { const a = i * 1.7, r = 3 + (i * 3.1 % 9); const x = F.x + Math.cos(a) * r, z = F.z + Math.sin(a) * r; if (Math.hypot(x, z) < edgeAt(x, z) - 4) W3.world.add(PLACES.mushroom(x, z, ['#E63946', '#FF8A1F', '#9B5DE5'][i % 3])); }
      const fsx = F.x - F.x / fd * 10.5, fsz = F.z - F.z / fd * 10.5;
      const fsign = PLACES.signPost(fsx, fsz, Math.atan2(-F.x, -F.z), '#2D6A4F'); W3.world.add(fsign);
      tapFact(fsign, fsx, fsz, 'Fresh air! Walk and play outside 60 minutes every day.', 'Udara segar! Berjalan dan bermain di luar 60 minit sehari.');
      const flab = W3.label('Rainforest', 'Hutan Hujan', { size: .6, bg: '#1B4332', color: '#ffffff', subColor: '#B7E4C7' }); put(flab, fsx, 3.4, fsz);
      if (window.SARAWAK && SARAWAK.orangutan) { const ou = SARAWAK.orangutan(F.x - F.x / fd * 6, F.z - F.z / fd * 6 + 2, .9); W3.world.add(ou); }
      // the beach: umbrellas, a sand castle, crabs walking sideways
      const B = ZONE.beach;
      [[-6, 3, '#E63946'], [5, 4, '#FFD166'], [-2, 6, '#52B788']].forEach(([dx, dz, c]) => {
        const ux = Math.cos(B.a * Math.PI / 180), uz = Math.sin(B.a * Math.PI / 180);
        const x = B.x + (-uz) * dx + ux * dz * .5, z = B.z + ux * dx + uz * dz * .5;
        if (Math.hypot(x, z) < edgeAt(x, z) - 1.5) { W3.world.add(PLACES.umbrella(x, z, c)); OBST.push({ x, z, r: 1 }); }
      });
      const sc = PLACES.sandCastle(B.x + 6, B.z - 3); W3.world.add(sc);
      tapFact(sc, B.x + 6, B.z - 3, 'Hot day? Drink plain water, not sweet drinks!', 'Hari panas? Minum air kosong, bukan air manis!', 2);
      // ---- beach life: crabs that run into the sea when Sihat comes close, starfish, hermit crabs, baby turtles, jellyfish, an octopus and shells ----
      {
        const slopeY = (r, E) => r <= E ? .02 : Math.max(-1.25, -(r - E) * .3);     // the sand slopes down into the sea
        const polar = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
        const say2 = (o, en, ms) => W3.tappable(o, () => { S.sfx('ding'); factPop(en, ms, '🐚'); spark3(V3(o.position.x, 1.2, o.position.z), 10); if (o.userData.scare) o.userData.scare(); });
        let sd2 = 5; const rnd2 = () => (sd2 = (sd2 * 9301 + 49297) % 233280) / 233280;
        // crabs
        const crabs = [];
        for (let d = 34; d <= 124; d += 9) {
          if (Math.abs(d - 105) < 4) continue;
          const c = PLACES.crab(0, 0, ['#E76F51', '#E63946', '#F4A261'][crabs.length % 3]); W3.world.add(c);
          const C = { c, a: d * RAD, off: 1.4 + rnd2() * 3, ph: rnd2() * 6, st: 'walk', t: 0, r: 0, run: 0 };
          c.userData.scare = () => { if (C.st === 'walk') { C.st = 'flee'; C.t = 0; } };
          say2(c, 'Crabs walk sideways, and they hide in the sea when they are scared!', 'Ketam berjalan mengiring dan bersembunyi di laut bila takut!');
          crabs.push(C);
        }
        // starfish and shells on the wet sand
        const stars = [];
        for (let i = 0; i < 8; i++) {
          const a = (38 + i * 11 + rnd2() * 5) * RAD, E = EDGE(a), r = E - .5 + rnd2() * 1.6, [x, z] = polar(a, r);
          const st = PLACES.starfish(['#FF8A1F', '#FF6FB5', '#9B5DE5', '#E63946'][i % 4]); st.position.set(x, slopeY(r, E), z); st.rotation.y = rnd2() * 6; W3.world.add(st); stars.push(st);
          say2(st, 'A starfish can grow back an arm it has lost!', 'Tapak sulaiman boleh tumbuh semula lengan yang putus!');
        }
        for (let i = 0; i < 34; i++) {
          const a = (30 + rnd2() * 94) * RAD, E = EDGE(a), r = E - .6 - rnd2() * 4.8, [x, z] = polar(a, r);
          if (onBeachPath(x, z, 1.4)) continue;
          const sh = PLACES.shell(['#FFF1E0', '#F7C5CC', '#F4D6B0', '#E9D5FF', '#FFE8A3'][i % 5], i % 3 === 0); sh.position.set(x, .02, z); sh.rotation.y = rnd2() * 6; W3.world.add(sh);
        }
        // hermit crabs wander slowly with their shell houses
        const hermits = [0, 1, 2, 3].map(i => {
          const h = PLACES.hermitCrab(['#F4D6B0', '#E9D5FF', '#BDE0FE', '#FFD6A5'][i]); W3.world.add(h);
          say2(h, 'Hermit crabs move into a bigger shell as they grow, like you need bigger shoes!', 'Umang-umang pindah ke cangkerang yang lebih besar apabila membesar!');
          return { h, a: (46 + i * 19) * RAD, off: 2.5 + (i % 2) * 1.6, ph: i * 1.7 };
        });
        // a turtle nest: baby turtles walk down to the sea, one after another
        const NA = 64 * RAD, NE = EDGE(NA), nest = polar(NA, NE - 5.2);
        { const mound = W3.mesh(new T3.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#E8CF94', nest[0], 0, nest[1], W3.world); mound.scale.set(1.2, .35, 1.2);
          for (let i = 0; i < 5; i++) W3.mesh(new T3.SphereGeometry(.13, 8, 6), '#FFFDF5', nest[0] + Math.cos(i * 1.3) * .35, .3, nest[1] + Math.sin(i * 1.3) * .35, W3.world);
          const sign = PLACES.signPost(nest[0] - Math.sin(NA) * 2.2, nest[1] + Math.cos(NA) * 2.2, -NA - Math.PI / 2, '#2A9D8F'); W3.world.add(sign); OBST.push({ x: nest[0], z: nest[1], r: 1.3 });
          say2(sign, 'Baby turtles walk to the sea all by themselves. Never take turtle eggs!', 'Anak penyu berjalan sendiri ke laut. Jangan ambil telur penyu!');
          say2(mound, 'Baby turtles walk to the sea all by themselves. Never take turtle eggs!', 'Anak penyu berjalan sendiri ke laut. Jangan ambil telur penyu!'); }
        const babies = [0, 1, 2, 3, 4].map(i => { const b = PLACES.turtle(0, 0, 0); b.scale.setScalar(.38); W3.world.add(b); return { b, q: i / 5, da: (i - 2) * .02 }; });
        babies.forEach(B2 => say2(B2.b, 'Baby turtles walk to the sea all by themselves. Never take turtle eggs!', 'Anak penyu berjalan sendiri ke laut. Jangan ambil telur penyu!'));
        // jellyfish and an octopus in the shallow water
        const jellies = [0, 1, 2, 3, 4].map(i => {
          const j = PLACES.jellyfish(['#FF9ECD', '#A0C4FF', '#CDB4DB', '#FFC6FF', '#9BF6FF'][i]); W3.world.add(j);
          say2(j, 'Jellyfish can sting. Look, but do not touch!', 'Ubur-ubur boleh menyengat. Lihat sahaja, jangan sentuh!');
          const a = (42 + i * 17) * RAD; return { j, a, r: shoreOff(a) + 1.8 + (i % 3) * 1.1, ph: i * 1.3 };
        });
        const OA = 86 * RAD, oct = PLACES.octopus('#E56B6F'), op = polar(OA, shoreOff(OA) + 2.4); oct.position.set(op[0], -1.62, op[1]); oct.rotation.y = -OA - Math.PI / 2; W3.world.add(oct);
        say2(oct, 'An octopus has 8 arms and 3 hearts!', 'Sotong kurita ada 8 lengan dan 3 jantung!');
        W3.onTick((dt, tm) => {
          const hx = hero.position.x, hz = hero.position.z;
          crabs.forEach((C, i) => {
            const E = EDGE(C.a), tx = -Math.sin(C.a), tz = Math.cos(C.a), ux = Math.cos(C.a), uz = Math.sin(C.a);
            let x, z, r, moving = true;
            if (C.st === 'walk') {
              const k = Math.sin(tm * .55 + C.ph); r = E - C.off; x = ux * r + tx * k * 1.8; z = uz * r + tz * k * 1.8;
              moving = Math.abs(Math.cos(tm * .55 + C.ph)) > .15;
              if (Math.hypot(hx - x, hz - z) < 3.2) { C.st = 'flee'; C.t = 0; C.x0 = x; C.z0 = z; }
            }
            if (C.st === 'flee') {             // scuttle into the sea and hide under the water
              C.t += dt; if (C.x0 === undefined) { C.x0 = C.c.position.x; C.z0 = C.c.position.z; }
              const go = Math.min(1, C.t / 1.4), r0 = Math.hypot(C.x0, C.z0); r = r0 + go * (E + 4.2 - r0);
              x = C.x0 / r0 * r; z = C.z0 / r0 * r;
              if (C.t > 1.4) { C.st = 'hide'; C.t = 0; }
            }
            if (C.st === 'hide') { C.t += dt; moving = false; const r0 = Math.hypot(C.x0, C.z0); r = E + 4.2; x = C.x0 / r0 * r; z = C.z0 / r0 * r; if (C.t > 7 + i % 4) { C.st = 'back'; C.t = 0; } }
            if (C.st === 'back') {             // come back out slowly
              C.t += dt; const k = Math.sin(tm * .55 + C.ph), hx2 = ux * (E - C.off) + tx * k * 1.8, hz2 = uz * (E - C.off) + tz * k * 1.8, r0 = Math.hypot(C.x0, C.z0), sx = C.x0 / r0 * (E + 4.2), sz = C.z0 / r0 * (E + 4.2), q = Math.min(1, C.t / 3.5);
              x = sx + (hx2 - sx) * q; z = sz + (hz2 - sz) * q; r = Math.hypot(x, z);
              if (q >= 1) { C.st = 'walk'; C.x0 = undefined; }
            }
            C.c.position.set(x, slopeY(r, E), z);
            C.c.visible = C.st !== 'hide';
            C.c.rotation.y = -C.a - Math.PI / 2 + (C.st === 'flee' || C.st === 'back' ? Math.PI / 2 * (C.st === 'flee' ? 1 : -1) : 0);
            const sp = C.st === 'flee' ? 30 : 14;
            C.c.userData.legs.forEach((l, j) => { l.rotation.x = moving ? Math.sin(tm * sp + j * 1.6) * .45 : 0; });
            C.c.userData.claws.forEach((cl, j) => { cl.rotation.x = C.st === 'flee' ? -.6 : Math.sin(tm * 3 + C.ph + j) * .15; });
          });
          stars.forEach((st, i) => { st.rotation.y += dt * (i % 2 ? .05 : -.04); });
          hermits.forEach(H => { const E = EDGE(H.a), k = Math.sin(tm * .18 + H.ph), r = E - H.off, x = Math.cos(H.a) * r - Math.sin(H.a) * k * 1.2, z = Math.sin(H.a) * r + Math.cos(H.a) * k * 1.2; H.h.position.set(x, .02, z); H.h.rotation.y = -H.a + (Math.cos(tm * .18 + H.ph) > 0 ? 0 : Math.PI); H.h.userData.body.position.y = Math.abs(Math.sin(tm * 6 + H.ph)) * .03; H.h.userData.legs.forEach((l, j) => { l.rotation.x = Math.sin(tm * 10 + j) * .4; }); });
          babies.forEach((B2, i) => {
            B2.q += dt * .045; if (B2.q > 1) B2.q -= 1;
            const a = NA + B2.da + Math.sin(B2.q * 9 + i) * .006, r = NE - 4.4 + B2.q * 9.5, [x, z] = polar(a, r), y = slopeY(r, NE);
            B2.b.position.set(x, y, z); B2.b.rotation.y = Math.atan2(Math.cos(a), Math.sin(a)); B2.b.visible = y > -1.05;
            B2.b.children.forEach(ch => { if (ch.userData.flip) ch.rotation.x = Math.sin(tm * 9 + i) * .4; });
          });
          jellies.forEach(J => { const a = J.a + Math.sin(tm * .05 + J.ph) * .06, [x, z] = polar(a, J.r + Math.sin(tm * .08 + J.ph) * 1.2); const p = (Math.sin(tm * 2.4 + J.ph) + 1) / 2; J.j.position.set(x, -1.28 + p * .25, z); J.j.userData.bell.scale.set(1 + p * .18, 1 - p * .25, 1 + p * .18); J.j.userData.tent.forEach((t2, k) => { t2.rotation.x = Math.sin(tm * 2.4 + J.ph + k) * .25; t2.rotation.z = Math.cos(tm * 2 + k) * .2; }); });
          oct.position.y = -1.62 + Math.sin(tm * 1.4) * .08; oct.userData.arms.forEach((ar, k) => { ar.rotation.z = .25 + Math.sin(tm * 2.2 + k * .8) * .35; }); oct.userData.head.rotation.z = Math.sin(tm * .9) * .12;
        });
      }
      // palms along the beach all round the island
      for (let d = 0; d < 360; d += 10) { if (ISLES.some(I => Math.abs(((d + 4 - I.deg + 540) % 360) - 180) < 6) || Math.abs(((d + 4 - RIVER.deg + 540) % 360) - 180) < 7 || inMount(Math.cos((d + 4) * RAD) * (EDGE((d + 4) * RAD) - 3.2), Math.sin((d + 4) * RAD) * (EDGE((d + 4) * RAD) - 3.2), 2)) continue; const a = (d + 4) * Math.PI / 180, x = Math.cos(a) * (EDGE(a) - 3.2), z = Math.sin(a) * (EDGE(a) - 3.2); if (Math.hypot(x - B.x, z - B.z) < 7) continue; W3.world.add(W3.palm(x, z, 1)); OBST.push({ x, z, r: .6 }); }
    }
    // butterflies flutter over the grass
    {
      const flies = [];
      for (let i = 0; i < 16; i++) {
        const a = i * 2.4, r = Math.min(20 + (i * 9.7 % 60), EDGE(a) - 6), c = ['#FF6FB5', '#FFD166', '#4D96FF', '#ffffff', '#FF8A1F'][i % 5];
        const b = W3.group(Math.cos(a) * r, 1.2, Math.sin(a) * r, W3.world);
        const wl = W3.mesh(W3.box(.32, .02, .24), c, -.17, 0, 0, b), wr = W3.mesh(W3.box(.32, .02, .24), c, .17, 0, 0, b);
        W3.mesh(W3.box(.06, .06, .3), '#1F2933', 0, 0, 0, b);
        flies.push({ b, wl, wr, cx: b.position.x, cz: b.position.z, ph: i });
      }
      W3.onTick((dt, tm) => flies.forEach(f => {
        const t2 = tm * .6 + f.ph; f.b.position.set(f.cx + Math.cos(t2) * 2.2, 1.1 + Math.sin(t2 * 3) * .35, f.cz + Math.sin(t2 * 1.3) * 2.2);
        f.b.rotation.y = -t2; const fl = Math.sin(tm * 18 + f.ph) * .9; f.wl.rotation.z = fl; f.wr.rotation.z = -fl;
      }));
    }
    // two hawker stalls with local healthy food: tap them to learn about the food
    STALLS.forEach((st, i) => {
      const [nm, ms, cols, en, ms2] = PI.food[i];
      const fs = PLACES.foodStall(nm, ms, PI.roofs[i], cols); fs.position.set(st.x, 0, st.z); fs.rotation.y = Math.atan2(TS.x - st.x, TS.z - st.z); W3.world.add(fs);
      W3.tappable(fs, () => { S.sfx('ding'); floatText(640, 250, msOn() && state.lang === 'ms' ? ms2 : en, 'combo'); if (state.lang === 'all') setTimeout(() => floatText(640, 300, ms2, 'good'), 400); spark3(V3(st.x, 2.5, st.z), 12); });
    });
    // nature
    const g = W3.group(0, 0, 0, W3.world);
    const inZone = (x, z) => { const a = angOf(x, z), r = Math.hypot(x, z); return Math.hypot(x - ZONE.hill.x, z - ZONE.hill.z) < 13 || Math.hypot(x - ZONE.beach.x, z - ZONE.beach.z) < 9 || r > EDGE(a) - 3 - 4.5 * beachW(a) || r < PROM(a) + 2 || riverNear(x, z).d < RIVER.w / 2 + 1.6 || Math.hypot(x - TS.x, z - TS.z) < 9 || inMount(x, z, 1) || onBeachPath(x, z, 1.6) || DISTRICTS.some(D => D.inside(x, z, .6)); };
    const free = (x, z, m) => !inZone(x, z) && !SPOTS.some(s => Math.hypot(s.x - x, s.z - z) < (s.zr || s.rad) + (m || 2.5) || Math.hypot(s.px - x, s.pz - z) < 2) &&
      Math.abs(Math.hypot(x, z) - RRf(angOf(x, z))) > 2.8 && Math.abs(Math.hypot(x, z) - (RRf(angOf(x, z)) + 4)) > 1 &&
      !onAnyRoad({ x, z }) && !OBST.some(st => Math.hypot(st.x - x, st.z - z) < st.r + 1.6) &&
      !SPOTS.some(sp => { const L = Math.hypot(sp.px, sp.pz), ux = sp.px / L, uz = sp.pz / L, tt = x * ux + z * uz; return tt > -3.5 && tt < L && Math.abs(x * uz - z * ux) < 2; });
    for (let i = 0; i < 260; i++) {
      const a = i * 2.39996, r = 8 + (i * 7.3 % 86);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (!free(x, z, 3.2) || r > EDGE(a) - 1.5) continue;
      const tr = themeTree(TH, i, x, z); g.add(tr); FADERS.push({ o: tr, x, z, r: 1.9, h: 5 });
    }
    SETS.scatter(g, (TH.flowers || 230) * 1.5, 5, R - 1, (x, z, r) => {
      if (!free(x, z, 1.5)) return new T3.Group();
      // don't cover the roads
      if (SPOTS.some(s => { const L = Math.hypot(s.px, s.pz), q = (x * s.px + z * s.pz) / (L * L); return q > 0 && q < 1 && Math.hypot(x - s.px * q, z - s.pz * q) < 1.6; })) return new T3.Group();
      return r < (TH.flowerP || .5) ? W3.flower(x, z, ['#FF6FB5', '#FFD166', '#9B5DE5', '#FF8A1F'][Math.floor(r * 8) % 4]) : r < .8 ? W3.bush(x, z, .6 + r * .4) : TH.shells ? W3.rock(x, z, .5) : W3.rock(x, z, .8);
    }, 5);
    [[-40, 12, -40, 2.6], [25, 14, -44, 3], [46, 11, 6, 2.2], [-46, 13, 20, 2.4]].forEach(([x, y, z, s]) => W3.world.add(W3.cloud(x, y, z, s)));
    // the grass: little 3D tufts, and big soft lighter and darker patches so the field never looks flat
    {
      let sd = 3; const rnd = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
      const tufts = [];
      for (let i = 0; i < 5200 && tufts.length < 2600; i++) {
        const a = rnd() * 6.283, r = 7.5 + Math.sqrt(rnd()) * (R - 13), x = Math.cos(a) * r, z = Math.sin(a) * r;
        if (!free(x, z, .9)) continue;
        if (SPOTS.some(s => { const L = Math.hypot(s.px, s.pz), q = (x * s.px + z * s.pz) / (L * L); return q > 0 && q < 1 && Math.hypot(x - s.px * q, z - s.pz * q) < 1.5; })) continue;
        tufts.push([x, z, .8 + rnd() * .7, Math.floor(rnd() * 5)]);
      }
      W3.world.add(W3.grassTufts(tufts));
      const pc = document.createElement('canvas'); pc.width = pc.height = 128; const px = pc.getContext('2d');
      const gr2 = px.createRadialGradient(64, 64, 0, 64, 64, 64); gr2.addColorStop(0, 'rgba(255,255,255,1)'); gr2.addColorStop(.55, 'rgba(255,255,255,.6)'); gr2.addColorStop(1, 'rgba(255,255,255,0)');
      px.fillStyle = gr2; px.fillRect(0, 0, 128, 128);
      const ptex = new T3.CanvasTexture(pc); ptex.userData.temp = true;
      const pm = ['#5FA845', '#9BD86C', '#6FB24E', '#B5DE7A'].map(c => new T3.MeshBasicMaterial({ color: c, map: ptex, transparent: true, opacity: .32, depthWrite: false }));
      const pg = new T3.PlaneGeometry(1, 1);
      for (let i = 0; i < 70; i++) {
        const a = rnd() * 6.283, r = 6 + Math.sqrt(rnd()) * (R - 12), x = Math.cos(a) * r, z = Math.sin(a) * r, sz = 5 + rnd() * 11;
        if (r + sz * .5 > EDGE(a) - 2 || r - sz * .5 < LAKE(a)) continue;
        const p = new T3.Mesh(pg, pm[i % 4]); p.rotation.x = -Math.PI / 2; p.rotation.z = rnd() * 3; p.scale.set(sz, sz * (.6 + rnd() * .5), 1); p.position.set(x, .008, z); p.renderOrder = -1; W3.world.add(p);
      }
    }
    // friends around the village (tap them!)
    [['aina', TS.x - 7.6, TS.z + 2.4, 'wave'], ['wei', TS.x + 2.6, TS.z + 7.6, 'idle'], ['kavi', Math.cos(140 * RAD) * (PROM(140 * RAD) + 2.2), Math.sin(140 * RAD) * (PROM(140 * RAD) + 2.2), 'jump']].forEach(([who, x, z, a]) => {
      const k = kidAt(who, x, z, a, who === 'kavi' ? Math.atan2(-x, -z) : Math.atan2(TS.x - x, TS.z - z));
      W3.tappable(k, () => { S.sfx('pop'); act(k, 'cheer', 1400); spark3(V3(x, 2.4, z), 10); });
    });
    // the next stop gets a bouncing arrow
    const town = mapTown(t, TH, EDGE, RRf, ISLES.map(I => I.deg).concat([105, RIVER.deg], SPOTS.filter(s2 => !s2.island && Math.hypot(s2.px, s2.pz) > RRf(Math.atan2(s2.pz, s2.px)) + 1).map(s2 => Math.atan2(s2.pz, s2.px) / RAD)));
    if (firstOpen !== -1) { const ar = W3.arrow(); put(ar, SPOTS[firstOpen].x, 0, SPOTS[firstOpen].z); ar.userData.y0 = SPOTS[firstOpen].key === 'boss' ? 6.6 : SPOTS[firstOpen].key === 'home' ? 7.8 : 7.2; }

    // Sihat
    const hero = kidAt('sihat', TS.x, TS.z + 3.4, 'idle', 0, 1.05);
    const last = SPOTS[state.mapSpot];
    if (last) { const d = Math.hypot(last.px, last.pz); hero.position.set(last.px * (1 - 2 / d), 0, last.pz * (1 - 2 / d)); hero.rotation.y = Math.atan2(-last.px, -last.pz); }
    let target = null, pending = null, follow = false, entering = false, stuckT = 0, lastD = 1e9, fadeT = 0, curGoal = null;
    const inside = SPOTS.map(s => Math.hypot(hero.position.x - s.px, hero.position.z - s.pz) < 1.6);
    {
      const findFree = (x, z) => { for (let k = 0; k < 60; k++) { const a = k * 2.4, r = k * .3, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (!OBST.some(o => Math.hypot(o.x - px, o.z - pz) < o.r + .9) && !SPOTS.some(s2 => Math.hypot(s2.x - px, s2.z - pz) < s2.rad + 1)) return [Math.round(px * 10) / 10, Math.round(pz * 10) / 10]; } return [x, z]; };
      const F = ZONE.forest, fd = Math.hypot(F.x, F.z), B = ZONE.beach;
      GOLDEN[0] = findFree(F.x - F.x / fd * 5, F.z - F.z / fd * 5);
      GOLDEN[1] = findFree(B.x - Math.sin(B.a * RAD) * 8, B.z + Math.cos(B.a * RAD) * 8);
      GOLDEN[2] = findFree(TI.x + TI.ux * 6 - TI.uz * 1.6, TI.z + TI.uz * 6 + TI.ux * 1.6);
    }
    mapExtras(t, hero, SPOTS);
    mapFestival(t, hero, SPOTS, R, FC, TS, PROM, ISLES);
    // ---- day and night: a button cycles Day -> Night -> Auto (Auto follows the real clock: night from 7 pm to 7 am) ----
    {
      const isNightNow = () => { const h = new Date().getHours(); return h >= 19 || h < 7; };
      const wantNight = () => state.dayMode === 'night' || (state.dayMode === 'auto' && isNightNow());
      let nk = wantNight() ? 1 : 0, shown = -1;
      const C = (a, b, k) => '#' + new T3.Color(a).lerp(new T3.Color(b), k).getHexString();
      const DAY = { top: TH.reset.skyTop || '#7EC8F5', bot: TH.reset.skyBottom || '#DFF3FF', fog: TH.reset.fogColor || TH.reset.skyBottom || '#DFF3FF', hemi: TH.reset.hemi == null ? 1.6 : TH.reset.hemi, hemiSky: '#ffffff', sun: TH.reset.sun == null ? 2.4 : TH.reset.sun, sunC: '#ffffff' };
      const NIGHT = { top: '#08112E', bot: '#2A3C78', fog: '#1E2C5A', hemi: .62, hemiSky: '#9DB2FF', sun: .7, sunC: '#B7CBFF' };
      // stars and a moon (far away, not in the fog)
      const NS = 520, sp = new Float32Array(NS * 3);
      for (let i = 0; i < NS; i++) { const a = Math.random() * 6.283, u = .12 + Math.random() * .88, r = 360; sp[i * 3] = Math.cos(a) * Math.sqrt(1 - u * u) * r; sp[i * 3 + 1] = u * r * .8 + 20; sp[i * 3 + 2] = Math.sin(a) * Math.sqrt(1 - u * u) * r; }
      const sg = new T3.BufferGeometry(); sg.setAttribute('position', new T3.BufferAttribute(sp, 3));
      const starM = new T3.PointsMaterial({ color: '#ffffff', size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false });
      const stars = new T3.Points(sg, starM); W3.world.add(stars);
      const moonM = new T3.MeshBasicMaterial({ color: '#FFF8DC', transparent: true, opacity: 0, fog: false });
      const moon = new T3.Mesh(new T3.SphereGeometry(13, 24, 16), moonM); moon.position.set(-120, 170, -290); W3.world.add(moon);
      const glowM = new T3.MeshBasicMaterial({ color: '#C9D8FF', transparent: true, opacity: 0, fog: false, depthWrite: false });
      const glow = new T3.Mesh(new T3.SphereGeometry(24, 20, 12), glowM); glow.position.copy(moon.position); W3.world.add(glow);
      // warm lights in the busy places
      const PLs = [[TS.x, TS.z, 30], [0, -PROM(-Math.PI / 2) - 2, 22], [DISTRICTS[0].x, DISTRICTS[0].z, 26], [DISTRICTS[3].x, DISTRICTS[3].z, 24], [DISTRICTS[1].x, DISTRICTS[1].z, 24]].map(([x, z, d]) => { const l = new T3.PointLight('#FFC870', 0, d, 1.4); l.position.set(x, 5, z); l.visible = false; W3.world.add(l); return l; });
      // fireflies over the grass near Sihat
      const NF = 70, fp = new Float32Array(NF * 3), fph = [];
      for (let i = 0; i < NF; i++) { fph.push([Math.random() * 30 - 15, Math.random() * 30 - 15, Math.random() * 6.28, .6 + Math.random() * 1.4]); }
      const fg = new T3.BufferGeometry(); fg.setAttribute('position', new T3.BufferAttribute(fp, 3));
      const fc = document.createElement('canvas'); fc.width = fc.height = 32; const fx2 = fc.getContext('2d'), fgr = fx2.createRadialGradient(16, 16, 0, 16, 16, 16);
      fgr.addColorStop(0, 'rgba(255,255,255,1)'); fgr.addColorStop(.3, 'rgba(255,255,255,.8)'); fgr.addColorStop(1, 'rgba(255,255,255,0)'); fx2.fillStyle = fgr; fx2.fillRect(0, 0, 32, 32);
      const ftex = new T3.CanvasTexture(fc); ftex.userData.temp = true;
      const flyM = new T3.PointsMaterial({ color: '#E9FF8A', size: .55, map: ftex, transparent: true, opacity: 0, depthWrite: false, blending: T3.AdditiveBlending });
      const flies = new T3.Points(fg, flyM); flies.frustumCulled = false; W3.world.add(flies);
      const ICON = { day: '\u2600\uFE0F', night: '\u{1F319}', auto: '\u{1F552}' }, NAME = { day: 'Day', night: 'Night', auto: 'Auto' };
      const dn = add(`<button class="btn dn-btn" aria-label="Day or night"><i></i><span></span></button>`);
      const label = () => { const m = state.dayMode || 'day'; dn.querySelector('i').textContent = ICON[m]; dn.querySelector('span').textContent = NAME[m]; dn.classList.toggle('on', wantNight()); };
      label();
      dn.onclick = e => {
        e.stopPropagation(); S.sfx('click');
        const order = ['day', 'night', 'auto'], m = order[(order.indexOf(state.dayMode || 'day') + 1) % 3];
        state.dayMode = m; save(); label();
        floatText(640, 300, m === 'day' ? 'Good morning, island!' : m === 'night' ? 'Good night! The island lights up.' : 'Auto: day and night follow the real clock.', 'combo');
        dn.classList.remove('pop'); void dn.offsetWidth; dn.classList.add('pop');
      };
      let clockT = 0;
      W3.onTick((dt, tm) => {
        clockT -= dt; if (clockT <= 0) { clockT = 30; label(); }
        const want = wantNight() ? 1 : 0;
        nk += Math.sign(want - nk) * Math.min(Math.abs(want - nk), dt / 1.6);
        if (Math.abs(nk - shown) > .002) {
          shown = nk;
          W3.lights({ sky: [C(DAY.top, NIGHT.top, nk), C(DAY.bot, NIGHT.bot, nk)], fog: C(DAY.fog, NIGHT.fog, nk), hemi: DAY.hemi + (NIGHT.hemi - DAY.hemi) * nk, hemiSky: C(DAY.hemiSky, NIGHT.hemiSky, nk), sun: DAY.sun + (NIGHT.sun - DAY.sun) * nk, sunColor: C(DAY.sunC, NIGHT.sunC, nk) });
          starM.opacity = Math.max(0, nk * 1.2 - .2); moonM.opacity = nk; glowM.opacity = nk * .18; stars.visible = moon.visible = glow.visible = nk > 0;
          PLs.forEach(l => { l.intensity = nk * 55; l.visible = nk > .01; });
          flies.visible = nk > .01; town.setNight(nk);
        }
        if (flies.visible) {
          const a = fg.attributes.position, hx = hero.position.x, hz = hero.position.z;
          for (let i = 0; i < NF; i++) { const [dx, dz, ph, s2] = fph[i]; a.array[i * 3] = hx + dx + Math.sin(tm * .4 * s2 + ph) * 2; a.array[i * 3 + 1] = .6 + Math.abs(Math.sin(tm * .7 * s2 + ph)) * 1.6; a.array[i * 3 + 2] = hz + dz + Math.cos(tm * .33 * s2 + ph) * 2; }
          a.needsUpdate = true; flyM.opacity = nk * (.65 + Math.sin(tm * 3) * .25);
        }
        stars.rotation.y = tm * .004;
      });
    }
    const marker = W3.ring(.5, '#ffffff'); marker.visible = false; W3.world.add(marker);
    function goTo(s) { if (entering) return; S.sfx('click'); target = V3(s.px, 0, s.pz); pending = s; marker.visible = false; }
    // a mini-map in the corner; tap it to open the big map, then tap a place to walk there
    {
      const mm = add(`<button class="minimap card" aria-label="Open the map"><canvas width="360" height="360"></canvas><span class="mm-cap">&#x26F6; Map<small>Peta</small></span></button>`);
      const big = add(`<div class="bigmap-wrap" hidden><div class="bigmap card"><div class="bm-head"><b>Island Map</b><small>Peta Pulau</small><button class="mp-x bm-x" aria-label="Close">&times;</button></div>
          <div class="bm-body"><canvas width="900" height="900"></canvas><div class="bm-list"></div></div></div></div>`);
      const cvS = mm.querySelector('canvas'), cvB = big.querySelector('canvas');
      const span = Math.max(...ISLES.map(I => I.d + I.r)) + 5;
      const NAMES = { food: 'Market', plate: 'Kitchen', move: 'Park', home: 'Longhouse', boss: 'Candy Island', arcade: 'Arcade', runner: 'Stadium', sugar: 'Sugar Lab', lunch: 'Canteen', beach: 'Beach Volleyball' };
      const ICON = { food: '\u{1F34E}', plate: '\u{1F37D}', move: '\u26BD', home: '\u{1F3E0}', boss: '\u{1F36D}', arcade: '\u{1F3AE}', runner: '\u{1F3C3}', sugar: '\u{1F52C}', lunch: '\u{1F371}', beach: '\u{1F3D0}' };
      const colOf = s => s.game ? '#9B5DE5' : s.done ? '#2D9B4E' : s.open ? '#F59E0B' : '#9CA3AF';
      // the big map zooms in a little and moves its centre towards Candy Island
      const view = (cv, detail) => { const sp = detail ? span - 6 : span; return { k: cv.width / 2 / sp, ox: detail ? 14 : 0, oz: 0 }; };
      function draw(cv, detail) {
        const c = cv.getContext('2d'), S2 = cv.width, mid = S2 / 2, tm = W3.now();
        const { k, ox, oz } = view(cv, detail);
        const P = (x, z) => [mid + (x - ox) * k, mid + (z - oz) * k];
        const [cx0, cz0] = P(0, 0);
        c.clearRect(0, 0, S2, S2);
        c.save(); c.beginPath(); c.arc(mid, mid, mid - 2, 0, 7); c.clip();
        // sea with soft wave rings
        const sg = c.createRadialGradient(cx0, cz0, R * k, cx0, cz0, mid * 1.3); sg.addColorStop(0, '#7FD8F0'); sg.addColorStop(1, TH.sea); c.fillStyle = sg; c.fillRect(0, 0, S2, S2);
        const poly = (f, n) => { c.beginPath(); for (let i = 0; i <= (n || 120); i++) { const a = i / (n || 120) * Math.PI * 2, r = f(a); const [x, z] = P(Math.cos(a) * r, Math.sin(a) * r); i ? c.lineTo(x, z) : c.moveTo(x, z); } c.closePath(); };
        c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = S2 / 300;
        for (let i = 1; i <= 3; i++) { poly(a => EDGE(a) + 3 + i * 4 + Math.sin(tm * 1.5 + i) * .8, 72); c.stroke(); }
        // the small islands (joined to the beach by a bar of sand, drawn just below)
        ISLES.forEach((I, n) => {
          c.fillStyle = n ? '#BDEFE8' : '#F7D9A8'; c.beginPath(); c.arc(...P(I.x, I.z), (I.r + 1.6) * k, 0, 7); c.fill();
          c.fillStyle = n ? '#F2DDA4' : '#FFB6D5'; c.beginPath(); c.arc(...P(I.x, I.z), I.r * k, 0, 7); c.fill();
          if (n) { c.fillStyle = '#8FD06A'; c.beginPath(); c.arc(...P(I.x - I.ux * 2.5, I.z - I.uz * 2.5), I.r * .45 * k, 0, 7); c.fill(); }
        });
        // the island: light shallow water, rocky cliffs, sandy beaches, grass with a soft light
        c.fillStyle = 'rgba(160,236,242,.7)'; poly(a => shoreOff(a) + 5); c.fill();
        { const bar = (I, w) => { const px = -I.uz, pz = I.ux, N2 = 24; c.beginPath();
            for (let i = 0; i <= N2 * 2 + 1; i++) { const j = i <= N2 ? i : N2 * 2 + 1 - i, sd = i <= N2 ? 1 : -1, t = I.t0 + (I.t1 - I.t0) * j / N2, hw = I.halfW(t) + w, [x, z] = P(I.ux * t + px * hw * sd, I.uz * t + pz * hw * sd); i ? c.lineTo(x, z) : c.moveTo(x, z); }
            c.closePath(); };
          ISLES.forEach(I => { c.fillStyle = 'rgba(200,248,242,.95)'; bar(I, 1.8); c.fill(); c.fillStyle = '#F2DDA4'; bar(I, -.3); c.fill(); }); }
        c.fillStyle = '#8E86A6'; poly(a => EDGE(a) + 1 + 3 * beachW(a)); c.fill();
        c.fillStyle = '#F2DDA4'; poly(a => EDGE(a) + .3 + 3 * beachW(a)); c.fill();
        const ig = c.createRadialGradient(cx0 - R * k * .3, cz0 - R * k * .3, 0, cx0, cz0, R * k);
        ig.addColorStop(0, '#B6E59A'); ig.addColorStop(1, TH.island); c.fillStyle = ig; poly(a => EDGE(a) - 6 * beachW(a)); c.fill();
        // nature zones: the hill, the rainforest
        { const [x, z] = P(ZONE.hill.x, ZONE.hill.z); c.fillStyle = '#5E8C61'; c.beginPath(); c.arc(x, z, 9 * k, 0, 7); c.fill(); c.fillStyle = '#8E9A9C'; c.beginPath(); c.arc(x, z, 5 * k, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, z, 2.2 * k, 0, 7); c.fill(); }
        { const [x, z] = P(ZONE.forest.x, ZONE.forest.z); c.fillStyle = 'rgba(27,67,50,.7)'; c.beginPath(); c.arc(x, z, 10 * k, 0, 7); c.fill(); }
        MOUNTS.forEach(M2 => { const [x, z] = P(M2.x, M2.z), w = M2.r * k; c.fillStyle = '#7D7393'; c.beginPath(); c.moveTo(x - w, z + w * .7); c.lineTo(x, z - w * .9); c.lineTo(x + w, z + w * .7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x - w * .34, z - w * .3); c.lineTo(x, z - w * .9); c.lineTo(x + w * .34, z - w * .3); c.fill(); });
        // little trees for texture
        c.fillStyle = 'rgba(40,110,50,.35)';
        for (let i = 0; i < 90; i++) { const a = i * 2.39996, r = 8 + (i * 7.3 % 86); if (r > EDGE(a) - 3 - 6 * beachW(a) || r < PROM(a) + 1) continue; const [x, z] = P(Math.cos(a) * r, Math.sin(a) * r); c.beginPath(); c.arc(x, z, 1.1 * k, 0, 7); c.fill(); }
        // the lake with its path, and the river down to the waterfall
        c.strokeStyle = '#E3D3B4'; c.lineWidth = 2.2 * k; poly(PROM, 90); c.stroke();
        c.fillStyle = '#4FB3E0'; poly(LAKE, 90); c.fill();
        c.fillStyle = 'rgba(31,120,180,.35)'; poly(a => LAKE(a) * .6, 60); c.fill();
        c.strokeStyle = '#4FB3E0'; c.lineWidth = RIVER.w * k; c.lineJoin = 'round'; c.beginPath(); RIVER.pts.forEach(([x, z], i) => i ? c.lineTo(...P(x, z)) : c.moveTo(...P(x, z))); c.stroke();
        { const e = RIVER.pts[RIVER.pts.length - 1], [x, z] = P(e[0], e[1]); c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(x, z, (1.6 + Math.sin(tm * 4) * .3) * k, 0, 7); c.fill(); }
        // roads: paths to every place and the ring road with a dashed line
        c.lineCap = 'round';
        DISTRICTS.forEach(D => { c.fillStyle = D.col; c.strokeStyle = D.edge; c.lineWidth = .5 * k; c.beginPath(); c.ellipse(...P(D.x, D.z), D.rx * k, D.ry * k, D.a * RAD + Math.PI / 2, 0, 7); c.fill(); c.stroke(); });
        SPOTS.forEach(s2 => { const ex = s2.island ? ISLES[s2.isle].ux * ISLES[s2.isle].Rm : s2.px, ez = s2.island ? ISLES[s2.isle].uz * ISLES[s2.isle].Rm : s2.pz, a0 = Math.atan2(ez, ex), p0 = PROM(a0) + 1; c.strokeStyle = '#EED9A6'; c.lineWidth = 2 * k; c.beginPath(); c.moveTo(...P(Math.cos(a0) * p0, Math.sin(a0) * p0)); c.lineTo(...P(ex, ez)); c.stroke(); });
        c.beginPath(); c.moveTo(...P(TS.x, TS.z)); c.lineTo(...P(BPU[0] * (ZONE.beach.r - 4), BPU[1] * (ZONE.beach.r - 4))); c.stroke();
        c.strokeStyle = '#8D99A6'; c.lineWidth = 3.6 * k; poly(RRf, 90); c.stroke();
        c.strokeStyle = '#fff'; c.lineWidth = .35 * k; c.setLineDash([1.6 * k, 1.6 * k]); poly(RRf, 90); c.stroke(); c.setLineDash([]);
        // the town square
        { const [tx, tz] = P(TS.x, TS.z); c.fillStyle = '#E9DDC7'; c.beginPath(); c.arc(tx, tz, 6.4 * k, 0, 7); c.fill();
          c.fillStyle = '#C9B79C'; c.beginPath(); c.arc(tx, tz, 2 * k, 0, 7); c.fill(); }
        c.restore();
        if (detail) [[ZONE.hill, '\u26F0 Hero Hill'], [ZONE.forest, '\u{1F333} Rainforest'], [ZONE.beach, '\u{1F3D6} Beach'], [{ x: TI.x, z: TI.z - TI.r - 4 }, '\u{1F422} Turtle Island'], [{ x: 0, z: 0 }, '\u{1F4A7} Hero Lake'], [{ x: TS.x, z: TS.z + 8.5 }, '\u{1F431} Town Square']].forEach(([zn, nm]) => { const [x, z] = P(zn.x, zn.z); c.font = 'bold 20px Fredoka, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 5; c.strokeText(nm, x, z); c.fillText(nm, x, z); });
        // district names: put each one where it does not cover a place or its name tag
        if (detail) {
          c.font = 'bold 21px Fredoka, sans-serif';
          const boxes = [];
          SPOTS.forEach((s2, i) => { const [x, z] = P(s2.x, s2.z), w = c.measureText((i < 4 ? (i + 1) + '. ' : '') + NAMES[s2.key]).width + 18; boxes.push([x - 25, z - 25, x + 25, z + 25], [x - w / 2, z + 25, x + w / 2, z + 57]); });
          c.font = 'bold 19px Fredoka, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
          DISTRICTS.forEach(D => {
            const w = c.measureText(D.en).width + 10, h = 24; let best = null, bs = 1e12;
            [[0, D.ry + 3.5], [0, -D.ry - 3], [-D.rx - 3, 0], [D.rx + 3, 0], [-D.rx * .8, D.ry + 2], [D.rx * .8, D.ry + 2], [-D.rx * .8, -D.ry - 2], [D.rx * .8, -D.ry - 2], [0, 0]].forEach(([u, v], ci) => {
              const [wx, wz] = D.at(u, v), [x, z] = P(wx, wz), r = [x - w / 2, z - h / 2, x + w / 2, z + h / 2];
              let sc = ci;
              boxes.forEach(bx => { const ox = Math.min(r[2], bx[2]) - Math.max(r[0], bx[0]), oy = Math.min(r[3], bx[3]) - Math.max(r[1], bx[1]); if (ox > 0 && oy > 0) sc += ox * oy * 10; });
              [[r[0], r[1]], [r[2], r[1]], [r[0], r[3]], [r[2], r[3]]].forEach(([qx, qz]) => { if (Math.hypot(qx - mid, qz - mid) > mid - 8) sc += 1e6; });
              if (sc < bs) { bs = sc; best = [x, z, r]; }
            });
            boxes.push(best[2]);
            c.fillStyle = '#fff'; c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 5; c.strokeText(D.en, best[0], best[1]); c.fillText(D.en, best[0], best[1]);
          });
        }
        // places
        const R0 = detail ? 20 : 13;
        SPOTS.forEach((s2, i) => {
          const [x, z] = P(s2.x, s2.z);
          if (i === firstOpen) { const pr = R0 + 6 + Math.sin(tm * 4) * 4; c.strokeStyle = 'rgba(255,183,3,.9)'; c.lineWidth = detail ? 5 : 3; c.beginPath(); c.arc(x, z, pr, 0, 7); c.stroke(); }
          c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.arc(x + 1.5, z + 2.5, R0, 0, 7); c.fill();
          c.fillStyle = colOf(s2); c.strokeStyle = '#fff'; c.lineWidth = detail ? 5 : 3;
          c.beginPath(); c.arc(x, z, R0, 0, 7); c.fill(); c.stroke();
          c.textAlign = 'center'; c.textBaseline = 'middle';
          c.font = `${Math.round(R0 * 1.15)}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`;
          c.fillText(ICON[s2.key], x, z + 1);
          if (!s2.open) { c.font = `${Math.round(R0 * .8)}px sans-serif`; c.fillText('\u{1F512}', x + R0 * .8, z - R0 * .8); }
          if (detail) {
            const nm = (i < 4 ? (i + 1) + '. ' : '') + NAMES[s2.key];
            c.font = 'bold 21px Fredoka, sans-serif'; const w = c.measureText(nm).width + 18;
            c.fillStyle = 'rgba(255,255,255,.95)'; c.strokeStyle = colOf(s2); c.lineWidth = 3;
            const by = z + R0 + 6; c.beginPath(); c.roundRect(x - w / 2, by, w, 30, 10); c.fill(); c.stroke();
            c.fillStyle = '#1F2933'; c.fillText(nm, x, by + 16);
          }
        });
        // Sihat: a red arrow that points the way Sihat faces
        const [hx, hz] = P(hero.position.x, hero.position.z), ry = hero.rotation.y, hs = detail ? 22 : 11;
        { const L = (detail ? 26 : 30) * k, a0 = Math.atan2(-Math.cos(VIEW.yaw), -Math.sin(VIEW.yaw)); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(hx, hz); c.arc(hx, hz, L, a0 - .5, a0 + .5); c.closePath(); c.fill(); }
        c.save(); c.translate(hx, hz); c.rotate(-ry + Math.PI);
        c.fillStyle = '#E63946'; c.strokeStyle = '#fff'; c.lineWidth = detail ? 4 : 2.5;
        c.beginPath(); c.moveTo(0, -hs); c.lineTo(hs * .75, hs * .7); c.lineTo(0, hs * .35); c.lineTo(-hs * .75, hs * .7); c.closePath(); c.fill(); c.stroke();
        c.restore();
        // compass
        const cr = detail ? 30 : 0;
        if (detail) { c.fillStyle = '#fff'; c.beginPath(); c.arc(S2 - 50, 50, cr, 0, 7); c.fill(); c.fillStyle = '#E63946'; c.font = 'bold 30px Fredoka, sans-serif'; c.fillText('N', S2 - 50, 52); }
      }
      const listEl = big.querySelector('.bm-list');
      listEl.innerHTML = SPOTS.map((s2, i) => `<button class="bm-item ${s2.open ? '' : 'locked'}" data-i="${i}"><i style="background:${colOf(s2)}">${ICON[s2.key]}</i><span><b>${(i < 4 ? (i + 1) + '. ' : '') + NAMES[s2.key]}</b>${msOn() ? `<small>${s2.ms}</small>` : ''}</span>${s2.done ? '<em>\u2605</em>' : s2.open ? '' : '<em>\u{1F512}</em>'}</button>`).join('');
      const openBig = on => { big.hidden = !on; if (on) draw(cvB, true); };
      listEl.querySelectorAll('.bm-item').forEach(b => b.onclick = () => { S.sfx('click'); openBig(false); goTo(SPOTS[+b.dataset.i]); });
      mm.onclick = e => { e.stopPropagation(); S.sfx('click'); openBig(true); };
      big.querySelector('.bm-x').onclick = () => { S.sfx('click'); openBig(false); };
      big.addEventListener('pointerdown', e => { if (e.target === big) openBig(false); });
      cvB.addEventListener('pointerdown', e => {
        const r = cvB.getBoundingClientRect(), S2 = cvB.width, { k, ox, oz } = view(cvB, true);
        const mx = (e.clientX - r.left) / r.width * S2, mz = (e.clientY - r.top) / r.height * S2;
        let best = null, bd = 50;
        SPOTS.forEach(s2 => { const d = Math.hypot(S2 / 2 + (s2.x - ox) * k - mx, S2 / 2 + (s2.z - oz) * k - mz); if (d < bd) { bd = d; best = s2; } });
        if (best) { S.sfx('click'); openBig(false); goTo(best); return; }
        const wx = (mx - S2 / 2) / k + ox, wz = (mz - S2 / 2) / k + oz;
        if (Math.hypot(wx, wz) < edgeAt(wx, wz) - 1.5 && !MAPG.wet(wx, wz, .6)) { openBig(false); target = V3(wx, 0, wz); pending = null; marker.position.set(wx, .06, wz); marker.visible = true; }
      });
      let mmT = 0;
      draw(cvS, false);
      W3.onTick(dt => { mmT -= dt; if (mmT <= 0) { mmT = .1; draw(cvS, false); if (!big.hidden) draw(cvB, true); } });
    }
    botApi.map = { hero, spots: SPOTS, goTo, walk: (x, z) => { target = V3(x, 0, z); pending = null; }, info: () => ({ target, pending: !!pending, entering, goal: curGoal && { x: +curGoal.x.toFixed(1), z: +curGoal.z.toFixed(1) } }) };
    W3.onGround(p => {
      if (entering || !p) return;
      const r = Math.hypot(p.x, p.z) || .01, E = edgeAt(p.x, p.z) - 1.5;
      if (r > E && !onIsle(p) && !onStrip(p)) { p.x *= E / r; p.z *= E / r; }
      { const lm = lakeAt(p.x, p.z) + 1, r2 = Math.hypot(p.x, p.z) || .01; if (r2 < lm) { if (r2 < .05) p.z = .05; const k2 = lm / Math.max(.05, Math.hypot(p.x, p.z)); p.x *= k2; p.z *= k2; } }
      { const rn = riverNear(p.x, p.z), off = RIVER.w / 2 + .8; if (rn.d < off && !onRiverBridge(Math.hypot(p.x, p.z))) { const dx = p.x - rn.x, dz = p.z - rn.z, d = rn.d || 1; p.x = rn.x + (rn.d ? dx / d : -Math.sin(RIVER.a)) * off; p.z = rn.z + (rn.d ? dz / d : Math.cos(RIVER.a)) * off; } }
      const hitSpot = SPOTS.find(s2 => Math.hypot(p.x - s2.x, p.z - s2.z) < s2.rad + .4);
      if (hitSpot) { goTo(hitSpot); return; }
      OBST.forEach(st => { const dx = p.x - st.x, dz = p.z - st.z, d = Math.hypot(dx, dz) || 1; if (d < st.r + .3) { p.x = st.x + dx / d * (st.r + .4); p.z = st.z + dz / d * (st.r + .4); } });
      target = V3(p.x, 0, p.z); pending = null; stuckT = 0; lastD = 1e9;
      marker.position.set(p.x, .06, p.z); marker.visible = true;
    });
    const keys = {};
    const kd = e => { const k = e.key.toLowerCase(); if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) { keys[k] = true; e.preventDefault(); } };
    const ku = e => { keys[e.key.toLowerCase()] = false; };
    document.addEventListener('keydown', kd); document.addEventListener('keyup', ku);
    onCleanup(() => { document.removeEventListener('keydown', kd); document.removeEventListener('keyup', ku); });
    function enter(s) {
      const i = SPOTS.indexOf(s);
      if (!s.open) {
        S.sfx('wrong'); W3.shake3d(s.model); say('map_locked');
        const d = Math.hypot(s.px, s.pz);
        target = V3(s.px * (1 - 2.2 / d), 0, s.pz * (1 - 2.2 / d)); pending = null;
        return;
      }
      entering = true; target = null;
      act(hero, 'jump'); S.sfx('magic'); spark3(V3(s.px, 1, s.pz), 20);
      state.mapSpot = i; state.fromArcade = false; save();
      if (s.key === 'arcade') { state.seenArcade = true; save(); }
      setTimeout(() => { if (alive(t)) go(s.scene); }, 550);
    }
    const segHits = (ax, az, bx, bz, f) => { const L = Math.hypot(bx - ax, bz - az), n = Math.min(160, Math.ceil(L / .8)); for (let i = 1; i < n; i++) { const q = i / n; if (f(ax + (bx - ax) * q, az + (bz - az) * q)) return true; } return false; };
    const inLake = (x, z) => Math.hypot(x, z) < lakeAt(x, z) + .9;
    const inRiver = (x, z) => riverNear(x, z).d < RIVER.w / 2 + .45 && !onRiverBridge(Math.hypot(x, z));
    const rT = [-Math.sin(RIVER.a), Math.cos(RIVER.a)];
    const sideOf = (x, z) => { const n = riverNear(x, z); return Math.sign((x - n.x) * rT[0] + (z - n.z) * rT[1]) || 1; };
    const WPL = V3(), WPR = V3();
    function detour(hp, goal) {
      if (segHits(hp.x, hp.z, goal.x, goal.z, inLake)) {         // walk round the lake, not into it
        const ha = angOf(hp.x, hp.z), ga = angOf(goal.x, goal.z);
        let dA = ga - ha; while (dA > Math.PI) dA -= Math.PI * 2; while (dA < -Math.PI) dA += Math.PI * 2;
        const a2 = ha + Math.sign(dA || 1) * Math.min(Math.abs(dA), .6), r2 = Math.max(PROM(a2), Math.min(Math.hypot(hp.x, hp.z), Math.hypot(goal.x, goal.z)));
        goal = V3(Math.cos(a2) * r2, 0, Math.sin(a2) * r2);
      }
      if (segHits(hp.x, hp.z, goal.x, goal.z, inRiver)) {        // cross the river on the nearest bridge
        const hr = Math.hypot(hp.x, hp.z), gr = Math.hypot(goal.x, goal.z);
        const br = RIVER.bridges.map(([a0, a1]) => (a0 + a1) / 2).reduce((b1, b2) => Math.abs(hr - b2) + Math.abs(gr - b2) < Math.abs(hr - b1) + Math.abs(gr - b1) ? b2 : b1);
        const c = RIVER.at(br), sd = sideOf(goal.x, goal.z), off = RIVER.w / 2 + 1.3;
        WPR.set(c[0] + rT[0] * sd * off, 0, c[1] + rT[1] * sd * off);
        if ((riverNear(hp.x, hp.z).d < off - .2 && onRiverBridge(hr))) return WPR;
        WPL.set(c[0] - rT[0] * sd * off, 0, c[1] - rT[1] * sd * off);
        return Math.hypot(hp.x - WPL.x, hp.z - WPL.z) < .5 ? WPR : WPL;
      }
      return goal;
    }
    // ---- the camera: zoom (wheel, pinch, + / -), turn (drag, two-finger twist, buttons, Q / E) and tilt up / down (drag, buttons, R / F) ----
    const CAM = V3(), DIST = 16.65, TILT0 = .7217, TILT_MIN = .3, TILT_MAX = 1.35;      // TILT0: the normal view, about 41 degrees
    const PI2 = Math.PI * 2, clampTilt = p => Math.max(TILT_MIN, Math.min(TILT_MAX, p));
    let zoom = Math.max(.5, Math.min(2.2, state.camZoom || 1)), zoomT = zoom, yawT = 0, zsT = 0, tilt = clampTilt(state.camTilt || TILT0), tiltT = tilt, looking = 0;
    const camOff = () => { const h = Math.cos(tilt) * DIST * zoom; CAM.set(Math.sin(VIEW.yaw) * h, Math.sin(tilt) * DIST * zoom, Math.cos(VIEW.yaw) * h); };
    camOff();
    const keepCam = () => { clearTimeout(zsT); zsT = setTimeout(() => { state.camZoom = Math.round(zoomT * 100) / 100; state.camTilt = Math.round(tiltT * 1000) / 1000; save(); }, 700); };
    const setZoom = z => { zoomT = Math.max(.5, Math.min(2.2, z)); keepCam(); };
    const setTilt = p => { tiltT = clampTilt(p); keepCam(); };
    {
      const sceneDiv = document.getElementById('scene'), stageEl = document.getElementById('stage');
      const onWheel = e => { e.preventDefault(); setZoom(zoomT * Math.exp(Math.max(-120, Math.min(120, e.deltaY)) * .0016)); };
      /* one finger (or the mouse): a tap walks there, a drag looks around. Two fingers: pinch to zoom, twist to turn. */
      const touches = new Map(); let pinch = null, look = null;
      const two = () => { const [a, b] = [...touches.values()]; return [Math.hypot(b[0] - a[0], b[1] - a[1]), Math.atan2(b[1] - a[1], b[0] - a[0])]; };
      const pd = e => {
        if (!/^(touch|mouse|pen)$/.test(e.pointerType) || e.target !== sceneDiv || e.button > 0) return;
        e.stopPropagation();                   // wait: is it a tap or a drag?
        touches.set(e.pointerId, [e.clientX, e.clientY]);
        if (touches.size >= 2) { look = null; const [d, ang] = two(); pinch = { d, ang, z: zoomT, y: yawT }; }
        else look = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false, far: e.pointerType === 'mouse' ? 6 : 12 };
      };
      const pm = e => {
        if (!touches.has(e.pointerId)) return;
        touches.set(e.pointerId, [e.clientX, e.clientY]);
        if (pinch && touches.size >= 2) { const [d, ang] = two(); setZoom(pinch.z * pinch.d / Math.max(20, d)); let da = ang - pinch.ang; while (da > Math.PI) da -= PI2; while (da < -Math.PI) da += PI2; yawT = pinch.y + da; looking = .25; return; }
        if (!look || look.id !== e.pointerId) return;
        if (!look.moved) { if (Math.hypot(e.clientX - look.sx, e.clientY - look.sy) < look.far) return; look.moved = true; look.x = e.clientX; look.y = e.clientY; return; }
        const k = 1 / (scale * 720);           // the same feeling on every screen size
        yawT -= (e.clientX - look.x) * k * 3.4; setTilt(tiltT + (e.clientY - look.y) * k * 2.2);
        look.x = e.clientX; look.y = e.clientY; looking = .25;
      };
      const pu = e => {
        if (!touches.delete(e.pointerId)) return;
        if (touches.size < 2) pinch = null;
        const L2 = look; if (L2 && L2.id === e.pointerId) look = null;
        if (L2 && L2.id === e.pointerId && !L2.moved && e.type === 'pointerup') sceneDiv.dispatchEvent(new PointerEvent('pointerdown', { bubbles: false, clientX: L2.sx, clientY: L2.sy, pointerId: e.pointerId }));     // a tap: walk there
      };
      const camDo = k => {
        if (k === 'in') setZoom(zoomT / 1.25); else if (k === 'out') setZoom(zoomT * 1.25);
        else if (k === 'l') yawT -= Math.PI / 4; else if (k === 'r') yawT += Math.PI / 4;
        else if (k === 'up') setTilt(tiltT + .2); else if (k === 'down') setTilt(tiltT - .2);
        else { yawT = Math.round(yawT / PI2) * PI2; setTilt(TILT0); setZoom(1); }
      };
      const CK = { q: 'l', e: 'r', r: 'up', f: 'down', '+': 'in', '=': 'in', '-': 'out', _: 'out' };
      const camKey = e => { if (e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA)$/.test(e.target.tagName || '')) return; const k = CK[e.key.toLowerCase()]; if (k) camDo(k); };
      sceneDiv.addEventListener('wheel', onWheel, { passive: false });
      stageEl.addEventListener('pointerdown', pd, true); window.addEventListener('pointermove', pm, true);
      window.addEventListener('pointerup', pu, true); window.addEventListener('pointercancel', pu, true);
      document.addEventListener('keydown', camKey);
      onCleanup(() => { sceneDiv.removeEventListener('wheel', onWheel); stageEl.removeEventListener('pointerdown', pd, true); window.removeEventListener('pointermove', pm, true); window.removeEventListener('pointerup', pu, true); window.removeEventListener('pointercancel', pu, true); document.removeEventListener('keydown', camKey); clearTimeout(zsT); });
      // the camera buttons fold away behind one round button (the game remembers if they were open)
      const EYE = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 10h5l2-3h8l2 3h5a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V12a2 2 0 0 1 2-2z" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/><circle cx="16" cy="17.5" r="5" fill="none" stroke="currentColor" stroke-width="2.6"/></svg>';
      const CB = [['in', 'Zoom in', '+'], ['out', 'Zoom out', '&minus;'], ['l', 'Turn left (Q)', '&#x27F2;'], ['r', 'Turn right (E)', '&#x27F3;'], ['up', 'Look from higher (R)', '&#x25B2;'], ['down', 'Look from lower (F)', '&#x25BC;'], ['n', 'Normal view', 'N']];
      const pad = add(`<div class="cam-pad"><button class="cam-tog" aria-label="Camera buttons" title="Camera">${EYE}<b>&times;</b></button><div class="cam-more">${CB.map(([k, tx, ic]) => `<button data-k="${k}" aria-label="${tx}" title="${tx}">${ic}</button>`).join('')}</div></div>`);
      const tog = pad.querySelector('.cam-tog');
      const showCam = on => { pad.classList.toggle('open', on); tog.setAttribute('aria-expanded', on); };
      showCam(!!state.camOpen);
      tog.onclick = e => { e.stopPropagation(); S.sfx('click'); state.camOpen = !state.camOpen; save(); showCam(state.camOpen); };
      pad.querySelectorAll('.cam-more button').forEach(b => b.onclick = e => { e.stopPropagation(); S.sfx('click'); camDo(b.dataset.k); });
    }
    // ---- the joystick (phones and tablets): push it a little to walk, push it far to run ----
    const stick = { x: 0, y: 0 };
    if (window.IS_TOUCH) {
      const joy = add(`<div class="joy" role="img" aria-label="Joystick: drag to walk"><i class="joy-a"></i><i class="joy-a"></i><i class="joy-a"></i><i class="joy-a"></i><div class="joy-knob"></div></div>`), knob = joy.querySelector('.joy-knob');
      let id = null;
      const setJoy = (x, y) => { stick.x = x; stick.y = y; knob.style.transform = `translate(${x * 62}px, ${y * 62}px)`; };
      const at = e => {
        const r = joy.getBoundingClientRect(), R2 = r.width / 2; let x = (e.clientX - r.left - R2) / (R2 * .75), y = (e.clientY - r.top - R2) / (R2 * .75);
        const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
        setJoy(x, y);
      };
      const off = e => { if (e && e.pointerId !== id) return; id = null; joy.classList.remove('on'); setJoy(0, 0); };
      joy.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (id !== null) return; id = e.pointerId; try { joy.setPointerCapture(id); } catch (er) { /* ignore */ } joy.classList.add('on'); at(e); });
      joy.addEventListener('pointermove', e => { if (e.pointerId === id) at(e); });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => joy.addEventListener(ev, off));
      const blur = () => off();
      window.addEventListener('blur', blur); onCleanup(() => window.removeEventListener('blur', blur));
    }
    W3.onTick(dt => {
      let mx = 0, mz = 0;
      if (keys.arrowup || keys.w) mz -= 1; if (keys.arrowdown || keys.s) mz += 1;
      if (keys.arrowleft || keys.a) mx -= 1; if (keys.arrowright || keys.d) mx += 1;
      let push = 1;                            // how far the joystick is pushed: 0.4 (walk) to 1 (run)
      { const l = Math.hypot(stick.x, stick.y); if (!mx && !mz && l > .16) { mx = stick.x; mz = stick.y; push = Math.min(1, .4 + (l - .16) * .85); } }
      if (mx || mz) { const cy = Math.cos(VIEW.yaw), sy = Math.sin(VIEW.yaw); [mx, mz] = [mx * cy + mz * sy, -mx * sy + mz * cy]; }     // "up" always walks away from the camera
      if (entering) { mx = mz = 0; }
      if (mx || mz) { target = null; pending = null; marker.visible = false; }
      else if (target) {
        // to reach Candy Island (or come back) Sihat walks over the bridge
        const hp = hero.position;
        let goal = target;
        const isleIdx = p => ISLES.findIndex(I => I.onIsle(p)), stripIdx = p => ISLES.findIndex(I => I.onStrip(p));
        const ti = isleIdx(target) >= 0 ? isleIdx(target) : onMain(target) ? -1 : stripIdx(target);
        if (!onMain(hp)) {                       // on a bridge or a small island
          const hi = isleIdx(hp) >= 0 ? isleIdx(hp) : stripIdx(hp), I = ISLES[hi];
          if (I && ti !== hi) goal = I.onIsle(hp) && !I.onStrip(hp) ? I.WP_B : I.WP_A;
          else if (I && !I.onIsle(hp) && I.onIsle(target)) goal = I.WP_B;
        } else if (ti >= 0) {
          const I = ISLES[ti];
          goal = I.onIsle(target) ? (I.onStrip(hp) ? I.WP_B : I.WP_A) : (I.onStrip(hp) ? target : I.WP_A);
        }
        goal = detour(hp, goal);
        if (goal !== curGoal) { curGoal = goal; lastD = 1e9; stuckT = 0; }
        if (goal !== target) { const gx = goal.x - hp.x, gz = goal.z - hp.z, gd = Math.hypot(gx, gz) || 1; mx = gx / gd; mz = gz / gd; }
        const dx = target.x - hero.position.x, dz = target.z - hero.position.z, d = Math.hypot(dx, dz);
        if (goal !== target) { /* still on the way */ }
        else if (d < .15) { target = null; marker.visible = false; if (pending) { const s = pending; pending = null; enter(s); } }
        else { mx = dx / d; mz = dz / d; }
      }
      const moving = !!(mx || mz);
      if (moving) {
        const ox = hero.position.x, oz = hero.position.z;
        const l = Math.hypot(mx, mz), sp = (town.riding() ? town.speed() * 1.15 : 10.5) * push * dt;
        // slide round trees, stalls and buildings instead of pushing into them (that made Sihat shake and get stuck)
        let vx = mx / l, vz = mz / l;
        const solid = OBST.concat(SPOTS.map(s2 => ({ x: s2.x, z: s2.z, r: s2.rad })));
        solid.forEach(st => {
          const dx = ox - st.x, dz = oz - st.z, d = Math.hypot(dx, dz);
          if (d > st.r + .7 || d < 1e-4) return;
          const nx = dx / d, nz = dz / d, dot = vx * nx + vz * nz;
          if (dot >= 0) return;
          vx -= dot * nx; vz -= dot * nz;
          let L2 = Math.hypot(vx, vz);
          if (L2 < .3) { const side = (mx * nz - mz * nx) >= 0 ? 1 : -1; vx = -nz * side; vz = nx * side; L2 = 1; }
          vx /= L2; vz /= L2;
        });
        hero.position.x += vx * sp; hero.position.z += vz * sp;
        // walking but getting nowhere for a moment: stop (or go in, if we were heading to a place)
        if (target) {
          const G = curGoal || target, dNow = Math.hypot(G.x - hero.position.x, G.z - hero.position.z);
          stuckT = dNow > lastD - sp * .25 ? stuckT + dt : Math.max(0, stuckT - dt * 2); lastD = dNow;
          if (stuckT > .9) { stuckT = 0; lastD = 1e9; marker.visible = false; const pd = pending; target = null; pending = null; if (pd && !entering) enter(pd); }
        } else { stuckT = 0; lastD = 1e9; }
        const want = Math.atan2(mx, mz);
        let dr = want - hero.rotation.y; while (dr > Math.PI) dr -= Math.PI * 2; while (dr < -Math.PI) dr += Math.PI * 2;
        hero.rotation.y += dr * Math.min(1, dt * 12);
        // stay on the island and out of the buildings
        const hp = hero.position;
        if (!onMain(hp) && !onStrip(hp) && !onIsle(hp)) {
          if (Math.hypot(ox, oz) < edgeAt(ox, oz) - 1.2) { const r = Math.hypot(hp.x, hp.z), e = edgeAt(hp.x, hp.z) - 1.2; hp.x *= e / r; hp.z *= e / r; }
          else { hp.x = ox; hp.z = oz; }
        }
        OBST.forEach(st => { const dx = hp.x - st.x, dz = hp.z - st.z, d = Math.hypot(dx, dz); if (d < st.r) { hp.x = st.x + dx / d * st.r; hp.z = st.z + dz / d * st.r; } });
        SPOTS.forEach(s => { const dx = hero.position.x - s.x, dz = hero.position.z - s.z, d = Math.hypot(dx, dz); if (d < s.rad) { hero.position.x = s.x + dx / d * s.rad; hero.position.z = s.z + dz / d * s.rad; } });
        // keep out of the lake and the river (except on the bridges)
        { const hr = Math.hypot(hp.x, hp.z) || .01, lm = lakeAt(hp.x, hp.z) + .7; if (hr < lm) { hp.x *= lm / hr; hp.z *= lm / hr; } }
        { const rn = riverNear(hp.x, hp.z), off = RIVER.w / 2 + .35; if (rn.d < off && !onRiverBridge(Math.hypot(hp.x, hp.z))) { const so = sideOf(ox, oz); const dx = rn.d > .05 ? (hp.x - rn.x) / rn.d : rT[0] * so, dz = rn.d > .05 ? (hp.z - rn.z) / rn.d : rT[1] * so; hp.x = rn.x + dx * off; hp.z = rn.z + dz * off; } }
      }
      const want2 = town.riding() ? 'ride' : moving ? 'run' : 'idle';
      if (!entering && hero.userData.anim !== want2 && hero.userData.anim !== 'cheer') act(hero, want2);
      { const I = ISLES.find(I2 => I2.onDeck(hero.position)); hero.position.y = I ? I.yAt(I.t(hero.position)) + .035 : 0; }
      town.tick(dt, hero, moving);
      // walking into a glowing ring opens the place
      SPOTS.forEach((s, i) => {
        const d = Math.hypot(hero.position.x - s.px, hero.position.z - s.pz);
        // (only the place Sihat is heading for: walking past another place's ring on the way does not open it)
        const wantIt = pending ? pending === s : !target || Math.hypot(target.x - s.px, target.z - s.pz) < 1.6;
        if (d < 1.0 && !inside[i] && !entering && wantIt) { inside[i] = true; enter(s); }
        else if (d > 1.7) inside[i] = false;
      });
      fadeT -= dt;
      if (fadeT <= 0) {
        fadeT = .08;
        const c = W3.camera.position, hx = hero.position.x, hz = hero.position.z, sx = hx - c.x, sz = hz - c.z, L = sx * sx + sz * sz || 1;
        FADERS.forEach(F => {
          const q = ((F.x - c.x) * sx + (F.z - c.z) * sz) / L;
          const lineY = c.y + (1.2 - c.y) * Math.max(0, Math.min(1, q));
          const near = (q > -.05 && q < .97 && Math.hypot(F.x - (c.x + sx * q), F.z - (c.z + sz * q)) < F.r && F.h > lineY - 1.5) || (F.h > 6 && Math.hypot(F.x - c.x, F.z - c.z) < F.r + 4.5);
          const want = near ? (F.big ? .28 : .2) : 1;
          if (F.op === undefined) F.op = 1;
          if (Math.abs(F.op - want) < .01) return;
          if (!F.own) { F.own = []; F.o.traverse(n => { if (n.isMesh && !Array.isArray(n.material)) { n.material = n.material.clone(); F.own.push([n.material, n.material.opacity, n.material.transparent, n.material.depthWrite]); } }); }
          F.op += (want - F.op) * .45; if (Math.abs(F.op - want) < .03) F.op = want;
          F.own.forEach(([m, o0, t0, d0]) => { m.transparent = t0 || F.op < 1; m.opacity = o0 * F.op; m.depthWrite = F.op >= 1 ? d0 : false; });
        });
      }
      looking = Math.max(0, looking - dt);
      if (Math.abs(zoomT - zoom) > .001 || Math.abs(yawT - VIEW.yaw) > .001 || Math.abs(tiltT - tilt) > .001) {
        const q = Math.min(1, dt * (looking ? 18 : 6)); zoom += (zoomT - zoom) * Math.min(1, dt * 7); VIEW.yaw += (yawT - VIEW.yaw) * q; tilt += (tiltT - tilt) * q; camOff();
      }
      if (follow) {
        const want = hero.position.clone().add(CAM);
        const c = W3.camera.position; c.lerp(want, Math.min(1, dt * (looking ? 14 : 3)));       // follow the finger closely while it drags
        W3.camLook.lerp(hero.position.clone().add(V3(0, 1, 0)), Math.min(1, dt * 4));
      }
    });
    // a quick fly-in from above, then the camera follows Sihat
    const end = hero.position.clone().add(CAM);
    W3.setCam([end.x, end.y, end.z], [hero.position.x, 1, hero.position.z], 1600).then(() => { follow = true; });
    // merge everything that stands still into a few big meshes, so the map runs smoothly
    marker.userData.noBake = true; FADERS.forEach(F => { F.o.userData.bakeUnit = true; });
    // (twice: first after the buildings have popped in, then again for anything that settled later)
    // On an iPhone nothing is drawn until this is done: showing 5,000 loose parts first needs far too much memory.
    let showIsle = () => {};
    if (W3.quality) {
      const cover = add(`<div class="isle-wait"><i></i><span>Getting the island ready&hellip;${msOn() ? '<small>Menyediakan pulau&hellip;</small>' : ''}</span></div>`);
      W3.hold(true); W3.crumb('map-build');
      showIsle = () => { if (!alive(t) || !cover.isConnected || cover.classList.contains('off')) return; W3.hold(false); W3.crumb('map'); cover.classList.add('off'); setTimeout(() => cover.remove(), 400); };
      const late = setTimeout(showIsle, 12000); onCleanup(() => clearTimeout(late));      // never stay behind the cover
    }
    W3.wait(1800).then(() => alive(t) && W3.bakeWatch(W3.world, 1200)).then(r => { showIsle(); if (DEMO && r) window.__baked = [r]; return alive(t) && W3.wait(3000); })
      .then(() => alive(t) && W3.bakeWatch(W3.world, 1500)).then(r => { if (DEMO && r && window.__baked) window.__baked.push(r); });

    add(`<div class="badge-bar">${order.map(k => A.badge(k, state.badges[k])).join('')}</div>`);
    const nBook = Object.keys(state.book).length, nAll = BOOK_FOODS.length + BOOK_ACTS.length;
    const book = add(`<button class="btn small book-btn">${A.icon('book')}<span>Hero Book<small>${nBook} / ${nAll}</small></span></button>`);
    book.onclick = () => { S.sfx('click'); go('book'); };
    const arc = add(`<button class="btn small arcade-btn">${rankChip(state.xp)}${state.seenArcade ? '' : '<span class="new">NEW</span>'}</button>`);
    arc.onclick = () => { S.sfx('click'); state.seenArcade = true; save(); go('arcade'); };
    if (state.hard) add('<div class="hard-chip">HARD MODE</div>');
    const story = add(`<button class="btn small story-btn">&#9654;&#xFE0E; Story</button>`);
    const me = add(`<button class="btn small me-btn map-me">&#9998; My Hero &amp; World<small>Wira &amp; Dunia</small></button>`);
    me.onclick = () => { S.sfx('click'); go('create', 'map'); };
    town.attach(hero);
    story.onclick = () => { S.sfx('click'); go('intro'); };
    add(window.IS_TOUCH ? `<div class="walk-tip card">Joystick: walk &middot; Drag the screen: look around &middot; Step into a glowing circle!<small>Joystick: berjalan &middot; Seret skrin: lihat sekeliling</small></div>`
      : `<div class="walk-tip card">Click the ground to walk &middot; Arrow keys / WASD &middot; Drag to look around!<small>Klik tanah untuk berjalan &middot; Masuk ke bulatan bercahaya</small></div>`);
    if (firstOpen === -1) {
      const cert = add(`<button class="btn green pulse cert-btn">Get My Certificate!</button>`);
      cert.onclick = () => { S.sfx('click'); go('certificate'); };
    }
    mapMenu();
    say('map' + (firstOpen === -1 ? 5 : firstOpen));
  };

  /* ---------- Level 1: Everyday or Sometimes? (3D market) ---------- */
  SCENES.level1 = async function (t, arg) {
    /* Market Sort v2: a conveyor belt brings food faster and faster; sort each one before it falls off the end */
    const HARD = !!state.hard;
    const pool = kind => { const all = shuffle(window.L1_POOL.filter(id => FOODS[id].kind === kind)); const sw = all.find(id => FOODS[id].sarawak); return (sw ? [sw] : []).concat(all.filter(id => id !== sw)).slice(0, 9); };
    let ORDER = shuffle(pool('everyday').concat(pool('sometimes')));
    if (FOODS[ORDER[0]].kind === 'sometimes') ORDER.push(ORDER.shift());   // start with an easy everyday food
    const N = ORDER.length;
    W3.reset({ cam: [0, 5.6, 11.4], look: [0, 1.6, -1.5], fogNear: 25, fogFar: 70 });
    SETS.market();
    add(`<div class="level-title">Market Sort Rush<small>Susun Makanan Pantas</small></div>`);
    const dots = add(`<div class="progress">${ORDER.map(() => '<i></i>').join('')}</div>`);
    const Z = 1.2, ZS = -11, ZE = Z + .5, TOP = 1.05;
    // the conveyor belt
    const belt = W3.group(0, 0, 0, W3.world);
    const blen = ZE - ZS + 1.2, bz = (ZS + ZE) / 2;
    W3.mesh(W3.box(2.2, .9, blen), '#5C6B73', 0, .45, bz, belt);
    W3.mesh(W3.box(1.8, .06, blen), '#2B2D42', 0, .93, bz, belt);
    [-1.15, 1.15].forEach(x => W3.mesh(W3.box(.16, .3, blen), '#FFD166', x, 1.05, bz, belt));
    for (let z = ZS; z <= ZE; z += 3) [-1.05, 1.05].forEach(x => W3.mesh(W3.box(.3, .9, .3), '#3D4A52', x, .45, z, belt));
    const slats = [];
    for (let z = ZS; z <= ZE; z += .8) { const sl = W3.mesh(W3.box(1.7, .04, .12), '#495867', 0, .97, z, belt); sl.castShadow = false; slats.push(sl); }
    const arrow = W3.label('START', null, { size: .34, bg: '#264653', color: '#FFD166', border: '#FFD166' }); put(arrow, 0, 2.2, ZS);
    // the end of the belt: a red line where food falls off
    const edge = W3.mesh(W3.box(1.8, .07, .18), W3.M('#E63946', { emissive: '#7a0000' }), 0, .98, ZE - .1, belt); edge.castShadow = false;
    const mkB = (x, color, title, ms, bg, key) => {
      const g = W3.group(x, 0, Z, W3.world);
      g.add(W3.basket(color, 1.3));
      const l = W3.label(title, ms, { size: .5, bg, color: '#ffffff', subColor: '#ffffff', border: '#ffffff' }); put(l, 0, 2.5, 0, g);
      const k = W3.label(key, null, { size: .34, bg: '#ffffff', color: bg, border: bg }); put(k, 0, 1.75, .9, g);
      const glow = W3.ring(1.9, '#FFD166'); glow.visible = false; g.add(glow);
      g.userData.glow = glow; g.userData.n = 0;
      return g;
    };
    const bEvery = mkB(-4.2, '#52B788', 'Everyday Food', 'Makanan Harian', '#2D8A5B', '\u2190 / A');
    const bSome = mkB(4.2, '#F4A261', 'Sometimes Food', 'Makanan Kadang-kadang', '#D9772B', 'D / \u2192');
    const hero = kidAt('sihat', -2.1, Z + .9, 'idle', .25);
    const hud = add(`<div class="ms-hud card"><span class="ms-score">${A.bigStar()}<b>0</b></span><span class="ms-combo">Combo <b>0</b></span><span class="ms-mult">x1</span></div>`);
    const pads = add(`<div class="ms-pads"><button class="ms-pad every">&#9664;&#xFE0E; Everyday<small>Harian</small></button><button class="ms-pad some">Sometimes &#9654;&#xFE0E;<small>Kadang-kadang</small></button></div>`);
    let next = 0, sorted = 0, mistakes = 0, dropped = 0, combo = 0, maxCombo = 0, pts = 0, live = false, rush = false, gapLeft = 0;
    // speed surges: the belt suddenly goes TURBO or SLOW-MO for a few seconds
    let surge = 1, surgeTo = 1, surgeT = 0, nextSurge = HARD ? 5 : 7, surgeKind = '';
    const meter = add(`<div class="ms-meter card"><span>Belt speed</span><div class="bar"><i></i></div><b></b></div>`);
    function setSurge(kind) {
      surgeKind = kind; stage.classList.remove('ms-fast', 'ms-slow');
      const col = kind === 'fast' ? '#E63946' : kind === 'slow' ? '#4D96FF' : '#495867';
      slats.forEach(sl => { sl.material = W3.M(col); });
      if (kind) stage.classList.add('ms-' + kind);
      meter.querySelector('b').textContent = kind === 'fast' ? 'TURBO!' : kind === 'slow' ? 'SLOW-MO' : '';
    }
    onCleanup(() => stage.classList.remove('ms-fast', 'ms-slow'));
    const foods = [];                         // on the belt: { id, tk, lab, z }
    const speed = () => (HARD ? 2.3 : 1.6) + sorted * (HARD ? .09 : .07) + (rush ? .6 : 0);
    const mult = () => Math.min(3, 1 + Math.floor(combo / 5));
    const paintHud = () => {
      hud.querySelector('.ms-score b').textContent = pts; hud.querySelector('.ms-combo b').textContent = combo;
      const m = hud.querySelector('.ms-mult'); m.textContent = 'x' + mult(); m.className = 'ms-mult m' + mult();
    };
    const front = () => foods.filter(f => !f.done).sort((a, b) => b.z - a.z)[0];
    function spawn() {
      const id = ORDER[next++], f = FOODS[id];
      const tk = put(W3.token(id, { r: .74 }), 0, TOP + .74, ZS); W3.popIn(tk, 300, 1);
      const lab = W3.label(f.en, f.ms, { size: .34 }); put(lab, 0, TOP + 1.8, ZS);
      foods.push({ id, tk, lab, z: ZS, done: false });
    }
    const ring = W3.ring(.9, '#FFD166'); ring.visible = false; W3.world.add(ring);
    function settle(fd) {
      fd.done = true; remove3(fd.lab);
      const i = foods.indexOf(fd); if (i >= 0) foods.splice(i, 1);
      const k = sorted + dropped + wrongs; if (dots.children[k - 1]) dots.children[k - 1].classList.add(fd.cls);
      if (next >= N && !foods.length) finish();
    }
    let wrongs = 0;
    function choose(kind) {
      if (!live) return;
      const fd = front(); if (!fd) return;
      const f = FOODS[fd.id], ok = f.kind === kind;
      const right = f.kind === 'everyday' ? bEvery : bSome;
      const tk = fd.tk;
      if (ok) {
        sorted++; combo++; maxCombo = Math.max(maxCombo, combo);
        const p = 10 * mult(); pts += p; fd.cls = 'on';
        S.sfx('correct', Math.min(combo, 6) % 4); act(hero, 'jump', 700);
        float3(V3(right.position.x, 3.6, Z), combo >= 5 ? `+${p}  Combo ${combo}!` : `+${p}`, combo >= 5 ? 'combo' : '', 0);
        if (combo === 5 || combo === 10) { S.sfx('magic'); floatText(640, 200, combo === 5 ? 'Combo x2 points!' : 'MAX COMBO x3!', 'combo'); }
      } else {
        wrongs++; mistakes++; combo = 0; fd.cls = 'bad';
        S.sfx('wrong'); act(hero, 'worried', 800); right.userData.glow.visible = true; setTimeout(() => { right.userData.glow.visible = false; }, 900);
        float3(V3(0, 3.4, fd.z), `${f.en} = ${f.kind} food`, 'bad', 0);
        say('fact_' + fd.id);
      }
      unlock(fd.id);
      const n = right.userData.n++;
      const dest = W3.worldPos(right).add(V3(-.5 + (n % 3) * .5, 1.05 + Math.min(4, Math.floor(n / 3)) * .22, -.1 + (n % 2) * .2));
      W3.flyArc(tk, tk.position.clone(), dest, 420, 1.3).then(() => spark3(dest, ok ? 10 : 4));
      W3.tween(420, k => tk.scale.setScalar(1 - k * .55));
      settle(fd); paintHud();
    }
    [[bEvery, 'everyday'], [bSome, 'sometimes']].forEach(([b, kind]) => W3.tappable(b, () => choose(kind)));
    pads.querySelector('.every').addEventListener('pointerdown', e => { e.preventDefault(); choose('everyday'); });
    pads.querySelector('.some').addEventListener('pointerdown', e => { e.preventDefault(); choose('sometimes'); });
    const key = e => {
      if (W3.paused || e.repeat) return;
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') choose('everyday');
      if (k === 'arrowright' || k === 'd') choose('sometimes');
    };
    document.addEventListener('keydown', key); onCleanup(() => document.removeEventListener('keydown', key));
    W3.onTick((dt, tm) => {
      if (!live || W3.paused) return;
      // surges
      nextSurge -= dt;
      if (nextSurge <= 0 && surgeT <= 0 && sorted >= 3) {
        const fast = Math.random() < .55;
        surgeTo = fast ? (HARD ? 2.1 : 1.85) : .4; surgeT = fast ? 2.6 : 3.2;
        setSurge(fast ? 'fast' : 'slow');
        S.sfx(fast ? 'whoosh' : 'magic'); floatText(640, 230, fast ? 'TURBO! Super fast!' : 'SLOW-MO... phew!', fast ? 'bad' : 'combo');
        nextSurge = (HARD ? 4.5 : 6) + Math.random() * 5;
      }
      if (surgeT > 0) { surgeT -= dt; if (surgeT <= 0) { surgeTo = 1; setSurge(''); } }
      surge += (surgeTo - surge) * Math.min(1, dt * 5);
      const v = speed() * surge, step = v * dt;
      meter.querySelector('i').style.width = Math.min(100, v / 6 * 100) + '%';
      slats.forEach(sl => { sl.position.z += step; if (sl.position.z > ZE) sl.position.z -= (ZE - ZS); });
      gapLeft -= step;
      if (next < N && gapLeft <= 0) { spawn(); gapLeft = Math.max(HARD ? 2.0 : 2.4, 4.2 - sorted * .12); }
      if (!rush && N - next <= 5 && next >= N - 5 && sorted > 3) { rush = true; S.sfx('go'); floatText(640, 250, 'RUSH! Last 5 foods!', 'combo'); }
      foods.forEach(fd => {
        if (fd.done) return;
        fd.z += step; fd.tk.position.z = fd.z; fd.lab.position.z = fd.z; fd.tk.rotation.y = Math.sin(tm * 2 + fd.z) * .4;
        if (fd.z > ZE) {             // fell off the end
          dropped++; mistakes++; combo = 0; fd.cls = 'bad';
          S.sfx('wrong'); act(hero, 'worried', 700);
          const tk = fd.tk, y0 = tk.position.y;
          W3.tween(500, k => { tk.position.y = y0 - k * 1.2; tk.position.z = ZE + k * .8; tk.rotation.x = k * 2; }).then(() => remove3(tk));
          float3(V3(0, 2.6, ZE), 'Too slow!', 'bad', 0);
          if (window.HELPER) window.HELPER.say(`${FOODS[fd.id].en} is ${FOODS[fd.id].kind === 'everyday' ? 'an EVERYDAY' : 'a SOMETIMES'} food. Be quick!`, 'warn', true);
          settle(fd); paintHud();
        }
      });
      const fr = front();
      ring.visible = !!fr; if (fr) { ring.position.set(0, TOP + .02, fr.z); ring.scale.setScalar(1 + Math.sin(tm * 8) * .06); }
      const danger = fr && fr.z > ZE - 2.2; edge.material.emissive && edge.material.emissive.set(danger && Math.sin(tm * 14) > 0 ? '#ff3030' : '#7a0000');
    });
    botApi.sort = { get front() { const f = front(); return f && { id: f.id, kind: FOODS[f.id].kind, z: f.z }; }, ZE, get live() { return live; }, every: bEvery, some: bSome };

    let finishing = false;
    async function finish() {
      if (finishing) return; finishing = true;
      live = false; ring.visible = false; setSurge('');
      act(hero, 'cheer');
      confetti(50);
      floatText(640, 260, `${sorted} / ${N} sorted! Best combo ${maxCombo}`, 'combo');
      await say('l1_done');
      if (!alive(t)) return;
      // bonus round in the same market
      [bEvery, bSome, belt].forEach(b => vanish(b, 400)); remove3(arrow);
      dots.remove(); hud.remove(); pads.remove(); meter.remove(); setSurge('');
      hero.position.set(0, 0, Z); hero.rotation.y = 0;
      demoResume.catch = () => ({ jump: 'catch', mistakes, maxCombo, dropped });
      const r = await catchRound(t, hero);
      if (alive(t)) award(t, 'food', mistakes + r.lost, null, [
        ['Sort all the food with 2 mistakes or fewer', mistakes <= 2],
        ['Reach a 10 combo (x3 points)', maxCombo >= 10],
        ['Catch 12 or more healthy foods in the bonus round', r.score >= 12]]);
    }

    if (arg && arg.jump === 'catch') {          // straight to the bonus round (after its demo)
      [bEvery, bSome, belt].forEach(b => remove3(b)); remove3(arrow); dots.remove(); hud.remove(); pads.remove(); meter.remove();
      hero.position.set(0, 0, Z); hero.rotation.y = 0;
      mistakes = arg.mistakes || 0; maxCombo = arg.maxCombo || 0;
      demoResume.catch = () => ({ jump: 'catch', mistakes, maxCombo });
      const r = await catchRound(t, hero);
      if (alive(t)) award(t, 'food', mistakes + r.lost, null, [
        ['Sort all the food with 2 mistakes or fewer', mistakes <= 2],
        ['Reach a 10 combo (x3 points)', maxCombo >= 10],
        ['Catch 12 or more healthy foods in the bonus round', r.score >= 12]]);
      return;
    }
    await howTo(t, 'sort');
    helperFor(t, 'sort');
    if (!alive(t)) return;
    say('l1_intro');
    await countdown(t);
    if (!alive(t)) return;
    live = true;
  };

  /* ---------- Level 2: Suku-Suku Separuh plate (3D table) ---------- */
  SCENES.level2 = async function (t) {
    W3.reset({ cam: [.4, 10.5, 7.6], look: [.4, 0, .3], fogNear: 30, fogFar: 80, sunPos: [4, 16, 8] });
    SETS.kitchen();
    add(`<div class="level-title">Suku-Suku Separuh<small>Pinggan Sihat Malaysia</small></div>`);
    const PC = V3(-3, .12, .5), R = 2.9, Y = .9;
    const plate = W3.group(PC.x, 0, PC.z, W3.world);
    W3.mesh(new T3.CylinderGeometry(R + .35, R + .1, .22, 56), '#ffffff', 0, .11, 0, plate);
    const SEC = {};
    [['veg', Math.PI / 2, Math.PI, '#B7E4C7'], ['carb', 0, Math.PI / 2, '#FFE8A3'], ['prot', -Math.PI / 2, Math.PI / 2, '#FBC4BB']].forEach(([k, s, l, c]) => {
      const m = W3.mesh(new T3.CircleGeometry(R, 48, s, l), W3.M(c, { own: true }), 0, .225, 0, plate);
      m.rotation.x = -Math.PI / 2; m.castShadow = false; SEC[k] = m;
    });
    [[0, 0, .06, R * 2], [R / 2, 0, R, .06]].forEach(([x, z, w, d]) => { const ln = W3.mesh(new T3.BoxGeometry(w, .02, d), '#ffffff', x, .24, z, plate); ln.castShadow = false; });
    const secLab = (k, x, z, a, b, c, bg) => { const l = W3.label(`${a} ${b}`, c, { size: .36, bg }); put(l, PC.x + x, 1.2, PC.z + z); };
    secLab('veg', -1.6, -2.9, '\u00bd', 'Fruits & Vegetables', 'Buah & Sayur', '#E9F7EF');
    secLab('carb', 1.7, -2.9, '\u00bc', 'Rice & Bread', 'Nasi & Roti', '#FFF7D6');
    secLab('prot', 1.7, 3.55, '\u00bc', 'Fish & Egg', 'Ikan & Telur', '#FFE9E5');
    add(`<div class="plate-tip card">Drag food to the plate!<small>Seret makanan ke pinggan</small></div>`);
    const L2S = state.hard ? 50 : window.L2_SECONDS;
    const ptimer = add(`<div class="l2-timer card"><span>Chef timer</span><div class="bar"><i></i></div><b>${L2S}</b></div>`);
    let p0 = null, late = false;
    W3.onTick(() => {
      if (p0 === null || busy || late) return;
      const left = L2S - (W3.now() - p0);
      ptimer.querySelector('i').style.width = Math.max(0, left / L2S * 100) + '%';
      ptimer.querySelector('b').textContent = Math.max(0, Math.ceil(left));
      ptimer.classList.toggle('low', left < 15);
      if (left <= 0) { late = true; mistakes += 2; S.sfx('wrong'); floatText(560, 160, "Time's up! Keep going", 'bad'); }
    });
    const SLOTS = { veg: [[-1.75, -.95], [-.75, -.95], [-1.75, .95], [-.75, .95]], carb: [[.8, -1], [1.85, -1]], prot: [[.8, 1], [1.85, 1]] };
    const placed = { veg: 0, carb: 0, prot: 0 };
    const NEED = window.L2_TRAY.filter(id => FOODS[id].group).length;
    let total = 0, busy = false, selected = null, mistakes = 0;
    const sectionAt = p => {
      const dx = p.x - PC.x, dz = p.z - PC.z;
      if (Math.hypot(dx, dz) > R + .3) return null;
      return dx < 0 ? 'veg' : (dz < 0 ? 'carb' : 'prot');
    };
    const light = sec => Object.entries(SEC).forEach(([k, m]) => m.material.emissive.set(k === sec ? '#555533' : '#000000'));
    function select(tk) {
      if (selected) { selected.position.y = Y; }
      selected = tk;
      if (tk) { tk.position.y = Y + .6; S.sfx('pop'); }
    }
    function place(tk, sec) {
      const id = tk.userData.id, f = FOODS[id];
      if (!f.group) {
        S.sfx('wrong'); mistakes++; say('l2_treat');
        spark3(tk, 10, { color: '#bbbbbb' }); vanish(tk, 350); remove3(tk.userData.lab);
        if (selected === tk) selected = null;
        return true;
      }
      if (f.group !== sec) {
        S.sfx('wrong'); mistakes++; say('l2no_' + f.group);
        setTimeout(() => tk.parent && W3.shake3d(tk), 330);
        return false;
      }
      const [ox, oz] = SLOTS[sec][placed[sec]++];
      if (selected === tk) selected = null;
      tk.userData.done = true; remove3(tk.userData.lab);
      const dest = V3(PC.x + ox, .45, PC.z + oz);
      W3.flyArc(tk, tk.position.clone(), dest, 380, .8);
      const rx = tk.rotation.x; W3.tween(380, k => { tk.rotation.x = rx + (-Math.PI / 2 - rx) * k; tk.scale.setScalar(1 - k * .3); });
      S.sfx('correct'); setTimeout(() => spark3(dest, 12), 380);
      total++;
      const p = say('l2ok_' + sec);
      if (total === NEED) { busy = true; p.then(() => alive(t) && drinkStep()); }
      return true;
    }
    window.L2_TRAY.forEach((id, k) => {
      const col = k % 4, row = Math.floor(k / 4);
      const x = 1.6 + col * 1.65, z = -2.6 + row * 2.35;
      const tk = put(W3.token(id, { r: .6 }), x, Y, z);
      tk.rotation.x = -.85;
      const lab = W3.label(FOODS[id].en, null, { size: .26, px: 40 }); put(lab, x, .05, z + .9); tk.userData.lab = lab;
      (botApi.plate = botApi.plate || { tokens: [], drinks: [], at: sec => V3(PC.x + { veg: -1.4, carb: 1.3, prot: 1.3 }[sec], Y, PC.z + { veg: 0, carb: -1.2, prot: 1.2 }[sec]), busy: () => busy }).tokens.push({ tk, id });
      W3.draggable(tk, {
        can: () => !busy && !tk.userData.done, y: Y,
        onStart: () => { if (selected && selected !== tk) select(null); tk.position.y = Y + .4; },
        onMove: p => { tk.position.set(p.x, Y + .4, p.z); light(sectionAt(p)); },
        onDrop: p => { light(null); const sec = sectionAt(p); if (!sec) { tk.position.y = Y; return false; } const ok = place(tk, sec); if (!ok) tk.position.y = Y; return ok; },
        onTap: () => { if (!busy && !tk.userData.done) select(selected === tk ? null : tk); }
      });
    });
    W3.tappable(plate, h => {
      if (busy || !selected) return;
      const sec = sectionAt(h.point);
      if (sec) { const tk = selected; if (!place(tk, sec)) { /* stays selected */ } }
    });

    async function drinkStep() {
      S.sfx('star'); confetti(40);
      const title = add(`<div class="drink-title card">Choose a drink!<small>Pilih minuman</small></div>`);
      say('l2_drink');
      let done = false;
      ['soda', 'water', 'tehTarik'].forEach((id, k) => {
        const x = 2.2 + k * 2.2;
        const tk = put(W3.token(id, { r: .8, ring: '#7CC6FE' }), x, 1.3, .3);
        tk.rotation.x = -.6;
        W3.popIn(tk, 400 + k * 120, 1);
        const lab = W3.label(FOODS[id].en, FOODS[id].ms, { size: .32 }); put(lab, x, .1, 1.6);
        if (botApi.plate) botApi.plate.drinks.push({ tk, id });
        W3.tappable(tk, async () => {
          if (done || tk.userData.wrong) return;
          if (id !== 'water') { S.sfx('wrong'); mistakes++; tk.userData.wrong = true; W3.shake3d(tk); W3.tween(300, q => { tk.rotation.x = -.6 - q * .9; }); say('l2_drink_wrong'); return; }
          done = true;
          S.sfx('correct'); spark3(tk, 16);
          await say('l2_drink_ok');
          if (!alive(t)) return;
          title.remove();
          W3.flyArc(tk, tk.position.clone(), V3(PC.x + R + .9, 1.1, PC.z + 2.2), 500, 1.5);
          W3.tween(500, q => { tk.rotation.x = -.6 + q * .6; tk.scale.setScalar(1 - q * .25); });
          W3.tween(1600, q => { plate.rotation.y = q * Math.PI * 2; plate.position.y = Math.sin(q * Math.PI) * .4; }, 'inOut');
          S.sfx('fanfare');
          await say('l2_done');
          if (alive(t)) award(t, 'plate', mistakes);
        });
      });
    }

    await howTo(t, 'plate');
    if (!alive(t)) return;
    p0 = W3.now();
    hintHand(760, 250, 420, 330);
    say('l2_intro');
  };

  /* ---------- Level 3: Move It! (3D park) ---------- */
  SCENES.level3 = async function (t, arg) {
    W3.reset({ cam: [0, 4.6, 12.5], look: [0, 2, -1], fogNear: 30, fogFar: 90 });
    SETS.park();
    const title = add(`<div class="level-title">Active or Not?<small>Aktif atau Tidak?</small></div>`);
    const hero = kidAt('sihat', -7.4, 2.4, 'idle', .5, 1.1);
    let found = 0, finished = false, mistakes = 0;
    const cards = [];
    const pickAct = on => shuffle(window.ACTIVITIES.filter(a => a.active === on)).slice(0, window.ACTIVITY_EACH);
    shuffle(pickAct(true).concat(pickAct(false))).forEach((a, k) => {
      const col = k % 4, row = Math.floor(k / 4);
      const x = -4.2 + col * 2.95 + (row ? .5 : 0), z = row ? 1.4 : -1.6, y = row ? 1.45 : 2.95;
      const g = W3.group(x, 0, z, W3.world);
      W3.mesh(new T3.CylinderGeometry(.07, .07, y, 8), '#8B5A2B', 0, y / 2, -.12, g);
      const c = W3.token(a.id, { r: .85, shape: 'card', ring: '#ffffff', thick: .12 }); put(c, 0, y + .55, 0, g);
      const lab = W3.label(a.en, a.ms, { size: .3 }); put(lab, 0, y + 1.55, 0, g);
      W3.popIn(g, 300 + k * 80, 1);
      cards.push(g);
      (botApi.active = botApi.active || { cards: [] }).cards.push({ g, active: a.active });
      g.userData.state = '';
      W3.tappable(g, async () => {
        if (finished || g.userData.state) return;
        unlock(a.id);
        if (a.active) {
          g.userData.state = 'right'; S.sfx('correct'); spark3(c, 16); found++;
          W3.tween(600, q => { c.rotation.y = q * Math.PI * 2; c.position.y = y + .55 + Math.sin(q * Math.PI) * .5; });
          const ok = W3.label('\u2714 Active!', null, { size: .34, bg: '#52B788', color: '#ffffff', border: '#ffffff' }); put(ok, 0, .3, .3, g);
          act(hero, 'jump', 900);
          const last = found === window.ACTIVITY_EACH;
          if (last) finished = true;
          await say('act_' + a.id);
          if (last && alive(t)) partB();
        } else {
          g.userData.state = 'wrong'; S.sfx('wrong'); mistakes++;
          W3.tween(450, q => { c.rotation.x = -q * 1.2; c.position.y = y + .55 - q * .3; });
          const no = W3.label('\u2718 Not active', null, { size: .32, bg: '#E63946', color: '#ffffff', border: '#ffffff' }); put(no, 0, .3, .3, g);
          act(hero, 'worried', 900);
          say('act_' + a.id);
        }
      });
    });

    async function partB() {
      await sleep(400);
      if (!alive(t)) return;
      cards.forEach((c, k) => setTimeout(() => vanish(c, 300), k * 60));
      title.remove();
      add(`<div class="level-title">Exercise Time!<small>Masa Bersenam!</small></div>`);
      await walkTo(hero, 0, 1.5, 5);
      turn(hero, 0);
      const crew = [kidAt('aina', -1.9, .3, 'idle', .15), kidAt('kavi', 1.9, .3, 'idle', -.15)];
      crew.forEach(k => W3.popIn(k, 400, 1));
      W3.setCam([0, 3.2, 10.8], [0, 1.6, 0], 900);
      /* Rhythm challenge: notes fall down 3 lanes; hit them on the beat while the crew does the move */
      const HARD = !!state.hard, BPM = HARD ? 112 : 100, BEAT = 60 / BPM, FALL = HARD ? 1.25 : 1.6, HIT_Y = 400;
      const WIN_P = HARD ? .07 : .09, WIN_G = HARD ? .16 : .2;
      const now = add(`<div class="rh-now card"><b>Get ready!</b><small></small></div>`);
      const list = add(`<div class="ex-list card rh-list"><h3>My Moves<small>Gerakan Saya</small></h3>
          ${window.EXERCISES.map(e => `<div class="ex-row" data-id="${e.id}"><span class="dot">${A.icon('check')}</span>${e.en}</div>`).join('')}</div>`);
      const track = add(`<div class="rh-track">
          ${[0, 1, 2].map(l => `<div class="rh-lane l${l}"></div>`).join('')}
          <div class="rh-line"></div><div class="rh-judge"></div></div>`);
      const pads = add(`<div class="rh-pads">${['&#9664;&#xFE0E;', '&#9650;', '&#9654;&#xFE0E;'].map((k, l) => `<button class="rh-pad l${l}" data-l="${l}">${k}<small>${['A', 'W', 'D'][l]}</small></button>`).join('')}</div>`);
      const rhud = add(`<div class="rh-hud card"><span>Score <b class="sc">0</b></span><span>Combo <b class="cb">0</b></span><span>Perfect <b class="pf">0</b></span></div>`);
      const skipBtn = add(`<button class="btn small skip-ex">Skip &#9654;&#xFE0E;&#9654;&#xFE0E;</button>`);
      let skip = false;
      skipBtn.onclick = () => { S.sfx('click'); skip = true; };
      const judgeEl = track.querySelector('.rh-judge');
      let notes = [], score = 0, combo = 0, maxCombo = 0, perfect = 0, hits = 0, total = 0, playing = false;
      // the crew copies you: every miss makes someone trip and stop; good hits bring them back in
      let curAnim = 'idle', missRun = 0;
      const stopped = new Set();
      function trip() {
        missRun++;
        const want = Math.min(3, missRun), before = stopped.size;
        const order = [crew[0], crew[1], hero].filter(h => !stopped.has(h));
        while (stopped.size < want && order.length) {
          const h = order.splice(Math.floor(Math.random() * order.length), 1)[0];
          stopped.add(h); act(h, 'hurt'); W3.setMood(h, 'sad');
          float3(h, 'Oops!', 'bad', 150);
          setTimeout(() => { if (stopped.has(h)) act(h, 'tired'); }, 450);
        }
        if (stopped.size === 3 && before < 3) floatText(640, 220, 'Everyone stopped! Hit the beat to get moving!', 'bad');     // say it once, not on every miss
      }
      function recover() {
        missRun = 0;
        const h = [...stopped][0]; if (!h) return;
        stopped.delete(h); act(h, curAnim); W3.setMood(h, 'happy');
        float3(h, 'Back in!', 'combo', 150);
      }
      const paint = () => { rhud.querySelector('.sc').textContent = score; rhud.querySelector('.cb').textContent = combo; rhud.querySelector('.pf').textContent = perfect; };
      const judge = (txt, cls) => { judgeEl.textContent = txt; judgeEl.className = 'rh-judge ' + cls; void judgeEl.offsetWidth; judgeEl.classList.add('show'); };
      function hitLane(l) {
        const pad = pads.children[l]; pad.classList.remove('hit'); void pad.offsetWidth; pad.classList.add('hit');
        if (!playing) return;
        const tn = W3.now();
        const n = notes.filter(x => !x.done && x.lane === l).sort((a2, b2) => Math.abs(a2.t - tn) - Math.abs(b2.t - tn))[0];
        if (!n || Math.abs(n.t - tn) > WIN_G) return;            // nothing near: no penalty
        n.done = true; total++; hits++; combo++; maxCombo = Math.max(maxCombo, combo);
        const isP = Math.abs(n.t - tn) <= WIN_P;
        if (isP) perfect++;
        score += (isP ? 100 : 50) + Math.min(combo, 20) * 5;
        n.el.classList.add('pop'); setTimeout(() => n.el.remove(), 250);
        S.sfx('ding', combo % 4);
        if (stopped.size && (isP || combo % 2 === 0)) recover(); else missRun = 0;
        judge(isP ? 'PERFECT!' : 'GOOD', isP ? 'p' : 'g');
        if (isP && combo % 5 === 0) spark3(V3(0, 3, 1), 14, { color: '#FFD166' });
        if (combo === 10 || combo === 20) { S.sfx('magic'); floatText(640, 220, `${combo} COMBO!`, 'combo'); }
        paint();
      }
      pads.querySelectorAll('.rh-pad').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); hitLane(+b.dataset.l); }));
      const key = e => {
        if (W3.paused || e.repeat) return;
        const k = e.key.toLowerCase(), l = { arrowleft: 0, a: 0, arrowup: 1, w: 1, ' ': 1, arrowright: 2, d: 2 }[k];
        if (l !== undefined) { e.preventDefault(); hitLane(l); }
      };
      document.addEventListener('keydown', key); onCleanup(() => document.removeEventListener('keydown', key));
      let lastBeat = -1;
      W3.onTick(() => {
        const tn = W3.now();
        notes.forEach(n => {
          if (n.done) return;
          const y = HIT_Y - (n.t - tn) / FALL * HIT_Y;
          n.el.style.transform = `translateY(${y}px)`;
          if (tn - n.t > WIN_G) {                          // went past: a miss
            n.done = true; total++; combo = 0; n.el.classList.add('miss'); setTimeout(() => n.el.remove(), 300);
            judge('MISS', 'm'); paint(); if (playing) trip();
          }
        });
        notes = notes.filter(n => !n.done || n.el.isConnected);
        if (playing) {                                   // the hit line pulses on every beat
          const b = Math.floor((tn - beat0) / BEAT);
          if (b !== lastBeat && tn >= beat0) { lastBeat = b; track.classList.remove('beat'); void track.offsetWidth; track.classList.add('beat'); }
        }
      });
      let beat0 = 0;
      // each move has its own pattern of lanes
      const PATTERNS = { jack: [0, 2, 0, 2, 1, 1, 0, 2], run: [0, 2, 0, 2, 0, 2, 1, -1], circle: [0, 1, 2, 1, 0, 1, 2, -1], hornbill: [0, 0, 2, 2, 1, 0, 2, 1] };
      function chart(ex, t0) {
        const pat = PATTERNS[ex.id] || [0, 1, 2, 1], n = Math.floor(window.EXERCISE_SECONDS / BEAT);
        for (let i = 0; i < n; i++) {
          const l = pat[i % pat.length]; if (l < 0) continue;
          const lane = Math.random() < .2 ? Math.floor(Math.random() * 3) : l;
          addNote(t0 + i * BEAT, lane);
          if (HARD && i % 4 === 3) addNote(t0 + (i + .5) * BEAT, (lane + 1) % 3);
        }
      }
      function addNote(tt, lane) {
        const el = document.createElement('i'); el.className = 'rh-note l' + lane;
        track.querySelector('.rh-lane.l' + lane).appendChild(el);
        notes.push({ t: tt, lane, el, done: false });
      }
      const all = [hero, ...crew];
      botApi.exercise = { get notes() { return notes; }, pads, hit: hitLane, get playing() { return playing; } };
      demoResume.exercise = () => ({ jump: 'exercise', mistakes });
      await howTo(t, 'exercise');
      if (!alive(t)) return;
      await say('l3_partb');
      if (!alive(t)) return;
      say('ex_beat');
      for (const ex of window.EXERCISES) {
        if (!alive(t)) return;
        skip = false;
        const row = list.querySelector(`[data-id="${ex.id}"]`);
        row.classList.add('now');
        now.querySelector('b').textContent = ex.en; now.querySelector('small').textContent = ex.ms;
        curAnim = ex.anim.replace('anim-', ''); stopped.clear(); missRun = 0;
        all.forEach(h => { act(h, curAnim); W3.setMood(h, 'happy'); });
        await say('ex_' + ex.id);
        if (!alive(t)) return;
        S.sfx('go');
        beat0 = W3.now() + FALL; lastBeat = -1;
        chart(ex, beat0);
        const end = beat0 + window.EXERCISE_SECONDS + .4;
        playing = true;
        while (alive(t) && !skip && W3.now() < end) await W3.wait(100);
        if (!alive(t)) return;
        playing = false; stopped.clear();
        notes.forEach(n => { if (!n.done) { n.done = true; n.el.remove(); } });
        all.forEach(h => act(h, 'jump', 1400));
        spark3(V3(0, 2.5, 1), 20);
        row.classList.remove('now'); row.classList.add('done');
        S.sfx('correct');
        await say('ex_good');
      }
      if (!alive(t)) return;
      skipBtn.remove(); pads.remove(); track.remove();
      all.forEach(h => act(h, 'cheer'));
      const acc = total ? Math.round(hits / total * 100) : 0;
      floatText(560, 300, `${acc}% on the beat!`, 'combo');
      add(`<div class="overlay soft"><div class="card sixty pop">${A.art('clock60')}
          <div><b>60</b> minutes every day!<small>60 minit setiap hari</small></div></div></div>`);
      confetti(50);
      await say('l3_done');
      if (alive(t)) award(t, 'move', mistakes, null, [
        ['Hit 70% of the beats', acc >= 70],
        ['Get a 15 combo', maxCombo >= 15],
        ['Score 10 PERFECT hits', perfect >= 10]]);
    }

    if (arg && arg.jump === 'exercise') { finished = true; mistakes = arg.mistakes || 0; partB(); return; }
    await howTo(t, 'active');
    if (!alive(t)) return;
    say('l3_intro');
  };

  /* ---------- Level 4: Sihat's Healthy Day (3D house, the light changes) ---------- */
  SCENES.level4 = async function (t) {
    W3.reset({ cam: [2, 6.5, 14], look: [-1, 2.2, -2], fogNear: 40, fogFar: 90, sunPos: [8, 14, 12] });
    const room = SETS.room();
    room.setTime('morning', 1);
    add(`<div class="level-title">Sihat's Healthy Day<small>Sehari Bersama Sihat</small></div>`);
    const DAY = window.DAY;
    const line = add(`<div class="day-line">${DAY.map(d => `<div class="day-dot"><span class="pic">${A.art(d.opts.find(o => o.ok).art)}</span><b>${d.time}</b></div>`).join('<i></i>')}</div>`);
    const hero = kidAt('sihat', -1.5, 3.5, 'wave');
    let mistakes = 0;
    // where Sihat goes for each part of the day, and how the camera looks at it
    const PLAN = {
      morning: { to: [4.2, -1.2], cam: [1.5, 4.2, 6.5] },
      recess: { to: [8.6, 3], cam: [5.2, 4.6, 11.5] },
      lunch: { to: [7.2, 1.2], cam: [4, 4.4, 10] },
      after: { to: [3, -4.6], cam: [.5, 4.6, 4] },
      dinner: { to: [4.2, -1.2], cam: [1.5, 4.2, 6.5] },
      bed: { to: [-4.6, -2.2], cam: [-6.5, 4, 4.5] }
    };
    /* the camera looks a little to the right of Sihat, so Sihat stands on the left and the question card on the right */
    const frame = (x, z, cam) => { const dx = x - cam[0], dz = z - cam[2], l = Math.hypot(dx, dz); return [x - dz / l * 2.7, 1.7, z + dx / l * 2.7]; };
    const props = [];
    function step(d, i) {
      return new Promise(async resolve => {
        room.setTime(d.sky, 900);
        line.querySelectorAll('.day-dot').forEach((dot, k) => { dot.classList.toggle('now', k === i); dot.classList.toggle('done', k < i); });
        const P = PLAN[d.id];
        hero.rotation.x = 0; hero.position.y = 0;
        W3.setCam(P.cam, frame(P.to[0], P.to[1], P.cam), 1100);
        await walkTo(hero, P.to[0], P.to[1], 4.5);
        if (!alive(t)) return;
        turn(hero, Math.atan2(P.cam[0] - hero.position.x, P.cam[2] - hero.position.z));
        // bubbles float up: pop 3 healthy ones (no reading, no questions)
        const good = d.opts.find(o => o.ok), bad = d.opts.filter(o => !o.ok);
        const field = add(`<div class="bub-field"><div class="bub-chip"><b>${d.time}</b> ${d.en}<span>${[0, 1, 2].map(() => '<i></i>').join('')}</span></div></div>`);
        let got = 0, done = false, spawnT = .2, sinceGood = 0;
        const spawn = () => {
          const ok = sinceGood >= 2 || Math.random() < .5; sinceGood = ok ? 0 : sinceGood + 1;
          const o = ok ? good : bad[Math.floor(Math.random() * bad.length)];
          const b = add(`<button class="bub" style="left:${6 + Math.random() * 80}%;--dur:${3.8 + Math.random() * 1.6}s;--wob:${Math.round((Math.random() - .5) * 70)}px;--sz:${120 + Math.round(Math.random() * 30)}px"><span>${A.art(o.art)}</span></button>`, field);
          b._ok = ok;
          b.addEventListener('animationend', e => { if (e.animationName === 'bubRise') b.remove(); });
          b.onpointerdown = e => {
            e.stopPropagation(); if (done || b.classList.contains('popped')) return;
            b.classList.add('popped', ok ? 'good' : 'bad'); burstOn(b);
            if (ok) {
              got++; S.sfx('pop'); S.sfx('ding'); field.querySelectorAll('.bub-chip i')[got - 1].classList.add('on'); act(hero, 'jump', 600); spark3(V3(hero.position.x, 2.2, hero.position.z), 10);
              if (got >= 3) finish();
            } else { S.sfx('wrong'); mistakes++; act(hero, 'worried', 900); }
            setTimeout(() => b.remove(), 450);
          };
        };
        const off = W3.onTick(dt => { if (done || !alive(t)) return; spawnT -= dt; if (spawnT <= 0) { spawnT = .8; spawn(); } });
        onCleanup(off);
        async function finish() {
          done = true; off(); field.classList.add('done');
          // show the good choice in the room
          const pr = W3.token(good.art, { r: .55, ring: '#52B788' });
          put(pr, hero.position.x + .9, 2.6, hero.position.z + .4); W3.popIn(pr, 400, 1); W3.spin(pr, 1.5); props.push(pr);
          spark3(pr, 14); S.sfx('correct');
          setTimeout(() => field.remove(), 700);
          if (d.id === 'bed') {
            await walkTo(hero, -7, -4.4, 4);
            hero.rotation.set(-Math.PI / 2, 0, 0); hero.position.set(-7, 1.15, -4.1); act(hero, 'sleep');
            W3.setCam([-5, 4.4, 2], frame(-7, -4.2, [-5, 4.4, 2]), 900);
          } else act(hero, 'cheer', 1100);
          await Promise.race([say('l4_' + d.id + '_ok'), sleep(2600)]);
          props.forEach(p2 => vanish(p2, 250)); props.length = 0;
          resolve();
        }
      });
    }

    await howTo(t, 'day');
    if (!alive(t)) return;
    await say('l4_intro');
    for (let i = 0; i < DAY.length; i++) {
      if (!alive(t)) return;
      await step(DAY[i], i);
    }
    if (!alive(t)) return;
    S.stopVoice();
    line.querySelectorAll('.day-dot').forEach(dot => { dot.classList.remove('now'); dot.classList.add('done'); });
    // a new morning: Sihat jumps out of bed
    room.setTime('morning', 1200);
    hero.rotation.set(0, 0, 0); hero.position.set(-4.5, 0, -1.5);
    W3.setCam([2, 6.5, 14], [-1, 2.2, -2], 1200);
    act(hero, 'cheer');
    confetti(50); S.sfx('star');
    await say('l4_done');
    if (alive(t)) award(t, 'home', mistakes);
  };

  /* ---------- Final: the Sugar Blob Battle on Candy Hill ----------
     A third-person food blaster with paint, in the style of a team paint-shooter:
     - walk over HEALTHY food to load your blaster, then FIRE at the Sugar Blob
     - every shot paints the floor green; green floor makes you faster
     - the blob lobs sugar-syrup bombs that paint the floor pink; pink floor slows you
     - junk food also lies around: if you load it and fire it, the blob EATS it and grows stronger
     - helper items: water = shield, banana = speed, broccoli = triple shot, a friend joins the fight
     - at 75%, 50% and 25% the blob hides in a sugar shield: answer a question to break it */
  SCENES.boss = async function (t) {
    const HARD = !!state.hard;
    W3.reset({ skyTop: '#4A2C6E', skyBottom: '#C9A3D9', fogColor: '#C9A3D9', hemi: 1.05, hemiSky: '#E0C3FC', sun: 1.4, sunColor: '#F3D1F4', cam: [0, 18, 34], look: [0, 1, 0], fogNear: 40, fogFar: 130, shadowSize: 32, sunPos: [10, 24, 12] });
    const AR = 19;                                   // arena radius (a big candy hill)
    W3.world.add(W3.plane(220, 220, '#E79BC8', -2.2));
    const arena = W3.mesh(new T3.CylinderGeometry(AR, AR + .6, 2.2, 48), [W3.M('#C95E9C'), W3.M('#F7B2D9'), W3.M('#C95E9C')], 0, -1.1, 0, W3.world);
    arena.receiveShadow = true;
    // the paint layer: a canvas laid over the arena floor
    const PC = document.createElement('canvas'); PC.width = PC.height = 768;
    const pctx = PC.getContext('2d');
    const ptex = new T3.CanvasTexture(PC); ptex.colorSpace = T3.SRGBColorSpace; ptex.userData.temp = true;
    const paintM = new T3.Mesh(new T3.PlaneGeometry(AR * 2, AR * 2), new T3.MeshStandardMaterial({ map: ptex, transparent: true, roughness: .5 }));
    paintM.rotation.x = -Math.PI / 2; paintM.position.y = .02; paintM.receiveShadow = true; W3.world.add(paintM);
    const G = 96, grid = new Uint8Array(G * G);         // 0 none, 1 green paint, 2 sticky pink syrup, 3 slippery oil
    const toPx = v => (v + AR) / (AR * 2) * 768;
    let paintDirty = false;
    function splat(x, z, r, team) {
      const col = team === 1 ? ['#52B788', '#2D8A5B', '#7BD389'] : team === 3 ? ['#F2C94C', '#E0A800', '#FFE08A'] : ['#FF5FA8', '#E0408A', '#FF8FC7'];
      pctx.fillStyle = col[0];
      pctx.beginPath(); pctx.arc(toPx(x), toPx(z), r / (AR * 2) * 768, 0, Math.PI * 2); pctx.fill();
      for (let i = 0; i < 6; i++) {             // drips around the blob of paint
        const a = Math.random() * 6.28, d = r * (.8 + Math.random() * .6), rr = r * (.15 + Math.random() * .25);
        pctx.fillStyle = col[i % 3];
        pctx.beginPath(); pctx.arc(toPx(x + Math.cos(a) * d), toPx(z + Math.sin(a) * d), rr / (AR * 2) * 768, 0, Math.PI * 2); pctx.fill();
      }
      const c0 = Math.floor((x + AR) / (AR * 2) * G), r0 = Math.floor((z + AR) / (AR * 2) * G), rg = Math.ceil(r / (AR * 2) * G);
      for (let i = -rg; i <= rg; i++) for (let j = -rg; j <= rg; j++) {
        if (i * i + j * j > rg * rg) continue;
        const cx = c0 + i, cz = r0 + j; if (cx < 0 || cz < 0 || cx >= G || cz >= G) continue;
        grid[cz * G + cx] = team;
      }
      paintDirty = true;
    }
    const cellAt = (x, z) => { const cx = Math.floor((x + AR) / (AR * 2) * G), cz = Math.floor((z + AR) / (AR * 2) * G); return cx < 0 || cz < 0 || cx >= G || cz >= G ? 0 : grid[cz * G + cx]; };
    const inside = [];                                 // the grid cells that are on the round arena
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const x = (i + .5) / G * AR * 2 - AR, z = (j + .5) / G * AR * 2 - AR; if (x * x + z * z < AR * AR) inside.push(j * G + i); }
    const turf = () => { let g2 = 0, p2 = 0; inside.forEach(k => { if (grid[k] === 1) g2++; else if (grid[k] >= 2) p2++; }); return [Math.round(g2 / inside.length * 100), Math.round(p2 / inside.length * 100)]; };
    // candy scenery around the arena
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * Math.PI * 2, c = ['#FF6FB5', '#FFD166', '#4D96FF', '#52B788', '#9B5DE5', '#ffffff'][i % 6];
      const b = W3.mesh(W3.box(1, 1, 1), c, Math.cos(a) * (AR + .3), .3, Math.sin(a) * (AR + .3), W3.world); b.rotation.y = a;
    }
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2 + .3, x = Math.cos(a) * (AR + 4 + (i % 3)), z = Math.sin(a) * (AR + 4 + (i % 3));
      const lp = W3.group(x, -2.2, z, W3.world);
      W3.mesh(W3.box(.2, 4 + (i % 3), .2), '#ffffff', 0, 2 + (i % 3) / 2, 0, lp);
      const tk = W3.token('lollipop', { r: 1.1 + (i % 2) * .3, ring: '#FF6FB5' }); tk.position.y = 4.4 + (i % 3); lp.add(tk); tk.lookAt(0, tk.position.y, 0);
    }
    [[-22, 12, -30, 2.4], [20, 14, -36, 2.8], [-34, 10, 6, 2], [32, 11, 10, 2.2]].forEach(([x, y, z, s]) => { const c = W3.cloud(x, y, z, s); c.children.forEach(m => { m.material = W3.M('#F3D1F4'); }); W3.world.add(c); });

    // ---- the fighters ----
    const hero = kidAt('sihat', 0, 13, 'idle', Math.PI);
    const pos = hero.position;
    addPet(hero);
    const blobM = W3.blob(false, { scale: 1.6 }); put(blobM, 0, 0, -2);
    const MAXHP = 100;
    let hp = MAXHP, grow = 0, angry = 0, hearts = 5, mistakes = 0, junkFed = 0, hits = 0, shots = 0, live = false, over = false;
    const shield = W3.mesh(new T3.SphereGeometry(3.4, 28, 20), new T3.MeshStandardMaterial({ color: '#FF8FC7', transparent: true, opacity: .35, emissive: '#7a1d4f', roughness: .2 }), 0, 1.8, 0, blobM);
    shield.visible = false; shield.castShadow = false;
    const blobR = () => 2.1 * (1.6 + grow) / 1.6;

    // ---- HUD ----
    const top = add(`<div class="bb-top card"><div class="bb-name">Sugar Blob <small>Raksasa Gula</small> <span class="bb-phase">Phase 1 / 3</span></div>
        <div class="bb-hp"><i></i><em style="left:66%"></em><em style="left:33%"></em></div><div class="bb-turf"><span class="g">0%</span><b>TURF</b><span class="p">0%</span></div></div>`);
    const life = add(`<div class="bb-life card"></div>`); helperFor(t, 'boss');
    // a small key that never goes away: what the two kinds of food do
    add(`<div class="bb-legend card"><div class="ok"><i>${A.art('apple')}</i><span>Healthy food<b>= ammo for your blaster</b></span></div>
      <div class="no"><i>${A.art('donut')}</i><span>Junk food<b>= Sugar Blob gets STRONGER</b></span></div></div>`);
    const magEl = add(`<div class="bb-mag card"><b>Blaster</b><small>Penembak</small><div class="slots"></div></div>`);
    const buffs = add(`<div class="bb-buffs"></div>`);
    const padEl = add(`<div class="obby-pad bb-pad"><button data-k="up">&#9650;</button><button data-k="left">&#9664;&#xFE0E;</button><button data-k="down">&#9660;</button><button data-k="right">&#9654;&#xFE0E;</button></div>`);
    const fireBtn = add(`<button class="obby-jump bb-fire">FIRE<small>Tembak</small></button>`);
    const MAG = 6, mag = [];
    const drawLife = () => { life.innerHTML = `<span class="c-hearts">${Array.from({ length: 5 }, (_, i) => `<svg class="heart ${i < hearts ? 'on' : ''}" viewBox="0 0 40 36"><path d="M20 34 L5 19 Q-2 11 4 5 Q11 -1 20 8 Q29 -1 36 5 Q42 11 35 19Z"/></svg>`).join('')}</span>`; };
    const drawMag = () => { magEl.querySelector('.slots').innerHTML = Array.from({ length: MAG }, (_, i) => `<span class="slot ${mag[i] ? (FOODS[mag[i]] && FOODS[mag[i]].kind === 'sometimes' ? 'junk' : 'ok') : ''}">${mag[i] ? A.art(mag[i]) : ''}</span>`).join(''); };
    const drawHP = () => { top.querySelector('.bb-hp i').style.width = Math.max(0, hp / MAXHP * 100) + '%'; };
    drawLife(); drawMag(); drawHP();

    // ---- input: keys move relative to the camera (up = towards the blob) ----
    const keys = {}, hold = {};
    let fireHeld = false, fireCd = 0, steer = null;
    const kd = e => {
      if (W3.paused) return;
      const k = e.key.toLowerCase();
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd', 'f', 'enter'].includes(k)) e.preventDefault();
      if (k === ' ' || k === 'f' || k === 'enter') fireHeld = true; else keys[k] = true;
    };
    const ku = e => { const k = e.key.toLowerCase(); if (k === ' ' || k === 'f' || k === 'enter') fireHeld = false; else keys[k] = false; };
    document.addEventListener('keydown', kd); document.addEventListener('keyup', ku);
    onCleanup(() => { over = true; document.removeEventListener('keydown', kd); document.removeEventListener('keyup', ku); });
    padEl.querySelectorAll('button').forEach(b => {
      const on = e => { e.preventDefault(); hold[b.dataset.k] = true; b.classList.add('on'); };
      const off = () => { hold[b.dataset.k] = false; b.classList.remove('on'); };
      b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
    });
    fireBtn.addEventListener('pointerdown', e => { e.preventDefault(); fireHeld = true; fireBtn.classList.add('on'); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => fireBtn.addEventListener(ev, () => { fireHeld = false; fireBtn.classList.remove('on'); }));

    // ---- things on the floor ----
    const pickups = [], bombs = [], shotsLive = [], minions = [], helpers = [];
    const GOOD = ['apple', 'banana', 'carrot', 'broccoli', 'fish', 'egg', 'watermelon', 'midin', 'dabai', 'milk', 'pansuh', 'rice', 'bread'];
    // junk food has an effect when you pick it up: sugar makes you sticky and slow, oil makes you slippery
    const SUGARY = ['donut', 'soda', 'lollipop', 'bubbleTea', 'iceCream', 'kekLapis', 'juiceBox', 'chocMilk', 'tehTarik'];
    const OILY = ['chips', 'friedChicken'];
    const JUNK = SUGARY.concat(OILY, OILY);
    const SPECIAL = { water: ['Shield', 'Perisai', '#4D96FF'], banana: ['Speed', 'Laju', '#FFD166'], broccoli: ['Triple shot', 'Tembakan 3', '#52B788'], friend: ['A friend!', 'Kawan!', '#FF8A1F'] };
    const buff = { shield: 0, speed: 0, triple: 0, sticky: 0, slip: 0 };
    const vel = V3(0, 0, 0), told = {};
    function freeSpot(minD) {
      for (let k = 0; k < 30; k++) {
        const a = Math.random() * 6.28, r = 3 + Math.random() * (AR - 4.5), x = Math.cos(a) * r, z = Math.sin(a) * r;
        if (Math.hypot(x - blobM.position.x, z - blobM.position.z) < blobR() + 1.5) continue;
        if (Math.hypot(x - pos.x, z - pos.z) < (minD || 2)) continue;
        if (pickups.some(p => Math.hypot(p.x - x, p.z - z) < 1.6)) continue;
        return [x, z];
      }
      return null;
    }
    function spawnFood(junk) {
      const sp = freeSpot(); if (!sp) return;
      const id = (junk ? JUNK : GOOD)[Math.floor(Math.random() * (junk ? JUNK.length : GOOD.length))];
      const tk = W3.token(id, { r: .42, ring: junk ? '#E63946' : '#2D9B4E' }); put(tk, sp[0], 1, sp[1]); W3.popIn(tk, 250, 1);
      pickups.push({ tk, id, junk, x: sp[0], z: sp[1], kind: 'food' });
    }
    function spawnSpecial() {
      if (pickups.some(p => p.kind === 'special')) return;
      const sp = freeSpot(3); if (!sp) return;
      const keys2 = Object.keys(SPECIAL), id = keys2[Math.floor(Math.random() * keys2.length)];
      const g = W3.group(sp[0], 0, sp[1], W3.world);
      const tk = id === 'friend' ? W3.star3d(.5, '#FF8A1F') : W3.token(id, { r: .55, ring: '#FFC300' }); tk.position.y = 1.2; g.add(tk);
      const ring = W3.ring(.9, SPECIAL[id][2]); ring.position.y = .05; g.add(ring);
      const lab = W3.label(SPECIAL[id][0], SPECIAL[id][1], { size: .26, bg: SPECIAL[id][2], color: '#ffffff', subColor: '#ffffff', border: '#ffffff' }); lab.position.y = 2; g.add(lab);
      W3.popIn(g, 300, 1);
      pickups.push({ tk: g, spin: tk, id, x: sp[0], z: sp[1], kind: 'special' });
      S.sfx('ding');
    }
    function take(p) {
      pickups.splice(pickups.indexOf(p), 1); remove3(p.tk);
      if (p.kind === 'special') {
        S.sfx('magic'); spark3(V3(p.x, 1.2, p.z), 18, { color: SPECIAL[p.id][2] });
        if (p.id === 'water') { buff.shield = 7; float3(V3(pos.x, 2.6, pos.z), '\u{1F4A7} Shield!', 'combo', 40); }
        if (p.id === 'banana') { buff.speed = 7; float3(V3(pos.x, 2.6, pos.z), '\u{1F34C} Speed!', 'combo', 40); }
        if (p.id === 'broccoli') { buff.triple = 8; float3(V3(pos.x, 2.6, pos.z), '\u{1F966} x3!', 'combo', 40); }
        if (p.id === 'friend') callFriend();
        return;
      }
      if (p.junk) {
        // junk food: Sihat gets sticky or slippery, and the Sugar Blob sucks up the sugar and grows stronger
        S.sfx('wrong'); junkFed++; mistakes++;
        if (OILY.includes(p.id)) { buff.slip = 4; spark3(V3(pos.x, .4, pos.z), 10, { color: '#F2C94C' }); }
        else { buff.sticky = 4; spark3(V3(pos.x, .4, pos.z), 10, { color: '#FF6FB5' }); }
        float3(V3(pos.x, 2.4, pos.z), OILY.includes(p.id) ? '\u{1F35F} Slippery!' : '\u{1F36C} Sticky!', 'bad', 40);
        const jt = W3.token(p.id, { r: .35, ring: '#FF3D8B' }), a = V3(pos.x, 1.4, pos.z), b = V3(blobM.position.x, 2.2 + grow, blobM.position.z);
        put(jt, a.x, a.y, a.z);
        W3.flyArc(jt, a, b, 700, 2.5, .2).then(() => {
          remove3(jt); if (!alive(t) || over) return;
          hp = Math.min(phaseTop(), hp + 5); grow = Math.min(.6, grow + .05); blobM.scale.setScalar(blobScale()); drawHP();
          W3.blobMood(blobM, 'laugh'); setTimeout(() => { if (alive(t)) W3.blobMood(blobM, 'idle'); }, 900);
          float3(V3(blobM.position.x, 3.4 + grow, blobM.position.z), '+5 HP', 'bad');
          if (junkFed === 1 || junkFed % 4 === 0) say('boss_junk');
        });
        return;
      }
      if (mag.length >= MAG) { float3(V3(pos.x, 2.6, pos.z), 'FULL! \u{1F525}', 'combo', 40); return; }
      mag.push(p.id); drawMag(); S.sfx('pop');
      float3(V3(pos.x, 2.6, pos.z), '+1 shot', 'good', 40);
      if (!told.ammo) { told.ammo = 1; fireBtn.classList.add('nudge'); setTimeout(() => fireBtn.classList.remove('nudge'), 2400); }
    }
    const heroShield = W3.mesh(new T3.SphereGeometry(1.25, 20, 14), new T3.MeshStandardMaterial({ color: '#7EC8FF', transparent: true, opacity: .3, emissive: '#1d4f7a' }), 0, 1.1, 0, hero);
    heroShield.visible = false; heroShield.castShadow = false;

    // ---- shooting ----
    function aimFrom(p0) {
      let best = null, bd = 7.5;
      minions.forEach(m => { const d = Math.hypot(m.g.position.x - p0.x, m.g.position.z - p0.z); if (d < bd) { bd = d; best = m.g; } });
      if (!best && minis.length) { const m = minis.slice().sort((a, b) => Math.hypot(a.g.position.x - p0.x, a.g.position.z - p0.z) - Math.hypot(b.g.position.x - p0.x, b.g.position.z - p0.z))[0]; return V3(m.g.position.x, 1.2, m.g.position.z); }
      return best ? V3(best.position.x, .9, best.position.z) : V3(blobM.position.x, 1.6 + grow, blobM.position.z);
    }
    function shoot(id, from, spread, who) {
      const tgt = aimFrom(from);
      const dir = V3(tgt.x - from.x, 0, tgt.z - from.z).normalize();
      if (spread) dir.applyAxisAngle(V3(0, 1, 0), spread);
      const tk = W3.token(id, { r: .3, ring: FOODS[id] && FOODS[id].kind === 'sometimes' ? '#FF6FB5' : '#52B788' });
      put(tk, from.x, from.y, from.z);
      shotsLive.push({ tk, id, dir, vy: (tgt.y - from.y) / Math.max(1, Math.hypot(tgt.x - from.x, tgt.z - from.z)) * 18, junk: FOODS[id] && FOODS[id].kind === 'sometimes', life: 1.6, trail: 0, who });
    }
    function fire() {
      if (!live) return;
      if (!mag.length) { S.sfx('click'); magEl.classList.remove('shake'); void magEl.offsetWidth; magEl.classList.add('shake'); fireCd = .8; return; }
      const id = mag.shift(); drawMag();
      const from = V3(pos.x, 1.4, pos.z);
      act(hero, 'throw'); S.sfx('whoosh'); shots++;
      shoot(id, from, 0, 'hero');
      if (buff.triple > 0 && !(FOODS[id] && FOODS[id].kind === 'sometimes')) { shoot(id, from, .22, 'hero'); shoot(id, from, -.22, 'hero'); }
      fireCd = HARD ? .34 : .28;
    }
    function hitBlob(s) {
      const bp = V3(blobM.position.x, 1.8, blobM.position.z);
      if (shield.visible) { S.sfx('click'); spark3(bp, 5, { color: '#FF8FC7' }); return; }
      if (s.junk) {
        // the blob loves sugar: it eats it and grows stronger
        junkFed++; mistakes++; angry = Math.min(4, angry + 1);
        hp = Math.min(phaseTop(), hp + 5); grow = Math.min(.6, grow + .05); drawHP();
        blobM.scale.setScalar(blobScale());
        W3.blobMood(blobM, 'laugh'); setTimeout(() => { if (alive(t)) W3.blobMood(blobM, 'idle'); }, 900);
        splat(blobM.position.x, blobM.position.z, 3 + grow, 2);
        S.sfx('wrong'); floatText(900, 250, 'Yum! Sugar Power +8', 'bad');
        if (junkFed === 1 || junkFed % 4 === 0) say('boss_junk');
        return;
      }
      let dmg = (s.who === 'hero' ? (HARD ? 5 : 6) : 3);
      if (minis.length) dmg = Math.max(1, Math.round(dmg / 3));          // phase 3: pop the mini blobs first!
      hp = Math.max(phase < 3 ? phaseFloor() : 0, hp - dmg); drawHP();
      W3.blobHurt(blobM); S.sfx('hit'); spark3(bp, 10, { color: '#52B788' });
      const a = Math.random() * 6.28; splat(blobM.position.x + Math.cos(a) * (blobR() + .6), blobM.position.z + Math.sin(a) * (blobR() + .6), 1, 1);
      float3(bp.clone().add(V3(0, 1.4, 0)), '-' + dmg, 'combo');
      if (minis.length && !told.minis) { told.minis = 1; floatText(640, 300, 'The mini blobs protect it! Pop them first!', 'bad'); }
      checkShield();
    }
    function hitMini(m) {
      const dmg = HARD ? 2 : 3;
      m.hp -= dmg; W3.blobHurt(m.g); S.sfx('hit'); spark3(V3(m.g.position.x, 1.2, m.g.position.z), 8, { color: '#52B788' });
      m.g.scale.setScalar(.55 + .35 * Math.max(0, m.hp) / m.max);
      if (m.hp <= 0) {
        splat(m.g.position.x, m.g.position.z, 2, 1); spark3(V3(m.g.position.x, 1, m.g.position.z), 20);
        float3(V3(m.g.position.x, 2, m.g.position.z), 'POP!', 'combo'); S.sfx('magic');
        remove3(m.g); minis.splice(minis.indexOf(m), 1);
        if (!minis.length) { floatText(640, 280, 'Both mini blobs popped! Now finish the Sugar Blob!', 'combo'); shield.visible = false; }
      }
    }
    // ---- three phases: the blob changes how it looks and fights as its health goes down ----
    let phase = 1;
    const minis = [];
    const phaseTop = () => phase === 1 ? MAXHP : phase === 2 ? 66 : 33;
    const phaseFloor = () => phase === 1 ? 66 : phase === 2 ? 33 : 0;
    const blobScale = () => (phase === 3 ? 1.25 : phase === 2 ? 1.85 : 1.6) + grow;
    function recolor(obj, from, to) {
      obj.traverse(n => { if (n.isMesh && n.material && n.material.color) { const hx = n.material.color.getHexString(); if (from[hx]) { n.material = n.material.clone(); n.material.color.set(from[hx]); if (to) n.material.emissive && n.material.emissive.set(to); } } });
    }
    const horns = [];
    function phaseBanner(n, en, ms, col) {
      const b = add(`<div class="bb-banner" style="--c:${col}"><b>PHASE ${n}</b><span>${en}<small>${ms}</small></span></div>`);
      S.sfx('fanfare'); setTimeout(() => b.remove(), 2600);
      top.querySelector('.bb-phase').textContent = `Phase ${n} / 3`; top.querySelector('.bb-phase').style.background = col;
    }
    async function toPhase(n) {
      phase = n;
      const bp = V3(blobM.position.x, 2, blobM.position.z);
      if (n === 2) {
        // ANGRY: the blob turns hot red, grows candy horns and throws faster
        phaseBanner(2, 'Angry Blob! Faster bombs and candy minions', 'Raksasa marah!', '#E63946');
        recolor(blobM, { b266f0: '#E0457B', '7b2cbf': '#9D0B45', '6422a5': '#7A0A2F' }, '#3a0010');
        [-1, 1].forEach(sd => { const h = W3.mesh(new T3.ConeGeometry(.32, 1.1, 6), '#FFD166', sd * .8, 2.55, 0, blobM.children[0]); h.rotation.z = -sd * .35; horns.push(h); });
        W3.blobMood(blobM, 'laugh'); spark3(bp, 30, { color: '#E63946' });
        await W3.tween(600, k => blobM.scale.setScalar(1.6 + grow + (blobScale() - 1.6 - grow) * k), 'back');
      } else if (n === 3) {
        // SPLIT: two mini blobs break off, the big one gets smaller (but they protect it)
        phaseBanner(3, 'The Blob splits in three! Pop the mini blobs first', 'Raksasa berpecah tiga!', '#7B2CBF');
        recolor(blobM, { e0457b: '#5A189A', '9d0b45': '#3C096C' }, '#14002a');
        spark3(bp, 40, { color: '#FFD166' }); S.sfx('hit');
        await W3.tween(500, k => blobM.scale.setScalar(1.85 + grow - (1.85 - 1.25) * k), 'in');
        [0, 1].forEach(i => {
          const g = W3.blob(false, { scale: .9, still: true });
          recolor(g, i ? { b266f0: '#FF9F1C', '7b2cbf': '#E76F51', '6422a5': '#B5501F' } : { b266f0: '#4D96FF', '7b2cbf': '#2F6FC9', '6422a5': '#1D3F80' });
          put(g, blobM.position.x, 0, blobM.position.z); W3.world.add(g);
          minis.push({ g, hp: 12, max: 12, ang: i * Math.PI, cd: 2 + i * 1.5 });
        });
        shield.visible = true; shield.material.opacity = .18;
      }
    }

    // ---- the blob's attacks ----
    let bombT = 2.5, minionT = 8, spawnT = 0, specialT = 6;
    function lobBomb(tx, tz, from) {
      const r = HARD ? 2 : 1.7;
      const warn = W3.ring(r, '#FF3D8B'); put(warn, tx, .06, tz);
      const oil = Math.random() < .4;            // some bombs are oil: they make the floor slippery
      const tk = W3.token(oil ? OILY[Math.floor(Math.random() * 2)] : SUGARY[Math.floor(Math.random() * SUGARY.length)], { r: .5, ring: oil ? '#F2C94C' : '#FF6FB5' });
      if (oil) warn.traverse(n => { if (n.isMesh) n.material = W3.M('#F2C94C'); });
      const src = from || blobM, a = V3(src.position.x, from ? 1.8 : 2.8 + grow, src.position.z), b = V3(tx, .3, tz);
      put(tk, a.x, a.y, a.z);
      const B = { warn, tk, x: tx, z: tz, r };
      bombs.push(B);
      W3.flyArc(tk, a, b, HARD ? 900 : 1150, 4.5, .2).then(() => {
        bombs.splice(bombs.indexOf(B), 1); remove3(tk); remove3(warn);
        if (!alive(t) || over) return;
        splat(tx, tz, r + .4, oil ? 3 : 2); S.sfx('hit');
        spark3(V3(tx, .5, tz), 10, { color: oil ? '#F2C94C' : '#FF6FB5' });
        if (live && Math.hypot(pos.x - tx, pos.z - tz) < r + .2) hurt();
      });
    }
    function hurt() {
      if (buff.shield > 0) { S.sfx('ding'); float3(V3(pos.x, 2.6, pos.z), 'Blocked!', 'combo'); return; }
      hearts--; hits++; drawLife(); act(hero, 'hurt'); S.sfx('wrong');
      spark3(V3(pos.x, 1.4, pos.z), 10, { color: '#FF6FB5' });
      if (hearts <= 0) tired();
    }
    async function tired() {
      live = false; mistakes++;
      hp = Math.min(phaseTop(), hp + 10); drawHP();
      act(hero, 'hurt');
      await say('boss_tired');
      if (!alive(t)) return;
      hearts = 5; drawLife(); live = true;
    }
    function spawnMinion() {
      if (minions.length >= (HARD ? 4 : 3)) return;
      const a = Math.atan2(pos.z - blobM.position.z, pos.x - blobM.position.x) + (Math.random() - .5) * 1.6;
      const x = blobM.position.x + Math.cos(a) * (blobR() + 1), z = blobM.position.z + Math.sin(a) * (blobR() + 1);
      const g = W3.group(x, 0, z, W3.world);
      W3.mesh(W3.box(.7, .7, .7), '#FF6FB5', 0, .45, 0, g);
      [-1, 1].forEach(s2 => W3.mesh(W3.box(.12, .12, .05), '#1F2933', s2 * .15, .55, .36, g));
      const tk = W3.token('lollipop', { r: .28, ring: '#ffffff' }); tk.position.set(0, 1.15, 0); g.add(tk);
      W3.popIn(g, 250, 1);
      minions.push({ g, hp: 2, ph: Math.random() * 6 });
    }

    // ---- friends who help ----
    function callFriend() {
      const who = ['aina', 'wei', 'kavi'][helpers.length % 3];
      const a = Math.random() * 6.28;
      const f = kidAt(who, Math.cos(a) * (AR - .5), Math.sin(a) * (AR - .5), 'run');
      const spot = V3(blobM.position.x + Math.cos(a) * 6, 0, blobM.position.z + Math.sin(a) * 6);
      const H = { f, spot, life: 9, cd: 1.2 };
      helpers.push(H);
      S.sfx('fanfare'); floatText(640, 300, (who[0].toUpperCase() + who.slice(1)) + ' is here to help!', 'combo');
      say('boss_helper');
    }

    // ---- at 66% and 33% the Blob hides in a bubble for a moment, and a surprise gift drops: a random power-up (no quiz) ----
    const marks = [66, 33];
    const POWERS = [
      { id: 'rain', icon: '\u{1F349}', en: 'Fruit rain!', ms: 'Hujan buah!' },
      { id: 'speed', icon: '\u26A1', en: 'Super speed!', ms: 'Laju!' },
      { id: 'triple', icon: '\u{1F966}', en: 'Triple shot!', ms: 'Tembakan 3!' },
      { id: 'shield', icon: '\u{1F4A7}', en: 'Water shield!', ms: 'Perisai air!' }
    ];
    let qDone = 0, inQuiz = false, lastPow = -1;
    function checkShield() {
      if (inQuiz || qDone >= marks.length || hp > marks[qDone]) return;
      inQuiz = true; live = false;
      shield.visible = true; W3.popIn(shield, 300, 1);
      S.sfx('magic');
      let k = Math.floor(Math.random() * POWERS.length); if (k === lastPow) k = (k + 1) % POWERS.length; lastPow = k;
      surprise(POWERS[k]).then(() => {
        qDone++; inQuiz = false;
        if (!alive(t)) return;
        shield.visible = false; spark3(V3(blobM.position.x, 2, blobM.position.z), 30, { color: '#FFD166' });
        toPhase(qDone + 1).then(() => { if (!alive(t)) return; callFriend(); givePower(POWERS[k]); live = true; });
      });
    }
    // the gift: a present box bounces in, shakes, bursts open and shows the power
    function surprise(P) {
      return new Promise(resolve => {
        const el = add(`<div class="gift-pop"><div class="gp-rays"></div><div class="gp-box"><i></i><b></b></div><div class="gp-pow"><span>${P.icon}</span><em>${P.en}<small class="msx">${P.ms}</small></em></div></div>`);
        S.sfx('ding');
        setTimeout(() => { if (!alive(t)) return; el.classList.add('open'); S.sfx('fanfare'); }, 1100);
        setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); resolve(); }, 2600);
      });
    }
    function givePower(P) {
      spark3(V3(pos.x, 1.4, pos.z), 24, { color: '#FFD166' }); act(hero, 'cheer', 700);
      if (P.id === 'speed') buff.speed = 9;
      if (P.id === 'triple') buff.triple = 10;
      if (P.id === 'shield') buff.shield = 9;
      if (P.id === 'rain') {
        // healthy food drops from the sky all round Sihat
        for (let i = 0; i < 8; i++) setTimeout(() => {
          if (!alive(t) || over) return;
          const a = i / 8 * 6.283 + Math.random() * .4, r = 2.2 + Math.random() * 2.5, x = Math.max(-AR + 2, Math.min(AR - 2, pos.x + Math.cos(a) * r)), z = Math.max(-AR + 2, Math.min(AR - 2, pos.z + Math.sin(a) * r));
          const id = GOOD[Math.floor(Math.random() * GOOD.length)], tk = W3.token(id, { r: .42, ring: '#2D9B4E' }); put(tk, x, 9, z);
          W3.tween(500, k => { tk.position.y = 9 - 8 * k * k; }).then(() => { if (!alive(t)) return; S.sfx('pop'); spark3(V3(x, .6, z), 6, { color: '#52B788' }); pickups.push({ tk, id, junk: false, x, z, kind: 'food' }); });
        }, i * 120);
      }
    }

    botApi.boss = { hitN: n => { if (DEMO) for (let i = 0; i < n; i++) { if (minis.length) hitMini(minis[0]); else hitBlob({ who: 'hero' }); } }, get hp() { return hp; }, pos, pickups, bombs, minions, minis, get phase() { return phase; }, mag, hold, fireBtn, get live() { return live; }, get blob() { return blobM.position; }, setHp: v => { if (DEMO) { hp = v; qDone = 3; drawHP(); } }, steer: v => { steer = v; }, fire: on => { fireHeld = on; fireBtn.classList.toggle('on', on); } };

    // ---- the game loop ----
    const CAMOFF = { back: 9.6, up: 6.4, side: 1.4 };
    let camOn = false, bAng = 0;
    W3.onTick((dt, tm) => {
      if (paintDirty) { ptex.needsUpdate = true; paintDirty = false; }
      pickups.forEach(p => { (p.spin || p.tk).rotation.y += dt * 2.4; if (p.kind === 'food') p.tk.position.y = 1 + Math.sin(tm * 3 + p.x) * .12; });
      // the blob drifts around the middle and bounces
      if (!over) {
        bAng += dt * (.25 + angry * .06) * (live ? 1 : 0);
        blobM.position.x = Math.cos(bAng) * 5.5; blobM.position.z = Math.sin(bAng * 1.3) * 5.5;
        blobM.position.y = Math.abs(Math.sin(tm * (1.6 + angry * .3))) * .35;
        blobM.rotation.y = Math.atan2(pos.x - blobM.position.x, pos.z - blobM.position.z);
        minis.forEach((m, i) => {
          m.ang += dt * (live ? .9 : 0);
          m.g.position.set(blobM.position.x + Math.cos(m.ang) * 5, Math.abs(Math.sin(tm * 3 + i)) * .5, blobM.position.z + Math.sin(m.ang) * 5);
          m.g.rotation.y = Math.atan2(pos.x - m.g.position.x, pos.z - m.g.position.z);
          if (live) { m.cd -= dt; if (m.cd <= 0) { m.cd = HARD ? 3 : 4; lobBomb(pos.x + (Math.random() - .5) * 2, pos.z + (Math.random() - .5) * 2, m.g); } }
        });
        horns.forEach((h, i) => { h.position.y = 2.55 + Math.sin(tm * 6 + i) * .05; });
      }
      // shots fly, paint the floor and hit things
      for (let i = shotsLive.length - 1; i >= 0; i--) {
        const s = shotsLive[i];
        s.tk.position.x += s.dir.x * 18 * dt; s.tk.position.z += s.dir.z * 18 * dt; s.tk.position.y += s.vy * dt;
        s.tk.rotation.y += dt * 12; s.life -= dt; s.trail += 18 * dt;
        const sp = s.tk.position;
        if (s.trail > .9 && !s.junk) { s.trail = 0; if (sp.x * sp.x + sp.z * sp.z < AR * AR) splat(sp.x, sp.z, .45, 1); }
        let done = s.life <= 0 || sp.x * sp.x + sp.z * sp.z > (AR + 3) * (AR + 3);
        if (!done && !s.junk) for (const m of minis) { if (Math.hypot(sp.x - m.g.position.x, sp.z - m.g.position.z) < 1.5) { hitMini(m); done = true; break; } }
        if (!done && Math.hypot(sp.x - blobM.position.x, sp.z - blobM.position.z) < blobR()) { hitBlob(s); done = true; }
        if (!done && !s.junk) for (const m of minions) {
          if (Math.hypot(sp.x - m.g.position.x, sp.z - m.g.position.z) < .8) {
            m.hp--; done = true; S.sfx('pop'); spark3(V3(m.g.position.x, .8, m.g.position.z), 8, { color: '#52B788' });
            if (m.hp <= 0) { splat(m.g.position.x, m.g.position.z, 1.2, 1); remove3(m.g); minions.splice(minions.indexOf(m), 1); float3(V3(m.g.position.x, 1.6, m.g.position.z), 'POP!', 'combo'); }
            break;
          }
        }
        if (done) { if (sp.x * sp.x + sp.z * sp.z < AR * AR && !s.junk) splat(sp.x, sp.z, .9, 1); remove3(s.tk); shotsLive.splice(i, 1); }
      }
      // helpers run in and fire healthy food
      for (let i = helpers.length - 1; i >= 0; i--) {
        const H = helpers[i], f = H.f; H.life -= dt;
        const dx = H.spot.x - f.position.x, dz = H.spot.z - f.position.z, d = Math.hypot(dx, dz);
        if (H.life <= 0) { act(f, 'wave'); W3.tween(400, k => f.scale.setScalar(Math.max(.01, 1 - k))).then(() => remove3(f)); helpers.splice(i, 1); continue; }
        if (d > .3) { f.position.x += dx / d * 7 * dt; f.position.z += dz / d * 7 * dt; f.rotation.y = Math.atan2(dx, dz); if (f.userData.anim !== 'run') act(f, 'run'); }
        else {
          f.rotation.y = Math.atan2(blobM.position.x - f.position.x, blobM.position.z - f.position.z);
          H.cd -= dt;
          if (live && H.cd <= 0) { H.cd = .7; act(f, 'throw'); shoot(GOOD[Math.floor(Math.random() * GOOD.length)], V3(f.position.x, 1.3, f.position.z), 0, 'friend'); }
        }
      }
      if (!live || over) { if (camOn) camFollow(dt); return; }

      // timers
      ['shield', 'speed', 'triple', 'sticky', 'slip'].forEach(k => { if (buff[k] > 0) buff[k] = Math.max(0, buff[k] - dt); });
      heroShield.visible = buff.shield > 0;
      buffs.innerHTML = [['shield', 'water', 'Shield'], ['speed', 'banana', 'Speed'], ['triple', 'broccoli', 'x3'], ['sticky', 'lollipop', 'Sticky'], ['slip', 'friedChicken', 'Slippery']].filter(([k]) => buff[k] > 0).map(([k, art, n]) => `<span class="buff ${k === 'sticky' || k === 'slip' ? 'bad' : ''}">${A.art(art)}<b>${n} ${Math.ceil(buff[k])}</b></span>`).join('');
      spawnT -= dt;
      if (spawnT <= 0) {
        spawnT = [.7, .9, 1.1][phase - 1] * (HARD ? 1.2 : 1);
        const junkP = [.22, .34, .46][phase - 1] + (HARD ? .08 : 0);       // less healthy food as the fight goes on
        if (pickups.filter(p => p.kind === 'food').length < 14) spawnFood(Math.random() < junkP);
      }
      specialT -= dt; if (specialT <= 0) { specialT = HARD ? 11 : 8.5; spawnSpecial(); }
      bombT -= dt;
      if (bombT <= 0) {
        bombT = [2.8, 2.1, 2.4][phase - 1] - (HARD ? .4 : 0);
        lobBomb(pos.x + (Math.random() - .5) * 1.2, pos.z + (Math.random() - .5) * 1.2);
        if (phase === 2) { const a = Math.random() * 6.28; lobBomb(pos.x + Math.cos(a) * 3, pos.z + Math.sin(a) * 3); }
      }
      if (phase === 2) { minionT -= dt; if (minionT <= 0) { minionT = HARD ? 5 : 7; spawnMinion(); } }
      minions.forEach(m => {
        const dx = pos.x - m.g.position.x, dz = pos.z - m.g.position.z, d = Math.hypot(dx, dz);
        const sp2 = (HARD ? 2.4 : 1.9) * (cellAt(m.g.position.x, m.g.position.z) === 1 ? .5 : 1);    // green paint slows them down
        m.g.position.x += dx / d * sp2 * dt; m.g.position.z += dz / d * sp2 * dt;
        m.g.rotation.y = Math.atan2(dx, dz); m.g.position.y = Math.abs(Math.sin(tm * 8 + m.ph)) * .2;
        if (d < .9) { hurt(); remove3(m.g); minions.splice(minions.indexOf(m), 1); splat(pos.x, pos.z, 1, 2); }
      });

      // move Sihat
      const fwd = V3(blobM.position.x - pos.x, 0, blobM.position.z - pos.z).normalize(), right = V3(-fwd.z, 0, fwd.x);
      let mf = 0, mr = 0;
      if (keys.arrowup || keys.w || hold.up) mf += 1; if (keys.arrowdown || keys.s || hold.down) mf -= 1;
      if (keys.arrowleft || keys.a || hold.left) mr -= 1; if (keys.arrowright || keys.d || hold.right) mr += 1;
      let mv = fwd.clone().multiplyScalar(mf).add(right.clone().multiplyScalar(mr));
      if (steer) mv = V3(steer.x, 0, steer.z);
      const moving = mv.lengthSq() > .01;
      const floor = cellAt(pos.x, pos.z);
      // green paint = fast, pink syrup = sticky and slow, yellow oil = slippery (hard to stop and turn)
      if (floor === 2 && !told.sticky) { told.sticky = 1; floatText(640, 300, 'Sticky syrup floor! Slow...', 'bad'); }
      if (floor === 3 && !told.oil) { told.oil = 1; floatText(640, 300, 'Oily floor! Slippery!', 'bad'); }
      const slippy = floor === 3 || buff.slip > 0;
      if (moving) mv.normalize();
      const sp3 = 7 * (floor === 1 ? 1.3 : floor === 2 ? .5 : 1) * (buff.speed > 0 ? 1.45 : 1) * (buff.sticky > 0 ? .55 : 1);
      const want = moving ? mv.clone().multiplyScalar(sp3) : V3(0, 0, 0);
      vel.lerp(want, Math.min(1, dt * (slippy ? 1.4 : 14)));
      if (vel.lengthSq() > .01) {
        pos.x += vel.x * dt; pos.z += vel.z * dt;
        const r = Math.hypot(pos.x, pos.z); if (r > AR - .8) { pos.x *= (AR - .8) / r; pos.z *= (AR - .8) / r; }
        const bx = pos.x - blobM.position.x, bz = pos.z - blobM.position.z, bd = Math.hypot(bx, bz), mn = blobR() + .8;
        if (bd < mn) { pos.x = blobM.position.x + bx / bd * mn; pos.z = blobM.position.z + bz / bd * mn; }
      }
      hero.rotation.y = Math.atan2(blobM.position.x - pos.x, blobM.position.z - pos.z);
      if (hero.userData.anim !== (moving ? 'run' : 'idle') && !['throw', 'hurt'].includes(hero.userData.anim)) act(hero, moving ? 'run' : 'idle');
      if (cellAt(pos.x, pos.z) >= 2 && moving && Math.random() < dt * 3) spark3(V3(pos.x, .2, pos.z), 2, { color: cellAt(pos.x, pos.z) === 3 ? '#F2C94C' : '#FF6FB5' });
      for (const p of pickups.slice()) if (Math.hypot(p.x - pos.x, p.z - pos.z) < 1.05) take(p);
      fireCd -= dt; if (fireHeld && fireCd <= 0) fire();
      fireBtn.classList.toggle('ready', mag.length > 0); magEl.classList.toggle('empty', !mag.length);
      const [g2, p2] = turf(); top.querySelector('.bb-turf .g').textContent = g2 + '%'; top.querySelector('.bb-turf .p').textContent = p2 + '%';
      camFollow(dt);
      if (hp <= 0 && !over) win();
    });
    function camFollow(dt) {
      const fwd = V3(blobM.position.x - pos.x, 0, blobM.position.z - pos.z).normalize(), right = V3(-fwd.z, 0, fwd.x);
      const want = V3(pos.x - fwd.x * CAMOFF.back + right.x * CAMOFF.side, CAMOFF.up, pos.z - fwd.z * CAMOFF.back + right.z * CAMOFF.side);
      W3.camera.position.lerp(want, Math.min(1, dt * 4));
      W3.camLook.lerp(V3(pos.x + (blobM.position.x - pos.x) * .4, 1.4, pos.z + (blobM.position.z - pos.z) * .4), Math.min(1, dt * 5));
    }

    // ---- start ----
    await howTo(t, 'boss');
    if (!alive(t)) return;
    await W3.setCam([0, 6, 17], [0, 2, -2], 900);
    W3.blobMood(blobM, 'laugh');
    await say('blob_laugh');
    W3.blobMood(blobM, 'idle');
    if (!alive(t)) return;
    say('boss_intro');
    for (let i = 0; i < 6; i++) spawnFood(i === 4);
    camOn = true; live = true;

    async function win() {
      over = true; live = false; fireHeld = false;
      [padEl, fireBtn, magEl, buffs, life].forEach(e => e.remove()); const lg = sceneEl.querySelector('.bb-legend'); if (lg) lg.remove();
      minions.forEach(m => remove3(m.g)); minis.forEach(m => remove3(m.g)); bombs.forEach(b => { remove3(b.tk); remove3(b.warn); });
      const [g2] = turf();
      const bp = blobM.position.clone();
      W3.setCam([pos.x * .5 + bp.x * .5 + 2, 5, pos.z * .5 + bp.z * .5 + 10], [bp.x, 1.8, bp.z], 900);
      S.sfx('magic');
      await W3.tween(800, k => { blobM.rotation.y += .3; blobM.scale.setScalar(blobScale() * (1 - k)); }, 'in');
      if (!alive(t)) return;
      remove3(blobM);
      const buddy = W3.blob(true); put(buddy, bp.x, 0, bp.z);
      buddy.rotation.y = Math.atan2(pos.x - bp.x, pos.z - bp.z);
      W3.tween(700, k => { buddy.scale.setScalar(Math.max(.01, 1.45 * k)); }, 'back');
      spark3(V3(bp.x, 2, bp.z), 30);
      top.remove();
      W3.lights({ sky: ['#6FC3F7', '#E6F6FF'], hemi: 1.7, sun: 2.5 });
      for (let i = 0; i < 14; i++) setTimeout(() => { if (alive(t)) { const a = Math.random() * 6.28, r = Math.random() * (AR - 1); splat(Math.cos(a) * r, Math.sin(a) * r, 1.6, 1); } }, i * 90);
      act(hero, 'cheer');
      [['aina', -3, 'jump'], ['wei', 0, 'wave'], ['kavi', 3, 'jump']].forEach(([who, dx, a]) => {
        const f = kidAt(who, pos.x + dx, pos.z + 6, 'run', Math.PI); walkTo(f, pos.x + dx, pos.z + 2.5, 6).then(() => { if (alive(t)) { turn(f, Math.PI); act(f, a); } });
      });
      confetti(); S.sfx('fanfare');
      floatText(640, 200, `Healthy turf: ${g2}%`, 'combo');
      if (g2 >= 40) addCoins(20);
      await say('boss_win');
      if (!alive(t)) return;
      const apple = W3.token('apple', { r: .5, ring: '#52B788' });
      const a = V3(pos.x, 2, pos.z), b = V3(bp.x, 2.4, bp.z);
      put(apple, a.x, a.y, a.z);
      W3.flyArc(apple, a, b, 1100, 2.5, .2).then(() => { remove3(apple); if (alive(t)) { spark3(b, 16); S.sfx('magic'); W3.blobMood(buddy, 'laugh'); } });
      await say('buddy_hi');
      await sleep(400);
      if (alive(t)) award(t, 'boss', mistakes + Math.floor(hits / 2), 'certificate');
    }
  };

  /* ---------- Create your hero: boy or girl, skin, hair, clothes, a starter pet and the world theme ---------- */
  const CREATE = {
    girl: [[false, 'Boy', 'Lelaki'], [true, 'Girl', 'Perempuan']],
    skin: ['#F6CFA6', '#E6B383', '#D19560', '#B07445', '#8A5530'],
    hair: [['short', 'Short', 'Pendek'], ['curly', 'Curly', 'Kerinting'], ['buns', 'Buns', 'Sanggul'], ['long', 'Long', 'Panjang'], ['pony', 'Ponytail', 'Ekor kuda'], ['tudung', 'Tudung', 'Tudung']],
    hairC: ['#1F1A1C', '#2E211B', '#5A3A22', '#9C6B3C', '#FFB3CC', '#4D96FF', '#9B5DE5', '#F4F4F4'],
    skirt: [[false, 'Shorts', 'Seluar pendek'], [true, 'Skirt', 'Skirt']],
    pet: [['none', 'No pet', 'Tiada'], ['kitten', 'Kitten', 'Anak Kucing'], ['puppy', 'Puppy', 'Anak Anjing']],
    theme: [['sarawak', 'Sarawak', 'Kucing &amp; Midin', '#7DC95E', '#7A1F1F'], ['sabah', 'Sabah', 'Kinabalu &amp; Penyu', '#86CF63', '#1FC2D6'], ['penang', 'Penang', 'Beca &amp; Pasembur', '#F4A261', '#3D5A80'], ['kl', 'Kuala Lumpur', 'Menara &amp; Monorel', '#9DB4C0', '#1D3557'], ['night', 'Kuching Night', 'Malam di Kuching', '#2B3F7A', '#FFD166']]
  };
  SCENES.create = function (t, next) {
    W3.reset({ cam: [-1, 2.4, 12.2], look: [-1, 1.35, 6], fogNear: 30, fogFar: 90 });
    SETS.village();
    const b = Object.assign({}, BODY_DEF, state.body || {});
    if (!state.theme) state.theme = 'sarawak';
    const pod = W3.group(-3, 0, 6, W3.world);
    W3.mesh(new T3.CylinderGeometry(1.5, 1.6, .4, 8), [W3.M('#4D96FF'), W3.studMat('#4D96FF', 3, 3), W3.M('#4D96FF')], 0, .2, 0, pod);
    let avatar = null, petM = null, spinY = .35, dragX = null;
    function dress(cheer) {
      state.body = Object.assign({}, b); save();
      if (avatar) remove3(avatar); if (petM) remove3(petM);
      avatar = W3.kid('sihat', { anim: cheer ? 'cheer' : 'idle', scale: 1.15 }); put(avatar, 0, .4, 0, pod); avatar.rotation.y = spinY;
      if (cheer) setTimeout(() => { if (alive(t) && avatar) act(avatar, 'idle'); }, 1200);
      petM = null;
      if (state.avatar.pet !== 'none') { petM = W3.pet(state.avatar.pet); put(petM, 1.45, .4, -.3, pod); petM.rotation.y = -.4; petM.scale.setScalar(1.25); }
    }
    dress();
    W3.onTick((dt, tm) => { if (dragX === null) spinY += dt * .35; if (avatar) avatar.rotation.y = spinY; if (petM) petM.userData.body.position.y = Math.abs(Math.sin(tm * 3)) * .08; });
    const pd = e => { if (e.target === sceneEl) dragX = e.clientX; };
    const pm = e => { if (dragX !== null) { spinY += (e.clientX - dragX) * .012; dragX = e.clientX; } };
    const pu = () => { dragX = null; };
    sceneEl.addEventListener('pointerdown', pd); window.addEventListener('pointermove', pm); window.addEventListener('pointerup', pu);
    onCleanup(() => { sceneEl.removeEventListener('pointerdown', pd); window.removeEventListener('pointermove', pm); window.removeEventListener('pointerup', pu); });

    add(`<div class="level-title">Create Your Hero<small>Cipta Wira Kamu</small></div>`);
    add(`<div class="shop-tip card">Drag to turn your hero &middot; <small>Seret untuk pusing</small></div>`);
    const panel = add(`<div class="shop-panel card cr-panel"></div>`);
    const row = (label, ms, inner) => `<div class="cr-row"><div class="cr-lab">${label}<small>${ms}</small></div><div class="cr-opts">${inner}</div></div>`;
    function paint() {
      panel.innerHTML =
        row('I am a', 'Saya', CREATE.girl.map(([v, en, ms]) => `<button class="cr-opt big ${b.girl === v ? 'on' : ''}" data-k="girl" data-v="${v}">${en}<small>${ms}</small></button>`).join('')) +
        row('Skin', 'Kulit', CREATE.skin.map(c => `<button class="cr-sw ${b.skin === c ? 'on' : ''}" data-k="skin" data-v="${c}" style="background:${c}"></button>`).join('')) +
        row('Hair', 'Rambut', CREATE.hair.map(([v, en, ms]) => `<button class="cr-opt ${b.hair === v ? 'on' : ''}" data-k="hair" data-v="${v}">${en}<small>${ms}</small></button>`).join('')) +
        row(b.hair === 'tudung' ? 'Tudung colour' : 'Hair colour', b.hair === 'tudung' ? 'Warna tudung' : 'Warna rambut', CREATE.hairC.map(c => `<button class="cr-sw ${b.hairC === c ? 'on' : ''}" data-k="hairC" data-v="${c}" style="background:${c}"></button>`).join('')) +
        row('Wear', 'Pakai', CREATE.skirt.map(([v, en, ms]) => `<button class="cr-opt ${b.skirt === v ? 'on' : ''}" data-k="skirt" data-v="${v}">${en}<small>${ms}</small></button>`).join('')) +
        `<p class="cr-note">&#128062; <span>Pets are in the Hero Shop: earn coins in the games to buy one!</span><small>Haiwan peliharaan dijual di Kedai Wira.</small></p>` +
        `<button class="btn green cr-go">Let's go! &#9654;&#xFE0E;<small>Jom!</small></button>`;
      panel.querySelectorAll('[data-k]').forEach(btn => btn.onclick = () => {
        const k = btn.dataset.k; let v = btn.dataset.v;
        if (v === 'true') v = true; else if (v === 'false') v = false;
        S.sfx('pop');
        if (k === 'girl') { b.girl = v; b.hair = v ? 'pony' : 'short'; b.skirt = v; }
        else if (k === 'pet') {
          // the first pet is a free gift; others are in the Hero Shop
          if (v !== 'none' && !state.owned.includes('pet:' + v)) {
            if (state.starterPet && state.starterPet !== v) { S.sfx('wrong'); floatText(640, 360, 'Your free pet is ' + state.starterPet + '. More pets in the Hero Shop!', 'bad'); return; }
            state.starterPet = v; state.owned.push('pet:' + v);
          }
          state.avatar.pet = v;
        }
        else if (k === 'theme') { state.theme = v; }
        else b[k] = v;
        save(); dress(k !== 'theme'); paint();
      });
      panel.querySelector('.cr-go').onclick = () => {
        S.sfx('fanfare'); state.body = Object.assign({}, b); save();
        go(next || (state.seenIntro ? 'map' : 'intro'));
      };
    }
    paint();
    say('create_intro');
  };

  /* ---------- Certificate ---------- */
  SCENES.certificate = function () {
    W3.reset({ cam: [-5.5, 2.4, 10], look: [-4.2, 1.6, 0] });
    SETS.village();
    [['sihat', 1.2, 3, 'cheer'], ['wei', .1, 2, 'wave'], ['aina', 2.4, 2, 'jump'], ['kavi', 3.3, 3.2, 'wave']].forEach(([who, x, z, a]) => kidAt(who, x, z, a, -.4));
    const bud = W3.blob(true, { scale: .7 }); put(bud, 3.4, 0, -1.4); bud.rotation.y = -.5;
    confetti(60);
    const date = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    const rk = rankInfo(state.xp || 0);
    const starsAll = Object.values(state.stars || {}).reduce((a, b) => a + b, 0);
    const nBook = Object.keys(state.book || {}).length, nAll = BOOK_FOODS.length + BOOK_ACTS.length;
    const photo = W3.snap('sihat', 'full');
    const card = add(`<div class="cert herocard" id="certificate"><div class="hc-inner">
        <div class="hc-left">
          <div class="hc-ribbon">HEALTHY HERO CARD<small>Kad Wira Sihat</small></div>
          <div class="hc-photo">${photo ? `<img src="${photo}" alt="My hero">` : A.hero()}<span class="hc-rank r${rk.i}">${A.icon('star')}${rk.name}</span></div>
          <input class="cert-name" maxlength="20" placeholder="Type your name" value="${esc(state.name)}">
          <div class="hc-place">Healthy Hero Island &middot; Malaysia</div>
        </div>
        <div class="hc-right">
          <div class="hc-stats">
            <div><b>${starsAll}</b><small>Stars</small></div><div><b>${state.xp || 0}</b><small>XP</small></div>
            <div><b>${state.coins || 0}</b><small>Coins</small></div><div><b>${nBook}/${nAll}</b><small>Stickers</small></div>
          </div>
          <div class="hc-badges">${['food', 'plate', 'move', 'home', 'boss'].map(k => A.badge(k, state.badges[k])).join('')}</div>
          <div class="pledges"><h3>My Healthy Promises <small>Janji Sihat Saya</small></h3>
            ${window.PLEDGES.map((p, i) => `<div class="pledge ${state.pledges[i] ? 'on' : ''}" data-i="${i}">
              <span class="box">${A.icon('check')}</span><span class="pic">${A.art(p.art)}</span>
              <span class="txt">${p.en}<small>${p.ms}</small></span></div>`).join('')}
          </div>
          <div class="hc-foot"><span class="cert-date">${date}</span><span class="hc-stamp">SIHAT<br><i>&#9733;&#9733;&#9733;</i></span></div>
        </div></div></div>`);
    const name = card.querySelector('.cert-name');
    name.addEventListener('input', () => { state.name = name.value; save(); });
    card.querySelectorAll('.pledge').forEach(p => p.onclick = () => {
      const i = +p.dataset.i;
      state.pledges[i] = !state.pledges[i]; save();
      p.classList.toggle('on', state.pledges[i]);
      S.sfx(state.pledges[i] ? 'star' : 'click');
      if (state.pledges.every(Boolean)) confetti(40);
    });
    const side = add(`<div class="cert-side">
        <button class="btn green print-btn">${A.icon('print')} Print</button>
        <button class="btn map-btn">${A.icon('home')} Map</button>
        <button class="btn small again-btn">${A.icon('replay')} Play Again</button></div>`);
    side.querySelector('.print-btn').onclick = () => { S.sfx('click'); window.print(); };
    side.querySelector('.map-btn').onclick = () => { S.sfx('click'); go('map'); };
    side.querySelector('.again-btn').onclick = () => {
      S.sfx('click');
      if (!window.confirm('Start a new adventure? Your badges will be cleared.')) return;
      state = defaults(); save(); go('title');
    };
    say('cert');
  };


  /* ---------- Start ---------- */
  const startScene = new URLSearchParams(location.search).get('scene');
  go(startScene && SCENES[startScene] ? startScene : 'title');
  if (W3.crashedAt) { const n = el(`<div class="crash-note">Light mode is on (stopped at: ${esc(W3.crashedAt)})</div>`); stage.appendChild(n); setTimeout(() => n.remove(), 9000); }
})();
