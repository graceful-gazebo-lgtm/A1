// Star Wars: Two Paths of the Force: story engine.
import { backgroundFor, characterEl, ART_CHARS } from './art.js';
import { LEXICON, noteWord } from './lexicon.js';
import { runMinigame } from './minigames.js';
import './mg/action.js';
import './mg/mind.js';
import './mg/puzzles.js';
import './mg/starmap.js';
import './mg/crystalcode.js';
import './mg/scrollhunt.js';
import './mg/haggle.js';
import './mg/blocks.js';
import './mg/workshop.js';
import './mg/duel.js';
import './mg/chase.js';
import './mg/space.js';
import { FORKS, forkValue, renderPathMap, renderChapterStrip } from './pathmap.js';

const $ = (id) => document.getElementById(id);
const stage = $('stage');
const GAME = 'jedi';
const CHAPTER_HOLOCRONS = 3; // per chapter, once the full story is written
const BATTLES = ['duel_1', 'duel_2', 'duel_3', 'market_chase', 'starship', 'sentinels_1', 'sentinels_2'];
const SITH_NAMES = ['Darth Noodle', 'Darth Thunder', 'Darth Pickle', 'Darth Meteor', 'Darth Waffle', 'Darth Rumble', 'Darth Sprinkles', 'Darth Shadowstorm'];

// ---------- Fit the 1180x820 stage to the screen ----------
function fit() {
  const s = Math.min(window.innerWidth / 1180, window.innerHeight / 820);
  stage.style.transform = 'translate(-50%, -50%) scale(' + s + ')';
}
window.addEventListener('resize', fit);
window.addEventListener('orientationchange', () => setTimeout(fit, 200));
fit();

// ---------- Saved data ----------
const data = () => Hub.progress(GAME);
function saveData(patch) { Hub.saveProgress(GAME, patch); }
function sideData(side) { return (data().sides || {})[side] || {}; }
function saveSide(side, patch) {
  const sides = Object.assign({}, data().sides);
  sides[side] = Object.assign({}, sides[side], patch);
  const stars = Object.values(sides).reduce((n, sd) => n + Object.values(sd.stars || {}).reduce((a, b) => a + b, 0), 0);
  saveData({ sides, stars, played: true });
}
// About 500 Gems for the whole game, both sides (hub rule R33).
const GEMS = { trial: 4, battle: 6, holocron: 3, chapter: 10 };
function addGems(n, why) {
  if (!n) return;
  if (Hub.addGems) Hub.addGems(n, why || 'Jedi Trials', 'jedi'); else Hub.update((s) => { s.gems = (s.gems || 0) + n; });
  toast('+' + n + ' Gems' + (why ? ' · ' + why : ''));
}
function timerSetting() { return Hub.timerMode ? Hub.timerMode() : (((Hub.state().settings || {}).timers) || 'normal'); }

// ---------- Small UI helpers ----------
let toastT = 0;
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 1800);
}
function show(id) { AviVoice.stop(); ['title', 'names', 'story', 'hall'].forEach((s) => { $(s).hidden = s !== id; }); }
function setSide(side) { stage.className = side === 'dark' ? 'side-dark' : 'side-light'; }
function esc(s) { return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function richText(s) {
  return esc(s).replace(/\[\[([^\]]+)\]\]/g, (m, w) => '<span class="word" data-word="' + w + '">' + w + '</span>');
}

