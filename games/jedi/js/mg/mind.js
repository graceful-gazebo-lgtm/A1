// Crystal sequence (memory) and Meditation (breathing) engines.
import { register } from '../minigames.js';
import { shell, wait, el } from './shell.js';
import { sfx, tone } from '../sfx.js';

export const KYBER = [['blue', '#3fa9ff', 523], ['green', '#3dff6e', 587], ['yellow', '#ffe14d', 659], ['purple', '#b36bff', 784], ['orange', '#ff8a1f', 880], ['red', '#ff3b3b', 988]];

function sequence(id, cfg) {
  register(id, async (host, ctx) => {
    const g = shell(host, { title: cfg.title, how: cfg.how, side: ctx.side });
    const n = cfg.count || 4;
    const row = el('div', 'crystals');
    const gems = KYBER.slice(0, n).map((c, i) => {
      const b = el('button', 'crystal'); b.style.setProperty('--c', c[1]); b.dataset.i = i; row.appendChild(b); return b;
    });
    g.area.appendChild(row);
    const flash = async (i, ms = 520) => { gems[i].classList.add('lit'); tone(KYBER[i][2], ms / 1000, 'sine', 0.2); await wait(ms); gems[i].classList.remove('lit'); await wait(160); };
    const mirror = (i) => n - 1 - i;
    let input = null;
    gems.forEach((b, i) => b.addEventListener('pointerdown', () => { if (!input) return; flash(i, 260); input(i); }));
    await g.ready();
    let fails = 0, level = 0;
    const lengths = (cfg.lengths || [3, 4, 5]).map((n) => n + (ctx.hard ? 1 : 0)); // Trial Hall hard mode: one more note
    g.hints(['Say the colors out loud as they glow. It helps you remember!', cfg.mirrorRound ? 'Mirror means the opposite end of the row: the first crystal on the left becomes the last one on the right.' : 'If you miss, the pattern plays again.']);
    while (level < lengths.length) {
      const isMirror = cfg.mirrorRound && level === lengths.length - 1;
      const seq = Array.from({ length: lengths[level] }, () => Math.floor(Math.random() * n));
      g.status((isMirror ? 'Mirror round! ' : 'Pattern ') + (level + 1) + ' of ' + lengths.length);
      if (isMirror) await g.message('Mirror round', 'Watch the pattern, then tap its mirror image: every crystal swaps to the one at the opposite end of the row.', 'Ready');
      await wait(600);
      let ok = false;
      for (let tries = 0; tries < 2 && !ok; tries++) {
        for (const i of seq) await flash(i);
        const want = isMirror ? seq.map(mirror) : seq;
        ok = await new Promise((res) => {
          let k = 0; wrap.dataset.turn = '1';
          input = (i) => {
            if (i !== want[k]) { input = null; sfx.bad(); res(false); return; }
            k++; if (k === want.length) { input = null; setTimeout(() => { sfx.good(); res(true); }, 300); }
          };
        });
        if (!ok) { fails++; g.say(tries === 0 ? 'Almost! Watch again.' : 'Tricky one.'); await wait(900); }
      }
      if (!ok && fails >= 3) return g.finish(false, '', cfg.loseText);
      level++;
    }
    return g.finish(true, cfg.winText);
  });
}
// Old Simon-style versions kept for reference; the trials now use music() below.

