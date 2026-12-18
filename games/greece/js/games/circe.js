// Circe's potion lab (Aeaea). Part 1: logic puzzle, drag each potion onto the fisherman who drank it.
// Part 2: pour the cure with vials of 100, 10 and 1 drops to hit an exact number (place value).
(function () {
  const NAMES = ['Nikos', 'Dimitra', 'Petros', 'Eleni', 'Yannis', 'Sofia'];
  const POTS = [{ n: 'red', e: '🔴' }, { n: 'blue', e: '🔵' }, { n: 'green', e: '🟢' }, { n: 'gold', e: '🟡' }, { n: 'purple', e: '🟣' }];
  const PERMS = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  // Make clues until exactly one permutation fits. Harder rounds prefer "not" clues.
  function makePuzzle(round) {
    const people = shuffle(NAMES).slice(0, 3), pots = shuffle(POTS).slice(0, 3);
    const sol = PERMS[rnd(0, 5)]; // person i drank pot sol[i]
    const clues = [];
    const fits = (p) => clues.every((cl) => cl.test(p));
    let guard = 0;
    while (PERMS.filter(fits).length > 1 && guard++ < 50) {
      const i = rnd(0, 2), j = rnd(0, 2);
      const pos = round === 1 ? Math.random() < 0.35 : round === 2 ? Math.random() < 0.15 : false;
      let cl;
      if (pos) {
        if (sol[i] !== j) continue;
        cl = { text: people[i] + ' drank the ' + pots[j].n + ' potion.', test: (p) => p[i] === j };
      } else if (round === 3 && Math.random() < 0.5) {
        const k = (i + 1) % 3; // "neither X nor Y drank Z"
        if (sol[i] === j || sol[k] === j) continue;
        cl = { text: 'Neither ' + people[i] + ' nor ' + people[k] + ' drank the ' + pots[j].n + ' potion.', test: (p) => p[i] !== j && p[k] !== j };
      } else {
        if (sol[i] === j) continue;
        cl = { text: people[i] + ' did not drink the ' + pots[j].n + ' potion.', test: (p) => p[i] !== j };
      }
      if (clues.some((x) => x.text === cl.text)) continue;
      const before = PERMS.filter(fits).length;
      clues.push(cl);
      if (PERMS.filter(fits).length === before) clues.pop(); // useless clue
    }
    if (PERMS.filter(fits).length !== 1) return makePuzzle(round);
    const pig = rnd(0, 2);
    return { people, pots, sol, clues, pig };
  }

  G.games.circe = {
    start(host, ctx) {
      const r = ctx.round;
      const P = makePuzzle(r);
      const wrap = document.createElement('div'); wrap.style.cssText = 'position:absolute;inset:0';
      wrap.innerHTML = '<style>' +
        '.cg{position:absolute;left:40px;top:30px;width:560px;background:rgba(20,24,43,.94);border:3px solid #7a4fa0;border-radius:18px;padding:18px}' +
        '.cg table{border-collapse:collapse;margin:10px auto}.cg td,.cg th{width:110px;height:84px;text-align:center;font:700 20px "Space Grotesk",sans-serif}' +
        '.cg th.pot{font-size:34px}.cg td.cell{border:3px solid #8a6ac8;background:#2a2346;font-size:46px;cursor:pointer}' +
        '.clues{position:absolute;right:40px;top:30px;width:500px;background:rgba(243,234,214,.96);color:#2a1a10;border-radius:18px;padding:20px 24px;font:400 22px/1.45 Literata,Georgia,serif}' +
        '.clues h3{font-size:22px;margin-bottom:6px}.clues li{margin:6px 0}' +
        '.cure{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px}' +
        '.cauldron{font-size:120px;position:relative}.drops{font:700 64px "Space Grotesk",sans-serif}' +
        '.vials{display:flex;gap:18px}.vials .btn{min-width:160px;min-height:90px;font-size:26px;flex-direction:column;gap:0}.vials .btn small{font-size:15px;font-weight:400}.vials .btn.jarbtn{min-height:170px;justify-content:flex-end;padding:8px 18px;background:rgba(40,30,60,.85)}.vials .btn.jarbtn img{filter:drop-shadow(0 4px 4px rgba(0,0,0,.5));transition:transform .15s}.vials .btn.jarbtn:active img{transform:rotate(-35deg) translateY(-8px)}' +
        '</style>';
      host.append(wrap);
      let alive = true, wrongChecks = 0;
      // ----- Part 1 ----- (Dec 17, Julian: drag each potion onto the fisherman who drank it)
      const grid = document.createElement('div'); grid.className = 'cg';
      const placed = [-1, -1, -1]; // placed[i] = pot index in fisherman i's box
      const potHtml = (j) => { const u = G.art.url('greece_potion_' + P.pots[j].n); return '<div class="potd" data-j="' + j + '">' + (u ? '<img src="' + u + '" alt="" draggable="false">' : '<span>' + P.pots[j].e + '</span>') + '<small>' + P.pots[j].n + '</small></div>'; };
      grid.innerHTML = '<style>.cg .shelf{display:flex;justify-content:center;gap:18px;min-height:118px;padding:6px;border-radius:14px;background:rgba(122,79,160,.25);margin:8px 0 12px}' +
        '.potd{width:96px;height:112px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none}.potd img{height:86px;pointer-events:none;filter:drop-shadow(0 4px 4px rgba(0,0,0,.5))}.potd span{font-size:60px}.potd small{font:700 15px "Space Grotesk",sans-serif;color:#e8dcff}' +
        '.potd.sel{outline:4px solid #ffd166;border-radius:12px}.potd.drag{position:fixed;z-index:50;pointer-events:none;transform:translate(-50%,-60%) scale(1.15)}' +
        '.fish{display:flex;align-items:center;gap:14px;margin:8px 0}.fish b{width:120px;text-align:right;font:700 22px "Space Grotesk",sans-serif}.slot{width:120px;height:118px;border:3px dashed #8a6ac8;border-radius:14px;background:#2a2346;display:flex;align-items:center;justify-content:center}.slot.hot{border-color:#ffd166;background:#3a2f5e}.slot .potd{height:110px}.fish i{font:400 17px Literata,Georgia,serif;color:#cfc3ea}</style>' +
        '<div class="mg-msg" style="font-size:20px">Drag each potion onto the fisherman who drank it.</div>' +
        '<div class="shelf" id="shelf"></div>' +
        P.people.map((n, i) => '<div class="fish"><b>' + n + '</b><div class="slot" data-i="' + i + '"></div><i>drank this one</i></div>').join('');
      const check = document.createElement('button'); check.className = 'btn primary'; check.textContent = 'Check my answer'; check.style.cssText = 'display:flex;margin:6px auto 0';
      grid.append(check);
      const clues = document.createElement('div'); clues.className = 'clues';
      clues.innerHTML = '<h3>The fishermen\'s oinks, translated:</h3><ul>' + P.clues.map((c) => '<li>' + c.text + '</li>').join('') + '<li>Each fisherman drank exactly one potion.</li></ul>';
      wrap.append(grid, clues);
      const shelf = grid.querySelector('#shelf'), slots = [...grid.querySelectorAll('.slot')];
      let sel = -1;
      function render() {
        shelf.innerHTML = [0, 1, 2].filter((j) => !placed.includes(j)).map(potHtml).join('');
        slots.forEach((sl, i) => { sl.innerHTML = placed[i] >= 0 ? potHtml(placed[i]) : ''; });
        grid.querySelectorAll('.potd').forEach((el) => { el.classList.toggle('sel', +el.dataset.j === sel); el.addEventListener('pointerdown', grab); });
      }
      function put(j, i) { // i = fisherman, or -1 for the shelf
        const from = placed.indexOf(j);
        if (i >= 0) { const there = placed[i]; placed[i] = j; if (from >= 0 && from !== i) placed[from] = there; }
        else if (from >= 0) placed[from] = -1;
        ctx.sfx('tap'); sel = -1; render();
      }
      function slotAt(x, y) { const el = document.elementFromPoint(x, y); const sl = el && el.closest('.slot'); return sl ? +sl.dataset.i : el && el.closest('#shelf') ? -1 : null; }
      function grab(e) {
        if (!alive) return;
        e.preventDefault();
        const j = +e.currentTarget.dataset.j, sx = e.clientX, sy = e.clientY;
        let ghost = null;
        const mv = (ev) => {
          if (!ghost && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 8) { ghost = document.createElement('div'); ghost.innerHTML = potHtml(j); ghost = ghost.firstChild; ghost.classList.add('drag'); document.body.append(ghost); }
          if (ghost) { ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px'; const t = slotAt(ev.clientX, ev.clientY); slots.forEach((sl, i) => sl.classList.toggle('hot', i === t)); }
        };
        const up = (ev) => {
          window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up);
          slots.forEach((sl) => sl.classList.remove('hot'));
          if (ghost) { ghost.remove(); const t = slotAt(ev.clientX, ev.clientY); if (t !== null) put(j, t); }
          else { sel = sel === j ? -1 : j; ctx.sfx('tap'); render(); } // tap to pick up, then tap a box
        };
        window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
      }
      slots.forEach((sl, i) => sl.addEventListener('click', () => { if (sel >= 0) put(sel, i); }));
      render();
      check.onclick = () => {
        if (placed.includes(-1)) { ctx.sfx('bad'); grid.querySelector('.mg-msg').textContent = 'Give every fisherman one potion first.'; return; }
        const ok = [0, 1, 2].every((i) => placed[i] === P.sol[i]);
        if (ok) { ctx.sfx('good'); grid.querySelector('.mg-msg').textContent = 'Solved! The ' + P.pots[P.sol[P.pig]].n + ' potion turned ' + P.people[P.pig] + ' into a pig!'; setTimeout(() => alive && part2(), 1800); }
        else {
          wrongChecks++; ctx.sfx('bad');
          const bad = P.clues.find((c) => !c.test(placed));
          grid.querySelector('.mg-msg').textContent = bad ? 'Not yet. This clue doesn\'t fit: "' + bad.text + '"' : 'Not yet. Check every clue again.';
        }
      };
      ctx.setHint(() => {
        // put one potion in its right place
        const i = [0, 1, 2].find((k) => placed[k] !== P.sol[k]);
        if (i === undefined) return;
        put(P.sol[i], i);
        ctx.toast(P.people[i] + ' drank the ' + P.pots[P.sol[i]].n + ' potion.');
      });
      // ----- Part 2 -----
      function part2() {
        wrap.querySelectorAll('.cg,.clues').forEach((e) => e.remove());
        const target = r === 1 ? rnd(23, 89) : r === 2 ? rnd(120, 480) : rnd(305, 975);
        const start = r === 3 ? rnd(1, Math.floor(target / 100) - 1) * 100 + rnd(1, 4) * 10 : 0;
        let poured = [];
        const cure = document.createElement('div'); cure.className = 'cure';
        cure.innerHTML = '<div class="mg-msg" id="cuMsg"></div><div class="cauldron">⚗️</div><div class="drops" id="cuDrops"></div>' +
          '<div class="vials">' + [[100, 'drops'], [10, 'drops'], [1, 'drop']].map(([v, w]) => { const u = G.art.url('greece_jar_' + v); return '<button class="btn' + (u ? ' jarbtn' : '') + '" data-v="' + v + '">' + (u ? '<img src="' + u + '" alt="" style="height:' + (v === 100 ? 110 : v === 10 ? 86 : 62) + 'px">' : '💧 ') + v + '<small>' + w + '</small></button>'; }).join('') + '</div>' +
          '<div class="row center"><button class="btn" id="cuUndo">↩ Undo</button><button class="btn primary" id="cuPour">Pour the cure!</button></div>';
        wrap.append(cure);
        const total = () => start + poured.reduce((a, b) => a + b, 0);
        const render = () => {
          cure.querySelector('#cuDrops').textContent = total() + ' drops';
          cure.querySelector('#cuMsg').innerHTML = (start ? 'Circe already poured <b>' + start + '</b> drops. ' : '') + 'The cure needs exactly <b>' + target + '</b> drops.';
        };
        cure.querySelectorAll('.vials .btn').forEach((b) => b.onclick = () => { if (poured.length > 40) return; poured.push(+b.dataset.v); ctx.sfx('potion'); ctx.note(+b.dataset.v === 100 ? 'C4' : +b.dataset.v === 10 ? 'G4' : 'C5'); render(); });
        cure.querySelector('#cuUndo').onclick = () => { poured.pop(); ctx.sfx('tap'); render(); };
        cure.querySelector('#cuPour').onclick = () => {
          const t = total();
          if (t === target) {
            ctx.sfx('poof'); cure.querySelector('#cuMsg').textContent = 'POOF! ' + P.people[P.pig] + ' is a fisherman again!';
            setTimeout(() => { if (!alive) return; if (wrongChecks === 0) ctx.trophy('potion_pro'); ctx.done({}); }, 1600);
          } else { ctx.sfx('bad'); cure.querySelector('#cuMsg').innerHTML = 'Bubble bubble... that\'s ' + t + ', but we need ' + target + '. ' + (t > target ? 'Too much! Undo some.' : 'A bit more.'); }
        };
        ctx.setHint(() => {
          const need = target - start;
          ctx.toast(need + ' = ' + Math.floor(need / 100) + ' hundreds, ' + Math.floor(need % 100 / 10) + ' tens and ' + need % 10 + ' ones.');
        });
        render();
      }
      return () => { alive = false; };
    }
  };
})();
