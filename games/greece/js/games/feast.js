// The Feast of Olympus: each god orders food with a clue. Tap the plate that matches before the music stops.
(function () {
  const FOODS = [
    { id: 'olives', e: '🫒', name: 'olives', sweet: false }, { id: 'grapes', e: '🍇', name: 'grapes', sweet: true },
    { id: 'bread', e: '🍞', name: 'loaves of bread', sweet: false }, { id: 'cheese', e: '🧀', name: 'pieces of cheese', sweet: false },
    { id: 'honeycakes', e: '🥮', name: 'honey cakes', sweet: true }, { id: 'pomegranate', e: '🍎', name: 'pomegranates', sweet: true },
    { id: 'figs', e: '🟣', name: 'figs', sweet: true }, { id: 'ambrosia', e: '🍮', name: 'bowls of ambrosia', sweet: true }
  ];
  const GODS = [['Zeus', '⚡'], ['Hera', '🦚'], ['Poseidon', '🔱'], ['Athena', '🦉'], ['Apollo', '☀️'], ['Artemis', '🏹'], ['Dionysus', '🍇'], ['Hephaestus', '🔨'], ['Demeter', '🌾'], ['Ares', '🛡️']];
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = (a) => a[rnd(0, a.length - 1)];
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  function order(r) {
    const f = pick(FOODS);
    const T = [];
    if (r === 1) {
      T.push(() => { const n = rnd(2, 8); return { text: 'I would like ' + n + ' ' + f.name + ', please.', ans: { f, n }, test: (p) => p.f === f && p.n === n }; });
      T.push(() => { const n = rnd(2, 7); const sw = f.sweet; return { text: 'Something ' + (sw ? 'sweet' : 'salty') + '. Exactly ' + n + ' of them!', ans: { f, n }, test: (p) => p.f.sweet === sw && p.n === n }; });
    } else if (r === 2) {
      T.push(() => { const lo = rnd(2, 5), n = lo + 2; return { text: 'More than ' + lo + ' but fewer than ' + (lo + 3) + ' ' + f.name + '. And not ' + (lo + 1) + '!', ans: { f, n }, test: (p) => p.f === f && p.n === n }; });
      T.push(() => { const a = rnd(6, 10), b = rnd(1, 4), n = a - b; return { text: 'Bring me ' + a + ' ' + f.name + '... no wait, ' + b + ' fewer than that.', ans: { f, n }, test: (p) => p.f === f && p.n === n }; });
      T.push(() => { const n = rnd(2, 5) * 2; const sw = f.sweet; return { text: 'Something ' + (sw ? 'sweet' : 'salty') + ', and an even number of them, more than 3.', ans: { f, n }, test: (p) => p.f.sweet === sw && p.n % 2 === 0 && p.n > 3 }; });
    } else {
      T.push(() => { const k = rnd(2, 5), n = k * 2; return { text: 'Twice as many ' + f.name + ' as Hera had. She had ' + k + '.', ans: { f, n }, test: (p) => p.f === f && p.n === n }; });
      T.push(() => { const k = rnd(1, 5), n = 3 + k; return { text: 'As many ' + f.name + ' as Cerberus has heads, plus ' + k + ' more.', ans: { f, n }, test: (p) => p.f === f && p.n === n }; });
      T.push(() => { const n = rnd(2, 6); return { text: 'Half of ' + n * 2 + ' ' + f.name + '. I am on a diet.', ans: { f, n }, test: (p) => p.f === f && p.n === n }; });
      T.push(() => { const a = rnd(3, 5), b = rnd(2, 4), n = a + b; const sw = f.sweet; return { text: 'Something ' + (sw ? 'sweet' : 'salty') + '. ' + a + ' for me, and ' + b + ' for my pet ' + (sw ? 'peacock' : 'owl') + '.', ans: { f, n }, test: (p) => p.f.sweet === sw && p.n === n }; });
    }
    const o = pick(T)();
    // three wrong plates that fail the test, then shuffle the correct one in
    const plates = [o.ans];
    let guard = 0;
    while (plates.length < (r === 1 ? 3 : 4) && guard++ < 200) {
      const near = Math.random() < 0.6;
      const p = { f: near ? o.ans.f : pick(FOODS), n: near ? Math.max(1, o.ans.n + pick([-2, -1, 1, 2])) : rnd(2, 10) };
      if (p.n > 10) continue;
      if (o.test(p) || plates.some((q) => q.f === p.f && q.n === p.n)) continue;
      plates.push(p);
    }
    return { text: o.text, test: o.test, plates: shuffle(plates) };
  }

  G.games.feast = {
    start(host, ctx) {
      const r = ctx.round, total = [0, 4, 5, 6][r];
      const secs = [0, 16, 14, 14][r] / (ctx.timeScale || 1);
      const gods = shuffle(GODS);
      let i = 0, o = null, tLeft = 0, alive = true, raf = 0, last = 0, locked = false;
      const wrap = document.createElement('div'); wrap.className = 'mg-center';
      wrap.innerHTML = '<style>' +
        '.fe-god{display:flex;align-items:center;gap:18px}.fe-god .face{font-size:90px;width:140px;height:140px;border-radius:50%;background:radial-gradient(circle,#fff3c8,#e0a526);display:flex;align-items:center;justify-content:center;border:5px solid #fff;overflow:hidden}' +
        '.fe-say{max-width:720px;background:#fffaf0;color:#2a1a10;border-radius:22px;padding:18px 26px;font:400 28px/1.35 Literata,Georgia,serif;border:3px solid #c8763a}' +
        '.fe-plates{display:flex;gap:20px}.fe-plate{width:220px;height:200px;border-radius:50%;background:radial-gradient(circle,#ffffff 0,#f0e6d0 55%,#c8a46a 57%,#f4efe4 60%);border:5px solid #c8763a;display:flex;flex-wrap:wrap;align-content:center;justify-content:center;gap:0;font-size:34px;padding:30px;cursor:pointer;transition:transform .1s}' +
        '.fe-plate:active{transform:scale(.95)}.fe-plate.no{opacity:.35}.fe-plate.yes{box-shadow:0 0 0 8px #27ae60}' +
        '.fe-plate.art{flex-direction:column;flex-wrap:nowrap;align-items:center;justify-content:center;padding:10px;gap:0;position:relative}.fe-plate.art img{width:150px;height:110px;object-fit:contain;filter:drop-shadow(0 4px 4px rgba(0,0,0,.35))}' +
        '.fe-plate.art b{position:absolute;right:6px;top:6px;min-width:62px;height:62px;border-radius:31px;background:#2a1a10;color:#ffd166;border:3px solid #ffd166;font:700 30px "Space Grotesk",sans-serif;display:flex;align-items:center;justify-content:center}' +
        '.fe-plate.art small{font:600 17px Inter,sans-serif;color:#5a3a1a;margin-top:2px;text-align:center;align-self:center}' +
        '.fe-god .face img{width:150px;height:150px;object-fit:cover;object-position:center 8%}' +
        '.fe-bar{width:700px;height:20px;border-radius:10px;background:rgba(0,0,0,.35);overflow:hidden}.fe-bar i{display:block;height:100%;background:linear-gradient(90deg,#ffd166,#e67e22)}' +
        '</style><div class="mg-msg" id="feMsg"></div><div class="fe-god"><div class="face" id="feFace"></div><div class="fe-say" id="feSay"></div></div>' +
        '<div class="fe-plates" id="fePlates"></div><div class="fe-bar"' + (secs === Infinity ? ' hidden' : '') + '><i id="feBar"></i></div>';
      host.append(wrap);
      const $ = (id) => wrap.querySelector('#' + id);
      let musicT = 0;
      function next() {
        o = order(r); locked = false; tLeft = secs;
        const [name, face] = gods[i % gods.length];
        $('feMsg').textContent = 'Order ' + (i + 1) + ' of ' + total + ': ' + name;
        const godArt = ctx.art.url('greece_char_' + name.toLowerCase());
        if (godArt) $('feFace').innerHTML = '<img src="' + godArt + '" alt="">'; else $('feFace').textContent = face; $('feSay').textContent = '"' + o.text + '"';
        $('fePlates').innerHTML = '';
        o.plates.forEach((p) => {
          const d = document.createElement('div'); d.className = 'fe-plate';
          const fu = ctx.art.url('greece_food_' + p.f.id);
          if (fu) { d.classList.add('art'); d.innerHTML = '<img src="' + fu + '" alt=""><b>' + p.n + '</b><small>' + p.f.name + '</small>'; }
          else d.innerHTML = Array.from({ length: p.n }, () => p.f.e).join('');
          d.onclick = () => {
            if (locked || d.classList.contains('no')) return;
            if (o.test(p)) {
              locked = true; d.classList.add('yes'); ctx.sfx('good');
              $('feMsg').textContent = ['Delicious!', 'Perfect!', 'Just right!', 'Yum!'][i % 4];
              i++;
              setTimeout(() => { if (!alive) return; if (i < total) next(); else { $('feMsg').textContent = 'Every god is full and happy!'; ctx.done({}); } }, 1100);
            } else {
              d.classList.add('no'); ctx.sfx('bad');
              $('feMsg').textContent = 'Hmm, not quite. Read the order again!';
            }
          };
          $('fePlates').append(d);
        });
      }
      function frame(now) {
        if (!alive) return;
        const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
        if (!locked && secs !== Infinity && !G.paused) {
          tLeft -= dt;
          $('feBar').style.width = Math.max(0, tLeft / secs * 100) + '%';
          if (tLeft <= 0) { locked = true; ctx.bonk('The music stopped! New order coming...'); setTimeout(() => alive && next(), 1300); }
        }
        musicT -= dt;
        if (musicT <= 0 && !locked) { musicT = 0.45; ctx.note(['C4', 'E4', 'G4', 'E4', 'F4', 'A4', 'G4', 'D4'][Math.floor(now / 450) % 8], 0.25); }
        raf = requestAnimationFrame(frame);
      }
      ctx.setHint(() => { const p = o.plates.find((q) => o.test(q)); ctx.toast('Look for the plate with ' + p.n + ' ' + p.f.name + '.'); tLeft = secs; });
      next(); raf = requestAnimationFrame(frame);
      return () => { alive = false; cancelAnimationFrame(raf); };
    }
  };
})();