// ---------- Title screen ----------
function renderTitle() {
  setSide('light'); show('title');
  const firstTime = !data().prologueDone;
  $('firstStart').hidden = !firstTime;
  document.querySelector('.side-cards').hidden = firstTime;
  $('replayPrologue').hidden = firstTime;
  $('epilogueBtn').hidden = !(data().lightDone && data().darkDone);
  document.querySelector('#title .title-text p').textContent = firstTime ? 'Every Jedi story begins with a spark.' : 'Choose your side, young one.';
  document.querySelectorAll('.side-card').forEach((card) => {
    const side = card.dataset.side, sd = sideData(side);
    const play = card.querySelector('.play'), restart = card.querySelector('.restart');
    const stars = Object.values(sd.stars || {}).reduce((a, b) => a + b, 0);
    card.querySelector('.side-progress').textContent = sd.slot
      ? 'Chapter ' + (sd.slot.chapter || 1) + ' of 6 · ' + stars + ' of 18 stars' + (sd.finished ? ' · finished' : '')
      : (sd.finished ? 'Finished · ' + stars + ' of 18 stars' : '');
    play.textContent = sd.slot ? 'Continue' : 'Begin';
    restart.hidden = !sd.slot;
    restart.textContent = 'Start over';
    restart.dataset.armed = '';
    card.querySelector('.x-hall').hidden = !Object.keys(sd.beaten || {}).length;
    card.querySelector('.x-shop').hidden = !(Hub.saber() && Hub.saber().name);
    card.querySelector('.x-chap').hidden = !(sd.finished || allOpen());
    card.querySelector('.x-map').hidden = !Object.keys(sd.forks || {}).length;
  });
}
document.querySelectorAll('.side-card').forEach((card) => {
  const side = card.dataset.side;
  card.querySelector('.play').addEventListener('click', () => {
    if (sideData(side).slot) return startSide(side, true);
    if (side === 'dark') return pickName();
    startSide(side, false);
  });
  card.querySelector('.x-hall').addEventListener('click', () => openHall(side));
  card.querySelector('.x-chap').addEventListener('click', () => openChapters(side));
  card.querySelector('.x-map').addEventListener('click', () => openPathMap(side));
  card.querySelector('.x-shop').addEventListener('click', async () => {
    setSide(side);
    await runMinigame('workshop', { side, chapter: 1, story: { variablesState: { crystal: data().crystal } }, vars: {}, trophy: awardTrophy });
    renderTitle();
  });
  card.querySelector('.restart').addEventListener('click', (e) => {
    const b = e.currentTarget;
    if (!b.dataset.armed) { b.dataset.armed = '1'; b.textContent = 'Tap again to start over'; return; }
    saveSide(side, { slot: null });
    renderTitle();
  });
});

$('firstStart').addEventListener('click', () => startPrologue('prologue'));
$('replayPrologue').addEventListener('click', () => startPrologue('prologue'));
$('epilogueBtn').addEventListener('click', () => startPrologue('epilogue'));

// ---------- Sith name picker ----------
let pendingName = null;
function pickName() {
  setSide('dark'); show('names');
  const grid = $('nameGrid'); grid.innerHTML = '';
  SITH_NAMES.forEach((n) => {
    const b = document.createElement('button'); b.className = 'btn'; b.textContent = n;
    b.addEventListener('click', () => { pendingName = n; startSide('dark', false); });
    grid.appendChild(b);
  });
}

// ---------- Story state ----------
let story = null, side = 'light', page = null, carry = null, timerRAF = 0;
const session = { wins: {}, played: {}, holoSeen: {}, holoFound: {} }; // per chapter

function newStory() { return new inkjs.Story(JSON.stringify(window.JEDI_STORY)); }

function startSide(s, resume) {
  side = s; setSide(s); show('story');
  story = newStory();
  const sd = sideData(s);
  if (resume && sd.slot) {
    story.state.LoadJson(sd.slot.ink);
    Object.assign(session, sd.slot.session || {});
    page = sd.slot.page; carry = sd.slot.carry || null;
    renderPage();
    return;
  }
  Object.assign(session, { wins: {}, played: {}, holoSeen: {}, holoFound: {} });
  if (s === 'dark') story.variablesState['sith_name'] = pendingName || SITH_NAMES[0];
  if (data().crystal) story.variablesState['crystal'] = data().crystal;
  story.ChoosePathString(s + '_ch1');
  saveChapterStart(1);
  page = null; carry = null;
  advance();
}

function startPrologue(knot) {
  knot = typeof knot === 'string' ? knot : 'prologue';
  side = knot; setSide(knot === 'epilogue' ? 'dark' : 'light'); show('story');
  story = newStory();
  if (data().crystal) story.variablesState['crystal'] = data().crystal;
  Object.assign(session, { wins: {}, played: {}, holoSeen: {}, holoFound: {} });
  story.ChoosePathString(knot);
  page = null; carry = null;
  advance();
}
function finishPrologue(pick) {
  saveData({ prologueDone: true });
  if (pick === 'dark') return pickName();
  startSide('light', false);
}

