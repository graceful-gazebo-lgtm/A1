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
          let k = 0;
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
sequence('crystal_call', { title: 'The Singing Crystals', how: 'The crystals hum a tune. Tap them in the same order to sing it back.', count: 4, lengths: [3, 4, 4], winText: 'The whole cave hums back at you.' });
sequence('echo_lock', { title: 'The Echo Lock', how: 'Repeat the glowing pattern. In the last round, tap its mirror image.', count: 5, lengths: [4, 5, 4], mirrorRound: true, winText: 'The lock clicks open with a deep, happy note.' });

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
