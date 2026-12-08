// Picks the Voyage of the Gods music for whatever screen is showing.
// Watches the page instead of hooking into main.js. Lyre games (Delos, Cerberus) stay quiet so the notes are clear.
(function () {
  if (!window.AviAudio) return;
  const $ = (id) => document.getElementById(id);
  const vis = (id) => { const e = $(id); return e && !e.hidden; };
  const QUIET = /delos|underworld/i;
  const TENSE = /cyclops|gorgon|lerna|crete|strait/i;
  function pick() {
    if (vis('play')) {
      const t = ($('playTitle') || {}).textContent || '';
      if (QUIET.test(t)) return null;
      if (/olympus/i.test(t)) return 'greece_feast';
      if (TENSE.test(t)) return 'greece_tense';
      return 'greece_island';
    }
    if (vis('sail')) return 'greece_storm';
    if (vis('rounds')) { const t = ($('roundsTitle') || {}).textContent + ' ' + (($('roundsWho') || {}).textContent || ''); return /olympus|gods/i.test(t) ? 'greece_feast' : 'greece_island'; }
    return 'greece_map';
  }
  let last;
  setInterval(() => { const n = pick(); if (n === last) return; last = n; AviAudio.music(n); }, 400);
  window.addEventListener('pagehide', () => AviAudio.music(null, { fade: 0.3 }));
})();
