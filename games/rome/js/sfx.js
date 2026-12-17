// Sound for Circus Maximus, made with WebAudio so the game has sound before real audio files exist.
// Race sounds (hooves, wheels, crowd, horn), silly sounds (chicken, goat, whinny) and two simple music loops.
let ctx = null, master = null, musicBus = null, fxBus = null;
function muted() { try { return window.Hub && Hub.settings && Hub.settings().sound === false; } catch (e) { return false; } }
export function ac() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
    ctx = window.AviAudio ? AviAudio.ctx() : new C(); master = ctx.createGain(); master.connect(window.AviAudio ? AviAudio.fx() : ctx.destination); // shared context + parent-mode volume
    musicBus = ctx.createGain(); musicBus.gain.value = 0.35; musicBus.connect(master);
    fxBus = ctx.createGain(); fxBus.gain.value = 0.9; fxBus.connect(master);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
export function setVolumes(music, fx) { if (!ac()) return; musicBus.gain.value = music; fxBus.gain.value = fx; }
let noiseBuf = null;
function noise() {
  if (!noiseBuf) { const a = ac(); noiseBuf = a.createBuffer(1, a.sampleRate * 2, a.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  return noiseBuf;
}
function tone(freq, dur = 0.18, type = 'sine', vol = 0.18, when = 0, bus) {
  const a = ac(); if (!a || muted()) return;
  const t = a.currentTime + when, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(bus || fxBus); o.start(t); o.stop(t + dur + 0.05);
}
function sweep(f1, f2, dur = 0.3, type = 'sawtooth', vol = 0.12, when = 0) {
  const a = ac(); if (!a || muted()) return;
  const t = a.currentTime + when, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(fxBus); o.start(t); o.stop(t + dur + 0.05);
}
function thump(freq = 90, vol = 0.3, when = 0, dur = 0.09, bus) {
  const a = ac(); if (!a || muted()) return;
  const t = a.currentTime + when, src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  src.buffer = noise(); f.type = 'lowpass'; f.frequency.value = freq * 6;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(bus || fxBus); src.start(t, Math.random()); src.stop(t + dur + 0.02);
}
export const sfx = {
  tap: () => tone(660, 0.07, 'triangle', 0.12),
  good: () => { tone(660, 0.12, 'triangle'); tone(990, 0.16, 'triangle', 0.15, 0.08); },
  bad: () => tone(170, 0.22, 'square', 0.08),
  coin: () => { tone(1320, 0.08, 'square', 0.07); tone(1760, 0.14, 'square', 0.07, 0.07); },
  wreath: () => { tone(880, 0.1, 'triangle', 0.14); tone(1320, 0.18, 'triangle', 0.14, 0.07); },
  gate: () => { tone(740, 0.1, 'triangle', 0.13); tone(1110, 0.14, 'triangle', 0.12, 0.06); },
  miss: () => tone(220, 0.16, 'triangle', 0.08),
  bump: () => { thump(120, 0.45, 0, 0.14); tone(140, 0.1, 'square', 0.05); },
  scrape: () => { const a = ac(); if (!a || muted()) return; const t = a.currentTime, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = noise(); f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 2; g.gain.setValueAtTime(0.16, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35); s.connect(f).connect(g).connect(fxBus); s.start(t, Math.random()); s.stop(t + 0.4); },
  horn: () => { [0, 0.18, 0.36].forEach((w, i) => { tone([392, 494, 587][i], 0.5, 'sawtooth', 0.07, w); tone([196, 247, 294][i], 0.5, 'sawtooth', 0.05, w); }); tone(784, 0.9, 'sawtooth', 0.08, 0.6); tone(392, 0.9, 'sawtooth', 0.06, 0.6); },
  gate_open: () => { thump(60, 0.5, 0, 0.2); thump(80, 0.4, 0.05, 0.2); },
  hyah: () => { sweep(500, 320, 0.18, 'sawtooth', 0.06); sweep(900, 500, 0.12, 'triangle', 0.05); },
  whinny: () => { const a = ac(); if (!a || muted()) return; const t = a.currentTime, o = a.createOscillator(), l = a.createOscillator(), lg = a.createGain(), g = a.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(700, t); o.frequency.exponentialRampToValueAtTime(380, t + 0.8); l.frequency.value = 14; lg.gain.value = 60; l.connect(lg).connect(o.frequency); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.07, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.85); o.connect(g).connect(fxBus); o.start(t); l.start(t); o.stop(t + 0.9); l.stop(t + 0.9); },
  chicken: () => { [0, 0.09, 0.16].forEach((w, i) => sweep(900 + i * 200, 1400, 0.07, 'square', 0.05, w)); sweep(700, 1600, 0.25, 'square', 0.05, 0.28); },
  goat: () => { const a = ac(); if (!a || muted()) return; const t = a.currentTime, o = a.createOscillator(), l = a.createOscillator(), lg = a.createGain(), g = a.createGain(); o.type = 'sawtooth'; o.frequency.value = 330; l.frequency.value = 22; lg.gain.value = 40; l.connect(lg).connect(o.frequency); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7); o.connect(g).connect(fxBus); o.start(t); l.start(t); o.stop(t + 0.75); l.stop(t + 0.75); },
  clunk: () => { thump(200, 0.3, 0, 0.1); tone(330, 0.15, 'triangle', 0.08, 0.02); },
  burst: () => { sweep(200, 900, 0.5, 'sawtooth', 0.08); tone(1200, 0.3, 'triangle', 0.08, 0.3); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.25, 'triangle', 0.16, i * 0.12)),
  lose: () => [392, 330, 262].forEach((f, i) => tone(f, 0.3, 'triangle', 0.13, i * 0.17)),
  star: () => { tone(988, 0.12, 'triangle', 0.14); tone(1319, 0.2, 'triangle', 0.14, 0.09); },
  splash: () => { thump(400, 0.15, 0, 0.25); }
};

