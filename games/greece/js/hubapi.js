// Thin wrapper over the hub's shared helpers, with fallbacks so the game runs
// before the hub's wallet, wardrobe and trophy shelf exist.
(function () {
  const H = window.Hub || null;
  const ID = 'greece';
  const prog = () => (H ? H.progress(ID) : JSON.parse(localStorage.getItem('greece.fallback') || '{}'));
  const saveProg = (d) => {
    if (H) H.saveProgress(ID, d);
    else localStorage.setItem('greece.fallback', JSON.stringify(Object.assign(prog(), d)));
  };

  const DEFAULT_BOAT = { hull: 'rowboat', figurehead: 'owl', sailColor: '#f4efe4', sailPattern: 'plain', flag: 'meander' };

  const API = {
    requireUnlock() { if (H && H.requireUnlock) H.requireUnlock('../../'); },
    playerName() { try { return H.settings().playerName || 'Avi'; } catch (e) { return 'Avi'; } },
    timers() { // 'normal' | 'relaxed' | 'off'
      try { if (H.timerMode) return H.timerMode() || 'normal'; const s = (H.state().settings || {}); return s.timers || 'normal'; } catch (e) { return 'normal'; }
    },
    allOpen() { try { return !!(H && H.contentUnlocked && H.contentUnlocked(ID)); } catch (e) { return false; } },
    flag(k) { const d = {}; d[k] = true; saveProg(d); },
    flagged(k) { return !!prog()[k]; }, // earn flags the hub wardrobe checks (completed, hoplite, medusa)
    timeScale() { const t = API.timers(); return t === 'relaxed' ? 0.6 : t === 'off' ? 0 : 1; },
    boat() {
      try { if (H && H.boat) return Object.assign({}, DEFAULT_BOAT, H.boat()); } catch (e) {}
      return Object.assign({}, DEFAULT_BOAT);
    },
    gems() {
      try { if (H && H.gems) return H.gems(); } catch (e) {}
      return prog().fallbackGems || 0;
    },
    addGems(n, reason) {
      if (!n) return;
      try { if (H && H.addGems) return H.addGems(n, reason, ID); } catch (e) {}
      saveProg({ fallbackGems: (prog().fallbackGems || 0) + n });
    },
    unlock(item) {
      try { if (H && H.unlock) return H.unlock(ID, item); } catch (e) {}
      const u = prog().unlocks || {}; u[item] = true; saveProg({ unlocks: u });
    },
    awardTrophy(id) {
      const t = prog().trophies || {};
      const isNew = !t[id];
      t[id] = t[id] || Date.now(); saveProg({ trophies: t });
      try { const T = (G.TROPHIES || []).find((x) => x.id === id) || {}; if (H && H.awardTrophy) H.awardTrophy(ID, id, { title: T.name, desc: T.desc }); } catch (e) {}
      return isNew;
    },
    trophies() { return prog().trophies || {}; },
    // Save slots live in the game's own progress record.
    slots() { return prog().slots || {}; },
    loadSlot(n) { return (prog().slots || {})[n] || null; },
    saveSlot(n, data) {
      const slots = prog().slots || {}; slots[n] = data;
      const best = Object.values(slots).reduce((m, s) => Math.max(m, totalStars(s)), 0);
      const completed = Object.values(slots).some((s) => s && s.feastDone);
      saveProg({ slots, lastSlot: n, stars: best, completed: completed || !!prog().completed, played: true });
    },
    clearSlot(n) { const slots = prog().slots || {}; delete slots[n]; saveProg({ slots }); },
    lastSlot() { return prog().lastSlot || 1; }
  };
  function totalStars(s) { if (!s || !s.stars) return 0; return Object.values(s.stars).reduce((a, b) => a + b, 0); }
  API.totalStars = totalStars;
  G.api = API;
})();
