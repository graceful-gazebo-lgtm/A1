// Circus Maximus: screens, career, saving and hub rewards. The race itself is in race.js.
import * as D from './data.js';
import { Track } from './path.js';
import { teamStats, targetTimes } from './sim.js';
import { createRace } from './race.js';
import { sfx, playMusic, stopMusic, ac } from './sfx.js';
import { warmupSet, PASS_MARK } from './learn.js';
import * as FX from './fx.js';
import { createBanter } from './banter.js';

const Hub = window.Hub, GAME = 'rome';
const $ = (id) => document.getElementById(id);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ord = (n) => n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');
const starStr = (n, of = 3) => '★'.repeat(n) + '☆'.repeat(Math.max(0, of - n));
const COLOURS = { red: '#c43c2c', blue: '#2f6fb0', green: '#2f8f4e', white: '#f4efe6', gold: '#e8c04a', purple: '#7b4bc4' };
const WHO = {
  lucius: { name: 'Old Lucius', img: 'assets/lucius.jpg' }, brutus: { name: 'Brutus', img: 'assets/brutus.jpg' },
  tiberius: { name: 'Tiberius Tumbleweed', face: '😤', bg: '#c43c2c' }, emperor: { name: 'The Emperor', img: 'assets/emperor.jpg' },
  diocles: { name: 'The ghost of Diocles', img: 'assets/diocles.jpg', cls: 'ghost' }
};

// ---------------------------------------------------------------- saved progress
let S;
function load() {
  S = Object.assign({ events: {}, stars: 0, seen: {}, horseNames: null, faction: null, champ: { round: 0, points: {}, finished: false, done: false },
    teamBiga: null, teamQuad: null, beatBrutus: {}, puzzles: {}, lapQ: 0, fails: {}, factsSeen: [], form: 0, trainings: 0, choice: null, tilt: false, tab: 0, quadDriven: false }, Hub.progress(GAME));
}
function totalStars() { return D.ALL_EVENTS.reduce((n, e) => n + ((S.events[e.id] || {}).stars || 0), 0); }
function save() { S.stars = totalStars(); S.played = true; if (S.faction) S.factionColor = D.faction(S.faction).color; Hub.saveProgress(GAME, S); }
const passed = (id) => !!(S.events[id] || {}).passed;
const unlockedAll = () => Hub.contentUnlocked(GAME);
function fmt(text) {
  const n = S.horseNames || { a: 'Biscuit', b: 'Porridge' };
  return esc(text).replace(/\{A\}/g, esc(n.a)).replace(/\{B\}/g, esc(n.b))
    .replace(/\{F\}/g, D.faction(S.faction).name).replace(/\{BF\}/g, D.faction(D.brutusFaction(S.faction)).name)
    .replace(/\[([a-z]+)\]/gi, (m, w) => D.WORDS[w.toLowerCase()] ? `<button class="word" data-w="${w.toLowerCase()}">${w}</button>` : w);
}
function horseName(id) { if (id === 'starter_a') return (S.horseNames || {}).a || 'Starter 1'; if (id === 'starter_b') return (S.horseNames || {}).b || 'Starter 2'; return D.HORSES[id].name; }

// ---------------------------------------------------------------- screens
function show(id) {
  AviVoice.stop();
  document.querySelectorAll('.screen').forEach((s) => {
    const on = s.id === id;
    if (on && s.hidden) { s.classList.remove('enter'); void s.offsetWidth; s.classList.add('enter'); }
    s.hidden = !on;
  });
}
function fit() { const s = Math.min(innerWidth / 1180, innerHeight / 820); $('stage').style.transform = `translate(-50%, -50%) scale(${s})`; }
let toastT = 0;
function toast(text, cls) {
  const t = $('toast'); t.textContent = text; t.className = 'show ' + (cls || ''); clearTimeout(toastT); toastT = setTimeout(() => { t.className = ''; }, 1700);
}
// ---- what the other drivers shout during a race (banter.js) ----
let chatter = null, shoutT = 0;
function shout({ who, text }) {
  const w = WHO[who], r = D.RIVALS[who] || {}, b = $('shout');
  b.innerHTML = (w && w.img ? `<img src="${w.img}" class="${w.cls || ''}" alt="">` : '') + `<div><b>${esc(r.short || who)}</b>${esc(text)}</div>`;
  b.className = 'show'; clearTimeout(shoutT); shoutT = setTimeout(hushShout, 4200);
  if (window.AviVoice) AviVoice.say([{ who, text }]);
}
function hushShout() { $('shout').className = ''; }
function wordPopup(w) {
  const d = D.WORDS[w]; if (!d) return;
  sfx.tap();
  const p = $('wordPop'); p.innerHTML = `<h3>${w}</h3><div class="say">${esc(d.say)}</div><p>${esc(d.mean)}</p><button class="btn small">Got it</button>`;
  p.hidden = false; p.querySelector('button').onclick = () => { p.hidden = true; };
  S.wordsSeen = Array.from(new Set([...(S.wordsSeen || []), w])); save();
}
document.addEventListener('click', (e) => { const b = e.target.closest('.word'); if (b) { e.stopPropagation(); wordPopup(b.dataset.w); } });

// ---------------------------------------------------------------- story scenes
function portrait(who) {
  const w = WHO[who] || { name: who, face: '🙂', bg: '#555' };
  return w.img ? `<img src="${w.img}" class="${w.cls || ''}" alt="">` : `<div class="face" style="background:${w.bg}">${w.face}</div>`;
}
function playScene(key, done) {
  const lines = D.SCENES[key];
  if (!lines) { done && done(); return; }
  S.seen[key] = true; save();
  show('story'); playMusic('stable');
  let i = 0;
  const speak = () => { if (lines[i]) AviVoice.say([lines[i]]); };
  $('storyVoice').replaceChildren(AviVoice.button(speak));
  const step = () => {
    if (i >= lines.length) { done && done(); return; }
    const L = lines[i];
    $('storyChar').innerHTML = portrait(L.who);
    $('storyName').textContent = (WHO[L.who] || {}).name || L.who;
    $('storyText').innerHTML = fmt(L.text);
    speak();
    const btns = $('storyBtns'); btns.innerHTML = '';
    if (L.choice) {
      L.choice.forEach((c) => { const b = el('button', 'btn primary', esc(c.label)); b.onclick = () => { sfx.good(); S.choice = c.set; if (c.set === 'oats') Hub.addGems(10, 'Fresh oats deal', GAME); save(); i++; step(); }; btns.append(b); });
    } else {
      const b = el('button', 'btn primary', i === lines.length - 1 ? 'Continue ▸' : 'Next ▸'); b.onclick = () => { sfx.tap(); i++; step(); }; btns.append(b);
    }
  };
  step();
}

// ---------------------------------------------------------------- title, naming, faction
function title() {
  show('title'); playMusic('stable');
  const started = !!S.horseNames && !!S.faction;
  $('playBtn').textContent = started ? 'Continue ▸' : 'Start your career ▸';
  $('playBtn').onclick = () => { ac(); sfx.tap(); if (!started) playScene('intro', naming); else stable(); };
}
function naming() {
  show('naming');
  const a = $('nameA'), b = $('nameB');
  a.value = (S.horseNames || {}).a || ''; b.value = (S.horseNames || {}).b || '';
  const chips = $('nameIdeas'); chips.innerHTML = '';
  D.NAME_IDEAS.forEach((n) => { const c = el('button', 'chip', esc(n)); c.onclick = () => { sfx.tap(); if (!a.value.trim()) a.value = n; else if (!b.value.trim()) b.value = n; else b.value = n; }; chips.append(c); });
  $('nameGo').onclick = () => {
    const A = a.value.trim().slice(0, 16), B = b.value.trim().slice(0, 16);
    if (!A || !B) { toastScreen('nameMsg', 'Give both horses a name!'); return; }
    if (A.toLowerCase() === B.toLowerCase()) { toastScreen('nameMsg', 'They need two different names.'); return; }
    sfx.whinny(); S.horseNames = { a: A, b: B }; save();
    if (!S.faction) playScene('faction', factionPick); else stable();
  };
}
function toastScreen(id, text) { const m = $(id); m.textContent = text; m.classList.add('flash'); setTimeout(() => m.classList.remove('flash'), 600); }
function factionPick() {
  show('factionScreen');
  const box = $('factions'); box.innerHTML = '';
  D.FACTIONS.forEach((f) => {
    const c = el('button', 'faction-card', `<div class="flag" style="background:${f.color}"></div><h3>The ${f.name}</h3>`);
    c.onclick = () => { sfx.good(); S.faction = f.id; save(); stable(); };
    box.append(c);
  });
}

