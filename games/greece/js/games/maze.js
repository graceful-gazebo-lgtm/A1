// The Labyrinth (Crete): top-down maze. Arrow buttons (or tapping a neighbouring square) move Avi.
// Ariadne's thread trails behind him. The Minotaur patrols a fixed route, taking one step every
// sp.step of Avi's moves (turn-based, no clock; the hourglass lets Avi wait a turn); if he has a clear straight
// view of Avi within 4 squares, Avi is bonked back to the entrance. Mazes come from fixed seeds.
(function () {
  function rng(seed) { return () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; }
  const SPEC = { 1: { w: 11, h: 7, seed: 101, step: 3 }, 2: { w: 13, h: 9, seed: 202, step: 2 }, 3: { w: 15, h: 9, seed: 303, step: 2 } };

  function build(w, h, seed) {
    const r = rng(seed);
    // walls[y][x] = {n,e,s,w} true = wall
    const cells = Array.from({ length: h }, () => Array.from({ length: w }, () => ({ n: 1, e: 1, s: 1, w: 1, v: 0 })));
    const stack = [[0, 0]]; cells[0][0].v = 1;
    const D = [['n', 0, -1, 's'], ['e', 1, 0, 'w'], ['s', 0, 1, 'n'], ['w', -1, 0, 'e']];
    while (stack.length) {
      const [x, y] = stack[stack.length - 1];
      const opts = D.filter(([, dx, dy]) => { const nx = x + dx, ny = y + dy; return nx >= 0 && ny >= 0 && nx < w && ny < h && !cells[ny][nx].v; });
      if (!opts.length) { stack.pop(); continue; }
      const [k, dx, dy, back] = opts[Math.floor(r() * opts.length)];
      cells[y][x][k] = 0; cells[y + dy][x + dx][back] = 0; cells[y + dy][x + dx].v = 1; stack.push([x + dx, y + dy]);
    }
    // braid: knock out walls in some dead ends so there are loops to dodge around
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = cells[y][x], walls = D.filter(([k]) => c[k]);
      if (walls.length === 3 && r() < 0.6) {
        const opts = walls.filter(([, dx, dy]) => { const nx = x + dx, ny = y + dy; return nx >= 0 && ny >= 0 && nx < w && ny < h; });
        if (opts.length) { const [k, dx, dy, back] = opts[Math.floor(r() * opts.length)]; c[k] = 0; cells[y + dy][x + dx][back] = 0; }
      }
    }
    return cells;
  }
  function open(cells, x, y, dx, dy) {
    const c = cells[y][x];
    if (dx === 1) return !c.e; if (dx === -1) return !c.w; if (dy === 1) return !c.s; if (dy === -1) return !c.n; return false;
  }
  function path(cells, a, b) { // BFS path of cells from a to b
    const w = cells[0].length, h = cells.length, prev = {}, q = [a], key = (p) => p[0] + ',' + p[1];
    prev[key(a)] = null;
    while (q.length) {
      const p = q.shift(); if (p[0] === b[0] && p[1] === b[1]) break;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = p[0] + dx, ny = p[1] + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h || !open(cells, p[0], p[1], dx, dy) || key([nx, ny]) in prev) continue;
        prev[key([nx, ny])] = p; q.push([nx, ny]);
      }
    }
    const out = []; let p = b; while (p) { out.unshift(p); p = prev[key(p)]; } return out;
  }
  function sees(cells, m, a) { // straight clear line within 4 squares
    if (m[0] !== a[0] && m[1] !== a[1]) return false;
    const dist = Math.abs(m[0] - a[0]) + Math.abs(m[1] - a[1]); if (dist > 4) return false;
    const dx = Math.sign(a[0] - m[0]), dy = Math.sign(a[1] - m[1]);
    let x = m[0], y = m[1];
    while (x !== a[0] || y !== a[1]) { if (!open(cells, x, y, dx, dy)) return false; x += dx; y += dy; }
    return true;
  }
  G.mazeData = { build, path, SPEC };

  G.games.maze = {
    start(host, ctx) {
      const sp = SPEC[ctx.round], cells = build(sp.w, sp.h, sp.seed), W = sp.w, H = sp.h;
      const CS = Math.floor(Math.min(820 / W, 620 / H));
      const start = [0, 0], exit = [W - 1, H - 1];
      // Patrol: back and forth between two far-apart squares in the middle of the maze
      const pa = [Math.floor(W / 2), 0], pb = [Math.floor(W / 2), H - 1];
      const route = path(cells, pa, pb); const loop = route.concat(route.slice(1, -1).reverse());
      let moves = 0, me = start.slice(), thread = [start.slice()], mi = 0, seen = 0, alive = true, timer = 0, last = performance.now(), raf = 0;
      const wrap = document.createElement('div'); wrap.style.cssText = 'position:absolute;inset:0';
      let wallPat = null;
      const cv = document.createElement('canvas'); const cw = W * CS + 8, ch = H * CS + 8;
      cv.width = cw * 2; cv.height = ch * 2; cv.style.cssText = 'position:absolute;left:30px;top:50%;transform:translateY(-50%);width:' + cw + 'px;height:' + ch + 'px;touch-action:none;border-radius:12px';
      const pad = document.createElement('div');
      pad.innerHTML = '<style>.dpad{position:absolute;right:40px;top:50%;transform:translateY(-50%);display:grid;grid-template-columns:repeat(3,96px);grid-template-rows:repeat(3,96px);gap:8px}.dpad .btn{min-height:96px;padding:0;font-size:40px;border-radius:24px}</style>' +
        '<div class="dpad"><span></span><button class="btn" data-d="0,-1">▲</button><span></span><button class="btn" data-d="-1,0">◀</button><button class="btn" id="mzWait" style="font-size:34px" title="Wait">⏳</button><button class="btn" data-d="1,0">▶</button><span></span><button class="btn" data-d="0,1">▼</button><span></span></div>';
      const msg = document.createElement('div'); msg.className = 'mg-msg'; msg.style.cssText = 'position:absolute;right:30px;top:24px;width:330px;font-size:20px';
      const baseMsg = 'Find the exit 🚪. The Minotaur takes a step every ' + sp.step + ' of your moves. Stay off his red squares! ⏳ = wait a turn.';
      const tell = () => { if (alive === true) msg.textContent = baseMsg + '  (He moves in ' + (sp.step - moves) + ')'; };
      wrap.append(cv, pad, msg); host.append(wrap);
      const c = cv.getContext('2d'); c.scale(2, 2);

      function move(dx, dy) {
        if (!open(cells, me[0], me[1], dx, dy)) { ctx.sfx('wall'); return; }
        me = [me[0] + dx, me[1] + dy]; ctx.sfx('step');
        const prev = thread[thread.length - 2];
        if (prev && prev[0] === me[0] && prev[1] === me[1]) thread.pop(); else thread.push(me.slice()); // re-wind thread when backtracking
        check(); turn();
        if (me[0] === exit[0] && me[1] === exit[1]) {
          alive = 'won'; ctx.sfx('good'); msg.textContent = 'You found the way out!';
          setTimeout(() => { if (!alive) return; if (seen === 0) ctx.trophy('thread_runner'); ctx.done({ perfect: seen === 0 }); }, 1200);
        }
      }
      function turn() { // after each of Avi's moves (or a wait), the Minotaur may take a step
        if (alive !== true) return;
        moves++; if (moves >= sp.step) { moves = 0; mi = (mi + 1) % loop.length; check(); }
        tell();
      }
      function check() {
        if (alive !== true) return;
        if (sees(cells, loop[mi], me) || (loop[mi][0] === me[0] && loop[mi][1] === me[1])) {
          seen++; ctx.sfx('moo'); ctx.bonk('MOOO-RRR! He saw you! Back to the entrance.');
          me = start.slice(); thread = [start.slice()]; moves = 0;
        }
      }
      pad.querySelector('#mzWait').addEventListener('pointerdown', () => { if (alive !== true) return; ctx.sfx('tap'); turn(); });
      tell();
      pad.querySelectorAll('[data-d]').forEach((b) => b.addEventListener('pointerdown', () => { if (alive !== true) return; const [dx, dy] = b.dataset.d.split(',').map(Number); move(dx, dy); }));
      cv.addEventListener('pointerdown', (e) => {
        if (alive !== true) return;
        const r = cv.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * cw / CS), y = Math.floor((e.clientY - r.top) / r.height * ch / CS);
        const dx = x - me[0], dy = y - me[1];
        if (Math.abs(dx) + Math.abs(dy) === 1) move(dx, dy);
      });
      function draw() {
        c.fillStyle = '#c9a46a'; c.fillRect(0, 0, cw, ch);
        c.save(); c.translate(4, 4);
        c.fillStyle = '#e8d6b0'; c.fillRect(0, 0, W * CS, H * CS);
        const fl = ctx.art.img('greece_tex_labyrinth'); if (ctx.art.ready(fl)) { const sc = Math.max(W * CS / fl.naturalWidth, H * CS / fl.naturalHeight); c.globalAlpha = 0.9; c.drawImage(fl, 0, 0, fl.naturalWidth * sc, fl.naturalHeight * sc); c.globalAlpha = 1; }
        // thread
        c.strokeStyle = '#d0304a'; c.lineWidth = 5; c.lineJoin = 'round'; c.beginPath();
        thread.forEach(([x, y], i) => { const px = x * CS + CS / 2, py = y * CS + CS / 2; i ? c.lineTo(px, py) : c.moveTo(px, py); }); c.stroke();
        // walls
        const wl = ctx.art.img('greece_tex_wall'); if (ctx.art.ready(wl) && !wallPat) { wallPat = c.createPattern(wl, 'repeat'); if (wallPat.setTransform && window.DOMMatrix) wallPat.setTransform(new DOMMatrix().scale(0.25)); }
        c.strokeStyle = wallPat || '#5a3a1a'; c.lineWidth = wallPat ? Math.max(8, CS * 0.2) : 6; c.lineCap = 'round'; c.beginPath();
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          const k = cells[y][x], X = x * CS, Y = y * CS;
          if (k.n) { c.moveTo(X, Y); c.lineTo(X + CS, Y); } if (k.w) { c.moveTo(X, Y); c.lineTo(X, Y + CS); }
          if (y === H - 1 && k.s) { c.moveTo(X, Y + CS); c.lineTo(X + CS, Y + CS); } if (x === W - 1 && k.e) { c.moveTo(X + CS, Y); c.lineTo(X + CS, Y + CS); }
        }
        c.stroke();
        c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = Math.floor(CS * 0.7) + 'px sans-serif';
        const ar = ctx.art.img('greece_prop_arch'); if (ctx.art.ready(ar)) c.drawImage(ar, exit[0] * CS + CS * 0.06, exit[1] * CS + CS * 0.06, CS * 0.88, CS * 0.88); else c.fillText('🚪', exit[0] * CS + CS / 2, exit[1] * CS + CS / 2);
        // Minotaur view cone (squares he can see)
        const m = loop[mi];
        c.fillStyle = 'rgba(255,80,40,.18)';
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          let x = m[0], y = m[1];
          for (let s = 0; s < 4 && open(cells, x, y, dx, dy); s++) { x += dx; y += dy; c.fillRect(x * CS + 3, y * CS + 3, CS - 6, CS - 6); }
        }
        c.fillStyle = '#000';
        const sprite = (im, cx, cy, emo) => {
          if (ctx.art.ready(im)) { const h = CS * 0.92, w = Math.min(CS * 0.95, h * im.naturalWidth / im.naturalHeight), hh = w * im.naturalHeight / im.naturalWidth; c.drawImage(im, cx * CS + (CS - w) / 2, cy * CS + CS - hh - 2, w, hh); }
          else c.fillText(emo, cx * CS + CS / 2, cy * CS + CS / 2);
        };
        sprite(ctx.art.img('greece_char_minotaur'), m[0], m[1], '🐂');
        sprite(ctx.art.img('greece_char_avi_idle'), me[0], me[1], '🧒');
        c.restore(); c.textBaseline = 'alphabetic';
      }
      function frame(now) {
        if (!alive) return;
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        const ts = ctx.timeScale === 0 ? 0.5 : ctx.timeScale;
                draw(); raf = requestAnimationFrame(frame);
      }
      ctx.setHint(() => {
        const p = path(cells, me, exit); if (p.length < 2) return;
        const [nx, ny] = p[1];
        ctx.toast('The thread tugs ' + (nx > me[0] ? 'right ▶' : nx < me[0] ? 'left ◀' : ny > me[1] ? 'down ▼' : 'up ▲') + '. Watch the red squares: that\'s where the Minotaur can see.');
      });
      raf = requestAnimationFrame(frame);
      return () => { alive = false; cancelAnimationFrame(raf); };
    }
  };
})();
