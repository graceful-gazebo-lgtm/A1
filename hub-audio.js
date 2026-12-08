// Hub music + sounds, and the Sound controls in parent mode.
// Plain script, loaded after hub.js, audio.js and music-themes.js. Doesn't touch app.js.
(function () {
  if (!window.AviAudio) return;
  const $ = (id) => document.getElementById(id);

  // ---- music: the hub theme plays on every hub screen once Avi taps ----
  AviAudio.music('hub');
  // fade out when a game card is opened (the page is about to change)
  window.addEventListener('pagehide', () => AviAudio.music(null, { fade: 0.3 }));

  // ---- little UI sounds ----
  const tap = () => { AviAudio.note('marimba', 'G5', 0.1, 0.5); };
  const chime = () => { ['C6', 'E6', 'G6'].forEach((n, i) => AviAudio.note('celesta', n, 0.4, 0.8, i * 0.08)); };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button, .card, a.btn, [role="button"]');
    if (b && !b.disabled) tap();
  }, true);
  // spending Gems in the wardrobe gets a sparkle; earning them (parent +50) a coin ding
  if (window.Hub && Hub.addGems) {
    const add = Hub.addGems.bind(Hub);
    Hub.addGems = function (n, reason, game) { const r = add(n, reason, game); if (n < 0) chime(); else if (n > 0) { AviAudio.note('celesta', 'B6', 0.15, 0.7); AviAudio.note('celesta', 'E7', 0.3, 0.7, 0.07); } return r; };
  }

  if (window.Hub && Hub.buy) {
    const buy = Hub.buy.bind(Hub);
    Hub.buy = function (key) { const ok = buy(key); if (ok !== false) chime(); return ok; };
  }

  // ---- parent mode: Sound section (injected so the hub's own files stay untouched) ----
  function buildControls() {
    const col = $('setName') && $('setName').parentElement; if (!col || $('sndBlock')) return;
    const box = document.createElement('div'); box.id = 'sndBlock';
    box.innerHTML =
      '<h3>Sound</h3>' +
      '<label class="check"><input id="setMusic" type="checkbox"> Music</label>' +
      '<label for="setMusicVol">Music volume</label><input id="setMusicVol" type="range" min="0" max="100" step="5" style="width:100%;height:36px">' +
      '<label class="check"><input id="setSound" type="checkbox"> Sound effects</label>' +
      '<label for="setSfxVol">Sound effects volume</label><input id="setSfxVol" type="range" min="0" max="100" step="5" style="width:100%;height:36px">' +
      '<p class="muted small">Applies to the hub and every game on this iPad.</p>';
    col.appendChild(box);
    const paint = () => { const s = Hub.settings(); $('setMusic').checked = s.music; $('setSound').checked = s.sound; $('setMusicVol').value = Math.round(s.musicVol * 100); $('setSfxVol').value = Math.round(s.sfxVol * 100); };
    const set = (k, v) => { Hub.setSetting(k, v); AviAudio.apply(); };
    $('setMusic').addEventListener('change', (e) => set('music', e.target.checked));
    $('setSound').addEventListener('change', (e) => set('sound', e.target.checked));
    $('setMusicVol').addEventListener('input', (e) => set('musicVol', e.target.value / 100));
    $('setSfxVol').addEventListener('input', (e) => set('sfxVol', e.target.value / 100));
    $('setSfxVol').addEventListener('change', tap);
    paint();
    const modal = $('parentModal');
    if (modal) new MutationObserver(() => { if (!modal.hidden) paint(); }).observe(modal, { attributes: true, attributeFilter: ['hidden'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', buildControls); else buildControls();
})();
