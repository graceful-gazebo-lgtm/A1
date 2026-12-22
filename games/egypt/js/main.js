// Title screen, chamber map, pause menu, ending photo, Scribe School and Message Maker.
import { SIGNS, WORDS, SOUND_SIGNS, spellEnglish, g } from './data.js';
import { h, signEl, lineEl, cartoucheEl } from './glyph.js';
import { $, S, HAS_HUB, fitStage, save, sfx, toast, talk, openJournal, openPuzzle, chamberSave, totalStars, addGems, trophy, keypad, allOpen, timerMode, resetSave, learnWord, speak, PORTRAITS } from './engine.js';
import { traceBoard } from './trace.js';
import { ART } from './art.js';
import { initFx, askTilt } from './fx.js';
import { startChamber, showBackdrop, showScreen, sceneHint, renderScene } from './scene.js';
import { PUZZLES, CHAMBERS, C4, shuffle, revealWord, sameSounds } from './chambers.js';

if (HAS_HUB) Hub.requireUnlock('../../');
fitStage(); window.addEventListener('resize', fitStage);
initFx();

// ---------- title
function title() {
  showScreen('title');
  const tbg = ART.egypt_bg_title || ART.egypt_bg_dig_day;
  if (tbg) $('title').style.backgroundImage = `linear-gradient(180deg, rgba(10,8,20,.35), rgba(10,8,20,.75)), url(${tbg})`;
  const started = Object.keys(S.chambers).length > 0;
  $('playBtn').textContent = started ? 'Continue' : 'Begin';
}
$('playBtn').onclick = async () => {
  sfx('tap'); askTilt();
  if (!S.seen.intro) {
    S.seen.intro = 1; save();
    showScreen('dig');
    if (ART.egypt_bg_dig_day) document.querySelector('#dig .view').style.backgroundImage = `url(${ART.egypt_bg_dig_day})`;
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
    const room = ART['egypt_bg_' + { 1: 'antechamber_lit', 2: 'hall_names', 3: 'treasury', 4: 'gallery_gods' }[n]];
    if (room) { card.style.backgroundImage = `linear-gradient(180deg, rgba(20,12,4,.25), rgba(20,12,4,.8)), url(${room})`; card.classList.add('pic'); }
    const stars = cs ? cs.stars : [false, false, false];
    card.innerHTML = `<div class="mnum">${n}</div><b>${def.name}</b><div class="mstars">${stars.map((s) => (s ? '★' : '☆')).join('')}</div>${open ? (cs && cs.inProgress ? '<small>In progress</small>' : cs && cs.done ? '<small>Play again</small>' : '<small>Enter</small>') : '<small>🔒 Locked</small>'}`;
    card.onclick = () => { if (!open) { toast('Finish the chamber before it first.'); return; } sfx('tap'); startChamber(def, () => map()); };
    grid.appendChild(card);
  });
  const ts = totalStars();
  // Julian, Dec 22: the finger tracing opens once the Hall of Names is done (it used to need 8 of 12 stars, which a
  // first play-through can finish without).
  const schoolOpen = allOpen() || !!(S.chambers[2] && S.chambers[2].done);
  const school = h('button', 'mcard extra' + (schoolOpen ? '' : ' locked'), `<div class="mnum">${g('Y3')}</div><b>Scribe School</b><small>${schoolOpen ? 'Bonus room' : '🔒 Finish the Hall of Names'}</small>`);
  school.onclick = () => { if (!schoolOpen) { toast('Finish the Hall of Names to open the Scribe School.'); return; } sfx('tap'); schoolRoom(); };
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
    // paint the photo: the sunrise with Avi standing in it (or the badge picture if the art isn't there), then save a copy for the hub's shelf
    try {
      const x = cv.getContext('2d');
      const finish = () => { if (HAS_HUB) Hub.saveProgress('egypt', { photo: cv.toDataURL('image/jpeg', 0.7) }); };
      const load = (src) => new Promise((ok) => { if (!src) { ok(null); return; } const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; });
      Promise.all([load(ART.egypt_bg_sunrise), load(ART.egypt_char_avi_photo), load(!ART.egypt_char_avi_photo && HAS_HUB && Hub.avatarThumb())]).then(([bg, avi, thumb]) => {
        if (bg) { x.drawImage(bg, -16, 0, 512, 320); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, 0, 480, 64); }
        if (avi) { const h2 = 250, w2 = avi.width * h2 / avi.height; x.drawImage(avi, 60, 320 - h2 - 6, w2, h2); av.remove(); }
        else if (thumb) x.drawImage(thumb, 82, 150, 96, 120);
        if (bg) { x.fillStyle = '#fff'; x.font = '600 18px Inter, sans-serif'; x.fillText('Avi discovers the Tomb of Senu', 18, 30); x.font = '14px Inter, sans-serif'; x.fillText(new Date().toLocaleDateString(), 18, 52); }
        finish();
      });
    } catch (e) { /* ignore */ }
  });
}

