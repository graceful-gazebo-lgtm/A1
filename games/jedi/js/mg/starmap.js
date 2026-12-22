// Plot the Jump (Chapter 3, both sides): a star map in the cockpit. Every lane costs fuel, and the hyperdrive only
// fires if the route uses up the tank exactly. Avi adds up a route in his head, then tries it. No timer, no losing.
import { register } from '../minigames.js';
import { shell, wait, el } from './shell.js';
import { sfx } from '../sfx.js';

const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (a) => a[rnd(0, a.length - 1)];
const NINE = { S: [90, 235], a: [270, 90], b: [270, 390], c: [470, 60], m: [470, 235], d: [470, 415], e: [710, 110], f: [710, 365], G: [960, 235] };
// `stops`: stars that can be the moon you must visit, or the fuel moon.
export const MAPS = [
  { nodes: { S: [90, 235], a: [330, 90], b: [330, 385], c: [690, 90], d: [690, 385], G: [960, 235] },
    edges: ['Sa', 'Sb', 'ab', 'ac', 'bd', 'cd', 'cG', 'dG'], cost: [5, 25] },
  { nodes: NINE, edges: ['Sa', 'Sb', 'ac', 'am', 'bm', 'bd', 'ce', 'me', 'mf', 'df', 'eG', 'fG'], cost: [8, 30], visit: true, stops: ['c', 'm', 'd'] },
  { nodes: NINE, edges: ['Sa', 'Sb', 'ac', 'am', 'bm', 'bd', 'ce', 'me', 'mf', 'df', 'ef', 'eG', 'fG'], cost: [11, 35], station: 20, stops: ['c', 'm', 'd'] }
];

export function routes(map) { // every way from S to G that visits no star twice
  const next = {}; map.edges.forEach((k) => { (next[k[0]] = next[k[0]] || []).push(k[1]); (next[k[1]] = next[k[1]] || []).push(k[0]); });
  const out = [];
  (function go(p) { const at = p[p.length - 1]; if (at === 'G') { out.push(p); return; } next[at].forEach((n) => { if (!p.includes(n)) go(p.concat(n)); }); })(['S']);
  return out;
}
const lane = (cost, a, b) => cost[a + b] || cost[b + a];
export function total(cost, route) { let t = 0; for (let i = 1; i < route.length; i++) t += lane(cost, route[i - 1], route[i]); return t; }
// How much a route has to burn: the tank, plus the fuel moon's gift if the route stops there.
export const budget = (P, route) => P.fuel + (P.station && route.includes(P.stop) ? P.station : 0);
export const works = (P, route) => (!P.visit || route.includes(P.stop)) && total(P.cost, route) === budget(P, route);

// Random lane costs until exactly one route works.
export function makeMap(map, hard) {
  const all = routes(map);
  for (;;) {
    const cost = {}; map.edges.forEach((k) => { cost[k] = rnd(map.cost[0], map.cost[1]) + (hard ? 8 : 0); });
    const P = { cost, visit: !!map.visit, station: map.station || 0, stop: map.stops ? pick(map.stops) : null };
    const answer = pick(all.filter((r) => r.length >= 4 && r.length <= 6 && (!P.stop || r.includes(P.stop))));
    P.fuel = total(cost, answer) - P.station;
    if (P.fuel < 20 || P.fuel > (hard ? 170 : 110)) continue;
    if (all.filter((r) => works(P, r)).length !== 1) continue;
    P.answer = answer; return P;
  }
}