function saveChapterStart(n) {
  if (side !== 'light' && side !== 'dark') return;
  const starts = Object.assign({}, sideData(side).chapterStarts); starts[n] = story.state.ToJson();
  saveSide(side, { chapterStarts: starts });
}
function allOpen() { try { return !!(Hub.contentUnlocked && Hub.contentUnlocked(GAME)); } catch (e) { return false; } }
function startFromChapter(s, n) {
  const json = (sideData(s).chapterStarts || {})[n];
  if (!json && !allOpen()) return;
  side = s; setSide(s); show('story');
  story = newStory();
  if (json) story.state.LoadJson(json);
  else { // parent mode "unlock everything": start a chapter fresh
    if (s === 'dark') story.variablesState['sith_name'] = SITH_NAMES[0];
    if (data().crystal) story.variablesState['crystal'] = data().crystal;
    story.ChoosePathString(s + '_ch' + n);
  }
  Object.assign(session, { wins: {}, played: {}, holoSeen: {}, holoFound: {} });
  page = null; carry = null; advance();
}

function persist() {
  if (side === 'prologue' || side === 'epilogue') return; // short, not saved
  saveSide(side, { slot: { ink: story.state.ToJson(), page, carry, session, chapter: story.variablesState['chapter'] } });
}

// ---------- Reading the story ----------
function parseTags(tags) {
  const out = {};
  (tags || []).forEach((t) => {
    const i = t.indexOf(':');
    const k = (i < 0 ? t : t.slice(0, i)).trim(), v = i < 0 ? '' : t.slice(i + 1).trim();
    out[k] = v;
  });
  return out;
}
function parseChars(v) {
  if (!v) return [];
  return v.split(',').map((x) => x.trim()).filter(Boolean).map((x) => {
    const [name, mood = 'neutral', pos = 'center'] = x.split(':').map((y) => y.trim());
    return { name, mood, pos };
  });
}

function freshPage(prev) {
  return { bg: prev ? prev.bg : 'thessa_exterior', chars: prev ? prev.chars : [], auto: [], prop: null, lines: [], holocron: null, stop: null, bubble: null };
}

// Applies one line of story (with its tags) to the current page.
// Returns 'break' when the line belongs on a new page.
function applyLine(text, tags) {
  const t = parseTags(tags);
  // A new background always starts a new page. A plain "# page" is a soft break: short pages are
  // merged so each screen has roughly 60 to 120 words (decision 7).
  if (page.lines.length && (t.bg !== undefined || (t.page !== undefined && pageWords(page) >= 50))) return 'break';
  // Too much text for one page: start a new page instead of making Avi scroll.
  if (page.lines.length && text.trim() && !t.minigame && !t.ending && !t.chapter_end && !t.pick_side && tooTall(page.lines, text.trim())) return 'break';
  if (t.bg) page.bg = t.bg;
  if (t.chars !== undefined) page.chars = parseChars(t.chars);
  if (t.prop) page.prop = t.prop; // an object to show in the picture (map pieces, the Heartstone...)
  if (t.holocron) { page.holocron = t.holocron; const ch = story.variablesState['chapter']; session.holoSeen[ch] = (session.holoSeen[ch] || 0) + 1; }
  if (t.chapter) { const [n, ...name] = t.chapter.split(':'); page.chapterCard = { n, name: name.join(':') }; }
  if (t.timed) page.timed = Number(t.timed) || 15;
  const line = text.trim();
  if (line) {
    const m = line.match(/^([A-Z][A-Z0-9 -]{1,14}):\s*(.+)$/);
    if (m) {
      page.lines.push({ who: m[1], text: m[2] });
      const speaker = artName(m[1]);
      let c = page.chars.find((x) => x.name === speaker || (speaker === 'avidark' && x.name === 'avi')) || page.auto.find((x) => x.name === speaker);
      // A speaker with art who isn't on screen yet steps in on a free side (at most two people on screen)
      if (!c && ART_CHARS.includes(speaker)) {
        const shown = page.chars.concat(page.auto);
        const taken = shown.map((x) => x.pos);
        const free = ['left', 'right'].find((p) => !taken.includes(p));
        if (free && shown.length < 2) {
          if (taken.includes('center')) page.chars = page.chars.map((x) => (x.pos === 'center' ? Object.assign({}, x, { pos: free === 'left' ? 'right' : 'left' }) : x));
          c = { name: speaker, mood: /\?\s*$/.test(m[2]) ? 'surprised' : 'neutral', pos: free, auto: true };
          page.auto.push(c);
        }
      }
      page.bubble = m[2].replace(/\[\[|\]\]/g, '').length <= 70 ? { pos: c ? c.pos : 'center', text: m[2].replace(/\[\[|\]\]/g, '') } : null;
    } else {
      page.lines.push({ text: line });
    }
  }
  if (t.minigame) page.stop = { kind: 'minigame', id: t.minigame };
  if (t.trophy) awardTrophy(t.trophy);
  if (t.ending) page.stop = { kind: 'ending', id: t.ending };
  if (t.pick_side) page.stop = { kind: 'pick', side: t.pick_side };
  if (t.chapter_end) page.stop = { kind: 'chapter_end', n: Number(t.chapter_end) };
  return page.stop ? 'stop' : 'ok';
}