// ---------- Scribe School (bonus, 8 stars): trace real words sign by sign with a finger
const SCHOOL_WORDS = 4;
function schoolRoom() {
  showBackdrop('egypt_bg_scribe_school');
  const cs = chamberSave(5);
  const words = shuffle(WORDS).slice(0, SCHOOL_WORDS);
  cs.solved = {}; cs.meta = {}; cs.flags = {}; save();
  let board = null; let misses = 0;
  openPuzzle({
    id: 'school', chamber: 5, title: 'Scribe School', timer: 0,
    hints: () => [
      'Put your finger on the faint dotted lines and follow them, like a scribe copying onto a board. Lift and start again as often as you like.',
      'Do the big outline first, then the small bits. Tap Done to see which parts still need ink: they glow orange.',
      'Tap Show me to make the sign darker for a moment. If it still won\'t work, tap Done a few times and I\'ll help.'
    ],
    build(body, c) {
      const draw = () => {
        const i = cs.flags.i || 0, j = cs.flags.j || 0; const w = words[i];
        body.innerHTML = ''; misses = 0;
        body.appendChild(h('p', 'ptext', `Young scribes practised on wooden boards. <b>Word ${i + 1} of ${SCHOOL_WORDS}:</b> trace the Egyptian word for <b>${w.mean.toUpperCase()}</b>. It is said <b>${w.say}</b>.`));
        const row = h('div', 'trace-row');
        w.glyphs.forEach((code, k) => { const sl = h('span', 'kp-slot' + (k === j ? ' now' : '')); if (k < j) sl.appendChild(signEl(code, { size: 46 })); row.appendChild(sl); });
        body.appendChild(row);
        const code = w.glyphs[j], sg = SIGNS[code];
        const label = sg.key ? `${sg.pic}: says ${sg.say}` : sg.pic;
        board = traceBoard(body, code, {
          label,
          onDone() {
            sfx('pick');
            if (j < w.glyphs.length - 1) { cs.flags.j = j + 1; save(); c.fb('Beautiful! Next sign.', 'good'); setTimeout(draw, 900); return; }
            cs.flags.j = 0;
            setTimeout(() => {
              body.innerHTML = ''; revealWord(body, w); speak(`${w.say}. ${w.mean}`);
              if (i < SCHOOL_WORDS - 1) { cs.flags.i = i + 1; save(); setTimeout(draw, 3000); }
              else c.solve('Four words, written by hand! You graduate from Scribe School.');
            }, 700);
          }
        });
        const ctl = h('div', 'kp-ctl');
        const undo = h('button', 'btn', '⌫ Undo'); undo.onclick = () => { sfx('tap'); board.undo(); };
        const clr = h('button', 'btn', 'Clear'); clr.onclick = () => { sfx('tap'); board.clear(); };
        const show = h('button', 'btn', '👁 Show me'); show.onclick = () => { sfx('tap'); board.show(); };
        const done = h('button', 'btn primary', 'Done');
        done.onclick = () => {
          const r = board.check();
          if (r === 'ok' || r === null) return;
          misses++;
          c.fb(r === 'more' ? 'Nearly! The orange parts still need ink.' : 'Some ink wandered off the lines. Undo or Clear and try again.', 'info');
          if (misses >= 3 && !ctl.querySelector('.bahelp')) {
            const help = h('button', 'btn bahelp', '🐦 Ba, help me'); help.onclick = () => { sfx('flap'); board.autoTrace(); };
            ctl.appendChild(help);
          }
        };
        ctl.append(undo, clr, show, done); body.appendChild(ctl);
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
  if (ART.egypt_bg_closeup_wall) $('maker').style.backgroundImage = `linear-gradient(rgba(20,12,4,.35), rgba(20,12,4,.35)), url(${ART.egypt_bg_closeup_wall})`;
  if (ART.egypt_bg_closeup_papyrus) { $('makerOut').style.backgroundImage = `url(${ART.egypt_bg_closeup_papyrus})`; $('makerOut').classList.add('paper'); }
  const inp = $('makerText'); const out = $('makerOut');
  let secret = false;
  const render = () => {
    out.innerHTML = '';
    const words = spellEnglish(inp.value);
    if (!words.length) { out.appendChild(h('p', 'muted', 'Type a name or a message above.')); return; }
    const big = words.reduce((a, w) => a + w.length, 0) <= 16 ? 84 : 56; // short messages fill the sheet instead of sitting small in a corner
    words.forEach((ws) => {
      const wd = h('div', 'mword');
      if (words.length === 1 && ws.length <= 8 && !secret) { wd.appendChild(cartoucheEl(ws.map((c) => [c]), big)); }
      else {
        const line = h('div', 'mline');
        ws.forEach((c) => {
          const cell = h('span', 'mcell'); cell.appendChild(signEl(c, { size: big }));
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

// Tester links: ?chamber=1-4, ?puzzle=<id>, ?screen=map|school|maker.
// They only work while the hub's tester mode (or unlock all) is on, so Avi's save is never skipped ahead.
function boot() {
  const q = new URLSearchParams(location.search);
  const want = q.get('chamber') || q.get('puzzle') || q.get('screen');
  if (!want) { title(); return; }
  if (!allOpen()) { title(); toast('Test links need tester mode on in the hub.'); return; }
  S.seen.intro = 1; save();
  const P = q.get('puzzle') && PUZZLES[q.get('puzzle')];
  const n = P ? P.n : +q.get('chamber');
  if (CHAMBERS[n]) { startChamber(CHAMBERS[n], () => map(), { puzzle: P || null }); return; }
  const sc = q.get('screen');
  if (sc === 'school') { map(); schoolRoom(); } else if (sc === 'maker') makerScreen(); else if (sc === 'map') map();
  else { title(); toast('Unknown test link.'); }
}
boot();