// ---------------------------------------------------------------- unlocks
function circuitOpen(ci) {
  if (ci === 0 || unlockedAll()) return true;
  const prev = D.CIRCUITS[ci - 1], cup = prev.events[prev.events.length - 1].id;
  return passed(cup) && totalStars() >= D.CIRCUITS[ci].starsNeeded;
}
function eventOpen(ev) {
  if (!circuitOpen(ev.ci)) return false;
  if (unlockedAll()) return true;
  if (ev.ei === 0) return true;
  const prev = D.CIRCUITS[ev.ci].events[ev.ei - 1];
  if (ev.type === 'champ' && ev.round > 1 && !S.champ.done) return S.champ.round >= ev.round - 1 && !S.champ.finished;
  if (ev.type === 'champ' && ev.round === 1 && S.champ.finished && !S.champ.done) return false;
  return passed(prev.id);
}
const allPassed = () => D.ALL_EVENTS.every((e) => passed(e.id));
const legendOpen = () => totalStars() >= 48 || (unlockedAll() && S.champion);

// ---------------------------------------------------------------- horses and team
function ownedHorses() {
  const ids = ['starter_a', 'starter_b'];
  if (S.seen.n1 || circuitOpen(2) || unlockedAll()) ids.push('gift_a', 'gift_b');
  (Hub.stable().horses || []).forEach((h) => { if (D.HORSES[h] && !ids.includes(h)) ids.push(h); });
  return ids;
}
const horseSum = (id) => D.HORSES[id].spd + D.HORSES[id].sta + D.HORSES[id].han;
function team(quad) {
  const own = ownedHorses(), n = quad ? 4 : 2;
  if (quad) ['gift_a', 'gift_b'].forEach((g) => { if (!own.includes(g)) own.push(g); });
  let t = (quad ? S.teamQuad : S.teamBiga) || [];
  t = t.filter((id) => own.includes(id));
  const rest = own.filter((id) => !t.includes(id)).sort((x, y) => horseSum(y) - horseSum(x));
  if (!quad && !(S.teamBiga || []).length) t = ['starter_a', 'starter_b'];
  while (t.length < n && rest.length) t.push(rest.shift());
  return t.slice(0, n);
}
function avgStats(ids) {
  const k = ['spd', 'sta', 'han'], o = {};
  k.forEach((s) => { o[s] = ids.reduce((a, id) => a + D.HORSES[id][s], 0) / ids.length; });
  return o;
}
const shoes = (n) => '<span class="shoes">' + '🧲'.repeat(0) + Array.from({ length: 5 }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('') + '</span>';

function teamScreen(back) {
  show('teamScreen');
  const quadOK = S.seen.n1 || circuitOpen(2);
  let quad = quadOK && (S.tab >= 2);
  const draw = () => {
    $('teamMode').innerHTML = '';
    [['Two horses (biga)', false], ['Four horses (quadriga)', true]].forEach(([label, q]) => {
      const b = el('button', 'tab' + (q === quad ? ' on' : ''), label + (q && !quadOK ? ' 🔒' : ''));
      b.disabled = q && !quadOK; b.onclick = () => { quad = q; sfx.tap(); draw(); }; $('teamMode').append(b);
    });
    const cur = team(quad), n = quad ? 4 : 2;
    $('teamHint').textContent = `Pick ${n} horses. Your team's speed is the average of the horses you pick. Buy more horses in the hub's Stable.`;
    const list = $('horseList'); list.innerHTML = '';
    ownedHorses().forEach((id) => {
      const h = D.HORSES[id], on = cur.includes(id);
      const c = el('button', 'horse-card' + (on ? ' on' : ''), `<div class="hpic" style="--coat:${h.coat};--mane:${h.mane}"><img src="assets/horse.jpg" alt=""></div>
        <h3>${esc(horseName(id))}</h3><div class="stat">Speed ${shoes(h.spd)}</div><div class="stat">Stamina ${shoes(h.sta)}</div><div class="stat">Handling ${shoes(h.han)}</div>
        <p>${esc(h.desc || (h.starter ? 'Slow, sleepy, loyal, and very fond of apples.' : ''))}</p>`);
      c.onclick = () => {
        sfx.tap();
        let t = cur.slice();
        if (on) { if (t.length <= 1) return; t = t.filter((x) => x !== id); }
        else { if (t.length >= n) t.shift(); t.push(id); }
        if (quad) S.teamQuad = t; else S.teamBiga = t;
        save(); draw();
      };
      list.append(c);
    });
    const st = avgStats(team(quad));
    $('teamStats').innerHTML = `Team: Speed ${st.spd.toFixed(1)} · Stamina ${st.sta.toFixed(1)} · Handling ${st.han.toFixed(1)} · Chariot level ${Hub.stable().chariotLevel}`;
  };
  draw();
  $('teamBack').onclick = () => { sfx.tap(); const t = team(quad); if (t.length < (quad ? 4 : 2)) { if (quad) S.teamQuad = team(true); else S.teamBiga = team(false); save(); } back(); };
}

// ---------------------------------------------------------------- stable (career hub)
function luciusLine() {
  if (S.champion && legendOpen() && !passed('legend') && !(S.legendWon)) return 'Every star! Something glows on the track at night. Try the Legend race…';
  if (S.champion) return 'Champion! Try Free Race, or go back and earn every star.';
  if (S.champ.finished && !S.champ.done) return 'So close! Restart the championship and try again. Practise in Free Race if you like.';
  for (const c of D.CIRCUITS) for (const e of c.events) {
    const ev = D.eventById(e.id);
    if (!passed(e.id)) {
      if (!circuitOpen(ev.ci)) return `You need ${D.CIRCUITS[ev.ci].starsNeeded} stars to enter ${D.CIRCUITS[ev.ci].name}. You have ${totalStars()}. Replay races to earn more!`;
      return `Next up: ${e.title}. ${(S.fails[e.id] || 0) >= 2 ? 'Try training your horses first, or check your team.' : 'You can do it!'}`;
    }
  }
  return 'Every event passed. Wonderful driving!';
}
function stable() {
  show('stableScreen'); playMusic('stable');
  checkStableTrophies();
  $('hudStars').textContent = `★ ${totalStars()} / 48`;
  $('hudGems').textContent = `💎 ${Hub.gems()}`;
  // circuit tabs
  const tabs = $('circuitTabs'); tabs.innerHTML = '';
  if (!circuitOpen(S.tab)) S.tab = 0;
  D.CIRCUITS.forEach((c, ci) => {
    const open = circuitOpen(ci);
    const b = el('button', 'tab' + (ci === S.tab ? ' on' : ''), open ? esc(c.name) : `🔒 ${esc(c.name)}`);
    b.style.setProperty('--accent', c.accent);
    b.onclick = () => { sfx.tap(); if (!open) { lucius(`${c.name} opens when you win the cup before it and have ${c.starsNeeded} stars.`); return; } S.tab = ci; save(); stable(); };
    tabs.append(b);
  });
  const C = D.CIRCUITS[S.tab];
  $('circuitBlurb').textContent = C.blurb;
  const cards = $('eventCards'); cards.innerHTML = '';
  C.events.forEach((e) => {
    const ev = D.eventById(e.id), rec = S.events[e.id] || {}, open = eventOpen(ev);
    const c = el('button', 'event-card' + (open ? '' : ' locked') + (rec.passed ? ' done' : ''), `
      <div class="etype" style="background:${C.accent}">${D.TYPE_LABEL[e.type]}${e.double ? ' · double points' : ''}</div>
      <h3>${esc(e.title)}</h3>
      <div class="elaps">${e.laps} lap${e.laps > 1 ? 's' : ''}${e.rivals ? ` · ${e.rivals.length + 1} chariots` : ''}</div>
      <div class="estars">${open ? starStr(rec.stars || 0) : '🔒'}</div>`);
    c.onclick = () => { if (!open) { sfx.bad(); lucius('Pass the event before this one first.'); return; } sfx.tap(); startEvent(ev); };
    cards.append(c);
  });
  // championship standings
  const champ = $('champBox');
  if (C.id === 'rome' && (S.champ.round > 0 || S.champ.done)) {
    champ.hidden = false;
    champ.innerHTML = '<h3>Championship points</h3>' + standingsHTML() +
      (S.champ.finished && !S.champ.done ? '<button class="btn small" id="restartChamp">Restart championship</button>' : '') +
      (S.champ.done ? '<div class="crown">👑 Champion of Rome</div>' : '');
    const r = $('restartChamp'); if (r) r.onclick = () => { sfx.tap(); S.champ = { round: 0, points: {}, finished: false, done: false }; save(); stable(); };
  } else champ.hidden = true;
  // extras
  const ex = $('extras'); ex.innerHTML = '';
  const add = (label, fn, cls) => { const b = el('button', 'btn ' + (cls || ''), label); b.onclick = () => { sfx.tap(); fn(); }; ex.append(b); };
  add('🐴 Team', () => teamScreen(stable));
  add('🧠 Warm-up practice', () => training(null));
  add('🧩 Puzzle wall', puzzleWall);
  add('📜 Scroll case', scrollCase);
  if (S.champion) add('🏁 Free Race', freeRace, 'gold');
  if (legendOpen()) add('👻 Legend race', () => playScene('legendIntro', () => preRace(D.LEGEND)), 'ghost-btn');
  lucius(luciusLine());
}
function lucius(text) { $('luciusText').innerHTML = fmt(text); }
function standingsHTML() {
  const pts = S.champ.points, rows = Object.keys(pts).sort((a, b) => pts[b] - pts[a]);
  return '<table class="standings">' + rows.map((id, i) => `<tr class="${id === 'avi' ? 'me' : ''}"><td>${i + 1}</td><td>${id === 'avi' ? 'You' : esc(D.RIVALS[id].short)}</td><td>${pts[id]}</td></tr>`).join('') + '</table>';
}

// ---------------------------------------------------------------- pre-race
function startEvent(ev) {
  if (D.SCENES[ev.id] && !S.seen[ev.id]) playScene(ev.id, () => preRace(ev));
  else preRace(ev);
}
function isQuad(ev) { return !!D.CIRCUITS[ev.ci].quadriga; }
function hasBurst(ev) { return ev.ci === 3 || ev.id === 'legend'; }
function playerStats(ev) {
  const quad = isQuad(ev), ids = team(quad), lvl = Hub.stable().chariotLevel || 1;
  const st = teamStats(avgStats(ids), lvl);
  if (S.choice === 'training') st.staMax += 0.4;
  if (S.form > 0) st.staMax *= 1.15;
  return { ids, st, lvl, quad };
}
function goalLines(ev, targets) {
  const t = ev.type;
  if (t === 'race' && (ev.rivals || []).length === 2) return ['1st place ★★★', '2nd place ★★', 'Top 2 passes'];
  if (t === 'race' || t === 'cup' || t === 'champ') return [`1st place ★★★`, `2nd place ★★`, `3rd place ★`, t === 'champ' ? `Points: ${D.POINTS.map((p) => p * (ev.double ? 2 : 1)).join(' / ')}` : 'Top 3 passes'];
  if (t === 'grudge') return ['Win by 3 seconds ★★★', 'Win by 1 second ★★', 'Just win ★'];
  if (t === 'trial' || (ev.goal && ev.goal.kind === 'time')) return targets.map((x, i) => `Under ${x.toFixed(1)} s ${starStr(i + 1, i + 1)}`);
  const g = ev.goal, name = { wreaths: 'wreaths', gates: 'gates', inside: 'inside lines', draft: 'seconds in the slipstream' }[g.kind];
  return g.tiers.map((x, i) => `${x} ${name} ${starStr(i + 1, i + 1)}`);
}
function preRace(ev) {
  show('preRace'); playMusic('stable');
  const { st } = playerStats(ev);
  const track = new Track(D.ARENAS[ev.arena]);
  const targets = targetTimes(track, ev.laps, st.base, Hub.timerMode(), hasBurst(ev));
  $('preType').textContent = (D.TYPE_LABEL[ev.type] || 'Race') + ' · ' + (ev.id === 'free' ? D.ARENAS[ev.arena].name : (D.CIRCUITS[ev.ci] || {}).name || '');
  $('preTitle').textContent = ev.title;
  $('preHow').innerHTML = fmt(ev.how || '');
  $('preGoals').innerHTML = ev.id === 'free' ? '<li>Just for fun!</li>' : goalLines(ev, targets).map((g) => `<li>${g}</li>`).join('');
  $('preRivals').innerHTML = (ev.rivals || []).map((id) => { const r = D.RIVALS[id]; const f = D.faction(id === 'brutus' ? D.brutusFaction(S.faction) : r.faction || 'whites'); return `<div class="rv"><span class="dot" style="background:${f.color}"></span>${esc(r.short)}</div>`; }).join('') || '<div class="rv">Just you and the track</div>';
  const fails = S.fails[ev.id] || 0;
  $('preTip').hidden = fails < 2;
  if (fails >= 2) $('preTip').innerHTML = `<b>Lucius’s tip:</b> ${esc(D.TIPS[(fails - 2) % D.TIPS.length])} <i>(The other drivers will take it a little easier this time.)</i>`;
  const unseen = D.FACTS.map((f, i) => i).filter((i) => !S.factsSeen.includes(i));
  const fi = unseen.length ? unseen[Math.floor(Math.random() * Math.min(3, unseen.length))] : Math.floor(Math.random() * D.FACTS.length);
  $('preFact').innerHTML = `<b>Did you know?</b> ${esc(D.FACTS[fi])}`;
  if (!S.factsSeen.includes(fi)) { S.factsSeen.push(fi); save(); }
  // bonus lap question
  const q = $('preQ'); q.innerHTML = '';
  if (ev.laps >= 3 && S.lapQ < 5 && ev.id !== 'free') {
    const Q = D.lapQuestion(ev.laps);
    q.append(el('div', 'qtext', `<b>Bonus question (+2 💎):</b> ${esc(Q.text)}`));
    const row = el('div', 'qopts');
    Q.options.forEach((o) => { const b = el('button', 'btn small', String(o)); b.onclick = () => {
      row.querySelectorAll('button').forEach((x) => { x.disabled = true; });
      if (o === Q.answer) { sfx.coin(); b.classList.add('right'); S.lapQ++; Hub.addGems(2, 'Lap question', GAME); save(); }
      else { sfx.bad(); b.classList.add('wrong'); row.querySelectorAll('button').forEach((x) => { if (Number(x.textContent) === Q.answer) x.classList.add('right'); }); }
    }; row.append(b); });
    q.append(row);
  }
  $('preBack').onclick = () => { sfx.tap(); ev.id === 'free' ? freeRace() : stable(); };
  $('preTeam').onclick = () => { sfx.tap(); teamScreen(() => preRace(ev)); };
  const warm = needsWarmup(ev);
  $('preGo').textContent = warm ? '🧠 Warm-up first ▸' : 'Race! ▸';
  $('preWarm').hidden = !warm;
  // rules card: opens by itself the first time Avi starts each event (after its warm-up), and from the How to play button after that
  const start = () => { if (needsWarmup(ev)) training(ev); else runRace(ev, targets); };
  $('preHelp').hidden = true;
  $('preRules').onclick = () => { sfx.tap(); showRules(ev, targets, null); };
  $('preGo').onclick = () => {
    sfx.tap(); S.howSeen = S.howSeen || {};
    if (!needsWarmup(ev) && !S.howSeen[ev.id] && !SKIP_RULES) { S.howSeen[ev.id] = true; save(); showRules(ev, targets, start); } else start();
  };
}
const SKIP_RULES = !!new URLSearchParams(location.search).get('go');
function showRules(ev, targets, go) {
  const L = [], add = (icon, text) => L.push(`<li><span>${icon}</span><div>${text}</div></li>`);
  const village = ev.arena === 'village', racing = (ev.rivals || []).length > 0;
  // the driving basics are on the first two cards and always behind the How to play button; later cards only list what is special
  const full = !go || (S.howN || 0) < 2; if (go) { S.howN = (S.howN || 0) + 1; save(); }
  if (full) {
    add('◀▶', 'Press the arrows to steer. Your horses turn first and the chariot follows.');
    add('🔴', 'Hold <b>URGE</b> to gallop faster. It uses up the stamina bar. If the bar runs out, your horses slow to a trot for a few seconds, so let go before it is empty.');
    add('✨', 'The golden line is the shortest way round. Stay close to it on the turns.');
    if (ev.type !== 'lesson' || ev.skill !== 'steer') add('🏁', 'Tap <b>GO</b> the moment the white cloth drops for a flying start.');
    if (racing && ev.skill !== 'draft') add('💨', 'Tuck in right behind another chariot to ride its slipstream. You go a little faster and your stamina fills up. Bumping slows you both.');
  }
  const g = ev.goal || {};
  if (g.kind === 'wreaths') add('🌿', 'Drive through the golden laurel wreaths to collect them.');
  if (g.kind === 'draft') add('💨', 'Stay right behind Lucius’s chariot. A blue message tells you when you are in the slipstream, and the seconds count up at the top.');
  if (g.kind === 'gates') add('🚩', 'Drive between each pair of cones. A gate you miss does not count.');
  if (g.kind === 'inside') add('↩️', 'At each turning post, hug the inside of the turn on the marked strip.');
  if (ev.type === 'trial') add('👻', 'The pale ghost chariot shows the time to beat. Finish ahead of it.');
  if (hasBurst(ev)) add('⚡', 'On the last lap a <b>BURST!</b> button appears. Press it once for a few seconds of top speed.');
  if (village && ev.type !== 'lesson') add('🐔', 'Chickens and a goat wander onto the track. Hit one and your chariot spins out, so steer round them.');
  if (ev.debris || (!ev.debris && ['race', 'cup', 'champ'].includes(ev.type) && ev.id !== 'v2')) add('🛢️', 'Things are lying on the track. Hitting one slows you down, so drive round them.');
  if (ev.sand) add('🏜️', 'Pale sand patches slow you down. Go round them.');
  if (ev.rain) add('🌧️', 'Puddles slow you down. Go round them.');
  if (ev.wind) add('🌬️', 'A sea wind pushes you sideways on one straight. Steer against it.');
  if (isQuad(ev)) add('🐴', 'You drive four horses now. The team is wider, so leave more room.');
  if (ev.type === 'champ') add('🏆', ev.double ? 'This race counts double: 10, 6, 4 and 2 points.' : 'Every place earns points: 5, 3, 2 and 1. The most points after three races wins.');
  if (go && !L.length) { go(); return; }
  $('helpTitle').textContent = ev.title;
  $('helpGoal').innerHTML = '<b>Your goal:</b> ' + fmt(ev.how || 'Just for fun!');
  $('helpList').innerHTML = L.join('');
  $('helpBack').onclick = () => { sfx.tap(); $('preHelp').hidden = true; };
  $('helpGo').textContent = go ? 'Got it! Race ▸' : 'Got it!';
  $('helpGo').onclick = () => { sfx.tap(); $('preHelp').hidden = true; if (go) go(); };
  $('preHelp').hidden = false;
}

// ---------------------------------------------------------------- the race
let R = null, raceEv = null;
const keys = { left: false, right: false };
let tiltSteer = null;
function rivalFaction(id) { return id === 'brutus' ? D.brutusFaction(S.faction) : D.RIVALS[id].faction || 'whites'; }
async function runRace(ev, targets) {
  raceEv = ev;
  const { ids, st, lvl, quad } = playerStats(ev);
  const arena = D.ARENAS[ev.arena], track = new Track(arena);
  const width = quad ? 2.4 : 2.0, n = quad ? 4 : 2;
  const rivals = (ev.rivals || []).map((id, i) => {
    const def = D.RIVALS[id], steady = ev.type === 'lesson';
    const base = steady ? st.base * 1.02 : D.rivalBase(ev.arena, def.skill, st.base) * D.tough(ev);
    return { id, base, staMax: 6, lat: 6, han: 3, width, lane: i + 1, skill: def.skill, steady };
  });
  const isTimed = ev.type === 'trial' || (ev.goal && ev.goal.kind === 'time');
  const simCfg = {
    player: { stats: st, width, burst: hasBurst(ev), level: lvl }, rivals,
    goal: ev.goal ? { kind: ev.goal.kind, total: ev.goal.total } : null,
    hazards: { sand: ev.sand, rain: ev.rain, debris: ev.debris, wind: ev.wind, animals: ev.arena === 'village' && ev.type !== 'lesson',
      clutter: !ev.debris && ['race', 'cup', 'champ'].includes(ev.type) && ev.id !== 'v2' ? ev.arena : null },
    help: ev.type === 'lesson' ? 0 : Math.min(3, S.fails[ev.id] || 0)
  };
  if (ev.type === 'trial') simCfg.ghost = { time: targets[1] };
  const sb = Hub.stable(), fc = D.faction(S.faction).color;
  const cfg = {
    track, arenaId: ev.arena, laps: ev.laps, night: !!ev.night, insideMarks: ev.goal && ev.goal.kind === 'inside', sim: simCfg,
    player: { team: ids.map((id) => D.HORSES[id]), level: lvl, paint: sb.paint || fc, emblem: sb.emblem, plume: COLOURS[sb.plume], blanket: COLOURS[sb.blanket], tunic: fc, laurel: !!S.champion },
    rivals: (ev.rivals || []).map((id) => {
      const def = D.RIVALS[id], col = D.faction(rivalFaction(id)).color;
      return { id, def, team: Array.from({ length: n }, () => ({ coat: def.coat, mane: '#1c1410' })), level: Math.min(5, ev.ci + 1 + (id === 'brutus' ? 1 : 0)), paint: col, tunic: col };
    })
  };
  show('race'); stopMusic();
  $('loading').hidden = false;
  $('loadFact').textContent = D.FACTS[Math.floor(Math.random() * D.FACTS.length)];
  resetHud(ev, targets, isTimed);
  if (R) { R.dispose(); R = null; }
  try {
    R = await createRace($('raceView'), cfg, { onHud: (h) => { hud(h, ev, targets, isTimed); if (R && chatter) chatter.tick(R.sim); }, onEvent: (e) => { raceEvent(e, ev); if (R && chatter) chatter.event(R.sim, e); }, onFinish: (r) => endRace(ev, r, targets, quad, ids) });
  } catch (err) {
    console.error(err); $('loading').hidden = true; alertBox('The race could not start on this device. ' + (err && err.message ? err.message : '')); return;
  }
  $('loading').hidden = true;
  playMusic('race');
  if (quad && !S.quadDriven) { S.quadDriven = true; save(); award('four_horse_team'); }
}
function alertBox(text) { const p = $('wordPop'); p.innerHTML = `<p>${esc(text)}</p><button class="btn small">OK</button>`; p.hidden = false; p.querySelector('button').onclick = () => { p.hidden = true; stable(); }; }
function resetHud(ev, targets, isTimed) {
  hushShout(); chatter = ev.rivals && ev.rivals.length && ev.type !== 'lesson' ? createBanter(shout) : null;
  lastPlace = 0;
  $('hudMsg').textContent = ''; $('goBtn').hidden = true; $('burstBtn').hidden = true; $('pauseMenu').hidden = true;
  $('hudGoal').hidden = !ev.goal && !isTimed;
  $('hudPlace').hidden = !(ev.rivals && ev.rivals.length) || ev.type === 'lesson';
  $('urgeBtn').classList.remove('on');
}
let lastPlace = 0;
function hud(h, ev, targets, isTimed) {
  if (!$('hudPlace').hidden && h.place !== lastPlace) {
    const hp = $('hudPlace'); hp.innerHTML = `<b>${ord(h.place)}</b><span>of ${h.n}</span>`;
    hp.classList.remove('up', 'down'); if (lastPlace) { void hp.offsetWidth; hp.classList.add(h.place < lastPlace ? 'up' : 'down'); }
    lastPlace = h.place;
  }
  const eggs = Array.from({ length: h.laps }, (_, i) => `<i class="${i < h.lapsDone ? 'gone' : ''}"></i>`).join('');
  $('hudLap').innerHTML = `<div>Lap <b>${Math.min(h.lap, h.laps)}</b> / ${h.laps}</div><div class="eggs">${eggs}</div>`;
  const fill = $('staminaFill'); fill.style.width = (h.stamina * 100).toFixed(0) + '%';
  $('stamina').className = (h.trot ? 'trot' : '') + (h.drafting ? ' draft' : '');
  $('urgeBtn').classList.toggle('on', h.urge);
  $('burstBtn').hidden = !(h.burstReady || h.burstOn); $('burstBtn').classList.toggle('on', h.burstOn);
  if (ev.goal || isTimed) {
    const g = h.goal; let t = '';
    if (isTimed) t = `⏱ ${h.time.toFixed(1)} s <small>★ ${targets[0].toFixed(0)} · ★★★ ${targets[2].toFixed(0)}</small>`;
    else if (g.kind === 'wreaths') t = `🌿 ${g.count} / ${g.total}`;
    else if (g.kind === 'gates') t = `🚩 ${g.count} / ${g.total}`;
    else if (g.kind === 'inside') t = `🎯 ${g.count} / ${g.total}`;
    else if (g.kind === 'draft') t = `💨 ${g.draft.toFixed(1)} s <small>goal ${ev.goal.tiers[0]} s</small>`;
    $('hudGoal').innerHTML = t;
  }
  const strip = $('hudTrack'); let dots = '';
  h.dots.forEach((d) => { dots += `<i class="${d.me ? 'me' : ''}" style="left:${(d.f * 100).toFixed(1)}%"></i>`; });
  if (h.ghost != null) dots += `<i class="ghost" style="left:${(h.ghost * 100).toFixed(1)}%"></i>`;
  strip.innerHTML = dots;
  if (h.simPhase === 'race' && h.started) $('goBtn').hidden = true;
  // tilt steering, if turned on
  if (R && tiltSteer != null && S.tilt) R.setInput('steer', tiltSteer);
}
let lastToast = {};
function once(type, ms) { const now = performance.now(); if (lastToast[type] && now - lastToast[type] < ms) return false; lastToast[type] = now; return true; }
function raceEvent(e, ev) {
  switch (e.type) {
    case 'ready': $('hudMsg').textContent = 'Watch the white cloth…'; $('goBtn').hidden = false; $('goBtn').className = 'wait'; break;
    case 'early': toast('Too early! Wait for the cloth to drop.', 'bad'); break;
    case 'drop': $('hudMsg').textContent = 'GO!'; $('goBtn').className = 'now'; setTimeout(() => { if ($('hudMsg').textContent === 'GO!') $('hudMsg').textContent = ''; }, 1200); break;
    case 'perfectStart': toast('Flying start!', 'good'); $('goBtn').hidden = true; break;
    case 'start': $('goBtn').hidden = true; break;
    case 'draftOn': if (once('draft', 4000)) toast('Slipstream! Stamina refilling', 'blue'); break;
    case 'empty': if (once('empty', 5000)) toast('Out of breath! Let go of Urge for a moment.', 'bad'); break;
    case 'spin': if (e.car && e.car.isPlayer && once('spin', 4000)) toast(e.kind === 'goat' ? 'You hit the goat! Steer around the animals.' : 'You hit a chicken! Steer around the animals.', 'bad'); break;
    case 'wreath': toast(`Wreath! ${R.sim.goal.count} / ${R.sim.goal.total}`, 'good'); break;
    case 'miss': toast('Missed one', 'bad'); break;
    case 'gate': toast(`Gate ${R.sim.goal.count} / ${R.sim.goal.total}`, 'good'); break;
    case 'gateMiss': toast('Missed the gate', 'bad'); break;
    case 'inside': toast('Tight turn!', 'good'); break;
    case 'insideMiss': if (ev.goal && ev.goal.kind === 'inside') toast('Too wide! Hug the post.', 'bad'); break;
    case 'scrape': if (once('scrape', 2500)) toast(e.post ? 'Ouch! Too close to the post.' : 'Scraping the wall!', 'bad'); break;
    case 'debris': toast('Bump! Steer around the junk.', 'bad'); break;
    case 'sand': if (once('sand', 6000)) toast('Sand slows you down', 'bad'); break;
    case 'puddle': if (once('puddle', 6000)) toast('Splash! Puddles slow you down', 'bad'); break;
    case 'chicken': if (once('chicken', 3000)) toast('Bawk! Watch the chickens!'); break;
    case 'burst': toast('BURST!', 'gold'); break;
    case 'lap': if (e.player) { const left = R.sim.laps - e.lap; toast(left === 1 ? (R.sim.cfg.player.burst ? 'Last lap! Tap BURST!' : 'Last lap! Hold Urge!') : `${left} laps to go`, 'gold'); } break;
    case 'finish': if (e.player) { $('hudMsg').textContent = ev.rivals && ev.rivals.length && ev.type !== 'lesson' ? `${ord(R.sim.placeOf(R.sim.player))} place!` : 'Finished!'; sfx.win(); if (R.sim.placeOf(R.sim.player) <= 3) R.cheer(); } break;
  }
}
function setupControls() {
  const hold = (id, on, off) => {
    const b = $(id);
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture && b.setPointerCapture(e.pointerId); on(); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => b.addEventListener(t, () => off()));
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  };
  const steer = () => { if (R) R.setInput('steer', (keys.right ? 1 : 0) - (keys.left ? 1 : 0)); };
  hold('leftBtn', () => { keys.left = true; steer(); $('leftBtn').classList.add('on'); }, () => { keys.left = false; steer(); $('leftBtn').classList.remove('on'); });
  hold('rightBtn', () => { keys.right = true; steer(); $('rightBtn').classList.add('on'); }, () => { keys.right = false; steer(); $('rightBtn').classList.remove('on'); });
  hold('urgeBtn', () => { if (R) R.setInput('urge', true); }, () => { if (R) R.setInput('urge', false); });
  $('goBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); if (R) { R.setInput('go', true); } });
  $('burstBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); if (R) R.setInput('burst', true); });
  window.addEventListener('keydown', (e) => {
    if (!R || $('race').hidden) return;
    if (e.key === 'ArrowLeft') { keys.left = true; steer(); }
    else if (e.key === 'ArrowRight') { keys.right = true; steer(); }
    else if (e.key === 'ArrowUp' || e.key === ' ') { R.setInput('urge', true); e.preventDefault(); }
    else if (e.key === 'Enter' || e.key === 'g') R.setInput('go', true);
    else if (e.key === 'b') R.setInput('burst', true);
    else if (e.key === 'Escape') pauseRace(true);
  });
  window.addEventListener('keyup', (e) => {
    if (!R) return;
    if (e.key === 'ArrowLeft') { keys.left = false; steer(); }
    else if (e.key === 'ArrowRight') { keys.right = false; steer(); }
    else if (e.key === 'ArrowUp' || e.key === ' ') R.setInput('urge', false);
  });
  $('pauseBtn').onclick = () => { sfx.tap(); pauseRace(true); };
  $('resumeBtn').onclick = () => { sfx.tap(); pauseRace(false); };
  $('restartBtn').onclick = () => { sfx.tap(); const ev = raceEv; quitRace(); preRace(ev); };
  $('quitBtn').onclick = () => { sfx.tap(); quitRace(); stable(); };
  $('tiltToggle').onclick = () => toggleTilt();
  window.addEventListener('hub:break', (e) => { if (R) R.pause(!!(e.detail && e.detail.on) || !$('pauseMenu').hidden); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && R && !$('race').hidden) pauseRace(true); });
}
function pauseRace(on) {
  if (on) hushShout();
  if (on) AviVoice.stop();
  if (!R) return;
  $('pauseMenu').hidden = !on; R.pause(on);
  $('tiltToggle').textContent = S.tilt ? 'Steering: tilt the iPad' : 'Steering: arrow buttons';
  if (on) R.setInput('urge', false);
}
function quitRace() { if (R) { R.dispose(); R = null; } $('pauseMenu').hidden = true; }
async function toggleTilt() {
  sfx.tap();
  if (!S.tilt) {
    try { if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function') { const r = await DeviceOrientationEvent.requestPermission(); if (r !== 'granted') return; } } catch (e) { return; }
    S.tilt = true;
  } else { S.tilt = false; tiltSteer = null; }
  save(); $('tiltToggle').textContent = S.tilt ? 'Steering: tilt the iPad' : 'Steering: arrow buttons';
  document.body.classList.toggle('tilt', S.tilt);
}
window.addEventListener('deviceorientation', (e) => {
  if (!S || !S.tilt) return;
  const ang = (screen.orientation && screen.orientation.angle) != null ? screen.orientation.angle : (window.orientation || 0);
  let v = ang === 90 ? e.beta : ang === 270 || ang === -90 ? -e.beta : e.gamma;
  if (v == null) return;
  v = Math.abs(v) < 3 ? 0 : v;
  tiltSteer = Math.max(-1, Math.min(1, v / 16));
});

// ---------------------------------------------------------------- results and rewards
function starsFor(ev, r, targets) {
  const t = ev.type;
  if (t === 'race' && (ev.rivals || []).length === 2) return r.place <= 2 ? 4 - r.place : 0;   // three chariots: last place does not pass
  if (t === 'race' || t === 'cup' || t === 'champ') return Math.max(0, 4 - r.place);
  if (t === 'grudge') return r.place === 1 ? (r.margin > 3 ? 3 : r.margin > 1 ? 2 : 1) : 0;
  if (t === 'trial' || (ev.goal && ev.goal.kind === 'time')) return targets.filter((x) => r.time <= x).length;
  const g = ev.goal, v = g.kind === 'draft' ? r.goalDraft : r.goalCount;
  return g.tiers.filter((x) => v >= x).length;
}
let pendingTrophies = [];
function award(id) {
  const list = (window.HUB_CATALOG && HUB_CATALOG.trophies.rome) || [];
  const t = list.find((x) => x[0] === id); if (!t) return;
  if (Hub.awardTrophy(GAME, id, { title: t[1], desc: t[2] })) { pendingTrophies.push(t[1]); sfx.star(); }
}
function checkStableTrophies() {
  const sb = Hub.stable();
  if ((sb.chariotLevel || 1) >= 5) award('golden_chariot');
  if (D.MARKET.every((h) => (sb.horses || []).includes(h))) award('full_stable');
  if (totalStars() >= 48) award('champion_of_rome');
  pendingTrophies = [];
}
function endRace(ev, r, targets, quad, ids) {
  chatter = null; hushShout();
  if (R) { const r0 = R; R = null; setTimeout(() => r0.dispose(), 0); }
  keys.left = keys.right = false;
  stopMusic();
  pendingTrophies = [];
  const free = ev.id === 'free', legend = ev.id === 'legend';
  const stars = free || legend ? 0 : starsFor(ev, r, targets);
  const rec = Object.assign({ stars: 0, passed: false }, S.events[ev.id]);
  const firstPass = !rec.passed;
  let gems = 0, lines = [];
  const hasRivals = ev.rivals && ev.rivals.length && ev.type !== 'lesson';
  const won = hasRivals && r.place === 1;
  const pass = free ? true : legend ? won : stars >= 1;
  if (!free && !legend) {
    if (stars > rec.stars) { gems += (stars - rec.stars) * D.GEMS.star; rec.stars = stars; }
    if (pass && firstPass) { gems += D.GEMS.pass; rec.passed = true; }
    if (ev.type === 'trial' || (ev.goal && ev.goal.kind === 'time')) rec.best = Math.min(rec.best || 999, r.time);
    S.events[ev.id] = rec;
    S.fails[ev.id] = pass ? 0 : (S.fails[ev.id] || 0) + 1;
  }
  S.form = 0;
  // trophies
  if (won && !free) award('first_palm'); else if (won) award('first_palm');
  if (r.bumps >= 5) award('shipwreck_survivor');
  if (r.draft >= 10) award('slipstream');
  if (r.insideTotal >= 2 && r.insideHits === r.insideTotal) award('tight_turner');
  if (won && r.margin < 0.5) award('photo_finish');
  if (ev.arena === 'village' && hasRivals && !r.chicken) award('chicken_friend');
  if (ev.id === 'r4') award('egg_and_dolphin');
  if ((ev.type === 'cup' || ev.id === 'r4') && pass && ids.includes('starter_a') && ids.includes('starter_b')) award('old_faithful');
  if ((ev.type === 'cup' || ev.id === 'r4') && r.order.indexOf('avi') < r.order.indexOf('brutus')) { S.beatBrutus[ev.id] = true; if (['v4', 'a4', 'n4', 'r4'].every((k) => S.beatBrutus[k])) award('brutus_who'); }
  if (ev.id === 'v4' && pass) S.villageCup = true;
  if (ev.id === 'a4' && pass) S.circuit2Cup = true;
  // championship
  let after = null;
  if (ev.type === 'champ' && !S.champ.done && !S.champ.finished && ev.round === S.champ.round + 1) {
    r.order.forEach((id, i) => { S.champ.points[id] = (S.champ.points[id] || 0) + D.POINTS[i] * (ev.double ? 2 : 1); });
    S.champ.round = ev.round;
    if (ev.round === 3) {
      const pts = S.champ.points, me = pts.avi;
      const best = Math.max(...Object.keys(pts).filter((k) => k !== 'avi').map((k) => pts[k]));
      const champ = me > best || (me === best && r.order.indexOf('avi') < r.order.findIndex((k) => k !== 'avi' && pts[k] === best));
      const rank = 1 + Object.keys(pts).filter((k) => k !== 'avi' && pts[k] > me).length;
      if (champ) {
        S.champ.done = true; S.champion = true; S.completed = true;
        gems += D.GEMS.champion; award('emperor_s_favourite');
        after = ['champion', 'epilogue'];
      } else { S.champ.finished = true; after = [rank <= 3 ? 'podium' : 'nopodium']; }
    }
  }
  if (legend && won && !S.legendWon) { S.legendWon = true; gems += D.GEMS.legend; award('legend_of_the_circus'); after = ['legendWin']; }
  if (!S.allEvents && allPassed()) { S.allEvents = true; lines.push('🪖 You passed all 16 events! The plumed helmet is in your hub wardrobe.'); }
  if (totalStars() >= 48) award('champion_of_rome');
  if (gems) Hub.addGems(gems, `Circus Maximus: ${ev.title}`, GAME);
  save();
  // story after a first win
  if (pass && firstPass && !free) {
    if (D.SCENES[ev.id + 'Done']) after = [ev.id + 'Done'];
    if (ev.id === 'v4') { after = ['villageDone']; lines.push('🎽 New outfit in the hub: Charioteer!'); }
    if (ev.id === 'a1') after = ['a1Done', 'a1choice'];
    if (ev.id === 'a4') { after = (r.order.indexOf('avi') < r.order.indexOf('brutus') ? ['a4Win'] : []).concat(['alexDone']); lines.push('🧣 New in the hub: a faction cape!'); }
    if (ev.id === 'n4') after = (r.order.indexOf('avi') < r.order.indexOf('brutus') ? ['n4Win'] : []).concat(['antiochDone']);
  }
  if (after && after[0] === 'champion') lines.push('🏆 Gold charioteer outfit and laurel crown are in the hub wardrobe!');
  results(ev, r, targets, stars, gems, pass, lines, after);
}
function results(ev, r, targets, stars, gems, pass, lines, after) {
  show('results'); playMusic('stable');
  const hasRivals = ev.rivals && ev.rivals.length && ev.type !== 'lesson';
  const isTimed = ev.type === 'trial' || (ev.goal && ev.goal.kind === 'time');
  let big;
  if (hasRivals) big = `${ord(r.place)} place`;
  else if (isTimed) big = `${r.time.toFixed(1)} seconds`;
  else if (ev.goal.kind === 'draft') big = `${r.goalDraft.toFixed(1)} s in the slipstream`;
  else big = `${r.goalCount} / ${ev.goal.total} ${ev.goal.kind === 'wreaths' ? 'wreaths' : ev.goal.kind === 'gates' ? 'gates' : 'tight turns'}`;
  $('resKicker').textContent = ev.title;
  $('resBig').textContent = big;
  $('resStars').innerHTML = ev.id === 'free' || ev.id === 'legend' ? '' : [0, 1, 2].map((i) => `<span class="${i < stars ? 'on' : ''}" style="animation-delay:${0.3 + i * 0.35}s">★</span>`).join('');
  if (stars) setTimeout(() => sfx.star(), 400);
  const msg = ev.id === 'free' ? 'Nice driving!' : ev.id === 'legend' ? (pass ? 'You beat the greatest charioteer who ever lived!' : 'Diocles wins this time. Try again!') :
    pass ? (stars === 3 ? 'Perfect! Three stars!' : 'Passed! Can you get more stars?') : (hasRivals ? 'Finish in the top 3 to pass. Try again!' : 'Not quite. Try again!');
  $('resMsg').textContent = msg;
  const L = [];
  if (gems) L.push(`+${gems} 💎 Gems`);
  pendingTrophies.forEach((t) => L.push(`🏆 Trophy: ${esc(t)}`));
  lines.forEach((l) => L.push(l));
  $('resLines').innerHTML = L.map((l) => `<li>${l}</li>`).join('');
  $('resChamp').hidden = ev.type !== 'champ' || (S.champ.round === 0 && !S.champ.done);
  if (!$('resChamp').hidden) $('resChamp').innerHTML = '<h3>Championship points</h3>' + standingsHTML();
  if (pass && ev.id !== 'free') { sfx.win(); setTimeout(() => FX.confetti(), 350); } else if (!pass) sfx.lose();
  $('resAgain').onclick = () => { sfx.tap(); preRace(ev); };
  $('resAgain').hidden = ev.type === 'champ' && !S.champ.done && S.champ.round > 0;
  $('resNext').onclick = () => {
    sfx.tap();
    const seq = (after || []).slice();
    const next = () => { if (!seq.length) { ev.id === 'free' ? freeRace() : stable(); return; } playScene(seq.shift(), next); };
    next();
  };
}

// ---------------------------------------------------------------- free race (after the championship)
function freeRace() {
  show('freeScreen'); playMusic('stable');
  let arena = S.freeArena || 'village', laps = S.freeLaps || 3;
  const draw = () => {
    const a = $('freeArenas'); a.innerHTML = '';
    D.CIRCUITS.forEach((c, ci) => { if (!circuitOpen(ci)) return; const b = el('button', 'tab' + (arena === c.arena ? ' on' : ''), esc(D.ARENAS[c.arena].name)); b.onclick = () => { sfx.tap(); arena = c.arena; draw(); }; a.append(b); });
    const l = $('freeLaps'); l.innerHTML = '';
    [2, 3, 5, 7].forEach((n) => { const b = el('button', 'tab' + (laps === n ? ' on' : ''), `${n} laps`); b.onclick = () => { sfx.tap(); laps = n; draw(); }; l.append(b); });
  };
  draw();
  $('freeBack').onclick = () => { sfx.tap(); stable(); };
  $('freeGo').onclick = () => {
    S.freeArena = arena; S.freeLaps = laps; save();
    const pool = ['crumbus', 'grumpia', 'fabius', 'pompilia', 'septimus', 'tiberius', 'gaius', 'brutus'].sort(() => Math.random() - 0.5).slice(0, 3);
    const ci = D.CIRCUITS.findIndex((c) => c.arena === arena);
    preRace({ id: 'free', type: 'race', title: 'Free Race', laps, rivals: pool, arena, ci, circuit: D.CIRCUITS[ci].id, how: 'Any track, any time. No pressure!', sand: arena === 'alexandria', wind: arena === 'alexandria' });
  };
}

// ---------------------------------------------------------------- Lucius's warm-up: Answer Lane (required before each new event)
// A question appears; three signs come down the lanes. Steer (or tap a sign) into the right answer. 4 of 5 to pass.
let trainLoop = null;
const needsWarmup = (ev) => ev && ev.id !== 'free' && ev.id !== 'legend' && !passed(ev.id) && !(S.warm || {})[ev.id] && !unlockedAll();
function training(ev) {
  show('trainScreen'); playMusic('stable');
  $('trainIntro').hidden = false; $('trainEnd').hidden = true; $('trainQ').hidden = true; $('trainFb').hidden = true;
  $('trainIntroText').innerHTML = (ev ? `Before <b>${esc(ev.title)}</b>, Lucius wants to check your brain is warmed up too!<br>` : '') +
    'A question and three answers, A, B and C, appear at the top. Steer into the lane of the right answer (or tap the answer), then drive through its banner. Press ▲ Lock in to answer right away. Get 4 of 5 right.' +
    (ev ? '' : '<br><i>Pass and your horses get extra stamina in the next race.</i>');
  $('trainBack').onclick = () => { stopTraining(); sfx.tap(); ev ? preRace(ev) : stable(); };
  $('trainGo').onclick = () => { sfx.tap(); $('trainIntro').hidden = true; runTraining(ev); };
}
let trainKd = null;
function stopTraining() { if (trainLoop) { cancelAnimationFrame(trainLoop); trainLoop = null; } if (trainKd) { window.removeEventListener('keydown', trainKd); trainKd = null; } }
let warmView = null, warmBusy = false;
async function runTraining(ev) {
  if (warmBusy) return; warmBusy = true;
  if (!warmView) {
    try {
      const { createWarmView } = await import('./warm3d.js');
      const sb = Hub.stable(), fc = D.faction(S.faction).color;
      warmView = await createWarmView($('train3d'), { team: team(false).map((id) => D.HORSES[id]), level: sb.chariotLevel || 1, paint: sb.paint || fc, plume: COLOURS[sb.plume], blanket: COLOURS[sb.blanket], tunic: fc, laurel: !!S.champion });
    } catch (e) { console.warn('[rome] 3D warm-up not available', e); warmView = { ok: false }; }
  }
  warmBusy = false;
  if ($('trainScreen').hidden) return;
  const use3d = warmView.ok;
  $('train3d').hidden = !use3d; $('trainCanvas').hidden = use3d; $('trainOpts').hidden = !use3d; $('trainScreen').classList.toggle('three', use3d);
  const cv = $('trainCanvas'), x = cv.getContext('2d'), W = cv.width, Hh = cv.height;
  const lanes = [W * 0.27, W * 0.5, W * 0.73];
  const qs = warmupSet({ facts: new Set(S.factsSeen), scenes: new Set(Object.keys(S.seen)), words: new Set(S.wordsSeen || []) });
  let lane = 1, px = lanes[1], qi = 0, score = 0, phase = 'move', pt = 0, sy = -80, travel = 6, last = performance.now(), hop = 0, chosen = -1, rush = false;
  const lock = () => { if (phase === 'feedback') return; if (phase === 'read') { phase = 'move'; pt = 0; } rush = true; sfx.tap(); };
  $('trainUp').onpointerdown = (e) => { e.preventDefault(); lock(); };
  const move = (d) => { if (phase === 'feedback') return; lane = Math.max(0, Math.min(2, lane + d)); sfx.tap(); };
  $('trainL').onpointerdown = (e) => { e.preventDefault(); move(-1); };
  $('trainR').onpointerdown = (e) => { e.preventDefault(); move(1); };
  cv.onpointerdown = (e) => { const r = cv.getBoundingClientRect(); const fx = (e.clientX - r.left) / r.width; if (phase !== 'feedback') { lane = fx < 0.385 ? 0 : fx < 0.615 ? 1 : 2; sfx.tap(); } };
  const kd = (e) => { if (e.key === 'ArrowLeft') move(-1); if (e.key === 'ArrowRight') move(1); if (e.key === 'ArrowUp' || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); lock(); } };
  stopTraining(); trainKd = kd;
  window.addEventListener('keydown', kd);
  const coat = D.HORSES[team(false)[0]].coat;
  const showQ = () => {
    const q = qs[qi]; phase = 'move'; pt = 0; sy = -80; chosen = -1;
    travel = 12.5 + q.q.length / 12; rush = false;   // same total time as before, but the choices are on screen from the first moment
    if (use3d) {
      const xs = [0.21, 0.5, 0.79];
      $('trainOpts').innerHTML = q.options.map((o, i) => `<button class="topt" data-i="${i}" style="left:${(xs[i] * 100).toFixed(1)}%;--c:${['#c43c2c', '#2f6fb0', '#2f8f4e'][i]}"><b>${'ABC'[i]}</b><span>${esc(o)}</span></button>`).join('');
      $('trainOpts').querySelectorAll('.topt').forEach((b) => { b.onpointerdown = (e) => { e.preventDefault(); if (phase !== 'feedback') { const i = +b.dataset.i; if (lane === i) lock(); else { lane = i; sfx.tap(); } } }; });
    }
    $('trainQ').hidden = false; $('trainFb').hidden = true;
    $('trainQ').innerHTML = `<span class="qn">${qi + 1} / ${qs.length}</span> ${esc(q.q)}`;
  };
  const wrap = (text, maxW) => { const words = text.split(' '), lines = []; let cur = ''; words.forEach((w) => { const t = cur ? cur + ' ' + w : w; if (x.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }); lines.push(cur); return lines; };
  showQ();
  const hy = Hh - 110;
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const q = qs[qi];
    pt += dt;
    if (phase === 'move' && rush) pt = Math.min(travel, pt + dt * travel / 0.35);
    if (phase === 'move') { sy = pt < 0.35 ? -80 + 180 * (pt / 0.35) : 100 + (hy - 60 - 100) * Math.min(1, (pt - 0.35) / (travel - 0.35)); if (pt >= travel) {
      chosen = lane; phase = 'feedback'; pt = 0;
      const ok = chosen === q.answer;
      if (ok) { score++; sfx.good(); hop = 0.5; } else sfx.bad();
      $('trainFb').hidden = false; $('trainFb').className = ok ? 'good' : 'bad';
      $('trainFb').innerHTML = (ok ? '✔ Right! ' : `✘ The answer is <b>${esc(q.options[q.answer])}</b>. `) + esc(q.explain);
    } }
    if (phase === 'feedback' && pt > (chosen === q.answer ? 2.2 : 3.8)) {
      qi++;
      if (qi >= qs.length) { window.removeEventListener('keydown', kd); trainKd = null; cv.onpointerdown = null; trainLoop = null; $('trainOpts').hidden = true; endTraining(ev, score, qs.length); return; }
      showQ();
    }
    px += (lanes[lane] - px) * Math.min(1, dt * 14);
    hop = Math.max(0, hop - dt);
    $('trainHud').textContent = `✔ ${score} / ${qs.length}`;
    if (use3d) {
      warmView.render(dt, { lane, t: phase === 'move' ? Math.min(1, pt / travel) : 1, phase, answer: q.answer, chosen, rush, ft: phase === 'feedback' ? pt : 0 });
      { const tq = $('trainQ'), top = tq.offsetTop + tq.offsetHeight + 14; if (top > 100 && $('trainOpts')._top !== top) { $('trainOpts')._top = top; $('trainOpts').style.top = top + 'px'; } }   // long questions push the answer cards down
      $('trainOpts').querySelectorAll('.topt').forEach((b, i) => { b.className = 'topt' + (phase === 'feedback' ? (i === q.answer ? ' right' : i === chosen ? ' wrong' : ' dim') : i === lane ? ' sel' : ''); });
      trainLoop = requestAnimationFrame(frame); return;
    }
    // track (flat fallback when 3D is not available)
    x.fillStyle = '#c9a46a'; x.fillRect(0, 0, W, Hh);
    x.fillStyle = '#7fae5a'; x.fillRect(0, 0, W * 0.12, Hh); x.fillRect(W * 0.88, 0, W * 0.12, Hh);
    x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 4; x.setLineDash([30, 30]); x.lineDashOffset = -(now / 1000 * (phase === 'move' ? 200 : 60)) % 60;
    [0.385, 0.615].forEach((f) => { x.beginPath(); x.moveTo(W * f, 0); x.lineTo(W * f, Hh); x.stroke(); }); x.setLineDash([]);
    // answer signs
    x.font = '700 20px Inter, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    q.options.forEach((o, i) => {
      const cx = lanes[i], w = 162, h = 84, y = sy;
      let col = '#f4e2b8';
      if (phase === 'feedback') col = i === q.answer ? '#9ff0a8' : i === chosen ? '#ffb08a' : '#d8c8ac';
      else if (i === lane) col = '#ffe9a8';
      x.fillStyle = '#6b4423'; x.fillRect(cx - 5, y + h / 2, 10, 40);
      x.fillStyle = col; x.strokeStyle = '#6b4423'; x.lineWidth = 5; x.beginPath(); x.roundRect(cx - w / 2, y - h / 2, w, h, 12); x.fill(); x.stroke();
      x.fillStyle = '#2a1c12'; const ls = wrap(o, w - 20); ls.forEach((l, k) => x.fillText(l, cx, y + (k - (ls.length - 1) / 2) * 23));
    });
    // horse from above
    const yy = hy - Math.sin(Math.min(1, hop * 2) * Math.PI) * 14;
    x.fillStyle = coat; x.beginPath(); x.ellipse(px, yy, 24, 52, 0, 0, 7); x.fill();
    x.beginPath(); x.ellipse(px, yy - 64, 13, 22, 0, 0, 7); x.fill();
    const g = Math.sin(now / 70) * 8;
    x.fillStyle = '#3a2414'; [[-18, -30 + g], [18, -30 - g], [-18, 34 - g], [18, 34 + g]].forEach(([dx, dy]) => { x.beginPath(); x.ellipse(px + dx, yy + dy, 7, 11, 0, 0, 7); x.fill(); });
    $('trainHud').textContent = `✔ ${score} / ${qs.length}`;
    trainLoop = requestAnimationFrame(frame);
  };
  trainLoop = requestAnimationFrame(frame);
}
function endTraining(ev, score, total) {
  $('trainQ').hidden = true; $('trainFb').hidden = true; $('trainEnd').hidden = false;
  const good = score >= PASS_MARK;
  S.trainings++; if (good) { S.form = 1; if (ev) { S.warm = S.warm || {}; S.warm[ev.id] = true; } } save();
  $('trainEndText').innerHTML = `You got <b>${score} of ${total}</b> right.<br>` + (good ? '<b>Brain and horses warmed up!</b> Your horses have extra stamina for the next race.' : `You need ${PASS_MARK} right. Lucius says: “Every champion practises. Try again!”`);
  if (good) sfx.win(); else sfx.lose();
  $('trainAgain').textContent = good ? 'Practise again' : 'Try again';
  $('trainAgain').onclick = () => { sfx.tap(); $('trainEnd').hidden = true; runTraining(ev); };
  $('trainDone').textContent = ev ? (good ? 'To the race ▸' : 'Back') : 'Back to the stable';
  $('trainDone').onclick = () => { sfx.tap(); ev ? preRace(ev) : stable(); };
}

