import { createAvatarView } from './avatar3d.js';
import { createWardrobe, avatarParams } from './wardrobe.js';
import { createTrophyShelf, trophyList } from './trophies.js';

(function () {
  const $ = (id) => document.getElementById(id);
  const stage = $('stage');

  // Scale the 1180x820 design to fit any iPad (or browser) in landscape.
  function fit() {
    const s = Math.min(window.innerWidth / 1180, window.innerHeight / 820);
    stage.style.transform = 'translate(-50%, -50%) scale(' + s + ')';
  }
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', () => setTimeout(fit, 200));
  fit();

  // ---------- Screens ----------
  function show(which) {
    $('lock').hidden = which !== 'lock';
    $('hub').hidden = which !== 'hub';
    $('custom').hidden = which !== 'custom';
    $('trophies').hidden = which !== 'trophies';
    if (which === 'hub') renderHub();
    if (which === 'custom') openCustom();
    if (which === 'trophies') openTrophies();
    paintBadges();
    if (which === 'lock') { $('lockInput').value = ''; $('lockMsg').textContent = ''; }
  }

  // ---------- Avatar ----------
  const GEM = '<img class="gem" src="art/gem.png" alt="" width="24" height="24">';
  const paintGems = () => { $('gemChip').innerHTML = GEM + '<span>' + Hub.gems() + '</span>'; };
  function paintBadges() {
    const t = Hub.avatarThumb();
    document.querySelectorAll('.avatar').forEach((el) => { el.style.backgroundImage = t ? 'url(' + t + ')' : ''; });
  }
  let hubView = null, customView = null;
  function ensureHubView() {
    if (!hubView) {
      try { hubView = createAvatarView($('hubAvatar'), avatarParams(), { camY: 1.15, camZ: 7.4, onReady: () => setTimeout(() => hubView && hubView.wave(), 400) }); window.__hubView = hubView; }
      catch (e) { console.warn('3D avatar unavailable', e); }
    }
    return hubView;
  }

  // ---------- Hub ----------
  let leaving = false;
  function renderHub() {
    const set = Hub.settings();
    leaving = false; $('grid').classList.remove('busy');
    $('playerName').textContent = set.playerName;
    const tid = Hub.title(), t = tid && (HUB_CATALOG.titles.find((x) => x.id === tid) || {}).name; $('playerTitle').textContent = t || ''; $('playerTitle').hidden = !t;
    paintGems();
    $('testerChip').hidden = !Hub.isTester();
    document.title = set.playerName + "'s Adventure Hub";
    document.querySelectorAll('#hub h1, #lock h1').forEach((h) => { h.textContent = set.playerName + "'s Adventure Hub"; });
    const slots = document.querySelectorAll('#grid .slot');
    slots.forEach((sl) => { sl.innerHTML = ''; });
    const games = HUB_CONFIG.games.filter((g) => !set.hidden[g.id]).slice(0, 4);
    games.forEach((g, i) => {
      const p = Hub.progress(g.id);
      const btn = document.createElement('button');
      btn.className = 'card';
      btn.innerHTML =
        '<span class="art"></span><span class="lbl"><b></b><span></span></span>' +
        (p.stars ? '<span class="badge">★ ' + Number(p.stars) + '</span>' : (p.played ? '' : '<span class="badge">New!</span>'));
      btn.querySelector('.art').style.backgroundImage = 'url("' + g.art + '")';
      btn.querySelector('b').textContent = g.title;
      btn.querySelector('.lbl span').textContent = g.tagline;
      btn.addEventListener('click', (e) => { e.stopPropagation(); chooseGame(btn, g); });
      slots[i].appendChild(btn);
    });
    const v = ensureHubView();
    if (v) { v.setParams(avatarParams()); v.rest(); }
  }

  function offsetFromAvatar(el) {
    const c = $('hubAvatar').getBoundingClientRect(), r = el.getBoundingClientRect();
    const scale = c.width / $('hubAvatar').clientWidth || 1;
    return [((r.left + r.width / 2) - (c.left + c.width / 2)) / scale, ((r.top + r.height / 2) - (c.top + c.height * 0.3)) / scale];
  }

  function chooseGame(btn, g) {
    if (leaving) return;
    leaving = true;
    $('grid').classList.add('busy');
    btn.classList.add('chosen');
    const v = ensureHubView();
    if (v) { const [dx, dy] = offsetFromAvatar(btn); v.lookAtScreen(dx, dy, true); }
    setTimeout(() => { location.href = g.url; }, v ? 1200 : 150);
  }

  // Tap anywhere on the hub: the avatar glances there.
  $('hub').addEventListener('pointerdown', (e) => {
    if (leaving || !hubView || e.target.closest('.card')) return;
    const c = $('hubAvatar').getBoundingClientRect(), scale = c.width / $('hubAvatar').clientWidth || 1;
    hubView.lookAtScreen((e.clientX - (c.left + c.width / 2)) / scale, (e.clientY - (c.top + c.height * 0.3)) / scale, false);
  });
  // Coming back with the Back button (page restored from cache): reset the hub.
  window.addEventListener('pageshow', (e) => { if (e.persisted && !$('hub').hidden) renderHub(); });

  $('customizeBtn').addEventListener('click', () => show('custom'));

  // ---------- Wardrobe ----------
  let wardrobe = null;
  function openCustom() {
    if (!customView) {
      try { customView = createAvatarView($('customAvatar'), avatarParams(), { camY: 1.25, camZ: 6.0 }); } catch (e) { console.warn(e); }
    } else customView.setSpin(0);
    if (!wardrobe) wardrobe = createWardrobe({
      box: $('customOptions'), tabsBox: $('wardTabs'), preview2d: $('preview2d'), canvasWrap: $('canvasWrap'),
      gemsEl: $('wardGems'), msgEl: $('wardMsg'),
      onAvatarChange: (p) => { if (customView) customView.setParams(p); }
    });
    wardrobe.open();
  }
  // drag to spin
  (function () {
    let x0 = null;
    const c = $('customAvatar');
    c.addEventListener('pointerdown', (e) => { x0 = e.clientX; c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', (e) => { if (x0 === null || !customView) return; customView.spinBy((e.clientX - x0) * 0.012); x0 = e.clientX; });
    ['pointerup', 'pointercancel'].forEach((ev) => c.addEventListener(ev, () => { x0 = null; }));
  })();
  $('customSave').addEventListener('click', () => {
    let thumb = null;
    try { if (customView) { customView.setParams(avatarParams()); customView.setSpin(0); thumb = customView.snapshot(); } } catch (e) { console.warn(e); }
    Hub.saveAvatar(Hub.avatar() || {}, thumb);
    show('hub');
  });

  // ---------- Trophy shelf ----------
  let shelf = null, shelfGame = null;
  const GAME_NAMES = () => HUB_CONFIG.games.filter((g) => !Hub.settings().hidden[g.id]);
  function openTrophies() {
    if (!shelf) {
      try { shelf = createTrophyShelf($('shelfCanvas'), { onPick: pickTrophy }); } catch (e) { console.warn('3D shelf unavailable', e); }
    }
    const games = GAME_NAMES();
    if (!shelfGame || !games.some((g) => g.id === shelfGame)) shelfGame = games[0] && games[0].id;
    let total = 0, got = 0;
    games.forEach((g) => { const l = trophyList(g.id); total += l.length; got += l.filter((t) => t.earned).length; });
    $('trophyCount').textContent = got + ' of ' + total;
    const tabs = $('trophyTabs'); tabs.innerHTML = '';
    games.forEach((g) => {
      const l = trophyList(g.id), b = document.createElement('button');
      b.className = 'tab' + (g.id === shelfGame ? ' on' : '');
      b.textContent = g.title + '  ' + l.filter((t) => t.earned).length + '/' + l.length;
      b.addEventListener('click', () => { shelfGame = g.id; openTrophies(); });
      tabs.appendChild(b);
    });
    $('trophyInfo').innerHTML = '<span class="muted">Tap a trophy to see how to win it.</span>';
    if (shelf && shelfGame) { shelf.resize(); shelf.show(shelfGame, trophyList(shelfGame), shelfGame === 'jedi' ? Hub.saber() : null); }
  }
  function pickTrophy(t) {
    if (!t || !t.id) return;
    const box = $('trophyInfo'); box.innerHTML = '';
    const b = document.createElement('b'), d = document.createElement('span');
    if (t.earned) { b.textContent = '🏆 ' + t.name; d.textContent = t.desc + (t.at ? '  (won ' + new Date(t.at).toLocaleDateString() + ')' : ''); }
    else if (t.secret) { b.textContent = 'Secret trophy'; d.textContent = 'Nobody knows how to win this one... yet!'; }
    else { b.textContent = t.name; d.textContent = 'How to win it: ' + t.desc; }
    box.appendChild(b); box.appendChild(d);
  }
  $('trophyBtn').addEventListener('click', () => show('trophies'));
  $('trophyBack').addEventListener('click', () => show('hub'));

  // ---------- Unlock ----------
  $('lockForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const val = $('lockInput').value;
    if (val && await Hub.check('unlock', val)) {
      Hub.setUnlocked(true);
      $('lockInput').blur();
      show('hub');
    } else {
      $('lockMsg').textContent = 'Not quite! Try again.';
      const box = document.querySelector('.lock-box');
      box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
      $('lockInput').select();
    }
  });

  // ---------- Parent mode: press and hold the corner lock for 2 seconds ----------
  let holdTimer = null;
  const pb = $('parentBtn');
  function startHold(e) {
    e.preventDefault();
    pb.classList.add('holding');
    holdTimer = setTimeout(() => { pb.classList.remove('holding'); openModal('pinModal'); $('pinInput').focus(); }, 2000);
  }
  function endHold() { clearTimeout(holdTimer); pb.classList.remove('holding'); }
  pb.addEventListener('pointerdown', startHold);
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => pb.addEventListener(ev, endHold));
  pb.addEventListener('contextmenu', (e) => e.preventDefault());

  function openModal(id) { $(id).hidden = false; }
  function closeModal(id) { $(id).hidden = true; }
  document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => {
    const m = b.closest('.modal'); m.hidden = true;
    if (m.id === 'parentModal' && !$('hub').hidden) renderHub();
  }));

  $('pinForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (await Hub.check('parent', $('pinInput').value)) {
      $('pinInput').value = ''; $('pinMsg').textContent = '';
      closeModal('pinModal'); openParent();
    } else {
      $('pinMsg').textContent = 'That is not the parent password.';
    }
  });

  function checkRow(box, label, checked, onChange) {
    const l = document.createElement('label'); l.className = 'check';
    const c = document.createElement('input'); c.type = 'checkbox'; c.checked = checked;
    c.addEventListener('change', () => onChange(c.checked));
    l.appendChild(c); l.appendChild(document.createTextNode(' ' + label)); box.appendChild(l);
  }
  function paintParentGems() {
    $('parentGems').textContent = Hub.gems() + ' Gems';
    const log = $('gemLog'); log.innerHTML = '';
    const items = Hub.gemLog().slice(0, 12);
    if (!items.length) { log.innerHTML = '<p class="muted small">No Gems earned or spent yet.</p>'; return; }
    items.forEach((e) => {
      const r = document.createElement('div'); r.className = 'log-row';
      const n = document.createElement('b'); n.textContent = (e.n > 0 ? '+' : '') + e.n; n.className = e.n > 0 ? 'up' : 'down';
      const t = document.createElement('span'); t.textContent = (e.game ? e.game + ': ' : '') + (e.reason || '');
      r.appendChild(n); r.appendChild(t); log.appendChild(r);
    });
  }
  function openParent() {
    const set = Hub.settings();
    $('setName').value = set.playerName;
    $('setRemember').checked = set.remember;
    $('setUnlockAll').checked = !!set.unlockAll;
    $('setTimers').value = set.timers;
    $('setBreak').value = String(set.breakMinutes || 0);
    $('setUnlock').value = ''; $('setParent').value = ''; $('parentMsg').textContent = '';
    const box = $('gameToggles'); box.innerHTML = '';
    const cbox = $('contentToggles'); cbox.innerHTML = '';
    const rw = $('resetWhich'); rw.innerHTML = '<option value="">Everything (all games, Gems kept)</option><option value="all">Fresh start (games, Gems, wardrobe, avatar)</option>';
    HUB_CONFIG.games.forEach((g) => {
      checkRow(box, g.title, !set.hidden[g.id], (on) => { const h = Hub.settings().hidden; h[g.id] = !on; Hub.setSetting('hidden', h); });
      checkRow(cbox, g.title, !!set.contentUnlocked[g.id], (on) => { const c = Hub.settings().contentUnlocked; c[g.id] = on; Hub.setSetting('contentUnlocked', c); });
      const o = document.createElement('option'); o.value = g.id; o.textContent = g.title; rw.appendChild(o);
    });
    paintParentGems(); paintTester();
    openModal('parentModal');
  }
  function paintTester() { $('testerToggle').textContent = Hub.isTester() ? 'Turn off and restore Avi\'s save' : 'Turn on tester mode'; $('testerToggle').classList.toggle('warn', Hub.isTester()); }
  $('testerToggle').addEventListener('click', () => {
    if (Hub.isTester()) { Hub.testerOff(); $('parentMsg').textContent = 'Tester mode off. Avi\'s real save is back.'; }
    else { Hub.testerOn(); $('parentMsg').textContent = 'Tester mode on. Everything is unlocked.'; }
    closeModal('parentModal'); openParent(); paintTester();
  });
  $('setTimers').addEventListener('change', () => Hub.setSetting('timers', $('setTimers').value));
  $('setBreak').addEventListener('change', () => Hub.setSetting('breakMinutes', Number($('setBreak').value)));
  $('testBreak').addEventListener('click', () => { closeModal('parentModal'); Hub.showBreak(); });
  document.querySelectorAll('[data-gems]').forEach((b) => b.addEventListener('click', () => {
    Hub.addGems(Number(b.dataset.gems), 'Changed in parent mode', 'parent'); paintParentGems();
  }));
  $('setName').addEventListener('change', () => Hub.setSetting('playerName', $('setName').value.trim() || HUB_CONFIG.playerName));
  $('setRemember').addEventListener('change', () => Hub.setSetting('remember', $('setRemember').checked));
  $('setUnlockAll').addEventListener('change', () => Hub.setSetting('unlockAll', $('setUnlockAll').checked));
  $('savePw').addEventListener('click', async () => {
    const u = $('setUnlock').value.trim().toLowerCase(), p = $('setParent').value.trim().toLowerCase();
    if (!u && !p) { $('parentMsg').textContent = 'Type a new password first.'; return; }
    if (u) Hub.setSetting('unlockHash', await Hub.sha256(u));
    if (p) Hub.setSetting('parentHash', await Hub.sha256(p));
    $('setUnlock').value = ''; $('setParent').value = '';
    $('parentMsg').textContent = 'Saved on this iPad.';
  });
  let resetArmed = false;
  $('resetProgress').addEventListener('click', () => {
    const btn = $('resetProgress');
    if (!resetArmed) { resetArmed = true; btn.textContent = 'Tap again to confirm'; setTimeout(() => { resetArmed = false; btn.textContent = 'Reset'; }, 3000); return; }
    const g = $('resetWhich').value;
    Hub.resetProgress(g || undefined); resetArmed = false; btn.textContent = 'Reset';
    $('parentMsg').textContent = g === 'all' ? 'Fresh start: this iPad is ready for a new player.' : g ? 'Progress reset for ' + $('resetWhich').selectedOptions[0].textContent + '.' : 'All progress reset.';
    if (g === 'all') { paintParentGems(); paintTester(); $('setUnlockAll').checked = false; $('contentToggles').querySelectorAll('input').forEach((c) => { c.checked = false; }); }
  });
  $('lockNow').addEventListener('click', () => { Hub.setUnlocked(false); closeModal('parentModal'); show('lock'); });

  // a game can send Avi straight to a shop tab, e.g. ../../?shop=stable from the chariot game's team screen
  const shopTab = new URLSearchParams(location.search).get('shop');
  show(Hub.isUnlocked() ? (shopTab ? 'custom' : 'hub') : 'lock');
  if (shopTab && Hub.isUnlocked() && wardrobe) { wardrobe.open(shopTab); history.replaceState(null, '', location.pathname); }
})();
