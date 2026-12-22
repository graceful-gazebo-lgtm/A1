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
// ---------- Force Lift: one slow breath, then levitate an object through moving gaps and set it down gently ----------
// Hold anywhere to lift, let go to let it sink. Bump a pillar and you lose a focus point; land too hard and it thuds.
const LIFT_LEVELS = [
  { vx: 110, gates: [{ x: 330, gy: 190, h: 210 }, { x: 640, gy: 330, h: 210 }], land: 190 },
  { vx: 125, gates: [{ x: 300, gy: 250, h: 190, amp: 70, w: 1.1 }, { x: 520, gy: 200, h: 190, amp: 80, w: 1.3, ph: 2 }, { x: 740, gy: 300, h: 190, amp: 70, w: 1.0, ph: 4 }], land: 170 },
  { vx: 140, gates: [{ x: 280, gy: 260, h: 170, amp: 100, w: 1.5 }, { x: 470, gy: 220, h: 165, amp: 110, w: 1.3, ph: 1.6 }, { x: 650, gy: 280, h: 160, amp: 110, w: 1.7, ph: 3.4 }, { x: 800, gy: 240, h: 165, amp: 80, w: 1.2, ph: 5 }], land: 150 },
];
function forceLift(id, cfg) {
  register(id, async (host, ctx) => {
    const dark = ctx.side === 'dark';
    const g = shell(host, { title: cfg.title, how: cfg.how, side: ctx.side });
    g.area.classList.add('lift-area', cfg.bg || (dark ? 'dark' : 'light'));
    const W = 1080, H = 560, R = 38, PADX = 940, PADW = 120, PADH = 46;
    const crystal = (window.Hub && Hub.progress('jedi').crystal) || ctx.story.variablesState['crystal'] || (dark ? 'red' : 'blue');
    const objSrc = cfg.obj === 'crystal' ? 'assets/final/jedi_crystal_' + crystal + '.webp' : 'assets/final/jedi_prop_stone.webp';
    const field = el('div', 'lift-field' + (dark ? ' dark' : ''));
    field.innerHTML = '<div class="lift-breath"><div class="breath-guide"></div><p class="breath-word">Hold to breathe in</p></div>' +
      '<div class="lift-pad"></div><div class="lift-focus"></div><img class="lift-obj" alt="" draggable="false">' +
      '<div class="lift-glow"></div><p class="lift-tip"></p>';
    g.area.appendChild(field);
    const obj = field.querySelector('.lift-obj'), glow = field.querySelector('.lift-glow'), tip = field.querySelector('.lift-tip');
    const focusEl = field.querySelector('.lift-focus'), pad = field.querySelector('.lift-pad'), breath = field.querySelector('.lift-breath');
    obj.src = objSrc; if (cfg.obj === 'crystal') obj.classList.add('crystal');
    pad.style.cssText = 'left:' + (PADX - PADW / 2) + 'px;width:' + PADW + 'px;height:' + PADH + 'px';
    let holding = false;
    field.addEventListener('pointerdown', (e) => { holding = true; e.preventDefault(); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => field.addEventListener(t, () => { holding = false; }));
    g.hints(['Short taps hold it still. Holding the whole time makes it zoom up!', 'Watch the gap, not the stone. Get to the right height early.', 'To land softly, tap gently as it sinks onto the stand.']);
    await g.ready();

    // One slow breath first (no wrong answer).
    const guide = breath.querySelector('.breath-guide'), word = breath.querySelector('.breath-word');
    for (const phase of ['in', 'out']) {
      word.textContent = phase === 'in' ? 'Breathe in... (hold)' : 'Breathe out... (let go)';
      guide.className = 'breath-guide ' + phase; tone(phase === 'in' ? 330 : 262, 2.6, 'sine', 0.06);
      await wait(2800);
    }
    breath.remove();

    const hardK = ctx.hard ? 1.2 : 1;
    let easy = 0; // eases after repeated misses
    for (let lv = 0; lv < LIFT_LEVELS.length; lv++) {
      const L = LIFT_LEVELS[lv];
      g.status('Lift ' + (lv + 1) + ' of ' + LIFT_LEVELS.length);
      field.querySelectorAll('.lift-gate').forEach((n) => n.remove());
      const gates = L.gates.map((gt) => {
        const top = el('div', 'lift-gate top'), bot = el('div', 'lift-gate bot');
        top.style.left = bot.style.left = (gt.x - 30) + 'px'; field.appendChild(top); field.appendChild(bot);
        return Object.assign({ top, bot, amp: 0, w: 1, ph: 0 }, gt, { h: gt.h + easy * 35 });
      });
      let done = false;
      while (!done) {
        let focus = 3, x = 70, y = 0, vy = 0, t = 0, mode = 'fly', last = performance.now(), bumpT = 0;
        const vx = L.vx * hardK * (easy ? 0.8 : 1);
        const drawFocus = () => { focusEl.innerHTML = '<span>Focus</span>' + [0, 1, 2].map((i) => '<i class="' + (i < focus ? 'on' : '') + '"></i>').join(''); };
        drawFocus();
        tip.textContent = lv === 0 ? 'Hold to lift it. Let go and it sinks.' : '';
        const gapY = (gt) => gt.gy + gt.amp * Math.sin(t * gt.w * hardK + gt.ph);
        const result = await new Promise((res) => {
          const step = (now) => {
            const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
            // vertical physics: steady pull down, the Force pushes up while holding
            vy += (holding ? 1450 : -900) * dt; vy *= Math.pow(0.35, dt); vy = Math.max(-480, Math.min(420, vy));
            y += vy * dt;
            if (y > H - 2 * R - 10) { y = H - 2 * R - 10; vy = Math.min(vy, 0); }
            const floor = x > PADX - PADW / 2 - R * 0.6 ? PADH : 0;
            if (mode === 'fly') {
              const nx = x + vx * dt;
              // too low to clear the stand: wait for a lift
              if (nx + R * 0.7 > PADX - PADW / 2 && y < PADH + 4) { tip.textContent = 'Lift it up onto the stand!'; }
              else x = nx;
              if (x >= PADX) { x = PADX; mode = 'land'; tip.textContent = 'Now set it down gently...'; }
            }
            if (y < floor) {
              if (mode === 'land' && floor) {
                if (vy < -L.land * (easy ? 1.3 : 1)) { y = floor; vy = 260; focus--; drawFocus(); sfx.bad(); tip.textContent = 'Thud! Softer...'; field.classList.add('shake'); setTimeout(() => field.classList.remove('shake'), 300); if (focus <= 0) return res(false); }
                else { y = floor; return res(true); }
              } else { y = floor; vy = Math.max(vy, 0); }
            }
            // pillars
            for (const gt of gates) {
              const gy = gapY(gt), lo = gy - gt.h / 2, hi = gy + gt.h / 2;
              const bh = Math.max(0, lo), th = Math.max(0, H - hi); gt.bot.style.height = bh + 'px'; gt.top.style.height = th + 'px'; gt.bot.style.borderWidth = Math.min(30, bh / 2) + 'px 0'; gt.top.style.borderWidth = Math.min(28, th / 3) + 'px 0 ' + Math.min(46, th * 2 / 3) + 'px 0';
              const cy = y + R;
              if (now > bumpT && Math.abs(x - gt.x) < 30 + R * 0.8 && (cy - R * 0.8 < lo || cy + R * 0.8 > hi)) {
                focus--; drawFocus(); sfx.bad(); bumpT = now + 900; x = gt.x - 30 - R - 20; vy = 0;
                field.classList.add('shake'); setTimeout(() => field.classList.remove('shake'), 300);
                if (focus <= 0) return res(false);
              }
            }
            obj.style.transform = 'translate(' + (x - R) + 'px,' + (H - y - 2 * R) + 'px) rotate(' + (Math.sin(t * 2) * 4 + vy * 0.01) + 'deg)';
            glow.style.transform = 'translate(' + (x - R * 1.4) + 'px,' + (H - y - 2 * R * 1.2) + 'px)';
            glow.classList.toggle('on', holding);
            field.dataset.x = Math.round(x); field.dataset.y = Math.round(y); field.dataset.vy = Math.round(vy); field.dataset.mode = mode;
            const nxt = gates.find((gt) => gt.x + 30 > x - R);
            field.dataset.target = mode === 'land' || !nxt ? PADH + 70 : Math.round(gapY(nxt) - R);
            requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        });
        if (result) { sfx.good(); done = true; tip.textContent = ['Steady!', 'Smooth as a feather.', 'A true Force master!'][lv]; await wait(1000); }
        else { easy = Math.min(2, easy + 1); await g.message('Your focus slipped', 'Breathe, and try that lift again. Small taps keep it steady.', 'Try again'); }
      }
    }
    return g.finish(true, cfg.doneText);
  });
}
forceLift('calm_mind', { title: 'Calm Mind', how: 'A quiet mind can move the heaviest stone. First, take one slow breath. Hold your finger anywhere to lift the stone, and let go to let it sink. Float the stone through the gaps to reach the stand.', doneText: 'Your mind is calm and your Force is steady. Now, how will you answer?' });
forceLift('focus_fire', { title: 'Focus the Fire', how: 'Power is no use if you cannot steer it. First, take one deep breath. Hold your finger anywhere to lift the stone, and let go to let it sink. Guide the stone through the gaps without a crash.', doneText: 'Power hums inside you, under control. Now, how will you answer?' });
forceLift('mirror_cave', { title: 'The Mirror Cave', obj: 'crystal', bg: 'cave', how: 'The cave is dark and strange. First, take one slow breath. Hold your finger anywhere to lift your crystal, and let go to let it sink. Float the crystal through the shifting rocks to reach the mirror stand.', doneText: 'The mirror glows. Something is moving inside the crystal...' });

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