// ---------- richer versions from the shared effects kit (../../sfx-kit.js), used when it's loaded ----------
const kit = (name, o) => { if (window.AviAudio && AviAudio.sfx && !muted()) { AviAudio.sfx(name, o); return true; } return false; };
const sting = (k) => { if (window.AviAudio && AviAudio.sting && !muted()) { AviAudio.sting(k, 'rome'); return true; } return false; };
const RICH = {
  horn: () => kit('cornu'),
  gate_open: () => kit('clank') && kit('thud', { when: 0.05 }) && kit('creak', { when: 0.1 }),
  bump: () => kit('thud', { vol: 0.8 }) && kit('crunch', { vol: 0.6 }) && kit('creak', { when: 0.05 }),
  scrape: () => { RICH_BASE.scrape(); return kit('creak'); },
  whinny: () => kit('neigh'),
  chicken: () => kit('chicken'),
  goat: () => kit('baa', { vol: 1.2 }),
  splash: () => kit('splash', { size: 0.9 }),
  coin: () => kit('coin'),
  wreath: () => kit('twinkle'),
  burst: () => kit('crash') && kit('gasp', { when: 0.1 }),
  clunk: () => kit('clank', { vol: 0.8 }),
  win: () => sting('win') && kit('cheer', { when: 0.2 }),
  lose: () => sting('lose') && kit('aww', { when: 0.1, vol: 0.8 }),
  star: () => sting('star')
};
const RICH_BASE = Object.assign({}, sfx);
Object.keys(RICH).forEach((k) => { sfx[k] = () => { if (muted()) return; if (!RICH[k]()) RICH_BASE[k](); }; });

