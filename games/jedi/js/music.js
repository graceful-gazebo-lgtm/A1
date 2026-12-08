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
  function pick() {
    const dark = ($('stage') || document.body).classList.contains('side-dark');
    let duck = 1;
    if (vis('pause')) duck = 0.35;
    if (vis('minigame')) {
      const h = document.querySelector('#minigame .mg-head h2');
      const t = h ? h.textContent : '';
      if (SILENT.test(t)) return [null, 1];
      if (CALM.test(t)) return ['jedi_calm', 0.7 * duck];
      if (SPACE.test(t)) return ['jedi_space', duck];
      if (BATTLE.test(t)) return [dark ? 'jedi_battle_dark' : 'jedi_battle', duck];
      return ['jedi_trial', duck];
    }
    if (vis('names')) return ['jedi_dark', duck];
    if (vis('hall')) return ['jedi_trial', duck];
    if (vis('story')) return [dark ? 'jedi_dark' : 'jedi_light', duck];
    return ['jedi_light', duck];
  }
  let last = '';
  setInterval(() => {
    const [name, duck] = pick();
    const key = name + duck;
    if (key === last) return; last = key;
    AviAudio.duck(duck);
    AviAudio.music(name);
  }, 400);
  window.addEventListener('pagehide', () => AviAudio.music(null, { fade: 0.3 }));
})();
