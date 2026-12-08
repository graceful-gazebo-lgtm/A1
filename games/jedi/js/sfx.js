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
export const sfx = {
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
