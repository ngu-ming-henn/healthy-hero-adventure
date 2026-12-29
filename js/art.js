/* =========================================================
   Healthy Hero Adventure - ART
   Every picture in the game is a hand-built SVG vector drawing,
   so it stays sharp on any screen size and the whole game is tiny.
   ========================================================= */
(function () {
  'use strict';

  let uidN = 0;
  const uid = p => p + '_' + (++uidN);
  const svg = (vb, inner, cls) =>
    `<svg ${cls ? `class="${cls}" ` : ''}viewBox="${vb}" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;

  function starPts(cx, cy, R, r, n) {
    n = n || 5;
    const p = [];
    for (let i = 0; i < n * 2; i++) {
      const a = Math.PI / n * i - Math.PI / 2;
      const rad = i % 2 ? r : R;
      p.push((cx + rad * Math.cos(a)).toFixed(1) + ',' + (cy + rad * Math.sin(a)).toFixed(1));
    }
    return p.join(' ');
  }

  /* ---------------- Children ----------------
     One rig draws everybody: Sihat and his friends only differ in colours,
     hair and clothes. Arms, legs, cape, eyes and mouth are separate groups
     so CSS can make them wave, run, blink and talk.                      */
  const CAST = {
    sihat: { skin: '#D19560', skinD: '#B0713F', shirt: '#2FB3A2', shirtD: '#1F857A', shorts: '#2C5364', hair: 'short', hairC: '#2E211B', shoe: '#FF8A1F', cape: true },
    aina:  { skin: '#E6B383', skinD: '#C98C59', shirt: '#F25C8A', shirtD: '#CB3C6B', shorts: '#6A4C93', hair: 'tudung', hairC: '#FFB3CC', shoe: '#fff', longSleeve: true },
    wei:   { skin: '#F6CFA6', skinD: '#DDA777', shirt: '#FFC93C', shirtD: '#E5A50F', shorts: '#3A6EA5', hair: 'buns', hairC: '#1F1A1C', shoe: '#E63946' },
    kavi:  { skin: '#9A6238', skinD: '#7A4924', shirt: '#4D96FF', shirtD: '#2C6FD1', shorts: '#E76F51', hair: 'curly', hairC: '#1B1414', shoe: '#52B788' }
  };

  function headArt(c, mood, g) {
    const worried = mood === 'worried', tiredM = mood === 'tired';
    let back = '', front = '';
    if (c.hair === 'short') {
      front = `<path d="M57 76 Q50 26 100 25 Q150 26 143 76 Q139 60 128 55 Q126 65 114 63 Q108 55 97 57 Q90 65 79 60 Q67 62 57 76Z" fill="${c.hairC}"/>
        <path d="M74 40 Q88 30 108 31" stroke="#fff" stroke-width="5" opacity=".16" fill="none" stroke-linecap="round"/>`;
    } else if (c.hair === 'curly') {
      front = [[62, 56, 14], [72, 40, 15], [90, 31, 16], [110, 31, 16], [128, 40, 15], [138, 56, 14], [84, 50, 12], [102, 48, 13], [119, 51, 12]]
        .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c.hairC}"/>`).join('');
    } else if (c.hair === 'buns') {
      back = `<circle cx="58" cy="36" r="17" fill="${c.hairC}"/><circle cx="142" cy="36" r="17" fill="${c.hairC}"/><circle cx="100" cy="72" r="46" fill="${c.hairC}"/>`;
      front = `<path d="M57 78 Q52 27 100 26 Q148 27 143 78 Q140 60 132 56 L68 56 Q60 60 57 78Z" fill="${c.hairC}"/>
        <path d="M48 46 q10 8 20 0 M132 46 q10 8 20 0" stroke="#E63946" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    } else {
      back = `<path d="M50 78 Q46 22 100 21 Q154 22 150 78 Q156 118 140 138 Q100 156 60 138 Q44 118 50 78Z" fill="${c.hairC}"/>`;
    }
    const face = c.hair === 'tudung'
      ? `<path d="M62 78 Q62 42 100 42 Q138 42 138 78 Q138 116 100 117 Q62 116 62 78Z" fill="url(#${g})"/>
         <path d="M62 76 Q64 40 100 39 Q136 40 138 76" stroke="#F58FB2" stroke-width="5" fill="none" stroke-linecap="round"/>`
      : `<circle cx="58" cy="80" r="9" fill="${c.skin}"/><circle cx="142" cy="80" r="9" fill="${c.skin}"/>
         <circle cx="58" cy="80" r="4.5" fill="${c.skinD}" opacity=".5"/><circle cx="142" cy="80" r="4.5" fill="${c.skinD}" opacity=".5"/>
         <circle cx="100" cy="75" r="43" fill="url(#${g})"/>`;
    const band = c.cape ? `<path d="M58 66 Q100 45 142 66 L142 75 Q100 54 58 75Z" fill="#FFD166"/><path d="M58 72 Q100 51 142 72 L142 75 Q100 54 58 75Z" fill="#E9A92B"/>` : '';
    const brows = worried ? 'M75 73 Q83 66 92 66 M108 66 Q117 66 125 73' : tiredM ? 'M75 73 L91 71 M109 71 L125 73' : 'M75 71 Q83 64 92 69 M108 69 Q117 64 125 71';
    const eye = x => tiredM
      ? `<path d="M${x - 8} 85 Q${x} 92 ${x + 8} 85" stroke="#2A1C17" stroke-width="3.6" fill="none" stroke-linecap="round"/>`
      : `<ellipse cx="${x}" cy="85" rx="7" ry="9" fill="#2A1C17"/><ellipse cx="${x}" cy="89" rx="4.2" ry="4" fill="#7A4B2C" opacity=".75"/><circle cx="${x + 2.5}" cy="81" r="3" fill="#fff"/><circle cx="${x - 2.5}" cy="88.5" r="1.4" fill="#fff"/>`;
    const rest = worried ? `<ellipse cx="100" cy="106" rx="6" ry="5" fill="#7A2430"/>`
      : tiredM ? `<path d="M91 107 Q100 102 109 107" stroke="#7A3B2A" stroke-width="3.6" fill="none" stroke-linecap="round"/>`
        : `<path d="M86 99 Q100 103 114 99 Q112 114 100 114 Q88 114 86 99Z" fill="#7A2430"/><path d="M88 100.5 Q100 104 112 100.5 L111 104 Q100 107 89 104Z" fill="#fff"/><path d="M92 111 Q100 105 108 111 Q100 116 92 111Z" fill="#F0808F"/>`;
    return `${back}${face}${front}${band}
      <path d="${brows}" stroke="${c.hair === 'tudung' ? '#4A2E20' : c.hairC}" stroke-width="3.8" fill="none" stroke-linecap="round"/>
      <g class="h-eyes">${eye(83)}${eye(117)}</g>
      <path d="M97 94 Q100 97 103 94" stroke="${c.skinD}" stroke-width="3" fill="none" stroke-linecap="round"/>
      <ellipse cx="72" cy="98" rx="7.5" ry="5" fill="#FF7B7B" opacity=".38"/><ellipse cx="128" cy="98" rx="7.5" ry="5" fill="#FF7B7B" opacity=".38"/>
      <g class="m-rest">${rest}</g>
      <g class="m-talk"><ellipse cx="100" cy="105" rx="10" ry="8" fill="#7A2430"/><ellipse cx="100" cy="109.5" rx="6" ry="3" fill="#F0808F"/></g>`;
  }
  const skinGrad = (g, c) => `<radialGradient id="${g}" cx="42%" cy="34%" r="72%"><stop offset="0" stop-color="${c.skin}"/><stop offset=".7" stop-color="${c.skin}"/><stop offset="1" stop-color="${c.skinD}"/></radialGradient>`;

  function hero(opts) {
    opts = opts || {};
    const who = opts.who || 'sihat', c = CAST[who];
    const g = uid('sk'), gs = uid('sh'), gc = uid('cp');
    const leg = (x, left) => `
      <rect x="${x}" y="190" width="20" height="64" rx="10" fill="${c.longSleeve ? c.shorts : c.skin}"/>
      <rect x="${x + (left ? 14 : 0)}" y="205" width="6" height="36" fill="#000" opacity=".07"/>
      <rect x="${x - .5}" y="237" width="21" height="15" rx="4" fill="#fff"/><path d="M${x} 242 h20" stroke="#FF8A1F" stroke-width="2.5"/>
      <path d="M${x - (left ? 11 : 1)} 262 q0 -14 ${left ? 21 : 11} -14 q${left ? 11 : 21} 0 ${left ? 11 : 21} 14Z" fill="${c.shoe}"/>
      <rect x="${x - (left ? 12 : 2)}" y="259" width="34" height="6" rx="3" fill="${c.shoe === '#fff' ? '#D8C6EC' : '#fff'}"/>`;
    const arm = x => `
      <rect x="${x}" y="117" width="18" height="60" rx="9" fill="${c.longSleeve ? c.shirt : c.skin}"/>
      <path d="M${x - 1} 128 Q${x - 1} 116 ${x + 9} 116 Q${x + 19} 116 ${x + 19} 128 V144 Q${x + 9} 149 ${x - 1} 144Z" fill="${c.shirt}"/>
      ${c.cape ? `<rect x="${x - .5}" y="162" width="19" height="8" rx="4" fill="#FFD166"/>` : ''}
      <circle cx="${x + 9}" cy="181" r="10.5" fill="${c.skin}"/><circle cx="${x < 100 ? x + 18 : x}" cy="177" r="4.5" fill="${c.skin}"/>`;
    return svg('0 0 200 300', `
      <defs>${skinGrad(g, c)}
        <linearGradient id="${gs}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.shirt}"/><stop offset="1" stop-color="${c.shirtD}"/></linearGradient>
        <linearGradient id="${gc}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C21F36"/><stop offset=".5" stop-color="#EF4056"/><stop offset="1" stop-color="#D62B42"/></linearGradient></defs>
      <ellipse class="h-shadow" cx="100" cy="265" rx="50" ry="7" fill="rgba(20,40,40,.22)"/>
      <g class="h-body">
        ${c.cape ? `<g class="h-cape"><path d="M74 118 Q100 128 126 118 L160 232 Q146 244 130 236 Q115 250 100 238 Q85 250 70 236 Q54 244 40 232 Z" fill="url(#${gc})"/>
          <path d="M66 236 L80 150 M100 238 V150 M134 236 L120 150" stroke="#A3152B" stroke-width="3" opacity=".35" stroke-linecap="round"/></g>` : ''}
        <g class="h-legL">${leg(79, true)}</g><g class="h-legR">${leg(101, false)}</g>
        <rect x="91" y="102" width="18" height="20" fill="${c.skinD}"/>
        <path d="M68 136 Q68 113 92 113 H108 Q132 113 132 136 V190 H68Z" fill="url(#${gs})"/>
        ${c.longSleeve ? `<path d="M67 180 H133 L136 214 Q100 222 64 214Z" fill="${c.shirtD}"/>`
          : `<path d="M68 180 H132 L134 208 Q134 212 129 212 H106 L100 200 L94 212 H71 Q66 212 66 208Z" fill="${c.shorts}"/><rect x="68" y="178" width="64" height="7" rx="3" fill="#000" opacity=".18"/>`}
        ${c.cape ? `<circle cx="100" cy="153" r="17" fill="#fff" opacity=".95"/><polygon points="${starPts(100, 154, 14, 6)}" fill="#FFC21A"/>
          <path d="M72 120 Q100 136 128 120" stroke="#C21F36" stroke-width="8" fill="none" stroke-linecap="round"/><circle cx="100" cy="128" r="5" fill="#FFD166"/>` : ''}
        ${who === 'wei' ? '<path d="M68 146 H132 M68 162 H132" stroke="#fff" stroke-width="6" opacity=".75"/>' : ''}
        ${who === 'kavi' ? '<circle cx="100" cy="150" r="13" fill="#fff" opacity=".9"/><path d="M95 144 H104 L99 157" stroke="#2C6FD1" stroke-width="4" fill="none"/>' : ''}
        <g class="h-armL">${arm(55)}</g><g class="h-armR">${arm(127)}</g>
        <g class="h-head">${headArt(c, opts.mood, g)}</g>
      </g>`, 'hero who-' + who + ' ' + (opts.anim || 'anim-idle'));
  }

  /* Close-up shown beside the subtitle while a character is speaking */
  function portrait(who) {
    if (who === 'sihat') {
      const g = uid('sk');
      return svg('46 14 108 108', `<defs>${skinGrad(g, CAST.sihat)}</defs>${headArt(CAST.sihat, 'happy', g)}`, 'who-sihat');
    }
    return blob(who === 'buddy').replace('viewBox="0 0 260 240"', 'viewBox="10 10 240 220"');
  }

  /* ---------------- Sugar Blob / Buddy Blob ---------------- */
  function blob(happy) {
    const g = uid('blob');
    const c1 = happy ? '#9BF0C4' : '#D69CFF';
    const c2 = happy ? '#2A9D8F' : '#7B2CBF';
    const body = 'M34 206 Q6 204 16 164 Q4 116 48 96 Q56 34 130 32 Q204 34 212 96 Q256 116 244 164 Q254 204 226 206 Q206 220 188 206 Q166 222 146 206 Q126 220 106 206 Q86 222 66 206 Q50 218 34 206Z';
    let face, extra = '';
    if (!happy) {
      const sprinkles = [[70, 70, '#FFD166', 20], [100, 52, '#4D96FF', -30], [150, 50, '#52B788', 40], [184, 76, '#FF6FB5', -10],
        [60, 140, '#FFD166', 60], [200, 140, '#4D96FF', 15], [92, 186, '#FF6FB5', -40], [176, 184, '#FFD166', 30], [130, 70, '#FF6FB5', 75]];
      extra = sprinkles.map(([x, y, c, r]) => `<rect x="${x - 9}" y="${y - 3.5}" width="18" height="7" rx="3.5" fill="${c}" transform="rotate(${r} ${x} ${y})"/>`).join('') +
        // lollipop in hand
        `<path d="M222 166 L238 96" stroke="#F1E3D3" stroke-width="7" stroke-linecap="round"/>
         <circle cx="240" cy="76" r="21" fill="#FF6FB5"/>
         <path d="M236 76 a4 4 0 0 1 8 0 a8.5 8.5 0 0 1 -17 0 a13 13 0 0 1 26 0" stroke="#fff" stroke-width="4" fill="none"/>`;
      face = `
        <g class="b-eyes"><ellipse cx="100" cy="118" rx="22" ry="24" fill="#fff"/><ellipse cx="160" cy="118" rx="22" ry="24" fill="#fff"/>
        <circle cx="104" cy="126" r="9" fill="#240046"/><circle cx="156" cy="126" r="9" fill="#240046"/>
        <path d="M77 118 A23 24 0 0 1 123 118 Z" fill="#6422A5"/><path d="M137 118 A23 24 0 0 1 183 118 Z" fill="#6422A5"/></g>
        <g class="m-rest"><path d="M96 164 Q130 184 168 156" stroke="#3C096C" stroke-width="6" fill="none" stroke-linecap="round"/>
        <path d="M140 172 l8 -2 l1 10 z" fill="#fff"/></g>
        <g class="m-talk"><ellipse cx="131" cy="170" rx="26" ry="16" fill="#3C096C"/><path d="M116 157 h9 l-4 9z M139 157 h9 l-4 9z" fill="#fff"/><ellipse cx="131" cy="179" rx="14" ry="6" fill="#FF7EB6"/></g>`;
    } else {
      extra = `<path d="M62 74 Q130 40 198 74 L196 88 Q130 56 64 88Z" fill="#FFD166"/>
        <path d="M128 34 Q126 14 140 8 Q144 24 132 34Z" fill="#52B788"/>`;
      face = `
        <ellipse cx="100" cy="120" rx="20" ry="22" fill="#fff"/><ellipse cx="160" cy="120" rx="20" ry="22" fill="#fff"/>
        <circle cx="102" cy="122" r="11" fill="#143D3A"/><circle cx="158" cy="122" r="11" fill="#143D3A"/>
        <circle cx="106" cy="117" r="4" fill="#fff"/><circle cx="162" cy="117" r="4" fill="#fff"/>
        <circle cx="76" cy="152" r="10" fill="#F28482" opacity=".6"/><circle cx="184" cy="152" r="10" fill="#F28482" opacity=".6"/>
        <g class="m-rest"><path d="M100 152 Q130 196 160 152 Q130 164 100 152Z" fill="#7A2430"/><path d="M112 168 Q130 182 148 168 Q130 162 112 168Z" fill="#E86A7A"/></g>
        <g class="m-talk"><ellipse cx="130" cy="163" rx="22" ry="14" fill="#7A2430"/><ellipse cx="130" cy="171" rx="12" ry="5" fill="#E86A7A"/></g>`;
    }
    return svg('0 0 260 240', `
      <defs><radialGradient id="${g}" cx="40%" cy="30%" r="75%"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></radialGradient></defs>
      <ellipse cx="130" cy="226" rx="105" ry="10" fill="rgba(0,0,0,.15)"/>
      <g class="blob-body">
        <path d="${body}" fill="url(#${g})"/>
        <path d="M34 206 Q6 204 16 164 Q40 196 130 190 Q224 196 244 164 Q254 204 226 206 Q206 220 188 206 Q166 222 146 206 Q126 220 106 206 Q86 222 66 206 Q50 218 34 206Z" fill="#000" opacity=".1"/>
        <ellipse cx="88" cy="66" rx="24" ry="11" fill="#fff" opacity=".5" transform="rotate(-28 88 66)"/><circle cx="58" cy="94" r="6" fill="#fff" opacity=".45"/>
        ${extra}${face}
      </g>`, 'blob ' + (happy ? 'happy who-buddy' : 'sugar who-blob'));
  }

  /* ---------------- Food (100 x 100 each) ---------------- */
  const FOOD = {
    apple: `<path d="M50 30 C35 18 12 24 12 50 C12 76 32 92 50 86 C68 92 88 76 88 50 C88 24 65 18 50 30Z" fill="#E63946"/>
      <path d="M50 30 Q52 18 58 10" stroke="#6B4226" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M55 22 Q68 8 82 16 Q68 30 55 22Z" fill="#52B788"/>
      <ellipse cx="30" cy="46" rx="7" ry="12" fill="#fff" opacity=".4" transform="rotate(20 30 46)"/>`,
    broccoli: `<path d="M42 56 L37 92 Q50 97 63 92 L58 56Z" fill="#95D5B2"/>
      <path d="M44 66 L50 58 M56 66 L50 58" stroke="#74C69D" stroke-width="4"/>
      <circle cx="28" cy="46" r="17" fill="#2D6A4F"/><circle cx="72" cy="46" r="17" fill="#2D6A4F"/>
      <circle cx="50" cy="30" r="21" fill="#40916C"/><circle cx="50" cy="54" r="16" fill="#40916C"/>
      <circle cx="40" cy="24" r="4" fill="#74C69D"/><circle cx="58" cy="34" r="3.5" fill="#74C69D"/><circle cx="24" cy="42" r="3.5" fill="#52B788"/><circle cx="74" cy="42" r="3.5" fill="#52B788"/>`,
    fish: `<path d="M44 34 Q52 20 64 34Z" fill="#2F6FD0"/>
      <path d="M14 50 Q38 22 68 38 L90 24 L85 50 L90 76 L68 62 Q38 78 14 50Z" fill="#4D96FF"/>
      <path d="M45 38 Q52 50 45 62" stroke="#2F6FD0" stroke-width="3" fill="none"/>
      <circle cx="30" cy="46" r="5.5" fill="#fff"/><circle cx="31" cy="46" r="2.8" fill="#222"/>
      <path d="M58 46 q4 4 0 8 M66 46 q4 4 0 8" stroke="#A9CBFF" stroke-width="2.5" fill="none"/>`,
    water: `<path d="M28 16 H72 L66 90 Q65 94 60 94 H40 Q35 94 34 90Z" fill="#EEF9FF" stroke="#9CCFE8" stroke-width="3"/>
      <path d="M30 38 H70 L66 90 Q65 94 60 94 H40 Q35 94 34 90Z" fill="#7CC6FE"/>
      <rect x="38" y="44" width="5" height="36" rx="2.5" fill="#fff" opacity=".65"/>
      <circle cx="56" cy="60" r="3" fill="#fff" opacity=".75"/><circle cx="50" cy="75" r="2" fill="#fff" opacity=".75"/><circle cx="60" cy="80" r="2.5" fill="#fff" opacity=".75"/>`,
    lollipop: `<rect x="47" y="52" width="6" height="44" rx="3" fill="#EADBC8"/>
      <circle cx="50" cy="36" r="28" fill="#FF6FB5"/>
      <path d="M46 36 a4 4 0 0 1 8 0 a8.5 8.5 0 0 1 -17 0 a13.5 13.5 0 0 1 27 0 a18.5 18.5 0 0 1 -37 0" stroke="#fff" stroke-width="5" fill="none"/>`,
    soda: `<circle cx="62" cy="7" r="3" fill="#9CCFE8"/><circle cx="70" cy="3" r="2" fill="#9CCFE8"/>
      <rect x="28" y="14" width="44" height="76" rx="8" fill="#E63946"/>
      <rect x="30" y="10" width="40" height="8" rx="4" fill="#C9CED6"/>
      <rect x="30" y="86" width="40" height="8" rx="4" fill="#C9CED6"/>
      <path d="M28 44 Q50 32 72 44 V56 Q50 44 28 56Z" fill="#fff"/>
      <rect x="34" y="20" width="6" height="62" rx="3" fill="#fff" opacity=".3"/>`,
    friedChicken: `<path d="M60 60 L80 82" stroke="#F4EBDD" stroke-width="11" stroke-linecap="round"/>
      <circle cx="80" cy="90" r="7.5" fill="#F4EBDD"/><circle cx="89" cy="81" r="7.5" fill="#F4EBDD"/>
      <path d="M16 40 Q14 12 42 12 Q76 14 72 46 Q70 68 54 72 Q26 78 16 40Z" fill="#D98E32"/>
      <circle cx="32" cy="28" r="5" fill="#B86E1F"/><circle cx="52" cy="24" r="4" fill="#B86E1F"/><circle cx="58" cy="50" r="5" fill="#B86E1F"/><circle cx="34" cy="54" r="4" fill="#B86E1F"/><circle cx="44" cy="40" r="3" fill="#F2B45C"/>`,
    donut: `<circle cx="50" cy="52" r="26" fill="none" stroke="#E9B872" stroke-width="26"/>
      <circle cx="50" cy="50" r="25" fill="none" stroke="#FF8FC7" stroke-width="20"/>
      <rect x="30" y="30" width="9" height="4" rx="2" fill="#FFD166" transform="rotate(30 34 32)"/>
      <rect x="58" y="28" width="9" height="4" rx="2" fill="#4D96FF" transform="rotate(-20 62 30)"/>
      <rect x="70" y="52" width="9" height="4" rx="2" fill="#52B788" transform="rotate(60 74 54)"/>
      <rect x="26" y="58" width="9" height="4" rx="2" fill="#4D96FF" transform="rotate(-50 30 60)"/>
      <rect x="48" y="70" width="9" height="4" rx="2" fill="#FFD166" transform="rotate(10 52 72)"/>`,
    rice: `<path d="M16 50 Q20 30 36 32 Q44 16 60 26 Q78 24 84 50Z" fill="#fff" stroke="#E5E0D8" stroke-width="2"/>
      <g fill="#E5E0D8"><ellipse cx="34" cy="42" rx="3" ry="1.6"/><ellipse cx="50" cy="32" rx="3" ry="1.6"/><ellipse cx="64" cy="40" rx="3" ry="1.6"/><ellipse cx="46" cy="44" rx="3" ry="1.6"/><ellipse cx="72" cy="46" rx="3" ry="1.6"/></g>
      <path d="M12 50 H88 Q86 84 50 88 Q14 84 12 50Z" fill="#4D96FF"/>
      <path d="M18 60 H82" stroke="#fff" stroke-width="3" opacity=".55"/>
      <rect x="38" y="86" width="24" height="7" rx="3" fill="#2F6FD0"/>`,
    bread: `<path d="M22 88 V42 Q14 40 14 30 Q14 14 34 14 H66 Q86 14 86 30 Q86 40 78 42 V88 Q78 92 74 92 H26 Q22 92 22 88Z" fill="#A86E3D"/>
      <path d="M28 85 V39 Q21 37 21 30 Q21 21 34 21 H66 Q79 21 79 30 Q79 37 72 39 V85Z" fill="#E9C28F"/>
      <g fill="#A86E3D"><ellipse cx="38" cy="40" rx="2.5" ry="1.5"/><ellipse cx="58" cy="50" rx="2.5" ry="1.5"/><ellipse cx="44" cy="64" rx="2.5" ry="1.5"/><ellipse cx="62" cy="72" rx="2.5" ry="1.5"/><ellipse cx="36" cy="76" rx="2.5" ry="1.5"/></g>`,
    egg: `<path d="M18 50 Q14 24 40 22 Q58 10 76 26 Q92 36 86 56 Q88 80 62 82 Q46 92 28 80 Q10 70 18 50Z" fill="#fff" stroke="#DED4C4" stroke-width="3"/>
      <circle cx="52" cy="50" r="17" fill="#FFB703"/><circle cx="46" cy="44" r="5" fill="#fff" opacity=".6"/>`,
    carrot: `<path d="M60 32 Q58 10 70 6 Q68 22 64 32Z" fill="#52B788"/>
      <path d="M64 34 Q80 14 92 18 Q80 30 68 38Z" fill="#40916C"/>
      <path d="M48 32 Q66 24 72 42 Q74 50 66 56 L28 90 Q22 94 22 86 L40 44 Q42 36 48 32Z" fill="#F77F00"/>
      <path d="M45 52 l8 4 M38 66 l8 4 M32 78 l6 3" stroke="#D95F00" stroke-width="3" stroke-linecap="round"/>`,
    banana: `<path d="M20 30 Q24 78 72 80 Q86 80 88 72 Q60 70 44 52 Q32 38 30 26 Q26 20 20 30Z" fill="#FFD23F"/>
      <path d="M28 40 Q40 68 72 75" stroke="#E9B400" stroke-width="3" fill="none"/>
      <path d="M20 30 Q17 23 22 19 L29 23Z" fill="#7A5230"/>
      <path d="M86 71 L93 73 L89 80Z" fill="#7A5230"/>`,
    tehTarik: `<path d="M38 12 q4 -6 0 -10 M50 12 q4 -6 0 -10 M62 12 q4 -6 0 -10" stroke="#C9CED6" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M26 18 H74 L68 90 Q67 94 62 94 H38 Q33 94 32 90Z" fill="#F6EFE6" stroke="#C9B79C" stroke-width="3"/>
      <path d="M28 36 H72 L68 90 Q67 94 62 94 H38 Q33 94 32 90Z" fill="#C8875A"/>
      <path d="M27.5 28 Q50 20 72.5 28 L71.5 38 H28.5Z" fill="#F3E1C7"/>`
  };

  /* ---------------- Activities (100 x 100) ---------------- */
  const ACT = {
    takraw: `<circle cx="50" cy="50" r="40" fill="#E9C46A"/><g fill="none" stroke="#B5833A" stroke-width="5"><circle cx="50" cy="50" r="40"/>
      <path d="M14 34 Q50 52 86 34 M14 66 Q50 48 86 66 M34 14 Q52 50 34 86 M66 14 Q48 50 66 86"/></g>
      <g fill="#F6E3A8"><circle cx="50" cy="50" r="7"/><circle cx="27" cy="50" r="5"/><circle cx="73" cy="50" r="5"/><circle cx="50" cy="26" r="5"/><circle cx="50" cy="74" r="5"/></g>
      <ellipse cx="36" cy="30" rx="9" ry="5" fill="#fff" opacity=".35" transform="rotate(-35 36 30)"/>`,
    football: `<circle cx="50" cy="50" r="41" fill="#fff"/><g fill="#2B2F3A" style="clip-path:circle(41px at 50px 50px)"><polygon points="50.0,36.0 63.3,45.7 58.2,61.3 41.8,61.3 36.7,45.7"/><polygon points="57.6,1.5 62.4,16.0 50.0,25.0 37.6,16.0 42.4,1.5"/><polygon points="98.5,42.3 86.1,51.3 73.8,42.3 78.5,27.7 93.8,27.7"/><polygon points="72.3,93.7 60.0,84.8 64.7,70.2 80.0,70.2 84.7,84.8"/><polygon points="15.3,84.8 20.0,70.2 35.3,70.2 40.0,84.8 27.7,93.7"/><polygon points="6.2,27.7 21.5,27.7 26.2,42.3 13.9,51.3 1.5,42.3"/></g>
      <path d="M50.0 37.0 L50.0 23.0 M62.4 46.0 L75.7 41.7 M57.6 60.5 L65.9 71.8 M42.4 60.5 L34.1 71.8 M37.6 46.0 L24.3 41.7" stroke="#2B2F3A" stroke-width="3"/><circle cx="50" cy="50" r="41" fill="none" stroke="#2B2F3A" stroke-width="3"/>`,
    bicycle: `<circle cx="24" cy="64" r="18" fill="none" stroke="#264653" stroke-width="5"/>
      <circle cx="76" cy="64" r="18" fill="none" stroke="#264653" stroke-width="5"/>
      <path d="M24 64 L42 40 L68 40 L76 64 M42 40 L50 64 L68 40 M50 64 L24 64" stroke="#E63946" stroke-width="5" fill="none" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="M35 34 H49" stroke="#222" stroke-width="6" stroke-linecap="round"/>
      <path d="M68 40 L64 28 H76" stroke="#222" stroke-width="4" fill="none" stroke-linecap="round"/>
      <circle cx="50" cy="64" r="5" fill="#264653"/>`,
    rope: `<path d="M22 34 Q18 98 50 92 Q82 98 78 34" stroke="#FF6FB5" stroke-width="5" fill="none"/>
      <rect x="15" y="10" width="14" height="28" rx="7" fill="#4D96FF"/><rect x="71" y="10" width="14" height="28" rx="7" fill="#4D96FF"/>
      <path d="M44 20 l4 -6 M52 22 l6 -4 M40 26 l-4 -4" stroke="#FFD166" stroke-width="3" stroke-linecap="round"/>`,
    tv: `<path d="M36 10 L50 24 L64 10" stroke="#264653" stroke-width="4" fill="none" stroke-linecap="round"/>
      <rect x="10" y="24" width="80" height="58" rx="8" fill="#264653"/>
      <rect x="17" y="31" width="66" height="44" rx="4" fill="#7EC8F5"/>
      <circle cx="42" cy="50" r="8" fill="#FFD166"/><path d="M54 62 L64 46 L74 62Z" fill="#52B788"/>
      <rect x="32" y="82" width="36" height="7" rx="3" fill="#264653"/>`,
    phone: `<rect x="28" y="8" width="44" height="84" rx="9" fill="#222"/>
      <rect x="32" y="17" width="36" height="64" rx="3" fill="#9B5DE5"/>
      <circle cx="43" cy="38" r="6" fill="#FFD166"/><rect x="51" y="54" width="11" height="11" rx="2" fill="#00F5D4"/>
      <path d="M38 70 H62" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>
      <circle cx="50" cy="87" r="2.5" fill="#666"/>`,
    sofa: `<rect x="14" y="30" width="72" height="36" rx="10" fill="#F4A261"/>
      <rect x="22" y="54" width="56" height="22" rx="6" fill="#F6BD60"/>
      <rect x="6" y="46" width="18" height="34" rx="8" fill="#E76F51"/>
      <rect x="76" y="46" width="18" height="34" rx="8" fill="#E76F51"/>
      <rect x="12" y="80" width="7" height="9" fill="#6B4226"/><rect x="81" y="80" width="7" height="9" fill="#6B4226"/>`
  };

  /* ---------------- More food and everyday things (100 x 100) ---------------- */
  const at = (x, y, s, inner) => `<g transform="translate(${x} ${y}) scale(${s})">${inner}</g>`;
  const dish = (cx, cy, r) => `<ellipse cx="${cx}" cy="${cy + 3}" rx="${r}" ry="${r * .42}" fill="#000" opacity=".12"/><ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${r * .42}" fill="#fff" stroke="#D9D2C5" stroke-width="2.5"/><ellipse cx="${cx}" cy="${cy}" rx="${r * .7}" ry="${r * .28}" fill="none" stroke="#EEE8DE" stroke-width="2"/>`;
  const kid = (x, y, eyes) => `<circle cx="${x}" cy="${y}" r="10" fill="#D19560"/><path d="M${x - 10} ${y - 1} Q${x - 10} ${y - 13} ${x} ${y - 12} Q${x + 10} ${y - 13} ${x + 10} ${y - 1} Q${x + 4} ${y - 7} ${x - 10} ${y - 1}Z" fill="#2E211B"/>` +
    (eyes === 'open' ? `<circle cx="${x - 3.5}" cy="${y + 1}" r="1.8" fill="#2A1C17"/><circle cx="${x + 3.5}" cy="${y + 1}" r="1.8" fill="#2A1C17"/>`
      : `<path d="M${x - 6} ${y + 1} q2.5 2.5 5 0 M${x + 1} ${y + 1} q2.5 2.5 5 0" stroke="#2A1C17" stroke-width="1.6" fill="none" stroke-linecap="round"/>`);
  const bed = `<rect x="6" y="44" width="11" height="48" rx="4" fill="#8B5A2B"/><rect x="83" y="58" width="11" height="34" rx="4" fill="#8B5A2B"/>
    <rect x="10" y="64" width="80" height="18" rx="5" fill="#A86E3D"/><rect x="12" y="58" width="76" height="12" rx="6" fill="#fff"/>
    <ellipse cx="27" cy="55" rx="13" ry="7" fill="#fff" stroke="#DDE3EA" stroke-width="2"/>`;
  const blanket = c => `<path d="M38 52 H86 Q91 52 91 58 V72 H34 V56 Q34 52 38 52Z" fill="${c}"/><path d="M40 59 h46 M40 65 h46" stroke="#fff" stroke-width="2.4" opacity=".45"/>`;
  const plateFrac = half => `<circle cx="50" cy="50" r="42" fill="#fff" stroke="#ddd" stroke-width="4"/><circle cx="50" cy="50" r="37" fill="#EDEFF2"/>
    ${half ? '<path d="M50 13 A37 37 0 0 1 50 87Z" fill="#FFD76B"/>' : '<path d="M50 50 L50 13 A37 37 0 0 1 87 50Z" fill="#FFD76B"/>'}
    <path d="M50 13 V87${half ? '' : ' M50 50 H87'}" stroke="#fff" stroke-width="3"/>`;

  Object.assign(FOOD, {
    milk: `<path d="M30 32 L38 12 H62 L70 32 V90 Q70 94 66 94 H34 Q30 94 30 90Z" fill="#fff" stroke="#B8D8EE" stroke-width="3"/>
      <path d="M30 32 H70" stroke="#B8D8EE" stroke-width="3"/><path d="M38 12 L50 32 L62 12" fill="none" stroke="#B8D8EE" stroke-width="2.5"/>
      <rect x="31.5" y="50" width="37" height="30" fill="#4D96FF"/><path d="M50 56 Q58 66 50 74 Q42 66 50 56Z" fill="#fff"/>
      <rect x="35" y="36" width="5" height="50" rx="2.5" fill="#000" opacity=".05"/>`,
    watermelon: `<g transform="rotate(-12 50 50)"><path d="M6 38 A44 44 0 0 0 94 38Z" fill="#2D8A4E"/><path d="M11 38 A39 39 0 0 0 89 38Z" fill="#E9F7D9"/>
      <path d="M15 38 A35 35 0 0 0 85 38Z" fill="#FF5D73"/><g fill="#2B2118"><ellipse cx="34" cy="50" rx="2.2" ry="3.4"/><ellipse cx="50" cy="56" rx="2.2" ry="3.4"/><ellipse cx="66" cy="50" rx="2.2" ry="3.4"/><ellipse cx="42" cy="64" rx="2.2" ry="3.4"/><ellipse cx="58" cy="64" rx="2.2" ry="3.4"/></g>
      <path d="M20 42 Q34 46 44 43" stroke="#fff" stroke-width="3" opacity=".4" fill="none" stroke-linecap="round"/></g>`,
    chips: `<g fill="#F4C542" stroke="#D9A21B" stroke-width="2"><ellipse cx="38" cy="16" rx="11" ry="7" transform="rotate(-20 38 16)"/><ellipse cx="60" cy="13" rx="11" ry="7" transform="rotate(25 60 13)"/></g>
      <path d="M22 20 H78 L74 28 Q82 56 74 84 L78 92 H22 L26 84 Q18 56 26 28Z" fill="#E63946"/>
      <path d="M22 20 H78 L74 28 H26Z M26 84 H74 L78 92 H22Z" fill="#C21F36"/>
      <ellipse cx="50" cy="57" rx="18" ry="15" fill="#FFD166"/><ellipse cx="50" cy="57" rx="11" ry="8" fill="#F4C542" stroke="#D9A21B" stroke-width="2"/>
      <rect x="30" y="32" width="5" height="46" rx="2.5" fill="#fff" opacity=".25"/>`,
    iceCream: `<path d="M30 50 L50 96 L70 50Z" fill="#E9B872"/><path d="M36 58 L58 82 M44 52 L64 70 M60 56 L44 86 M52 52 L36 64" stroke="#C98B48" stroke-width="2.5"/>
      <circle cx="38" cy="44" r="15" fill="#FF8FC7"/><circle cx="62" cy="44" r="15" fill="#FFF3D6"/><circle cx="50" cy="28" r="16" fill="#8B5A3C"/>
      <path d="M24 48 q6 8 12 0 q6 8 12 0 q6 8 12 0 q6 8 12 0" fill="none" stroke="#fff" stroke-width="3" opacity=".6"/>
      <circle cx="54" cy="11" r="6" fill="#E63946"/><path d="M54 5 q4 -6 9 -5" stroke="#52B788" stroke-width="2.5" fill="none"/>`
  });

  /* Sarawak foods */
  Object.assign(FOOD, {
    midin: `<path d="M50 94 Q48 70 52 50" stroke="#2D8A4E" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="M52 50 Q54 30 40 26 Q28 24 30 36 Q32 44 40 42 Q46 40 44 34" stroke="#3FA45B" stroke-width="7" fill="none" stroke-linecap="round"/>
      <path d="M36 92 Q30 74 22 64 Q14 56 18 48 Q24 42 30 48 Q34 52 30 56" stroke="#52B788" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="M64 92 Q70 70 78 60 Q86 50 80 42 Q72 38 68 46 Q66 52 72 54" stroke="#52B788" stroke-width="6" fill="none" stroke-linecap="round"/>
      <g fill="#95D5B2"><ellipse cx="46" cy="66" rx="7" ry="3" transform="rotate(-30 46 66)"/><ellipse cx="58" cy="74" rx="7" ry="3" transform="rotate(30 58 74)"/><ellipse cx="27" cy="76" rx="6" ry="3" transform="rotate(30 27 76)"/><ellipse cx="73" cy="78" rx="6" ry="3" transform="rotate(-30 73 78)"/></g>`,
    dabai: `<g transform="rotate(-20 50 50)"><ellipse cx="36" cy="58" rx="17" ry="25" fill="#3B1F4A"/><ellipse cx="64" cy="54" rx="17" ry="25" fill="#4A2A5C"/>
      <ellipse cx="50" cy="66" rx="16" ry="23" fill="#2E1838"/><ellipse cx="44" cy="58" rx="4" ry="8" fill="#fff" opacity=".35"/><ellipse cx="70" cy="46" rx="4" ry="8" fill="#fff" opacity=".3"/></g>
      <path d="M50 22 Q52 10 62 6" stroke="#6B4226" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M54 16 Q70 6 80 16 Q66 24 54 16Z" fill="#52B788"/>`,
    pansuh: `<g transform="rotate(-25 50 50)"><rect x="34" y="6" width="32" height="88" rx="6" fill="#7FB069"/><rect x="34" y="6" width="32" height="88" rx="6" fill="none" stroke="#557A46" stroke-width="3"/>
      <path d="M34 34 H66 M34 66 H66" stroke="#557A46" stroke-width="4"/><rect x="38" y="8" width="7" height="84" rx="3" fill="#fff" opacity=".2"/>
      <path d="M36 8 Q50 -4 64 8 Q58 18 50 14 Q42 18 36 8Z" fill="#3FA45B"/></g>
      <path d="M72 30 q4 -6 0 -10 M80 34 q4 -6 0 -10" stroke="#C9CED6" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    kekLapis: `<path d="M14 40 L60 22 L88 36 L42 56Z" fill="#E63946"/>
      <path d="M14 40 L42 56 V88 L14 72Z" fill="#FFD166"/><path d="M42 56 L88 36 V70 L42 88Z" fill="#F4A261"/>
      <g stroke-width="5"><path d="M14 48 L42 64 L88 44" stroke="#E63946" fill="none"/><path d="M14 56 L42 72 L88 52" stroke="#52B788" fill="none"/><path d="M14 64 L42 80 L88 60" stroke="#9B5DE5" fill="none"/></g>
      <path d="M22 41 L60 26 L80 36" stroke="#fff" stroke-width="3" fill="none" opacity=".5"/>`
  });
  /* Arcade extras: drinks and snacks for Sugar Detective, plus game icons */
  const glass = (fill, top) => `<path d="M26 14 H74 L68 90 Q67 95 61 95 H39 Q33 95 32 90Z" fill="#EEF9FF" stroke="#B9DCEB" stroke-width="3"/>
    <path d="M29.5 ${top} H70.5 L67.6 89 Q67 92 61 92 H39 Q33 92 32.4 89Z" fill="${fill}"/>
    <rect x="36" y="${top + 6}" width="13" height="12" rx="3" fill="#fff" opacity=".55" transform="rotate(-12 42 ${top + 12})"/>
    <rect x="52" y="${top + 14}" width="12" height="11" rx="3" fill="#fff" opacity=".5" transform="rotate(10 58 ${top + 20})"/>
    <path d="M34 22 L38 84" stroke="#fff" stroke-width="4" opacity=".6" stroke-linecap="round"/>`;
  Object.assign(FOOD, {
    chocMilk: `<path d="M28 30 L36 16 H64 L72 30 V92 H28Z" fill="#8B5A2B"/><path d="M28 30 H72 L64 16 H36Z" fill="#A9733F"/>
      <rect x="34" y="42" width="32" height="34" rx="6" fill="#fff"/><path d="M40 66 Q50 48 60 66Z" fill="#6B3E1E"/><circle cx="50" cy="56" r="4" fill="#E63946"/>
      <path d="M58 16 L66 2" stroke="#F25C8A" stroke-width="4" stroke-linecap="round"/>`,
    juiceBox: `<rect x="26" y="22" width="48" height="72" rx="6" fill="#FF9F1C"/><path d="M26 30 H74" stroke="#E07F00" stroke-width="3"/>
      <circle cx="50" cy="60" r="17" fill="#FFB703"/><circle cx="50" cy="60" r="12" fill="#FFD166"/><path d="M50 48 V72 M38 60 H62 M42 52 L58 68 M58 52 L42 68" stroke="#FFB703" stroke-width="2"/>
      <path d="M50 40 q8 -10 16 -6" stroke="#52B788" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M62 22 L70 4" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M62 22 L70 4" stroke="#4D96FF" stroke-width="2.5" stroke-linecap="round"/>`,
    bubbleTea: `<path d="M24 30 H76 L69 92 Q68 96 62 96 H38 Q32 96 31 92Z" fill="#E9C9A0" stroke="#D2A877" stroke-width="2.5"/>
      <path d="M20 30 Q50 6 80 30Z" fill="#fff" stroke="#D9E2E8" stroke-width="2.5"/><rect x="18" y="28" width="64" height="6" rx="3" fill="#D9E2E8"/>
      <rect x="54" y="0" width="10" height="44" rx="4" fill="#F25C8A" transform="rotate(14 59 22)"/>
      ${[[38, 84], [48, 88], [58, 84], [42, 76], [54, 77], [64, 78], [36, 70], [60, 70]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#3A2416"/>`).join('')}`,
    milo: glass('#7A4A26', 30) + `<rect x="31" y="56" width="38" height="10" fill="#2E9E4F" opacity=".9"/><path d="M60 4 L52 40" stroke="#52B788" stroke-width="5" stroke-linecap="round"/>`,
    sirap: glass('#FF7EB6', 28) + `<path d="M58 4 L50 40" stroke="#4D96FF" stroke-width="5" stroke-linecap="round"/><circle cx="64" cy="20" r="7" fill="#E63946"/>`,
    chocBar: `<g transform="rotate(-18 50 50)"><rect x="14" y="34" width="72" height="34" rx="5" fill="#6B3E1E"/>
      <path d="M32 34 V68 M50 34 V68 M68 34 V68 M14 51 H86" stroke="#4A2812" stroke-width="2.5"/>
      <path d="M40 30 H90 V72 H40 L46 62 L40 51 L46 40Z" fill="#7B2CBF"/><text x="66" y="57" font-size="12" font-weight="700" fill="#FFD166" text-anchor="middle" font-family="sans-serif">CHOC</text></g>`,
    sugarCube: `<path d="M50 14 L84 30 L50 46 L16 30Z" fill="#fff" stroke="#C9D3DA" stroke-width="3" stroke-linejoin="round"/>
      <path d="M16 30 L50 46 V86 L16 70Z" fill="#E7EEF2" stroke="#C9D3DA" stroke-width="3" stroke-linejoin="round"/>
      <path d="M84 30 L50 46 V86 L84 70Z" fill="#D3DEE5" stroke="#C9D3DA" stroke-width="3" stroke-linejoin="round"/>
      <circle cx="30" cy="54" r="2" fill="#B8C5CE"/><circle cx="38" cy="66" r="2" fill="#B8C5CE"/><circle cx="66" cy="58" r="2" fill="#A9B8C2"/><circle cx="46" cy="28" r="2" fill="#D8E0E5"/>
      <circle cx="74" cy="22" r="13" fill="#4D96FF"/><path d="M74 14 Q66 14 66 21 Q66 27 74 27 M74 27 V31" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round"/><circle cx="74" cy="35" r="1.4" fill="#fff"/>`,
    tray: `<rect x="6" y="26" width="88" height="60" rx="10" fill="#4D96FF"/><rect x="12" y="32" width="76" height="48" rx="7" fill="#7CB3FF"/>
      <circle cx="34" cy="56" r="16" fill="#fff"/><path d="M34 40 A16 16 0 0 1 50 56 H34Z" fill="#FFD76B"/><path d="M18 56 A16 16 0 0 0 50 56Z" fill="#8EE3B0"/>
      <rect x="58" y="40" width="14" height="30" rx="3" fill="#EEF9FF" stroke="#B9DCEB" stroke-width="2"/><circle cx="80" cy="64" r="7" fill="#E63946"/>
      <text x="62" y="22" font-size="18" font-weight="700" fill="#2A9D8F" font-family="sans-serif">RM</text>`,
    coin: `<circle cx="50" cy="50" r="40" fill="#FFC93C" stroke="#E5A50F" stroke-width="6"/><circle cx="50" cy="50" r="28" fill="none" stroke="#FFE08A" stroke-width="3"/>
      <text x="50" y="60" font-size="28" font-weight="700" fill="#B07A00" text-anchor="middle" font-family="sans-serif">RM</text>`
  });

  Object.assign(ACT, {
    breakfast: dish(50, 72, 44) + at(10, 40, .44, FOOD.egg) + at(46, 30, .42, FOOD.bread) + at(28, 54, .34, FOOD.banana),
    skipMeal: dish(50, 70, 42) + `<circle cx="42" cy="68" r="1.8" fill="#C9B79C"/><circle cx="58" cy="72" r="1.5" fill="#C9B79C"/><circle cx="52" cy="66" r="1.2" fill="#C9B79C"/>
      <path d="M18 16 Q24 26 18 36 M30 12 Q36 24 30 36" stroke="#E63946" stroke-width="3.4" fill="none" stroke-linecap="round" opacity=".75"/>
      <circle cx="70" cy="28" r="17" fill="#fff" stroke="#264653" stroke-width="4"/><path d="M70 28 V18 M70 28 L77 31" stroke="#264653" stroke-width="3.4" stroke-linecap="round"/>`,
    badminton: `<g transform="rotate(-35 50 50)"><rect x="46" y="54" width="8" height="40" rx="4" fill="#264653"/><rect x="45" y="78" width="10" height="16" rx="4" fill="#E63946"/>
      <ellipse cx="50" cy="30" rx="22" ry="27" fill="#E9F5FF" stroke="#4D96FF" stroke-width="5"/>
      <path d="M38 12 V48 M44 6 V54 M50 4 V56 M56 6 V54 M62 12 V48 M30 18 H70 M28 26 H72 M28 34 H72 M30 42 H70" stroke="#9CCFE8" stroke-width="1.6"/></g>
      <path d="M72 70 L84 52 L94 58 Z" fill="#fff" stroke="#C9CED6" stroke-width="2"/><path d="M76 66 L88 55 M80 70 L91 58" stroke="#C9CED6" stroke-width="1.5"/><circle cx="74" cy="72" r="5.5" fill="#E63946"/>`,
    swim: `<path d="M4 58 Q16 50 28 58 T52 58 T76 58 T100 58 V96 H4Z" fill="#4D96FF"/>
      <path d="M4 70 Q16 62 28 70 T52 70 T76 70 T100 70" stroke="#A9D6FF" stroke-width="3" fill="none"/>
      ${kid(44, 52, 'open')}<rect x="33" y="48" width="22" height="7" rx="3.5" fill="#00B4D8"/><circle cx="40" cy="51.5" r="4.2" fill="#CFF4FF" stroke="#0077B6" stroke-width="2"/><circle cx="49" cy="51.5" r="4.2" fill="#CFF4FF" stroke="#0077B6" stroke-width="2"/>
      <path d="M56 58 Q66 26 84 36" stroke="#D19560" stroke-width="8" fill="none" stroke-linecap="round"/>
      <path d="M8 46 q4 -6 8 0 M86 46 q4 -6 8 0" stroke="#7CC6FE" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    console: `<path d="M18 38 Q24 28 40 32 H60 Q76 28 82 38 L92 70 Q94 82 82 80 Q74 78 66 66 H34 Q26 78 18 80 Q6 82 8 70Z" fill="#5A6B7B"/>
      <path d="M22 42 Q28 34 40 37 H60" stroke="#8496A8" stroke-width="3" fill="none" opacity=".7"/>
      <path d="M28 46 v14 M21 53 h14" stroke="#1E2A33" stroke-width="5" stroke-linecap="round"/>
      <circle cx="66" cy="48" r="4.2" fill="#FFD166"/><circle cx="75" cy="55" r="4.2" fill="#E63946"/><circle cx="66" cy="62" r="4.2" fill="#52B788"/><circle cx="57" cy="55" r="4.2" fill="#4D96FF"/>`,
    dinnerTable: `<path d="M20 16 q-4 -6 0 -10 q4 -4 8 0 q4 -4 8 0 q4 4 0 10 l-8 8z" fill="#FF6B81" transform="translate(30 0)"/>
      <ellipse cx="50" cy="60" rx="46" ry="22" fill="#C98B55"/><ellipse cx="50" cy="56" rx="46" ry="22" fill="#E2AA6E"/>
      <rect x="14" y="74" width="7" height="22" rx="3" fill="#8B5A2B"/><rect x="79" y="74" width="7" height="22" rx="3" fill="#8B5A2B"/>
      ${dish(28, 52, 13)}${dish(72, 52, 13)}${dish(50, 66, 14)}${at(21, 43, .15, FOOD.fish)}${at(65, 43, .16, FOOD.broccoli)}${at(42, 57, .16, FOOD.rice)}
      ${at(43, 30, .17, FOOD.water)}`,
    tvDinner: at(30, 2, .66, ACT.tv) + `<rect x="4" y="56" width="40" height="30" rx="8" fill="#F4A261"/><rect x="2" y="72" width="44" height="16" rx="6" fill="#E76F51"/>` +
      dish(62, 84, 22) + at(50, 66, .26, FOOD.friedChicken) + at(66, 70, .16, FOOD.chips),
    sleep: bed + blanket('#4D96FF') + kid(27, 50, 'closed') +
      `<path d="M74 14 A13 13 0 1 0 88 32 A10 10 0 1 1 74 14Z" fill="#FFD166"/>
      <text x="46" y="30" font-size="15" font-weight="700" fill="#7B6CF6" font-family="Fredoka, sans-serif">z</text><text x="56" y="20" font-size="11" font-weight="700" fill="#7B6CF6" font-family="Fredoka, sans-serif">z</text>`,
    tabletBed: bed + blanket('#9B7BFF') + kid(27, 50, 'open') +
      `<path d="M36 26 L62 14 L78 52 L44 62Z" fill="#BDE7FF" opacity=".55"/>
      <rect x="50" y="22" width="24" height="32" rx="4" fill="#222" transform="rotate(-18 62 38)"/><rect x="53" y="26" width="18" height="24" rx="2" fill="#7EC8F5" transform="rotate(-18 62 38)"/>
      <path d="M80 12 A11 11 0 1 0 92 27 A8 8 0 1 1 80 12Z" fill="#FFD166"/>`,
    plateQ: plateFrac(false),
    plateH: plateFrac(true)
  });

  function clock(min) {
    const a = min / 60 * Math.PI * 2;
    const x = 50 + 36 * Math.sin(a), y = 50 - 36 * Math.cos(a);
    const wedge = min >= 60
      ? `<circle cx="50" cy="50" r="36" fill="#95D5B2"/>`
      : `<path d="M50 50 L50 14 A36 36 0 ${min > 30 ? 1 : 0} 1 ${x.toFixed(1)} ${y.toFixed(1)}Z" fill="#F7A399"/>`;
    let ticks = '';
    for (let i = 0; i < 12; i++) ticks += `<rect x="48.5" y="10" width="3" height="7" rx="1.5" fill="#264653" transform="rotate(${i * 30} 50 50)"/>`;
    return `<circle cx="50" cy="50" r="42" fill="#fff" stroke="#264653" stroke-width="6"/>${wedge}${ticks}
      <path d="M50 50 V22" stroke="#264653" stroke-width="5" stroke-linecap="round"/>${min < 60
        ? `<path d="M50 50 L${(50 + 26 * Math.sin(a)).toFixed(1)} ${(50 - 26 * Math.cos(a)).toFixed(1)}" stroke="#E63946" stroke-width="5" stroke-linecap="round"/>`
        : '<path d="M62 27 A26 26 0 1 1 38 27" stroke="#2D8A5B" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M29 26 L42 20 L42 33Z" fill="#2D8A5B"/>'}<circle cx="50" cy="50" r="5" fill="#264653"/>`;
  }

  function art(id) {
    if (FOOD[id]) return svg('0 0 100 100', FOOD[id]);
    if (ACT[id]) return svg('0 0 100 100', ACT[id]);
    if (id === 'clock5') return svg('0 0 100 100', clock(5));
    if (id === 'clock60') return svg('0 0 100 100', clock(60));
    return '';
  }

  /* ---------------- Badges ---------------- */
  const plateMini = `<circle cx="50" cy="50" r="42" fill="#fff" stroke="#ddd" stroke-width="4"/>
    <path d="M50 12 A38 38 0 0 0 50 88Z" fill="#95D5B2"/><path d="M50 50 L50 12 A38 38 0 0 1 88 50Z" fill="#FFE29A"/><path d="M50 50 L88 50 A38 38 0 0 1 50 88Z" fill="#F7A399"/>`;
  const BADGE_ICON = {
    food: FOOD.apple,
    plate: plateMini,
    move: `<polygon points="58,6 24,56 48,56 38,94 78,40 54,40 66,6" fill="#FFB703" stroke="#E09F00" stroke-width="3" stroke-linejoin="round"/>`,
    home: `<circle cx="38" cy="40" r="17" fill="#FFB703"/><path d="M38 12 V6 M38 74 V68 M10 40 H4 M72 40 H66 M18 20 L14 16 M58 20 L62 16 M18 60 L14 64" stroke="#FFB703" stroke-width="5" stroke-linecap="round"/>
      <path d="M66 46 A22 22 0 1 0 90 74 A17 17 0 1 1 66 46Z" fill="#7B6CF6"/>`,
    boss: `<path d="M28 22 H14 Q12 46 32 48 M72 22 H86 Q88 46 68 48" stroke="#E09F00" stroke-width="6" fill="none"/>
      <path d="M26 12 H74 V38 Q74 64 50 66 Q26 64 26 38Z" fill="#FFB703"/>
      <rect x="44" y="64" width="12" height="14" fill="#E09F00"/><rect x="30" y="78" width="40" height="12" rx="3" fill="#8B5A2B"/>
      <polygon points="${starPts(50, 36, 12, 5)}" fill="#fff"/>`
  };
  const BADGE_COLOR = { food: '#52B788', plate: '#F4A261', move: '#4D96FF', home: '#9B7BFF', boss: '#FFD166' };

  function badge(kind, earned) {
    const c = earned ? BADGE_COLOR[kind] : '#C9CED6';
    const rib = earned ? '#E63946' : '#AEB4BE';
    const inner = earned
      ? `<g transform="translate(26 26) scale(.68)">${BADGE_ICON[kind]}</g>`
      : `<text x="60" y="78" text-anchor="middle" font-size="52" font-weight="700" fill="#AEB4BE" font-family="Fredoka, sans-serif">?</text>`;
    return svg('0 0 120 140', `
      <path d="M38 80 L22 136 L42 126 L52 140 L62 90Z" fill="${rib}"/>
      <path d="M82 80 L98 136 L78 126 L68 140 L58 90Z" fill="${rib}"/>
      <circle cx="60" cy="60" r="54" fill="${c}"/>
      <circle cx="60" cy="60" r="54" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="6 6" opacity=".6"/>
      <circle cx="60" cy="60" r="43" fill="#fff" opacity=".95"/>${inner}`, 'badge ' + (earned ? 'earned' : 'empty'));
  }

  /* ---------------- Scenery pieces ---------------- */
  const lg = (id, a, b, mid) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/>${mid ? `<stop offset=".55" stop-color="${mid}"/>` : ''}<stop offset="1" stop-color="${b}"/></linearGradient>`;
  /* fills a path with a vertical gradient */
  function land(d, top, bottom) { const id = uid('ld'); return `<defs>${lg(id, top, bottom)}</defs><path d="${d}" fill="url(#${id})"/>`; }
  function sky(top, mid, bottom) { const id = uid('sky'); return `<defs>${lg(id, top, bottom, mid)}</defs><rect width="1280" height="720" fill="url(#${id})"/>`; }
  const ground = (x, y, rx, ry) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#1c4a2a" opacity=".2"/>`;

  function sun(x, y) {
    const id = uid('sun'); let rays = '';
    for (let i = 0; i < 12; i++) rays += `<path d="M-7 -66 L0 -${i % 2 ? 84 : 98} L7 -66Z" fill="#FFD95E" transform="rotate(${i * 30})"/>`;
    return `<defs><radialGradient id="${id}"><stop offset="0" stop-color="#FFF6CF"/><stop offset="1" stop-color="#FFF6CF" stop-opacity="0"/></radialGradient></defs>
      <g transform="translate(${x} ${y})"><circle r="210" fill="url(#${id})" opacity=".8"/><g class="sun-rays">${rays}</g><circle r="54" fill="#FFCB3D"/><circle r="45" fill="#FFE07A"/>
      <ellipse cx="-16" cy="-18" rx="14" ry="9" fill="#fff" opacity=".5" transform="rotate(-35 -16 -18)"/></g>`;
  }
  function cloud(x, y, s) {
    return `<g transform="translate(${x} ${y}) scale(${s})"><g class="cloud">
      <path d="M-92 14 Q-100 -14 -68 -18 Q-62 -48 -28 -40 Q-8 -66 22 -48 Q54 -54 60 -22 Q94 -20 88 14 Q84 26 66 26 H-72 Q-88 26 -92 14Z" fill="#fff"/>
      <path d="M-92 14 Q-60 20 -30 10 Q0 22 34 10 Q62 18 88 12 Q84 26 66 26 H-72 Q-88 26 -92 14Z" fill="#BFE3F7" opacity=".7"/></g></g>`;
  }
  const mountains = () =>
    land('M0 400 L110 296 Q150 262 196 300 L270 362 L384 262 Q424 232 470 272 L600 372 L716 290 Q760 262 800 296 L900 370 L1010 268 Q1052 236 1098 276 L1280 400 V520 H0Z', '#8FB9D8', '#C9E4EE') +
    land('M0 430 Q130 350 290 400 T640 380 T960 396 T1280 372 V540 H0Z', '#8CCBB0', '#B5E0B4');

  /* Kampung house on stilts */
  function house(x, y, s, wall, roof) {
    const w = uid('w'), r = uid('r');
    const win = X => `<rect x="${X}" y="34" width="28" height="30" rx="3" fill="#FFF0B8" stroke="#74492A" stroke-width="3"/><path d="M${X + 14} 34 V64 M${X} 49 H${X + 28}" stroke="#74492A" stroke-width="2"/>
      <rect x="${X - 3}" y="65" width="34" height="6" rx="2" fill="#E76F51"/>
      <circle cx="${X + 5}" cy="63" r="4" fill="#FF6FB5"/><circle cx="${X + 14}" cy="62" r="4" fill="#FFD166"/><circle cx="${X + 23}" cy="63" r="4" fill="#FF6FB5"/>`;
    return `<g transform="translate(${x} ${y}) scale(${s})"><defs>${lg(w, wall, '#A96F3F')}${lg(r, roof, '#6E2A33')}</defs>${ground(65, 124, 92, 9)}
      <path d="M10 80 h9 v42 h-9z M111 80 h9 v42 h-9z M32 80 h8 v42 h-8z M92 80 h8 v42 h-8z" fill="#5C3A21"/><rect x="2" y="84" width="126" height="7" fill="#4A2E1A"/>
      <rect x="0" y="20" width="130" height="66" rx="3" fill="url(#${w})"/><path d="M0 33 H130 M0 46 H130 M0 59 H130 M0 72 H130" stroke="#7A4B28" stroke-width="1.5" opacity=".35"/>
      <path d="M-20 30 Q30 4 65 -40 Q100 4 150 30Z" fill="url(#${r})"/><path d="M2 18 H128 M24 4 H106 M42 -12 H88" stroke="#000" stroke-width="2" opacity=".13"/><path d="M58 -32 L65 -48 L72 -32" stroke="#5C3A21" stroke-width="4" fill="none"/>
      <path d="M-20 30 H150" stroke="#FFE3AE" stroke-width="5" stroke-linecap="round"/>
      ${win(12)}${win(90)}<path d="M51 86 V50 Q51 38 65 38 Q79 38 79 50 V86Z" fill="#7A4A26"/><path d="M65 40 V86" stroke="#5C3A21" stroke-width="2"/><circle cx="74" cy="64" r="2.5" fill="#FFD166"/>
      <path d="M50 88 h30 l4 10 h-38z" fill="#C98B55"/><path d="M46 99 h38 l4 10 h-46z" fill="#B57843"/><path d="M42 110 h46 l4 12 h-54z" fill="#C98B55"/></g>`;
  }
  function palm(x, y, s, flip) {
    const leaf = (d, c) => `<path d="${d}" fill="${c}"/>`;
    return `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})">${ground(0, 2, 34, 6)}
      <path d="M-11 2 Q-19 -90 14 -172 L26 -170 Q2 -88 13 2Z" fill="#A8703A"/><path d="M4 2 Q-5 -90 22 -171 L26 -170 Q2 -88 13 2Z" fill="#7B4E26" opacity=".5"/>
      <path d="M-11 -22 q10 6 22 0 M-11 -48 q9 6 19 0 M-9 -74 q8 6 16 0 M-6 -100 q8 5 14 0 M0 -126 q7 5 13 0" stroke="#7B4E26" stroke-width="2.5" fill="none" opacity=".6"/>
      <g class="palm-top">${leaf('M20 -170 Q0 -146 -38 -98 Q-28 -148 22 -172Z', '#1F8A4C')}${leaf('M20 -170 Q52 -144 78 -94 Q76 -148 22 -172Z', '#1F8A4C')}
      ${leaf('M20 -168 Q-34 -186 -84 -142 Q-46 -214 22 -174Z', '#2FA85C')}${leaf('M20 -168 Q74 -190 122 -146 Q90 -216 22 -174Z', '#2FA85C')}
      ${leaf('M20 -168 Q-12 -216 -62 -220 Q-14 -250 24 -174Z', '#49C274')}${leaf('M20 -168 Q50 -220 102 -216 Q60 -252 18 -174Z', '#49C274')}
      <path d="M18 -172 Q-36 -198 -76 -154 M24 -172 Q78 -202 114 -156 M20 -174 Q-8 -226 -52 -222 M22 -174 Q54 -228 94 -218" stroke="#D3F5C2" stroke-width="2" fill="none" opacity=".55"/></g>
      <circle cx="10" cy="-160" r="10" fill="#6B4226"/><circle cx="29" cy="-158" r="10" fill="#8A5A33"/><circle cx="26" cy="-161" r="3" fill="#fff" opacity=".3"/></g>`;
  }
  function tree(x, y, s) {
    return `<g transform="translate(${x} ${y}) scale(${s})">${ground(0, 8, 62, 9)}
      <path d="M-13 8 Q-6 -30 -10 -80 H12 Q8 -30 16 8Z" fill="#8E5C33"/><path d="M0 -50 L-26 -78 M4 -56 L28 -80" stroke="#8E5C33" stroke-width="8" stroke-linecap="round"/>
      <path d="M-78 -74 Q-92 -114 -54 -126 Q-44 -172 2 -166 Q48 -172 56 -126 Q94 -114 78 -74 Q62 -48 30 -60 Q0 -44 -30 -60 Q-62 -48 -78 -74Z" fill="#3D9B57"/>
      <path d="M-66 -88 Q-72 -116 -42 -126 Q-32 -162 2 -157 Q36 -160 42 -128 Q66 -118 60 -94 Q30 -78 0 -92 Q-34 -74 -66 -88Z" fill="#5DBB6C"/>
      <path d="M-44 -108 Q-40 -126 -24 -128 M0 -144 Q14 -148 24 -138 M22 -108 q14 -8 26 2" stroke="#B6EBA6" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/></g>`;
  }
  const bush = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-60 0 Q-70 -32 -38 -34 Q-28 -62 4 -54 Q36 -64 42 -34 Q70 -30 60 0Z" fill="${c || '#3FA45B'}"/><path d="M-40 -14 Q-38 -26 -24 -26 M2 -38 Q14 -42 22 -32" stroke="#B6EBA6" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/></g>`;

  /* flowers and grass tufts, bigger towards the front */
  function garden(seed, yMin, yMax, n, xMax) {
    let r = seed; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
    const cols = ['#FF7EB6', '#FFD95E', '#fff', '#FF6B5E', '#C08BFF'], out = [];
    for (let i = 0; i < n; i++) {
      const x = (rnd() * (xMax || 1280)).toFixed(0), y = yMin + rnd() * (yMax - yMin), k = (.7 + (y - yMin) / (yMax - yMin) * .7).toFixed(2);
      const at = `transform="translate(${x} ${y.toFixed(0)}) scale(${k})"`;
      if (i % 2) out.push([y, `<path ${at} d="M-9 0 Q-9 -10 -14 -15 Q-4 -11 -3 0 Q-2 -14 1 -21 Q5 -11 4 0 Q6 -10 14 -14 Q9 -7 10 0Z" fill="#3F9E45" opacity=".75"/>`]);
      else {
        let p = ''; for (let j = 0; j < 5; j++) p += `<ellipse cy="-6" rx="3.8" ry="5.4" transform="rotate(${j * 72})"/>`;
        out.push([y, `<g ${at}><path d="M0 0 V15 M0 11 q6 -6 9 -3" stroke="#3F9E45" stroke-width="3" fill="none"/><g fill="${cols[i / 2 % cols.length]}">${p}</g><circle r="3.6" fill="#FFB000"/></g>`]);
      }
    }
    return out.sort((a, b) => a[0] - b[0]).map(a => a[1]).join('');
  }
  const butterfly = (x, y, c, d) => `<g transform="translate(${x} ${y})"><g class="flutter" style="animation-delay:${d}s"><g class="wing"><path d="M0 0 Q-20 -22 -22 -4 Q-20 8 0 2 Q-16 14 -10 18 Q-2 18 0 4Z" fill="${c}"/><path d="M0 0 Q20 -22 22 -4 Q20 8 0 2 Q16 14 10 18 Q2 18 0 4Z" fill="${c}"/></g><rect x="-1.6" y="-6" width="3.2" height="20" rx="1.6" fill="#4A2E20"/></g></g>`;
  const birds = (x, y) => `<g class="birds"><path d="M${x} ${y} q10 -12 18 0 q8 -12 18 0 M${x + 52} ${y - 20} q8 -10 14 0 q6 -10 14 0 M${x + 60} ${y + 18} q7 -9 13 0 q6 -9 13 0" stroke="#3B5B74" stroke-width="3" fill="none" stroke-linecap="round"/></g>`;
  /* one food drawing placed inside a bigger picture */
  const put = (id, x, y, s, r) => `<g transform="translate(${x} ${y}) scale(${s}) rotate(${r || 0} 50 50)">${FOOD[id]}</g>`;

  /* ---------------- Backgrounds (1280 x 720) ---------------- */
  function bgVillage(forMap) {        // the map draws its own buildings
    const paddy = [0, 1, 2, 3].map(i => `<path d="M${560 + i * 18} ${438 + i * 13} Q730 ${406 + i * 15} ${900 - i * 12} ${430 + i * 12}" stroke="#5FAE4A" stroke-width="4" fill="none" opacity=".5"/>`).join('');
    return svg('0 0 1280 720', sky('#4FB3EF', '#C9ECFF', '#9FD9F7') + sun(1130, 110) + birds(420, 190) +
      cloud(210, 110, .95) + cloud(650, 66, .7) + cloud(930, 190, .55) + mountains() +
      land('M0 452 Q200 360 430 420 T860 400 T1280 410 V720 H0Z', '#B9E38A', '#7CC25C') + paddy +
      tree(380, 436, .55) + tree(820, 420, .5) + (forMap ? tree(690, 426, .42) : house(130, 312, .95, '#E2AA6E', '#C2474F') + house(930, 296, 1.02, '#EBC07F', '#2E7DA8')) + bush(88, 452, .6) + bush(1120, 440, .7) +
      palm(62, 482, 1.02) + (forMap ? '' : palm(1216, 474, 1.08, true)) +
      land('M0 512 Q320 455 640 500 T1280 490 V720 H0Z', '#8FD160', '#4FA548') + garden(7, 530, 705, 46) +
      butterfly(480, 330, '#FF8FC7', 0) + butterfly(840, 560, '#FFD166', -2.4), 'bg');
  }

  function bgMarket() {
    const w = uid('mw'), cr = uid('cr'), sh = uid('aw');
    let s = sky('#8FD3F7', '#FFF3D9', '#FFE2AE') + cloud(300, 170, .6) + cloud(960, 180, .6) +
      land('M0 300 Q300 250 640 290 T1280 270 V480 H0Z', '#B9E38A', '#8CCB62') +
      `<defs>${lg(w, '#C98B55', '#9A6235')}${lg(cr, '#D9A066', '#B27440')}${'<linearGradient id="' + sh + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a0f1c" stop-opacity=".35"/><stop offset="1" stop-color="#5a0f1c" stop-opacity="0"/></linearGradient>'}</defs>`;
    s += `<rect y="262" width="1280" height="350" fill="url(#${w})"/><rect y="252" width="1280" height="20" rx="4" fill="#E9B578"/><path d="M0 272 H1280" stroke="#6B4226" stroke-width="5" opacity=".35"/>`;
    for (let x = 0; x < 1280; x += 106) s += `<path d="M${x} 274 V612" stroke="#6B4226" stroke-width="3" opacity=".25"/>`;
    ['carrot', 'banana', 'apple', '', '', 'apple', 'broccoli', 'carrot'].forEach((id, i) => {       // crates of produce
      if (!id) return;
      const x = 10 + i * 160;
      for (let k = 0; k < 3; k++) s += put(id, x + 8 + k * 38, 146, .5, (k - 1) * 10);
      for (let k = 0; k < 3; k++) s += put(id, x + 4 + k * 42, 168, .52, (1 - k) * 12);
      s += `<rect x="${x}" y="202" width="140" height="54" rx="7" fill="url(#${cr})"/><path d="M${x} 220 h140 M${x} 238 h140" stroke="#8B5A2B" stroke-width="3" opacity=".5"/>
        <rect x="${x + 46}" y="212" width="48" height="30" rx="5" fill="#FFF8EC" stroke="#8B5A2B" stroke-width="2"/><path d="M${x + 56} 222 h28 M${x + 60} 231 h20" stroke="#E76F51" stroke-width="3" stroke-linecap="round"/>`;
    });
    s += land('M0 606 H1280 V720 H0Z', '#F3D08B', '#D9A759');
    for (let r = 0; r < 4; r++) for (let x = r % 2 * -70; x < 1280; x += 140) s += `<rect x="${x + 4}" y="${612 + r * 28}" width="132" height="23" rx="9" fill="#fff" opacity="${(.12 + Math.abs(x * 7 + r * 3) % 5 * .03).toFixed(2)}"/>`;
    s += '<rect x="18" y="60" width="18" height="560" rx="6" fill="#8B5A2B"/><rect x="1244" y="60" width="18" height="560" rx="6" fill="#8B5A2B"/>';
    for (let i = 0; i < 16; i++) s += `<path d="M${i * 80} 0 h80 v76 a40 34 0 0 1 -80 0z" fill="${i % 2 ? '#FFF8EC' : '#EF4056'}"/>`;
    return svg('0 0 1280 720', s + `<rect width="1280" height="50" fill="url(#${sh})"/>`, 'bg');
  }

  /* Lies on top of the painted wood texture, assets/img/table-wood.webp */
  function bgKitchen() {
    const p = uid('ging'), fork = 'M-22 4 V74 Q-22 106 -6 112 V286 Q0 296 6 286 V112 Q22 106 22 74 V4 Q18 -4 14 4 V66 H7 V2 Q0 -6 -7 2 V66 H-14 V4 Q-18 -4 -22 4Z';
    return svg('0 0 1280 720', `<defs><pattern id="${p}" width="44" height="44" patternUnits="userSpaceOnUse"><rect width="44" height="44" fill="#FFFDF5"/><rect width="22" height="44" fill="#2FB3A2" opacity=".3"/><rect width="44" height="22" fill="#2FB3A2" opacity=".3"/></pattern></defs>
      <rect x="36" y="124" width="640" height="534" rx="26" fill="#3b2410" opacity=".25"/><rect x="28" y="112" width="640" height="536" rx="26" fill="url(#${p})"/><rect x="38" y="122" width="620" height="516" rx="20" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="12 9"/>
      <g transform="translate(92 250)"><path d="${fork}" fill="#3b2410" opacity=".2" transform="translate(5 6)"/><path d="${fork}" fill="#E4EAEE" stroke="#A9B7C0" stroke-width="2.5"/></g>`, 'bg');
  }

  function bgPark() {
    const slide = `<g transform="translate(1062 336)">${ground(80, 168, 130, 12)}
      <path d="M0 10 V166 M44 10 V166" stroke="#C2303F" stroke-width="9" stroke-linecap="round"/><path d="M0 48 H44 M0 80 H44 M0 112 H44 M0 144 H44" stroke="#EF5A6A" stroke-width="7"/>
      <path d="M40 10 Q84 20 112 90 Q130 140 184 146 L184 164 Q116 162 92 104 Q74 50 40 38Z" fill="#FFC93C"/><path d="M40 10 Q84 20 112 90 Q130 140 184 146" stroke="#FFE79A" stroke-width="6" fill="none"/>
      <path d="M-12 8 L22 -34 L58 8Z" fill="#4D96FF"/><path d="M22 -34 V-56" stroke="#8E5C33" stroke-width="4"/><path d="M22 -56 l26 9 l-26 9z" fill="#FFD166"/><rect x="-8" y="6" width="62" height="10" rx="5" fill="#2C6FD1"/></g>`;
    return svg('0 0 1280 720', sky('#4FB3EF', '#D3F0FF', '#B5E3F8') + sun(165, 105) + birds(700, 170) + cloud(520, 92, .8) + cloud(1010, 72, .7) + mountains() +
      land('M0 430 Q300 350 640 410 T1280 390 V720 H0Z', '#B9E38A', '#7CC25C') + tree(350, 432, .6) + tree(980, 426, .72) + tree(700, 420, .42) + bush(540, 430, .6) + bush(840, 432, .7, '#58B368') + tree(86, 484, 1.15) + slide +
      land('M0 520 Q320 470 640 510 T1280 500 V720 H0Z', '#8FD160', '#4FA548') + garden(3, 540, 705, 44) + butterfly(240, 300, '#FFD166', 0) + butterfly(1000, 590, '#C08BFF', -3), 'bg');
  }

  function bgHill() {
    const cols = ['#FFD166', '#7CC6FE', '#8EE3B0', '#fff', '#FF6B81'];
    let sp = '';
    for (let i = 0; i < 46; i++) { const x = 720 + i * 137 % 540, y = 565 + i * 53 % 150; sp += `<rect x="${x}" y="${y}" width="17" height="6" rx="3" fill="${cols[i % 5]}" transform="rotate(${i * 47 % 180} ${x + 8} ${y + 3})"/>`; }
    const hook = 'M0 0 V-78 Q0 -108 25 -108 Q50 -108 50 -82';
    const cane = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="${hook}" stroke="#fff" stroke-width="15" fill="none" stroke-linecap="round"/><path d="${hook}" stroke="#EF4056" stroke-width="15" fill="none" stroke-dasharray="11 12"/></g>`;
    const lolly = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-5" y="-90" width="10" height="94" rx="5" fill="#FFF4E4"/><circle cy="-120" r="46" fill="${c}"/><path d="M-7 -120 a7 7 0 0 1 14 0 a15 15 0 0 1 -30 0 a23 23 0 0 1 46 0 a31 31 0 0 1 -62 0" stroke="#fff" stroke-width="7" fill="none" opacity=".85"/></g>`;
    const tower = (x, y, w, h, c, r) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/><path d="M${x - 9} ${y} L${x + w / 2} ${y - w * 1.15} L${x + w + 9} ${y}Z" fill="${r}"/><path d="M${x + w / 2 - 9} ${y + 46} v-14 a9 9 0 0 1 18 0 v14z" fill="#8E3F78"/>`;
    return svg('0 0 1280 720', sky('#5CB8F2', '#FBD9EE', '#FFEAF4') + sun(170, 110) + cloud(500, 120, .7) + cloud(760, 70, .5) +
      land('M0 470 Q180 390 420 440 T900 420 L1280 400 V720 H0Z', '#C6E9A2', '#8CCB62') +
      `<g transform="translate(690 0)">${tower(60, 300, 56, 170, '#FFC6E2', '#B57BE8')}${tower(196, 290, 56, 180, '#FFC6E2', '#B57BE8')}${tower(116, 240, 80, 230, '#FFD9EC', '#FF8FC0')}</g>` +
      land('M440 720 Q700 470 900 440 Q1100 410 1280 420 V720Z', '#FFC2E0', '#F58ABF') + land('M560 720 Q830 560 1280 548 V720Z', '#FFA9D2', '#EE76B0') + sp +
      cane(1222, 470, 1) + lolly(1235, 690, .55, '#9B7BFF') +
      land('M0 560 Q240 520 430 590 Q560 640 660 720 H0Z', '#8FD160', '#4FA548') + garden(11, 610, 710, 18, 430), 'bg');
  }

  /* Sihat's house. The sky in the window follows the time of day (CSS: data-time on the wrapper) */
  function bgHome() {
    const wall = uid('wl'), fl = uid('fl');
    let s = `<defs>${lg(wall, '#FFF3DC', '#FBDDB4')}${lg(fl, '#C98B55', '#9A6235')}</defs><rect width="1280" height="720" fill="url(#${wall})"/>`;
    for (let x = 0; x < 1280; x += 64) s += `<rect x="${x}" width="30" height="520" fill="#fff" opacity=".3"/>`;
    s += `<rect y="520" width="1280" height="200" fill="url(#${fl})"/><rect y="510" width="1280" height="16" fill="#8B5A2B"/>`;
    for (let i = 0; i < 6; i++) s += `<path d="M0 ${556 + i * 30} H1280" stroke="#6B4226" stroke-width="2" opacity=".3"/>`;
    s += '<ellipse cx="620" cy="650" rx="380" ry="50" fill="#2FB3A2" opacity=".85"/><ellipse cx="620" cy="650" rx="336" ry="36" fill="none" stroke="#FFD166" stroke-width="6" stroke-dasharray="14 10"/>';
    // healthy-plate poster on the wall
    s += `<g transform="translate(56 92)"><rect x="6" y="8" width="180" height="168" rx="10" fill="#000" opacity=".12"/><rect width="180" height="168" rx="10" fill="#fff" stroke="#E2AA6E" stroke-width="8"/>
      <g transform="translate(40 20) scale(1)">${plateMini}</g><path d="M40 140 H140 M58 154 H122" stroke="#2FB3A2" stroke-width="7" stroke-linecap="round"/></g>`;
    // potted plant
    s += `<g transform="translate(292 440)"><path d="M0 -10 Q-40 -60 -20 -110 Q0 -60 6 -14Z M6 -10 Q30 -80 62 -96 Q40 -50 12 -8Z M2 -8 Q-10 -90 18 -130 Q22 -70 10 -8Z" fill="#3FA45B"/>
      <path d="M-24 -10 H36 L28 70 H-16Z" fill="#E76F51"/><rect x="-30" y="-16" width="72" height="14" rx="6" fill="#C2543A"/></g>`;
    // window
    s += `<g transform="translate(950 118)"><rect x="-14" y="-14" width="288" height="318" rx="16" fill="#A86E3D"/>
      <svg width="260" height="290" viewBox="0 0 260 290"><rect class="win-sky" width="260" height="290"/>
        <g class="win-stars" fill="#fff"><circle cx="40" cy="40" r="3"/><circle cx="210" cy="56" r="2.5"/><circle cx="120" cy="28" r="2"/><circle cx="226" cy="140" r="2"/><circle cx="70" cy="120" r="2.5"/><circle cx="160" cy="110" r="1.8"/></g>
        <circle class="win-sun" r="32" fill="#FFD95E"/>
        <path class="win-moon" d="M164 46 A34 34 0 1 0 204 100 A26 26 0 1 1 164 46Z" fill="#FFE9A3"/>
        <path class="win-hill" d="M-10 246 Q60 196 130 236 T270 226 V300 H-10Z"/>
        <path d="M150 238 v-20 l18 -14 l18 14 v20z" fill="#C2474F" opacity=".8"/></svg>
      <path d="M130 0 V290 M0 145 H260" stroke="#A86E3D" stroke-width="12"/>
      <path d="M-34 -24 Q18 140 -12 302 H-46 V-24Z M294 -24 Q242 140 272 302 H306 V-24Z" fill="#FF8FA3"/><path d="M-30 30 Q-6 40 4 30 M290 30 Q266 40 256 30" stroke="#fff" stroke-width="5" fill="none" opacity=".6"/>
      <rect x="-50" y="-34" width="360" height="16" rx="8" fill="#8B5A2B"/><rect x="-24" y="300" width="308" height="16" rx="6" fill="#C98B55"/></g>`;
    return svg('0 0 1280 720', s + '<rect class="room-dim" width="1280" height="720" fill="#1D2B5A"/>', 'bg');
  }

  /* ---------------- Little buildings for the adventure map ---------------- */
  function place(kind) {
    const base = '<ellipse cx="110" cy="176" rx="100" ry="20" fill="#1c4a2a" opacity=".25"/><ellipse cx="110" cy="168" rx="100" ry="22" fill="#A7DC74"/><ellipse cx="110" cy="164" rx="92" ry="18" fill="#C6EE97"/>';
    let s = '';
    if (kind === 'food') {
      s = `<rect x="34" y="50" width="9" height="118" fill="#8B5A2B"/><rect x="177" y="50" width="9" height="118" fill="#8B5A2B"/><rect x="43" y="60" width="134" height="60" fill="#7A4B28" opacity=".35"/>
        ${put('apple', 44, 82, .38)}${put('apple', 70, 80, .38)}${put('banana', 94, 78, .44)}${put('broccoli', 128, 78, .42)}
        <rect x="24" y="118" width="172" height="50" rx="5" fill="#D9A066"/><path d="M24 134 h172 M24 151 h172" stroke="#A96F3F" stroke-width="3"/><rect x="20" y="112" width="180" height="11" rx="5" fill="#F0C48A"/>`;
      for (let i = 0; i < 6; i++) s += `<path d="M${26 + i * 28} 34 h28 v28 a14 12 0 0 1 -28 0z" fill="${i % 2 ? '#FFF8EC' : '#EF4056'}"/>`;
      s += '<path d="M22 35 H198 L186 14 H34Z" fill="#C21F36"/>';
    } else if (kind === 'plate') {
      s = `<path d="M150 18 h20 v44 h-20z" fill="#B5543F"/><g class="smoke"><circle cx="160" cy="6" r="9" fill="#fff" opacity=".85"/><circle cx="170" cy="-10" r="12" fill="#fff" opacity=".6"/></g>
        <rect x="42" y="74" width="136" height="94" rx="5" fill="#FFE9C2"/><path d="M24 80 L110 12 L196 80Z" fill="#2FA397"/><path d="M24 80 H196" stroke="#1F857A" stroke-width="8" stroke-linecap="round"/>
        <path d="M94 168 V128 Q94 112 110 112 Q126 112 126 128 V168Z" fill="#A5673A"/><circle cx="119" cy="144" r="3" fill="#FFD166"/>
        <rect x="54" y="106" width="28" height="30" rx="4" fill="#BFE9FF" stroke="#A5673A" stroke-width="4"/><rect x="138" y="106" width="28" height="30" rx="4" fill="#BFE9FF" stroke="#A5673A" stroke-width="4"/>
        <circle cx="110" cy="56" r="21" fill="#fff"/><path d="M110 40 a16 16 0 0 0 0 32z" fill="#7CCB9F"/><path d="M110 56 v-16 a16 16 0 0 1 16 16z" fill="#FFD76B"/><path d="M110 56 h16 a16 16 0 0 1 -16 16z" fill="#F58E82"/>`;
    } else if (kind === 'move') {
      s = tree(52, 156, .78) + `<g transform="translate(104 62) scale(.6)"><path d="M0 10 V166 M44 10 V166" stroke="#C2303F" stroke-width="10"/><path d="M0 48 H44 M0 80 H44 M0 112 H44 M0 144 H44" stroke="#EF5A6A" stroke-width="8"/><path d="M40 10 Q84 20 100 90 Q112 140 152 146 L152 166 Q100 162 82 104 Q70 50 40 38Z" fill="#FFC93C"/><path d="M-12 8 L22 -34 L58 8Z" fill="#4D96FF"/></g>
        <g transform="translate(70 134) scale(.36)">${ACT.football}</g>`;
    } else if (kind === 'home') {
      s = house(45, 44, .98, '#F2C48D', '#7B6CF6') + '<path d="M188 2 A15 15 0 1 0 206 24 A11 11 0 1 1 188 2Z" fill="#FFD166"/><circle cx="168" cy="-2" r="3" fill="#FFD166"/><circle cx="206" cy="-12" r="2.4" fill="#FFD166"/>';
    } else {
      s = `<rect x="46" y="84" width="34" height="84" fill="#FFC6E2"/><rect x="140" y="84" width="34" height="84" fill="#FFC6E2"/><rect x="76" y="62" width="68" height="106" fill="#FFE0F0"/>
        <path d="M38 86 L63 40 L88 86Z" fill="#B57BE8"/><path d="M132 86 L157 40 L182 86Z" fill="#B57BE8"/><path d="M66 64 L110 -2 L154 64Z" fill="#FF7FB8"/><circle cx="110" cy="-4" r="8" fill="#FFD166"/><circle cx="63" cy="40" r="6" fill="#7CC6FE"/><circle cx="157" cy="40" r="6" fill="#7CC6FE"/>
        <path d="M94 168 V138 Q94 120 110 120 Q126 120 126 138 V168Z" fill="#8E3F78"/><circle cx="110" cy="90" r="12" fill="#fff"/><path d="M107 90 a3 3 0 0 1 6 0 a6 6 0 0 1 -12 0 a9 9 0 0 1 18 0" stroke="#FF6FB5" stroke-width="3" fill="none"/>
        <circle cx="64" cy="110" r="6" fill="#8E3F78"/><circle cx="156" cy="110" r="6" fill="#8E3F78"/>`;
    }
    return svg('0 -26 220 224', base + s, 'place');
  }

  function plate() {
    return svg('0 0 490 490', `
      <circle cx="245" cy="253" r="242" fill="rgba(0,0,0,.12)"/>
      <circle cx="245" cy="245" r="242" fill="#fff" stroke="#E6E1D8" stroke-width="4"/>
      <path d="M245 20 A225 225 0 0 0 245 470 Z" fill="#D8F3DC"/>
      <path d="M245 245 L245 20 A225 225 0 0 1 470 245 Z" fill="#FFF1C1"/>
      <path d="M245 245 L470 245 A225 225 0 0 1 245 470 Z" fill="#FFD6D0"/>
      <path d="M245 20 V470 M245 245 H470" stroke="#fff" stroke-width="8"/>`, 'plate-svg');
  }

  function basket(color) {
    let weave = '';
    for (let y = 80; y <= 200; y += 40) weave += `<path d="M${16 + (y - 40) * .17} ${y} H${364 - (y - 40) * .17}" stroke="#A86E3D" stroke-width="4"/>`;
    for (let x = 60; x <= 320; x += 52) weave += `<path d="M${x} 52 L${x + (x < 190 ? 6 : -6)} 222" stroke="#A86E3D" stroke-width="3" opacity=".6"/>`;
    return svg('0 0 380 230', `
      <path d="M10 40 H370 L340 220 Q338 228 330 228 H50 Q42 228 40 220Z" fill="#C68B59"/>${weave}
      <rect x="0" y="24" width="380" height="30" rx="15" fill="#A86E3D"/>
      <rect x="8" y="31" width="364" height="12" rx="6" fill="${color}"/>`, 'basket-svg');
  }

  function tired() {
    return svg('0 0 100 100', `<circle cx="50" cy="56" r="38" fill="#C98B5A"/>
      <path d="M30 52 Q36 58 42 52 M58 52 Q64 58 70 52" stroke="#2B2118" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M40 74 Q50 68 60 74" stroke="#5A2E1A" stroke-width="4" fill="none" stroke-linecap="round"/>
      <text x="70" y="26" font-size="22" font-weight="700" fill="#4D96FF" font-family="Fredoka, sans-serif">Z</text>
      <text x="86" y="14" font-size="15" font-weight="700" fill="#4D96FF" font-family="Fredoka, sans-serif">z</text>`);
  }

  function mapPath() {
    const d = 'M-20 615 C50 605 100 585 165 572 C270 550 320 470 405 462 S560 575 645 560 S790 462 885 458 S1040 392 1120 368';
    return svg('0 0 1280 720', `<path d="${d}" fill="none" stroke="#9C7A3C" stroke-width="56" stroke-linecap="round" opacity=".4" transform="translate(0 5)"/><path d="${d}" fill="none" stroke="#F9E6B8" stroke-width="50" stroke-linecap="round"/>
      <path d="${d}" fill="none" stroke="#D9B77A" stroke-width="7" stroke-dasharray="2 24" stroke-linecap="round"/>`, 'bg');
  }

  function bigStar() {
    return svg('0 0 100 100', `<polygon points="${starPts(50, 50, 46, 20)}" fill="#FFD166" stroke="#F77F00" stroke-width="5" stroke-linejoin="round"/>`);
  }

  /* ---------------- UI icons (24 x 24, stroked) ---------------- */
  const ICONS = {
    home: '<path d="M3 11 L12 3 L21 11"/><path d="M5.5 9.5 V20 H10 V14 H14 V20 H18.5 V9.5"/>',
    music: '<path d="M9 18 V5 L20 3 V16"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
    musicOff: '<path d="M9 18 V5 L20 3 V16"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/><path d="M3 3 L21 21"/>',
    speaker: '<path d="M4 9 H8 L13 5 V19 L8 15 H4Z"/><path d="M16.5 9 Q19 12 16.5 15 M19 6.5 Q23.5 12 19 17.5"/>',
    full: '<path d="M4 9 V4 H9 M15 4 H20 V9 M20 15 V20 H15 M9 20 H4 V15"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11 V8 a4 4 0 0 1 8 0 V11"/>',
    check: '<path d="M4 12.5 L10 18 L20 6"/>',
    print: '<path d="M7 9 V3 H17 V9"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14 H17 V21 H7Z"/>',
    sun: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2 V4.5 M12 19.5 V22 M2 12 H4.5 M19.5 12 H22 M4.9 4.9 L6.6 6.6 M17.4 17.4 L19.1 19.1 M4.9 19.1 L6.6 17.4 M17.4 6.6 L19.1 4.9"/>',
    book: '<path d="M4 4.5 Q8 3 12 5.5 Q16 3 20 4.5 V19 Q16 17.5 12 20 Q8 17.5 4 19Z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M12 5.5 V20" stroke="currentColor" stroke-width="2.2"/>',
    star: '<path d="M12 3 L14.6 9 L21 9.4 L16 13.6 L17.6 20 L12 16.4 L6.4 20 L8 13.6 L3 9.4 L9.4 9Z"/>',
    replay: '<path d="M4 12 a8 8 0 1 0 3 -6.2"/><path d="M4 3 V8 H9"/>'
  };
  function icon(name) {
    return `<svg class="ico" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">${ICONS[name] || ''}</svg>`;
  }

  window.Art = { hero, portrait, place, blob, art, food: art, activity: art, badge, bgVillage, bgMarket, bgKitchen, bgPark, bgHill, bgHome,
    plate, basket, tired, mapPath, bigStar, icon, plateMini: () => svg('0 0 100 100', plateMini) };
})();
