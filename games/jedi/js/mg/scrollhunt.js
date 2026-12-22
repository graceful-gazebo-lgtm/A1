// The Scroll Index (Chapter 2, Light): the map piece is in one scroll. Read the clues, cross off the numbers
// that cannot be right, and pull out the one that fits every clue. Every shelf is made fresh and needs all its clues.
import { register } from '../minigames.js';
import { shell, wait, el } from './shell.js';
import { sfx } from '../sfx.js';

const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const D = (n) => [Math.floor(n / 100), Math.floor(n / 10) % 10, n % 10];
const sum = (n) => D(n).reduce((a, b) => a + b, 0);
// Everything true about a number, each as { kind, text, test }. `easy` ones may be used on the first shelf.
function facts(t) {
  const [h, te, o] = D(t), out = [], add = (kind, text, test, easy) => out.push({ kind, text, test, easy });
  add('parity', 'My number is ' + (t % 2 ? 'odd.' : 'even.'), (n) => n % 2 === t % 2, true);
  const lo = Math.floor((t - 1) / 50) * 50, hi = lo + 50 * rnd(2, 4);
  if (t > lo && t < hi && hi < 1000 && lo > 100) add('range', 'I am between ' + lo + ' and ' + hi + '.', (n) => n > lo && n < hi, true);
  const near = Math.round(t / 100) * 100;
  if (t % 100 !== 50 && near < 1000) add('range', 'I am closer to ' + near + ' than to any other hundred.', (n) => n % 100 !== 50 && Math.round(n / 100) * 100 === near);
  if (o === 0 || o === 5) add('parity', 'If you count by fives, you will say my number.', (n) => n % 5 === 0, true);
  if (te === 2 * o && o) add('digits', 'My tens digit is double my ones digit.', (n) => D(n)[1] === 2 * D(n)[2] && D(n)[2] > 0, true);
  if (o === 2 * h) add('digits', 'My ones digit is double my hundreds digit.', (n) => D(n)[2] === 2 * D(n)[0]);
  if (h > o) add('digits', 'My hundreds digit is ' + (h - o) + ' more than my ones digit.', (n) => D(n)[0] - D(n)[2] === h - o);
  if (te > h) add('order', 'My tens digit is bigger than my hundreds digit.', (n) => D(n)[1] > D(n)[0], true);
  if (te < o) add('order', 'My tens digit is smaller than my ones digit.', (n) => D(n)[1] < D(n)[2], true);
  add('sum', 'My three digits add up to ' + sum(t) + '.', (n) => sum(n) === sum(t));
  return out;
}
export const SHELVES = [{ clues: 3, scrolls: 8, easy: true }, { clues: 3, scrolls: 12 }, { clues: 4, scrolls: 12 }];
export function makeShelf(S) {
  const nums = Array.from({ length: 899 }, (_, i) => i + 101);
  for (;;) {
    const t = rnd(112, 989); if (new Set(D(t)).size < 3) continue;
    const clues = [], kinds = new Set();
    for (const f of shuffle(facts(t))) if (!kinds.has(f.kind) && (!S.easy || f.easy) && clues.length < S.clues) { kinds.add(f.kind); clues.push(f); }
    if (clues.length < S.clues) continue;
    const bad = (n) => clues.filter((c) => !c.test(n)).length;
    const looks = (n) => [...D(n)].sort().join() === [...D(t)].sort().join() || Math.abs(n - t) < 60; // same digits mixed up, or close by
    const pool = shuffle(nums.filter((n) => n !== t && bad(n)));
    const set = [];
    // for each clue, at least one scroll that only that clue rules out, so every clue matters
    for (const c of clues) { const only = pool.filter((n) => bad(n) === 1 && !c.test(n) && !set.includes(n)); const x = only.find(looks) || only[0]; if (x) set.push(x); }
    if (set.length < S.clues) continue;
    const mixed = pool.filter(looks).concat(pool);
    for (const n of mixed) if (set.length < S.scrolls - 1 && !set.includes(n)) set.push(n);
    return { t, clues, scrolls: shuffle(set.concat(t)) };
  }
}