// ---------------------------------------------------------------- puzzle wall (optional maths and logic, +10 Gems each)
function puzzleWall() {
  show('puzzleScreen');
  const list = $('puzzleList'); list.innerHTML = '';
  D.PUZZLES.forEach((p) => {
    const open = circuitOpen(p.circuit), done = S.puzzles[p.id];
    const b = el('button', 'event-card' + (open ? '' : ' locked') + (done ? ' done' : ''), `<div class="etype" style="background:${D.CIRCUITS[p.circuit].accent}">${D.CIRCUITS[p.circuit].name}</div><h3>${esc(fmt(p.title))}</h3><div class="estars">${done ? '✔ Solved' : open ? '+10 💎' : '🔒'}</div>`);
    b.onclick = () => { if (!open) { sfx.bad(); return; } sfx.tap(); puzzle(p); };
    list.append(b);
  });
  $('puzzleArea').innerHTML = '<p class="muted">Lucius pinned some puzzles on the stable wall. Pick one!</p>';
  $('puzzleBack').onclick = () => { sfx.tap(); stable(); };
}
function puzzle(p) {
  const A = $('puzzleArea'); A.innerHTML = '';
  A.append(el('h2', '', fmt(p.title)));
  const solved = () => {
    sfx.win();
    if (!S.puzzles[p.id]) { S.puzzles[p.id] = true; save(); Hub.addGems(10, 'Puzzle: ' + p.title, GAME); A.append(el('div', 'ok', 'Correct! +10 💎')); }
    else A.append(el('div', 'ok', 'Correct!'));
    setTimeout(puzzleWall, 1600);
  };
  if (p.kind === 'number') {
    A.append(el('p', '', fmt(p.text)));
    const row = el('div', 'numrow'), inp = el('div', 'numdisp', ''); let val = '';
    row.append(inp);
    const pad = el('div', 'numpad');
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✔'].forEach((k) => {
      const b = el('button', 'btn small', k);
      b.onclick = () => {
        sfx.tap();
        if (k === '⌫') val = val.slice(0, -1);
        else if (k === '✔') { if (Number(val) === p.answer) solved(); else { sfx.bad(); hint.hidden = false; } }
        else if (val.length < 5) val += k;
        inp.textContent = val;
      };
      pad.append(b);
    });
    const hint = el('p', 'hint', '💡 ' + esc(p.hint)); hint.hidden = true;
    A.append(row, pad, hint);
  } else {
    const ul = el('ul', 'clues', p.clues.map((c) => `<li>${fmt(c)}</li>`).join('')); A.append(ul);
    const pick = p.items.map(() => -1);
    const grid = el('div', 'pgrid');
    p.items.forEach((it, i) => {
      const row = el('div', 'prow', `<span class="pname">${fmt(it)}</span>`);
      p.slots.forEach((s, j) => { const b = el('button', 'pslot', esc(s)); b.onclick = () => { sfx.tap(); pick[i] = j; row.querySelectorAll('.pslot').forEach((x, k) => x.classList.toggle('on', k === j)); }; row.append(b); });
      grid.append(row);
    });
    const chk = el('button', 'btn primary', 'Check');
    const msg = el('p', 'hint', '');
    chk.onclick = () => {
      if (pick.some((x) => x < 0)) { msg.textContent = 'Pick a place for everyone first.'; return; }
      if (new Set(pick).size !== pick.length) { msg.textContent = 'Two of them are in the same place. Each place gets one!'; sfx.bad(); return; }
      if (pick.every((x, i) => x === p.answer[i])) solved(); else { sfx.bad(); msg.textContent = 'Not quite. Read each clue again and check it.'; }
    };
    A.append(grid, chk, msg);
  }
}