// Measures the page text off-screen (same width and fonts as #text) to keep each page scroll-free.
const PAGE_TEXT_MAX = 540;
let measurer = null;
function tooTall(lines, next) {
  if (!measurer) {
    measurer = document.createElement('div'); measurer.id = 'textMeasure';
    measurer.setAttribute('aria-hidden', 'true');
    document.querySelector('.page').appendChild(measurer);
  }
  const m = next.match(/^([A-Z][A-Z0-9 -]{1,14}):\s*(.+)$/);
  const all = lines.concat([m ? { who: m[1], text: m[2] } : { text: next }]);
  measurer.innerHTML = all.map((l) => '<p class="' + (l.who ? 'line' : '') + '">' + (l.who ? '<b>' + esc(l.who) + '</b>' : '') + richText(l.text) + '</p>').join('');
  return measurer.scrollHeight > PAGE_TEXT_MAX;
}

// Speaker label in the story (OREN, AVI...) to the art name
function artName(label) {
  const n = label.toLowerCase().replace(/[^a-z]/g, '');
  if (n === 'avi') return side === 'dark' ? 'avidark' : side === 'prologue' ? 'avikid' : 'avi';
  return n;
}
function pageWords(pg) { return pg.lines.reduce((n, l) => n + l.text.split(/\s+/).length, 0); }

function advance() {
  page = freshPage(page);
  page.chapterCard = null; page.timed = 0;
  if (carry) { const c = carry; carry = null; applyLine(c.text, c.tags); }
  while (!page.stop && story.canContinue) {
    const text = story.Continue();
    const tags = story.currentTags;
    if (applyLine(text, tags) === 'break') { carry = { text, tags }; break; }
  }
  if (!page.stop && !carry && !story.canContinue && !story.currentChoices.length) page.stop = { kind: 'end' };
  persist();
  renderPage();
}

// Character voices: every spoken line on the page, in order. Narration is left for the reader.
function speakPage() { if (page && !$('story').hidden && $('minigame').hidden) AviVoice.say(page.lines.filter((l) => l.who)); }