register('scroll_index', async (host, ctx) => {
  const g = shell(host, {
    title: 'The Scroll Index', side: ctx.side,
    how: 'The map piece is hidden inside one scroll, and the scrolls whisper clues about its number. Read the clues, then tap a scroll to cross it off when a clue rules it out. Tap it again to bring it back. When you know the answer, tap I found it, then tap your scroll.'
  });
  g.root.classList.add('bubble-top');
  await g.ready();
  let slips = 0;
  for (let si = 0; si < SHELVES.length; si++) {
    const S = SHELVES[si], P = makeShelf(ctx.hard ? { clues: 4, scrolls: 12 } : S);
    g.hush(); g.status('Shelf ' + (si + 1) + ' of ' + SHELVES.length);
    g.area.innerHTML = '';
    const wrap = el('div', 'hunt'), side = el('div', 'hunt-side'), grid = el('div', 'hunt-grid'); wrap.append(side, grid); g.area.appendChild(wrap);
    side.innerHTML = '<h3>The scroll whispers:</h3><ol>' + P.clues.map((c) => '<li>' + c.text + '</li>').join('') + '</ol><p class="hunt-fb">Tap a scroll to cross it off.</p>';
    const fb = side.querySelector('.hunt-fb'), li = [...side.querySelectorAll('li')], found = el('button', 'btn primary', 'I found it!'); side.appendChild(found);
    let picking = false, over = false, done;
    const tags = P.scrolls.map((n) => {
      const b = el('button', 'btn scroll-tag has-art', '<span class="tag-num">' + n + '</span>'); b.dataset.n = n; b.style.setProperty('--tilt', rnd(-4, 4) + 'deg');
      b.addEventListener('click', () => { if (over) return; if (picking) { choose(n, b); return; } b.classList.toggle('off'); sfx.tap(); left(); }); grid.appendChild(b); return b;
    });
    const live = () => tags.filter((b) => !b.classList.contains('off'));
    const left = () => { found.classList.toggle('ready', live().length === 1); };
    const mode = (on) => { picking = on; grid.classList.toggle('picking', on); found.textContent = on ? 'Keep looking' : 'I found it!'; fb.textContent = on ? 'Now tap the scroll you choose.' : 'Tap a scroll to cross it off.'; };
    function choose(n, b) {
      li.forEach((x) => x.classList.remove('miss'));
      if (n === P.t) { over = true; b.classList.remove('off'); b.classList.add('won'); sfx.good(); fb.textContent = 'Yes! ' + n + ' fits every clue.'; setTimeout(done, 1500); return; }
      const k = P.clues.findIndex((c) => !c.test(n)); slips++; sfx.bad(); mode(false);
      li[k].classList.add('miss'); b.classList.add('off'); left(); fb.textContent = 'Not ' + n + '. Look at clue ' + (k + 1) + ' again.';
    }
    found.addEventListener('click', () => { if (over) return; sfx.tap(); const l = live(); if (!picking && l.length === 1) choose(+l[0].dataset.n, l[0]); else mode(!picking); });
    let hk = 0;
    const clear = () => { // crosses off everything one clue rules out
      if (over) return; const c = P.clues[hk % P.clues.length]; tags.forEach((b) => { if (!c.test(+b.dataset.n)) b.classList.add('off'); }); tags.find((b) => +b.dataset.n === P.t).classList.remove('off');
      left(); g.say('I crossed off every scroll that breaks clue ' + (hk % P.clues.length + 1) + '.', 4000); hk++;
    };
    g.hints(['Use one clue at a time. Check every scroll against clue 1 before you read clue 2.', clear, clear, clear, clear]);
    await new Promise((res) => { done = res; });
    await wait(200);
  }
  return g.finish(true, slips ? 'The right scroll slides open. The map piece is close!' : 'Three scrolls, and not one wrong pull. Tolla is very impressed.');
});