// ---------------------------------------------------------------- scroll case: facts and Latin words
function scrollCase() {
  show('scrollScreen');
  const f = $('scrollFacts'), w = $('scrollWords');
  f.innerHTML = `<h3>Fact cards (${S.factsSeen.length} / ${D.FACTS.length})</h3>` + S.factsSeen.map((i) => `<p>📜 ${esc(D.FACTS[i])}</p>`).join('') + (S.factsSeen.length < D.FACTS.length ? '<p class="muted">More facts appear before each race.</p>' : '');
  w.innerHTML = '<h3>Words</h3>' + Object.keys(D.WORDS).map((k) => `<button class="word big" data-w="${k}">${k}</button>`).join('');
  $('scrollBack').onclick = () => { sfx.tap(); stable(); };
}

// ---------------------------------------------------------------- boot
function boot() {
  Hub.requireUnlock('../../');
  load(); save();
  fit(); window.addEventListener('resize', fit);
  try { FX.init(); } catch (e) { console.warn('fx', e); }
  setupControls();
  document.body.classList.toggle('tilt', !!S.tilt);
  document.addEventListener('pointerdown', () => ac(), { once: true });
  $('hubBtn').onclick = () => { location.href = '../../'; };
  $('stableHub').onclick = () => { location.href = '../../'; };
  $('teamShop').onclick = () => { sfx.tap(); location.href = '../../?shop=stable'; };
  // debug helpers for testing: ?event=v2 starts a race straight away
  const q = new URLSearchParams(location.search);
  if (q.get('event')) {
    if (!S.horseNames) S.horseNames = { a: 'Biscuit', b: 'Porridge' };
    if (!S.faction) S.faction = 'reds';
    const ev = q.get('event') === 'legend' ? D.LEGEND : D.eventById(q.get('event'));
    if (ev) { if (q.get('go')) { S.warm = S.warm || {}; S.warm[ev.id] = true; } preRace(ev); if (q.get('go')) $('preGo').click(); return; }
  }
  title();
}
window.__rome = { get S() { return S; }, get R() { return R; }, D, training, scene: playScene };
boot();