// ---------- Drawing a page ----------
async function renderPage() {
  cancelTimer();
  const ch = story.variablesState['chapter'];
  $('chapterLabel').textContent = ch === 7 ? 'Epilogue' : ch ? 'Chapter ' + ch : 'Prologue';
  $('meter').style.visibility = (side === 'prologue' || side === 'epilogue') ? 'hidden' : '';
  updateMeter(); updateHolos();
  if (page.chapterCard) await chapterCard(page.chapterCard);

  // Picture
  const bgEl = $('bg');
  bgEl.style.backgroundImage = await backgroundFor(page.bg);
  const charsEl = $('chars'); charsEl.innerHTML = '';
  for (const c of page.chars.concat(page.auto)) {
    const el = await characterEl(c.name, c.mood);
    el.className = 'char ' + c.pos + ' enter';
    charsEl.appendChild(el);
    requestAnimationFrame(() => el.classList.remove('enter'));
  }
  const propEl = $('prop');
  if (page.prop) {
    propEl.innerHTML = page.prop.split('+').map((n) => '<img src="assets/final/jedi_prop_' + n.trim() + '.webp" alt="" onerror="this.remove()">').join('');
    propEl.className = 'n' + page.prop.split('+').length + (/^hilt/.test(page.prop) ? ' hilts' : ''); propEl.hidden = false;
  } else propEl.hidden = true;
  const bub = $('bubble');
  if (page.bubble) { bub.textContent = page.bubble.text; bub.className = page.bubble.pos; bub.hidden = false; } else bub.hidden = true;
  const holo = $('holocron');
  if (page.holocron && !session.holoFound[page.holocron]) {
    const h = [...page.holocron].reduce((a, c) => a + c.charCodeAt(0), 0);
    holo.style.left = (60 + (h * 37) % 420) + 'px'; holo.style.top = (90 + (h * 53) % 300) + 'px';
    holo.hidden = false; holo.dataset.id = page.holocron;
  } else holo.hidden = true;

  // Text
  const textEl = $('text'); textEl.innerHTML = '';
  page.lines.forEach((l, i) => {
    const p = document.createElement('p');
    p.className = (l.who ? 'line ' : '') + 'fade';
    p.style.animationDelay = (i * 0.12) + 's';
    p.innerHTML = l.who ? '<b>' + esc(l.who === 'AVI' && side === 'dark' ? story.variablesState['sith_name'] : l.who) + '</b>' + richText(l.text) : richText(l.text);
    textEl.appendChild(p);
  });
  textEl.scrollTop = 0;
  requestAnimationFrame(moreCue);
  speakPage();

  // Buttons
  const box = $('choices'); box.innerHTML = '';
  const addBtn = (label, cls, fn) => { const b = document.createElement('button'); b.className = 'btn ' + (cls || ''); b.textContent = label; b.addEventListener('click', fn, { once: true }); box.appendChild(b); return b; };
  if (page.stop && page.stop.kind === 'minigame') {
    addBtn('Begin the trial', 'primary', () => playMinigame(page.stop.id));
  } else if (page.stop && page.stop.kind === 'chapter_end') {
    addBtn('Finish the chapter', 'primary', () => endChapter(page.stop.n));
  } else if (page.stop && page.stop.kind === 'ending') {
    addBtn('The end', 'primary', () => finishSide(page.stop.id));
  } else if (page.stop && page.stop.kind === 'pick') {
    const pick = page.stop.side;
    addBtn(pick === 'dark' ? 'Begin the dark side' : 'Begin the light side', 'primary', () => finishPrologue(pick));
  } else if (page.stop && page.stop.kind === 'end') {
    addBtn('Back to choose a side', 'primary', renderTitle);
  } else if (carry || (story.canContinue && !story.currentChoices.length)) {
    addBtn('Next', 'primary', advance);
  } else {
    const choices = story.currentChoices;
    choices.forEach((c) => addBtn(c.text, '', () => choose(c.index)));
    if (page.timed && choices.length) startTimer(page.timed, () => choose(choices[0].index));
  }
}

// A bouncing "more" arrow when the page text still needs scrolling.
function moreCue() {
  const t = $('text');
  const c = $('moreCue');
  c.hidden = !(t.scrollHeight - t.scrollTop - t.clientHeight > 8);
  if (!c.hidden) c.style.top = (t.offsetTop + t.clientHeight - 38) + 'px';
}
$('text').addEventListener('scroll', moreCue, { passive: true });
$('moreCue').addEventListener('click', () => { const t = $('text'); t.scrollBy({ top: t.clientHeight * 0.7, behavior: 'smooth' }); });

function choose(i) { cancelTimer(); story.ChooseChoiceIndex(i); advance(); }

function startTimer(seconds, onDone) {
  const mode = timerSetting();
  if (mode === 'off') return;
  const total = (mode === 'relaxed' ? seconds * 2 : seconds) * 1000;
  const bar = $('timer'), fill = bar.firstElementChild; bar.hidden = false;
  const t0 = performance.now();
  const tick = (now) => {
    const f = Math.max(0, 1 - (now - t0) / total);
    fill.style.transform = 'scaleX(' + f + ')';
    if (f <= 0) { bar.hidden = true; onDone(); return; }
    timerRAF = requestAnimationFrame(tick);
  };
  timerRAF = requestAnimationFrame(tick);
}
function cancelTimer() { cancelAnimationFrame(timerRAF); $('timer').hidden = true; }

function updateMeter() {
  const l = story.variablesState['light'] || 0, d = story.variablesState['dark'] || 0;
  const total = Math.max(6, l + d);
  document.querySelector('#meter .fill-light').style.width = (l / total * 50) + '%';
  document.querySelector('#meter .fill-dark').style.width = (d / total * 50) + '%';
}
function updateHolos() {
  const n = Object.keys(session.holoFound).length;
  $('holoCount').innerHTML = n ? '<img src="assets/final/jedi_icon_holocron.webp" alt="" onerror="this.replaceWith(\'◆\')"> ' + n : '';
}

