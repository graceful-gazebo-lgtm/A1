// Title screen, chamber map, pause menu, ending photo, Scribe School and Message Maker.
import { SIGNS, WORDS, SOUND_SIGNS, spellEnglish, g } from './data.js';
import { h, signEl, lineEl, cartoucheEl } from './glyph.js';
import { $, S, HAS_HUB, fitStage, save, sfx, toast, talk, openJournal, openPuzzle, chamberSave, totalStars, addGems, trophy, keypad, allOpen, timerMode, resetSave, learnWord, PORTRAITS } from './engine.js';
import { startChamber, showScreen, sceneHint, renderScene, makeCtx } from './scene.js';
import { CHAMBERS, C4, shuffle, revealWord, sameSounds, TEST_PUZZLES } from './chambers.js';

if (HAS_HUB) Hub.requireUnlock('../../');
fitStage(); window.addEventListener('resize', fitStage);

// ---------- title
function title() {
  showScreen('title');
  const started = Object.keys(S.chambers).length > 0;
  $('playBtn').textContent = started ? 'Continue' : 'Begin';
}
$('playBtn').onclick = async () => {
  sfx('tap');
  if (!S.seen.intro) {
    S.seen.intro = 1; save();
    showScreen('dig');
    await talk([
      { who: 'narrator', text: 'The Valley of the Kings, Egypt. Hot sun, pale cliffs, and a dig full of tents, brushes and buckets.' },
      { who: 'avi', text: 'Everyone\'s having lunch. Nobody will mind if I look around a little...' },
      { who: 'narrator', text: 'Behind a pile of rubble, you spot a doorway that isn\'t on any map. Cool air drifts out. You step inside...' }
    ]);
  }
  map();
};

// ---------- chamber map
function chamberOpen(n) { return n === 1 || allOpen() || (S.chambers[n - 1] && S.chambers[n - 1].done); }
function map() {
  showScreen('map');
  const grid = $('mapGrid'); grid.innerHTML = '';
  [1, 2, 3, 4].forEach((n) => {
    const def = CHAMBERS[n]; const cs = S.chambers[n];
    const open = chamberOpen(n);
    const card = h('button', 'mcard' + (open ? '' : ' locked'));
    const stars = cs ? cs.stars : [false, false, false];
    card.innerHTML = `<div class="mnum">${n}</div><b>${def.name}</b><div class="mstars">${stars.map((s) => (s ? '★' : '☆')).join('')}</div>${open ? (cs && cs.inProgress ? '<small>In progress</small>' : cs && cs.done ? '<small>Play again</small>' : '<small>Enter</small>') : '<small>🔒 Locked</small>'}`;
    card.onclick = () => { if (!open) { toast('Finish the chamber before it first.'); return; } sfx('tap'); startChamber(def, () => map()); };
    grid.appendChild(card);
  });
  const ts = totalStars();
  const school = h('button', 'mcard extra' + (ts >= 8 || allOpen() ? '' : ' locked'), `<div class="mnum">${g('Y3')}</div><b>Scribe School</b><small>${ts >= 8 || allOpen() ? 'Bonus room' : `🔒 ${ts} of 8 stars`}</small>`);
  school.onclick = () => { if (ts < 8 && !allOpen()) { toast('Earn 8 stars to open the Scribe School.'); return; } sfx('tap'); schoolRoom(); };
  const done = S.chambers[4] && S.chambers[4].done;
  const maker = h('button', 'mcard extra' + (done || allOpen() ? '' : ' locked'), `<div class="mnum">${g('S34')}</div><b>Message Maker</b><small>${done || allOpen() ? 'Write anything' : '🔒 Escape the tomb'}</small>`);
  maker.onclick = () => { if (!done && !allOpen()) { toast('Escape the tomb to unlock the Message Maker.'); return; } sfx('tap'); makerScreen(); };
  grid.append(school, maker);
  $('mapStars').textContent = `★ ${ts} of 12`;
  $('mapPhoto').hidden = !S.photo;
}

