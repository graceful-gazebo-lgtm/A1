// Circe's potion lab (Aeaea). Part 1: a 3x3 logic grid (which fisherman drank which potion).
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
      // ----- Part 1 -----
      const grid = document.createElement('div'); grid.className = 'cg';
      const marks = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; // 0 blank, 1 ✗, 2 ✓
      grid.innerHTML = '<div class="mg-msg" style="font-size:20px">Who drank which potion? Each person drank just ONE. Tap a square once for ✗ (no), twice for ✓ (yes).</div><table><tr><th></th>' + P.pots.map((p) => '<th class="pot">' + (G.art.url('greece_potion_' + p.n) ? '<img src="' + G.art.url('greece_potion_' + p.n) + '" alt="' + p.n + '" style="height:62px;display:block;margin:auto"><small style="font-size:14px">' + p.n + '</small>' : p.e) + '</th>').join('') + '</tr>' +
        P.people.map((n, i) => '<tr><th>' + n + '</th>' + [0, 1, 2].map((j) => '<td class="cell" data-i="' + i + '" data-j="' + j + '"></td>').join('') + '</tr>').join('') + '</table>';
      const check = document.createElement('button'); check.className = 'btn primary'; check.textContent = 'Check my answer'; check.style.cssText = 'display:flex;margin:6px auto 0';
      grid.append(check);
      const clues = document.createElement('div'); clues.className = 'clues';
      clues.innerHTML = '<h3>The fishermen\'s oinks, translated:</h3><ul>' + P.clues.map((c) => '<li>' + c.text + '</li>').join('') + '<li>Each fisherman drank exactly one potion, and each potion was drunk by exactly one fisherman.</li></ul>';
      wrap.append(grid, clues);
      grid.querySelectorAll('td.cell').forEach((td) => td.addEventListener('click', () => {
        const i = +td.dataset.i, j = +td.dataset.j;
        marks[i][j] = (marks[i][j] + 1) % 3; ctx.sfx('tap');
        paint(i, j);
        if (marks[i][j] === 2) { // one ✓ per row and column: the rest of that row and column must be ✗
          for (let k = 0; k < 3; k++) { if (k !== j && marks[i][k] !== 1) { marks[i][k] = 1; paint(i, k); } if (k !== i && marks[k][j] !== 1) { marks[k][j] = 1; paint(k, j); } }
        }
      }));
      function paint(i, j) { const td = grid.querySelector('td[data-i="' + i + '"][data-j="' + j + '"]'); td.textContent = ['', '✗', '✓'][marks[i][j]]; td.style.color = marks[i][j] === 2 ? '#7fe0a0' : '#ff9a8a'; }
      check.onclick = () => {
        const ok = [0, 1, 2].every((i) => marks[i][P.sol[i]] === 2 && [0, 1, 2].filter((j) => marks[i][j] === 2).length === 1);
        if (ok) { ctx.sfx('good'); grid.querySelector('.mg-msg').textContent = 'Solved! The ' + P.pots[P.sol[P.pig]].n + ' potion turned ' + P.people[P.pig] + ' into a pig!'; setTimeout(() => alive && part2(), 1800); }
        else { wrongChecks++; ctx.sfx('bad'); grid.querySelector('.mg-msg').textContent = 'Not yet. Put one ✓ in each row, and check every clue.'; }
      };
      ctx.setHint(() => {
        // reveal one correct ✗ or ✓ the player hasn't marked
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
          const want = P.sol[i] === j ? 2 : 1;
          if (marks[i][j] !== want) {
            marks[i][j] = want; const td = grid.querySelector('td[data-i="' + i + '"][data-j="' + j + '"]');
            td.textContent = want === 2 ? '✓' : '✗'; td.style.color = want === 2 ? '#7fe0a0' : '#ff9a8a';
            ctx.toast(P.people[i] + (want === 2 ? ' DID drink ' : ' did NOT drink ') + 'the ' + P.pots[j].n + ' potion.'); return;
          }
        }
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
        cure.querySelectorAll('.vials .btn').forEach((b) => b.onclick = () => { if (poured.length > 40) return; poured.push(+b.dataset.v); ctx.note(+b.dataset.v === 100 ? 'C4' : +b.dataset.v === 10 ? 'G4' : 'C5'); render(); });
        cure.querySelector('#cuUndo').onclick = () => { poured.pop(); ctx.sfx('tap'); render(); };
        cure.querySelector('#cuPour').onclick = () => {
          const t = total();
          if (t === target) {
            ctx.sfx('good'); cure.querySelector('#cuMsg').textContent = 'POOF! ' + P.people[P.pig] + ' is a fisherman again!';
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
