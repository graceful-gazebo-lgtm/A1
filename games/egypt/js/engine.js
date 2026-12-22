// Shared systems: stage, saving, sound, dialogue, puzzle panels with sand timer and hints,
// inventory, journal, pause menu and the star screen.
import { SIGNS, WORDS, GODS, g } from './data.js';
import { ART } from './art.js';
import { h, signEl, lineEl } from './glyph.js';
import { HOW } from './howto.js';

export const $ = (id) => document.getElementById(id);
const GAME = 'egypt';
export const HAS_HUB = typeof window.Hub !== 'undefined';

// ---------- stage scaling (1180 x 820, like the hub)
export function fitStage() {
  const st = $('stage');
  const s = Math.min(window.innerWidth / 1180, window.innerHeight / 820);
  st.style.transform = `translate(-50%,-50%) scale(${s})`;
}

// ---------- save
const blank = () => ({ chambers: {}, learned: {}, words: {}, disc: {}, secrets: {}, timerOn: true, seen: {} });
export const S = Object.assign(blank(), HAS_HUB ? (Hub.progress(GAME).save || {}) : JSON.parse(localStorage.getItem('egyptSave') || '{}'));
export function chamberSave(n) {
  S.chambers[n] = S.chambers[n] || { stars: [false, false, false], done: false, solved: {}, meta: {}, inv: [], flags: {}, clears: 0 };
  return S.chambers[n];
}
export function totalStars() { return [1, 2, 3, 4].reduce((a, n) => a + (S.chambers[n] ? S.chambers[n].stars.filter(Boolean).length : 0), 0); }
export function save() {
  const stars = totalStars();
  const summary = {
    played: true, save: S, stars, starsMax: 12,
    chambers: Object.fromEntries([1, 2, 3, 4].map((n) => [n, { stars: S.chambers[n] ? S.chambers[n].stars.filter(Boolean).length : 0 }])),
  };
  if (S.chambers[2] && S.chambers[2].done) summary.hat = true;
  if (S.chambers[4] && S.chambers[4].done) summary.completed = true;
  if (stars >= 12) summary.scribe = true;
  if (HAS_HUB) Hub.saveProgress(GAME, summary); else localStorage.setItem('egyptSave', JSON.stringify(S));
}
export function resetSave() { Object.keys(S).forEach((k) => delete S[k]); Object.assign(S, blank()); save(); }
export function allOpen() { return HAS_HUB && ((Hub.contentUnlocked && Hub.contentUnlocked(GAME)) || Hub.settings().unlockAll); }

export function addGems(n, why) {
  if (!n) return;
  if (HAS_HUB && Hub.addGems) Hub.addGems(n, why, GAME);
  else if (HAS_HUB) Hub.update((s) => { s.gems = (s.gems || 0) + n; });
  toast(`+${n} Gems${why ? ' · ' + why : ''}`);
}
export const TROPHIES = {
  first_light: ['First Light', 'Light the tomb.'],
  name_in_stone: ['Name in Stone', 'Write your name in a cartouche.'],
  champollion: ['Champollion', 'Decode Ptolemy and Cleopatra on the first try.'],
  royal_accountant: ['Royal Accountant', 'Solve every treasury puzzle before the sand runs out.'],
  big_numbers: ['Big Numbers', 'Read a number over 1,000.'],
  stargazer: ['Stargazer', 'Line up Sopdet and Sah.'],
  light_as_a_feather: ['Light as a Feather', 'Balance the scales on the first try.'],
  free_at_last: ['Free at Last', 'Escape the tomb.'],
  secret_keeper: ['Secret Keeper', 'Find all 4 hidden secrets, including Bastet.'],
  royal_scribe: ['Royal Scribe', 'Earn all 12 stars.']
};
export function trophy(id) {
  const [title, desc] = TROPHIES[id];
  let isNew = true;
  if (HAS_HUB) {
    const have = (Hub.state().trophies || {})['egypt.' + id];
    if (have) isNew = false;
    else if (Hub.awardTrophy) Hub.awardTrophy(GAME, id, { title, desc, icon: 'egypt_trophy_' + id });
    else Hub.update((s) => { s.trophies = s.trophies || {}; s.trophies['egypt.' + id] = { game: GAME, title, desc, icon: 'egypt_trophy_' + id, at: Date.now() }; });
  } else { if (S.seen['tr_' + id]) isNew = false; S.seen['tr_' + id] = 1; }
  if (isNew) { sfx('trophy'); toast(`🏆 Trophy: ${title}`, 3200); }
}

