// The Feast of Olympus: real puzzles, no timer.
// Rounds 1-2: each god's order is 2-3 clues (totals, "twice as many", "3 fewer than"...). Avi builds the plate with + and - buttons.
// Round 3: seat four gods along the feast table so every seating clue is true (a small logic puzzle).
(function () {
  const FOODS = [
    { id: 'olives', e: '🫒', one: 'olive', many: 'olives' }, { id: 'grapes', e: '🍇', one: 'bunch of grapes', many: 'bunches of grapes' },
    { id: 'bread', e: '🍞', one: 'loaf of bread', many: 'loaves of bread' }, { id: 'cheese', e: '🧀', one: 'piece of cheese', many: 'pieces of cheese' },
    { id: 'honeycakes', e: '🥮', one: 'honey cake', many: 'honey cakes' }, { id: 'pomegranate', e: '🍎', one: 'pomegranate', many: 'pomegranates' },
    { id: 'figs', e: '🟣', one: 'fig', many: 'figs' }, { id: 'ambrosia', e: '🍮', one: 'bowl of ambrosia', many: 'bowls of ambrosia' }
  ];
  const GODS = [
    { id: 'zeus', name: 'Zeus', e: '⚡' }, { id: 'hera', name: 'Hera', e: '🦚' }, { id: 'poseidon', name: 'Poseidon', e: '🔱' },
    { id: 'athena', name: 'Athena', e: '🦉' }, { id: 'apollo', name: 'Apollo', e: '☀️' }, { id: 'artemis', name: 'Artemis', e: '🏹' },
    { id: 'dionysus', name: 'Dionysus', e: '🍇' }, { id: 'hermes', name: 'Hermes', e: '👟' }, { id: 'demeter', name: 'Demeter', e: '🌾' }
  ];
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = (a) => a[rnd(0, a.length - 1)];
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const nm = (f, n) => (n === 1 ? f.one : f.many);
  const WORD = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

  // ---------- plate orders ----------
  // Relations between two foods that are true for the chosen numbers. Each returns {text, test(v)}.
  function relations(A, B, a, b, iA, iB) {
    const out = [];
    if (a === 2 * b && b > 0) out.push({ text: 'twice as many ' + A.many + ' as ' + B.many, test: (v) => v[iA] === 2 * v[iB] });
    if (b === 2 * a && a > 0) out.push({ text: 'half as many ' + A.many + ' as ' + B.many, test: (v) => 2 * v[iA] === v[iB] });
    if (a > b) out.push({ text: (a - b) + ' more ' + nm(A, a - b) + ' than ' + B.many, test: (v) => v[iA] - v[iB] === a - b });
    if (a < b) out.push({ text: (b - a) + ' fewer ' + nm(A, b - a) + ' than ' + B.many, test: (v) => v[iB] - v[iA] === b - a });
    if (a === b) out.push({ text: 'the same number of ' + A.many + ' and ' + B.many, test: (v) => v[iA] === v[iB] });
    if (a === 3 * b && b > 0) out.push({ text: 'three times as many ' + A.many + ' as ' + B.many, test: (v) => v[iA] === 3 * v[iB] });
    return out;
  }
  function plateOrder(r) {
    const k = r === 1 ? 2 : 3;
    for (let tries = 0; tries < 400; tries++) {
      const foods = shuffle(FOODS).slice(0, k);
      const vals = foods.map(() => rnd(1, r === 1 ? 7 : 8));
      const total = vals.reduce((x, y) => x + y, 0);
      if (total > (r === 1 ? 12 : 18)) continue;
      const clues = [];
      // one total or one exact count, plus relations between foods
      if (Math.random() < 0.75) clues.push({ text: total + ' things on the plate in all.', test: (v) => v.reduce((x, y) => x + y, 0) === total });
      else { const i = rnd(0, k - 1); clues.push({ text: 'Exactly ' + WORD[vals[i]] + ' ' + nm(foods[i], vals[i]) + '.', test: (v) => v[i] === vals[i] }); }
      const pairs = k === 2 ? [[0, 1]] : shuffle([[0, 1], [1, 2], [0, 2]]).slice(0, 2);
      let ok = true;
      for (const [i, j] of pairs) {
        const [x, y] = Math.random() < 0.5 ? [i, j] : [j, i];
        const rel = relations(foods[x], foods[y], vals[x], vals[y], x, y);
        if (!rel.length) { ok = false; break; }
        const c = pick(rel); clues.push({ text: c.text[0].toUpperCase() + c.text.slice(1) + '.', test: c.test });
      }
      if (!ok) continue;
      // must have exactly one answer with 0..12 of each food
      let count = 0; const v = foods.map(() => 0);
      const rec = (i) => { if (count > 1) return; if (i === k) { if (clues.every((c) => c.test(v))) count++; return; } for (let n = 0; n <= 12; n++) { v[i] = n; rec(i + 1); } };
      rec(0);
      if (count !== 1) continue;
      return { foods, vals, clues };
    }
    return plateOrder(r);
  }

  // ---------- seating puzzle ----------
  // Four seats in a row, each with a dish already set out. Clues are generated until only one seating works.
  function seatingPuzzle() {
    const pool = GODS.filter((g) => G.art.url('greece_char_' + g.id));
    const gods = shuffle(pool.length >= 4 ? pool : GODS).slice(0, 4);
    const dishes = shuffle(FOODS).slice(0, 4);
    const sol = shuffle([0, 1, 2, 3]); // sol[g] = seat of god g
    const perms = []; const p = (a, used) => { if (a.length === 4) { perms.push(a.slice()); return; } for (let i = 0; i < 4; i++) if (!used[i]) { used[i] = 1; a.push(i); p(a, used); a.pop(); used[i] = 0; } }; p([], []);
    const N = (g) => gods[g].name, D = (s) => 'the ' + dishes[s].many;
    function makeClue() {
      const g = rnd(0, 3), h = (g + rnd(1, 3)) % 4, sg = sol[g], sh = sol[h];
      const t = rnd(0, 6);
      if (t === 0) { const s = pick([0, 1, 2, 3].filter((x) => Math.abs(x - sg) > 1)); if (s === undefined) return null; return { text: N(g) + ' will NOT sit next to ' + D(s) + '.', test: (q) => Math.abs(q[g] - s) > 1 }; }
      if (t === 1) { if (Math.abs(sg - sh) !== 1) return null; return { text: N(g) + ' sits right next to ' + N(h) + '.', test: (q) => Math.abs(q[g] - q[h]) === 1 }; }
      if (t === 2) { if (Math.abs(sg - sh) === 1) return null; return { text: N(g) + ' and ' + N(h) + ' are NOT next to each other.', test: (q) => Math.abs(q[g] - q[h]) !== 1 }; }
      if (t === 3) { if (sg > sh) return null; return { text: N(g) + ' sits somewhere to the left of ' + N(h) + '.', test: (q) => q[g] < q[h] }; }
      if (t === 4) { const end = sg === 0 || sg === 3; return { text: N(g) + (end ? ' sits at one end of the table.' : ' does NOT sit at an end.'), test: (q) => ((q[g] === 0 || q[g] === 3) === end) }; }
      if (t === 5) { const s = pick([0, 1, 2, 3].filter((x) => x !== sg)); return { text: N(g) + ' does not want ' + D(s) + '.', test: (q) => q[g] !== s }; }
      if (t === 6) { const s = sg; if (Math.abs(s - sh) !== 1) return null; return { text: N(h) + ' sits next to ' + D(s) + ', but does not get them.', test: (q) => Math.abs(q[h] - s) === 1 && q[h] !== s }; }
      return null;
    }
    for (let tries = 0; tries < 200; tries++) {
      const clues = []; let left = perms.slice(), guard = 0;
      while (left.length > 1 && guard++ < 60) {
        const c = makeClue(); if (!c) continue;
        if (clues.some((x) => x.text === c.text)) continue;
        const next = left.filter((q) => c.test(q));
        if (next.length === left.length) continue; // adds nothing
        clues.push(c); left = next;
      }
      if (left.length === 1 && clues.length >= 3 && clues.length <= 5) return { gods, dishes, sol, clues };
    }
    return seatingPuzzle();
  }

  // ---------- game ----------
  G.feastData = { plateOrder, seatingPuzzle };
  G.games.feast = {
    start(host, ctx) {
      const r = ctx.round, A = ctx.art;
      let alive = true, i = 0, mistakes = 0, timers = [];
      const later = (fn, ms) => timers.push(setTimeout(() => alive && fn(), ms));
      const wrap = document.createElement('div'); wrap.className = 'mg-center fe';
      wrap.innerHTML = '<style>' +
        '.fe .fe-top{display:flex;align-items:center;gap:18px}.fe .face{width:120px;height:120px;border-radius:50%;background:radial-gradient(circle,#fff3c8,#e0a526);display:flex;align-items:center;justify-content:center;border:5px solid #fff;overflow:hidden;font-size:70px;flex:none}' +
        '.fe .face img{width:120px;height:120px;object-fit:cover;object-position:center 8%}' +
        '.fe .scroll{width:760px;background:#fffaf0;color:#2a1a10;border-radius:18px;padding:16px 24px;font:400 25px/1.4 Literata,Georgia,serif;border:3px solid #c8763a}.fe .scroll b{font-family:"Space Grotesk",sans-serif}.fe .scroll ul{margin:6px 0 0;padding-left:26px}.fe .scroll li.bad{color:#c0392b;text-decoration:underline wavy}' +
        '.fe .plate{display:flex;gap:16px}.fe .item{width:200px;background:rgba(255,250,240,.95);border-radius:20px;border:3px solid #c8763a;padding:10px;display:flex;flex-direction:column;align-items:center;color:#2a1a10}' +
        '.fe .item img{width:150px;height:96px;object-fit:contain}.fe .item .e{font-size:64px;height:96px}.fe .item span{font:600 17px Inter,sans-serif;text-align:center;min-height:42px}' +
        '.fe .step{display:flex;align-items:center;gap:10px}.fe .step button{width:60px;height:60px;border-radius:50%;border:3px solid #c8763a;background:#fff3c8;font:700 32px "Space Grotesk",sans-serif;color:#6a3a10;cursor:pointer}.fe .step b{font:700 40px "Space Grotesk",sans-serif;min-width:52px;text-align:center}' +
        '.fe .table{display:flex;gap:14px}.fe .seat{width:200px;min-height:196px;border-radius:20px;background:rgba(255,250,240,.95);border:3px dashed #c8763a;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding:8px;cursor:pointer;color:#2a1a10}' +
        '.fe .seat.pick{border-style:solid;box-shadow:0 0 0 5px #ffd166}.fe .seat img.d{width:110px;height:58px;object-fit:contain}.fe .seat .d.e{font-size:50px}.fe .seat small{font:600 15px Inter,sans-serif}.fe .seat .who{height:112px;display:flex;align-items:flex-end}' +
        '.fe .chip{width:108px;height:110px;border-radius:18px;border:3px solid #fff;background:rgba(20,24,43,.85);display:flex;flex-direction:column;align-items:center;justify-content:flex-end;cursor:pointer;color:#fff;font:700 17px "Space Grotesk",sans-serif;padding:4px}.fe .chip img{height:80px;object-fit:contain}.fe .chip .e{font-size:54px}.fe .chip.sel{box-shadow:0 0 0 5px #ffd166}' +
        '.fe .seat .chip{border-color:#c8763a}.fe .chips{display:flex;gap:12px;min-height:110px}.fe.seating{gap:10px}.fe.seating .scroll{font-size:21px;padding:10px 20px}.fe.seating .face{width:90px;height:90px}.fe.seating .face img{width:90px;height:90px}' +
        '</style><div class="mg-msg" id="feMsg"></div><div class="fe-top"><div class="face" id="feFace"></div><div class="scroll" id="feSay"></div></div>' +
        '<div id="feBody"></div><div class="row center"><button class="btn primary" id="feGo"></button></div>';
      host.append(wrap);
      const $ = (id) => wrap.querySelector('#' + id);
      const face = (g) => { const u = A.url('greece_char_' + g.id); return u ? '<img src="' + u + '" alt="">' : '<span class="e">' + g.e + '</span>'; };
      const foodPic = (f, cls) => { const u = A.url('greece_food_' + f.id); return u ? '<img class="' + (cls || '') + '" src="' + u + '" alt="">' : '<div class="' + (cls || '') + ' e">' + f.e + '</div>'; };
      let hintFn = null;
      ctx.setHint(() => hintFn && hintFn());

      // ----- rounds 1 and 2: build the plate -----
      const orders = r === 3 ? 2 : 3, gods = shuffle(GODS);
      function plate() {
        const o = plateOrder(r), g = gods[i % gods.length], v = o.foods.map(() => 0);
        $('feMsg').textContent = 'Order ' + (i + 1) + ' of ' + orders + ': ' + g.name;
        $('feFace').innerHTML = face(g);
        const say = () => { $('feSay').innerHTML = '<b>' + g.name + ' wants:</b><ul>' + o.clues.map((c, k) => '<li data-k="' + k + '">' + c.text + '</li>').join('') + '</ul>'; };
        say();
        const body = $('feBody'); body.className = 'plate'; body.innerHTML = '';
        o.foods.forEach((f, k) => {
          const d = document.createElement('div'); d.className = 'item';
          d.innerHTML = foodPic(f) + '<span>' + f.many + '</span><div class="step"><button>−</button><b>0</b><button>+</button></div>';
          const [minus, plus] = d.querySelectorAll('button'), num = d.querySelector('b');
          minus.onclick = () => { if (v[k] > 0) { v[k]--; num.textContent = v[k]; ctx.sfx('tap'); } };
          plus.onclick = () => { if (v[k] < 12) { v[k]++; num.textContent = v[k]; ctx.sfx('tap'); } };
          body.append(d);
        });
        $('feGo').textContent = 'Serve the plate!';
        $('feGo').onclick = () => {
          const bad = o.clues.map((c, k) => (c.test(v) ? -1 : k)).filter((k) => k >= 0);
          say();
          if (!bad.length) {
            ctx.sfx('feast_ok'); $('feMsg').textContent = pick(['Delicious!', 'Perfect!', 'Exactly right!', 'A feast fit for a god!']);
            i++; $('feGo').onclick = null;
            later(() => (i < orders ? plate() : r === 3 ? seating() : ctx.done({ perfect: mistakes === 0 })), 1200);
          } else {
            mistakes++; ctx.sfx('bad');
            bad.forEach((k) => wrap.querySelector('#feSay li[data-k="' + k + '"]').classList.add('bad'));
            $('feMsg').textContent = 'Not quite! The wavy clue isn\'t true yet.';
          }
        };
        hintFn = () => { const k = rnd(0, o.foods.length - 1); ctx.toast('Psst: the plate needs <b>' + o.vals[k] + ' ' + nm(o.foods[k], o.vals[k]) + '</b>. Work out the rest from the clues.', 4500); };
      }

      // ----- round 3 finale: seat the gods -----
      let puzzles = 0;
      function seating() {
        const P = seatingPuzzle(), at = [-1, -1, -1, -1]; // at[seat] = god index
        wrap.classList.add('seating');
        let sel = -1;
        $('feMsg').textContent = 'Seating plan ' + (puzzles + 1) + ' of 2: tap a god, then tap a seat.';
        $('feFace').innerHTML = face(GODS.find((g) => g.id === 'hermes'));
        const say = () => { $('feSay').innerHTML = '<b>Hermes: "Seat them so every clue is true!"</b><ul>' + P.clues.map((c, k) => '<li data-k="' + k + '">' + c.text + '</li>').join('') + '</ul>'; };
        say();
        const body = $('feBody'); body.className = ''; body.innerHTML = '<div class="chips" id="feChips"></div><div class="table" id="feTable"></div>';
        body.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:12px';
        const chip = (g, k) => '<div class="chip' + (sel === k ? ' sel' : '') + '" data-g="' + k + '">' + face(P.gods[g]).replace('class="e"', 'class="e"') + P.gods[g].name + '</div>';
        function draw() {
          $('feChips').innerHTML = P.gods.map((g, k) => (at.includes(k) ? '' : chip(k, k))).join('');
          $('feTable').innerHTML = P.dishes.map((d, s) => '<div class="seat' + (sel >= 0 ? ' pick' : '') + '" data-s="' + s + '"><div class="who">' + (at[s] >= 0 ? chip(at[s], at[s]) : '') + '</div>' + foodPic(d, 'd') + '<small>Seat ' + (s + 1) + ': ' + d.many + '</small></div>').join('');
          wrap.querySelectorAll('#feChips .chip').forEach((c) => { c.onclick = () => { sel = +c.dataset.g; ctx.sfx('tap'); draw(); }; });
          wrap.querySelectorAll('.seat').forEach((st) => {
            st.onclick = (e) => {
              const s = +st.dataset.s, inside = e.target.closest('.chip');
              if (sel < 0) { if (inside && at[s] >= 0) { sel = at[s]; at[s] = -1; ctx.sfx('tap'); draw(); } return; }
              const old = at.indexOf(sel); if (old >= 0) at[old] = -1;
              if (at[s] >= 0 && old >= 0) at[old] = at[s];
              at[s] = sel; sel = -1; ctx.sfx('tap'); draw();
            };
          });
          $('feGo').disabled = at.includes(-1);
        }
        draw();
        $('feGo').textContent = 'Everyone sit down!';
        $('feGo').onclick = () => {
          const q = [0, 1, 2, 3].map((g) => at.indexOf(g));
          const bad = P.clues.map((c, k) => (c.test(q) ? -1 : k)).filter((k) => k >= 0);
          say();
          if (!bad.length) {
            ctx.sfx('feast_ok'); puzzles++; $('feGo').onclick = null;
            $('feMsg').textContent = puzzles < 2 ? 'Everyone is happy! One more table...' : 'The whole feast is seated. Let the party begin!';
            later(() => (puzzles < 2 ? seating() : ctx.done({ perfect: mistakes === 0 })), 1400);
          } else {
            mistakes++; ctx.sfx('bad');
            bad.forEach((k) => wrap.querySelector('#feSay li[data-k="' + k + '"]').classList.add('bad'));
            $('feMsg').textContent = bad.length === 1 ? 'One clue isn\'t true yet (the wavy one).' : bad.length + ' clues aren\'t true yet (the wavy ones).';
          }
        };
        hintFn = () => {
          const g = rnd(0, 3);
          const old = at.indexOf(g); if (old >= 0) at[old] = -1;
          const prev = at[P.sol[g]]; at[P.sol[g]] = g; if (prev >= 0 && old >= 0) at[old] = prev;
          sel = -1; draw(); ctx.toast(P.gods[g].name + ' belongs in seat ' + (P.sol[g] + 1) + '. I put them there for you.', 4000);
        };
      }

      if (r === 3) $('feMsg').textContent = '';
      plate();
      return () => { alive = false; timers.forEach(clearTimeout); };
    }
  };
})();