// ---------- continuous race sounds ----------
let loops = null;
export function startRaceLoops() {
  const a = ac(); if (!a || loops) return;
  // crowd: filtered noise
  const crowdSrc = a.createBufferSource(); crowdSrc.buffer = noise(); crowdSrc.loop = true;
  const cf = a.createBiquadFilter(); cf.type = 'bandpass'; cf.frequency.value = 900; cf.Q.value = 0.6;
  const cg = a.createGain(); cg.gain.value = 0.0001;
  crowdSrc.connect(cf).connect(cg).connect(fxBus); crowdSrc.start();
  // wheels: low rumble
  const wSrc = a.createBufferSource(); wSrc.buffer = noise(); wSrc.loop = true;
  const wf = a.createBiquadFilter(); wf.type = 'lowpass'; wf.frequency.value = 160;
  const wg = a.createGain(); wg.gain.value = 0.0001;
  wSrc.connect(wf).connect(wg).connect(fxBus); wSrc.start();
  loops = { crowdSrc, cg, wSrc, wg, wf, hoofT: 0, swell: 0 };
}
export function stopRaceLoops() {
  if (window.AviAudio && AviAudio.intensity) AviAudio.intensity(0);
  if (!loops) return;
  try { loops.crowdSrc.stop(); loops.wSrc.stop(); } catch (e) {}
  loops = null;
}
// call every frame: speed (m/s), gallop phase rate, crowd excitement 0..1
export function raceLoops(dt, speed, excite) {
  if (!loops || !ctx) return;
  const m = muted() ? 0 : 1;
  loops.swell = Math.max(0, loops.swell - dt * 0.5);
  if (window.AviAudio && AviAudio.intensity) { const h = excite > 0.75 ? 2 : 1; if (h !== loops.heat) { loops.heat = h; AviAudio.intensity(h); } }
  loops.cg.gain.setTargetAtTime(m * (0.05 + 0.1 * excite + 0.12 * loops.swell), ctx.currentTime, 0.2);
  loops.wg.gain.setTargetAtTime(m * Math.min(0.25, speed / 70), ctx.currentTime, 0.1);
  loops.wf.frequency.setTargetAtTime(120 + speed * 6, ctx.currentTime, 0.1);
  // hooves: four beats per stride, stride rate grows with speed
  if (speed > 1) {
    loops.hoofT -= dt;
    if (loops.hoofT <= 0) {
      const stride = 0.62 - Math.min(0.3, speed * 0.012);
      const hv = 0.35 + Math.min(0.4, speed / 50);
      [0, 0.07, 0.19, 0.26].forEach((w) => { if (!kit('clop', { when: w, vol: hv, pitch: 0.8 + Math.random() * 0.3 })) thump(70 + Math.random() * 20, 0.16 + Math.min(0.12, speed / 160), w, 0.06); });
      if (Math.random() < 0.08) kit('creak', { vol: 0.5 }); // the chariot rattles
      if (excite > 0.6 && Math.random() < 0.12) kit('applause', { n: 10, vol: 0.6 });
      loops.hoofT = stride;
    }
  }
}
export function crowdSwell(k = 1) { if (loops) loops.swell = Math.min(1.5, loops.swell + k); if (k >= 1) kit('cheer', { size: k >= 1.5 ? 1.4 : 0.8, vol: 0.7 }); }

// ---------- music: playful stable loop, epic race loop (decision R43) ----------
let music = null;
export function playMusic(kind) {
  if (window.AviAudio && AviAudio.ambience) AviAudio.ambience(kind === 'stable' ? ['stable', 'meadow'] : ['crowd'], { vol: kind === 'stable' ? 0.7 : 0.9 });
  if (window.AviAudio && AviAudio.has('rome_' + kind)) { if (music) { clearInterval(music.id); music = null; } AviAudio.music('rome_' + kind); return; } // richer score in ../../music-themes.js
  const a = ac(); if (!a) return;
  if (music && music.kind === kind) return;
  stopMusic();
  const tempo = kind === 'race' ? 132 : 96, beat = 60 / tempo;
  const scale = kind === 'race' ? [196, 220, 233, 262, 294, 311, 349, 392] : [262, 294, 330, 392, 440, 523, 587, 659];
  const melody = kind === 'race' ? [0, 2, 4, 2, 5, 4, 2, 0, 3, 4, 5, 7, 6, 4, 2, 4] : [0, 2, 4, 5, 4, 2, 3, 1, 2, 4, 5, 7, 5, 4, 2, 0];
  const bass = kind === 'race' ? [0, 0, 3, 3, 4, 4, 0, 0] : [0, 3, 4, 3];
  let step = 0, next = a.currentTime + 0.1;
  const id = setInterval(() => {
    if (muted()) { next = a.currentTime + 0.1; return; }
    while (next < a.currentTime + 0.25) {
      const w = next - a.currentTime;
      const n = melody[step % melody.length];
      if (kind === 'race') {
        if (step % 2 === 0) tone(scale[n] * 2, beat * 0.9, 'sawtooth', 0.035, w, musicBus);
        thump(60, step % 4 === 0 ? 0.35 : 0.18, w, 0.12, musicBus);
        if (step % 4 === 2) thump(300, 0.12, w, 0.08, musicBus);
        if (step % 4 === 0) tone(scale[bass[(step / 4 | 0) % bass.length]] / 2, beat * 3.6, 'triangle', 0.08, w, musicBus);
      } else {
        // lyre-like plucks
        if (step % 2 === 0 || Math.random() < 0.3) tone(scale[n], beat * 1.6, 'triangle', 0.06, w, musicBus);
        if (step % 8 === 0) tone(scale[bass[(step / 8 | 0) % bass.length]] / 2, beat * 7, 'sine', 0.07, w, musicBus);
        if (step % 4 === 2) thump(500, 0.04, w, 0.05, musicBus);
      }
      step++; next += beat / 2;
    }
  }, 80);
  music = { kind, id };
}
export function stopMusic() { if (music) { clearInterval(music.id); music = null; } if (window.AviAudio) AviAudio.music(null); }