// ---------- top bar & pause
$('pauseBtn').onclick = () => openPause();
$('mapPause').onclick = () => openPause(true);
$('journalBtn').onclick = () => openJournal();
$('mapJournal').onclick = () => openJournal();
$('baBtn').onclick = () => { sfx('flap'); sceneHint(); };
$('mapPhoto').onclick = () => showPhoto(false);
function openPause(fromMap) {
  sfx('tap');
  const ov = $('pause'); ov.innerHTML = ''; ov.hidden = false;
  const p = h('div', 'pausecard');
  p.appendChild(h('h2', null, 'Paused'));
  const btn = (txt, fn, cls = 'btn') => { const b = h('button', cls, txt); b.onclick = () => { sfx('tap'); fn(); }; p.appendChild(b); return b; };
  btn('Resume', () => { ov.hidden = true; }, 'btn primary');
  const hubOff = HAS_HUB && ((Hub.timerMode && Hub.timerMode() === 'off') || (!Hub.timerMode && Hub.settings().timers === 'off'));
  const tb = btn(`⌛ Sand timer: ${S.timerOn ? 'On' : 'Off'}`, () => { S.timerOn = !S.timerOn; save(); tb.textContent = `⌛ Sand timer: ${S.timerOn ? 'On' : 'Off'}`; });
  if (hubOff) { tb.disabled = true; tb.textContent = '⌛ Sand timer: Off (parent setting)'; }
  const sb = btn(`🔊 Sound: ${S.muted ? 'Off' : 'On'}`, () => { S.muted = !S.muted; save(); sb.textContent = `🔊 Sound: ${S.muted ? 'Off' : 'On'}`; });
  if (!fromMap) btn('Chamber map', () => { ov.hidden = true; save(); map(); });
  btn('Back to the hub', () => { save(); location.href = '../../'; });
  if (fromMap) btn('Start the game over', () => { if (confirmReset()) { resetSave(); ov.hidden = true; title(); } }, 'btn warn');
  ov.appendChild(p);
}
let resetArmed = 0;
function confirmReset() { if (Date.now() - resetArmed < 4000) return true; resetArmed = Date.now(); toast('Tap again to erase all Tomb progress.'); return false; }

