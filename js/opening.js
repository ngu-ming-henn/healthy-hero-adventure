/* =========================================================
   Healthy Hero Adventure - THE OPENING
   It is snowing on the island and Bibi, a baby hornbill, is
   cold. The child drags (or taps) healthy food into her beak.
   Every bite makes her warmer: the snow stops, the sun comes
   out, and she flies the child to the title screen.
   Everything is drawn here in code (SVG + css/opening.css).
   The first visit needs 3 foods, later visits need 1.
   ========================================================= */
(function () {
  'use strict';
  const K = '#22303C';                                    // the thick cartoon outline
  const TXT = {
    cold: ['Brrr! I am <b>so cold!</b>', 'Brrr! Bibi <b>sejuk!</b>', '\u5475\u2026\u2026<b>\u597D\u51B7\u554A\uFF01</b>'],
    feed: ['Can you give me <b>healthy food?</b>', 'Boleh beri Bibi <b>makanan sihat?</b>', '\u53EF\u4EE5\u7ED9\u6211<b>\u5065\u5EB7\u98DF\u7269</b>\u5417\uFF1F'],
    apple: ['Crunch! <b>Yummy apple!</b>', 'Rangup! <b>Epal sedap!</b>', '\u8106\u8106\u7684\uFF01<b>\u82F9\u679C\u771F\u597D\u5403\uFF01</b>'],
    carrot: ['Orange like <b>my beak!</b>', 'Oren macam <b>paruh Bibi!</b>', '\u548C\u6211\u7684<b>\u5634\u5DF4\u4E00\u6837\u6A59\uFF01</b>'],
    banana: ['Banana gives me <b>energy!</b>', 'Pisang beri Bibi <b>tenaga!</b>', '\u9999\u8549\u7ED9\u6211<b>\u80FD\u91CF\uFF01</b>'],
    tickle: ['Hee hee! <b>That tickles!</b>', 'Hihi! <b>Gelilah!</b>', '\u563B\u563B\uFF01<b>\u597D\u75D2\uFF01</b>'],
    open: ['Aaah\u2026', 'Aaa\u2026', '\u554A\u2026\u2026'],
    warm: ['I am warm! <b>Fly with me!</b>', 'Dah hangat! <b>Jom terbang!</b>', '\u6211\u6696\u548C\u4E86\uFF01<b>\u4E00\u8D77\u98DE\u5427\uFF01</b>'],
    skip: ['Skip', 'Langkau', '\u8DF3\u8FC7'], go: ["Let's go!", 'Jom!', '\u51FA\u53D1\uFF01']
  };
  const BIRD = `<svg class="op-bird" viewBox="0 0 400 460" aria-hidden="true"><g stroke="${K}" stroke-width="9" stroke-linejoin="round" stroke-linecap="round">
    <path class="b-tail" d="M168 372 L150 452 L200 436 L250 452 L232 372Z" fill="#fff"/>
    <g class="b-all">
      <g class="b-wing l"><path d="M108 268 C50 276 34 340 62 388 C76 380 82 374 88 366 C92 380 98 386 108 390 C124 360 130 320 126 284Z" fill="#33508F"/></g>
      <g class="b-wing r"><path d="M292 268 C350 276 366 340 338 388 C324 380 318 374 312 366 C308 380 302 386 292 390 C276 360 270 320 274 284Z" fill="#33508F"/></g>
      <ellipse cx="200" cy="316" rx="102" ry="98" fill="#3F62AD"/>
      <ellipse class="b-belly" cx="200" cy="334" rx="66" ry="70" fill="#FFF6E0" stroke-width="7"/>
      <g fill="#FF9F1C" stroke-width="7"><path d="M150 404 q-22 2 -24 20 q14 -6 20 2 q8 -8 16 0 q6 -10 14 -2 q0 -18 -26 -20Z"/><path d="M250 404 q22 2 24 20 q-14 -6 -20 2 q-8 -8 -16 0 q-6 -10 -14 -2 q0 -18 26 -20Z"/></g>
      <g class="b-head">
        <path d="M176 54 Q158 20 184 8 Q186 30 200 38 Q204 14 228 14 Q214 34 224 54Z" fill="#33508F"/>
        <ellipse cx="200" cy="158" rx="124" ry="112" fill="#3F62AD"/>
        <path d="M200 122 C168 72 92 88 92 154 C92 208 140 226 200 226 C260 226 308 208 308 154 C308 88 232 72 200 122Z" fill="#FFF6E0" stroke-width="7"/>
        <g class="b-cheek" fill="#FF8FA3" stroke="none"><ellipse cx="112" cy="196" rx="20" ry="13"/><ellipse cx="288" cy="196" rx="20" ry="13"/></g>
        <g class="b-eyes"><ellipse cx="146" cy="146" rx="31" ry="36" fill="#fff" stroke-width="7"/><ellipse cx="254" cy="146" rx="31" ry="36" fill="#fff" stroke-width="7"/>
          <g class="b-pup" stroke="none"><circle cx="146" cy="148" r="19" fill="${K}"/><circle cx="254" cy="148" r="19" fill="${K}"/><circle cx="153" cy="140" r="7" fill="#fff"/><circle cx="261" cy="140" r="7" fill="#fff"/></g></g>
        <g class="b-smile" fill="none" stroke-width="10"><path d="M120 152 Q146 120 172 152"/><path d="M228 152 Q254 120 280 152"/></g>
        <g class="b-jaw"><path d="M158 200 Q200 214 242 200 Q240 262 200 268 Q160 262 158 200Z" fill="#C2334D"/><path d="M174 240 Q200 226 226 240 Q218 262 200 264 Q182 262 174 240Z" fill="#FF8FA3" stroke="none"/><path d="M160 226 Q168 266 200 270 Q232 266 240 226 Q226 254 200 256 Q174 254 160 226Z" fill="#FFB627" stroke-width="7"/></g>
        <path d="M144 190 Q152 160 200 158 Q248 160 256 190 Q248 234 200 248 Q152 234 144 190Z" fill="#FFB627"/>
        <path d="M166 172 Q160 118 202 104 Q242 94 250 122 Q234 118 230 134 Q240 152 234 172 Q200 158 166 172Z" fill="#EF5B2B"/>
        <path d="M168 192 Q180 180 200 179" fill="none" stroke="#FFE49A"/>
        <g class="b-muffs"><path d="M80 150 C78 20 322 20 320 150" fill="none" stroke-width="26"/><path d="M80 150 C78 20 322 20 320 150" fill="none" stroke="#2FB3A2" stroke-width="10"/><ellipse cx="78" cy="166" rx="28" ry="38" fill="#7FE0D0"/><ellipse cx="322" cy="166" rx="28" ry="38" fill="#7FE0D0"/></g>
      </g>
      <g class="b-scarf"><path d="M240 276 L288 350 L252 366 L216 288Z" fill="#E63946"/><path d="M262 318 L238 334" stroke="#fff" stroke-width="10"/><path d="M112 252 Q200 306 288 252 Q300 274 284 290 Q200 330 116 290 Q100 274 112 252Z" fill="#E63946"/><path d="M152 278 l-6 26 M200 288 v28 M248 278 l6 26" stroke="#fff" stroke-width="10"/></g>
    </g></g></svg>`;
  const tree = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="${K}" stroke-width="7" stroke-linejoin="round"><rect x="-10" y="-20" width="20" height="40" fill="#8A5A3C"/><path d="M0 -190 L70 -90 H40 L84 -14 H-84 L-40 -90 H-70Z" fill="#3FA98C"/><path class="op-cap" d="M0 -190 L42 -130 Q28 -118 18 -132 Q6 -112 -8 -130 Q-22 -114 -42 -130Z" fill="#fff"/></g>`;
  const SCENE = `<svg class="op-land" viewBox="0 0 1280 720" preserveAspectRatio="none" aria-hidden="true">
    <g class="op-sun"><g class="op-rays" stroke="#FFD166" stroke-width="14" stroke-linecap="round">${Array.from({ length: 12 }, (_, i) => `<path d="M0 -104 V-134" transform="rotate(${i * 30})"/>`).join('')}</g><circle r="80" fill="#FFD166" stroke="${K}" stroke-width="8"/><g fill="${K}"><circle cx="-24" cy="-8" r="8"/><circle cx="24" cy="-8" r="8"/></g><path d="M-26 16 Q0 44 26 16" fill="none" stroke="${K}" stroke-width="8" stroke-linecap="round"/></g>
    <g stroke="${K}" stroke-width="8" stroke-linejoin="round"><path class="op-hill1" d="M-20 560 L150 330 L230 420 L360 240 L500 430 L590 350 L760 560 V740 H-20Z"/><path class="op-cap" d="M360 240 L422 326 Q400 346 380 322 Q356 352 336 326 Q318 340 302 322Z" fill="#fff"/><path class="op-cap" d="M150 330 L196 382 Q176 396 160 378 Q138 398 108 386Z" fill="#fff"/>
    <path class="op-hill2" d="M-20 600 Q220 440 520 560 T1000 520 T1300 540 V740 H-20Z"/></g>${tree(1110, 560, 1)}${tree(1210, 590, .74)}${tree(92, 590, .82)}
    <path class="op-ground" d="M-20 640 Q300 570 640 612 T1300 620 V740 H-20Z" stroke="${K}" stroke-width="8"/></svg>`;

  function mount(root, o) {
    const S = o.S, L = { ms: 1, zh: 2 }[o.lang()] || 0, tx = k => TXT[k][L];
    const FOOD = ['apple', 'banana', 'carrot'], timers = []; let over = false, eaten = 0, busy = false, brrT = 0;
    const later = (f, ms) => { const id = setTimeout(() => { if (!over) f(); }, ms); timers.push(id); return id; };
    const box = document.createElement('div'); box.className = 'op no-zh'; box.style.setProperty('--warm', 0);
    let sd = 5; const rnd = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
    const flakes = Array.from({ length: 34 }, () => { const s = 8 + rnd() * 16; return `<i style="left:${(rnd() * 100).toFixed(1)}%;width:${s | 0}px;height:${s | 0}px;animation-duration:${(5 + rnd() * 6).toFixed(1)}s;animation-delay:-${(rnd() * 11).toFixed(1)}s;--dx:${(rnd() * 120 - 60) | 0}px"></i>`; }).join('');
    box.innerHTML = `${SCENE}<div class="op-snow">${flakes}</div><div class="op-stagebird"><div class="op-shadow"></div>${BIRD}</div>
      <div class="op-say" aria-live="polite"></div>
      <div class="op-meter" aria-hidden="true"><b>\u2744\uFE0F</b><span><i></i></span><b>\u2600\uFE0F</b></div>
      <div class="op-foods">${FOOD.map(f => `<button class="op-food" data-f="${f}" aria-label="${f}">${o.art(f)}</button>`).join('')}</div>
      <button class="op-skip">${tx('skip')} &#9654;</button><button class="btn big op-go" hidden>${tx('go')}</button>`;
    root.appendChild(box);
    const $ = q => box.querySelector(q), say = $('.op-say'), bird = $('.op-stagebird'), pup = $('.b-pup'), foods = [...box.querySelectorAll('.op-food')];
    const speak = k => { say.innerHTML = tx(k); say.classList.remove('pop'); void say.offsetWidth; say.classList.add('pop'); };
    const mouth = on => bird.classList.toggle('open', on);
    const BEAK = { x: 640, y: 318 };
    const lookAt = (x, y) => { const dx = x - 640, dy = y - 250, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 220); pup.style.transform = `translate(${(dx / d * 11 * k).toFixed(1)}px, ${(dy / d * 13 * k).toFixed(1)}px)`; };
    const finish = () => { if (over) return; stop(); o.done(); };
    function warmUp() {
      const w = Math.min(1, eaten / o.need); box.style.setProperty('--warm', w); $('.op-meter i').style.width = Math.max(8, w * 100) + '%';
      box.classList.toggle('mid', w >= .5); box.classList.toggle('hot', w >= 1);
    }
    function burst() {
      for (let i = 0; i < 12; i++) { const s = document.createElement('i'); s.className = 'op-bit'; const a = i / 12 * 6.28; s.style.cssText = `--bx:${Math.cos(a) * 150 | 0}px;--by:${Math.sin(a) * 130 | 0}px;background:${['#FFD166', '#FF8FA3', '#7FE0D0', '#fff'][i % 4]}`; box.appendChild(s); later(() => s.remove(), 750); }
    }
    function eat(b) {
      if (busy || over || b.disabled) return;
      busy = true; b.disabled = true; mouth(true); b.classList.add('fly');
      b.style.transform = `translate(${BEAK.x - b._cx}px, ${BEAK.y - b._cy}px) scale(.45)`;
      later(() => {
        b.style.visibility = 'hidden'; mouth(false); S.sfx('munch'); bird.classList.add('munch'); burst(); eaten++; warmUp(); speak(b.dataset.f);
        later(() => { bird.classList.remove('munch'); busy = false; if (eaten >= o.need) party(); }, 900);
      }, 330);
    }
    function party() {
      foods.forEach(b => { b.disabled = true; b.classList.add('gone'); });
      bird.classList.add('happy'); speak('warm'); S.sfx('fanfare');
      later(() => { const g = $('.op-go'); g.hidden = false; g.onclick = fly; }, 500);
      later(fly, 4500);                                    // little children who do not press still get into the game
    }
    let flying = false;
    function fly() { if (flying || over) return; flying = true; S.unlock(); S.sfx('whoosh'); $('.op-go').hidden = true; say.classList.add('gone'); bird.classList.add('fly'); later(finish, 950); }

    // where each food lives on the 1280 x 720 stage, and dragging it
    foods.forEach((b, i) => {
      b._cx = 640 + (i - 1) * 190; b._cy = 622; b.style.left = b._cx + 'px'; b.style.top = b._cy + 'px'; b.style.setProperty('--d', i * .12 + 's');
      let d = null;
      b.addEventListener('pointerdown', e => { if (busy || b.disabled || d) return; e.preventDefault(); S.unlock(); S.sfx('pop'); try { b.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ } d = { id: e.pointerId, p: o.toStage(e.clientX, e.clientY), moved: false }; b.classList.add('held'); });
      b.addEventListener('pointermove', e => {
        if (!d || e.pointerId !== d.id) return;
        const p = o.toStage(e.clientX, e.clientY), dx = p.x - d.p.x, dy = p.y - d.p.y; if (Math.hypot(dx, dy) > 10) d.moved = true;
        if (d.moved) { b.style.transform = `translate(${dx}px, ${dy}px) scale(1.12)`; mouth(Math.hypot(b._cx + dx - BEAK.x, b._cy + dy - BEAK.y) < 230); }
      });
      const end = e => {
        if (!d || e.pointerId !== d.id) return;
        const p = o.toStage(e.clientX, e.clientY), near = Math.hypot(b._cx + p.x - d.p.x - BEAK.x, b._cy + p.y - d.p.y - BEAK.y) < 190, tap = !d.moved; d = null; b.classList.remove('held');
        if (e.type === 'pointerup' && (tap || near)) eat(b); else { b.style.transform = ''; mouth(false); }
      };
      b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end);
      b.addEventListener('click', e => { if (e.detail === 0) eat(b); });      // keyboard
    });
    const onMove = e => { const p = o.toStage(e.clientX, e.clientY); lookAt(p.x, p.y); };
    box.addEventListener('pointermove', onMove); box.addEventListener('pointerdown', onMove);
    $('.op-bird').addEventListener('pointerdown', () => { if (busy || eaten >= o.need) return; S.unlock(); S.sfx('chirp'); speak('tickle'); bird.classList.remove('tickle'); void bird.offsetWidth; bird.classList.add('tickle'); });
    $('.op-skip').onclick = () => { S.unlock(); S.sfx('click'); finish(); };

    speak('cold'); later(() => { if (!eaten) speak('feed'); }, 2300);
    brrT = setInterval(() => { if (!eaten && !busy) S.sfx('brrr'); }, 5000);
    function stop() { over = true; clearInterval(brrT); timers.forEach(clearTimeout); }
    return stop;
  }
  window.OPENING = { mount };
})();