// ---------- Meditation: hold to breathe in, let go to breathe out ----------
function meditation(id, cfg) {
  register(id, async (host, ctx) => {
    const g = shell(host, { title: cfg.title, how: cfg.how || 'Press and hold to breathe in while the circle grows. Let go to breathe out while it shrinks. Do 3 slow breaths.', side: ctx.side });
    const wrap = el('div', 'breath-wrap', '<div class="breath-guide"></div><button class="breath"></button><p class="breath-word">Hold to breathe in</p>');
    g.area.appendChild(wrap);
    const guide = wrap.querySelector('.breath-guide'), btn = wrap.querySelector('.breath'), word = wrap.querySelector('.breath-word');
    await g.ready();
    let holding = false;
    btn.addEventListener('pointerdown', () => { holding = true; });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((t) => btn.addEventListener(t, () => { holding = false; }));
    let good = 0;
    for (let b = 0; b < 3; b++) {
      for (const phase of ['in', 'out']) {
        word.textContent = phase === 'in' ? 'Breathe in... (hold)' : 'Breathe out... (let go)';
        guide.className = 'breath-guide ' + phase;
        tone(phase === 'in' ? 330 : 262, 2.8, 'sine', 0.06);
        let match = 0, ticks = 0;
        const t0 = performance.now();
        while (performance.now() - t0 < 3000) {
          await wait(100); ticks++;
          if ((phase === 'in') === holding) match++;
          btn.classList.toggle('on', holding);
        }
        if (match / ticks > 0.6) good++;
      }
      g.status('Breath ' + (b + 1) + ' of 3');
    }
    word.textContent = good >= 4 ? 'Calm and steady.' : 'A little wobbly, but you tried.';
    await wait(900);
    // Meditation has no wrong answer: the story choice afterwards is what matters.
    await g.message(cfg.doneTitle || 'Your mind is quiet', cfg.doneText || 'Now listen carefully...', 'Continue');
    return 'win';
  });
}
meditation('calm_mind', { title: 'Calm Mind', doneText: 'Your heart slows down. Now, how will you answer?' });
meditation('focus_fire', { title: 'Focus the Fire', doneText: 'Power hums inside you. Now, how will you answer?' });
meditation('mirror_cave', { title: 'The Mirror Cave', how: 'The cave is dark and strange. Hold to breathe in, let go to breathe out. 3 slow breaths before you look into the mirror.', doneTitle: 'The mirror glows', doneText: 'Something is moving inside the crystal...' });