// ---------- sound (simple synth placeholders until real sound effects arrive)
let actx = null;
export function sfx(kind) {
  if (S.muted) return;
  if (window.EgyptSfx && EgyptSfx[kind]) { if (AviAudio.soundOn()) EgyptSfx[kind](); return; } // richer sounds from js/music.js
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const t = actx.currentTime;
    const notes = {
      tap: [[660, 0.05]], ok: [[523, 0.08], [784, 0.12]], wrong: [[180, 0.18]], door: [[110, 0.5]],
      star: [[784, 0.08], [988, 0.08], [1319, 0.2]], trophy: [[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.3]],
      sand: [[300, 0.3]], pick: [[880, 0.06]]
    }[kind] || [[440, 0.05]];
    let off = 0;
    notes.forEach(([f, d]) => {
      const o = actx.createOscillator(); const gn = actx.createGain();
      o.type = kind === 'door' || kind === 'wrong' ? 'sawtooth' : 'triangle';
      o.frequency.value = f; gn.gain.setValueAtTime(0.12, t + off); gn.gain.exponentialRampToValueAtTime(0.001, t + off + d);
      o.connect(gn).connect(actx.destination); o.start(t + off); o.stop(t + off + d + 0.02); off += d * 0.9;
    });
  } catch (e) { /* no audio */ }
}
// Read-aloud: recorded AI voice clips (assets/voice/<key>.mp3, made by tools/voice/gen.py) for every
// fixed line; anything else falls back to the device's best built-in voice.
const normLine = (t) => String(t).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
export function voiceKey(who, text) { // djb2 over code points; must match tools/voice/gen.py
  let h = 5381; for (const ch of who + '|' + normLine(text)) h = (Math.imul(h, 33) ^ ch.codePointAt(0)) >>> 0;
  return h.toString(16).padStart(8, '0');
}
let voiceSet = null; let clip = null;
fetch('assets/voice/index.json').then((r) => r.json()).then((a) => { voiceSet = new Set(a); }).catch(() => { voiceSet = new Set(); });
function bestVoice() {
  const vs = ('speechSynthesis' in window) ? speechSynthesis.getVoices().filter((v) => /^en/i.test(v.lang)) : [];
  const score = (v) => (/premium/i.test(v.name) ? 50 : 0) + (/enhanced|neural|natural/i.test(v.name) ? 40 : 0) + (/siri/i.test(v.name) ? 30 : 0) + (/en-GB/i.test(v.lang) ? 5 : 0) + (/daniel|serena|samantha|karen|google uk/i.test(v.name) ? 10 : 0) + (v.localService ? 2 : 0) - (/compact|eloquence|novelty|bad news|zarvox|whisper|bells|bubbles|trinoids|albert|fred/i.test(v.name) ? 60 : 0);
  return vs.sort((a, b) => score(b) - score(a))[0] || null;
}
export function stopSpeak() {
  if (clip) { clip.pause(); clip = null; }
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}
export function speak(text, who = 'narrator') {
  stopSpeak();
  const key = voiceKey(who, text);
  if (voiceSet && voiceSet.has(key)) {
    clip = new Audio('assets/voice/' + key + '.mp3');
    clip.play().catch(() => {});
    return;
  }
  if (!('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(normLine(text).replace(/^Guardian:\s*/, ''));
  const v = bestVoice(); if (v) { u.voice = v; u.lang = v.lang; }
  u.rate = 0.95; speechSynthesis.speak(u);
}
if ('speechSynthesis' in window) speechSynthesis.getVoices(); // warm the voice list (Safari loads it late)

// ---------- toasts and dialogue
export function toast(text, ms = 2200) {
  const n = document.querySelectorAll('.toast:not(.out)').length;
  const t = h('div', 'toast', text); t.style.bottom = (22 + n * 58) + 'px'; $('stage').appendChild(t);
  setTimeout(() => t.classList.add('out'), ms); setTimeout(() => t.remove(), ms + 500);
}
export const PORTRAITS = {
  ba: (text = '') => {
    const pose = /\bha\b|haha|giggl|laugh|silly|joke/i.test(text) ? 'laugh' : /wings|\bfl(y|ies|ew|utter)/i.test(text) ? 'fly' : 'idle';
    const pic = ART['egypt_char_ba_' + pose] || ART.egypt_char_ba_idle;
    return pic ? `<img class="pimg" data-pose="${pose}" src="${pic}" alt="">` : '<div class="ba-face">🐦<span>☺</span></div>';
  },
  avi: (text = '') => {
    const puzzled = /^(hmm|um|wait)\b|\.\.\./i.test(text) && !/!/.test(text);
    const mood = puzzled ? 'puzzled' : /\?\s*$/.test(text) ? 'surprised' : /!/.test(text) ? 'happy' : 'neutral';
    const pic = ART['egypt_char_avi_portrait_' + mood] || ART.egypt_char_avi_portrait_neutral;
    if (pic) return `<img class="pimg avi-pic${mood === 'neutral' ? '' : ' profile'}" src="${pic}" alt="">`;
    return (HAS_HUB && Hub.avatarThumb()) ? `<img src="${Hub.avatarThumb()}" alt="">` : '<div class="avi-face">🧒</div>';
  },
  narrator: () => '<div class="narr-face">📜</div>'
};
// lines: [{who:'ba'|'avi'|'narrator', text}] or strings (Ba). Resolves when finished.
export function talk(lines) {
  lines = lines.map((l) => (typeof l === 'string' ? { who: 'ba', text: l } : l));
  return new Promise((resolve) => {
    const box = $('dialog'); let i = 0;
    const show = () => {
      const l = lines[i];
      box.innerHTML = '';
      const p = h('div', 'portrait ' + l.who, PORTRAITS[l.who](l.text));
      // Ba's beak moves while the line starts
      clearInterval(talk.flap);
      if (l.who === 'ba' && ART.egypt_char_ba_talk && ART.egypt_char_ba_idle && p.querySelector('img[data-pose="idle"]')) {
        const im = p.querySelector('img'); let n = 0;
        talk.flap = setInterval(() => { n++; im.src = n % 2 && n < 12 ? ART.egypt_char_ba_talk : ART.egypt_char_ba_idle; if (n >= 12) clearInterval(talk.flap); }, 230);
      }
      const body = h('div', 'dbody');
      body.appendChild(h('div', 'dname', { ba: 'Ba', avi: 'You', narrator: '' }[l.who]));
      body.appendChild(h('div', 'dtext', l.text));
      const row = h('div', 'drow');
      const ra = h('button', 'icon read', '🔊'); ra.setAttribute('aria-label', 'Read aloud');
      ra.onclick = (e) => { e.stopPropagation(); speak(l.text, l.who); };
      const nx = h('button', 'btn primary', i < lines.length - 1 ? 'Next' : 'OK');
      nx.onclick = (e) => { e.stopPropagation(); stopSpeak(); sfx('tap'); i++; if (i < lines.length) show(); else { box.hidden = true; resolve(); } };
      row.append(ra, nx); body.appendChild(row);
      box.append(p, body); box.hidden = false;
    };
    show();
  });
}

// ---------- learning
export function learnSigns(codes) {
  let n = 0;
  codes.forEach((c) => { if (!S.learned[c]) { S.learned[c] = 1; n++; } });
  if (n) { save(); toast(`📜 ${n} new sign${n > 1 ? 's' : ''} in your journal`); }
}
export function learnWord(id) { if (!S.words[id]) { S.words[id] = 1; save(); toast('📜 New word in your journal'); } }
export function discover(id, title, text) { if (!S.disc[id]) { S.disc[id] = { title, text }; save(); } }

// ---------- sand timer settings
// Hub parent setting: 'normal' | 'relaxed' | 'off'. In-game switch: S.timerOn.
export function timerMode() {
  const hub = HAS_HUB && Hub.timerMode ? Hub.timerMode() : ((HAS_HUB && Hub.settings().timers) || 'normal');
  if (hub === 'off' || !S.timerOn) return 'off';
  return hub;
}

// ---------- puzzle panel
// def: {id, chamber, title, timer (seconds), hints:[nudge, clue, answer], build(body, ctx)}
let running = null; // current timer
let onBreak = false; // the hub's break reminder pauses the sand
window.addEventListener('hub:break', (e) => { onBreak = !!(e.detail && e.detail.on); });
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
let howOpen = false; // the sand waits while the how-to-play card is up
// What each panel is made of: carved wall, starry ceiling, or (the default) a sheet of papyrus.
const SKINS = { scrollcase: 'stone', direction: 'stone', doorpad: 'stone', fallen: 'stone', name: 'stone', champollion: 'stone', boyking: 'stone', gods: 'stone', door: 'stone', fewest: 'stone', stars: 'night' };
export function openPuzzle(def) {
  const cs = chamberSave(def.chamber);
  const meta = cs.meta[def.id] = cs.meta[def.id] || { wrong: 0, timedOut: false, used: 0, left: null, hint: 0 };
  const ov = $('panel'); ov.innerHTML = ''; ov.hidden = false;
  const card = h('div', 'pcard skin-' + (SKINS[def.id] || 'papyrus') + ' pz-' + def.id);
  const head = h('div', 'phead');
  const close = h('button', 'icon', '✕'); close.setAttribute('aria-label', 'Close');
  const title = h('h2', null, def.title);
  const glass = h('div', 'glass');
  const hintBtn = h('button', 'btn hint', '🐦 Hint');
  const how = HOW[def.id];
  const howKey = 'how_' + def.id + (how && how.v ? '_' + how.v : ''); // raise `v` in howto.js when a puzzle's rules change, so its card shows once more
  const howBtn = h('button', 'icon howbtn', '?'); howBtn.setAttribute('aria-label', 'How to play'); howBtn.hidden = !how;
  head.append(close, title, glass, howBtn, hintBtn);
  const body = h('div', 'pbody');
  const foot = h('div', 'pfoot');
  card.append(head, body, foot); ov.appendChild(card);

  // sand timer
  const mode = timerMode();
  const total = Math.round((def.timer || 150) * (mode === 'relaxed' ? 1.5 : 1));
  if (meta.left == null) meta.left = total;
  stopTimer();
  if (mode !== 'off' && def.timer !== 0 && !cs.solved[def.id]) {
    glass.innerHTML = '<span class="sand-top"></span><span class="sand-bot"></span><b>⌛</b>';
    const draw = () => { glass.style.setProperty('--p', Math.max(0, meta.left / total)); };
    draw();
    running = setInterval(() => {
      if (howOpen || onBreak || document.hidden || !$('dialog').hidden || !$('journal').hidden || !$('pause').hidden) return; // sand waits while reading or paused
      meta.left -= 1; draw();
      if (meta.left <= 0 && !meta.timedOut) {
        meta.timedOut = true; stopTimer(); glass.classList.add('empty'); sfx('sand');
        fb('The sand gave up before you did. Keep going, there\'s no rush.', 'info');
      }
    }, 1000);
    if (meta.timedOut) glass.classList.add('empty');
  } else glass.hidden = true;

  const fb = (text, kind = 'info') => { foot.innerHTML = ''; foot.appendChild(h('div', 'fb ' + kind, text)); };
  const ctx = {
    body, foot, fb, meta,
    solve(msg) {
      if (cs.solved[def.id]) return;
      cs.solved[def.id] = true; stopTimer(); sfx('ok');
      card.classList.remove('won'); void card.offsetWidth; card.classList.add('won');
      const pk = 'pz' + def.chamber + def.id;
      if (!S.seen[pk] && def.chamber <= 4) { S.seen[pk] = 1; setTimeout(() => addGems(5, 'Puzzle solved'), 600); }
      save();
      fb(msg || 'Solved!', 'good');
      setTimeout(() => { closePanel(); def.onSolved && def.onSolved(); }, def.solveDelay || 1400);
    },
    wrong(msg) {
      meta.wrong++; sfx('wrong'); card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
      fb(msg || 'Not quite. Try again!', 'bad');
      if (meta.wrong === 3 && meta.hint === 0) setTimeout(() => fb('Ba: "Want a little nudge? Tap Hint any time."', 'info'), 1300);
      save();
    },
    close: () => closePanel()
  };
  hintBtn.onclick = () => {
    sfx('tap');
    const hs = typeof def.hints === 'function' ? def.hints() : def.hints;
    const lvl = Math.min(meta.hint, hs.length - 1); meta.hint = Math.min(meta.hint + 1, hs.length);
    const label = ['Nudge', 'Clue', 'Answer'][lvl] || 'Hint';
    fb(`<b>Ba's ${label}:</b> ${hs[lvl]}`, 'hint'); save();
  };
  close.onclick = () => { sfx('tap'); closePanel(); };
  def.build(body, ctx);
  const showHow = () => {
    howOpen = true;
    const ov2 = h('div', 'howto');
    const box = h('div', 'howbox');
    box.appendChild(h('div', 'howkicker', 'How to play'));
    box.appendChild(h('h3', null, '🎯 ' + how.goal));
    const ol = h('ol'); how.steps.forEach((t) => ol.appendChild(h('li', null, t))); box.appendChild(ol);
    if (!glass.hidden) box.appendChild(h('p', 'howsand', '⌛ The sand timer is just for fun. Nothing bad happens if it runs out.'));
    box.appendChild(h('p', 'howsand', '🐦 Stuck? Tap Hint. Hints are always free.'));
    const go = h('button', 'btn primary', "Let's go!");
    go.onclick = () => { sfx('tap'); howOpen = false; ov2.remove(); S.seen[howKey] = 1; save(); };
    box.appendChild(go); ov2.appendChild(box); card.appendChild(ov2);
  };
  howBtn.onclick = () => { sfx('tap'); if (!card.querySelector('.howto')) showHow(); };
  if (how && !S.seen[howKey] && !cs.solved[def.id]) showHow();
  if (cs.solved[def.id]) fb('Already solved. You can try it again for fun.', 'good');
}
function stopTimer() { if (running) clearInterval(running); running = null; howOpen = false; }
export function closePanel() { stopTimer(); $('panel').hidden = true; $('panel').innerHTML = ''; save(); if (window.__afterPanel) window.__afterPanel(); }

// A choice row helper: options [{html, ok}] -> buttons
export function choices(parent, opts, onPick, cls = '') {
  const row = h('div', 'choices ' + cls);
  opts.forEach((o) => {
    const b = h('button', 'choice', o.html);
    b.onclick = () => { sfx('tap'); onPick(o, b); };
    row.appendChild(b);
  });
  parent.appendChild(row); return row;
}

// Sign keypad. signs: list of codes; showKeys: show the sound under each sign.
export function keypad(parent, signs, { showKeys = true, max = 6, onChange, size = 46, slots = null } = {}) {
  const wrap = h('div', 'keypad-wrap');
  const out = h('div', 'kp-out');
  const pad = h('div', 'keypad');
  const entered = [];
  const render = () => {
    out.innerHTML = '';
    const n = slots || Math.max(entered.length, 1);
    for (let i = 0; i < n; i++) {
      const sl = h('span', 'kp-slot');
      if (entered[i]) sl.appendChild(signEl(entered[i], { size: 50 }));
      out.appendChild(sl);
    }
    onChange && onChange(entered.slice());
  };
  signs.forEach((c) => {
    const b = h('button', 'key');
    b.appendChild(signEl(c, { size, grey: !S.learned[c] && !showKeys }));
    if (showKeys && SIGNS[c].key) b.appendChild(h('small', null, SIGNS[c].key));
    b.onclick = () => { if (entered.length < (slots || max)) { entered.push(c); sfx('pick'); render(); } };
    pad.appendChild(b);
  });
  const ctl = h('div', 'kp-ctl');
  const back = h('button', 'btn', '⌫ Undo'); back.onclick = () => { entered.pop(); sfx('tap'); render(); };
  const clr = h('button', 'btn', 'Clear'); clr.onclick = () => { entered.length = 0; sfx('tap'); render(); };
  ctl.append(back, clr);
  wrap.append(out, pad, ctl); parent.appendChild(wrap);
  render();
  return { get: () => entered.slice(), clear: () => { entered.length = 0; render(); }, out, ctl };
}

// Number pad: stroke, hobble, coil, (lotus). Returns {value(), clear()}.
export function numpad(parent, { lotus = false, onChange } = {}) {
  const wrap = h('div', 'numpad-wrap');
  const out = h('div', 'np-out'); const val = h('div', 'np-val');
  const entered = [];
  const render = () => {
    out.innerHTML = '';
    const counts = {};
    entered.forEach((c) => { counts[c] = (counts[c] || 0) + 1; });
    ['M12', 'V1', 'V20', 'Z1'].forEach((c) => { for (let i = 0; i < (counts[c] || 0); i++) out.appendChild(signEl(c, { size: 58 })); });
    if (!entered.length) out.appendChild(h('span', 'np-empty', 'Tap the signs to build a number'));
    onChange && onChange(entered.slice());
  };
  const pad = h('div', 'numpad');
  [['Z1', '1'], ['V20', '10'], ['V1', '100']].concat(lotus ? [['M12', '1,000']] : []).forEach(([c, lbl]) => {
    const b = h('button', 'key'); b.appendChild(signEl(c, { size: 60 })); b.appendChild(h('small', null, lbl));
    b.onclick = () => { if (entered.length < 30) { entered.push(c); sfx('pick'); render(); } };
    pad.appendChild(b);
  });
  const ctl = h('div', 'kp-ctl');
  const back = h('button', 'btn', '⌫ Undo'); back.onclick = () => { entered.pop(); sfx('tap'); render(); };
  const clr = h('button', 'btn', 'Clear'); clr.onclick = () => { entered.length = 0; sfx('tap'); render(); };
  ctl.append(back, clr);
  wrap.append(out, pad, ctl); parent.appendChild(wrap); render();
  return {
    value: () => entered.reduce((a, c) => a + SIGNS[c].num, 0),
    count: () => entered.length,
    clear: () => { entered.length = 0; render(); }
  };
}

// ---------- journal
export function openJournal(tab = 'signs') {
  const ov = $('journal'); ov.innerHTML = ''; ov.hidden = false; sfx('tap');
  const card = h('div', 'jcard');
  const head = h('div', 'jhead');
  head.appendChild(h('h2', null, '📜 Scribe\'s Journal'));
  const tabs = h('div', 'jtabs');
  const body = h('div', 'jbody');
  const close = h('button', 'icon', '✕'); close.onclick = () => { ov.hidden = true; sfx('tap'); };
  const T = { signs: 'Signs', words: 'Words', numbers: 'Numbers', gods: 'Gods', disc: 'Discoveries' };
  Object.entries(T).forEach(([k, lbl]) => {
    const b = h('button', 'jtab' + (k === tab ? ' on' : ''), lbl);
    b.onclick = () => openJournal(k); tabs.appendChild(b);
  });
  head.append(tabs, close); card.append(head, body); ov.appendChild(card);
  if (tab === 'signs') {
    const learned = Object.keys(SIGNS).filter((c) => S.learned[c] && SIGNS[c].key && (SIGNS[c].set === 1 || SIGNS[c].set === 2));
    if (!learned.length) body.appendChild(h('p', 'muted', 'No signs yet. Find the scribe\'s scroll!'));
    const grid = h('div', 'jgrid');
    learned.forEach((c) => {
      const it = h('div', 'jsign');
      it.appendChild(signEl(c, { size: 54 }));
      it.appendChild(h('b', null, SIGNS[c].key));
      it.appendChild(h('span', null, SIGNS[c].pic));
      it.onclick = () => { speak(`${SIGNS[c].pic}. Says ${SIGNS[c].say}. ${SIGNS[c].fact}`); toast(SIGNS[c].fact, 3500); };
      grid.appendChild(it);
    });
    body.appendChild(grid);
    if (learned.length) body.appendChild(h('p', 'muted small', 'Tap a sign to hear it. Egyptians wrote very few vowels, so we add an "e" to say words out loud.'));
  } else if (tab === 'words') {
    const ws = WORDS.filter((w) => S.words[w.id]);
    if (!ws.length) body.appendChild(h('p', 'muted', 'No words yet.'));
    ws.forEach((w) => {
      const r = h('div', 'jword');
      r.appendChild(lineEl(w.glyphs, 44));
      r.appendChild(h('div', null, `<b>${w.say}</b> · ${w.mean}<br><small>Sounds: ${w.sounds.join(' + ')}. ${w.note}</small>`));
      r.onclick = () => speak(`${w.say}. ${w.mean}`);
      body.appendChild(r);
    });
  } else if (tab === 'numbers') {
    const grid = h('div', 'jgrid');
    ['Z1', 'V20', 'V1', 'M12', 'D50', 'I8', 'C11'].forEach((c) => {
      const it = h('div', 'jsign'); it.appendChild(signEl(c, { size: 50 }));
      it.appendChild(h('b', null, SIGNS[c].num.toLocaleString())); it.appendChild(h('span', null, SIGNS[c].pic));
      it.onclick = () => toast(SIGNS[c].fact, 3500);
      grid.appendChild(it);
    });
    body.appendChild(grid);
    body.appendChild(h('p', 'muted small', 'To write 23: two hobbles and three strokes. Big signs come first.'));
    if (S.treasuryCode) body.appendChild(h('p', 'note', `Treasury lock number: <b>${S.treasuryCode}</b>`));
  } else if (tab === 'gods') {
    const known = GODS.filter((gd) => S.disc['god_' + gd.id]);
    if (!known.length) body.appendChild(h('p', 'muted', 'You haven\'t met the gods yet.'));
    known.forEach((gd) => {
      const r = h('div', 'jword');
      r.appendChild(h('div', 'god-emoji', gd.emoji));
      r.appendChild(h('div', null, `<b>${gd.name}</b> · god of ${gd.rules}<br><small>Look for: ${gd.look}. Linked sign: ${g(gd.sign)}</small>`));
      body.appendChild(r);
    });
  } else {
    const ds = Object.values(S.disc).filter((d) => d.title);
    if (!ds.length) body.appendChild(h('p', 'muted', 'Nothing yet. Explore!'));
    ds.forEach((d) => body.appendChild(h('div', 'jdisc', `<b>${d.title}</b><br>${d.text}`)));
  }
}

// ---------- star screen
export function starScreen(n, earned, newStars, gems) {
  return new Promise((resolve) => {
    const ov = $('stars'); ov.innerHTML = ''; ov.hidden = false;
    const c = h('div', 'scard');
    c.appendChild(h('h2', null, 'The door opens!'));
    const row = h('div', 'starrow');
    const labels = ['Opened the door', S.timerOn && timerMode() !== 'off' ? 'Beat the sand' : 'No puzzle needed more than 3 tries', 'Found the secret'];
    earned.forEach((on, i) => {
      const s = h('div', 'star' + (on ? ' on' : ''), `<span>★</span><small>${labels[i]}</small>`);
      row.appendChild(s);
      if (on) setTimeout(() => { s.classList.add('pop'); sfx('star'); }, 400 + i * 450);
    });
    c.appendChild(row);
    if (gems) c.appendChild(h('p', 'muted', `+${gems} Gems`));
    const b = h('button', 'btn primary', 'Continue'); b.onclick = () => { ov.hidden = true; resolve(); };
    c.appendChild(b); ov.appendChild(c);
  });
}