function chapterCard(card) {
  return new Promise((resolve) => {
    const el = $('chapterCard');
    el.querySelector('.num').textContent = Number(card.n) === 7 ? 'Secret epilogue' : Number(card.n) ? 'Chapter ' + card.n : 'Prologue';
    el.querySelector('.name').textContent = card.name;
    el.hidden = false;
    const done = () => { el.hidden = true; resolve(); };
    const t = setTimeout(done, 2600);
    el.addEventListener('click', () => { clearTimeout(t); done(); }, { once: true });
  });
}

// ---------- Mini-games ----------
async function playMinigame(id) {
  AviVoice.stop();
  const ch = story.variablesState['chapter'];
  // the trial screen shows the current scene behind it, darkened
  try { const bgv = await backgroundFor(page.bg); $('minigame').style.setProperty('--scene-bg', bgv.startsWith('url(') ? bgv : 'none'); } catch (e) {}
  const result = await runMinigame(id, { side, chapter: ch, story, trophy: awardTrophy, vars: story.variablesState });
  story.variablesState['last_result'] = result;
  session.played[ch] = (session.played[ch] || 0) + 1;
  if (result === 'win') {
    session.wins[ch] = (session.wins[ch] || 0) + 1;
    // Gems only for the first win of each trial on each side (replays keep the ~500 Gem budget).
    const firstWin = !(side === 'light' || side === 'dark') || !(sideData(side).beaten || {})[id];
    if (side === 'light' || side === 'dark') saveSide(side, { beaten: Object.assign({}, sideData(side).beaten, { [id]: true }) });
    if (firstWin) addGems(BATTLES.includes(id) ? GEMS.battle : GEMS.trial, 'Trial complete');
  }
  page.stop = null;
  if (story.currentChoices.length) story.ChooseChoiceIndex(0); // the "Begin the trial" pause choice
  advance();
}

// ---------- Holocrons ----------
$('holocron').addEventListener('click', (e) => {
  const id = e.currentTarget.dataset.id;
  if (!id || session.holoFound[id]) return;
  session.holoFound[id] = story.variablesState['chapter'];
  e.currentTarget.hidden = true;
  const paid = (side === 'light' || side === 'dark') ? (sideData(side).holoPaid || {}) : {};
  if (!paid[id]) {
    addGems(GEMS.holocron, 'Holocron found!');
    if (side === 'light' || side === 'dark') saveSide(side, { holoPaid: Object.assign({}, paid, { [id]: true }) });
  } else toast('Holocron found!');
  updateHolos(); persist(); checkHoloHunter();
});
// All 18 on one side, counted over every play-through (holoPaid remembers them), not just this one.
function checkHoloHunter() {
  if (side !== 'light' && side !== 'dark') return;
  const all = Object.assign({}, sideData(side).holoPaid, session.holoFound);
  if (Object.keys(all).length >= 18) awardTrophy('holocron_hunter');
}

// ---------- Trophies and endings ----------
const TROPHIES = {};
((window.HUB_CATALOG && HUB_CATALOG.trophies && HUB_CATALOG.trophies.jedi) || []).forEach(([id, title, desc]) => { TROPHIES[id] = { title, desc }; });
function awardTrophy(id) {
  if (!Hub.awardTrophy) return;
  const already = ((Hub.state().trophies || {})['jedi.' + id]);
  Hub.awardTrophy(GAME, id, TROPHIES[id] || { title: id });
  if (!already) setTimeout(() => toast('Trophy: ' + ((TROPHIES[id] || {}).title || id) + '!'), 900);
}
const ENDING_TROPHY = { light_hero: 'true_hero', light_tempted: 'grey_wanderer', dark_triumph: 'sith_triumphant', dark_redemption: 'return_to_the_light' };
function finishSide(endingId) {
  if (endingId === 'epilogue') { saveData({ epilogue: true }); awardTrophy('two_paths_one_avi'); toast('You unlocked the Grey wanderer cape in the hub!'); setTimeout(renderTitle, 1200); return; }
  endChapter(6, () => {
    const sd = sideData(side);
    saveSide(side, { finished: true, endings: Object.assign({}, sd.endings, { [endingId]: true }), slot: null });
    saveData(side === 'dark' ? { darkDone: true } : { lightDone: true });
    awardTrophy(side === 'dark' ? 'path_of_shadow' : 'path_of_light');
    if (ENDING_TROPHY[endingId]) awardTrophy(ENDING_TROPHY[endingId]);
    checkHoloHunter();
    renderTitle();
  });
}

