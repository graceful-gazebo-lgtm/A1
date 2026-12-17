// Picks the Jedi music for whatever is on screen (title, story side, trial type, pause).
// Watches the page instead of hooking into main.js, so it never gets in the way of game code.
(function () {
  if (!window.AviAudio) return;
  const $ = (id) => document.getElementById(id);
  const vis = (id) => { const e = $(id); return e && !e.hidden; };
  const SILENT = /singing crystals|echo lock|choose your crystal/i;       // trials that play their own notes
  const CALM = /calm mind|focus the fire|mirror cave|workshop/i;
  const SPACE = /convoy|sentinel|starship|hyperspace|tractor/i;
  const BATTLE = /duel|deflect|chase|catch the scrap|battle/i;
  const AMB = [ // trial title -> ambient sound bed under the music
    [/duel/i, ['saber']], [/deflect|drills/i, ['saber']], [/convoy|sentinel|starship|tractor/i, ['space']],
    [/hyperspace/i, ['space']], [/chase/i, ['market']], [/catch the scrap/i, ['scrapyard']],
    [/mirror cave|singing crystals|choose your crystal/i, ['cave']], [/calm mind|focus the fire/i, ['wind']]
  ];
  const PLACES = [ // story background -> ambience
    [/market|chase/, ['market']], [/cockpit|freighter|brixx_ship|oberix_space|asteroid_field|hyperspace|hangar/, ['space']],
    [/crystalcave|vault|heart_|asteroid_/, ['cave']], [/yard_day/, ['scrapyard']], [/lava|forge/, ['fire']],
    [/courtyard/, ['meadow', 'wind']], [/exterior|hoth|yard_night|korvax/, ['wind']]
  ];
  function storyAmb() {
    const bg = ($('bg') && $('bg').style.backgroundImage) || '';
    return (PLACES.find(([re]) => re.test(bg)) || [0, []])[1];
  }
  // returns [theme, duck, ambience list, intensity 0-2]
  function pick() {
    const dark = ($('stage') || document.body).classList.contains('side-dark');
    let duck = 1;
    if (vis('pause')) duck = 0.35;
    if (vis('minigame')) {
      const h = document.querySelector('#minigame .mg-head h2');
      const t = h ? h.textContent : '';
      const amb = (AMB.find(([re]) => re.test(t)) || [0, []])[1];
      if (SILENT.test(t)) return [null, 1, amb, 0];
      if (CALM.test(t)) return ['jedi_calm', 0.7 * duck, amb, 0];
      if (SPACE.test(t)) return ['jedi_space', duck, amb, 1];
      if (/final duel/i.test(t)) return [dark ? 'jedi_battle_dark' : 'jedi_battle', duck, amb, 2];
      if (BATTLE.test(t)) return [dark ? 'jedi_battle_dark' : 'jedi_battle', duck, amb, /duel/i.test(t) ? 2 : 1];
      return ['jedi_trial', duck, amb, 0];
    }
    if (vis('names')) return ['jedi_dark', duck, [], 0];
    if (vis('hall')) return ['jedi_trial', duck, [], 0];
    if (vis('story')) return [dark ? 'jedi_dark' : 'jedi_light', duck, storyAmb(), 0];
    return ['jedi_light', duck, [], 0];
  }
  let last = '';
  setInterval(() => {
    const [name, duck, amb, heat] = pick();
    const paused = vis('pause');
    if (AviAudio.ambience) AviAudio.ambience(paused ? [] : amb, { vol: vis('minigame') ? 0.8 : 0.5 });
    const key = name + duck + heat;
    if (key === last) return; last = key;
    AviAudio.duck(duck);
    if (AviAudio.muffle) AviAudio.muffle(paused);
    if (AviAudio.intensity) AviAudio.intensity(heat);
    AviAudio.music(name);
  }, 400);
  window.addEventListener('pagehide', () => AviAudio.music(null, { fade: 0.3 }));
  window.addEventListener('pageshow', (e) => { if (e.persisted) last = ''; }); // came back to this page: pick the music again
})();
