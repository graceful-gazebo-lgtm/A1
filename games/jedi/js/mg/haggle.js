// Brixx's Bargain (Chapter 2, Dark): Brixx counts out Avi's change in coins, and sometimes he cheats.
// Avi works out what the change should be, spots the trick, and fixes the pile. No timer, no losing.
import { register } from '../minigames.js';
import { shell, wait, el } from './shell.js';
import { sfx } from '../sfx.js';

const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (a) => a[rnd(0, a.length - 1)];
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const COINS = [25, 10, 5, 1];
export const coinsFor = (n) => { const out = []; COINS.forEach((c) => { while (n >= c) { out.push(c); n -= c; } }); return out; };
const add = (a) => a.reduce((x, y) => x + y, 0);

const DEALS = [
  () => { const p = rnd(23, 44); return { cost: p, pay: 50, text: 'The door code costs <b>' + p + '</b> credits. You gave me <b>50</b>.', work: '50 − ' + p }; },
  () => { const a = rnd(26, 48), b = rnd(13, 29); return { cost: a + b, pay: 100, text: 'The coordinates cost <b>' + a + '</b>, and the song I sang you costs <b>' + b + '</b>. You gave me <b>100</b>.', work: a + ' + ' + b + ' = ' + (a + b) + ', then 100 − ' + (a + b) }; },
  () => { const n = rnd(3, 4), a = pick([6, 8, 11, 12, 15]); return { cost: n * a, pay: n * a < 45 ? 50 : 75, text: 'Your droid ate <b>' + n + '</b> bowls of my noodles, at <b>' + a + '</b> credits a bowl. You gave me <b>' + (n * a < 45 ? 50 : 75) + '</b>.', work: n + ' groups of ' + a + ' = ' + n * a + ', then ' + (n * a < 45 ? 50 : 75) + ' − ' + n * a }; },
  () => { const h = rnd(21, 39), b = rnd(6, 15); return { cost: h + b, pay: 75, text: 'The map was <b>' + h * 2 + '</b>, but for you it is half price! Plus <b>' + b + '</b> for the box. You gave me <b>75</b>.', work: 'half of ' + h * 2 + ' is ' + h + ', ' + h + ' + ' + b + ' = ' + (h + b) + ', then 75 − ' + (h + b) }; }
];
// Four deals: one or two are honest, and the rest are short (or, once in a while, Brixx miscounts in Avi's favor).
export function makeDeals() {
  const fair = shuffle(pick([[1, 0, 0, 0], [1, 1, 0, 0]]));
  return DEALS.map((d, i) => {
    const D = d(), right = D.pay - D.cost;
    const off = fair[i] ? 0 : pick([-10, -10, -5, -1, -2, 10].filter((x) => right + x > 0));
    return Object.assign(D, { right, fair: !off, pile: shuffle(coinsFor(right + off)) });
  });
}

register('bargain_brixx', async (host, ctx) => {
  const g = shell(host, {
    title: "Brixx's Bargain", side: ctx.side,
    how: 'Captain Brixx is giving you your change, and he loves to cheat. Work out how much change you should get. Count the coins on the table. If the pile is right, take it. If it is wrong, catch him, then fix the pile yourself!'
  });
  g.root.classList.add('bubble-side');
  await g.ready();
  const deals = makeDeals(); let fooled = 0;
  for (let i = 0; i < deals.length; i++) {
    const D = deals[i]; let pile = D.pile.slice(), fixing = false, over = false, done;
    g.hush(); g.status('Deal ' + (i + 1) + ' of ' + deals.length);
    g.area.innerHTML = '';
    const art = el('img', 'quiz-art idle'); art.alt = ''; art.onerror = () => art.remove();
    const face = (m) => { art.src = 'assets/final/jedi_char_brixx_bust_' + m + '.webp'; }; face('happy');
    const wrap = el('div', 'hag'), say = el('div', 'quiz-q', 'Brixx: "' + D.text + ' Here is your change. Trust me!"'), table = el('div', 'hag-table'), fb = el('div', 'quiz-fb'), bowl = el('div', 'hag-bowl'), row = el('div', 'quiz-a');
    wrap.append(say, table, fb, bowl, row); g.area.append(art, wrap);
    const coin = (v) => '<img src="assets/final/jedi_coin_' + v + '.webp" alt="' + v + ' credits" draggable="false"><b>' + v + '</b>';
    function draw() {
      table.innerHTML = '';
      pile.forEach((v, k) => { const b = el('button', 'hag-coin', coin(v)); b.dataset.v = v; b.addEventListener('click', () => { if (!fixing || over) return; pile.splice(k, 1); sfx.tap(); draw(); }); table.appendChild(b); });
    }
    const btn = (text, cls, fn) => { const b = el('button', 'btn ' + cls, text); b.addEventListener('click', fn); row.appendChild(b); return b; };
    const win = (text) => { over = true; sfx.good(); fb.textContent = text; row.querySelectorAll('button').forEach((b) => { b.disabled = true; }); setTimeout(done, 1900); };
    btn('Take the change', '', () => {
      if (over) return;
      if (D.fair) { face('neutral'); win('Right! ' + D.right + ' credits, all there. Brixx looks a bit let down.'); }
      else { fooled++; sfx.bad(); fb.textContent = 'Brixx giggles into his hat. Something is wrong with that pile. Count again!'; }
    });
    btn('That is wrong, Brixx!', 'primary', () => {
      if (over) return;
      if (D.fair) { fooled++; sfx.bad(); face('surprised'); fb.textContent = 'Brixx: "I am wounded! That one was honest!" Count again.'; setTimeout(() => !over && face('happy'), 1500); return; }
      fixing = true; sfx.good(); face('worried'); say.innerHTML = 'Brixx: "Oops! My fingers slipped. ' + D.text + ' You count it, then."';
      fb.textContent = 'You caught him! Make the change right: tap a coin below to add it, or tap one on the table to take it away.';
      table.classList.add('fix'); bowl.classList.add('on'); row.innerHTML = '';
      COINS.forEach((v) => { const b = el('button', 'hag-coin', coin(v)); b.dataset.v = v; b.addEventListener('click', () => { if (over || pile.length >= 14) return; pile.push(v); sfx.tap(); draw(); }); bowl.appendChild(b); });
      btn('Now it is right', 'primary', () => {
        const t = add(pile);
        if (t === D.right) { face('surprised'); win(t + ' credits, exactly right. Brixx: "Sharp, kid. Very sharp."'); }
        else { sfx.bad(); fb.textContent = 'That pile is ' + t + ' credits. It should be ' + (t < D.right ? 'more.' : 'less.'); }
      });
    });
    g.hints(['First find how much everything costs. Then take that away from what you paid.', 'Work it out like this: ' + D.work + '.', 'Your change should be ' + D.right + ' credits. Now count the coins.']);
    draw();
    await new Promise((res) => { done = res; });
    await wait(150);
  }
  return g.finish(true, fooled ? 'You keep your credits and get the map piece.' : 'Brixx could not fool you once. You keep your credits and get the map piece.');
});
