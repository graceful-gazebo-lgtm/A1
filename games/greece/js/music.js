// Picks the Voyage of the Gods music, sea/weather ambience and how hard the score drives, for whatever screen is showing.
// Watches the page instead of hooking into main.js. Lyre games (Delos, Cerberus) stay quiet so the notes are clear.
(function () {
  if (!window.AviAudio) return;
  const A = window.AviAudio;
  const $ = (id) => document.getElementById(id);
  const vis = (id) => { const e = $(id); return e && !e.hidden; };
  const QUIET = /delos|underworld/i;
  const TENSE = /cyclops|gorgon|lerna|crete|strait/i;
  // island name -> ambience bed
  const PLACES = [
    [/ithaca/i, ['surf', 'gulls']], [/delos/i, ['meadow', 'surf']], [/thebes/i, ['wind']], [/helicon/i, ['wind', 'meadow']],
    [/aeaea/i, ['meadow', 'surf']], [/cyclops/i, ['surf', 'gulls']], [/gorgon/i, ['wind', 'cave']], [/lerna/i, ['cave', 'meadow']],
    [/crete/i, ['cave']], [/strait/i, ['sea']], [/olympus/i, ['wind', 'meadow']], [/underworld/i, ['underworld']]
  ];
  const placeAmb = (t) => (PLACES.find(([re]) => re.test(t)) || [0, ['surf']])[1];
  let sailKind = 'storm';
  // returns [theme, ambience, intensity]
  function pick() {
    if (vis('play')) {
      const t = ($('playTitle') || {}).textContent || '';
      const round = +((/Round (\d)/.exec(t) || [])[1] || 1);
      let amb = placeAmb(t);
      if (/strait/i.test(t) && document.getElementById('wp')) amb = ['whirlpool', 'sea'];
      if (QUIET.test(t)) return [null, amb, 0];
      if (/olympus/i.test(t)) return ['greece_feast', amb, 0];
      if (TENSE.test(t)) return ['greece_tense', amb, round >= 3 ? 2 : 1];
      return ['greece_island', amb, 0];
    }
    if (vis('sail')) {
      const msg = document.querySelector('#sailArea .mg-msg');
      if (msg) sailKind = /poseidon/i.test(msg.textContent) ? 'storm' : 'sirens';
      return ['greece_storm', sailKind === 'storm' ? ['storm', 'boat'] : ['sea', 'gulls', 'boat'], sailKind === 'storm' ? 2 : 1];
    }
    if (vis('rounds')) { const t = ($('roundsTitle') || {}).textContent + ' ' + (($('roundsWho') || {}).textContent || ''); return [/olympus|gods/i.test(t) ? 'greece_feast' : 'greece_island', placeAmb(t), 0]; }
    if (vis('story')) return ['greece_map', ['surf'], 0];
    if (vis('map')) return ['greece_map', ['surf', 'gulls'], 0];
    return ['greece_map', ['surf'], 0];
  }
  let last;
  setInterval(() => {
    const [n, amb, heat] = pick();
    const paused = !!(window.G && G.paused);
    if (A.ambience) A.ambience(paused ? [] : amb, { vol: vis('play') || vis('sail') ? 0.9 : 0.6 });
    const key = n + heat + paused;
    if (key === last) return; last = key;
    if (A.intensity) A.intensity(heat);
    if (A.muffle) A.muffle(paused);
    A.music(n);
  }, 400);
  window.addEventListener('pagehide', () => A.music(null, { fade: 0.3 }));
  window.addEventListener('pageshow', (e) => { if (e.persisted) last = ''; }); // came back to this page: pick the music again
})();
