/* =========================================================
   Healthy Hero Adventure - AUDIO
   1. Narration: plays assets/audio/voice/<id>.mp3. If a file is
      missing, the browser's text-to-speech voice reads the line.
      js/lipsync.js holds the loudness of every recording, so the
      character's mouth opens and closes with the real voice.
   2. Background music: three original tracks (js/music-data.js,
      made by tools/make_music.py) that loop without a gap and
      cross-fade when the scene changes.
   3. Sound effects: generated with the Web Audio API (no files).
   Music is "ducked" (made quieter) while someone is talking.
   ========================================================= */
(function () {
  'use strict';

  let ctx = null, master, musicGain, sfxGain, noiseBuf = null;
  const MUSIC_VOL = 0.34, MUSIC_DUCK = 0.1;
  const VOL = { music: 1, sfx: 1, voice: 1 };     // the player's own volume sliders (Settings), 0..1

  function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
      musicGain = ctx.createGain(); musicGain.gain.value = MUSIC_VOL * VOL.music; musicGain.connect(master);
      sfxGain = ctx.createGain(); sfxGain.gain.value = 0.7 * VOL.sfx; sfxGain.connect(master);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
    loadVoices();
  }

  /* ---------------- Sound effects ---------------- */
  const mf = m => 440 * Math.pow(2, (m - 69) / 12);
  function tone(dest, f, t, dur, type, vol, slide) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function bell(m, t, dur, vol) {           // soft glockenspiel
    tone(sfxGain, mf(m), t, dur, 'sine', vol);
    tone(sfxGain, mf(m) * 2.76, t, dur * .4, 'sine', vol * .25);
  }
  function noise(dest, t, dur, vol, f1, f2, type) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = type || 'bandpass';
    f.frequency.setValueAtTime(f1, t);
    if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.05, dur / 3));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest);
    s.start(t); s.stop(t + dur + 0.05);
  }
  const SFX = {
    click(t) { tone(sfxGain, 660, t, .07, 'sine', .2, 990); },
    horn() { honk('car', 1); },
    boatHorn(t) { tone(sfxGain, 147, t, .9, 'sawtooth', .07); tone(sfxGain, 110, t, .9, 'triangle', .1); },
    pop(t) { tone(sfxGain, 420, t, .12, 'sine', .25, 900); },
    correct(t) { [72, 76, 79, 84].forEach((m, i) => bell(m, t + i * .08, .5, .24)); },
    wrong(t) { tone(sfxGain, 330, t, .18, 'sine', .22, 250); tone(sfxGain, 262, t + .17, .28, 'sine', .2, 196); },
    fanfare(t) {
      [[67, 0, .14], [72, .15, .14], [76, .3, .14], [79, .45, .3], [76, .8, .14], [79, .95, .9]].forEach(([m, s, d]) => {
        tone(sfxGain, mf(m), t + s, d + .12, 'triangle', .2); bell(m + 12, t + s, d + .4, .07);
      });
      [60, 64, 67, 72].forEach(m => tone(sfxGain, mf(m), t + .95, 1.2, 'triangle', .07));
    },
    star(t) { [84, 88, 91, 96, 91, 96].forEach((m, i) => bell(m, t + i * .05, .3, .1)); },
    ding(t, n) { bell(84 + (n || 0) * 4, t, .7, .22); },
    tick(t) { tone(sfxGain, 900, t, .05, 'sine', .12, 700); },
    go(t) { tone(sfxGain, mf(84), t, .4, 'triangle', .22); },
    whoosh(t) { noise(sfxGain, t, .5, .22, 300, 2800); },
    hit(t) { noise(sfxGain, t, .16, .25, 300, 1200); tone(sfxGain, 200, t, .25, 'sine', .3, 70); },
    magic(t) { [0, 4, 7, 11, 12, 16, 19, 23, 24, 28].forEach((n, i) => bell(72 + n, t + i * .06, .5, .1)); }
  };
  function sfx(name, arg) {
    if (!ctx) return;
    try { SFX[name] && SFX[name](ctx.currentTime + 0.01, arg); } catch (e) { /* ignore */ }
  }

  /* ---------------- Background music ---------------- */
  let musicOn = true, want = null, playing = null;       // want = track name the scene asked for
  const buffers = {};
  function trackBuffer(name) {
    if (!buffers[name]) {
      const bin = atob(window.MUSIC[name].data), bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      buffers[name] = new Promise((res, rej) => ctx.decodeAudioData(bytes.buffer, res, rej));
    }
    return buffers[name];
  }
  /* a decoded song is about 13 MB: keep only the one that plays (the others are decoded again when needed) */
  function dropBuffers(keep) { Object.keys(buffers).forEach(k => { if (k !== keep) delete buffers[k]; }); }
  function fadeOutCurrent() {
    if (!playing) return;
    const p = playing; playing = null;
    p.gain.gain.setTargetAtTime(0, ctx.currentTime, .25);
    p.src.stop(ctx.currentTime + 1.5);
  }
  async function startMusic(name) {
    if (name) want = name;
    if (!ctx || !musicOn || !want || !window.MUSIC || !window.MUSIC[want]) return;
    if (playing && playing.name === want) return;
    const track = want;
    let buf;
    try { buf = await trackBuffer(track); } catch (e) { return; }
    if (track !== want || !musicOn || (playing && playing.name === track)) return;
    fadeOutCurrent();
    const src = ctx.createBufferSource(), gain = ctx.createGain();
    src.buffer = buf; src.loop = true;
    src.loopStart = .1; src.loopEnd = .1 + window.MUSIC[track].len;   // exact musical length, so no gap
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.setTargetAtTime(1, ctx.currentTime, .3);
    src.connect(gain); gain.connect(musicGain); src.start(0, .1);
    playing = { name: track, src, gain };
    dropBuffers(track);
  }
  function toggleMusic() {
    musicOn = !musicOn;
    if (musicOn) startMusic(); else if (ctx) fadeOutCurrent();
    return musicOn;
  }
  let ducked = false;
  function duck(on) { ducked = on; if (ctx) musicGain.gain.setTargetAtTime((on ? MUSIC_DUCK : MUSIC_VOL) * VOL.music, ctx.currentTime, on ? .08 : .35); }
  function setVol(kind, v) {
    VOL[kind] = Math.max(0, Math.min(1, +v || 0));
    if (!ctx) return;
    if (kind === 'music') musicGain.gain.setTargetAtTime((ducked ? MUSIC_DUCK : MUSIC_VOL) * VOL.music, ctx.currentTime, .05);
    if (kind === 'sfx') sfxGain.gain.setTargetAtTime(.7 * VOL.sfx, ctx.currentTime, .05);
    if (kind === 'voice' && curAudio) curAudio.volume = VOL.voice;
  }

  /* ---------------- Narration ---------------- */
  const hasTTS = 'speechSynthesis' in window;
  let voice = null;
  const missing = {};                       // ids without a recording
  let sayToken = 0, curAudio = null, curResolve = null, mouthTimer = null;
  let onMouth = () => {};                   // game.js listens: (speaker or null, 0..1)

  function loadVoices() {
    if (!hasTTS) return;
    const en = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang));
    const prefs = [/Microsoft Ana/i, /(Jenny|Aria|Libby|Sonia|Emma).*Natural/i, /Google UK English Female/i, /Natural/i, /Samantha|Karen|Moira/i, /Zira|Hazel/i];
    voice = null;
    for (const p of prefs) { voice = en.find(v => p.test(v.name)) || null; if (voice) break; }
    voice = voice || en[0] || null;
  }
  if (hasTTS) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }

  function mouth(id, who, audio) {
    clearInterval(mouthTimer);
    const env = window.LIPS && window.LIPS[id];
    mouthTimer = setInterval(() => {
      let v;
      if (audio && env) v = (+env[Math.floor(audio.currentTime * window.LIPS_FPS)] || 0) / 9;
      else v = Math.random();
      onMouth(who, v);
    }, 60);
  }
  function quiet() { clearInterval(mouthTimer); onMouth(null, 0); duck(false); }

  function stopVoice() {
    sayToken++;
    if (curAudio) { curAudio.pause(); curAudio = null; }
    if (hasTTS) speechSynthesis.cancel();
    quiet();
    if (curResolve) { const r = curResolve; curResolve = null; r(); }
  }

  /* Resolves when the line has been spoken (or was interrupted) */
  function say(id, text) {
    stopVoice();
    const my = ++sayToken, who = window.speakerOf(id);
    const est = Math.max(1600, (text || '').split(/\s+/).length * 450);
    return new Promise(resolve => {
      curResolve = resolve;
      const done = () => {
        if (my !== sayToken || curResolve !== resolve) return;
        curResolve = null; curAudio = null; quiet(); resolve();
      };
      const tts = () => {
        if (my !== sayToken) return;
        if (!hasTTS || !text) { setTimeout(done, est); return; }
        const u = new SpeechSynthesisUtterance(text);
        if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = 'en-GB';
        u.volume = VOL.voice; u.rate = .9; u.pitch = who === 'blob' ? .55 : who === 'sihat' ? 1.35 : 1.1;
        u.onstart = () => { if (my === sayToken) mouth(id, who, null); };
        u.onend = done; u.onerror = done;
        say._u = u;                          // keep a reference so the browser does not drop it
        setTimeout(() => { if (my === sayToken) speechSynthesis.speak(u); }, 60);
      };
      duck(true);
      setTimeout(done, est * 2 + 6000);      // safety net: the game can never get stuck on a voice
      if (missing[id]) { tts(); return; }
      const a = new Audio('assets/audio/voice/' + id + '.mp3' + (/^npc|^create_intro$/.test(id) ? '?v=2' : ''));      // ?v: re-recorded lines, so browsers do not play an old copy
      a.volume = VOL.voice; curAudio = a;
      a.addEventListener('playing', () => { if (my === sayToken) mouth(id, who, a); });
      a.addEventListener('ended', done);
      a.addEventListener('error', () => { missing[id] = true; if (curAudio === a) { curAudio = null; tts(); } });
      a.play().catch(err => {
        // sound is blocked until the first tap: show the subtitle for as long as the line takes
        if (err && err.name === 'NotAllowedError' && curAudio === a) { curAudio = null; setTimeout(done, est); }
      });
    });
  }


  /* ---------------- Engine sounds for cars and boats (louder when near) ---------------- */
  function engine(kind) {
    let parts = null, last = 0;
    function build() {
      if (!ctx || parts) return;
      const out = ctx.createGain(); out.gain.value = 0; out.connect(sfxGain);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = kind === 'boat' ? 260 : 420; lp.connect(out);
      const o = ctx.createOscillator(); o.type = kind === 'boat' ? 'triangle' : 'sawtooth'; o.frequency.value = kind === 'boat' ? 48 : kind === 'bus' ? 58 : 74;
      const wob = ctx.createOscillator(), wg = ctx.createGain(); wob.frequency.value = kind === 'boat' ? 6 : 11; wg.gain.value = kind === 'boat' ? 4 : 7; wob.connect(wg); wg.connect(o.frequency);
      o.connect(lp); o.start(); wob.start();
      let n = null;
      if (kind === 'boat') {                            // splashing water under the boat
        n = ctx.createBufferSource(); n.buffer = noiseBuf; n.loop = true;
        const bf = ctx.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = 900; bf.Q.value = .7;
        const ng = ctx.createGain(); ng.gain.value = .35; n.connect(bf); bf.connect(ng); ng.connect(out); n.start();
      }
      parts = { out, o, wob, n };
    }
    return {
      set(vol, rev) {                                   // vol 0..1, rev 0..1 (how fast it goes)
        if (!ctx) return; build();
        const now = ctx.currentTime; if (now - last < .05) return; last = now;
        parts.out.gain.setTargetAtTime(Math.max(0, Math.min(1, vol)) * (kind === 'boat' ? .22 : .16), now, .15);
        parts.o.frequency.setTargetAtTime((kind === 'boat' ? 44 : kind === 'bus' ? 52 : 66) + (rev || 0) * 30, now, .2);
      },
      stop() {
        if (!parts) return; const p2 = parts; parts = null;
        try { p2.out.gain.setTargetAtTime(0, ctx.currentTime, .05); setTimeout(() => { try { p2.o.stop(); p2.wob.stop(); if (p2.n) p2.n.stop(); p2.out.disconnect(); } catch (e) { /* done */ } }, 300); } catch (e) { /* done */ }
      }
    };
  }

  /* ---------- horns: a richer sound for each vehicle, louder when it is near, panned left or right ---------- */
  function honk(kind, vol, pan) {
    if (!ctx) return;
    const t0 = ctx.currentTime + .01, V = Math.max(0, Math.min(1, vol == null ? 1 : vol));
    if (V < .03) return;
    const out = ctx.createGain(); out.gain.value = V;
    let dest = out;
    if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan || 0)); out.connect(p); p.connect(sfxGain); } else out.connect(sfxGain);
    setTimeout(() => { try { out.disconnect(); } catch (e) { /* done */ } }, 2500);
    // one blast: a few detuned saw waves through a brassy filter, with a soft attack and a little pitch sag at the end
    const blast = (freqs, t, dur, v, cut, vib) => {
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; f.Q.value = 2.2;
      const bp = ctx.createBiquadFilter(); bp.type = 'peaking'; bp.frequency.value = cut * .55; bp.gain.value = 7;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .025);
      g.gain.setValueAtTime(v, t + dur - .05); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + .06);
      f.connect(bp); bp.connect(g); g.connect(dest);
      freqs.forEach(fr => [-1, 1].forEach(dt => {
        const o = ctx.createOscillator(); o.type = 'sawtooth';
        o.frequency.setValueAtTime(fr * .97, t); o.frequency.linearRampToValueAtTime(fr, t + .04);
        o.frequency.setValueAtTime(fr, t + dur - .06); o.frequency.linearRampToValueAtTime(fr * .96, t + dur + .06);
        o.detune.value = dt * 7;
        if (vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 5.5; lg.gain.value = fr * .006; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + .1); }
        o.connect(f); o.start(t); o.stop(t + dur + .1);
      }));
    };
    if (kind === 'bus') { blast([233, 294], t0, .5, .16, 1400); blast([233, 294], t0 + .62, .22, .14, 1400); }
    else if (kind === 'truck') { blast([175, 220, 262], t0, .85, .17, 1800, true); }
    else if (kind === 'scooter' || kind === 'banana') { blast([622, 784], t0, .1, .1, 3200); blast([622, 784], t0 + .16, .1, .1, 3200); blast([622, 784], t0 + .32, .14, .1, 3200); }
    else if (kind === 'bell' || kind === 'bike') {
      [0, .2].forEach(d => [[2450, .14, 1.1], [3350, .07, .7], [5150, .04, .4]].forEach(([fr, v, len]) => {
        const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = fr;
        const tr = ctx.createOscillator(), tg = ctx.createGain(); tr.frequency.value = 28; tg.gain.value = .35;   // the clapper rattle
        g.gain.setValueAtTime(0.0001, t0 + d); g.gain.exponentialRampToValueAtTime(v, t0 + d + .005); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + len);
        o.connect(g); g.connect(dest); o.start(t0 + d); o.stop(t0 + d + len + .05);
      }));
    }
    else if (kind === 'ship') { blast([110, 139], t0, 1.15, .2, 900, true); }                                   // a deep ferry horn
    else if (kind === 'speedboat') { blast([330, 415], t0, .12, .12, 2600); blast([330, 415], t0 + .2, .12, .12, 2600); blast([330, 415], t0 + .4, .3, .12, 2600); }
    else if (kind === 'fishboat') { blast([196, 247], t0, .45, .16, 1200); blast([196, 247], t0 + .6, .45, .16, 1200); }
    else if (kind === 'shipbell') {
      [0, .35, .7].forEach(d => [[1180, .12, 1.4], [2950, .05, .6]].forEach(([fr, v, len]) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = fr; g.gain.setValueAtTime(0.0001, t0 + d); g.gain.exponentialRampToValueAtTime(v, t0 + d + .004); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + len); o.connect(g); g.connect(dest); o.start(t0 + d); o.stop(t0 + d + len + .05); }));
    }
    else if (kind === 'splash') {
      const n = ctx.sampleRate * .6, buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.5);
      const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); src.buffer = buf; f.type = 'bandpass'; f.frequency.setValueAtTime(1800, t0); f.frequency.exponentialRampToValueAtTime(500, t0 + .5); f.Q.value = .8; g.gain.value = .5;
      src.connect(f); f.connect(g); g.connect(dest); src.start(t0);
    }
    else if (kind === 'squeak') { [0, .22].forEach(d => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'square'; o.frequency.setValueAtTime(900, t0 + d); o.frequency.exponentialRampToValueAtTime(1500, t0 + d + .12); g.gain.setValueAtTime(.05, t0 + d); g.gain.exponentialRampToValueAtTime(.0001, t0 + d + .16); o.connect(g); g.connect(dest); o.start(t0 + d); o.stop(t0 + d + .18); }); }
    else if (kind === 'hover') { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'square'; o.frequency.setValueAtTime(500, t0); o.frequency.exponentialRampToValueAtTime(1400, t0 + .35); g.gain.setValueAtTime(.06, t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + .4); o.connect(g); g.connect(dest); o.start(t0); o.stop(t0 + .45); }
    else { blast([415, 523], t0, .16, .13, 2400); blast([415, 523], t0 + .24, .26, .13, 2400); }      // a car: beep-beep!
  }
  /* 0..1 while a recording plays (0 while it loads), null when there is none: the captions follow it */
  const progress = () => curAudio ? (curAudio.duration > 0 ? curAudio.currentTime / curAudio.duration : 0) : null;
  window.AudioSys = {
    progress,
    unlock, sfx, say, stopVoice, startMusic, toggleMusic, engine, honk, setVol, getVol: k => VOL[k],
    onMouth(f) { onMouth = f; },
    debug: () => ({ ctx: ctx && ctx.state, track: playing && playing.name, musicGain: musicGain && musicGain.gain.value, missing: Object.keys(missing) })
  };
})();