// ---------- Music crystals (Dec 10): each crystal is a real note, C D E F G A B C, like piano keys ----------
// Round kinds: 'echo' = watch and listen, then play it back; 'ear' = listen only (the first note glows);
// 'read' = the notes are written on a scroll, play them with no help; 'reverse' = play the tune backwards.
const NOTES = [['C', 261.63, '#ff5c5c'], ['D', 293.66, '#ff8a1f'], ['E', 329.63, '#ffe14d'], ['F', 349.23, '#3dff6e'], ['G', 392.0, '#3fe0d0'], ['A', 440.0, '#3fa9ff'], ['B', 493.88, '#b36bff'], ['C', 523.25, '#ff6bd5']];
// Short public-domain tunes for reading rounds (indexes into NOTES)
const TUNES = [
  [2, 1, 0, 1, 2, 2, 2],                               // Mary had a little lamb
  [2, 1, 0, 2, 1, 0],                                  // Hot cross buns
  [2, 2, 3, 4, 4, 3, 2, 1],                            // Ode to Joy
  [0, 0, 4, 4, 5, 5, 4],                               // Twinkle twinkle
  [0, 1, 2, 3, 4, 5, 6, 7],                            // the C major scale
  [2, 1, 0, 1, 2, 2, 2, 1, 1, 1, 2, 4, 4],             // Mary had a little lamb (whole line)
  [2, 2, 3, 4, 4, 3, 2, 1, 0, 0, 1, 2, 2, 1, 1],       // Ode to Joy (whole line)
  [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0],          // Twinkle twinkle (whole verse)
  [0, 1, 2, 0, 0, 1, 2, 0, 2, 3, 4, 2, 3, 4],          // Frere Jacques
  [4, 5, 4, 3, 2, 3, 4, 1, 2, 3, 2, 3, 4],             // London Bridge
  [7, 6, 5, 4, 3, 2, 1, 0]                             // the scale going down
];
const TUNE_NAMES = ['Mary Had a Little Lamb', 'Hot Cross Buns', 'Ode to Joy', 'Twinkle Twinkle Little Star', 'the C major scale', 'Mary Had a Little Lamb', 'Ode to Joy', 'Twinkle Twinkle Little Star', 'Fr\u00e8re Jacques', 'London Bridge', 'the C major scale, going down'];
function chime(i, dur = 0.7) { // warm bell: triangle note + soft octave
  tone(NOTES[i][1], dur, 'triangle', 0.22); tone(NOTES[i][1] * 2, dur * 0.6, 'sine', 0.06);
}
function music(id, cfg) {
  register(id, async (host, ctx) => {
    const g = shell(host, { title: cfg.title, how: cfg.how, side: ctx.side });
    const n = cfg.keys;
    const wrap = el('div', 'music');
    const scroll = el('div', 'music-scroll'); scroll.hidden = true; wrap.appendChild(scroll);
    const row = el('div', 'crystals music-keys');
    const gems = NOTES.slice(0, n).map((c, i) => {
      const b = el('button', 'crystal'); b.style.setProperty('--c', c[2]); b.style.setProperty('--h', ((n - 1 - i) * 12) + 'px'); b.dataset.i = i;
      b.classList.add('has-img');
      b.innerHTML = '<img src="assets/final/jedi_crystal_' + ['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'pink'][i] + '.webp" alt="" draggable="false" onerror="this.parentNode.classList.remove(\'has-img\'); this.remove()"><span class="note">' + c[0] + (i === 7 ? '<sup>\u2191</sup>' : '') + '</span>'; row.appendChild(b); return b;
    });
    wrap.appendChild(row); g.area.appendChild(wrap);
    if (cfg.bg) { g.area.classList.add('music-area'); g.area.style.setProperty('--mbg', 'url("assets/final/jedi_bg_' + (typeof cfg.bg === 'function' ? cfg.bg(ctx) : cfg.bg) + '.webp")'); }
    const flash = async (i, ms = 560, lit = true) => { if (lit) gems[i].classList.add('lit'); chime(i, ms / 600); await wait(ms); gems[i].classList.remove('lit'); await wait(140); };
    let input = null;
    gems.forEach((b, i) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); flash(i, 300); if (input) input(i); }));
    await g.ready();
    g.hints(['Sing the note names in your head while they play: C, D, E...', 'Low notes are on the left, high notes on the right, just like a piano.', 'On the scroll rounds, the letters tell you which crystal to play.']);
    // Free play first: try every crystal
    g.status('Warm up: play every crystal once');
    await new Promise((res) => { const seen = new Set(); input = (i) => { seen.add(i); if (seen.size === n) { input = null; setTimeout(res, 400); } }; });
    let fails = 0; const usedTunes = [];
    const rounds = cfg.rounds.map((r) => Object.assign({}, r, { len: r.len && r.len + (ctx.hard ? 1 : 0) }));
    for (let ri = 0; ri < rounds.length; ri++) {
      const r = rounds[ri];
      let seq;
      let shift = 0;
      if (r.kind === 'read') { const pool = TUNES.filter((t) => t.every((i) => i < n) && t.length >= (r.min || 0) && t.length <= (r.max || 99) && !usedTunes.includes(t)); seq = pool[Math.floor(Math.random() * pool.length)]; usedTunes.push(seq); }
      else if (r.kind === 'transpose') {
        // a tune that stays inside a 4-note range, then played again starting somewhere else
        const base = Array.from({ length: r.len }, () => Math.floor(Math.random() * 4));
        const lo = Math.min(...base), hi = Math.max(...base);
        const shifts = []; for (let d = -lo; d + hi < n; d++) if (d !== 0) shifts.push(d);
        seq = base; shift = shifts[Math.floor(Math.random() * shifts.length)];
      }
      else seq = Array.from({ length: r.len }, () => Math.floor(Math.random() * n));
      const want = r.kind === 'reverse' ? seq.slice().reverse() : r.kind === 'transpose' ? seq.map((i) => i + shift) : seq;
      wrap.dataset.want = want.join(','); // for the test bot
      g.status('Tune ' + (ri + 1) + ' of ' + rounds.length + ': ' + { echo: 'listen and watch', ear: 'listen only', read: 'read the scroll', reverse: 'play it backwards', transpose: 'move it to a new note' }[r.kind]);
      if (r.intro) await g.message(r.intro[0], r.intro[1], 'Ready');
      await wait(500);
      let ok = false;
      for (let tries = 0; tries < 3 && !ok; tries++) {
        const help = tries > 0; // after a miss, the crystals light up to help
        if (r.kind === 'read') {
          scroll.hidden = false; scroll.innerHTML = want.map((i) => '<b>' + NOTES[i][0] + (i === 7 ? '<sup>\u2191</sup>' : '') + '</b>').join(' ');
          if (help) for (const i of want) await flash(i, 420);
        } else if (r.kind === 'ear') {
          for (let k = 0; k < seq.length; k++) await flash(seq[k], 560, k === 0 || help);
        } else if (r.kind === 'transpose') {
          for (const i of seq) await flash(i);
          await wait(300); g.say('Now play the same tune, but start on ' + NOTES[want[0]][0] + (want[0] === 7 ? ' (the high one)' : '') + '.');
          gems[want[0]].classList.add('start'); setTimeout(() => gems[want[0]] && gems[want[0]].classList.remove('start'), 1800);
          if (help) { await wait(600); for (const i of want) await flash(i, 420); }
        } else for (const i of seq) await flash(i);
        ok = await new Promise((res) => {
          let k = 0; wrap.dataset.turn = '1';
          input = (i) => {
            if (i !== want[k]) { input = null; sfx.bad(); res(false); return; }
            k++; if (k === want.length) { input = null; setTimeout(() => { sfx.good(); res(true); }, 350); }
          };
        });
        wrap.dataset.turn = '';
        if (!ok) { fails++; g.say(tries === 0 ? 'Close! Listen again. This time the crystals will light up.' : 'One more try.'); await wait(900); }
      }
      scroll.hidden = true;
      if (!ok && fails >= cfg.maxFails) return g.finish(false, '', cfg.loseText);
      if (ok && r.kind === 'read') g.say('You played ' + TUNE_NAMES[TUNES.indexOf(seq)] + '!');
      await wait(700);
    }
    return g.finish(true, cfg.winText);
  });
}
music('crystal_call', {
  title: 'The Singing Crystals', keys: 8, maxFails: 6, bg: 'crystalcave_heart',
  how: 'Each crystal sings a real note, C D E F G A B C, like the keys of a piano. Listen to each tune, then play it back. The tunes get longer, then you play one by ear alone, and in the last rounds you read the notes from an old scroll and play real songs!',
  rounds: [
    { kind: 'echo', len: 4 },
    { kind: 'echo', len: 5 },
    { kind: 'ear', len: 4, intro: ['Listen only', 'Only the FIRST note lights up. Use your ears for the rest. Does each note go up or down?'] },
    { kind: 'read', max: 8, intro: ['Read the scroll', 'An old scroll shows a crystal song in letters. Play the notes in order. No lights this time!'] },
    { kind: 'echo', len: 6 },
    { kind: 'read', min: 9, intro: ['A longer song', 'This scroll has a whole song on it. Take your time.'] }
  ],
  winText: 'The whole cave hums back at you.', loseText: 'The crystals go quiet. Listen closely and try again.'
});
music('echo_lock', {
  title: 'The Echo Lock', keys: 8, maxFails: 7, bg: 'asteroid_innerdoor',
  how: 'The ancient lock sings tunes and you echo them. It gets harder each time: longer tunes, tunes with no lights, long songs carved in letters, a tune played backwards, and finally the same tune moved up or down to start on a new note, like a real musician.',
  rounds: [
    { kind: 'echo', len: 6 },
    { kind: 'ear', len: 4, intro: ['Listen only', 'Only the FIRST note lights up. Use your ears for the rest.'] },
    { kind: 'ear', len: 5 },
    { kind: 'read', min: 9, intro: ['Read the lock', 'A long song is carved into the lock. Play every note in order.'] },
    { kind: 'reverse', len: 5, intro: ['See it from the other side', 'Watch and listen, then play the tune BACKWARDS: last note first.'] },
    { kind: 'transpose', len: 4, intro: ['Move the tune', 'Listen to the tune. Then play the SAME tune starting on a different crystal. Same ups and downs, new starting note!'] }
  ],
  winText: 'The lock clicks open with a deep, happy note.', loseText: 'The lock hums a sad low note. Try again.'
});
