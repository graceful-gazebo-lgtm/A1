// Sheep sneak (Cyclops Isle): a turn-based grid puzzle. Each turn Avi moves one square (or waits),
// then Polyphemus pats the squares shown in red. Sheep squares are safe hiding spots. Reach the boat.
(function () {
  // A start, E exit (boat), S sheep (safe), # rock, . grass
  const LEVELS = [
    { map: ['..S..S.', 'A..S..E', '.S..S..', '...S...', 'S.....S'], pat: { type: 'col', from: 1, to: 5 } },
    { map: ['.S...S.', 'A..S...', '.S..S.E', '...S...', '.S...S.'], pat: { type: 'row', from: 0, to: 4 } },
    // Round 2 (eased Dec 18, Julian: "very difficult"): still one sweeping hand, but boulders make you plan a route.
    { map: ['..S#S..', 'A.S..S.', '.S.#..E', '..S.S..', 'S...#.S'], pat: { type: 'col', from: 1, to: 5 } },
    { map: ['.S..#S.', 'A..S...', '#.S.S.E', '.S...S.', '...#S..'], pat: { type: 'row', from: 0, to: 4 } },
    // Round 3: two hands at once.
    { map: ['..S#S..', 'A.S..S.', '.S.#..E', '..S.S..', 'S...#.S'], pat: { type: 'col2', from: 1, to: 5 } },
    { map: ['.S..#S.', 'A..S...', '#.S.S.E', '.S...S.', '...#S..'], pat: { type: 'row2', from: 0, to: 4 } }
  ];
  const bounce = (t, a, b) => { const n = b - a; if (n <= 0) return a; const m = t % (2 * n); return a + (m <= n ? m : 2 * n - m); };

  function parse(lv) {
    const g = lv.map.map((r) => r.split(''));
    let start, exit;
    g.forEach((row, y) => row.forEach((ch, x) => { if (ch === 'A') start = { x, y }; if (ch === 'E') exit = { x, y }; }));
    return { g, start, exit, W: g[0].length, H: g.length };
  }
  // Squares patted on turn t (exit and start are never patted).
  function pats(lv, P, t) {
    const out = [], add = (x, y) => { if (x >= 0 && y >= 0 && x < P.W && y < P.H) out.push(x + ',' + y); };
    const p = lv.pat;
    if (p.type === 'col') { const c = bounce(t, p.from, p.to); for (let y = 0; y < P.H; y++) add(c, y); }
    if (p.type === 'row') { const r = bounce(t, p.from, p.to); for (let x = 1; x < P.W - 1; x++) add(x, r); }
    if (p.type === 'checker') { for (let y = 0; y < P.H; y++) for (let x = 1; x < P.W - 1; x++) if ((x + y + t) % 2 === 0) add(x, y); }
    if (p.type === 'col2') { const c = bounce(t, p.from, p.to); const d = p.from + p.to - c; for (let y = 0; y < P.H; y++) { add(c, y); add(d, y); } }
    if (p.type === 'row2') { const r = bounce(t, p.from, p.to); for (let x = 1; x < P.W - 1; x++) { add(x, r); add(x, (r + 2) % P.H); } }
    if (p.type === 'cross') { const c = bounce(t, p.from, p.to), r = bounce(t, 0, P.H - 1); for (let y = 0; y < P.H; y++) add(c, y); for (let x = 1; x < P.W - 1; x++) add(x, r); }
    return out.filter((k) => { const [x, y] = k.split(',').map(Number); return !(x === P.exit.x && y === P.exit.y) && !(x === P.start.x && y === P.start.y); });
  }
  G.cyclopsData = { LEVELS, parse, pats }; // used by the solvability test

  G.games.cyclops = {
    start(host, ctx) {
      const levels = [LEVELS[(ctx.round - 1) * 2], LEVELS[(ctx.round - 1) * 2 + 1]];
      let li = 0, lv, P, pos, t, caught = 0, busy = false, alive = true;
      const wrap = document.createElement('div'); wrap.style.cssText = 'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px';
      const tex = ctx.art.url('greece_tex_cave'), pic = (n) => { const u = ctx.art.url(n); return u ? '<img class="pc" src="' + u + '" alt="">' : null; };
      wrap.innerHTML = '<style>' +
        '.cy-grid{display:grid;gap:6px;padding:14px;background:rgba(60,48,36,.92);border-radius:20px;border:4px solid #3a2a1a}' +
        (tex ? '.cy-grid{background:#3a2414 url(' + tex + ') center/cover}.cy-cell,.cy-cell.sheep,.cy-cell.rock,.cy-cell.exit{background:rgba(255,220,170,.10)!important;box-shadow:inset 0 0 0 2px rgba(255,220,170,.18)}.cy-cell img.pc{max-width:92px;max-height:88px;filter:drop-shadow(0 4px 3px rgba(0,0,0,.55))}.cy-hand img{width:130px;transform:rotate(90deg)}' : '') +
        '.cy-cell{width:96px;height:96px;border-radius:14px;background:#7a9a5a;display:flex;align-items:center;justify-content:center;font-size:56px;position:relative;cursor:pointer}' +
        '.cy-cell.rock{background:#6a6a6a;cursor:default}.cy-cell.sheep{background:#9aba7a}.cy-cell.exit{background:#3a8ac0}' +
        '.cy-cell.warn:after{content:"";position:absolute;inset:0;border-radius:14px;background:rgba(255,60,40,.45);border:3px solid #ff5a3a}' +
        '.cy-cell.reach{box-shadow:inset 0 0 0 4px #ffd166}' +
        '.cy-cell .avi{position:absolute;font-size:50px;z-index:2}.cy-cell.sheep .avi{font-size:34px;bottom:4px}' +
        '.cy-cell .avi img{height:88px;display:block;filter:drop-shadow(0 2px 3px rgba(0,0,0,.6))}.cy-cell.sheep .avi img{height:62px}' +
        '.cy-hand{position:absolute;font-size:60px;z-index:3;animation:pat .4s}@keyframes pat{0%{transform:translateY(-60px)}60%{transform:translateY(4px)}}' +
        '</style><div class="mg-msg" id="cyMsg"></div><div class="cy-grid" id="cyGrid"></div><div class="row center"><button class="btn" id="cyWait">⏳ Wait a turn</button></div>';
      host.append(wrap);
      const msg = wrap.querySelector('#cyMsg'), gridEl = wrap.querySelector('#cyGrid');
      wrap.querySelector('#cyWait').onclick = () => step(pos.x, pos.y);
      const A = ctx.art, poU = A.url('greece_char_polyphemus'), poAlt = A.url('greece_char_polyphemus_alt'), aviU = A.url('greece_char_avi_idle');
      let poImg = null;
      if (poU) { poImg = new Image(); poImg.src = poU; poImg.alt = ''; poImg.className = 'side-char'; host.append(poImg); if (poAlt) A.img('greece_char_polyphemus_alt'); }

      function load() {
        lv = levels[li]; P = parse(lv); pos = { ...P.start }; t = 0;
        gridEl.style.gridTemplateColumns = 'repeat(' + P.W + ', 96px)';
        msg.textContent = 'Cave ' + (li + 1) + ' of 2: reach the boat ⛵. Red = where his hand lands on your next move. Sheep are always safe!';
        render();
      }
      function render(handOn) {
        gridEl.innerHTML = '';
        const next = new Set(pats(lv, P, t));
        for (let y = 0; y < P.H; y++) for (let x = 0; x < P.W; x++) {
          const ch = P.g[y][x], d = document.createElement('div');
          d.className = 'cy-cell' + (ch === '#' ? ' rock' : ch === 'S' ? ' sheep' : ch === 'E' ? ' exit' : '');
          const art = ch === '#' ? pic('greece_item_boulder') : ch === 'S' ? pic('greece_prop_sheep') : ch === 'E' ? pic('greece_boat_rowboat') || pic('greece_boat_hull_rowboat') : null;
          if (art) d.innerHTML = art; else d.textContent = ch === '#' ? '🪨' : ch === 'S' ? '🐑' : ch === 'E' ? '⛵' : '';
          if (next.has(x + ',' + y) && ch !== 'S') d.classList.add('warn');
          if (Math.abs(x - pos.x) + Math.abs(y - pos.y) === 1 && ch !== '#') { d.classList.add('reach'); d.onclick = () => step(x, y); }
          if (x === pos.x && y === pos.y) { const a = document.createElement('span'); a.className = 'avi'; if (aviU) a.innerHTML = '<img src="' + aviU + '" alt="">'; else a.textContent = '🧒'; d.append(a); }
          if (handOn && handOn.has(x + ',' + y)) { const h = document.createElement('span'); h.className = 'cy-hand'; const hu = ctx.art.url('greece_prop_hand'); if (hu) h.innerHTML = '<img src="' + hu + '" alt="">'; else h.textContent = '✋'; d.append(h); }
          gridEl.append(d);
        }
      }
      function step(x, y) {
        if (busy) return;
        busy = true; pos = { x, y }; ctx.sfx('step');
        if (x === P.exit.x && y === P.exit.y) {
          ctx.sfx('good'); render();
          li++;
          if (li < levels.length) { msg.textContent = 'Out! On to the next cave...'; setTimeout(() => { busy = false; alive && load(); }, 1200); }
          else { msg.textContent = 'You slipped past the Cyclops!'; setTimeout(() => { if (!alive) return; if (caught === 0) ctx.trophy('woolly_escape'); ctx.done({}); }, 1200); }
          return;
        }
        const now = new Set(pats(lv, P, t));
        render(now);
        setTimeout(() => {
          if (!alive) return;
          ctx.sfx('grunt');
          if (now.has(x + ',' + y) && P.g[y][x] !== 'S') {
            caught++; ctx.bonk('Caught! Back to the cave entrance.');
            if (poImg && poAlt) { poImg.src = poAlt; setTimeout(() => { if (poImg) poImg.src = poU; }, 1600); }
            setTimeout(() => { busy = false; pos = { ...P.start }; t = 0; alive && render(); }, 900);
            return;
          }
          t++; busy = false; render();
        }, 420);
      }
      ctx.setHint(() => {
        const path = solve(lv, P, pos, t);
        if (path && path.length) {
          const n = path[0];
          ctx.toast(n.x === pos.x && n.y === pos.y ? 'Best move: wait a turn.' : 'Best move: go ' + (n.x > pos.x ? 'right ▶' : n.x < pos.x ? 'left ◀' : n.y > pos.y ? 'down ▼' : 'up ▲') + '.');
        } else ctx.toast('Hide under a sheep 🐑 and watch the red squares.');
      });
      load();
      return () => { alive = false; };
    }
  };

  // Breadth-first search over (x, y, turn) for hints and the level test.
  function solve(lv, P, from, t0) {
    const period = 40, seen = new Set(), q = [{ x: from.x, y: from.y, t: t0, path: [] }];
    while (q.length) {
      const s = q.shift();
      if (s.x === P.exit.x && s.y === P.exit.y) return s.path;
      if (s.path.length > 60) continue;
      for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = s.x + dx, y = s.y + dy;
        if (x < 0 || y < 0 || x >= P.W || y >= P.H || P.g[y][x] === '#') continue;
        const done = x === P.exit.x && y === P.exit.y;
        if (!done && pats(lv, P, s.t).includes(x + ',' + y) && P.g[y][x] !== 'S') continue;
        const key = x + ',' + y + ',' + ((s.t + 1) % period);
        if (seen.has(key)) continue; seen.add(key);
        q.push({ x, y, t: s.t + 1, path: s.path.concat([{ x, y }]) });
      }
    }
    return null;
  }
  G.cyclopsData.solve = solve;
})();
