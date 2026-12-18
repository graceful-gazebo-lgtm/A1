// AviAudio sound-effects kit: every effect is synthesized live (no files to download, tiny on iPad).
// Loaded automatically by audio.js. Everything plays through the Sound-effects bus, so the parent
// Sound switch and volume always apply.
//
//   AviAudio.sfx('saber_clash', { vol, pitch, pan, when })   one-shot effect (names: AviAudio.sfxNames())
//   const h = AviAudio.loop('sea', { vol })                    ambient loop; h.stop(fade), h.vol(v), h.set(k, v)
//   AviAudio.ambience(['sea', 'gulls'], { vol })               keep exactly these loops running (crossfades the rest)
//   AviAudio.room('tomb' | 'cave' | 'hall' | 'open')           how much echo effects get
(function () {
  const A = window.AviAudio;
  if (!A || A.sfx) return;
  const K = A._k;
  let ctx = null, out = null, roomSend = null, crackBuf = null;
  const lastAt = {};

  function init() {
    if (out) return true;
    ctx = A.ctx(); if (!ctx) return false;
    out = ctx.createGain(); out.gain.value = 0.75; out.connect(A.fx());
    const verb = ctx.createConvolver(); verb.buffer = ir(1.6);
    roomSend = ctx.createGain(); roomSend.gain.value = 0.08;
    out.connect(roomSend); roomSend.connect(verb); verb.connect(A.fx());
    return true;
  }
  function ir(sec) {
    const sr = ctx.sampleRate, len = Math.floor(sr * sec), b = ctx.createBuffer(2, len, sr);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6) * (i < sr * 0.012 ? 0.3 : 1); }
    return b;
  }
  function crackle() { // sparse pops: electric sizzle, fire crackle
    if (crackBuf) return crackBuf;
    const sr = ctx.sampleRate; crackBuf = ctx.createBuffer(1, sr, sr); const d = crackBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) { if (Math.random() < 0.012) { const a = Math.random() * 2 - 1, n = 6 + (Math.random() * 30 | 0); for (let j = 0; j < n && i + j < d.length; j++) d[i + j] += a * (1 - j / n) * (j % 2 ? -1 : 1); } }
    return crackBuf;
  }
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.random() * arr.length | 0];

  // ---------- building blocks: all take an output node `d` ----------
  // filtered noise with an envelope. o: {type, f, f2, ft, q, a (attack), hold, rate, buf}
  function N(d, t, dur, vol, o) {
    o = o || {};
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = o.buf || K.noise(); s.loop = true; if (o.rate) s.playbackRate.value = o.rate;
    f.type = o.type || 'lowpass'; f.Q.value = o.q == null ? 0.7 : o.q;
    f.frequency.setValueAtTime(o.f || 1000, t);
    if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + (o.ft || dur));
    const a = o.a || 0.004;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + a);
    if (o.hold) g.gain.setValueAtTime(vol, t + a + o.hold);
    if (dur < 1e4) g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, a + (o.hold || 0) + 0.02));
    s.connect(f).connect(g).connect(d); s.start(t, Math.random() * (o.buf ? 0.5 : 1.5)); if (dur < 1e4) s.stop(t + dur + 0.1);
    return { s, f, g };
  }
  // oscillator sweep with an envelope. o: {a, lp, q, vib, vibRate, detune}
  function O(d, t, type, f1, f2, dur, vol, o) {
    o = o || {};
    const osc = ctx.createOscillator(), g = ctx.createGain(); osc.type = type;
    osc.frequency.setValueAtTime(f1, t); if (f2 && f2 !== f1) osc.frequency.exponentialRampToValueAtTime(f2, t + dur * (o.ft || 1));
    if (o.detune) osc.detune.value = o.detune;
    const a = o.a || 0.005;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + a); if (dur < 1e4) g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, a + 0.02));
    let node = osc;
    if (o.lp) { const f = ctx.createBiquadFilter(); f.type = o.bp ? 'bandpass' : 'lowpass'; f.frequency.value = o.lp; f.Q.value = o.q || 0.7; node.connect(f); node = f; }
    node.connect(g).connect(d);
    if (o.vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = o.vibRate || 6; lg.gain.value = o.vib; l.connect(lg).connect(osc.frequency); l.start(t); if (dur < 1e4) l.stop(t + dur + 0.1); else osc.addEventListener('ended', () => { try { l.stop(); } catch (e) {} }); }
    osc.start(t); if (dur < 1e4) osc.stop(t + dur + 0.1);
    return { osc, g };
  }
  const inst = (d, t, name, note, dur, vel) => A.instruments[name](t, A.hz(A.midi(note)), dur || 0.4, vel || 0.8, d);
  const thud = (d, t, f, vol, dur) => { O(d, t, 'sine', f || 120, (f || 120) * 0.4, dur || 0.25, vol || 0.6); N(d, t, (dur || 0.25) * 0.5, (vol || 0.6) * 0.35, { f: 500 }); };
  function plop(d, t, f, vol) { O(d, t, 'sine', f, f * 2.4, 0.07, vol, { ft: 0.6 }); }

  // ---------- the library ----------
  const S = {
    // ----- everyday -----
    tap(d, t) { O(d, t, 'triangle', 880, 700, 0.06, 0.18); N(d, t, 0.02, 0.06, { type: 'highpass', f: 4000 }); },
    click(d, t) { N(d, t, 0.025, 0.3, { type: 'bandpass', f: 2500, q: 3 }); },
    whoosh(d, t, o) { const s = o.size || 1; N(d, t, 0.45 * s, 0.4, { type: 'bandpass', f: 300, f2: 1800, ft: 0.25 * s, q: 1.2, a: 0.18 * s }); },
    swish(d, t) { N(d, t, 0.2, 0.3, { type: 'bandpass', f: 1500, f2: 4500, q: 1.5, a: 0.07 }); },
    thud(d, t) { thud(d, t, 110, 0.7, 0.3); },
    pop(d, t) { O(d, t, 'sine', 500, 1100, 0.08, 0.35); N(d, t, 0.03, 0.15, { type: 'bandpass', f: 2000 }); },
    boing(d, t) { O(d, t, 'triangle', 180, 520, 0.45, 0.3, { vib: 40, vibRate: 18 }); },
    slide_up(d, t) { O(d, t, 'sine', 400, 1400, 0.45, 0.22, { vib: 12, vibRate: 7, a: 0.04 }); },
    slide_down(d, t) { O(d, t, 'sine', 1300, 350, 0.55, 0.22, { vib: 12, vibRate: 7, a: 0.04 }); },
    wahwah(d, t) { ['E4', 'Eb4', 'D4', 'C#4'].forEach((n, i) => O(d, t + i * 0.32, 'sawtooth', A.hz(A.midi(n)), A.hz(A.midi(n)) * (i === 3 ? 0.94 : 0.99), i === 3 ? 0.9 : 0.3, 0.13, { lp: 900, vib: i === 3 ? 6 : 0, vibRate: 5, a: 0.03 })); },
    bonk(d, t) { O(d, t, 'sine', 900, 500, 0.12, 0.35); O(d, t, 'square', 300, 180, 0.08, 0.08, { lp: 1200 }); },
    honk(d, t) { O(d, t, 'sawtooth', 300, 280, 0.25, 0.55, { lp: 1500, bp: 1, q: 2 }); },
    sparkle(d, t) { for (let i = 0; i < 7; i++) inst(d, t + i * 0.05 + rnd(0, 0.02), 'celesta', pick(['A6', 'C#7', 'E7', 'F#7', 'A7', 'B6']), 0.3, 0.45); },
    twinkle(d, t) { ['E6', 'G#6', 'B6', 'E7'].forEach((n, i) => inst(d, t + i * 0.06, 'celesta', n, 0.4, 0.55)); },
    magic(d, t) { for (let i = 0; i < 9; i++) inst(d, t + i * 0.04, 'bell', ['D5', 'F#5', 'A5', 'C#6', 'E6', 'F#6', 'A6', 'C#7', 'E7'][i], 0.6, 0.45); N(d, t, 0.6, 0.12, { type: 'highpass', f: 5000, a: 0.3 }); },
    coin(d, t) { O(d, t, 'sine', 1976, 1976, 0.1, 0.18); O(d, t + 0.07, 'sine', 2637, 2637, 0.35, 0.2); O(d, t + 0.07, 'sine', 5274, 5274, 0.15, 0.04); },
    coins(d, t) { for (let i = 0; i < 6; i++) { const f = rnd(2400, 4200); O(d, t + i * rnd(0.03, 0.07), 'sine', f, f * 0.99, 0.18, 0.08); } },
    good(d, t) { O(d, t, 'triangle', 660, 660, 0.12, 0.2); O(d, t + 0.08, 'triangle', 990, 990, 0.2, 0.2); O(d, t + 0.08, 'sine', 1980, 1980, 0.15, 0.05); },
    bad(d, t) { O(d, t, 'triangle', 220, 160, 0.28, 0.22, { a: 0.01 }); O(d, t, 'square', 110, 80, 0.2, 0.05, { lp: 600 }); },
    gong(d, t) { [1, 1.48, 2.02, 2.71, 3.6].forEach((m, i) => O(d, t, 'sine', 98 * m, 98 * m * 0.985, 3.2 - i * 0.4, 0.22 / (i + 1), { a: 0.01 })); N(d, t, 0.2, 0.15, { f: 800 }); },
    heartbeat(d, t) { thud(d, t, 70, 0.6, 0.18); thud(d, t + 0.22, 60, 0.45, 0.2); },
    tick(d, t) { N(d, t, 0.02, 1.2, { type: 'bandpass', f: 3200, q: 6 }); },
    footstep(d, t) { N(d, t, 0.08, 1, { f: rnd(400, 700) }); },
    paper(d, t) { for (let i = 0; i < 4; i++) N(d, t + i * rnd(0.03, 0.06), 0.06, 0.12, { type: 'bandpass', f: rnd(2500, 5000), q: 1.5 }); },
    page(d, t) { N(d, t, 0.25, 0.18, { type: 'bandpass', f: 1800, f2: 4500, q: 0.8, a: 0.06 }); },
    unlock(d, t) { N(d, t, 0.04, 0.3, { type: 'bandpass', f: 3000, q: 4 }); N(d, t + 0.09, 0.05, 0.35, { type: 'bandpass', f: 2200, q: 4 }); O(d, t + 0.09, 'sine', 1800, 1700, 0.25, 0.06); },
    clank(d, t) { [530, 1220, 1930, 2870].forEach((f, i) => O(d, t, 'sine', f, f * 0.99, 0.45 - i * 0.08, 0.12 / (i + 1))); N(d, t, 0.05, 0.3, { type: 'highpass', f: 2000 }); },
    glass(d, t) { N(d, t, 0.25, 0.4, { type: 'highpass', f: 3000 }); for (let i = 0; i < 9; i++) { const f = rnd(2500, 6000); O(d, t + rnd(0, 0.35), 'sine', f, f, rnd(0.08, 0.25), 0.05); } },
    crunch(d, t) { for (let i = 0; i < 5; i++) N(d, t + i * rnd(0.02, 0.05), 0.05, 0.25, { type: 'bandpass', f: rnd(1200, 3500), q: 2 }); },
    munch(d, t) { [0, 0.18, 0.36].forEach((w) => S.crunch(d, t + w)); },
    clink(d, t) { O(d, t, 'sine', 2350, 2350, 0.3, 0.22); O(d, t, 'sine', 3720, 3720, 0.2, 0.1); },
    bubble(d, t) { for (let i = 0; i < 6; i++) plop(d, t + i * rnd(0.05, 0.12), rnd(300, 900), 0.12); },
    pour(d, t) { N(d, t, 0.9, 0.2, { type: 'bandpass', f: 900, f2: 1600, q: 2, a: 0.1 }); for (let i = 0; i < 8; i++) plop(d, t + rnd(0, 0.8), rnd(500, 1200), 0.06); },
    flap(d, t, o) { const n = o.n || 3; for (let i = 0; i < n; i++) N(d, t + i * 0.16, 0.12, 0.35, { f: 600, f2: 200, a: 0.03 }); },
    fire(d, t) { N(d, t, 0.6, 0.45, { type: 'bandpass', f: 300, f2: 1400, ft: 0.2, a: 0.12 }); N(d, t, 0.8, 0.3, { type: 'highpass', f: 1500, buf: crackle(), a: 0.05 }); },
    powerup(d, t) { O(d, t, 'square', 300, 1200, 0.4, 0.06, { lp: 2500 }); ['C6', 'E6', 'G6', 'C7'].forEach((n, i) => inst(d, t + 0.3 + i * 0.05, 'celesta', n, 0.3, 0.5)); },
    // ----- crowd -----
    cheer(d, t, o) { const s = o.size || 1; N(d, t, 2.2 * s, 0.35, { type: 'bandpass', f: 900, f2: 1300, ft: 0.4, q: 0.8, a: 0.25 }); N(d, t, 2 * s, 0.18, { type: 'bandpass', f: 2600, q: 1.5, a: 0.3 }); S.applause(d, t + 0.2, { n: 40 * s }); for (let i = 0; i < 3; i++) O(d, t + rnd(0.2, 1.2), 'sine', rnd(1800, 2400), rnd(2600, 3200), 0.25, 0.05, { a: 0.05 }); },
    applause(d, t, o) { const n = o.n || 30; for (let i = 0; i < n; i++) N(d, t + rnd(0, 1.6), 0.03, rnd(0.04, 0.1), { type: 'bandpass', f: rnd(900, 2200), q: 1.5 }); },
    gasp(d, t) { N(d, t, 0.7, 0.3, { type: 'bandpass', f: 1400, f2: 700, q: 2, a: 0.05 }); },
    aww(d, t) { N(d, t, 1.1, 0.28, { type: 'bandpass', f: 900, f2: 520, q: 3, a: 0.15 }); },
    // ----- sea and weather (Greek voyage) -----
    wave(d, t, o) { const s = o.size || 1; N(d, t, 2.2 * s, 0.32 * s, { f: 250, f2: 1600, ft: 0.9 * s, a: 0.8 * s, q: 0.4 }); N(d, t + 0.8 * s, 1.5 * s, 0.16 * s, { type: 'highpass', f: 1800, a: 0.15 }); },
    bigwave(d, t) { S.wave(d, t, { size: 1.5 }); thud(d, t + 1.1, 70, 0.5, 0.6); },
    splash(d, t, o) {
      const s = o.size || 1;
      N(d, t, 0.25 + 0.55 * s, 0.55 * s, { f: 5000, f2: 350, ft: 0.5 * s, q: 0.5 });
      O(d, t, 'sine', 260, 70, 0.18, 0.35 * s);
      for (let i = 0; i < 4 + 6 * s; i++) plop(d, t + rnd(0.05, 0.5 * s + 0.1), rnd(500, 1600), 0.05);
    },
    crash(d, t) { // wooden boat hits a rock
      thud(d, t, 140, 0.9, 0.35);
      N(d, t, 0.4, 0.6, { type: 'bandpass', f: 900, f2: 400, q: 0.8 });
      for (let i = 0; i < 6; i++) N(d, t + rnd(0, 0.18), 0.07, 0.3, { type: 'bandpass', f: rnd(1800, 4000), q: 3 });
      S.creak(d, t + 0.15, {});
      S.splash(d, t + 0.05, { size: 0.8 });
    },
    creak(d, t) { const n = 10 + (Math.random() * 6 | 0), f0 = rnd(380, 560); for (let i = 0; i < n; i++) N(d, t + i * 0.042, 0.04, 1.4, { type: 'bandpass', f: f0 + i * 14, q: 12 }); },
    thunder(d, t) {
      N(d, t, 0.25, 0.8, { type: 'highpass', f: 1500 });
      N(d, t + 0.03, 0.4, 0.5, { type: 'bandpass', f: 700, q: 0.6 });
      for (let i = 0; i < 7; i++) N(d, t + 0.1 + i * rnd(0.25, 0.45), 1.3, 0.6 * (1 - i / 8), { f: 320 - i * 25, a: 0.08 });
      O(d, t, 'sine', 70, 35, 2, 0.4, { a: 0.05 });
    },
    rumble(d, t) { N(d, t, 2, 0.6, { f: 160, a: 0.3, q: 0.5 }); O(d, t, 'sine', 45, 38, 2, 0.3, { a: 0.3 }); },
    gull(d, t) { const f = rnd(1500, 1900); O(d, t, 'sine', f, f * 0.62, 0.32, 0.08, { vib: 70, vibRate: 22, a: 0.03 }); O(d, t + 0.35, 'sine', f * 1.05, f * 0.7, 0.22, 0.06, { vib: 70, vibRate: 22, a: 0.02 }); },
    whirlpool(d, t) { N(d, t, 1.6, 0.4, { type: 'bandpass', f: 200, f2: 900, ft: 0.8, q: 2, a: 0.4 }); O(d, t, 'sine', 80, 50, 1.4, 0.3, { a: 0.3 }); },
    oar(d, t) { N(d, t, 0.35, 0.25, { f: 1200, f2: 400, a: 0.06 }); },
    // ----- creatures -----
    roar(d, t, o) { const p = o.pitch || 1; O(d, t, 'sawtooth', 120 * p, 75 * p, 1.1, 0.25, { lp: 700, vib: 9 * p, vibRate: 11, a: 0.08 }); N(d, t, 1.0, 0.3, { type: 'bandpass', f: 450 * p, f2: 250 * p, q: 1.2, a: 0.08 }); },
    growl(d, t, o) { const p = o.pitch || 1; O(d, t, 'sawtooth', 70 * p, 60 * p, 0.8, 0.2, { lp: 400, vib: 6, vibRate: 25, a: 0.1 }); },
    snap(d, t) { N(d, t, 0.05, 0.6, { type: 'bandpass', f: 1500, q: 2 }); thud(d, t, 200, 0.4, 0.1); },
    hiss(d, t) { N(d, t, 0.9, 0.3, { type: 'highpass', f: 4200, a: 0.12 }); },
    bark(d, t, o) { const p = o.pitch || 1; O(d, t, 'sawtooth', 480 * p, 260 * p, 0.14, 0.8, { lp: 1100 * p, bp: 1, q: 1.5 }); N(d, t, 0.08, 0.5, { type: 'bandpass', f: 900 * p, q: 2 }); },
    cerberus(d, t) { S.bark(d, t, { pitch: 1 }); S.bark(d, t + 0.18, { pitch: 1.25 }); S.bark(d, t + 0.34, { pitch: 0.8 }); },
    owl(d, t) { O(d, t, 'sine', 440, 410, 0.3, 0.16, { a: 0.06 }); O(d, t + 0.45, 'sine', 430, 380, 0.55, 0.16, { a: 0.08 }); },
    baa(d, t) { O(d, t, 'sawtooth', 340, 300, 0.55, 0.1, { lp: 1600, vib: 40, vibRate: 24, a: 0.04 }); },
    stomp(d, t) { thud(d, t, 70, 1, 0.5); N(d, t, 0.3, 0.3, { f: 300 }); },
    petrify(d, t) { N(d, t, 1.2, 0.35, { type: 'highpass', f: 1500, buf: crackle(), a: 0.05 }); N(d, t, 1.4, 0.4, { f: 600, f2: 120, a: 0.1 }); O(d, t + 1.1, 'sine', 90, 50, 0.4, 0.4); },
    neigh(d, t) { O(d, t, 'sawtooth', 720, 400, 0.85, 0.2, { lp: 2400, vib: 60, vibRate: 14, a: 0.04 }); N(d, t + 0.75, 0.3, 0.12, { type: 'bandpass', f: 700, q: 1.5 }); },
    snort(d, t) { N(d, t, 0.25, 1, { type: 'bandpass', f: 500, f2: 300, q: 1.5, a: 0.02 }); },
    clop(d, t, o) { const p = o.pitch || 1; N(d, t, 0.045, 0.35, { type: 'bandpass', f: 1100 * p, q: 2.5 }); O(d, t, 'sine', 160 * p, 90, 0.07, 0.35); },
    chicken(d, t) { [0, 0.1, 0.18].forEach((w, i) => O(d, t + w, 'square', 700 + i * 150, 1100, 0.07, 0.05, { lp: 2500 })); O(d, t + 0.3, 'square', 700, 1500, 0.28, 0.06, { lp: 2500 }); },
    // ----- stone and sand (Egypt tomb) -----
    stone_door(d, t) {
      N(d, t, 2.2, 0.55, { f: 220, a: 0.2, hold: 1.4, q: 0.6 });
      for (let i = 0; i < 18; i++) N(d, t + 0.1 + i * 0.1, 0.09, rnd(0.08, 0.18), { type: 'bandpass', f: rnd(300, 900), q: 3 });
      O(d, t, 'sine', 48, 44, 2.2, 0.35, { a: 0.3 }); thud(d, t + 2.1, 80, 0.9, 0.6);
    },
    stone(d, t) { N(d, t, 0.7, 0.45, { f: 300, a: 0.05, q: 0.6 }); for (let i = 0; i < 6; i++) N(d, t + i * 0.09, 0.08, 0.12, { type: 'bandpass', f: rnd(400, 900), q: 3 }); thud(d, t + 0.55, 90, 0.5, 0.3); },
    stone_tap(d, t) { N(d, t, 0.06, 0.35, { type: 'bandpass', f: rnd(900, 1300), q: 2.5 }); O(d, t, 'sine', 240, 180, 0.08, 0.2); },
    sand(d, t, o) { const dur = o.dur || 1.2; N(d, t, dur, 0.12, { type: 'highpass', f: 3500, a: 0.15, hold: dur * 0.5 }); for (let i = 0; i < dur * 30; i++) N(d, t + rnd(0, dur), 0.015, 0.05, { type: 'bandpass', f: rnd(3000, 7000), q: 3 }); },
    scarab(d, t) { for (let i = 0; i < 14; i++) N(d, t + i * rnd(0.025, 0.045), 0.012, 0.12, { type: 'bandpass', f: rnd(3500, 6000), q: 5 }); },
    drip(d, t) { const f = rnd(900, 1600); O(d, t, 'sine', f, f * 2.2, 0.09, 0.25, { ft: 0.5 }); },
    torch(d, t) { S.fire(d, t); },
    sneeze(d, t) { N(d, t, 0.45, 0.2, { type: 'bandpass', f: 600, f2: 1200, q: 3, a: 0.35 }); N(d, t + 0.45, 0.3, 0.6, { type: 'bandpass', f: 2500, f2: 800, q: 0.8 }); thud(d, t + 0.45, 160, 0.3, 0.15); },
    sistrum(d, t) { [0, 0.035, 0.07, 0.11, 0.16].forEach((w, i) => N(d, t + w, 0.07, 0.5 * (1 - i * 0.15), { type: 'bandpass', f: 5200 + i * 300, q: 6 })); },
    scale(d, t) { S.clank(d, t); S.creak(d, t + 0.1, {}); },
    // ----- Jedi -----
    saber_on(d, t, o) { const p = o.pitch || 1; N(d, t, 0.14, 0.4, { type: 'bandpass', f: 2600, q: 1 }); O(d, t, 'sawtooth', 40 * p, 112 * p, 0.38, 0.22, { lp: 900, a: 0.02 }); O(d, t + 0.2, 'sawtooth', 112 * p, 92 * p, 0.9, 0.12, { lp: 500 }); O(d, t, 'sine', 300 * p, 182 * p, 0.6, 0.12); },
    saber_off(d, t, o) { const p = o.pitch || 1; O(d, t, 'sawtooth', 110 * p, 36 * p, 0.42, 0.4, { lp: 800 }); N(d, t + 0.3, 0.1, 0.12, { type: 'bandpass', f: 1800 }); },
    saber_swing(d, t, o) {
      const p = o.pitch || 1, s = o.size || 1;
      const g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 3;
      lp.frequency.setValueAtTime(350, t); lp.frequency.exponentialRampToValueAtTime(2000 * s, t + 0.13); lp.frequency.exponentialRampToValueAtTime(300, t + 0.42);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.2, t + 0.12); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
      lp.connect(g).connect(d);
      [0, 9].forEach((dt) => { const x = ctx.createOscillator(); x.type = 'sawtooth'; x.detune.value = dt; x.frequency.setValueAtTime(90 * p, t); x.frequency.exponentialRampToValueAtTime(150 * p, t + 0.13); x.frequency.exponentialRampToValueAtTime(78 * p, t + 0.42); x.connect(lp); x.start(t); x.stop(t + 0.5); });
      N(d, t, 0.38, 0.22 * s, { type: 'bandpass', f: 500, f2: 2200, ft: 0.15, q: 1.4, a: 0.11 });
    },
    saber_clash(d, t, o) {
      const p = o.pitch || 1;
      N(d, t, 0.42, 1.1, { type: 'highpass', f: 1400, buf: crackle() });
      N(d, t, 0.16, 0.55, { type: 'highpass', f: 2600 });
      [1180, 1730, 2650, 3900].forEach((f, i) => O(d, t, 'sine', f * p, f * p * 0.98, 0.55 - i * 0.1, 0.1 / (i + 1)));
      O(d, t, 'sawtooth', 140 * p, 88 * p, 0.55, 0.16, { lp: 1300 });
      thud(d, t, 150, 0.4, 0.15);
    },
    saber_lock(d, t) { N(d, t, 1.1, 0.4, { type: 'highpass', f: 1500, buf: crackle(), a: 0.05, hold: 0.7 }); O(d, t, 'sawtooth', 120, 100, 1.1, 0.12, { lp: 900, vib: 8, vibRate: 13, a: 0.05 }); },
    saber_hit(d, t) { N(d, t, 0.3, 1.2, { type: 'bandpass', f: 1800, q: 1, buf: crackle() }); O(d, t, 'sawtooth', 300, 90, 0.3, 0.4, { lp: 1500 }); },
    blaster(d, t, o) { const p = o.pitch || 1; O(d, t, 'sawtooth', 2100 * p, 260 * p, 0.2, 0.25, { lp: 3500 }); O(d, t, 'sine', 1500 * p, 200 * p, 0.25, 0.3, { vib: 300, vibRate: 60 }); N(d, t, 0.05, 0.15, { type: 'bandpass', f: 3000, q: 1 }); },
    deflect(d, t) { S.saber_clash(d, t, { pitch: 1.2 }); O(d, t + 0.05, 'sine', 2800, 1300, 0.35, 0.07, { vib: 200, vibRate: 40 }); },
    explosion(d, t, o) { const s = o.size || 1; N(d, t, 1.6 * s, 0.9, { f: 2400, f2: 110, ft: 1.1 * s, q: 0.5 }); O(d, t, 'sine', 95, 30, 0.7 * s, 0.8); N(d, t + 0.1, 1.2 * s, 0.35, { type: 'highpass', f: 900, buf: crackle(), a: 0.05 }); },
    force(d, t) { N(d, t, 1.0, 0.5, { type: 'lowpass', f: 180, f2: 1300, ft: 0.35, a: 0.22, q: 1 }); O(d, t, 'sine', 62, 40, 1.0, 0.4, { a: 0.15 }); N(d, t + 0.25, 0.6, 0.2, { type: 'bandpass', f: 2000, f2: 600, q: 1.5 }); },
    hyperspace(d, t) { O(d, t, 'sawtooth', 70, 1400, 1.3, 0.14, { lp: 3000, a: 0.3, ft: 0.95 }); N(d, t, 1.3, 0.3, { type: 'bandpass', f: 300, f2: 6000, ft: 1.2, q: 1.5, a: 0.9 }); S.explosion(d, t + 1.25, { size: 0.6 }); },
    flyby(d, t) { N(d, t, 1.1, 0.4, { type: 'bandpass', f: 500, f2: 2400, ft: 0.5, q: 1.2, a: 0.45 }); O(d, t, 'sawtooth', 380, 220, 1.0, 0.06, { lp: 1500, a: 0.45 }); },
    droid(d, t) { const n = 4 + (Math.random() * 5 | 0); let w = 0; for (let i = 0; i < n; i++) { const f = rnd(900, 3200), l = rnd(0.04, 0.12); O(d, t + w, 'sine', f, f * rnd(0.7, 1.5), l, 0.1); w += l + rnd(0, 0.03); } },
    droid_sad(d, t) { O(d, t, 'sine', 1400, 500, 0.6, 0.12, { vib: 30, vibRate: 9 }); },
    door_hiss(d, t) { N(d, t, 0.55, 0.35, { type: 'highpass', f: 2500, a: 0.02 }); thud(d, t + 0.45, 160, 0.4, 0.15); },
    alarm(d, t) { for (let i = 0; i < 4; i++) O(d, t + i * 0.3, 'square', i % 2 ? 660 : 880, i % 2 ? 660 : 880, 0.26, 0.05, { lp: 2500 }); },
    tractor(d, t) { O(d, t, 'sawtooth', 60, 60, 1.5, 0.1, { lp: 300, vib: 4, vibRate: 3, a: 0.3 }); },
    crystal(d, t) { ['A5', 'E6', 'A6', 'C#7'].forEach((n, i) => inst(d, t + i * 0.09, 'bell', n, 1.2, 0.5)); },
    scrap(d, t) { S.clank(d, t); N(d, t + 0.05, 0.25, 0.25, { type: 'bandpass', f: 1500, q: 1.5 }); },
    // ----- Rome -----
    cornu(d, t) { [['G3', 0, 0.35], ['C4', 0.3, 0.35], ['E4', 0.6, 0.35], ['G4', 0.9, 1.1]].forEach(([n, w, l]) => { inst(d, t + w, 'brass', n, l, 0.9); inst(d, t + w, 'brass', A.midi(n) - 12, l, 0.6); }); },
    wreck(d, t) { S.crash(d, t); N(d, t + 0.1, 0.9, 0.35, { f: 600, f2: 150, q: 0.5 }); S.gasp(d, t + 0.15); },
    wheel(d, t) { S.creak(d, t); }
  };
  // aliases
  S.splash_big = (d, t) => S.splash(d, t, { size: 1.6 });
  S.saber_ignite = S.saber_on;

  // ---------- ambient loops ----------
  // each: (g, opts) -> {tick(t) optional (called ~5x a second), stops: [fn], set(k, v)}
  function lfo(param, rate, depth) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = rate; lg.gain.value = depth; l.connect(lg).connect(param); l.start(); return () => { try { l.stop(); } catch (e) {} }; }
  function every(chance, fn) { return (t, g) => { if (Math.random() < chance) fn(t + rnd(0, 0.15), g); }; }
  const L = {
    sea(g) { // rolling surf: a soft bed that swells, plus waves breaking now and then
      const n = N(g, ctx.currentTime, 1e5, 0.12, { f: 500, q: 0.4, a: 1 });
      const st = lfo(n.g.gain, 0.12, 0.06), sf = lfo(n.f.frequency, 0.12, 250);
      return { stops: [() => n.s.stop(), st, sf], tick: every(0.07, (t, d) => S.wave(d, t, { size: rnd(0.6, 1) })) };
    },
    surf(g) { const n = N(g, ctx.currentTime, 1e5, 0.07, { f: 700, q: 0.4, a: 1 }); const st = lfo(n.g.gain, 0.09, 0.04); return { stops: [() => n.s.stop(), st], tick: every(0.035, (t, d) => S.wave(d, t, { size: rnd(0.4, 0.7) })) }; },
    gulls(g) { return { stops: [], tick: every(0.03, (t, d) => S.gull(d, t)) }; },
    boat(g) { return { stops: [], tick: every(0.05, (t, d) => S.creak(d, t)) }; },
    wind(g) { const n = N(g, ctx.currentTime, 1e5, 0.06, { type: 'bandpass', f: 500, q: 0.9, a: 1 }); const a = lfo(n.f.frequency, 0.08, 300), b = lfo(n.g.gain, 0.05, 0.035); return { stops: [() => n.s.stop(), a, b] }; },
    rain(g) { const n = N(g, ctx.currentTime, 1e5, 0.09, { type: 'highpass', f: 2500, a: 1 }); const m = N(g, ctx.currentTime, 1e5, 0.05, { type: 'bandpass', f: 900, q: 0.5, a: 1 }); return { stops: [() => n.s.stop(), () => m.s.stop()] }; },
    storm(g) {
      const r = L.rain(g), w = L.wind(g), s = L.sea(g);
      return { stops: [...r.stops, ...w.stops, ...s.stops], tick: (t, d) => { s.tick(t, d); if (Math.random() < 0.025) S.thunder(d, t); } };
    },
    whirlpool(g) { const n = N(g, ctx.currentTime, 1e5, 0.16, { type: 'bandpass', f: 400, q: 1.5, a: 1 }); const a = lfo(n.f.frequency, 0.5, 250); const o = O(g, ctx.currentTime, 'sine', 55, 55, 1e5, 0.12, { a: 1 }); return { stops: [() => n.s.stop(), a, () => o.osc.stop()], set(k, v) { if (k === 'spin') n.g.gain.setTargetAtTime(0.08 + 0.2 * v, ctx.currentTime, 0.2); } }; },
    cave(g) { const n = N(g, ctx.currentTime, 1e5, 0.05, { f: 180, q: 0.5, a: 1.5 }); return { stops: [() => n.s.stop()], tick: every(0.12, (t, d) => S.drip(d, t)) }; },
    tomb(g) { // still air, distant rumble, drips, the odd scarab and a torch crackling
      const n = N(g, ctx.currentTime, 1e5, 0.045, { f: 160, q: 0.5, a: 1.5 });
      const f = N(g, ctx.currentTime, 1e5, 0.025, { type: 'highpass', f: 1800, buf: crackle(), a: 1.5 });
      return { stops: [() => n.s.stop(), () => f.s.stop()], tick: (t, d) => { if (Math.random() < 0.06) S.drip(d, t); if (Math.random() < 0.008) S.scarab(d, t); if (Math.random() < 0.006) S.stone_tap(d, t); } };
    },
    desert(g) { const w = L.wind(g); return { stops: w.stops, tick: every(0.01, (t, d) => S.sand(d, t, { dur: 1.5 })) }; },
    fire(g) { const n = N(g, ctx.currentTime, 1e5, 0.08, { type: 'highpass', f: 1200, buf: crackle(), a: 0.8 }); const m = N(g, ctx.currentTime, 1e5, 0.06, { type: 'bandpass', f: 300, q: 0.7, a: 0.8 }); return { stops: [() => n.s.stop(), () => m.s.stop()] }; },
    underworld(g) { const n = N(g, ctx.currentTime, 1e5, 0.06, { f: 120, q: 0.6, a: 2 }); const o = O(g, ctx.currentTime, 'sine', 49, 49, 1e5, 0.08, { a: 2 }); return { stops: [() => n.s.stop(), () => o.osc.stop()], tick: every(0.02, (t, d) => O(d, t, 'sine', rnd(200, 320), rnd(150, 240), 1.8, 0.035, { a: 0.6, vib: 4, vibRate: 3 })) }; },
    meadow(g) { return { stops: [], tick: (t, d) => { if (Math.random() < 0.05) { const f = rnd(2600, 4200); for (let i = 0; i < 3; i++) O(d, t + i * 0.09, 'sine', f, f * rnd(1.1, 1.4), 0.06, 0.03); } } }; },
    space(g) { // starship engine hum
      const a = O(g, ctx.currentTime, 'sawtooth', 55, 55, 1e5, 0.05, { lp: 180, a: 1 }), b = O(g, ctx.currentTime, 'sawtooth', 55.7, 55.7, 1e5, 0.05, { lp: 180, a: 1 });
      const n = N(g, ctx.currentTime, 1e5, 0.03, { f: 400, q: 0.5, a: 1 });
      return { stops: [() => a.osc.stop(), () => b.osc.stop(), () => n.s.stop()], tick: every(0.01, (t, d) => S.droid(d, t)) };
    },
    saber(g) { // a lit blade humming nearby
      const a = O(g, ctx.currentTime, 'sawtooth', 90, 90, 1e5, 0.035, { lp: 320, a: 0.6 }), b = O(g, ctx.currentTime, 'sawtooth', 91.4, 91.4, 1e5, 0.035, { lp: 320, a: 0.6 });
      const l = lfo(a.g.gain, 0.4, 0.01);
      return { stops: [() => a.osc.stop(), () => b.osc.stop(), l] };
    },
    market(g) { // busy alien bazaar: murmur, clinks, the odd droid
      const n = N(g, ctx.currentTime, 1e5, 0.06, { type: 'bandpass', f: 700, q: 0.7, a: 1 }); const m = lfo(n.g.gain, 0.3, 0.02);
      return { stops: [() => n.s.stop(), m], tick: (t, d) => { if (Math.random() < 0.04) S.clink(d, t); if (Math.random() < 0.02) S.droid(d, t); if (Math.random() < 0.05) N(d, t, 0.25, 0.05, { type: 'bandpass', f: rnd(500, 1300), q: 4, a: 0.05 }); } };
    },
    scrapyard(g) { const w = L.wind(g); return { stops: w.stops, tick: (t, d) => { if (Math.random() < 0.03) S.clank(d, t); if (Math.random() < 0.01) S.droid(d, t); } }; },
    crowd(g) { const n = N(g, ctx.currentTime, 1e5, 0.07, { type: 'bandpass', f: 850, q: 0.6, a: 1 }); const m = lfo(n.g.gain, 0.2, 0.025); return { stops: [() => n.s.stop(), m], tick: every(0.02, (t, d) => S.applause(d, t, { n: 8 })) }; },
    stable(g) { return { stops: [], tick: (t, d) => { if (Math.random() < 0.012) S.snort(d, t); if (Math.random() < 0.006) S.neigh(d, t); if (Math.random() < 0.02) S.clop(d, t, { pitch: 0.8 }); if (Math.random() < 0.005) S.chicken(d, t); if (Math.random() < 0.04) { const f = rnd(2600, 4200); O(d, t, 'sine', f, f * 1.2, 0.06, 0.025); } } }; }
  };

  // ---------- running loops ----------
  const running = new Map(); let ticker = 0;
  function startTicker() {
    if (ticker) return;
    ticker = setInterval(() => {
      if (!ctx || ctx.state !== 'running' || !A.soundOn() || document.hidden) return;
      const t = ctx.currentTime + 0.05;
      running.forEach((h) => { if (h.tick && !h.dead) try { h.tick(t, h.ev); } catch (e) {} });
    }, 200);
  }
  function loop(name, opts) {
    opts = opts || {};
    if (!L[name] || !init()) return null;
    const g = ctx.createGain(), v = opts.vol == null ? 1 : opts.vol;
    g.gain.setValueAtTime(0.0001, ctx.currentTime); g.gain.exponentialRampToValueAtTime(Math.max(0.0001, v), ctx.currentTime + (opts.fade || 1.5));
    g.connect(out);
    const ev = ctx.createGain(); ev.gain.value = 1; ev.connect(g); // one-shots fired by the loop
    let made; try { made = L[name](g, opts); } catch (e) { return null; }
    const h = {
      name, g, ev, tick: made.tick, dead: false,
      vol(x) { g.gain.setTargetAtTime(Math.max(0.0001, x), ctx.currentTime, 0.3); },
      set(k, x) { if (made.set) made.set(k, x); },
      stop(fade) {
        if (h.dead) return; h.dead = true; const f = fade == null ? 1.2 : fade, now = ctx.currentTime;
        g.gain.cancelScheduledValues(now); g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), now); g.gain.exponentialRampToValueAtTime(0.0001, now + f + 0.01);
        setTimeout(() => { made.stops.forEach((s) => { try { s(); } catch (e) {} }); try { g.disconnect(); } catch (e) {} }, f * 1000 + 300);
        for (const [k, x] of running) if (x === h) running.delete(k);
      }
    };
    running.set(name + ':' + Math.random(), h);
    startTicker();
    return h;
  }
  // keep exactly this set of named loops running
  const amb = new Map();
  function ambience(names, opts) {
    names = (names || []).filter((n) => L[n]);
    const vol = (opts && opts.vol) || 1;
    for (const [n, h] of amb) if (!names.includes(n)) { h.stop(1.5); amb.delete(n); }
    if (!A.soundOn()) return; // apply() of the Sound switch silences the bus anyway; don't build nodes for nothing
    names.forEach((n) => { if (amb.has(n)) amb.get(n).vol(vol); else { const h = loop(n, { vol, fade: 2 }); if (h) amb.set(n, h); } });
  }
  const ROOMS = { open: 0.05, hall: 0.16, cave: 0.28, tomb: 0.32 };

  A.sfx = function (name, opts) {
    opts = opts || {};
    const fn = S[name];
    if (!fn || !A.soundOn() || !init()) return;
    const now = ctx.currentTime, t = now + 0.01 + (opts.when || 0);
    if (Math.abs(t - (lastAt[name] == null ? -9 : lastAt[name])) < 0.03) return; // the same sound fired twice in one frame
    lastAt[name] = t;
    const g = ctx.createGain(); g.gain.value = opts.vol == null ? 1 : opts.vol;
    let d = g;
    if (opts.pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, opts.pan)); g.connect(p); p.connect(out); } else g.connect(out);
    try { fn(d, t, opts); } catch (e) {}
    setTimeout(() => { try { g.disconnect(); } catch (e) {} }, ((opts.when || 0) + 6) * 1000);
  };
  A.sfxNames = () => Object.keys(S);
  A.ambienceNow = () => [...amb.keys()];
  A.loopNames = () => Object.keys(L);
  A.loop = loop;
  A.ambience = ambience;
  A.room = (kind) => { if (!init()) return; roomSend.gain.setTargetAtTime(ROOMS[kind] == null ? 0.08 : ROOMS[kind], ctx.currentTime, 0.3); };
  A.stopLoops = () => { amb.forEach((h) => h.stop(0.4)); amb.clear(); running.forEach((h) => h.stop(0.4)); };
  window.addEventListener('pagehide', () => A.stopLoops());
})();
