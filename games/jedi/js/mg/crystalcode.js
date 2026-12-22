// The Guardian's Seals (Chapter 6, both sides): crack two crystal codes from right-place and wrong-place clues,
// then answer the Guardian's last question. No timer, no losing: after 8 tries the Guardian gives a crystal away.
import { register } from '../minigames.js';
import { shell, wait, el } from './shell.js';
import { askAll } from './puzzles.js';
import { sfx } from '../sfx.js';

const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const COLORS = ['red', 'blue', 'green', 'yellow', 'purple', 'pink'];
// [right crystal in the right place, right crystal in the wrong place]
export function score(code, guess) { const hit = guess.filter((c, i) => c === code[i]).length; return [hit, guess.filter((c) => code.includes(c)).length - hit]; }
export function codes(colors, n) { const out = []; (function go(p) { if (p.length === n) { out.push(p); return; } colors.forEach((c) => { if (!p.includes(c)) go(p.concat(c)); }); })([]); return out; }
export const fits = (code, history) => history.every((h) => { const s = score(code, h.guess); return s[0] === h.s[0] && s[1] === h.s[1]; });

const SEALS = [{ n: 3, colors: 4 }, { n: 4, colors: 5 }];
const TRIES = 8;

register('guardian', async (host, ctx) => {
  const dark = ctx.side === 'dark';
  const g = shell(host, {
    title: "The Guardian's Seals", side: ctx.side,
    how: (dark ? 'The ancient Guardian glares at you. ' : 'The ancient Guardian speaks. ') + 'The first two seals each hide a secret row of crystals, all different colors. Fill the row with your guess, then tap Ask the Guardian. A bright flame means one crystal is the right color in the right place. A small blue flame means one crystal is a right color in the wrong place. Use the flames to work out both codes, then answer the Guardian\'s last question.'
  });
  g.root.classList.add('bubble-top');
  await g.ready();
  const gem = (c) => '<img src="assets/final/jedi_crystal_' + c + '.webp" alt="' + c + '" draggable="false">';
  for (let si = 0; si < SEALS.length; si++) {
    const n = SEALS[si].n, colors = COLORS.slice(0, SEALS[si].colors + (ctx.hard ? 1 : 0)), all = codes(colors, n);
    g.hush(); g.status('Seal ' + (si + 1) + ' of 3');
    // An old apprentice left the first guess on the wall, so Avi starts with a clue instead of a blind guess.
    let code, first; do { code = shuffle(all)[0]; first = shuffle(all)[0]; } while (score(code, first)[0] !== 1);
    const history = [{ guess: first, s: score(code, first), old: true }], known = []; // known = places the Guardian has given away
    let row = Array(n).fill(null), opened = null, busy = false, tries = 0;
    g.area.innerHTML = '';
    const art = el('img', 'quiz-art idle'); art.src = 'assets/final/jedi_char_guardian_bust_neutral.webp'; art.alt = ''; art.onerror = () => art.remove();
    const face = (m) => { art.src = 'assets/final/jedi_char_guardian_bust_' + m + '.webp'; };
    const wrap = el('div', 'seal'), left = el('div', 'seal-left'), log = el('div', 'seal-log'); wrap.append(left, log); g.area.append(art, wrap);
    const say = el('div', 'seal-say', si === 0 ? 'GUARDIAN: "An apprentice tried long ago. His guess is still on the wall."' : 'GUARDIAN: "Good. Now four crystals, and five colors to choose from."');
    if (si === 1 && ctx.hard) say.textContent = 'GUARDIAN: "Good. Now four crystals, and six colors to choose from."';
    const slots = el('div', 'seal-row'), tray = el('div', 'seal-tray'), ask = el('button', 'btn primary', 'Ask the Guardian');
    left.append(say, slots, tray, ask);
    const flames = (s) => '<i class="fl hot"></i>'.repeat(s[0]) + '<i class="fl cool"></i>'.repeat(s[1]) + (s[0] + s[1] ? '' : '<em>none</em>');
    function draw() {
      slots.innerHTML = ''; row.forEach((c, i) => {
        const b = el('button', 'seal-slot' + (known.includes(i) ? ' known' : ''), c ? gem(c) : '<span>' + (i + 1) + '</span>');
        b.addEventListener('click', () => { if (busy || !c || known.includes(i)) return; row[i] = null; sfx.tap(); draw(); }); slots.appendChild(b);
      });
      tray.innerHTML = ''; colors.forEach((c) => {
        const b = el('button', 'seal-gem', gem(c)); b.dataset.c = c; b.disabled = row.includes(c);
        b.addEventListener('click', () => { const i = row.indexOf(null); if (busy || i < 0 || row.includes(c)) return; row[i] = c; sfx.tap(); draw(); }); tray.appendChild(b);
      });
      ask.disabled = busy || row.includes(null);
      log.innerHTML = '<h3>The flames so far</h3>' + history.map((h) => '<div class="seal-try' + (h.old ? ' old' : '') + '"><span>' + h.guess.map(gem).join('') + '</span><span class="fls">' + flames(h.s) + '</span></div>').join('') +
        '<p><i class="fl hot"></i> right color, right place</p><p><i class="fl cool"></i> right color, wrong place</p>';
    }
    ask.addEventListener('click', async () => {
      if (busy || row.includes(null)) return;
      busy = true; const s = score(code, row); history.push({ guess: row.slice(), s }); draw();
      if (s[0] === n) { sfx.good(); face('happy'); slots.classList.add('open'); say.textContent = 'GUARDIAN: "The seal is open."'; await wait(1500); opened(); return; }
      sfx.block(); face('determined');
      say.textContent = 'GUARDIAN: "' + (s[0] + s[1] === 0 ? 'None of those crystals belong.' : s[0] + ' in the right place. ' + s[1] + ' in the wrong place.') + '"';
      await wait(900); face('neutral');
      tries++; // counted on its own: the wall of old guesses is trimmed below, so its length stops growing
      if ((tries + 1) % TRIES === 0 && known.length < n - 1) {
        const i = code.findIndex((c, k) => !known.includes(k)); known.push(i);
        say.textContent = 'GUARDIAN: "You do not give up. I like that. Crystal ' + (i + 1) + ' is ' + code[i] + '."';
      }
      if (history.length > 8) history.splice(1, 1); // keep the wall short enough to read
      row = row.map((c, i) => (known.includes(i) ? code[i] : null)); busy = false; draw();
    });
    g.hints([
      'Start from a row that has flames. Keep some of those crystals and move or swap the others.',
      () => { // one row that agrees with every clue so far
        if (busy) return; const list = shuffle(all.filter((c) => fits(c, history) && known.every((i) => c[i] === code[i])));
        const c = list.find((x) => x.join() !== code.join()) || list[0]; row = c.slice(); draw(); g.say(list.length === 1 ? 'Only one row fits every clue. This is it!' : 'This row fits every clue so far. ' + list.length + ' rows still could be right.', 5000);
      }
    ]);
    draw();
    await new Promise((res) => { opened = res; });
  }
  // Seal 3: the Guardian's question, which the ending talks about.
  g.hush(); g.quizIcon = null; const beforeAsk = g.hintsUsed;
  await askAll(g, [{
    q: 'GUARDIAN: "One seal is left, and no crystal opens it. What makes a warrior strong?"', choices: ['Never losing', 'Knowing when to listen', dark ? 'A scary mask' : 'A big lightsaber'], answer: 1,
    hints: ['The Guardian is very old and very wise. It is not looking for a fighter.', 'You opened two seals by paying attention to its clues.'], yay: 'GUARDIAN: "...Yes. You listened."'
  }], 1, 'jedi_char_guardian_bust_neutral');
  if (g.firstTry === 1 && !beforeAsk && !g.hintsUsed && ctx.trophy) ctx.trophy('riddle_master');
  return g.finish(true, 'The Guardian bows. The way to the Heartstone is open.');
});
