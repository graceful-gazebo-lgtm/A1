// Tomb of the Scribe music + richer sound effects (all synthesized).
// Watches the page instead of hooking into main.js. Respects the game's own Sound switch in the pause menu.
(function () {
  if (!window.AviAudio) return;
  const A = window.AviAudio;
  const $ = (id) => document.getElementById(id);
  const vis = (id) => { const e = $(id); return e && !e.hidden; };
  const gameMuted = () => { try { return !!((Hub.progress('egypt') || {}).save || {}).muted; } catch (e) { return false; } };
  // returns [theme, duck, ambience, intensity]
  function pick() {
    if (gameMuted()) return [null, 1, [], 0];
    const duck = vis('pause') ? 0.4 : 1;
    if (vis('scene')) {
      const t = ($('sceneTitle') || {}).textContent || '';
      const glass = document.querySelector('.glass:not(.empty)'), p = glass ? parseFloat(glass.style.getPropertyValue('--p')) : 1; // sand timer
      return [/^4\./.test(t) ? 'egypt_judgment' : 'egypt_tomb', duck, /^4\./.test(t) ? ['tomb', 'fire'] : ['tomb'], p < 0.3 ? 1 : 0];
    }
    if (vis('dig') || vis('title')) return ['egypt_title', duck, ['desert'], 0];
    if (vis('map')) return ['egypt_title', duck, ['tomb'], 0];
    return ['egypt_title', duck, [], 0];
  }
  let last = '';
  setInterval(() => {
    const [n, d, amb, heat] = pick();
    if (A.ambience) A.ambience(d < 1 ? [] : amb, { vol: 0.8 });
    if (A.room) A.room(vis('scene') || vis('map') ? 'tomb' : 'open');
    if (n + d + heat === last) return; last = n + d + heat;
    A.duck(d); if (A.muffle) A.muffle(d < 1); if (A.intensity) A.intensity(heat); A.music(n);
  }, 400);
  window.addEventListener('pagehide', () => A.music(null, { fade: 0.3 }));
  window.addEventListener('pageshow', (e) => { if (e.persisted) last = ''; }); // came back to this page: pick the music again

  // engine.js sfx(kind) calls these when present
  const K = (name, o) => { if (A.sfx) A.sfx(name, o); };
  window.EgyptSfx = {
    tap: () => A.note('harp', 'A5', 0.3, 0.4),
    pick: () => { A.note('harp', 'D6', 0.3, 0.5); K('stone_tap', { vol: 0.6 }); },
    ok: () => { ['D5', 'F#5', 'A5', 'D6'].forEach((n, i) => A.note('harp', n, 0.5, 0.7, i * 0.05)); K('sparkle', { vol: 0.5, when: 0.2 }); },
    wrong: () => { A.note('frame', 'D3', 0.3, 0.8); A.note('harp', 'Eb4', 0.4, 0.5, 0.05); K('sand', { dur: 0.5, vol: 0.6 }); },
    door: () => { if (A.sfx) K('stone_door'); else { A.noiseHit('lowpass', 260, 1.8, 0.5); A.note('taiko', 'D2', 1, 0.9); } A.note('taiko', 'D2', 1, 0.6, 1.5); ['D4', 'Eb4', 'F#4', 'G4', 'A4', 'Bb4', 'D5'].forEach((n, i) => A.note('harp', n, 0.5, 0.5, 2.1 + i * 0.07)); },
    star: () => { ['A5', 'D6', 'F#6'].forEach((n, i) => A.note('bell', n, 0.6, 0.6, i * 0.1)); K('sistrum', { when: 0.3 }); },
    trophy: () => { if (A.sting) A.sting('win', 'egypt'); else ['D5', 'F#5', 'A5', 'D6', 'F#6'].forEach((n, i) => A.note('harp', n, 0.6, 0.7, i * 0.07)); K('sistrum', { when: 0.4 }); K('gong', { when: 0.6, vol: 0.5 }); },
    sand: () => { if (A.sfx) K('sand', { dur: 1.6 }); else for (let i = 0; i < 10; i++) A.noiseHit('bandpass', 3500 + Math.random() * 2500, 0.25, 0.05, i * 0.12); },
    torch: () => K('torch'),
    sneeze: () => { K('sneeze'); K('sand', { dur: 1, when: 0.5, vol: 0.7 }); },
    snore: () => { K('growl', { pitch: 0.7, vol: 0.6 }); K('whoosh', { when: 0.9, vol: 0.4 }); },
    flap: () => { K('flap', { n: 3 }); A.note('harp', 'A5', 0.3, 0.3, 0.1); }
  };
})();