register('hyperspace', async (host, ctx) => {
  const dark = ctx.side === 'dark';
  const g = shell(host, {
    title: dark ? 'Plot the Escape' : 'Plot the Jump', side: ctx.side,
    how: 'The hyperdrive is fussy: it only fires if the trip uses up ALL the fuel, with none left over. Every lane on the star map shows how much fuel it burns. Tap stars to draw a route to the gold jump point. Add up your lanes, then tap Jump! Wrong routes cost nothing, so try as many as you like.'
  });
  g.root.classList.add('bubble-top');
  await g.ready();
  for (let mi = 0; mi < MAPS.length; mi++) {
    const map = MAPS[mi], P = makeMap(map, ctx.hard), N = map.nodes;
    if (P.visit) await g.message('Hide your trail', 'Someone is following the ship! This time your route must pass behind the green moon.', 'Got it');
    if (P.station) await g.message('A fuel moon', 'If your route stops at the green moon, you get ' + P.station + ' extra fuel. But then you have to burn that too!', 'Got it');
    g.hush(); g.status('Star map ' + (mi + 1) + ' of ' + MAPS.length);
    g.area.innerHTML = '';
    const wrap = el('div', 'smap'); g.area.appendChild(wrap);
    const board = el('div', 'smap-board'); wrap.appendChild(board);
    board.innerHTML = '<svg viewBox="0 0 1050 480">' + map.edges.map((k) => { const [x1, y1] = N[k[0]], [x2, y2] = N[k[1]]; return '<line data-k="' + k + '" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '"/>'; }).join('') + '</svg>';
    map.edges.forEach((k) => { const [x1, y1] = N[k[0]], [x2, y2] = N[k[1]]; const t = el('b', 'smap-cost', String(P.cost[k])); t.style.left = (x1 + x2) / 2 + 'px'; t.style.top = (y1 + y2) / 2 + 'px'; board.appendChild(t); });
    let route = ['S'], busy = false, solved;
    const stars = {};
    Object.keys(N).forEach((n) => {
      const b = el('button', 'smap-star' + (n === 'G' ? ' goal' : n === 'S' ? ' start' : n === P.stop ? ' moon' : ''));
      b.dataset.n = n; b.style.left = N[n][0] + 'px'; b.style.top = N[n][1] + 'px';
      b.innerHTML = '<i></i>' + (n === 'G' ? '<span>Jump point</span>' : n === P.stop ? '<span>' + (P.station ? '+' + P.station + ' fuel' : 'Stop here') + '</span>' : '');
      b.addEventListener('click', () => tap(n)); board.appendChild(b); stars[n] = b;
    });
    const ship = el('img', 'smap-ship'); ship.src = 'assets/final/jedi_ship_avi_' + (dark ? 'dark' : 'light') + '.webp'; ship.alt = ''; ship.onerror = () => ship.remove(); board.appendChild(ship);
    const park = (n) => { ship.style.left = N[n][0] + 'px'; ship.style.top = N[n][1] + 'px'; };
    const bar = el('div', 'smap-bar'); wrap.appendChild(bar);
    bar.innerHTML = '<div class="smap-tank"><small>Fuel to burn</small><b></b></div><div class="smap-sum"></div>';
    const tank = bar.querySelector('.smap-tank b'), sum = bar.querySelector('.smap-sum');
    const undo = el('button', 'btn', 'Undo'), jump = el('button', 'btn primary', 'Jump!'); bar.append(undo, jump);
    function draw() {
      const on = new Set(); for (let i = 1; i < route.length; i++) { on.add(route[i - 1] + route[i]); on.add(route[i] + route[i - 1]); }
      board.querySelectorAll('line').forEach((l) => l.classList.toggle('on', on.has(l.dataset.k)));
      const at = route[route.length - 1];
      Object.keys(stars).forEach((n) => { stars[n].classList.toggle('on', route.includes(n)); stars[n].classList.toggle('next', at !== 'G' && !route.includes(n) && !!lane(P.cost, at, n)); });
      const extra = P.station && route.includes(P.stop);
      tank.textContent = extra ? P.fuel + ' + ' + P.station : P.fuel;
      sum.textContent = route.length === 1 ? 'Tap a star to start your route' : route.slice(1).map((n, i) => lane(P.cost, route[i], n)).join(' + ') + ' = ?';
      undo.disabled = busy || route.length === 1; jump.disabled = busy || at !== 'G';
    }
    function tap(n) {
      if (busy) return;
      const i = route.indexOf(n), at = route[route.length - 1];
      if (i >= 0) { if (i < route.length - 1) { route = route.slice(0, i + 1); sfx.tap(); } } // tap an earlier star to go back to it
      else if (at !== 'G' && lane(P.cost, at, n)) { route.push(n); sfx.tap(); }
      else { sfx.bad(); g.say(at === 'G' ? 'You are at the jump point. Tap Jump, or Undo to change your route.' : 'There is no lane from here to that star.'); }
      draw();
    }
    undo.addEventListener('click', () => { if (!busy && route.length > 1) { route.pop(); sfx.tap(); draw(); } });
    jump.addEventListener('click', async () => {
      if (busy || route[route.length - 1] !== 'G') return;
      busy = true; draw(); sfx.whoosh();
      let used = 0;
      for (let i = 1; i < route.length; i++) { park(route[i]); used += lane(P.cost, route[i - 1], route[i]); sum.textContent = 'Fuel burned: ' + used; await wait(520); }
      const need = budget(P, route);
      if (works(P, route)) { ship.classList.add('zoom'); sfx.good(); sum.textContent = 'Exactly ' + need + '! The tank is empty.'; await wait(1300); solved(); return; }
      sfx.bad();
      const say = used !== need ? 'That route burns ' + used + '. You need ' + need + ', so it is ' + Math.abs(need - used) + (used < need ? ' too few.' : ' too many.') : 'The fuel is right, but you missed the green moon.';
      sum.textContent = say; await wait(2600);
      park('S'); busy = false; draw();
    });
    g.hints([
      'Add the tens first to get close. Then check if the ones can make ' + (P.fuel + P.station) % 10 + '.',
      'The right route burns ' + budget(P, P.answer) + ' and has ' + (P.answer.length - 1) + ' lanes.',
      () => { if (busy) return; route = P.answer.slice(0, Math.max(2, P.answer.length - 2)); draw(); g.say('I drew the first part of the route. You finish it!', 4000); }
    ]);
    park('S'); draw();
    await new Promise((res) => { solved = res; });
  }
  return g.finish(true, 'Not a drop of fuel left over. The stars stretch into lines, and you jump to hyperspace!');
});
