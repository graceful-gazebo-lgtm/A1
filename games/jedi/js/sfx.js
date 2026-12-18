// Tiny sound effects made with WebAudio, so the game has sound before real audio files exist.
let ctx = null;
function ac() {
  if (!ctx && window.AviAudio) ctx = AviAudio.ctx(); // shared context + parent-mode volume
  if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function out(a) { return window.AviAudio ? AviAudio.fx() : a.destination; }
function muted() { try { return Hub.settings && Hub.settings().sound === false; } catch (e) { return false; } }

export function tone(freq, dur = 0.18, type = 'sine', vol = 0.18, when = 0) {
  const a = ac(); if (!a || muted()) return;
  const t = a.currentTime + when;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out(a)); o.start(t); o.stop(t + dur + 0.05);
}
export function sweep(f1, f2, dur = 0.3, type = 'sawtooth', vol = 0.12) {
  const a = ac(); if (!a || muted()) return;
  const t = a.currentTime, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out(a)); o.start(t); o.stop(t + dur + 0.05);
}
// Richer synthesized effects from ../../sfx-kit.js (lightsabers, blasters, ships, droids).
// The trial on screen decides what a generic call sounds like: in a duel, sfx.block() is a saber clash
// and sfx.whoosh() a saber swing; in the convoy battle sfx.good() is a blaster shot and an explosion.
// So the mini-game files keep calling sfx.good()/bad()/block() and still get the right sound.
const kit = (name, o) => { if (window.AviAudio && AviAudio.sfx && !muted()) { AviAudio.sfx(name, o); return true; } return false; };
let sceneAt = 0, sceneName = '';
function scene() {
  const now = performance.now();
  if (now - sceneAt > 300) {
    sceneAt = now;
    const mg = document.getElementById('minigame'), h = mg && !mg.hidden && mg.querySelector('.mg-head h2');
    const t = h ? h.textContent : '';
    sceneName = /duel/i.test(t) ? 'duel' : /deflect|drills/i.test(t) ? 'deflect' : /convoy|sentinel|starship|tractor|hyperspace/i.test(t) ? 'space'
      : /chase/i.test(t) ? 'chase' : /scrap/i.test(t) ? 'scrap' : /calm|focus the fire|mirror|bridge|gate|blocks/i.test(t) ? 'force' : '';
  }
  return sceneName;
}
const basic = {
  tap: () => tone(660, 0.08, 'triangle', 0.12),
  good: () => { tone(660, 0.12, 'triangle'); tone(990, 0.16, 'triangle', 0.15, 0.08); },
  bad: () => tone(160, 0.25, 'square', 0.1),
  zap: () => sweep(1400, 300, 0.18, 'square', 0.06),
  block: () => { sweep(300, 900, 0.12, 'sawtooth', 0.1); tone(1200, 0.08, 'triangle', 0.08); },
  whoosh: () => sweep(200, 60, 0.35, 'sawtooth', 0.08),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.16, i * 0.11)),
  lose: () => [392, 330, 262].forEach((f, i) => tone(f, 0.28, 'triangle', 0.14, i * 0.16)),
  chirp: () => { tone(1500, 0.06, 'sine', 0.12); tone(1900, 0.08, 'sine', 0.12, 0.07); },
  beep: () => { tone(880, 0.07, 'square', 0.06); tone(440, 0.09, 'square', 0.06, 0.08); },
  ignite: () => { sweep(80, 220, 0.6, 'sawtooth', 0.14); tone(110, 1.2, 'sawtooth', 0.05, 0.4); }
};
const rich = {
  good() {
    const s = scene();
    if (s === 'duel') { kit('saber_swing', { pitch: 1.1 }); kit('saber_hit', { when: 0.08 }); return true; }
    if (s === 'space') { kit('blaster', { pitch: 0.9 }); kit('explosion', { size: 0.7, when: 0.12, vol: 0.8 }); return true; }
    if (s === 'scrap') { kit('scrap', { vol: 0.7 }); kit('good', { vol: 0.6 }); return true; }
    if (s === 'chase') { kit('coin'); return true; }
    return kit('good');
  },
  bad() {
    const s = scene();
    if (s === 'duel') { kit('saber_hit', { pitch: 0.8 }); kit('thud', { when: 0.05, vol: 0.6 }); kit('bad', { vol: 0.5, when: 0.1 }); return true; }
    if (s === 'deflect') { kit('blaster', { pitch: 0.7 }); kit('thud', { when: 0.06, vol: 0.6 }); return true; }
    if (s === 'space') { kit('explosion', { size: 0.5, vol: 0.7 }); kit('alarm', { vol: 0.5, when: 0.2 }); return true; }
    if (s === 'scrap') { kit('crunch'); kit('bad', { vol: 0.6 }); return true; }
    if (s === 'chase') { kit('crash', { vol: 0.6 }); return true; }
    if (s === 'force') { kit('stone', { vol: 0.6 }); return true; }
    return kit('bad');
  },
  block() {
    const s = scene();
    if (s === 'duel') return kit('saber_clash');
    if (s === 'deflect') return kit('deflect');
    if (s === 'force') return kit('stone', { vol: 0.7 });
    return kit('saber_clash', { vol: 0.7 });
  },
  whoosh() {
    const s = scene();
    if (s === 'duel' || s === 'deflect') return kit('saber_swing');
    if (s === 'space') return kit('flyby');
    if (s === 'force') return kit('force', { vol: 0.6 });
    return kit('whoosh');
  },
  zap() { return kit('blaster'); },
  tap() { return scene() === 'duel' ? kit('saber_swing', { vol: 0.45, pitch: 1.3 }) : kit('tap'); },
  chirp() { return kit('droid'); },
  beep() { return kit('droid', { pitch: 0.7 }); },
  ignite() { return kit('saber_on'); },
  win() { if (window.AviAudio && AviAudio.sting && AviAudio.soundOn()) { AviAudio.sting('win', 'jedi'); return true; } return false; },
  lose() { if (window.AviAudio && AviAudio.sting && AviAudio.soundOn()) { AviAudio.sting('lose', 'jedi'); return true; } return false; }
};
export const sfx = {};
Object.keys(basic).forEach((k) => { sfx[k] = () => { if (muted()) return; if (!(rich[k] && rich[k]())) basic[k](); }; });
// direct access to any kit effect, e.g. sfx.kit('saber_lock') or sfx.kit('explosion', { size: 1.4 })
sfx.kit = (name, o) => kit(name, o);
