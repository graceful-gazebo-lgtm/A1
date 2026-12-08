// Tomb of the Scribe music + richer sound effects (all synthesized).
// Watches the page instead of hooking into main.js. Respects the game's own Sound switch in the pause menu.
(function () {
  if (!window.AviAudio) return;
  const A = window.AviAudio;
  const $ = (id) => document.getElementById(id);
  const vis = (id) => { const e = $(id); return e && !e.hidden; };
  const gameMuted = () => { try { return !!((Hub.progress('egypt') || {}).save || {}).muted; } catch (e) { return false; } };
  function pick() {
    if (gameMuted()) return [null, 1];
    const duck = vis('pause') ? 0.4 : 1;
    if (vis('scene')) { const t = ($('sceneTitle') || {}).textContent || ''; return [/^4\./.test(t) ? 'egypt_judgment' : 'egypt_tomb', duck]; }
    return ['egypt_title', duck];
  }
  let last = '';
  setInterval(() => { const [n, d] = pick(); if (n + d === last) return; last = n + d; A.duck(d); A.music(n); }, 400);
  window.addEventListener('pagehide', () => A.music(null, { fade: 0.3 }));

  // engine.js sfx(kind) calls these when present
  window.EgyptSfx = {
    tap: () => A.note('harp', 'A5', 0.3, 0.4),
    pick: () => A.note('harp', 'D6', 0.3, 0.5),
    ok: () => ['D5', 'F#5', 'A5', 'D6'].forEach((n, i) => A.note('harp', n, 0.5, 0.7, i * 0.05)),
    wrong: () => { A.note('frame', 'D3', 0.3, 0.8); A.note('harp', 'Eb4', 0.4, 0.5, 0.05); },
    door: () => { A.noiseHit('lowpass', 260, 1.8, 0.5); A.noiseHit('bandpass', 700, 1.4, 0.12, 0.1); A.note('taiko', 'D2', 1, 0.9); A.note('taiko', 'D2', 1, 0.6, 1.5); ['D4', 'Eb4', 'F#4', 'G4', 'A4', 'Bb4', 'D5'].forEach((n, i) => A.note('harp', n, 0.5, 0.5, 1.7 + i * 0.07)); },
    star: () => ['A5', 'D6', 'F#6'].forEach((n, i) => A.note('bell', n, 0.6, 0.6, i * 0.1)),
    trophy: () => { ['D5', 'F#5', 'A5', 'D6', 'F#6'].forEach((n, i) => A.note('harp', n, 0.6, 0.7, i * 0.07)); A.note('sistrum', 'C5', 0.2, 1, 0.4); A.note('bell', 'D6', 1, 0.6, 0.45); },
    sand: () => { for (let i = 0; i < 10; i++) A.noiseHit('bandpass', 3500 + Math.random() * 2500, 0.25, 0.05, i * 0.12); }
  };
})();
