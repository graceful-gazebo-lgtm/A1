// Voyage of the Gods: screens, save slots, the sea map, story scenes and results.
(function () {
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const api = G.api, art = G.art, audio = G.audio;
  const ALL = G.ISLANDS.concat([G.FEAST, G.BONUS]);
  const byId = (id) => ALL.find((i) => i.id === id);
  G.games = G.games || {};

  let slotN = 1, S = null; // current slot data

  // ---------- stage scaling ----------
  function fit() {
    const s = Math.min(window.innerWidth / 1180, window.innerHeight / 820);
    $('stage').style.transform = 'translate(-50%, -50%) scale(' + s + ')';
  }
  window.addEventListener('resize', fit);

  // ---------- screens ----------
  function show(id) {
    AviVoice.stop();
    document.querySelectorAll('.screen').forEach((s) => {
      const on = s.id === id;
      if (on && s.hidden) { s.classList.remove('enter'); void s.offsetWidth; s.classList.add('enter'); }
      s.hidden = !on;
    });
    const t = $('toast'); if (t) t.hidden = true;
  }
  function save() { S.updated = Date.now(); api.saveSlot(slotN, S); }
  function newSlot() {
    return { started: Date.now(), at: 'ithaca', tokens: {}, stars: {}, cards: {}, pots: {}, seen: {}, lexicon: {}, picks: {}, introDone: false, feastDone: false, bonusDone: false };
  }
  const islandStars = () => G.ROUTE.reduce((a, id) => a + (S.stars[id] || 0), 0);
  const allStars = () => api.totalStars(S);

  function isOpen(id) {
    if (api.allOpen()) return true;
    if (id === 'olympus') return G.ROUTE.every((r) => S.tokens[r]) && islandStars() >= G.FEAST_STARS;
    if (id === 'underworld') return S.feastDone;
    const i = G.ROUTE.indexOf(id);
    return i === 0 || !!S.tokens[G.ROUTE[i - 1]];
  }

  // ---------- title ----------
  function title() {
    show('title');
    if (art.url('greece_bg_title')) { art.bg($('title'), 'title'); $('title').classList.add('art'); }
    const box = $('slots'); box.innerHTML = '';
    [1, 2].forEach((n) => {
      const d = api.loadSlot(n);
      const c = el('div', 'slot-card');
      if (d) {
        const tokens = Object.keys(d.tokens || {}).length;
        c.innerHTML = '<h3>Voyage ' + n + '</h3><p>' + tokens + ' of 9 tokens · ' + api.totalStars(d) + ' stars' + (d.feastDone ? ' · Feast done!' : '') + '</p>';
        const go = el('button', 'btn primary', 'Continue'); go.onclick = () => start(n, d);
        const del = el('button', 'btn ghost small', 'Start over');
        del.onclick = () => confirmBox('Start Voyage ' + n + ' over? Its stars and cards will be erased.', () => { api.clearSlot(n); title(); });
        c.append(go, del);
      } else {
        c.innerHTML = '<h3>Voyage ' + n + '</h3><p>A brand-new adventure.</p>';
        const go = el('button', 'btn primary', 'New voyage'); go.onclick = () => start(n, null);
        c.append(go);
      }
      box.append(c);
    });
  }

  function start(n, data) {
    slotN = n; S = data || newSlot();
    S.lexicon = S.lexicon || {}; S.seen = S.seen || {}; S.pots = S.pots || {};
    save();
    if (!S.introDone) {
      story(G.INTRO, 'ithaca', () => { S.introDone = true; save(); map(); });
    } else map();
  }

  // ---------- sea map ----------
  function map(arrivedAt) {
    show('map');
    const m = $('mapArea'); m.innerHTML = '';
    art.bg(m, 'seamap');
    if (!art.url('greece_bg_seamap')) m.classList.add('ph-map'); else m.classList.remove('ph-map');
    // voyage trail: dashed line through the islands already won, glowing line to the next one
    const HOME = G.HOME;
    const won = [HOME].concat(G.ROUTE.filter((id) => S.tokens[id]).map(byId));
    const nextId = G.ROUTE.find((id) => !S.tokens[id]) || (S.feastDone ? (S.bonusDone ? null : 'underworld') : 'olympus');
    const nextIsl = nextId && byId(nextId);
    const path = (pts) => 'M' + pts.map((p) => p.x + ' ' + p.y).join(' L');
    let svg = '<svg class="route" viewBox="0 0 1180 820">';
    if (won.length > 1) svg += '<path d="' + path(won) + '" fill="none" stroke="rgba(255,240,200,.75)" stroke-width="4" stroke-dasharray="3 12" stroke-linecap="round"/>';
    if (nextIsl && isOpen(nextId)) svg += '<path class="next-leg" d="' + path([won[won.length - 1], nextIsl]) + '" fill="none" stroke="#ffd166" stroke-width="5" stroke-dasharray="10 12" stroke-linecap="round"/>';
    svg += '</svg>';
    m.insertAdjacentHTML('beforeend', svg);
    // Ithaca (home)
    const home = el('div', 'isle home done', '<div class="dot">' + (art.url('greece_marker_ithaca') ? '<img class="pic" src="' + art.url('greece_marker_ithaca') + '" alt="">' : '🏠') + '</div><b>Ithaca</b>'); home.style.left = HOME.x + 'px'; home.style.top = HOME.y + 'px'; m.append(home);
    ALL.forEach((isl) => {
      if (isl.id === 'underworld' && !S.feastDone && !api.allOpen()) return;
      const open = isOpen(isl.id);
      const done = S.tokens[isl.id] || (isl.id === 'olympus' && S.feastDone);
      const n = el('button', 'isle' + (open ? '' : ' locked') + (done ? ' done' : '') + (isl.id === nextId && open && !done ? ' next' : ''));
      n.style.left = isl.x + 'px'; n.style.top = isl.y + 'px';
      const st = S.stars[isl.id] || 0;
      const pic = open && art.url('greece_marker_' + isl.id); // painted place picture (Olympus) instead of an emoji icon
      const face = pic || (open && !isl.icon && art.url(art.charName(isl.char)));
      n.innerHTML = '<div class="dot">' + (!open ? (art.url('greece_cloud_3') ? '<img src="' + art.url('greece_cloud_3') + '" alt="" style="width:62px;height:auto">' : '☁️') : face ? '<img' + (pic ? ' class="pic"' : '') + ' src="' + face + '" alt="">' : (isl.icon || art.emoji(isl.char))) + '</div><b>' + isl.name + '</b><span class="mini-stars">' + (open ? starStr(st) : '') + '</span>';
      n.onclick = () => {
        audio.unlock();
        if (!open) {
          audio.sfx('bad');
          if (isl.id === 'olympus') {
            const missing = G.ROUTE.filter((r) => !S.tokens[r]).length;
            toast(missing ? 'Olympus opens when you have all 9 tokens. ' + missing + ' to go!' : 'Olympus needs ' + G.FEAST_STARS + ' island stars. You have ' + islandStars() + '. Replay islands to earn more!');
          } else toast('The mist is too thick. Win the island before this one first.');
          return;
        }
        travel(isl);
      };
      m.append(n);
    });
    // boat
    const at = byId(S.at) || G.HOME;
    const b = el('div', 'map-boat');
    const bc = art.boatCanvas(api.boat(), 96);
    if (bc) b.append(bc); else b.innerHTML = art.boat(api.boat(), 110);
    b.style.left = at.x + 'px'; b.style.top = at.y + 'px';
    m.append(b);
    $('hudStars').textContent = '⭐ ' + allStars();
    $('hudGems').textContent = '💎 ' + api.gems();
    $('hudTokens').textContent = '🏺 ' + G.ROUTE.filter((r) => S.tokens[r]).length + '/9';
    // first-time hint
    if (!S.tokens.delos) toast('Tap Delos to set sail!', 3500);
  }
  function starStr(n) { return '★'.repeat(n) + '☆'.repeat(3 - n); }

  function travel(isl) {
    const from = byId(S.at) || G.HOME;
    const sailKind = G.SAIL_LEGS[isl.id];
    const arrive = () => { S.at = isl.id; save(); islandIntro(isl); };
    if (S.at === isl.id) return islandIntro(isl);
    if (sailKind) {
      show('sail');
      // The first crossing of each sea pays every drachma as a Gem. After that it is a small tip, so sailing back and
      // forth is not a faster way to fill the wallet than playing the islands (a good run collects 60 or more).
      const sailedKey = 'sailed_' + sailKind, again = api.flagged(sailedKey);
      G.sail.start($('sailArea'), { kind: sailKind, timeScale: api.timeScale(), boat: api.boat(), again,
        onDone: (r) => {
          const pay = again ? Math.min(G.GEMS.sailAgainMax, Math.ceil(r.coins / 12)) : r.coins;
          if (pay) api.addGems(pay, again ? 'sail run (again)' : 'sail run');
          if (!again) api.flag(sailedKey);
          if (sailKind === 'sirens' && !S.cards.sirens) { S.cards.sirens = true; save(); checkBeastKeeper(); cardPopup('sirens', arrive); }
          else arrive();
        } });
      return;
    }
    // quick glide on the map
    const b = document.querySelector('.map-boat');
    audio.sfx('splash');
    b.animate([{ left: from.x + 'px', top: from.y + 'px' }, { left: isl.x + 'px', top: isl.y + 'px' }], { duration: 900, easing: 'ease-in-out', fill: 'forwards' });
    setTimeout(arrive, 950);
  }

  // ---------- island: story then rounds ----------
  function islandIntro(isl) {
    if (!S.seen[isl.id]) story(isl.story, isl.id, () => { S.seen[isl.id] = true; save(); rounds(isl); }, isl.id);
    else rounds(isl);
  }

  function rounds(isl) {
    show('rounds');
    art.bg($('rounds'), isl.id);
    $('roundsTitle').textContent = isl.name;
    $('roundsWho').textContent = isl.who;
    $('roundsHow').textContent = isl.howTo;
    const ch = $('roundsChar'); ch.innerHTML = ''; ch.append(art.char(isl.char));
    const box = $('roundCards'); box.innerHTML = '';
    const won = S.stars[isl.id] || 0;
    isl.rounds.forEach((label, i) => {
      const k = i + 1, open = k <= won + 1, done = k <= won;
      const c = el('button', 'round-card' + (done ? ' done' : '') + (open ? '' : ' locked'));
      c.innerHTML = '<div class="rstar">' + (done ? '★' : '☆') + '</div><b>Round ' + k + '</b><span>' + label + '</span>' + (k === 1 && !done ? '<em>Wins the token</em>' : '');
      c.onclick = () => { if (!open) { audio.sfx('bad'); toast('Win round ' + (k - 1) + ' first.'); return; } play(isl, k); };
      box.append(c);
    });
    // hidden drachma pot
    const pot = $('pot');
    if (art.url('greece_item_pot') && !pot.querySelector('img')) pot.innerHTML = '<img src="' + art.url('greece_item_pot') + '" alt="">';
    pot.hidden = !!S.pots[isl.id] || isl.id === 'olympus';
    pot.style.left = (180 + ((isl.x * 7) % 700)) + 'px';
    pot.onclick = () => { S.pots[isl.id] = true; save(); api.addGems(G.GEMS.potPerIsland, 'drachma pot'); audio.sfx('coin'); toast('You found a hidden pot of drachmas! +' + G.GEMS.potPerIsland + ' 💎'); pot.hidden = true; };
  }

  let noHelp = false; // ?nohelp=1 on a test link skips the how-to-play card
  function play(isl, k) {
    show('play');
    $('playTitle').textContent = isl.name + ' · Round ' + k;
    const host = $('playArea'); host.innerHTML = '';
    art.bg(host, isl.id);
    let hintFn = null, finished = false;
    $('hintBtn').hidden = true;
    const ctx = {
      round: k, island: isl, timeScale: api.timeScale(), host,
      setHint(fn) { hintFn = fn; $('hintBtn').hidden = !fn; },
      toast, sfx: audio.sfx, note: audio.note, art,
      trophy(id) { award(id); },
      bonk(msg) { audio.sfx('bonk'); bonkFlash(msg); },
      done(result) { if (finished) return; finished = true; cleanup(); roundWon(isl, k, result || {}); },
      quit() { cleanup(); rounds(isl); }
    };
    $('hintBtn').onclick = () => { audio.sfx('tap'); if (hintFn) hintFn(); };
    let stopFn = null;
    const cleanup = () => { if (stopFn) { try { stopFn(); } catch (e) {} stopFn = null; } };
    $('quitBtn').onclick = () => { cleanup(); finished = true; rounds(isl); };
    const g = G.games[isl.game];
    if (!g) { host.append(el('div', 'empty', 'This mini-game is being built.')); return; }
    // Short "how to play" card before every mini-game (Julian, Dec 18): goal, how it works, what this round adds.
    const begin = () => { if (!finished) stopFn = g.start(host, ctx) || null; };
    const b = G.BRIEF[isl.game];
    if (!b || noHelp) return begin();
    const m = el('div', 'modal brief-modal');
    const box = el('div', 'brief');
    const face = art.url(art.charName ? art.charName(isl.char) : 'greece_char_' + isl.char);
    box.innerHTML = (face ? '<img class="brief-face" src="' + face + '" alt="">' : '') +
      '<div class="kicker">' + isl.name + ' · Round ' + k + ' · How to play</div>' +
      '<h2>' + b.title + '</h2>' +
      '<div class="brief-goal"><b>Goal:</b> ' + b.goal + '</div>' +
      '<ul>' + b.how.map((x) => '<li>' + x + '</li>').join('') + '</ul>' +
      (b.rounds && b.rounds[k - 1] ? '<div class="brief-round"><b>This round:</b> ' + b.rounds[k - 1] + '</div>' : '');
    const go = el('button', 'btn primary', "Let's go!");
    go.onclick = () => { audio.sfx('tap'); m.remove(); begin(); };
    box.append(go); m.append(box); host.append(m);
    const oldClean = cleanup; // leaving while the card is up
    $('quitBtn').onclick = () => { m.remove(); oldClean(); finished = true; rounds(isl); };
  }

  function roundWon(isl, k, result) {
    const prev = S.stars[isl.id] || 0;
    const firstWin = k > prev;
    let gems = 0, newCard = null, newToken = false;
    if (firstWin) { S.stars[isl.id] = k; gems += G.GEMS.perNewStar; } else gems += G.GEMS.perReplayRound;
    if (k === 1 && firstWin) {
      if (isl.id === 'olympus') { /* feast handled after round 3 */ }
      else { S.tokens[isl.id] = true; newToken = true; }
      if (isl.card && !S.cards[isl.card]) { S.cards[isl.card] = true; newCard = isl.card; }
      if (isl.id === 'strait' && !S.cards.charybdis) S.cards.charybdis = true;
      if (isl.id === 'gorgon') { api.unlock('hat:medusa'); api.flag('medusa'); }
      if (isl.id === 'delos') award('first_voyage');
      if (isl.id === 'underworld') S.bonusDone = true;
    }
    const feastNow = isl.id === 'olympus' && k === 3 && !S.feastDone;
    if (feastNow) { S.feastDone = true; S.tokens.olympus = true; api.unlock('outfit:sailor'); api.unlock('hat:laurel'); award('feast_of_olympus'); }
    if (allStars() >= 18) { api.unlock('outfit:hoplite'); api.flag('hoplite'); award('hoplite'); }
    save();
    api.addGems(gems, isl.id + ' round ' + k);
    checkBeastKeeper();
    audio.sfx('win');
    results(isl, k, { firstWin, gems, newCard, newToken, feastNow });
  }

  function checkBeastKeeper() { if (G.CARDS.every((c) => S.cards[c.id])) award('beast_keeper'); }

  function results(isl, k, r) {
    show('results');
    art.bg($('results'), isl.id);
    const box = $('resultsBox'); box.innerHTML = '';
    $('results').querySelectorAll('.results-avi').forEach((e) => e.remove());
    if (art.url(art.charName('avi', 'cheer'))) { const a = art.char('avi', 'cheer'); a.classList.add('results-avi'); $('results').append(a); }
    const stars = S.stars[isl.id] || 0;
    box.append(el('h2', '', r.firstWin ? (k === 1 && isl.id !== 'olympus' ? 'Token won!' : 'Round ' + k + ' complete!') : 'Nice replay!'));
    box.append(el('div', 'big-stars', starStr(stars)));
    if (k === (isl.id === 'olympus' ? 3 : 1) && r.firstWin && isl.win) { const w = el('p', 'win-line'); w.innerHTML = lexify(isl.win); box.append(w); AviVoice.say([{ who: isl.char, text: isl.win }]); }
    if (r.newToken) { const tu = art.url('greece_token_' + isl.id); box.append(el('p', 'reward', tu ? '<img class="token-img" src="' + tu + '" alt=""><br>' + isl.token : '🏺 ' + isl.token)); }
    box.append(el('p', 'reward', '💎 +' + r.gems + ' Gems'));
    const row = el('div', 'row center');
    const next = el('button', 'btn primary', k < 3 ? 'Round ' + (k + 1) : 'Back to the map');
    next.onclick = () => {
      if (r.feastNow) return story(G.endingPages(S.picks), 'olympus', () => map());
      if (r.newCard) return cardPopup(r.newCard, () => (k < 3 ? play(isl, k + 1) : map()));
      k < 3 ? play(isl, k + 1) : map();
    };
    const back = el('button', 'btn', 'Map');
    back.onclick = () => (r.newCard ? cardPopup(r.newCard, () => map()) : r.feastNow ? story(G.endingPages(S.picks), 'olympus', () => map()) : map());
    row.append(back, next); box.append(row);
    audio.sfx('star');
    if (G.fx && r.firstWin) G.fx.confetti();
  }

  // ---------- story pages ----------
  function story(pages, bgId, onDone, islandId) {
    show('story');
    let i = 0;
    const page = () => {
      const p = pages[i];
      art.bg($('story'), p.bg || bgId);
      const ch = $('storyChar'); ch.innerHTML = '';
      if (p.who && p.who !== 'narrator') ch.append(art.char(p.who, p.who === 'glaukos' ? owlPose(p.text) : p.pose));
      // Avi stands on the left once his art is in
      const av = $('storyAvi'); av.innerHTML = '';
      if (art.url(art.charName('avi'))) av.append(art.char('avi', p.avi || (p.choices ? 'point' : /\b(oh no|uh-oh|yikes|scary|danger|beware|growl|roar)/i.test(p.text) ? 'worried' : 'idle')));
      $('storyName').textContent = (G.CHARS[p.who] || {}).name || '';
      $('storyText').innerHTML = lexify(p.text);
      let said = [{ who: p.who, text: p.text }];
      const speak = () => AviVoice.say(said);
      $('storyVoice').replaceChildren(AviVoice.button(speak)); speak();
      const btns = $('storyBtns'); btns.innerHTML = '';
      const next = () => { audio.sfx('page'); i++; if (i < pages.length) page(); else onDone(); };
      if (p.choices) {
        p.choices.forEach((c, ci) => {
          const b = el('button', 'btn choice', c.label);
          b.onclick = () => {
            audio.unlock(); audio.sfx('tap');
            if (islandId && S) { S.picks = Object.assign({}, S.picks, { [islandId]: ci }); save(); } // the guests remember this at the feast
            $('storyText').innerHTML = lexify(c.reply);
            const by = c.who || p.who;
            if (by !== p.who) { $('storyName').textContent = (G.CHARS[by] || {}).name || ''; $('storyChar').innerHTML = ''; $('storyChar').append(art.char(by)); } // someone else answers
            said = [{ who: by, text: c.reply }]; speak();
            if ($('storyAvi').firstChild) { $('storyAvi').innerHTML = ''; $('storyAvi').append(art.char('avi', 'cheer')); }
            btns.innerHTML = '';
            const n = el('button', 'btn primary', 'Next ▸'); n.onclick = next; btns.append(n);
          };
          btns.append(b);
        });
      } else {
        const n = el('button', 'btn primary', i < pages.length - 1 ? 'Next ▸' : "Let's go!"); n.onclick = () => { audio.unlock(); next(); }; btns.append(n);
      }
    };
    page();
  }

  function owlPose(t) {
    if (/\b(ha|haha|hoo hoo|joke|giggle|laugh|funny)\b/i.test(t)) return 'laugh';
    if (/\b(oh no|whoa|yikes|eek|careful|look out|run|duck)\b|!!/i.test(t)) return 'shocked';
    return 'talk';
  }
  // [[word|definition]] -> tappable word
  function lexify(t) {
    return t.replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, (m, w, d) => '<button class="lex" data-def="' + d.replace(/"/g, '&quot;') + '">' + w + '</button>');
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.lex'); if (!b) return;
    audio.sfx('tap');
    const word = b.textContent, def = b.dataset.def;
    if (S) { S.lexicon[word] = def; save(); }
    toast('<b>' + word + '</b>: ' + def, 4000);
  });

  // ---------- Book of Beasts ----------
  function book() {
    show('book');
    const g = $('bookGrid'); g.innerHTML = '';
    G.CARDS.forEach((c) => {
      const have = S.cards[c.id];
      const b = el('button', 'beast' + (have ? '' : ' locked'));
      b.innerHTML = '<div class="beast-art">' + (have ? cardArt(c.id) : '?') + '</div><b>' + (have ? c.name : '???') + '</b>';
      b.onclick = () => { if (have) cardPopup(c.id); else { audio.sfx('bad'); toast('Not found yet. Keep sailing!'); } };
      g.append(b);
    });
    $('bookCount').textContent = Object.keys(S.cards).filter((k) => G.CARDS.some((c) => c.id === k)).length + ' of 10 found';
  }
  function cardArt(id) {
    const u = art.url('greece_card_' + id);
    if (u) return '<img src="' + u + '" alt="">';
    const ch = G.CHARS[id] || { emoji: id === 'charybdis' ? '🌀' : id === 'sirens' ? '🧜‍♀️' : '❓' };
    return '<span class="pot-ph">' + (id === 'charybdis' ? '🌀' : id === 'sirens' ? '🧜‍♀️' : ch.emoji) + '</span>';
  }
  function cardPopup(id, after) {
    const c = G.CARDS.find((x) => x.id === id);
    const m = el('div', 'modal');
    const s = el('div', 'card-big');
    s.innerHTML = '<div class="kicker">' + (after ? 'New Book of Beasts card!' : 'Book of Beasts') + '</div>' +
      '<div class="card-frame"><div class="beast-art big">' + cardArt(id) + '</div>' +
      '<div class="card-info"><h2>' + c.name + '</h2><div class="say">Say it: ' + c.say + '</div>' +
      '<div class="stats">' + Object.entries(c.stats).map(([k, v]) => '<div><span>' + k + '</span><i style="width:' + v * 10 + '%"></i><b>' + v + '</b></div>').join('') + '</div>' +
      '<ul>' + c.facts.map((f) => '<li>' + f + '</li>').join('') + '</ul>' +
      '<p class="note">Avi says: "' + c.note + '"</p></div></div>';
    const ok = el('button', 'btn primary', after ? 'Add to my book' : 'Close');
    ok.onclick = () => { m.remove(); if (after) after(); };
    s.append(ok); m.append(s); $('stage').append(m);
    audio.sfx('star');
  }

  // ---------- trophies ----------
  function award(id) {
    if (!api.awardTrophy(id)) return;
    const t = G.TROPHIES.find((x) => x.id === id);
    const u = art.url('greece_trophy_' + id);
    toast((u ? '<img class="toast-trophy" src="' + u + '" alt="">' : '🏆 ') + 'Trophy: <b>' + t.name + '</b>', 3500);
  }

  // ---------- little UI helpers ----------
  let toastTimer = null;
  function toast(html, ms) {
    const t = $('toast'); t.innerHTML = html; t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, ms || 2600);
  }
  function bonkFlash(msg) {
    const f = el('div', 'bonk', '💫 ' + (msg || 'Bonk!'));
    $('stage').append(f); setTimeout(() => f.remove(), 1200);
  }
  function confirmBox(text, yes) {
    const m = el('div', 'modal'), s = el('div', 'sheet small');
    s.append(el('p', '', text));
    const row = el('div', 'row');
    const no = el('button', 'btn', 'Cancel'); no.onclick = () => m.remove();
    const y = el('button', 'btn warn', 'Yes'); y.onclick = () => { m.remove(); yes(); };
    row.append(no, y); s.append(row); m.append(s); $('stage').append(m);
  }
  G.ui = { toast, el };

  // ---------- pause ----------
  function pause() {
    AviVoice.stop();
    const m = el('div', 'modal'), s = el('div', 'sheet small');
    s.append(el('h2', '', 'Paused'));
    const add = (label, fn, cls) => { const b = el('button', 'btn ' + (cls || ''), label); b.onclick = () => { m.remove(); fn && fn(); }; s.append(b); };
    add('Resume', null, 'primary');
    add('Book of Beasts', () => book());
    add('Words I found', () => words());
    add('Sea map', () => map());
    add('Save and go to the hub', () => { location.href = '../../'; });
    m.append(s); $('stage').append(m);
  }
  function words() {
    const m = el('div', 'modal'), s = el('div', 'sheet');
    s.append(el('h2', '', 'Words I found'));
    const list = Object.entries(S.lexicon);
    s.append(el('div', 'words', list.length ? list.map(([w, d]) => '<p><b>' + w + '</b>: ' + d + '</p>').join('') : '<p>Tap the underlined words in the story to collect them.</p>'));
    const ok = el('button', 'btn primary', 'Close'); ok.onclick = () => m.remove(); s.append(ok);
    m.append(s); $('stage').append(m);
  }

  // ---------- boot ----------
  async function boot() {
    api.requireUnlock();
    fit();
    await art.init();
    if (G.fx) G.fx.init();
    document.addEventListener('pointerdown', () => audio.unlock(), { once: true });
    window.addEventListener('hub:break', (e) => { G.paused = !!(e.detail && e.detail.on); });
    $('mapPause').onclick = pause;
    $('bookBtn').onclick = () => { audio.sfx('tap'); book(); };
    $('bookBack').onclick = () => map();
    $('roundsBack').onclick = () => map();
    // Test links: ?play=<islandId>&round=<1-3> jumps straight into a mini-game; ?sail=storm|sirens runs a sail leg.
    const q = new URLSearchParams(location.search);
    const qp = q.get('play'), qs = q.get('sail');
    noHelp = q.get('nohelp') === '1';
    // They only work while the hub's tester mode is on, so Avi's voyage is never skipped ahead.
    if (((qp && byId(qp)) || qs === 'storm' || qs === 'sirens') && window.Hub && Hub.isTester()) {
      slotN = 1; S = api.loadSlot(1) || newSlot();
      S.lexicon = S.lexicon || {}; S.seen = S.seen || {}; S.pots = S.pots || {}; S.introDone = true;
      if (qs) {
        show('sail');
        G.sail.start($('sailArea'), { kind: qs, timeScale: api.timeScale(), boat: api.boat(), onDone: () => map() });
      } else {
        S.seen[qp] = true;
        play(byId(qp), Math.max(1, Math.min(3, parseInt(q.get('round'), 10) || 1)));
      }
      return;
    }
    title();
  }
  G.main = { debugWin: (id, k) => roundWon(byId(id), k, {}), map, rounds: (id) => rounds(byId(id)), play: (id, k) => play(byId(id), k), state: () => S, book, start };
  document.addEventListener('DOMContentLoaded', boot);
})();