// ---------- ending photo
C4.onFinish = async () => {
  trophy('free_at_last');
  if (!S.photo) { S.photo = 1; save(); }
  await showPhoto(true);
  await talk([{ who: 'narrator', text: 'You unlocked the explorer\'s outfit, the scribe\'s palette and the Message Maker! Collect all 12 stars for the scribe\'s outfit and the Royal Scribe title.' }]);
};
function photoCanvas() {
  const cv = document.createElement('canvas'); cv.width = 480; cv.height = 320;
  const x = cv.getContext('2d');
  const sky = x.createLinearGradient(0, 0, 0, 320); sky.addColorStop(0, '#f7b267'); sky.addColorStop(0.55, '#f9d29d'); sky.addColorStop(1, '#c98f4f');
  x.fillStyle = sky; x.fillRect(0, 0, 480, 320);
  x.fillStyle = '#ffe9a8'; x.beginPath(); x.arc(360, 120, 46, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#a8703a'; x.beginPath(); x.moveTo(0, 230); x.lineTo(120, 170); x.lineTo(260, 215); x.lineTo(400, 160); x.lineTo(480, 200); x.lineTo(480, 320); x.lineTo(0, 320); x.fill();
  x.fillStyle = '#5a3a1e'; x.fillRect(60, 120, 140, 200); x.fillStyle = '#2a1a0c'; x.fillRect(80, 145, 100, 175);
  x.fillStyle = '#fff'; x.font = '600 18px Inter, sans-serif'; x.fillText('Avi discovers the Tomb of Senu', 18, 30);
  x.font = '14px Inter, sans-serif'; x.fillText(new Date().toLocaleDateString(), 18, 52);
  return cv;
}
function showPhoto(isNew) {
  return new Promise((resolve) => {
    const ov = $('photo'); ov.innerHTML = ''; ov.hidden = false;
    const card = h('div', 'photocard');
    card.appendChild(h('h2', null, isNew ? '📸 Discovery photo!' : '📸 Your discovery photo'));
    const frame = h('div', 'pframe');
    const cv = photoCanvas(); frame.appendChild(cv);
    const av = h('div', 'pavi', PORTRAITS.avi()); frame.appendChild(av);
    card.appendChild(frame);
    card.appendChild(h('p', 'muted', 'It goes on the trophy shelf in the hub.'));
    const b = h('button', 'btn primary', 'Continue'); b.onclick = () => { ov.hidden = true; resolve(); };
    card.appendChild(b); ov.appendChild(card);
    // save a small copy (with Avi's badge picture drawn in) for the hub's trophy shelf
    try {
      const x = cv.getContext('2d');
      const finish = () => { if (HAS_HUB) Hub.saveProgress('egypt', { photo: cv.toDataURL('image/jpeg', 0.7) }); };
      const thumb = HAS_HUB && Hub.avatarThumb();
      if (thumb) { const im = new Image(); im.onload = () => { x.drawImage(im, 82, 150, 96, 120); finish(); }; im.src = thumb; } else finish();
    } catch (e) { /* ignore */ }
  });
}

// ---------- Scribe School (bonus, 8 stars)
function schoolRoom() {
  const cs = chamberSave(5);
  const words = shuffle(WORDS).slice(0, 6);
  cs.solved = {}; cs.meta = {}; cs.flags = {}; save();
  openPuzzle({
    id: 'school', chamber: 5, title: 'Scribe School', timer: 0,
    hints: () => { const w = words[Math.min(cs.flags.i || 0, 5)]; return ['Each word is spelled by its sounds. Your journal has every sign.', `The sounds are ${w.sounds.join(' + ')}.`, `Tap: ${w.sounds.map((k) => SIGNS[SOUND_SIGNS.find((c) => SIGNS[c].key === k)].pic).join(', then ')}.`]; },
    build(body, c) {
      const draw = () => {
        const i = cs.flags.i || 0; const w = words[i];
        body.innerHTML = '';
        body.appendChild(h('p', 'ptext', `Young scribes practised on wooden boards. <b>Word ${i + 1} of 6:</b> write the Egyptian word for <b>${w.mean.toUpperCase()}</b>. It is said <b>${w.say}</b>.`));
        keypad(body, SOUND_SIGNS, {
          showKeys: false, slots: w.sounds.length, size: 36,
          onChange(codes) {
            if (codes.length < w.sounds.length) return;
            if (sameSounds(codes, w.sounds)) {
              revealWord(body, w); sfx('pick');
              if (i < 5) { cs.flags.i = i + 1; save(); setTimeout(draw, 2400); }
              else c.solve('Six words! You graduate from Scribe School.');
            } else c.wrong('Those sounds don\'t spell it. Undo and try again.');
          }
        });
      };
      draw();
    },
    solveDelay: 2600,
    onSolved() { if (!S.seen.school) { S.seen.school = 1; save(); addGems(10, 'Scribe School'); } map(); }
  });
}

// ---------- Message Maker and Secret Notes
function makerScreen() {
  showScreen('maker');
  const inp = $('makerText'); const out = $('makerOut');
  let secret = false;
  const render = () => {
    out.innerHTML = '';
    const words = spellEnglish(inp.value);
    if (!words.length) { out.appendChild(h('p', 'muted', 'Type a name or a message above.')); return; }
    words.forEach((ws) => {
      const wd = h('div', 'mword');
      if (words.length === 1 && ws.length <= 8 && !secret) { wd.appendChild(cartoucheEl(ws.map((c) => [c]), 56)); }
      else {
        const line = h('div', 'mline');
        ws.forEach((c) => {
          const cell = h('span', 'mcell'); cell.appendChild(signEl(c, { size: 56 }));
          if (!secret) cell.appendChild(h('small', null, SIGNS[c].key || ''));
          line.appendChild(cell);
        });
        wd.appendChild(line);
      }
      out.appendChild(wd);
    });
    out.appendChild(h('p', 'muted small', secret ? 'Secret note: no key! Can they decode it with the journal?' : 'Spelled by sound, the way late Egyptian scribes spelled foreign names. Egyptian had no V, L or O of its own.'));
  };
  inp.oninput = render;
  $('makerMode').onclick = () => { secret = !secret; $('makerMode').textContent = secret ? '🔐 Secret Note: on' : '🔐 Secret Note: off'; sfx('tap'); render(); };
  $('makerSave').onclick = () => saveImage(spellEnglish(inp.value), secret);
  $('makerBack').onclick = () => { sfx('tap'); map(); };
  render(); inp.focus();
}
async function saveImage(words, secret) {
  if (!words.length) return;
  try { await document.fonts.load('64px "EgyGlyphs"'); } catch (e) { /* ignore */ }
  const size = 64, pad = 40, rowH = secret ? 90 : 120;
  const widest = Math.max(...words.map((w) => w.length));
  const cv = document.createElement('canvas'); cv.width = Math.max(400, pad * 2 + widest * (size + 12)); cv.height = pad * 2 + words.length * rowH;
  const x = cv.getContext('2d');
  x.fillStyle = '#f3e2b8'; x.fillRect(0, 0, cv.width, cv.height);
  x.strokeStyle = '#b08850'; x.lineWidth = 6; x.strokeRect(10, 10, cv.width - 20, cv.height - 20);
  words.forEach((w, r) => {
    w.forEach((c, i) => {
      const cx = pad + i * (size + 12), cy = pad + r * rowH + size;
      x.fillStyle = '#1f3d7a'; x.font = `${size}px "EgyGlyphs"`; x.fillText(g(c), cx, cy);
      if (!secret) { x.fillStyle = '#6b4a22'; x.font = '600 18px Inter, sans-serif'; x.fillText(SIGNS[c].key || '', cx + 18, cy + 30); }
    });
  });
  const url = cv.toDataURL('image/png');
  const ov = $('photo'); ov.innerHTML = ''; ov.hidden = false;
  const card = h('div', 'photocard');
  card.appendChild(h('h2', null, secret ? 'Your secret note' : 'Your message'));
  const im = h('img', 'saved'); im.src = url; card.appendChild(im);
  card.appendChild(h('p', 'muted', 'Press and hold the picture to save it to Photos or share it, or use Download.'));
  const row = h('div', 'row');
  const a = h('a', 'btn', '⬇ Download'); a.href = url; a.download = secret ? 'secret-note.png' : 'hieroglyphs.png';
  const pr = h('button', 'btn', '🖨 Print'); pr.onclick = () => { const wdw = window.open(''); if (wdw) { wdw.document.write(`<img src="${url}" style="max-width:100%">`); wdw.document.close(); wdw.focus(); wdw.print(); } };
  const b = h('button', 'btn primary', 'Done'); b.onclick = () => { ov.hidden = true; };
  row.append(a, pr, b); card.appendChild(row); ov.appendChild(card);
}

// Tester deep links from tester.html (only while tester mode is on): ?chamber=N, ?puzzle=<id>, ?screen=map|school|maker
function deepLink() {
  if (!HAS_HUB || !Hub.isTester || !Hub.isTester()) return false;
  const q = new URLSearchParams(location.search);
  const ch = +q.get('chamber'), pz = q.get('puzzle'), sc = q.get('screen');
  S.seen.intro = 1;
  if (CHAMBERS[ch]) { startChamber(CHAMBERS[ch], () => map()); return true; }
  if (pz && TEST_PUZZLES[pz]) {
    const [n, make] = TEST_PUZZLES[pz];
    chamberSave(n).flags.introSeen = true; save();
    startChamber(CHAMBERS[n], () => map());
    setTimeout(() => { const ctx = makeCtx(CHAMBERS[n]); openPuzzle(Object.assign({ chamber: n }, make(ctx))); }, 400);
    return true;
  }
  if (sc === 'map') { map(); return true; }
  if (sc === 'school') { map(); schoolRoom(); return true; }
  if (sc === 'maker') { makerScreen(); return true; }
  return false;
}
if (!deepLink()) title();
