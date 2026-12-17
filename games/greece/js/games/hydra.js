// Head count (Lerna): reach exactly zero heads.
// CLUB: 3 heads off, 1 grows back (−2), needs 3 or more heads. TORCH: 1 head off for good (−1), uses a torch.
// SWORD: 1 head off, 2 grow back (+1). Plan the moves like a math problem.
(function () {
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  function optimal(h, t) { // BFS over (heads, torches)
    const seen = new Set([h + ',' + t]), q = [[h, t, 0]];
    while (q.length) {
      const [x, y, d] = q.shift();
      if (x === 0) return d;
      const next = [];
      if (x >= 3) next.push([x - 2, y]);
      if (y > 0 && x >= 1) next.push([x - 1, y - 1]);
      if (x < 45) next.push([x + 1, y]);
      for (const [a, b] of next) { const k = a + ',' + b; if (!seen.has(k)) { seen.add(k); q.push([a, b, d + 1]); } }
    }
    return Infinity;
  }
  function puzzle(r) {
    for (;;) {
      const h = r === 1 ? rnd(5, 9) : r === 2 ? rnd(10, 17) : rnd(18, 31);
      const t = r === 3 ? 1 : rnd(1, 2);
      const best = optimal(h, t);
      if (best < Infinity) return { h, t, best };
    }
  }
  G.hydraData = { optimal };

  G.games.hydra = {
    start(host, ctx) {
      const r = ctx.round, list = [puzzle(r), puzzle(r), puzzle(r)];
      let i = 0, heads, torches, moves, alive = true, allBest = true;
      const ic = (n, e) => { const u = ctx.art.url('greece_item_' + n); return u ? '<img src="' + u + '" alt="" style="height:58px;filter:drop-shadow(0 3px 3px rgba(0,0,0,.5))">' : e; };
      const wrap = document.createElement('div'); wrap.className = 'mg-center';
      wrap.innerHTML = '<style>' +
        '.hy-heads{display:flex;flex-wrap:wrap;justify-content:center;gap:4px;max-width:900px;min-height:150px;font-size:54px;background:rgba(30,50,30,.75);border-radius:24px;padding:16px}' +
        '.hy-heads span{animation:sway 1.6s ease-in-out infinite}.hy-heads span:nth-child(2n){animation-delay:.4s}@keyframes sway{50%{transform:rotate(8deg) translateY(-4px)}}' +
        '.hy-heads.art span{width:58px;height:66px;background-size:58px auto;background-position:center top;background-repeat:no-repeat;filter:drop-shadow(0 2px 2px rgba(0,0,0,.6))}' +
        '.hy-body{position:absolute;left:6px;bottom:0;height:330px;pointer-events:none;filter:drop-shadow(0 8px 12px rgba(0,0,0,.5))}' +
        '.hy-count{font:700 64px "Space Grotesk",sans-serif;text-shadow:0 3px 0 #1a3a1a}' +
        '.hy-moves{display:flex;gap:18px}.hy-moves .btn{min-width:230px;min-height:100px;flex-direction:column;gap:2px;font-size:26px}.hy-moves .btn small{font-size:16px;font-weight:400}' +
        '</style>' +
        '<div class="mg-msg" id="hyMsg"></div><div class="hy-count" id="hyCount"></div><div class="hy-heads" id="hyHeads"></div>' +
        '<div class="hy-moves"><button class="btn" id="hyClub">' + ic('club', '🏏') + ' Club<small>−3 heads, 1 grows back (−2)</small></button>' +
        '<button class="btn" id="hyTorch">' + ic('torch', '🔥') + ' Torch<small>−1 head for good</small></button>' +
        '<button class="btn" id="hySword">' + ic('sword', '🗡️') + ' Sword<small>−1 head, 2 grow back (+1)</small></button></div>' +
        '<div class="row center"><button class="btn ghost small" id="hyReset">↺ Start this Hydra again</button></div>';
      host.append(wrap);
      const $ = (id) => wrap.querySelector('#' + id);
      const A = ctx.art, headArt = A.url('greece_char_hydra_head1');
      if (A.url('greece_char_hydra_body')) { const b = new Image(); b.className = 'hy-body'; b.src = A.url('greece_char_hydra_body'); b.alt = ''; host.append(b); }
      if (headArt) { $('hyHeads').classList.add('art'); for (let k = 1; k <= 5; k++) { A.img('greece_char_hydra_head' + k); A.img('greece_char_hydra_head' + k + '_surprised'); } }
      let surprised = 0;
      function load() {
        const p = list[i]; heads = p.h; torches = p.t; moves = 0;
        render('Hydra ' + (i + 1) + ' of 3' + (r === 3 ? ': solve it in ' + (p.best + 1) + ' moves or fewer!' : ': get to exactly 0 heads.'));
      }
      function render(text) {
        if (text) $('hyMsg').textContent = text;
        $('hyCount').textContent = heads + ' heads · 🔥 ' + torches + ' torch' + (torches === 1 ? '' : 'es') + ' · ' + moves + ' moves';
        $('hyHeads').innerHTML = Array.from({ length: heads }, (_, k) => headArt
          ? '<span style="background-image:url(' + A.url('greece_char_hydra_head' + (k % 5 + 1) + (surprised ? '_surprised' : '')) + ')"></span>'
          : '<span>🐍</span>').join('');
        $('hyClub').disabled = heads < 3; $('hyTorch').disabled = torches < 1 || heads < 1;
      }
      function act(kind) {
        if (kind === 'club') { heads -= 2; ctx.sfx('club'); }
        if (kind === 'torch') { heads -= 1; torches--; ctx.sfx('whoosh'); }
        if (kind === 'sword') { heads += 1; ctx.sfx('head_grow'); }
        moves++;
        const p = list[i];
        if (headArt && kind !== 'sword') { surprised++; setTimeout(() => { surprised--; if (alive && heads > 0) render(); }, 700); }
        if (heads === 0) {
          render('The Hydra is out of heads! (It sulks into the swamp.)'); ctx.sfx('good');
          if (moves > p.best) allBest = false;
          setTimeout(() => { if (!alive) return; i++; if (i < list.length) load(); else { if (allBest) ctx.trophy('hydra_tamer'); ctx.done({ perfect: allBest }); } }, 1400);
          return;
        }
        if (torches === 0) { render(); ctx.bonk('Out of torches! The heads grow back.'); setTimeout(() => alive && load(), 1300); return; }
        if (r === 3 && moves > p.best + 1) { render(); ctx.bonk('Too many moves! The Hydra regrows.'); setTimeout(() => alive && load(), 1300); return; }
        render(kind === 'sword' ? 'Two grew back! Sometimes that helps you plan, though.' : 'Keep going!');
      }
      $('hyClub').onclick = () => act('club'); $('hyTorch').onclick = () => act('torch'); $('hySword').onclick = () => act('sword');
      $('hyReset').onclick = () => { ctx.sfx('tap'); load(); };
      ctx.setHint(() => {
        // best next move by BFS
        const opts = [];
        if (heads >= 3) opts.push(['Club', heads - 2, torches]);
        if (torches > 0) opts.push(['Torch', heads - 1, torches - 1]);
        opts.push(['Sword', heads + 1, torches]);
        opts.sort((a, b) => optimal(a[1], a[2]) - optimal(b[1], b[2]));
        ctx.toast('Try: <b>' + opts[0][0] + '</b>. Save your torch for the very end, when 1 head is left.');
      });
      load();
      return () => { alive = false; };
    }
  };
})();
