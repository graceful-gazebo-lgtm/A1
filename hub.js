// Shared helpers for the hub and every game. Games include:
//   <script src="../../config.js"></script>
//   <script src="../../catalog.js"></script>   (needed only to check wardrobe items, e.g. saber parts)
//   <script src="../../hub.js"></script>
//
// Saved data (localStorage 'aviHub.v1'):
//   gems: number                      Hub.gems(), Hub.addGems(n, reason, game)
//   trophies['<game>.<id>']: {game, title, desc, icon, at}     Hub.awardTrophy(game, id, info)
//   progress[game]: anything the game saves                    Hub.progress(game), Hub.saveProgress(game, patch)
//   unlocks[itemId]: true             earned wardrobe items     Hub.unlock(game, itemId)
//   owned[itemKey]: true              bought wardrobe items     Hub.has(itemKey), Hub.buy(itemKey)
//   wardrobe: {avatar, boat, jedi, stable}  what is equipped    Hub.boat(), Hub.jediGear(), Hub.stable(), Hub.saber()
//   settings: {timers, breakMinutes, contentUnlocked, hidden, ...}  Hub.timerMode(), Hub.contentUnlocked(game)
(function () {
  const KEY = 'aviHub.v1';
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save(s) { localStorage.setItem(KEY, JSON.stringify(s)); }
  async function sha256(text) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  const CAT = () => window.HUB_CATALOG || null;
  const BOAT_DEFAULT = { hull: 'rowboat', figurehead: 'owl', sailColor: '#f4efe6', sailPattern: 'plain', flag: 'meander' };
  const STABLE_DEFAULT = { chariotLevel: 1, emblem: 'none', plume: 'none', blanket: 'none', paint: '#c43c2c' };
  const JEDI_DEFAULT = { robeLight: null, robeDark: null, tibbo: null, hex: null };

  // Find a catalog entry and its price for an item key such as 'hat:nemes', 'blade:green', 'boat:hull:fishing'.
  function lookup(key) {
    const c = CAT(); if (!c) return null;
    const [kind, a, b] = key.split(':');
    const row = (list, id) => (list || []).find((r) => (Array.isArray(r) ? r[0] : r.id) === id);
    if (kind === 'outfit' || kind === 'hat' || kind === 'acc' || kind === 'title') {
      const list = { outfit: c.outfits, hat: c.hats, acc: c.accessories, title: c.titles }[kind];
      const it = list.find((x) => x.id === key); return it ? { item: it, price: it.earn ? null : (it.price || 0), earn: it.earn } : null;
    }
    if (kind === 'saber') { const r = row(c.saber.slots[a], b); if (!r) return null; return typeof r[2] === 'string' ? { price: null, earnText: r[2].slice(5) } : { price: r[2] }; }
    if (kind === 'metal') return row(c.saber.metals, a) ? { price: 0 } : null;
    if (kind === 'blade') { const r = row(c.saber.blades, a); return r ? { price: r[3] } : null; }
    if (kind === 'robe') { const r = row(c.jediGear.robes, a); return r ? { price: r[3] } : null; }
    if (kind === 'sidekick') { const r = row(c.jediGear.sidekick, a); return r ? { price: r[2] } : null; }
    if (kind === 'boat') { const r = row(c.boat[a], b); return r ? { price: r[2] } : null; }
    if (kind === 'stable') {
      const list = { horse: c.stable.horses, emblem: c.stable.emblems, plume: c.stable.plumes, blanket: c.stable.blankets }[a];
      const r = row(list, b); return r ? { price: r[2] } : null;
    }
    return null;
  }

  function earnMet(earn, s) {
    if (!earn) return false;
    const p = (s.progress || {});
    const ok = (e) => e && !!(p[e.game] || {})[e.flag];
    return ok(earn) || ok(earn.also);
  }

  const Hub = {
    state: load,
    update(fn) { const s = load(); fn(s); save(s); return s; },
    settings() {
      const s = load().settings || {};
      return {
        playerName: s.playerName || HUB_CONFIG.playerName,
        unlockHash: s.unlockHash || HUB_CONFIG.unlockHash,
        parentHash: s.parentHash || HUB_CONFIG.parentHash,
        hidden: s.hidden || {},
        remember: s.remember !== false,
        unlockAll: !!s.unlockAll,
        timers: s.timers || 'normal',
        breakMinutes: s.breakMinutes || 0,
        contentUnlocked: s.contentUnlocked || {},
        sound: s.sound !== false, music: s.music !== false, voices: s.voices !== false, // parent mode: sound effects / music on
        sfxVol: typeof s.sfxVol === 'number' ? s.sfxVol : 0.9, musicVol: typeof s.musicVol === 'number' ? s.musicVol : 0.6
      };
    },
    setSetting(k, v) { Hub.update((s) => { s.settings = s.settings || {}; s.settings[k] = v; }); },
    sha256,
    async check(kind, text) { return (await sha256(text.trim().toLowerCase())) === Hub.settings()[kind + 'Hash']; },
    isUnlocked() { return sessionStorage.getItem('aviHub.unlocked') === '1' || (Hub.settings().remember && load().unlocked === true); },
    setUnlocked(on) {
      if (on) { sessionStorage.setItem('aviHub.unlocked', '1'); Hub.update((s) => { s.unlocked = true; }); }
      else { sessionStorage.removeItem('aviHub.unlocked'); Hub.update((s) => { s.unlocked = false; }); }
    },
    requireUnlock(hubUrl) { if (!Hub.isUnlocked()) location.replace(hubUrl || '../../'); },

    // ----- parent settings games read -----
    timerMode() { return Hub.settings().timers; },               // 'normal' | 'relaxed' | 'off'
    contentUnlocked(game) { return !!Hub.settings().contentUnlocked[game]; }, // parent opened every level/chamber

    // ----- progress -----
    progress(id) { return (load().progress || {})[id] || {}; },
    saveProgress(id, data) { Hub.update((s) => { s.progress = s.progress || {}; s.progress[id] = Object.assign({}, s.progress[id], data); }); },
    resetProgress(game) {
      if (game === 'all') { // a brand-new player: only the parent settings (passwords, name, timers, sound) and the sign-in stay
        const s = load(), keep = { settings: s.settings, unlocked: s.unlocked };
        if (keep.settings) { delete keep.settings.unlockAll; delete keep.settings.contentUnlocked; }
        save(keep);
        [KEY + '.realSave', 'aviHub.play', 'rome.warmRecent', 'greece.fallback', 'egyptSave'].forEach((k) => localStorage.removeItem(k));
        return;
      }
      Hub.update((s) => {
        if (!game) { s.progress = {}; s.trophies = {}; s.unlocks = {}; return; }
        if (s.progress) delete s.progress[game];
        Object.keys(s.trophies || {}).forEach((k) => { if (k.startsWith(game + '.')) delete s.trophies[k]; });
      });
    },

    // ----- Tester mode (parent mode): unlock everything, then restore the real save -----
    isTester() { return !!load().tester && !!localStorage.getItem(KEY + '.realSave'); },
    testerOn() {
      const c = CAT(); if (!c) return false;
      if (!localStorage.getItem(KEY + '.realSave')) localStorage.setItem(KEY + '.realSave', JSON.stringify(load()));
      Hub.update((s) => {
        const keys = [];
        ['outfits', 'hats', 'accessories', 'titles'].forEach((k) => c[k].forEach((it) => keys.push(it.id)));
        Object.entries(c.saber.slots).forEach(([slot, rows]) => rows.forEach((r) => keys.push('saber:' + slot + ':' + r[0])));
        c.saber.metals.forEach((r) => keys.push('metal:' + r[0])); c.saber.blades.forEach((r) => keys.push('blade:' + r[0]));
        c.jediGear.robes.forEach((r) => keys.push('robe:' + r[0])); c.jediGear.sidekick.forEach((r) => keys.push('sidekick:' + r[0]));
        Object.entries(c.boat).forEach(([part, rows]) => Array.isArray(rows) && Array.isArray(rows[0]) && rows.forEach((r) => keys.push('boat:' + part + ':' + r[0])));
        [['horse', 'horses'], ['emblem', 'emblems'], ['plume', 'plumes'], ['blanket', 'blankets']].forEach(([k, l]) => c.stable[l].forEach((r) => keys.push('stable:' + k + ':' + r[0])));
        s.unlocks = s.unlocks || {}; keys.forEach((k) => { s.unlocks[k] = { game: 'tester', at: Date.now() }; });
        s.trophies = s.trophies || {};
        Object.entries(c.trophies).forEach(([g, list]) => list.forEach(([id, title, desc]) => { s.trophies[g + '.' + id] = s.trophies[g + '.' + id] || { game: g, title, desc, at: Date.now() }; }));
        s.settings = s.settings || {}; s.settings.unlockAll = true;
        s.settings.contentUnlocked = { jedi: true, greece: true, egypt: true, rome: true };
        s.gems = Math.max(s.gems || 0, 9999);
        s.progress = s.progress || {}; s.progress.jedi = s.progress.jedi || {};
        if (!s.progress.jedi.saber) s.progress.jedi.saber = { emitter: 'classic_ring', switch: 'single_button', grip: 'wrapped_leather', pommel: 'round_cap', accents: 'gold_bands', metal: 'silver', blade: 'blue', name: 'Test saber' };
        s.tester = true;
      });
      return true;
    },
    testerOff() {
      const real = localStorage.getItem(KEY + '.realSave');
      if (!real) { Hub.update((s) => { delete s.tester; }); return false; }
      const now = load(), back = JSON.parse(real);
      back.unlocked = now.unlocked; // stay signed in on this iPad
      // Parent settings changed while testing (passwords, name, timers, sound, hidden games) stay as they are now.
      // Only the two switches tester mode forced on go back to what they were before.
      if (now.settings) {
        const was = back.settings || {}, keep = Object.assign({}, now.settings);
        ['unlockAll', 'contentUnlocked'].forEach((k) => { if (k in was) keep[k] = was[k]; else delete keep[k]; });
        back.settings = keep;
      }
      save(back); localStorage.removeItem(KEY + '.realSave');
      return true;
    },

    // ----- Gems -----
    gems() { return Math.max(0, Math.floor(load().gems || 0)); },
    addGems(n, reason, game) {
      n = Math.round(Number(n) || 0); if (!n) return Hub.gems();
      Hub.update((s) => {
        s.gems = Math.max(0, (s.gems || 0) + n);
        s.gemLog = [{ n, reason: reason || '', game: game || '', at: Date.now() }].concat(s.gemLog || []).slice(0, 40);
      });
      return Hub.gems();
    },
    gemLog() { return load().gemLog || []; },

    // ----- trophies -----
    awardTrophy(game, id, info) {
      const k = game + '.' + id; let isNew = false;
      Hub.update((s) => {
        s.trophies = s.trophies || {};
        if (!s.trophies[k]) { isNew = true; s.trophies[k] = Object.assign({ game, icon: game + '_trophy_' + id }, info || {}, { at: Date.now() }); }
      });
      return isNew;
    },
    trophies() { return load().trophies || {}; },
    hasTrophy(game, id) { return !!(load().trophies || {})[game + '.' + id]; },

    // ----- wardrobe: ownership -----
    unlock(game, itemId) { Hub.update((s) => { s.unlocks = s.unlocks || {}; s.unlocks[itemId] = { game, at: Date.now() }; }); },
    priceOf(key) { const l = lookup(key); return l ? l.price : null; },
    earnInfo(key) { const l = lookup(key); return l ? (l.earn ? l.earn.how : l.earnText || null) : null; },
    has(key) {
      const s = load(), l = lookup(key);
      if ((s.owned || {})[key] || (s.unlocks || {})[key]) return true;
      if (!l) return false;
      if (key.startsWith('blade:')) { // the kyber crystal Avi picks in Jedi chapter 1 is free
        const j = (s.progress || {}).jedi || {}, crystal = j.crystal || (j.saber || {}).blade;
        if (crystal && key === 'blade:' + crystal) return true;
      }
      if (l.earn) return earnMet(l.earn, s) || (Hub.settings().unlockAll && /^(outfit|hat|acc|title):/.test(key));
      return l.price === 0;
    },
    buy(key) {
      const price = Hub.priceOf(key);
      if (price == null || Hub.has(key)) return false;
      if (Hub.gems() < price) return false;
      Hub.update((s) => {
        s.gems = (s.gems || 0) - price;
        s.owned = s.owned || {}; s.owned[key] = true;
        s.gemLog = [{ n: -price, reason: 'Bought ' + key, game: 'hub', at: Date.now() }].concat(s.gemLog || []).slice(0, 40);
      });
      return true;
    },

    // ----- wardrobe: what is equipped -----
    wardrobe() { return load().wardrobe || {}; },
    setWardrobe(part, patch) { Hub.update((s) => { s.wardrobe = s.wardrobe || {}; s.wardrobe[part] = Object.assign({}, s.wardrobe[part], patch); }); },
    boat() { return Object.assign({}, BOAT_DEFAULT, Hub.wardrobe().boat); },
    jediGear() { return Object.assign({}, JEDI_DEFAULT, Hub.wardrobe().jedi); },
    stable() {
      const st = Object.assign({}, STABLE_DEFAULT, Hub.wardrobe().stable);
      const c = CAT();
      st.horses = c ? c.stable.horses.map((h) => h[0]).filter((h) => Hub.has('stable:horse:' + h)) : ['starter_pair'];
      return st;
    },
    // The saber Avi built in Jedi Trials ({emitter, switch, grip, pommel, accents, metal, blade}), or null.
    saber() { return Hub.progress('jedi').saber || null; },
    setSaber(patch) { const cur = Hub.saber() || {}; Hub.saveProgress('jedi', { saber: Object.assign({}, cur, patch) }); },
    title() { const id = (Hub.wardrobe().avatar || {}).title; return id && Hub.has(id) ? id : null; },

    // ----- avatar (3D hub character) -----
    avatar() { return (load().avatar || {}).params || null; },
    avatarThumb() { return (load().avatar || {}).thumb || null; },
    saveAvatar(params, thumb) { Hub.update((s) => { s.avatar = { params, thumb: thumb || (s.avatar || {}).thumb || null }; }); }
  };
  window.Hub = Hub;

  // ---------- Break reminder (runs on every page that loads hub.js) ----------
  const PLAY = 'aviHub.play';
  function breakTick() {
    const mins = Hub.settings().breakMinutes;
    if (!mins || document.hidden || document.getElementById('hubBreak')) return;
    let p; try { p = JSON.parse(localStorage.getItem(PLAY)) || {}; } catch (e) { p = {}; }
    const now = Date.now(), gap = now - (p.last || now);
    p.secs = gap > 5 * 60 * 1000 ? 0 : (p.secs || 0) + gap / 1000; // 5+ minutes away counts as a break
    p.last = now;
    localStorage.setItem(PLAY, JSON.stringify(p));
    if (p.secs >= mins * 60) showBreak();
  }
  function showBreak() {
    const wrap = document.createElement('div');
    wrap.id = 'hubBreak';
    wrap.setAttribute('role', 'dialog');
    wrap.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(10,12,28,.94);color:#eef0ff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;font:600 22px Inter,system-ui,sans-serif;text-align:center;padding:30px';
    wrap.innerHTML = '<div style="font:700 44px \'Space Grotesk\',system-ui,sans-serif">Time for a break!</div>' +
      '<div style="max-width:560px;line-height:1.4;color:#b4b9dc">Stand up, stretch like a cat, and get a drink of water. Your adventure will wait right here.</div>' +
      '<div id="hubBreakClock" style="font:700 56px \'Space Grotesk\',system-ui,sans-serif;color:#7fd4ff">3:00</div>' +
      '<button id="hubBreakDone" disabled style="height:60px;padding:0 34px;border-radius:30px;border:none;background:#2b3157;color:#8a90b8;font:700 20px Inter,sans-serif">Back to adventure</button>';
    document.body.appendChild(wrap);
    window.dispatchEvent(new CustomEvent('hub:break', { detail: { on: true } }));
    let left = 180;
    const clock = wrap.querySelector('#hubBreakClock'), btn = wrap.querySelector('#hubBreakDone');
    const t = setInterval(() => {
      left -= 1; clock.textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
      if (left <= 0) { clearInterval(t); btn.disabled = false; btn.style.background = '#7fd4ff'; btn.style.color = '#14182b'; clock.textContent = 'Ready!'; }
    }, 1000);
    btn.addEventListener('click', () => {
      localStorage.setItem(PLAY, JSON.stringify({ secs: 0, last: Date.now() }));
      wrap.remove();
      window.dispatchEvent(new CustomEvent('hub:break', { detail: { on: false } }));
    });
  }
  // One-time fresh start on every device (Julian, Dec 23): the first time a device loads this version, whatever was
  // played or tested on it before Christmas is cleared and tester mode ends. The sign-in and parent settings stay.
  // It runs once per device and never again, so Avi's own progress is safe. Do not change FRESH_ID after Christmas.
  const FRESH = 'aviHub.fresh', FRESH_ID = '2026-12-24';
  try {
    if (localStorage.getItem(FRESH) !== FRESH_ID) {
      if (localStorage.getItem(KEY)) Hub.resetProgress('all');
      localStorage.setItem(FRESH, FRESH_ID);
    }
  } catch (e) { /* storage blocked: nothing saved, nothing to clear */ }

  Hub.showBreak = showBreak;
  setInterval(breakTick, 15000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { try { const p = JSON.parse(localStorage.getItem(PLAY)) || {}; if (p.last && Date.now() - p.last > 5 * 60 * 1000) localStorage.setItem(PLAY, JSON.stringify({ secs: 0, last: Date.now() })); } catch (e) {} } });
})();