// ---------- Chapter end ----------
function endChapter(n, after) {
  AviVoice.stop();
  const won = session.wins[n] || 0, played = session.played[n] || 0;
  const holosHere = Object.values(session.holoFound).filter((c) => c === n).length;
  const seen = Math.max(session.holoSeen[n] || 0, 1);
  let stars = 1;
  if (played && won >= played) stars = 2;
  if (stars === 2 && holosHere >= Math.min(seen, CHAPTER_HOLOCRONS)) stars = 3;
  const sd = sideData(side);
  const best = Object.assign({}, sd.stars); best[n] = Math.max(best[n] || 0, stars);
  // Path Map: remember the big choice of this chapter
  const fv = FORKS[side] ? forkValue(side, n, story.variablesState, data().crystal) : null;
  const forks = Object.assign({}, sd.forks);
  if (fv != null) forks[n] = Object.assign({}, forks[n], { [fv]: true });
  const firstTime = !(sd.stars || {})[n];
  saveSide(side, { stars: best, chapter: Math.max(sd.chapter || 0, n), forks });
  if (firstTime) addGems(GEMS.chapter, 'Chapter ' + n + ' complete');

  const el = $('chapterEnd');
  el.querySelector('h2').textContent = 'Chapter ' + n + ' complete!';
  el.querySelector('.stars').innerHTML = [1, 2, 3].map((i) => '<span class="' + (i <= stars ? '' : 'off') + '">★</span>').join('');
  const l = story.variablesState['light'] || 0, d = story.variablesState['dark'] || 0;
  el.querySelector('.summary').textContent = (l > d ? 'The Force leans toward the light in you.' : d > l ? 'The dark side grows stronger in you.' : 'You walk between the light and the dark.') +
    (stars < 3 ? (stars < 2 ? ' Win every trial for a second star.' : ' Find every hidden holocron for a third star.') : '');
  const oldStrip = el.querySelector('.pm-strip'); if (oldStrip) oldStrip.remove();
  if (FORKS[side]) { const strip = renderChapterStrip(side, sideData(side), n, fv); if (strip) el.querySelector('.summary').after(strip); }
  el.hidden = false;
  el.querySelector('.next').addEventListener('click', () => { el.hidden = true; page.stop = null; if (after) after(); else { if (n < 6) saveChapterStart(n + 1); advance(); } }, { once: true });
}

