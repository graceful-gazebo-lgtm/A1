// Mirror shields (Gorgon's Isle): Medusa's stare travels in straight lines. Tap Athena's bronze shields
// to turn them (/ or \) and bounce the stare onto the great mirror, which sends it back at her.
// Gardens are generated from fixed seeds, so they are the same every time, and each is checked solvable.
(function () {
  const W = 7, H = 5, CELL = 100;
  function rng(seed) { return () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; }
  const DIRS = { R: [1, 0], L: [-1, 0], U: [0, -1], D: [0, 1] };
  const BOUNCE = { '/': { R: 'U', U: 'R', L: 'D', D: 'L' }, '\\': { R: 'D', D: 'R', L: 'U', U: 'L' } };

  // Trace the stare. Returns {cells:[[x,y],...], hit:bool}
  function trace(lvl, orient) {
    let x = -1, y = lvl.my, d = 'R';
    const cells = [[x, y]];
    for (let steps = 0; steps < 80; steps++) {
      x += DIRS[d][0]; y += DIRS[d][1];
      if (x < 0 || y < 0 || x >= W || y >= H) { cells.push([x, y]); return { cells, hit: false }; }
      cells.push([x, y]);
      const k = x + ',' + y;
      if (lvl.target === k) return { cells, hit: true };
      if (lvl.statues.has(k)) return { cells, hit: false };
      const mi = lvl.mirrors.indexOf(k);
      if (mi >= 0) d = BOUNCE[orient[mi]][d];
    }
    return { cells, hit: false };
  }
  function bounces(lvl, orient) { // shields the beam actually bounces off on a winning path
    const t = trace(lvl, orient); return t.cells.filter(([x, y]) => lvl.mirrors.includes(x + ',' + y)).length;
  }

  function make(seed, nMirrors, nStatues, minBounce) {
    for (let tries = 0; tries < 500; tries++) {
      const r = rng(seed + tries * 7919);
      const free = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) free.push(x + ',' + y);
      const take = () => free.splice(Math.floor(r() * free.length), 1)[0];
      const my = Math.floor(r() * H);
      const target = take();
      const mirrors = Array.from({ length: nMirrors }, take);
      const statues = new Set(Array.from({ length: nStatues }, take));
      const lvl = { my, target, mirrors, statues };
      // every orientation combo
      const sols = [];
      for (let m = 0; m < (1 << nMirrors); m++) {
        const o = mirrors.map((_, i) => ((m >> i) & 1 ? '\\' : '/'));
        if (trace(lvl, o).hit && bounces(lvl, o) >= minBounce) sols.push(o);
      }
      if (!sols.length) continue;
      // starting orientations: not solved, at least 2 turns from the nearest solution
      for (let k = 0; k < 40; k++) {
        const start = mirrors.map(() => (r() < 0.5 ? '/' : '\\'));
        const dist = Math.min(...sols.map((s) => s.filter((v, i) => v !== start[i]).length));
        if (dist >= 2 && !trace(lvl, start).hit) return Object.assign(lvl, { start, best: dist });
      }
    }
    throw new Error('no garden for seed ' + seed);
  }
  const SPECS = [[11, 3, 2, 1], [23, 4, 3, 2], [37, 5, 4, 2], [41, 5, 5, 3], [53, 6, 5, 3], [67, 7, 6, 4]];
  let LEVELS = null;
  const levels = () => (LEVELS = LEVELS || SPECS.map((s) => make(...s)));
  G.medusaData = { levels, trace };

  G.games.medusa = {
    start(host, ctx) {
      const set = [levels()[(ctx.round - 1) * 2], levels()[(ctx.round - 1) * 2 + 1]];
      let li = 0, lvl, orient, turns, alive = true, allBest = true;
      const wrap = document.createElement('div'); wrap.style.cssText = 'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px';
      const gTex = ctx.art.url('greece_tex_garden');
      wrap.innerHTML = '<style>' +
        '.md-board{position:relative;display:grid;grid-template-columns:100px repeat(7,' + CELL + 'px);gap:0;background:rgba(80,90,80,.9);border:5px solid #c8763a;border-radius:16px;overflow:hidden}' +
        '.md-c{width:' + CELL + 'px;height:' + CELL + 'px;display:flex;align-items:center;justify-content:center;font-size:56px;border:1px solid rgba(255,255,255,.08);position:relative}' +
        (gTex ? '.md-board{background:#3a2a20 url(' + gTex + ') center/cover}.md-c{border-color:rgba(0,0,0,.18)}.md-c img.pc{max-height:92px;max-width:92px;filter:drop-shadow(0 5px 4px rgba(0,0,0,.55))}.md-c.target{background:radial-gradient(circle,rgba(220,235,255,.65) 0,transparent 70%)}.md-c.mirror img.sh{height:100px;width:26px;object-fit:fill;border-radius:6px;transition:transform .25s cubic-bezier(.3,1.6,.5,1);filter:drop-shadow(0 0 8px #ffd166)}' : '') +
        '.md-c.mirror{cursor:pointer}.md-c.mirror i{display:block;width:12px;height:96px;border-radius:6px;background:linear-gradient(90deg,#f6d38a,#b07a2a);box-shadow:0 0 10px #ffd166;transition:transform .2s}' +
        '.md-c.target{background:radial-gradient(circle,#dfe8ff 0,#8aa0d8 60%,transparent 70%)}' +
        '.md-side{width:100px;height:' + CELL + 'px;display:flex;align-items:center;justify-content:center;font-size:62px}' +
        '.md-svg{position:absolute;left:0;top:0;pointer-events:none}' +
        '.md-side.eyes{position:relative;background:radial-gradient(circle at 40% 50%,rgba(140,255,140,.45),transparent 70%)}.md-side.eyes img{width:84px;height:84px;object-fit:cover;object-position:center 6%;border-radius:50%;border:3px solid #8aff8a}' +
        '.md-side.eyes b{position:absolute;right:-6px;top:50%;transform:translateY(-50%);font-size:40px;color:#8aff8a;text-shadow:0 0 10px #3a3,0 0 2px #000;animation:mdpoint 1s ease-in-out infinite}@keyframes mdpoint{50%{right:-14px}}' +
        '.md-prev{stroke-dasharray:12 12;animation:mdflow 0.8s linear infinite}@keyframes mdflow{to{stroke-dashoffset:-24}}' +
        '</style><div class="mg-msg" id="mdMsg"></div><div class="md-board" id="mdBoard"></div>' +
        '<div class="row center"><button class="btn primary" id="mdGaze">👁️ Medusa, look here!</button></div>';
      host.append(wrap);
      const board = wrap.querySelector('#mdBoard'), msg = wrap.querySelector('#mdMsg');
      wrap.querySelector('#mdGaze').onclick = () => fire();
      const mdFace = ctx.art.url('greece_char_medusa');
      const mdU = ctx.art.url('greece_char_medusa'), mdS = ctx.art.url('greece_char_medusa_stone');
      let mdImg = null;
      if (mdU) { mdImg = new Image(); mdImg.src = mdU; mdImg.alt = ''; mdImg.className = 'side-char'; host.append(mdImg); if (mdS) ctx.art.img('greece_char_medusa_stone'); }

      function load() {
        lvl = set[li]; orient = lvl.start.slice(); turns = 0;
        msg.textContent = 'Garden ' + (li + 1) + ' of 2: Medusa stares along the green arrow. Tap shields to turn them and bounce her stare into the round mirror!';
        render();
      }
      function render(path) {
        board.innerHTML = '';
        for (let y = 0; y < H; y++) {
          const side = document.createElement('div'); side.className = 'md-side'; if (y === lvl.my) { side.classList.add('eyes'); side.innerHTML = (mdFace ? '<img src="' + mdFace + '" alt="">' : '🐍') + '<b>➜</b>'; } board.append(side);
          for (let x = 0; x < W; x++) {
            const k = x + ',' + y, d = document.createElement('div'); d.className = 'md-c';
            const mi = lvl.mirrors.indexOf(k);
            if (k === lvl.target) { d.classList.add('target'); const u = ctx.art.url('greece_prop_mirror'); if (u) d.innerHTML = '<img class="pc" src="' + u + '" alt="">'; else d.textContent = '🪞'; }
            else if (lvl.statues.has(k)) { const u = ctx.art.url('greece_prop_statue' + ((x + y) % 2 + 1)); if (u) d.innerHTML = '<img class="pc" src="' + u + '" alt="">'; else d.textContent = ['🗿', '🏛️', '🗿'][(x + y) % 3]; }
            else if (mi >= 0) {
              d.classList.add('mirror'); const pu = ctx.art.url('greece_prop_panel'); const i = pu ? Object.assign(new Image(), { src: pu, className: 'sh', alt: '' }) : document.createElement('i'); i.style.transform = 'rotate(' + (orient[mi] === '/' ? 45 : -45) + 'deg)'; d.append(i);
              d.onclick = () => { orient[mi] = orient[mi] === '/' ? '\\' : '/'; turns++; ctx.sfx('tap'); render(); };
            }
            board.append(d);
          }
        }
        if (!path) { // always show where her stare goes first, up to the first shield and which way that shield sends it
          const t = trace(lvl, orient).cells;
          let end = t.findIndex(([x, y], k) => k > 0 && (lvl.mirrors.includes(x + ',' + y) || lvl.statues.has(x + ',' + y) || lvl.target === x + ',' + y));
          if (end < 0) end = t.length - 1; else if (lvl.mirrors.includes(t[end].join(','))) end = Math.min(t.length - 1, end + 1);
          const seg = t.slice(0, end + 1).map(([x, y], k) => [k === 0 ? 70 : 100 + x * CELL + CELL / 2, y * CELL + CELL / 2]);
          const last = seg[seg.length - 1], prev = seg[seg.length - 2] || last;
          if (end === t.length - 1 && t.length > 1 && lvl.mirrors.includes((t[end - 1] || []).join(','))) { last[0] = (last[0] + prev[0]) / 2; last[1] = (last[1] + prev[1]) / 2; }
          board.insertAdjacentHTML('beforeend', '<svg class="md-svg" width="' + (100 + W * CELL) + '" height="' + (H * CELL) + '"><defs><marker id="mdArrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="#8aff8a"/></marker></defs>' +
            '<polyline class="md-prev" points="' + seg.map((p) => p.join(',')).join(' ') + '" fill="none" stroke="#8aff8a" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" opacity=".7" marker-end="url(#mdArrow)"/></svg>');
        }
        if (path) {
          const pts = path.map(([x, y]) => (100 + x * CELL + CELL / 2) + ',' + (y * CELL + CELL / 2)).join(' ');
          board.insertAdjacentHTML('beforeend', '<svg class="md-svg" width="' + (100 + W * CELL) + '" height="' + (H * CELL) + '"><polyline points="' + pts + '" fill="none" stroke="#8aff8a" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/></svg>');
        }
      }
      function fire() {
        const t = trace(lvl, orient);
        ctx.sfx('hiss'); render(t.cells);
        if (t.hit) {
          msg.textContent = 'The stare bounces off the great mirror, right back at Medusa!';
          if (mdImg && mdS) { mdImg.src = mdS; setTimeout(() => { if (mdImg && li < set.length) mdImg.src = mdU; }, 1500); }
          if (turns <= lvl.best) ctx.trophy('mirror_master'); else allBest = false;
          setTimeout(() => {
            if (!alive) return;
            ctx.sfx('stone'); li++;
            if (li < set.length) load(); else ctx.done({ perfect: allBest });
          }, 1500);
        } else {
          msg.textContent = 'The stare missed the mirror. Turn some shields and try again!';
          ctx.sfx('bad');
        }
      }
      ctx.setHint(() => {
        // find a solution nearest to current orientation and flip one wrong shield
        let best = null;
        for (let m = 0; m < (1 << lvl.mirrors.length); m++) {
          const o = lvl.mirrors.map((_, i) => ((m >> i) & 1 ? '\\' : '/'));
          if (!trace(lvl, o).hit) continue;
          const d = o.filter((v, i) => v !== orient[i]).length;
          if (!best || d < best.d) best = { o, d };
        }
        const i = best.o.findIndex((v, k) => v !== orient[k]);
        if (i < 0) { ctx.toast('It\'s ready! Make Medusa look.'); return; }
        const [x, y] = lvl.mirrors[i].split(',').map(Number);
        ctx.toast('Try turning the shield in column ' + (x + 1) + ', row ' + (y + 1) + '.');
      });
      load();
      return () => { alive = false; };
    }
  };
})();
