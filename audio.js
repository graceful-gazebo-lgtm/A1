// AviAudio: shared music + sound engine for the hub and every game.
// Everything is synthesized live with WebAudio (no audio files, nothing to download).
// - One AudioContext for the whole page, unlocked on the first tap (iPad rule).
// - Two buses: music and effects, with on/off and volume from Hub settings (parent mode).
// - Music themes are short original compositions written in music-themes.js and played
//   by a small step sequencer here. AviAudio.music('name') crossfades; AviAudio.music(null) fades out.
// Games route their own sound effects through AviAudio.fx() so the parent volume applies.
(function () {
  if (window.AviAudio) return;
  let ctx = null, master = null, musicBus = null, fxBus = null, verb = null, unlocked = false;
  let themeBus = null, muffleF = null, intens = 0, stingUntil = 0, talk = 1; // adaptive score: duck under stings, muffle, extra drum layer
  let current = null, wanted = null, duckLevel = 1, timer = 0;
  const THEMES = {};

  // ---------- settings ----------
  function prefs() {
    let s = {};
    try { if (window.Hub && Hub.settings) s = Hub.settings(); } catch (e) {}
    return {
      music: s.music !== false,
      sound: s.sound !== false,
      musicVol: typeof s.musicVol === 'number' ? s.musicVol : 0.6,
      sfxVol: typeof s.sfxVol === 'number' ? s.sfxVol : 0.9
    };
  }
  function apply() {
    if (!ctx) return;
    const p = prefs(), t = ctx.currentTime;
    musicBus.gain.setTargetAtTime(p.music ? p.musicVol * 0.55 * duckLevel * talk : 0, t, 0.15);
    fxBus.gain.setTargetAtTime(p.sound ? p.sfxVol : 0, t, 0.05);
    if (!p.music && current) stopTheme(current, 0.3), current = null;
    if (p.music && !current && wanted && unlocked) start(wanted);
  }

  // ---------- context ----------
  function ensure() {
    if (ctx) return ctx;
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} // play even in iPad silent mode
    ctx = new C();
    master = ctx.createDynamicsCompressor();
    master.threshold.value = -14; master.knee.value = 12; master.ratio.value = 3;
    const limit = ctx.createDynamicsCompressor(); // safety limiter: lots of effects at once never clip
    limit.threshold.value = -3; limit.knee.value = 0; limit.ratio.value = 20; limit.attack.value = 0.002; limit.release.value = 0.15;
    master.connect(limit); limit.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = 0; musicBus.connect(master);
    muffleF = ctx.createBiquadFilter(); muffleF.type = 'lowpass'; muffleF.frequency.value = 20000; muffleF.Q.value = 0.5; muffleF.connect(musicBus);
    themeBus = ctx.createGain(); themeBus.connect(muffleF);
    fxBus = ctx.createGain(); fxBus.gain.value = 0.9; fxBus.connect(master);
    verb = ctx.createConvolver(); verb.buffer = impulse(2.6); verb.connect(themeBus);
    apply();
    return ctx;
  }
  function impulse(sec) {
    const sr = ctx.sampleRate, len = Math.floor(sr * sec), b = ctx.createBuffer(2, len, sr);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c); let lp = 0;
      for (let i = 0; i < len; i++) { lp = lp * 0.6 + (Math.random() * 2 - 1) * 0.4; d[i] = lp * Math.pow(1 - i / len, 3.2); }
    }
    return b;
  }
  function unlock() {
    if (!ensure()) return;
    if (ctx.state !== 'running') ctx.resume();
    if (!unlocked) {
      unlocked = true;
      const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0);
      if (wanted && !current) start(wanted);
    }
  }
  ['pointerdown', 'touchend', 'keydown', 'mousedown'].forEach((ev) => document.addEventListener(ev, unlock, true));
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else if (unlocked) ctx.resume();
  });
  window.addEventListener('pageshow', () => { if (ctx && unlocked) ctx.resume(); });

  // ---------- shared buffers ----------
  let noiseBuf = null;
  function noise() {
    if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    return noiseBuf;
  }
  const plucks = {};
  function pluckBuf(f, decay, bright) {
    const key = Math.round(f * 10) + ':' + decay + ':' + bright;
    if (plucks[key]) return plucks[key];
    const sr = ctx.sampleRate, len = Math.floor(sr * Math.min(3, 0.8 + 260 / f)), b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0);
    const P = Math.max(2, Math.round(sr / f)), ring = new Float32Array(P);
    let lp = 0;
    for (let i = 0; i < P; i++) { const r = Math.random() * 2 - 1; lp = lp * (1 - bright) + r * bright; ring[i] = lp; }
    let k = 0;
    for (let i = 0; i < len; i++) { const n = (k + 1) % P; d[i] = ring[k]; ring[k] = (ring[k] + ring[n]) * 0.5 * decay; k = n; }
    for (let i = 0; i < 64; i++) d[i] *= i / 64;
    return (plucks[key] = b);
  }

  // ---------- instruments: (t, freq, dur, vel, out) ----------
  function env(g, t, a, peak, d, rel) { // attack, hold to dur, release
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.setValueAtTime(peak, Math.max(t + a, t + d));
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(a, d) + rel);
    return t + Math.max(a, d) + rel + 0.05;
  }
  function osc(type, f, t, end, out, detune) {
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (detune) o.detune.value = detune;
    o.connect(out); o.start(t); o.stop(end); return o;
  }
  function burst(t, dur, vol, type, freq, q, out, rate) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise(); if (rate) s.playbackRate.value = rate;
    f.type = type; f.frequency.value = freq; f.Q.value = q || 0.7;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.02);
    return g;
  }
  const I = {
    pluck(t, f, d, v, out) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = pluckBuf(f, 0.996, 0.55); g.gain.value = v * 0.9; s.connect(g).connect(out); s.start(t); s.stop(t + s.buffer.duration); },
    harp(t, f, d, v, out) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = pluckBuf(f, 0.998, 0.35); g.gain.value = v * 0.85; s.connect(g).connect(out); s.start(t); s.stop(t + s.buffer.duration); },
    pizz(t, f, d, v, out) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = pluckBuf(f, 0.985, 0.4); g.gain.value = v; s.connect(g).connect(out); s.start(t); s.stop(t + Math.min(0.8, s.buffer.duration)); },
    marimba(t, f, d, v, out) {
      const g = ctx.createGain(), g2 = ctx.createGain(); g.connect(out); g2.connect(out);
      g.gain.setValueAtTime(v * 0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
      g2.gain.setValueAtTime(v * 0.12, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      osc('sine', f, t, t + 0.75, g); osc('sine', f * 3.93, t, t + 0.15, g2);
    },
    bell(t, f, d, v, out) {
      const g = ctx.createGain(), m = ctx.createOscillator(), mg = ctx.createGain(); g.connect(out);
      g.gain.setValueAtTime(v * 0.28, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
      m.frequency.value = f * 3.5; mg.gain.setValueAtTime(f * 1.6, t); mg.gain.exponentialRampToValueAtTime(f * 0.05, t + 1.2);
      m.connect(mg); const c = osc('sine', f, t, t + 2.3, g); mg.connect(c.frequency); m.start(t); m.stop(t + 2.3);
    },
    celesta(t, f, d, v, out) {
      const g = ctx.createGain(); g.connect(out);
      g.gain.setValueAtTime(v * 0.3, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
      osc('sine', f, t, t + 1.2, g); const g2 = ctx.createGain(); g2.gain.value = 0.25; g2.connect(g); osc('sine', f * 4, t, t + 0.3, g2);
    },
    pad(t, f, d, v, out, o) {
      const g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = (o && o.cut) || 1100; lp.Q.value = 0.4;
      lp.connect(g).connect(out);
      const end = env(g, t, (o && o.att) || 0.7, v * 0.09, d, (o && o.rel) || 1.4);
      osc('sawtooth', f, t, end, lp, -8); osc('sawtooth', f, t, end, lp, 8);
    },
    strings(t, f, d, v, out) {
      const g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800; lp.Q.value = 0.3;
      lp.connect(g).connect(out);
      const end = env(g, t, 0.35, v * 0.07, d, 0.6);
      const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 5.2; lg.gain.value = 6; l.connect(lg);
      [-10, 0, 9].forEach((dt) => { const o = osc('sawtooth', f, t, end, lp, dt); lg.connect(o.detune); });
      l.start(t); l.stop(end);
    },
    choir(t, f, d, v, out) {
      const g = ctx.createGain(); g.connect(out);
      const end = env(g, t, 1.0, v * 0.11, d, 1.6);
      const mix = ctx.createGain(); mix.gain.value = 1;
      [[750, 6], [1150, 7], [2600, 9]].forEach(([fr, q], i) => { const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = fr; b.Q.value = q; const bg = ctx.createGain(); bg.gain.value = [1, 0.6, 0.25][i]; mix.connect(b).connect(bg).connect(g); });
      [-12, 0, 11].forEach((dt) => osc('sawtooth', f, t, end, mix, dt));
    },
    brass(t, f, d, v, out) {
      const g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.2;
      lp.frequency.setValueAtTime(f * 1.2, t); lp.frequency.linearRampToValueAtTime(f * 5, t + 0.07); lp.frequency.setTargetAtTime(f * 3, t + 0.08, 0.2);
      lp.connect(g).connect(out);
      const end = env(g, t, 0.05, v * 0.1, d * 0.92, 0.18);
      osc('sawtooth', f, t, end, lp, -4); osc('sawtooth', f, t, end, lp, 5);
    },
    horn(t, f, d, v, out) { // softer, rounder brass for melodies
      const g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.7;
      lp.frequency.setValueAtTime(f * 1.5, t); lp.frequency.linearRampToValueAtTime(f * 3.2, t + 0.12);
      lp.connect(g).connect(out);
      const end = env(g, t, 0.09, v * 0.12, d * 0.95, 0.3);
      osc('sawtooth', f, t, end, lp, -3); osc('triangle', f, t, end, lp, 4);
    },
    flute(t, f, d, v, out, o) {
      const g = ctx.createGain(); g.connect(out);
      const end = env(g, t, 0.07, v * 0.16, d * 0.9, 0.18);
      const c = osc((o && o.wave) || 'triangle', f * ((o && o.bend) ? 0.97 : 1), t, end, g);
      if (o && o.bend) c.frequency.linearRampToValueAtTime(f, t + 0.12);
      const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 5; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.008, t + 0.4);
      l.connect(lg).connect(c.frequency); l.start(t); l.stop(end);
      const br = burst(t, Math.min(d, 0.25), v * ((o && o.breath) || 0.03), 'bandpass', f * 2, 2, out);
    },
    ney(t, f, d, v, out) { I.flute(t, f, d, v, out, { bend: true, breath: 0.08, wave: 'sine' }); },
    reed(t, f, d, v, out) { // aulos-ish: buzzy double reed
      const g = ctx.createGain(), bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * 2.5; bp.Q.value = 0.9;
      bp.connect(g).connect(out);
      const end = env(g, t, 0.05, v * 0.2, d * 0.9, 0.12);
      const c = osc('sawtooth', f, t, end, bp);
      const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 5.5; lg.gain.value = f * 0.006; l.connect(lg).connect(c.frequency); l.start(t); l.stop(end);
    },
    bass(t, f, d, v, out) {
      const g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500; lp.connect(g).connect(out);
      const end = env(g, t, 0.01, v * 0.3, d * 0.85, 0.12);
      osc('triangle', f, t, end, lp); osc('sine', f, t, end, lp);
    },
    synbass(t, f, d, v, out) {
      const g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 6;
      lp.frequency.setValueAtTime(f * 8, t); lp.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.2);
      lp.connect(g).connect(out);
      const end = env(g, t, 0.005, v * 0.18, d * 0.8, 0.08);
      osc('sawtooth', f, t, end, lp); osc('square', f / 2, t, end, lp);
    },
    arp(t, f, d, v, out) { // plucky synth for space
      const g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 4;
      lp.frequency.setValueAtTime(f * 6, t); lp.frequency.exponentialRampToValueAtTime(f * 1.2, t + 0.25);
      lp.connect(g).connect(out);
      g.gain.setValueAtTime(v * 0.1, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
      osc('square', f, t, t + 0.45, lp, -5); osc('sawtooth', f, t, t + 0.45, lp, 6);
    },
    drone(t, f, d, v, out) {
      const g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = f * 4; lp.connect(g).connect(out);
      const end = env(g, t, 2.0, v * 0.12, d, 2.0);
      osc('sawtooth', f, t, end, lp, -6); osc('sine', f, t, end, g); osc('sawtooth', f * 1.5, t, end, lp, 5);
    },
    // ----- drums (freq ignored unless tuned) -----
    kick(t, f, d, v, out) {
      const g = ctx.createGain(); g.connect(out); g.gain.setValueAtTime(v * 0.8, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      const o = osc('sine', 120, t, t + 0.4, g); o.frequency.exponentialRampToValueAtTime(42, t + 0.25);
    },
    snare(t, f, d, v, out) { burst(t, 0.18, v * 0.35, 'highpass', 1500, 0.7, out); const g = ctx.createGain(); g.connect(out); g.gain.setValueAtTime(v * 0.25, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1); osc('triangle', 200, t, t + 0.12, g); },
    hat(t, f, d, v, out) { burst(t, 0.05, v * 0.16, 'highpass', 7000, 0.7, out); },
    shaker(t, f, d, v, out) { burst(t, 0.07, v * 0.12, 'bandpass', 6000, 1.2, out); },
    clap(t, f, d, v, out) { [0, 0.012, 0.024].forEach((w) => burst(t + w, 0.09, v * 0.25, 'bandpass', 1400, 1.4, out)); },
    tamb(t, f, d, v, out) { burst(t, 0.16, v * 0.13, 'highpass', 8000, 0.5, out); burst(t, 0.05, v * 0.1, 'bandpass', 3500, 3, out); },
    sistrum(t, f, d, v, out) { [0, 0.035, 0.07, 0.11].forEach((w, i) => burst(t + w, 0.06, v * 0.1 * (1 - i * 0.2), 'bandpass', 5200 + i * 300, 6, out)); },
    tom(t, f, d, v, out) {
      const g = ctx.createGain(); g.connect(out); g.gain.setValueAtTime(v * 0.6, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
      const o = osc('sine', f * 1.6, t, t + 0.5, g); o.frequency.exponentialRampToValueAtTime(f, t + 0.12);
      burst(t, 0.06, v * 0.12, 'lowpass', 900, 0.7, out);
    },
    frame(t, f, d, v, out) { // frame drum / doumbek "dum"
      const g = ctx.createGain(); g.connect(out); g.gain.setValueAtTime(v * 0.55, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
      const o = osc('sine', 150, t, t + 0.45, g); o.frequency.exponentialRampToValueAtTime(85, t + 0.15);
      burst(t, 0.08, v * 0.15, 'bandpass', 500, 1, out);
    },
    tek(t, f, d, v, out) { burst(t, 0.06, v * 0.25, 'bandpass', 2800, 2.5, out); },
    taiko(t, f, d, v, out) {
      const g = ctx.createGain(); g.connect(out); g.gain.setValueAtTime(v * 0.9, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      const o = osc('sine', 95, t, t + 1, g); o.frequency.exponentialRampToValueAtTime(48, t + 0.35);
      burst(t, 0.25, v * 0.25, 'lowpass', 400, 0.7, out);
    },
    timpani(t, f, d, v, out) {
      const g = ctx.createGain(); g.connect(out); g.gain.setValueAtTime(v * 0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
      osc('sine', f, t, t + 1.5, g); const g2 = ctx.createGain(); g2.gain.value = 0.3; g2.connect(g); osc('sine', f * 1.5, t, t + 0.6, g2);
      burst(t, 0.1, v * 0.15, 'lowpass', 600, 0.7, out);
    },
    swell(t, f, d, v, out) { // cymbal swell over dur
      const s = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noise(); s.loop = true; hp.type = 'highpass'; hp.frequency.value = 5000;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v * 0.12, t + d); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.6);
      s.connect(hp).connect(g).connect(out); s.start(t); s.stop(t + d + 0.7);
    },
    drip(t, f, d, v, out) {
      const g = ctx.createGain(); g.connect(out); g.gain.setValueAtTime(v * 0.15, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
      const o = osc('sine', f, t, t + 0.3, g); o.frequency.exponentialRampToValueAtTime(f * 2.2, t + 0.06);
    }
  };

  // ---------- ambience beds (persist while a theme plays) ----------
  const AMB = {
    wind(out, v) { return bed(out, v, 'bandpass', 500, 0.8, 0.07, 300); },
    waves(out, v) { return bed(out, v, 'lowpass', 700, 0.4, 0.09, 0, true); },
    rumble(out, v) { return bed(out, v, 'lowpass', 140, 0.5, 0.05, 40); },
    hum(out, v) { // starship hum
      const g = ctx.createGain(); g.gain.value = v * 0.05; g.connect(out);
      const a = ctx.createOscillator(), b = ctx.createOscillator(); a.frequency.value = 55; b.frequency.value = 55.6; a.type = b.type = 'sawtooth';
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 180; a.connect(lp); b.connect(lp); lp.connect(g); a.start(); b.start();
      return () => { try { a.stop(); b.stop(); } catch (e) {} };
    }
  };
  function bed(out, v, type, freq, q, lfoRate, lfoDepth, ampLfo) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
    s.buffer = noise(); s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.value = v * (ampLfo ? 0.12 : 0.18);
    l.frequency.value = lfoRate;
    if (ampLfo) { lg.gain.value = v * 0.1; l.connect(lg).connect(g.gain); } else { lg.gain.value = lfoDepth; l.connect(lg).connect(f.frequency); }
    s.connect(f).connect(g).connect(out); s.start(); l.start();
    return () => { try { s.stop(); l.stop(); } catch (e) {} };
  }

  // ---------- theme builder (used by music-themes.js) ----------
  const NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function midi(n) {
    if (typeof n === 'number') return n;
    const m = /^([A-G])([#b]?)(-?\d)$/.exec(n); if (!m) return null;
    return 12 * (+m[3] + 1) + NAMES[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  }
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const QUAL = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], sus2: [0, 2, 7], sus4: [0, 5, 7], 5: [0, 7, 12], dim: [0, 3, 6], add9: [0, 4, 7, 14], madd9: [0, 3, 7, 14] };
  function chord(name) { // "F#m7/C#" -> {root (pitch class), tones [semitones], bass pc}
    const [main, slash] = name.split('/');
    const m = /^([A-G][#b]?)(.*)$/.exec(main);
    const pc = (s) => (NAMES[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0) + 12) % 12;
    const root = pc(m[1]);
    return { root, tones: QUAL[m[2]] || QUAL[''], bass: slash ? pc(slash) : root };
  }
  function Builder(bpm, beatsPerBar, stepsPerBeat) {
    this.bpm = bpm; this.spb = stepsPerBeat || 4; this.bar = (beatsPerBar || 4) * this.spb;
    this.pos = 0; this.events = []; this.tracks = {}; this.transpose = 0; this.ambs = [];
  }
  Builder.prototype = {
    track(name, inst, vol, opts) { this.tracks[name] = Object.assign({ inst, vol: vol == null ? 1 : vol, pan: 0, send: 0.25 }, opts || {}); return this; },
    amb(kind, vol) { this.ambs.push([kind, vol]); return this; },
    add(track, step, note, len, vel, prob) { this.events.push({ track, step: this.pos + step, m: note == null ? null : midi(note) + this.transpose, len, vel: vel == null ? 1 : vel, prob }); },
    section(bars, fn) { fn.call(this, this); this.pos += bars * this.bar; return this; },
    // "E5:2 G5:2 r:1 ..." lengths in `unit` steps (default 2 = eighth note)
    mel(track, str, unit, opts) {
      unit = unit || 2; opts = opts || {}; let s = opts.at || 0;
      str.trim().split(/\s+/).forEach((tok) => {
        const [n, l] = tok.split(':'); const len = (l ? parseFloat(l) : 1) * unit;
        if (n !== 'r' && n !== '-') { let vel = opts.vel || 0.9; if (n.endsWith('!')) vel = 1; this.add(track, s, n.replace('!', ''), len, vel * (0.92 + Math.random() * 0.08), opts.prob); }
        s += len;
      });
      return s;
    },
    // "C:4 G/B:4" lengths in beats. voice: {oct, spread} -> plays chord tones, held
    chords(track, str, opts) {
      opts = opts || {}; let s = 0; const oct = opts.oct == null ? 4 : opts.oct;
      str.trim().split(/\s+/).forEach((tok) => {
        const [n, l] = tok.split(':'); const len = (l ? parseFloat(l) : 4) * this.spb;
        if (n !== 'r') { const c = chord(n); let base = 12 * (oct + 1) + c.root; if (c.root > 6) base -= 12;
          c.tones.forEach((iv) => this.add(track, s, base + iv, len, opts.vel || 0.8)); }
        s += len;
      });
      return this;
    },
    // bass line from chords: rhythm string of 16ths repeated over the chord ('x' root, 'f' fifth, 'o' octave)
    bass(track, str, rhythm, opts) {
      opts = opts || {}; let s = 0; const oct = opts.oct == null ? 2 : opts.oct;
      str.trim().split(/\s+/).forEach((tok) => {
        const [n, l] = tok.split(':'); const len = (l ? parseFloat(l) : 4) * this.spb;
        if (n !== 'r') { const c = chord(n); const root = 12 * (oct + 1) + c.bass;
          for (let i = 0; i < len; i++) { const ch = rhythm[i % rhythm.length]; if (ch === '.' || ch === '-') continue;
            const lc = ch.toLowerCase(); const iv = lc === 'f' ? 7 : lc === 'o' ? 12 : lc === 'm' ? c.tones[1] : 0; this.add(track, s + i, root + iv, opts.len || 2, ch === 'X' ? 1 : 0.85, opts.prob); } }
        s += len;
      });
      return this;
    },
    // arpeggio over chords: pattern of chord-tone indices (number), '.' rest, '+n' up an octave
    arp(track, str, pattern, opts) {
      opts = opts || {}; let s = 0; const oct = opts.oct == null ? 4 : opts.oct, every = opts.every || 1;
      str.trim().split(/\s+/).forEach((tok) => {
        const [n, l] = tok.split(':'); const len = (l ? parseFloat(l) : 4) * this.spb;
        if (n !== 'r') { const c = chord(n); let base = 12 * (oct + 1) + c.root; if (c.root > 6) base -= 12;
          for (let i = 0, k = 0; i < len; i += every, k++) { const p = pattern[k % pattern.length]; if (p === '.') continue;
            const idx = parseInt(p, 10), up = Math.floor(idx / c.tones.length) * 12 + c.tones[idx % c.tones.length];
            this.add(track, s + i, base + up, opts.len || every * 2, opts.vel || 0.75, opts.prob); } }
        s += len;
      });
      return this;
    },
    // chord hits on a rhythm string of 16ths ('x' hit, 'o' soft)
    stabs(track, str, rhythm, opts) {
      opts = opts || {}; let s = 0; const oct = opts.oct == null ? 4 : opts.oct;
      str.trim().split(/\s+/).forEach((tok) => {
        const [n, l] = tok.split(':'); const len = (l ? parseFloat(l) : 4) * this.spb;
        if (n !== 'r') { const c = chord(n); let base = 12 * (oct + 1) + c.root; if (c.root > 6) base -= 12;
          for (let i = 0; i < len; i++) { const ch = rhythm[i % rhythm.length]; if (ch === '.') continue;
            c.tones.forEach((iv) => this.add(track, s + i, base + iv, opts.len || 2, ch === 'x' ? 0.9 : 0.55)); } }
        s += len;
      });
      return this;
    },
    // drum pattern per bar: 'x' hit, 'o' soft, '.' rest; repeats for `bars`
    beat(track, pattern, bars, note, prob) {
      for (let b = 0; b < bars; b++) for (let i = 0; i < pattern.length; i++) {
        const ch = pattern[i]; if (ch === '.') continue;
        this.add(track, b * pattern.length + i, note || 60, 1, ch === 'x' ? 1 : ch === 'X' ? 1.25 : 0.55, prob);
      }
      return this;
    },
    build() { return { bpm: this.bpm, spb: this.spb, bar: this.bar, len: this.pos, events: this.events, tracks: this.tracks, ambs: this.ambs }; }
  };

  // ---------- player ----------
  function start(name) {
    const def = THEMES[name];
    if (!def || !ctx) return;
    const th = typeof def === 'function' ? (THEMES[name] = def(Builder)) : def;
    const out = ctx.createGain(); out.gain.setValueAtTime(0.0001, ctx.currentTime); out.gain.exponentialRampToValueAtTime(th.gain || 1, ctx.currentTime + (th.fadeIn || 1.2));
    out.connect(themeBus);
    const tracks = {};
    Object.keys(th.tracks).forEach((k) => {
      const tr = th.tracks[k], g = ctx.createGain(); g.gain.value = tr.vol;
      let node = g;
      if (ctx.createStereoPanner && tr.pan) { const p = ctx.createStereoPanner(); p.pan.value = tr.pan; g.connect(p); node = p; }
      node.connect(out);
      if (tr.send) { const sg = ctx.createGain(); sg.gain.value = tr.send; node.connect(sg); sg.connect(verb); tracks[k] = { tr, g, sg }; }
      else tracks[k] = { tr, g };
    });
    const byStep = new Map();
    th.events.forEach((e) => { if (!byStep.has(e.step)) byStep.set(e.step, []); byStep.get(e.step).push(e); });
    const stops = th.ambs.map(([kind, v]) => AMB[kind] && AMB[kind](out, v)).filter(Boolean);
    current = { name, th, out, tracks, byStep, step: 0, next: ctx.currentTime + 0.12, pass: 0, stops };
    if (!timer) timer = setInterval(tick, 40);
  }
  function stopTheme(p, fade) {
    const t = ctx.currentTime;
    p.out.gain.cancelScheduledValues(t); p.out.gain.setValueAtTime(Math.max(0.0001, p.out.gain.value), t);
    p.out.gain.exponentialRampToValueAtTime(0.0001, t + (fade || 1.2));
    p.dead = true;
    setTimeout(() => { p.stops.forEach((s) => s()); try { p.out.disconnect(); } catch (e) {} }, (fade || 1.2) * 1000 + 3000);
  }
  function tick() {
    const p = current; if (!p || !ctx || ctx.state !== 'running') return;
    if (p.next < ctx.currentTime - 1) p.next = ctx.currentTime + 0.05; // after a stall, don't machine-gun
    scheduleUntil(p, ctx.currentTime + 0.3);
  }
  function scheduleUntil(p, until) {
    const stepDur = 60 / p.th.bpm / p.th.spb;
    while (p.next < until) {
      const evs = p.byStep.get(p.step);
      if (evs) for (const e of evs) {
        if (e.prob != null && Math.random() > e.prob) continue;
        const t = p.tracks[e.track]; if (!t) continue;
        const inst = I[t.tr.inst]; if (!inst) continue;
        const sw = (p.th.swing && p.step % 2 === 1) ? stepDur * p.th.swing : 0;
        try { inst(p.next + sw, e.m == null ? 440 : hz(e.m), e.len * stepDur, e.vel, t.g, t.tr); } catch (err) {}
      }
      if (intens > 0) try { layer(p, p.next, p.step, stepDur); } catch (err) {}
      p.next += stepDur; p.step++;
      if (p.step >= p.th.len) { p.step = 0; p.pass++; }
    }
  }

  // ---------- adaptive layer: extra drums when the action heats up (intensity 1 or 2) ----------
  const KITS = { // [big drum, mid drum, shimmer]
    jedi: ['taiko', 'timpani', 'hat'], greece: ['frame', 'tek', 'tamb'], egypt: ['frame', 'tek', 'sistrum'],
    rome: ['taiko', 'snare', 'hat'], hub: ['kick', 'clap', 'shaker']
  };
  function kitFor(name) { return KITS[String(name).split('_')[0]] || ['kick', 'snare', 'hat']; }
  function layer(p, t, step, stepDur) {
    if (!p.layer) { p.layer = ctx.createGain(); p.layer.gain.value = 0.55; p.layer.connect(p.out); }
    const th = p.th, spb = th.spb || 4, bar = th.bar || spb * 4, k = kitFor(p.name), L = p.layer;
    const inBar = step % bar, beat = inBar % spb === 0, half = spb >= 2 && inBar % spb === spb / 2;
    const fill = intens >= 2 && Math.floor(step / bar) % 4 === 3 && inBar >= bar - spb;
    if (fill) { I.tom(t, 110 + (inBar % spb) * 25, stepDur, 0.55, L); return; }
    if (inBar === 0) I[k[0]](t, 70, stepDur, intens >= 2 ? 0.95 : 0.75, L);
    else if (inBar === bar / 2) I[k[1]](t, 98, stepDur, 0.6, L);
    else if (intens >= 2 && beat) I[k[0]](t, 70, stepDur, 0.5, L);
    if (intens >= 2 && half) I[k[2]](t, 0, stepDur, 0.7, L);
  }
  // ---------- stingers: short musical flourishes over the music (music ducks under them) ----------
  const STINGS = {
    jedi: { inst: 'horn', drum: 'timpani', win: ['D4', 'A4', 'D5', 'F#5', 'A5'], lose: ['A4', 'F4', 'D4', 'C#4'], star: ['A5', 'D6'], reveal: ['D4', 'A4', 'E5'], danger: ['D3', 'Eb3', 'D3', 'Eb3'] },
    greece: { inst: 'harp', drum: 'frame', win: ['D4', 'F#4', 'A4', 'D5', 'F#5', 'A5'], lose: ['A4', 'G4', 'E4', 'D4'], star: ['A5', 'D6', 'F#6'], reveal: ['D5', 'E5', 'A5'], danger: ['D3', 'Eb3', 'D3', 'Eb3'] },
    egypt: { inst: 'harp', drum: 'frame', win: ['D4', 'Eb4', 'F#4', 'A4', 'D5', 'F#5'], lose: ['A4', 'G4', 'F#4', 'Eb4'], star: ['A5', 'D6', 'F#6'], reveal: ['D5', 'Eb5', 'A5'], danger: ['D3', 'Eb3', 'D3', 'Eb3'] },
    rome: { inst: 'brass', drum: 'snare', win: ['G4', 'C5', 'E5', 'G5', 'C6'], lose: ['G4', 'F4', 'D4', 'B3'], star: ['G5', 'C6'], reveal: ['C5', 'G5', 'C6'], danger: ['C3', 'Db3', 'C3', 'Db3'] },
    hub: { inst: 'celesta', drum: 'clap', win: ['C5', 'E5', 'G5', 'C6', 'E6'], lose: ['G5', 'E5', 'C5', 'B4'], star: ['G6', 'C7'], reveal: ['C6', 'G6', 'C7'], danger: ['C4', 'Db4', 'C4', 'Db4'] }
  };
  function sting(kind, style) {
    if (!ensure() || !prefs().sound) return;
    style = style || (current ? String(current.name).split('_')[0] : 'hub');
    const S = STINGS[style] || STINGS.hub, notes = S[kind]; if (!notes) return;
    const t = ctx.currentTime + 0.03, gap = kind === 'lose' ? 0.22 : kind === 'danger' ? 0.32 : 0.11;
    const len = notes.length * gap + (kind === 'win' ? 0.9 : 0.5);
    notes.forEach((n, i) => {
      const last = i === notes.length - 1, d = last ? (kind === 'win' ? 1.1 : 0.6) : gap * 1.4;
      const v = kind === 'danger' ? 0.8 : 0.85;
      I[kind === 'danger' ? 'strings' : S.inst](t + i * gap, hz(midi(n)), d, v, fxBus);
      if (kind === 'win' && last) { I[S.inst](t + i * gap, hz(midi(n) - 12), d, 0.6, fxBus); I[S.inst](t + i * gap, hz(midi(n) - 5), d, 0.5, fxBus); }
    });
    if (kind === 'win') { I[S.drum](t, 98, 0.2, 0.8, fxBus); I[S.drum](t + (notes.length - 1) * gap, 98, 0.2, 1, fxBus); I.swell(t, 0, (notes.length - 1) * gap, 0.8, fxBus); }
    if (kind === 'danger') I.timpani(t, 73, 1, 0.8, fxBus);
    if (kind === 'lose') I[S.drum](t + (notes.length - 1) * gap, 80, 0.2, 0.5, fxBus);
    // duck the score under it, then bring it back
    const now = ctx.currentTime; stingUntil = Math.max(stingUntil, now + len);
    themeBus.gain.cancelScheduledValues(now); themeBus.gain.setTargetAtTime(0.3, now, 0.05);
    themeBus.gain.setTargetAtTime(1, stingUntil, 0.4);
  }

  // ---------- public API ----------
  window.AviAudio = {
    ctx() { return ensure(); },
    fx() { ensure(); return fxBus; },
    unlock,
    settings: prefs,
    apply,
    soundOn() { return prefs().sound; },
    theme(name, def) { THEMES[name] = def; },
    has(name) { return !!THEMES[name]; },
    Builder, instruments: I, midi, hz,
    // play one note on a named instrument through the effects bus (for little stingers)
    note(inst, n, dur, vel, when) { if (!ensure() || !prefs().sound) return; const t = ctx.currentTime + (when || 0); I[inst](t, hz(midi(n)), dur || 0.3, vel || 0.8, fxBus); },
    noiseHit(type, freq, dur, vol, when) { if (!ensure() || !prefs().sound) return; burst(ctx.currentTime + (when || 0), dur, vol, type, freq, 1, fxBus); },
    music(name, opts) {
      wanted = name || null;
      ensure();
      if (current && current.name === name && !current.dead) return;
      if (current) { stopTheme(current, (opts && opts.fade) || 1.2); current = null; }
      if (name && prefs().music && unlocked) start(name);
    },
    playing() { return current ? current.name : null; },
    // dev helper: render a theme to an AudioBuffer (for previews and level checks)
    async renderOffline(name, secs) {
      ensure();
      const saved = [ctx, master, musicBus, fxBus, verb, current, noiseBuf, unlocked];
      const O = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      ctx = new O(2, Math.floor(44100 * secs), 44100); noiseBuf = null; Object.keys(plucks).forEach((k) => delete plucks[k]);
      master = ctx.createDynamicsCompressor(); master.threshold.value = -14; master.knee.value = 12; master.ratio.value = 3; master.connect(ctx.destination);
      musicBus = ctx.createGain(); musicBus.gain.value = 0.6 * 0.55; musicBus.connect(master);
      fxBus = ctx.createGain(); verb = ctx.createConvolver(); verb.buffer = impulse(2.6); verb.connect(musicBus);
      const savedTB = themeBus; themeBus = musicBus;
      current = null; start(name); const p = current; p.next = 0.05; scheduleUntil(p, secs);
      const buf = await ctx.startRendering();
      Object.keys(plucks).forEach((k) => delete plucks[k]);
      [ctx, master, musicBus, fxBus, verb, current, noiseBuf, unlocked] = saved; themeBus = savedTB;
      return buf;
    },
    talking(on) { const v = on ? 0.35 : 1; if (v !== talk) { talk = v; apply(); } }, // music dips while a character speaks (voice.js)
    duck(level) { duckLevel = level == null ? 1 : level; apply(); },
    // adaptive score: 0 calm, 1 adds a big drum on the downbeats, 2 full drive (drums on every beat, shimmer, fills)
    intensity(n) { intens = Math.max(0, Math.min(2, n | 0)); },
    getIntensity() { return intens; },
    // muffle the music (pause screens, underwater, dreams); true / false or a cutoff in Hz
    muffle(on) { if (!ensure()) return; const f = on === true ? 650 : typeof on === 'number' ? on : 20000; muffleF.frequency.setTargetAtTime(f, ctx.currentTime, 0.25); },
    // short musical flourish in the current game's style: 'win' | 'lose' | 'star' | 'reveal' | 'danger'
    sting,
    // for sfx-kit.js (shared helpers, not for games)
    _k: { noise: () => noise(), burst: (...a) => burst(...a), env: (...a) => env(...a), osc: (...a) => osc(...a) }
  };
  // other tabs/pages (the hub's parent mode) can change settings: re-read them when we come back
  window.addEventListener('storage', () => apply());
  window.addEventListener('focus', () => apply());
  // load the sound-effects library (sfx-kit.js sits next to this file)
  try {
    const me = document.currentScript, src = me && me.src.replace(/audio\.js(\?.*)?$/, 'sfx-kit.js');
    if (src && src !== me.src) {
      if (document.readyState === 'loading') document.write('<script src="' + src + '"><\/script>');
      else { const s = document.createElement('script'); s.src = src; document.head.appendChild(s); }
    }
  } catch (e) {}
})();