// ---------- Trial Hall (decision 17) and chapter select (decision 58) ----------
const TRIAL_NAMES = {
  catch_scrap: 'Catch the Scrap', saber_drills: 'Saber Drills', blaster_deflect: 'Deflect the Bolts', bridge_stones: ['Bridge of Stones', 'Pillar Pull'], crystal_call: 'Singing Crystals',
  calm_mind: 'Calm Mind', focus_fire: 'Focus the Fire', mirror_cave: 'The Mirror Cave', riddles_tolla: "Tolla's Riddles", scroll_index: 'Scroll Index', bargain_brixx: "Brixx's Bargain", guard_trick: 'The Mind Trick',
  hyperspace: ['Plot the Jump', 'Plot the Escape'], logic_tibbo: 'Find the Stowaway', logic_hex: 'Fix Hex', drifting_gate: 'The Drifting Gate', echo_lock: 'The Echo Lock', guardian: "The Guardian's Seals",
  duel_1: 'Duel 1', duel_2: 'Duel 2', duel_3: 'Final Duel', market_chase: 'Market Chase', starship: 'Convoy Battle', sentinels_1: 'Crystal Sentinels', sentinels_2: 'Sentinel Squad'
};
const trialName = (id, s) => { const n = TRIAL_NAMES[id]; return Array.isArray(n) ? n[s === 'dark' ? 1 : 0] : n; }; // same names as the trials' own title cards
const NO_REPLAY = ['crystal_pick', 'workshop'];
function openHall(s) {
  side = s; setSide(s); show('hall');
  $('hall').querySelector('.hall-title').textContent = s === 'dark' ? 'The Dark Training Pit' : 'The Trial Hall';
  $('hall').querySelector('.hall-sub').textContent = 'Replay any trial you have beaten, in a harder version. Your first win on each pays Gems.';
  const grid = $('hallGrid'); grid.innerHTML = ''; grid.classList.remove('as-map');
  const sd = sideData(s);
  Object.keys(sd.beaten || {}).filter((id) => !NO_REPLAY.includes(id) && TRIAL_NAMES[id]).forEach((id) => {
    const b = document.createElement('button'); b.className = 'btn hall-item' + ((sd.hallWins || {})[id] ? ' done' : '');
    b.innerHTML = '<b>' + trialName(id, s) + '</b><span>' + ((sd.hallWins || {})[id] ? '✓ Beaten in hard mode' : 'Hard mode') + '</span>';
    b.addEventListener('click', async () => {
      const r = await runMinigame(id, { side: s, chapter: 6, hard: true, story: { variablesState: {} }, vars: {}, trophy: awardTrophy });
      if (r === 'win' && !(sideData(s).hallWins || {})[id]) { saveSide(s, { hallWins: Object.assign({}, sideData(s).hallWins, { [id]: true }) }); addGems(GEMS.trial, 'Trial Hall'); }
      openHall(s);
    });
    grid.appendChild(b);
  });
}
function openPathMap(s) {
  side = s; setSide(s); show('hall');
  $('hall').querySelector('.hall-title').textContent = 'Path Map';
  $('hall').querySelector('.hall-sub').textContent = 'The big choices on the ' + (s === 'dark' ? 'Dark' : 'Light') + ' side. Lit paths are ones you took. Grey ones you have not tried yet.';
  const grid = $('hallGrid'); grid.innerHTML = ''; grid.classList.add('as-map');
  grid.appendChild(renderPathMap(s, sideData(s)));
}
function openChapters(s) {
  side = s; setSide(s); show('hall');
  $('hall').querySelector('.hall-title').textContent = 'Chapters';
  $('hall').querySelector('.hall-sub').textContent = 'Play any chapter again. Your choices from that playthrough are kept, so you can try a different path.';
  const grid = $('hallGrid'); grid.innerHTML = ''; grid.classList.remove('as-map');
  const NAMES = s === 'dark' ? ['The Summons', 'The First Map Piece', 'The Market Chase', 'The Convoy', 'The Asteroid Temple', 'The Heartstone'] : ['The Calling', 'The First Map Piece', 'The Market Chase', 'The Convoy', 'The Asteroid Temple', 'The Heartstone'];
  const sd = sideData(s);
  NAMES.forEach((name, i) => {
    const n = i + 1, ok = !!(sd.chapterStarts || {})[n] || allOpen();
    const b = document.createElement('button'); b.className = 'btn hall-item'; b.disabled = !ok;
    b.innerHTML = '<b>Chapter ' + n + '</b><span>' + name + ' · ' + '★'.repeat((sd.stars || {})[n] || 0) + '</span>';
    b.addEventListener('click', () => startFromChapter(s, n));
    grid.appendChild(b);
  });
}
document.querySelector('#hall .hall-back').addEventListener('click', renderTitle);

// ---------- Lexicon taps ----------
$('text').addEventListener('click', (e) => {
  const w = e.target.closest('.word'); const pop = $('wordPop');
  if (!w) { pop.hidden = true; return; }
  const word = w.dataset.word, def = LEXICON[word.toLowerCase()] || '';
  pop.querySelector('b').textContent = word; pop.querySelector('span').textContent = def;
  const r = w.getBoundingClientRect(), sr = stage.getBoundingClientRect(), s = sr.width / 1180;
  pop.style.left = Math.min(760, (r.left - sr.left) / s) + 'px';
  pop.style.top = ((r.bottom - sr.top) / s + 8) + 'px';
  pop.hidden = false; noteWord(word);
});
stage.addEventListener('click', (e) => { if (!e.target.closest('.word') && !e.target.closest('#wordPop')) $('wordPop').hidden = true; }, true);

// ---------- Pause ----------
$('meter').before(AviVoice.button(speakPage));
$('pauseBtn').addEventListener('click', () => { AviVoice.stop(); cancelTimer(); $('pause').hidden = false; });
$('resumeBtn').addEventListener('click', () => { $('pause').hidden = true; renderPage(); });
$('titleBtn').addEventListener('click', () => { $('pause').hidden = true; renderTitle(); });

saveData({ played: true });
renderTitle();

// Hub break reminder: pause the story while the break screen is up.
window.addEventListener('hub:break', (e) => {
  if (e.detail && e.detail.on && !$('story').hidden && $('pause').hidden) { cancelTimer(); $('pause').hidden = false; }
});
